"""Convert public/applogo.png into Tauri PNG and multi-resolution Windows ICO icons."""

import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "public", "applogo.png")
DST_PNG = os.path.join(ROOT, "src-tauri", "icons", "icon.png")
DST_ICO = os.path.join(ROOT, "src-tauri", "icons", "icon.ico")


def main() -> None:
    if not os.path.isfile(SRC):
        raise FileNotFoundError(f"Logo not found: {SRC}")
    img = Image.open(SRC).convert("RGBA")
    if img.size != (512, 512):
        img = img.resize((512, 512), Image.Resampling.LANCZOS)
    os.makedirs(os.path.dirname(DST_ICO), exist_ok=True)
    img.save(DST_PNG, format="PNG")
    sizes = [(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)]
    img.save(DST_ICO, format="ICO", sizes=sizes)
    print(f"Generated {DST_PNG} ({os.path.getsize(DST_PNG)} bytes)")
    print(f"Generated {DST_ICO} ({os.path.getsize(DST_ICO)} bytes)")


if __name__ == "__main__":
    main()
