import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpDown,
  Download,
  Eye,
  FileSpreadsheet,
  FolderOpen,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Table2,
  Trash2,
  X,
} from "lucide-react";
import { AccordionCard } from "../components/AccordionCard";
import { DropZoneInput } from "../components/DropZoneInput";
import { AliasRuleModal, SourceRuleModal } from "../components/RuleEditorModals";
import { ToggleSwitch } from "../components/ToggleSwitch";
import {
  backendCall,
  isTauriRuntime,
  pickFileDialog,
  saveFileDialog,
  subscribeLogEvents,
  subscribeProgressEvents,
} from "../lib/backend";
import { fmt, type UiDictionary } from "../lib/i18n";
import { usePersistedPath } from "../lib/recentPaths";
import type {
  LogicAliasRule,
  LogicConfig,
  LogicMatchEntry,
  LogicSourceRule,
  UndoLogicRecord,
} from "../types/app";

interface LogicMapperViewProps {
  t: UiDictionary;
}

const EMPTY_CONFIG: LogicConfig = {
  work_mode: "create_from_files",
  month_label: "10月",
  folder_template: "PJI-{PT}-{BULAN}物资结算开票资料",
  file_fallback_regex: "PO-([A-Za-z0-9]+)-",
  ignore_keys: "PJI",
  target_regex: "PJI-([A-Za-z0-9]+)-",
  target_scan: "folder",
  aliases: [],
  rules: [],
};

export function LogicMapperView({ t }: LogicMapperViewProps) {
  const [rootDir, setRootDir] = usePersistedPath("logic_root");
  const [config, setConfig] = useState<LogicConfig>(EMPTY_CONFIG);
  const [entries, setEntries] = useState<LogicMatchEntry[]>([]);
  const [lastUndo, setLastUndo] = useState<UndoLogicRecord[]>([]);

  // Both secondary config & output panels collapsed by default on load
  const [configOpen, setConfigOpen] = useState(false);
  const [outputOpen, setOutputOpen] = useState(false);
  const [configTab, setConfigTab] = useState<"sources" | "aliases">("aliases");

  const [aliasSearch, setAliasSearch] = useState("");
  const [aliasStatusFilter, setAliasStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [aliasSort, setAliasSort] = useState<
    "default" | "code_asc" | "code_desc" | "pt_asc" | "pt_desc"
  >("default");

  const [editingSource, setEditingSource] = useState<{
    idx: number | null;
    rule: LogicSourceRule;
  } | null>(null);
  const [editingAlias, setEditingAlias] = useState<{
    idx: number | null;
    alias: LogicAliasRule;
  } | null>(null);

  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<{ kind: "idle" | "running" | "done" | "error"; text: string }>(
    { kind: "idle", text: "" }
  );
  const [logs, setLogs] = useState<string[]>([]);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    backendCall<{ config: LogicConfig }>("logic.load_config")
      .then((res) => {
        if (res.config) setConfig(res.config);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    let unLog: (() => void) | undefined;
    let unProg: (() => void) | undefined;
    subscribeLogEvents((p) => {
      if (p.channel && p.channel !== "logic_mapper") return;
      setLogs((prev) => [...prev, p.line]);
    }).then((fn) => {
      unLog = fn;
    });
    subscribeProgressEvents((p) => {
      if (p.channel && p.channel !== "logic_mapper") return;
      if (p.total > 0) setProgress(Math.round((p.current * 100) / p.total));
    }).then((fn) => {
      unProg = fn;
    });
    return () => {
      unLog?.();
      unProg?.();
    };
  }, []);

  const persistConfig = async (nextCfg: LogicConfig) => {
    setConfig(nextCfg);
    if (!isTauriRuntime()) return;
    await backendCall("logic.save_config", { config: nextCfg }).catch(() => {});
  };

  const handleSaveConfig = async () => {
    try {
      await backendCall("logic.save_config", { config });
      setStatus({ kind: "done", text: t.stateDone });
      setOutputOpen(true);
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
      setOutputOpen(true);
    }
  };

  const handleResetConfig = async () => {
    try {
      const res = await backendCall<{ config: LogicConfig }>("logic.reset_config");
      if (res.config) setConfig(res.config);
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
      setOutputOpen(true);
    }
  };

  const handleBulkUpload = async () => {
    const excel = await pickFileDialog(t.logicBtnBulkUpload, ["xlsx", "xlsm"]);
    if (!excel) return;
    try {
      const res = await backendCall<{
        aliases: LogicAliasRule[];
        stats: { added: number; updated: number; skipped: number; total: number };
      }>("logic.bulk_import_aliases", {
        excel_path: excel,
        existing_aliases: config.aliases,
      });
      const nextCfg = { ...config, aliases: res.aliases || [] };
      await persistConfig(nextCfg);
      setStatus({ kind: "done", text: fmt(t.logicBulkDone, res.stats) });
      setOutputOpen(true);
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
      setOutputOpen(true);
    }
  };

  const handleDownloadAliasMockup = async () => {
    const defaultName = rootDir
      ? `${rootDir}\\alias_rules_mockup.xlsx`
      : "alias_rules_mockup.xlsx";
    const savePath = await saveFileDialog(t.btnDownloadMockup, defaultName, ["xlsx"]);
    if (!savePath) return;
    try {
      const res = await backendCall<{ path: string }>("logic.create_alias_mockup", {
        output_path: savePath,
      });
      setStatus({ kind: "done", text: `${t.stateDone} -> ${res.path}` });
      setOutputOpen(true);
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
      setOutputOpen(true);
    }
  };

  const handlePreview = async () => {
    setOutputOpen(true);
    try {
      const res = await backendCall<{ entries: LogicMatchEntry[] }>("logic.preview", {
        target_root: rootDir,
        config,
      });
      setEntries(res.entries || []);
      setStatus({ kind: "idle", text: `${t.stateIdle} (${res.entries?.length || 0})` });
      return res.entries || [];
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
      return null;
    }
  };

  const handleRun = async () => {
    const loaded = await handlePreview();
    if (!loaded) return;
    setRunning(true);
    setLogs([]);
    setProgress(0);
    setStatus({ kind: "running", text: t.stateRunning });
    try {
      await persistConfig(config);
      const res = await backendCall<{
        summary: Record<string, number>;
        entries: LogicMatchEntry[];
        undo_records: UndoLogicRecord[];
      }>("logic.execute", { entries: loaded });
      setEntries(res.entries || []);
      if (res.undo_records && res.undo_records.length > 0) {
        setLastUndo(res.undo_records);
      }
      setProgress(100);
      setStatus({
        kind: "done",
        text: `${t.stateDone} (Processed: ${res.summary.processed}, Skipped: ${res.summary.skipped}, Missing: ${res.summary.missing}, Errors: ${res.summary.errors})`,
      });
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
    } finally {
      setRunning(false);
    }
  };

  const handleUndo = async () => {
    if (lastUndo.length === 0) return;
    setOutputOpen(true);
    setRunning(true);
    setProgress(0);
    setStatus({ kind: "running", text: t.stateRunning });
    try {
      const res = await backendCall<{ summary: Record<string, number> }>("logic.undo", {
        undo_records: lastUndo,
      });
      setLastUndo([]);
      setProgress(100);
      setStatus({
        kind: "done",
        text: fmt(t.logicUndoDone, {
          reverted: res.summary.reverted ?? 0,
          errors: res.summary.errors ?? 0,
        }),
      });
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
    } finally {
      setRunning(false);
    }
  };

  const filteredAliases = useMemo(() => {
    const q = aliasSearch.trim().toLowerCase();
    const list = config.aliases
      .map((alias, origIdx) => ({ alias, origIdx }))
      .filter(({ alias }) => {
        if (aliasStatusFilter === "active" && !alias.enabled) return false;
        if (aliasStatusFilter === "inactive" && alias.enabled) return false;
        if (q) {
          return (
            alias.match_code.toLowerCase().includes(q) ||
            alias.pt_name.toLowerCase().includes(q)
          );
        }
        return true;
      });

    if (aliasSort === "default") return list;
    const cmp = (a: string, b: string) =>
      a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
    return [...list].sort((x, y) => {
      if (aliasSort === "code_asc") return cmp(x.alias.match_code, y.alias.match_code);
      if (aliasSort === "code_desc") return cmp(y.alias.match_code, x.alias.match_code);
      if (aliasSort === "pt_asc") return cmp(x.alias.pt_name, y.alias.pt_name);
      return cmp(y.alias.pt_name, x.alias.pt_name);
    });
  }, [config.aliases, aliasSearch, aliasStatusFilter, aliasSort]);

  const logicStatusLabel = (st: string) => {
    switch (st) {
      case "ready":
        return t.logicStReady;
      case "done":
        return t.logicStDone;
      case "exists_skip":
      case "skipped":
        return t.logicStSkip;
      case "exists_overwrite":
        return t.logicStOverwrite;
      case "no_key":
        return t.logicStNoKey;
      case "no_source_dir":
        return t.logicStNoSourceDir;
      case "not_found":
        return t.logicStNotFound;
      case "error":
        return t.logicStError;
      default:
        return st;
    }
  };

  const toggleSortColumn = (col: "code" | "pt") => {
    if (col === "code") {
      setAliasSort((prev) => (prev === "code_asc" ? "code_desc" : "code_asc"));
    } else {
      setAliasSort((prev) => (prev === "pt_asc" ? "pt_desc" : "pt_asc"));
    }
  };

  const isCreateMode = config.work_mode === "create_from_files";
  const folderCount = new Set(
    entries.map((e) => e.folder_name).filter((n) => n && n !== "-")
  ).size;
  const readyCount = entries.filter((e) =>
    ["ready", "exists_overwrite", "done"].includes(e.status)
  ).length;
  const skipCount = entries.filter((e) =>
    ["exists_skip", "skipped"].includes(e.status)
  ).length;
  const missCount = entries.filter((e) =>
    ["no_key", "no_source_dir", "not_found", "error"].includes(e.status)
  ).length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F8FA]">
          {t.logicTitle}
        </h1>
        <p className="text-xs text-[#475569] dark:text-[#94B4BC] mt-1">{t.logicDesc}</p>
      </div>

      {/* Primary Form Card */}
      <section className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] p-4 shadow-xs space-y-3.5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-end">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#475569] dark:text-[#94B4BC]">
              {t.logicLblWorkMode}
            </span>
            <select
              value={config.work_mode}
              onChange={(e) => setConfig({ ...config, work_mode: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#85D1DB]"
            >
              <option value="create_from_files">{t.logicWmodeCreate}</option>
              <option value="existing_folders">{t.logicWmodeExisting}</option>
            </select>
          </label>

          <DropZoneInput
            label={t.logicLblRoot}
            value={rootDir}
            onChange={setRootDir}
            mode="dir"
            placeholder={t.dropHintFolder}
            dialogTitle={t.logicLblRoot}
            browseLabel={t.btnBrowse}
            historyKey="logic_root"
            recentLabel={t.recentPathsTitle}
          />
        </div>

        {isCreateMode ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                {t.logicLblMonth}
              </span>
              <input
                type="text"
                value={config.month_label}
                onChange={(e) => setConfig({ ...config, month_label: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] focus:outline-none focus:ring-2 focus:ring-[#85D1DB]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                {t.logicLblTemplate}
              </span>
              <input
                type="text"
                value={config.folder_template}
                onChange={(e) => setConfig({ ...config, folder_template: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] font-mono focus:outline-none focus:ring-2 focus:ring-[#85D1DB]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                {t.logicLblFallbackRegex}
              </span>
              <input
                type="text"
                value={config.file_fallback_regex}
                onChange={(e) => setConfig({ ...config, file_fallback_regex: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] font-mono focus:outline-none focus:ring-2 focus:ring-[#85D1DB]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                {t.logicLblIgnoreKeys}
              </span>
              <input
                type="text"
                value={config.ignore_keys}
                onChange={(e) => setConfig({ ...config, ignore_keys: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] font-mono focus:outline-none focus:ring-2 focus:ring-[#85D1DB]"
              />
            </label>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                {t.logicLblRegex}
              </span>
              <input
                type="text"
                value={config.target_regex}
                onChange={(e) => setConfig({ ...config, target_regex: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] font-mono focus:outline-none focus:ring-2 focus:ring-[#85D1DB]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                {t.logicLblScanMode}
              </span>
              <select
                value={config.target_scan}
                onChange={(e) => setConfig({ ...config, target_scan: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]"
              >
                <option value="folder">{t.logicScanFolder}</option>
                <option value="files">{t.logicScanFiles}</option>
                <option value="both">{t.logicScanBoth}</option>
              </select>
            </label>
          </div>
        )}

        <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#1E2D33] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!rootDir.trim()}
              onClick={() => backendCall("fs.open_path", { path: rootDir }).catch(() => {})}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#192A30] disabled:opacity-40"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{t.btnOpenFolder}</span>
            </button>

            {lastUndo.length > 0 && (
              <button
                type="button"
                disabled={running}
                onClick={() => void handleUndo()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 disabled:opacity-40"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>
                  {t.logicBtnUndo} ({lastUndo.length})
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={running}
              onClick={() => void handlePreview()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#B3EBF2]/70 dark:bg-[#173138] text-[#0F172A] dark:text-[#85D1DB] hover:bg-[#B3EBF2] dark:hover:bg-[#1E404A]"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{t.logicBtnPreview}</span>
            </button>

            <button
              type="button"
              disabled={running}
              onClick={handleRun}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#85D1DB] text-[#0F172A] hover:brightness-95 disabled:opacity-50 transition-all duration-200 ease-out dark:shadow-[0_0_16px_rgba(133,209,219,0.22)]"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{t.logicBtnRun}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Accordion 1 (Collapsed by default): Source Paths & Alias Table */}
      <AccordionCard
        title={t.logicAccordionConfig}
        icon={<SlidersHorizontal className="w-4 h-4" />}
        badge={`${config.rules.length} / ${config.aliases.length}`}
        open={configOpen}
        onOpenChange={setConfigOpen}
        headerRight={
          <>
            <button
              type="button"
              onClick={handleSaveConfig}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#192A30]"
            >
              <Save className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.btnSaveRules}</span>
            </button>
            <button
              type="button"
              onClick={handleResetConfig}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#192A30]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">{t.btnResetRules}</span>
            </button>
          </>
        }
      >
        <div className="space-y-3">
          {/* Sub-tab switch */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex p-1 rounded-xl bg-[#F1F5F9] dark:bg-[#162227] border border-[#E2E8F0] dark:border-[#1E2D33]">
              <button
                type="button"
                onClick={() => setConfigTab("sources")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 ${
                  configTab === "sources"
                    ? "bg-[#B3EBF2] text-[#0F172A] dark:bg-[#1C3840] dark:text-[#85D1DB]"
                    : "text-[#475569] dark:text-[#94B4BC]"
                }`}
              >
                {t.logicTabSources} ({config.rules.length})
              </button>
              <button
                type="button"
                onClick={() => setConfigTab("aliases")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 ${
                  configTab === "aliases"
                    ? "bg-[#B3EBF2] text-[#0F172A] dark:bg-[#1C3840] dark:text-[#85D1DB]"
                    : "text-[#475569] dark:text-[#94B4BC]"
                }`}
              >
                {t.logicTabAliases} ({config.aliases.length})
              </button>
            </div>

            {configTab === "sources" ? (
              <button
                type="button"
                onClick={() =>
                  setEditingSource({
                    idx: null,
                    rule: {
                      enabled: true,
                      name: "",
                      source_dir: "",
                      action: "copy",
                      match_mode: "token",
                      file_pattern: "",
                      include_subfolders: false,
                      conflict: "skip",
                    },
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#B3EBF2]/70 dark:bg-[#173138] text-[#0F172A] dark:text-[#85D1DB] hover:bg-[#B3EBF2]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.logicBtnAddSource}</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleBulkUpload}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#B3EBF2]/75 dark:bg-[#173138] text-[#0F172A] dark:text-[#85D1DB] hover:bg-[#B3EBF2]"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>{t.logicBtnBulkUpload}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadAliasMockup}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#192A30]"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t.btnDownloadMockup}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setEditingAlias({
                      idx: null,
                      alias: { enabled: true, match_code: "", pt_name: "" },
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#192A30]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.logicBtnAddAlias}</span>
                </button>
              </div>
            )}
          </div>

          {configTab === "sources" ? (
            config.rules.length === 0 ? (
              <div className="py-5 text-center text-xs text-[#475569] dark:text-[#94B4BC]">
                {t.logicEmptySources}
              </div>
            ) : (
              <div className="max-h-64 overflow-auto rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33]">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="sticky top-0 bg-[#F8FAFC] dark:bg-[#142025] border-b border-[#E2E8F0] dark:border-[#1E2D33] text-[#475569] dark:text-[#94B4BC]">
                    <tr>
                      <th className="py-2 px-2.5">{t.colEnabled}</th>
                      <th className="py-2 px-2.5">{t.logicColSourceName}</th>
                      <th className="py-2 px-2.5">{t.logicColSourceDir}</th>
                      <th className="py-2 px-2.5">{t.logicColMatchMode}</th>
                      <th className="py-2 px-2.5 text-right">{t.colActions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-[#1E2D33]">
                    {config.rules.map((r, idx) => (
                      <tr key={idx} className="hover:bg-[#C9FDF2]/25 dark:hover:bg-[#16252B]">
                        <td className="py-2 px-2.5">
                          <ToggleSwitch
                            checked={Boolean(r.enabled)}
                            ariaLabel={`Toggle source ${idx + 1}`}
                            onChange={(val) => {
                              const nextCfg: LogicConfig = {
                                ...config,
                                rules: config.rules.map((item, i) =>
                                  i === idx ? { ...item, enabled: val } : item
                                ),
                              };
                              void persistConfig(nextCfg);
                            }}
                          />
                        </td>
                        <td className="py-2 px-2.5 font-medium">{r.name}</td>
                        <td className="py-2 px-2.5 font-mono text-[11px]">{r.source_dir}</td>
                        <td className="py-2 px-2.5">{r.match_mode}</td>
                        <td className="py-2 px-2.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setEditingSource({ idx, rule: { ...r } })}
                            className="p-1.5 rounded-lg hover:bg-[#B3EBF2]/60 dark:hover:bg-[#1D343C] mr-1"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const nextCfg: LogicConfig = {
                                ...config,
                                rules: config.rules.filter((_, i) => i !== idx),
                              };
                              void persistConfig(nextCfg);
                            }}
                            className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-500/15"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : config.aliases.length === 0 ? (
            <div className="py-5 text-center text-xs text-[#475569] dark:text-[#94B4BC]">
              {t.logicEmptyAliases}
            </div>
          ) : (
            <div className="space-y-2.5">
              {/* Filter & Sort Bar for PT Alias Table */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={aliasSearch}
                    onChange={(e) => setAliasSearch(e.target.value)}
                    placeholder={t.logicSearchAliasPh}
                    className="w-full pl-8 pr-7 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-xs focus:outline-none focus:ring-2 focus:ring-[#85D1DB]"
                  />
                  {aliasSearch && (
                    <button
                      type="button"
                      onClick={() => setAliasSearch("")}
                      aria-label="Clear filter"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 text-[#64748B]"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <select
                  value={aliasStatusFilter}
                  onChange={(e) =>
                    setAliasStatusFilter(e.target.value as "all" | "active" | "inactive")
                  }
                  aria-label="Filter status"
                  className="px-2.5 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#85D1DB]"
                >
                  <option value="all">{t.logicFilterAll}</option>
                  <option value="active">{t.logicFilterActive}</option>
                  <option value="inactive">{t.logicFilterInactive}</option>
                </select>

                <select
                  value={aliasSort}
                  onChange={(e) =>
                    setAliasSort(
                      e.target.value as
                        | "default"
                        | "code_asc"
                        | "code_desc"
                        | "pt_asc"
                        | "pt_desc"
                    )
                  }
                  aria-label="Sort aliases"
                  className="px-2.5 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#85D1DB]"
                >
                  <option value="default">{t.logicSortDefault}</option>
                  <option value="code_asc">{t.logicSortCodeAsc}</option>
                  <option value="code_desc">{t.logicSortCodeDesc}</option>
                  <option value="pt_asc">{t.logicSortPtAsc}</option>
                  <option value="pt_desc">{t.logicSortPtDesc}</option>
                </select>

                <span className="text-[11px] font-medium text-[#475569] dark:text-[#94B4BC] px-1">
                  {fmt(t.logicShowingCount, {
                    shown: filteredAliases.length,
                    total: config.aliases.length,
                  })}
                </span>
              </div>

              {filteredAliases.length === 0 ? (
                <div className="py-5 text-center text-xs text-[#475569] dark:text-[#94B4BC] rounded-xl border border-dashed border-[#E2E8F0] dark:border-[#1E2D33]">
                  {t.logicNoAliasMatch}
                </div>
              ) : (
                <div className="max-h-72 overflow-auto rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33]">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="sticky top-0 bg-[#F8FAFC] dark:bg-[#142025] border-b border-[#E2E8F0] dark:border-[#1E2D33] text-[#475569] dark:text-[#94B4BC]">
                      <tr>
                        <th className="py-2 px-2.5">{t.colEnabled}</th>
                        <th className="py-2 px-2.5">
                          <button
                            type="button"
                            onClick={() => toggleSortColumn("code")}
                            className="inline-flex items-center gap-1 font-semibold hover:text-[#0F172A] dark:hover:text-[#F1F8FA]"
                          >
                            <span>{t.logicColMatchCode}</span>
                            <ArrowUpDown className="w-3 h-3" />
                          </button>
                        </th>
                        <th className="py-2 px-2.5">
                          <button
                            type="button"
                            onClick={() => toggleSortColumn("pt")}
                            className="inline-flex items-center gap-1 font-semibold hover:text-[#0F172A] dark:hover:text-[#F1F8FA]"
                          >
                            <span>{t.logicColPtName}</span>
                            <ArrowUpDown className="w-3 h-3" />
                          </button>
                        </th>
                        <th className="py-2 px-2.5 text-right">{t.colActions}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-[#1E2D33]">
                      {filteredAliases.map(({ alias: al, origIdx }) => (
                        <tr key={origIdx} className="hover:bg-[#C9FDF2]/25 dark:hover:bg-[#16252B]">
                          <td className="py-2 px-2.5">
                            <ToggleSwitch
                              checked={Boolean(al.enabled)}
                              ariaLabel={`Toggle alias ${al.match_code}`}
                              onChange={(val) => {
                                const nextCfg: LogicConfig = {
                                  ...config,
                                  aliases: config.aliases.map((item, i) =>
                                    i === origIdx ? { ...item, enabled: val } : item
                                  ),
                                };
                                void persistConfig(nextCfg);
                              }}
                            />
                          </td>
                          <td className="py-2 px-2.5 font-mono font-semibold">{al.match_code}</td>
                          <td className="py-2 px-2.5">
                            <span className="px-2 py-0.5 rounded-lg bg-[#C9FDF2]/60 dark:bg-[#162C33] font-semibold">
                              {al.pt_name}
                            </span>
                          </td>
                          <td className="py-2 px-2.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setEditingAlias({ idx: origIdx, alias: { ...al } })}
                              className="p-1.5 rounded-lg hover:bg-[#B3EBF2]/60 dark:hover:bg-[#1D343C] mr-1"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const nextCfg: LogicConfig = {
                                  ...config,
                                  aliases: config.aliases.filter((_, i) => i !== origIdx),
                                };
                                void persistConfig(nextCfg);
                              }}
                              className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-500/15"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </AccordionCard>

      {/* Accordion 2 (Collapsed by default, auto-expands on Preview / Run) */}
      <AccordionCard
        title={t.logicAccordionOutput}
        icon={<Table2 className="w-4 h-4" />}
        badge={entries.length > 0 ? entries.length : undefined}
        open={outputOpen}
        onOpenChange={setOutputOpen}
      >
        <div className="space-y-3">
          {entries.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { label: t.logicStatFolders, val: folderCount, mint: false },
                { label: t.logicStatReady, val: readyCount, mint: readyCount > 0 },
                { label: t.logicStatSkip, val: skipCount, mint: false },
                { label: t.logicStatMiss, val: missCount, mint: false },
              ].map((s, i) => (
                <div
                  key={i}
                  className={`px-3 py-2 rounded-xl border ${
                    s.mint
                      ? "bg-[#B6F2D1]/70 border-[#86E3B4] text-[#064E3B] dark:bg-[#10382C] dark:border-[#1B5744] dark:text-[#B6F2D1]"
                      : "bg-[#F8FAFC] dark:bg-[#0E1619] border-[#E2E8F0] dark:border-[#1E2D33]"
                  }`}
                >
                  <div className="text-lg font-bold leading-tight">{s.val}</div>
                  <div className="text-[11px] opacity-80">{s.label}</div>
                </div>
              ))}
            </div>
          )}

          {status.text && (
            <div
              className={`px-3.5 py-2 rounded-xl text-xs font-medium border ${
                status.kind === "done"
                  ? "bg-[#B6F2D1] text-[#064E3B] border-[#86E3B4]"
                  : status.kind === "error"
                  ? "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-200 border-rose-200 dark:border-rose-800"
                  : "bg-[#C9FDF2]/45 dark:bg-[#162B31] text-[#0F172A] dark:text-[#85D1DB] border-[#85D1DB]/40"
              }`}
            >
              {status.text}
            </div>
          )}

          {running && (
            <div className="h-2 rounded-full bg-[#E2E8F0] dark:bg-[#1E2D33] overflow-hidden">
              <div
                className="h-full bg-[#85D1DB] transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}

          {entries.length === 0 ? (
            <div className="py-5 text-center text-xs text-[#475569] dark:text-[#94B4BC]">
              {t.logicEmptyPreview}
            </div>
          ) : (
            <div className="max-h-72 overflow-auto rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33]">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="sticky top-0 bg-[#F8FAFC] dark:bg-[#142025] border-b border-[#E2E8F0] dark:border-[#1E2D33] text-[#475569] dark:text-[#94B4BC]">
                  <tr>
                    <th className="py-2 px-2.5">{t.logicPcolFolder}</th>
                    <th className="py-2 px-2.5">{t.logicPcolKey}</th>
                    <th className="py-2 px-2.5">{t.logicPcolRule}</th>
                    <th className="py-2 px-2.5">{t.logicPcolFile}</th>
                    <th className="py-2 px-2.5">{t.logicPcolAction}</th>
                    <th className="py-2 px-2.5">{t.logicPcolStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-[#1E2D33]">
                  {entries.map((e, i) => (
                    <tr key={i} className="hover:bg-[#C9FDF2]/25 dark:hover:bg-[#16252B]">
                      <td className="py-2 px-2.5 font-medium">{e.folder_name}</td>
                      <td className="py-2 px-2.5 font-mono font-semibold">{e.key || "-"}</td>
                      <td className="py-2 px-2.5">{e.rule_name}</td>
                      <td className="py-2 px-2.5 font-mono text-[11px]">{e.file_name || "-"}</td>
                      <td className="py-2 px-2.5 uppercase text-[11px]">{e.action}</td>
                      <td className="py-2 px-2.5">
                        <span
                          title={e.error_message || undefined}
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold ${
                            e.status === "done"
                              ? "bg-[#B6F2D1] text-[#064E3B]"
                              : ["no_key", "no_source_dir", "not_found", "error"].includes(e.status)
                              ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200"
                              : "bg-[#B3EBF2]/60 text-[#0F172A] dark:bg-[#162C33] dark:text-[#85D1DB]"
                          }`}
                        >
                          {logicStatusLabel(e.status)}
                        </span>
                        {e.error_message && (
                          <div className="text-[10px] text-rose-600 dark:text-rose-300 mt-0.5 truncate max-w-[220px]">
                            {e.error_message}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {logs.length > 0 && (
            <pre className="p-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0B1114] text-[11px] font-mono max-h-36 overflow-y-auto whitespace-pre-wrap">
              {logs.join("\n")}
            </pre>
          )}
        </div>
      </AccordionCard>

      {editingSource && (
        <SourceRuleModal
          t={t}
          open={true}
          rule={editingSource.rule}
          onClose={() => setEditingSource(null)}
          onSave={(updated) => {
            const nextCfg: LogicConfig = {
              ...config,
              rules:
                editingSource.idx === null
                  ? [...config.rules, updated]
                  : config.rules.map((r, i) => (i === editingSource.idx ? updated : r)),
            };
            void persistConfig(nextCfg);
            setEditingSource(null);
          }}
        />
      )}

      {editingAlias && (
        <AliasRuleModal
          t={t}
          open={true}
          alias={editingAlias.alias}
          onClose={() => setEditingAlias(null)}
          onSave={(updated) => {
            const nextCfg: LogicConfig = {
              ...config,
              aliases:
                editingAlias.idx === null
                  ? [...config.aliases, updated]
                  : config.aliases.map((a, i) => (i === editingAlias.idx ? updated : a)),
            };
            void persistConfig(nextCfg);
            setEditingAlias(null);
          }}
        />
      )}
    </div>
  );
}
