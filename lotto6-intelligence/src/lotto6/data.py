"""データ取得・正規化・品質検査。

方針:
- 公式（みずほ銀行）を最優先で試行する。失敗した場合は無理に補完せず、
  非公式ミラーを「非公式」と明示して利用し、別の独立ミラーと相互検証する。
- 取得元URL・取得日時・コミット/ハッシュ・欠損項目を source_meta.json に記録する。
- アクセスは1ソースにつき1回、間隔を空けて行う。アクセス制限の回避は行わない。
"""
from __future__ import annotations

import hashlib
import json
import time
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd
import requests

from .config import DRAWS_CSV, META_JSON, RAW_DIR, load_config

NUM_COLS = [f"n{i}" for i in range(1, 7)]
TIER_COLS = [f"win{t}" for t in range(1, 6)] + [f"amt{t}" for t in range(1, 6)]
COLUMNS = ["draw", "date", *NUM_COLS, "bonus", *TIER_COLS, "carryover", "sales"]
UA = "lotto6-intelligence/1.0 (personal statistical research; low-frequency)"


class DataError(Exception):
    pass


def _now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _get(url: str, timeout: float) -> requests.Response:
    return requests.get(url, headers={"User-Agent": UA}, timeout=timeout)


# ---------------------------------------------------------------- parsers
def parse_ciaotaku_json(text: str) -> pd.DataFrame:
    rows = []
    for d in json.loads(text):
        main = sorted(int(x) for x in d["main"])
        row = {"draw": int(d["id"]), "date": d["date"].replace("/", "-"), "bonus": int(d["bonus"])}
        row.update({c: v for c, v in zip(NUM_COLS, main)})
        row["win1"] = d.get("win1")
        row["amt1"] = d.get("amt1")
        row["carryover"] = d.get("carry")
        rows.append(row)
    return normalize(pd.DataFrame(rows))


def parse_numbersportslab_js(text: str) -> pd.DataFrame:
    body = text[text.index("{"): text.rindex("}") + 1]
    rows = []
    for d in json.loads(body)["draws"]:
        main = sorted(int(x) for x in d["main"])
        row = {"draw": int(d["draw"]), "date": d["date"], "bonus": int(d["bonus"])}
        row.update({c: v for c, v in zip(NUM_COLS, main)})
        rows.append(row)
    return normalize(pd.DataFrame(rows))


def parse_generic_csv(path: Path) -> pd.DataFrame:
    """手動取得した公式データ等を取り込む。必須列: draw,date,n1..n6,bonus。他は任意。"""
    df = pd.read_csv(path)
    missing = {"draw", "date", *NUM_COLS, "bonus"} - set(df.columns)
    if missing:
        raise DataError(f"必須列がありません: {sorted(missing)}")
    return normalize(df)


def normalize(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    for c in COLUMNS:
        if c not in df.columns:
            df[c] = np.nan
    df = df[COLUMNS]
    nums = np.sort(df[NUM_COLS].to_numpy(dtype=int), axis=1)
    df[NUM_COLS] = nums
    df["draw"] = df["draw"].astype(int)
    df["bonus"] = df["bonus"].astype(int)
    df["date"] = pd.to_datetime(df["date"]).dt.strftime("%Y-%m-%d")
    return df.sort_values("draw").reset_index(drop=True)


PARSERS = {
    "mirror_ciaotaku": parse_ciaotaku_json,
    "mirror_numbersportslab": parse_numbersportslab_js,
}


# ---------------------------------------------------------------- validation
def validate(df: pd.DataFrame, max_number: int = 43) -> list[str]:
    """品質検査。問題点のリストを返す（空なら合格）。"""
    issues: list[str] = []
    if df["draw"].duplicated().any():
        issues.append(f"回号重複: {df.loc[df['draw'].duplicated(), 'draw'].tolist()}")
    draws = df["draw"].to_numpy()
    expected = np.arange(draws.min(), draws.max() + 1)
    gaps = sorted(set(expected) - set(draws))
    if gaps:
        issues.append(f"回号欠番: {gaps[:20]}{'...' if len(gaps) > 20 else ''}")
    if draws.min() != 1:
        issues.append(f"第1回から始まっていません（最小回号 {draws.min()}）")
    nums = df[NUM_COLS].to_numpy()
    if ((nums < 1) | (nums > max_number)).any():
        issues.append("範囲外の本数字があります")
    if (np.diff(nums, axis=1) <= 0).any():
        issues.append("1回内で本数字が重複しています")
    b = df["bonus"].to_numpy()
    if ((b < 1) | (b > max_number)).any():
        issues.append("範囲外のボーナス数字があります")
    if (nums == b[:, None]).any(axis=1).any():
        issues.append("ボーナス数字が本数字と重複しています")
    dates = pd.to_datetime(df["date"])
    if not dates.is_monotonic_increasing:
        issues.append("抽せん日が回号順に単調増加していません")
    if dates.duplicated().any():
        issues.append("同一日付の抽せんが複数あります")
    return issues


def missing_fields(df: pd.DataFrame) -> dict:
    return {c: int(df[c].isna().sum()) for c in COLUMNS if df[c].isna().any()}


def cross_check(a: pd.DataFrame, b: pd.DataFrame) -> dict:
    m = a.merge(b, on="draw", suffixes=("_a", "_b"))
    bad = []
    for _, r in m.iterrows():
        if any(r[f"{c}_a"] != r[f"{c}_b"] for c in [*NUM_COLS, "bonus", "date"]):
            bad.append(int(r["draw"]))
    return {"compared": int(len(m)), "mismatches": bad}


# ---------------------------------------------------------------- update
def update(cfg: dict | None = None, offline_files: dict | None = None) -> dict:
    """全ソースを1回ずつ試行し、data/draws.csv と source_meta.json を更新する。

    offline_files: {source_id: Path} を与えるとネットワークの代わりにファイルを読む（テスト・手動取得用）。
    """
    cfg = cfg or load_config()
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    meta = {"updated_at": _now(), "sources": [], "primary": None}
    frames: dict[str, pd.DataFrame] = {}
    for src in cfg["data"]["sources"]:
        rec = {"id": src["id"], "kind": src["kind"], "url": src["url"], "fetched_at": _now()}
        try:
            if offline_files and src["id"] in offline_files:
                text = Path(offline_files[src["id"]]).read_text(encoding="utf-8")
                rec["via"] = f"file:{offline_files[src['id']]}"
            else:
                r = _get(src["url"], cfg["data"]["timeout_sec"])
                rec["http_status"] = r.status_code
                if r.status_code != 200:
                    raise DataError(f"HTTP {r.status_code}")
                text = r.text
                time.sleep(cfg["data"]["request_interval_sec"])
            rec["sha256"] = hashlib.sha256(text.encode("utf-8")).hexdigest()
            if src["id"] not in PARSERS:
                rec["status"] = "fetched_but_no_parser"
                rec["note"] = "公式ページの構造が未検証のため自動解析しない。import-csv を使用。"
            else:
                df = PARSERS[src["id"]](text)
                (RAW_DIR / f"{src['id']}.txt").write_text(text, encoding="utf-8")
                frames[src["id"]] = df
                rec.update(status="ok", rows=len(df), last_draw=int(df["draw"].max()),
                           validation=validate(df, cfg["game"]["max_number"]))
        except Exception as e:  # noqa: BLE001 - 記録して継続
            rec.update(status="failed", error=f"{type(e).__name__}: {e}")
        meta["sources"].append(rec)

    usable = [s for s in meta["sources"] if s.get("status") == "ok" and not s["validation"]
              and s["kind"] in ("official", "unofficial_mirror")]
    if not usable:
        raise DataError("利用可能かつ検査に合格したデータソースがありません: "
                        + json.dumps(meta["sources"], ensure_ascii=False))
    usable.sort(key=lambda s: (s["kind"] != "official", -s["last_draw"]))
    primary = usable[0]["id"]
    df = frames[primary]
    meta["primary"] = primary
    meta["primary_is_official"] = usable[0]["kind"] == "official"
    meta["cross_checks"] = {k: cross_check(df, v) for k, v in frames.items() if k != primary}
    meta["missing_fields"] = missing_fields(df)
    for chk in meta["cross_checks"].values():
        if chk["mismatches"]:
            raise DataError(f"ソース間不一致: {chk}")
    if DRAWS_CSV.exists():
        old = pd.read_csv(DRAWS_CSV)
        chk = cross_check(normalize(old), df)
        if chk["mismatches"]:
            raise DataError(f"既存データと新データが不一致（上書きしません）: {chk['mismatches'][:20]}")
    df.to_csv(DRAWS_CSV, index=False)
    META_JSON.write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    return meta


def import_csv(path: Path, cfg: dict | None = None) -> dict:
    """手動で取得した（公式）CSVを取り込む。既存データと矛盾する場合は拒否。"""
    cfg = cfg or load_config()
    df = parse_generic_csv(Path(path))
    issues = validate(df, cfg["game"]["max_number"])
    if issues:
        raise DataError(f"検査不合格: {issues}")
    if DRAWS_CSV.exists():
        chk = cross_check(normalize(pd.read_csv(DRAWS_CSV)), df)
        if chk["mismatches"]:
            raise DataError(f"既存データと不一致: {chk['mismatches'][:20]}")
    df.to_csv(DRAWS_CSV, index=False)
    meta = {"updated_at": _now(), "primary": f"import:{path}", "primary_is_official": None,
            "sources": [{"id": "manual_import", "path": str(path), "rows": len(df)}],
            "missing_fields": missing_fields(df)}
    META_JSON.write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    return meta


def load_draws() -> pd.DataFrame:
    if not DRAWS_CSV.exists():
        raise DataError("data/draws.csv がありません。`python main.py update` を実行してください。")
    return normalize(pd.read_csv(DRAWS_CSV))


def load_meta() -> dict:
    return json.loads(META_JSON.read_text(encoding="utf-8")) if META_JSON.exists() else {}


def to_matrix(df: pd.DataFrame, max_number: int = 43) -> np.ndarray:
    """(回数, 43) の0/1行列。列 j は数字 j+1。"""
    nums = df[NUM_COLS].to_numpy(dtype=int)
    m = np.zeros((len(df), max_number), dtype=np.int8)
    np.put_along_axis(m, nums - 1, 1, axis=1)
    return m
