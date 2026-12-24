from __future__ import annotations

import colorsys
import copy
import gc
import json
import os
import posixpath
import re
import zipfile
from datetime import date, datetime
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Set, Tuple, Union
import xml.etree.ElementTree as ET

import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.styles.colors import COLOR_INDEX
from openpyxl.utils import get_column_letter, range_boundaries

LogCallback = Optional[Callable[[str], None]]
ProgressCallback = Optional[Callable[[int, int], None]]

CONFIG_FILENAME = "contract_extractor_config.json"

DEFAULT_FIELDS: List[Dict[str, Any]] = [
    {
        "id": "kerja_no",
        "label": "No Kerja",
        "enabled": True,
        "required": True,
        "source_type": "table_col",
        "keywords": ["工作编号", "No Kerja", "Kerja No", "kerja No", "物料编码", "Kode Material", "Material Code"],
        "pattern": "",
        "default_value": "",
    },
    {
        "id": "nama_barang",
        "label": "Nama Barang",
        "enabled": True,
        "required": True,
        "source_type": "table_col",
        "keywords": ["物品名称", "Nama Barang", "品名", "Item Name", "Material Name"],
        "pattern": "",
        "default_value": "",
    },
    {
        "id": "spek_barang",
        "label": "Spek Barang",
        "enabled": True,
        "required": True,
        "source_type": "table_col",
        "keywords": ["规格型号", "规格", "Spesifikasi", "Specification"],
        "pattern": "",
        "default_value": "",
    },
    {
        "id": "satuan",
        "label": "Satuan",
        "enabled": True,
        "required": True,
        "source_type": "table_col",
        "keywords": ["单位", "Unit", "Satuan", "Purchase Unit"],
        "pattern": "",
        "default_value": "",
    },
    {
        "id": "pt_pemilik",
        "label": "PT Pemilik",
        "enabled": True,
        "required": False,
        "source_type": "filename_regex",
        "keywords": [],
        "pattern": r"(?:^PO-|^|_)([A-Za-z0-9]+)-",
        "default_value": "TIDAK_DIKETAHUI",
    },
    {
        "id": "tgl_kirim",
        "label": "Tanggal Kirim",
        "enabled": False,
        "required": False,
        "source_type": "table_col",
        "keywords": ["交货日期", "Tanggal Penyerahan", "Tanggal Kirim"],
        "pattern": "",
        "default_value": "",
    },
    {
        "id": "jumlah",
        "label": "Jumlah",
        "enabled": False,
        "required": False,
        "source_type": "table_col",
        "keywords": ["数量", "Jumlah", "Qty"],
        "pattern": "",
        "default_value": "",
    },
    {
        "id": "harga_satuan",
        "label": "Harga Satuan",
        "enabled": False,
        "required": False,
        "source_type": "table_col",
        "keywords": ["不含税单价", "单价", "Harga Satuan", "Unit Price"],
        "pattern": "",
        "default_value": "",
    },
    {
        "id": "total_harga",
        "label": "Total Harga",
        "enabled": False,
        "required": False,
        "source_type": "table_col",
        "keywords": ["总价", "Total Harga", "Total(IDR)", "Total Price"],
        "pattern": "",
        "default_value": "",
    },
    {
        "id": "no_kontrak",
        "label": "No Kontrak / PO",
        "enabled": False,
        "required": False,
        "source_type": "doc_field",
        "keywords": ["Nomor Kontrak", "合同号", "PO Number", "订单编号", "PO No", "P.O. No"],
        "pattern": "",
        "default_value": "",
    },
    {
        "id": "supplier",
        "label": "Supplier / Penjual",
        "enabled": False,
        "required": False,
        "source_type": "doc_field",
        "keywords": ["Pihak Penjual", "卖方", "Suppler Name", "Supplier Name"],
        "pattern": "",
        "default_value": "",
    },
    {
        "id": "pembeli",
        "label": "Pembeli",
        "enabled": False,
        "required": False,
        "source_type": "doc_field",
        "keywords": ["Pihak Pembeli", "买方"],
        "pattern": "",
        "default_value": "",
    },
    {
        "id": "tgl_kontrak",
        "label": "Tanggal Kontrak",
        "enabled": False,
        "required": False,
        "source_type": "doc_field",
        "keywords": ["PO Issue Date", "签署于", "Tanggal Kontrak"],
        "pattern": "",
        "default_value": "",
    },
    {
        "id": "nama_file",
        "label": "Nama File",
        "enabled": False,
        "required": False,
        "source_type": "filename",
        "keywords": [],
        "pattern": "",
        "default_value": "",
    },
]

DEFAULT_CONFIG: Dict[str, Any] = {
    "config_version": 2,
    "header_detect_keywords": [
        "序号|No.",
        "工作编号|物料编码|Kode Material|No Kerja|品名|物品名称|Item Name",
    ],
    "row_number_keywords": ["序号", "No."],
    "stop_keywords": ["大写", "Total Belum Termasuk PPN", "不含税总金额", "Subtotal", "Grand Total", "合计", "小计"],
    "dedup_enabled": True,
    "dedup_field_label": "No Kerja",
    "dedup_keep": "last",
    "scan_subfolders": False,
    "all_sheets": False,
    "flatten_newlines": True,
    "ignore_yellow_rows": True,
    "exclude_prefixes": ["~$", "Hasil_Rekap_Kontrak", "Hasil_Ekstrak_Kontrak"],
    "output_filename": "Hasil_Rekap_Kontrak.xlsx",
    "fields": copy.deepcopy(DEFAULT_FIELDS),
}


def get_config_path() -> Path:
    base = os.environ.get("APPDATA") or os.path.expanduser("~")
    cfg_dir = Path(base) / "PDF整理工具"
    cfg_dir.mkdir(parents=True, exist_ok=True)
    return cfg_dir / CONFIG_FILENAME


def _normalize_keywords(raw: Any) -> List[str]:
    if isinstance(raw, list):
        return [str(x).strip() for x in raw if str(x).strip()]
    if isinstance(raw, str):
        return [part.strip() for part in raw.split(",") if part.strip()]
    return []


def _normalize_field(raw: Dict[str, Any], idx: int) -> Dict[str, Any]:
    src_type = str(raw.get("source_type") or "table_col").strip()
    if src_type not in ("table_col", "doc_field", "filename_regex", "filename"):
        src_type = "table_col"
    label = str(raw.get("label") or f"Field {idx + 1}").strip()
    fid = str(raw.get("id") or f"field_{idx + 1}").strip()
    return {
        "id": fid,
        "label": label,
        "enabled": bool(raw.get("enabled", True)),
        "required": bool(raw.get("required", False)),
        "source_type": src_type,
        "keywords": _normalize_keywords(raw.get("keywords", [])),
        "pattern": str(raw.get("pattern") or "").strip(),
        "default_value": str(raw.get("default_value") or ""),
    }


def sanitize_config(raw: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    cfg = copy.deepcopy(DEFAULT_CONFIG)
    if not isinstance(raw, dict):
        return cfg

    for list_key in ("header_detect_keywords", "row_number_keywords", "stop_keywords", "exclude_prefixes"):
        if list_key in raw:
            parsed = _normalize_keywords(raw.get(list_key))
            if parsed or list_key == "exclude_prefixes":
                cfg[list_key] = parsed

    if "dedup_enabled" in raw:
        cfg["dedup_enabled"] = bool(raw.get("dedup_enabled"))
    if "dedup_field_label" in raw:
        val = str(raw.get("dedup_field_label") or "").strip()
        if val:
            cfg["dedup_field_label"] = val
    if raw.get("dedup_keep") in ("first", "last"):
        cfg["dedup_keep"] = raw.get("dedup_keep")
    if "scan_subfolders" in raw:
        cfg["scan_subfolders"] = bool(raw.get("scan_subfolders"))
    if "all_sheets" in raw:
        cfg["all_sheets"] = bool(raw.get("all_sheets"))
    if "flatten_newlines" in raw:
        cfg["flatten_newlines"] = bool(raw.get("flatten_newlines"))
    if "ignore_yellow_rows" in raw:
        cfg["ignore_yellow_rows"] = bool(raw.get("ignore_yellow_rows"))
    if "output_filename" in raw:
        out_name = str(raw.get("output_filename") or "").strip()
        if out_name:
            if not out_name.lower().endswith(".xlsx"):
                out_name += ".xlsx"
            cfg["output_filename"] = out_name

    raw_fields = raw.get("fields")
    if isinstance(raw_fields, list) and len(raw_fields) > 0:
        cfg["fields"] = [
            _normalize_field(item, idx)
            for idx, item in enumerate(raw_fields)
            if isinstance(item, dict) and str(item.get("label") or "").strip()
        ]

    cfg, _ = _migrate_v1_config(cfg, raw)
    return cfg


def _migrate_v1_config(cfg: Dict[str, Any], raw: Dict[str, Any]) -> Tuple[Dict[str, Any], bool]:
    try:
        ver = int(raw.get("config_version") or 1)
    except (TypeError, ValueError):
        ver = 1
    if ver >= 2:
        cfg["config_version"] = 2
        return cfg, False

    if cfg.get("header_detect_keywords") == ["序号", "工作编号"]:
        cfg["header_detect_keywords"] = copy.deepcopy(DEFAULT_CONFIG["header_detect_keywords"])

    cur_stops = list(cfg.get("stop_keywords") or [])
    cur_stops_l = {s.lower() for s in cur_stops}
    if "subtotal" not in cur_stops_l:
        for extra in ("Subtotal", "Grand Total", "合计", "小计"):
            if extra.lower() not in cur_stops_l:
                cur_stops.append(extra)
                cur_stops_l.add(extra.lower())
    cfg["stop_keywords"] = cur_stops

    default_by_id = {f["id"]: f for f in DEFAULT_FIELDS}
    for field in cfg.get("fields", []):
        fid = field.get("id")
        if fid == "pt_pemilik" and field.get("pattern") == r"(?:^|_)([A-Za-z0-9]+)-":
            field["pattern"] = r"(?:^PO-|^|_)([A-Za-z0-9]+)-"
        if fid in default_by_id:
            existing_kws = list(field.get("keywords") or [])
            existing_l = {k.lower() for k in existing_kws}
            for def_kw in default_by_id[fid].get("keywords") or []:
                if def_kw.lower() not in existing_l:
                    existing_kws.append(def_kw)
                    existing_l.add(def_kw.lower())
            field["keywords"] = existing_kws

    cfg["config_version"] = 2
    return cfg, True


def load_config() -> Dict[str, Any]:
    path = get_config_path()
    if path.exists():
        try:
            with path.open("r", encoding="utf-8") as fh:
                data = json.load(fh)
            cfg = sanitize_config(data)
            try:
                was_v1 = isinstance(data, dict) and int(data.get("config_version") or 1) < 2
            except (TypeError, ValueError):
                was_v1 = True
            if was_v1:
                try:
                    with path.open("w", encoding="utf-8") as wfh:
                        json.dump(cfg, wfh, ensure_ascii=False, indent=2)
                except Exception:
                    pass
            return cfg
        except Exception:
            pass
    return copy.deepcopy(DEFAULT_CONFIG)


def save_config(raw: Dict[str, Any]) -> Dict[str, Any]:
    cfg = sanitize_config(raw)
    path = get_config_path()
    with path.open("w", encoding="utf-8") as fh:
        json.dump(cfg, fh, ensure_ascii=False, indent=2)
    return cfg


def reset_config() -> Dict[str, Any]:
    cfg = copy.deepcopy(DEFAULT_CONFIG)
    path = get_config_path()
    with path.open("w", encoding="utf-8") as fh:
        json.dump(cfg, fh, ensure_ascii=False, indent=2)
    return cfg


def _format_cell_value(val: Any, flatten_newlines: bool = True) -> str:
    if val is None:
        return ""
    if isinstance(val, datetime):
        return val.strftime("%Y-%m-%d")
    if isinstance(val, date):
        return val.strftime("%Y-%m-%d")
    if isinstance(val, bool):
        return "TRUE" if val else "FALSE"
    if isinstance(val, int):
        return str(val)
    if isinstance(val, float):
        if val.is_integer():
            return str(int(val))
        return str(val)
    text = str(val)
    if flatten_newlines:
        text = re.sub(r"[\r\n]+", " ", text)
    return text.strip()


def _is_row_number(val: Any) -> bool:
    if val is None or isinstance(val, bool):
        return False
    if isinstance(val, int):
        return val > 0
    if isinstance(val, float):
        return val > 0 and val.is_integer()
    text = str(val).strip().rstrip(".")
    return text.isdigit() and int(text) > 0


_ADDENDUM_MARKERS = (
    "addendum",
    "补充协议",
    "原合同内容",
    "isi kontrak asli",
    "作如下修订",
    "合同需作如下修订",
    "penyesuaian pada kontrak",
    "变更后",
    "修改后",
    "修订后",
    "merubah klausal",
)

_DEFAULT_THEME_HEX: List[str] = [
    "FFFFFF",  # 0: lt1
    "000000",  # 1: dk1
    "EEECE1",  # 2: lt2
    "1F497D",  # 3: dk2
    "4F81BD",  # 4: accent1
    "C0504D",  # 5: accent2
    "9BBB59",  # 6: accent3
    "8064A2",  # 7: accent4
    "4BACC6",  # 8: accent5
    "F79646",  # 9: accent6
    "0000FF",  # 10: hlink
    "800080",  # 11: folHlink
]
_THEME_SLOT_ORDER = (
    "lt1",
    "dk1",
    "lt2",
    "dk2",
    "accent1",
    "accent2",
    "accent3",
    "accent4",
    "accent5",
    "accent6",
    "hlink",
    "folHlink",
)


def _parse_hex_rgb(hex_str: str) -> Optional[Tuple[int, int, int]]:
    cleaned = str(hex_str or "").strip().lstrip("#")
    if len(cleaned) == 8:
        if cleaned == "00000000":
            return None
        cleaned = cleaned[2:]
    if len(cleaned) != 6:
        return None
    try:
        return int(cleaned[0:2], 16), int(cleaned[2:4], 16), int(cleaned[4:6], 16)
    except ValueError:
        return None


def _resolve_theme_colors_from_bytes(raw_theme: Optional[Union[bytes, str]]) -> List[str]:
    colors = list(_DEFAULT_THEME_HEX)
    if not raw_theme:
        return colors
    try:
        root = ET.fromstring(raw_theme)
    except Exception:
        return colors

    slot_map: Dict[str, str] = {}
    for elem in root.iter():
        tag = elem.tag.rsplit("}", 1)[-1]
        if tag in _THEME_SLOT_ORDER:
            for child in elem:
                ctag = child.tag.rsplit("}", 1)[-1]
                val = child.attrib.get("lastClr") or child.attrib.get("val")
                if ctag in ("srgbClr", "sysClr") and val and len(val) >= 6:
                    slot_map[tag] = val[-6:].upper()
                    break

    for idx, slot_name in enumerate(_THEME_SLOT_ORDER):
        if slot_name in slot_map:
            colors[idx] = slot_map[slot_name]
    return colors


def _resolve_theme_colors(wb: Any) -> List[str]:
    return _resolve_theme_colors_from_bytes(getattr(wb, "loaded_theme", None))


def _apply_tint(rgb: Tuple[int, int, int], tint: float) -> Tuple[int, int, int]:
    if not tint:
        return rgb
    r, g, b = (c / 255.0 for c in rgb)
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    if tint < 0:
        l = l * (1.0 + tint)
    else:
        l = l * (1.0 - tint) + tint
    l = max(0.0, min(1.0, l))
    nr, ng, nb = colorsys.hls_to_rgb(h, l, s)
    return int(round(nr * 255)), int(round(ng * 255)), int(round(nb * 255))


def _get_cell_fill_rgb(cell: Any, theme_colors: List[str]) -> Optional[Tuple[int, int, int]]:
    fill = getattr(cell, "fill", None)
    if fill is None or not getattr(fill, "fill_type", None) or fill.fill_type == "none":
        return None
    color = getattr(fill, "fgColor", None) or getattr(fill, "start_color", None)
    if color is None:
        return None

    ctype = getattr(color, "type", None)
    if ctype == "rgb":
        return _parse_hex_rgb(str(getattr(color, "rgb", "") or ""))
    if ctype == "indexed":
        idx = getattr(color, "indexed", None)
        if isinstance(idx, int) and 0 <= idx < 64 and idx < len(COLOR_INDEX):
            return _parse_hex_rgb(COLOR_INDEX[idx])
        return None
    if ctype == "theme":
        t_idx = getattr(color, "theme", None)
        tint = float(getattr(color, "tint", 0.0) or 0.0)
        if isinstance(t_idx, int) and 0 <= t_idx < len(theme_colors):
            base = _parse_hex_rgb(theme_colors[t_idx])
            if base is not None:
                return _apply_tint(base, tint)
    return None


def _is_yellow_rgb(rgb: Optional[Tuple[int, int, int]]) -> bool:
    if rgb is None:
        return False
    h, s, v = colorsys.rgb_to_hsv(rgb[0] / 255.0, rgb[1] / 255.0, rgb[2] / 255.0)
    h_deg = h * 360.0
    return 38.0 <= h_deg <= 72.0 and s >= 0.18 and v >= 0.70


_MAX_SCAN_COLS = 128
_MAX_MERGE_SPAN_ROWS = 200
_MAX_MERGE_SPAN_COLS = 64
_MERGE_REF_RE = re.compile(rb'ref="([A-Za-z]{1,3}[0-9]{1,7}:[A-Za-z]{1,3}[0-9]{1,7})"')


def _extract_merge_ranges_from_xml_stream(stream: Any) -> List[Tuple[int, int, int, int]]:
    """Stream-scan a worksheet XML zip member for <mergeCells> without loading the full sheet XML."""
    chunk_size = 262144
    max_capture_bytes = 4 * 1024 * 1024
    capturing = False
    captured = bytearray()
    tail = b""

    while True:
        chunk = stream.read(chunk_size)
        if not chunk:
            break
        if not capturing:
            buf = tail + chunk
            start_idx = buf.find(b"<mergeCells")
            if start_idx == -1:
                start_idx = buf.find(b":mergeCells")
            if start_idx != -1:
                capturing = True
                segment = buf[start_idx:]
                end_idx = segment.find(b"</")
                while end_idx != -1:
                    close_end = segment.find(b">", end_idx)
                    if close_end != -1 and b"mergeCells" in segment[end_idx : close_end + 1]:
                        captured.extend(segment[: close_end + 1])
                        break
                    end_idx = segment.find(b"</", end_idx + 2)
                else:
                    captured.extend(segment)
                if len(captured) >= max_capture_bytes or (
                    b"mergeCells>" in bytes(captured[-64:]) and b"</" in bytes(captured[-64:])
                ):
                    break
            else:
                tail = buf[-64:]
        else:
            captured.extend(chunk)
            if b"mergeCells>" in chunk or len(captured) >= max_capture_bytes:
                break

    if not captured:
        return []

    merges: List[Tuple[int, int, int, int]] = []
    for m in _MERGE_REF_RE.finditer(captured):
        ref = m.group(1).decode("ascii", errors="ignore")
        try:
            min_col, min_row, max_col, max_row = range_boundaries(ref)
        except Exception:
            continue
        if min_row and min_col and max_row and max_col:
            merges.append((int(min_row), int(min_col), int(max_row), int(max_col)))
    return merges


def _read_xlsx_zip_metadata(
    file_path: Path,
) -> Tuple[Optional[bytes], Dict[str, List[Tuple[int, int, int, int]]]]:
    """Read theme XML bytes and per-sheet merged cell ranges directly from an .xlsx archive."""
    theme_bytes: Optional[bytes] = None
    merges_by_sheet: Dict[str, List[Tuple[int, int, int, int]]] = {}
    try:
        with zipfile.ZipFile(str(file_path), "r") as zf:
            names = zf.namelist()
            lower_to_name = {n.lower(): n for n in names}

            theme_entry = lower_to_name.get("xl/theme/theme1.xml")
            if theme_entry is None:
                for n in names:
                    nl = n.lower()
                    if nl.startswith("xl/theme/theme") and nl.endswith(".xml"):
                        theme_entry = n
                        break
            if theme_entry is not None:
                try:
                    theme_bytes = zf.read(theme_entry)
                except Exception:
                    theme_bytes = None

            wb_entry = lower_to_name.get("xl/workbook.xml")
            rels_entry = lower_to_name.get("xl/_rels/workbook.xml.rels")
            if not wb_entry or not rels_entry:
                return theme_bytes, merges_by_sheet

            rid_to_target: Dict[str, str] = {}
            rels_root = ET.fromstring(zf.read(rels_entry))
            for rel in rels_root.iter():
                if rel.tag.rsplit("}", 1)[-1] != "Relationship":
                    continue
                rid = rel.attrib.get("Id")
                target = rel.attrib.get("Target")
                if not rid or not target:
                    continue
                if target.startswith("/"):
                    norm_target = target.lstrip("/")
                else:
                    norm_target = posixpath.normpath(posixpath.join("xl", target))
                rid_to_target[rid] = norm_target

            wb_root = ET.fromstring(zf.read(wb_entry))
            for elem in wb_root.iter():
                if elem.tag.rsplit("}", 1)[-1] != "sheet":
                    continue
                title = elem.attrib.get("name")
                rid = None
                for k, v in elem.attrib.items():
                    if k == "id" or k.endswith("}id"):
                        rid = v
                        break
                if not title or not rid:
                    continue
                target = rid_to_target.get(rid)
                if not target:
                    continue
                actual_entry = lower_to_name.get(target.lower())
                if not actual_entry:
                    continue
                try:
                    with zf.open(actual_entry, "r") as sheet_stream:
                        merges_by_sheet[title] = _extract_merge_ranges_from_xml_stream(sheet_stream)
                except Exception:
                    merges_by_sheet[title] = []
    except Exception:
        return theme_bytes, merges_by_sheet

    return theme_bytes, merges_by_sheet


def _is_non_empty_value(val: Any) -> bool:
    if val is None:
        return False
    if isinstance(val, str):
        return bool(val.strip())
    return True


def _content_bounds(ws: Any) -> Tuple[int, int]:
    """Compute tight 1-based bounds from non-empty cells and non-empty merges without allocating cells."""
    cells_map = getattr(ws, "_cells", None) or {}
    max_row = 0
    max_col = 0
    non_empty_coords: Set[Tuple[int, int]] = set()
    for (r, c), cell in cells_map.items():
        if _is_non_empty_value(getattr(cell, "value", None)):
            non_empty_coords.add((r, c))
            if r > max_row:
                max_row = r
            if c > max_col:
                max_col = c

    merged_ranges = getattr(getattr(ws, "merged_cells", None), "ranges", ())
    for m_range in merged_ranges:
        if (m_range.min_row, m_range.min_col) not in non_empty_coords:
            continue
        eff_r = min(m_range.max_row, m_range.min_row + _MAX_MERGE_SPAN_ROWS - 1)
        eff_c = min(m_range.max_col, m_range.min_col + _MAX_MERGE_SPAN_COLS - 1, _MAX_SCAN_COLS)
        if eff_r > max_row:
            max_row = eff_r
        if eff_c > max_col:
            max_col = eff_c

    return max_row, min(max_col, _MAX_SCAN_COLS)


def _build_yellow_grid(ws: Any, theme_colors: List[str]) -> List[List[bool]]:
    max_row, max_col = _content_bounds(ws)
    if max_row == 0 or max_col == 0:
        return []

    cells_map = getattr(ws, "_cells", None) or {}
    y_grid: List[List[bool]] = [[False] * max_col for _ in range(max_row)]
    for (r, c), cell in cells_map.items():
        if 1 <= r <= max_row and 1 <= c <= max_col:
            if _is_yellow_rgb(_get_cell_fill_rgb(cell, theme_colors)):
                y_grid[r - 1][c - 1] = True

    for m_range in getattr(getattr(ws, "merged_cells", None), "ranges", ()):
        if m_range.min_row > max_row or m_range.min_col > max_col:
            continue
        if not y_grid[m_range.min_row - 1][m_range.min_col - 1]:
            continue
        r_end = min(m_range.max_row, max_row, m_range.min_row + _MAX_MERGE_SPAN_ROWS - 1)
        c_end = min(m_range.max_col, max_col, m_range.min_col + _MAX_MERGE_SPAN_COLS - 1)
        for r_idx in range(m_range.min_row - 1, r_end):
            row_y = y_grid[r_idx]
            for c_idx in range(m_range.min_col - 1, c_end):
                row_y[c_idx] = True

    return y_grid


def _is_yellow_table_row(
    yellow_row: Union[List[bool], Set[int]], checked_cols: List[int]
) -> bool:
    valid_cols: List[int] = []
    seen: Set[int] = set()
    is_set = isinstance(yellow_row, set)
    for c in checked_cols:
        if c is None or c < 0 or c in seen:
            continue
        if not is_set and c >= len(yellow_row):
            continue
        seen.add(c)
        valid_cols.append(c)
    if not valid_cols:
        return False
    if is_set:
        hits = sum(1 for c in valid_cols if c in yellow_row)
    else:
        hits = sum(1 for c in valid_cols if yellow_row[c])
    return hits >= 2 if len(valid_cols) >= 2 else hits == 1


def _build_merged_grid(ws: Any, flatten_newlines: bool) -> List[List[str]]:
    max_row, max_col = _content_bounds(ws)
    if max_row == 0 or max_col == 0:
        return []

    cells_map = getattr(ws, "_cells", None) or {}
    raw_grid: List[List[Any]] = [[None] * max_col for _ in range(max_row)]
    for (r, c), cell in cells_map.items():
        if 1 <= r <= max_row and 1 <= c <= max_col:
            raw_grid[r - 1][c - 1] = getattr(cell, "value", None)

    for m_range in getattr(getattr(ws, "merged_cells", None), "ranges", ()):
        if m_range.min_row > max_row or m_range.min_col > max_col:
            continue
        top_val = raw_grid[m_range.min_row - 1][m_range.min_col - 1]
        if not _is_non_empty_value(top_val):
            continue
        r_end = min(m_range.max_row, max_row, m_range.min_row + _MAX_MERGE_SPAN_ROWS - 1)
        c_end = min(m_range.max_col, max_col, m_range.min_col + _MAX_MERGE_SPAN_COLS - 1)
        for r_idx in range(m_range.min_row - 1, r_end):
            row_r = raw_grid[r_idx]
            for c_idx in range(m_range.min_col - 1, c_end):
                if row_r[c_idx] is None:
                    row_r[c_idx] = top_val

    return [
        [_format_cell_value(cell, flatten_newlines=flatten_newlines) for cell in row]
        for row in raw_grid
    ]


def _read_sheet_sparse(
    ws: Any,
    merges: List[Tuple[int, int, int, int]],
    flatten_newlines: bool,
    theme_colors: List[str],
    ignore_yellow: bool,
) -> Tuple[List[Tuple[int, List[str]]], Dict[int, Dict[int, Any]], Dict[int, Set[int]]]:
    """Stream a read_only worksheet in O(actual populated cells) RAM without dense 2D matrices."""
    if hasattr(ws, "reset_dimensions"):
        ws.reset_dimensions()

    merges_by_anchor: Dict[Tuple[int, int], List[Tuple[int, int, int, int]]] = {}
    for m_range in merges:
        merges_by_anchor.setdefault((m_range[0], m_range[1]), []).append(m_range)

    rows_text: Dict[int, Dict[int, str]] = {}
    rows_raw: Dict[int, Dict[int, Any]] = {}
    rows_yellow: Dict[int, Set[int]] = {}
    active_value_merges: List[Tuple[int, int, int, int, str]] = []
    active_yellow_merges: List[Tuple[int, int, int, int]] = []
    max_active_merge_row = 0

    for seq_row, row_cells in enumerate(
        ws.iter_rows(max_col=_MAX_SCAN_COLS, values_only=False), start=1
    ):
        if not row_cells:
            continue

        r_num = seq_row
        for cell in row_cells:
            cr = getattr(cell, "row", None)
            if cr is not None:
                r_num = int(cr)
                break
        r_idx = r_num - 1

        row_t: Dict[int, str] = {}
        row_r: Dict[int, Any] = {}
        row_y: Set[int] = set()

        for c_pos, cell in enumerate(row_cells):
            c_num = getattr(cell, "column", None)
            c_idx = (int(c_num) - 1) if c_num is not None else c_pos
            if c_idx < 0 or c_idx >= _MAX_SCAN_COLS:
                continue
            col_1 = c_idx + 1

            val = getattr(cell, "value", None)
            if val is not None:
                txt = _format_cell_value(val, flatten_newlines=flatten_newlines)
                if txt:
                    row_t[c_idx] = txt
                    row_r[c_idx] = val
                    if (r_num, col_1) in merges_by_anchor:
                        for min_r, min_c, max_r, max_c in merges_by_anchor[(r_num, col_1)]:
                            eff_r = min(max_r, min_r + _MAX_MERGE_SPAN_ROWS - 1)
                            eff_c = min(max_c, min_c + _MAX_MERGE_SPAN_COLS - 1, _MAX_SCAN_COLS)
                            active_value_merges.append((min_r, min_c, eff_r, eff_c, txt))
                            if eff_r > max_active_merge_row:
                                max_active_merge_row = eff_r

            if ignore_yellow and getattr(cell, "fill", None) is not None:
                if _is_yellow_rgb(_get_cell_fill_rgb(cell, theme_colors)):
                    row_y.add(c_idx)
                    if (r_num, col_1) in merges_by_anchor:
                        for min_r, min_c, max_r, max_c in merges_by_anchor[(r_num, col_1)]:
                            eff_r = min(max_r, min_r + _MAX_MERGE_SPAN_ROWS - 1)
                            eff_c = min(max_c, min_c + _MAX_MERGE_SPAN_COLS - 1, _MAX_SCAN_COLS)
                            active_yellow_merges.append((min_r, min_c, eff_r, eff_c))

        if row_t:
            rows_text[r_idx] = row_t
            rows_raw[r_idx] = row_r
        if ignore_yellow and row_y and (row_t or r_num <= max_active_merge_row):
            rows_yellow[r_idx] = row_y

    for min_r, min_c, eff_r, eff_c, txt in active_value_merges:
        for mr in range(min_r - 1, eff_r):
            target_row = rows_text.setdefault(mr, {})
            for mc in range(min_c - 1, eff_c):
                if mc not in target_row:
                    target_row[mc] = txt

    if ignore_yellow:
        for min_r, min_c, eff_r, eff_c in active_yellow_merges:
            for mr in range(min_r - 1, eff_r):
                if mr not in rows_text:
                    continue
                target_y = rows_yellow.setdefault(mr, set())
                for mc in range(min_c - 1, eff_c):
                    target_y.add(mc)
        if rows_yellow:
            for stale_r in [r for r in rows_yellow if r not in rows_text]:
                del rows_yellow[stale_r]

    populated_rows: List[Tuple[int, List[str]]] = []
    for r_idx in sorted(rows_text.keys()):
        rdict = rows_text[r_idx]
        if not rdict:
            continue
        width = max(rdict.keys()) + 1
        row_list = [""] * width
        for c_idx, txt in rdict.items():
            row_list[c_idx] = txt
        populated_rows.append((r_idx, row_list))

    return populated_rows, rows_raw, rows_yellow


def _extract_doc_field_value(
    populated_rows: List[Tuple[int, List[str]]],
    header_row_idx: int,
    keywords: List[str],
    pattern: str,
    default_value: str,
) -> str:
    if pattern:
        try:
            rx = re.compile(pattern, re.IGNORECASE)
        except re.error:
            rx = None
    else:
        rx = None

    for r_idx, row in populated_rows:
        if header_row_idx > 0 and r_idx >= header_row_idx:
            break
        # Collapse horizontal duplicate merged values while keeping block boundaries
        blocks: List[str] = []
        prev = None
        for cell in row:
            if not cell:
                prev = None
                continue
            if cell != prev:
                blocks.append(cell)
            prev = cell

        if not blocks:
            continue

        row_line = " ".join(blocks)
        matched_kw = None
        for kw in keywords:
            if kw and kw.lower() in row_line.lower():
                matched_kw = kw
                break

        if not matched_kw:
            continue

        if rx:
            m = rx.search(row_line)
            if m:
                return (m.group(1) if m.groups() else m.group(0)).strip()

        for b_idx, block in enumerate(blocks):
            if matched_kw.lower() not in block.lower():
                continue
            # Check if same block holds "Label : Value" or "Label：Value"
            if ":" in block or "：" in block:
                sep_match = re.split(r"[:：]", block, maxsplit=1)
                if len(sep_match) == 2:
                    rhs = sep_match[1].strip()
                    if rhs:
                        return rhs
            # Otherwise take the next distinct block in this row
            if b_idx + 1 < len(blocks) and blocks[b_idx + 1].strip():
                return blocks[b_idx + 1].strip()

    return default_value


def _extract_filename_value(field: Dict[str, Any], filename: str) -> str:
    if field["source_type"] == "filename":
        return filename
    pattern = field.get("pattern") or ""
    default_val = field.get("default_value") or ""
    if not pattern:
        return default_val
    try:
        m = re.search(pattern, filename, re.IGNORECASE)
        if m:
            val = m.group(1) if m.groups() else m.group(0)
            return val.upper() if val else default_val
    except re.error:
        return default_val
    return default_val


def _row_matches_keywords(row_texts: List[str], keywords: List[str]) -> bool:
    if not keywords:
        return False
    row_lower = " ".join(row_texts).lower()
    for token in keywords:
        alts = [alt.strip().lower() for alt in str(token).split("|") if alt.strip()]
        if not alts or not any(alt in row_lower for alt in alts):
            return False
    return True


def _locate_table_columns(
    row_texts: List[str],
    row_number_keywords: List[str],
    table_fields: List[Dict[str, Any]],
) -> Tuple[Optional[int], Dict[str, int]]:
    no_col: Optional[int] = None
    for kw in row_number_keywords:
        kw_l = kw.strip().lower()
        if not kw_l:
            continue
        for idx, cell in enumerate(row_texts):
            if cell and cell.lower() == kw_l:
                no_col = idx
                break
        if no_col is not None:
            break
    if no_col is None:
        for idx, cell in enumerate(row_texts):
            cell_l = cell.lower()
            if any(kw.lower() in cell_l for kw in row_number_keywords if kw):
                no_col = idx
                break

    col_map: Dict[str, int] = {}
    for field in table_fields:
        kws = [str(k).strip() for k in (field.get("keywords") or []) if str(k).strip()]
        matched_idx: Optional[int] = None
        for kw in kws:
            kw_l = kw.lower()
            for idx, cell in enumerate(row_texts):
                if cell and cell.lower() == kw_l:
                    matched_idx = idx
                    break
            if matched_idx is not None:
                break
            for idx, cell in enumerate(row_texts):
                if cell and kw_l in cell.lower():
                    matched_idx = idx
                    break
            if matched_idx is not None:
                break
        if matched_idx is not None:
            col_map[field["id"]] = matched_idx

    return no_col, col_map


def _is_header_row(
    row_texts: List[str],
    header_detect: List[str],
    row_num_kws: List[str],
    table_fields: List[Dict[str, Any]],
) -> bool:
    # Reject single-cell or full-row merged contract clauses/paragraphs (e.g. A57:I57)
    unique_non_empty = {c for c in row_texts if c}
    if len(unique_non_empty) < 2:
        return False

    no_col, col_map = _locate_table_columns(row_texts, row_num_kws, table_fields)
    if no_col is not None and _is_row_number(row_texts[no_col]):
        return False

    check_indices = set(col_map.values())
    if no_col is not None:
        check_indices.add(no_col)
    if len(check_indices) < 2:
        return False
    if any(idx < len(row_texts) and len(row_texts[idx]) > 80 for idx in check_indices):
        return False

    if _row_matches_keywords(row_texts, header_detect):
        return True
    matched_cols = set(col_map.values())
    return (no_col is not None and len(matched_cols) >= 2) or len(matched_cols) >= 3


def _parse_single_file(
    file_path: Path, cfg: Dict[str, Any]
) -> Tuple[List[Dict[str, str]], List[str], int]:
    filename = file_path.name
    fields: List[Dict[str, Any]] = cfg.get("fields", [])
    enabled_fields = [f for f in fields if f.get("enabled", True)]
    table_fields = [f for f in enabled_fields if f["source_type"] == "table_col"]
    doc_fields = [f for f in enabled_fields if f["source_type"] == "doc_field"]
    fname_fields = [f for f in enabled_fields if f["source_type"] in ("filename", "filename_regex")]

    header_detect = cfg.get("header_detect_keywords") or ["序号", "工作编号"]
    row_num_kws = cfg.get("row_number_keywords") or ["序号", "No."]
    stop_kws = cfg.get("stop_keywords") or ["大写"]
    flatten_nl = bool(cfg.get("flatten_newlines", True))
    all_sheets = bool(cfg.get("all_sheets", False))
    ignore_yellow = bool(cfg.get("ignore_yellow_rows", True))

    enabled_labels = {f["label"] for f in enabled_fields}
    dedup_label = str(cfg.get("dedup_field_label") or "").strip()
    if dedup_label and dedup_label in enabled_labels:
        key_label = dedup_label
    elif table_fields:
        key_label = table_fields[0]["label"]
    else:
        key_label = ""

    theme_bytes, merges_by_sheet = _read_xlsx_zip_metadata(file_path)
    wb = openpyxl.load_workbook(str(file_path), data_only=True, read_only=True)
    try:
        theme_colors = _resolve_theme_colors_from_bytes(theme_bytes) if ignore_yellow else []
        visible_sheets = [
            s for s in wb.worksheets if getattr(s, "sheet_state", "visible") == "visible"
        ]
        if all_sheets:
            sheets = visible_sheets or list(wb.worksheets)
        else:
            if wb.active and getattr(wb.active, "sheet_state", "visible") == "visible":
                sheets = [wb.active]
            elif visible_sheets:
                sheets = [visible_sheets[0]]
            elif wb.active:
                sheets = [wb.active]
            else:
                sheets = []
        if not sheets:
            raise ValueError("Workbook tidak memiliki worksheet yang dapat dibaca.")

        all_rows: List[Dict[str, str]] = []
        headers_found_anywhere = False
        sheets_used: List[str] = []
        yellow_skipped = 0

        for ws in sheets:
            populated_rows, rows_raw, rows_yellow = _read_sheet_sparse(
                ws,
                merges=merges_by_sheet.get(ws.title, []),
                flatten_newlines=flatten_nl,
                theme_colors=theme_colors,
                ignore_yellow=ignore_yellow,
            )
            if not populated_rows:
                continue

            in_table = False
            no_col: Optional[int] = None
            col_map: Dict[str, int] = {}
            header_row_idx = -1
            doc_cache: Dict[str, str] = {}
            fname_cache: Dict[str, str] = {
                f["id"]: _extract_filename_value(f, filename) for f in fname_fields
            }
            sheet_tables: List[Dict[str, Any]] = []
            current_table: Optional[Dict[str, Any]] = None
            pre_lines: List[str] = []

            for r_idx, row_texts in populated_rows:
                full_row_text = " ".join(c for c in row_texts if c)
                full_row_lower = full_row_text.lower()

                if _is_header_row(row_texts, header_detect, row_num_kws, table_fields):
                    cand_no_col, cand_col_map = _locate_table_columns(
                        row_texts, row_num_kws, table_fields
                    )
                    missing = [
                        f["label"]
                        for f in table_fields
                        if f.get("required") and f["id"] not in cand_col_map
                    ]
                    if missing:
                        if headers_found_anywhere:
                            continue
                        raise ValueError(
                            f"Header tabel ditemukan di sheet '{ws.title}' baris {r_idx + 1}, kolom wajib tidak cocok: {', '.join(missing)}"
                        )
                    no_col = 0 if cand_no_col is None else cand_no_col
                    col_map = cand_col_map
                    in_table = True
                    headers_found_anywhere = True
                    header_row_idx = r_idx
                    if ws.title not in sheets_used:
                        sheets_used.append(ws.title)
                    doc_cache = {
                        f["id"]: _extract_doc_field_value(
                            populated_rows,
                            header_row_idx,
                            f.get("keywords", []),
                            f.get("pattern", ""),
                            f.get("default_value", ""),
                        )
                        for f in doc_fields
                    }
                    current_table = {
                        "pre_text": " ".join(pre_lines).lower(),
                        "rows": [],
                        "all_keys": set(),
                        "yellow_skipped": 0,
                    }
                    sheet_tables.append(current_table)
                    pre_lines = []
                    continue

                if not in_table:
                    if full_row_text:
                        pre_lines.append(full_row_text)
                    continue

                if any(sk.lower() in full_row_lower for sk in stop_kws if sk):
                    in_table = False
                    continue

                if current_table is None:
                    continue

                raw_row = rows_raw.get(r_idx)
                no_raw = raw_row.get(no_col) if (raw_row is not None and no_col is not None) else None
                no_text = row_texts[no_col] if no_col is not None and no_col < len(row_texts) else ""
                if _is_row_number(no_raw) or _is_row_number(no_text):
                    item: Dict[str, str] = {}
                    for f in enabled_fields:
                        fid = f["id"]
                        label = f["label"]
                        stype = f["source_type"]
                        if stype == "table_col":
                            c_idx = col_map.get(fid)
                            val = row_texts[c_idx] if c_idx is not None and c_idx < len(row_texts) else ""
                            item[label] = val if val else f.get("default_value", "")
                        elif stype == "doc_field":
                            item[label] = doc_cache.get(fid, f.get("default_value", ""))
                        else:
                            item[label] = fname_cache.get(fid, f.get("default_value", ""))

                    k_val = (item.get(key_label) or "").strip() if key_label else ""
                    if k_val:
                        current_table["all_keys"].add(k_val)

                    if ignore_yellow:
                        y_cols = rows_yellow.get(r_idx)
                        if y_cols:
                            checked_cols = ([no_col] if no_col is not None else []) + list(col_map.values())
                            if _is_yellow_table_row(y_cols, checked_cols):
                                current_table["yellow_skipped"] += 1
                                continue

                    current_table["rows"].append(item)

            if len(sheet_tables) >= 2:
                is_addendum = any(
                    any(marker in tbl["pre_text"] for marker in _ADDENDUM_MARKERS)
                    for tbl in sheet_tables
                )
                if is_addendum:
                    selected_tables = [sheet_tables[-1]]
                else:
                    superseded_keys: set[str] = set()
                    kept_rev: List[Dict[str, Any]] = []
                    for tbl in reversed(sheet_tables):
                        filtered_rows = (
                            [
                                row
                                for row in tbl["rows"]
                                if (row.get(key_label) or "").strip() not in superseded_keys
                            ]
                            if key_label and superseded_keys
                            else list(tbl["rows"])
                        )
                        kept_rev.append(
                            {
                                "rows": filtered_rows,
                                "yellow_skipped": tbl["yellow_skipped"],
                            }
                        )
                        superseded_keys.update(tbl["all_keys"])
                    selected_tables = list(reversed(kept_rev))
            else:
                selected_tables = sheet_tables

            for tbl in selected_tables:
                all_rows.extend(tbl["rows"])
                yellow_skipped += int(tbl["yellow_skipped"])

        if not headers_found_anywhere:
            kw_disp = " / ".join(header_detect)
            raise ValueError(f"Header tabel ({kw_disp}) tidak ditemukan.")

        return all_rows, sheets_used, yellow_skipped
    finally:
        wb.close()


def _collect_xlsx_files(source_dir: Path, cfg: Dict[str, Any]) -> List[Path]:
    scan_sub = bool(cfg.get("scan_subfolders", False))
    excludes = [p.lower() for p in cfg.get("exclude_prefixes", []) if p]
    out_name_l = str(cfg.get("output_filename") or "").lower()

    iterator = source_dir.rglob("*.xlsx") if scan_sub else source_dir.glob("*.xlsx")
    files: List[Path] = []
    for p in sorted(iterator, key=lambda x: str(x).lower()):
        if not p.is_file():
            continue
        name_l = p.name.lower()
        if name_l == out_name_l:
            continue
        if any(name_l.startswith(ex) for ex in excludes):
            continue
        files.append(p)
    return files


def _dedup_rows(rows: List[Dict[str, str]], cfg: Dict[str, Any]) -> Tuple[List[Dict[str, str]], int]:
    if not cfg.get("dedup_enabled", True):
        return rows, 0
    key_label = str(cfg.get("dedup_field_label") or "").strip()
    if not key_label:
        return rows, 0
    keep = cfg.get("dedup_keep", "last")

    seen: Dict[str, int] = {}
    out: List[Optional[Dict[str, str]]] = []
    removed = 0

    for row in rows:
        k = (row.get(key_label) or "").strip()
        if not k:
            out.append(row)
            continue
        if k in seen:
            removed += 1
            if keep == "last":
                prev_pos = seen[k]
                out[prev_pos] = None
                seen[k] = len(out)
                out.append(row)
            # keep == "first": ignore subsequent duplicates
        else:
            seen[k] = len(out)
            out.append(row)

    final_rows = [r for r in out if r is not None]
    return final_rows, removed


def inspect_sample_file(sample_path: str, config: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    path = Path(sample_path)
    if not path.is_file():
        raise FileNotFoundError(f"File sampel tidak ditemukan: {sample_path}")

    cfg = sanitize_config(config) if config is not None else load_config()
    header_detect = cfg.get("header_detect_keywords") or DEFAULT_CONFIG["header_detect_keywords"]
    row_num_kws = cfg.get("row_number_keywords") or ["序号", "No."]
    table_fields = [
        f
        for f in cfg.get("fields", [])
        if f.get("enabled", True) and f.get("source_type") == "table_col"
    ]
    flatten_nl = bool(cfg.get("flatten_newlines", True))

    _, merges_by_sheet = _read_xlsx_zip_metadata(path)
    wb = openpyxl.load_workbook(str(path), data_only=True, read_only=True)
    try:
        visible_sheets = [
            s for s in wb.worksheets if getattr(s, "sheet_state", "visible") == "visible"
        ]
        if wb.active and getattr(wb.active, "sheet_state", "visible") == "visible":
            ws = wb.active
        elif visible_sheets:
            ws = visible_sheets[0]
        else:
            ws = wb.active
        if ws is None:
            raise ValueError("Workbook tidak memiliki active sheet.")
        populated_rows, _, _ = _read_sheet_sparse(
            ws,
            merges=merges_by_sheet.get(ws.title, []),
            flatten_newlines=flatten_nl,
            theme_colors=[],
            ignore_yellow=False,
        )

        detected_row: Optional[int] = None
        detected_headers: List[Dict[str, Any]] = []
        top_lines: List[str] = []

        for r_idx, row_texts in populated_rows:
            non_empty = [c for c in row_texts if c]
            if r_idx < 35 and non_empty and detected_row is None:
                top_lines.append(f"R{r_idx + 1}: " + " | ".join(non_empty[:6]))
            if _is_header_row(row_texts, header_detect, row_num_kws, table_fields):
                detected_row = r_idx + 1
                seen_cols = set()
                for c_idx, txt in enumerate(row_texts):
                    if txt and (c_idx, txt) not in seen_cols:
                        seen_cols.add((c_idx, txt))
                        detected_headers.append(
                            {
                                "col_index": c_idx + 1,
                                "col_letter": get_column_letter(c_idx + 1),
                                "text": txt,
                            }
                        )
                break

        return {
            "ok": True,
            "file_name": path.name,
            "sheet_name": ws.title,
            "sheet_names": list(wb.sheetnames),
            "header_row": detected_row,
            "detected_headers": detected_headers,
            "top_lines": top_lines[:15],
        }
    finally:
        wb.close()


def _run_extraction(
    source_dir: str,
    config: Optional[Dict[str, Any]] = None,
    log: LogCallback = None,
    progress: ProgressCallback = None,
) -> Dict[str, Any]:
    src = Path(source_dir)
    if not src.is_dir():
        raise NotADirectoryError(f"Folder sumber tidak ditemukan: {source_dir}")

    cfg = sanitize_config(config) if config is not None else load_config()
    enabled_fields = [f for f in cfg.get("fields", []) if f.get("enabled", True)]
    if not enabled_fields:
        raise ValueError("Minimal 1 kolom output harus diaktifkan.")

    columns = [f["label"] for f in enabled_fields]
    files = _collect_xlsx_files(src, cfg)
    total_files = len(files)

    if total_files == 0:
        if log:
            log("Tidak ada file .xlsx yang ditemukan di folder tersebut.")
        return {
            "columns": columns,
            "rows": [],
            "logs": [],
            "summary": {
                "total_files": 0,
                "success_files": 0,
                "warning_files": 0,
                "error_files": 0,
                "raw_items": 0,
                "final_items": 0,
                "duplicates_removed": 0,
                "yellow_skipped": 0,
            },
            "output_path": None,
        }

    all_rows: List[Dict[str, str]] = []
    file_logs: List[Dict[str, Any]] = []
    success_count = 0
    warning_count = 0
    error_count = 0
    total_yellow_skipped = 0

    for idx, fpath in enumerate(files, start=1):
        if progress:
            progress(idx, total_files)
        ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        rel_name = str(fpath.relative_to(src)) if cfg.get("scan_subfolders") else fpath.name
        try:
            items, _, file_yellow = _parse_single_file(fpath, cfg)
            total_yellow_skipped += file_yellow
            skip_note = f" ({file_yellow} baris kuning diabaikan)" if file_yellow > 0 else ""
            if len(items) == 0:
                warning_count += 1
                msg = (
                    f"Header ditemukan, seluruh baris item kuning diabaikan ({file_yellow} baris)."
                    if file_yellow > 0
                    else "Header ditemukan, tetapi tidak ada baris item yang terbaca."
                )
                file_logs.append(
                    {
                        "time": ts,
                        "file": rel_name,
                        "status": "WARNING",
                        "item_count": 0,
                        "error_message": msg,
                    }
                )
                if log:
                    log(f"[WARNING] {rel_name} -> 0 item{skip_note}")
            else:
                success_count += 1
                all_rows.extend(items)
                file_logs.append(
                    {
                        "time": ts,
                        "file": rel_name,
                        "status": "SUKSES",
                        "item_count": len(items),
                        "error_message": f"{file_yellow} baris kuning diabaikan" if file_yellow > 0 else "-",
                    }
                )
                if log:
                    log(f"[OK] {rel_name} -> {len(items)} item{skip_note}")
        except Exception as exc:
            error_count += 1
            err_text = f"{type(exc).__name__}: {exc}"
            file_logs.append(
                {
                    "time": ts,
                    "file": rel_name,
                    "status": "ERROR",
                    "item_count": 0,
                    "error_message": err_text,
                }
            )
            if log:
                log(f"[GAGAL] {rel_name} -> {err_text}")
        if idx % 10 == 0:
            gc.collect()

    gc.collect()
    raw_count = len(all_rows)
    final_rows, removed = _dedup_rows(all_rows, cfg)
    if log:
        yellow_summary = (
            f", {total_yellow_skipped} baris kuning diabaikan" if total_yellow_skipped > 0 else ""
        )
        log(
            f"Ringkasan: {total_files} file ({success_count} sukses, {warning_count} warning, {error_count} error), {len(final_rows)} baris akhir (-{removed} duplikat{yellow_summary})."
        )

    return {
        "columns": columns,
        "rows": final_rows,
        "logs": file_logs,
        "summary": {
            "total_files": total_files,
            "success_files": success_count,
            "warning_files": warning_count,
            "error_files": error_count,
            "raw_items": raw_count,
            "final_items": len(final_rows),
            "duplicates_removed": removed,
            "yellow_skipped": total_yellow_skipped,
        },
        "output_path": None,
        "_config": cfg,
    }


def preview_contract_folder(
    source_dir: str,
    config: Optional[Dict[str, Any]] = None,
    log: LogCallback = None,
    progress: ProgressCallback = None,
) -> Dict[str, Any]:
    res = _run_extraction(source_dir, config=config, log=log, progress=progress)
    res.pop("_config", None)
    return res


def _write_styled_workbook(
    output_path: Path,
    columns: List[str],
    rows: List[Dict[str, str]],
    logs: List[Dict[str, Any]],
) -> None:
    wb = openpyxl.Workbook()
    ws_data = wb.active
    ws_data.title = "Hasil_Ekstrak"

    header_fill = PatternFill(start_color="0F766E", end_color="0F766E", fill_type="solid")
    header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    body_font = Font(name="Calibri", size=10, color="0F172A")
    zebra_fill = PatternFill(start_color="F0FDFA", end_color="F0FDFA", fill_type="solid")
    thin_side = Side(style="thin", color="CBD5E1")
    border = Border(left=thin_side, right=thin_side, top=thin_side, bottom=thin_side)

    for c_idx, col_name in enumerate(columns, start=1):
        cell = ws_data.cell(1, c_idx, col_name)
        cell.fill = header_fill
        cell.font = header_font
        cell.border = border
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    ws_data.row_dimensions[1].height = 24
    ws_data.freeze_panes = "A2"

    for r_idx, row in enumerate(rows, start=2):
        is_alt = r_idx % 2 == 1
        for c_idx, col_name in enumerate(columns, start=1):
            val = row.get(col_name, "")
            cell = ws_data.cell(r_idx, c_idx, val)
            cell.font = body_font
            cell.border = border
            if is_alt:
                cell.fill = zebra_fill
            cell.alignment = Alignment(vertical="center")

    for c_idx, col_name in enumerate(columns, start=1):
        max_len = max(
            [len(str(col_name))] + [len(str(r.get(col_name, ""))) for r in rows[:500]]
        )
        ws_data.column_dimensions[get_column_letter(c_idx)].width = min(max(max_len + 4, 14), 52)

    if rows:
        ws_data.auto_filter.ref = f"A1:{get_column_letter(len(columns))}{len(rows) + 1}"

    # Sheet 2: Log_Error_Status
    ws_log = wb.create_sheet("Log_Error_Status")
    log_headers = ["Waktu", "Nama File", "Status", "Jumlah Item", "Keterangan Error"]
    for c_idx, h_name in enumerate(log_headers, start=1):
        cell = ws_log.cell(1, c_idx, h_name)
        cell.fill = header_fill
        cell.font = header_font
        cell.border = border
        cell.alignment = Alignment(horizontal="center", vertical="center")
    ws_log.row_dimensions[1].height = 24
    ws_log.freeze_panes = "A2"

    ok_fill = PatternFill(start_color="DCFCE7", end_color="DCFCE7", fill_type="solid")
    warn_fill = PatternFill(start_color="FEF9C3", end_color="FEF9C3", fill_type="solid")
    err_fill = PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid")

    for r_idx, entry in enumerate(logs, start=2):
        vals = [
            entry.get("time", ""),
            entry.get("file", ""),
            entry.get("status", ""),
            entry.get("item_count", 0),
            entry.get("error_message", "-"),
        ]
        status_str = str(entry.get("status", ""))
        for c_idx, v in enumerate(vals, start=1):
            cell = ws_log.cell(r_idx, c_idx, v)
            cell.font = body_font
            cell.border = border
            if c_idx == 3:
                if status_str == "SUKSES":
                    cell.fill = ok_fill
                elif status_str == "WARNING":
                    cell.fill = warn_fill
                else:
                    cell.fill = err_fill
                cell.alignment = Alignment(horizontal="center", vertical="center")
            elif c_idx == 4:
                cell.alignment = Alignment(horizontal="center", vertical="center")
            else:
                cell.alignment = Alignment(vertical="center")

    log_widths = [22, 46, 14, 14, 56]
    for c_idx, w in enumerate(log_widths, start=1):
        ws_log.column_dimensions[get_column_letter(c_idx)].width = w

    wb.save(str(output_path))


def export_contract_excel(
    source_dir: str,
    output_path: Optional[str] = None,
    config: Optional[Dict[str, Any]] = None,
    log: LogCallback = None,
    progress: ProgressCallback = None,
) -> Dict[str, Any]:
    res = _run_extraction(source_dir, config=config, log=log, progress=progress)
    cfg = res.pop("_config", DEFAULT_CONFIG)

    if len(res["logs"]) == 0:
        return res

    if output_path and str(output_path).strip():
        target = Path(str(output_path).strip())
    else:
        target = Path(source_dir) / cfg["output_filename"]

    if not target.name.lower().endswith(".xlsx"):
        target = target.with_suffix(".xlsx")
    target.parent.mkdir(parents=True, exist_ok=True)

    _write_styled_workbook(target, res["columns"], res["rows"], res["logs"])
    res["output_path"] = str(target)
    if log:
        log(f"File hasil disimpan ke: {target}")
    return res
