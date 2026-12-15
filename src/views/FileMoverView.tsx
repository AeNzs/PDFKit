import { useCallback, useEffect, useMemo, useState } from "react";
import { Eye, FolderOpen, Play, RotateCcw, Table2 } from "lucide-react";
import { AccordionCard } from "../components/AccordionCard";
import { DropZoneInput } from "../components/DropZoneInput";
import {
  makeRowId,
  PasteMappingTable,
  type PasteColumnDef,
} from "../components/PasteMappingTable";
import {
  backendCall,
  isTauriRuntime,
  pickFileDialog,
  subscribeLogEvents,
  subscribeProgressEvents,
} from "../lib/backend";
import { fmt, type UiDictionary } from "../lib/i18n";
import { usePersistedPath } from "../lib/recentPaths";
import type { MoveEntry, MoveMappingRow, UndoMoveRecord } from "../types/app";

interface FileMoverViewProps {
  t: UiDictionary;
}

const createEmptyMoveRow = (): MoveMappingRow => ({
  id: makeRowId(),
  item_name: "",
  folder_name: "",
  item_type: "auto",
});

export function FileMoverView({ t }: FileMoverViewProps) {
  const [rootDir, setRootDir] = usePersistedPath("mover_root");
  const [rows, setRows] = useState<MoveMappingRow[]>([createEmptyMoveRow()]);
  const [entries, setEntries] = useState<MoveEntry[]>([]);
  const [lastUndo, setLastUndo] = useState<UndoMoveRecord[]>([]);
  const [outputOpen, setOutputOpen] = useState(false);

  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<{ kind: "idle" | "running" | "done" | "error"; text: string }>(
    { kind: "idle", text: "" }
  );
  const [logs, setLogs] = useState<string[]>([]);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    let unLog: (() => void) | undefined;
    let unProg: (() => void) | undefined;
    subscribeLogEvents((p) => {
      if (p.channel && p.channel !== "file_mover") return;
      setLogs((prev) => [...prev, p.line]);
    }).then((fn) => {
      unLog = fn;
    });
    subscribeProgressEvents((p) => {
      if (p.channel && p.channel !== "file_mover") return;
      if (p.total > 0) setProgress(Math.round((p.current * 100) / p.total));
    }).then((fn) => {
      unProg = fn;
    });
    return () => {
      unLog?.();
      unProg?.();
    };
  }, []);

  const payloadRows = useMemo(
    () =>
      rows
        .filter((r) => r.item_name.trim() !== "")
        .map((r) => ({
          item_name: r.item_name.trim(),
          folder_name: r.folder_name.trim(),
          item_type: r.item_type || "auto",
        })),
    [rows]
  );

  // Silent disk auto-detection so each pasted row immediately displays File/Folder/Missing badge
  useEffect(() => {
    if (!isTauriRuntime() || !rootDir.trim() || payloadRows.length === 0) {
      setEntries([]);
      return;
    }
    const timer = setTimeout(() => {
      backendCall<{ entries: MoveEntry[] }>("mover.preview", {
        root_dir: rootDir,
        rows: payloadRows,
      })
        .then((res) => setEntries(res.entries || []))
        .catch(() => {});
    }, 380);
    return () => clearTimeout(timer);
  }, [rootDir, payloadRows]);

  const handleImportExcel = async () => {
    const excel = await pickFileDialog(t.lblMappingExcel, ["xlsx", "xlsm"]);
    if (!excel) return;
    try {
      const res = await backendCall<{
        rows: { item_name: string; folder_name: string; item_type: "auto" | "file" | "folder" }[];
      }>("mover.import_excel", { excel_path: excel });
      const loaded = (res.rows || []).map((r) => ({
        id: makeRowId(),
        item_name: r.item_name || "",
        folder_name: r.folder_name || "",
        item_type: r.item_type || "auto",
      }));
      setRows(loaded.length > 0 ? loaded : [createEmptyMoveRow()]);
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
      setOutputOpen(true);
    }
  };

  const handlePreview = useCallback(async () => {
    setOutputOpen(true);
    try {
      const res = await backendCall<{ entries: MoveEntry[] }>("mover.preview", {
        root_dir: rootDir,
        rows: payloadRows,
      });
      setEntries(res.entries || []);
      setStatus({ kind: "idle", text: `${t.stateIdle} (${res.entries?.length || 0})` });
      return res.entries || [];
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
      return null;
    }
  }, [rootDir, payloadRows, t.stateIdle]);

  const handleMove = async () => {
    const loaded = await handlePreview();
    if (!loaded || loaded.length === 0) return;
    setRunning(true);
    setLogs([]);
    setProgress(0);
    setStatus({ kind: "running", text: t.stateRunning });
    try {
      const res = await backendCall<{
        summary: Record<string, number>;
        entries: MoveEntry[];
        undo_records: UndoMoveRecord[];
      }>("mover.execute", { entries: loaded });
      setEntries(res.entries || []);
      if (res.undo_records && res.undo_records.length > 0) {
        setLastUndo(res.undo_records);
      }
      setProgress(100);
      setStatus({
        kind: "done",
        text: `${t.stateDone} (${t.moverStatMoved}: ${res.summary.moved}, ${t.moverStatMissing}: ${res.summary.not_found}, ${t.moverStatError}: ${res.summary.errors})`,
      });
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
    } finally {
      setRunning(false);
    }
  };

  const handleUndo = async () => {
    if (lastUndo.length === 0) return;
    setOutputOpen(true);
    setRunning(true);
    setProgress(0);
    setStatus({ kind: "running", text: t.stateRunning });
    try {
      const res = await backendCall<{ summary: Record<string, number> }>("mover.undo", {
        undo_records: lastUndo,
      });
      setLastUndo([]);
      setProgress(100);
      setStatus({
        kind: "done",
        text: fmt(t.moverUndoDone, {
          reverted: res.summary.reverted ?? 0,
          errors: res.summary.errors ?? 0,
        }),
      });
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : String(err) });
    } finally {
      setRunning(false);
    }
  };

  const entryByRow = useMemo(() => {
    const map = new Map<string, MoveEntry>();
    for (const e of entries) {
      map.set(`${e.item_name.toLowerCase()}::${e.folder_name.toLowerCase()}`, e);
    }
    return map;
  }, [entries]);

  const totalCount = entries.length;
  const movedCount = entries.filter((e) => e.status === "moved").length;
  const missingCount = entries.filter((e) => e.status === "missing").length;
  const errorCount = entries.filter((e) => e.status === "error").length;

  const statusLabel = (e: MoveEntry) => {
    if (e.status === "moved") return t.moverStMoved;
    if (e.status === "missing") return t.moverStMissing;
    if (e.status === "error") return `${t.moverStError}: ${e.error_message}`;
    return t.moverStReady;
  };

  const columns: PasteColumnDef<MoveMappingRow>[] = [
    {
      key: "item_name",
      label: t.moverColItem,
      placeholder: "PO-AMI-N-26036-005.pdf",
      mono: true,
    },
    {
      key: "folder_name",
      label: t.moverColDest,
      placeholder: "PJI-AMI-10月物资结算开票资料",
    },
    {
      key: "item_type",
      label: t.moverColType,
      type: "select",
      widthClass: "w-36",
      options: [
        { value: "auto", label: t.moverTypeAuto },
        { value: "file", label: t.moverTypeFile },
        { value: "folder", label: t.moverTypeFolder },
      ],
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F8FA]">
          {t.moverTitle}
        </h1>
        <p className="text-xs text-[#475569] dark:text-[#94B4BC] mt-1">{t.moverDesc}</p>
      </div>

      {/* Primary Form Card */}
      <section className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-white dark:bg-[#111A1E] p-4 shadow-xs space-y-3.5">
        <DropZoneInput
          label={t.lblRootFolder}
          value={rootDir}
          onChange={setRootDir}
          mode="dir"
          placeholder={t.dropHintFolder}
          dialogTitle={t.lblRootFolder}
          browseLabel={t.btnBrowse}
          historyKey="mover_root"
          recentLabel={t.recentPathsTitle}
        />

        <PasteMappingTable<MoveMappingRow>
          t={t}
          title={t.moverMappingTitle}
          columns={columns}
          rows={rows}
          onChange={setRows}
          createEmptyRow={createEmptyMoveRow}
          disabled={running}
          onImportExcel={() => void handleImportExcel()}
          renderRowBadge={(r) => {
            if (!r.item_name.trim() || !rootDir.trim()) return null;
            const match = entryByRow.get(
              `${r.item_name.trim().toLowerCase()}::${r.folder_name.trim().toLowerCase()}`
            );
            if (!match) return null;
            if (match.status === "moved") {
              return (
                <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-semibold bg-[#B6F2D1] text-[#064E3B]">
                  {t.moverStMoved}
                </span>
              );
            }
            if (!match.exists || match.status === "missing") {
              return (
                <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-semibold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200">
                  {t.moverStMissing}
                </span>
              );
            }
            return (
              <span
                className={`px-2 py-0.5 rounded-lg text-[10.5px] font-semibold ${
                  match.item_type === "folder"
                    ? "bg-[#B3EBF2] text-[#0F172A] dark:bg-[#163038] dark:text-[#85D1DB]"
                    : "bg-[#B6F2D1]/80 text-[#064E3B] dark:bg-[#10382C] dark:text-[#B6F2D1]"
                }`}
              >
                {match.item_type === "folder" ? t.moverTypeFolder : t.moverTypeFile}
              </span>
            );
          }}
        />

        <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#1E2D33] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!rootDir.trim()}
              onClick={() => backendCall("fs.open_path", { path: rootDir }).catch(() => {})}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#E2E8F0] dark:border-[#1E2D33] hover:bg-[#C9FDF2]/40 dark:hover:bg-[#192A30] disabled:opacity-40"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{t.btnOpenFolder}</span>
            </button>

            {lastUndo.length > 0 && (
              <button
                type="button"
                disabled={running}
                onClick={() => void handleUndo()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 disabled:opacity-40"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>
                  {t.moverBtnUndo} ({lastUndo.length})
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={running}
              onClick={() => void handlePreview()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#B3EBF2]/70 dark:bg-[#173138] text-[#0F172A] dark:text-[#85D1DB] hover:bg-[#B3EBF2] dark:hover:bg-[#1E404A]"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{t.btnLoadPreview}</span>
            </button>

            <button
              type="button"
              disabled={running}
              onClick={() => void handleMove()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#85D1DB] text-[#0F172A] hover:brightness-95 disabled:opacity-50 transition-all duration-200 ease-out dark:shadow-[0_0_16px_rgba(133,209,219,0.22)]"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{t.btnRunMove}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Accordion Output (Collapsed by default, auto-opens on Preview / Run) */}
      <AccordionCard
        title={t.moverAccordionPreview}
        icon={<Table2 className="w-4 h-4" />}
        badge={totalCount > 0 ? totalCount : undefined}
        open={outputOpen}
        onOpenChange={setOutputOpen}
      >
        <div className="space-y-3">
          {totalCount > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { label: t.moverStatTotal, val: totalCount, mint: false },
                { label: t.moverStatMoved, val: movedCount, mint: movedCount > 0 },
                { label: t.moverStatMissing, val: missingCount, mint: false },
                { label: t.moverStatError, val: errorCount, mint: false },
              ].map((s, i) => (
                <div
                  key={i}
                  className={`px-3 py-2 rounded-xl border ${
                    s.mint
                      ? "bg-[#B6F2D1]/70 border-[#86E3B4] text-[#064E3B] dark:bg-[#10382C] dark:border-[#1B5744] dark:text-[#B6F2D1]"
                      : "bg-[#F8FAFC] dark:bg-[#0E1619] border-[#E2E8F0] dark:border-[#1E2D33]"
                  }`}
                >
                  <div className="text-lg font-bold leading-tight">{s.val}</div>
                  <div className="text-[11px] opacity-80">{s.label}</div>
                </div>
              ))}
            </div>
          )}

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

          {entries.length === 0 ? (
            <div className="py-6 text-center text-xs text-[#475569] dark:text-[#94B4BC]">
              {t.moverEmpty}
            </div>
          ) : (
            <div className="max-h-72 overflow-auto rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33]">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="sticky top-0 bg-[#F8FAFC] dark:bg-[#142025] border-b border-[#E2E8F0] dark:border-[#1E2D33] text-[#475569] dark:text-[#94B4BC]">
                  <tr>
                    <th className="py-2 px-2.5">{t.moverColRow}</th>
                    <th className="py-2 px-2.5">{t.moverColItem}</th>
                    <th className="py-2 px-2.5">{t.moverColType}</th>
                    <th className="py-2 px-2.5">{t.moverColDest}</th>
                    <th className="py-2 px-2.5">{t.moverColStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-[#1E2D33]">
                  {entries.map((entry) => (
                    <tr key={entry.row} className="hover:bg-[#C9FDF2]/25 dark:hover:bg-[#16252B]">
                      <td className="py-2 px-2.5 font-mono">{entry.row}</td>
                      <td className="py-2 px-2.5 font-medium">{entry.item_name}</td>
                      <td className="py-2 px-2.5">
                        <span className="px-2 py-0.5 rounded-lg text-[11px] font-medium bg-[#F1F5F9] dark:bg-[#162227]">
                          {entry.item_type === "folder" ? t.moverTypeFolder : t.moverTypeFile}
                        </span>
                      </td>
                      <td className="py-2 px-2.5">{entry.folder_name}</td>
                      <td className="py-2 px-2.5">
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold ${
                            entry.status === "moved"
                              ? "bg-[#B6F2D1] text-[#064E3B]"
                              : entry.status === "missing" || entry.status === "error"
                              ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200"
                              : "bg-[#B3EBF2]/60 text-[#0F172A] dark:bg-[#162C33] dark:text-[#85D1DB]"
                          }`}
                        >
                          {statusLabel(entry)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {logs.length > 0 && (
            <pre className="p-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E2D33] bg-[#F8FAFC] dark:bg-[#0B1114] text-[11px] font-mono max-h-36 overflow-y-auto whitespace-pre-wrap">
              {logs.join("\n")}
            </pre>
          )}
        </div>
      </AccordionCard>
    </div>
  );
}
