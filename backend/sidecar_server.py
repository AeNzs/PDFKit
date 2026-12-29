"""Persistent NDJSON-RPC sidecar server bridging Tauri/React UI to Python core engines."""

from __future__ import annotations

import gc
import json
import os
import sys
import threading
import webbrowser
from dataclasses import asdict
from typing import Any, Dict, List

# Ensure project root is importable regardless of current working directory
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from core.ai_helper import (
    export_default_prompt_txt,
    import_custom_prompt_txt,
    load_ai_settings,
    refresh_ai_models,
    save_ai_settings,
    test_ai_connection,
)
from core.bulk_renamer import (
    RenameEntry,
    execute_bulk_rename,
    preview_bulk_rename,
    preview_bulk_rename_pattern,
    undo_bulk_rename,
)
from core.excel_to_pdf import (
    STANDARD_PAPERS,
    convert_excel_files_to_pdf,
    detect_excel_engine,
    inspect_excel_source,
    load_custom_layouts,
    render_excel_preview,
    save_custom_layouts,
)
from core.contract_extractor import (
    export_contract_excel,
    inspect_sample_file as inspect_contract_sample,
    load_config as load_contract_config,
    preview_contract_folder,
    reset_config as reset_contract_config,
    save_config as save_contract_config,
)
from core.contract_formatter import (
    format_contract_rows,
    write_formatted_contract_workbook,
)
from core.file_mover import (
    MoveEntry,
    build_move_entries_from_rows,
    execute_file_moves,
    load_move_entries,
    read_mapping_excel_rows,
    undo_file_moves,
)
from core.folder_merger import (
    MergeFileEntry,
    execute_folder_merge,
    list_immediate_subfolders,
    preview_folder_merge,
    scan_merge_sources,
)
from core.list_exporter import (
    audit_folder_completeness,
    load_audit_rules,
    preview_exports,
    save_audit_rules,
    write_audit_txt,
    write_excel_exports,
    write_exports,
)
from core.logic_mapper import (
    DEFAULT_LOGIC_CONFIG_PATH,
    LogicMatchEntry,
    build_create_from_files_preview,
    build_logic_preview,
    bulk_import_aliases_from_excel,
    clone_default_config,
    create_alias_mockup,
    execute_logic_mapping,
    load_logic_config,
    save_logic_config,
    undo_logic_mapping,
)
from core.pdf_sign import (
    DEFAULT_CONFIG_PATH,
    DEFAULT_SETTINGS_PATH,
    DEFAULT_SIGNATURES_DIR,
    clone_default_rules,
    collect_input_pdfs,
    delete_stored_signature,
    import_signature_files,
    list_stored_signatures,
    load_pdf_sign_settings,
    load_rules,
    load_split_excel,
    render_pdf_preview_page,
    run_sign_only,
    run_split_and_sign,
    save_pdf_sign_settings,
    save_rules,
)
from core.updater import (
    NoReleasePublishedError,
    download_installer,
    fetch_latest_release,
    launch_installer_for_update,
)
from core.version import APP_VERSION, GITHUB_REPO

_STDOUT_LOCK = threading.Lock()
_HEAVY_JOB_LOCK = threading.Lock()

HEAVY_METHODS = {
    "pdf.run",
    "excel_pdf.convert",
    "contract.preview",
    "contract.export",
    "contract.format_rows",
}

ASYNC_METHODS = {
    "pdf.run",
    "mover.execute",
    "mover.undo",
    "logic.execute",
    "logic.undo",
    "rename.execute",
    "rename.undo",
    "merger.execute",
    "excel_pdf.preview",
    "excel_pdf.convert",
    "contract.preview",
    "contract.export",
    "contract.format_rows",
    "contract.export_rows",
    "ai.test_connection",
    "ai.refresh_models",
    "updater.check",
    "updater.download_and_launch",
}


def emit(payload: Dict[str, Any]) -> None:
    line = json.dumps(payload, ensure_ascii=False)
    with _STDOUT_LOCK:
        sys.stdout.write(line + "\n")
        sys.stdout.flush()


def _make_logger(job_id: int, channel: str = ""):
    def _log(msg: str) -> None:
        emit({"event": "log", "data": {"jobId": job_id, "channel": channel, "line": str(msg)}})

    return _log


def _make_progress(job_id: int, channel: str = ""):
    def _progress(current: int, total: int) -> None:
        emit(
            {
                "event": "progress",
                "data": {"jobId": job_id, "channel": channel, "current": current, "total": total},
            }
        )

    return _progress


def _move_entry_from_dict(d: Dict[str, Any]) -> MoveEntry:
    return MoveEntry(
        row=int(d.get("row", 0)),
        item_name=str(d.get("item_name", "")),
        item_type=str(d.get("item_type", "file")),
        folder_name=str(d.get("folder_name", "")),
        source_path=str(d.get("source_path", "")),
        dest_folder=str(d.get("dest_folder", "")),
        exists=bool(d.get("exists", False)),
        status=str(d.get("status", "ready")),
        error_message=str(d.get("error_message", "")),
    )


def _logic_entry_from_dict(d: Dict[str, Any]) -> LogicMatchEntry:
    return LogicMatchEntry(
        folder_name=str(d.get("folder_name", "")),
        folder_path=str(d.get("folder_path", "")),
        key=str(d.get("key", "")),
        rule_name=str(d.get("rule_name", "")),
        action=str(d.get("action", "copy")),
        conflict=str(d.get("conflict", "skip")),
        source_path=str(d.get("source_path", "")),
        file_name=str(d.get("file_name", "")),
        status=str(d.get("status", "ready")),
        error_message=str(d.get("error_message", "")),
    )


def _rename_entry_from_dict(d: Dict[str, Any]) -> RenameEntry:
    return RenameEntry(
        row=int(d.get("row", 0)),
        old_name=str(d.get("old_name", "")),
        new_name=str(d.get("new_name", "")),
        matched_path=str(d.get("matched_path", "")),
        rel_dir=str(d.get("rel_dir", "")),
        target_path=str(d.get("target_path", "")),
        resolved_old_name=str(d.get("resolved_old_name", "")),
        resolved_new_name=str(d.get("resolved_new_name", "")),
        status=str(d.get("status", "ready")),
        error_message=str(d.get("error_message", "")),
        item_type=str(d.get("item_type", "file")),
    )


def _merge_entry_from_dict(d: Dict[str, Any]) -> MergeFileEntry:
    return MergeFileEntry(
        source_folder=str(d.get("source_folder", "")),
        source_path=str(d.get("source_path", "")),
        rel_path=str(d.get("rel_path", "")),
        file_name=str(d.get("file_name", "")),
        extension=str(d.get("extension", "")),
        size_bytes=int(d.get("size_bytes", 0)),
        dest_name=str(d.get("dest_name", "")),
        dest_path=str(d.get("dest_path", "")),
        status=str(d.get("status", "ready")),
        error_message=str(d.get("error_message", "")),
    )


def handle_request(req_id: int, method: str, params: Dict[str, Any]) -> Any:
    if method == "app.info":
        return {
            "version": APP_VERSION,
            "repo": GITHUB_REPO,
            "signature_config_path": DEFAULT_CONFIG_PATH,
            "signature_settings_path": DEFAULT_SETTINGS_PATH,
            "logic_config_path": DEFAULT_LOGIC_CONFIG_PATH,
        }

    if method == "fs.open_path":
        target = str(params.get("path", "")).strip()
        if not target:
            raise ValueError("Empty path.")
        if target.startswith(("http://", "https://")):
            webbrowser.open(target)
            return {"opened": target}
        if not os.path.exists(target):
            raise FileNotFoundError(f"Path not found: {target}")
        os.startfile(target)  # type: ignore[attr-defined]
        return {"opened": target}

    if method == "fs.is_dir":
        target = str(params.get("path", "")).strip()
        return {
            "exists": bool(target and os.path.exists(target)),
            "is_dir": bool(target and os.path.isdir(target)),
            "is_file": bool(target and os.path.isfile(target)),
        }

    if method == "fs.list_subfolders":
        parent_dir = str(params.get("parent_dir") or "").strip()
        return {"folders": list_immediate_subfolders(parent_dir)}

    # Module 01: PDF Split & Sign
    if method == "pdf.load_state":
        return {
            "rules": load_rules(),
            "settings": load_pdf_sign_settings(),
            "signatures": list_stored_signatures(),
            "signatures_dir": DEFAULT_SIGNATURES_DIR,
            "config_path": DEFAULT_CONFIG_PATH,
            "settings_path": DEFAULT_SETTINGS_PATH,
        }

    if method == "pdf.import_signatures":
        paths = [str(p) for p in (params.get("paths") or [])]
        return import_signature_files(paths)

    if method == "pdf.delete_signature":
        name = str(params.get("name") or "")
        return {"signatures": delete_stored_signature(name)}

    if method == "pdf.save_rules":
        rules = params.get("rules") or []
        target_path = str(params.get("path") or DEFAULT_CONFIG_PATH)
        saved_path = save_rules(rules, target_path)
        if "signature_dir" in params:
            save_pdf_sign_settings({"signature_dir": params.get("signature_dir", "")})
        return {"path": saved_path}

    if method == "pdf.load_rules_file":
        path = str(params.get("path") or "")
        if not path or not os.path.isfile(path):
            raise FileNotFoundError("Rules JSON file not found.")
        return {"rules": load_rules(path), "path": path}

    if method == "pdf.reset_rules":
        return {"rules": clone_default_rules()}

    if method == "pdf.inspect_source":
        src = str(params.get("pdf_source") or "").strip()
        pdfs = collect_input_pdfs(src)
        return {
            "is_dir": bool(src and os.path.isdir(src)),
            "is_file": bool(src and os.path.isfile(src)),
            "count": len(pdfs),
            "files": pdfs,
        }

    if method == "pdf.preview_page":
        return render_pdf_preview_page(
            pdf_source=str(params.get("pdf_source") or ""),
            page_index=int(params.get("page_index", 0)),
            zoom=float(params.get("zoom", 1.25)),
            rules=list(params.get("rules") or []),
            signature_dir=str(params.get("signature_dir") or DEFAULT_SIGNATURES_DIR),
        )

    if method == "pdf.parse_excel":
        excel_path = str(params.get("excel_path") or "").strip()
        if not excel_path or not os.path.isfile(excel_path):
            raise FileNotFoundError("Selected Excel file not found.")
        items = load_split_excel(excel_path)
        return {
            "rows": [
                {"keyword": item["keyword"], "filename": item["filename"]}
                for item in items
            ]
        }

    if method == "pdf.run":
        pdf_source = str(params.get("pdf_source") or "").strip()
        excel_path = str(params.get("excel_path") or "").strip()
        split_rows = params.get("split_rows")
        has_table_rows = isinstance(split_rows, list) and any(
            str(r.get("keyword") or "").strip() and str(r.get("filename") or "").strip()
            for r in split_rows
            if isinstance(r, dict)
        )
        output_dir = str(params.get("output_dir") or "").strip()
        signature_dir = str(params.get("signature_dir") or "").strip() or DEFAULT_SIGNATURES_DIR
        sign_only = bool(params.get("sign_only", False))
        rules = [dict(r) for r in (params.get("rules") or []) if r.get("enabled", True)]

        if not collect_input_pdfs(pdf_source):
            raise ValueError("No .pdf files found in the selected source.")
        if not sign_only and not has_table_rows and (not excel_path or not os.path.isfile(excel_path)):
            raise ValueError("Please fill in the Split Mapping table (Keyword & Filename).")
        if not output_dir:
            raise ValueError("Please select an output folder.")
        if not rules:
            raise ValueError("No active signature rules are enabled.")

        os.makedirs(DEFAULT_SIGNATURES_DIR, exist_ok=True)
        log_fn = _make_logger(req_id, "pdf_sign")
        prog_fn = _make_progress(req_id, "pdf_sign")

        if sign_only:
            return run_sign_only(
                pdf_source=pdf_source,
                output_dir=output_dir,
                signature_dir=signature_dir,
                rules=rules,
                log=log_fn,
                progress=prog_fn,
            )
        return run_split_and_sign(
            pdf_path=pdf_source,
            excel_path=excel_path,
            output_dir=output_dir,
            signature_dir=signature_dir,
            rules=rules,
            log=log_fn,
            progress=prog_fn,
            split_items=split_rows if has_table_rows else None,
        )

    # Module 02: File & Folder Mover
    if method == "mover.import_excel":
        excel_path = str(params.get("excel_path") or "").strip()
        if not excel_path or not os.path.isfile(excel_path):
            raise FileNotFoundError("Selected Excel file not found.")
        return {"rows": read_mapping_excel_rows(excel_path)}

    if method == "mover.preview":
        root_dir = str(params.get("root_dir") or "").strip()
        if params.get("rows") is not None:
            entries = build_move_entries_from_rows(root_dir, list(params.get("rows") or []))
            return {"entries": [asdict(e) for e in entries]}
        mapping_path = str(params.get("mapping_path") or "").strip()
        if not root_dir or not os.path.isdir(root_dir):
            raise ValueError("Please select a valid Root Folder.")
        if not mapping_path or not os.path.isfile(mapping_path):
            raise ValueError("Please select a valid mapping Excel file.")
        entries = load_move_entries(root_dir, mapping_path)
        return {"entries": [asdict(e) for e in entries]}

    if method == "mover.execute":
        raw_entries: List[Dict[str, Any]] = list(params.get("entries") or [])
        if not raw_entries:
            root_dir = str(params.get("root_dir") or "").strip()
            if params.get("rows") is not None:
                entries = build_move_entries_from_rows(root_dir, list(params.get("rows") or []))
            else:
                mapping_path = str(params.get("mapping_path") or "").strip()
                entries = load_move_entries(root_dir, mapping_path)
        else:
            entries = [_move_entry_from_dict(d) for d in raw_entries]

        summary = execute_file_moves(
            entries,
            log=_make_logger(req_id, "file_mover"),
            progress=_make_progress(req_id, "file_mover"),
        )
        undo_records = summary.pop("undo_records", [])
        return {
            "summary": summary,
            "undo_records": undo_records,
            "entries": [asdict(e) for e in entries],
        }

    if method == "mover.undo":
        undo_records = list(params.get("undo_records") or [])
        summary = undo_file_moves(
            undo_records,
            log=_make_logger(req_id, "file_mover"),
            progress=_make_progress(req_id, "file_mover"),
        )
        return {"summary": summary}

    # Module 03: List Exporter
    if method == "export.preview":
        target_dir = str(params.get("target_dir") or "").strip()
        if not target_dir or not os.path.isdir(target_dir):
            raise ValueError("Please select a valid Target Folder.")
        outputs = preview_exports(
            target_dir,
            include_folders=bool(params.get("include_folders", True)),
            include_files=bool(params.get("include_files", True)),
            include_folder_files=bool(params.get("include_folder_files", True)),
        )
        return {"outputs": outputs}

    if method == "export.write":
        target_dir = str(params.get("target_dir") or "").strip()
        if not target_dir or not os.path.isdir(target_dir):
            raise ValueError("Please select a valid Target Folder.")
        inc_folders = bool(params.get("include_folders", True))
        inc_files = bool(params.get("include_files", True))
        inc_folder_files = bool(params.get("include_folder_files", True))
        outputs = preview_exports(target_dir, inc_folders, inc_files, inc_folder_files)
        written = write_exports(target_dir, inc_folders, inc_files, inc_folder_files)
        return {"written": written, "outputs": outputs}

    if method == "export.load_audit_rules":
        return {"rules": load_audit_rules()}

    if method == "export.save_audit_rules":
        raw_rules = list(params.get("rules") or [])
        return {"rules": save_audit_rules(raw_rules)}

    if method == "export.audit":
        target_dir = str(params.get("target_dir") or "").strip()
        if not target_dir or not os.path.isdir(target_dir):
            raise ValueError("Please select a valid Target Folder.")
        req_docs = list(params.get("required_docs") or [])
        include_subfolders = bool(params.get("include_subfolders", False))
        return audit_folder_completeness(
            target_dir,
            required_docs=req_docs,
            include_subfolders=include_subfolders,
        )

    if method == "export.write_audit_txt":
        target_dir = str(params.get("target_dir") or "").strip()
        if not target_dir or not os.path.isdir(target_dir):
            raise ValueError("Please select a valid Target Folder.")
        audit_result = params.get("audit_result")
        if not isinstance(audit_result, dict):
            req_docs = list(params.get("required_docs") or [])
            include_subfolders = bool(params.get("include_subfolders", False))
            audit_result = audit_folder_completeness(target_dir, req_docs, include_subfolders)
        saved_path = write_audit_txt(target_dir, audit_result)
        return {"path": saved_path, "written": [saved_path]}

    if method == "export.write_excel":
        target_dir = str(params.get("target_dir") or "").strip()
        if not target_dir or not os.path.isdir(target_dir):
            raise ValueError("Please select a valid Target Folder.")
        inc_folders = bool(params.get("include_folders", True))
        inc_files = bool(params.get("include_files", True))
        inc_folder_files = bool(params.get("include_folder_files", True))
        audit_result = params.get("audit_result")
        output_path = params.get("output_path")
        saved_path = write_excel_exports(
            target_dir,
            include_folders=inc_folders,
            include_files=inc_files,
            include_folder_files=inc_folder_files,
            audit_result=audit_result if isinstance(audit_result, dict) else None,
            output_path=str(output_path) if output_path else None,
        )
        return {"path": saved_path, "written": [saved_path]}

    # Module 04: Mapping by Logic
    if method == "logic.load_config":
        path = str(params.get("path") or DEFAULT_LOGIC_CONFIG_PATH)
        return {"config": load_logic_config(path), "path": path}

    if method == "logic.save_config":
        cfg = dict(params.get("config") or {})
        path = str(params.get("path") or DEFAULT_LOGIC_CONFIG_PATH)
        saved = save_logic_config(cfg, path)
        return {"path": saved, "config": load_logic_config(saved)}

    if method == "logic.reset_config":
        return {"config": clone_default_config()}

    if method == "logic.bulk_import_aliases":
        excel_path = str(params.get("excel_path") or "").strip()
        if not excel_path or not os.path.isfile(excel_path):
            raise FileNotFoundError("Selected Excel file not found.")
        existing = list(params.get("existing_aliases") or [])
        merged, stats = bulk_import_aliases_from_excel(excel_path, existing)
        return {"aliases": merged, "stats": stats}

    if method == "logic.create_alias_mockup":
        output_path = str(params.get("output_path") or "").strip()
        if not output_path:
            raise ValueError("Output path is required.")
        if not output_path.lower().endswith(".xlsx"):
            output_path += ".xlsx"
        created = create_alias_mockup(output_path)
        return {"path": created}

    if method == "logic.preview":
        target_root = str(params.get("target_root") or "").strip()
        cfg = dict(params.get("config") or {})
        work_mode = str(cfg.get("work_mode") or "create_from_files")
        if work_mode == "create_from_files":
            entries = build_create_from_files_preview(
                target_root=target_root,
                month_label=str(cfg.get("month_label") or ""),
                folder_template=str(cfg.get("folder_template") or ""),
                file_fallback_regex=str(cfg.get("file_fallback_regex") or ""),
                ignore_keys_str=str(cfg.get("ignore_keys") or ""),
                aliases=list(cfg.get("aliases") or []),
                rules=list(cfg.get("rules") or []),
                monthly_rule_label=str(params.get("monthly_rule_label") or "Monthly File"),
            )
        else:
            entries = build_logic_preview(
                target_root=target_root,
                target_regex=str(cfg.get("target_regex") or ""),
                target_scan=str(cfg.get("target_scan") or "folder"),
                rules=list(cfg.get("rules") or []),
            )
        return {"entries": [asdict(e) for e in entries]}

    if method == "logic.execute":
        raw_entries = list(params.get("entries") or [])
        entries = [_logic_entry_from_dict(d) for d in raw_entries]
        summary = execute_logic_mapping(
            entries,
            log=_make_logger(req_id, "logic_mapper"),
            progress=_make_progress(req_id, "logic_mapper"),
        )
        undo_records = summary.pop("undo_records", [])
        return {
            "summary": summary,
            "undo_records": undo_records,
            "entries": [asdict(e) for e in entries],
        }

    if method == "logic.undo":
        undo_records = list(params.get("undo_records") or [])
        summary = undo_logic_mapping(
            undo_records,
            log=_make_logger(req_id, "logic_mapper"),
            progress=_make_progress(req_id, "logic_mapper"),
        )
        return {"summary": summary}

    # Module 03: Bulk Renamer
    if method == "rename.preview":
        target_dir = str(params.get("target_dir") or "").strip()
        rows = list(params.get("rows") or [])
        include_subfolders = bool(params.get("include_subfolders", False))
        keep_extension = bool(params.get("keep_extension", True))
        target_type = str(params.get("target_type") or "files")
        entries = preview_bulk_rename(
            root_dir=target_dir,
            rows=rows,
            include_subfolders=include_subfolders,
            keep_extension=keep_extension,
            target_type=target_type,
        )
        return {"entries": [asdict(e) for e in entries]}

    if method == "rename.preview_pattern":
        target_dir = str(params.get("target_dir") or "").strip()
        rules = dict(params.get("rules") or {})
        include_subfolders = bool(params.get("include_subfolders", False))
        keep_extension = bool(params.get("keep_extension", True))
        target_type = str(params.get("target_type") or "files")
        entries = preview_bulk_rename_pattern(
            root_dir=target_dir,
            rules=rules,
            include_subfolders=include_subfolders,
            keep_extension=keep_extension,
            target_type=target_type,
        )
        return {"entries": [asdict(e) for e in entries]}

    if method == "rename.execute":
        raw_entries = list(params.get("entries") or [])
        if not raw_entries:
            target_dir = str(params.get("target_dir") or "").strip()
            rows = list(params.get("rows") or [])
            include_subfolders = bool(params.get("include_subfolders", False))
            keep_extension = bool(params.get("keep_extension", True))
            target_type = str(params.get("target_type") or "files")
            entries = preview_bulk_rename(
                root_dir=target_dir,
                rows=rows,
                include_subfolders=include_subfolders,
                keep_extension=keep_extension,
                target_type=target_type,
            )
        else:
            entries = [_rename_entry_from_dict(d) for d in raw_entries]
        res = execute_bulk_rename(
            entries,
            log=_make_logger(req_id, "bulk_rename"),
            progress=_make_progress(req_id, "bulk_rename"),
        )
        return {
            "summary": res["summary"],
            "undo_records": res["undo_records"],
            "entries": [asdict(e) for e in entries],
        }

    if method == "rename.undo":
        undo_records = list(params.get("undo_records") or [])
        summary = undo_bulk_rename(
            undo_records,
            log=_make_logger(req_id, "bulk_rename"),
            progress=_make_progress(req_id, "bulk_rename"),
        )
        return {"summary": summary}

    # Folder Merger
    if method == "merger.scan":
        source_dirs = [str(x) for x in (params.get("source_dirs") or [])]
        include_subfolders = bool(params.get("include_subfolders", True))
        return scan_merge_sources(source_dirs, include_subfolders=include_subfolders)

    if method == "merger.preview":
        source_dirs = [str(x) for x in (params.get("source_dirs") or [])]
        dest_dir = str(params.get("dest_dir") or "").strip()
        selected_extensions = [str(x) for x in (params.get("selected_extensions") or [])]
        include_subfolders = bool(params.get("include_subfolders", True))
        action = str(params.get("action") or "copy")
        conflict = str(params.get("conflict") or "rename")
        entries = preview_folder_merge(
            source_dirs=source_dirs,
            dest_dir=dest_dir,
            selected_extensions=selected_extensions,
            include_subfolders=include_subfolders,
            action=action,
            conflict=conflict,
        )
        return {"entries": [asdict(e) for e in entries]}

    if method == "merger.execute":
        raw_entries = list(params.get("entries") or [])
        dest_dir = str(params.get("dest_dir") or "").strip()
        action = str(params.get("action") or "copy")
        if not raw_entries:
            source_dirs = [str(x) for x in (params.get("source_dirs") or [])]
            selected_extensions = [str(x) for x in (params.get("selected_extensions") or [])]
            include_subfolders = bool(params.get("include_subfolders", True))
            conflict = str(params.get("conflict") or "rename")
            entries = preview_folder_merge(
                source_dirs=source_dirs,
                dest_dir=dest_dir,
                selected_extensions=selected_extensions,
                include_subfolders=include_subfolders,
                action=action,
                conflict=conflict,
            )
        else:
            entries = [_merge_entry_from_dict(d) for d in raw_entries]

        summary = execute_folder_merge(
            entries=entries,
            dest_dir=dest_dir,
            action=action,
            log=_make_logger(req_id, "folder_merger"),
            progress=_make_progress(req_id, "folder_merger"),
        )
        return {
            "summary": summary,
            "entries": [asdict(e) for e in entries],
        }

    # Excel to PDF
    if method == "excel_pdf.load_state":
        return {
            "standard_papers": [
                {"id": p["id"], "name": p["name"], "width_mm": p["width_mm"], "height_mm": p["height_mm"]}
                for p in STANDARD_PAPERS
            ],
            "custom_layouts": load_custom_layouts(),
            "engine": detect_excel_engine(),
        }

    if method == "excel_pdf.save_layouts":
        layouts = list(params.get("layouts") or [])
        return {"custom_layouts": save_custom_layouts(layouts)}

    if method == "excel_pdf.inspect_source":
        src = str(params.get("excel_source") or "").strip()
        return inspect_excel_source(src)

    if method == "excel_pdf.preview":
        src = str(params.get("excel_source") or "").strip()
        options = dict(params.get("options") or {})
        page_index = int(params.get("page_index", 0))
        zoom = float(params.get("zoom", 1.15))
        custom_layouts = params.get("custom_layouts")
        return render_excel_preview(
            excel_source=src,
            options=options,
            page_index=page_index,
            zoom=zoom,
            custom_layouts=list(custom_layouts) if isinstance(custom_layouts, list) else None,
        )

    if method == "excel_pdf.convert":
        src = str(params.get("excel_source") or "").strip()
        out_dir = str(params.get("output_dir") or "").strip()
        options = dict(params.get("options") or {})
        custom_layouts = params.get("custom_layouts")
        return convert_excel_files_to_pdf(
            excel_source=src,
            output_dir=out_dir,
            options=options,
            custom_layouts=list(custom_layouts) if isinstance(custom_layouts, list) else None,
            log=_make_logger(req_id, "excel_to_pdf"),
            progress=_make_progress(req_id, "excel_to_pdf"),
        )

    # Contract Data Extractor
    if method == "contract.load_config":
        return load_contract_config()

    if method == "contract.save_config":
        cfg = params.get("config") or {}
        return save_contract_config(cfg)

    if method == "contract.reset_config":
        return reset_contract_config()

    if method == "contract.inspect_sample":
        sample_path = params.get("samplePath") or ""
        cfg = params.get("config")
        return inspect_contract_sample(sample_path, config=cfg)

    if method == "contract.preview":
        src_dir = params.get("sourceDir") or ""
        cfg = params.get("config")
        return preview_contract_folder(
            source_dir=src_dir,
            config=cfg,
            log=_make_logger(req_id, "contract_extractor"),
            progress=_make_progress(req_id, "contract_extractor"),
        )

    if method == "contract.export":
        src_dir = params.get("sourceDir") or ""
        out_path = params.get("outputPath") or None
        cfg = params.get("config")
        return export_contract_excel(
            source_dir=src_dir,
            output_path=out_path,
            config=cfg,
            log=_make_logger(req_id, "contract_extractor"),
            progress=_make_progress(req_id, "contract_extractor"),
        )

    if method == "contract.format_rows":
        rows = list(params.get("rows") or [])
        mode = str(params.get("mode") or "offline")
        api_key = params.get("api_key")
        model = params.get("model")
        custom_prompt = params.get("custom_prompt")
        return format_contract_rows(
            rows=rows,
            mode=mode,
            api_key=str(api_key) if api_key else None,
            model=str(model) if model else None,
            custom_prompt=str(custom_prompt) if custom_prompt is not None else None,
            log=_make_logger(req_id, "contract_extractor"),
            progress=_make_progress(req_id, "contract_extractor"),
        )

    if method == "contract.export_rows":
        src_dir = str(params.get("sourceDir") or "").strip()
        out_path = str(params.get("outputPath") or "").strip()
        columns = [str(c) for c in (params.get("columns") or [])]
        rows = list(params.get("rows") or [])
        logs_list = params.get("logs")
        formatted = bool(params.get("formatted", True))
        if not out_path:
            default_name = "Hasil_Rekap_Bersih.xlsx" if formatted else "Hasil_Rekap_Kontrak.xlsx"
            base_dir = src_dir if (src_dir and os.path.isdir(src_dir)) else os.path.expanduser("~/Desktop")
            out_path = os.path.join(base_dir, default_name)
        saved_path = write_formatted_contract_workbook(
            output_path=out_path,
            columns=columns,
            rows=rows,
            logs=list(logs_list) if isinstance(logs_list, list) else None,
            formatted=formatted,
        )
        return {"output_path": saved_path}

    # Global AI Settings
    if method == "ai.load_settings":
        return load_ai_settings(include_secret=False)

    if method == "ai.save_settings":
        api_key = params.get("api_key")
        model = params.get("model")
        has_prompt_param = "custom_prompt" in params
        custom_prompt = str(params.get("custom_prompt") or "") if has_prompt_param else None
        return save_ai_settings(
            api_key=str(api_key) if api_key is not None else None,
            model=str(model) if model is not None else None,
            custom_prompt=custom_prompt,
        )

    if method == "ai.import_prompt_txt":
        path = str(params.get("path") or "").strip()
        return {"text": import_custom_prompt_txt(path)}

    if method == "ai.export_default_prompt_txt":
        output_path = str(params.get("output_path") or "").strip()
        return {"path": export_default_prompt_txt(output_path)}

    if method == "ai.test_connection":
        api_key = params.get("api_key")
        model = params.get("model")
        return test_ai_connection(
            api_key=str(api_key) if api_key is not None else None,
            model=str(model) if model is not None else None,
        )

    if method == "ai.refresh_models":
        api_key = params.get("api_key")
        return refresh_ai_models(
            api_key=str(api_key) if api_key is not None else None,
        )

    # Auto Updater
    if method == "updater.check":
        try:
            info = fetch_latest_release()
            return {"status": "ok", "release": asdict(info)}
        except NoReleasePublishedError:
            return {"status": "no_release", "version": APP_VERSION}

    if method == "updater.download_and_launch":
        url = str(params.get("url") or "").strip()
        filename = str(params.get("filename") or "Waresuite_Setup.exe").strip()
        if not url:
            raise ValueError("Download URL is missing.")
        installer_path = download_installer(
            url=url,
            filename=filename,
            on_progress=_make_progress(req_id, "updater"),
        )
        launch_installer_for_update(installer_path)
        return {"status": "launched", "path": installer_path}

    raise ValueError(f"Unknown RPC method: {method}")


def _dispatch_line(raw_line: str) -> None:
    try:
        msg = json.loads(raw_line)
    except json.JSONDecodeError as exc:
        emit({"id": 0, "ok": False, "error": f"Invalid JSON request: {exc}"})
        return

    req_id = int(msg.get("id", 0))
    method = str(msg.get("method", ""))
    params = dict(msg.get("params") or {})

    def _run() -> None:
        is_heavy = method in HEAVY_METHODS
        try:
            if is_heavy:
                with _HEAVY_JOB_LOCK:
                    res = handle_request(req_id, method, params)
            else:
                res = handle_request(req_id, method, params)
            emit({"id": req_id, "ok": True, "result": res})
        except Exception as exc:
            emit({"id": req_id, "ok": False, "error": str(exc)})
        finally:
            if is_heavy:
                gc.collect()

    if method in ASYNC_METHODS:
        threading.Thread(target=_run, daemon=True).start()
    else:
        _run()


def main() -> None:
    if hasattr(sys.stdin, "reconfigure"):
        sys.stdin.reconfigure(encoding="utf-8")
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    for line in sys.stdin:
        cleaned = line.strip()
        if not cleaned:
            continue
        _dispatch_line(cleaned)


if __name__ == "__main__":
    main()
