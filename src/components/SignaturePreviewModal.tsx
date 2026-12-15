import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Move, X, ZoomIn } from "lucide-react";
import { backendCall } from "../lib/backend";
import type { UiDictionary } from "../lib/i18n";
import type { PdfPreviewPageData, SignatureRule } from "../types/app";

import { ToggleSwitch } from "./ToggleSwitch";

interface SignaturePreviewModalProps {
  t: UiDictionary;
  open: boolean;
  pdfSource: string;
  signatureDir?: string;
  rules: SignatureRule[];
  onClose: () => void;
  onApply: (editedRules: SignatureRule[]) => void;
}

type ResizeCorner = "nw" | "ne" | "sw" | "se";

type DragState =
  | {
      kind: "move" | `resize-${ResizeCorner}`;
      ruleIdx: number;
      startClientX: number;
      startClientY: number;
      origX: number;
      origY: number;
      origW: number;
      origH: number;
    }
  | null;

const round1 = (val: number) => Math.round(val * 10) / 10;

export function SignaturePreviewModal({
  t,
  open,
  pdfSource,
  signatureDir = "",
  rules,
  onClose,
  onApply,
}: SignaturePreviewModalProps) {
  const [editedRules, setEditedRules] = useState<SignatureRule[]>([]);
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [pageIndex, setPageIndex] = useState<number>(0);
  const [zoom, setZoom] = useState<number>(1.25);
  const [pageData, setPageData] = useState<PdfPreviewPageData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cursorPt, setCursorPt] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [lockAspect, setLockAspect] = useState(true);
  const [activeDrag, setActiveDrag] = useState<{ kind: string; ruleIdx: number } | null>(null);
  const dragRef = useRef<DragState>(null);
  const canvasBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setEditedRules(rules.map((r) => ({ ...r })));
      setSelectedIdx(rules.length > 0 ? 0 : -1);
      setPageIndex(0);
      setError("");
    }
  }, [open, rules]);

  const fetchPage = useCallback(
    async (pgIdx: number, zm: number, currentRules: SignatureRule[]) => {
      if (!open || !pdfSource) return;
      setLoading(true);
      setError("");
      try {
        const res = await backendCall<PdfPreviewPageData>("pdf.preview_page", {
          pdf_source: pdfSource,
          page_index: pgIdx,
          zoom: zm,
          rules: currentRules,
          signature_dir: signatureDir,
        });
        setPageData(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoading(false);
      }
    },
    [open, pdfSource, signatureDir]
  );

  useEffect(() => {
    if (open && editedRules.length >= 0) {
      void fetchPage(pageIndex, zoom, editedRules);
    }
    // Re-render page pixmap when pageIndex, zoom, or modal opens;
    // base changes trigger via handler below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pageIndex, zoom]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (selectedIdx < 0) return;
      const tag = (document.activeElement?.tagName || "").toUpperCase();
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      const step = e.shiftKey ? 5 : 1;
      let dx = 0;
      let dy = 0;
      if (e.key === "ArrowLeft") dx = -step;
      else if (e.key === "ArrowRight") dx = step;
      else if (e.key === "ArrowUp") dy = -step;
      else if (e.key === "ArrowDown") dy = step;
      if (dx === 0 && dy === 0) return;
      e.preventDefault();
      setEditedRules((prev) =>
        prev.map((rule, idx) =>
          idx === selectedIdx
            ? {
                ...rule,
                offset_x: round1(Number(rule.offset_x || 0) + dx),
                offset_y: round1(Number(rule.offset_y || 0) + dy),
              }
            : rule
        )
      );
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, selectedIdx]);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const dxPt = (e.clientX - d.startClientX) / zoom;
      const dyPt = (e.clientY - d.startClientY) / zoom;
      const keepRatio = e.shiftKey ? !lockAspect : lockAspect;

      setEditedRules((prev) =>
        prev.map((rule, idx) => {
          if (idx !== d.ruleIdx) return rule;
          if (d.kind === "move") {
            return {
              ...rule,
              offset_x: round1(d.origX + dxPt),
              offset_y: round1(d.origY + dyPt),
            };
          }

          const corner = d.kind.replace("resize-", "") as ResizeCorner;
          const fromLeft = corner === "nw" || corner === "sw";
          const fromTop = corner === "nw" || corner === "ne";

          const rawW = Math.max(10, d.origW + (fromLeft ? -dxPt : dxPt));
          const rawH = Math.max(10, d.origH + (fromTop ? -dyPt : dyPt));

          let newW = rawW;
          let newH = rawH;
          if (keepRatio && d.origH > 0) {
            const ratio = d.origW / d.origH;
            if (Math.abs(dxPt) >= Math.abs(dyPt)) {
              newW = rawW;
              newH = Math.max(10, newW / ratio);
            } else {
              newH = rawH;
              newW = Math.max(10, newH * ratio);
            }
          }

          const newX = fromLeft ? d.origX + (d.origW - newW) : d.origX;
          const newY = fromTop ? d.origY + (d.origH - newH) : d.origY;

          return {
            ...rule,
            offset_x: round1(newX),
            offset_y: round1(newY),
            width: round1(newW),
            height: round1(newH),
          };
        })
      );
    };
    const onPointerUp = () => {
      dragRef.current = null;
      setActiveDrag(null);
    };
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [zoom, lockAspect]);

  if (!open) return null;

  const selectedRule =
    selectedIdx >= 0 && selectedIdx < editedRules.length ? editedRules[selectedIdx] : null;
  const selectedOverlay =
    pageData?.overlays.find((o) => o.index === selectedIdx) ?? null;

  const computeLiveRect = (idx: number) => {
    const rule = editedRules[idx];
    const ov = pageData?.overlays.find((o) => o.index === idx);
    if (!rule || !ov || !rule.enabled || !ov.page_matches) return null;
    const base = String(rule.base || "text").toLowerCase();
    const w = Math.max(8, Number(rule.width || 60));
    const h = Math.max(8, Number(rule.height || 43));
    if (base === "coordinate") {
      return { x: Number(rule.offset_x || 0), y: Number(rule.offset_y || 0), width: w, height: h };
    }
    if (!ov.anchor_rect) return null;
    return {
      x: ov.anchor_rect.x + Number(rule.offset_x || 0),
      y: ov.anchor_rect.y + Number(rule.offset_y || 0),
      width: w,
      height: h,
    };
  };

  const handleCanvasDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!selectedRule || !canvasBoxRef.current) return;
    const box = canvasBoxRef.current.getBoundingClientRect();
    const ptX = (e.clientX - box.left) / zoom;
    const ptY = (e.clientY - box.top) / zoom;
    const base = String(selectedRule.base || "text").toLowerCase();

    if (base === "coordinate") {
      updateSelected({
        offset_x: Math.round(ptX * 10) / 10,
        offset_y: Math.round(ptY * 10) / 10,
      });
    } else if (selectedOverlay?.anchor_rect) {
      updateSelected({
        offset_x: Math.round((ptX - selectedOverlay.anchor_rect.x) * 10) / 10,
        offset_y: Math.round((ptY - selectedOverlay.anchor_rect.y) * 10) / 10,
      });
    }
  };

  const updateSelected = (patch: Partial<SignatureRule>, refreshBase = false) => {
    if (selectedIdx < 0) return;
    const next = editedRules.map((r, i) => (i === selectedIdx ? { ...r, ...patch } : r));
    setEditedRules(next);
    if (refreshBase) {
      void fetchPage(pageIndex, zoom, next);
    }
  };

  const statusText = () => {
    if (!selectedRule) return "";
    if (!selectedRule.enabled) return t.previewStatusDisabled;
    if (selectedOverlay && !selectedOverlay.page_matches) return t.previewStatusSkip;
    if (String(selectedRule.base).toLowerCase() === "coordinate") return t.previewStatusCoord;
    if (selectedOverlay?.anchor_rect) {
      return `${t.previewStatusMatched} (${selectedOverlay.anchor_rect.x.toFixed(1)}, ${selectedOverlay.anchor_rect.y.toFixed(1)})`;
    }
    return t.previewStatusUnmatched;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/45 dark:bg-black/65 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={t.previewModalTitle}
    >
      <div className="w-full max-w-6xl h-[86vh] flex flex-col rounded-2xl border border-[#85D1DB]/40 dark:border-[#1E2D33] bg-white/90 dark:bg-[#111A1E]/92 backdrop-blur-xl shadow-2xl overflow-hidden">
        {/* Top bar */}
        <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#1E2D33] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F8FA]">
              {t.previewModalTitle}
            </h2>
            {pageData && (
              <span className="px-2.5 py-0.5 rounded-xl text-[11px] font-medium bg-[#C9FDF2]/60 dark:bg-[#162C32] text-[#0F172A] dark:text-[#85D1DB]">
                {pageData.pdf_name}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Page controls */}
            <div className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] px-1.5 py-1">
              <button
                type="button"
                disabled={pageIndex <= 0}
                onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                className="p-1 rounded-lg hover:bg-[#C9FDF2]/50 dark:hover:bg-[#1C2E34] disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-semibold px-1.5">
                {t.previewPage} {pageIndex + 1} / {pageData?.page_count || 1}
              </span>
              <button
                type="button"
                disabled={!pageData || pageIndex >= pageData.page_count - 1}
                onClick={() =>
                  setPageIndex((p) =>
                    pageData ? Math.min(pageData.page_count - 1, p + 1) : p
                  )
                }
                className="p-1 rounded-lg hover:bg-[#C9FDF2]/50 dark:hover:bg-[#1C2E34] disabled:opacity-40"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Zoom */}
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] px-2.5 py-1">
              <ZoomIn className="w-3.5 h-3.5 text-[#475569] dark:text-[#94B4BC]" />
              <select
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="bg-transparent text-xs font-semibold focus:outline-none text-[#0F172A] dark:text-[#F1F8FA]"
              >
                {[0.75, 1, 1.25, 1.5, 2].map((z) => (
                  <option key={z} value={z} className="bg-white dark:bg-[#111A1E]">
                    {Math.round(z * 100)}%
                  </option>
                ))}
              </select>
            </div>

            <div className="px-2.5 py-1 rounded-xl text-xs font-mono bg-[#F1F5F9] dark:bg-[#162227] text-[#0F172A] dark:text-[#85D1DB]">
              X={cursorPt.x.toFixed(1)} Y={cursorPt.y.toFixed(1)}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.btnCancel}
              className="p-1.5 rounded-xl text-[#475569] dark:text-[#94B4BC] hover:bg-rose-500 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-4 py-1.5 bg-[#C9FDF2]/30 dark:bg-[#132227] border-b border-[#E2E8F0] dark:border-[#1E2D33] text-[11px] text-[#475569] dark:text-[#94B4BC]">
          {t.previewHint}
        </div>

        {/* Main body */}
        <div className="flex-1 min-h-0 flex">
          {/* Canvas Scroll Container */}
          <div className="flex-1 overflow-auto p-6 bg-[#E2E8F0]/55 dark:bg-[#090E11] flex items-start justify-center">
            {error ? (
              <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200">
                {error}
              </div>
            ) : !pageData ? (
              <div className="text-xs text-[#475569] dark:text-[#94B4BC] py-16">
                {loading ? t.stateRunning : ""}
              </div>
            ) : (
              <div
                ref={canvasBoxRef}
                onMouseMove={(e) => {
                  const box = canvasBoxRef.current?.getBoundingClientRect();
                  if (!box) return;
                  setCursorPt({
                    x: (e.clientX - box.left) / zoom,
                    y: (e.clientY - box.top) / zoom,
                  });
                }}
                onDoubleClick={handleCanvasDoubleClick}
                className="relative shrink-0 shadow-xl rounded-lg overflow-hidden bg-white select-none cursor-crosshair"
                style={{
                  width: pageData.page_width_pt * zoom,
                  height: pageData.page_height_pt * zoom,
                }}
              >
                <img
                  src={pageData.image_data_url}
                  alt={pageData.pdf_name}
                  width={pageData.page_width_pt * zoom}
                  height={pageData.page_height_pt * zoom}
                  draggable={false}
                  className="block w-full h-full pointer-events-none"
                />

                {/* Anchor boxes */}
                {pageData.overlays.map((ov) =>
                  ov.anchor_rect && editedRules[ov.index]?.enabled ? (
                    <div
                      key={`anchor-${ov.index}`}
                      className={`absolute pointer-events-none border-1.5 border-dashed ${
                        ov.index === selectedIdx
                          ? "border-[#0284C7] bg-[#85D1DB]/25"
                          : "border-[#0284C7]/60 bg-[#85D1DB]/10"
                      }`}
                      style={{
                        left: ov.anchor_rect.x * zoom,
                        top: ov.anchor_rect.y * zoom,
                        width: ov.anchor_rect.width * zoom,
                        height: ov.anchor_rect.height * zoom,
                      }}
                    />
                  ) : null
                )}

                {/* Active guide crosshairs while dragging */}
                {activeDrag?.kind === "move" && (() => {
                  const r = computeLiveRect(activeDrag.ruleIdx);
                  if (!r) return null;
                  return (
                    <>
                      <div
                        className="absolute inset-x-0 border-t border-dashed border-[#0284C7]/60 pointer-events-none z-10"
                        style={{ top: r.y * zoom }}
                      />
                      <div
                        className="absolute inset-y-0 border-l border-dashed border-[#0284C7]/60 pointer-events-none z-10"
                        style={{ left: r.x * zoom }}
                      />
                    </>
                  );
                })()}

                {/* Draggable/resizable signature boxes */}
                {editedRules.map((rule, idx) => {
                  const rect = computeLiveRect(idx);
                  if (!rect) return null;
                  const isSel = idx === selectedIdx;
                  const isBeingDragged = activeDrag?.ruleIdx === idx;
                  const sigSrc = pageData.sig_images[rule.image];
                  const cornerHandles: { key: ResizeCorner; posClass: string; cursorClass: string }[] = [
                    { key: "nw", posClass: "-left-1.5 -top-1.5", cursorClass: "cursor-nwse-resize" },
                    { key: "ne", posClass: "-right-1.5 -top-1.5", cursorClass: "cursor-nesw-resize" },
                    { key: "sw", posClass: "-left-1.5 -bottom-1.5", cursorClass: "cursor-nesw-resize" },
                    { key: "se", posClass: "-right-1.5 -bottom-1.5", cursorClass: "cursor-nwse-resize" },
                  ];
                  return (
                    <div
                      key={`sig-${idx}`}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setSelectedIdx(idx);
                        setActiveDrag({ kind: "move", ruleIdx: idx });
                        dragRef.current = {
                          kind: "move",
                          ruleIdx: idx,
                          startClientX: e.clientX,
                          startClientY: e.clientY,
                          origX: Number(rule.offset_x || 0),
                          origY: Number(rule.offset_y || 0),
                          origW: Number(rule.width || 60),
                          origH: Number(rule.height || 43),
                        };
                      }}
                      className={`absolute flex items-center justify-center cursor-grab active:cursor-grabbing ${
                        isSel
                          ? "border-2 border-[#0284C7] bg-[#85D1DB]/20 ring-2 ring-[#85D1DB]/50 z-20"
                          : "border border-[#0D9488] bg-[#B6F2D1]/20 z-10"
                      }`}
                      style={{
                        left: rect.x * zoom,
                        top: rect.y * zoom,
                        width: rect.width * zoom,
                        height: rect.height * zoom,
                      }}
                    >
                      {isBeingDragged && (
                        <div className="absolute left-0 -top-6 px-1.5 py-0.5 rounded bg-[#0F172A] text-[#F1F8FA] text-[10px] font-mono font-semibold whitespace-nowrap pointer-events-none shadow">
                          X:{rule.offset_x} Y:{rule.offset_y} · {Math.round(rect.width)}×{Math.round(rect.height)}
                        </div>
                      )}

                      {sigSrc ? (
                        <img
                          src={sigSrc}
                          alt={rule.image}
                          draggable={false}
                          className="max-w-full max-h-full object-contain pointer-events-none"
                        />
                      ) : (
                        <span className="text-[10px] font-semibold text-[#0F172A] px-1 truncate">
                          #{idx + 1}
                        </span>
                      )}

                      <div
                        className={`absolute left-0 -bottom-5 px-1.5 py-0.5 rounded text-[10px] font-bold whitespace-nowrap pointer-events-none ${
                          isSel
                            ? "bg-[#0284C7] text-white"
                            : "bg-[#0F766E] text-white"
                        }`}
                      >
                        #{idx + 1} {rule.image || "TTD"}
                      </div>

                      {isSel &&
                        cornerHandles.map((ch) => (
                          <div
                            key={ch.key}
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              const dragKind = `resize-${ch.key}` as const;
                              setActiveDrag({ kind: dragKind, ruleIdx: idx });
                              dragRef.current = {
                                kind: dragKind,
                                ruleIdx: idx,
                                startClientX: e.clientX,
                                startClientY: e.clientY,
                                origX: Number(rule.offset_x || 0),
                                origY: Number(rule.offset_y || 0),
                                origW: Number(rule.width || 60),
                                origH: Number(rule.height || 43),
                              };
                            }}
                            title="Resize"
                            className={`absolute ${ch.posClass} w-3 h-3 rounded-sm bg-[#0284C7] border border-white ${ch.cursorClass}`}
                          />
                        ))}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Inspector */}
          <aside className="w-80 shrink-0 border-l border-[#E2E8F0] dark:border-[#1E2D33] bg-white/85 dark:bg-[#111A1E]/90 p-4 flex flex-col gap-3 overflow-y-auto">
            <div>
              <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F8FA] mb-2">
                {t.previewRulesList}
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {editedRules.map((rule, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-all duration-150 ${
                      idx === selectedIdx
                        ? "bg-[#B3EBF2] text-[#0F172A] font-semibold dark:bg-[#173038] dark:text-[#85D1DB]"
                        : "bg-[#F8FAFC] dark:bg-[#0E1619] text-[#0F172A] dark:text-[#CBE4EA] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#18282E]"
                    }`}
                  >
                    #{idx + 1} {rule.image || t.previewNoImage}
                    {String(rule.base).toLowerCase() === "text" && rule.anchor
                      ? ` [${rule.anchor}]`
                      : ""}
                  </button>
                ))}
              </div>
            </div>

            {selectedRule && (
              <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#1E2D33] space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A] dark:text-[#F1F8FA]">
                  <Move className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#85D1DB]" />
                  <span>{t.previewSelectedRule}</span>
                </div>

                <div className="px-2.5 py-1.5 rounded-xl text-[11px] font-medium bg-[#C9FDF2]/50 dark:bg-[#162B31] text-[#0F172A] dark:text-[#85D1DB]">
                  {statusText()}
                </div>

                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94B4BC]">
                    {t.previewPlacementMode}
                  </span>
                  <select
                    value={String(selectedRule.base).toLowerCase() === "coordinate" ? "coordinate" : "text"}
                    onChange={(e) => updateSelected({ base: e.target.value }, true)}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-xs"
                  >
                    <option value="text">{t.valText}</option>
                    <option value="coordinate">{t.valCoord}</option>
                  </select>
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94B4BC]">
                      X
                    </span>
                    <input
                      type="number"
                      step={0.5}
                      value={selectedRule.offset_x}
                      onChange={(e) => updateSelected({ offset_x: Number(e.target.value) })}
                      className="w-full px-2.5 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-xs font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94B4BC]">
                      Y
                    </span>
                    <input
                      type="number"
                      step={0.5}
                      value={selectedRule.offset_y}
                      onChange={(e) => updateSelected({ offset_y: Number(e.target.value) })}
                      className="w-full px-2.5 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-xs font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94B4BC]">
                      {t.previewWidth}
                    </span>
                    <input
                      type="number"
                      step={1}
                      min={10}
                      value={selectedRule.width}
                      onChange={(e) =>
                        updateSelected({ width: Math.max(10, Number(e.target.value)) })
                      }
                      className="w-full px-2.5 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-xs font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94B4BC]">
                      {t.previewHeight}
                    </span>
                    <input
                      type="number"
                      step={1}
                      min={10}
                      value={selectedRule.height}
                      onChange={(e) =>
                        updateSelected({ height: Math.max(10, Number(e.target.value)) })
                      }
                      className="w-full px-2.5 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0E1619] text-xs font-mono"
                    />
                  </label>
                </div>

                <div className="pt-1 space-y-2">
                  <ToggleSwitch
                    checked={lockAspect}
                    onChange={setLockAspect}
                    label={t.previewLockAspect}
                  />
                  <p className="text-[10.5px] text-[#475569] dark:text-[#94B4BC] leading-snug">
                    {t.previewNudgeHint}
                  </p>
                </div>
              </div>
            )}

            <div className="mt-auto pt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-[#F1F5F9] dark:hover:bg-[#19282E]"
              >
                {t.btnCancel}
              </button>
              <button
                type="button"
                onClick={() => onApply(editedRules)}
                className="flex-1 px-4 py-2 rounded-xl text-xs font-bold bg-[#85D1DB] text-[#0F172A] hover:brightness-95 transition-all dark:shadow-[0_0_14px_rgba(133,209,219,0.25)]"
              >
                {t.previewBtnApply}
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
