import { useEffect, useState } from "react";
import { relaunch } from "@tauri-apps/plugin-process";
import type { Update } from "@tauri-apps/plugin-updater";
import { Download, ExternalLink, X } from "lucide-react";
import { backendCall, exitApp, subscribeProgressEvents } from "../lib/backend";
import type { UiDictionary } from "../lib/i18n";
import type { ReleaseInfo } from "../types/app";

interface UpdateModalProps {
  t: UiDictionary;
  open: boolean;
  currentVersion: string;
  repo?: string;
  nativeUpdate?: Update | null;
  release: ReleaseInfo | null;
  updateReady?: boolean;
  onInstallReady?: () => Promise<void>;
  onClose: () => void;
}

export function UpdateModal({
  t,
  open,
  currentVersion,
  repo,
  nativeUpdate,
  release,
  updateReady = false,
  onInstallReady,
  onClose,
}: UpdateModalProps) {
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState<{ cur: number; total: number }>({ cur: 0, total: 0 });
  const [errMsg, setErrMsg] = useState("");

  useEffect(() => {
    if (!open) return;
    setProgress({ cur: 0, total: 0 });
    setErrMsg("");

    let unlisten: (() => void) | undefined;
    if (!nativeUpdate) {
      subscribeProgressEvents((p) => {
        setProgress({ cur: p.current, total: p.total });
      }).then((fn) => {
        unlisten = fn;
      });
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !downloading) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      unlisten?.();
      window.removeEventListener("keydown", onKey);
    };
  }, [open, nativeUpdate, downloading, onClose]);

  if (!open || (!nativeUpdate && !release)) return null;

  const tagLabel = nativeUpdate
    ? nativeUpdate.version.startsWith("v")
      ? nativeUpdate.version
      : `v${nativeUpdate.version}`
    : release!.tag_name;
  const notes = (nativeUpdate ? nativeUpdate.body : release?.notes) || t.updateNotesEmpty;
  const releasePageUrl =
    release?.html_url || `https://github.com/${repo || "AeNzs/PDFKit"}/releases/latest`;
  const canInstall = Boolean(nativeUpdate || release?.download_url);

  const hasKnownTotal = progress.total > 0;
  const pct = hasKnownTotal ? Math.min(100, Math.round((progress.cur * 100) / progress.total)) : 0;

  const handleInstall = async () => {
    if (!canInstall) return;
    setDownloading(true);
    setErrMsg("");
    setProgress({ cur: 0, total: 0 });
    try {
      if (nativeUpdate && updateReady) {
        if (onInstallReady) {
          await onInstallReady();
        } else {
          await nativeUpdate.install();
          await relaunch();
        }
        return;
      }
      if (nativeUpdate) {
        let downloaded = 0;
        let total = 0;
        await nativeUpdate.downloadAndInstall((event) => {
          if (event.event === "Started") {
            total = event.data.contentLength ?? 0;
            downloaded = 0;
            setProgress({ cur: 0, total });
          } else if (event.event === "Progress") {
            downloaded += event.data.chunkLength;
            setProgress({ cur: downloaded, total });
          } else if (event.event === "Finished") {
            setProgress((prev) => ({
              cur: prev.total > 0 ? prev.total : prev.cur,
              total: prev.total,
            }));
          }
        });
        await relaunch();
      } else if (release?.download_url) {
        const res = await backendCall<{ status: string }>("updater.download_and_launch", {
          url: release.download_url,
          filename: release.asset_name || "Waresuite_Setup.exe",
        });
        if (res.status === "launched") {
          await exitApp();
        }
      }
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/45 dark:bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-2xl border border-brand-primary/40 dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] shadow-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F1F8FA]">
            {t.updateTitle} ({tagLabel})
          </h3>
          <button
            type="button"
            disabled={downloading}
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-xl text-[#475569] hover:bg-rose-500 hover:text-white disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 rounded-2xl bg-brand-tint/40 dark:bg-[#15272D] border border-brand-primary/40 dark:border-[#1E2D33] flex items-center justify-between text-xs">
          <span>
            {t.updateCurrent}: <b>v{currentVersion}</b>
          </span>
          <span className="px-2.5 py-0.5 rounded-xl bg-[#B6F2D1] text-[#064E3B] font-bold">
            {t.updateLatest}: {tagLabel}
          </span>
        </div>

        {updateReady && !downloading && (
          <div className="p-2.5 rounded-xl bg-[#B6F2D1]/45 dark:bg-[#10382C] border border-[#86E3B4]/70 dark:border-[#1D6B52] text-xs font-medium text-[#064E3B] dark:text-[#B6F2D1]">
            {t.updateReadyDesc}
          </div>
        )}

        <div className="space-y-1">
          <div className="text-xs font-semibold text-[#475569] dark:text-[#94B4BC]">
            {t.updateNotes}
          </div>
          <pre className="p-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-xs font-sans whitespace-pre-wrap max-h-40 overflow-y-auto text-[#0F172A] dark:text-[#CBE4EA]">
            {notes}
          </pre>
        </div>

        {downloading && (
          <div className="space-y-1.5">
            <div className="h-2 rounded-full bg-[#E2E8F0] dark:bg-[#1E2D33] overflow-hidden">
              {hasKnownTotal ? (
                <div
                  className="h-full bg-brand-primary transition-all duration-200"
                  style={{ width: `${pct}%` }}
                />
              ) : (
                <div className="h-full w-2/5 bg-brand-primary animate-pulse rounded-full" />
              )}
            </div>
            <div className="text-[11px] font-mono text-[#475569] dark:text-[#94B4BC]">
              {hasKnownTotal
                ? `${pct}% (${(progress.cur / (1024 * 1024)).toFixed(1)} MB)`
                : `${(progress.cur / (1024 * 1024)).toFixed(1)} MB`}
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
            onClick={() => backendCall("fs.open_path", { path: releasePageUrl })}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-brand-tint/40 dark:hover:bg-[#192B31]"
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
              disabled={downloading || !canInstall}
              onClick={handleInstall}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-brand-primary text-[#0F172A] hover:brightness-95 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {updateReady
                  ? downloading
                    ? t.updateInstalling
                    : t.updateBtnYesInstall
                  : t.updateBtnNow}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
