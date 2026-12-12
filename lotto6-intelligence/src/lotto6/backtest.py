"""ウォークフォワード・バックテスト。

分割:
  [0, min_history)         : 予測しない（履歴不足）
  [min_history, tune_end)  : チューニング期間（ハイパーパラメータ選択のみに使用）
  [tune_end, n)            : 最終評価期間（ホールドアウト。選択後に1回だけ評価）
各回の重みは、その回より前のデータのみから計算される（models の規約）。

検定（H0: 抽せんはモデル重みと独立な一様非復元抽出）:
  1) 対数スコア s_t = Σ_{n∈当せん} log(43·w_t,n)。H0 下の平均・分散は厳密に計算できるので z 検定。
  2) チケット一致数: 全シードの平均 S̄ = Σ_n c̄_n X_n（線形）なので厳密な平均・分散で z 検定。
  Holm 法で多重比較補正。回収率は各回の実際の等級別金額による仮想計算（自分の購入による配当の
  変化は反映しない）。金額が欠損している等級は0円として扱う。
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
    amts = {k: df[f"amt{k}"].to_numpy(dtype=float)[split:] for k in range(1, 6)}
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
            pay = 0.0
            for k in range(1, 6):
                a_k = np.full(n_hold, float(fixed5)) if k == 5 else np.nan_to_num(amts[k])
                pay += float(((tr == k).sum(axis=1) * a_k).sum())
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


def popularity_strategy_backtest(df: pd.DataFrame, cfg: dict, n_seeds: int = 40) -> dict:
    """人気下位限定戦略 vs 完全ランダムを、実際の等級別金額で比較（ウォークフォワード）。

    人気モデルはホールドアウト開始前のデータのみで学習。4等・3等の金額はその回の当せん番号の
    人気で実際に変動するため、「人気の低い組が当たった時ほど配当が高い」効果を実データで検証できる。
    （自分の1口が加わることによる配当の変化は無視できるほど小さい。）
    """
    from .popularity import combo_log_popularity, fit_popularity
    from .probability import all_combos, all_draw_masks

    pcfg = cfg["selection"]["popularity_model"]
    n = len(df)
    split = int(n * cfg["backtest"]["tune_end_fraction"])
    train = df.iloc[:split]
    hold = df.iloc[split:].reset_index(drop=True)
    model = fit_popularity(train, pcfg["l2"])
    lp = combo_log_popularity(model, all_combos())
    allowed = np.flatnonzero(lp <= np.quantile(lp, pcfg["quantile"]))
    masks = all_draw_masks()
    dmask = np.array([sum(1 << (int(x) - 1) for x in r) for r in hold[["n1", "n2", "n3", "n4", "n5", "n6"]].to_numpy()],
                     dtype=np.uint64)
    bmask = np.array([1 << (int(b) - 1) for b in hold["bonus"]], dtype=np.uint64)
    amt = {k: np.nan_to_num(hold[f"amt{k}"].to_numpy(dtype=float)) for k in range(1, 6)}
    amt[5] = np.full(len(hold), float(cfg["prizes"]["fixed_tier5"]))
    out = {}
    for name, pool in (("完全ランダム", None), (f"人気下位{pcfg['quantile']:.0%}", allowed)):
        rec = {"payout": [], "amt4_per_hit": [], "amt3_per_hit": [], "hits": np.zeros(6), "draw4": []}
        for sd in range(n_seeds):
            rng = np.random.default_rng(10_000 + sd)
            size = (len(hold), 5)
            idx = rng.integers(0, len(masks), size) if pool is None else pool[rng.integers(0, len(pool), size)]
            tm = masks[idx]
            m = np.bitwise_count(tm & dmask[:, None])
            bh = (tm & bmask[:, None]) != 0
            tr = tiers(m, bh)
            pay = sum(((tr == k) * amt[k][:, None]).sum() for k in range(1, 6))
            rec["payout"].append(float(pay))
            rec["amt4_per_hit"] += (np.broadcast_to(amt[4][:, None], tr.shape)[tr == 4]).tolist()
            rec["draw4"] += np.nonzero(tr == 4)[0].tolist()
            rec["amt3_per_hit"] += (np.broadcast_to(amt[3][:, None], tr.shape)[tr == 3]).tolist()
            rec["hits"] += np.array([(tr == k).sum() for k in range(6)])
        cost = len(hold) * cfg["game"]["budget_per_draw"]
        a4 = np.array(rec["amt4_per_hit"])
        a3 = np.array(rec["amt3_per_hit"])
        out[name] = {
            "seeds": n_seeds, "cost_per_seed": cost,
            "recovery_mean": float(np.mean(rec["payout"]) / cost),
            "recovery_sd": float(np.std(rec["payout"], ddof=1) / cost),
            "recovery_median": float(np.median(rec["payout"]) / cost),
            "tier1_hits_total": int(rec["hits"][1]), "tier2_hits_total": int(rec["hits"][2]),
            "tier4_hits": int(len(a4)), "amt4_mean": float(a4.mean()) if len(a4) else None,
            "tier3_hits": int(len(a3)), "amt3_mean": float(a3.mean()) if len(a3) else None,
            "_a4": a4, "_d4": np.array(rec["draw4"]),
        }
    names = list(out)
    a, b = out[names[0]].pop("_a4"), out[names[1]].pop("_a4")
    da, db = out[names[0]].pop("_d4"), out[names[1]].pop("_d4")
    # 抽せん回単位のクラスター・ブートストラップ（同じ回の当せんは独立でないため）
    rng = np.random.default_rng(cfg["analysis"]["seed"])
    nd = len(hold)
    ca, cb = np.bincount(da, minlength=nd), np.bincount(db, minlength=nd)
    sa, sb = np.bincount(da, weights=a, minlength=nd), np.bincount(db, weights=b, minlength=nd)
    ratios = []
    for _ in range(2000):
        w = np.bincount(rng.integers(0, nd, nd), minlength=nd)
        ratios.append(((w * sb).sum() / max((w * cb).sum(), 1)) / ((w * sa).sum() / max((w * ca).sum(), 1)))
    ratios = np.array(ratios)
    return {"holdout_from": int(hold["draw"].iloc[0]), "holdout_to": int(hold["draw"].iloc[-1]),
            "model_trained_on": model["draw_range"], "results": out,
            "amt4_ratio": float(b.mean() / a.mean()),
            "amt4_ratio_ci95": [float(np.percentile(ratios, 2.5)), float(np.percentile(ratios, 97.5))],
            "amt4_ratio_p_le1": float((ratios <= 1).mean())}
