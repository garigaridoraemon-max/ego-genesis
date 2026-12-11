#!/usr/bin/env python3
"""LOTO6 Intelligence System CLI.

使い方:
  python main.py all                 # 取得→検査→照合→分析→バックテスト→シミュレーション→選定→記録→レポート
  python main.py all --skip-update   # 既存データで実行
  python main.py update              # データ取得・検査のみ
  python main.py import-csv FILE     # 手動取得した公式CSVを取り込む
  python main.py reconcile           # 抽せん結果と選定履歴の照合のみ
  python main.py status              # データ・履歴・累計成績の確認
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / "src"))

from lotto6 import data, history, pipeline  # noqa: E402
from lotto6.config import PREDICTIONS_JSONL, RESULTS_JSONL, load_config  # noqa: E402


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="LOTO6 Intelligence System")
    sub = ap.add_subparsers(dest="cmd", required=True)
    a = sub.add_parser("all")
    a.add_argument("--skip-update", action="store_true")
    a.add_argument("--target-date", help="抽せん日 YYYY-MM-DD（変則日程の場合に指定）")
    a.add_argument("--no-record", action="store_true", help="選定を履歴に記録しない（試行用）")
    sub.add_parser("update")
    i = sub.add_parser("import-csv")
    i.add_argument("path")
    sub.add_parser("reconcile")
    sub.add_parser("status")
    args = ap.parse_args(argv)
    cfg = load_config()
    try:
        if args.cmd == "all":
            p = pipeline.run_all(args.skip_update, args.target_date, not args.no_record)
            print(p.read_text(encoding="utf-8"))
            print(f"[saved] {p}")
        elif args.cmd == "update":
            print(json.dumps(data.update(cfg), ensure_ascii=False, indent=2))
        elif args.cmd == "import-csv":
            print(json.dumps(data.import_csv(Path(args.path), cfg), ensure_ascii=False, indent=2))
        elif args.cmd == "reconcile":
            new = history.reconcile(data.load_draws(), cfg["prizes"]["fixed_tier5"])
            print(json.dumps(new, ensure_ascii=False, indent=2))
            print(json.dumps(history.cumulative(), ensure_ascii=False, indent=2))
        elif args.cmd == "status":
            df = data.load_draws()
            print(f"データ: {len(df)}回 (最新 第{df['draw'].iloc[-1]}回 {df['date'].iloc[-1]})")
            print(f"検査: {data.validate(df) or '合格'}")
            print(f"選定履歴: {len(history.read_chain(PREDICTIONS_JSONL))}件 チェーン {history.verify_chain(PREDICTIONS_JSONL)}")
            print(f"照合履歴: {len(history.read_chain(RESULTS_JSONL))}件 チェーン {history.verify_chain(RESULTS_JSONL)}")
            print(f"累計: {history.cumulative()}")
    except (data.DataError, RuntimeError) as e:
        print(f"[ERROR] {e}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
