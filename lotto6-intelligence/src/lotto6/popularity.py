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
        flags["過去の1等番号・有名数列と同一"] = np.array([tuple(r) in past for r in c.tolist()])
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


# =====================================================================
# 購入人気モデル（実データ: 各等級の当せん口数 × 販売実績）
# =====================================================================
# 抽せん結果は購入状況と独立なので、
#   ratio_k,t = 当せん口数_k,t / (販売口数_t × 理論確率_k)
# は「その回の当せん番号（の部分集合）がどれだけ多く買われていたか」の不偏な指標になる。
# log ratio_5,t ≈ α + Σ_{n∈当せん番号} β_n（数字ごとの人気の加法モデル、リッジ回帰）
# 1等: 当せん口数_1,t ~ Poisson(販売口数_t/C × exp(γ0 + γ1 Σβ_n))
from math import comb as _comb  # noqa: E402

from scipy import optimize as _opt  # noqa: E402

C_TOTAL = _comb(43, 6)
TIER_COMBOS = {1: 1, 2: 6, 3: 216, 4: 9990, 5: 155400}
FAMOUS_SEQUENCES = [(4, 8, 15, 16, 23, 42)]  # 海外ドラマ「LOST」の数列（第691回の2等3,470口で実証）


def _design(df: pd.DataFrame) -> np.ndarray:
    X = np.zeros((len(df), 43))
    np.put_along_axis(X, df[NUM_COLS].to_numpy(dtype=int) - 1, 1, axis=1)
    return X


def _usable(df: pd.DataFrame) -> pd.DataFrame:
    return df.dropna(subset=["sales", "win1", "win3", "win4", "win5"]).reset_index(drop=True)


def fit_popularity(df: pd.DataFrame, l2: float = 10.0, tier: int = 5) -> dict:
    """df の全行で人気モデルを学習（呼び出し側で時系列分割する）。"""
    d = _usable(df)
    X = _design(d)
    T = d["sales"].to_numpy() / 200
    y = np.log(d[f"win{tier}"].to_numpy() / (T * TIER_COMBOS[tier] / C_TOTAL))
    xm, ym = X.mean(0), y.mean()
    beta = np.linalg.solve((X - xm).T @ (X - xm) + l2 * np.eye(43), (X - xm).T @ (y - ym))
    alpha = ym - xm @ beta
    s = X @ beta
    w1 = d["win1"].to_numpy()
    off = T / C_TOTAL

    def nll(g):
        lam = off * np.exp(g[0] + g[1] * s)
        return (lam - w1 * np.log(lam)).sum()

    g = _opt.minimize(nll, [0.0, 1.0], method="BFGS").x
    return {"beta": beta, "alpha": float(alpha), "gamma0": float(g[0]), "gamma1": float(g[1]),
            "tier": tier, "l2": l2, "n_draws": len(d),
            "draw_range": [int(d["draw"].iloc[0]), int(d["draw"].iloc[-1])]}


def validate_popularity(df: pd.DataFrame, split_draw: int, l2: float = 10.0) -> dict:
    """時系列分割（split_draw 以前で学習、以後で評価）による検証。"""
    d = _usable(df)
    tr, te = d[d["draw"] <= split_draw], d[d["draw"] > split_draw]
    m = fit_popularity(tr, l2)
    Xte = _design(te)
    T = te["sales"].to_numpy() / 200
    s = Xte @ m["beta"]
    out = {"train": m["draw_range"], "test": [int(te["draw"].iloc[0]), int(te["draw"].iloc[-1])], "test_draws": len(te)}
    for k in (5, 4, 3):
        y = np.log(te[f"win{k}"].to_numpy() / (T * TIER_COMBOS[k] / C_TOTAL))
        out[f"r_tier{k}"] = float(np.corrcoef(s, y)[0, 1])
    # 1等: 学習済み γ による予測 vs 定数モデル（テスト期間の逸脱度改善、尤度比）
    w1 = te["win1"].to_numpy()
    off = T / C_TOTAL
    lam1 = off * np.exp(m["gamma0"] + m["gamma1"] * s)
    a0 = np.log(w1.sum() / off.sum())
    lam0 = off * np.exp(a0)
    ll = lambda lam: (w1 * np.log(lam) - lam).sum()  # noqa: E731
    dev = 2 * (ll(lam1) - ll(lam0))
    out["w1_deviance_gain"] = float(dev)
    out["w1_p"] = float(st.chi2.sf(max(dev, 0), 1))
    # 予測人気の5分位ごとの実測（1等口数/期待口数）
    q = pd.qcut(s, 5, labels=False)
    out["w1_ratio_by_quintile"] = [float(w1[q == i].sum() / (off[q == i].sum())) for i in range(5)]
    out["w1_draws_by_quintile"] = [int((q == i).sum()) for i in range(5)]
    return out


def combo_log_popularity(model: dict, combos: np.ndarray) -> np.ndarray:
    """6数字の組の 1等購入人気（対数、平均的な組との比）。γ1·Σβ を全組平均0に中心化。"""
    s = model["beta"].astype(np.float32)[combos.astype(np.int64) - 1].sum(axis=1) * np.float32(model["gamma1"])
    return s


def share_factor(lam: np.ndarray) -> np.ndarray:
    """他の当せん者数 K~Poisson(λ) のときの取り分の期待値 E[1/(1+K)]。"""
    lam = np.asarray(lam, dtype=float)
    return np.where(lam < 1e-9, 1.0, (1 - np.exp(-lam)) / np.maximum(lam, 1e-12))


def jackpot_outlook(model: dict, df: pd.DataFrame, logpop: np.ndarray) -> dict:
    """直近の販売規模で、人気スコアごとの他の1等当せん者数の期待値と取り分。"""
    d = _usable(df).tail(100)
    T = float(d["sales"].median()) / 200
    base = T / C_TOTAL * np.exp(model["gamma0"])
    lam = base * np.exp(logpop)
    return {"tickets_per_draw_median_recent100": T, "lambda": lam, "share": share_factor(lam)}


def expected_return(tickets: list[list[int]], df: pd.DataFrame, models: dict[int, dict], seed: int = 0,
                    n_mc: int = 4000, recent: int = 100) -> dict:
    """人気モデルによる1口あたりの期待払戻（目安）。

    - 5等: 固定1,000円
    - 3・4等: パリミュチュエル。金額 ≈ 等級原資 / 当せん口数。当せん口数の予測には、
      自分の組が k 個一致する抽せん結果を条件付きで模擬し、その当せん番号の人気から計算。
    - 1等: 原資（直近の中央値、上限6億円）を K~Poisson(λ) の他当せん者と分ける。2等は寄与が極小のため
      直近の中央値金額を使用。
    いずれも直近 recent 回の販売規模・原資の中央値に基づく目安で、キャリーオーバーの有無で大きく変わる。
    """
    rng = np.random.default_rng(seed)
    d = _usable(df).tail(recent)
    T = float(d["sales"].median()) / 200
    pool = {k: float((d[f"amt{k}"] * d[f"win{k}"]).median()) for k in (2, 3, 4)}
    hit = d[d["win1"] > 0]
    pool1 = float((hit["amt1"] * hit["win1"]).median()) if len(hit) else 2e8
    p = {k: TIER_COMBOS[k] / C_TOTAL for k in TIER_COMBOS}
    out = []
    for t in tickets:
        t = list(t)
        others = [x for x in range(1, 44) if x not in t]
        ev = {5: p[5] * 1000.0}
        for k, tier in ((4, 4), (5, 3)):  # 4個一致→4等, 5個一致→3等
            draws = np.array([sorted(rng.choice(t, k, replace=False).tolist()
                                     + rng.choice(others, 6 - k, replace=False).tolist()) for _ in range(n_mc)])
            m = models[tier]
            lr = m["alpha"] + m["beta"][draws - 1].sum(axis=1)
            winners = T * p[tier] * np.exp(lr)
            ev[tier] = p[tier] * float(np.mean(pool[tier] / np.maximum(winners, 1.0)))
        ev[2] = p[2] * pool[2] / max(T * p[2], 1.0)
        lam = T / C_TOTAL * np.exp(models[5]["gamma0"] + models[5]["gamma1"] * models[5]["beta"][np.array(t) - 1].sum())
        ev[1] = p[1] * min(6e8, pool1 * float(share_factor(lam)))
        out.append({"ticket": t, "lambda_other_1st": float(lam), "share_1st": float(share_factor(lam)),
                    "ev_by_tier": {f"{k}等": v for k, v in sorted(ev.items())}, "ev_total": float(sum(ev.values()))})
    return {"tickets": out, "pools_median": {"1等": pool1, **{f"{k}等": v for k, v in pool.items()}},
            "tickets_sold_median": T, "recent_draws": recent}
