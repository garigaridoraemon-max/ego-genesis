"""設定とパス。"""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = ROOT / "data"
RAW_DIR = DATA_DIR / "raw"
REPORTS_DIR = ROOT / "reports"
HISTORY_DIR = ROOT / "history"
DRAWS_CSV = DATA_DIR / "draws.csv"
META_JSON = DATA_DIR / "source_meta.json"
PREDICTIONS_JSONL = HISTORY_DIR / "predictions.jsonl"
RESULTS_JSONL = HISTORY_DIR / "results.jsonl"


def load_config(path: Path | None = None) -> dict:
    with open(path or ROOT / "config.json", encoding="utf-8") as f:
        return json.load(f)
