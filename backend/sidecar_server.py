"""Persistent NDJSON-RPC sidecar server bridging Tauri/React UI to Python core engines."""

from __future__ import annotations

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

from core.file_mover import (
    MoveEntry,
    create_mapping_mockup,
    execute_file_moves,
    find_mapping_excel,
    load_move_entries,
)
from core.i18n import WATERMARK_TEXT
from core.list_exporter import preview_exports, write_exports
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
)
from core.pdf_sign import (
    DEFAULT_CONFIG_PATH,
    DEFAULT_SETTINGS_PATH,
    clone_default_rules,
    collect_input_pdfs,
    load_pdf_sign_settings,
    load_rules,
    render_pdf_preview_page,
    run_sign_only,
    run_split_and_sign,
    save_pdf_sign_settings,
    save_rules,
)
from core.updater import (
    DownloadCancelledError,
    NoReleasePublishedError,
    download_installer,
    fetch_latest_release,
    launch_installer_for_update,
)
from core.version import APP_VERSION, GITHUB_REPO

_STDOUT_LOCK = threading.Lock()
_CANCEL_FLAGS: Dict[int, bool] = {}
_CANCEL_LOCK = threading.Lock()

ASYNC_METHODS = {
    "pdf.run",
    "mover.execute",
    "logic.execute",
    "updater.check",
    "updater.download_and_launch",
}


def emit(payload: Dict[str, Any]) -> None:
    line = json.dumps(payload, ensure_ascii=False)
    with _STDOUT_LOCK:
        sys.stdout.write(line + "\n")
        sys.stdout.flush()


def _make_logger(job_id: int):
    def _log(msg: str) -> None:
        emit({"event": "log", "data": {"jobId": job_id, "line": str(msg)}})

    return _log


def _make_progress(job_id: int):
    def _progress(current: int, total: int) -> None:
        emit({"event": "progress", "data": {"jobId": job_id, "current": current, "total": total}})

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


def handle_request(req_id: int, method: str, params: Dict[str, Any]) -> Any:
    if method == "app.info":
        return {
            "version": APP_VERSION,
            "repo": GITHUB_REPO,
            "watermark": WATERMARK_TEXT,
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

    # ---- Module 01: PDF Split & Sign ----
    if method == "pdf.load_state":
        return {
            "rules": load_rules(),
            "settings": load_pdf_sign_settings(),
            "config_path": DEFAULT_CONFIG_PATH,
            "settings_path": DEFAULT_SETTINGS_PATH,
        }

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

    if method == "pdf.save_settings":
        saved = save_pdf_sign_settings({"signature_dir": params.get("signature_dir", "")})
        return {"path": saved, "settings": load_pdf_sign_settings()}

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
            signature_dir=str(params.get("signature_dir") or ""),
        )

    if method == "pdf.run":
        pdf_source = str(params.get("pdf_source") or "").strip()
        excel_path = str(params.get("excel_path") or "").strip()
        output_dir = str(params.get("output_dir") or "").strip()
        signature_dir = str(params.get("signature_dir") or "").strip()
        sign_only = bool(params.get("sign_only", False))
        rules = [dict(r) for r in (params.get("rules") or []) if r.get("enabled", True)]

        if not collect_input_pdfs(pdf_source):
            raise ValueError("No .pdf files found in the selected source.")
        if not sign_only and (not excel_path or not os.path.isfile(excel_path)):
            raise ValueError("Please select a valid Excel mapping file.")
        if not output_dir:
            raise ValueError("Please select an output folder.")
        if not signature_dir or not os.path.isdir(signature_dir):
            raise ValueError("Please select a valid signature image folder.")
        if not rules:
            raise ValueError("No active signature rules are enabled.")

        save_pdf_sign_settings({"signature_dir": signature_dir})
        log_fn = _make_logger(req_id)
        prog_fn = _make_progress(req_id)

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
        )

    # ---- Module 02: File & Folder Mover ----
    if method == "mover.find_excel":
        start = str(params.get("start_folder") or os.getcwd()).strip()
        found = find_mapping_excel(start)
        return {
            "found": found,
            "root_dir": os.path.dirname(found) if found else "",
        }

    if method == "mover.preview":
        root_dir = str(params.get("root_dir") or "").strip()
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
            mapping_path = str(params.get("mapping_path") or "").strip()
            entries = load_move_entries(root_dir, mapping_path)
        else:
            entries = [_move_entry_from_dict(d) for d in raw_entries]

        summary = execute_file_moves(
            entries,
            log=_make_logger(req_id),
            progress=_make_progress(req_id),
        )
        return {
            "summary": summary,
            "entries": [asdict(e) for e in entries],
        }

    if method == "mover.create_mockup":
        output_path = str(params.get("output_path") or "").strip()
        if not output_path:
            raise ValueError("Output path is required.")
        if not output_path.lower().endswith(".xlsx"):
            output_path += ".xlsx"
        created = create_mapping_mockup(output_path)
        return {"path": created}

    # ---- Module 03: List Exporter ----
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

    # ---- Module 04: Mapping by Logic ----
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
            log=_make_logger(req_id),
            progress=_make_progress(req_id),
        )
        return {
            "summary": summary,
            "entries": [asdict(e) for e in entries],
        }

    # ---- Auto Updater ----
    if method == "updater.check":
        try:
            info = fetch_latest_release()
            return {"status": "ok", "release": asdict(info)}
        except NoReleasePublishedError:
            return {"status": "no_release", "version": APP_VERSION}

    if method == "updater.cancel":
        job_id = int(params.get("jobId", 0))
        with _CANCEL_LOCK:
            _CANCEL_FLAGS[job_id] = True
        return {"cancelled": True}

    if method == "updater.download_and_launch":
        url = str(params.get("url") or "").strip()
        filename = str(params.get("filename") or "PDFOrganizeTool_Setup.exe").strip()
        if not url:
            raise ValueError("Download URL is missing.")
        with _CANCEL_LOCK:
            _CANCEL_FLAGS[req_id] = False

        def _is_cancelled() -> bool:
            with _CANCEL_LOCK:
                return _CANCEL_FLAGS.get(req_id, False)

        try:
            installer_path = download_installer(
                url=url,
                filename=filename,
                on_progress=_make_progress(req_id),
                is_cancelled=_is_cancelled,
            )
            launch_installer_for_update(installer_path)
            return {"status": "launched", "path": installer_path}
        except DownloadCancelledError:
            return {"status": "cancelled"}
        finally:
            with _CANCEL_LOCK:
                _CANCEL_FLAGS.pop(req_id, None)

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
        try:
            res = handle_request(req_id, method, params)
            emit({"id": req_id, "ok": True, "result": res})
        except Exception as exc:
            emit({"id": req_id, "ok": False, "error": str(exc)})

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
