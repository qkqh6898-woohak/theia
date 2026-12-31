"""Writes site/stand-assets.js: the ids of the adventure cards that have a standing figure in site/assets/stand.
Run it after adding or removing figures:  python dev/make-stand-list.py"""
from pathlib import Path
import json

SITE = Path(__file__).resolve().parent.parent / "site"
ids = sorted(p.stem for p in (SITE / "assets" / "stand").glob("asset_*.webp"))
(SITE / "stand-assets.js").write_text(
    "// Adventure cards that have a full-body standing figure in assets/stand (made by dev/make-stand-list.py).\n"
    "window.TheiaStandAssets = " + json.dumps(ids, separators=(",", ":")) + ";\n", encoding="utf-8", newline="\n")
print("stand figures:", len(ids))
