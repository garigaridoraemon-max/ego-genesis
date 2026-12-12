"""最終5口の選定。

予測能力が独立検証で確認されない限り、OSの暗号学的乱数（secrets.SystemRandom）による
一様ランダム選定を基本とする。人気仮説パターンの除外フィルタは配当分割リスク低減のためで、
残った組み合わせはすべて等確率で選ばれる（1等当せん確率は1口あたり 1/6,096,454 のまま）。
口同士の重複数字の上限は、下位等級の「いずれか当せん」確率と分散への影響を評価して設定する。
"""
from __future__ import annotations

import secrets

import numpy as np

from .popularity import FAMOUS_SEQUENCES, pattern_flags
from .probability import all_combos


def draw_uniform_combo(rng: secrets.SystemRandom, n: int = 43, k: int = 6) -> tuple[int, ...]:
    return tuple(sorted(rng.sample(range(1, n + 1), k)))


def select_tickets(past_winners: set[tuple], sel_cfg: dict, n_tickets: int = 5,
                   rng: secrets.SystemRandom | None = None, max_tries: int = 1_000_000,
                   allowed_idx: np.ndarray | None = None) -> tuple[list[list[int]], dict]:
    """allowed_idx: all_combos() の行番号のうち選んでよい組（人気下位など）。None なら全組。
    候補はその中から一様に選ばれる。"""
    rng = rng or secrets.SystemRandom()
    combos = all_combos() if allowed_idx is not None else None
    past_winners = set(past_winners) | set(FAMOUS_SEQUENCES)
    max_ov = sel_cfg.get("max_pairwise_overlap", 6)
    fcfg = sel_cfg.get("popularity_filter", {})
    chosen: list[tuple[int, ...]] = []
    log = {"candidates_drawn": 0, "rejected_by_filter": 0, "rejected_by_overlap": 0, "rejected_reasons": {}}
    for _ in range(max_tries):
        if len(chosen) == n_tickets:
            break
        if allowed_idx is None:
            t = draw_uniform_combo(rng)
        else:
            t = tuple(int(x) for x in combos[allowed_idx[rng.randrange(len(allowed_idx))]])
        log["candidates_drawn"] += 1
        fl = pattern_flags(np.array([t]), past_winners if fcfg.get("reject_exact_past_winner", True) else None, fcfg)
        if not fcfg.get("reject_all_le_31", True):
            fl.pop("all_le_31(誕生日仮説)", None)
        hits = [k for k, v in fl.items() if v[0]]
        if hits:
            log["rejected_by_filter"] += 1
            for h in hits:
                log["rejected_reasons"][h] = log["rejected_reasons"].get(h, 0) + 1
            continue
        if any(len(set(t) & set(c)) > max_ov or t == c for c in chosen):
            log["rejected_by_overlap"] += 1
            continue
        chosen.append(t)
    if len(chosen) < n_tickets:
        raise RuntimeError("条件を満たす5口を生成できませんでした")
    return [list(t) for t in chosen], log
