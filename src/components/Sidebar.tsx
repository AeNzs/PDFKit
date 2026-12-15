import { useEffect, useState } from "react";
import { ChevronDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { backendCall, isTauriRuntime } from "../lib/backend";
import type { UiDictionary } from "../lib/i18n";
import { NAV_GROUPS, NAV_TOOLS } from "../lib/navigation";
import type { NavGroupId, OpenableToolId, ToolId } from "../types/app";

interface SidebarProps {
  t: UiDictionary;
  activeTab: ToolId;
  openTabs: OpenableToolId[];
  onOpenTool: (tool: OpenableToolId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  version: string;
  repo: string;
}

const INSTAGRAM_URL = "https://www.instagram.com/anenz2/";

function GithubLogo() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="w-3.5 h-3.5 shrink-0"
    >
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55 0-.27-.01-1.17-.02-2.12-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.76 2.69 1.25 3.35.95.1-.74.4-1.25.72-1.53-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 2.88-.39c.98 0 1.96.13 2.88.39 2.2-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.66.79.55A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

function InstagramLogo() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="w-3.5 h-3.5 shrink-0"
    >
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function Sidebar({
  t,
  activeTab,
  openTabs,
  onOpenTool,
  collapsed,
  onToggleCollapse,
  version,
  repo,
}: SidebarProps) {
  const [expandedGroups, setExpandedGroups] = useState<Record<NavGroupId, boolean>>({
    pdf_tools: true,
    file_organizer: true,
    file_utilities: true,
  });

  // Auto-expand parent group when activeTab changes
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

  const githubOwner = (repo || "AeNzs/PDFKit").split("/")[0] || "AeNzs";
  const githubUrl = `https://github.com/${githubOwner}`;

  const openExternalUrl = (url: string) => {
    if (isTauriRuntime()) {
      backendCall("fs.open_path", { path: url }).catch(() => {
        window.open(url, "_blank", "noopener,noreferrer");
      });
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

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

      {/* Collapsible Dropdown Groups */}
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
                className={`w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#85D1DB] ${
                  groupHasActive && (collapsed || !isOpen)
                    ? "bg-[#B3EBF2]/65 text-[#0F172A] dark:bg-[#163038] dark:text-[#85D1DB]"
                    : "text-[#475569] dark:text-[#94B4BC] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#17252A] hover:text-[#0F172A] dark:hover:text-[#F1F8FA]"
                } ${collapsed ? "justify-center px-0" : ""}`}
              >
                <GroupIcon className="w-4 h-4 shrink-0 text-[#0F766E] dark:text-[#85D1DB]" />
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
                            className={`group relative w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12.5px] transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#85D1DB] ${
                              isActive
                                ? "bg-[#B3EBF2] text-[#0F172A] font-semibold shadow-xs dark:bg-[#163038] dark:text-[#85D1DB] dark:ring-1 dark:ring-[#85D1DB]/40"
                                : "text-[#0F172A]/85 dark:text-[#CBE4EA] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#17252A] font-medium"
                            }`}
                          >
                            {isActive && (
                              <span
                                aria-hidden="true"
                                className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-[#0F172A] dark:bg-[#85D1DB]"
                              />
                            )}
                            <ToolIcon
                              className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                                isActive ? "scale-105" : "group-hover:scale-105"
                              }`}
                            />
                            <span className="flex-1 truncate">{label}</span>
                            {isTabOpen && !isActive && (
                              <span
                                aria-hidden="true"
                                className="w-1.5 h-1.5 rounded-full bg-[#85D1DB] shrink-0"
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

      {/* Footer: version + social links */}
      <div className="p-3 border-t border-[#E2E8F0] dark:border-[#1E2D33] space-y-2">
        {!collapsed && (
          <div className="text-[11px] text-center text-[#475569] dark:text-[#94B4BC]">
            v{version}
          </div>
        )}
        <div className={collapsed ? "flex flex-col items-center gap-1.5" : "grid grid-cols-2 gap-1.5"}>
          <button
            type="button"
            onClick={() => openExternalUrl(githubUrl)}
            title={`GitHub (${githubOwner})`}
            aria-label={`GitHub (${githubOwner})`}
            className={`rounded-xl text-xs font-semibold bg-[#C9FDF2]/55 dark:bg-[#14252A] hover:bg-[#B3EBF2] dark:hover:bg-[#163038] text-[#0F172A] dark:text-[#85D1DB] border border-[#85D1DB]/55 dark:border-[#85D1DB]/30 transition-all duration-200 flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#85D1DB] ${
              collapsed ? "p-2 w-9 h-9" : "px-2 py-1.5"
            }`}
          >
            <GithubLogo />
            {!collapsed && <span>GitHub</span>}
          </button>

          <button
            type="button"
            onClick={() => openExternalUrl(INSTAGRAM_URL)}
            title="Instagram (@anenz2)"
            aria-label="Instagram (@anenz2)"
            className={`rounded-xl text-xs font-semibold bg-[#C9FDF2]/55 dark:bg-[#14252A] hover:bg-[#B3EBF2] dark:hover:bg-[#163038] text-[#0F172A] dark:text-[#85D1DB] border border-[#85D1DB]/55 dark:border-[#85D1DB]/30 transition-all duration-200 flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#85D1DB] ${
              collapsed ? "p-2 w-9 h-9" : "px-2 py-1.5"
            }`}
          >
            <InstagramLogo />
            {!collapsed && <span>IG</span>}
          </button>
        </div>
      </div>
    </aside>
  );
}
