#!/usr/bin/env python3
"""Scan news folders and write manifest.json for the viewer."""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GENERAL = ROOT / "general_news_in_tech"
AI = ROOT / "technical_news_in_AI"
OUT = Path(__file__).resolve().parent / "manifest.json"

DATE_RE = re.compile(r"^(\d{4}-\d{2}-\d{2})\.md$")


def dates_in(folder: Path) -> set[str]:
    if not folder.is_dir():
        return set()
    return {
        DATE_RE.match(p.name).group(1)
        for p in folder.iterdir()
        if p.is_file() and DATE_RE.match(p.name)
    }


def main() -> None:
    all_dates = sorted(dates_in(GENERAL) | dates_in(AI), reverse=True)
    manifest = {
        "dates": all_dates,
        "paths": {
            "general": "general_news_in_tech",
            "ai": "technical_news_in_AI",
        },
    }
    OUT.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {OUT} ({len(all_dates)} dates)")


if __name__ == "__main__":
    main()