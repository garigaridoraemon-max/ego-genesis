"""ウォークフォワード・バックテスト。

分割:
  [0, min_history)         : 予測しない（履歴不足）
  [min_history, tune_end)  : チューニング期間（ハイパーパラメータ選択のみに使用）
  [tune_end, n)            : 最終評価期間（ホールドアウト。選択後に1回だけ評価）
各回の重みは、その回より前のデータのみから計算される（models の規約）。

検定（H0: 抽せんはモデル重みと独立な一様非復元抽出）:
  1) 対数スコア s_t = Σ_{n∈当せん} log(43·w_t,n)。H0 下の平均・分散は厳密に計算できるので z 検定。
  2) チケット一致数: 全シードの平均 S̄ = Σ_n c̄_n X_n（線形）なので厳密な平均・分散で z 検定。
  Holm 法で多重比較補正。回収率は実データ（1等実額、5等固定1,000円）による仮想計算で、
  2〜4等の金額はデータ欠損のため含められない（口数のみ集計）。
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from scipy import stats as st

from . import models as mdl
from .data import to_matrix
from .randomness import adjust

N, K = 43, 6
P = K / N
Q = K * (K - 1) / (N * (N - 1))
COV = Q - P * P
VARX = P * (1 - P)


def linear_null_moments(a: np.ndarray) -> tuple[float, float]:
    """S = Σ_n a_n X_n（X: 一様な6/43抽出の指標）の H0 下の厳密な平均・分散。"""
    s1 = a.sum(axis=-1)
    s2 = (a ** 2).sum(axis=-1)
    return P * s1, VARX * s2 + COV * (s1 ** 2 - s2)


def log_score(W: np.ndarray, M: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    a = np.log(N * W)
    s = (a * M).sum(axis=1)
    mu, var = linear_null_moments(a)
    return s, mu, var


def sample_tickets(w: np.ndarray, rng: np.random.Generator, n_tickets: int = 5) -> np.ndarray:
    """重み w に比例した非復元抽出（Gumbel top-k）で5口、口同士は重複しない組み合わせ。"""
    out: list[tuple] = []
    g = np.log(w)
    while len(out) < n_tickets:
        t = tuple(sorted(np.argpartition(-(g + rng.gumbel(size=N)), K)[:K] + 1))
        if t not in out:
            out.append(t)
    return np.array(out)


def evaluate_tickets(W: np.ndarray, M: np.ndarray, bonus: np.ndarray, rng: np.random.Generator,
                     n_tickets: int = 5) -> dict:
    n = len(W)
    matches = np.zeros((n, n_tickets), dtype=int)
    bonus_hit = np.zeros((n, n_tickets), dtype=bool)
    cvec = np.zeros((n, N))
    for t in range(n):
        tk = sample_tickets(W[t], rng, n_tickets)
        for i, tt in enumerate(tk):
            matches[t, i] = M[t, tt - 1].sum()
            bonus_hit[t, i] = bonus[t] in tt
            cvec[t, tt - 1] += 1
    return {"matches": matches, "bonus_hit": bonus_hit, "cvec": cvec}


def tiers(matches: np.ndarray, bonus_hit: np.ndarray) -> np.ndarray:
    t = np.zeros_like(matches)
    t[matches == 6] = 1
    t[(matches == 5) & bonus_hit] = 2
    t[(matches == 5) & ~bonus_hit] = 3
    t[matches == 4] = 4
    t[matches == 3] = 5
    return t


def tune(M: np.ndarray, lo: int, hi: int) -> tuple[dict, pd.DataFrame]:
    rows = []
    best = {}
    for name, grid in mdl.GRID.items():
        for params in grid:
            W = mdl.REGISTRY[name](M, **params)
            s, mu, var = log_score(W[lo:hi], M[lo:hi])
            rows.append({"model": name, "params": params, "tune_mean_excess": float((s - mu).mean())})
        cand = [r for r in rows if r["model"] == name]
        best[name] = max(cand, key=lambda r: r["tune_mean_excess"])["params"]
    best["ensemble"] = {"members": {k: best[k] for k in ("frequency", "ewma", "ml_logistic")}}
    return best, pd.DataFrame(rows)


def run(df: pd.DataFrame, cfg: dict, include_ml: bool = True) -> dict:
    M = to_matrix(df).astype(np.int8)
    n = len(M)
    bt = cfg["backtest"]
    lo = bt["min_history"]
    split = int(n * bt["tune_end_fraction"])
    best, tune_table = tune(M, lo, split)
    if not include_ml:
        best.pop("ml_logistic", None)
        best["ensemble"] = {"members": {k: best[k] for k in ("frequency", "ewma")}}
    bonus = df["bonus"].to_numpy()[split:]
    amt1 = df["amt1"].to_numpy(dtype=float)[split:]
    fixed5 = cfg["prizes"]["fixed_tier5"]
    n_hold = n - split
    seeds = bt["seeds"]
    budget = cfg["game"]["budget_per_draw"]

    results = []
    for name, params in best.items():
        W = mdl.REGISTRY[name](M, **params)[split:]
        Mh = M[split:]
        s, mu, var = log_score(W, Mh)
        z_ls = float((s - mu).sum() / np.sqrt(var.sum())) if var.sum() > 0 else 0.0
        p_ls = float(st.norm.sf(z_ls)) if var.sum() > 0 else 1.0  # 片側: モデル>ランダム
        per_seed = []
        cbar = np.zeros_like(W)
        tier_tot = np.zeros(6)
        ge = {3: [], 4: [], 5: []}
        payouts = []
        for sd in seeds:
            ev = evaluate_tickets(W, Mh, bonus, np.random.default_rng(sd))
            cbar += ev["cvec"] / len(seeds)
            tr = tiers(ev["matches"], ev["bonus_hit"])
            tc = np.array([(tr == k).sum() for k in range(6)])
            tier_tot += tc / len(seeds)
            for g in ge:
                ge[g].append(float((ev["matches"] >= g).mean()))
            pay = (tr == 5).sum() * fixed5 + np.nansum(np.where((tr == 1).any(axis=1), amt1, 0.0))
            payouts.append(float(pay))
            per_seed.append(float(ev["matches"].mean()))
        S = float((cbar * Mh).sum())
        mu_s, var_s = linear_null_moments(cbar)
        z_t = float((S - mu_s.sum()) / np.sqrt(var_s.sum()))
        results.append({
            "model": name, "params": params,
            "logscore_excess_per_draw": float((s - mu).mean()), "z_logscore": z_ls, "p_logscore": p_ls,
            "mean_match_per_ticket": float(np.mean(per_seed)), "mean_match_seed_sd": float(np.std(per_seed, ddof=1)),
            "theory_match_per_ticket": K * K / N,
            "z_ticket_matches": z_t, "p_ticket_matches": float(st.norm.sf(z_t)),
            "rate_ge3": float(np.mean(ge[3])), "rate_ge4": float(np.mean(ge[4])), "rate_ge5": float(np.mean(ge[5])),
            "tier_counts_avg": {f"{k}等": float(tier_tot[k]) for k in range(1, 6)},
            "cost": n_hold * budget,
            "payout_partial_mean": float(np.mean(payouts)), "payout_partial_sd": float(np.std(payouts, ddof=1)),
            "recovery_partial": float(np.mean(payouts) / (n_hold * budget)),
        })
    res = pd.DataFrame(results)
    nonu = res["model"] != "uniform"
    holm_ls, _ = adjust(res.loc[nonu, "p_logscore"].tolist())
    holm_tk, _ = adjust(res.loc[nonu, "p_ticket_matches"].tolist())
    res.loc[nonu, "p_logscore_holm"] = holm_ls
    res.loc[nonu, "p_ticket_holm"] = holm_tk
    alpha = cfg["analysis"]["alpha"]
    sig = res[nonu & (res["p_logscore_holm"] < alpha) & (res["p_ticket_holm"] < alpha)]
    return {
        "split": {"min_history_draw": int(df["draw"].iloc[lo]), "tune_end_draw": int(df["draw"].iloc[split - 1]),
                  "holdout_from": int(df["draw"].iloc[split]), "holdout_to": int(df["draw"].iloc[-1]),
                  "holdout_draws": n_hold},
        "best_params": best, "tune_table": tune_table, "results": res,
        "significant_models": sig["model"].tolist(),
        "tier_theory_per_ticket": {"5等": 155400 / 6096454, "4等": 9990 / 6096454,
                                   "3等": 216 / 6096454, "2等": 6 / 6096454, "1等": 1 / 6096454},
    }
