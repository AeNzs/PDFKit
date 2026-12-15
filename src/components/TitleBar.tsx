import { useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Copy, Minus, Moon, RefreshCw, Square, Sun, X } from "lucide-react";
import { isTauriRuntime } from "../lib/backend";
import type { UiDictionary } from "../lib/i18n";
import type { LanguageCode, ThemeMode } from "../types/app";

interface TitleBarProps {
  t: UiDictionary;
  breadcrumbGroup?: string;
  breadcrumb: string;
  lang: LanguageCode;
  onLangChange: (lang: LanguageCode) => void;
  theme: ThemeMode;
  onThemeToggle: () => void;
  checkingUpdate: boolean;
  onCheckUpdate: () => void;
}

const LANGS: { code: LanguageCode; label: string }[] = [
  { code: "id", label: "ID" },
  { code: "zh", label: "中文" },
  { code: "en", label: "EN" },
];

export function TitleBar({
  t,
  breadcrumbGroup,
  breadcrumb,
  lang,
  onLangChange,
  theme,
  onThemeToggle,
  checkingUpdate,
  onCheckUpdate,
}: TitleBarProps) {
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

  const langIndex = Math.max(
    0,
    LANGS.findIndex((item) => item.code === lang)
  );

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
      className="h-12 shrink-0 flex items-center justify-between px-3.5 border-b border-[#E2E8F0] dark:border-[#1E2D33] bg-white/90 dark:bg-[#0F171A]/95 backdrop-blur-sm select-none"
    >
      {/* Left: Brand & Module Breadcrumb */}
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

      {/* Right: Sliding-Pill Lang Switcher, Theme, Update & Window Controls */}
      <div className="flex items-center gap-2">
        {/* Animated sliding-pill language switcher */}
        <div
          className="relative grid grid-cols-3 p-0.5 rounded-xl bg-[#F1F5F9] dark:bg-[#162227] border border-[#E2E8F0] dark:border-[#1E2D33] w-[144px]"
          role="group"
          aria-label={t.langLabel}
        >
          <div
            aria-hidden="true"
            className="absolute top-0.5 bottom-0.5 left-0.5 w-[calc((100%-4px)/3)] rounded-[10px] bg-[#85D1DB] shadow-xs transition-transform duration-200 ease-out"
            style={{ transform: `translateX(${langIndex * 100}%)` }}
          />
          {LANGS.map((item) => {
            const active = item.code === lang;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => onLangChange(item.code)}
                className={`relative z-10 py-1 text-[11px] font-semibold rounded-[10px] transition-colors duration-200 ${
                  active
                    ? "text-[#0F172A]"
                    : "text-[#475569] dark:text-[#94B4BC] hover:text-[#0F172A] dark:hover:text-[#F1F8FA]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Theme toggle */}
        <button
          type="button"
          onClick={onThemeToggle}
          title={theme === "dark" ? t.themeLight : t.themeDark}
          aria-label={theme === "dark" ? t.themeLight : t.themeDark}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] text-[#0F172A] dark:text-[#F1F8FA] hover:bg-[#C9FDF2]/45 dark:hover:bg-[#1A292F] transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#85D1DB]"
        >
          {theme === "dark" ? (
            <Sun className="w-3.5 h-3.5 text-[#85D1DB]" />
          ) : (
            <Moon className="w-3.5 h-3.5 text-[#475569]" />
          )}
          <span className="hidden sm:inline">
            {theme === "dark" ? t.themeLight : t.themeDark}
          </span>
        </button>

        {/* Check Update */}
        <button
          type="button"
          disabled={checkingUpdate}
          onClick={onCheckUpdate}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] text-[#0F172A] dark:text-[#F1F8FA] hover:bg-[#C9FDF2]/45 dark:hover:bg-[#1A292F] disabled:opacity-50 transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#85D1DB]"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdate ? "animate-spin text-[#0F766E] dark:text-[#85D1DB]" : ""}`} />
          <span className="hidden md:inline">
            {checkingUpdate ? t.btnCheckingUpdate : t.btnCheckUpdate}
          </span>
        </button>

        <div className="w-px h-5 bg-[#E2E8F0] dark:bg-[#1E2D33] mx-0.5" />

        {/* Frameless Window Controls */}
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
      </div>
    </header>
  );
}
