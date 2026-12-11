"""5口の構成（数字の重複度）による成績分布の比較。

可能な限り全 6,096,454 通りの厳密列挙を用い、モンテカルロは厳密計算の検算として使う。
"""
from __future__ import annotations

import numpy as np

from .probability import all_draw_masks, mask_of, portfolio_exact
from .randomness import simulate_draws


def random_portfolio(rng: np.random.Generator, max_overlap: int | None = None) -> list[list[int]]:
    out: list[list[int]] = []
    while len(out) < 5:
        t = sorted((rng.choice(43, 6, replace=False) + 1).tolist())
        if t in out:
            continue
        if max_overlap is not None and any(len(set(t) & set(o)) > max_overlap for o in out):
            continue
        out.append(t)
    return out


def wheel_portfolio(rng: np.random.Generator) -> list[list[int]]:
    """5口が5数字を共有する極端に重複した構成。"""
    nums = (rng.choice(43, 10, replace=False) + 1).tolist()
    core = nums[:5]
    return [sorted(core + [x]) for x in nums[5:]]


def compare_structures(seed: int, n_each: int = 20) -> dict:
    rng = np.random.default_rng(seed)
    kinds = {
        "独立ランダム(重複制約なし)": lambda: random_portfolio(rng, None),
        "口間の共通数字≤1": lambda: random_portfolio(rng, 1),
        "完全分散(共通数字0,30数字)": lambda: random_portfolio(rng, 0),
        "極端な重複(5数字共通)": lambda: wheel_portfolio(rng),
    }
    out = {}
    for name, gen in kinds.items():
        res = [portfolio_exact(gen()) for _ in range(n_each)]
        keys = ["p_any_prize", "p_ge4", "p_ge5", "p_6", "p_multi_prize"]
        out[name] = {k: float(np.mean([r[k] for r in res])) for k in keys}
        pmf = np.mean([r["prized_tickets_pmf"] for r in res], axis=0)
        k = np.arange(len(pmf))
        out[name]["prized_tickets_mean"] = float((pmf * k).sum())
        out[name]["prized_tickets_var"] = float((pmf * k * k).sum() - (pmf * k).sum() ** 2)
        out[name]["portfolios_evaluated"] = n_each
    return out


def mc_check(tickets: list[list[int]], n_draws: int, seed: int) -> dict:
    """厳密計算の検算: n_draws 回の模擬抽せんで「いずれか3個以上一致」の頻度を比較。"""
    rng = np.random.default_rng(seed)
    hits = 0
    done = 0
    tm = [mask_of(t) for t in tickets]
    while done < n_draws:
        b = min(200_000, n_draws - done)
        d = simulate_draws(rng, b).astype(np.uint64) - np.uint64(1)
        masks = np.bitwise_or.reduce(np.left_shift(np.uint64(1), d), axis=1)
        best = np.max(np.stack([np.bitwise_count(masks & m) for m in tm]), axis=0)
        hits += int((best >= 3).sum())
        done += b
    p = hits / n_draws
    return {"n_draws": n_draws, "p_any_prize_mc": p, "se": float(np.sqrt(p * (1 - p) / n_draws))}


__all__ = ["compare_structures", "mc_check", "all_draw_masks"]
