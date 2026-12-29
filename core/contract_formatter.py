"""Contract & PO row cleaner/formatter (Offline VBA 拆分_BarisIni port + Gemini AI batch formatter + Excel export)."""

from __future__ import annotations

import re
import time
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Tuple

import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

from core.ai_helper import DEFAULT_AI_MODEL, format_batch_with_gemini, load_ai_settings

LogCallback = Optional[Callable[[str], None]]
ProgressCallback = Optional[Callable[[int, int], None]]

FORMATTED_SHEET_NAME = "Hasil_Rekap_Bersih"
FORMATTED_COLUMNS: List[str] = [
    "No Kerja",
    "Nama Barang Mandarin",
    "Nama English",
    "Spek Mandarin",
    "Spek English",
    "Unit Mandarin",
    "Unit English",
    "PT",
]
AI_FORMATTED_COLUMNS: List[str] = ["Kode Kategori", *FORMATTED_COLUMNS]

_STOP_BRAND_WORDS = {
    "inches",
    "cm",
    "mm",
    "kg",
    "set",
    "pcs",
    "type",
    "model",
    "material",
    "color",
    "size",
}

_NON_REAL_EN_UNITS = {"mm", "cm", "kg", "ml", "hz"}

_CN_TO_EN_UNIT: Dict[str, str] = {
    "个": "pcs",
    "只": "pcs",
    "支": "pcs",
    "条": "pcs",
    "件": "pcs",
    "把": "pcs",
    "根": "pcs",
    "颗": "pcs",
    "枚": "pcs",
    "块": "pcs",
    "片": "pcs",
    "张": "sheet",
    "套": "set",
    "组": "set",
    "具": "EA",
    "台": "unit",
    "辆": "unit",
    "架": "unit",
    "部": "unit",
    "副": "pair",
    "对": "pair",
    "双": "pair",
    "对/双": "pair",
    "双/对": "pair",
    "瓶": "bottle",
    "罐": "can",
    "桶": "drum",
    "包": "pack",
    "袋": "bag",
    "盒": "box",
    "箱": "carton",
    "卷": "roll",
    "盘": "roll",
    "米": "m",
    "平方米": "m2",
    "立方米": "m3",
    "千克": "kg",
    "公斤": "kg",
    "克": "g",
    "吨": "ton",
    "升": "L",
    "毫升": "mL",
    "项": "item",
    "批": "lot",
}

_EN_TO_CN_UNIT: Dict[str, Tuple[str, str]] = {
    "pcs": ("个", "PCS"),
    "pc": ("个", "PCS"),
    "piece": ("个", "PCS"),
    "pieces": ("个", "PCS"),
    "ea": ("个", "EA"),
    "each": ("个", "EA"),
    "set": ("套", "set"),
    "sets": ("套", "set"),
    "unit": ("台", "unit"),
    "units": ("台", "unit"),
    "pair": ("对", "pair"),
    "pairs": ("对", "pair"),
    "roll": ("卷", "roll"),
    "rolls": ("卷", "roll"),
    "bottle": ("瓶", "bottle"),
    "bottles": ("瓶", "bottle"),
    "pack": ("包", "pack"),
    "packs": ("包", "pack"),
    "bag": ("袋", "bag"),
    "bags": ("袋", "bag"),
    "box": ("盒", "box"),
    "boxes": ("盒", "box"),
    "carton": ("箱", "carton"),
    "ctn": ("箱", "carton"),
    "drum": ("桶", "drum"),
    "drums": ("桶", "drum"),
    "kg": ("千克", "kg"),
    "m": ("米", "m"),
    "meter": ("米", "m"),
    "sheet": ("张", "sheet"),
    "sheets": ("张", "sheet"),
    "ton": ("吨", "ton"),
    "tons": ("吨", "ton"),
    "l": ("升", "L"),
    "liter": ("升", "L"),
    "lot": ("批", "lot"),
}


def clean_text(s: Any) -> str:
    txt = str(s or "")
    txt = txt.replace("\r\n", " ").replace("\r", " ").replace("\n", " ")
    txt = txt.replace("\u200b", "").replace("\ufeff", "")
    return txt.strip()


def is_english_letter(ch: str) -> bool:
    if not ch:
        return False
    code = ord(ch)
    return (65 <= code <= 90) or (97 <= code <= 122)


def is_mandarin_char(ch: str) -> bool:
    if not ch:
        return False
    code = ord(ch)
    return 19968 <= code <= 40895


def has_mandarin_string(s: str) -> bool:
    return any(is_mandarin_char(ch) for ch in s)


def has_real_english_word(s: str) -> bool:
    cur_word: List[str] = []
    for ch in s + " ":
        if is_english_letter(ch):
            cur_word.append(ch)
        else:
            if len(cur_word) >= 2:
                lw = "".join(cur_word).lower()
                if lw not in _NON_REAL_EN_UNITS:
                    return True
            cur_word = []
    return False


def strip_trailing_sep(s: str) -> str:
    s = s.strip()
    while s and s[-1] in " /;；,，:：。（(":
        s = s[:-1].strip()
    return s


def strip_leading_sep(s: str) -> str:
    s = s.strip()
    while s and s[0] in " /;；,，:：。）)":
        s = s[1:].strip()
    return s


def strip_leading_punct_only(s: str) -> str:
    s = s.strip()
    while s and s[0] in " ,，;；:：。/／":
        s = s[1:].strip()
    return s


def normalize_punctuation(s: str) -> str:
    s = s.strip()
    while "  " in s:
        s = s.replace("  ", " ")
    s = s.replace("；；", "；")
    s = s.replace(";;", ";")
    s = s.replace("，，", "，")
    s = s.replace(",,", ",")
    s = s.replace("； ", "；")
    s = s.replace("; ", "; ")
    s = strip_trailing_sep(s)
    s = strip_leading_sep(s)
    return s


def _get_next_word(s: str, start_idx: int) -> str:
    out: List[str] = []
    for ch in s[start_idx:]:
        if is_english_letter(ch):
            out.append(ch)
        else:
            break
    return "".join(out)


def extract_and_remove_brand(txt: str) -> Tuple[str, str]:
    """Port of VBA ExtractAndRemoveBrand: extract brand text and strip label+value from specification."""
    if not txt:
        return "", ""

    cur = txt
    keys = ("品牌brand", "品牌 brand", "品牌", "brand", "merek")
    stop_chars = set("；;，,。／/）)】]\r\n")
    found_brand = ""

    for key in keys:
        search_from = 0
        while True:
            pos_key = cur.lower().find(key.lower(), search_from)
            if pos_key == -1:
                break

            skip_this = False
            if key.lower() in ("brand", "merek") and pos_key > 0:
                if is_english_letter(cur[pos_key - 1]):
                    skip_this = True

            if skip_this:
                search_from = pos_key + 1
                continue

            start_val = pos_key + len(key)
            while start_val < len(cur) and cur[start_val] in " ：:=-\t":
                start_val += 1

            if start_val >= len(cur):
                break

            end_pos = len(cur)
            for p in range(start_val, len(cur)):
                ch = cur[p]
                if ch in stop_chars:
                    end_pos = p
                    break
                if ch == " " and p + 1 < len(cur) and is_english_letter(cur[p + 1]):
                    next_word = _get_next_word(cur, p + 1).lower()
                    if next_word in _STOP_BRAND_WORDS:
                        end_pos = p
                        break

            if end_pos > start_val:
                sub_str = cur[start_val:end_pos].strip()
                if sub_str:
                    if not found_brand:
                        found_brand = sub_str

                    seg_start = pos_key
                    seg_end = end_pos
                    if seg_start > 0 and cur[seg_start - 1] in ("（", "("):
                        seg_start -= 1
                        if seg_end < len(cur) and cur[seg_end] in ("）", ")"):
                            seg_end += 1

                    cur = normalize_punctuation(cur[:seg_start] + " " + cur[seg_end:])
                    search_from = 0
                else:
                    search_from = start_val
            else:
                search_from = start_val

    return found_brand, cur


def _find_english_label_pos(txt: str, label_word: str) -> int:
    start = 0
    low = txt.lower()
    lbl_low = label_word.lower()
    while True:
        p = low.find(lbl_low, start)
        if p == -1:
            return -1
        after_idx = p + len(label_word)
        next_ch = txt[after_idx] if after_idx < len(txt) else ""
        prev_ch = txt[p - 1] if p > 0 else " "
        if next_ch in (":", "：", " ") and not is_english_letter(prev_ch):
            return p
        start = p + 1


def _find_first_english_word_pos(s: str) -> int:
    run_len = 0
    for i, ch in enumerate(s):
        if is_english_letter(ch):
            run_len += 1
            if run_len == 2:
                return i - 1
        else:
            run_len = 0
    return 0


def _has_colon_before_last_cn(s: str) -> bool:
    for ch in reversed(s):
        if ch in (":", "："):
            return True
        if not is_mandarin_char(ch) and ch != " ":
            return False
    return False


def split_bilingual_text(txt: str) -> Tuple[str, str]:
    """Port of VBA SplitBilingualText returning (cn_text, en_text)."""
    if not txt:
        return "", ""

    if not has_real_english_word(txt):
        return txt, ""

    sep_pos = txt.find(" / ")
    if sep_pos != -1:
        left_part = txt[:sep_pos].strip()
        right_part = txt[sep_pos + 3 :].strip()
        if (
            has_mandarin_string(left_part)
            and has_real_english_word(right_part)
            and not has_mandarin_string(right_part)
        ):
            return strip_trailing_sep(left_part), strip_leading_sep(right_part)

    pos_brand = _find_english_label_pos(txt, "Brand")
    if pos_brand > 0:
        left_part = strip_trailing_sep(txt[:pos_brand].strip())
        right_part = txt[pos_brand:].strip()
        if has_mandarin_string(left_part):
            pos_order_size = right_part.lower().find("order size")
            if pos_order_size > 0:
                pos_tail_cn = pos_order_size - 1
                while pos_tail_cn >= 0 and (
                    right_part[pos_tail_cn] == " " or is_mandarin_char(right_part[pos_tail_cn])
                ):
                    pos_tail_cn -= 1
                pos_tail_cn += 1
                cn_extra = right_part[pos_tail_cn:pos_order_size].strip()
                en_extra = right_part[pos_order_size:].strip()
                if cn_extra:
                    val_extra = ""
                    pos_colon = en_extra.find("：")
                    if pos_colon == -1:
                        pos_colon = en_extra.find(":")
                    if pos_colon != -1:
                        val_extra = en_extra[pos_colon + 1 :].strip()
                    left_part = f"{left_part}；{cn_extra}：{val_extra}"
                    right_part = f"{right_part[:pos_tail_cn].strip()} {en_extra}".strip()
            if right_part.endswith("）") and "（" not in right_part:
                right_part = right_part[:-1].strip()
            return left_part, strip_leading_sep(right_part)

    pos_en_first = -1
    has_cn = False
    has_en = False
    is_interleaved = False

    for i, ch in enumerate(txt):
        if is_english_letter(ch):
            has_en = True
            if pos_en_first == -1:
                pos_en_first = i
        elif is_mandarin_char(ch):
            has_cn = True
            if has_en:
                is_interleaved = True

    if has_cn and has_en and not is_interleaved and pos_en_first > 0:
        return (
            strip_trailing_sep(txt[:pos_en_first].strip()),
            strip_leading_sep(txt[pos_en_first:].strip()),
        )

    last_cn_pos = -1
    for i in range(len(txt) - 1, -1, -1):
        if is_mandarin_char(txt[i]):
            last_cn_pos = i
            break

    if last_cn_pos != -1 and last_cn_pos < len(txt) - 1:
        tail = txt[last_cn_pos + 1 :]
        if has_real_english_word(tail):
            first_word_pos = _find_first_english_word_pos(tail)
            cut_sep_pos = -1
            for j in range(first_word_pos):
                if tail[j] in "；;，,。":
                    cut_sep_pos = j

            if cut_sep_pos != -1:
                return (
                    strip_trailing_sep(txt[: last_cn_pos + 1] + tail[: cut_sep_pos + 1]),
                    strip_leading_sep(tail[cut_sep_pos + 1 :]),
                )

            before_last_cn = txt[: last_cn_pos + 1]
            if _has_colon_before_last_cn(before_last_cn):
                trimmed_tail = tail.strip()
                sp_pos = trimmed_tail.find(" ", 1)
                if sp_pos > 0:
                    first_token = trimmed_tail[:sp_pos]
                    if not has_real_english_word(first_token):
                        return (
                            strip_trailing_sep(f"{before_last_cn} {first_token}"),
                            strip_leading_sep(trimmed_tail[sp_pos + 1 :]),
                        )

            return strip_trailing_sep(before_last_cn), strip_leading_sep(tail)

    return txt, ""


def split_bilingual_unit(raw_unit: str) -> Tuple[str, str]:
    """Split bilingual unit string into (Unit Mandarin, Unit English)."""
    cleaned = clean_text(raw_unit)
    if not cleaned:
        return "", ""

    # Explicit slash form: "套/set", "对/双"
    if "/" in cleaned:
        parts = [p.strip() for p in cleaned.split("/") if p.strip()]
        if len(parts) == 2:
            left_has_cn = has_mandarin_string(parts[0])
            right_has_cn = has_mandarin_string(parts[1])
            if left_has_cn and not right_has_cn:
                return parts[0], parts[1]
            if right_has_cn and not left_has_cn:
                return parts[1], parts[0]

    # Combined CN + ASCII with no slash, e.g. "具EA"
    m = re.match(r"^([\u4e00-\u9fff]+)\s*([A-Za-z0-9]+)$", cleaned)
    if m:
        return m.group(1), m.group(2)

    m_rev = re.match(r"^([A-Za-z0-9]+)\s*([\u4e00-\u9fff]+)$", cleaned)
    if m_rev:
        return m_rev.group(2), m_rev.group(1)

    if cleaned in _CN_TO_EN_UNIT:
        return cleaned, _CN_TO_EN_UNIT[cleaned]

    low = cleaned.lower()
    if low in _EN_TO_CN_UNIT:
        return _EN_TO_CN_UNIT[low]

    if has_mandarin_string(cleaned):
        return cleaned, _CN_TO_EN_UNIT.get(cleaned, "")

    return "", cleaned


def _pick_first_value(row: Dict[str, Any], candidates: Tuple[str, ...]) -> str:
    lower_map = {str(k).strip().lower(): v for k, v in row.items()}
    for cand in candidates:
        c_low = cand.lower()
        if c_low in lower_map and str(lower_map[c_low] or "").strip():
            return clean_text(lower_map[c_low])
    return ""


def _extract_raw_fields(row: Dict[str, Any]) -> Dict[str, str]:
    no_kerja = _pick_first_value(
        row, ("No Kerja", "工作编号", "Kode Material", "Material Code", "Kerja No")
    )
    pt = _pick_first_value(row, ("PT Pemilik", "PT", "备注"))

    nama = _pick_first_value(
        row, ("Nama Barang", "物品名称", "品名", "Item Name", "Material Name", "名称")
    )
    if not nama:
        n_cn = _pick_first_value(row, ("Nama Barang Mandarin",))
        n_en = _pick_first_value(row, ("Nama English", "英文名称"))
        if n_cn and n_en:
            nama = f"{n_cn} / {n_en}"
        else:
            nama = n_cn or n_en

    spek = _pick_first_value(
        row, ("Spek Barang", "规格型号", "规格", "Spesifikasi", "Specification")
    )
    if not spek:
        s_cn = _pick_first_value(row, ("Spek Mandarin", "规格中文"))
        s_en = _pick_first_value(row, ("Spek English", "规格英文"))
        if s_cn and s_en:
            spek = f"{s_cn} / {s_en}"
        else:
            spek = s_cn or s_en

    unit = _pick_first_value(row, ("Satuan", "单位", "Unit", "Purchase Unit"))
    if not unit:
        u_cn = _pick_first_value(row, ("Unit Mandarin",))
        u_en = _pick_first_value(row, ("Unit English",))
        if u_cn and u_en:
            unit = f"{u_cn}/{u_en}"
        else:
            unit = u_cn or u_en

    return {
        "no_kerja": no_kerja,
        "nama": nama,
        "spek": spek,
        "unit": unit,
        "pt": pt,
    }


def format_single_row_offline(raw: Dict[str, str]) -> Dict[str, str]:
    nama_cn, nama_en = split_bilingual_text(raw.get("nama", ""))
    _brand, clean_spek = extract_and_remove_brand(raw.get("spek", ""))
    spek_cn_raw, spek_en_raw = split_bilingual_text(clean_spek)
    spek_cn = strip_leading_punct_only(spek_cn_raw)
    spek_en = strip_leading_punct_only(spek_en_raw)
    unit_cn, unit_en = split_bilingual_unit(raw.get("unit", ""))
    return {
        "No Kerja": raw.get("no_kerja", ""),
        "Nama Barang Mandarin": nama_cn,
        "Nama English": nama_en,
        "Spek Mandarin": spek_cn,
        "Spek English": spek_en,
        "Unit Mandarin": unit_cn,
        "Unit English": unit_en,
        "PT": raw.get("pt", ""),
    }


def format_contract_rows(
    rows: List[Dict[str, Any]],
    mode: str = "offline",
    api_key: Optional[str] = None,
    model: Optional[str] = None,
    batch_size: int = 45,
    custom_prompt: Optional[str] = None,
    log: LogCallback = None,
    progress: ProgressCallback = None,
) -> Dict[str, Any]:
    """Clean & split contract rows using local VBA rules (8 cols) or Gemini AI (9 cols with Kode Kategori)."""
    clean_mode = "ai" if str(mode or "").strip().lower() == "ai" else "offline"
    total = len(rows)
    if total == 0:
        return {
            "columns": list(AI_FORMATTED_COLUMNS if clean_mode == "ai" else FORMATTED_COLUMNS),
            "rows": [],
            "mode": clean_mode,
            "model": "",
        }

    raw_list = [_extract_raw_fields(r) for r in rows]

    if clean_mode == "offline":
        out_rows: List[Dict[str, str]] = []
        for idx, raw in enumerate(raw_list, start=1):
            out_rows.append(format_single_row_offline(raw))
            if progress and (idx == total or idx % 20 == 0):
                progress(idx, total)
        if log:
            log(f"[Offline Formatting] Selesai merapikan {len(out_rows)} baris menjadi 8 kolom.")
        return {
            "columns": list(FORMATTED_COLUMNS),
            "rows": out_rows,
            "mode": "offline",
            "model": "",
        }

    stored = load_ai_settings(include_secret=True)
    use_key = (api_key or "").strip() or stored["api_key"]
    use_model = (model or "").strip() or stored["model"] or DEFAULT_AI_MODEL
    use_prompt = (
        str(custom_prompt).strip()
        if custom_prompt is not None
        else str(stored.get("custom_prompt") or "").strip()
    )
    if not use_key:
        raise ValueError("Google AI Studio API Key is not configured.")

    safe_batch = max(1, min(60, int(batch_size or 45)))
    formatted_by_idx: Dict[int, Dict[str, str]] = {}

    if log:
        prompt_tag = "Custom Prompt" if use_prompt else "Default Prompt (17 Kategori)"
        log(f"[AI Formatting] Model: {use_model} | {prompt_tag} | Total {total} baris (batch {safe_batch})...")

    for start in range(0, total, safe_batch):
        if start > 0:
            time.sleep(0.8)
        end = min(total, start + safe_batch)
        batch_payload = [
            {
                "idx": i,
                "nama_barang": raw_list[i]["nama"],
                "spek_barang": raw_list[i]["spek"],
                "satuan": raw_list[i]["unit"],
            }
            for i in range(start, end)
        ]
        ai_items = format_batch_with_gemini(
            batch_payload,
            api_key=use_key,
            model=use_model,
            custom_prompt=use_prompt or None,
            log=log,
        )
        for item in ai_items:
            try:
                item_idx = int(item.get("idx"))
            except (TypeError, ValueError):
                continue
            if 0 <= item_idx < total:
                formatted_by_idx[item_idx] = {
                    "Kode Kategori": clean_text(item.get("kategori_kode", "")).upper(),
                    "No Kerja": raw_list[item_idx]["no_kerja"],
                    "Nama Barang Mandarin": clean_text(item.get("nama_cn", "")),
                    "Nama English": clean_text(item.get("nama_en", "")),
                    "Spek Mandarin": clean_text(item.get("spek_cn", "")),
                    "Spek English": clean_text(item.get("spek_en", "")),
                    "Unit Mandarin": clean_text(item.get("unit_cn", "")),
                    "Unit English": clean_text(item.get("unit_en", "")),
                    "PT": raw_list[item_idx]["pt"],
                }

        if progress:
            progress(end, total)
        if log:
            log(f"[AI Formatting] Batch {start + 1}-{end}/{total} selesai.")

    final_rows: List[Dict[str, str]] = []
    fallback_count = 0
    for idx in range(total):
        if idx in formatted_by_idx:
            final_rows.append(formatted_by_idx[idx])
        else:
            fallback_count += 1
            fb = format_single_row_offline(raw_list[idx])
            final_rows.append({"Kode Kategori": "", **fb})

    if log and fallback_count > 0:
        log(f"[AI Formatting] {fallback_count} baris dilengkapi menggunakan aturan offline.")

    return {
        "columns": list(AI_FORMATTED_COLUMNS),
        "rows": final_rows,
        "mode": "ai",
        "model": use_model,
    }


def write_formatted_contract_workbook(
    output_path: str,
    columns: List[str],
    rows: List[Dict[str, Any]],
    logs: Optional[List[Dict[str, Any]]] = None,
    formatted: bool = True,
) -> str:
    """Export rows to a styled `.xlsx` workbook (`Hasil_Rekap_Bersih` when formatted)."""
    target = Path(str(output_path).strip())
    if not target.name.lower().endswith(".xlsx"):
        target = target.with_suffix(".xlsx")
    target.parent.mkdir(parents=True, exist_ok=True)

    wb = openpyxl.Workbook()
    ws_data = wb.active
    ws_data.title = FORMATTED_SHEET_NAME if formatted else "Hasil_Ekstrak"

    header_hex = "1F4E78" if formatted else "0F766E"
    zebra_hex = "F2F6FC" if formatted else "F0FDFA"

    header_fill = PatternFill(start_color=header_hex, end_color=header_hex, fill_type="solid")
    header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    body_font = Font(name="Calibri", size=10, color="0F172A")
    zebra_fill = PatternFill(start_color=zebra_hex, end_color=zebra_hex, fill_type="solid")
    thin_side = Side(style="thin", color="CBD5E1")
    border = Border(left=thin_side, right=thin_side, top=thin_side, bottom=thin_side)

    for c_idx, col_name in enumerate(columns, start=1):
        cell = ws_data.cell(1, c_idx, col_name)
        cell.fill = header_fill
        cell.font = header_font
        cell.border = border
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    ws_data.row_dimensions[1].height = 26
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
            if col_name == "Kode Kategori":
                cell.alignment = Alignment(horizontal="center", vertical="center")
            else:
                cell.alignment = Alignment(vertical="center", wrap_text=True)

    preferred_widths = {
        "Kode Kategori": 14,
        "No Kerja": 18,
        "Nama Barang Mandarin": 26,
        "Nama English": 28,
        "Spek Mandarin": 40,
        "Spek English": 42,
        "Unit Mandarin": 14,
        "Unit English": 14,
        "PT": 16,
    }
    for c_idx, col_name in enumerate(columns, start=1):
        max_len = max(
            [len(str(col_name))] + [len(str(r.get(col_name, ""))) for r in rows[:500]]
        )
        base_w = preferred_widths.get(col_name, 16)
        width = min(max(max_len + 4, base_w), 52)
        ws_data.column_dimensions[get_column_letter(c_idx)].width = width

    if rows and columns:
        ws_data.auto_filter.ref = f"A1:{get_column_letter(len(columns))}{len(rows) + 1}"

    if logs:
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

        for c_idx, w in enumerate([22, 46, 14, 14, 56], start=1):
            ws_log.column_dimensions[get_column_letter(c_idx)].width = w

    wb.save(str(target))
    return str(target)
