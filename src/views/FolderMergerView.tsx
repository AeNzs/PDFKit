import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import {
  Check,
  Eye,
  Filter,
  FolderGit2,
  FolderOpen,
  FolderPlus,
  Folders,
  Play,
  Plus,
  RefreshCw,
  Table2,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { AccordionCard } from "../components/AccordionCard";
import { DropZoneInput } from "../components/DropZoneInput";
import { ToggleSwitch } from "../components/ToggleSwitch";
import {
  backendCall,
  isTauriRuntime,
  pickFolderDialog,
  pickMultipleFoldersDialog,
  subscribeLogEvents,
  subscribeProgressEvents,
} from "../lib/backend";
import { fmt, type UiDictionary } from "../lib/i18n";
import { usePersistedPath } from "../lib/recentPaths";
import type { MergeFileEntry, MergeScanResult } from "../types/app";

interface FolderMergerViewProps {
  t: UiDictionary;
}

export function FolderMergerView({ t }: FolderMergerViewProps) {
  const [sourceDirs, setSourceDirs] = useState<string[]>([]);
  const [quickPath, setQuickPath] = useState("");
  const [destDir, setDestDir] = usePersistedPath("merger_dest");
  const [includeSubfolders, setIncludeSubfolders] = useState(true);
  const [action, setAction] = useState<"copy" | "move">("copy");
  const [conflict, setConflict] = useState<"rename" | "skip" | "overwrite">("rename");

  const [scanResult, setScanResult] = useState<MergeScanResult>({
    extensions: [],
    folder_stats: [],
    total_files: 0,
  });
  const [selectedExts, setSelectedExts] = useState<string[]>([]);
  const knownExtsRef = useRef<Set<string>>(new Set());

  const [entries, setEntries] = useState<MergeFileEntry[]>([]);
  const [outputOpen, setOutputOpen] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const dropZoneRef = useRef<HTMLDivElement>(null);

  const [scanning, setScanning] = useState(false);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<{ kind: "idle" | "running" | "done" | "error"; text: string }>(
    { kind: "idle", text: "" }
  );
  const [logs, setLogs] = useState<string[]>([]);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    let unLog: (() => void) | undefined;
    let unProg: (() => void) | undefined;
    subscribeLogEvents((p) => {
      if (p.channel && p.channel !== "folder_merger") return;
      setLogs((prev) => [...prev, p.line]);
    }).then((fn) => {
      unLog = fn;
    });
    subscribeProgressEvents((p) => {
      if (p.channel && p.channel !== "folder_merger") return;
      if (p.total > 0) setProgress(Math.round((p.current * 100) / p.total));
    }).then((fn) => {
      unProg = fn;
    });
    return () => {
      unLog?.();
      unProg?.();
    };
  }, []);

  const appendFolders = useCallback((incoming: string[]) => {
    const cleaned = incoming
      .map((p) => p.trim().replace(/^["']+|["']+$/g, ""))
      .filter(Boolean);
    if (cleaned.length === 0) return;
    setSourceDirs((prev) => {
      const seen = new Set(prev.map((p) => p.replace(/[\\/]+$/, "").toLowerCase()));
      const next = [...prev];
      for (const p of cleaned) {
        const key = p.replace(/[\\/]+$/, "").toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          next.push(p);
        }
      }
      return next;
    });
  }, []);

  // Drag & drop multiple folders directly onto source zone in Tauri desktop runtime
  useEffect(() => {
    if (!isTauriRuntime()) return;
    let unlisten: (() => void) | undefined;
    getCurrentWebview()
      .onDragDropEvent(async (event) => {
        const el = dropZoneRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const payload = event.payload;
        if (payload.type === "over" || payload.type === "enter") {
          const { x, y } = payload.position;
          setDragOver(x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom);
        } else if (payload.type === "leave") {
          setDragOver(false);
        } else if (payload.type === "drop") {
          setDragOver(false);
          const { x, y } = payload.position;
          const inside = x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
          if (!inside || !payload.paths?.length) return;
          const dirs: string[] = [];
          for (const candidate of payload.paths) {
            try {
              const info = await backendCall<{ is_dir: boolean }>("fs.is_dir", { path: candidate });
              if (info.is_dir) dirs.push(candidate);
            } catch {
              // ignore non-directory drops
            }
          }
          appendFolders(dirs);
        }
      })
      .then((fn) => {
        unlisten = fn;
      })
      .catch(() => {});
    return () => {
      unlisten?.();
    };
  }, [appendFolders]);

  const runScan = useCallback(
    async (dirs: string[], incSub: boolean) => {
      if (dirs.length === 0) {
        setScanResult({ extensions: [], folder_stats: [], total_files: 0 });
        setSelectedExts([]);
        knownExtsRef.current = new Set();
        return;
      }
      if (!isTauriRuntime()) return;
      setScanning(true);
      try {
        const res = await backendCall<MergeScanResult>("merger.scan", {
          source_dirs: dirs,
          include_subfolders: incSub,
        });
        setScanResult(res);
        const discovered = (res.extensions || []).map((e) => e.ext);
        setSelectedExts((prev) => {
          const discoveredSet = new Set(discovered);
          const kept = prev.filter((ext) => discoveredSet.has(ext));
          const newlyAdded = discovered.filter((ext) => !knownExtsRef.current.has(ext));
          knownExtsRef.current = discoveredSet;
          return Array.from(new Set([...kept, ...newlyAdded]));
        });
      } catch (err) {
        setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
      } finally {
        setScanning(false);
      }
    },
    []
  );

  useEffect(() => {
    void runScan(sourceDirs, includeSubfolders);
  }, [sourceDirs, includeSubfolders, runScan]);

  const handleAddFolders = async () => {
    const picked = await pickMultipleFoldersDialog(t.mergeBtnAddFolders);
    appendFolders(picked);
  };

  const handleAddSubfolders = async () => {
    const parent = await pickFolderDialog(t.mergeBtnAddSubfolders);
    if (!parent) return;
    try {
      const res = await backendCall<{ folders: string[] }>("fs.list_subfolders", {
        parent_dir: parent,
      });
      appendFolders(res.folders || []);
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
      setOutputOpen(true);
    }
  };

  const handleQuickAdd = () => {
    if (!quickPath.trim()) return;
    appendFolders([quickPath]);
    setQuickPath("");
  };

  const removeSourceDir = (path: string) => {
    setSourceDirs((prev) => prev.filter((p) => p !== path));
  };

  const toggleExt = (ext: string) => {
    setSelectedExts((prev) =>
      prev.includes(ext) ? prev.filter((e) => e !== ext) : [...prev, ext]
    );
  };

  const selectedFileCount = useMemo(() => {
    const set = new Set(selectedExts);
    return scanResult.extensions.reduce(
      (sum, item) => (set.has(item.ext) ? sum + item.count : sum),
      0
    );
  }, [scanResult.extensions, selectedExts]);

  const folderCountMap = useMemo(() => {
    const map = new Map<string, { exists: boolean; count: number }>();
    for (const s of scanResult.folder_stats) {
      map.set(s.path.replace(/[\\/]+$/, "").toLowerCase(), {
        exists: s.exists,
        count: s.file_count,
      });
    }
    return map;
  }, [scanResult.folder_stats]);

  const handlePreview = async (): Promise<MergeFileEntry[] | null> => {
    setOutputOpen(true);
    try {
      const res = await backendCall<{ entries: MergeFileEntry[] }>("merger.preview", {
        source_dirs: sourceDirs,
        dest_dir: destDir,
        selected_extensions: selectedExts,
        include_subfolders: includeSubfolders,
        action,
        conflict,
      });
      setEntries(res.entries || []);
      setStatus({ kind: "idle", text: `${t.stateIdle} (${res.entries?.length || 0})` });
      return res.entries || [];
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
      return null;
    }
  };

  const handleRun = async () => {
    const loaded = await handlePreview();
    if (!loaded || loaded.length === 0) return;
    setRunning(true);
    setLogs([]);
    setProgress(0);
    setStatus({ kind: "running", text: t.stateRunning });
    try {
      const res = await backendCall<{
        summary: Record<string, number>;
        entries: MergeFileEntry[];
      }>("merger.execute", {
        entries: loaded,
        dest_dir: destDir,
        action,
      });
      setEntries(res.entries || []);
      setProgress(100);
      setStatus({
        kind: "done",
        text: fmt(t.mergeDoneSummary, {
          processed: res.summary.processed ?? 0,
          skipped: res.summary.skipped ?? 0,
          errors: res.summary.errors ?? 0,
        }),
      });
      if (action === "move") {
        void runScan(sourceDirs, includeSubfolders);
      }
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
    } finally {
      setRunning(false);
    }
  };

  const mergeStatusLabel = (st: string) => {
    switch (st) {
      case "ready":
        return t.mergeStReady;
      case "auto_rename":
        return t.mergeStAutoRename;
      case "exists_skip":
      case "skipped":
        return t.mergeStSkip;
      case "exists_overwrite":
        return t.mergeStOverwrite;
      case "same_path":
        return t.mergeStSame;
      case "done":
        return t.mergeStDone;
      case "error":
        return t.mergeStError;
      default:
        return st;
    }
  };

  const totalEntries = entries.length;
  const readyOrDoneCount = entries.filter((e) =>
    ["ready", "exists_overwrite", "done"].includes(e.status)
  ).length;
  const autoOrSkipCount = entries.filter((e) =>
    ["auto_rename", "exists_skip", "skipped", "same_path"].includes(e.status)
  ).length;
  const errorCount = entries.filter((e) => e.status === "error").length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F8FA]">
          {t.mergeTitle}
        </h1>
        <p className="text-xs text-[#475569] dark:text-[#94B4BC] mt-1">{t.mergeDesc}</p>
      </div>

      {/* Primary Form Card */}
      <section className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] p-4 shadow-xs space-y-4">
        {/* 1. Multi-Folder Source Selector */}
        <div
          ref={dropZoneRef}
          className={`rounded-xl border p-3 transition-all duration-200 space-y-2.5 ${
            dragOver
              ? "border-[#85D1DB] bg-[#C9FDF2]/45 dark:bg-[#173036] ring-2 ring-[#85D1DB]/40"
              : "border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC]/70 dark:bg-[#0E1619]"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FolderGit2 className="w-4 h-4 text-[#0F766E] dark:text-[#85D1DB]" />
              <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F8FA]">
                {t.mergeSourcesLabel}
              </span>
              <span className="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-[#B3EBF2]/75 text-[#0F172A] dark:bg-[#163038] dark:text-[#85D1DB]">
                {sourceDirs.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={running}
                onClick={() => void handleAddFolders()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#B3EBF2]/75 dark:bg-[#173138] text-[#0F172A] dark:text-[#85D1DB] hover:bg-[#B3EBF2] disabled:opacity-40"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>{t.mergeBtnAddFolders}</span>
              </button>

              <button
                type="button"
                disabled={running}
                onClick={() => void handleAddSubfolders()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#192A30] disabled:opacity-40"
              >
                <Folders className="w-3.5 h-3.5" />
                <span>{t.mergeBtnAddSubfolders}</span>
              </button>

              <button
                type="button"
                disabled={running || scanning || sourceDirs.length === 0}
                onClick={() => void runScan(sourceDirs, includeSubfolders)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#192A30] disabled:opacity-40"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${scanning ? "animate-spin" : ""}`} />
                <span>{t.mergeBtnScan}</span>
              </button>

              <button
                type="button"
                disabled={running || sourceDirs.length === 0}
                onClick={() => setSourceDirs([])}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-40"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.mergeBtnClearSources}</span>
              </button>
            </div>
          </div>

          {sourceDirs.length === 0 ? (
            <div className="py-3 flex flex-col items-center justify-center text-center gap-1 text-xs text-[#475569] dark:text-[#94B4BC]">
              <UploadCloud className="w-5 h-5 opacity-60" />
              <span>{t.mergeSourcesEmpty}</span>
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pt-0.5">
              {sourceDirs.map((dir) => {
                const folderName = dir.replace(/[\\/]+$/, "").split(/[\\/]/).pop() || dir;
                const info = folderCountMap.get(dir.replace(/[\\/]+$/, "").toLowerCase());
                return (
                  <div
                    key={dir}
                    title={dir}
                    className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] text-xs max-w-xs"
                  >
                    <FolderOpen className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#85D1DB] shrink-0" />
                    <span className="font-medium truncate">{folderName}</span>
                    {info && (
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold shrink-0 ${
                          info.exists
                            ? "bg-[#C9FDF2]/70 text-[#0F172A] dark:bg-[#163038] dark:text-[#85D1DB]"
                            : "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-200"
                        }`}
                      >
                        {info.exists
                          ? fmt(t.mergeFilesBadge, { count: info.count })
                          : t.mergeMissingFolder}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removeSourceDir(dir)}
                      aria-label={`Remove ${folderName}`}
                      className="p-0.5 rounded-md text-[#64748B] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Quick manual path paste fallback */}
          <div className="flex items-center gap-1.5 pt-1">
            <input
              type="text"
              value={quickPath}
              onChange={(e) => setQuickPath(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleQuickAdd();
                }
              }}
              placeholder={t.mergeSourcesQuickAddPh}
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#85D1DB]"
            />
            <button
              type="button"
              disabled={!quickPath.trim()}
              onClick={handleQuickAdd}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#192A30] disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.mergeBtnQuickAdd}</span>
            </button>
          </div>
        </div>

        {/* 2. Dynamic Scanned Extension Filter */}
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC]/70 dark:bg-[#0E1619] p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-[#0F766E] dark:text-[#85D1DB]" />
              <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F8FA]">
                {t.mergeFilterTitle}
              </span>
              {scanResult.total_files > 0 && (
                <span className="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-[#B6F2D1]/80 text-[#064E3B] dark:bg-[#10382C] dark:text-[#B6F2D1]">
                  {fmt(t.mergeFilterSelectedCount, {
                    selected: selectedFileCount,
                    total: scanResult.total_files,
                  })}
                </span>
              )}
            </div>

            {scanResult.extensions.length > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedExts(scanResult.extensions.map((e) => e.ext))}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#192A30]"
                >
                  {t.mergeFilterSelectAll}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedExts([])}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
                >
                  {t.mergeFilterClearAll}
                </button>
              </div>
            )}
          </div>

          {scanResult.extensions.length === 0 ? (
            <div className="text-xs text-[#475569] dark:text-[#94B4BC] py-1">
              {t.mergeFilterEmpty}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {scanResult.extensions.map((item) => {
                const checked = selectedExts.includes(item.ext);
                const label = item.ext ? item.ext.toUpperCase() : t.mergeFilterNoExt;
                return (
                  <button
                    key={item.ext || "__no_ext__"}
                    type="button"
                    onClick={() => toggleExt(item.ext)}
                    aria-pressed={checked}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all duration-150 ${
                      checked
                        ? "bg-[#B3EBF2] border-[#85D1DB] text-[#0F172A] dark:bg-[#163038] dark:border-[#85D1DB]/50 dark:text-[#85D1DB]"
                        : "bg-white dark:bg-[#111A1E] border-[#E2E8F0] dark:border-[#1E2D33] text-[#475569] dark:text-[#94B4BC] hover:bg-[#C9FDF2]/30"
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${
                        checked
                          ? "bg-[#0F766E] border-[#0F766E] text-white dark:bg-[#85D1DB] dark:border-[#85D1DB] dark:text-[#0F172A]"
                          : "border-[#CBD5E1] dark:border-[#2A3E46]"
                      }`}
                    >
                      {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                    </span>
                    <span className="font-mono">{label}</span>
                    <span className="px-1.5 py-0.2 rounded-md text-[10px] bg-black/5 dark:bg-white/10">
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 3. Destination Folder & Options */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="md:col-span-2">
            <DropZoneInput
              label={t.mergeLblDestDir}
              value={destDir}
              onChange={setDestDir}
              mode="dir"
              placeholder={t.dropHintFolder}
              dialogTitle={t.mergeLblDestDir}
              browseLabel={t.btnBrowse}
              historyKey="merger_dest"
              recentLabel={t.recentPathsTitle}
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-[#475569] dark:text-[#94B4BC]">
              {t.mergeLblAction}
            </span>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]">
              {(["copy", "move"] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setAction(opt)}
                  className={`py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 ${
                    action === opt
                      ? "bg-[#B3EBF2] text-[#0F172A] dark:bg-[#163038] dark:text-[#85D1DB]"
                      : "text-[#475569] dark:text-[#94B4BC] hover:text-[#0F172A] dark:hover:text-[#F1F8FA]"
                  }`}
                >
                  {opt === "copy" ? t.mergeActCopy : t.mergeActMove}
                </button>
              ))}
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#475569] dark:text-[#94B4BC]">
              {t.mergeLblConflict}
            </span>
            <select
              value={conflict}
              onChange={(e) => setConflict(e.target.value as "rename" | "skip" | "overwrite")}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#85D1DB]"
            >
              <option value="rename">{t.mergeConfRename}</option>
              <option value="skip">{t.mergeConfSkip}</option>
              <option value="overwrite">{t.mergeConfOverwrite}</option>
            </select>
          </label>
        </div>

        <div className="p-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]">
          <ToggleSwitch
            checked={includeSubfolders}
            onChange={setIncludeSubfolders}
            label={t.mergeChkSubfolders}
            description={t.mergeChkSubfoldersHint}
          />
        </div>

        <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#1E2D33] flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={!destDir.trim()}
            onClick={() => backendCall("fs.open_path", { path: destDir }).catch(() => {})}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#192A30] disabled:opacity-40"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>{t.btnOpenFolder}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={running}
              onClick={() => void handlePreview()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#B3EBF2]/70 dark:bg-[#173138] text-[#0F172A] dark:text-[#85D1DB] hover:bg-[#B3EBF2] dark:hover:bg-[#1E404A]"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{t.mergeBtnPreview}</span>
            </button>

            <button
              type="button"
              disabled={running}
              onClick={() => void handleRun()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#85D1DB] text-[#0F172A] hover:brightness-95 disabled:opacity-50 transition-all duration-200 ease-out dark:shadow-[0_0_16px_rgba(133,209,219,0.22)]"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{t.mergeBtnRun}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Accordion Output */}
      <AccordionCard
        title={t.mergeAccordionPreview}
        icon={<Table2 className="w-4 h-4" />}
        badge={totalEntries > 0 ? totalEntries : undefined}
        open={outputOpen}
        onOpenChange={setOutputOpen}
      >
        <div className="space-y-3">
          {totalEntries > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { label: t.mergeStatTotal, val: totalEntries, mint: false },
                { label: t.mergeStatReady, val: readyOrDoneCount, mint: readyOrDoneCount > 0 },
                { label: t.mergeStatSkipped, val: autoOrSkipCount, mint: false },
                { label: t.mergeStatErrors, val: errorCount, mint: false },
              ].map((s, i) => (
                <div
                  key={i}
                  className={`px-3 py-2 rounded-xl border ${
                    s.mint
                      ? "bg-[#B6F2D1]/70 border-[#86E3B4] text-[#064E3B] dark:bg-[#10382C] dark:border-[#1B5744] dark:text-[#B6F2D1]"
                      : "bg-[#F8FAFC] dark:bg-[#0E1619] border-[#E2E8F0] dark:border-[#1E2D33]"
                  }`}
                >
                  <div className="text-lg font-bold leading-tight">{s.val}</div>
                  <div className="text-[11px] opacity-80">{s.label}</div>
                </div>
              ))}
            </div>
          )}

          {status.text && (
            <div
              className={`px-3.5 py-2 rounded-xl text-xs font-medium border ${
                status.kind === "done"
                  ? "bg-[#B6F2D1] text-[#064E3B] border-[#86E3B4]"
                  : status.kind === "error"
                  ? "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-200 border-rose-200 dark:border-rose-800"
                  : "bg-[#C9FDF2]/45 dark:bg-[#162B31] text-[#0F172A] dark:text-[#85D1DB] border-[#85D1DB]/40"
              }`}
            >
              {status.text}
            </div>
          )}

          {running && (
            <div className="h-2 rounded-full bg-[#E2E8F0] dark:bg-[#1E2D33] overflow-hidden">
              <div
                className="h-full bg-[#85D1DB] transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}

          {entries.length === 0 ? (
            <div className="py-6 text-center text-xs text-[#475569] dark:text-[#94B4BC]">
              {t.mergeEmptyPreview}
            </div>
          ) : (
            <div className="max-h-72 overflow-auto rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33]">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="sticky top-0 bg-[#F8FAFC] dark:bg-[#142025] border-b border-[#E2E8F0] dark:border-[#1E2D33] text-[#475569] dark:text-[#94B4BC]">
                  <tr>
                    <th className="py-2 px-2.5">{t.mergeColSource}</th>
                    <th className="py-2 px-2.5">{t.mergeColFile}</th>
                    <th className="py-2 px-2.5">{t.mergeColExt}</th>
                    <th className="py-2 px-2.5">{t.mergeColDestName}</th>
                    <th className="py-2 px-2.5">{t.moverColStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-[#1E2D33]">
                  {entries.map((e, i) => (
                    <tr key={i} className="hover:bg-[#C9FDF2]/25 dark:hover:bg-[#16252B]">
                      <td className="py-2 px-2.5 font-medium">{e.source_folder}</td>
                      <td className="py-2 px-2.5 font-mono text-[11px]">{e.rel_path}</td>
                      <td className="py-2 px-2.5 font-mono text-[11px]">
                        {e.extension ? e.extension.toUpperCase() : "-"}
                      </td>
                      <td className="py-2 px-2.5 font-mono font-semibold">{e.dest_name}</td>
                      <td className="py-2 px-2.5" title={e.error_message || undefined}>
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold ${
                            e.status === "done"
                              ? "bg-[#B6F2D1] text-[#064E3B]"
                              : e.status === "error"
                              ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200"
                              : "bg-[#B3EBF2]/60 text-[#0F172A] dark:bg-[#162C33] dark:text-[#85D1DB]"
                          }`}
                        >
                          {mergeStatusLabel(e.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {logs.length > 0 && (
            <pre className="p-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0B1114] text-[11px] font-mono max-h-36 overflow-y-auto whitespace-pre-wrap">
              {logs.join("\n")}
            </pre>
          )}
        </div>
      </AccordionCard>
    </div>
  );
}
