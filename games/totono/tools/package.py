#!/usr/bin/env python3
"""Stage the port in the CDN layout Obsidian actually serves.

Everything the site loads lives in the R2 bucket "files", not in git:

    files/assets/html/<id>/<assetVer>/...   the game itself
    files/assets/assets/<id>/cover.webp     2:3 store card
    files/assets/assets/<id>/hero.webp      16:9 detail / row backdrop
    files/assets/assets/<id>/icon.webp      square library icon

assetVer comes from `version || internalVersion` in catalog.json, so this
port ships as `/1/`.

Usage:
    python3 tools/package.py                  # package.py build dist
    python3 tools/package.py <build-dir> <out-dir>

The output directory is meant to be synced to R2 as-is, for example:

    rclone sync dist/assets files:assets --progress
"""

import shutil
import sys
from pathlib import Path

ID = "5c44ee8e-c8a1-4741-bbe4-69d260cade45"
VER = "1"
FILES = ("index.html", "app.js", "style.css", "story.ch.json", "story.en.json", "story.ja.json")
DIRS = ("img", "voice", "bgm", "se", "ui", "video")
COVER = ("cover.webp", "hero.webp", "icon.webp")


def stage(src: Path, out: Path) -> None:
    game = out / "assets" / "html" / ID / VER
    art = out / "assets" / "assets" / ID
    if out.exists():
        shutil.rmtree(out)
    game.mkdir(parents=True)
    art.mkdir(parents=True)

    for name in FILES:
        shutil.copy2(src / name, game / name)
    for name in DIRS:
        shutil.copytree(src / name, game / name)
    for name in COVER:
        shutil.copy2(src / name, art / name)


def main() -> None:
    here = Path(__file__).resolve().parent.parent
    src = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else here / "build"
    out = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else here / "dist"
    if not (src / "index.html").exists():
        sys.exit(f"no index.html under {src}")

    stage(src, out)

    files = [p for p in out.rglob("*") if p.is_file()]
    size = sum(p.stat().st_size for p in files)
    print(f"staged {len(files)} files, {size / 1e6:.1f} MB -> {out}")
    print(f"  assets/html/{ID}/{VER}/  game")
    print(f"  assets/assets/{ID}/      cover.webp, hero.webp, icon.webp")
    print("  upload: rclone sync dist/assets files:assets --progress")


if __name__ == "__main__":
    main()
