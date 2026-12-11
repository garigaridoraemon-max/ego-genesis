"""厳密な確率計算（シミュレーションより優先）。"""
from __future__ import annotations

import itertools
from fractions import Fraction
from functools import lru_cache
from math import comb

import numpy as np

N, K = 43, 6
TOTAL = comb(N, K)  # 6,096,454


def tier_counts() -> dict[int, int]:
    """1口あたり、全 C(43,6) 通りの抽せん結果のうち各等級になる本数字の組数。

    2等/3等はボーナス数字（残り37個から1個）で分かれるため、
    5個一致の組 6*37=222 通りを「ボーナスまで含めた重み」で分配する:
      2等 = 222 * (1/37) = 6, 3等 = 222 * (36/37) = 216。
    """
    return {
        1: 1,
        2: 6,
        3: 216,
        4: comb(6, 4) * comb(37, 2),  # 9,990
        5: comb(6, 3) * comb(37, 3),  # 155,400
    }


def tier_probabilities() -> dict[int, Fraction]:
    return {t: Fraction(c, TOTAL) for t, c in tier_counts().items()}


def match_pmf() -> np.ndarray:
    """1口の本数字一致数 k=0..6 の超幾何分布。"""
    return np.array([comb(6, k) * comb(37, 6 - k) / TOTAL for k in range(7)])


def portfolio_match_moments(tickets: list[list[int]]) -> tuple[float, float]:
    """5口の合計一致数 S=Σ_n c_n X_n の厳密な平均と分散（c_n: 数字nを含む口数）。

    X_n は数字nが本数字に含まれる指標。非復元抽出なので
    Var X_n = p(1-p), Cov(X_n,X_m) = 6*5/(43*42) - p^2 （負の相関）。
    """
    c = np.zeros(N)
    for t in tickets:
        for x in t:
            c[x - 1] += 1
    p = K / N
    q = K * (K - 1) / (N * (N - 1))
    cov = q - p * p
    var_x = p * (1 - p)
    mean = c.sum() * p
    var = var_x * (c ** 2).sum() + cov * (c.sum() ** 2 - (c ** 2).sum())
    return float(mean), float(var)


@lru_cache(maxsize=1)
def all_combos() -> np.ndarray:
    """全 6,096,454 通りの組み合わせ（1始まり、昇順、int8）。"""
    flat = np.fromiter(itertools.chain.from_iterable(itertools.combinations(range(1, N + 1), K)),
                       dtype=np.int8, count=TOTAL * K)
    return flat.reshape(TOTAL, K)


@lru_cache(maxsize=1)
def all_draw_masks() -> np.ndarray:
    """全 6,096,454 通りの本数字をビットマスク(uint64)で列挙。"""
    combos = all_combos().astype(np.uint64) - np.uint64(1)
    return np.bitwise_or.reduce(np.left_shift(np.uint64(1), combos), axis=1)


def mask_of(ticket: list[int]) -> np.uint64:
    m = 0
    for x in ticket:
        m |= 1 << (x - 1)
    return np.uint64(m)


def portfolio_exact(tickets: list[list[int]]) -> dict:
    """全抽せん結果を列挙し、口の組み合わせ全体の成績分布を厳密に計算する。

    返り値（すべて確率）:
      p_any_prize: いずれかの口が5等以上（3個以上一致）
      p_ge4 / p_ge5 / p_6: いずれかの口が4/5/6個以上一致
      p_multi_prize: 2口以上が同時に5等以上
      prized_tickets_pmf: 当せん口数 0..len(tickets) の分布
    """
    masks = all_draw_masks()
    m = np.stack([np.bitwise_count(masks & mask_of(t)) for t in tickets], axis=1)
    best = m.max(axis=1)
    prized = (m >= 3).sum(axis=1)
    pmf = np.bincount(prized, minlength=len(tickets) + 1) / TOTAL
    return {
        "p_any_prize": float((best >= 3).mean()),
        "p_ge4": float((best >= 4).mean()),
        "p_ge5": float((best >= 5).mean()),
        "p_6": float((best >= 6).mean()),
        "p_multi_prize": float((prized >= 2).mean()),
        "prized_tickets_pmf": pmf.tolist(),
        "distinct_combinations_1st": len({tuple(sorted(t)) for t in tickets}),
    }
