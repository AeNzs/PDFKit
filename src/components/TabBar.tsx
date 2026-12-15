import { Home, X } from "lucide-react";
import type { UiDictionary } from "../lib/i18n";
import { NAV_TOOLS } from "../lib/navigation";
import type { OpenableToolId, ToolId } from "../types/app";

interface TabBarProps {
  t: UiDictionary;
  openTabs: OpenableToolId[];
  activeTab: ToolId;
  onSelectTab: (tab: ToolId) => void;
  onCloseTab: (tab: OpenableToolId) => void;
  onCloseAll: () => void;
}

export function TabBar({
  t,
  openTabs,
  activeTab,
  onSelectTab,
  onCloseTab,
  onCloseAll,
}: TabBarProps) {
  const isHomeActive = activeTab === "home";

  return (
    <div className="h-10 shrink-0 flex items-center gap-1 px-3 border-b border-[#E2E8F0] dark:border-[#1E2D33] bg-white/80 dark:bg-[#0F171A]/90 select-none">
      {/* Pinned Home tab */}
      <button
        type="button"
        onClick={() => onSelectTab("home")}
        className={`relative shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
          isHomeActive
            ? "bg-[#B3EBF2] text-[#0F172A] dark:bg-[#163038] dark:text-[#85D1DB] shadow-xs"
            : "text-[#475569] dark:text-[#94B4BC] hover:bg-[#C9FDF2]/45 dark:hover:bg-[#17252A] hover:text-[#0F172A] dark:hover:text-[#F1F8FA]"
        }`}
      >
        <Home className="w-3.5 h-3.5" />
        <span>{t.navHome}</span>
      </button>

      {openTabs.length > 0 && (
        <div className="w-px h-4 bg-[#E2E8F0] dark:bg-[#1E2D33] mx-1 shrink-0" />
      )}

      {/* Open tool tabs */}
      <div className="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto">
        {openTabs.map((tabId) => {
          const def = NAV_TOOLS[tabId];
          if (!def) return null;
          const Icon = def.icon;
          const label = def.getLabel(t);
          const isActive = activeTab === tabId;

          return (
            <div
              key={tabId}
              role="tab"
              aria-selected={isActive}
              tabIndex={0}
              onClick={() => onSelectTab(tabId)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectTab(tabId);
                }
              }}
              onMouseDown={(e) => {
                if (e.button === 1) {
                  e.preventDefault();
                  onCloseTab(tabId);
                }
              }}
              className={`group relative shrink-0 inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1.5 rounded-xl text-xs cursor-pointer transition-all duration-150 max-w-[210px] ${
                isActive
                  ? "bg-[#B3EBF2]/85 text-[#0F172A] font-semibold dark:bg-[#163038] dark:text-[#85D1DB] ring-1 ring-[#85D1DB]/60 dark:ring-[#85D1DB]/40"
                  : "bg-[#F8FAFC] dark:bg-[#131E23] text-[#475569] dark:text-[#94B4BC] hover:bg-[#C9FDF2]/45 dark:hover:bg-[#17252A] hover:text-[#0F172A] dark:hover:text-[#F1F8FA] border border-[#E2E8F0]/80 dark:border-[#1E2D33]"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{label}</span>
              <button
                type="button"
                aria-label={`Close ${label}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTab(tabId);
                }}
                className={`p-0.5 rounded-lg transition-colors ${
                  isActive
                    ? "hover:bg-[#0F172A]/10 dark:hover:bg-[#85D1DB]/20 text-[#0F172A] dark:text-[#85D1DB]"
                    : "opacity-60 group-hover:opacity-100 hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-400"
                }`}
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>

      {openTabs.length > 1 && (
        <button
          type="button"
          onClick={onCloseAll}
          className="shrink-0 px-2.5 py-1 rounded-xl text-[11px] font-medium text-[#475569] dark:text-[#94B4BC] hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-300 transition-colors"
        >
          {t.tabCloseAll}
        </button>
      )}
    </div>
  );
}
