"""前向き検証（プロスペクティブ評価）と検出力分析。

バックテストは過去データ上の検証だが、前向き検証は「抽せん前に記録した予測」を
抽せん後に照合するため、データリークや後知恵が原理的に入り込まない最も厳格な検証である。
各回の選定時に全モデルの重み（43数字の確率）を予測履歴に保存し、照合時に対数スコアを計算する。
"""
from __future__ import annotations

import numpy as np
from scipy import stats as st

from . import models as mdl
from .backtest import linear_null_moments

N = 43


def forecasts_for_next(M: np.ndarray, best_params: dict) -> dict[str, list[float]]:
    """次回（M の次の行）に対する各モデルの重み。M 末尾に未使用のダミー行を足して最終行を取る。
    models の規約（W[t] は M[:t] のみ使用）により、ダミー行の内容は結果に影響しない。"""
    Mx = np.vstack([M, np.zeros((1, N), dtype=M.dtype)])
    out = {}
    for name, params in best_params.items():
        if name == "uniform":
            continue
        w = mdl.REGISTRY[name](Mx, **params)[-1]
        out[name] = [round(float(x), 8) for x in w]
    return out


def evaluate_forecasts(forecasts: dict[str, list[float]], winning: list[int]) -> dict[str, dict]:
    x = np.zeros(N)
    x[np.array(winning) - 1] = 1
    out = {}
    for name, w in forecasts.items():
        a = np.log(N * np.asarray(w, dtype=float))
        mu, var = linear_null_moments(a)
        out[name] = {"score": float(a @ x), "null_mean": float(mu), "null_var": float(var)}
    return out


def cumulative(results: list[dict]) -> dict[str, dict]:
    """照合済みの前向き評価を累積し、片側z検定（モデル>ランダム）。"""
    acc: dict[str, list] = {}
    for r in results:
        for name, e in (r.get("forecast_eval") or {}).items():
            acc.setdefault(name, []).append(e)
    out = {}
    for name, es in acc.items():
        ex = sum(e["score"] - e["null_mean"] for e in es)
        v = sum(e["null_var"] for e in es)
        z = ex / np.sqrt(v) if v > 0 else 0.0
        out[name] = {"draws": len(es), "excess_total": float(ex), "z": float(z), "p": float(st.norm.sf(z))}
    return out


def power_summary(n_full: int, n_holdout: int, alpha: float = 0.05, power: float = 0.8) -> dict:
    """どの程度の偏り・予測力なら検出できるか（検出力80%の最小効果量）。"""
    p = 6 / N
    zb = st.norm.ppf(power)
    # (1) 1つの数字の出現率のずれ（43数字の両側・Bonferroni）
    za = st.norm.ppf(1 - alpha / (2 * N))
    d_abs = (za + zb) * np.sqrt(p * (1 - p) / n_full)
    # (2) 予測モデルの1口あたり平均一致数の上昇（片側、Holm最悪=7モデルのBonferroni）
    za7 = st.norm.ppf(1 - alpha / 7)
    sd_ticket = np.sqrt(6 * p * (1 - p) * (N - 6) / (N - 1))  # 超幾何分布の標準偏差
    d_match = (za7 + zb) * sd_ticket / np.sqrt(5 * n_holdout)
    return {
        "n_full": n_full, "n_holdout": n_holdout,
        "number_rate_detectable_abs": float(d_abs), "number_rate_detectable_rel": float(d_abs / p),
        "match_per_ticket_detectable": float(d_match), "match_per_ticket_theory": 36 / 43,
        "match_detectable_rel": float(d_match / (36 / 43)),
    }
