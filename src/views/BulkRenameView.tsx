import { useEffect, useMemo, useState } from "react";
import { Eye, FileText, Folder, FolderOpen, Play, RotateCcw, Table2, Wand2 } from "lucide-react";
import { AccordionCard } from "../components/AccordionCard";
import { DropZoneInput } from "../components/DropZoneInput";
import {
  makeRowId,
  PasteMappingTable,
  type PasteColumnDef,
} from "../components/PasteMappingTable";
import { ToggleSwitch } from "../components/ToggleSwitch";
import {
  backendCall,
  isTauriRuntime,
  subscribeLogEvents,
  subscribeProgressEvents,
} from "../lib/backend";
import { fmt, type UiDictionary } from "../lib/i18n";
import { usePersistedPath } from "../lib/recentPaths";
import type {
  RenameEntry,
  RenameMappingRow,
  RenamePatternRules,
  RenameTargetType,
  UndoRenameRecord,
} from "../types/app";

interface BulkRenameViewProps {
  t: UiDictionary;
}

const createEmptyRenameRow = (): RenameMappingRow => ({
  id: makeRowId(),
  old_name: "",
  new_name: "",
});

const DEFAULT_PATTERN_RULES: RenamePatternRules = {
  find_text: "",
  replace_text: "",
  case_sensitive: false,
  prefix: "",
  suffix: "",
  case_mode: "none",
  numbering_enabled: false,
  numbering_position: "prefix",
  numbering_start: 1,
  numbering_pad: 2,
  numbering_sep: "_",
  filter_ext: "",
};

export function BulkRenameView({ t }: BulkRenameViewProps) {
  const [targetDir, setTargetDir] = usePersistedPath("rename_target");
  const [renameMode, setRenameMode] = useState<"table" | "quick">("table");
  const [targetType, setTargetType] = useState<RenameTargetType>("files");
  const [patternRules, setPatternRules] = useState<RenamePatternRules>(DEFAULT_PATTERN_RULES);
  const [includeSubfolders, setIncludeSubfolders] = useState(false);
  const [keepExtension, setKeepExtension] = useState(true);
  const [rows, setRows] = useState<RenameMappingRow[]>([createEmptyRenameRow()]);
  const [entries, setEntries] = useState<RenameEntry[]>([]);
  const [lastUndo, setLastUndo] = useState<UndoRenameRecord[]>([]);
  const [outputOpen, setOutputOpen] = useState(false);

  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<{ kind: "idle" | "running" | "done" | "error"; text: string }>(
    { kind: "idle", text: "" }
  );
  const [logs, setLogs] = useState<string[]>([]);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    let unLog: (() => void) | undefined;
    let unProg: (() => void) | undefined;
    subscribeLogEvents((p) => {
      if (p.channel && p.channel !== "bulk_rename") return;
      setLogs((prev) => [...prev, p.line]);
    }).then((fn) => {
      unLog = fn;
    });
    subscribeProgressEvents((p) => {
      if (p.channel && p.channel !== "bulk_rename") return;
      if (p.total > 0) setProgress(Math.round((p.current * 100) / p.total));
    }).then((fn) => {
      unProg = fn;
    });
    return () => {
      unLog?.();
      unProg?.();
    };
  }, []);

  const payloadRows = useMemo(
    () =>
      rows
        .filter((r) => r.old_name.trim() !== "" || r.new_name.trim() !== "")
        .map((r) => ({ old_name: r.old_name.trim(), new_name: r.new_name.trim() })),
    [rows]
  );

  const handlePreview = async (): Promise<RenameEntry[] | null> => {
    setOutputOpen(true);
    try {
      const res =
        renameMode === "quick"
          ? await backendCall<{ entries: RenameEntry[] }>("rename.preview_pattern", {
              target_dir: targetDir,
              rules: patternRules,
              include_subfolders: includeSubfolders,
              keep_extension: keepExtension,
              target_type: targetType,
            })
          : await backendCall<{ entries: RenameEntry[] }>("rename.preview", {
              target_dir: targetDir,
              rows: payloadRows,
              include_subfolders: includeSubfolders,
              keep_extension: keepExtension,
              target_type: targetType,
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
    if (!loaded || loaded.length === 0) return;
    setRunning(true);
    setLogs([]);
    setProgress(0);
    setStatus({ kind: "running", text: t.stateRunning });
    try {
      const res = await backendCall<{
        summary: Record<string, number>;
        entries: RenameEntry[];
        undo_records: UndoRenameRecord[];
      }>("rename.execute", { entries: loaded });
      setEntries(res.entries || []);
      if (res.undo_records && res.undo_records.length > 0) {
        setLastUndo(res.undo_records);
      }
      setProgress(100);
      setStatus({
        kind: "done",
        text: fmt(t.renameDoneSummary, {
          renamed: res.summary.renamed ?? 0,
          skipped: res.summary.skipped ?? 0,
          missing: res.summary.missing ?? 0,
          conflicts: res.summary.conflicts ?? 0,
          errors: res.summary.errors ?? 0,
        }),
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
      const res = await backendCall<{ summary: Record<string, number> }>("rename.undo", {
        undo_records: lastUndo,
      });
      setLastUndo([]);
      setProgress(100);
      setStatus({
        kind: "done",
        text: fmt(t.renameUndoDone, {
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

  const statusLabel = (st: string) => {
    switch (st) {
      case "ready":
        return t.renameStReady;
      case "renamed":
        return t.renameStRenamed;
      case "missing":
        return t.renameStMissing;
      case "same":
        return t.renameStSame;
      case "conflict":
        return t.renameStConflict;
      case "duplicate_target":
        return t.renameStDuplicate;
      case "invalid":
        return t.renameStInvalid;
      case "error":
        return t.renameStError;
      default:
        return st;
    }
  };

  const entryByOldName = useMemo(() => {
    const map = new Map<string, RenameEntry>();
    for (const e of entries) {
      map.set(e.old_name.toLowerCase(), e);
    }
    return map;
  }, [entries]);

  const totalCount = entries.length;
  const readyOrDoneCount = entries.filter((e) =>
    ["ready", "renamed"].includes(e.status)
  ).length;
  const missingCount = entries.filter((e) => e.status === "missing").length;
  const conflictCount = entries.filter((e) =>
    ["conflict", "duplicate_target", "invalid", "error"].includes(e.status)
  ).length;

  const columns: PasteColumnDef<RenameMappingRow>[] = [
    {
      key: "old_name",
      label: t.renameColOld,
      placeholder: targetType === "folders" ? "Folder_Lama" : "dokumen_lama.pdf",
      mono: true,
    },
    {
      key: "new_name",
      label: t.renameColNew,
      placeholder: targetType === "folders" ? "Folder_Baru" : "dokumen_baru.pdf",
      mono: true,
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F8FA]">
          {t.renameTitle}
        </h1>
        <p className="text-xs text-[#475569] dark:text-[#94B4BC] mt-1">{t.renameDesc}</p>
      </div>

      <section className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] p-4 shadow-xs space-y-3.5">
        <DropZoneInput
          label={t.renameLblFolder}
          value={targetDir}
          onChange={setTargetDir}
          mode="dir"
          placeholder={t.dropHintFolder}
          dialogTitle={t.renameLblFolder}
          browseLabel={t.btnBrowse}
          historyKey="rename_target"
          recentLabel={t.recentPathsTitle}
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex p-1 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1619] border border-[#E2E8F0] dark:border-[#1E2D33]">
            <button
              type="button"
              onClick={() => setRenameMode("table")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                renameMode === "table"
                  ? "bg-brand-primary text-[#0F172A] shadow-xs"
                  : "text-[#475569] dark:text-[#94B4BC]"
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>{t.renameTabTable}</span>
            </button>
            <button
              type="button"
              onClick={() => setRenameMode("quick")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                renameMode === "quick"
                  ? "bg-brand-primary text-[#0F172A] shadow-xs"
                  : "text-[#475569] dark:text-[#94B4BC]"
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>{t.renameTabQuick}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94B4BC]">
              {t.renameTargetLbl}:
            </span>
            <div className="inline-flex p-1 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1619] border border-[#E2E8F0] dark:border-[#1E2D33]">
              {(
                [
                  { id: "files", label: t.renameTargetFiles, icon: FileText },
                  { id: "folders", label: t.renameTargetFolders, icon: Folder },
                  { id: "both", label: t.renameTargetBoth, icon: FolderOpen },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = targetType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTargetType(opt.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      active
                        ? "bg-brand-primary text-[#0F172A] shadow-xs"
                        : "text-[#475569] dark:text-[#94B4BC]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]">
            <ToggleSwitch
              checked={includeSubfolders}
              onChange={setIncludeSubfolders}
              label={t.renameChkSubfolders}
              description={t.renameChkSubfoldersHint}
            />
          </div>
          <div
            className={`p-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] transition-opacity ${
              targetType === "folders" ? "opacity-50 pointer-events-none" : ""
            }`}
          >
            <ToggleSwitch
              checked={keepExtension}
              onChange={setKeepExtension}
              label={t.renameChkKeepExt}
              description={t.renameChkKeepExtHint}
            />
          </div>
        </div>

        {renameMode === "table" ? (
          <PasteMappingTable<RenameMappingRow>
            t={t}
            title={t.renameMappingTitle}
            columns={columns}
            rows={rows}
            onChange={setRows}
            createEmptyRow={createEmptyRenameRow}
            disabled={running}
            renderRowBadge={(r) => {
              if (!r.old_name.trim()) return null;
              const e = entryByOldName.get(r.old_name.trim().toLowerCase());
              if (!e) return null;
              const bad = ["missing", "conflict", "duplicate_target", "invalid", "error"].includes(
                e.status
              );
              const good = ["renamed", "ready"].includes(e.status);
              return (
                <span
                  title={e.error_message || undefined}
                  className={`px-2 py-0.5 rounded-lg text-[10.5px] font-semibold ${
                    e.status === "renamed"
                      ? "bg-[#B6F2D1] text-[#064E3B]"
                      : bad
                      ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200"
                      : good
                      ? "bg-brand-soft/75 text-[#0F172A] dark:bg-brand-dark-soft dark:text-brand-primary"
                      : "bg-[#F1F5F9] text-[#475569] dark:bg-[#162227] dark:text-[#94B4BC]"
                  }`}
                >
                  {statusLabel(e.status)}
                </span>
              );
            }}
          />
        ) : (
          <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] p-3.5 space-y-3 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                  {t.renameFindLbl}
                </span>
                <input
                  type="text"
                  value={patternRules.find_text}
                  onChange={(e) =>
                    setPatternRules({ ...patternRules, find_text: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E]"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                  {t.renameReplaceLbl}
                </span>
                <input
                  type="text"
                  value={patternRules.replace_text}
                  onChange={(e) =>
                    setPatternRules({ ...patternRules, replace_text: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E]"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                  {t.renamePrefixLbl}
                </span>
                <input
                  type="text"
                  value={patternRules.prefix}
                  onChange={(e) =>
                    setPatternRules({ ...patternRules, prefix: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E]"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                  {t.renameSuffixLbl}
                </span>
                <input
                  type="text"
                  value={patternRules.suffix}
                  onChange={(e) =>
                    setPatternRules({ ...patternRules, suffix: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E]"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                  {t.renameCaseLbl}
                </span>
                <select
                  value={patternRules.case_mode}
                  onChange={(e) =>
                    setPatternRules({
                      ...patternRules,
                      case_mode: e.target.value as RenamePatternRules["case_mode"],
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E]"
                >
                  <option value="none">{t.renameCaseNone}</option>
                  <option value="upper">{t.renameCaseUpper}</option>
                  <option value="lower">{t.renameCaseLower}</option>
                  <option value="title">{t.renameCaseTitle}</option>
                </select>
              </label>

              <label
                className={`block space-y-1 ${
                  targetType === "folders" ? "opacity-50 pointer-events-none" : ""
                }`}
              >
                <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                  {t.renameFilterExtLbl}
                </span>
                <input
                  type="text"
                  disabled={targetType === "folders"}
                  placeholder="pdf, xlsx"
                  value={patternRules.filter_ext}
                  onChange={(e) =>
                    setPatternRules({ ...patternRules, filter_ext: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] font-mono"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <ToggleSwitch
                checked={patternRules.case_sensitive}
                onChange={(v) => setPatternRules({ ...patternRules, case_sensitive: v })}
                label={t.renameCaseSensitive}
              />
              <ToggleSwitch
                checked={patternRules.numbering_enabled}
                onChange={(v) => setPatternRules({ ...patternRules, numbering_enabled: v })}
                label={t.renameNumEnable}
              />
            </div>

            {patternRules.numbering_enabled && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-[#E2E8F0] dark:border-[#1E2D33]">
                <label className="block space-y-1">
                  <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                    {t.renameNumPos}
                  </span>
                  <select
                    value={patternRules.numbering_position}
                    onChange={(e) =>
                      setPatternRules({
                        ...patternRules,
                        numbering_position: e.target.value as "prefix" | "suffix",
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E]"
                  >
                    <option value="prefix">{t.renameNumPrefix}</option>
                    <option value="suffix">{t.renameNumSuffix}</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                    {t.renameNumStart}
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={patternRules.numbering_start}
                    onChange={(e) =>
                      setPatternRules({
                        ...patternRules,
                        numbering_start: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] font-mono"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                    {t.renameNumPad}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={patternRules.numbering_pad}
                    onChange={(e) =>
                      setPatternRules({
                        ...patternRules,
                        numbering_pad: Math.min(6, Math.max(1, Number(e.target.value) || 1)),
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] font-mono"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                    {t.renameNumSep}
                  </span>
                  <input
                    type="text"
                    value={patternRules.numbering_sep}
                    onChange={(e) =>
                      setPatternRules({ ...patternRules, numbering_sep: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] font-mono"
                  />
                </label>
              </div>
            )}
          </div>
        )}

        <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#1E2D33] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!targetDir.trim()}
              onClick={() => backendCall("fs.open_path", { path: targetDir }).catch(() => {})}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-brand-tint/40 dark:hover:bg-[#192A30] disabled:opacity-40"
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
                  {t.renameBtnUndo} ({lastUndo.length})
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={running}
              onClick={() => void handlePreview()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-brand-soft/70 dark:bg-[#173138] text-[#0F172A] dark:text-brand-primary hover:bg-brand-soft dark:hover:bg-[#1E404A]"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{t.renameBtnPreview}</span>
            </button>

            <button
              type="button"
              disabled={running}
              onClick={() => void handleRun()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-brand-primary text-[#0F172A] hover:brightness-95 disabled:opacity-50 transition-all duration-200 ease-out dark:shadow-[0_0_16px_rgba(133,209,219,0.22)]"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{t.renameBtnRun}</span>
            </button>
          </div>
        </div>
      </section>

      <AccordionCard
        title={t.renameAccordionPreview}
        icon={<Table2 className="w-4 h-4" />}
        badge={totalCount > 0 ? totalCount : undefined}
        open={outputOpen}
        onOpenChange={setOutputOpen}
      >
        <div className="space-y-3">
          {totalCount > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { label: t.renameStatTotal, val: totalCount, mint: false },
                { label: t.renameStatReady, val: readyOrDoneCount, mint: readyOrDoneCount > 0 },
                { label: t.renameStatMissing, val: missingCount, mint: false },
                { label: t.renameStatConflict, val: conflictCount, mint: false },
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
                  : "bg-brand-tint/45 dark:bg-[#162B31] text-[#0F172A] dark:text-brand-primary border-brand-primary/40"
              }`}
            >
              {status.text}
            </div>
          )}

          {running && (
            <div className="h-2 rounded-full bg-[#E2E8F0] dark:bg-[#1E2D33] overflow-hidden">
              <div
                className="h-full bg-brand-primary transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}

          {entries.length === 0 ? (
            <div className="py-6 text-center text-xs text-[#475569] dark:text-[#94B4BC]">
              {t.renameEmpty}
            </div>
          ) : (
            <div className="max-h-72 overflow-auto rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33]">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="sticky top-0 bg-[#F8FAFC] dark:bg-[#142025] border-b border-[#E2E8F0] dark:border-[#1E2D33] text-[#475569] dark:text-[#94B4BC]">
                  <tr>
                    <th className="py-2 px-2.5">{t.moverColRow}</th>
                    <th className="py-2 px-2.5">{t.renameColType}</th>
                    <th className="py-2 px-2.5">{t.renameColSubfolder}</th>
                    <th className="py-2 px-2.5">{t.renameColOld}</th>
                    <th className="py-2 px-2.5">{t.renameColResolvedNew}</th>
                    <th className="py-2 px-2.5">{t.moverColStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-[#1E2D33]">
                  {entries.map((e, i) => (
                    <tr key={i} className="hover:bg-brand-tint/25 dark:hover:bg-[#16252B]">
                      <td className="py-2 px-2.5 font-mono">{e.row}</td>
                      <td className="py-2 px-2.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-semibold ${
                            e.item_type === "folder"
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
                              : "bg-[#F1F5F9] text-[#475569] dark:bg-[#162227] dark:text-[#94B4BC]"
                          }`}
                        >
                          {e.item_type === "folder" ? (
                            <Folder className="w-3 h-3" />
                          ) : (
                            <FileText className="w-3 h-3" />
                          )}
                          <span>
                            {e.item_type === "folder" ? t.renameTypeFolder : t.renameTypeFile}
                          </span>
                        </span>
                      </td>
                      <td className="py-2 px-2.5 font-mono text-[11px] text-[#475569] dark:text-[#94B4BC]">
                        {e.rel_dir || "."}
                      </td>
                      <td className="py-2 px-2.5 font-mono">{e.resolved_old_name || e.old_name}</td>
                      <td className="py-2 px-2.5 font-mono font-semibold">
                        {e.resolved_new_name || e.new_name}
                      </td>
                      <td className="py-2 px-2.5" title={e.error_message || undefined}>
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold ${
                            e.status === "renamed"
                              ? "bg-[#B6F2D1] text-[#064E3B]"
                              : ["missing", "conflict", "duplicate_target", "invalid", "error"].includes(
                                  e.status
                                )
                              ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200"
                              : "bg-brand-soft/60 text-[#0F172A] dark:bg-[#162C33] dark:text-brand-primary"
                          }`}
                        >
                          {statusLabel(e.status)}
                        </span>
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
    </div>
  );
}
