import { useEffect, useRef, useState } from "react";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { Clock, FileText, FolderOpen, Trash2, UploadCloud, X } from "lucide-react";
import {
  isTauriRuntime,
  pickFileDialog,
  pickFolderDialog,
} from "../lib/backend";
import {
  clearRecentPaths,
  getRecentPaths,
  pushRecentPath,
} from "../lib/recentPaths";

interface DropZoneInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  mode: "file" | "dir" | "pdf_any";
  placeholder?: string;
  extensions?: string[];
  dialogTitle?: string;
  folderDialogTitle?: string;
  browseLabel?: string;
  fileBtnLabel?: string;
  folderBtnLabel?: string;
  disabled?: boolean;
  badge?: string;
  historyKey?: string;
  recentLabel?: string;
}

export function DropZoneInput({
  label,
  value,
  onChange,
  mode,
  placeholder,
  extensions = [],
  dialogTitle = "Select",
  folderDialogTitle,
  browseLabel = "Browse...",
  fileBtnLabel = "File",
  folderBtnLabel = "Folder",
  disabled = false,
  badge,
  historyKey,
  recentLabel = "Recent",
}: DropZoneInputProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [recentPaths, setRecentPaths] = useState<string[]>(() =>
    historyKey ? getRecentPaths(historyKey) : []
  );

  useEffect(() => {
    if (historyKey) {
      setRecentPaths(getRecentPaths(historyKey));
    }
  }, [historyKey]);

  useEffect(() => {
    if (!historyOpen) return;
    const onDocDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setHistoryOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setHistoryOpen(false);
    };
    document.addEventListener("mousedown", onDocDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [historyOpen]);

  const recordPath = (nextPath: string) => {
    if (historyKey && nextPath.trim()) {
      setRecentPaths(pushRecentPath(historyKey, nextPath));
    }
  };

  useEffect(() => {
    if (!isTauriRuntime() || disabled) return;
    let unlisten: (() => void) | undefined;

    getCurrentWebview()
      .onDragDropEvent((event) => {
        const el = containerRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const payload = event.payload;

        if (payload.type === "over" || payload.type === "enter") {
          const { x, y } = payload.position;
          const inside =
            x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
          setDragOver(inside);
        } else if (payload.type === "leave") {
          setDragOver(false);
        } else if (payload.type === "drop") {
          setDragOver(false);
          const { x, y } = payload.position;
          const inside =
            x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
          if (!inside || !payload.paths?.length) return;
          const dropped = payload.paths[0];
          if (mode === "file" && extensions.length > 0) {
            const ok = extensions.some((ext) =>
              dropped.toLowerCase().endsWith(`.${ext.toLowerCase()}`)
            );
            if (!ok) return;
          }
          onChange(dropped);
          recordPath(dropped);
        }
      })
      .then((fn) => {
        unlisten = fn;
      })
      .catch(() => {});

    return () => {
      if (unlisten) unlisten();
    };
  }, [disabled, extensions, historyKey, mode, onChange]);

  const handleBrowseFile = async () => {
    if (disabled) return;
    const picked = await pickFileDialog(dialogTitle, extensions, value || undefined);
    if (picked) {
      onChange(picked);
      recordPath(picked);
    }
  };

  const handleBrowseFolder = async () => {
    if (disabled) return;
    const picked = await pickFolderDialog(folderDialogTitle || dialogTitle, value || undefined);
    if (picked) {
      onChange(picked);
      recordPath(picked);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative ${disabled ? "opacity-50 pointer-events-none" : ""}`}
    >
      <div className="flex items-center justify-between mb-1.5 gap-2">
        <label className="text-xs font-semibold text-[#475569] dark:text-[#94B4BC] truncate">
          {label}
        </label>
        {badge && (
          <span className="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-[#B6F2D1] text-[#064E3B] dark:bg-[#10382C] dark:text-[#B6F2D1] shrink-0">
            {badge}
          </span>
        )}
      </div>

      <div
        className={`group flex items-center gap-1.5 p-1.5 rounded-xl border transition-all duration-200 ease-out ${
          dragOver
            ? "border-brand-primary bg-brand-tint/50 dark:bg-[#173036] ring-2 ring-brand-primary/40"
            : "border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] hover:border-brand-primary/70 hover:bg-brand-tint/25 dark:hover:bg-[#142025]"
        }`}
      >
        <div className="pl-2 text-[#475569] dark:text-[#94B4BC] shrink-0">
          {dragOver ? (
            <UploadCloud className="w-4 h-4 text-[#0F172A] dark:text-brand-primary" />
          ) : mode === "dir" ? (
            <FolderOpen className="w-4 h-4" />
          ) : (
            <FileText className="w-4 h-4" />
          )}
        </div>

        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => recordPath(value)}
          placeholder={placeholder}
          disabled={disabled}
          className="flex-1 min-w-0 bg-transparent text-xs font-mono text-[#0F172A] dark:text-[#F1F8FA] placeholder:font-sans placeholder:text-[#64748B] dark:placeholder:text-[#6B8B94] focus:outline-none py-1.5 px-1"
        />

        {historyKey && recentPaths.length > 0 && (
          <button
            type="button"
            onClick={() => setHistoryOpen((o) => !o)}
            title={recentLabel}
            aria-label={recentLabel}
            className={`p-1 rounded-lg transition-colors ${
              historyOpen
                ? "bg-brand-soft text-[#0F172A] dark:bg-[#173138] dark:text-brand-primary"
                : "text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F1F8FA] hover:bg-[#E2E8F0]/70 dark:hover:bg-[#1E2D33]"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
          </button>
        )}

        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Clear path"
            className="p-1 rounded-lg text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F1F8FA] hover:bg-[#E2E8F0]/70 dark:hover:bg-[#1E2D33] transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}

        {mode === "pdf_any" ? (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleBrowseFile}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-[#162227] border border-[#E2E8F0] dark:border-[#24373E] text-[#0F172A] dark:text-[#F1F8FA] hover:bg-brand-soft/60 dark:hover:bg-[#1D343C] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{fileBtnLabel}</span>
            </button>
            <button
              type="button"
              onClick={handleBrowseFolder}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-[#162227] border border-[#E2E8F0] dark:border-[#24373E] text-[#0F172A] dark:text-[#F1F8FA] hover:bg-brand-soft/60 dark:hover:bg-[#1D343C] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{folderBtnLabel}</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={mode === "dir" ? handleBrowseFolder : handleBrowseFile}
            className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-[#162227] border border-[#E2E8F0] dark:border-[#24373E] text-[#0F172A] dark:text-[#F1F8FA] hover:bg-brand-soft/60 dark:hover:bg-[#1D343C] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
          >
            {browseLabel}
          </button>
        )}
      </div>

      {historyOpen && historyKey && recentPaths.length > 0 && (
        <div className="absolute left-0 right-0 mt-1.5 z-40 rounded-xl border border-brand-primary/45 dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] shadow-lg p-1.5 space-y-0.5">
          <div className="flex items-center justify-between px-2 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94B4BC]">
            <span>{recentLabel}</span>
            <button
              type="button"
              onClick={() => {
                clearRecentPaths(historyKey);
                setRecentPaths([]);
                setHistoryOpen(false);
              }}
              className="p-0.5 rounded hover:text-rose-500 transition-colors"
              title="Clear"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
          {recentPaths.map((rp) => (
            <button
              key={rp}
              type="button"
              onClick={() => {
                onChange(rp);
                recordPath(rp);
                setHistoryOpen(false);
              }}
              className="w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-mono text-[#0F172A] dark:text-[#F1F8FA] hover:bg-brand-tint/50 dark:hover:bg-[#16282E] truncate transition-colors"
              title={rp}
            >
              {rp}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
