"""Program 6 engine: Bulk File Renamer via pasted spreadsheet mapping with Undo support."""

from __future__ import annotations

import os
import re
import uuid
from dataclasses import dataclass
from typing import Any, Callable, Dict, List, Optional, Tuple

_INVALID_WIN_CHARS = set('<>:"/\\|?*')


@dataclass
class RenameEntry:
    row: int
    old_name: str
    new_name: str
    matched_path: str
    rel_dir: str
    target_path: str
    resolved_old_name: str
    resolved_new_name: str
    status: str  # ready | missing | same | conflict | duplicate_target | invalid | renamed | error
    error_message: str = ""


def _clean_path(raw: Any) -> str:
    """Strip surrounding whitespace and quotes copied from Windows Explorer."""
    return str(raw or "").strip().strip('"').strip("'")


def _has_invalid_filename_chars(name: str) -> bool:
    """Check whether filename is empty, reserved dot-name, or contains Windows forbidden chars."""
    cleaned = name.strip()
    if not cleaned or cleaned in (".", ".."):
        return True
    if any(ch in _INVALID_WIN_CHARS or ord(ch) < 32 for ch in cleaned):
        return True
    if cleaned.endswith((" ", ".")):
        return True
    return False


def _resolve_new_filename(old_filename: str, raw_new: str, keep_extension: bool) -> str:
    """Resolve destination filename, preserving the source extension when requested."""
    cleaned = raw_new.strip()
    if not keep_extension:
        return cleaned
    old_ext = os.path.splitext(old_filename)[1]
    if not old_ext:
        return cleaned
    if cleaned.lower().endswith(old_ext.lower()):
        return cleaned
    _, new_ext = os.path.splitext(cleaned)
    if new_ext and re.fullmatch(r"\.[A-Za-z0-9]{1,8}", new_ext):
        return cleaned
    return f"{cleaned}{old_ext}"


def _scan_files(root_dir: str, include_subfolders: bool):
    by_exact: Dict[str, List[Tuple[str, str, str]]] = {}
    by_stem: Dict[str, List[Tuple[str, str, str]]] = {}
    by_rel: Dict[str, Tuple[str, str, str]] = {}

    if include_subfolders:
        for walk_root, _dirs, files in os.walk(root_dir):
            rel_dir = os.path.relpath(walk_root, root_dir)
            if rel_dir == ".":
                rel_dir = ""
            for fname in sorted(files, key=lambda s: s.lower()):
                full_path = os.path.join(walk_root, fname)
                rel_path = os.path.join(rel_dir, fname) if rel_dir else fname
                item = (fname, full_path, rel_dir)
                by_exact.setdefault(fname.lower(), []).append(item)
                stem = os.path.splitext(fname)[0].lower()
                by_stem.setdefault(stem, []).append(item)
                by_rel[rel_path.replace("\\", "/").lower()] = item
    else:
        for entry in sorted(os.scandir(root_dir), key=lambda e: e.name.lower()):
            if not entry.is_file():
                continue
            item = (entry.name, entry.path, "")
            by_exact.setdefault(entry.name.lower(), []).append(item)
            stem = os.path.splitext(entry.name)[0].lower()
            by_stem.setdefault(stem, []).append(item)
            by_rel[entry.name.lower()] = item

    return by_exact, by_stem, by_rel


def preview_bulk_rename(
    root_dir: str,
    rows: List[Dict[str, Any]],
    include_subfolders: bool = False,
    keep_extension: bool = True,
) -> List[RenameEntry]:
    """Match rows against files in root_dir and validate destination names/conflicts."""
    clean_root = _clean_path(root_dir)
    if not clean_root or not os.path.isdir(clean_root):
        raise ValueError("Please select a valid Target Folder.")

    by_exact, by_stem, by_rel = _scan_files(clean_root, include_subfolders)
    entries: List[RenameEntry] = []

    for idx, row in enumerate(rows, start=1):
        old_raw = str(row.get("old_name") or "").strip()
        new_raw = str(row.get("new_name") or "").strip()
        if not old_raw and not new_raw:
            continue

        if not old_raw:
            entries.append(
                RenameEntry(
                    row=idx,
                    old_name="",
                    new_name=new_raw,
                    matched_path="",
                    rel_dir="",
                    target_path="",
                    resolved_old_name="",
                    resolved_new_name="",
                    status="invalid",
                    error_message="Source filename is empty",
                )
            )
            continue

        matches: List[Tuple[str, str, str]] = []
        norm_rel = old_raw.replace("\\", "/").lstrip("./").lower()
        if "/" in norm_rel:
            hit = by_rel.get(norm_rel)
            if hit:
                matches = [hit]
        else:
            matches = by_exact.get(old_raw.lower(), [])
            if not matches:
                matches = by_stem.get(old_raw.lower(), [])

        if not matches:
            entries.append(
                RenameEntry(
                    row=idx,
                    old_name=old_raw,
                    new_name=new_raw,
                    matched_path="",
                    rel_dir="",
                    target_path="",
                    resolved_old_name=old_raw,
                    resolved_new_name=new_raw,
                    status="missing",
                    error_message="File not found in folder",
                )
            )
            continue

        for actual_fname, full_path, rel_dir in matches:
            if _has_invalid_filename_chars(new_raw):
                entries.append(
                    RenameEntry(
                        row=idx,
                        old_name=old_raw,
                        new_name=new_raw,
                        matched_path=full_path,
                        rel_dir=rel_dir,
                        target_path="",
                        resolved_old_name=actual_fname,
                        resolved_new_name=new_raw,
                        status="invalid",
                        error_message="Invalid or empty target filename",
                    )
                )
                continue

            resolved_new = _resolve_new_filename(actual_fname, new_raw, keep_extension)
            if _has_invalid_filename_chars(resolved_new):
                entries.append(
                    RenameEntry(
                        row=idx,
                        old_name=old_raw,
                        new_name=new_raw,
                        matched_path=full_path,
                        rel_dir=rel_dir,
                        target_path="",
                        resolved_old_name=actual_fname,
                        resolved_new_name=resolved_new,
                        status="invalid",
                        error_message="Invalid resolved filename",
                    )
                )
                continue

            target_path = os.path.join(os.path.dirname(full_path), resolved_new)
            src_abs = os.path.abspath(full_path).lower()
            dst_abs = os.path.abspath(target_path).lower()

            if resolved_new == actual_fname:
                status = "same"
                err = ""
            elif src_abs == dst_abs:
                # Case-only rename on Windows filesystem
                status = "ready"
                err = ""
            elif os.path.exists(target_path):
                status = "conflict"
                err = "Target filename already exists"
            else:
                status = "ready"
                err = ""

            entries.append(
                RenameEntry(
                    row=idx,
                    old_name=old_raw,
                    new_name=new_raw,
                    matched_path=full_path,
                    rel_dir=rel_dir,
                    target_path=target_path,
                    resolved_old_name=actual_fname,
                    resolved_new_name=resolved_new,
                    status=status,
                    error_message=err,
                )
            )

    # Detect duplicate target filenames within the same batch
    target_counts: Dict[str, List[int]] = {}
    for pos, e in enumerate(entries):
        if e.status == "ready" and e.target_path:
            key = os.path.abspath(e.target_path).lower()
            target_counts.setdefault(key, []).append(pos)

    for positions in target_counts.values():
        if len(positions) > 1:
            for pos in positions:
                entries[pos].status = "duplicate_target"
                entries[pos].error_message = "Duplicate target filename in batch"

    return entries


def preview_bulk_rename_pattern(
    root_dir: str,
    rules: Dict[str, Any],
    include_subfolders: bool = False,
    keep_extension: bool = True,
) -> List[RenameEntry]:
    """Generate RenameEntry preview rows using pattern rules (find/replace, prefix/suffix, case, numbering)."""
    clean_root = _clean_path(root_dir)
    if not clean_root or not os.path.isdir(clean_root):
        raise ValueError("Please select a valid Target Folder.")

    find_text = str(rules.get("find_text") or "")
    replace_text = str(rules.get("replace_text") or "")
    case_sensitive = bool(rules.get("case_sensitive", False))
    prefix = str(rules.get("prefix") or "")
    suffix = str(rules.get("suffix") or "")
    case_mode = str(rules.get("case_mode") or "none").lower()
    numbering_enabled = bool(rules.get("numbering_enabled", False))
    numbering_position = str(rules.get("numbering_position") or "prefix").lower()
    numbering_start = int(rules.get("numbering_start", 1) or 1)
    numbering_pad = max(1, min(6, int(rules.get("numbering_pad", 2) or 2)))
    numbering_sep = str(rules.get("numbering_sep") if rules.get("numbering_sep") is not None else "_")
    filter_ext_raw = str(rules.get("filter_ext") or "")
    allowed_exts = {
        ext.strip().lstrip(".").lower()
        for ext in filter_ext_raw.split(",")
        if ext.strip().lstrip(".")
    }

    collected: List[Tuple[str, str, str]] = []
    if include_subfolders:
        for walk_root, _dirs, files in os.walk(clean_root):
            rel_dir = os.path.relpath(walk_root, clean_root)
            if rel_dir == ".":
                rel_dir = ""
            for fname in files:
                collected.append((fname, os.path.join(walk_root, fname), rel_dir))
    else:
        for entry in os.scandir(clean_root):
            if entry.is_file():
                collected.append((entry.name, entry.path, ""))

    collected.sort(key=lambda item: (item[2].lower(), item[0].lower()))

    entries: List[RenameEntry] = []
    counter = 0
    for actual_fname, full_path, rel_dir in collected:
        stem, ext = os.path.splitext(actual_fname)
        if allowed_exts and ext.lstrip(".").lower() not in allowed_exts:
            continue

        counter += 1
        row_idx = counter
        target_base = stem if keep_extension else actual_fname

        if find_text:
            if case_sensitive:
                target_base = target_base.replace(find_text, replace_text)
            else:
                target_base = re.sub(
                    re.escape(find_text),
                    lambda _m: replace_text,
                    target_base,
                    flags=re.IGNORECASE,
                )

        if case_mode == "upper":
            target_base = target_base.upper()
        elif case_mode == "lower":
            target_base = target_base.lower()
        elif case_mode == "title":
            target_base = target_base.title()

        if prefix or suffix:
            target_base = f"{prefix}{target_base}{suffix}"

        if numbering_enabled:
            num_str = str(numbering_start + counter - 1).zfill(numbering_pad)
            if numbering_position == "suffix":
                target_base = f"{target_base}{numbering_sep}{num_str}"
            else:
                target_base = f"{num_str}{numbering_sep}{target_base}"

        resolved_new = f"{target_base}{ext}" if keep_extension else target_base
        if _has_invalid_filename_chars(resolved_new):
            entries.append(
                RenameEntry(
                    row=row_idx,
                    old_name=actual_fname,
                    new_name=resolved_new,
                    matched_path=full_path,
                    rel_dir=rel_dir,
                    target_path="",
                    resolved_old_name=actual_fname,
                    resolved_new_name=resolved_new,
                    status="invalid",
                    error_message="Invalid or empty target filename",
                )
            )
            continue

        target_path = os.path.join(os.path.dirname(full_path), resolved_new)
        src_abs = os.path.abspath(full_path).lower()
        dst_abs = os.path.abspath(target_path).lower()

        if resolved_new == actual_fname:
            status = "same"
            err = ""
        elif src_abs == dst_abs:
            status = "ready"
            err = ""
        elif os.path.exists(target_path):
            status = "conflict"
            err = "Target filename already exists"
        else:
            status = "ready"
            err = ""

        entries.append(
            RenameEntry(
                row=row_idx,
                old_name=actual_fname,
                new_name=resolved_new,
                matched_path=full_path,
                rel_dir=rel_dir,
                target_path=target_path,
                resolved_old_name=actual_fname,
                resolved_new_name=resolved_new,
                status=status,
                error_message=err,
            )
        )

    target_counts: Dict[str, List[int]] = {}
    for pos, e in enumerate(entries):
        if e.status == "ready" and e.target_path:
            key = os.path.abspath(e.target_path).lower()
            target_counts.setdefault(key, []).append(pos)

    for positions in target_counts.values():
        if len(positions) > 1:
            for pos in positions:
                entries[pos].status = "duplicate_target"
                entries[pos].error_message = "Duplicate target filename in batch"

    return entries


def _rename_single_file(src: str, dst: str) -> None:
    """Rename src to dst safely, handling Windows case-only renames via a temp name."""
    if os.path.abspath(src).lower() == os.path.abspath(dst).lower():
        if os.path.basename(src) == os.path.basename(dst):
            return
        tmp_path = f"{src}.__tmp_rename_{uuid.uuid4().hex[:8]}"
        os.rename(src, tmp_path)
        os.rename(tmp_path, dst)
        return

    if os.path.exists(dst):
        raise FileExistsError(f"Target already exists: {os.path.basename(dst)}")
    os.rename(src, dst)


def execute_bulk_rename(
    entries: List[RenameEntry],
    log: Callable[[str], None],
    progress: Optional[Callable[[int, int], None]] = None,
) -> Dict[str, Any]:
    """Execute validated rename operations and return summary + undo history."""
    renamed = 0
    skipped = 0
    missing = 0
    conflicts = 0
    errors = 0
    total = len(entries)
    undo_records: List[Dict[str, str]] = []

    for idx, entry in enumerate(entries, start=1):
        if entry.status != "ready":
            if entry.status == "missing":
                missing += 1
                log(f"[NOT FOUND] Row {entry.row}: {entry.old_name}")
            elif entry.status in ("conflict", "duplicate_target", "invalid"):
                conflicts += 1
                log(
                    f"[CONFLICT] Row {entry.row}: {entry.resolved_old_name or entry.old_name} "
                    f"({entry.error_message or entry.status})"
                )
            else:
                skipped += 1
                log(f"[SKIP] Row {entry.row}: {entry.resolved_old_name} ({entry.status})")
            if progress:
                progress(idx, total)
            continue

        if not os.path.isfile(entry.matched_path):
            entry.status = "missing"
            entry.error_message = "Source file no longer exists"
            missing += 1
            log(f"[NOT FOUND] Row {entry.row}: {entry.matched_path}")
            if progress:
                progress(idx, total)
            continue

        try:
            _rename_single_file(entry.matched_path, entry.target_path)
            entry.status = "renamed"
            entry.error_message = ""
            renamed += 1
            undo_records.append({"from": entry.target_path, "to": entry.matched_path})
            log(
                f"[RENAMED] Row {entry.row}: {entry.resolved_old_name} -> {entry.resolved_new_name}"
            )
        except Exception as exc:
            entry.status = "error"
            entry.error_message = str(exc)
            errors += 1
            log(f"[ERROR] Row {entry.row}: {entry.resolved_old_name} ({exc})")

        if progress:
            progress(idx, total)

    return {
        "summary": {
            "total": total,
            "renamed": renamed,
            "skipped": skipped,
            "missing": missing,
            "conflicts": conflicts,
            "errors": errors,
        },
        "undo_records": undo_records,
    }


def undo_bulk_rename(
    undo_records: List[Dict[str, str]],
    log: Callable[[str], None],
    progress: Optional[Callable[[int, int], None]] = None,
) -> Dict[str, int]:
    """Revert the most recent bulk rename batch in reverse order."""
    reverted = 0
    errors = 0
    total = len(undo_records)
    for idx, rec in enumerate(reversed(undo_records), start=1):
        src = str(rec.get("from") or "")
        dst = str(rec.get("to") or "")
        if not src or not dst or not os.path.isfile(src):
            errors += 1
            log(f"[UNDO MISS] {src}")
            if progress:
                progress(idx, total)
            continue
        try:
            _rename_single_file(src, dst)
            reverted += 1
            log(f"[REVERTED] {os.path.basename(src)} -> {os.path.basename(dst)}")
        except Exception as exc:
            errors += 1
            log(f"[UNDO ERROR] {os.path.basename(src)}: {exc}")
        if progress:
            progress(idx, total)

    return {"total": total, "reverted": reverted, "errors": errors}
