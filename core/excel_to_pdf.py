"""Program 8 engine: Excel to PDF converter with Print-Driver controls, custom paper layouts & Live Preview."""

from __future__ import annotations

import base64
import gc
import hashlib
import json
import os
import posixpath
import re
import shutil
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
import zipfile
from collections import OrderedDict
from typing import Any, Callable, Dict, List, Optional, Tuple

import pymupdf
from openpyxl import load_workbook

try:
    import winreg
except ImportError:  # pragma: no cover
    winreg = None  # type: ignore[assignment]

EXCEL_EXTS = {".xlsx", ".xlsm", ".xls"}

MM_TO_PT = 72.0 / 25.4


def _shrink_mupdf_store() -> None:
    try:
        pymupdf.TOOLS.store_shrink(100)
    except Exception:
        pass
PT_TO_MM = 25.4 / 72.0

STANDARD_PAPERS: List[Dict[str, Any]] = [
    {"id": "a4", "name": "A4 (210 × 297 mm)", "width_mm": 210.0, "height_mm": 297.0, "xl_id": 9},
    {"id": "a3", "name": "A3 (297 × 420 mm)", "width_mm": 297.0, "height_mm": 420.0, "xl_id": 8},
    {"id": "a5", "name": "A5 (148 × 210 mm)", "width_mm": 148.0, "height_mm": 210.0, "xl_id": 11},
    {"id": "b5", "name": "B5 (182 × 257 mm)", "width_mm": 182.0, "height_mm": 257.0, "xl_id": 13},
    {"id": "letter", "name": "Letter (215.9 × 279.4 mm)", "width_mm": 215.9, "height_mm": 279.4, "xl_id": 1},
    {"id": "legal", "name": "Legal (215.9 × 355.6 mm)", "width_mm": 215.9, "height_mm": 355.6, "xl_id": 5},
    {"id": "f4", "name": "F4 / Folio (215.9 × 330.2 mm)", "width_mm": 215.9, "height_mm": 330.2, "xl_id": 14},
]

_MARGIN_PRESETS_MM: Dict[str, Tuple[float, float, float, float]] = {
    # top, bottom, left, right
    "normal": (19.0, 19.0, 17.8, 17.8),
    "narrow": (9.5, 9.5, 6.4, 6.4),
    "wide": (25.4, 25.4, 25.4, 25.4),
}

_PREVIEW_CACHE: "OrderedDict[str, str]" = OrderedDict()


def _get_app_dir() -> str:
    if getattr(sys, "frozen", False):
        return os.path.dirname(os.path.abspath(sys.executable))
    return os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def get_excel_layouts_path() -> str:
    """Return persistent JSON path in AppData for saved custom paper layouts."""
    appdata = os.environ.get("APPDATA")
    if appdata:
        cfg_dir = os.path.join(appdata, "PDF整理工具")
        os.makedirs(cfg_dir, exist_ok=True)
        return os.path.join(cfg_dir, "excel_pdf_layouts.json")
    return os.path.join(_get_app_dir(), "excel_pdf_layouts.json")


DEFAULT_EXCEL_LAYOUTS_PATH = get_excel_layouts_path()


def _clean_path(raw: Any) -> str:
    return str(raw or "").strip().strip('"').strip("'")


def _clamp_float(val: Any, default: float, min_v: float, max_v: float) -> float:
    try:
        num = float(val)
    except (TypeError, ValueError):
        return default
    return max(min_v, min(max_v, num))


def _sanitize_layout(raw: Dict[str, Any]) -> Dict[str, Any]:
    lid = str(raw.get("id") or "").strip() or f"custom_{hashlib.md5(str(raw).encode()).hexdigest()[:8]}"
    name = str(raw.get("name") or "Custom Layout").strip()[:64] or "Custom Layout"
    orient = str(raw.get("orientation") or "portrait").strip().lower()
    if orient not in ("portrait", "landscape"):
        orient = "portrait"
    margin_preset = str(raw.get("margin_preset") or "narrow").strip().lower()
    if margin_preset not in ("normal", "narrow", "wide", "custom"):
        margin_preset = "narrow"
    fit_mode = str(raw.get("fit_mode") or "fit_cols").strip().lower()
    if fit_mode not in ("fit_cols", "fit_page", "actual", "custom_scale"):
        fit_mode = "fit_cols"

    return {
        "id": lid,
        "name": name,
        "width_mm": round(_clamp_float(raw.get("width_mm"), 210.0, 30.0, 1200.0), 1),
        "height_mm": round(_clamp_float(raw.get("height_mm"), 297.0, 30.0, 1200.0), 1),
        "orientation": orient,
        "margin_preset": margin_preset,
        "margin_top_mm": round(_clamp_float(raw.get("margin_top_mm"), 10.0, 0.0, 100.0), 1),
        "margin_bottom_mm": round(_clamp_float(raw.get("margin_bottom_mm"), 10.0, 0.0, 100.0), 1),
        "margin_left_mm": round(_clamp_float(raw.get("margin_left_mm"), 8.0, 0.0, 100.0), 1),
        "margin_right_mm": round(_clamp_float(raw.get("margin_right_mm"), 8.0, 0.0, 100.0), 1),
        "fit_mode": fit_mode,
        "scale_percent": int(round(_clamp_float(raw.get("scale_percent"), 100, 10, 400))),
        "center_h": bool(raw.get("center_h", True)),
        "center_v": bool(raw.get("center_v", False)),
        "gridlines": bool(raw.get("gridlines", True)),
    }


def load_custom_layouts(path: str = DEFAULT_EXCEL_LAYOUTS_PATH) -> List[Dict[str, Any]]:
    """Load saved custom paper layouts from JSON."""
    if os.path.exists(path):
        try:
            with open(path, "r", encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data, list):
                return [_sanitize_layout(item) for item in data if isinstance(item, dict)]
        except Exception:
            pass
    return []


def save_custom_layouts(
    layouts: List[Dict[str, Any]], path: str = DEFAULT_EXCEL_LAYOUTS_PATH
) -> List[Dict[str, Any]]:
    """Persist custom paper layouts and return sanitized list."""
    sanitized = [_sanitize_layout(item) for item in layouts if isinstance(item, dict)]
    parent = os.path.dirname(path)
    if parent:
        os.makedirs(parent, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(sanitized, f, indent=2, ensure_ascii=False)
    return sanitized


def collect_input_excels(source_path: str) -> List[str]:
    """Resolve 1 Excel file (.xlsx/.xlsm/.xls) or all direct Excel files in a folder."""
    cleaned = _clean_path(source_path)
    if not cleaned:
        return []
    if os.path.isfile(cleaned):
        ext = os.path.splitext(cleaned)[1].lower()
        return [cleaned] if ext in EXCEL_EXTS else []
    if os.path.isdir(cleaned):
        files: List[str] = []
        for entry in sorted(os.scandir(cleaned), key=lambda e: e.name.lower()):
            if not entry.is_file():
                continue
            if entry.name.startswith("~$"):
                continue
            if os.path.splitext(entry.name)[1].lower() in EXCEL_EXTS:
                files.append(entry.path)
        return files
    return []


def inspect_excel_source(source_path: str) -> Dict[str, Any]:
    """Return file list + sheet names of the first workbook."""
    cleaned = _clean_path(source_path)
    files = collect_input_excels(cleaned)
    sheets: List[str] = []
    if files:
        first = files[0]
        if first.lower().endswith((".xlsx", ".xlsm")):
            try:
                wb = load_workbook(first, read_only=True, data_only=True)
                try:
                    sheets = list(wb.sheetnames)
                finally:
                    wb.close()
            except Exception:
                sheets = []
    return {
        "is_dir": bool(cleaned and os.path.isdir(cleaned)),
        "is_file": bool(cleaned and os.path.isfile(cleaned)),
        "count": len(files),
        "files": files,
        "first_file": files[0] if files else "",
        "sheets": sheets,
    }


def detect_excel_engine() -> Dict[str, str]:
    """Detect available Windows COM spreadsheet engine quickly via HKCR registry keys."""
    if winreg is not None:
        for prog_id, eng_id, label in (
            ("Excel.Application", "excel", "Microsoft Excel"),
            ("KET.Application", "wps", "WPS Spreadsheets"),
            ("et.Application", "wps_et", "WPS Office"),
        ):
            try:
                with winreg.OpenKey(winreg.HKEY_CLASSES_ROOT, prog_id):
                    return {"id": eng_id, "label": label}
            except OSError:
                continue
    if shutil.which("soffice"):
        return {"id": "libreoffice", "label": "LibreOffice"}
    return {"id": "fallback", "label": "Built-in Renderer"}


def _resolve_paper_spec(
    paper_id: str, custom_layouts: List[Dict[str, Any]]
) -> Dict[str, Any]:
    pid = str(paper_id or "a4").strip()
    for p in STANDARD_PAPERS:
        if p["id"] == pid:
            return dict(p)
    for c in custom_layouts:
        if c.get("id") == pid:
            return {
                "id": c["id"],
                "name": c["name"],
                "width_mm": float(c["width_mm"]),
                "height_mm": float(c["height_mm"]),
                "xl_id": 9,
            }
    return dict(STANDARD_PAPERS[0])


def _resolve_margins_mm(options: Dict[str, Any]) -> Tuple[float, float, float, float]:
    preset = str(options.get("margin_preset") or "normal").strip().lower()
    if preset in _MARGIN_PRESETS_MM:
        return _MARGIN_PRESETS_MM[preset]
    return (
        _clamp_float(options.get("margin_top_mm"), 10.0, 0.0, 100.0),
        _clamp_float(options.get("margin_bottom_mm"), 10.0, 0.0, 100.0),
        _clamp_float(options.get("margin_left_mm"), 8.0, 0.0, 100.0),
        _clamp_float(options.get("margin_right_mm"), 8.0, 0.0, 100.0),
    )


def _oriented_size_pt(
    width_mm: float, height_mm: float, orientation: str
) -> Tuple[float, float, float, float]:
    orient = str(orientation or "portrait").strip().lower()
    short_mm = min(width_mm, height_mm)
    long_mm = max(width_mm, height_mm)
    if orient == "landscape":
        w_mm, h_mm = long_mm, short_mm
    else:
        w_mm, h_mm = short_mm, long_mm
    return w_mm, h_mm, w_mm * MM_TO_PT, h_mm * MM_TO_PT


def _normalize_pdf_paper_size(
    src_pdf: str,
    dst_pdf: str,
    width_mm: float,
    height_mm: float,
    orientation: str,
) -> None:
    """Normalize exported PDF pages to exact requested paper dimensions (mm) & orientation."""
    _, _, target_w_pt, target_h_pt = _oriented_size_pt(width_mm, height_mm, orientation)
    doc = pymupdf.open(src_pdf)
    try:
        if len(doc) == 0:
            raise ValueError("Exported PDF contains zero pages.")

        first_rect = doc[0].rect
        close_enough = (
            abs(first_rect.width - target_w_pt) <= 4.0
            and abs(first_rect.height - target_h_pt) <= 4.0
            and all(
                abs(p.rect.width - target_w_pt) <= 4.0 and abs(p.rect.height - target_h_pt) <= 4.0
                for p in doc
            )
        )
        if close_enough:
            if os.path.abspath(src_pdf).lower() != os.path.abspath(dst_pdf).lower():
                shutil.copy2(src_pdf, dst_pdf)
            return

        out = pymupdf.open()
        try:
            for i in range(len(doc)):
                page = out.new_page(width=target_w_pt, height=target_h_pt)
                page.show_pdf_page(page.rect, doc, i, keep_proportion=True)
            out.save(dst_pdf, garbage=4, deflate=True)
        finally:
            out.close()
    finally:
        doc.close()
        _shrink_mupdf_store()


_DISPIMG_RE = re.compile(
    r'(?:_xlfn\.)?dispimg\(\s*"([^"]+)"(?:\s*,\s*(\d+))?\s*\)',
    re.IGNORECASE,
)


def _xml_local(tag: str) -> str:
    return tag.rsplit("}", 1)[-1]


def _resolve_zip_target(base_dir: str, target: str) -> str:
    cleaned = str(target or "").replace("\\", "/").strip()
    if cleaned.startswith("/"):
        return posixpath.normpath(cleaned.lstrip("/"))
    joined = posixpath.normpath(posixpath.join(base_dir, cleaned))
    return joined.lstrip("./")


def _parse_rels_map(raw_bytes: bytes, base_dir: str) -> Dict[str, str]:
    rels: Dict[str, str] = {}
    root = ET.fromstring(raw_bytes)
    for rel in root.iter():
        if _xml_local(rel.tag) != "Relationship":
            continue
        rid = rel.attrib.get("Id", "").strip()
        target = rel.attrib.get("Target", "").strip()
        if rid and target:
            rels[rid] = _resolve_zip_target(base_dir, target)
    return rels


def _extract_wps_dispimg_overlays(
    xlsx_path: str, out_dir: str, prefix: str = "d"
) -> List[Dict[str, Any]]:
    """Read-only ZIP scan extracting WPS DISPIMG cell images and their target cell/merged ranges."""
    if not str(xlsx_path or "").lower().endswith((".xlsx", ".xlsm")):
        return []
    try:
        with zipfile.ZipFile(xlsx_path, "r") as zf:
            name_map = {n.lower(): n for n in zf.namelist()}
            cellimages_key = name_map.get("xl/cellimages.xml")
            if not cellimages_key:
                return []

            rels_key = name_map.get("xl/_rels/cellimages.xml.rels")
            img_rels = _parse_rels_map(zf.read(rels_key), "xl") if rels_key else {}

            id_to_zip: Dict[str, str] = {}
            ci_root = ET.fromstring(zf.read(cellimages_key))
            ci_nodes = [el for el in ci_root.iter() if _xml_local(el.tag) == "cellImage"]
            if not ci_nodes:
                ci_nodes = [el for el in ci_root.iter() if _xml_local(el.tag) == "pic"]

            for node in ci_nodes:
                img_id = ""
                rid = ""
                for child in node.iter():
                    lname = _xml_local(child.tag)
                    if lname == "cNvPr" and not img_id:
                        img_id = child.attrib.get("name", "").strip()
                    elif lname == "blip" and not rid:
                        for ak, av in child.attrib.items():
                            if _xml_local(ak) == "embed":
                                rid = av.strip()
                                break
                if img_id and rid and rid in img_rels:
                    target_key = name_map.get(img_rels[rid].lower())
                    if target_key:
                        id_to_zip[img_id.upper()] = target_key

            if not id_to_zip:
                return []

            wb_key = name_map.get("xl/workbook.xml")
            wb_rels_key = name_map.get("xl/_rels/workbook.xml.rels")
            if not wb_key or not wb_rels_key:
                return []

            wb_rels = _parse_rels_map(zf.read(wb_rels_key), "xl")
            wb_root = ET.fromstring(zf.read(wb_key))
            sheet_entries: List[Tuple[str, str]] = []
            for sh in wb_root.iter():
                if _xml_local(sh.tag) != "sheet":
                    continue
                sh_name = sh.attrib.get("name", "").strip()
                sh_rid = ""
                for ak, av in sh.attrib.items():
                    if _xml_local(ak) == "id":
                        sh_rid = av.strip()
                        break
                if sh_name and sh_rid and sh_rid in wb_rels:
                    ws_key = name_map.get(wb_rels[sh_rid].lower())
                    if ws_key:
                        sheet_entries.append((sh_name, ws_key))

            if not sheet_entries:
                return []

            extracted_cache: Dict[str, Tuple[str, int, int]] = {}
            overlays: List[Dict[str, Any]] = []
            img_counter = 0

            for sh_name, ws_key in sheet_entries:
                ws_root = ET.fromstring(zf.read(ws_key))
                merge_map: Dict[str, str] = {}
                for mc in ws_root.iter():
                    if _xml_local(mc.tag) != "mergeCell":
                        continue
                    ref = mc.attrib.get("ref", "").strip().upper()
                    if ":" in ref:
                        top_left = ref.split(":", 1)[0].strip()
                        if top_left:
                            merge_map[top_left] = ref

                for cell_el in ws_root.iter():
                    if _xml_local(cell_el.tag) != "c":
                        continue
                    cell_ref = cell_el.attrib.get("r", "").strip().upper()
                    if not cell_ref:
                        continue
                    cell_type = cell_el.attrib.get("t", "").strip().lower()
                    f_text = ""
                    v_text = ""
                    for sub in cell_el:
                        slname = _xml_local(sub.tag)
                        if slname == "f" and sub.text:
                            f_text = sub.text
                        elif slname == "v" and sub.text:
                            v_text = sub.text

                    candidate_txt = f_text
                    if not candidate_txt and (
                        cell_type == "str" or v_text.lstrip().startswith("=")
                    ):
                        candidate_txt = v_text
                    if not candidate_txt:
                        continue

                    m = _DISPIMG_RE.search(candidate_txt)
                    if not m:
                        continue
                    disp_id = m.group(1).strip().upper()
                    zip_entry = id_to_zip.get(disp_id)
                    if not zip_entry:
                        continue

                    if zip_entry not in extracted_cache:
                        img_counter += 1
                        ext = os.path.splitext(zip_entry)[1].lower() or ".png"
                        disk_path = os.path.join(out_dir, f"{prefix}_{img_counter}{ext}")
                        with open(disk_path, "wb") as out_f:
                            out_f.write(zf.read(zip_entry))
                        img_w, img_h = 0, 0
                        try:
                            pix = pymupdf.Pixmap(disk_path)
                            img_w, img_h = int(pix.width), int(pix.height)
                        except Exception:
                            img_w, img_h = 0, 0
                        extracted_cache[zip_entry] = (disk_path, img_w, img_h)

                    disk_path, img_w, img_h = extracted_cache[zip_entry]
                    overlays.append(
                        {
                            "sheet": sh_name,
                            "cell": cell_ref,
                            "range": merge_map.get(cell_ref, cell_ref),
                            "file": disk_path,
                            "img_w": img_w,
                            "img_h": img_h,
                        }
                    )

            return overlays
    except Exception:
        return []


_PS_COM_EXPORT = r'''param([Parameter(Mandatory=$true)][string]$JobPath)
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$rawJson = [System.IO.File]::ReadAllText($JobPath, [System.Text.Encoding]::UTF8)
$job = $rawJson | ConvertFrom-Json

$app = $null
$engineLabel = ""
foreach ($progId in @("Excel.Application", "KET.Application", "et.Application")) {
    try {
        $app = New-Object -ComObject $progId
        $engineLabel = $progId
        break
    } catch {
        $app = $null
    }
}

if (-not $app) {
    Write-Output "NO_COM_ENGINE"
    exit 2
}

try {
    try { $app.Visible = $false } catch {}
    try { $app.DisplayAlerts = $false } catch {}
    try { $app.ScreenUpdating = $false } catch {}
    try { $app.PrintCommunication = $false } catch {}

    foreach ($task in $job.tasks) {
        $wb = $null
        try {
            $wb = $app.Workbooks.Open($task.source, 0, $true)
            $sheetMode = [string]$job.sheet_mode
            $selectedNames = @()
            if ($job.selected_sheets) {
                $selectedNames = @($job.selected_sheets)
            }

            $targets = @()
            $wsCount = $wb.Worksheets.Count
            for ($i = 1; $i -le $wsCount; $i++) {
                $ws = $wb.Worksheets.Item($i)
                if ($sheetMode -eq "active") {
                    if ($i -eq 1) { $targets += $ws }
                } elseif ($sheetMode -eq "selected") {
                    if ($selectedNames -contains $ws.Name) { $targets += $ws }
                } else {
                    $targets += $ws
                }
            }
            if ($targets.Count -eq 0 -and $wsCount -ge 1) {
                $targets += $wb.Worksheets.Item(1)
            }

            foreach ($ws in $targets) {
                $ps = $ws.PageSetup
                try { $ps.PaperSize = [int]$job.xl_paper_id } catch {}
                try {
                    if ($job.orientation -eq "landscape") {
                        $ps.Orientation = 2
                    } else {
                        $ps.Orientation = 1
                    }
                } catch {}
                try { $ps.TopMargin = [double]$job.margin_top_pt } catch {}
                try { $ps.BottomMargin = [double]$job.margin_bottom_pt } catch {}
                try { $ps.LeftMargin = [double]$job.margin_left_pt } catch {}
                try { $ps.RightMargin = [double]$job.margin_right_pt } catch {}
                try { $ps.CenterHorizontally = [bool]$job.center_h } catch {}
                try { $ps.CenterVertically = [bool]$job.center_v } catch {}
                try { $ps.PrintGridlines = [bool]$job.gridlines } catch {}

                $fit = [string]$job.fit_mode
                if ($fit -eq "fit_cols") {
                    try {
                        $ps.Zoom = $false
                        $ps.FitToPagesWide = 1
                        $ps.FitToPagesTall = $false
                    } catch {}
                } elseif ($fit -eq "fit_page") {
                    try {
                        $ps.Zoom = $false
                        $ps.FitToPagesWide = 1
                        $ps.FitToPagesTall = 1
                    } catch {}
                } elseif ($fit -eq "custom_scale") {
                    try {
                        $ps.Zoom = [int]$job.scale_percent
                    } catch {}
                } else {
                    try {
                        $ps.Zoom = 100
                    } catch {}
                }
            }

            try { $app.PrintCommunication = $true } catch {}

            if ($engineLabel -eq "Excel.Application" -and $task.dispimg_overlays) {
                foreach ($ov in $task.dispimg_overlays) {
                    try {
                        $ovWs = $wb.Worksheets.Item([string]$ov.sheet)
                        $ovCell = $ovWs.Range([string]$ov.cell)
                        try { $ovCell.Value2 = "" } catch {}
                        $ovRng = $ovWs.Range([string]$ov.range)
                        $left = [double]$ovRng.Left
                        $top = [double]$ovRng.Top
                        $w = [double]$ovRng.Width
                        $h = [double]$ovRng.Height
                        if ($w -gt 1.0 -and $h -gt 1.0 -and (Test-Path -LiteralPath ([string]$ov.file))) {
                            $pad = [Math]::Min(3.0, [Math]::Min($w * 0.05, $h * 0.05))
                            $availW = [Math]::Max(1.0, $w - (2.0 * $pad))
                            $availH = [Math]::Max(1.0, $h - (2.0 * $pad))
                            $natW = [double]$ov.img_w
                            $natH = [double]$ov.img_h
                            if ($natW -gt 0 -and $natH -gt 0) {
                                $scale = [Math]::Min($availW / $natW, $availH / $natH)
                                $drawW = $natW * $scale
                                $drawH = $natH * $scale
                            } else {
                                $drawW = $availW
                                $drawH = $availH
                            }
                            $drawLeft = $left + (($w - $drawW) / 2.0)
                            $drawTop = $top + (($h - $drawH) / 2.0)
                            $pic = $ovWs.Shapes.AddPicture([string]$ov.file, 0, -1, $drawLeft, $drawTop, $drawW, $drawH)
                            try { $pic.Placement = 1 } catch {}
                        }
                    } catch {}
                }
            }

            if ($sheetMode -eq "all") {
                $wb.ExportAsFixedFormat(0, [string]$task.raw_out)
            } elseif ($targets.Count -eq 1) {
                $targets[0].ExportAsFixedFormat(0, [string]$task.raw_out)
            } else {
                $partIdx = 0
                foreach ($ws in $targets) {
                    $partIdx++
                    $partPath = "$($task.parts_prefix)_$partIdx.pdf"
                    $ws.ExportAsFixedFormat(0, $partPath)
                }
            }
            Write-Output "OK::$($task.source)"
        } catch {
            Write-Output "ERR::$($task.source)::$($_.Exception.Message)"
        } finally {
            if ($wb) {
                try { $wb.Close($false) } catch {}
            }
        }
    }
} finally {
    try { $app.Quit() } catch {}
    try { [System.Runtime.Interopservices.Marshal]::ReleaseComObject($app) | Out-Null } catch {}
}
'''


def _export_batch_via_com(
    tasks: List[Dict[str, Any]],
    options: Dict[str, Any],
    paper_spec: Dict[str, Any],
    temp_dir: str,
) -> Dict[str, Any]:
    """Run Excel/WPS COM ExportAsFixedFormat for a batch of workbooks."""
    top_mm, bottom_mm, left_mm, right_mm = _resolve_margins_mm(options)
    job_payload = {
        "xl_paper_id": int(paper_spec.get("xl_id", 9)),
        "orientation": str(options.get("orientation") or "portrait").lower(),
        "margin_top_pt": round(top_mm * MM_TO_PT, 2),
        "margin_bottom_pt": round(bottom_mm * MM_TO_PT, 2),
        "margin_left_pt": round(left_mm * MM_TO_PT, 2),
        "margin_right_pt": round(right_mm * MM_TO_PT, 2),
        "center_h": bool(options.get("center_h", True)),
        "center_v": bool(options.get("center_v", False)),
        "gridlines": bool(options.get("gridlines", True)),
        "fit_mode": str(options.get("fit_mode") or "fit_cols").lower(),
        "scale_percent": int(_clamp_float(options.get("scale_percent"), 100, 10, 400)),
        "sheet_mode": str(options.get("sheet_mode") or "all").lower(),
        "selected_sheets": list(options.get("selected_sheets") or []),
        "tasks": tasks,
    }

    job_path = os.path.join(temp_dir, "job.json")
    ps_path = os.path.join(temp_dir, "export_excel.ps1")
    with open(job_path, "w", encoding="utf-8") as f:
        json.dump(job_payload, f, ensure_ascii=False)
    with open(ps_path, "w", encoding="utf-8-sig") as f:
        f.write(_PS_COM_EXPORT)

    kwargs: Dict[str, Any] = {
        "capture_output": True,
        "text": True,
        "encoding": "utf-8",
        "errors": "replace",
        "timeout": 180,
    }
    if os.name == "nt" and hasattr(subprocess, "CREATE_NO_WINDOW"):
        kwargs["creationflags"] = subprocess.CREATE_NO_WINDOW

    proc = subprocess.run(
        ["powershell.exe", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", ps_path, "-JobPath", job_path],
        **kwargs,
    )

    errors: Dict[str, str] = {}
    for line in (proc.stdout or "").splitlines():
        if line.startswith("ERR::"):
            parts = line.split("::", 2)
            if len(parts) == 3:
                errors[parts[1]] = parts[2]
    return {
        "returncode": proc.returncode,
        "stdout": proc.stdout,
        "stderr": proc.stderr,
        "errors": errors,
    }


def _export_single_via_openpyxl_fallback(
    src_excel: str,
    dst_pdf: str,
    options: Dict[str, Any],
    paper_spec: Dict[str, Any],
) -> None:
    """Clean PyMuPDF table fallback renderer if Excel/WPS COM is unavailable."""
    wb = load_workbook(src_excel, data_only=True, read_only=True)
    try:
        sheet_mode = str(options.get("sheet_mode") or "all").lower()
        selected = set(options.get("selected_sheets") or [])
        sheets = []
        for idx, ws in enumerate(wb.worksheets):
            if sheet_mode == "active" and idx > 0:
                continue
            if sheet_mode == "selected" and ws.title not in selected:
                continue
            sheets.append(ws)
        if not sheets and wb.worksheets:
            sheets = [wb.worksheets[0]]

        _, _, page_w, page_h = _oriented_size_pt(
            float(paper_spec["width_mm"]),
            float(paper_spec["height_mm"]),
            str(options.get("orientation") or "portrait"),
        )
        top_mm, bottom_mm, left_mm, right_mm = _resolve_margins_mm(options)
        m_top = top_mm * MM_TO_PT
        m_bot = bottom_mm * MM_TO_PT
        m_left = left_mm * MM_TO_PT
        m_right = right_mm * MM_TO_PT
        avail_w = max(80.0, page_w - m_left - m_right)
        draw_grid = bool(options.get("gridlines", True))

        doc = pymupdf.open()
        try:
            for ws in sheets:
                if hasattr(ws, "reset_dimensions"):
                    ws.reset_dimensions()
                rows_data: List[Tuple[Any, ...]] = []
                max_cols = 1
                last_non_empty_row = -1
                for row in ws.iter_rows(max_row=5000, max_col=64, values_only=True):
                    last_c = -1
                    for ci, val in enumerate(row):
                        if val is not None and str(val).strip() != "":
                            last_c = ci
                    if last_c >= 0:
                        trimmed = row[: last_c + 1]
                        rows_data.append(trimmed)
                        last_non_empty_row = len(rows_data) - 1
                        if last_c + 1 > max_cols:
                            max_cols = last_c + 1
                    elif last_non_empty_row >= 0:
                        rows_data.append(())
                if last_non_empty_row >= 0:
                    rows_data = rows_data[: last_non_empty_row + 1]
                else:
                    rows_data = []
                col_w = avail_w / max(1, max_cols)
                row_h = 18.0
                y = m_top
                page = doc.new_page(width=page_w, height=page_h)
                page.insert_text((m_left, max(14.0, y - 4)), ws.title, fontsize=10, color=(0.06, 0.09, 0.16))
                y += 10.0

                for r_idx, row in enumerate(rows_data):
                    if y + row_h > page_h - m_bot:
                        page = doc.new_page(width=page_w, height=page_h)
                        y = m_top
                    for c_idx in range(max_cols):
                        val = row[c_idx] if c_idx < len(row) else None
                        rect = pymupdf.Rect(
                            m_left + c_idx * col_w,
                            y,
                            m_left + (c_idx + 1) * col_w,
                            y + row_h,
                        )
                        if draw_grid:
                            page.draw_rect(rect, color=(0.82, 0.86, 0.90), width=0.5)
                        if val is not None and str(val) != "":
                            txt = str(val)[:48]
                            if _DISPIMG_RE.search(txt):
                                continue
                            page.insert_textbox(
                                pymupdf.Rect(rect.x0 + 3, rect.y0 + 3, rect.x1 - 3, rect.y1 - 2),
                                txt,
                                fontsize=8,
                                color=(0.06, 0.09, 0.16),
                            )
                    y += row_h
            doc.save(dst_pdf, garbage=4, deflate=True)
        finally:
            doc.close()
            _shrink_mupdf_store()
    finally:
        wb.close()
        gc.collect()


def _merge_pdf_parts(parts_prefix: str, target_raw: str) -> bool:
    """Merge per-worksheet PDF exports produced when sheet_mode == 'selected'."""
    directory = os.path.dirname(parts_prefix)
    base_prefix = os.path.basename(parts_prefix) + "_"
    part_files: List[Tuple[int, str]] = []
    for entry in os.scandir(directory):
        if entry.is_file() and entry.name.startswith(base_prefix) and entry.name.lower().endswith(".pdf"):
            num_str = entry.name[len(base_prefix) : -4]
            try:
                num = int(num_str)
            except ValueError:
                num = 9999
            part_files.append((num, entry.path))
    part_files.sort(key=lambda t: t[0])
    if not part_files:
        return False

    merged = pymupdf.open()
    try:
        for _, pfile in part_files:
            sub = pymupdf.open(pfile)
            try:
                merged.insert_pdf(sub)
            finally:
                sub.close()
        merged.save(target_raw)
    finally:
        merged.close()
        _shrink_mupdf_store()
    return True


def _unique_output_pdf(output_dir: str, stem: str) -> str:
    candidate = os.path.join(output_dir, f"{stem}.pdf")
    if not os.path.exists(candidate):
        return candidate
    n = 2
    while True:
        alt = os.path.join(output_dir, f"{stem}_{n}.pdf")
        if not os.path.exists(alt):
            return alt
        n += 1


def _render_single_to_pdf(
    files: List[str],
    output_targets: List[str],
    options: Dict[str, Any],
    paper_spec: Dict[str, Any],
    log: Callable[[str], None] = lambda _m: None,
    progress: Optional[Callable[[int, int], None]] = None,
) -> Dict[str, Any]:
    """Export Excel files via COM (with PyMuPDF fallback) and normalize target page dimensions."""
    orient = str(options.get("orientation") or "portrait").lower()
    w_mm = float(paper_spec["width_mm"])
    h_mm = float(paper_spec["height_mm"])
    converted: List[str] = []
    errors: List[str] = []
    total = len(files)

    with tempfile.TemporaryDirectory(prefix="pdfkit_xl2pdf_") as tmp:
        tasks: List[Dict[str, Any]] = []
        for idx, src in enumerate(files):
            overlays = _extract_wps_dispimg_overlays(src, tmp, prefix=f"disp_{idx}")
            tasks.append(
                {
                    "source": src,
                    "raw_out": os.path.join(tmp, f"raw_{idx}.pdf"),
                    "parts_prefix": os.path.join(tmp, f"parts_{idx}"),
                    "dispimg_overlays": overlays,
                }
            )

        com_res = _export_batch_via_com(tasks, options, paper_spec, tmp)
        com_available = com_res["returncode"] != 2

        for idx, (src, dst) in enumerate(zip(files, output_targets)):
            task = tasks[idx]
            raw_pdf = task["raw_out"]
            try:
                if com_available and src not in com_res["errors"]:
                    if not os.path.isfile(raw_pdf):
                        _merge_pdf_parts(task["parts_prefix"], raw_pdf)
                    if os.path.isfile(raw_pdf):
                        _normalize_pdf_paper_size(raw_pdf, dst, w_mm, h_mm, orient)
                        converted.append(dst)
                        log(f"[PDF] {os.path.basename(src)} -> {os.path.basename(dst)}")
                        if progress:
                            progress(idx + 1, total)
                        continue

                # Fallback renderer when COM not present or failed for this file
                if not src.lower().endswith((".xlsx", ".xlsm")):
                    err_msg = com_res["errors"].get(src) or "Excel/WPS COM required for legacy .xls files."
                    raise RuntimeError(err_msg)
                fallback_raw = os.path.join(tmp, f"fb_{idx}.pdf")
                _export_single_via_openpyxl_fallback(src, fallback_raw, options, paper_spec)
                _normalize_pdf_paper_size(fallback_raw, dst, w_mm, h_mm, orient)
                converted.append(dst)
                log(f"[PDF (Fallback)] {os.path.basename(src)} -> {os.path.basename(dst)}")
            except Exception as exc:
                msg = f"{os.path.basename(src)}: {exc}"
                errors.append(msg)
                log(f"[ERROR] {msg}")

            if progress:
                progress(idx + 1, total)

    return {
        "files": converted,
        "count": len(converted),
        "errors": errors,
    }


def convert_excel_files_to_pdf(
    excel_source: str,
    output_dir: str,
    options: Dict[str, Any],
    custom_layouts: Optional[List[Dict[str, Any]]] = None,
    log: Callable[[str], None] = lambda _m: None,
    progress: Optional[Callable[[int, int], None]] = None,
) -> Dict[str, Any]:
    """Convert 1 Excel file or a folder of Excel files into PDF inside output_dir."""
    files = collect_input_excels(excel_source)
    if not files:
        raise ValueError("No Excel files (.xlsx, .xlsm, .xls) found in the selected source.")

    clean_out = _clean_path(output_dir)
    if not clean_out:
        raise ValueError("Please select an output folder.")
    os.makedirs(clean_out, exist_ok=True)

    layouts = custom_layouts if custom_layouts is not None else load_custom_layouts()
    paper_spec = _resolve_paper_spec(str(options.get("paper_id") or "a4"), layouts)

    targets: List[str] = []
    for src in files:
        stem = os.path.splitext(os.path.basename(src))[0]
        targets.append(_unique_output_pdf(clean_out, stem))

    log(
        f"[INFO] Converting {len(files)} Excel file(s) | Paper: {paper_spec['name']} "
        f"| Orientation: {options.get('orientation', 'portrait')}"
    )
    res = _render_single_to_pdf(
        files,
        targets,
        options,
        paper_spec,
        log=log,
        progress=progress,
    )
    res["output_dir"] = clean_out
    return res


def render_excel_preview(
    excel_source: str,
    options: Dict[str, Any],
    page_index: int = 0,
    zoom: float = 1.15,
    custom_layouts: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """Render live print preview PNG for one page of the first workbook."""
    files = collect_input_excels(excel_source)
    if not files:
        raise ValueError("No Excel files (.xlsx, .xlsm, .xls) found in the selected source.")

    first_file = files[0]
    layouts = custom_layouts if custom_layouts is not None else load_custom_layouts()
    paper_spec = _resolve_paper_spec(str(options.get("paper_id") or "a4"), layouts)
    engine = detect_excel_engine()

    stat = os.stat(first_file)
    cache_payload = json.dumps(
        {
            "file": os.path.abspath(first_file).lower(),
            "mtime": stat.st_mtime_ns,
            "paper": paper_spec,
            "options": options,
            "render_ver": 2,
        },
        sort_keys=True,
    )
    cache_key = hashlib.sha1(cache_payload.encode("utf-8")).hexdigest()

    cached_pdf = _PREVIEW_CACHE.get(cache_key)
    if not cached_pdf or not os.path.isfile(cached_pdf):
        preview_dir = os.path.join(tempfile.gettempdir(), "pdfkit_xl_preview_cache")
        os.makedirs(preview_dir, exist_ok=True)
        cached_pdf = os.path.join(preview_dir, f"prev_{cache_key}.pdf")
        res = _render_single_to_pdf([first_file], [cached_pdf], options, paper_spec)
        if not res["files"] or not os.path.isfile(cached_pdf):
            err = "; ".join(res.get("errors") or []) or "Failed to render preview."
            raise RuntimeError(err)

        _PREVIEW_CACHE[cache_key] = cached_pdf
        _PREVIEW_CACHE.move_to_end(cache_key)
        while len(_PREVIEW_CACHE) > 4:
            _, old_path = _PREVIEW_CACHE.popitem(last=False)
            try:
                if os.path.isfile(old_path):
                    os.remove(old_path)
            except OSError:
                pass
    else:
        _PREVIEW_CACHE.move_to_end(cache_key)

    safe_zoom = max(0.5, min(3.0, float(zoom or 2.0)))
    doc = pymupdf.open(cached_pdf)
    try:
        page_count = len(doc)
        if page_count <= 0:
            raise ValueError("Preview PDF contains zero pages.")
        clamped_idx = max(0, min(page_count - 1, int(page_index)))
        page = doc[clamped_idx]
        rect = page.rect
        pix = page.get_pixmap(matrix=pymupdf.Matrix(safe_zoom, safe_zoom), alpha=False)
        png_b64 = base64.b64encode(pix.tobytes("png")).decode("ascii")
        return {
            "file_name": os.path.basename(first_file),
            "page_index": clamped_idx,
            "page_count": page_count,
            "page_width_mm": round(rect.width * PT_TO_MM, 1),
            "page_height_mm": round(rect.height * PT_TO_MM, 1),
            "zoom": safe_zoom,
            "engine_label": engine["label"],
            "image_data_url": f"data:image/png;base64,{png_b64}",
        }
    finally:
        doc.close()
        _shrink_mupdf_store()
