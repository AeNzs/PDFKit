import { useEffect, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { pickFolderDialog } from "../lib/backend";
import type { UiDictionary } from "../lib/i18n";
import type { LogicAliasRule, LogicSourceRule, SignatureRule, StoredSignature } from "../types/app";
import { ToggleSwitch } from "./ToggleSwitch";

export function SignatureRuleModal({
  t,
  open,
  rule,
  storedSignatures = [],
  onUploadSignature,
  onClose,
  onSave,
}: {
  t: UiDictionary;
  open: boolean;
  rule: SignatureRule;
  storedSignatures?: StoredSignature[];
  onUploadSignature?: () => Promise<string | null>;
  onClose: () => void;
  onSave: (updated: SignatureRule) => void;
}) {
  const [form, setForm] = useState<SignatureRule>(rule);
  useEffect(() => {
    if (open) setForm({ ...rule });
  }, [open, rule]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/40 dark:bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border border-brand-primary/40 dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] shadow-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F8FA]">
            {t.ruleEditTitle}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-xl text-[#475569] hover:bg-rose-500 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <ToggleSwitch
            checked={form.enabled}
            onChange={(v) => setForm({ ...form, enabled: v })}
            label={t.ruleEnabledLabel}
          />

          <label className="block space-y-1">
            <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
              {t.previewPlacementMode}
            </span>
            <select
              value={form.base}
              onChange={(e) => setForm({ ...form, base: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]"
            >
              <option value="text">{t.valText}</option>
              <option value="coordinate">{t.valCoord}</option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
              {t.ruleAnchorLabel}
            </span>
            <input
              type="text"
              value={form.anchor}
              onChange={(e) => setForm({ ...form, anchor: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]"
            />
          </label>

          <div className="space-y-1.5">
            <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
              {t.ruleImageLabel}
            </span>
            <div className="flex gap-1.5">
              <select
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] font-mono text-xs"
              >
                <option value="">{t.sigSelectPlaceholder}</option>
                {form.image &&
                  !storedSignatures.some((s) => s.name === form.image) && (
                    <option value={form.image}>
                      {form.image} ({t.sigMissingBadge})
                    </option>
                  )}
                {storedSignatures.map((sig) => (
                  <option key={sig.name} value={sig.name}>
                    {sig.name}
                  </option>
                ))}
              </select>
              {onUploadSignature && (
                <button
                  type="button"
                  onClick={async () => {
                    const imported = await onUploadSignature();
                    if (imported) setForm((prev) => ({ ...prev, image: imported }));
                  }}
                  className="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-brand-primary/60 bg-brand-soft/65 dark:bg-[#173138] text-[#0F172A] dark:text-brand-primary font-semibold hover:bg-brand-soft"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>{t.sigBtnUploadInline}</span>
                </button>
              )}
            </div>
            {(() => {
              const matched = storedSignatures.find((s) => s.name === form.image);
              if (!matched?.data_url) return null;
              return (
                <div className="p-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white flex items-center gap-2.5">
                  <img
                    src={matched.data_url}
                    alt={matched.name}
                    className="h-10 max-w-[120px] object-contain"
                  />
                  <span className="text-[11px] font-mono text-[#475569] truncate">
                    {matched.name}
                  </span>
                </div>
              );
            })()}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">X</span>
              <input
                type="number"
                step={0.5}
                value={form.offset_x}
                onChange={(e) => setForm({ ...form, offset_x: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">Y</span>
              <input
                type="number"
                step={0.5}
                value={form.offset_y}
                onChange={(e) => setForm({ ...form, offset_y: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                {t.previewWidth}
              </span>
              <input
                type="number"
                step={1}
                min={8}
                value={form.width}
                onChange={(e) => setForm({ ...form, width: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                {t.previewHeight}
              </span>
              <input
                type="number"
                step={1}
                min={8}
                value={form.height}
                onChange={(e) => setForm({ ...form, height: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] font-mono"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
              {t.ruleTargetPage}
            </span>
            <input
              type="text"
              value={form.page}
              onChange={(e) => setForm({ ...form, page: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] font-mono"
            />
          </label>
          <p className="text-[11px] text-[#475569] dark:text-[#94B4BC]">{t.ruleHelp}</p>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-[#F1F5F9] dark:hover:bg-[#19282E]"
          >
            {t.btnCancel}
          </button>
          <button
            type="button"
            onClick={() => onSave({ ...form, page: form.page.trim() || "all" })}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-brand-primary text-[#0F172A] hover:brightness-95"
          >
            {t.btnSave}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SourceRuleModal({
  t,
  open,
  rule,
  onClose,
  onSave,
}: {
  t: UiDictionary;
  open: boolean;
  rule: LogicSourceRule;
  onClose: () => void;
  onSave: (updated: LogicSourceRule) => void;
}) {
  const [form, setForm] = useState<LogicSourceRule>(rule);
  useEffect(() => {
    if (open) setForm({ ...rule });
  }, [open, rule]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/40 dark:bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-2xl border border-brand-primary/40 dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] shadow-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F8FA]">
            {t.logicDlgSourceTitle}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-xl text-[#475569] hover:bg-rose-500 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <ToggleSwitch
            checked={form.enabled}
            onChange={(v) => setForm({ ...form, enabled: v })}
            label={t.ruleEnabledLabel}
          />
          <label className="block space-y-1">
            <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
              {t.logicColSourceName}
            </span>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]"
            />
          </label>
          <div className="space-y-1">
            <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
              {t.logicColSourceDir}
            </span>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={form.source_dir}
                onChange={(e) => setForm({ ...form, source_dir: e.target.value })}
                className="flex-1 px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] font-mono"
              />
              <button
                type="button"
                onClick={async () => {
                  const d = await pickFolderDialog(t.logicColSourceDir, form.source_dir);
                  if (d) setForm({ ...form, source_dir: d });
                }}
                className="px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] font-semibold hover:bg-brand-tint/45 dark:hover:bg-[#192B31]"
              >
                {t.btnBrowse}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="space-y-1">
              <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                {t.logicPcolAction}
              </span>
              <select
                value={form.action}
                onChange={(e) => setForm({ ...form, action: e.target.value })}
                className="w-full px-2.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]"
              >
                <option value="copy">{t.logicActCopy}</option>
                <option value="move">{t.logicActMove}</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                {t.logicColMatchMode}
              </span>
              <select
                value={form.match_mode}
                onChange={(e) => setForm({ ...form, match_mode: e.target.value })}
                className="w-full px-2.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]"
              >
                <option value="token">{t.logicModeToken}</option>
                <option value="contains">{t.logicModeContains}</option>
                <option value="regex">{t.logicModeRegex}</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                {t.logicColConflict}
              </span>
              <select
                value={form.conflict}
                onChange={(e) => setForm({ ...form, conflict: e.target.value })}
                className="w-full px-2.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]"
              >
                <option value="skip">{t.logicConfSkip}</option>
                <option value="overwrite">{t.logicConfOverwrite}</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
              {t.logicColPattern}
            </span>
            <input
              type="text"
              placeholder="{KEY}"
              value={form.file_pattern}
              onChange={(e) => setForm({ ...form, file_pattern: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] font-mono"
            />
          </label>

          <ToggleSwitch
            checked={form.include_subfolders}
            onChange={(v) => setForm({ ...form, include_subfolders: v })}
            label={t.logicDlgSubfolders}
          />
          <p className="text-[11px] text-[#475569] dark:text-[#94B4BC]">{t.logicDlgHelpSource}</p>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33]"
          >
            {t.btnCancel}
          </button>
          <button
            type="button"
            disabled={!form.source_dir.trim()}
            onClick={() =>
              onSave({
                ...form,
                source_dir: form.source_dir.trim().replace(/^["']+|["']+$/g, ""),
                name: form.name.trim() || "Source",
              })
            }
            className="px-4 py-2 rounded-xl text-xs font-bold bg-brand-primary text-[#0F172A] hover:brightness-95 disabled:opacity-40"
          >
            {t.btnSave}
          </button>
        </div>
      </div>
    </div>
  );
}

export function AliasRuleModal({
  t,
  open,
  alias,
  onClose,
  onSave,
}: {
  t: UiDictionary;
  open: boolean;
  alias: LogicAliasRule;
  onClose: () => void;
  onSave: (updated: LogicAliasRule) => void;
}) {
  const [form, setForm] = useState<LogicAliasRule>(alias);
  useEffect(() => {
    if (open) setForm({ ...alias });
  }, [open, alias]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/40 dark:bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border border-brand-primary/40 dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] shadow-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F8FA]">
            {t.logicDlgAliasTitle}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-xl text-[#475569] hover:bg-rose-500 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <ToggleSwitch
            checked={form.enabled}
            onChange={(v) => setForm({ ...form, enabled: v })}
            label={t.ruleEnabledLabel}
          />
          <label className="block space-y-1">
            <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
              {t.logicColMatchCode}
            </span>
            <input
              type="text"
              placeholder="RIM-IWIP"
              value={form.match_code}
              onChange={(e) => setForm({ ...form, match_code: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] font-mono"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
              {t.logicColPtName}
            </span>
            <input
              type="text"
              placeholder="RIM"
              value={form.pt_name}
              onChange={(e) => setForm({ ...form, pt_name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]"
            />
          </label>
          <p className="text-[11px] text-[#475569] dark:text-[#94B4BC]">{t.logicDlgHelpAlias}</p>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33]"
          >
            {t.btnCancel}
          </button>
          <button
            type="button"
            disabled={!form.match_code.trim() || !form.pt_name.trim()}
            onClick={() =>
              onSave({
                ...form,
                match_code: form.match_code.trim(),
                pt_name: form.pt_name.trim(),
              })
            }
            className="px-4 py-2 rounded-xl text-xs font-bold bg-brand-primary text-[#0F172A] hover:brightness-95 disabled:opacity-40"
          >
            {t.btnSave}
          </button>
        </div>
      </div>
    </div>
  );
}
