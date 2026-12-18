import { useEffect, useMemo, useState } from "react";
import { Clock, FolderOpen, Palette, Sparkles, Star } from "lucide-react";
import { ACCENT_PRESETS } from "../lib/appPrefs";
import type { UiDictionary } from "../lib/i18n";
import { NAV_GROUPS, NAV_TOOLS } from "../lib/navigation";
import { listAllRecentEntries } from "../lib/recentPaths";
import type { AccentThemeId, AiSettings, OpenableToolId, SettingsTabId } from "../types/app";

interface HomeViewProps {
  t: UiDictionary;
  openTabs: OpenableToolId[];
  pinnedTools: OpenableToolId[];
  accent: AccentThemeId;
  aiSettings: AiSettings;
  onTogglePin: (tool: OpenableToolId) => void;
  onOpenTool: (tool: OpenableToolId) => void;
  onOpenRecent: (historyKey: string, tool: OpenableToolId, path: string) => void;
  onOpenSettings: (tab: SettingsTabId) => void;
}

const HISTORY_KEY_TO_TOOL: Record<string, OpenableToolId> = {
  pdf_source: "pdf_sign",
  pdf_output: "pdf_sign",
  excel_source: "excel_to_pdf",
  excel_output: "excel_to_pdf",
  mover_root: "file_mover",
  logic_root: "logic_mapper",
  merger_dest: "folder_merger",
  export_target: "list_export",
  rename_target: "bulk_rename",
  contract_source: "contract_extractor",
};

function getAccentName(t: UiDictionary, id: AccentThemeId): string {
  switch (id) {
    case "aqua":
      return t.accentAqua;
    case "rose":
      return t.accentRose;
    case "sand":
      return t.accentSand;
    case "sage":
      return t.accentSage;
    case "violet":
      return t.accentViolet;
    case "stone":
      return t.accentStone;
  }
}

function getBaseName(p: string): string {
  const cleaned = p.replace(/[\\/]+$/, "");
  const parts = cleaned.split(/[\\/]/).filter(Boolean);
  return parts[parts.length - 1] || p;
}

export function HomeView({
  t,
  openTabs,
  pinnedTools,
  accent,
  aiSettings,
  onTogglePin,
  onOpenTool,
  onOpenRecent,
  onOpenSettings,
}: HomeViewProps) {
  const [recentRaw, setRecentRaw] = useState<{ key: string; path: string }[]>(() =>
    listAllRecentEntries()
  );

  useEffect(() => {
    const refresh = () => setRecentRaw(listAllRecentEntries());
    refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [openTabs]);

  const recentItems = useMemo(() => {
    const seen = new Set<string>();
    const items: { key: string; toolId: OpenableToolId; path: string }[] = [];
    for (const entry of recentRaw) {
      const toolId = HISTORY_KEY_TO_TOOL[entry.key];
      if (!toolId) continue;
      const dedupSig = `${toolId}::${entry.path.toLowerCase()}`;
      if (seen.has(dedupSig)) continue;
      seen.add(dedupSig);
      items.push({ key: entry.key, toolId, path: entry.path });
      if (items.length >= 6) break;
    }
    return items;
  }, [recentRaw]);

  const accentSwatch =
    ACCENT_PRESETS.find((p) => p.id === accent)?.primary || ACCENT_PRESETS[0].primary;

  const renderToolCard = (toolId: OpenableToolId, compact = false) => {
    const def = NAV_TOOLS[toolId];
    const Icon = def.icon;
    const isOpen = openTabs.includes(toolId);
    const isPinned = pinnedTools.includes(toolId);

    return (
      <div
        key={`${compact ? "pin" : "all"}-${toolId}`}
        className="group relative rounded-2xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] hover:border-brand-primary hover:bg-brand-tint/30 dark:hover:bg-brand-dark-hover transition-all duration-200 ease-out shadow-xs"
      >
        <button
          type="button"
          onClick={() => onOpenTool(toolId)}
          className={`w-full h-full text-left flex flex-col justify-between gap-2.5 rounded-2xl ${
            compact ? "p-3.5 pr-11" : "p-4 pr-11"
          }`}
        >
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-brand-soft/70 dark:bg-brand-dark-soft text-[#0F172A] dark:text-brand-primary shrink-0">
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

          {!compact && (
            <p className="text-xs text-[#475569] dark:text-[#94B4BC] leading-relaxed">
              {def.getDesc(t)}
            </p>
          )}
        </button>

        <button
          type="button"
          onClick={() => onTogglePin(toolId)}
          title={isPinned ? t.homeUnpinTool : t.homePinTool}
          aria-label={isPinned ? t.homeUnpinTool : t.homePinTool}
          className={`absolute top-3.5 right-3 p-1.5 rounded-lg transition-colors ${
            isPinned
              ? "text-amber-500 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100"
              : "text-[#94A3B8] hover:text-amber-500 hover:bg-[#F1F5F9] dark:hover:bg-[#1E2D33]"
          }`}
        >
          <Star className={`w-3.5 h-3.5 ${isPinned ? "fill-amber-400" : ""}`} />
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F8FA]">
            {t.homeTitle}
          </h1>
          <p className="text-xs text-[#475569] dark:text-[#94B4BC] mt-1">{t.homeSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenSettings("appearance")}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] text-[#0F172A] dark:text-[#F1F8FA] hover:border-brand-primary transition-colors"
          >
            <Palette className="w-3.5 h-3.5 text-brand-ink dark:text-brand-primary" />
            <span>{t.homeQuickTheme}:</span>
            <span
              className="w-3 h-3 rounded-full border border-black/15"
              style={{ backgroundColor: accentSwatch }}
            />
            <span>{getAccentName(t, accent)}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenSettings("ai")}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] text-[#0F172A] dark:text-[#F1F8FA] hover:border-brand-primary transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-brand-ink dark:text-brand-primary" />
            <span>{t.homeQuickAi}:</span>
            <span className="font-mono text-[11px]">{aiSettings.model}</span>
            <span
              className={`w-2 h-2 rounded-full ${
                aiSettings.has_api_key ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"
              }`}
            />
          </button>
        </div>
      </div>

      {pinnedTools.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94B4BC]">
            <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
            <span>{t.homePinnedTitle}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {pinnedTools.map((toolId) => renderToolCard(toolId, true))}
          </div>
        </section>
      )}

      <section className="space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94B4BC]">
          <Clock className="w-4 h-4 text-brand-ink dark:text-brand-primary" />
          <span>{t.homeRecentTitle}</span>
        </div>

        {recentItems.length === 0 ? (
          <div className="px-4 py-3 rounded-2xl border border-dashed border-[#E2E8F0] dark:border-[#1E2D33] bg-white/60 dark:bg-[#111A1E]/60 text-xs text-[#475569] dark:text-[#94B4BC]">
            {t.homeRecentEmpty}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {recentItems.map((item) => {
              const def = NAV_TOOLS[item.toolId];
              return (
                <button
                  key={`${item.key}-${item.path}`}
                  type="button"
                  onClick={() => onOpenRecent(item.key, item.toolId, item.path)}
                  className="text-left px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] hover:border-brand-primary hover:bg-brand-tint/25 dark:hover:bg-brand-dark-hover transition-all flex items-center gap-3 min-w-0"
                >
                  <div className="p-2 rounded-lg bg-brand-soft/60 dark:bg-brand-dark-soft text-brand-ink dark:text-brand-primary shrink-0">
                    <FolderOpen className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F8FA] truncate">
                        {getBaseName(item.path)}
                      </span>
                      <span className="shrink-0 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-brand-soft/50 dark:bg-brand-dark-soft text-[#0F172A] dark:text-brand-primary">
                        {def.getLabel(t)}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-[#475569] dark:text-[#94B4BC] truncate mt-0.5">
                      {item.path}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <div className="space-y-5">
        <div className="text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94B4BC]">
          {t.homeAllToolsTitle}
        </div>
        {NAV_GROUPS.map((group) => {
          const GroupIcon = group.icon;
          return (
            <section key={group.id} className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94B4BC]">
                <GroupIcon className="w-4 h-4 text-brand-ink dark:text-brand-primary" />
                <span>{group.getLabel(t)}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {group.tools.map((toolId) => renderToolCard(toolId, false))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
