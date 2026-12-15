"""Programs 2, 3, 5 engine: Folder and PDF/Excel file list exporters."""

from __future__ import annotations

import copy
import json
import os
import re
from datetime import datetime
from typing import Any, Dict, List, Optional

import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

TARGET_EXTENSIONS = {".pdf", ".xls", ".xlsx"}
AUDIT_RULES_FILENAME = "audit_rules.json"

DEFAULT_AUDIT_RULES: List[Dict[str, Any]] = [
    {"label": "税卡", "keywords": ["税卡"], "extensions": [], "exclude_keywords": []},
    {"label": "框架协议", "keywords": ["框架协议"], "extensions": [], "exclude_keywords": []},
    {"label": "销售出库", "keywords": ["销售出库"], "extensions": [], "exclude_keywords": []},
    {
        "label": "双签",
        "keywords": ["双签", "PO-"],
        "extensions": [".pdf"],
        "exclude_keywords": ["销售出库"],
    },
    {
        "label": "PO Excel",
        "keywords": ["PO-"],
        "extensions": [".xlsx", ".xls"],
        "exclude_keywords": ["销售出库"],
    },
]


def _is_target_doc(filename: str) -> bool:
    _, ext = os.path.splitext(filename)
    return ext.lower() in TARGET_EXTENSIONS


def generate_folder_list(root_dir: str) -> str:
    """Program 2: list immediate subdirectories into folderlist.txt."""
    folders = sorted(
        (
            entry.name
            for entry in os.scandir(root_dir)
            if entry.is_dir()
        ),
        key=lambda s: s.lower(),
    )
    return "\n".join(folders) + ("\n" if folders else "")


def generate_file_list(root_dir: str) -> str:
    """Program 5: list immediate .xlsx, .xls, .pdf files into filelist.txt."""
    files = sorted(
        (
            entry.name
            for entry in os.scandir(root_dir)
            if entry.is_file() and _is_target_doc(entry.name)
        ),
        key=lambda s: s.lower(),
    )
    return "\n".join(files) + ("\n" if files else "")


def generate_folder_file_list(root_dir: str) -> str:
    """Program 3: list subdirectories and their .pdf/.xls/.xlsx files into folder_file_list.txt."""
    folders = sorted(
        (entry for entry in os.scandir(root_dir) if entry.is_dir()),
        key=lambda e: e.name.lower(),
    )
    lines: List[str] = []
    for folder in folders:
        lines.append(folder.name)
        try:
            docs = sorted(
                (
                    child.name
                    for child in os.scandir(folder.path)
                    if child.is_file() and _is_target_doc(child.name)
                ),
                key=lambda s: s.lower(),
            )
        except PermissionError:
            docs = []

        for doc_name in docs:
            lines.append(f"- {doc_name}")
        lines.append("")

    return "\n".join(lines) + ("\n" if lines else "")


def preview_exports(
    root_dir: str,
    include_folders: bool,
    include_files: bool,
    include_folder_files: bool,
) -> Dict[str, str]:
    """Return mapping of output filename -> generated text content."""
    outputs: Dict[str, str] = {}
    if include_folders:
        outputs["folderlist.txt"] = generate_folder_list(root_dir)
    if include_files:
        outputs["filelist.txt"] = generate_file_list(root_dir)
    if include_folder_files:
        outputs["folder_file_list.txt"] = generate_folder_file_list(root_dir)
    return outputs


def write_exports(
    root_dir: str,
    include_folders: bool,
    include_files: bool,
    include_folder_files: bool,
) -> List[str]:
    """Write selected .txt list files in UTF-8 into root_dir and return created file paths."""
    contents = preview_exports(
        root_dir,
        include_folders=include_folders,
        include_files=include_files,
        include_folder_files=include_folder_files,
    )
    written: List[str] = []
    for filename, text in contents.items():
        output_path = os.path.join(root_dir, filename)
        with open(output_path, "w", encoding="utf-8") as f:
            f.write(text)
        written.append(output_path)
    return written


def get_audit_rules_path() -> str:
    appdata = os.environ.get("APPDATA") or os.path.expanduser("~")
    cfg_dir = os.path.join(appdata, "PDF整理工具")
    os.makedirs(cfg_dir, exist_ok=True)
    return os.path.join(cfg_dir, AUDIT_RULES_FILENAME)


def _split_tokens(raw: Any, seps: str = r"[,|]+") -> List[str]:
    if isinstance(raw, list):
        return [str(x).strip() for x in raw if str(x).strip()]
    if isinstance(raw, str):
        return [part.strip() for part in re.split(seps, raw) if part.strip()]
    return []


def _normalize_exts(raw: Any) -> List[str]:
    tokens = _split_tokens(raw, seps=r"[,|\s]+")
    out: List[str] = []
    for tok in tokens:
        cleaned = tok.lstrip("*").strip().lower()
        if not cleaned:
            continue
        if not cleaned.startswith("."):
            cleaned = f".{cleaned}"
        if cleaned not in out:
            out.append(cleaned)
    return out


def _normalize_audit_rule(raw: Any, idx: int = 0) -> Optional[Dict[str, Any]]:
    if isinstance(raw, dict):
        label = str(raw.get("label") or "").strip()
        kws = _split_tokens(raw.get("keywords"), seps=r"[,|]+")
        exts = _normalize_exts(raw.get("extensions"))
        excludes = _split_tokens(raw.get("exclude_keywords"), seps=r"[,|]+")
        if not label:
            label = kws[0] if kws else (",".join(exts) if exts else f"Rule {idx + 1}")
        if not kws and not exts and not excludes:
            kws = [label]
        return {
            "label": label,
            "keywords": kws,
            "extensions": exts,
            "exclude_keywords": excludes,
        }

    text = str(raw or "").strip()
    if not text:
        return None

    label = ""
    expr = text
    if ":" in text:
        lhs, rhs = text.split(":", 1)
        if lhs.strip() and rhs.strip():
            label = lhs.strip()
            expr = rhs.strip()

    kws: List[str] = []
    exts: List[str] = []
    excludes: List[str] = []
    for chunk in expr.split("|"):
        for part in chunk.strip().split():
            if not part:
                continue
            if part.startswith("!") and len(part) > 1:
                excludes.append(part[1:].strip())
            elif part.startswith(".") and len(part) > 1:
                exts.extend(_normalize_exts([part]))
            else:
                kws.append(part)

    if not label:
        label = kws[0] if kws else text
    return {
        "label": label,
        "keywords": kws,
        "extensions": exts,
        "exclude_keywords": excludes,
    }


def _dedupe_audit_rules(rules: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    seen_labels: Dict[str, int] = {}
    out: List[Dict[str, Any]] = []
    for r in rules:
        lbl = r["label"]
        count = seen_labels.get(lbl.lower(), 0)
        seen_labels[lbl.lower()] = count + 1
        if count > 0:
            r = {**r, "label": f"{lbl} ({count + 1})"}
        out.append(r)
    return out


def load_audit_rules(path: Optional[str] = None) -> List[Dict[str, Any]]:
    target = path or get_audit_rules_path()
    if os.path.isfile(target):
        try:
            with open(target, "r", encoding="utf-8") as fh:
                data = json.load(fh)
            if isinstance(data, list) and len(data) > 0:
                normed = [
                    nr
                    for idx, item in enumerate(data)
                    for nr in [_normalize_audit_rule(item, idx)]
                    if nr is not None
                ]
                if normed:
                    return _dedupe_audit_rules(normed)
        except Exception:
            pass
    return copy.deepcopy(DEFAULT_AUDIT_RULES)


def save_audit_rules(raw_rules: List[Any], path: Optional[str] = None) -> List[Dict[str, Any]]:
    target = path or get_audit_rules_path()
    normed = [
        nr
        for idx, item in enumerate(raw_rules or [])
        for nr in [_normalize_audit_rule(item, idx)]
        if nr is not None
    ]
    final_rules = _dedupe_audit_rules(normed) if normed else copy.deepcopy(DEFAULT_AUDIT_RULES)
    os.makedirs(os.path.dirname(target), exist_ok=True)
    with open(target, "w", encoding="utf-8") as fh:
        json.dump(final_rules, fh, ensure_ascii=False, indent=2)
    return final_rules


def audit_folder_completeness(
    root_dir: str,
    required_docs: List[Any],
    include_subfolders: bool = False,
) -> Dict[str, Any]:
    """Inspect immediate subfolders for required document rules (keywords, extensions, exclusions)."""
    norm_list = [
        nr
        for idx, item in enumerate(required_docs or [])
        for nr in [_normalize_audit_rule(item, idx)]
        if nr is not None
    ]
    rules = _dedupe_audit_rules(norm_list) if norm_list else copy.deepcopy(DEFAULT_AUDIT_RULES)
    req_labels = [r["label"] for r in rules]

    folders = sorted(
        (entry for entry in os.scandir(root_dir) if entry.is_dir()),
        key=lambda e: e.name.lower(),
    )

    folder_rows: List[Dict[str, Any]] = []
    complete_count = 0
    incomplete_count = 0

    for folder in folders:
        filenames: List[str] = []
        if include_subfolders:
            for _walk_root, _dirs, files in os.walk(folder.path):
                filenames.extend(files)
        else:
            try:
                filenames = [c.name for c in os.scandir(folder.path) if c.is_file()]
            except PermissionError:
                filenames = []

        filenames_sorted = sorted(filenames, key=lambda s: s.lower())
        checks: Dict[str, Dict[str, Any]] = {}
        missing_docs: List[str] = []

        for rule in rules:
            exts = rule["extensions"]
            excludes = [ex.lower() for ex in rule["exclude_keywords"]]
            kws = [kw.lower() for kw in rule["keywords"]]

            matches: List[str] = []
            for fname in filenames_sorted:
                fname_l = fname.lower()
                if exts:
                    _, fext = os.path.splitext(fname_l)
                    if fext not in exts:
                        continue
                if excludes and any(ex in fname_l for ex in excludes):
                    continue
                if kws:
                    if not any(kw in fname_l for kw in kws):
                        continue
                matches.append(fname)

            found = len(matches) > 0
            checks[rule["label"]] = {"found": found, "matches": matches[:5]}
            if not found:
                missing_docs.append(rule["label"])

        is_complete = len(missing_docs) == 0
        if is_complete:
            complete_count += 1
        else:
            incomplete_count += 1

        folder_rows.append(
            {
                "folder_name": folder.name,
                "folder_path": folder.path,
                "file_count": len(filenames_sorted),
                "status": "complete" if is_complete else "incomplete",
                "checks": checks,
                "missing_docs": missing_docs,
            }
        )

    return {
        "required_docs": req_labels,
        "rules": rules,
        "folders": folder_rows,
        "summary": {
            "total_folders": len(folder_rows),
            "complete_folders": complete_count,
            "incomplete_folders": incomplete_count,
        },
    }


def write_audit_txt(root_dir: str, audit_result: Dict[str, Any]) -> str:
    """Write a readable UTF-8 text report for folder completeness audit into root_dir."""
    summary = audit_result.get("summary") or {}
    reqs = audit_result.get("required_docs") or []
    folders = audit_result.get("folders") or []

    lines: List[str] = [
        f"Audit Kelengkapan Folder: {root_dir}",
        f"Dokumen Wajib: {', '.join(reqs)}",
        f"Ringkasan: Total={summary.get('total_folders', 0)} | Lengkap={summary.get('complete_folders', 0)} | Kurang={summary.get('incomplete_folders', 0)}",
        "-" * 60,
        "",
    ]

    for row in folders:
        st_tag = "[OK]" if row.get("status") == "complete" else "[KURANG]"
        missing = row.get("missing_docs") or []
        miss_str = f" -> Kurang: {', '.join(missing)}" if missing else " -> Lengkap"
        lines.append(f"{st_tag} {row.get('folder_name', '')} ({row.get('file_count', 0)} file){miss_str}")

    out_path = os.path.join(root_dir, "audit_kelengkapan.txt")
    with open(out_path, "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines) + "\n")
    return out_path


def _style_sheet(
    ws: Any,
    headers: List[str],
    rows_data: List[List[Any]],
    status_col_idx: Optional[int] = None,
    check_col_range: Optional[tuple] = None,
) -> None:
    header_fill = PatternFill(start_color="0F766E", end_color="0F766E", fill_type="solid")
    header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    body_font = Font(name="Calibri", size=10, color="0F172A")
    zebra_fill = PatternFill(start_color="F0FDFA", end_color="F0FDFA", fill_type="solid")
    ok_fill = PatternFill(start_color="DCFCE7", end_color="DCFCE7", fill_type="solid")
    ok_font = Font(name="Calibri", size=10, bold=True, color="064E3B")
    miss_fill = PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid")
    miss_font = Font(name="Calibri", size=10, bold=True, color="991B1B")
    thin = Side(style="thin", color="CBD5E1")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)

    for c_idx, title in enumerate(headers, start=1):
        cell = ws.cell(1, c_idx, title)
        cell.fill = header_fill
        cell.font = header_font
        cell.border = border
        cell.alignment = Alignment(horizontal="center", vertical="center")
    ws.row_dimensions[1].height = 24
    ws.freeze_panes = "A2"

    for r_idx, row in enumerate(rows_data, start=2):
        is_alt = r_idx % 2 == 1
        for c_idx, val in enumerate(row, start=1):
            cell = ws.cell(r_idx, c_idx, val)
            cell.font = body_font
            cell.border = border
            cell.alignment = Alignment(vertical="center")
            if is_alt:
                cell.fill = zebra_fill

            is_status = status_col_idx is not None and c_idx == status_col_idx
            is_check = (
                check_col_range is not None
                and check_col_range[0] <= c_idx <= check_col_range[1]
            )
            if is_status or is_check:
                val_s = str(val).upper()
                cell.alignment = Alignment(horizontal="center", vertical="center")
                if val_s in ("OK", "LENGKAP", "COMPLETE"):
                    cell.fill = ok_fill
                    cell.font = ok_font
                elif val_s in ("MISSING", "KURANG", "INCOMPLETE"):
                    cell.fill = miss_fill
                    cell.font = miss_font

    for c_idx, title in enumerate(headers, start=1):
        max_len = max([len(str(title))] + [len(str(r[c_idx - 1])) for r in rows_data[:500]])
        ws.column_dimensions[get_column_letter(c_idx)].width = min(max(max_len + 4, 12), 54)

    if rows_data and headers:
        ws.auto_filter.ref = f"A1:{get_column_letter(len(headers))}{len(rows_data) + 1}"


def write_excel_exports(
    root_dir: str,
    include_folders: bool,
    include_files: bool,
    include_folder_files: bool,
    audit_result: Optional[Dict[str, Any]] = None,
    output_path: Optional[str] = None,
) -> str:
    """Export folder/file lists and/or completeness audit into a styled multi-sheet Excel workbook."""
    wb = openpyxl.Workbook()
    default_ws = wb.active
    created_sheets = 0

    def _new_sheet(name: str):
        nonlocal created_sheets
        if created_sheets == 0:
            default_ws.title = name
            created_sheets += 1
            return default_ws
        created_sheets += 1
        return wb.create_sheet(name)

    def _mtime_str(path: str) -> str:
        try:
            return datetime.fromtimestamp(os.path.getmtime(path)).strftime("%Y-%m-%d %H:%M")
        except OSError:
            return ""

    if include_folders:
        ws = _new_sheet("Daftar_Folder")
        folders = sorted((e for e in os.scandir(root_dir) if e.is_dir()), key=lambda e: e.name.lower())
        rows = []
        for idx, f in enumerate(folders, start=1):
            try:
                cnt = sum(1 for c in os.scandir(f.path) if c.is_file())
            except PermissionError:
                cnt = 0
            rows.append([idx, f.name, cnt, _mtime_str(f.path)])
        _style_sheet(ws, ["No", "Nama Folder", "Jumlah File", "Tanggal Modifikasi"], rows)

    if include_files:
        ws = _new_sheet("Daftar_File")
        files = sorted(
            (e for e in os.scandir(root_dir) if e.is_file() and _is_target_doc(e.name)),
            key=lambda e: e.name.lower(),
        )
        rows = []
        for idx, f in enumerate(files, start=1):
            _, ext = os.path.splitext(f.name)
            try:
                kb = round(os.path.getsize(f.path) / 1024, 1)
            except OSError:
                kb = 0.0
            rows.append([idx, f.name, ext.lstrip(".").upper(), kb, _mtime_str(f.path)])
        _style_sheet(ws, ["No", "Nama File", "Ekstensi", "Ukuran (KB)", "Tanggal Modifikasi"], rows)

    if include_folder_files:
        ws = _new_sheet("Daftar_Folder_File")
        folders = sorted((e for e in os.scandir(root_dir) if e.is_dir()), key=lambda e: e.name.lower())
        rows = []
        row_no = 0
        for f in folders:
            try:
                docs = sorted(
                    (c for c in os.scandir(f.path) if c.is_file() and _is_target_doc(c.name)),
                    key=lambda e: e.name.lower(),
                )
            except PermissionError:
                docs = []
            for doc in docs:
                row_no += 1
                _, ext = os.path.splitext(doc.name)
                try:
                    kb = round(os.path.getsize(doc.path) / 1024, 1)
                except OSError:
                    kb = 0.0
                rows.append([row_no, f.name, doc.name, ext.lstrip(".").upper(), kb, _mtime_str(doc.path)])
        _style_sheet(
            ws,
            ["No", "Nama Folder", "Nama File", "Ekstensi", "Ukuran (KB)", "Tanggal Modifikasi"],
            rows,
        )

    if audit_result and audit_result.get("folders"):
        ws = _new_sheet("Audit_Kelengkapan")
        reqs = list(audit_result.get("required_docs") or [])
        headers = ["No", "Nama Folder", "Status", "Jumlah File"] + reqs + ["Dokumen Kurang"]
        rows = []
        for idx, entry in enumerate(audit_result["folders"], start=1):
            st_lbl = "LENGKAP" if entry.get("status") == "complete" else "KURANG"
            checks = entry.get("checks") or {}
            req_vals = ["OK" if checks.get(r, {}).get("found") else "MISSING" for r in reqs]
            miss_str = ", ".join(entry.get("missing_docs") or []) or "-"
            rows.append(
                [idx, entry.get("folder_name", ""), st_lbl, entry.get("file_count", 0)]
                + req_vals
                + [miss_str]
            )
        check_range = (5, 4 + len(reqs)) if reqs else None
        _style_sheet(ws, headers, rows, status_col_idx=3, check_col_range=check_range)

    if created_sheets == 0:
        raise ValueError("Minimal 1 jenis daftar atau audit harus dipilih sebelum ekspor Excel.")

    target = output_path.strip() if output_path and output_path.strip() else os.path.join(root_dir, "Audit_Daftar_File.xlsx")
    if not target.lower().endswith(".xlsx"):
        target += ".xlsx"
    os.makedirs(os.path.dirname(target) or root_dir, exist_ok=True)
    wb.save(target)
    return target
