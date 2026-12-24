use serde::Deserialize;
use serde_json::{json, Value};
use std::collections::{HashMap, VecDeque};
use std::io::{BufRead, BufReader, Write};
use std::path::PathBuf;
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, State};
use tokio::sync::oneshot;

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x08000000;

const STDERR_RING_LIMIT: usize = 10;
const STDERR_LINE_MAX_CHARS: usize = 240;

fn truncate_chars(s: &str, max_chars: usize) -> String {
    let mut out: String = s.chars().take(max_chars).collect();
    if s.chars().count() > max_chars {
        out.push_str("...");
    }
    out
}

fn format_stderr_tail(ring: &Mutex<VecDeque<String>>) -> Option<String> {
    let guard = ring.lock().ok()?;
    if guard.is_empty() {
        return None;
    }
    let start = guard.len().saturating_sub(2);
    let summary = guard
        .iter()
        .skip(start)
        .cloned()
        .collect::<Vec<_>>()
        .join(" | ");
    let trimmed = summary.trim();
    if trimmed.is_empty() {
        None
    } else {
        Some(truncate_chars(trimmed, 320))
    }
}

fn disconnect_error(exit_code: Option<i32>, stderr_tail: Option<&str>) -> String {
    let tail = stderr_tail.map(str::trim).filter(|s| !s.is_empty());
    match (exit_code, tail) {
        (Some(code), Some(msg)) => {
            format!("Python sidecar disconnected unexpectedly (exit code {code}): {msg}")
        }
        (Some(code), None) => {
            format!("Python sidecar disconnected unexpectedly (exit code {code}).")
        }
        (None, Some(msg)) => format!("Python sidecar disconnected unexpectedly: {msg}"),
        (None, None) => "Python sidecar disconnected unexpectedly.".to_string(),
    }
}

fn reap_exit_code(child: &mut Child, max_wait: Duration) -> Option<i32> {
    let deadline = Instant::now() + max_wait;
    loop {
        match child.try_wait() {
            Ok(Some(status)) => return status.code(),
            Ok(None) => {
                if Instant::now() >= deadline {
                    return None;
                }
                std::thread::sleep(Duration::from_millis(15));
            }
            Err(_) => return None,
        }
    }
}

#[derive(Deserialize)]
struct RpcMessage {
    id: Option<u64>,
    ok: Option<bool>,
    result: Option<Value>,
    error: Option<String>,
    event: Option<String>,
    data: Option<Value>,
}

struct PendingRequest {
    generation: u64,
    tx: oneshot::Sender<Result<Value, String>>,
}

struct SidecarInner {
    generation: u64,
    child: Child,
    stdin: ChildStdin,
    stderr_tail: Arc<Mutex<VecDeque<String>>>,
}

pub struct SidecarState {
    inner: Arc<Mutex<Option<SidecarInner>>>,
    pending: Arc<Mutex<HashMap<u64, PendingRequest>>>,
    next_id: AtomicU64,
    next_gen: AtomicU64,
}

impl SidecarState {
    pub fn new() -> Self {
        Self {
            inner: Arc::new(Mutex::new(None)),
            pending: Arc::new(Mutex::new(HashMap::new())),
            next_id: AtomicU64::new(1),
            next_gen: AtomicU64::new(1),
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

    fn spawn_command_with_emitter<F>(&self, mut cmd: Command, emit_event: F) -> Result<SidecarInner, String>
    where
        F: Fn(&str, Value) + Send + 'static,
    {
        cmd.stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped());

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
        let stderr = child.stderr.take();

        let generation = self.next_gen.fetch_add(1, Ordering::Relaxed);
        let stderr_tail = Arc::new(Mutex::new(VecDeque::with_capacity(STDERR_RING_LIMIT)));

        let stderr_handle = stderr.map(|err_pipe| {
            let tail_clone = Arc::clone(&stderr_tail);
            std::thread::spawn(move || {
                let reader = BufReader::new(err_pipe);
                for line_res in reader.lines() {
                    let Ok(line) = line_res else {
                        break;
                    };
                    let trimmed = line.trim();
                    if trimmed.is_empty() {
                        continue;
                    }
                    #[cfg(debug_assertions)]
                    eprintln!("[sidecar stderr] {trimmed}");
                    if let Ok(mut buf) = tail_clone.lock() {
                        if buf.len() >= STDERR_RING_LIMIT {
                            buf.pop_front();
                        }
                        buf.push_back(truncate_chars(trimmed, STDERR_LINE_MAX_CHARS));
                    }
                }
            })
        });

        let inner_arc = Arc::clone(&self.inner);
        let pending_map = Arc::clone(&self.pending);
        let stderr_tail_for_reader = Arc::clone(&stderr_tail);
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
                        emit_event(ev.as_str(), data);
                        continue;
                    }
                    if let Some(id) = msg.id {
                        if let Ok(mut map) = pending_map.lock() {
                            if let Some(req) = map.remove(&id) {
                                if msg.ok.unwrap_or(false) {
                                    let _ = req.tx.send(Ok(msg.result.unwrap_or(Value::Null)));
                                } else {
                                    let err = msg
                                        .error
                                        .unwrap_or_else(|| "Unknown backend error".to_string());
                                    let _ = req.tx.send(Err(err));
                                }
                            }
                        }
                    }
                }
            }

            // Reap exit code outside the inner mutex so new requests never block or overwrite us.
            let dead_inner = inner_arc.lock().ok().and_then(|mut guard| {
                if guard.as_ref().map(|s| s.generation) == Some(generation) {
                    guard.take()
                } else {
                    None
                }
            });
            let exit_code = dead_inner
                .map(|mut dead| reap_exit_code(&mut dead.child, Duration::from_millis(250)))
                .flatten();

            if exit_code.is_some() {
                if let Some(handle) = stderr_handle {
                    let _ = handle.join();
                }
            } else {
                std::thread::sleep(Duration::from_millis(20));
            }

            let tail = format_stderr_tail(&stderr_tail_for_reader);
            let err_msg = disconnect_error(exit_code, tail.as_deref());

            if let Ok(mut map) = pending_map.lock() {
                let doomed_ids: Vec<u64> = map
                    .iter()
                    .filter(|(_, req)| req.generation == generation)
                    .map(|(id, _)| *id)
                    .collect();
                for id in doomed_ids {
                    if let Some(req) = map.remove(&id) {
                        let _ = req.tx.send(Err(err_msg.clone()));
                    }
                }
            }
        });

        Ok(SidecarInner {
            generation,
            child,
            stdin,
            stderr_tail,
        })
    }

    fn spawn_child(&self, app: AppHandle) -> Result<SidecarInner, String> {
        let exe_dir = std::env::current_exe()
            .ok()
            .and_then(|p| p.parent().map(|d| d.to_path_buf()));

        #[cfg(debug_assertions)]
        let cmd_opt =
            Self::find_python_sidecar().or_else(|| Self::find_bundled_sidecar(exe_dir.as_ref()));

        #[cfg(not(debug_assertions))]
        let cmd_opt =
            Self::find_bundled_sidecar(exe_dir.as_ref()).or_else(Self::find_python_sidecar);

        let cmd = cmd_opt.ok_or_else(|| {
            "Cannot locate backend/sidecar_server.py or bundled sidecar.".to_string()
        })?;

        self.spawn_command_with_emitter(cmd, move |ev, data| match ev {
            "log" => {
                let _ = app.emit("backend-log", data);
            }
            "progress" => {
                let _ = app.emit("backend-progress", data);
            }
            _ => {}
        })
    }

    fn send_request_with_spawner<F>(
        &self,
        id: u64,
        tx: oneshot::Sender<Result<Value, String>>,
        payload: &Value,
        spawner: F,
    ) -> Result<(), String>
    where
        F: FnOnce() -> Result<SidecarInner, String>,
    {
        let mut guard = self
            .inner
            .lock()
            .map_err(|_| "Sidecar lock poisoned".to_string())?;

        let needs_spawn = match guard.as_mut() {
            None => true,
            Some(inner) => inner.child.try_wait().ok().flatten().is_some(),
        };

        if needs_spawn {
            *guard = Some(spawner()?);
        }

        let generation = guard.as_ref().expect("Sidecar must be running").generation;
        {
            let mut map = self
                .pending
                .lock()
                .map_err(|_| "Pending map lock poisoned".to_string())?;
            map.insert(id, PendingRequest { generation, tx });
        }

        let line = match serde_json::to_string(payload) {
            Ok(s) => s,
            Err(e) => {
                if let Ok(mut map) = self.pending.lock() {
                    map.remove(&id);
                }
                return Err(e.to_string());
            }
        };

        let write_res = {
            let inner = guard.as_mut().expect("Sidecar must be running");
            inner
                .stdin
                .write_all(line.as_bytes())
                .and_then(|_| inner.stdin.write_all(b"\n"))
                .and_then(|_| inner.stdin.flush())
        };

        if let Err(e) = write_res {
            if let Ok(mut map) = self.pending.lock() {
                map.remove(&id);
            }
            let dead_opt = guard.take();
            drop(guard);
            if let Some(mut dead) = dead_opt {
                let exit_code = reap_exit_code(&mut dead.child, Duration::from_millis(150));
                let tail = format_stderr_tail(&dead.stderr_tail);
                return Err(format!(
                    "Failed writing to sidecar: {e}. {}",
                    disconnect_error(exit_code, tail.as_deref())
                ));
            }
            return Err(format!("Failed writing to sidecar: {e}"));
        }

        Ok(())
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

    let payload = json!({
        "id": id,
        "method": method,
        "params": params.unwrap_or_else(|| json!({})),
    });

    state.send_request_with_spawner(id, tx, &payload, || state.spawn_child(app.clone()))?;

    rx.await
        .map_err(|_| disconnect_error(None, None))?
}

#[cfg(test)]
mod tests {
    use super::{disconnect_error, SidecarState};
    use serde_json::json;
    use std::process::Command;
    use tokio::sync::oneshot;

    #[test]
    fn formats_disconnect_error_variants() {
        assert_eq!(
            disconnect_error(Some(137), None),
            "Python sidecar disconnected unexpectedly (exit code 137)."
        );
        assert_eq!(
            disconnect_error(Some(1), Some("MemoryError: unable to allocate")),
            "Python sidecar disconnected unexpectedly (exit code 1): MemoryError: unable to allocate"
        );
        assert_eq!(
            disconnect_error(None, Some("segfault")),
            "Python sidecar disconnected unexpectedly: segfault"
        );
        assert_eq!(
            disconnect_error(None, None),
            "Python sidecar disconnected unexpectedly."
        );
    }

    #[test]
    fn reports_real_exit_code_and_stderr_on_crash() {
        let state = SidecarState::new();
        let (tx, rx) = oneshot::channel();
        let payload = json!({"id": 1, "method": "app.info", "params": {}});

        #[cfg(target_os = "windows")]
        let make_cmd = || {
            let mut cmd = Command::new("cmd");
            cmd.args(["/C", "ping -n 1 127.0.0.1 >nul & echo sidecar_oom_boom 1>&2 & exit /B 42"]);
            cmd
        };

        #[cfg(not(target_os = "windows"))]
        let make_cmd = || {
            let mut cmd = Command::new("sh");
            cmd.args(["-c", "sleep 0.05; echo sidecar_oom_boom >&2; exit 42"]);
            cmd
        };

        let send_res = state.send_request_with_spawner(1, tx, &payload, || {
            state.spawn_command_with_emitter(make_cmd(), |_, _| {})
        });
        assert!(send_res.is_ok(), "unexpected send error: {:?}", send_res);

        let err = rx
            .blocking_recv()
            .expect("reader thread should deliver Err rather than dropping channel")
            .expect_err("crashing sidecar should return Err");

        assert!(
            err.contains("exit code 42"),
            "expected exit code 42 in error, got: {err}"
        );
        assert!(
            err.contains("sidecar_oom_boom"),
            "expected stderr tail in error, got: {err}"
        );
    }
}
