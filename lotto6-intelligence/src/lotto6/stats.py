"""基礎統計（記述統計）。予測ではなく、過去データの性質の記述である。"""
from __future__ import annotations

from collections import Counter
from itertools import combinations

import numpy as np
import pandas as pd

from .data import NUM_COLS, to_matrix
from .features import BANDS, band_counts, combo_features
from .probability import K, N, all_combos

P = K / N


def exact_feature_reference() -> dict[str, dict[int, float]]:
    """全 C(43,6) 組を列挙した厳密な理論分布。"""
    feats = combo_features(all_combos())
    return {k: {int(v): float(c) / len(arr) for v, c in zip(*np.unique(arr, return_counts=True))}
            for k, arr in feats.items()}


def window(df: pd.DataFrame, w: int) -> pd.DataFrame:
    return df if w in (0, None) or w >= len(df) else df.iloc[-w:]


def number_stats(df: pd.DataFrame) -> pd.DataFrame:
    m = to_matrix(df)
    n = len(df)
    freq = m.sum(axis=0)
    exp = n * P
    sd = np.sqrt(n * P * (1 - P))
    rows = []
    for j in range(N):
        idx = np.flatnonzero(m[:, j])
        gaps = np.diff(idx)
        rows.append({
            "number": j + 1, "count": int(freq[j]), "expected": exp, "z": (freq[j] - exp) / sd,
            "current_gap": int(n - 1 - idx[-1]) if len(idx) else n,
            "mean_gap": float(gaps.mean()) if len(gaps) else np.nan,
            "max_gap": int(gaps.max()) if len(gaps) else np.nan,
            "gap_sd": float(gaps.std(ddof=1)) if len(gaps) > 1 else np.nan,
        })
    return pd.DataFrame(rows)


def pair_counts(df: pd.DataFrame) -> pd.DataFrame:
    m = to_matrix(df).astype(np.int32)
    co = m.T @ m
    iu = np.triu_indices(N, 1)
    out = pd.DataFrame({"a": iu[0] + 1, "b": iu[1] + 1, "count": co[iu]})
    out["expected"] = len(df) * K * (K - 1) / (N * (N - 1))
    return out.sort_values("count", ascending=False).reset_index(drop=True)


def triple_counts(df: pd.DataFrame, top: int = 10) -> tuple[list, float]:
    c = Counter()
    for row in df[NUM_COLS].to_numpy():
        c.update(combinations(row.tolist(), 3))
    exp = len(df) * K * (K - 1) * (K - 2) / (N * (N - 1) * (N - 2))
    return [(list(map(int, k)), v) for k, v in c.most_common(top)], exp


def last_digit_counts(df: pd.DataFrame) -> pd.DataFrame:
    vals = df[NUM_COLS].to_numpy().ravel() % 10
    obs = np.bincount(vals, minlength=10)
    per_digit = np.bincount(np.arange(1, N + 1) % 10, minlength=10)
    return pd.DataFrame({"digit": range(10), "count": obs, "expected": len(df) * K * per_digit / N})


def prev_overlap(df: pd.DataFrame) -> np.ndarray:
    m = to_matrix(df)
    return (m[1:] & m[:-1]).sum(axis=1)


def describe(df: pd.DataFrame, ref: dict | None = None) -> dict:
    """1期間分の記述統計サマリー。"""
    c = df[NUM_COLS].to_numpy()
    feats = combo_features(c)
    ref = ref or {}
    ns = number_stats(df)
    out = {
        "draws": len(df), "first_draw": int(df["draw"].iloc[0]), "last_draw": int(df["draw"].iloc[-1]),
        "top_numbers": ns.nlargest(5, "count")[["number", "count"]].values.tolist(),
        "bottom_numbers": ns.nsmallest(5, "count")[["number", "count"]].values.tolist(),
        "expected_count": len(df) * P,
        "max_abs_z": float(ns["z"].abs().max()),
        "features": {},
        "bands_mean": dict(zip([f"{lo}-{hi}" for lo, hi in BANDS], band_counts(c).mean(axis=0).round(3).tolist())),
        "bands_expected": [round(K * (hi - lo + 1) / N, 3) for lo, hi in BANDS],
    }
    for k, arr in feats.items():
        r = ref.get(k)
        out["features"][k] = {
            "mean": float(arr.mean()),
            "theory_mean": float(sum(v * p for v, p in r.items())) if r else None,
        }
    if len(df) > 1:
        ov = prev_overlap(df)
        out["prev_overlap_mean"] = float(ov.mean())
        out["prev_overlap_theory"] = K * K / N
    return out


def time_blocks(df: pd.DataFrame, block: int = 200) -> pd.DataFrame:
    """時系列: ブロックごとの各数字の出現率（変化点の目視用）。"""
    m = to_matrix(df)
    rows = []
    for s in range(0, len(df), block):
        b = m[s:s + block]
        rows.append({"from": int(df["draw"].iloc[s]), "to": int(df["draw"].iloc[min(s + block, len(df)) - 1]),
                     "max_rate": float(b.mean(axis=0).max()), "min_rate": float(b.mean(axis=0).min()),
                     "sd_rate": float(b.mean(axis=0).std())})
    return pd.DataFrame(rows)
