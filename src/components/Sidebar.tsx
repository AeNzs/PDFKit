import { useEffect, useState } from "react";
import { ChevronDown, Download, PanelLeftClose, PanelLeftOpen, Settings } from "lucide-react";
import { ACCENT_PRESETS } from "../lib/appPrefs";
import { fmt, type UiDictionary } from "../lib/i18n";
import { NAV_GROUPS, NAV_TOOLS } from "../lib/navigation";
import type {
  AccentThemeId,
  AiSettings,
  NavGroupId,
  OpenableToolId,
  SettingsTabId,
  ToolId,
} from "../types/app";

interface SidebarProps {
  t: UiDictionary;
  activeTab: ToolId;
  openTabs: OpenableToolId[];
  onOpenTool: (tool: OpenableToolId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  version: string;
  accent: AccentThemeId;
  aiSettings: AiSettings;
  onOpenSettings: (tab?: SettingsTabId) => void;
  readyUpdateVersion?: string | null;
  downloadingUpdatePct?: number | null;
  onClickReadyUpdate?: () => void;
}

export function Sidebar({
  t,
  activeTab,
  openTabs,
  onOpenTool,
  collapsed,
  onToggleCollapse,
  version,
  accent,
  aiSettings,
  onOpenSettings,
  readyUpdateVersion,
  downloadingUpdatePct,
  onClickReadyUpdate,
}: SidebarProps) {
  const [expandedGroups, setExpandedGroups] = useState<Record<NavGroupId, boolean>>({
    pdf_tools: true,
    file_organizer: true,
    file_utilities: true,
  });

  useEffect(() => {
    if (activeTab === "home") return;
    const def = NAV_TOOLS[activeTab];
    if (def) {
      setExpandedGroups((prev) => (prev[def.groupId] ? prev : { ...prev, [def.groupId]: true }));
    }
  }, [activeTab]);

  const toggleGroup = (groupId: NavGroupId) => {
    if (collapsed) {
      onToggleCollapse();
      setExpandedGroups((prev) => ({ ...prev, [groupId]: true }));
      return;
    }
    setExpandedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const accentSwatch =
    ACCENT_PRESETS.find((p) => p.id === accent)?.primary || ACCENT_PRESETS[0].primary;

  return (
    <aside
      className={`shrink-0 flex flex-col border-r border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] transition-all duration-200 ease-out overflow-hidden ${
        collapsed ? "w-[72px]" : "w-64"
      }`}
    >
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
          className={`p-2 rounded-xl text-[#475569] dark:text-[#94B4BC] hover:bg-brand-tint/50 dark:hover:bg-[#1A2A30] hover:text-[#0F172A] dark:hover:text-[#F1F8FA] transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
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

      <nav className="flex-1 px-2.5 py-1 space-y-2 overflow-y-auto" aria-label={t.navSection}>
        {NAV_GROUPS.map((group) => {
          const GroupIcon = group.icon;
          const groupLabel = group.getLabel(t);
          const isOpen = expandedGroups[group.id];
          const groupHasActive =
            activeTab !== "home" && group.tools.includes(activeTab);

          return (
            <div key={group.id} className="space-y-1">
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                aria-expanded={collapsed ? false : isOpen}
                title={groupLabel}
                className={`w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
                  groupHasActive && (collapsed || !isOpen)
                    ? "bg-brand-soft/65 text-[#0F172A] dark:bg-brand-dark-soft dark:text-brand-primary"
                    : "text-[#475569] dark:text-[#94B4BC] hover:bg-brand-tint/40 dark:hover:bg-brand-dark-hover hover:text-[#0F172A] dark:hover:text-[#F1F8FA]"
                } ${collapsed ? "justify-center px-0" : ""}`}
              >
                <GroupIcon className="w-4 h-4 shrink-0 text-brand-ink dark:text-brand-primary" />
                {!collapsed && (
                  <>
                    <span className="flex-1 truncate">{groupLabel}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ease-out ${
                        isOpen ? "rotate-180" : "rotate-0"
                      }`}
                    />
                  </>
                )}
              </button>

              {!collapsed && (
                <div
                  className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                    isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                  }`}
                >
                  <div className="overflow-hidden min-h-0">
                    <div className="pl-2.5 pr-0.5 py-0.5 space-y-1 border-l border-[#E2E8F0] dark:border-[#1E2D33] ml-3.5">
                      {group.tools.map((toolId) => {
                        const tool = NAV_TOOLS[toolId];
                        const ToolIcon = tool.icon;
                        const label = tool.getLabel(t);
                        const isActive = activeTab === toolId;
                        const isTabOpen = openTabs.includes(toolId);

                        return (
                          <button
                            key={toolId}
                            type="button"
                            onClick={() => onOpenTool(toolId)}
                            title={label}
                            aria-current={isActive ? "page" : undefined}
                            className={`group relative w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12.5px] transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
                              isActive
                                ? "bg-brand-soft text-[#0F172A] font-semibold shadow-xs dark:bg-brand-dark-soft dark:text-brand-primary dark:ring-1 dark:ring-brand-primary/40"
                                : "text-[#0F172A]/85 dark:text-[#CBE4EA] hover:bg-brand-tint/40 dark:hover:bg-brand-dark-hover font-medium"
                            }`}
                          >
                            {!isActive && <ToolIcon className="w-4 h-4 shrink-0 group-hover:scale-105 transition-transform duration-200" />}
                            {isActive && <ToolIcon className="w-4 h-4 shrink-0 scale-105 transition-transform duration-200" />}
                            <span className="flex-1 truncate">{label}</span>
                            {isTabOpen && !isActive && (
                              <span
                                aria-hidden="true"
                                className="w-1.5 h-1.5 rounded-full bg-brand-primary shrink-0"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#E2E8F0] dark:border-[#1E2D33] space-y-2">
        {readyUpdateVersion && onClickReadyUpdate && (
          <button
            type="button"
            onClick={onClickReadyUpdate}
            title={fmt(t.updateSidebarReady, { version: readyUpdateVersion })}
            aria-label={fmt(t.updateSidebarReady, { version: readyUpdateVersion })}
            className={`w-full rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-1.5 bg-[#B6F2D1] text-[#064E3B] dark:bg-[#10382C] dark:text-[#B6F2D1] hover:brightness-95 border border-[#86E3B4] dark:border-[#1D6B52] ${
              collapsed ? "justify-center p-2 w-9 h-9 mx-auto" : "px-2.5 py-2 justify-center"
            }`}
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && (
              <span className="truncate">
                {fmt(t.updateSidebarReady, { version: readyUpdateVersion })}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => onOpenSettings("appearance")}
          title={t.navSettings}
          aria-label={t.navSettings}
          className={`relative w-full rounded-xl text-xs font-semibold border transition-all duration-200 flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary bg-[#F8FAFC] dark:bg-[#142025] border-[#E2E8F0] dark:border-[#1E2D33] text-[#0F172A] dark:text-[#F1F8FA] hover:border-brand-primary hover:bg-brand-tint/35 dark:hover:bg-brand-dark-soft ${
            collapsed ? "justify-center p-2 w-9 h-9 mx-auto" : "px-2.5 py-2 justify-between"
          }`}
        >
          <span className="flex items-center gap-1.5 min-w-0">
            <Settings className="w-3.5 h-3.5 shrink-0 text-brand-ink dark:text-brand-primary" />
            {!collapsed && <span className="truncate">{t.navSettings}</span>}
          </span>
          {!collapsed && (
            <span className="flex items-center gap-1.5 shrink-0">
              {downloadingUpdatePct != null && (
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-brand-primary animate-pulse"
                />
              )}
              <span
                className="w-2.5 h-2.5 rounded-full border border-black/15"
                style={{ backgroundColor: accentSwatch }}
              />
              <span
                className={`w-2 h-2 rounded-full ${
                  aiSettings.has_api_key ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"
                }`}
              />
            </span>
          )}
          {collapsed && downloadingUpdatePct != null && (
            <span
              aria-hidden="true"
              className="absolute top-1 right-1 w-2 h-2 rounded-full bg-brand-primary animate-pulse"
            />
          )}
        </button>

        {!collapsed && (
          <div className="text-[11px] text-center text-[#475569] dark:text-[#94B4BC]">
            v{version}
          </div>
        )}
      </div>
    </aside>
  );
}
