import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  ClipboardPaste,
  FileSpreadsheet,
  Maximize2,
  Minimize2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { UiDictionary } from "../lib/i18n";

export interface PasteColumnDef<T> {
  key: keyof T & string;
  label: string;
  placeholder?: string;
  type?: "text" | "select";
  options?: { value: string; label: string }[];
  mono?: boolean;
  widthClass?: string;
}

export interface PasteTableBaseRow {
  id: string;
}

interface PasteMappingTableProps<T extends PasteTableBaseRow> {
  t: UiDictionary;
  title: string;
  icon?: ReactNode;
  columns: PasteColumnDef<T>[];
  rows: T[];
  onChange: (nextRows: T[]) => void;
  createEmptyRow: () => T;
  disabled?: boolean;
  onImportExcel?: () => void;
  renderRowBadge?: (row: T, rowIndex: number) => ReactNode;
  headerHints?: string[];
  emptyText?: string;
}

const DEFAULT_HEADER_HINTS = [
  "keyword",
  "kata kunci",
  "filename",
  "nama file",
  "nama",
  "file",
  "folder",
  "tujuan",
  "destination",
  "jenis",
  "type",
  "old",
  "new",
  "lama",
  "baru",
  "关键词",
  "文件名",
  "名称",
  "目标",
  "类型",
  "原",
  "新",
];

/**
 * Parse Excel/WPS TSV clipboard text, preserving quoted multiline cells and stripping
 * trailing completely blank rows.
 */
export function parseSpreadsheetClipboard(text: string): string[][] {
  if (!text) return [];
  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (inQuotes) {
      if (ch === '"') {
        if (normalized[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"' && cell.length === 0) {
      inQuotes = true;
    } else if (ch === "\t") {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n") {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }

  while (rows.length > 0 && rows[rows.length - 1].every((c) => c === "")) {
    rows.pop();
  }
  return rows;
}

export function looksLikeHeaderRow(firstRow: string[], extraHints: string[] = []): boolean {
  if (!firstRow || firstRow.length === 0) return false;
  const hints = [...DEFAULT_HEADER_HINTS, ...extraHints];
  let hits = 0;
  for (const cell of firstRow) {
    const lower = cell.trim().toLowerCase();
    if (!lower) continue;
    if (hints.some((h) => lower === h || lower.includes(h))) {
      hits++;
    }
  }
  return hits >= Math.min(2, firstRow.filter((c) => c.trim() !== "").length);
}

export function makeRowId(): string {
  return `r_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function PasteMappingTable<T extends PasteTableBaseRow>({
  t,
  title,
  icon,
  columns,
  rows,
  onChange,
  createEmptyRow,
  disabled = false,
  onImportExcel,
  renderRowBadge,
  headerHints = [],
  emptyText,
}: PasteMappingTableProps<T>) {
  const [fullscreen, setFullscreen] = useState(false);
  const [headerBanner, setHeaderBanner] = useState(false);
  const inputRefs = useRef<Map<string, HTMLInputElement | HTMLSelectElement>>(new Map());

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  const filledCount = useMemo(
    () =>
      rows.filter((r) =>
        columns.some((c) => c.type !== "select" && String(r[c.key] ?? "").trim() !== "")
      ).length,
    [rows, columns]
  );

  const isRowBlank = (r: T) =>
    columns.every((c) => c.type === "select" || String(r[c.key] ?? "").trim() === "");

  const applyPastedGrid = (grid: string[][], startRow: number, startCol: number) => {
    if (grid.length === 0) return;
    const neededLen = Math.max(rows.length, startRow + grid.length);
    const nextRows: T[] = [];
    for (let i = 0; i < neededLen; i++) {
      nextRows.push(rows[i] ? { ...rows[i] } : createEmptyRow());
    }

    for (let rOffset = 0; rOffset < grid.length; rOffset++) {
      const targetRowIdx = startRow + rOffset;
      const targetRow = nextRows[targetRowIdx];
      const pastedCells = grid[rOffset];
      for (let cOffset = 0; cOffset < pastedCells.length; cOffset++) {
        const colIdx = startCol + cOffset;
        if (colIdx >= columns.length) break;
        const col = columns[colIdx];
        const rawVal = pastedCells[cOffset] ?? "";
        if (col.type === "select" && col.options) {
          const matched = matchSelectOption(rawVal, col.options);
          if (matched !== null) {
            (targetRow as Record<string, unknown>)[col.key] = matched;
          }
        } else {
          (targetRow as Record<string, unknown>)[col.key] = rawVal;
        }
      }
    }

    if (startRow === 0 && looksLikeHeaderRow(grid[0], headerHints)) {
      setHeaderBanner(true);
    }
    onChange(nextRows);
  };

  const handleCellPaste = (
    e: ClipboardEvent<HTMLInputElement | HTMLSelectElement>,
    rowIdx: number,
    colIdx: number
  ) => {
    if (disabled) return;
    const text = e.clipboardData.getData("text/plain");
    if (!text) return;
    const grid = parseSpreadsheetClipboard(text);
    const isMulti = grid.length > 1 || (grid[0] && grid[0].length > 1);
    if (!isMulti) return;
    e.preventDefault();
    applyPastedGrid(grid, rowIdx, colIdx);
  };

  const handlePasteButton = async () => {
    if (disabled) return;
    try {
      const text = await navigator.clipboard.readText();
      if (!text) return;
      const grid = parseSpreadsheetClipboard(text);
      if (grid.length === 0) return;
      const hasOnlyBlank = rows.length === 0 || rows.every(isRowBlank);
      const startRow = hasOnlyBlank ? 0 : rows.length;
      applyPastedGrid(grid, startRow, 0);
    } catch {
      // Clipboard API may be restricted in non-focused contexts; user can still Ctrl+V in cell
    }
  };

  const handleCellChange = (rowIdx: number, key: keyof T & string, value: string) => {
    const next = rows.map((r, i) => (i === rowIdx ? { ...r, [key]: value } : r));
    onChange(next);
  };

  const handleAddRow = () => {
    const newRow = createEmptyRow();
    onChange([...rows, newRow]);
  };

  const handleRemoveRow = (rowIdx: number) => {
    const filtered = rows.filter((_, i) => i !== rowIdx);
    onChange(filtered.length > 0 ? filtered : [createEmptyRow()]);
  };

  const handleClearAll = () => {
    setHeaderBanner(false);
    onChange([createEmptyRow()]);
  };

  const handleDropHeaderRow = () => {
    setHeaderBanner(false);
    const rest = rows.slice(1);
    onChange(rest.length > 0 ? rest : [createEmptyRow()]);
  };

  const handleKeyDown = (
    e: KeyboardEvent<HTMLInputElement | HTMLSelectElement>,
    rowIdx: number,
    colIdx: number,
    scope: string
  ) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const nextIdx = rowIdx + 1;
    if (nextIdx >= rows.length) {
      const created = createEmptyRow();
      onChange([...rows, created]);
      setTimeout(() => {
        inputRefs.current.get(`${scope}:${nextIdx}:${colIdx}`)?.focus();
      }, 20);
      return;
    }
    inputRefs.current.get(`${scope}:${nextIdx}:${colIdx}`)?.focus();
  };

  const renderTableBody = (scope: "inline" | "full") => (
    <div
      className={`rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#0E1619] overflow-auto ${
        scope === "full" ? "flex-1 min-h-0" : "max-h-60"
      }`}
    >
      <table className="w-full text-xs text-left border-collapse">
        <thead className="sticky top-0 z-10 bg-[#F8FAFC] dark:bg-[#142025] border-b border-[#E2E8F0] dark:border-[#1E2D33] text-[#475569] dark:text-[#94B4BC]">
          <tr>
            <th className="py-2 px-2.5 w-10 text-center font-semibold">{t.tblColRowNum}</th>
            {columns.map((col) => (
              <th key={col.key} className={`py-2 px-2.5 font-semibold ${col.widthClass || ""}`}>
                {col.label}
              </th>
            ))}
            {renderRowBadge && (
              <th className="py-2 px-2.5 font-semibold text-right w-36">{t.moverColStatus}</th>
            )}
            <th className="py-2 px-2 w-10 text-center font-semibold" />
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-[#1E2D33]">
          {rows.map((row, rowIdx) => (
            <tr key={row.id} className="hover:bg-brand-tint/20 dark:hover:bg-[#16252B]/60">
              <td className="py-1.5 px-2 text-center font-mono text-[11px] text-[#475569] dark:text-[#94B4BC]">
                {rowIdx + 1}
              </td>
              {columns.map((col, colIdx) => {
                const refKey = `${scope}:${rowIdx}:${colIdx}`;
                const val = String(row[col.key] ?? "");
                return (
                  <td key={col.key} className="py-1 px-1.5">
                    {col.type === "select" ? (
                      <select
                        ref={(el) => {
                          if (el) inputRefs.current.set(refKey, el);
                          else inputRefs.current.delete(refKey);
                        }}
                        disabled={disabled}
                        value={val}
                        onChange={(e) => handleCellChange(rowIdx, col.key, e.target.value)}
                        onPaste={(e) => handleCellPaste(e, rowIdx, colIdx)}
                        onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx, scope)}
                        className="w-full px-2 py-1.5 rounded-lg border border-transparent hover:border-[#E2E8F0] dark:hover:border-[#1E2D33] focus:border-brand-primary bg-transparent focus:bg-white dark:focus:bg-[#111A1E] text-xs font-medium focus:outline-none disabled:opacity-50"
                      >
                        {(col.options || []).map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        ref={(el) => {
                          if (el) inputRefs.current.set(refKey, el);
                          else inputRefs.current.delete(refKey);
                        }}
                        type="text"
                        disabled={disabled}
                        value={val}
                        placeholder={rowIdx === 0 ? col.placeholder : undefined}
                        onChange={(e) => handleCellChange(rowIdx, col.key, e.target.value)}
                        onPaste={(e) => handleCellPaste(e, rowIdx, colIdx)}
                        onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx, scope)}
                        className={`w-full px-2 py-1.5 rounded-lg border border-transparent hover:border-[#E2E8F0] dark:hover:border-[#1E2D33] focus:border-brand-primary bg-transparent focus:bg-white dark:focus:bg-[#111A1E] text-xs focus:outline-none disabled:opacity-50 ${
                          col.mono ? "font-mono text-[11.5px]" : ""
                        }`}
                      />
                    )}
                  </td>
                );
              })}
              {renderRowBadge && (
                <td className="py-1.5 px-2.5 text-right whitespace-nowrap">
                  {renderRowBadge(row, rowIdx)}
                </td>
              )}
              <td className="py-1 px-1 text-center">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => handleRemoveRow(rowIdx)}
                  title="Delete row"
                  className="p-1 rounded-lg text-[#64748B] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 disabled:opacity-40 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length <= 1 && filledCount === 0 && (
        <div className="px-3 py-2 text-[11px] text-[#475569] dark:text-[#94B4BC] border-t border-[#E2E8F0]/60 dark:border-[#1E2D33] bg-[#F8FAFC]/60 dark:bg-[#0B1114]/40">
          {emptyText || t.tblEmptyHint}
        </div>
      )}
    </div>
  );

  const renderToolbar = (scope: "inline" | "full") => (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        {icon && <span className="text-brand-ink dark:text-brand-primary shrink-0">{icon}</span>}
        <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F8FA] truncate">
          {title}
        </span>
        <span className="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-brand-soft/75 text-[#0F172A] dark:bg-brand-dark-soft dark:text-brand-primary">
          {t.tblRowsCount.replace("{count}", String(filledCount))}
        </span>
        <span className="hidden lg:inline text-[11px] text-[#475569] dark:text-[#94B4BC]">
          {t.tblPasteHintShort}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={disabled}
          onClick={() => void handlePasteButton()}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-brand-soft/75 dark:bg-[#173138] text-[#0F172A] dark:text-brand-primary hover:bg-brand-soft disabled:opacity-40 transition-colors"
        >
          <ClipboardPaste className="w-3.5 h-3.5" />
          <span>{t.tblPasteBtn}</span>
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={handleAddRow}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-brand-tint/40 dark:hover:bg-[#192A30] disabled:opacity-40 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t.tblAddRow}</span>
        </button>

        {onImportExcel && (
          <button
            type="button"
            disabled={disabled}
            onClick={onImportExcel}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-brand-tint/40 dark:hover:bg-[#192A30] disabled:opacity-40 transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>{t.tblImportExcel}</span>
          </button>
        )}

        <button
          type="button"
          disabled={disabled || filledCount === 0}
          onClick={handleClearAll}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-40 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{t.tblClearAll}</span>
        </button>

        <button
          type="button"
          onClick={() => setFullscreen(scope === "inline")}
          title={scope === "inline" ? t.tblFullscreen : t.tblExitFullscreen}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-brand-tint/40 dark:hover:bg-[#192A30] transition-colors"
        >
          {scope === "inline" ? (
            <Maximize2 className="w-3.5 h-3.5" />
          ) : (
            <Minimize2 className="w-3.5 h-3.5" />
          )}
          <span className="hidden md:inline">
            {scope === "inline" ? t.tblFullscreen : t.tblExitFullscreen}
          </span>
        </button>
      </div>
    </div>
  );

  const renderHeaderAlert = () =>
    headerBanner ? (
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-brand-tint/60 dark:bg-[#162C33] border border-brand-primary/50 text-xs text-[#0F172A] dark:text-[#CBE4EA]">
        <span>{t.tblHeaderDetected}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleDropHeaderRow}
            className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-brand-primary text-[#0F172A] hover:brightness-95"
          >
            {t.tblDropHeaderRow}
          </button>
          <button
            type="button"
            onClick={() => setHeaderBanner(false)}
            className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
            aria-label="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    ) : null;

  return (
    <>
      <div className={`space-y-2 ${disabled ? "opacity-55 pointer-events-none" : ""}`}>
        {renderToolbar("inline")}
        {renderHeaderAlert()}
        {renderTableBody("inline")}
      </div>

      {fullscreen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#0F172A]/45 dark:bg-black/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full h-full max-w-6xl rounded-2xl border border-brand-primary/50 dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] shadow-2xl p-4 sm:p-5 flex flex-col gap-3 min-h-0">
            {renderToolbar("full")}
            {renderHeaderAlert()}
            {renderTableBody("full")}
          </div>
        </div>
      )}
    </>
  );
}

function matchSelectOption(
  rawVal: string,
  options: { value: string; label: string }[]
): string | null {
  const lower = rawVal.trim().toLowerCase();
  if (!lower) return options[0]?.value ?? null;
  if (["folder", "dir", "directory", "文件夹", "目录"].includes(lower)) {
    const folderOpt = options.find((o) => o.value === "folder");
    if (folderOpt) return folderOpt.value;
  }
  if (["file", "文件"].includes(lower)) {
    const fileOpt = options.find((o) => o.value === "file");
    if (fileOpt) return fileOpt.value;
  }
  const exact = options.find(
    (o) => o.value.toLowerCase() === lower || o.label.toLowerCase() === lower
  );
  return exact ? exact.value : null;
}
