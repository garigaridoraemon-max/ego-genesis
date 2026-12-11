import json
import sys
from math import comb
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from lotto6 import backtest as bt  # noqa: E402
from lotto6 import history, models, popularity, probability, randomness, selection  # noqa: E402
from lotto6.data import NUM_COLS, normalize, to_matrix, validate  # noqa: E402


def make_df(n=300, seed=0):
    rng = np.random.default_rng(seed)
    c = randomness.simulate_draws(rng, n)
    bonus = [int(rng.choice(sorted(set(range(1, 44)) - set(r)))) for r in c]
    df = pd.DataFrame(c, columns=NUM_COLS)
    df.insert(0, "draw", np.arange(1, n + 1))
    df.insert(1, "date", pd.date_range("2000-10-05", periods=n, freq="7D").strftime("%Y-%m-%d"))
    df["bonus"] = bonus
    df["amt1"] = 2e8
    return normalize(df)


# ---------------------------------------------------------------- 確率
def test_tier_counts_sum_and_known_values():
    tc = probability.tier_counts()
    assert probability.TOTAL == 6_096_454
    assert tc == {1: 1, 2: 6, 3: 216, 4: 9990, 5: 155400}
    pmf = probability.match_pmf()
    assert abs(pmf.sum() - 1) < 1e-12
    assert abs(pmf[3] - 155400 / 6096454) < 1e-15


def test_portfolio_exact_single_ticket_matches_hypergeometric():
    r = probability.portfolio_exact([[1, 2, 3, 4, 5, 6]])
    exp = sum(comb(6, k) * comb(37, 6 - k) for k in (3, 4, 5, 6)) / comb(43, 6)
    assert abs(r["p_any_prize"] - exp) < 1e-12
    assert abs(r["p_6"] - 1 / comb(43, 6)) < 1e-15


def test_portfolio_moments_against_enumeration():
    tickets = [[1, 2, 3, 4, 5, 6], [1, 2, 7, 8, 9, 10], [11, 12, 13, 14, 15, 16]]
    mean, var = probability.portfolio_match_moments(tickets)
    masks = probability.all_draw_masks()
    s = sum(np.bitwise_count(masks & probability.mask_of(t)).astype(float) for t in tickets)
    assert abs(s.mean() - mean) < 1e-9
    assert abs(s.var() - var) < 1e-9


def test_disjoint_beats_overlap_for_any_prize():
    disjoint = [[1, 2, 3, 4, 5, 6], [7, 8, 9, 10, 11, 12], [13, 14, 15, 16, 17, 18]]
    overlap = [[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 7], [1, 2, 3, 4, 5, 8]]
    a, b = probability.portfolio_exact(disjoint), probability.portfolio_exact(overlap)
    assert a["p_any_prize"] > b["p_any_prize"]


# ---------------------------------------------------------------- データ
def test_validate_detects_problems():
    df = make_df(50)
    assert validate(df) == []
    bad = df.copy()
    bad.loc[3, "n6"] = 44
    assert any("範囲外" in s for s in validate(bad))
    bad = df.drop(index=10).reset_index(drop=True)
    assert any("欠番" in s for s in validate(bad))
    bad = df.copy()
    bad.loc[5, "bonus"] = bad.loc[5, "n1"]
    assert any("ボーナス" in s for s in validate(bad))


def test_real_data_if_present():
    p = Path(__file__).resolve().parents[1] / "data" / "draws.csv"
    if not p.exists():
        pytest.skip("no data")
    df = normalize(pd.read_csv(p))
    assert validate(df) == []
    # 第1回（2000-10-05）: 02 08 10 13 27 30 / ボーナス 39
    r = df.iloc[0]
    assert r["date"] == "2000-10-05"
    assert [int(r[c]) for c in NUM_COLS] == [2, 8, 10, 13, 27, 30] and int(r["bonus"]) == 39


# ---------------------------------------------------------------- リーク防止
@pytest.mark.parametrize("name", ["frequency", "ewma", "bayes", "gap", "cooccur", "ml_logistic", "ensemble"])
def test_models_no_future_leak(name):
    M = to_matrix(make_df(320, 1))
    t = 250
    W1 = models.REGISTRY[name](M)
    M2 = M.copy()
    M2[t:] = to_matrix(make_df(320, 99))[t:]  # t回目以降を差し替え
    W2 = models.REGISTRY[name](M2)
    np.testing.assert_allclose(W1[: t + 1], W2[: t + 1], rtol=1e-10, atol=1e-12)
    np.testing.assert_allclose(W1.sum(axis=1), 1.0)


# ---------------------------------------------------------------- 検定の妥当性（H0下で偽陽性率が名目通り）
def test_freq_chi2_calibrated_under_null():
    rng = np.random.default_rng(5)
    ps = [randomness.freq_chi2(randomness._mat(randomness.simulate_draws(rng, 300)))[1] for _ in range(400)]
    rate = np.mean(np.array(ps) < 0.05)
    assert 0.02 < rate < 0.09


def test_logscore_null_calibrated():
    rng = np.random.default_rng(7)
    w = rng.dirichlet(np.ones(43) * 5, size=1)[0]
    W = np.tile(w, (500, 1))
    zs = []
    for _ in range(200):
        M = randomness._mat(randomness.simulate_draws(rng, 500))
        s, mu, var = bt.log_score(W, M)
        zs.append((s - mu).sum() / np.sqrt(var.sum()))
    assert abs(np.mean(zs)) < 0.25 and 0.8 < np.std(zs) < 1.2


def test_adjust_monotone():
    holm, bh = randomness.adjust([0.001, 0.02, 0.04, 0.5])
    assert holm[0] == pytest.approx(0.004)
    assert all(bh <= holm + 1e-12)


# ---------------------------------------------------------------- 選定
def test_selection_constraints():
    past = {(1, 2, 3, 4, 5, 6)}
    cfg = json.loads((Path(__file__).resolve().parents[1] / "config.json").read_text())["selection"]
    for _ in range(20):
        tk, log = selection.select_tickets(past, cfg)
        assert len(tk) == 5 and len({tuple(t) for t in tk}) == 5
        for i in range(5):
            assert len(set(tk[i])) == 6 and all(1 <= x <= 43 for x in tk[i])
            assert not all(x <= 31 for x in tk[i])
            for j in range(i + 1, 5):
                assert len(set(tk[i]) & set(tk[j])) <= 1


def test_pattern_flags():
    c = np.array([[1, 2, 3, 4, 20, 40], [5, 10, 15, 20, 25, 30], [3, 13, 23, 33, 40, 41], [2, 9, 17, 25, 36, 42]])
    f = popularity.pattern_flags(c, None, {})
    assert f["連番4個以上"][0] and f["等差4項以上"][1] and f["全て5か7の倍数"][1]
    assert f["同一下一桁4個以上"][2]
    assert not any(v[3] for v in f.values())


# ---------------------------------------------------------------- 履歴
def test_history_append_only_and_tamper(tmp_path):
    pp, rp = tmp_path / "p.jsonl", tmp_path / "r.jsonl"
    history.record_prediction({"target_draw": 3, "tickets": [[1, 2, 3, 4, 5, 6]] * 1, "cost": 200}, pp)
    with pytest.raises(RuntimeError):
        history.record_prediction({"target_draw": 3, "tickets": [], "cost": 0}, pp)
    df = make_df(5)
    df.loc[2, NUM_COLS] = [1, 2, 3, 10, 11, 12]
    df.loc[2, "bonus"] = 40
    new = history.reconcile(df, 1000, pp, rp)
    assert new[0]["lines"][0]["matches"] == 3 and new[0]["payout"] == 1000
    assert history.verify_chain(pp)[0]
    txt = pp.read_text().replace('"cost":200', '"cost":100')
    pp.write_text(txt)
    assert not history.verify_chain(pp)[0]


def test_backtest_runs_small():
    df = make_df(400, 3)
    cfg = json.loads((Path(__file__).resolve().parents[1] / "config.json").read_text())
    cfg["backtest"]["seeds"] = [1, 2]
    old = models.GRID
    models.GRID = {"uniform": [{}], "frequency": [{"window": 50, "beta": 1.0}], "ewma": [{"half_life": 30, "beta": 1.0}],
                   "ml_logistic": [{"l2": 10.0}]}
    try:
        r = bt.run(df, cfg)
    finally:
        models.GRID = old
    res = r["results"].set_index("model")
    assert abs(res.loc["uniform", "z_logscore"]) < 1e-9
    assert "ensemble" in res.index
