"""Generate Tauri v2 static updater latest.json from NSIS .sig artifacts."""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import json
from pathlib import Path


def main() -> int:
    root = Path(__file__).resolve().parent.parent
    conf_path = root / "src-tauri" / "tauri.conf.json"
    conf = json.loads(conf_path.read_text(encoding="utf-8"))

    version = str(conf["version"]).strip()
    product_name = str(conf.get("productName", "Waresuite")).strip() or "Waresuite"

    parser = argparse.ArgumentParser(description="Generate Tauri v2 latest.json manifest.")
    parser.add_argument("--tag", default=f"v{version}", help="GitHub release tag name")
    parser.add_argument("--notes", default=f"{product_name} v{version} update", help="Release notes")
    parser.add_argument("--repo", default="AeNzs/PDFKit", help="GitHub repository owner/name")
    parser.add_argument(
        "--out",
        default=str(root / "src-tauri" / "target" / "release" / "bundle" / "nsis" / "latest.json"),
        help="Output latest.json path",
    )
    args = parser.parse_args()

    nsis_dir = root / "src-tauri" / "target" / "release" / "bundle" / "nsis"
    exe_name = f"{product_name}_{version}_x64-setup.exe"
    sig_path = nsis_dir / f"{exe_name}.sig"
    if not sig_path.is_file():
        raise FileNotFoundError(f"Missing updater signature file: {sig_path}")

    signature = sig_path.read_text(encoding="utf-8").strip()
    if not signature:
        raise ValueError(f"Signature file is empty: {sig_path}")

    payload = {
        "version": version,
        "notes": args.notes,
        "pub_date": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "platforms": {
            "windows-x86_64": {
                "signature": signature,
                "url": f"https://github.com/{args.repo}/releases/download/{args.tag}/{exe_name}",
            }
        },
    }

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Generated {out_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
