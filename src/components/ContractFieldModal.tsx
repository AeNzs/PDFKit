import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { UiDictionary } from "../lib/i18n";
import type { ContractFieldRule, ContractFieldSourceType } from "../types/app";
import { ToggleSwitch } from "./ToggleSwitch";

interface ContractFieldModalProps {
  t: UiDictionary;
  open: boolean;
  initialField: ContractFieldRule | null;
  onClose: () => void;
  onSave: (field: ContractFieldRule) => void;
}

const EMPTY_FIELD: ContractFieldRule = {
  id: "",
  label: "",
  enabled: true,
  required: false,
  source_type: "table_col",
  keywords: [],
  pattern: "",
  default_value: "",
};

export function ContractFieldModal({
  t,
  open,
  initialField,
  onClose,
  onSave,
}: ContractFieldModalProps) {
  const [label, setLabel] = useState("");
  const [sourceType, setSourceType] = useState<ContractFieldSourceType>("table_col");
  const [keywordsText, setKeywordsText] = useState("");
  const [pattern, setPattern] = useState("");
  const [defaultVal, setDefaultVal] = useState("");
  const [required, setRequired] = useState(false);

  useEffect(() => {
    if (!open) return;
    const src = initialField ?? EMPTY_FIELD;
    setLabel(src.label);
    setSourceType(src.source_type);
    setKeywordsText((src.keywords || []).join(", "));
    setPattern(src.pattern || "");
    setDefaultVal(src.default_value || "");
    setRequired(Boolean(src.required));
  }, [open, initialField]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isEdit = Boolean(initialField);
  const needsKeywords = sourceType === "table_col" || sourceType === "doc_field";
  const needsPattern = sourceType === "filename_regex" || sourceType === "doc_field";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedLabel = label.trim();
    if (!trimmedLabel) return;

    const kws = keywordsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const generatedId =
      initialField?.id ||
      `custom_${trimmedLabel
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "")}_${Date.now().toString(36).slice(-4)}`;

    onSave({
      id: generatedId,
      label: trimmedLabel,
      enabled: initialField ? initialField.enabled : true,
      required: sourceType === "table_col" ? required : false,
      source_type: sourceType,
      keywords: needsKeywords ? kws : [],
      pattern: needsPattern ? pattern.trim() : "",
      default_value: defaultVal,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/40 dark:bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-2xl border border-brand-primary/45 dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] shadow-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F8FA]">
            {isEdit ? t.ceModalEditTitle : t.ceModalAddTitle}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-[#475569] dark:text-[#94B4BC] hover:bg-rose-500 hover:text-white transition-colors"
            aria-label={t.ceModalCancel}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <label className="block space-y-1">
            <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
              {t.ceModalLabel}
            </span>
            <input
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-[#0F172A] dark:text-[#F1F8FA] focus:outline-none focus:ring-2 focus:ring-brand-primary"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
              {t.ceModalSourceType}
            </span>
            <select
              value={sourceType}
              onChange={(e) => setSourceType(e.target.value as ContractFieldSourceType)}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-[#0F172A] dark:text-[#F1F8FA] focus:outline-none focus:ring-2 focus:ring-brand-primary"
            >
              <option value="table_col">{t.ceSourceTable}</option>
              <option value="doc_field">{t.ceSourceDoc}</option>
              <option value="filename_regex">{t.ceSourceFilenameRegex}</option>
              <option value="filename">{t.ceSourceFilename}</option>
            </select>
          </label>

          {needsKeywords && (
            <label className="block space-y-1">
              <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                {t.ceModalKeywords}
              </span>
              <input
                type="text"
                value={keywordsText}
                placeholder={t.ceModalKeywordsHint}
                onChange={(e) => setKeywordsText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-[#0F172A] dark:text-[#F1F8FA] focus:outline-none focus:ring-2 focus:ring-brand-primary"
              />
            </label>
          )}

          {needsPattern && (
            <label className="block space-y-1">
              <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                {t.ceModalPattern}
              </span>
              <input
                type="text"
                value={pattern}
                placeholder="(?:^|_)([A-Za-z0-9]+)-"
                onChange={(e) => setPattern(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] font-mono text-[#0F172A] dark:text-[#F1F8FA] focus:outline-none focus:ring-2 focus:ring-brand-primary"
              />
            </label>
          )}

          <label className="block space-y-1">
            <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
              {t.ceModalDefaultVal}
            </span>
            <input
              type="text"
              value={defaultVal}
              onChange={(e) => setDefaultVal(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-[#0F172A] dark:text-[#F1F8FA] focus:outline-none focus:ring-2 focus:ring-brand-primary"
            />
          </label>

          {sourceType === "table_col" && (
            <div className="pt-1">
              <ToggleSwitch
                checked={required}
                onChange={setRequired}
                label={t.ceModalRequired}
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#1E2D33]">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] text-[#475569] dark:text-[#94B4BC] hover:bg-[#F8FAFC] dark:hover:bg-[#172328] transition-colors"
          >
            {t.ceModalCancel}
          </button>
          <button
            type="submit"
            disabled={!label.trim()}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-brand-primary hover:bg-brand-primary-hover text-[#0F172A] disabled:opacity-50 transition-all duration-200"
          >
            {t.ceModalSave}
          </button>
        </div>
      </form>
    </div>
  );
}
