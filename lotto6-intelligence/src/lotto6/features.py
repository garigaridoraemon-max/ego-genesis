"""組み合わせ単位の特徴量（観測値と厳密な理論分布の両方に使う）。"""
from __future__ import annotations

import numpy as np

BANDS = [(1, 9), (10, 19), (20, 29), (30, 39), (40, 43)]


def combo_features(c: np.ndarray) -> dict[str, np.ndarray]:
    """c: (n,6) 昇順の組み合わせ。各特徴量を配列で返す。"""
    c = c.astype(np.int16)
    d = np.diff(c, axis=1)
    return {
        "sum": c.sum(axis=1),
        "min": c[:, 0],
        "max": c[:, -1],
        "range": c[:, -1] - c[:, 0],
        "odd": (c % 2 == 1).sum(axis=1),
        "consec_pairs": (d == 1).sum(axis=1),
        "max_gap": d.max(axis=1),
        "le31": (c <= 31).sum(axis=1),
        "distinct_last_digits": _distinct_last_digits_fast(c),
    }


def _distinct_last_digits_fast(c: np.ndarray) -> np.ndarray:
    ld = c % 10
    onehot = np.zeros((len(c), 10), dtype=bool)
    np.put_along_axis(onehot, ld, True, axis=1)
    return onehot.sum(axis=1)


def band_counts(c: np.ndarray) -> np.ndarray:
    return np.stack([((c >= lo) & (c <= hi)).sum(axis=1) for lo, hi in BANDS], axis=1)
