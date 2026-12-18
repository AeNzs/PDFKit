use serde::Deserialize;
use serde_json::{json, Value};
use std::collections::HashMap;
use std::io::{BufRead, BufReader, Write};
use std::path::PathBuf;
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter, State};
use tokio::sync::oneshot;

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x08000000;

#[derive(Deserialize)]
struct RpcMessage {
    id: Option<u64>,
    ok: Option<bool>,
    result: Option<Value>,
    error: Option<String>,
    event: Option<String>,
    data: Option<Value>,
}

struct SidecarInner {
    child: Child,
    stdin: ChildStdin,
}

pub struct SidecarState {
    inner: Mutex<Option<SidecarInner>>,
    pending: Arc<Mutex<HashMap<u64, oneshot::Sender<Result<Value, String>>>>>,
    next_id: AtomicU64,
}

impl SidecarState {
    pub fn new() -> Self {
        Self {
            inner: Mutex::new(None),
            pending: Arc::new(Mutex::new(HashMap::new())),
            next_id: AtomicU64::new(1),
        }
    }

    fn find_project_root() -> Option<PathBuf> {
        let mut candidates: Vec<PathBuf> = Vec::new();
        if let Ok(cwd) = std::env::current_dir() {
            candidates.push(cwd.clone());
            if let Some(p) = cwd.parent() {
                candidates.push(p.to_path_buf());
            }
        }
        if let Ok(exe) = std::env::current_exe() {
            let mut cur = exe.parent().map(|p| p.to_path_buf());
            for _ in 0..5 {
                if let Some(dir) = cur {
                    candidates.push(dir.clone());
                    cur = dir.parent().map(|p| p.to_path_buf());
                }
            }
        }
        for c in candidates {
            if c.join("backend").join("sidecar_server.py").is_file() {
                return Some(c);
            }
        }
        None
    }

    fn find_bundled_sidecar(exe_dir: Option<&PathBuf>) -> Option<Command> {
        let dir = exe_dir?;
        for name in [
            "pdfkit-backend-x86_64-pc-windows-msvc.exe",
            "pdfkit-backend.exe",
            "binaries/pdfkit-backend-x86_64-pc-windows-msvc.exe",
        ] {
            let candidate = dir.join(name);
            if candidate.is_file() {
                return Some(Command::new(candidate));
            }
        }
        None
    }

    fn find_python_sidecar() -> Option<Command> {
        let root = Self::find_project_root()?;
        let script = root.join("backend").join("sidecar_server.py");
        if !script.is_file() {
            return None;
        }

        let mut python_exe: Option<PathBuf> = std::env::var_os("PDFKIT_PYTHON")
            .map(PathBuf::from)
            .filter(|p| p.is_file());

        if python_exe.is_none() {
            for cand in [
                root.join(".venv").join("Scripts").join("python.exe"),
                PathBuf::from(
                    r"C:\Users\User\.gemini\antigravity\scratch\pdf_tool_build_venv\Scripts\python.exe",
                ),
            ] {
                if cand.is_file() {
                    python_exe = Some(cand);
                    break;
                }
            }
        }

        let mut cmd = match python_exe {
            Some(p) => Command::new(p),
            None => Command::new("python"),
        };
        cmd.arg("-u").arg(script).current_dir(root);
        cmd.env("PYTHONIOENCODING", "utf-8");
        cmd.env("PYTHONUTF8", "1");
        Some(cmd)
    }

    fn spawn_child(&self, app: AppHandle) -> Result<SidecarInner, String> {
        let exe_dir = std::env::current_exe()
            .ok()
            .and_then(|p| p.parent().map(|d| d.to_path_buf()));

        #[cfg(debug_assertions)]
        let cmd_opt = Self::find_python_sidecar()
            .or_else(|| Self::find_bundled_sidecar(exe_dir.as_ref()));

        #[cfg(not(debug_assertions))]
        let cmd_opt = Self::find_bundled_sidecar(exe_dir.as_ref())
            .or_else(Self::find_python_sidecar);

        let mut cmd = cmd_opt.ok_or_else(|| {
            "Cannot locate backend/sidecar_server.py or bundled sidecar.".to_string()
        })?;
        cmd.stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::inherit());

        #[cfg(target_os = "windows")]
        cmd.creation_flags(CREATE_NO_WINDOW);

        let mut child = cmd
            .spawn()
            .map_err(|e| format!("Failed to start Python sidecar: {e}"))?;

        let stdin = child
            .stdin
            .take()
            .ok_or_else(|| "Failed to attach sidecar stdin".to_string())?;
        let stdout = child
            .stdout
            .take()
            .ok_or_else(|| "Failed to attach sidecar stdout".to_string())?;

        let pending_map = Arc::clone(&self.pending);
        std::thread::spawn(move || {
            let reader = BufReader::new(stdout);
            for line_res in reader.lines() {
                let Ok(line) = line_res else {
                    break;
                };
                let trimmed = line.trim();
                if trimmed.is_empty() {
                    continue;
                }
                if let Ok(msg) = serde_json::from_str::<RpcMessage>(trimmed) {
                    if let Some(ev) = msg.event {
                        let data = msg.data.unwrap_or(Value::Null);
                        match ev.as_str() {
                            "log" => {
                                let _ = app.emit("backend-log", data);
                            }
                            "progress" => {
                                let _ = app.emit("backend-progress", data);
                            }
                            _ => {}
                        }
                        continue;
                    }
                    if let Some(id) = msg.id {
                        if let Ok(mut map) = pending_map.lock() {
                            if let Some(tx) = map.remove(&id) {
                                if msg.ok.unwrap_or(false) {
                                    let _ = tx.send(Ok(msg.result.unwrap_or(Value::Null)));
                                } else {
                                    let err = msg
                                        .error
                                        .unwrap_or_else(|| "Unknown backend error".to_string());
                                    let _ = tx.send(Err(err));
                                }
                            }
                        }
                    }
                }
            }
            if let Ok(mut map) = pending_map.lock() {
                for (_, tx) in map.drain() {
                    let _ = tx.send(Err("Python sidecar disconnected unexpectedly.".to_string()));
                }
            }
        });

        Ok(SidecarInner { child, stdin })
    }

    fn write_request(&self, app: &AppHandle, payload: &Value) -> Result<(), String> {
        let mut guard = self
            .inner
            .lock()
            .map_err(|_| "Sidecar lock poisoned".to_string())?;

        let needs_spawn = match guard.as_mut() {
            None => true,
            Some(inner) => inner.child.try_wait().ok().flatten().is_some(),
        };

        if needs_spawn {
            *guard = Some(self.spawn_child(app.clone())?);
        }

        let inner = guard.as_mut().expect("Sidecar must be running");
        let line = serde_json::to_string(payload).map_err(|e| e.to_string())?;
        inner
            .stdin
            .write_all(line.as_bytes())
            .and_then(|_| inner.stdin.write_all(b"\n"))
            .and_then(|_| inner.stdin.flush())
            .map_err(|e| format!("Failed writing to sidecar: {e}"))
    }

    pub fn shutdown(&self) {
        if let Ok(mut guard) = self.inner.lock() {
            if let Some(mut inner) = guard.take() {
                let _ = inner.child.kill();
                let _ = inner.child.wait();
            }
        }
    }
}

#[tauri::command]
pub async fn backend_call(
    app: AppHandle,
    state: State<'_, SidecarState>,
    method: String,
    params: Option<Value>,
) -> Result<Value, String> {
    let id = state.next_id.fetch_add(1, Ordering::Relaxed);
    let (tx, rx) = oneshot::channel();

    {
        let mut map = state
            .pending
            .lock()
            .map_err(|_| "Pending map lock poisoned".to_string())?;
        map.insert(id, tx);
    }

    let payload = json!({
        "id": id,
        "method": method,
        "params": params.unwrap_or_else(|| json!({})),
    });

    if let Err(err) = state.write_request(&app, &payload) {
        if let Ok(mut map) = state.pending.lock() {
            map.remove(&id);
        }
        return Err(err);
    }

    rx.await
        .map_err(|_| "Sidecar channel closed before response.".to_string())?
}
