"""ランダム性の検証。

帰無仮説 H0: 各回の本数字は43個から6個を一様に非復元抽出し、回同士は独立。
数字同士は独立ではない（1回内で負の相関）ので、検定は
(a) 非復元抽出を正しく反映した厳密/漸近分布、または
(b) H0 から直接生成したモンテカルロ帰無分布、または
(c) 回の並べ替え（置換）
で評価する。全ての p 値は最後に Holm と Benjamini-Hochberg で多重比較補正する。
"""
from __future__ import annotations

from math import comb

import numpy as np
import pandas as pd
from scipy import stats as st

from .data import NUM_COLS, to_matrix
from .features import combo_features
from .probability import K, N
from .stats import exact_feature_reference, window

P = K / N
# 1回の指標ベクトルの共分散は n*p*(N-K)/(N-1) * (I - 11'/N) に比例するため
# Σ(O-E)^2/E ~ (N-K)/(N-1) * χ²_{N-1}（漸近）。
CHI_SCALE = (N - K) / (N - 1)


def simulate_draws(rng: np.random.Generator, n: int) -> np.ndarray:
    """H0 に従う n 回分の本数字 (n,6)、昇順、1始まり。"""
    return np.sort(np.argpartition(rng.random((n, N)), K, axis=1)[:, :K] + 1, axis=1)


def _mat(c: np.ndarray) -> np.ndarray:
    m = np.zeros((len(c), N), dtype=np.int8)
    np.put_along_axis(m, c - 1, 1, axis=1)
    return m


def mc_pvalue(obs: float, null: np.ndarray, greater: bool = True) -> float:
    b = (null >= obs).sum() if greater else (null <= obs).sum()
    return float((b + 1) / (len(null) + 1))


# ------------------------------------------------------------------ tests
def freq_chi2(m: np.ndarray) -> tuple[float, float]:
    n = len(m)
    obs = m.sum(axis=0)
    e = n * P
    x = float(((obs - e) ** 2 / e).sum())
    return x, float(st.chi2.sf(x / CHI_SCALE, N - 1))


def gof_exact(values: np.ndarray, ref: dict[int, float], min_expected: float = 5.0) -> tuple[float, float, int]:
    """厳密な理論分布に対するカイ二乗適合度検定（期待度数<5のビンは隣と統合）。"""
    keys = sorted(ref)
    n = len(values)
    obs_c = {k: 0 for k in keys}
    for v, c in zip(*np.unique(values, return_counts=True)):
        obs_c[int(v)] = obs_c.get(int(v), 0) + int(c)
    bins_o, bins_e, co, ce = [], [], 0, 0.0
    for k in keys:
        co += obs_c[k]
        ce += ref[k] * n
        if ce >= min_expected:
            bins_o.append(co); bins_e.append(ce); co, ce = 0, 0.0
    if ce > 0 and bins_e:
        bins_o[-1] += co; bins_e[-1] += ce
    o, e = np.array(bins_o), np.array(bins_e)
    x = float(((o - e) ** 2 / e).sum())
    df = len(o) - 1
    return x, float(st.chi2.sf(x, df)) if df > 0 else 1.0, df


def lag_overlap_test(m: np.ndarray, max_lag: int = 10) -> list[dict]:
    """自己相関: t回目と t-k 回目の重複数の平均を、超幾何分布の厳密な平均・分散と比較。

    重複数は隣接ペア間で弱い従属があるため、z 検定は近似（大標本）。
    """
    mean = K * K / N
    var = K * (K / N) * ((N - K) / N) * ((N - K) / (N - 1))
    out = []
    for k in range(1, max_lag + 1):
        ov = (m[k:] & m[:-k]).sum(axis=1)
        z = (ov.mean() - mean) / np.sqrt(var / len(ov))
        out.append({"lag": k, "mean_overlap": float(ov.mean()), "theory": mean,
                    "z": float(z), "p": float(2 * st.norm.sf(abs(z)))})
    return out


def runs_test(x: np.ndarray) -> float:
    """Wald-Wolfowitz ラン検定（両側）。x は 0/1 系列。"""
    n1 = int(x.sum()); n0 = len(x) - n1
    if n1 == 0 or n0 == 0:
        return 1.0
    runs = 1 + int((x[1:] != x[:-1]).sum())
    mu = 1 + 2 * n1 * n0 / (n1 + n0)
    var = 2 * n1 * n0 * (2 * n1 * n0 - n1 - n0) / ((n1 + n0) ** 2 * (n1 + n0 - 1))
    return float(2 * st.norm.sf(abs((runs - mu) / np.sqrt(var))))


def pair_dispersion(m: np.ndarray) -> tuple[float, int]:
    co = m.astype(np.int32).T @ m.astype(np.int32)
    iu = np.triu_indices(N, 1)
    v = co[iu]
    e = len(m) * K * (K - 1) / (N * (N - 1))
    return float(((v - e) ** 2 / e).sum()), int(v.max())


_TRIPLE_BASE = np.array([N * N, N, 1])


def triple_max(c: np.ndarray) -> int:
    idx = [(0, 1, 2), (0, 1, 3), (0, 1, 4), (0, 1, 5), (0, 2, 3), (0, 2, 4), (0, 2, 5), (0, 3, 4), (0, 3, 5),
           (0, 4, 5), (1, 2, 3), (1, 2, 4), (1, 2, 5), (1, 3, 4), (1, 3, 5), (1, 4, 5), (2, 3, 4), (2, 3, 5),
           (2, 4, 5), (3, 4, 5)]
    codes = np.concatenate([(c[:, list(t)] - 1) @ _TRIPLE_BASE for t in idx])
    return int(np.bincount(codes).max())


def change_point_stat(m: np.ndarray, min_seg: int = 100) -> tuple[float, int]:
    """全分割点で前後の出現率差のカイ二乗型統計量の最大値（CUSUM型）。"""
    n = len(m)
    cs = np.cumsum(m, axis=0, dtype=np.int64)
    tot = cs[-1]
    best, arg = 0.0, -1
    for t in range(min_seg, n - min_seg, 5):
        a = cs[t - 1]; na = t; nb = n - t
        b = tot - a
        d = a / na - b / nb
        s = float((d ** 2 / (P * (1 - P) * (1 / na + 1 / nb))).sum())
        if s > best:
            best, arg = s, t
    return best, arg


def bootstrap_freq_ci(m: np.ndarray, rng: np.random.Generator, b: int = 2000) -> dict:
    n = len(m)
    rates = np.empty((b, N))
    for i in range(b):
        rates[i] = m[rng.integers(0, n, n)].mean(axis=0)
    lo, hi = np.percentile(rates, [2.5, 97.5], axis=0)
    outside = [int(j + 1) for j in range(N) if not (lo[j] <= P <= hi[j])]
    return {"numbers_ci_excluding_6_43": outside, "expected_false_alarms": round(0.05 * N, 2)}


def adjust(pvals: list[float]) -> tuple[np.ndarray, np.ndarray]:
    p = np.asarray(pvals, dtype=float)
    m = len(p)
    order = np.argsort(p)
    holm = np.empty(m)
    run = 0.0
    for r, i in enumerate(order):
        run = max(run, min(1.0, (m - r) * p[i]))
        holm[i] = run
    bh = np.empty(m)
    prev = 1.0
    for r in range(m - 1, -1, -1):
        i = order[r]
        prev = min(prev, p[i] * m / (r + 1))
        bh[i] = prev
    return holm, bh


# ------------------------------------------------------------------ runner
def run_all(df: pd.DataFrame, windows: list[int], mc_iter: int, seed: int, alpha: float = 0.05) -> dict:
    rng = np.random.default_rng(seed)
    ref = exact_feature_reference()
    tests: list[dict] = []

    for w in windows:
        d = window(df, w)
        label = "全期間" if w == 0 else f"直近{w}回"
        m = to_matrix(d)
        x, p = freq_chi2(m)
        tests.append({"window": label, "test": "数字頻度カイ二乗(非復元補正)", "stat": x, "p": p})
        feats = combo_features(d[NUM_COLS].to_numpy())
        for k in ["sum", "odd", "consec_pairs", "min", "max", "le31", "distinct_last_digits"]:
            x, p, dof = gof_exact(feats[k], ref[k])
            if dof > 0:
                tests.append({"window": label, "test": f"{k} 分布の適合度(厳密分布)", "stat": x, "p": p})
        if len(d) > 1:
            ov = (m[1:] & m[:-1]).sum(axis=1)
            hyp = {k: comb(6, k) * comb(37, 6 - k) / comb(43, 6) for k in range(7)}
            x, p, dof = gof_exact(ov, hyp)
            if dof > 0:
                tests.append({"window": label, "test": "前回との重複数(超幾何分布)", "stat": x, "p": p})

    # --- 全期間の重い検定
    m = to_matrix(df)
    c = df[NUM_COLS].to_numpy()
    n = len(df)
    for r in lag_overlap_test(m):
        tests.append({"window": "全期間", "test": f"自己相関 ラグ{r['lag']}（重複数）", "stat": r["z"], "p": r["p"]})
    run_p = [runs_test(m[:, j]) for j in range(N)]
    for j, p in enumerate(run_p):
        tests.append({"window": "全期間", "test": f"ラン検定 数字{j + 1}", "stat": np.nan, "p": p})

    # モンテカルロ帰無分布（ペア分散・ペア最大・3数字最大・最終桁頻度）
    obs_pd, obs_pmax = pair_dispersion(m)
    obs_tmax = triple_max(c)
    ld_obs = np.bincount((c % 10).ravel(), minlength=10)
    per_digit = np.bincount(np.arange(1, N + 1) % 10, minlength=10)
    ld_e = n * K * per_digit / N
    obs_ld = float(((ld_obs - ld_e) ** 2 / ld_e).sum())
    obs_chi, _ = freq_chi2(m)
    B = max(200, mc_iter // 10)  # 全期間の重い統計量
    null = np.empty((B, 5))
    for i in range(B):
        sc = simulate_draws(rng, n)
        sm = _mat(sc)
        pd_, pm = pair_dispersion(sm)
        lc = np.bincount((sc % 10).ravel(), minlength=10)
        null[i] = [pd_, pm, triple_max(sc), ((lc - ld_e) ** 2 / ld_e).sum(), freq_chi2(sm)[0]]
    mc = {
        "ペア共起の分散(MC)": (obs_pd, mc_pvalue(obs_pd, null[:, 0])),
        "ペア共起の最大値(MC)": (obs_pmax, mc_pvalue(obs_pmax, null[:, 1])),
        "3数字共起の最大値(MC)": (obs_tmax, mc_pvalue(obs_tmax, null[:, 2])),
        "下一桁分布(MC)": (obs_ld, mc_pvalue(obs_ld, null[:, 3])),
        "数字頻度カイ二乗(MC確認)": (obs_chi, mc_pvalue(obs_chi, null[:, 4])),
    }
    for k, (s, p) in mc.items():
        tests.append({"window": "全期間", "test": k, "stat": s, "p": p})

    # 置換検定による変化点
    obs_cp, at = change_point_stat(m)
    Bp = max(100, mc_iter // 100)
    nullcp = np.array([change_point_stat(m[rng.permutation(n)])[0] for _ in range(Bp)])
    p_cp = mc_pvalue(obs_cp, nullcp)
    tests.append({"window": "全期間", "test": "変化点(置換検定)", "stat": obs_cp, "p": p_cp})

    tdf = pd.DataFrame(tests)
    holm, bh = adjust(tdf["p"].tolist())
    tdf["p_holm"] = holm
    tdf["p_bh"] = bh
    return {
        "tests": tdf,
        "n_tests": len(tdf),
        "raw_significant": int((tdf["p"] < alpha).sum()),
        "expected_raw_false_positives": alpha * len(tdf),
        "holm_significant": tdf[tdf["p_holm"] < alpha].to_dict("records"),
        "bh_significant": tdf[tdf["p_bh"] < alpha].to_dict("records"),
        "change_point_at_draw": int(df["draw"].iloc[at]) if at >= 0 else None,
        "bootstrap": bootstrap_freq_ci(m, rng),
        "mc_iterations": {"heavy_full_period": B, "permutation": Bp},
        "runs_p_min": float(min(run_p)),
    }
