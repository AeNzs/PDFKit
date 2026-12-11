import { useState } from "react";
import { Check, Copy, Eye, FileText, FolderOpen, Play } from "lucide-react";
import { AccordionCard } from "../components/AccordionCard";
import { DropZoneInput } from "../components/DropZoneInput";
import { ToggleSwitch } from "../components/ToggleSwitch";
import { backendCall } from "../lib/backend";
import type { UiDictionary } from "../lib/i18n";

interface ListExporterViewProps {
  t: UiDictionary;
}

export function ListExporterView({ t }: ListExporterViewProps) {
  const [targetDir, setTargetDir] = useState("");
  const [incFolders, setIncFolders] = useState(true);
  const [incFiles, setIncFiles] = useState(true);
  const [incFolderFiles, setIncFolderFiles] = useState(true);

  const [outputs, setOutputs] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<string>("");
  const [outputOpen, setOutputOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<{ kind: "idle" | "done" | "error"; text: string }>({
    kind: "idle",
    text: "",
  });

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

  const handleExport = async () => {
    setOutputOpen(true);
    try {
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
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
    }
  };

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
        />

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
            <button
              type="button"
              onClick={handlePreview}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#B3EBF2]/70 dark:bg-[#173138] text-[#0F172A] dark:text-[#85D1DB] hover:bg-[#B3EBF2] dark:hover:bg-[#1E404A]"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{t.btnPreviewExport}</span>
            </button>

            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#85D1DB] text-[#0F172A] hover:brightness-95 transition-all duration-200 ease-out dark:shadow-[0_0_16px_rgba(133,209,219,0.22)]"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{t.btnRunExport}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Accordion Output (Collapsed by default, auto-opens on Preview / Export) */}
      <AccordionCard
        title={t.exportAccordionPreview}
        icon={<FileText className="w-4 h-4" />}
        badge={keys.length > 0 ? keys.length : undefined}
        open={outputOpen}
        onOpenChange={setOutputOpen}
        headerRight={
          currentContent ? (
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

          {keys.length === 0 ? (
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
