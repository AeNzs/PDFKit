import { useCallback, useEffect, useState } from "react";
import {
  Eye,
  FilePenLine,
  FolderOpen,
  ListChecks,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  Terminal,
  Trash2,
  Upload,
} from "lucide-react";
import { AccordionCard } from "../components/AccordionCard";
import { DropZoneInput } from "../components/DropZoneInput";
import { SignatureRuleModal } from "../components/RuleEditorModals";
import { SignaturePreviewModal } from "../components/SignaturePreviewModal";
import { ToggleSwitch } from "../components/ToggleSwitch";
import {
  backendCall,
  isTauriRuntime,
  pickFileDialog,
  subscribeLogEvents,
  subscribeProgressEvents,
} from "../lib/backend";
import { fmt, type UiDictionary } from "../lib/i18n";
import type { SignatureRule } from "../types/app";

interface PdfSignViewProps {
  t: UiDictionary;
  watermark: string;
}

export function PdfSignView({ t, watermark }: PdfSignViewProps) {
  const [pdfSource, setPdfSource] = useState("");
  const [pdfCount, setPdfCount] = useState(0);
  const [excelPath, setExcelPath] = useState("");
  const [outputDir, setOutputDir] = useState("");
  const [sigDir, setSigDir] = useState("");
  const [signOnly, setSignOnly] = useState(false);

  const [rules, setRules] = useState<SignatureRule[]>([]);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [outputOpen, setOutputOpen] = useState(false);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<{ idx: number | null; rule: SignatureRule } | null>(
    null
  );

  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<{ kind: "idle" | "running" | "done" | "error"; text: string }>(
    { kind: "idle", text: "" }
  );
  const [logs, setLogs] = useState<string[]>([]);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    backendCall<{ rules: SignatureRule[]; settings: { signature_dir?: string } }>("pdf.load_state")
      .then((res) => {
        setRules(res.rules || []);
        if (res.settings?.signature_dir) {
          setSigDir(res.settings.signature_dir);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    let unLog: (() => void) | undefined;
    let unProg: (() => void) | undefined;
    subscribeLogEvents((p) => {
      setLogs((prev) => [...prev, p.line]);
    }).then((fn) => {
      unLog = fn;
    });
    subscribeProgressEvents((p) => {
      if (p.total > 0) setProgress(Math.round((p.current * 100) / p.total));
    }).then((fn) => {
      unProg = fn;
    });
    return () => {
      unLog?.();
      unProg?.();
    };
  }, []);

  const inspectPdfSource = useCallback(async (src: string) => {
    setPdfSource(src);
    if (!src.trim() || !isTauriRuntime()) {
      setPdfCount(0);
      return;
    }
    try {
      const info = await backendCall<{ count: number }>("pdf.inspect_source", { pdf_source: src });
      setPdfCount(info.count || 0);
    } catch {
      setPdfCount(0);
    }
  }, []);

  const handleSigDirChange = async (val: string) => {
    setSigDir(val);
    if (isTauriRuntime()) {
      await backendCall("pdf.save_settings", { signature_dir: val }).catch(() => {});
    }
  };

  const handleSaveRules = async () => {
    try {
      await backendCall("pdf.save_rules", { rules, signature_dir: sigDir });
      setStatus({ kind: "done", text: t.stateDone });
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
    }
  };

  const handleLoadRules = async () => {
    const path = await pickFileDialog(t.btnLoadRules, ["json"]);
    if (!path) return;
    try {
      const res = await backendCall<{ rules: SignatureRule[] }>("pdf.load_rules_file", { path });
      setRules(res.rules || []);
      setStatus({ kind: "done", text: t.stateDone });
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
    }
  };

  const handleResetRules = async () => {
    try {
      const res = await backendCall<{ rules: SignatureRule[] }>("pdf.reset_rules");
      setRules(res.rules || []);
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
    }
  };

  const handleOpenPreview = () => {
    if (!pdfSource.trim()) {
      setStatus({ kind: "error", text: t.phPdfSourceAny });
      setOutputOpen(true);
      return;
    }
    setPreviewOpen(true);
  };

  const handleRun = async () => {
    setOutputOpen(true);
    setLogs([]);
    setProgress(0);
    setRunning(true);
    setStatus({ kind: "running", text: t.stateRunning });
    try {
      const res = await backendCall<{ split_dir: string; signed_dir: string; count: number }>(
        "pdf.run",
        {
          pdf_source: pdfSource,
          excel_path: excelPath,
          output_dir: outputDir,
          signature_dir: sigDir,
          sign_only: signOnly,
          rules,
        }
      );
      setProgress(100);
      const doneText = signOnly
        ? fmt(t.pdfDoneSignOnly, { count: res.count, signed_dir: res.signed_dir })
        : fmt(t.pdfDoneSplit, { count: res.count, signed_dir: res.signed_dir });
      setStatus({ kind: "done", text: doneText });
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F8FA]">
          {t.pdfTitle}
        </h1>
        <p className="text-xs text-[#475569] dark:text-[#94B4BC] mt-1">{t.pdfDesc}</p>
      </div>

      {/* Primary Form Card (fits cleanly above the fold) */}
      <section className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] p-4 shadow-xs space-y-3.5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <DropZoneInput
            label={t.lblPdfSourceAny}
            value={pdfSource}
            onChange={(v) => void inspectPdfSource(v)}
            mode="pdf_any"
            placeholder={t.phPdfSourceAny}
            extensions={["pdf"]}
            dialogTitle={t.lblPdfSourceAny}
            folderDialogTitle={t.lblPdfSourceAny}
            fileBtnLabel={t.btnPickFile}
            folderBtnLabel={t.btnPickFolder}
            badge={pdfCount > 0 ? fmt(t.pdfBadgeFiles, { count: pdfCount }) : undefined}
          />

          <DropZoneInput
            label={t.lblExcelSplit}
            value={excelPath}
            onChange={setExcelPath}
            mode="file"
            placeholder={t.dropHintFile}
            extensions={["xlsx", "xlsm"]}
            dialogTitle={t.lblExcelSplit}
            browseLabel={t.btnBrowse}
            disabled={signOnly}
          />

          <DropZoneInput
            label={t.lblOutputDir}
            value={outputDir}
            onChange={setOutputDir}
            mode="dir"
            placeholder={t.dropHintFolder}
            dialogTitle={t.lblOutputDir}
            browseLabel={t.btnBrowse}
          />

          <DropZoneInput
            label={t.lblSigDir}
            value={sigDir}
            onChange={(v) => void handleSigDirChange(v)}
            mode="dir"
            placeholder={t.dropHintFolder}
            dialogTitle={t.lblSigDir}
            browseLabel={t.btnBrowse}
          />
        </div>

        {/* Sign-only toggle + Primary action bar */}
        <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#1E2D33] flex flex-wrap items-center justify-between gap-3">
          <ToggleSwitch
            checked={signOnly}
            onChange={setSignOnly}
            label={t.chkSignOnly}
            description={signOnly ? t.chkSignOnlyHint : undefined}
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={running}
              onClick={handleOpenPreview}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#B3EBF2]/70 dark:bg-[#173138] text-[#0F172A] dark:text-[#85D1DB] hover:bg-[#B3EBF2] dark:hover:bg-[#1E404A] transition-all duration-200 ease-out"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{t.btnPreviewSign}</span>
            </button>

            <button
              type="button"
              disabled={!outputDir.trim()}
              onClick={() => backendCall("fs.open_path", { path: outputDir }).catch(() => {})}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] text-[#0F172A] dark:text-[#F1F8FA] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#192A30] disabled:opacity-40 transition-all duration-200 ease-out"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{t.btnOpenFolder}</span>
            </button>

            <button
              type="button"
              disabled={running}
              onClick={handleRun}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#85D1DB] text-[#0F172A] hover:brightness-95 disabled:opacity-50 transition-all duration-200 ease-out dark:shadow-[0_0_16px_rgba(133,209,219,0.22)]"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{signOnly ? t.btnRunSignOnly : t.btnRunSplitSign}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Accordion 1 (Collapsed by default): Signature Rules */}
      <AccordionCard
        title={t.rulesAccordionTitle}
        icon={<ListChecks className="w-4 h-4" />}
        badge={rules.filter((r) => r.enabled).length}
        open={rulesOpen}
        onOpenChange={setRulesOpen}
        headerRight={
          <>
            <button
              type="button"
              onClick={() => {
                setRulesOpen(true);
                setEditingRule({
                  idx: null,
                  rule: {
                    enabled: true,
                    base: "text",
                    anchor: "",
                    image: "",
                    offset_x: -5,
                    offset_y: 18,
                    width: 60,
                    height: 43,
                    page: "all",
                  },
                });
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#B3EBF2]/65 dark:bg-[#173037] text-[#0F172A] dark:text-[#85D1DB] hover:bg-[#B3EBF2]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.btnAddRule}</span>
            </button>
            <button
              type="button"
              onClick={handleSaveRules}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#192A30]"
            >
              <Save className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.btnSaveRules}</span>
            </button>
            <button
              type="button"
              onClick={handleLoadRules}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#192A30]"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">{t.btnLoadRules}</span>
            </button>
            <button
              type="button"
              onClick={handleResetRules}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#192A30]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">{t.btnResetRules}</span>
            </button>
          </>
        }
      >
        <div className="relative overflow-x-auto">
          {rules.length === 0 ? (
            <div className="py-6 text-center text-xs text-[#475569] dark:text-[#94B4BC]">
              {t.rulesEmpty}
            </div>
          ) : (
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-[#1E2D33] text-[#475569] dark:text-[#94B4BC]">
                  <th className="py-2 px-2.5 font-semibold">{t.colEnabled}</th>
                  <th className="py-2 px-2.5 font-semibold">{t.colBase}</th>
                  <th className="py-2 px-2.5 font-semibold">{t.colAnchor}</th>
                  <th className="py-2 px-2.5 font-semibold">{t.colImage}</th>
                  <th className="py-2 px-2.5 font-semibold">X / Y</th>
                  <th className="py-2 px-2.5 font-semibold">{t.colPage}</th>
                  <th className="py-2 px-2.5 font-semibold text-right">{t.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-[#1E2D33]">
                {rules.map((rule, idx) => (
                  <tr
                    key={idx}
                    className="hover:bg-[#C9FDF2]/30 dark:hover:bg-[#16252B] transition-colors"
                  >
                    <td className="py-2 px-2.5">
                      <ToggleSwitch
                        checked={Boolean(rule.enabled)}
                        ariaLabel={`Toggle rule ${idx + 1}`}
                        onChange={(val) =>
                          setRules((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, enabled: val } : r))
                          )
                        }
                      />
                    </td>
                    <td className="py-2 px-2.5">
                      <span className="px-2 py-0.5 rounded-lg text-[11px] font-medium bg-[#F1F5F9] dark:bg-[#162227]">
                        {String(rule.base).toLowerCase() === "coordinate" ? t.valCoord : t.valText}
                      </span>
                    </td>
                    <td className="py-2 px-2.5 font-medium">
                      {String(rule.base).toLowerCase() === "coordinate"
                        ? `(${rule.offset_x}, ${rule.offset_y})`
                        : rule.anchor}
                    </td>
                    <td className="py-2 px-2.5 font-mono text-[11px]">{rule.image}</td>
                    <td className="py-2 px-2.5 font-mono text-[11px] text-[#475569] dark:text-[#94B4BC]">
                      {rule.offset_x}, {rule.offset_y} ({rule.width}x{rule.height})
                    </td>
                    <td className="py-2 px-2.5">{rule.page || "all"}</td>
                    <td className="py-2 px-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setEditingRule({ idx, rule: { ...rule } })}
                        className="p-1.5 rounded-lg hover:bg-[#B3EBF2]/60 dark:hover:bg-[#1D343C] mr-1"
                        title="Edit"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setRules((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-500/15"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="pointer-events-none select-none text-right text-xs italic font-semibold text-[#0F172A]/10 dark:text-[#F1F8FA]/10 pt-1 pr-2">
            {watermark}
          </div>
        </div>
      </AccordionCard>

      {/* Accordion 2 (Collapsed by default, auto-expands on Run): Process Log */}
      <AccordionCard
        title={t.logTitle}
        icon={<Terminal className="w-4 h-4" />}
        badge={
          status.kind !== "idle"
            ? status.kind === "done"
              ? t.stateDone
              : status.kind === "running"
              ? `${progress}%`
              : t.stateError
            : undefined
        }
        open={outputOpen}
        onOpenChange={setOutputOpen}
        headerRight={
          <button
            type="button"
            onClick={() => setLogs([])}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#192A30]"
          >
            <FilePenLine className="w-3.5 h-3.5" />
            <span>{t.btnClearLog}</span>
          </button>
        }
      >
        <div className="space-y-3">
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

          <pre className="p-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0B1114] text-[11px] font-mono text-[#0F172A] dark:text-[#CBE4EA] max-h-48 overflow-y-auto whitespace-pre-wrap">
            {logs.length > 0 ? logs.join("\n") : t.stateIdle}
          </pre>
        </div>
      </AccordionCard>

      <SignaturePreviewModal
        t={t}
        open={previewOpen}
        pdfSource={pdfSource}
        signatureDir={sigDir}
        rules={rules}
        onClose={() => setPreviewOpen(false)}
        onApply={(edited) => {
          setRules(edited);
          setPreviewOpen(false);
        }}
      />

      {editingRule && (
        <SignatureRuleModal
          t={t}
          open={true}
          rule={editingRule.rule}
          onClose={() => setEditingRule(null)}
          onSave={(updated) => {
            setRules((prev) =>
              editingRule.idx === null
                ? [...prev, updated]
                : prev.map((r, i) => (i === editingRule.idx ? updated : r))
            );
            setEditingRule(null);
          }}
        />
      )}
    </div>
  );
}
