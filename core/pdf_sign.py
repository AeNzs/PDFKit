"""Program 1 engine: PDF Split by Excel keyword + Automatic Image Signature."""

from __future__ import annotations

import base64
import gc
import json
import mimetypes
import os
import re
import shutil
import sys
from typing import Any, Callable, Dict, List, Optional

import pymupdf
from openpyxl import load_workbook


def _shrink_mupdf_store() -> None:
    try:
        pymupdf.TOOLS.store_shrink(100)
    except Exception:
        pass


def get_app_dir() -> str:
    """Return directory next to the frozen executable or project root."""
    if getattr(sys, "frozen", False):
        return os.path.dirname(os.path.abspath(sys.executable))
    return os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def get_resource_path(relative_path: str) -> str:
    """Resolve bundled asset path for both PyInstaller and source runs."""
    base = getattr(sys, "_MEIPASS", get_app_dir())
    for candidate in (
        os.path.join(base, relative_path),
        os.path.join(base, os.path.basename(relative_path)),
        os.path.join(get_app_dir(), relative_path),
    ):
        if os.path.exists(candidate):
            return candidate
    return os.path.join(get_app_dir(), relative_path)


def get_config_path() -> str:
    """Return writable signature_rules.json path (per-user AppData for installed apps)."""
    appdata = os.environ.get("APPDATA")
    if appdata:
        cfg_dir = os.path.join(appdata, "PDF整理工具")
        os.makedirs(cfg_dir, exist_ok=True)
        return os.path.join(cfg_dir, "signature_rules.json")
    return os.path.join(get_app_dir(), "signature_rules.json")


DEFAULT_CONFIG_PATH = get_config_path()


def get_settings_path() -> str:
    """Return writable pdf_sign_settings.json path in per-user AppData."""
    appdata = os.environ.get("APPDATA")
    if appdata:
        cfg_dir = os.path.join(appdata, "PDF整理工具")
        os.makedirs(cfg_dir, exist_ok=True)
        return os.path.join(cfg_dir, "pdf_sign_settings.json")
    return os.path.join(get_app_dir(), "pdf_sign_settings.json")


DEFAULT_SETTINGS_PATH = get_settings_path()

SIGNATURE_IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".bmp"}


def get_signatures_dir() -> str:
    """Return built-in writable signature image vault directory inside AppData."""
    appdata = os.environ.get("APPDATA")
    if appdata:
        sig_dir = os.path.join(appdata, "PDF整理工具", "signatures")
        os.makedirs(sig_dir, exist_ok=True)
        return sig_dir
    sig_dir = os.path.join(get_app_dir(), "signatures")
    os.makedirs(sig_dir, exist_ok=True)
    return sig_dir


DEFAULT_SIGNATURES_DIR = get_signatures_dir()


def _image_to_data_url(path: str) -> str:
    mime, _ = mimetypes.guess_type(path)
    if not mime or not mime.startswith("image/"):
        mime = "image/png"
    with open(path, "rb") as f:
        b64 = base64.b64encode(f.read()).decode("ascii")
    return f"data:{mime};base64,{b64}"


def list_stored_signatures(sig_dir: str = DEFAULT_SIGNATURES_DIR) -> List[Dict[str, Any]]:
    """List all signature images stored inside the app's built-in vault."""
    os.makedirs(sig_dir, exist_ok=True)
    items: List[Dict[str, Any]] = []
    for entry in sorted(os.scandir(sig_dir), key=lambda e: e.name.lower()):
        if not entry.is_file():
            continue
        ext = os.path.splitext(entry.name)[1].lower()
        if ext not in SIGNATURE_IMAGE_EXTS:
            continue
        try:
            size = entry.stat().st_size
            data_url = _image_to_data_url(entry.path)
        except OSError:
            continue
        items.append(
            {
                "name": entry.name,
                "path": entry.path,
                "size_bytes": size,
                "data_url": data_url,
            }
        )
    return items


def import_signature_files(
    file_paths: List[str], sig_dir: str = DEFAULT_SIGNATURES_DIR
) -> Dict[str, Any]:
    """Copy chosen PNG/JPG signature files into the built-in app vault."""
    os.makedirs(sig_dir, exist_ok=True)
    imported: List[str] = []
    for raw in file_paths:
        src = str(raw or "").strip().strip('"').strip("'")
        if not src or not os.path.isfile(src):
            continue
        ext = os.path.splitext(src)[1].lower()
        if ext not in SIGNATURE_IMAGE_EXTS:
            continue
        fname = os.path.basename(src)
        dest = os.path.join(sig_dir, fname)
        if os.path.abspath(src).lower() != os.path.abspath(dest).lower():
            shutil.copy2(src, dest)
        imported.append(fname)
    return {
        "imported": imported,
        "signatures": list_stored_signatures(sig_dir),
    }


def delete_stored_signature(
    image_name: str, sig_dir: str = DEFAULT_SIGNATURES_DIR
) -> List[Dict[str, Any]]:
    """Delete one stored signature image from the built-in app vault by basename."""
    clean_name = os.path.basename(str(image_name or "").strip())
    if clean_name:
        target = os.path.join(sig_dir, clean_name)
        if os.path.isfile(target):
            os.remove(target)
    return list_stored_signatures(sig_dir)


def load_pdf_sign_settings(path: str = DEFAULT_SETTINGS_PATH) -> Dict[str, Any]:
    """Load persistent Module 01 settings such as saved signature image directory."""
    defaults: Dict[str, Any] = {"signature_dir": ""}
    if os.path.exists(path):
        try:
            with open(path, "r", encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data, dict):
                defaults["signature_dir"] = str(data.get("signature_dir") or "").strip()
        except Exception:
            pass
    return defaults


def save_pdf_sign_settings(settings: Dict[str, Any], path: str = DEFAULT_SETTINGS_PATH) -> str:
    """Persist Module 01 settings to AppData JSON."""
    parent = os.path.dirname(path)
    if parent:
        os.makedirs(parent, exist_ok=True)
    current = load_pdf_sign_settings(path)
    current.update({"signature_dir": str(settings.get("signature_dir") or "").strip()})
    with open(path, "w", encoding="utf-8") as f:
        json.dump(current, f, indent=4, ensure_ascii=False)
    return path


def collect_input_pdfs(pdf_source: str) -> List[str]:
    """Resolve either a single .pdf file or all direct .pdf children inside a folder (non-recursive)."""
    cleaned = (pdf_source or "").strip()
    if not cleaned:
        return []
    if os.path.isfile(cleaned):
        return [cleaned] if cleaned.lower().endswith(".pdf") else []
    if os.path.isdir(cleaned):
        files: List[str] = []
        for entry in sorted(os.scandir(cleaned), key=lambda e: e.name.lower()):
            if (
                entry.is_file()
                and entry.name.lower().endswith(".pdf")
                and not entry.name.startswith(("~$", "."))
            ):
                files.append(entry.path)
        return files
    return []

DEFAULT_RULES: List[Dict[str, Any]] = [
    {
        "enabled": True,
        "base": "text",
        "anchor": "Prepared By",
        "image": "邓双涛.png",
        "offset_x": -5.0,
        "offset_y": 18.0,
        "width": 60.0,
        "height": 43.0,
        "page": "all",
    },
    {
        "enabled": True,
        "base": "text",
        "anchor": "Receiving olerk,",
        "image": "王新平.png",
        "offset_x": -5.0,
        "offset_y": 18.0,
        "width": 60.0,
        "height": 43.0,
        "page": "all",
    },
    {
        "enabled": True,
        "base": "text",
        "anchor": "Check By,",
        "image": "张园园.png",
        "offset_x": -5.0,
        "offset_y": 18.0,
        "width": 60.0,
        "height": 43.0,
        "page": "all",
    },
]


def safe_filename(filename: Any) -> str:
    value = str(filename).strip()
    value = re.sub(r'[\\/:*?"<>|]', "_", value)
    value = value.rstrip(" .")
    return value or "output"


def normalize_text(text: Any) -> str:
    if text is None:
        return ""
    value = str(text).lower()
    value = re.sub(r"\s+", " ", value)
    return value.strip()


def clone_default_rules() -> List[Dict[str, Any]]:
    return [dict(rule) for rule in DEFAULT_RULES]


def save_rules(rules: List[Dict[str, Any]], path: str = DEFAULT_CONFIG_PATH) -> str:
    parent = os.path.dirname(path)
    if parent:
        os.makedirs(parent, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(rules, f, indent=4, ensure_ascii=False)
    return path


def load_rules(path: str = DEFAULT_CONFIG_PATH) -> List[Dict[str, Any]]:
    candidates = [path]
    portable_seed = os.path.join(get_app_dir(), "signature_rules.json")
    if portable_seed != path:
        candidates.append(portable_seed)
    for candidate in candidates:
        if os.path.exists(candidate):
            try:
                with open(candidate, "r", encoding="utf-8") as f:
                    rules = json.load(f)
                if isinstance(rules, list):
                    return rules
            except Exception:
                pass
    return clone_default_rules()


def normalize_split_rows(rows: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Convert raw in-memory split mapping rows ({keyword, filename}) into split_pdf items."""
    data: List[Dict[str, Any]] = []
    for row in rows:
        keyword = str(row.get("keyword") or "").strip()
        raw_filename = str(row.get("filename") or "").strip()
        if not keyword or not raw_filename:
            continue
        filename = safe_filename(raw_filename)
        if filename:
            data.append({"keyword": keyword, "filename": filename, "pages": []})
    return data


def load_split_excel(excel_path: str) -> List[Dict[str, Any]]:
    """Read Column A (keyword) and Column B (output filename) from active sheet."""
    wb = load_workbook(excel_path, data_only=True, read_only=True)
    try:
        ws = wb.active
        if hasattr(ws, "reset_dimensions"):
            ws.reset_dimensions()
        data: List[Dict[str, Any]] = []
        for row in ws.iter_rows(min_row=1, max_col=2, values_only=True):
            keyword = row[0] if len(row) > 0 else None
            filename = row[1] if len(row) > 1 else None
            if keyword is None or filename is None:
                continue
            keyword_str = str(keyword).strip()
            filename_str = safe_filename(filename)
            if keyword_str:
                data.append(
                    {
                        "keyword": keyword_str,
                        "filename": filename_str,
                        "pages": [],
                    }
                )
        return data
    finally:
        wb.close()


def split_pdf(
    pdf_path: str,
    excel_path: str,
    split_dir: str,
    log: Callable[[str], None],
    progress: Callable[[int, int], None] | None = None,
    split_items: List[Dict[str, Any]] | None = None,
) -> List[str]:
    if split_items is not None:
        items = normalize_split_rows(split_items)
        if not items:
            raise ValueError("No valid data found in the split mapping table.")
    else:
        items = load_split_excel(excel_path)
        if not items:
            raise ValueError("No valid data found in Excel columns A and B.")

    os.makedirs(split_dir, exist_ok=True)
    log(f"[INFO] Split keywords loaded: {len(items)}")

    doc = pymupdf.open(pdf_path)
    try:
        total_pages = len(doc)
        for page_number in range(total_pages):
            page = doc[page_number]
            page_text = normalize_text(page.get_text("text"))
            for item in items:
                keyword = normalize_text(item["keyword"])
                if keyword in page_text:
                    item["pages"].append(page_number)
            log(f"[SCAN] Page {page_number + 1}/{total_pages}")
            if progress:
                progress(page_number + 1, total_pages)

        result: List[str] = []
        for item in items:
            if not item["pages"]:
                log(f"[NOT FOUND] {item['keyword']}")
                continue

            filename = item["filename"]
            if not filename.lower().endswith(".pdf"):
                filename += ".pdf"

            output_path = os.path.join(split_dir, filename)
            if os.path.exists(output_path):
                base, ext = os.path.splitext(output_path)
                n = 2
                while os.path.exists(f"{base}_{n}{ext}"):
                    n += 1
                output_path = f"{base}_{n}{ext}"

            new_doc = pymupdf.open()
            try:
                for page_number in item["pages"]:
                    new_doc.insert_pdf(doc, from_page=page_number, to_page=page_number)
                new_doc.save(output_path)
            finally:
                new_doc.close()

            result.append(output_path)
            log(f"[SPLIT] {os.path.basename(output_path)} ({len(item['pages'])} page(s))")

        return result
    finally:
        doc.close()
        _shrink_mupdf_store()
        gc.collect()


def page_matches(rule: Dict[str, Any], page_number: int, page_count: int) -> bool:
    value = str(rule.get("page", "all")).strip().lower()
    if value in ("", "all", "semua"):
        return True
    if value == "first":
        return page_number == 0
    if value == "last":
        return page_number == page_count - 1
    if value.isdigit():
        return page_number == int(value) - 1
    return True


def resolve_image_path(signature_dir: str, image_name: str) -> str:
    cleaned = str(image_name or "").strip().strip('"').strip("'")
    if not cleaned:
        return ""
    if os.path.isabs(cleaned) and os.path.isfile(cleaned):
        return cleaned

    in_vault = os.path.join(DEFAULT_SIGNATURES_DIR, cleaned)
    if os.path.isfile(in_vault):
        return in_vault

    if signature_dir:
        in_explicit = os.path.join(signature_dir, cleaned)
        if os.path.isfile(in_explicit):
            return in_explicit

    saved_dir = load_pdf_sign_settings().get("signature_dir", "")
    if saved_dir:
        in_saved = os.path.join(saved_dir, cleaned)
        if os.path.isfile(in_saved):
            return in_saved

    in_app = os.path.join(get_app_dir(), cleaned)
    if os.path.isfile(in_app):
        return in_app

    return in_vault


_ANCHOR_SEARCH_FLAGS = pymupdf.TEXTFLAGS_SEARCH & ~pymupdf.TEXT_DEHYPHENATE


def find_anchor_rects(page: pymupdf.Page, anchor: str) -> List[pymupdf.Rect]:
    """Locate anchor text rects safely without MuPDF TEXT_DEHYPHENATE index-shift bugs."""
    cleaned = str(anchor or "").strip()
    if not cleaned:
        return []

    rects = page.search_for(cleaned, flags=_ANCHOR_SEARCH_FLAGS)
    if rects:
        return rects

    rects = page.search_for(cleaned, flags=0)
    if rects:
        return rects

    norm_anchor = normalize_text(cleaned)
    if not norm_anchor:
        return []

    text_dict = page.get_text("dict", flags=_ANCHOR_SEARCH_FLAGS)
    for block in text_dict.get("blocks", []):
        for line in block.get("lines", []):
            spans = line.get("spans", [])
            for span in spans:
                if norm_anchor in normalize_text(span.get("text", "")):
                    bbox = span.get("bbox")
                    if bbox:
                        return [pymupdf.Rect(bbox)]
            line_text = " ".join(str(s.get("text", "")) for s in spans)
            if norm_anchor in normalize_text(line_text):
                bbox = line.get("bbox")
                if bbox:
                    return [pymupdf.Rect(bbox)]
    return []


def insert_signature_by_text(
    page: pymupdf.Page,
    rule: Dict[str, Any],
    image_path: str,
    image_bytes: Optional[bytes] = None,
) -> bool:
    anchor = str(rule.get("anchor", ""))
    if not anchor:
        return False
    rects = find_anchor_rects(page, anchor)
    if not rects:
        return False

    r = rects[0]
    x = float(rule.get("offset_x", 0))
    y = float(rule.get("offset_y", 0))
    width = float(rule.get("width", 60))
    height = float(rule.get("height", 43))

    sign_rect = pymupdf.Rect(r.x0 + x, r.y0 + y, r.x0 + x + width, r.y0 + y + height)
    if image_bytes is not None:
        page.insert_image(sign_rect, stream=image_bytes, keep_proportion=True, overlay=True)
    else:
        page.insert_image(sign_rect, filename=image_path, keep_proportion=True, overlay=True)
    return True


def insert_signature_by_coordinate(
    page: pymupdf.Page,
    rule: Dict[str, Any],
    image_path: str,
    image_bytes: Optional[bytes] = None,
) -> bool:
    x = float(rule.get("offset_x", 0))
    y = float(rule.get("offset_y", 0))
    width = float(rule.get("width", 60))
    height = float(rule.get("height", 43))

    sign_rect = pymupdf.Rect(x, y, x + width, y + height)
    if image_bytes is not None:
        page.insert_image(sign_rect, stream=image_bytes, keep_proportion=True, overlay=True)
    else:
        page.insert_image(sign_rect, filename=image_path, keep_proportion=True, overlay=True)
    return True


def sign_pdf(
    pdf_path: str,
    signed_path: str,
    rules: List[Dict[str, Any]],
    signature_dir: str = DEFAULT_SIGNATURES_DIR,
    log: Callable[[str], None] = lambda _m: None,
) -> None:
    doc = pymupdf.open(pdf_path)
    try:
        counters: List[Dict[str, Any]] = []
        image_bytes_cache: Dict[str, bytes] = {}
        for rule_index, rule in enumerate(rules):
            if not rule.get("enabled", True):
                continue
            image_name = str(rule.get("image", "")).strip()
            if not image_name:
                log(f"[SKIP] Rule {rule_index + 1}: empty signature image")
                continue
            image_path = resolve_image_path(signature_dir, image_name)
            if not os.path.exists(image_path):
                raise FileNotFoundError(f"Signature image not found:\n{image_path}")
            if image_path not in image_bytes_cache:
                with open(image_path, "rb") as img_f:
                    image_bytes_cache[image_path] = img_f.read()
            counters.append(
                {
                    "index": rule_index + 1,
                    "rule": rule,
                    "image_path": image_path,
                    "image_bytes": image_bytes_cache[image_path],
                    "count": 0,
                    "missed_pages": [],
                }
            )

        page_count = len(doc)
        for page_number, page in enumerate(doc):
            for item in counters:
                rule = item["rule"]
                if not page_matches(rule, page_number, page_count):
                    continue
                base = str(rule.get("base", "text")).lower()
                if base == "coordinate":
                    inserted = insert_signature_by_coordinate(
                        page, rule, item["image_path"], image_bytes=item["image_bytes"]
                    )
                else:
                    inserted = insert_signature_by_text(
                        page, rule, item["image_path"], image_bytes=item["image_bytes"]
                    )
                if inserted:
                    item["count"] += 1
                elif base != "coordinate":
                    item["missed_pages"].append(page_number + 1)

        doc.save(signed_path, garbage=4, deflate=True)
    finally:
        doc.close()
        _shrink_mupdf_store()
        gc.collect()

    for item in counters:
        rule = item["rule"]
        if str(rule.get("base", "text")).lower() == "coordinate":
            target = f"coordinate ({rule.get('offset_x')}, {rule.get('offset_y')})"
        else:
            target = str(rule.get("anchor", ""))
        log(f"[SIGN] {os.path.basename(signed_path)} | Rule {item['index']} | {target} | {item['count']} page(s)")
        missed = item.get("missed_pages") or []
        if missed:
            shown = ", ".join(str(p) for p in missed[:15])
            extra = f" (+{len(missed) - 15} more)" if len(missed) > 15 else ""
            log(f"[WARN] {os.path.basename(signed_path)} | Rule {item['index']} | {target} | missed page(s): {shown}{extra}")


def _unique_output_pdf_path(target_dir: str, base_filename: str, src_path: Optional[str] = None) -> str:
    """Return a non-colliding output .pdf path inside target_dir without overwriting src_path."""
    candidate = os.path.join(target_dir, base_filename)
    src_abs = os.path.abspath(src_path).lower() if src_path else ""
    if not os.path.exists(candidate) and os.path.abspath(candidate).lower() != src_abs:
        return candidate
    stem, ext = os.path.splitext(candidate)
    n = 2
    while True:
        alt = f"{stem}_{n}{ext}"
        if not os.path.exists(alt) and os.path.abspath(alt).lower() != src_abs:
            return alt
        n += 1


def run_sign_only(
    pdf_source: str,
    output_dir: str,
    signature_dir: str = DEFAULT_SIGNATURES_DIR,
    rules: List[Dict[str, Any]] | None = None,
    log: Callable[[str], None] = lambda _m: None,
    progress: Optional[Callable[[int, int], None]] = None,
) -> Dict[str, Any]:
    """Sign 1 .pdf file or all .pdf files in a folder directly into output_dir/Signed without splitting."""
    input_pdfs = collect_input_pdfs(pdf_source)
    if not input_pdfs:
        raise ValueError("No PDF files found in the selected source.")

    signed_dir = os.path.join(output_dir, "Signed")
    os.makedirs(signed_dir, exist_ok=True)

    signed_files: List[str] = []
    total = len(input_pdfs)
    log(f"[INFO] Sign-only mode: {total} PDF file(s) -> {signed_dir}")

    active_rules = rules or []
    for idx, src_pdf in enumerate(input_pdfs, start=1):
        filename = os.path.basename(src_pdf)
        dest_pdf = _unique_output_pdf_path(signed_dir, filename, src_path=src_pdf)
        sign_pdf(src_pdf, dest_pdf, active_rules, signature_dir, log)
        signed_files.append(dest_pdf)
        if progress:
            progress(idx, total)

    return {
        "split_dir": "",
        "signed_dir": signed_dir,
        "files": signed_files,
        "count": len(signed_files),
    }


def run_split_and_sign(
    pdf_path: str,
    excel_path: str = "",
    output_dir: str = "",
    signature_dir: str = "",
    rules: List[Dict[str, Any]] | None = None,
    log: Callable[[str], None] = lambda _m: None,
    progress: Callable[[int, int], None] | None = None,
    split_items: List[Dict[str, Any]] | None = None,
) -> Dict[str, Any]:
    input_pdfs = collect_input_pdfs(pdf_path)
    if not input_pdfs:
        raise ValueError("No PDF files found in the selected source.")

    split_dir = os.path.join(output_dir, "Split")
    signed_dir = os.path.join(output_dir, "Signed")

    split_files: List[str] = []
    for src_pdf in input_pdfs:
        log(f"[SOURCE] {os.path.basename(src_pdf)}")
        chunk = split_pdf(
            src_pdf,
            excel_path,
            split_dir,
            log,
            progress=progress,
            split_items=split_items,
        )
        split_files.extend(chunk)

    if not split_files:
        raise ValueError("No PDF pages matched any keyword in the mapping table.")

    active_rules = rules or []
    os.makedirs(signed_dir, exist_ok=True)
    total_files = len(split_files)
    signed_files: List[str] = []
    for idx, split_file in enumerate(split_files, start=1):
        filename = os.path.basename(split_file)
        signed_path = _unique_output_pdf_path(signed_dir, filename, src_path=split_file)
        sign_pdf(split_file, signed_path, active_rules, signature_dir, log)
        signed_files.append(signed_path)
        if progress:
            progress(idx, total_files)

    return {
        "split_dir": split_dir,
        "signed_dir": signed_dir,
        "files": signed_files,
        "count": len(signed_files),
    }


def render_pdf_preview_page(
    pdf_source: str,
    page_index: int,
    zoom: float,
    rules: List[Dict[str, Any]],
    signature_dir: str = DEFAULT_SIGNATURES_DIR,
) -> Dict[str, Any]:
    """Render one PDF page to base64 PNG plus anchor/signature placement rects for interactive preview."""
    pdfs = collect_input_pdfs(pdf_source)
    if not pdfs:
        raise ValueError("No PDF files found in the selected source.")

    target_pdf = pdfs[0]
    safe_zoom = max(0.5, min(2.5, float(zoom or 1.25)))
    doc = pymupdf.open(target_pdf)
    try:
        page_count = len(doc)
        if page_count <= 0:
            raise ValueError("Selected PDF has zero pages.")
        clamped_idx = max(0, min(page_count - 1, int(page_index)))
        page = doc[clamped_idx]
        rect = page.rect

        pix = page.get_pixmap(matrix=pymupdf.Matrix(safe_zoom, safe_zoom), alpha=False)
        png_b64 = base64.b64encode(pix.tobytes("png")).decode("ascii")

        overlays: List[Dict[str, Any]] = []
        sig_images: Dict[str, str] = {}
        mime_by_ext = {
            ".png": "image/png",
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".webp": "image/webp",
        }

        for idx, rule in enumerate(rules):
            enabled = bool(rule.get("enabled", True))
            base = str(rule.get("base", "text")).lower()
            anchor = str(rule.get("anchor", "")).strip()
            image_name = str(rule.get("image", "")).strip()
            off_x = float(rule.get("offset_x", 0))
            off_y = float(rule.get("offset_y", 0))
            width = max(8.0, float(rule.get("width", 60)))
            height = max(8.0, float(rule.get("height", 43)))
            matches_page = page_matches(rule, clamped_idx, page_count)

            anchor_rect_dict: Optional[Dict[str, float]] = None
            pdf_rect_dict: Optional[Dict[str, float]] = None
            status = "disabled"

            if enabled:
                if not matches_page:
                    status = "page_skip"
                elif base == "coordinate":
                    status = "coord"
                    pdf_rect_dict = {"x": off_x, "y": off_y, "width": width, "height": height}
                else:
                    found = find_anchor_rects(page, anchor) if anchor else []
                    if found:
                        r = found[0]
                        anchor_rect_dict = {
                            "x": float(r.x0),
                            "y": float(r.y0),
                            "width": float(r.width),
                            "height": float(r.height),
                        }
                        pdf_rect_dict = {
                            "x": float(r.x0) + off_x,
                            "y": float(r.y0) + off_y,
                            "width": width,
                            "height": height,
                        }
                        status = "matched"
                    else:
                        status = "unmatched"

            if image_name and image_name not in sig_images:
                img_path = resolve_image_path(signature_dir, image_name)
                if os.path.isfile(img_path):
                    ext = os.path.splitext(img_path)[1].lower()
                    mime = mime_by_ext.get(ext, "image/png")
                    with open(img_path, "rb") as img_f:
                        sig_b64 = base64.b64encode(img_f.read()).decode("ascii")
                    sig_images[image_name] = f"data:{mime};base64,{sig_b64}"

            overlays.append(
                {
                    "index": idx,
                    "enabled": enabled,
                    "base": base,
                    "anchor": anchor,
                    "image": image_name,
                    "offset_x": off_x,
                    "offset_y": off_y,
                    "width": width,
                    "height": height,
                    "page_matches": matches_page,
                    "status": status,
                    "anchor_rect": anchor_rect_dict,
                    "pdf_rect": pdf_rect_dict,
                }
            )

        return {
            "pdf_path": target_pdf,
            "pdf_name": os.path.basename(target_pdf),
            "page_index": clamped_idx,
            "page_count": page_count,
            "page_width_pt": float(rect.width),
            "page_height_pt": float(rect.height),
            "zoom": safe_zoom,
            "image_data_url": f"data:image/png;base64,{png_b64}",
            "overlays": overlays,
            "sig_images": sig_images,
        }
    finally:
        doc.close()
        _shrink_mupdf_store()
