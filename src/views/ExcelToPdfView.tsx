import { type WheelEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  FileOutput,
  FolderOpen,
  Loader2,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Terminal,
  Trash2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { AccordionCard } from "../components/AccordionCard";
import { CustomPaperLayoutModal } from "../components/CustomPaperLayoutModal";
import { DropZoneInput } from "../components/DropZoneInput";
import {
  backendCall,
  isTauriRuntime,
  subscribeLogEvents,
  subscribeProgressEvents,
} from "../lib/backend";
import { fmt, type UiDictionary } from "../lib/i18n";
import { usePersistedPath } from "../lib/recentPaths";
import type {
  CustomPaperLayout,
  ExcelPaperPreset,
  ExcelPdfOptions,
  ExcelPreviewPageData,
} from "../types/app";

interface ExcelToPdfViewProps {
  t: UiDictionary;
}

const DEFAULT_STANDARD_PAPERS: ExcelPaperPreset[] = [
  { id: "a4", name: "A4 (210 × 297 mm)", width_mm: 210, height_mm: 297 },
  { id: "a3", name: "A3 (297 × 420 mm)", width_mm: 297, height_mm: 420 },
  { id: "a5", name: "A5 (148 × 210 mm)", width_mm: 148, height_mm: 210 },
  { id: "b5", name: "B5 (182 × 257 mm)", width_mm: 182, height_mm: 257 },
  { id: "letter", name: "Letter (215.9 × 279.4 mm)", width_mm: 215.9, height_mm: 279.4 },
  { id: "legal", name: "Legal (215.9 × 355.6 mm)", width_mm: 215.9, height_mm: 355.6 },
  { id: "f4", name: "F4 / Folio (215.9 × 330.2 mm)", width_mm: 215.9, height_mm: 330.2 },
];

const DEFAULT_OPTIONS: ExcelPdfOptions = {
  paper_id: "a4",
  orientation: "portrait",
  margin_preset: "narrow",
  margin_top_mm: 10,
  margin_bottom_mm: 10,
  margin_left_mm: 8,
  margin_right_mm: 8,
  fit_mode: "fit_cols",
  scale_percent: 100,
  center_h: true,
  center_v: false,
  gridlines: true,
  sheet_mode: "all",
  selected_sheets: [],
};

const PREVIEW_RENDER_SCALE = 2.2;
const ZOOM_STEPS = [0.4, 0.5, 0.65, 0.8, 1.0, 1.25, 1.5, 1.75, 2.0, 2.5, 3.0];

export function ExcelToPdfView({ t }: ExcelToPdfViewProps) {
  const [excelSource, setExcelSource] = usePersistedPath("excel_source");
  const [fileCount, setFileCount] = useState(0);
  const [availableSheets, setAvailableSheets] = useState<string[]>([]);
  const [outputDir, setOutputDir] = usePersistedPath("excel_output");

  const [standardPapers, setStandardPapers] = useState<ExcelPaperPreset[]>(DEFAULT_STANDARD_PAPERS);
  const [customLayouts, setCustomLayouts] = useState<CustomPaperLayout[]>([]);
  const [engineLabel, setEngineLabel] = useState("Microsoft Excel / WPS");
  const [options, setOptions] = useState<ExcelPdfOptions>(DEFAULT_OPTIONS);

  const [editingLayout, setEditingLayout] = useState<{
    isNew: boolean;
    layout: CustomPaperLayout;
  } | null>(null);

  const [previewData, setPreviewData] = useState<ExcelPreviewPageData | null>(null);
  const [previewPage, setPreviewPage] = useState(0);
  const [previewZoom, setPreviewZoom] = useState(1.0);
  const [fitWidth, setFitWidth] = useState(true);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const previewBoxRef = useRef<HTMLDivElement | null>(null);
  const previewImgRef = useRef<HTMLImageElement | null>(null);

  const [outputOpen, setOutputOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<{ kind: "idle" | "running" | "done" | "error"; text: string }>(
    { kind: "idle", text: "" }
  );
  const [logs, setLogs] = useState<string[]>([]);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    backendCall<{
      standard_papers: ExcelPaperPreset[];
      custom_layouts: CustomPaperLayout[];
      engine: { id: string; label: string };
    }>("excel_pdf.load_state")
      .then((res) => {
        if (res.standard_papers?.length) setStandardPapers(res.standard_papers);
        setCustomLayouts(res.custom_layouts || []);
        if (res.engine?.label) setEngineLabel(res.engine.label);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    let unLog: (() => void) | undefined;
    let unProg: (() => void) | undefined;
    subscribeLogEvents((p) => {
      if (p.channel && p.channel !== "excel_to_pdf") return;
      setLogs((prev) => [...prev, p.line]);
    }).then((fn) => {
      unLog = fn;
    });
    subscribeProgressEvents((p) => {
      if (p.channel && p.channel !== "excel_to_pdf") return;
      if (p.total > 0) setProgress(Math.round((p.current * 100) / p.total));
    }).then((fn) => {
      unProg = fn;
    });
    return () => {
      unLog?.();
      unProg?.();
    };
  }, []);

  const inspectSource = useCallback(async (src: string) => {
    setExcelSource(src);
    setPreviewData(null);
    setPreviewPage(0);
    setPreviewError("");
    if (!src.trim() || !isTauriRuntime()) {
      setFileCount(0);
      setAvailableSheets([]);
      return;
    }
    try {
      const info = await backendCall<{ count: number; sheets: string[] }>(
        "excel_pdf.inspect_source",
        { excel_source: src }
      );
      setFileCount(info.count || 0);
      const sheets = info.sheets || [];
      setAvailableSheets(sheets);
      setOptions((prev) => ({
        ...prev,
        selected_sheets: prev.selected_sheets.filter((s) => sheets.includes(s)).length
          ? prev.selected_sheets.filter((s) => sheets.includes(s))
          : sheets,
      }));
    } catch {
      setFileCount(0);
      setAvailableSheets([]);
    }
  }, [setExcelSource]);

  const persistLayouts = async (next: CustomPaperLayout[]) => {
    setCustomLayouts(next);
    if (!isTauriRuntime()) return;
    await backendCall("excel_pdf.save_layouts", { layouts: next }).catch(() => {});
  };

  const selectedCustomLayout = useMemo(
    () => customLayouts.find((c) => c.id === options.paper_id) || null,
    [customLayouts, options.paper_id]
  );

  const activeDimensionsMm = useMemo(() => {
    const std = standardPapers.find((p) => p.id === options.paper_id);
    const src = selectedCustomLayout || std || standardPapers[0];
    const shortMm = Math.min(src.width_mm, src.height_mm);
    const longMm = Math.max(src.width_mm, src.height_mm);
    return options.orientation === "landscape"
      ? `${longMm} × ${shortMm} mm`
      : `${shortMm} × ${longMm} mm`;
  }, [standardPapers, selectedCustomLayout, options.paper_id, options.orientation]);

  const handleSelectPaper = (paperId: string) => {
    const custom = customLayouts.find((c) => c.id === paperId);
    if (custom) {
      setOptions((prev) => ({
        ...prev,
        paper_id: custom.id,
        orientation: custom.orientation,
        margin_preset: custom.margin_preset,
        margin_top_mm: custom.margin_top_mm,
        margin_bottom_mm: custom.margin_bottom_mm,
        margin_left_mm: custom.margin_left_mm,
        margin_right_mm: custom.margin_right_mm,
        fit_mode: custom.fit_mode,
        scale_percent: custom.scale_percent,
        center_h: custom.center_h,
        center_v: custom.center_v,
        gridlines: custom.gridlines,
      }));
      return;
    }
    setOptions((prev) => ({ ...prev, paper_id: paperId }));
  };

  const fetchPreview = async (pg = previewPage) => {
    if (!excelSource.trim()) {
      setPreviewError(t.epPhSource);
      return;
    }
    setPreviewLoading(true);
    setPreviewError("");
    try {
      const res = await backendCall<ExcelPreviewPageData>("excel_pdf.preview", {
        excel_source: excelSource,
        options,
        page_index: pg,
        zoom: PREVIEW_RENDER_SCALE,
        custom_layouts: customLayouts,
      });
      setPreviewData(res);
      setPreviewPage(res.page_index);
      if (res.engine_label) setEngineLabel(res.engine_label);
    } catch (err) {
      setPreviewError(err instanceof Error ? err.message : String(err));
    } finally {
      setPreviewLoading(false);
    }
  };

  const basePageWidthPx = previewData
    ? Math.max(240, Math.round(previewData.page_width_mm * 2.83464567))
    : 595;

  const getEffectiveZoom = () => {
    if (!fitWidth) return previewZoom;
    const imgW = previewImgRef.current?.clientWidth || 0;
    return imgW > 0 ? imgW / basePageWidthPx : 1.0;
  };

  const handleZoomIn = () => {
    const cur = getEffectiveZoom();
    const next = ZOOM_STEPS.find((z) => z > cur + 0.03) ?? ZOOM_STEPS[ZOOM_STEPS.length - 1];
    setFitWidth(false);
    setPreviewZoom(next);
  };

  const handleZoomOut = () => {
    const cur = getEffectiveZoom();
    const next = [...ZOOM_STEPS].reverse().find((z) => z < cur - 0.03) ?? ZOOM_STEPS[0];
    setFitWidth(false);
    setPreviewZoom(next);
  };

  const handleToggleFit = () => {
    if (fitWidth) {
      setFitWidth(false);
      setPreviewZoom(1.0);
    } else {
      setFitWidth(true);
    }
  };

  const handlePreviewWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey || !previewData) return;
    e.preventDefault();
    if (e.deltaY < 0) {
      handleZoomIn();
    } else {
      handleZoomOut();
    }
  };

  const handleConvert = async () => {
    setOutputOpen(true);
    setLogs([]);
    setProgress(0);
    setRunning(true);
    setStatus({ kind: "running", text: t.stateRunning });
    try {
      const res = await backendCall<{
        files: string[];
        count: number;
        output_dir: string;
        errors: string[];
      }>("excel_pdf.convert", {
        excel_source: excelSource,
        output_dir: outputDir,
        options,
        custom_layouts: customLayouts,
      });
      setProgress(100);
      if (res.errors?.length && res.count === 0) {
        setStatus({ kind: "error", text: res.errors[0] });
      } else {
        setStatus({
          kind: "done",
          text: fmt(t.epDoneSummary, { count: res.count, output_dir: res.output_dir }),
        });
      }
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
    } finally {
      setRunning(false);
    }
  };

  const toggleSheet = (name: string) => {
    setOptions((prev) => {
      const exists = prev.selected_sheets.includes(name);
      const next = exists
        ? prev.selected_sheets.filter((s) => s !== name)
        : [...prev.selected_sheets, name];
      return { ...prev, selected_sheets: next };
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F8FA]">
          {t.epTitle}
        </h1>
        <p className="text-xs text-[#475569] dark:text-[#94B4BC] mt-1">{t.epDesc}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <section className="lg:col-span-6 rounded-2xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] p-4 shadow-xs space-y-3.5">
          <DropZoneInput
            label={t.epLblSource}
            value={excelSource}
            onChange={(v) => void inspectSource(v)}
            mode="pdf_any"
            placeholder={t.epPhSource}
            extensions={["xlsx", "xlsm", "xls"]}
            dialogTitle={t.epLblSource}
            folderDialogTitle={t.epLblSource}
            fileBtnLabel={t.btnPickFile}
            folderBtnLabel={t.btnPickFolder}
            badge={fileCount > 0 ? fmt(t.epBadgeFiles, { count: fileCount }) : undefined}
            historyKey="excel_source"
            recentLabel={t.recentPathsTitle}
          />

          <DropZoneInput
            label={t.epLblOutputDir}
            value={outputDir}
            onChange={setOutputDir}
            mode="dir"
            placeholder={t.dropHintFolder}
            dialogTitle={t.epLblOutputDir}
            browseLabel={t.btnBrowse}
            historyKey="excel_output"
            recentLabel={t.recentPathsTitle}
          />

          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                {t.epLblPaper}
              </span>
              <span className="text-[11px] font-mono text-brand-ink dark:text-brand-primary">
                {activeDimensionsMm}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <select
                value={options.paper_id}
                onChange={(e) => handleSelectPaper(e.target.value)}
                className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] font-medium focus:outline-none focus:ring-2 focus:ring-brand-primary"
              >
                <optgroup label={t.epOptGroupStandard}>
                  {standardPapers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </optgroup>
                {customLayouts.length > 0 && (
                  <optgroup label={t.epOptGroupCustom}>
                    {customLayouts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.width_mm}×{c.height_mm} mm)
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>

              <button
                type="button"
                onClick={() =>
                  setEditingLayout({
                    isNew: true,
                    layout: {
                      id: `custom_${Date.now().toString(36)}`,
                      name: "",
                      width_mm: 210,
                      height_mm: 297,
                      orientation: options.orientation,
                      margin_preset: options.margin_preset,
                      margin_top_mm: options.margin_top_mm,
                      margin_bottom_mm: options.margin_bottom_mm,
                      margin_left_mm: options.margin_left_mm,
                      margin_right_mm: options.margin_right_mm,
                      fit_mode: options.fit_mode,
                      scale_percent: options.scale_percent,
                      center_h: options.center_h,
                      center_v: options.center_v,
                      gridlines: options.gridlines,
                    },
                  })
                }
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold bg-brand-soft/75 dark:bg-[#173138] text-[#0F172A] dark:text-brand-primary hover:bg-brand-soft"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.epBtnAddLayout.replace(/^\+\s*/, "")}</span>
              </button>

              {selectedCustomLayout && (
                <>
                  <button
                    type="button"
                    title={t.epBtnEditLayout}
                    onClick={() =>
                      setEditingLayout({
                        isNew: false,
                        layout: { ...selectedCustomLayout },
                      })
                    }
                    className="p-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-brand-soft/50 dark:hover:bg-[#1D343C]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title={t.epBtnDelLayout}
                    onClick={() => {
                      const next = customLayouts.filter((c) => c.id !== selectedCustomLayout.id);
                      void persistLayouts(next);
                      setOptions((prev) => ({ ...prev, paper_id: "a4" }));
                    }}
                    className="p-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] text-rose-600 dark:text-rose-400 hover:bg-rose-500/15"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1.5">
              <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                {t.epLblOrientation}
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]">
                {(["portrait", "landscape"] as const).map((ori) => (
                  <button
                    key={ori}
                    type="button"
                    onClick={() => setOptions({ ...options, orientation: ori })}
                    className={`py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      options.orientation === ori
                        ? "bg-brand-soft text-[#0F172A] dark:bg-brand-dark-soft dark:text-brand-primary"
                        : "text-[#475569] dark:text-[#94B4BC]"
                    }`}
                  >
                    {ori === "portrait" ? t.epPortrait : t.epLandscape}
                  </button>
                ))}
              </div>
            </div>

            <label className="space-y-1.5">
              <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                {t.epLblScaling}
              </span>
              <select
                value={options.fit_mode}
                onChange={(e) =>
                  setOptions({
                    ...options,
                    fit_mode: e.target.value as ExcelPdfOptions["fit_mode"],
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]"
              >
                <option value="fit_cols">{t.epFitCols}</option>
                <option value="fit_page">{t.epFitPage}</option>
                <option value="actual">{t.epFitActual}</option>
                <option value="custom_scale">{t.epFitCustom}</option>
              </select>
            </label>
          </div>

          {options.fit_mode === "custom_scale" && (
            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                {t.epFitCustom}
              </span>
              <input
                type="number"
                min={10}
                max={400}
                value={options.scale_percent}
                onChange={(e) =>
                  setOptions({ ...options, scale_percent: Number(e.target.value) })
                }
                className="w-32 px-3 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] font-mono"
              />
            </label>
          )}

          <div className="space-y-2 text-xs">
            <label className="block space-y-1">
              <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                {t.epLblMargin}
              </span>
              <select
                value={options.margin_preset}
                onChange={(e) =>
                  setOptions({
                    ...options,
                    margin_preset: e.target.value as ExcelPdfOptions["margin_preset"],
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]"
              >
                <option value="normal">{t.epMarginNormal}</option>
                <option value="narrow">{t.epMarginNarrow}</option>
                <option value="wide">{t.epMarginWide}</option>
                <option value="custom">{t.epMarginCustom}</option>
              </select>
            </label>

            {options.margin_preset === "custom" && (
              <div className="grid grid-cols-4 gap-2">
                {(
                  [
                    ["margin_top_mm", t.epMarginTop],
                    ["margin_bottom_mm", t.epMarginBottom],
                    ["margin_left_mm", t.epMarginLeft],
                    ["margin_right_mm", t.epMarginRight],
                  ] as const
                ).map(([field, lbl]) => (
                  <label key={field} className="space-y-1">
                    <span className="text-[11px] text-[#475569] dark:text-[#94B4BC]">{lbl}</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={0.5}
                      value={options[field]}
                      onChange={(e) => setOptions({ ...options, [field]: Number(e.target.value) })}
                      className="w-full px-2 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] font-mono"
                    />
                  </label>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.center_h}
                  onChange={(e) => setOptions({ ...options, center_h: e.target.checked })}
                  className="rounded accent-brand-ink"
                />
                <span>{t.epOptCenterH}</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.center_v}
                  onChange={(e) => setOptions({ ...options, center_v: e.target.checked })}
                  className="rounded accent-brand-ink"
                />
                <span>{t.epOptCenterV}</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.gridlines}
                  onChange={(e) => setOptions({ ...options, gridlines: e.target.checked })}
                  className="rounded accent-brand-ink"
                />
                <span>{t.epOptGridlines}</span>
              </label>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
              {t.epLblSheets}
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]">
              {(
                [
                  ["all", t.epSheetAll],
                  ["active", t.epSheetFirst],
                  ["selected", t.epSheetSelected],
                ] as const
              ).map(([mode, lbl]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setOptions({ ...options, sheet_mode: mode })}
                  className={`py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    options.sheet_mode === mode
                      ? "bg-brand-soft text-[#0F172A] dark:bg-brand-dark-soft dark:text-brand-primary"
                      : "text-[#475569] dark:text-[#94B4BC]"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {options.sheet_mode === "selected" && availableSheets.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {availableSheets.map((sh) => {
                  const picked = options.selected_sheets.includes(sh);
                  return (
                    <button
                      key={sh}
                      type="button"
                      onClick={() => toggleSheet(sh)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                        picked
                          ? "bg-brand-soft border-brand-primary text-[#0F172A] dark:bg-brand-dark-soft dark:border-brand-primary/50 dark:text-brand-primary"
                          : "bg-white dark:bg-[#111A1E] border-[#E2E8F0] dark:border-[#1E2D33] text-[#475569] dark:text-[#94B4BC]"
                      }`}
                    >
                      {sh}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#1E2D33] flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={!outputDir.trim()}
              onClick={() => backendCall("fs.open_path", { path: outputDir }).catch(() => {})}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-brand-tint/40 dark:hover:bg-[#192A30] disabled:opacity-40"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{t.btnOpenFolder}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={running || previewLoading}
                onClick={() => void fetchPreview(0)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-brand-soft/70 dark:bg-[#173138] text-[#0F172A] dark:text-brand-primary hover:bg-brand-soft dark:hover:bg-[#1E404A]"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{t.epBtnPreview}</span>
              </button>

              <button
                type="button"
                disabled={running}
                onClick={() => void handleConvert()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-brand-primary text-[#0F172A] hover:brightness-95 disabled:opacity-50 transition-all duration-200 ease-out dark:shadow-[0_0_16px_rgba(133,209,219,0.22)]"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{t.epBtnConvert}</span>
              </button>
            </div>
          </div>
        </section>

        <section className="lg:col-span-6 rounded-2xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] shadow-xs overflow-hidden flex flex-col min-h-[540px]">
          <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC]/80 dark:bg-[#142025] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <FileOutput className="w-4 h-4 text-brand-ink dark:text-brand-primary shrink-0" />
              <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F8FA] truncate">
                {t.epPreviewTitle}
              </span>
              <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-semibold bg-[#B6F2D1]/70 text-[#064E3B] dark:bg-[#10382C] dark:text-[#B6F2D1] shrink-0">
                {engineLabel}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <button
                type="button"
                disabled={!previewData || previewPage <= 0 || previewLoading}
                onClick={() => void fetchPreview(Math.max(0, previewPage - 1))}
                className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E2D33] disabled:opacity-40 hover:bg-brand-tint/40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="px-1.5 font-mono text-[11px] min-w-[44px] text-center">
                {previewData ? `${previewData.page_index + 1}/${previewData.page_count}` : "- / -"}
              </span>
              <button
                type="button"
                disabled={
                  !previewData || previewPage >= previewData.page_count - 1 || previewLoading
                }
                onClick={() =>
                  void fetchPreview(
                    Math.min((previewData?.page_count || 1) - 1, previewPage + 1)
                  )
                }
                className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E2D33] disabled:opacity-40 hover:bg-brand-tint/40"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              <div className="w-px h-4 bg-[#E2E8F0] dark:bg-[#1E2D33] mx-0.5" />

              <button
                type="button"
                disabled={!previewData || (!fitWidth && previewZoom <= 0.4)}
                onClick={handleZoomOut}
                className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E2D33] disabled:opacity-40 hover:bg-brand-tint/40"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!previewData}
                onClick={handleToggleFit}
                title={fitWidth ? "100%" : t.epZoomFit}
                className="px-1.5 py-0.5 rounded-md font-mono text-[11px] min-w-[54px] text-center hover:bg-brand-tint/40 disabled:opacity-40"
              >
                {fitWidth ? t.epZoomFit : `${Math.round(previewZoom * 100)}%`}
              </button>
              <button
                type="button"
                disabled={!previewData || (!fitWidth && previewZoom >= 3.0)}
                onClick={handleZoomIn}
                className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E2D33] disabled:opacity-40 hover:bg-brand-tint/40"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                disabled={previewLoading || !excelSource.trim()}
                onClick={() => void fetchPreview(previewPage)}
                className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E2D33] disabled:opacity-40 hover:bg-brand-tint/40"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${previewLoading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          <div
            ref={previewBoxRef}
            onWheel={handlePreviewWheel}
            className="flex-1 bg-[#E2E8F0]/55 dark:bg-[#0B1114] overflow-auto relative min-h-[470px] max-h-[680px]"
          >
            {previewLoading && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-white/60 dark:bg-black/50 backdrop-blur-xs text-xs font-medium">
                <Loader2 className="w-6 h-6 animate-spin text-brand-ink dark:text-brand-primary" />
                <span>{t.epPreviewLoading}</span>
              </div>
            )}

            {previewError ? (
              <div className="min-h-full p-4 flex items-center justify-center">
                <div className="max-w-sm px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200 text-center">
                  {previewError}
                </div>
              </div>
            ) : previewData ? (
              <div
                className={`${
                  fitWidth ? "w-full" : "min-w-full w-max"
                } min-h-full p-4 flex flex-col items-center justify-center gap-2`}
              >
                <img
                  ref={previewImgRef}
                  src={previewData.image_data_url}
                  alt={previewData.file_name}
                  style={
                    fitWidth
                      ? undefined
                      : { width: `${Math.round(basePageWidthPx * previewZoom)}px` }
                  }
                  className={`${
                    fitWidth ? "w-full max-w-full" : "max-w-none"
                  } h-auto rounded-lg shadow-xl border border-[#CBD5E1] dark:border-[#1E2D33] bg-white`}
                />
                <span className="text-[11px] font-mono text-[#475569] dark:text-[#94B4BC]">
                  {previewData.file_name} · {previewData.page_width_mm} ×{" "}
                  {previewData.page_height_mm} mm
                </span>
              </div>
            ) : (
              <div className="min-h-full p-4 flex items-center justify-center">
                <div className="max-w-xs text-center text-xs text-[#475569] dark:text-[#94B4BC] space-y-2">
                  <Eye className="w-8 h-8 mx-auto opacity-45" />
                  <p>{t.epPreviewEmpty}</p>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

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
      >
        <div className="space-y-3">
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

          <pre className="p-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0B1114] text-[11px] font-mono text-[#0F172A] dark:text-[#CBE4EA] max-h-48 overflow-y-auto whitespace-pre-wrap">
            {logs.length > 0 ? logs.join("\n") : t.stateIdle}
          </pre>
        </div>
      </AccordionCard>

      {editingLayout && (
        <CustomPaperLayoutModal
          t={t}
          open={true}
          layout={editingLayout.layout}
          onClose={() => setEditingLayout(null)}
          onSave={(saved) => {
            const next = editingLayout.isNew
              ? [...customLayouts, saved]
              : customLayouts.map((item) => (item.id === saved.id ? saved : item));
            void persistLayouts(next);
            setOptions((prev) => ({
              ...prev,
              paper_id: saved.id,
              orientation: saved.orientation,
              margin_preset: saved.margin_preset,
              margin_top_mm: saved.margin_top_mm,
              margin_bottom_mm: saved.margin_bottom_mm,
              margin_left_mm: saved.margin_left_mm,
              margin_right_mm: saved.margin_right_mm,
              fit_mode: saved.fit_mode,
              scale_percent: saved.scale_percent,
              center_h: saved.center_h,
              center_v: saved.center_v,
              gridlines: saved.gridlines,
            }));
            setEditingLayout(null);
          }}
        />
      )}
    </div>
  );
}
