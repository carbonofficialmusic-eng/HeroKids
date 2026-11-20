"""Install supplied iOS artwork without changing web/TV branding.

Usage: python3 scripts/prepare-ios-branding.py --icon ICON.png --splash SPLASH.png
Requires Pillow. Run before committing the native assets for Xcode Cloud.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import xml.etree.ElementTree as ET

from PIL import Image, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parents[1]
NATIVE = ROOT / "artifacts/little-champs/ios/App/App"


def prepare(icon_path: Path, splash_path: Path) -> None:
    with Image.open(icon_path) as source:
        if source.width != source.height or source.width < 1024:
            raise ValueError("The iOS icon must be square and at least 1024 px.")
        if source.mode in ("RGBA", "LA") and source.getchannel("A").getextrema()[0] < 255:
            raise ValueError("Supply an opaque iOS icon rather than silently flattening transparency.")
        icon = source.convert("RGB").resize((1024, 1024), Image.Resampling.LANCZOS)
    icon_set = NATIVE / "Assets.xcassets/AppIcon.appiconset"
    manifest = json.loads((icon_set / "Contents.json").read_text())
    for item in manifest["images"]:
        if item.get("size") != "1024x1024":
            raise ValueError("Unexpected app-icon layout; review before resizing.")
        icon.save(icon_set / item["filename"], optimize=True)

    with Image.open(splash_path) as source:
        splash = source.convert("RGB")
    splash_set = NATIVE / "Assets.xcassets/Splash.imageset"
    manifest = json.loads((splash_set / "Contents.json").read_text())
    # Match the existing Capacitor catalog: identical full-resolution artwork
    # for each scale, preserving the source aspect ratio and centered logo.
    for item in manifest["images"]:
        splash.save(splash_set / item["filename"], optimize=True)

    storyboard = NATIVE / "Base.lproj/LaunchScreen.storyboard"
    xml = storyboard.read_text()
    tree = ET.fromstring(xml)
    resource = tree.find("./resources/image[@name='Splash']")
    previous = f'<image name="Splash" width="{resource.get("width")}" height="{resource.get("height")}"/>'
    replacement = f'<image name="Splash" width="{splash.width}" height="{splash.height}"/>'
    if xml.count(previous) != 1:
        raise ValueError("Unexpected launch storyboard format.")
    storyboard.write_text(xml.replace(previous, replacement))

    out = ROOT / "generated-artifacts/ios-branding"
    out.mkdir(parents=True, exist_ok=True)
    preview = Image.new("RGB", (1350, 1060), "#e7edf3")
    draw = ImageDraw.Draw(preview)
    draw.text((24, 16), "iOS artwork / aspect-fill layout estimates (not an Xcode or device screenshot)", fill="#17324d")
    for label, size, position in [
        ("iPhone portrait", (393, 852), (24, 80)),
        ("iPad portrait", (768, 1024), (260, 80)),
        ("iPad landscape", (1024, 768), (730, 80)),
        ("iPhone landscape", (852, 393), (730, 565)),
    ]:
        rendered = ImageOps.fit(splash, size, Image.Resampling.LANCZOS, centering=(.5, .5))
        rendered.thumbnail((int(size[0] * .58), int(size[1] * .58)))
        draw.text((position[0], position[1] - 22), label, fill="#17324d")
        preview.paste(rendered, position)
    draw.text((24, 750), "App icon / 1024 px RGB / corners applied by iOS", fill="#17324d")
    preview.paste(icon.resize((200, 200), Image.Resampling.LANCZOS), (24, 780))
    preview.save(out / "ios-artwork-preview.jpg", quality=90)
    print("Installed iOS-only icon and portrait splash; web and TV assets untouched.")
    print(f"Launch image: {splash.width} x {splash.height}; icon: 1024 x 1024 RGB.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--icon", type=Path, required=True)
    parser.add_argument("--splash", type=Path, required=True)
    args = parser.parse_args()
    prepare(args.icon, args.splash)
