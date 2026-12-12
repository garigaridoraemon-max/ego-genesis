import json
import secrets
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from lotto6 import forward, models, popularity, probability, randomness, selection  # noqa: E402
from lotto6.data import NUM_COLS, normalize, parse_mkmode_csv, tier_warnings, to_matrix, validate_tiers  # noqa: E402

CFG = json.loads((Path(__file__).resolve().parents[1] / "config.json").read_text(encoding="utf-8"))

MK = """No,抽選日,数字１,数字２,数字３,数字４,数字５,数字６,数字Ｂ,１等口数,２等口数,３等口数,４等口数,５等口数,１等金額,２等金額,３等金額,４等金額,５等金額,キャリーオーバー,販売実績
1,2000/10/05,02,08,10,13,27,30,39,2,2,262,12413,174452,45513600,40961900,375200,6900,1000,0,0
2,2000/10/12,01,09,16,20,21,43,05,0,7,195,8426,144860,0,13188800,568100,11500,1000,102580607,0
"""


def test_parse_mkmode():
    df = parse_mkmode_csv(MK)
    assert df.loc[0, NUM_COLS].tolist() == [2, 8, 10, 13, 27, 30] and df.loc[0, "bonus"] == 39
    assert df.loc[0, "win5"] == 174452 and df.loc[1, "carryover"] == 102580607
    assert df["sales"].isna().all()  # 0 は欠損扱い
    assert validate_tiers(df) == []


def test_tier_checks():
    df = parse_mkmode_csv(MK)
    bad = df.copy()
    bad.loc[0, "amt5"] = 900
    assert validate_tiers(bad)
    w = df.copy()
    w.loc[0, "amt2"] = 100
    assert tier_warnings(w)


def synthetic_with_popularity(n=1500, seed=0):
    """数字ごとの人気 beta を埋め込んだ模擬データ（抽せん自体は一様）。"""
    rng = np.random.default_rng(seed)
    beta = np.linspace(0.15, -0.15, 43)
    c = randomness.simulate_draws(rng, n)
    X = np.zeros((n, 43)); np.put_along_axis(X, c - 1, 1, axis=1)
    T = np.full(n, 7e6)
    s = X @ beta
    rows = pd.DataFrame(c, columns=NUM_COLS)
    rows.insert(0, "draw", np.arange(1, n + 1))
    rows.insert(1, "date", pd.date_range("2001-01-01", periods=n, freq="3D").strftime("%Y-%m-%d"))
    rows["bonus"] = [int(rng.choice(sorted(set(range(1, 44)) - set(r)))) for r in c]
    for k, cnt in popularity.TIER_COMBOS.items():
        lam = T * cnt / popularity.C_TOTAL * np.exp(s * (2.4 if k == 1 else 1.0))
        rows[f"win{k}"] = rng.poisson(lam)
    rows["sales"] = T * 200
    return normalize(rows), beta


def test_popularity_recovers_planted_beta():
    df, beta = synthetic_with_popularity()
    m = popularity.fit_popularity(df)
    assert np.corrcoef(m["beta"], beta)[0, 1] > 0.95
    assert 1.5 < m["gamma1"] < 3.5
    v = popularity.validate_popularity(df, 1000)
    assert v["r_tier5"] > 0.8 and v["w1_p"] < 0.01


def test_popularity_null_no_signal():
    df, _ = synthetic_with_popularity(seed=3)
    rng = np.random.default_rng(4)
    for k, cnt in popularity.TIER_COMBOS.items():  # 人気なし
        df[f"win{k}"] = rng.poisson(np.full(len(df), 7e6 * cnt / popularity.C_TOTAL))
    v = popularity.validate_popularity(df, 1000)
    assert abs(v["r_tier5"]) < 0.2


def test_share_factor():
    assert popularity.share_factor(np.array([0.0]))[0] == pytest.approx(1.0)
    assert popularity.share_factor(np.array([1.0]))[0] == pytest.approx(1 - np.exp(-1))


def test_forecasts_no_leak_and_match_backtest_rows():
    rng = np.random.default_rng(1)
    M = randomness._mat(randomness.simulate_draws(rng, 300))
    params = {"uniform": {}, "frequency": {"window": 50, "beta": 1.0}, "ewma": {"half_life": 30, "beta": 1.0},
              "gap": {"beta": 0.5}}
    f = forward.forecasts_for_next(M[:250], params)
    for name in ("frequency", "ewma", "gap"):
        W = models.REGISTRY[name](M, **params[name])
        np.testing.assert_allclose(f[name], W[250], atol=1e-7)
    assert "uniform" not in f


def test_forward_eval_calibrated():
    rng = np.random.default_rng(2)
    w = rng.dirichlet(np.ones(43) * 3)
    res = []
    for _ in range(400):
        win = sorted((rng.choice(43, 6, replace=False) + 1).tolist())
        res.append({"forecast_eval": forward.evaluate_forecasts({"m": w.tolist()}, win)})
    zs = forward.cumulative(res)["m"]["z"]
    assert abs(zs) < 3.5


def test_selection_with_allowed_idx_and_famous():
    idx = np.arange(0, probability.TOTAL, 7)
    tk, _ = selection.select_tickets(set(), CFG["selection"], allowed_idx=idx)
    combos = probability.all_combos()
    # 選ばれた組が allowed_idx 内にあること
    lookup = set(map(tuple, combos[idx].tolist()))
    assert all(tuple(t) in lookup for t in tk)
    fl = popularity.pattern_flags(np.array([[4, 8, 15, 16, 23, 42]]), set(popularity.FAMOUS_SEQUENCES), {})
    assert fl["過去の1等番号・有名数列と同一"][0]


def test_power_summary_sane():
    p = forward.power_summary(2162, 865)
    assert 0.1 < p["number_rate_detectable_rel"] < 0.4
    assert 0 < p["match_detectable_rel"] < 0.2


def test_expected_return_monotone_in_popularity():
    df, _ = synthetic_with_popularity()
    df["amt2"], df["amt3"], df["amt4"], df["amt1"] = 1e7, 3e5, 7000, 2e8
    ms = {k: popularity.fit_popularity(df, tier=k) for k in (5, 4, 3)}
    # beta は小さい数字ほど人気 → 大きい数字の組の方が期待払戻が高いはず
    er = popularity.expected_return([[1, 2, 3, 5, 7, 9], [33, 36, 38, 40, 42, 43]], df, ms, n_mc=500)
    a, b = er["tickets"]
    assert b["share_1st"] > a["share_1st"] and b["ev_total"] > a["ev_total"]


def test_popularity_strategy_backtest_runs():
    df, _ = synthetic_with_popularity(n=600, seed=5)
    for k in range(1, 5):
        # 当せん口数が多いほど金額が下がるパリミュチュエル
        df[f"amt{k}"] = 1e9 / np.maximum(df[f"win{k}"], 1) / (10 ** (k - 1))
    cfg = json.loads(json.dumps(CFG))
    r = __import__("lotto6.backtest", fromlist=["x"]).popularity_strategy_backtest(df, cfg, n_seeds=10)
    assert set(r["results"]) == {"完全ランダム", "人気下位10%"}
    assert r["amt4_ratio"] > 1.0  # 人気の低い組ほど4等配当が高い（模擬データに埋め込んだ効果）
