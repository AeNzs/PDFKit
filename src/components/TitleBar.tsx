import { useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Copy, Minus, Square, X } from "lucide-react";
import { isTauriRuntime } from "../lib/backend";
import type { UiDictionary } from "../lib/i18n";

interface TitleBarProps {
  t: UiDictionary;
  breadcrumbGroup?: string;
  breadcrumb: string;
}

export function TitleBar({ t, breadcrumbGroup, breadcrumb }: TitleBarProps) {
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    const win = getCurrentWindow();
    win.isMaximized().then(setMaximized).catch(() => {});
    let unlisten: (() => void) | undefined;
    win
      .onResized(() => {
        win.isMaximized().then(setMaximized).catch(() => {});
      })
      .then((fn) => {
        unlisten = fn;
      })
      .catch(() => {});
    return () => {
      if (unlisten) unlisten();
    };
  }, []);

  const handleMinimize = () => {
    if (isTauriRuntime()) getCurrentWindow().minimize().catch(() => {});
  };
  const handleToggleMax = () => {
    if (isTauriRuntime()) getCurrentWindow().toggleMaximize().catch(() => {});
  };
  const handleClose = () => {
    if (isTauriRuntime()) getCurrentWindow().close().catch(() => {});
  };

  return (
    <header
      data-tauri-drag-region
      onDoubleClick={handleToggleMax}
      className="h-12 shrink-0 flex items-center justify-between px-3.5 border-b border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#0F171A] select-none"
    >
      <div data-tauri-drag-region className="flex items-center gap-2.5 min-w-0">
        <img
          src="/applogo.png"
          alt={t.appTitle}
          width={22}
          height={22}
          className="w-5.5 h-5.5 rounded-md object-contain pointer-events-none"
        />
        <span
          data-tauri-drag-region
          className="text-sm font-bold tracking-tight text-[#0F172A] dark:text-[#F1F8FA]"
        >
          {t.appTitle}
        </span>
        <span className="text-[#CBD5E1] dark:text-[#2A3E46] text-xs">/</span>
        {breadcrumbGroup && (
          <>
            <span
              data-tauri-drag-region
              className="text-xs font-medium text-[#475569] dark:text-[#94B4BC] truncate"
            >
              {breadcrumbGroup}
            </span>
            <span className="text-[#CBD5E1] dark:text-[#2A3E46] text-xs">/</span>
          </>
        )}
        <span
          data-tauri-drag-region
          className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F8FA] truncate"
        >
          {breadcrumb}
        </span>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={handleMinimize}
          aria-label="Minimize"
          className="w-8 h-8 inline-flex items-center justify-center rounded-xl text-[#475569] dark:text-[#94B4BC] hover:bg-[#E2E8F0]/70 dark:hover:bg-[#1E2D33] hover:text-[#0F172A] dark:hover:text-[#F1F8FA] transition-all duration-150"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleToggleMax}
          aria-label={maximized ? "Restore" : "Maximize"}
          className="w-8 h-8 inline-flex items-center justify-center rounded-xl text-[#475569] dark:text-[#94B4BC] hover:bg-[#E2E8F0]/70 dark:hover:bg-[#1E2D33] hover:text-[#0F172A] dark:hover:text-[#F1F8FA] transition-all duration-150"
        >
          {maximized ? <Copy className="w-3.5 h-3.5" /> : <Square className="w-3 h-3" />}
        </button>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close"
          className="w-8 h-8 inline-flex items-center justify-center rounded-xl text-[#475569] dark:text-[#94B4BC] hover:bg-rose-500 hover:text-white transition-all duration-150"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
}
