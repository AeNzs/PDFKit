import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ClipboardCheck,
  Copy,
  Eye,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  ListChecks,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import { AccordionCard } from "../components/AccordionCard";
import { DropZoneInput } from "../components/DropZoneInput";
import { ToggleSwitch } from "../components/ToggleSwitch";
import { backendCall, isTauriRuntime } from "../lib/backend";
import type { UiDictionary } from "../lib/i18n";
import { usePersistedPath } from "../lib/recentPaths";
import type { AuditCompletenessResult, AuditDocRule } from "../types/app";

interface ListExporterViewProps {
  t: UiDictionary;
}

const DEFAULT_AUDIT_RULES: AuditDocRule[] = [
  { label: "税卡", keywords: ["税卡"], extensions: [], exclude_keywords: [] },
  { label: "框架协议", keywords: ["框架协议"], extensions: [], exclude_keywords: [] },
  { label: "销售出库", keywords: ["销售出库"], extensions: [], exclude_keywords: [] },
  { label: "双签", keywords: ["双签", "PO-"], extensions: [".pdf"], exclude_keywords: ["销售出库"] },
  { label: "PO Excel", keywords: ["PO-"], extensions: [".xlsx", ".xls"], exclude_keywords: ["销售出库"] },
];

const AUDIT_LS_KEY = "waresuite_audit_rules_v1";

function splitListInput(raw: string): string[] {
  return raw
    .split(/[|,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function normalizeExtsInput(raw: string): string[] {
  return raw
    .split(/[|,\s]+/)
    .map((s) => s.replace(/^\*+/, "").trim().toLowerCase())
    .filter(Boolean)
    .map((ext) => (ext.startsWith(".") ? ext : `.${ext}`));
}

export function ListExporterView({ t }: ListExporterViewProps) {
  const [targetDir, setTargetDir] = usePersistedPath("export_target");
  const [viewMode, setViewMode] = useState<"lists" | "audit">("lists");
  const [incFolders, setIncFolders] = useState(true);
  const [incFiles, setIncFiles] = useState(true);
  const [incFolderFiles, setIncFolderFiles] = useState(true);

  const [auditRules, setAuditRules] = useState<AuditDocRule[]>(() => {
    try {
      const raw = window.localStorage.getItem(AUDIT_LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage failures
    }
    return DEFAULT_AUDIT_RULES;
  });
  const [editingRuleIdx, setEditingRuleIdx] = useState<number | null>(null);
  const [ruleLabel, setRuleLabel] = useState("");
  const [ruleKeywords, setRuleKeywords] = useState("");
  const [ruleExtensions, setRuleExtensions] = useState("");
  const [ruleExcludes, setRuleExcludes] = useState("");

  const [auditSubfolders, setAuditSubfolders] = useState(false);
  const [auditResult, setAuditResult] = useState<AuditCompletenessResult | null>(null);
  const [auditFilter, setAuditFilter] = useState<"all" | "incomplete" | "complete">("all");

  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  const [outputs, setOutputs] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<string>("");
  const [outputOpen, setOutputOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<{ kind: "idle" | "done" | "error"; text: string }>({
    kind: "idle",
    text: "",
  });

  useEffect(() => {
    if (!isTauriRuntime()) return;
    backendCall<{ rules: AuditDocRule[] }>("export.load_audit_rules")
      .then((res) => {
        if (Array.isArray(res.rules) && res.rules.length > 0) {
          setAuditRules(res.rules);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!exportMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExportMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [exportMenuOpen]);

  const persistAuditRules = async (nextRules: AuditDocRule[]) => {
    setAuditRules(nextRules);
    try {
      window.localStorage.setItem(AUDIT_LS_KEY, JSON.stringify(nextRules));
    } catch {
      // Ignore storage errors
    }
    if (!isTauriRuntime()) return;
    try {
      const saved = await backendCall<{ rules: AuditDocRule[] }>("export.save_audit_rules", {
        rules: nextRules,
      });
      if (Array.isArray(saved.rules) && saved.rules.length > 0) {
        setAuditRules(saved.rules);
      }
    } catch {
      // Non-fatal fallback
    }
  };

  const resetRuleForm = () => {
    setEditingRuleIdx(null);
    setRuleLabel("");
    setRuleKeywords("");
    setRuleExtensions("");
    setRuleExcludes("");
  };

  const startEditRule = (idx: number) => {
    const r = auditRules[idx];
    if (!r) return;
    setEditingRuleIdx(idx);
    setRuleLabel(r.label);
    setRuleKeywords(r.keywords.join(" | "));
    setRuleExtensions(r.extensions.join(", "));
    setRuleExcludes(r.exclude_keywords.join(" | "));
  };

  const handleSaveRule = () => {
    const kws = splitListInput(ruleKeywords);
    const exts = normalizeExtsInput(ruleExtensions);
    const excludes = splitListInput(ruleExcludes);
    const label = ruleLabel.trim() || kws[0] || exts.join(",");
    if (!label) return;

    const newRule: AuditDocRule = {
      label,
      keywords: kws.length > 0 || exts.length > 0 ? kws : [label],
      extensions: exts,
      exclude_keywords: excludes,
    };

    const nextRules =
      editingRuleIdx !== null
        ? auditRules.map((r, i) => (i === editingRuleIdx ? newRule : r))
        : [...auditRules, newRule];

    void persistAuditRules(nextRules);
    resetRuleForm();
  };

  const handleDeleteRule = (idx: number) => {
    if (editingRuleIdx === idx) resetRuleForm();
    const nextRules = auditRules.filter((_, i) => i !== idx);
    void persistAuditRules(nextRules);
  };

  const handleResetDefaultRules = () => {
    resetRuleForm();
    void persistAuditRules(DEFAULT_AUDIT_RULES);
  };

  const handlePreview = async () => {
    setOutputOpen(true);
    try {
      const res = await backendCall<{ outputs: Record<string, string> }>("export.preview", {
        target_dir: targetDir,
        include_folders: incFolders,
        include_files: incFiles,
        include_folder_files: incFolderFiles,
      });
      const out = res.outputs || {};
      setOutputs(out);
      const keys = Object.keys(out);
      setActiveTab(keys[0] || "");
      setStatus({ kind: "done", text: `${t.stateDone} (${keys.length})` });
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
    }
  };

  const handleRunAudit = async (): Promise<AuditCompletenessResult | null> => {
    setOutputOpen(true);
    try {
      const res = await backendCall<AuditCompletenessResult>("export.audit", {
        target_dir: targetDir,
        required_docs: auditRules,
        include_subfolders: auditSubfolders,
      });
      setAuditResult(res);
      setStatus({
        kind: "done",
        text: `${t.stateDone} (${t.auditStatTotal}: ${res.summary.total_folders}, ${t.auditStatComplete}: ${res.summary.complete_folders}, ${t.auditStatIncomplete}: ${res.summary.incomplete_folders})`,
      });
      return res;
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
      return null;
    }
  };

  const handleExportFormat = async (format: "excel" | "txt") => {
    setExportMenuOpen(false);
    setOutputOpen(true);
    try {
      if (format === "txt") {
        if (viewMode === "audit") {
          const curAudit = auditResult ?? (await handleRunAudit());
          if (!curAudit) return;
          const res = await backendCall<{ path: string }>("export.write_audit_txt", {
            target_dir: targetDir,
            audit_result: curAudit,
          });
          setStatus({ kind: "done", text: `${t.stateDone} -> ${res.path}` });
        } else {
          const res = await backendCall<{ written: string[]; outputs: Record<string, string> }>(
            "export.write",
            {
              target_dir: targetDir,
              include_folders: incFolders,
              include_files: incFiles,
              include_folder_files: incFolderFiles,
            }
          );
          const out = res.outputs || {};
          setOutputs(out);
          const keys = Object.keys(out);
          if (keys.length > 0 && !out[activeTab]) setActiveTab(keys[0]);
          setStatus({
            kind: "done",
            text: `${t.stateDone} -> ${(res.written || []).join(", ")}`,
          });
        }
        return;
      }

      // format === "excel"
      let curAudit = auditResult;
      if (viewMode === "audit" && !curAudit) {
        curAudit = await handleRunAudit();
        if (!curAudit) return;
      }
      const res = await backendCall<{ path: string }>("export.write_excel", {
        target_dir: targetDir,
        include_folders: viewMode === "lists" ? incFolders : false,
        include_files: viewMode === "lists" ? incFiles : false,
        include_folder_files: viewMode === "lists" ? incFolderFiles : false,
        audit_result: curAudit,
      });
      setStatus({ kind: "done", text: `${t.stateDone} -> ${res.path}` });
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
    }
  };

  const filteredAuditRows = useMemo(() => {
    if (!auditResult) return [];
    return auditResult.folders.filter((row) => {
      if (auditFilter === "complete") return row.status === "complete";
      if (auditFilter === "incomplete") return row.status !== "complete";
      return true;
    });
  }, [auditResult, auditFilter]);

  const keys = Object.keys(outputs);
  const currentContent = activeTab && outputs[activeTab] !== undefined ? outputs[activeTab] : "";

  const handleCopy = async () => {
    if (!currentContent) return;
    await navigator.clipboard.writeText(currentContent).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F8FA]">
          {t.exportTitle}
        </h1>
        <p className="text-xs text-[#475569] dark:text-[#94B4BC] mt-1">{t.exportDesc}</p>
      </div>

      {/* Primary Form Card */}
      <section className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] p-4 shadow-xs space-y-4">
        <DropZoneInput
          label={t.lblScanFolder}
          value={targetDir}
          onChange={setTargetDir}
          mode="dir"
          placeholder={t.dropHintFolder}
          dialogTitle={t.lblScanFolder}
          browseLabel={t.btnBrowse}
          historyKey="export_target"
          recentLabel={t.recentPathsTitle}
        />

        {/* Mode Switcher: Lists vs Folder Audit */}
        <div className="inline-flex p-1 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1619] border border-[#E2E8F0] dark:border-[#1E2D33]">
          <button
            type="button"
            onClick={() => setViewMode("lists")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              viewMode === "lists"
                ? "bg-[#85D1DB] text-[#0F172A] shadow-xs"
                : "text-[#475569] dark:text-[#94B4BC]"
            }`}
          >
            <ListChecks className="w-3.5 h-3.5" />
            <span>{t.exportTabLists}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("audit")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              viewMode === "audit"
                ? "bg-[#85D1DB] text-[#0F172A] shadow-xs"
                : "text-[#475569] dark:text-[#94B4BC]"
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>{t.exportTabAudit}</span>
          </button>
        </div>

        {viewMode === "lists" ? (
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-[#475569] dark:text-[#94B4BC]">
              {t.exportOptionsTitle}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <div className="p-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]">
                <ToggleSwitch
                  checked={incFolders}
                  onChange={setIncFolders}
                  label="folderlist.txt"
                  description={t.optFolderList}
                />
              </div>
              <div className="p-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]">
                <ToggleSwitch
                  checked={incFiles}
                  onChange={setIncFiles}
                  label="filelist.txt"
                  description={t.optFileList}
                />
              </div>
              <div className="p-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]">
                <ToggleSwitch
                  checked={incFolderFiles}
                  onChange={setIncFolderFiles}
                  label="folder_file_list.txt"
                  description={t.optFolderFileList}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                {t.auditReqDocsLbl}
              </span>
              <div className="flex items-center gap-3">
                <ToggleSwitch
                  checked={auditSubfolders}
                  onChange={setAuditSubfolders}
                  label={t.auditScanSubfolders}
                />
                <button
                  type="button"
                  onClick={handleResetDefaultRules}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] text-[#475569] dark:text-[#94B4BC] hover:border-[#85D1DB]"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{t.auditRuleResetBtn}</span>
                </button>
              </div>
            </div>

            {/* Structured Rule Chips */}
            <div className="flex flex-wrap gap-2">
              {auditRules.map((rule, idx) => (
                <div
                  key={`${rule.label}-${idx}`}
                  className={`inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs border transition-colors ${
                    editingRuleIdx === idx
                      ? "bg-[#85D1DB]/30 border-[#0F766E] dark:border-[#85D1DB]"
                      : "bg-white dark:bg-[#111A1E] border-[#E2E8F0] dark:border-[#1E2D33]"
                  }`}
                >
                  <span className="font-bold text-[#0F172A] dark:text-[#F1F8FA]">
                    {rule.label}
                  </span>
                  {rule.keywords.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-[#B3EBF2]/55 dark:bg-[#173138] text-[10.5px] font-medium text-[#0F172A] dark:text-[#85D1DB]">
                      {rule.keywords.join(" | ")}
                    </span>
                  )}
                  {rule.extensions.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-[#B6F2D1]/75 dark:bg-[#10382C] text-[10.5px] font-mono font-semibold text-[#064E3B] dark:text-[#B6F2D1]">
                      {rule.extensions.join(",")}
                    </span>
                  )}
                  {rule.exclude_keywords.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/60 text-[10.5px] font-semibold text-rose-800 dark:text-rose-200">
                      ! {rule.exclude_keywords.join(" | ")}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => startEditRule(idx)}
                    className="p-0.5 text-[#0F766E] dark:text-[#85D1DB] hover:opacity-75"
                    aria-label={`Edit ${rule.label}`}
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteRule(idx)}
                    className="p-0.5 text-[#64748B] hover:text-rose-500 transition-colors"
                    aria-label={`Remove ${rule.label}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>

            {/* Compact 4-Field Add / Edit Rule Form */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#1E2D33]">
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94B4BC]">
                  {t.auditRuleNameLbl}
                </span>
                <input
                  type="text"
                  value={ruleLabel}
                  onChange={(e) => setRuleLabel(e.target.value)}
                  placeholder={t.auditRuleNamePh}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] text-xs"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94B4BC]">
                  {t.auditRuleKeywordsLbl}
                </span>
                <input
                  type="text"
                  value={ruleKeywords}
                  onChange={(e) => setRuleKeywords(e.target.value)}
                  placeholder={t.auditRuleKeywordsPh}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] text-xs"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94B4BC]">
                  {t.auditRuleExtLbl}
                </span>
                <input
                  type="text"
                  value={ruleExtensions}
                  onChange={(e) => setRuleExtensions(e.target.value)}
                  placeholder={`.pdf, .xlsx (${t.auditRuleExtAll})`}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] text-xs font-mono"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94B4BC]">
                  {t.auditRuleExcludeLbl}
                </span>
                <input
                  type="text"
                  value={ruleExcludes}
                  onChange={(e) => setRuleExcludes(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSaveRule();
                    }
                  }}
                  placeholder={t.auditRuleExcludePh}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] text-xs"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2">
              {editingRuleIdx !== null && (
                <button
                  type="button"
                  onClick={resetRuleForm}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] text-[#475569] dark:text-[#94B4BC]"
                >
                  {t.auditRuleCancelBtn}
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveRule}
                disabled={!ruleLabel.trim() && !ruleKeywords.trim() && !ruleExtensions.trim()}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#B3EBF2] hover:bg-[#9BE2EC] text-[#0F172A] disabled:opacity-40 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{editingRuleIdx !== null ? t.auditRuleSaveBtn : t.auditAddDocBtn}</span>
              </button>
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#1E2D33] flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={!targetDir.trim()}
            onClick={() => backendCall("fs.open_path", { path: targetDir }).catch(() => {})}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#192A30] disabled:opacity-40"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>{t.btnOpenFolder}</span>
          </button>

          <div className="flex items-center gap-2">
            {viewMode === "lists" ? (
              <button
                type="button"
                onClick={handlePreview}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#B3EBF2]/70 dark:bg-[#173138] text-[#0F172A] dark:text-[#85D1DB] hover:bg-[#B3EBF2] dark:hover:bg-[#1E404A]"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{t.btnPreviewExport}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleRunAudit()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#B3EBF2]/70 dark:bg-[#173138] text-[#0F172A] dark:text-[#85D1DB] hover:bg-[#B3EBF2] dark:hover:bg-[#1E404A]"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{t.auditRunBtn}</span>
              </button>
            )}

            {/* Export Dropdown (Excel .xlsx / TXT .txt) */}
            <div ref={exportMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setExportMenuOpen((o) => !o)}
                aria-expanded={exportMenuOpen}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#85D1DB] text-[#0F172A] hover:brightness-95 transition-all duration-200 ease-out dark:shadow-[0_0_16px_rgba(133,209,219,0.22)]"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>{t.exportDropdownBtn}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    exportMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {exportMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-48 z-40 rounded-xl border border-[#85D1DB]/45 dark:border-[#1E2D33] bg-white/95 dark:bg-[#111A1E]/95 backdrop-blur-xl shadow-xl p-1 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => void handleExportFormat("excel")}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-left text-[#0F172A] dark:text-[#F1F8FA] hover:bg-[#C9FDF2]/60 dark:hover:bg-[#163038] transition-colors"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#85D1DB]" />
                    <span>{t.exportFormatExcel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleExportFormat("txt")}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-left text-[#0F172A] dark:text-[#F1F8FA] hover:bg-[#C9FDF2]/60 dark:hover:bg-[#163038] transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#475569] dark:text-[#94B4BC]" />
                    <span>{t.exportFormatTxt}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Accordion Output (Collapsed by default, auto-opens on Preview / Audit / Export) */}
      <AccordionCard
        title={t.exportAccordionPreview}
        icon={<FileText className="w-4 h-4" />}
        badge={
          viewMode === "audit"
            ? auditResult?.summary.total_folders
            : keys.length > 0
            ? keys.length
            : undefined
        }
        open={outputOpen}
        onOpenChange={setOutputOpen}
        headerRight={
          viewMode === "lists" && currentContent ? (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#192A30]"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? t.exportCopied : t.exportCopyBtn}</span>
            </button>
          ) : undefined
        }
      >
        <div className="space-y-3">
          {status.text && (
            <div
              className={`px-3.5 py-2 rounded-xl text-xs font-medium border ${
                status.kind === "done"
                  ? "bg-[#B6F2D1] text-[#064E3B] border-[#86E3B4]"
                  : "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-200 border-rose-200 dark:border-rose-800"
              }`}
            >
              {status.text}
            </div>
          )}

          {viewMode === "audit" ? (
            !auditResult ? (
              <div className="py-6 text-center text-xs text-[#475569] dark:text-[#94B4BC]">
                {t.auditEmptyHint}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="px-3 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]">
                    <div className="text-lg font-bold">{auditResult.summary.total_folders}</div>
                    <div className="text-[11px] text-[#475569] dark:text-[#94B4BC]">
                      {t.auditStatTotal}
                    </div>
                  </div>
                  <div className="px-3 py-2.5 rounded-xl border border-[#86E3B4] bg-[#B6F2D1]/70 text-[#064E3B] dark:bg-[#10382C] dark:border-[#1B5744] dark:text-[#B6F2D1]">
                    <div className="text-lg font-bold">{auditResult.summary.complete_folders}</div>
                    <div className="text-[11px] opacity-85">{t.auditStatComplete}</div>
                  </div>
                  <div className="px-3 py-2.5 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200">
                    <div className="text-lg font-bold">{auditResult.summary.incomplete_folders}</div>
                    <div className="text-[11px] opacity-85">{t.auditStatIncomplete}</div>
                  </div>
                </div>

                <div className="inline-flex p-1 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1619] border border-[#E2E8F0] dark:border-[#1E2D33] text-xs">
                  {(
                    [
                      ["all", t.auditFilterAll, auditResult.summary.total_folders],
                      ["incomplete", t.auditFilterIncomplete, auditResult.summary.incomplete_folders],
                      ["complete", t.auditFilterComplete, auditResult.summary.complete_folders],
                    ] as const
                  ).map(([fkey, flabel, fcount]) => (
                    <button
                      key={fkey}
                      type="button"
                      onClick={() => setAuditFilter(fkey)}
                      className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                        auditFilter === fkey
                          ? "bg-[#85D1DB] text-[#0F172A]"
                          : "text-[#475569] dark:text-[#94B4BC]"
                      }`}
                    >
                      {flabel} ({fcount})
                    </button>
                  ))}
                </div>

                <div className="overflow-x-auto max-h-80 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33]">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="sticky top-0 bg-[#F8FAFC] dark:bg-[#142025] border-b border-[#E2E8F0] dark:border-[#1E2D33] text-[#475569] dark:text-[#94B4BC]">
                      <tr>
                        <th className="py-2 px-3">{t.auditColFolder}</th>
                        <th className="py-2 px-3 w-24">{t.auditColStatus}</th>
                        <th className="py-2 px-3 w-20 text-center">{t.auditColFiles}</th>
                        {auditResult.required_docs.map((req) => (
                          <th key={req} className="py-2 px-2.5 text-center whitespace-nowrap">
                            {req}
                          </th>
                        ))}
                        <th className="py-2 px-3">{t.auditColMissing}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-[#1E2D33]">
                      {filteredAuditRows.map((row) => (
                        <tr
                          key={row.folder_path}
                          className="hover:bg-[#C9FDF2]/25 dark:hover:bg-[#16252B]"
                        >
                          <td className="py-2 px-3 font-semibold text-[#0F172A] dark:text-[#F1F8FA]">
                            {row.folder_name}
                          </td>
                          <td className="py-2 px-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                row.status === "complete"
                                  ? "bg-[#B6F2D1] text-[#064E3B]"
                                  : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200"
                              }`}
                            >
                              {row.status === "complete"
                                ? t.auditStatusComplete
                                : t.auditStatusIncomplete}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-center font-mono">{row.file_count}</td>
                          {auditResult.required_docs.map((req) => {
                            const chk = row.checks[req];
                            const found = Boolean(chk?.found);
                            return (
                              <td
                                key={req}
                                className="py-2 px-2.5 text-center"
                                title={chk?.matches?.join(", ") || undefined}
                              >
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-md text-[10.5px] font-bold ${
                                    found
                                      ? "bg-[#B6F2D1] text-[#064E3B]"
                                      : "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                                  }`}
                                >
                                  {found ? "OK" : "-"}
                                </span>
                              </td>
                            );
                          })}
                          <td className="py-2 px-3 text-[#475569] dark:text-[#94B4BC]">
                            {row.missing_docs.length > 0 ? row.missing_docs.join(", ") : "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          ) : keys.length === 0 ? (
            <div className="py-6 text-center text-xs text-[#475569] dark:text-[#94B4BC]">
              {t.exportEmptyPreview}
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {keys.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setActiveTab(name)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                      name === activeTab
                        ? "bg-[#B3EBF2] text-[#0F172A] dark:bg-[#173138] dark:text-[#85D1DB]"
                        : "bg-[#F1F5F9] dark:bg-[#162227] text-[#475569] dark:text-[#94B4BC] hover:bg-[#C9FDF2]/45"
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <pre className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0B1114] text-xs font-mono max-h-80 overflow-auto whitespace-pre-wrap text-[#0F172A] dark:text-[#CBE4EA]">
                {currentContent.trim() ? currentContent : t.exportEmptyContent}
              </pre>
            </div>
          )}
        </div>
      </AccordionCard>
    </div>
  );
}
