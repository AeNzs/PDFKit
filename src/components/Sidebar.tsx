import {
  FileSignature,
  FileSpreadsheet,
  FolderInput,
  PanelLeftClose,
  PanelLeftOpen,
  Workflow,
} from "lucide-react";
import type { UiDictionary } from "../lib/i18n";
import type { ModuleId } from "../types/app";

interface SidebarProps {
  t: UiDictionary;
  activeModule: ModuleId;
  onSelectModule: (mod: ModuleId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  version: string;
  watermark: string;
}

export function Sidebar({
  t,
  activeModule,
  onSelectModule,
  collapsed,
  onToggleCollapse,
  version,
  watermark,
}: SidebarProps) {
  const items: { id: ModuleId; short: string; label: string; icon: typeof FileSignature }[] = [
    { id: "pdf_sign", short: "01", label: t.navPdfSign, icon: FileSignature },
    { id: "file_mover", short: "02", label: t.navFileMover, icon: FolderInput },
    { id: "list_export", short: "03", label: t.navListExport, icon: FileSpreadsheet },
    { id: "logic_mapper", short: "04", label: t.navLogicMapper, icon: Workflow },
  ];

  return (
    <aside
      className={`shrink-0 flex flex-col border-r border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] transition-all duration-200 ease-out overflow-hidden ${
        collapsed ? "w-[72px]" : "w-64"
      }`}
    >
      {/* Top section + collapse button */}
      <div className="px-3 pt-3.5 pb-2 flex items-center justify-between gap-2">
        {!collapsed && (
          <span className="text-[11px] font-semibold tracking-wider uppercase text-[#475569] dark:text-[#94B4BC] px-2 truncate">
            {t.navSection}
          </span>
        )}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!collapsed}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={`p-2 rounded-xl text-[#475569] dark:text-[#94B4BC] hover:bg-[#C9FDF2]/50 dark:hover:bg-[#1A2A30] hover:text-[#0F172A] dark:hover:text-[#F1F8FA] transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#85D1DB] ${
            collapsed ? "mx-auto" : "ml-auto"
          }`}
        >
          {collapsed ? (
            <PanelLeftOpen className="w-4 h-4" />
          ) : (
            <PanelLeftClose className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Navigation items */}
      <nav className="flex-1 px-2.5 py-1 space-y-1.5" aria-label={t.navSection}>
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.id === activeModule;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectModule(item.id)}
              title={item.label}
              aria-current={active ? "page" : undefined}
              className={`group relative w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#85D1DB] ${
                active
                  ? "bg-[#B3EBF2] text-[#0F172A] font-semibold shadow-xs dark:bg-[#163038] dark:text-[#85D1DB] dark:ring-1 dark:ring-[#85D1DB]/40"
                  : "text-[#0F172A]/80 dark:text-[#CBE4EA] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#17252A] font-medium"
              } ${collapsed ? "justify-center px-0" : ""}`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#0F172A] dark:bg-[#85D1DB]"
                />
              )}
              <Icon
                className={`w-[18px] h-[18px] shrink-0 transition-transform duration-200 ${
                  active ? "scale-105" : "group-hover:scale-105"
                }`}
              />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Footer: version + watermark */}
      <div className="p-3 border-t border-[#E2E8F0] dark:border-[#1E2D33] space-y-2">
        {!collapsed && (
          <div className="text-[11px] text-center text-[#475569] dark:text-[#94B4BC]">
            v{version}
          </div>
        )}
        <div
          title={watermark}
          className="px-2.5 py-1.5 rounded-xl text-center text-xs font-semibold bg-[#C9FDF2]/55 dark:bg-[#14252A] text-[#0F172A] dark:text-[#85D1DB] border border-[#85D1DB]/60 dark:border-[#85D1DB]/30 truncate"
        >
          {collapsed ? watermark.replace(/^by\s+/i, "") : watermark}
        </div>
      </div>
    </aside>
  );
}
