"""選定履歴（追記専用・ハッシュチェーンで改ざん検出）と当せん照合。

過去の記録は書き換えない。各レコードは直前レコードの sha256 を prev_hash として持つ。
"""
from __future__ import annotations

import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd

from .config import PREDICTIONS_JSONL, RESULTS_JSONL
from .data import NUM_COLS


def _canon(rec: dict) -> str:
    return json.dumps(rec, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def read_chain(path: Path) -> list[dict]:
    if not path.exists():
        return []
    return [json.loads(l) for l in path.read_text(encoding="utf-8").splitlines() if l.strip()]


def verify_chain(path: Path) -> tuple[bool, str]:
    prev = "GENESIS"
    for i, rec in enumerate(read_chain(path)):
        body = {k: v for k, v in rec.items() if k != "hash"}
        if rec.get("prev_hash") != prev:
            return False, f"{path.name} {i}行目: prev_hash 不一致"
        if hashlib.sha256(_canon(body).encode()).hexdigest() != rec.get("hash"):
            return False, f"{path.name} {i}行目: hash 不一致（改ざんの可能性）"
        prev = rec["hash"]
    return True, "OK"


def append(path: Path, rec: dict) -> dict:
    ok, msg = verify_chain(path)
    if not ok:
        raise RuntimeError(f"履歴の整合性エラーのため追記を中止: {msg}")
    chain = read_chain(path)
    body = dict(rec)
    body["prev_hash"] = chain[-1]["hash"] if chain else "GENESIS"
    body["recorded_at"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
    body["hash"] = hashlib.sha256(_canon(body).encode()).hexdigest()
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "a", encoding="utf-8") as f:
        f.write(_canon(body) + "\n")
    return body


def record_prediction(rec: dict, path: Path = PREDICTIONS_JSONL) -> dict:
    if any(r["target_draw"] == rec["target_draw"] for r in read_chain(path)):
        raise RuntimeError(f"第{rec['target_draw']}回の選定は既に記録済みです（書き換え禁止）")
    return append(path, rec)


def _tier(match: int, bonus_hit: bool) -> int:
    return {6: 1, 5: 2 if bonus_hit else 3, 4: 4, 3: 5}.get(match, 0)


def reconcile(df: pd.DataFrame, fixed5: int = 1000, pred_path: Path = PREDICTIONS_JSONL,
              res_path: Path = RESULTS_JSONL) -> list[dict]:
    """抽せん済みで未照合の選定を照合して results.jsonl に追記する。"""
    done = {r["target_draw"] for r in read_chain(res_path)}
    by_draw = df.set_index("draw")
    new = []
    for p in read_chain(pred_path):
        d = p["target_draw"]
        if d in done or d not in by_draw.index:
            continue
        row = by_draw.loc[d]
        main = set(int(row[c]) for c in NUM_COLS)
        bonus = int(row["bonus"])
        lines, total, unknown = [], 0, False
        for t in p["tickets"]:
            m = len(main & set(t))
            tier = _tier(m, bonus in t)
            amt = None
            if tier == 5:
                amt = fixed5
            elif tier:
                v = row.get(f"amt{tier}")
                amt = None if pd.isna(v) else int(v)
            if tier and amt is None:
                unknown = True
            total += amt or 0
            lines.append({"ticket": t, "matches": m, "bonus_hit": bonus in t, "tier": tier, "prize": amt})
        cost = p.get("cost", 1000)
        rec = {"target_draw": d, "draw_date": row["date"], "winning": sorted(main), "bonus": bonus,
               "lines": lines, "cost": cost, "payout": total, "payout_has_unknown_amount": unknown}
        if p.get("forecasts"):
            from .forward import evaluate_forecasts
            rec["forecast_eval"] = evaluate_forecasts(p["forecasts"], sorted(main))
        new.append(append(res_path, rec))
    return new


def cumulative(res_path: Path = RESULTS_JSONL) -> dict | None:
    res = read_chain(res_path)
    if not res:
        return None
    cost = sum(r["cost"] for r in res)
    pay = sum(r["payout"] for r in res)
    tiers = {}
    for r in res:
        for l in r["lines"]:
            if l["tier"]:
                tiers[f"{l['tier']}等"] = tiers.get(f"{l['tier']}等", 0) + 1
    return {"draws": len(res), "cost": cost, "payout": pay, "balance": pay - cost,
            "recovery": pay / cost if cost else None, "tiers": tiers,
            "has_unknown_amount": any(r["payout_has_unknown_amount"] for r in res)}
