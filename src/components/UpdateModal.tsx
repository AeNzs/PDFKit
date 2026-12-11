import { useEffect, useState } from "react";
import { Download, ExternalLink, X } from "lucide-react";
import { backendCall, exitApp, subscribeProgressEvents } from "../lib/backend";
import type { UiDictionary } from "../lib/i18n";
import type { ReleaseInfo } from "../types/app";

interface UpdateModalProps {
  t: UiDictionary;
  open: boolean;
  currentVersion: string;
  release: ReleaseInfo | null;
  onClose: () => void;
}

export function UpdateModal({
  t,
  open,
  currentVersion,
  release,
  onClose,
}: UpdateModalProps) {
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState<{ cur: number; total: number }>({ cur: 0, total: 0 });
  const [errMsg, setErrMsg] = useState("");

  useEffect(() => {
    if (!open) return;
    let unlisten: (() => void) | undefined;
    subscribeProgressEvents((p) => {
      setProgress({ cur: p.current, total: p.total });
    }).then((fn) => {
      unlisten = fn;
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !downloading) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      unlisten?.();
      window.removeEventListener("keydown", onKey);
    };
  }, [open, downloading, onClose]);

  if (!open || !release) return null;

  const pct =
    progress.total > 0 ? Math.min(100, Math.round((progress.cur * 100) / progress.total)) : 0;

  const handleInstall = async () => {
    if (!release.download_url) return;
    setDownloading(true);
    setErrMsg("");
    try {
      const res = await backendCall<{ status: string }>("updater.download_and_launch", {
        url: release.download_url,
        filename: release.asset_name || "PDFOrganizeTool_Setup.exe",
      });
      if (res.status === "launched") {
        await exitApp();
      }
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/45 dark:bg-black/65 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#85D1DB]/40 dark:border-[#1E2D33] bg-white/95 dark:bg-[#111A1E]/95 backdrop-blur-xl shadow-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F1F8FA]">
            {t.updateTitle} ({release.tag_name})
          </h3>
          <button
            type="button"
            disabled={downloading}
            onClick={onClose}
            className="p-1.5 rounded-xl text-[#475569] hover:bg-rose-500 hover:text-white disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 rounded-2xl bg-[#C9FDF2]/40 dark:bg-[#15272D] border border-[#85D1DB]/40 dark:border-[#1E2D33] flex items-center justify-between text-xs">
          <span>
            {t.updateCurrent}: <b>v{currentVersion}</b>
          </span>
          <span className="px-2.5 py-0.5 rounded-xl bg-[#B6F2D1] text-[#064E3B] font-bold">
            {t.updateLatest}: {release.tag_name}
          </span>
        </div>

        <div className="space-y-1">
          <div className="text-xs font-semibold text-[#475569] dark:text-[#94B4BC]">
            {t.updateNotes}
          </div>
          <pre className="p-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-xs font-sans whitespace-pre-wrap max-h-40 overflow-y-auto text-[#0F172A] dark:text-[#CBE4EA]">
            {release.notes || t.updateNotesEmpty}
          </pre>
        </div>

        {downloading && (
          <div className="space-y-1.5">
            <div className="h-2 rounded-full bg-[#E2E8F0] dark:bg-[#1E2D33] overflow-hidden">
              <div
                className="h-full bg-[#85D1DB] transition-all duration-200"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="text-[11px] font-mono text-[#475569] dark:text-[#94B4BC]">
              {pct}% ({(progress.cur / (1024 * 1024)).toFixed(1)} MB)
            </div>
          </div>
        )}

        {errMsg && (
          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-xs text-rose-700 dark:text-rose-200">
            {errMsg}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            disabled={downloading}
            onClick={() => backendCall("fs.open_path", { path: release.html_url })}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#192B31]"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{t.updateBtnOpenPage}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={downloading}
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33]"
            >
              {t.updateBtnLater}
            </button>
            <button
              type="button"
              disabled={downloading || !release.download_url}
              onClick={handleInstall}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#85D1DB] text-[#0F172A] hover:brightness-95 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.updateBtnNow}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
