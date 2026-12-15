import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Eye,
  FileSearch,
  FileSpreadsheet,
  FolderOpen,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Table2,
  Trash2,
} from "lucide-react";
import { AccordionCard } from "../components/AccordionCard";
import { ContractFieldModal } from "../components/ContractFieldModal";
import { DropZoneInput } from "../components/DropZoneInput";
import { ToggleSwitch } from "../components/ToggleSwitch";
import {
  backendCall,
  isTauriRuntime,
  pickFileDialog,
  saveFileDialog,
  subscribeLogEvents,
  subscribeProgressEvents,
} from "../lib/backend";
import type { UiDictionary } from "../lib/i18n";
import { usePersistedPath } from "../lib/recentPaths";
import type {
  ContractExtractResult,
  ContractExtractorConfig,
  ContractFieldRule,
  ContractFieldSourceType,
  ContractSampleInspectResult,
} from "../types/app";

interface ContractExtractorViewProps {
  t: UiDictionary;
}

const FALLBACK_CONFIG: ContractExtractorConfig = {
  header_detect_keywords: [
    "序号|No.",
    "工作编号|物料编码|Kode Material|No Kerja|品名|物品名称|Item Name",
  ],
  row_number_keywords: ["序号", "No."],
  stop_keywords: [
    "大写",
    "Total Belum Termasuk PPN",
    "不含税总金额",
    "Subtotal",
    "Grand Total",
    "合计",
    "小计",
  ],
  dedup_enabled: true,
  dedup_field_label: "No Kerja",
  dedup_keep: "last",
  scan_subfolders: false,
  all_sheets: false,
  flatten_newlines: true,
  exclude_prefixes: ["~$", "Hasil_Rekap_Kontrak", "Hasil_Ekstrak_Kontrak"],
  output_filename: "Hasil_Rekap_Kontrak.xlsx",
  fields: [
    {
      id: "kerja_no",
      label: "No Kerja",
      enabled: true,
      required: true,
      source_type: "table_col",
      keywords: ["工作编号", "No Kerja", "Kerja No", "物料编码", "Kode Material", "Material Code"],
      pattern: "",
      default_value: "",
    },
    {
      id: "nama_barang",
      label: "Nama Barang",
      enabled: true,
      required: true,
      source_type: "table_col",
      keywords: ["物品名称", "Nama Barang", "品名", "Item Name", "Material Name"],
      pattern: "",
      default_value: "",
    },
    {
      id: "spek_barang",
      label: "Spek Barang",
      enabled: true,
      required: true,
      source_type: "table_col",
      keywords: ["规格型号", "规格", "Spesifikasi", "Specification"],
      pattern: "",
      default_value: "",
    },
    {
      id: "satuan",
      label: "Satuan",
      enabled: true,
      required: true,
      source_type: "table_col",
      keywords: ["单位", "Unit", "Satuan", "Purchase Unit"],
      pattern: "",
      default_value: "",
    },
    {
      id: "pt_pemilik",
      label: "PT Pemilik",
      enabled: true,
      required: false,
      source_type: "filename_regex",
      keywords: [],
      pattern: "(?:^PO-|^|_)([A-Za-z0-9]+)-",
      default_value: "TIDAK_DIKETAHUI",
    },
    {
      id: "tgl_kirim",
      label: "Tanggal Kirim",
      enabled: false,
      required: false,
      source_type: "table_col",
      keywords: ["交货日期", "Tanggal Penyerahan", "Tanggal Kirim"],
      pattern: "",
      default_value: "",
    },
    {
      id: "jumlah",
      label: "Jumlah",
      enabled: false,
      required: false,
      source_type: "table_col",
      keywords: ["数量", "Jumlah", "Qty"],
      pattern: "",
      default_value: "",
    },
    {
      id: "harga_satuan",
      label: "Harga Satuan",
      enabled: false,
      required: false,
      source_type: "table_col",
      keywords: ["不含税单价", "单价", "Harga Satuan", "Unit Price"],
      pattern: "",
      default_value: "",
    },
    {
      id: "total_harga",
      label: "Total Harga",
      enabled: false,
      required: false,
      source_type: "table_col",
      keywords: ["总价", "Total Harga", "Total(IDR)", "Total Price"],
      pattern: "",
      default_value: "",
    },
    {
      id: "no_kontrak",
      label: "No Kontrak / PO",
      enabled: false,
      required: false,
      source_type: "doc_field",
      keywords: ["Nomor Kontrak", "合同号", "PO Number", "订单编号", "PO No", "P.O. No"],
      pattern: "",
      default_value: "",
    },
    {
      id: "supplier",
      label: "Supplier / Penjual",
      enabled: false,
      required: false,
      source_type: "doc_field",
      keywords: ["Pihak Penjual", "卖方", "Suppler Name", "Supplier Name"],
      pattern: "",
      default_value: "",
    },
    {
      id: "pembeli",
      label: "Pembeli",
      enabled: false,
      required: false,
      source_type: "doc_field",
      keywords: ["Pihak Pembeli", "买方"],
      pattern: "",
      default_value: "",
    },
    {
      id: "tgl_kontrak",
      label: "Tanggal Kontrak",
      enabled: false,
      required: false,
      source_type: "doc_field",
      keywords: ["PO Issue Date", "签署于", "Tanggal Kontrak"],
      pattern: "",
      default_value: "",
    },
    {
      id: "nama_file",
      label: "Nama File",
      enabled: false,
      required: false,
      source_type: "filename",
      keywords: [],
      pattern: "",
      default_value: "",
    },
  ],
};

function parseCsvInput(raw: string): string[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function ContractExtractorView({ t }: ContractExtractorViewProps) {
  const [sourceDir, setSourceDir] = usePersistedPath("contract_source");
  const [outputPath, setOutputPath] = useState("");
  const [config, setConfig] = useState<ContractExtractorConfig>(FALLBACK_CONFIG);

  const [configOpen, setConfigOpen] = useState(false);
  const [configTab, setConfigTab] = useState<"columns" | "rules">("columns");
  const [outputOpen, setOutputOpen] = useState(false);
  const [outputTab, setOutputTab] = useState<"data" | "files" | "logs">("data");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingIdx, setEditingIdx] = useState<number | null>(null);

  const [sampleInfo, setSampleInfo] = useState<ContractSampleInspectResult | null>(null);
  const [result, setResult] = useState<ContractExtractResult | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: "idle" | "ok" | "err"; text: string }>({
    kind: "idle",
    text: "",
  });

  // Load persisted config in Tauri mode
  useEffect(() => {
    if (!isTauriRuntime()) return;
    backendCall<ContractExtractorConfig>("contract.load_config")
      .then((loaded) => {
        if (loaded && Array.isArray(loaded.fields)) {
          setConfig(loaded);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    let unLog: (() => void) | undefined;
    let unProg: (() => void) | undefined;

    subscribeLogEvents((p) => {
      if (p.channel && p.channel !== "contract_extractor") return;
      setLogs((prev) => [...prev, p.line]);
    }).then((fn) => {
      unLog = fn;
    });

    subscribeProgressEvents((p) => {
      if (p.channel && p.channel !== "contract_extractor") return;
      if (p.total > 0) setProgress(Math.round((p.current * 100) / p.total));
    }).then((fn) => {
      unProg = fn;
    });

    return () => {
      unLog?.();
      unProg?.();
    };
  }, []);

  const enabledFields = useMemo(
    () => config.fields.filter((f) => f.enabled),
    [config.fields]
  );

  const persistConfig = useCallback(
    async (nextCfg: ContractExtractorConfig, silent = false) => {
      setConfig(nextCfg);
      if (!isTauriRuntime()) {
        if (!silent) setNotice({ kind: "ok", text: t.ceConfigSaved });
        return;
      }
      try {
        const saved = await backendCall<ContractExtractorConfig>("contract.save_config", {
          config: nextCfg,
        });
        setConfig(saved);
        if (!silent) setNotice({ kind: "ok", text: t.ceConfigSaved });
      } catch (err) {
        if (!silent) setNotice({ kind: "err", text: String(err) });
      }
    },
    [t.ceConfigSaved]
  );

  const handleResetConfig = async () => {
    if (!isTauriRuntime()) {
      setConfig(FALLBACK_CONFIG);
      setNotice({ kind: "ok", text: t.ceConfigReset });
      return;
    }
    try {
      const reset = await backendCall<ContractExtractorConfig>("contract.reset_config");
      setConfig(reset);
      setNotice({ kind: "ok", text: t.ceConfigReset });
    } catch (err) {
      setNotice({ kind: "err", text: String(err) });
    }
  };

  const handleInspectSample = async () => {
    const file = await pickFileDialog(t.ceInspectSampleBtn, ["xlsx"]);
    if (!file) return;
    try {
      const info = await backendCall<ContractSampleInspectResult>(
        "contract.inspect_sample",
        { samplePath: file, config }
      );
      setSampleInfo(info);
      setNotice({ kind: "idle", text: "" });
    } catch (err) {
      setNotice({ kind: "err", text: String(err) });
    }
  };

  const runAction = async (mode: "preview" | "export") => {
    if (!sourceDir.trim()) return;
    setBusy(true);
    setProgress(0);
    setLogs([]);
    setNotice({ kind: "idle", text: "" });
    setOutputOpen(true);

    try {
      await persistConfig(config, true);
      const rpc = mode === "preview" ? "contract.preview" : "contract.export";
      const params: Record<string, unknown> = {
        sourceDir: sourceDir.trim(),
        config,
      };
      if (mode === "export" && outputPath.trim()) {
        params.outputPath = outputPath.trim();
      }
      const res = await backendCall<ContractExtractResult>(rpc, params);
      setResult(res);
      setOutputTab("data");
      if (mode === "export" && res.output_path) {
        setNotice({ kind: "ok", text: `${t.ceExportDone} (${res.output_path})` });
      }
    } catch (err) {
      setNotice({ kind: "err", text: String(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleBrowseOutput = async () => {
    const picked = await saveFileDialog(
      t.ceOutputFileLabel,
      outputPath.trim() || config.output_filename || "Hasil_Rekap_Kontrak.xlsx",
      ["xlsx"]
    );
    if (picked) setOutputPath(picked);
  };

  const updateField = (idx: number, patch: Partial<ContractFieldRule>) => {
    const nextFields = config.fields.map((f, i) => (i === idx ? { ...f, ...patch } : f));
    setConfig({ ...config, fields: nextFields });
  };

  const moveField = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= config.fields.length) return;
    const copy = [...config.fields];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    setConfig({ ...config, fields: copy });
  };

  const deleteField = (idx: number) => {
    setConfig({
      ...config,
      fields: config.fields.filter((_, i) => i !== idx),
    });
  };

  const handleModalSave = (field: ContractFieldRule) => {
    if (editingIdx === null) {
      setConfig({ ...config, fields: [...config.fields, field] });
    } else {
      setConfig({
        ...config,
        fields: config.fields.map((f, i) => (i === editingIdx ? field : f)),
      });
    }
    setModalOpen(false);
    setEditingIdx(null);
  };

  const sourceTypeLabel = (stype: ContractFieldSourceType) => {
    if (stype === "table_col") return t.ceSourceTable;
    if (stype === "doc_field") return t.ceSourceDoc;
    if (stype === "filename_regex") return t.ceSourceFilenameRegex;
    return t.ceSourceFilename;
  };

  const maxDisplayRows = 250;
  const visibleRows = result ? result.rows.slice(0, maxDisplayRows) : [];

  return (
    <div className="space-y-4">
      {/* Main Header & Controls Card */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] p-5 space-y-4 shadow-sm">
        <div>
          <h1 className="text-base font-bold text-[#0F172A] dark:text-[#F1F8FA] flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-[#0F766E] dark:text-[#85D1DB]" />
            <span>{t.ceTitle}</span>
          </h1>
          <p className="text-xs text-[#475569] dark:text-[#94B4BC] mt-0.5">{t.ceDesc}</p>
        </div>

        {/* Inputs Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <DropZoneInput
            label={t.ceSourceDirLabel}
            value={sourceDir}
            onChange={setSourceDir}
            mode="dir"
            placeholder={t.ceSourceDirPh}
            dialogTitle={t.ceSourceDirLabel}
            browseLabel={t.btnBrowse}
            historyKey="contract_source"
            recentLabel={t.recentPathsTitle}
          />

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F8FA]">
              {t.ceOutputFileLabel}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={outputPath}
                onChange={(e) => setOutputPath(e.target.value)}
                placeholder={t.ceOutputFilePh}
                className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-xs text-[#0F172A] dark:text-[#F1F8FA] focus:outline-none focus:ring-2 focus:ring-[#85D1DB]"
              />
              <button
                type="button"
                onClick={() => void handleBrowseOutput()}
                className="px-3 py-2.5 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#162228] text-[#0F172A] dark:text-[#F1F8FA] hover:border-[#85D1DB] transition-colors whitespace-nowrap shrink-0"
              >
                {t.btnBrowse}
              </button>
            </div>
          </div>
        </div>

        {/* Options + Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4">
            <ToggleSwitch
              checked={config.scan_subfolders}
              onChange={(v) => setConfig({ ...config, scan_subfolders: v })}
              label={t.ceScanSubfolders}
            />
            <ToggleSwitch
              checked={config.all_sheets}
              onChange={(v) => setConfig({ ...config, all_sheets: v })}
              label={t.ceAllSheets}
            />
            <ToggleSwitch
              checked={config.flatten_newlines}
              onChange={(v) => setConfig({ ...config, flatten_newlines: v })}
              label={t.ceFlattenNewlines}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleInspectSample()}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#162228] text-[#0F172A] dark:text-[#F1F8FA] hover:border-[#85D1DB] transition-all duration-200 whitespace-nowrap"
            >
              <FileSearch className="w-3.5 h-3.5" />
              <span>{t.ceInspectSampleBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => void runAction("preview")}
              disabled={busy || !sourceDir.trim()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#B3EBF2] hover:bg-[#9BE2EC] text-[#0F172A] disabled:opacity-50 transition-all duration-200 whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{t.cePreviewBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => void runAction("export")}
              disabled={busy || !sourceDir.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#85D1DB] hover:bg-[#6EC3CE] text-[#0F172A] disabled:opacity-50 shadow-sm transition-all duration-200 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{t.ceExportBtn}</span>
            </button>

            <button
              type="button"
              disabled={!result?.output_path && !sourceDir.trim()}
              onClick={() => {
                const target = result?.output_path || sourceDir.trim();
                if (target) backendCall("fs.open_path", { path: target }).catch(() => {});
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] text-[#475569] dark:text-[#94B4BC] hover:text-[#0F172A] dark:hover:text-[#F1F8FA] hover:border-[#85D1DB] disabled:opacity-40 transition-all duration-200 whitespace-nowrap"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{t.ceOpenOutputBtn}</span>
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        {busy && (
          <div className="w-full h-1.5 rounded-full bg-[#E2E8F0] dark:bg-[#1E2D33] overflow-hidden">
            <div
              className="h-full bg-[#85D1DB] transition-all duration-200"
              style={{ width: `${Math.max(progress, 8)}%` }}
            />
          </div>
        )}

        {/* Notice Banner */}
        {notice.kind !== "idle" && (
          <div
            className={`px-3.5 py-2.5 rounded-xl text-xs font-medium border ${
              notice.kind === "ok"
                ? "bg-[#B6F2D1]/50 border-[#85D1DB]/50 text-[#064E3B] dark:bg-[#12332B] dark:text-[#B6F2D1] dark:border-[#1F5647]"
                : "bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/50 dark:border-rose-900 dark:text-rose-200"
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* Sample Inspection Summary */}
        {sampleInfo && (
          <div className="rounded-xl border border-[#85D1DB]/40 bg-[#C9FDF2]/25 dark:bg-[#162228] p-3.5 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-semibold text-[#0F172A] dark:text-[#F1F8FA]">
                {t.ceSampleResultTitle}: <span className="font-mono">{sampleInfo.file_name}</span> (
                {sampleInfo.sheet_name})
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                  sampleInfo.header_row
                    ? "bg-[#B6F2D1] text-[#064E3B]"
                    : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200"
                }`}
              >
                {sampleInfo.header_row
                  ? `${t.ceSampleHeaderRow} ${sampleInfo.header_row}`
                  : t.ceSampleNotFound}
              </span>
            </div>
            {sampleInfo.detected_headers.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {sampleInfo.detected_headers.map((h) => (
                  <span
                    key={`${h.col_letter}-${h.text}`}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-[#111A1E] border border-[#E2E8F0] dark:border-[#1E2D33] text-[11px]"
                  >
                    <span className="font-mono font-bold text-[#0F766E] dark:text-[#85D1DB]">
                      {h.col_letter}
                    </span>
                    <span className="text-[#0F172A] dark:text-[#F1F8FA]">{h.text}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Accordion 1: Column & Rule Config */}
      <AccordionCard
        title={t.ceConfigTitle}
        icon={<SlidersHorizontal className="w-4 h-4 text-[#0F766E] dark:text-[#85D1DB]" />}
        badge={`${enabledFields.length}/${config.fields.length}`}
        open={configOpen}
        onOpenChange={setConfigOpen}
        headerRight={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setEditingIdx(null);
                setModalOpen(true);
              }}
              title={t.ceAddFieldBtn}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#B3EBF2] hover:bg-[#9BE2EC] text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.ceAddFieldBtn.replace(/^\+\s*/, "")}</span>
            </button>
            <button
              type="button"
              onClick={() => void persistConfig(config)}
              title={t.ceSaveConfigBtn}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#85D1DB] hover:bg-[#6EC3CE] text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{t.ceSaveConfigBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleResetConfig()}
              title={t.ceResetConfigBtn}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] text-[#475569] dark:text-[#94B4BC] hover:border-[#85D1DB] transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{t.ceResetConfigBtn}</span>
            </button>
          </div>
        }
      >
        <div className="space-y-3 pt-2">
          <div className="inline-flex p-1 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1619] border border-[#E2E8F0] dark:border-[#1E2D33]">
            <button
              type="button"
              onClick={() => setConfigTab("columns")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                configTab === "columns"
                  ? "bg-[#85D1DB] text-[#0F172A] shadow-sm"
                  : "text-[#475569] dark:text-[#94B4BC]"
              }`}
            >
              {t.ceColumnsTab} ({config.fields.length})
            </button>
            <button
              type="button"
              onClick={() => setConfigTab("rules")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                configTab === "rules"
                  ? "bg-[#85D1DB] text-[#0F172A] shadow-sm"
                  : "text-[#475569] dark:text-[#94B4BC]"
              }`}
            >
              {t.ceRulesTab}
            </button>
          </div>

          {configTab === "columns" ? (
            <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33]">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F8FAFC] dark:bg-[#0E1619] text-[#475569] dark:text-[#94B4BC] border-b border-[#E2E8F0] dark:border-[#1E2D33]">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold w-16">{t.ceColActive}</th>
                    <th className="px-3 py-2.5 font-semibold">{t.ceColName}</th>
                    <th className="px-3 py-2.5 font-semibold">{t.ceColSource}</th>
                    <th className="px-3 py-2.5 font-semibold">{t.ceColKeywords}</th>
                    <th className="px-3 py-2.5 font-semibold text-center w-20">{t.ceColRequired}</th>
                    <th className="px-3 py-2.5 font-semibold text-right w-32">{t.ceColActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E2D33]">
                  {config.fields.map((field, idx) => (
                    <tr
                      key={field.id}
                      className="hover:bg-[#C9FDF2]/20 dark:hover:bg-[#162228]/70 transition-colors"
                    >
                      <td className="px-3 py-2">
                        <ToggleSwitch
                          checked={field.enabled}
                          onChange={(checked) => updateField(idx, { enabled: checked })}
                          ariaLabel={field.label}
                        />
                      </td>
                      <td className="px-3 py-2 font-semibold text-[#0F172A] dark:text-[#F1F8FA] whitespace-nowrap">
                        {field.label}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#B3EBF2]/55 dark:bg-[#17282E] text-[#0F172A] dark:text-[#85D1DB]">
                          {sourceTypeLabel(field.source_type)}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-[#475569] dark:text-[#94B4BC] max-w-xs truncate">
                        {field.source_type === "filename"
                          ? "-"
                          : field.keywords.length > 0
                          ? field.keywords.join(", ")
                          : field.pattern || "-"}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {field.required ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#B6F2D1] text-[#064E3B]">
                            {t.ceColRequired}
                          </span>
                        ) : (
                          <span className="text-[#94A3B8]">-</span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveField(idx, -1)}
                            className="p-1 rounded-lg text-[#475569] dark:text-[#94B4BC] hover:bg-[#E2E8F0] dark:hover:bg-[#1E2D33] disabled:opacity-30"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === config.fields.length - 1}
                            onClick={() => moveField(idx, 1)}
                            className="p-1 rounded-lg text-[#475569] dark:text-[#94B4BC] hover:bg-[#E2E8F0] dark:hover:bg-[#1E2D33] disabled:opacity-30"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingIdx(idx);
                              setModalOpen(true);
                            }}
                            className="p-1 rounded-lg text-[#0F766E] dark:text-[#85D1DB] hover:bg-[#B3EBF2]/50 dark:hover:bg-[#17282E]"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteField(idx)}
                            className="p-1 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                  {t.ceHeaderDetectLabel}
                </span>
                <input
                  type="text"
                  value={config.header_detect_keywords.join(", ")}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      header_detect_keywords: parseCsvInput(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                  {t.ceRowNumLabel}
                </span>
                <input
                  type="text"
                  value={config.row_number_keywords.join(", ")}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      row_number_keywords: parseCsvInput(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                  {t.ceStopKeywordsLabel}
                </span>
                <input
                  type="text"
                  value={config.stop_keywords.join(", ")}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      stop_keywords: parseCsvInput(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                  {t.ceExcludePrefixLabel}
                </span>
                <input
                  type="text"
                  value={config.exclude_prefixes.join(", ")}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      exclude_prefixes: parseCsvInput(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]"
                />
              </label>

              <div className="md:col-span-2 flex flex-wrap items-center gap-4 pt-2 border-t border-[#E2E8F0] dark:border-[#1E2D33]">
                <ToggleSwitch
                  checked={config.dedup_enabled}
                  onChange={(v) => setConfig({ ...config, dedup_enabled: v })}
                  label={t.ceDedupEnable}
                />

                {config.dedup_enabled && (
                  <>
                    <label className="flex items-center gap-2">
                      <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                        {t.ceDedupFieldLabel}:
                      </span>
                      <select
                        value={config.dedup_field_label}
                        onChange={(e) =>
                          setConfig({ ...config, dedup_field_label: e.target.value })
                        }
                        className="px-2.5 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]"
                      >
                        {enabledFields.map((f) => (
                          <option key={f.id} value={f.label}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="flex items-center gap-2">
                      <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                        {t.ceDedupKeepLabel}:
                      </span>
                      <select
                        value={config.dedup_keep}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            dedup_keep: e.target.value as "first" | "last",
                          })
                        }
                        className="px-2.5 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]"
                      >
                        <option value="last">{t.ceDedupKeepLast}</option>
                        <option value="first">{t.ceDedupKeepFirst}</option>
                      </select>
                    </label>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </AccordionCard>

      {/* Accordion 2: Extraction Preview & Status Logs */}
      <AccordionCard
        title={t.ceOutputTitle}
        icon={<Table2 className="w-4 h-4 text-[#0F766E] dark:text-[#85D1DB]" />}
        badge={result ? result.summary.final_items : undefined}
        open={outputOpen}
        onOpenChange={setOutputOpen}
      >
        {!result ? (
          <p className="text-xs text-[#475569] dark:text-[#94B4BC] py-4 text-center">
            {t.ceEmptyState}
          </p>
        ) : (
          <div className="space-y-3 pt-2">
            {/* Summary Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] p-3">
                <div className="text-lg font-bold text-[#0F172A] dark:text-[#F1F8FA]">
                  {result.summary.total_files}
                </div>
                <div className="text-[11px] text-[#475569] dark:text-[#94B4BC]">
                  {t.ceStatFiles}
                </div>
              </div>
              <div className="rounded-xl border border-[#85D1DB]/40 bg-[#B6F2D1]/40 dark:bg-[#12332B] p-3">
                <div className="text-lg font-bold text-[#064E3B] dark:text-[#B6F2D1]">
                  {result.summary.success_files}
                </div>
                <div className="text-[11px] text-[#064E3B]/80 dark:text-[#B6F2D1]/80">
                  {t.ceStatSuccess}
                </div>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#C9FDF2]/30 dark:bg-[#162228] p-3">
                <div className="text-lg font-bold text-[#0F172A] dark:text-[#85D1DB]">
                  {result.summary.final_items}
                </div>
                <div className="text-[11px] text-[#475569] dark:text-[#94B4BC]">
                  {t.ceStatItems}
                </div>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] p-3">
                <div className="text-lg font-bold text-[#0F172A] dark:text-[#F1F8FA]">
                  {result.summary.duplicates_removed}
                </div>
                <div className="text-[11px] text-[#475569] dark:text-[#94B4BC]">
                  {t.ceStatDeduped}
                </div>
              </div>
            </div>

            {/* Sub-tabs */}
            <div className="inline-flex p-1 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1619] border border-[#E2E8F0] dark:border-[#1E2D33]">
              <button
                type="button"
                onClick={() => setOutputTab("data")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  outputTab === "data"
                    ? "bg-[#85D1DB] text-[#0F172A] shadow-sm"
                    : "text-[#475569] dark:text-[#94B4BC]"
                }`}
              >
                {t.ceOutputTabData} ({result.rows.length})
              </button>
              <button
                type="button"
                onClick={() => setOutputTab("files")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  outputTab === "files"
                    ? "bg-[#85D1DB] text-[#0F172A] shadow-sm"
                    : "text-[#475569] dark:text-[#94B4BC]"
                }`}
              >
                {t.ceOutputTabFiles} ({result.logs.length})
              </button>
              <button
                type="button"
                onClick={() => setOutputTab("logs")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  outputTab === "logs"
                    ? "bg-[#85D1DB] text-[#0F172A] shadow-sm"
                    : "text-[#475569] dark:text-[#94B4BC]"
                }`}
              >
                {t.ceOutputTabLogs} ({logs.length})
              </button>
            </div>

            {outputTab === "data" && (
              <div className="overflow-x-auto max-h-96 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33]">
                <table className="w-full text-xs text-left">
                  <thead className="sticky top-0 bg-[#F8FAFC] dark:bg-[#0E1619] text-[#475569] dark:text-[#94B4BC] border-b border-[#E2E8F0] dark:border-[#1E2D33]">
                    <tr>
                      <th className="px-3 py-2 font-semibold w-10">#</th>
                      {result.columns.map((col) => (
                        <th key={col} className="px-3 py-2 font-semibold whitespace-nowrap">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E2D33]">
                    {visibleRows.map((row, rIdx) => (
                      <tr
                        key={rIdx}
                        className="hover:bg-[#C9FDF2]/20 dark:hover:bg-[#162228]/70"
                      >
                        <td className="px-3 py-2 text-[#94A3B8] font-mono">{rIdx + 1}</td>
                        {result.columns.map((col) => (
                          <td
                            key={col}
                            className="px-3 py-2 text-[#0F172A] dark:text-[#F1F8FA] max-w-xs truncate"
                            title={row[col] || ""}
                          >
                            {row[col] || ""}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {outputTab === "files" && (
              <div className="overflow-x-auto max-h-80 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33]">
                <table className="w-full text-xs text-left">
                  <thead className="sticky top-0 bg-[#F8FAFC] dark:bg-[#0E1619] text-[#475569] dark:text-[#94B4BC] border-b border-[#E2E8F0] dark:border-[#1E2D33]">
                    <tr>
                      <th className="px-3 py-2 font-semibold">{t.ceColFile}</th>
                      <th className="px-3 py-2 font-semibold w-28">{t.ceColStatus}</th>
                      <th className="px-3 py-2 font-semibold w-24 text-center">
                        {t.ceColItemCount}
                      </th>
                      <th className="px-3 py-2 font-semibold">{t.ceColMessage}</th>
                      <th className="px-3 py-2 font-semibold w-36">{t.ceColTime}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E2D33]">
                    {result.logs.map((entry, idx) => (
                      <tr
                        key={idx}
                        className="hover:bg-[#C9FDF2]/20 dark:hover:bg-[#162228]/70"
                      >
                        <td className="px-3 py-2 font-medium text-[#0F172A] dark:text-[#F1F8FA]">
                          {entry.file}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              entry.status === "SUKSES"
                                ? "bg-[#B6F2D1] text-[#064E3B]"
                                : entry.status === "WARNING"
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200"
                                : "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200"
                            }`}
                          >
                            {entry.status}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-center font-mono">{entry.item_count}</td>
                        <td className="px-3 py-2 text-[#475569] dark:text-[#94B4BC]">
                          {entry.error_message}
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px] text-[#64748B]">
                          {entry.time}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {outputTab === "logs" && (
              <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#0B1114] text-[#E2E8F0] p-3 font-mono text-[11px] max-h-64 overflow-y-auto space-y-1">
                {logs.map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </div>
            )}
          </div>
        )}
      </AccordionCard>

      <ContractFieldModal
        t={t}
        open={modalOpen}
        initialField={editingIdx !== null ? config.fields[editingIdx] : null}
        onClose={() => {
          setModalOpen(false);
          setEditingIdx(null);
        }}
        onSave={handleModalSave}
      />
    </div>
  );
}
