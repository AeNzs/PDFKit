"""Program 7 engine: Merge multiple folders into one destination with dynamic file-type filtering."""

from __future__ import annotations

import os
import shutil
from dataclasses import dataclass
from typing import Any, Callable, Dict, List, Optional, Tuple

_IGNORED_FILES = {"desktop.ini", "thumbs.db", ".ds_store"}


@dataclass
class MergeFileEntry:
    source_folder: str
    source_path: str
    rel_path: str
    file_name: str
    extension: str
    size_bytes: int
    dest_name: str
    dest_path: str
    status: str  # ready | auto_rename | exists_skip | exists_overwrite | same_path | done | skipped | error
    error_message: str = ""


def _clean_path(raw: Any) -> str:
    """Strip surrounding whitespace and quotes copied from Windows Explorer."""
    return str(raw or "").strip().strip('"').strip("'")


def _dedupe_dirs(source_dirs: List[str]) -> List[str]:
    seen: set[str] = set()
    cleaned: List[str] = []
    for raw in source_dirs:
        p = _clean_path(raw)
        if not p:
            continue
        norm = os.path.abspath(p).rstrip("\\/").lower()
        if norm in seen:
            continue
        seen.add(norm)
        cleaned.append(p)
    return cleaned


def list_immediate_subfolders(parent_dir: str) -> List[str]:
    """List sorted full paths of immediate subdirectories inside parent_dir."""
    cleaned = _clean_path(parent_dir)
    if not cleaned or not os.path.isdir(cleaned):
        raise ValueError("Please select a valid parent folder.")
    folders = sorted(
        (entry.path for entry in os.scandir(cleaned) if entry.is_dir()),
        key=lambda s: s.lower(),
    )
    return folders


def _collect_folder_files(
    folder: str, include_subfolders: bool
) -> List[Tuple[str, str, str, int]]:
    """Collect [(file_name, full_path, rel_path, size_bytes)] skipping system/temp files."""
    items: List[Tuple[str, str, str, int]] = []
    if include_subfolders:
        for walk_root, _dirs, files in os.walk(folder):
            rel_dir = os.path.relpath(walk_root, folder)
            if rel_dir == ".":
                rel_dir = ""
            for fname in sorted(files, key=lambda s: s.lower()):
                if fname.lower() in _IGNORED_FILES or fname.startswith("~$"):
                    continue
                full_path = os.path.join(walk_root, fname)
                rel_path = os.path.join(rel_dir, fname) if rel_dir else fname
                try:
                    size = os.path.getsize(full_path)
                except OSError:
                    size = 0
                items.append((fname, full_path, rel_path, size))
    else:
        for entry in sorted(os.scandir(folder), key=lambda e: e.name.lower()):
            if not entry.is_file():
                continue
            if entry.name.lower() in _IGNORED_FILES or entry.name.startswith("~$"):
                continue
            try:
                size = entry.stat().st_size
            except OSError:
                size = 0
            items.append((entry.name, entry.path, entry.name, size))
    return items


def scan_merge_sources(
    source_dirs: List[str], include_subfolders: bool = True
) -> Dict[str, Any]:
    """Scan all selected source folders and count files grouped by extension."""
    cleaned_dirs = _dedupe_dirs(source_dirs)
    ext_counts: Dict[str, int] = {}
    folder_stats: List[Dict[str, Any]] = []
    total_files = 0

    for folder in cleaned_dirs:
        name = os.path.basename(folder.rstrip("\\/")) or folder
        if not os.path.isdir(folder):
            folder_stats.append(
                {"path": folder, "name": name, "exists": False, "file_count": 0}
            )
            continue

        try:
            collected = _collect_folder_files(folder, include_subfolders)
        except OSError:
            folder_stats.append(
                {"path": folder, "name": name, "exists": False, "file_count": 0}
            )
            continue

        for fname, _fpath, _rel, _size in collected:
            ext = os.path.splitext(fname)[1].lower()
            ext_counts[ext] = ext_counts.get(ext, 0) + 1

        total_files += len(collected)
        folder_stats.append(
            {"path": folder, "name": name, "exists": True, "file_count": len(collected)}
        )

    extensions = [
        {"ext": ext, "count": count}
        for ext, count in sorted(ext_counts.items(), key=lambda kv: (-kv[1], kv[0]))
    ]
    return {
        "extensions": extensions,
        "folder_stats": folder_stats,
        "total_files": total_files,
    }


def _next_unique_dest_path(
    dest_dir: str, fname: str, claimed_dests: set[str]
) -> Tuple[str, str]:
    stem, ext = os.path.splitext(fname)
    n = 2
    while True:
        cand_name = f"{stem}_{n}{ext}"
        cand_path = os.path.join(dest_dir, cand_name)
        cand_key = os.path.abspath(cand_path).lower()
        if not os.path.exists(cand_path) and cand_key not in claimed_dests:
            return cand_name, cand_path
        n += 1


def preview_folder_merge(
    source_dirs: List[str],
    dest_dir: str,
    selected_extensions: List[str],
    include_subfolders: bool = True,
    action: str = "copy",
    conflict: str = "rename",
) -> List[MergeFileEntry]:
    """Preview files to copy/move from source_dirs into dest_dir filtered by selected_extensions."""
    clean_dest = _clean_path(dest_dir)
    if not clean_dest:
        raise ValueError("Please select a Destination Folder.")

    cleaned_dirs = _dedupe_dirs(source_dirs)
    if not cleaned_dirs:
        raise ValueError("Please add at least one source folder.")

    selected_set = {str(ext).strip().lower() for ext in selected_extensions}
    if not selected_set:
        return []

    conflict_mode = str(conflict or "rename").strip().lower()
    entries: List[MergeFileEntry] = []
    claimed_dests: set[str] = set()

    for folder in cleaned_dirs:
        if not os.path.isdir(folder):
            continue
        folder_label = os.path.basename(folder.rstrip("\\/")) or folder
        try:
            collected = _collect_folder_files(folder, include_subfolders)
        except OSError:
            continue

        for fname, fpath, rel_path, size_bytes in collected:
            ext = os.path.splitext(fname)[1].lower()
            if ext not in selected_set:
                continue

            dest_path = os.path.join(clean_dest, fname)
            dest_name = fname
            src_key = os.path.abspath(fpath).lower()
            dst_key = os.path.abspath(dest_path).lower()

            if src_key == dst_key:
                status = "same_path"
            elif os.path.exists(dest_path) or dst_key in claimed_dests:
                if conflict_mode == "skip":
                    status = "exists_skip"
                elif conflict_mode == "overwrite":
                    status = "exists_overwrite"
                    claimed_dests.add(dst_key)
                else:
                    dest_name, dest_path = _next_unique_dest_path(
                        clean_dest, fname, claimed_dests
                    )
                    claimed_dests.add(os.path.abspath(dest_path).lower())
                    status = "auto_rename"
            else:
                claimed_dests.add(dst_key)
                status = "ready"

            entries.append(
                MergeFileEntry(
                    source_folder=folder_label,
                    source_path=fpath,
                    rel_path=rel_path,
                    file_name=fname,
                    extension=ext,
                    size_bytes=size_bytes,
                    dest_name=dest_name,
                    dest_path=dest_path,
                    status=status,
                )
            )

    return entries


def execute_folder_merge(
    entries: List[MergeFileEntry],
    dest_dir: str,
    action: str = "copy",
    log: Callable[[str], None] = lambda _m: None,
    progress: Optional[Callable[[int, int], None]] = None,
) -> Dict[str, int]:
    """Execute copy/move merge operations into dest_dir."""
    clean_dest = _clean_path(dest_dir)
    if not clean_dest:
        raise ValueError("Please select a Destination Folder.")
    os.makedirs(clean_dest, exist_ok=True)

    act = str(action or "copy").strip().lower()
    processed = 0
    skipped = 0
    errors = 0
    total = len(entries)

    for idx, entry in enumerate(entries, start=1):
        if entry.status in ("same_path", "exists_skip", "skipped"):
            entry.status = "skipped"
            skipped += 1
            log(f"[SKIP] {entry.file_name} ({entry.source_folder})")
            if progress:
                progress(idx, total)
            continue

        if not os.path.isfile(entry.source_path):
            entry.status = "error"
            entry.error_message = "Source file not found"
            errors += 1
            log(f"[ERROR] Missing source: {entry.source_path}")
            if progress:
                progress(idx, total)
            continue

        try:
            os.makedirs(os.path.dirname(entry.dest_path) or clean_dest, exist_ok=True)
            if os.path.abspath(entry.source_path).lower() == os.path.abspath(entry.dest_path).lower():
                entry.status = "skipped"
                skipped += 1
                log(f"[SKIP] Same source and destination: {entry.file_name}")
            elif act == "move":
                if os.path.exists(entry.dest_path):
                    os.remove(entry.dest_path)
                shutil.move(entry.source_path, entry.dest_path)
                entry.status = "done"
                processed += 1
                log(f"[MOVED] {entry.source_folder}/{entry.rel_path} -> {entry.dest_name}")
            else:
                shutil.copy2(entry.source_path, entry.dest_path)
                entry.status = "done"
                processed += 1
                log(f"[COPIED] {entry.source_folder}/{entry.rel_path} -> {entry.dest_name}")
        except Exception as exc:
            entry.status = "error"
            entry.error_message = str(exc)
            errors += 1
            log(f"[ERROR] {entry.file_name}: {exc}")

        if progress:
            progress(idx, total)

    return {
        "total": total,
        "processed": processed,
        "skipped": skipped,
        "errors": errors,
    }
