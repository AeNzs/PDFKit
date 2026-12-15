import { ArrowRight } from "lucide-react";
import type { UiDictionary } from "../lib/i18n";
import { NAV_GROUPS, NAV_TOOLS } from "../lib/navigation";
import type { OpenableToolId } from "../types/app";

interface HomeViewProps {
  t: UiDictionary;
  openTabs: OpenableToolId[];
  onOpenTool: (tool: OpenableToolId) => void;
}

export function HomeView({ t, openTabs, onOpenTool }: HomeViewProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F8FA]">
          {t.homeTitle}
        </h1>
        <p className="text-xs text-[#475569] dark:text-[#94B4BC] mt-1">{t.homeSubtitle}</p>
      </div>

      <div className="space-y-5">
        {NAV_GROUPS.map((group) => {
          const GroupIcon = group.icon;
          return (
            <section key={group.id} className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94B4BC]">
                <GroupIcon className="w-4 h-4 text-[#0F766E] dark:text-[#85D1DB]" />
                <span>{group.getLabel(t)}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {group.tools.map((toolId) => {
                  const def = NAV_TOOLS[toolId];
                  const Icon = def.icon;
                  const isOpen = openTabs.includes(toolId);

                  return (
                    <button
                      key={toolId}
                      type="button"
                      onClick={() => onOpenTool(toolId)}
                      className="group text-left p-4 rounded-2xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] hover:border-[#85D1DB] hover:bg-[#C9FDF2]/30 dark:hover:bg-[#16272D] transition-all duration-200 ease-out shadow-xs flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="p-2 rounded-xl bg-[#B3EBF2]/70 dark:bg-[#163038] text-[#0F172A] dark:text-[#85D1DB] shrink-0">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F8FA] truncate">
                              {def.getLabel(t)}
                            </div>
                          </div>
                        </div>

                        {isOpen && (
                          <span className="shrink-0 px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-[#B6F2D1] text-[#064E3B] dark:bg-[#10382C] dark:text-[#B6F2D1]">
                            {t.homeOpenBadge}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-[#475569] dark:text-[#94B4BC] leading-relaxed">
                        {def.getDesc(t)}
                      </p>

                      <div className="flex items-center gap-1 text-[11px] font-semibold text-[#0F766E] dark:text-[#85D1DB]">
                        <span>{t.homeLaunchHint}</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-1" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
