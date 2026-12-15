import { useEffect, useState } from "react";
import { ArrowLeftRight, X } from "lucide-react";
import type { UiDictionary } from "../lib/i18n";
import type { CustomPaperLayout } from "../types/app";

interface CustomPaperLayoutModalProps {
  t: UiDictionary;
  open: boolean;
  layout: CustomPaperLayout;
  onClose: () => void;
  onSave: (layout: CustomPaperLayout) => void;
}

export function CustomPaperLayoutModal({
  t,
  open,
  layout,
  onClose,
  onSave,
}: CustomPaperLayoutModalProps) {
  const [form, setForm] = useState<CustomPaperLayout>(layout);

  useEffect(() => {
    if (open) setForm({ ...layout });
  }, [open, layout]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const shortMm = Math.min(form.width_mm || 210, form.height_mm || 297);
  const longMm = Math.max(form.width_mm || 210, form.height_mm || 297);
  const dispW = form.orientation === "landscape" ? longMm : shortMm;
  const dispH = form.orientation === "landscape" ? shortMm : longMm;
  const maxDim = Math.max(dispW, dispH, 1);
  const boxW = Math.max(26, Math.round((dispW / maxDim) * 76));
  const boxH = Math.max(26, Math.round((dispH / maxDim) * 76));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/40 dark:bg-black/60 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#85D1DB]/45 dark:border-[#1E2D33] bg-white/95 dark:bg-[#111A1E]/95 backdrop-blur-xl shadow-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F8FA]">
            {t.epModalTitle}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-[#475569] hover:bg-rose-500 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Name + Live Mini Paper Ratio Preview */}
        <div className="flex items-center gap-4">
          <div className="flex-1 space-y-3 text-xs">
            <label className="block space-y-1">
              <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                {t.epModalName}
              </span>
              <input
                type="text"
                value={form.name}
                placeholder={t.epModalNamePh}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]"
              />
            </label>

            <div className="flex items-end gap-2">
              <label className="flex-1 space-y-1">
                <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                  {t.epModalWidthMm}
                </span>
                <input
                  type="number"
                  min={30}
                  max={1200}
                  step={1}
                  value={form.width_mm}
                  onChange={(e) => setForm({ ...form, width_mm: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] font-mono"
                />
              </label>

              <button
                type="button"
                title={t.epModalSwap}
                onClick={() =>
                  setForm({ ...form, width_mm: form.height_mm, height_mm: form.width_mm })
                }
                className="p-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-[#C9FDF2]/45 dark:hover:bg-[#192B31] shrink-0"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>

              <label className="flex-1 space-y-1">
                <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
                  {t.epModalHeightMm}
                </span>
                <input
                  type="number"
                  min={30}
                  max={1200}
                  step={1}
                  value={form.height_mm}
                  onChange={(e) => setForm({ ...form, height_mm: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] font-mono"
                />
              </label>
            </div>
          </div>

          <div className="w-28 shrink-0 flex flex-col items-center justify-center gap-1.5 p-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]">
            <div className="h-20 w-20 flex items-center justify-center">
              <div
                className="rounded border-2 border-[#85D1DB] bg-white dark:bg-[#16282E] shadow-xs flex items-center justify-center"
                style={{ width: `${boxW}px`, height: `${boxH}px` }}
              >
                <span className="text-[9px] font-mono text-[#0F766E] dark:text-[#85D1DB]">
                  {form.orientation === "landscape" ? "L" : "P"}
                </span>
              </div>
            </div>
            <span className="text-[10px] font-mono text-[#475569] dark:text-[#94B4BC]">
              {dispW}×{dispH} mm
            </span>
          </div>
        </div>

        {/* Default Orientation + Scaling */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="space-y-1">
            <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
              {t.epLblOrientation}
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619]">
              {(["portrait", "landscape"] as const).map((ori) => (
                <button
                  key={ori}
                  type="button"
                  onClick={() => setForm({ ...form, orientation: ori })}
                  className={`py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    form.orientation === ori
                      ? "bg-[#B3EBF2] text-[#0F172A] dark:bg-[#163038] dark:text-[#85D1DB]"
                      : "text-[#475569] dark:text-[#94B4BC]"
                  }`}
                >
                  {ori === "portrait" ? t.epPortrait : t.epLandscape}
                </button>
              ))}
            </div>
          </div>

          <label className="space-y-1">
            <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
              {t.epLblScaling}
            </span>
            <select
              value={form.fit_mode}
              onChange={(e) =>
                setForm({
                  ...form,
                  fit_mode: e.target.value as CustomPaperLayout["fit_mode"],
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

        {form.fit_mode === "custom_scale" && (
          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
              {t.epFitCustom}
            </span>
            <input
              type="number"
              min={10}
              max={400}
              value={form.scale_percent}
              onChange={(e) => setForm({ ...form, scale_percent: Number(e.target.value) })}
              className="w-32 px-3 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] font-mono"
            />
          </label>
        )}

        {/* Margin preset */}
        <div className="space-y-2 text-xs">
          <label className="block space-y-1">
            <span className="font-semibold text-[#475569] dark:text-[#94B4BC]">
              {t.epLblMargin}
            </span>
            <select
              value={form.margin_preset}
              onChange={(e) =>
                setForm({
                  ...form,
                  margin_preset: e.target.value as CustomPaperLayout["margin_preset"],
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

          {form.margin_preset === "custom" && (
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
                    value={form[field]}
                    onChange={(e) => setForm({ ...form, [field]: Number(e.target.value) })}
                    className="w-full px-2 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] font-mono"
                  />
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Center & Gridlines defaults */}
        <div className="flex flex-wrap gap-4 text-xs pt-1">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={form.center_h}
              onChange={(e) => setForm({ ...form, center_h: e.target.checked })}
              className="rounded accent-[#0F766E]"
            />
            <span>{t.epOptCenterH}</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={form.center_v}
              onChange={(e) => setForm({ ...form, center_v: e.target.checked })}
              className="rounded accent-[#0F766E]"
            />
            <span>{t.epOptCenterV}</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={form.gridlines}
              onChange={(e) => setForm({ ...form, gridlines: e.target.checked })}
              className="rounded accent-[#0F766E]"
            />
            <span>{t.epOptGridlines}</span>
          </label>
        </div>

        <p className="text-[11px] text-[#475569] dark:text-[#94B4BC]">{t.epModalDefaultsHint}</p>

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
            disabled={!form.name.trim() || form.width_mm < 30 || form.height_mm < 30}
            onClick={() =>
              onSave({
                ...form,
                name: form.name.trim(),
                width_mm: Math.max(30, Math.min(1200, Number(form.width_mm) || 210)),
                height_mm: Math.max(30, Math.min(1200, Number(form.height_mm) || 297)),
              })
            }
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#85D1DB] text-[#0F172A] hover:brightness-95 disabled:opacity-40"
          >
            {t.btnSave}
          </button>
        </div>
      </div>
    </div>
  );
}
