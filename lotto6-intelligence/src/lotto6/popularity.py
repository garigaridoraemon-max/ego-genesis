"""他の購入者との重複（配当分割）リスクの研究。

重要: 購入者の数字選択データ（どの組が何口買われたか）は公開されていないため、
ここでの「人気パターン」は先行研究・一般的知見に基づく仮説であり、重複確率を数値化しない。
入手可能な唯一の実データは各回の1等当せん口数であり、これを用いて
「人気仮説パターンを含む回ほど1等口数が多いか」を検証する。当せん番号は販売状況と
独立に抽せんされるため、販売口数の欠損はこの関連の交絡にはならない（分散を増やすだけ）。配当分割リスクの低減は当せん確率の向上ではない。
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from scipy import stats as st

from .data import NUM_COLS
from .probability import all_combos


def pattern_flags(c: np.ndarray, past: set[tuple] | None = None, cfg: dict | None = None) -> dict[str, np.ndarray]:
    """c: (n,6) 昇順。人気仮説パターンのフラグ。"""
    cfg = cfg or {}
    c = c.astype(np.int16)
    d = np.diff(c, axis=1)
    ap_len = cfg.get("reject_arithmetic_progression_len", 4)
    run_len = cfg.get("reject_consecutive_run_len", 4)
    # 昇順で連続する等差（差が等しい区間）の最長長さ
    same = (d[:, 1:] == d[:, :-1]).astype(np.int8)
    longest_eq = np.zeros(len(c), dtype=np.int8)
    cur = np.zeros(len(c), dtype=np.int8)
    for j in range(same.shape[1]):
        cur = np.where(same[:, j] == 1, cur + 1, 0)
        longest_eq = np.maximum(longest_eq, cur)
    ap_longest = longest_eq + 2  # 等差の連続項数
    ones = (d == 1).astype(np.int8)
    longest1 = np.zeros(len(c), dtype=np.int8)
    cur = np.zeros(len(c), dtype=np.int8)
    for j in range(ones.shape[1]):
        cur = np.where(ones[:, j] == 1, cur + 1, 0)
        longest1 = np.maximum(longest1, cur)
    ld = c % 10
    onehot = np.zeros((len(c), 10), dtype=np.int8)
    np.add.at(onehot, (np.repeat(np.arange(len(c)), 6), ld.ravel()), 1)
    flags = {
        "all_le_31(誕生日仮説)": (c <= 31).all(axis=1),
        f"等差{ap_len}項以上": ap_longest >= ap_len,
        f"連番{run_len}個以上": (longest1 + 1) >= run_len,
        "同一下一桁4個以上": onehot.max(axis=1) >= cfg.get("reject_same_last_digit_count", 4),
        "全て5か7の倍数": np.zeros(len(c), dtype=bool),
    }
    for k in cfg.get("reject_all_multiples_of", [5, 7]):
        flags["全て5か7の倍数"] |= (c % k == 0).all(axis=1)
    if past is not None:
        flags["過去の1等番号と同一"] = np.array([tuple(r) in past for r in c.tolist()])
    return flags


def rejected_fraction(cfg: dict) -> dict:
    """フィルタで除外される組み合わせの割合（全 C(43,6) 組で厳密計算、過去当せん番号は除く）。"""
    c = all_combos()
    fl = pattern_flags(c, None, cfg)
    any_ = np.zeros(len(c), dtype=bool)
    out = {}
    for k, v in fl.items():
        out[k] = float(v.mean())
        any_ |= v
    out["いずれか"] = float(any_.mean())
    return out


def winners_vs_patterns(df: pd.DataFrame) -> dict:
    """実データ: 1等口数と当せん番号の特徴の関係（探索的）。"""
    d = df.dropna(subset=["win1"]).copy()
    c = d[NUM_COLS].to_numpy()
    w = d["win1"].to_numpy(dtype=float)
    feats = {"le31_count": (c <= 31).sum(axis=1), "max_number": c[:, -1], "sum": c.sum(axis=1),
             "consec_pairs": (np.diff(c, axis=1) == 1).sum(axis=1)}
    out = {"draws_used": int(len(d)), "mean_win1": float(w.mean()), "correlations": {}}
    for k, v in feats.items():
        rho, p = st.spearmanr(v, w)
        out["correlations"][k] = {"spearman_rho": float(rho), "p": float(p)}
    g = pd.DataFrame({"le31": feats["le31_count"], "w": w}).groupby("le31")["w"].agg(["mean", "count"])
    out["mean_win1_by_le31_count"] = {int(k): [round(float(r["mean"]), 3), int(r["count"])] for k, r in g.iterrows()}
    return out
