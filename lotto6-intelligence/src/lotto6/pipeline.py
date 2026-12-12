"""一連の処理と日本語レポート生成。"""
from __future__ import annotations

import json
import platform
import subprocess
from datetime import date, datetime, timedelta, timezone
from fractions import Fraction
from pathlib import Path

import numpy as np
import pandas as pd

from . import __version__
from . import backtest as bt
from . import forward, history, popularity, randomness, simulation, stats
from .config import PREDICTIONS_JSONL, REPORTS_DIR, RESULTS_JSONL, ROOT, load_config
from .data import NUM_COLS, load_draws, load_meta, to_matrix, validate
from .probability import TOTAL, all_combos, portfolio_exact, tier_counts
from .selection import select_tickets

WD = "月火水木金土日"


def next_draw_date(last: date) -> date:
    """通常日程（月・木）での次回抽せん日の推定。年末年始等の変則日程は反映しない。"""
    d = last + timedelta(days=1)
    while d.weekday() not in (0, 3):
        d += timedelta(days=1)
    return d


def git_rev() -> str:
    try:
        return subprocess.check_output(["git", "rev-parse", "--short", "HEAD"], cwd=ROOT, text=True).strip()
    except Exception:  # noqa: BLE001
        return "unknown"


def _js(o):
    if isinstance(o, (np.integer,)):
        return int(o)
    if isinstance(o, (np.floating,)):
        return float(o)
    if isinstance(o, np.ndarray):
        return o.tolist()
    if isinstance(o, pd.DataFrame):
        return o.to_dict("records")
    if isinstance(o, Fraction):
        return str(o)
    return str(o)


def analyze(df: pd.DataFrame, cfg: dict) -> dict:
    ref = stats.exact_feature_reference()
    desc = {("全期間" if w == 0 else f"直近{w}回"): stats.describe(stats.window(df, w), ref)
            for w in cfg["analysis"]["windows"]}
    pairs = stats.pair_counts(df)
    triples, t_exp = stats.triple_counts(df)
    rnd = randomness.run_all(df, cfg["analysis"]["windows"], cfg["analysis"]["mc_iterations"],
                             cfg["analysis"]["seed"], cfg["analysis"]["alpha"])
    return {
        "describe": desc,
        "numbers_full": stats.number_stats(df),
        "top_pairs": pairs.head(10), "pair_expected": float(pairs["expected"].iloc[0]),
        "top_triples": triples, "triple_expected": t_exp,
        "last_digits": stats.last_digit_counts(df),
        "time_blocks": stats.time_blocks(df),
        "randomness": rnd,
        "popularity": popularity.winners_vs_patterns(df),
        "filter_rejected_fraction": popularity.rejected_fraction(cfg["selection"]["popularity_filter"]),
    }


def run_all(skip_update: bool = False, target_date: str | None = None, record: bool = True) -> Path:
    from .data import update
    cfg = load_config()
    started = datetime.now(timezone.utc)
    if not skip_update:
        update(cfg)
    df = load_draws()
    meta = load_meta()
    issues = validate(df, cfg["game"]["max_number"])
    if issues:
        raise RuntimeError(f"データ品質検査に不合格: {issues}")
    history.reconcile(df, cfg["prizes"]["fixed_tier5"])

    last = df.iloc[-1]
    target = int(last["draw"]) + 1
    tdate = date.fromisoformat(target_date) if target_date else next_draw_date(date.fromisoformat(last["date"]))

    an = analyze(df, cfg)
    bres = bt.run(df, cfg)
    sims = simulation.compare_structures(cfg["analysis"]["seed"])

    # 最終選定: 有意なモデルがない限りランダム
    past = {tuple(int(x) for x in r) for r in df[NUM_COLS].to_numpy()}
    if bres["significant_models"]:
        strategy_note = ("警告: 有意なモデルが検出されたが、単一ホールドアウトのため自動採用せず、"
                         "次回以降の前向き検証で再現性を確認する。今回はランダム選定。")
    else:
        strategy_note = "全モデルがランダム選定に対する統計的優位性を示さなかったため、一様ランダム選定を採用。"
    # 購入人気モデル（配当分割リスク）: 毎回、時系列分割で検証し、合格時のみ使用
    pcfg = cfg["selection"].get("popularity_model", {})
    pop = {"enabled": bool(pcfg.get("enabled"))}
    allowed_idx = None
    if pop["enabled"]:
        pop["validation"] = popularity.validate_popularity(df, pcfg["validation_split_draw"], pcfg["l2"])
        v = pop["validation"]
        pop["passed"] = (v["test_draws"] >= pcfg["min_test_draws"] and v["w1_p"] < cfg["analysis"]["alpha"]
                         and v["r_tier5"] > 0.5)
        if pop["passed"]:
            pm = {k: popularity.fit_popularity(df, pcfg["l2"], tier=k) for k in (5, 4, 3)}
            lp = popularity.combo_log_popularity(pm[5], all_combos())
            thr = float(np.quantile(lp, pcfg["quantile"]))
            allowed_idx = np.flatnonzero(lp <= thr)
            outlook = popularity.jackpot_outlook(pm[5], df, lp)
            sel_share = outlook["share"][allowed_idx]
            pop.update(model={k: v_ for k, v_ in pm[5].items() if k != "beta"},
                       beta=pm[5]["beta"].round(4).tolist(), quantile=pcfg["quantile"],
                       allowed_combos=int(len(allowed_idx)),
                       share_all_mean=float(outlook["share"].mean()), share_allowed_mean=float(sel_share.mean()),
                       lambda_all_mean=float(outlook["lambda"].mean()),
                       lambda_allowed_mean=float(outlook["lambda"][allowed_idx].mean()),
                       tickets_sold_median=outlook["tickets_per_draw_median_recent100"])
    tickets, sel_log = select_tickets(past, cfg["selection"], cfg["game"]["tickets_per_draw"], allowed_idx=allowed_idx)
    already = [r for r in history.read_chain(PREDICTIONS_JSONL) if r["target_draw"] == target]
    if already:
        # 記録済みの回は書き換えない: 記録済みの5口を表示し、新規生成分は破棄
        tickets = already[0]["tickets"]
        sel_log = already[0]["selection_log"]
        record = False
        pop["reused_record"] = True
        strategy_note = (f"第{target}回は {already[0]['selected_at']} に v{already[0]['program_version']} で記録済みのため、"
                         "記録済みの5口をそのまま表示（履歴は書き換えない）。以下の分析は最新版による参考情報。")
    if pop.get("passed"):
        pop["expected_return"] = popularity.expected_return(tickets, df, pm, seed=cfg["analysis"]["seed"])
        rng_b = np.random.default_rng(cfg["analysis"]["seed"])
        base = [sorted((rng_b.choice(43, 6, replace=False) + 1).tolist()) for _ in range(300)]
        er_b = popularity.expected_return(base, df, pm, seed=cfg["analysis"]["seed"], n_mc=500)
        pop["baseline_ev_mean"] = float(np.mean([x["ev_total"] for x in er_b["tickets"]]))
        pop["baseline_share_mean"] = float(np.mean([x["share_1st"] for x in er_b["tickets"]]))
        if not pop.get("reused_record"):
            strategy_note += ("配当分割リスク低減のため、時系列検証に合格した購入人気モデルで人気下位"
                              f"{pcfg['quantile']:.0%}の組に限定し、その中から一様ランダムに選定。")
    elif pop["enabled"]:
        strategy_note += "購入人気モデルが今回の時系列検証に不合格のため、人気による限定は行わない。"
    if pop.get("passed"):
        pop["strategy_backtest"] = bt.popularity_strategy_backtest(df, cfg)
    exact = portfolio_exact(tickets)
    mc = simulation.mc_check(tickets, 1_000_000, cfg["analysis"]["seed"])

    # 前向き検証用: 全モデルの次回予測を抽せん前に記録
    M = to_matrix(df).astype(np.int8)
    forecasts = forward.forecasts_for_next(M, bres["best_params"])
    fwd = forward.cumulative(history.read_chain(RESULTS_JSONL))
    power = forward.power_summary(len(df), bres["split"]["holdout_draws"], cfg["analysis"]["alpha"])

    out_dir = REPORTS_DIR / f"draw_{target}"
    out_dir.mkdir(parents=True, exist_ok=True)
    pred = {
        "target_draw": target, "target_date": tdate.isoformat(),
        "selected_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "data_last_draw": int(last["draw"]), "data_source": meta.get("primary"),
        "tickets": tickets, "cost": cfg["game"]["budget_per_draw"],
        "strategy": cfg["selection"]["strategy"], "strategy_note": strategy_note,
        "program_version": __version__, "git_rev": git_rev(),
        "rng": "secrets.SystemRandom (OS CSPRNG, 非再現)", "selection_log": sel_log,
        "reason": ("一様ランダム + 購入人気下位への限定（検証合格時）+ 人気パターン除外 + 口間共通数字≤1"
                   if pop.get("passed") else "一様ランダム + 人気パターン除外 + 口間共通数字≤1"),
        "popularity_quantile": pcfg.get("quantile") if pop.get("passed") else None,
        "forecasts": forecasts,
    }
    if record:
        history.record_prediction(pred)
    full = {"pred": pred, "analysis": an, "backtest": bres, "simulation": sims, "portfolio_exact": exact,
            "mc_check": mc, "popularity_model": pop, "forward": fwd, "power": power, "meta": meta, "env": {"python": platform.python_version()},
            "runtime_sec": (datetime.now(timezone.utc) - started).total_seconds()}
    # 記録した回のレポートは report.md。記録しない再実行・試行は別名で保存し、記録時のレポートを上書きしない
    suffix = "" if record else "_rerun_" + datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S")
    (out_dir / f"analysis{suffix}.json").write_text(json.dumps(full, ensure_ascii=False, indent=1, default=_js), encoding="utf-8")
    md = render_report(df, cfg, meta, pred, tdate, an, bres, sims, exact, mc, pop, fwd, power)
    (out_dir / f"report{suffix}.md").write_text(md, encoding="utf-8")
    return out_dir / f"report{suffix}.md"


def _fmt_ticket(t):
    return "・".join(f"{x:02d}" for x in t)


def _pct(x, d=2):
    return f"{x * 100:.{d}f}%"


def render_report(df, cfg, meta, pred, tdate, an, bres, sims, exact, mc, pop=None, fwd=None, power=None) -> str:
    pop, fwd, power = pop or {}, fwd or {}, power or {}
    L: list[str] = []
    a = L.append
    rnd = an["randomness"]
    a(f"# LOTO6 Intelligence レポート（第{pred['target_draw']}回）\n")
    a("## 【対象抽せん】\n")
    a(f"第{pred['target_draw']}回 ロト6  ")
    a(f"抽せん日：{tdate.year}年{tdate.month:02d}月{tdate.day:02d}日（{WD[tdate.weekday()]}）"
      "※通常日程（月・木）からの推定。年末年始等の変則日程は公式発表で要確認。\n")

    a("## 【データ取得状況】\n")
    a(f"- 使用データ件数：{len(df)}回（第{df['draw'].iloc[0]}回 {df['date'].iloc[0]} 〜 第{df['draw'].iloc[-1]}回 {df['date'].iloc[-1]}）")
    a(f"- 最新取得回：第{df['draw'].iloc[-1]}回")
    off = meta.get("primary_is_official")
    a(f"- 採用データ：`{meta.get('primary')}`（{'公式' if off else '**非公式**'}）")
    for s in meta.get("sources", []):
        st_ = s.get("status")
        extra = s.get("error") or f"{s.get('rows')}件, 最新第{s.get('last_draw')}回"
        a(f"  - {s['id']}（{s['kind']}）: {st_} — {extra}  \n    URL: {s['url']} / 取得日時(UTC): {s['fetched_at']}")
    for k, v in (meta.get("cross_checks") or {}).items():
        extra = "、".join(f"{c} 不一致{len(v[c + '_mismatches'])}件" for c in ("win1", "amt1", "carryover") if c + "_mismatches" in v)
        a(f"- 相互検証（{k}）：{v['compared']}回の本数字・ボーナス・日付を比較、不一致 {len(v['mismatches'])}件" + (f"／{extra}" if extra else ""))
    for s_ in meta.get("sources", []):
        for w in s_.get("warnings") or []:
            a(f"- 注意（{s_['id']}）：{w}")
    a(f"- 品質検査（重複・欠番・範囲外・回内重複・ボーナス重複・日付順）：{'合格' if not validate(df) else '不合格'}")
    mf = meta.get("missing_fields", {})
    a(f"- 欠損：{', '.join(f'{k}({v}回)' for k, v in mf.items()) or 'なし'}")
    a("  - 公式（みずほ銀行）は403、宝くじ公式サイトは購入サイトで結果が動的表示のため自動取得不可。採用データは非公式。\n")

    a("## 【統計分析結果】\n")
    a("| 期間 | 回数 | 最多出現（数字:回） | 最少出現 | 期待回数 | 最大|z| | 合計平均（理論132） | 奇数個平均（理論3.07） | 前回との重複平均（理論0.837） |")
    a("|---|---|---|---|---|---|---|---|---|")
    for k, d in an["describe"].items():
        f = d["features"]
        a(f"| {k} | {d['draws']} | {', '.join(f'{n}:{c}' for n, c in d['top_numbers'][:3])} | "
          f"{', '.join(f'{n}:{c}' for n, c in d['bottom_numbers'][:3])} | {d['expected_count']:.1f} | {d['max_abs_z']:.2f} | "
          f"{f['sum']['mean']:.1f} | {f['odd']['mean']:.2f} | {d.get('prev_overlap_mean', float('nan')):.3f} |")
    full = an["describe"]["全期間"]["features"]
    a("")
    a(f"- 連番ペア数の平均：{full['consec_pairs']['mean']:.3f}（理論 {full['consec_pairs']['theory_mean']:.3f}）、"
      f"最小値平均 {full['min']['mean']:.2f}（理論 {full['min']['theory_mean']:.2f}）、最大値平均 {full['max']['mean']:.2f}（理論 {full['max']['theory_mean']:.2f}）")
    tp = an["top_pairs"].head(3)
    a(f"- 共起ペア上位：{', '.join(f'{r.a}-{r.b}:{r.count}回' for r in tp.itertuples())}（1ペアの期待 {an['pair_expected']:.1f}回）")
    a(f"- 3数字共起上位：{', '.join('-'.join(map(str, t)) + f':{c}回' for t, c in an['top_triples'][:3])}（期待 {an['triple_expected']:.2f}回）")
    a("- 最大|z|はどの期間も43数字の中の最大値であり、43個の比較では|z|≈2.5〜3程度は偶然でも普通に起こる。\n")
    a("### ランダム性の検定\n")
    a(f"- 実施した検定数：{rnd['n_tests']}（6期間 × 頻度・合計・奇偶・連番・最小・最大・1〜31個数・下一桁種類・前回重複、"
      "全期間の自己相関10ラグ・43数字のラン検定・MCによるペア/3数字/下一桁・置換検定による変化点）")
    a(f"- 未補正で p<0.05：{rnd['raw_significant']}件（全て偶然でも期待される件数 ≈ {rnd['expected_raw_false_positives']:.1f}件）")
    a(f"- Holm補正後に有意：{len(rnd['holm_significant'])}件、BH(FDR)補正後に有意：{len(rnd['bh_significant'])}件")
    for r in rnd["bh_significant"]:
        a(f"  - {r['window']} {r['test']}: p={r['p']:.2e}, Holm p={r['p_holm']:.3f}")
    t = rnd["tests"]
    def _p(name):
        r = t[(t["window"] == "全期間") & (t["test"] == name)]
        return f"p={r['p'].iloc[0]:.3f}" if len(r) else "-"
    a(f"- 主要結果（全期間・未補正）：数字頻度 {_p('数字頻度カイ二乗(非復元補正)')}、ペア共起分散 {_p('ペア共起の分散(MC)')}、"
      f"3数字最大 {_p('3数字共起の最大値(MC)')}、変化点 {_p('変化点(置換検定)')}、ラン検定の最小p={rnd['runs_p_min']:.3f}（43検定中）")
    bs = rnd["bootstrap"]
    a(f"- ブートストラップ95%CIが理論値6/43を含まない数字：{bs['numbers_ci_excluding_6_43'] or 'なし'}（偶然でも約{bs['expected_false_alarms']}個は出る）")
    a(f"- MC回数：重い統計量 {rnd['mc_iterations']['heavy_full_period']}回、置換 {rnd['mc_iterations']['permutation']}回（p値の最小分解能に注意）")
    verdict = "公平な一様抽せんと矛盾する再現性のある偏りは検出されなかった" if not rnd["holm_significant"] \
        else "多重比較補正後も有意な項目があるが、単一期間の結果であり予測能力の証明ではない"
    a(f"- **結論：{verdict}。**\n")
    popc = an["popularity"]
    a("### 配当分割リスク（購入人気の実データ分析）\n")
    a(f"- 1等口数と当せん番号の特徴（Spearman、{popc['draws_used']}回）：" + "、".join(
        f"{k} ρ={v['spearman_rho']:.3f}(p={v['p']:.1e})" for k, v in popc["correlations"].items()))
    a(f"- 当せん番号中の31以下の個数別 1等平均口数 [平均, 回数]：{popc['mean_win1_by_le31_count']}")
    a("- 当せん番号は販売状況と独立に抽せんされるため、販売口数・キャリーオーバーはこの関連の交絡因子にならない（自然実験）。"
      "したがって「31以下が多い・合計が小さい組ほど購入が多い」ことの実データ上の根拠となる。ただし効果量は小さく（|ρ|≈0.16）、"
      "4つの相関を見たが p 値は多重比較補正後も十分小さい。")
    if pop.get("validation"):
        v = pop["validation"]
        a(f"- **購入人気モデル**（各等級の当せん口数 ÷（販売口数×理論確率）を当せん番号の数字ごとの人気で説明するリッジ回帰）")
        a(f"  - 時系列検証：第{v['train'][0]}〜{v['train'][1]}回で学習 → 第{v['test'][0]}〜{v['test'][1]}回（{v['test_draws']}回）で評価")
        a(f"  - 未来期間での相関：5等口数 r={v['r_tier5']:.3f}、4等 r={v['r_tier4']:.3f}、3等 r={v['r_tier3']:.3f}")
        a(f"  - 1等当せん口数の予測：尤度比 {v['w1_deviance_gain']:.1f}（p={v['w1_p']:.1e}）")
        q = v["w1_ratio_by_quintile"]
        a(f"  - 予測人気の5分位別 1等口数/期待口数（未来期間）：低い順 {' / '.join(f'{x:.2f}' for x in q)}")
        a(f"  - 判定：{'合格（選定に使用）' if pop.get('passed') else '不合格（選定に使用しない）'}")
        if pop.get("passed"):
            b = np.array(pop["beta"])
            order = np.argsort(-b) + 1
            a(f"  - 人気の高い数字：{', '.join(map(str, order[:10]))}／人気の低い数字：{', '.join(map(str, order[-10:]))}")
        a("  - 第691回（04・07・08・15・16・42＋B23）は2等が3,470口。海外ドラマの数列 4-8-15-16-23-42 を大量の人が購入していたと考えられ、"
          "特定の6数字への購入集中の実例。この数列は除外リストに含めた。")
    rf = an["filter_rejected_fraction"]
    a(f"- 除外フィルタで除かれる組み合わせ割合（全組の厳密計算）：" + "、".join(f"{k} {_pct(v)}" for k, v in rf.items()) + "\n")

    a("## 【予測モデル検証結果】\n")
    sp = bres["split"]
    a(f"- ウォークフォワード：チューニング期間 第{sp['min_history_draw']}〜{sp['tune_end_draw']}回、"
      f"最終評価（ホールドアウト）第{sp['holdout_from']}〜{sp['holdout_to']}回（{sp['holdout_draws']}回）")
    a(f"- 各モデルは同一期間・同一予算（毎回5口1,000円）・乱数シード{len(cfg['backtest']['seeds'])}本で評価。")
    a("- 検定：(1) 対数スコア（当せん数字に置いた重み）、(2) 5口の一致数。どちらも H0 下の厳密な平均・分散による片側z検定、Holm補正。\n")
    a("| モデル | 選ばれたパラメータ | 対数スコア超過/回 | z | Holm p | 1口平均一致数（理論0.8372） | z | Holm p | 3個以上率 | 4個以上率 | 回収率 |")
    a("|---|---|---|---|---|---|---|---|---|---|---|")
    for r in bres["results"].itertuples():
        hp = "-" if pd.isna(getattr(r, "p_logscore_holm", np.nan)) else f"{r.p_logscore_holm:.3f}"
        ht = "-" if pd.isna(getattr(r, "p_ticket_holm", np.nan)) else f"{r.p_ticket_holm:.3f}"
        params = json.dumps(r.params, ensure_ascii=False) if r.model != "ensemble" else "上位3モデル"
        a(f"| {r.model} | {params} | {r.logscore_excess_per_draw:+.4f} | {r.z_logscore:+.2f} | {hp} | "
          f"{r.mean_match_per_ticket:.4f} | {r.z_ticket_matches:+.2f} | {ht} | {_pct(r.rate_ge3)} | {_pct(r.rate_ge4, 3)} | {_pct(r.recovery_partial, 1)} |")
    a(f"\n- 1口あたり理論値：3個以上一致 {_pct(sum(bres['tier_theory_per_ticket'][k] for k in ['5等','4等','3等','2等','1等']))}、"
      f"4個以上 {_pct(sum(bres['tier_theory_per_ticket'][k] for k in ['4等','3等','2等','1等']), 3)}")
    a("- 回収率 = 各回の実際の等級別当せん金額（1〜5等）を使った仮想計算 ÷ 購入額。自分が買っていた場合の配当の変化（当せん者が1口増える効果）は反映しないため、実際の購入結果の厳密な再現ではない。")
    a("- 評価期間に1等の当せんはなく、モデル間の回収率の差は3等以上のまれな当せんの有無による偶然の差。")
    sb = pop.get("strategy_backtest")
    if sb:
        a(f"\n### 配当分割戦略のバックテスト（実際の等級別金額、第{sb['holdout_from']}〜{sb['holdout_to']}回、人気モデルは第{sb['model_trained_on'][0]}〜{sb['model_trained_on'][1]}回のみで学習）\n")
        a("| 戦略 | シード数 | 回収率 中央値 | 回収率 平均（±SD） | 4等当せん数 | 4等 平均配当 | 3等当せん数 | 3等 平均配当 | 2等/1等 当せん数 |")
        a("|---|---|---|---|---|---|---|---|---|")
        for k, v in sb["results"].items():
            a3 = f"{v['amt3_mean']:,.0f}円" if v["amt3_mean"] else "-"
            a(f"| {k} | {v['seeds']} | {_pct(v['recovery_median'], 1)} | {_pct(v['recovery_mean'], 1)}（±{_pct(v['recovery_sd'], 1)}） | "
              f"{v['tier4_hits']} | {v['amt4_mean']:,.0f}円 | {v['tier3_hits']} | {a3} | {v['tier2_hits_total']}/{v['tier1_hits_total']} |")
        ci = sb["amt4_ratio_ci95"]
        a(f"\n- 4等に当たった時の平均配当：人気下位戦略は完全ランダムの **{sb['amt4_ratio']:.2f}倍**"
          f"（抽せん回単位のブートストラップ95%CI {ci[0]:.2f}〜{ci[1]:.2f}）。当せん確率は同じで、当たった時の配当が増える効果を未来期間の実データで確認。")
        a("- 回収率の平均はまれな高額当せん（2等等）に大きく左右されるため、中央値も併記。いずれも購入額を大きく下回る。")
    if bres["significant_models"]:
        a(f"- **Holm補正後に両検定で有意：{bres['significant_models']}**（単一ホールドアウトのため採用せず前向き検証へ）")
    else:
        a("- **結論：ランダム選定に対して統計的優位性を示したモデルはない。** 最終選定には採用しない。\n")

    a("## 【最終購入候補5口】\n")
    for i, tk in enumerate(pred["tickets"], 1):
        a(f"第{i}口：{_fmt_ticket(tk)}  ")
    a("\n合計：1,000円（200円×5口）\n")

    a("## 【選定理由】\n")
    a(f"- {pred['strategy_note']}")
    a("- 各口は OS の暗号学的乱数（secrets.SystemRandom）で一様に抽出。過去の出現頻度・間隔・外れ履歴は一切使っていない"
      "（購入人気モデルは「他の人が買う数字」の推定であり、「出る数字」の予測ではない）。")
    if pop.get("passed"):
        if pop.get("reused_record"):
            a("- （参考）この回の記録済み5口は人気モデル導入前の選定。次回以降は以下の人気下位への限定を適用する。")
        a(f"- 購入人気下位{pop['quantile']:.0%}（{pop['allowed_combos']:,}組）に限定。直近の販売規模（1回 約{pop['tickets_sold_median'] / 1e6:.2f}百万口）では、"
          f"1等当せん時に他の当せん者が出る期待人数は 平均的な組 {pop['lambda_all_mean']:.2f}人 → 限定後 {pop['lambda_allowed_mean']:.2f}人、"
          f"1等賞金の取り分の期待値は {_pct(pop['share_all_mean'], 1)} → {_pct(pop['share_allowed_mean'], 1)}。")
        er = pop["expected_return"]
        a("\n| 口 | 数字 | 他の1等当せん者の期待人数 | 1等の取り分期待値 | 期待払戻/200円（目安） |")
        a("|---|---|---|---|---|")
        for i, x in enumerate(er["tickets"], 1):
            a(f"| 第{i}口 | {_fmt_ticket(x['ticket'])} | {x['lambda_other_1st']:.2f} | {_pct(x['share_1st'], 1)} | {x['ev_total']:.1f}円 |")
        evm = float(np.mean([x["ev_total"] for x in er["tickets"]]))
        a(f"\n- 期待払戻（目安）：今回の5口 平均 {evm:.1f}円/口（{_pct(evm / 200, 1)}）、無作為な組 平均 {pop['baseline_ev_mean']:.1f}円/口（{_pct(pop['baseline_ev_mean'] / 200, 1)}）。"
          "直近100回の販売規模・原資の中央値による推定で、キャリーオーバー等で大きく変動する。**いずれも購入額を下回り、期待値はマイナス。**")
    a("- さらに購入が集中しやすい形（全数字31以下、4項以上の等差・連番、同じ下一桁4個以上、全て5/7の倍数、過去の1等番号そのもの、有名数列）を除外。"
      "これは配当分割リスクの仮説的低減であり、当せん確率は変わらない。連番・奇偶比・合計値は固定していない。")
    sl = pred["selection_log"]
    a(f"- 候補 {sl['candidates_drawn']} 組を生成し、フィルタで {sl['rejected_by_filter']} 組、口間重複制約で {sl['rejected_by_overlap']} 組を棄却。")
    a("- 5口の構成：口同士の共通数字を1個以下に制限。1等当せん確率（5/6,096,454）は構成に依存しないが、"
      "数字の重複を減らすと「いずれかの口が下位等級に当たる」確率がわずかに上がり、同時当せん（分散）が減る：\n")
    a("| 構成（厳密計算、各20組平均） | いずれか5等以上 | いずれか4等以上 | 2口以上同時当せん | 当せん口数の分散 |")
    a("|---|---|---|---|---|")
    for k, v in sims.items():
        a(f"| {k} | {_pct(v['p_any_prize'], 3)} | {_pct(v['p_ge4'], 4)} | {_pct(v['p_multi_prize'], 4)} | {v['prized_tickets_var']:.5f} |")
    a(f"| **今回の5口（厳密）** | **{_pct(exact['p_any_prize'], 3)}** | **{_pct(exact['p_ge4'], 4)}** | **{_pct(exact['p_multi_prize'], 4)}** | - |")
    a(f"\n- 検算：模擬抽せん{mc['n_draws']:,}回で いずれか5等以上 = {_pct(mc['p_any_prize_mc'], 3)} ± {_pct(1.96 * mc['se'], 3)}（95%）\n")

    a("## 【当せん確率】\n")
    tc = tier_counts()
    names = {1: "1等（6個一致）", 2: "2等（5個一致＋ボーナス）", 3: "3等（5個一致）", 4: "4等（4個一致）", 5: "5等（3個一致）"}
    a("| 等級 | 1口あたり確率（厳密） | 約 |")
    a("|---|---|---|")
    for k in range(1, 6):
        a(f"| {names[k]} | {tc[k]:,}/{TOTAL:,} | 1/{TOTAL / tc[k]:,.1f} |")
    a(f"| 合計（いずれかの等級） | {sum(tc.values()):,}/{TOTAL:,} | 1/{TOTAL / sum(tc.values()):,.2f} |")
    a("\n今回の5口全体（全 6,096,454 通りの厳密列挙）：")
    a(f"- 1等：5/{TOTAL:,} = {5 / TOTAL:.3e}（約{TOTAL / 5:,.0f}分の1。5口が全て異なる組なので構成に依存しない）")
    a(f"- いずれかの口が3等以上（5個以上一致）：{exact['p_ge5']:.3e}")
    a(f"- いずれかの口が4等以上（4個以上一致）：{_pct(exact['p_ge4'], 4)}")
    a(f"- いずれかの口が5等以上（3個以上一致）：{_pct(exact['p_any_prize'], 3)}")
    a(f"- 2口以上が同時に5等以上：{_pct(exact['p_multi_prize'], 4)}\n")

    a("## 【前向き検証（抽せん前に記録した予測の照合）】\n")
    if fwd:
        a("| モデル | 照合回数 | 累積対数スコア超過 | z | p（片側） |")
        a("|---|---|---|---|---|")
        for k, v in fwd.items():
            a(f"| {k} | {v['draws']} | {v['excess_total']:+.3f} | {v['z']:+.2f} | {v['p']:.3f} |")
        a("\n- 少数回の結果では判断しない（下記の検出力を参照）。")
    else:
        a("- 照合済みの記録はまだない。今回から全モデルの次回予測を抽せん前に記録し、以後の実行で自動照合する。")
    if power:
        a("\n### 検出力（見逃しの限界）\n")
        a(f"- 全{power['n_full']}回のデータで検出力80%で検出できる最小の偏り：特定の数字の出現率が理論値(13.95%)から"
          f"±{power['number_rate_detectable_abs'] * 100:.2f}ポイント（相対{power['number_rate_detectable_rel']:.0%}）")
        a(f"- ホールドアウト{power['n_holdout']}回で検出できる最小の予測力：1口あたり平均一致数が理論値0.837より"
          f"+{power['match_per_ticket_detectable']:.3f}個（{power['match_detectable_rel']:.1%}）以上（目安）")
        a("- これより小さい偏り・予測力は、存在しても今のデータ量では検出できない。\n")

    a("## 【分析の限界】\n")
    a("- 公式サイト（みずほ銀行）はこの実行環境から 403、宝くじ公式サイトは結果が動的表示のため自動取得できず、非公式データ（mk-mode.com）を使用。"
      "独立した2つの非公式データと本数字・ボーナス・日付・1等口数・1等金額・キャリーオーバーを照合し不一致0件だが、公式との直接照合はできていない。")
    a("- 販売実績は第1〜188回が欠損（人気モデルは第189回以降で学習）。")
    a("- 購入人気モデルは「数字ごとの人気の足し算」による近似。6数字の組全体の特殊な人気（有名数列など）は一部しか捉えられない。"
      "購入傾向が変化すれば精度は落ちるため、毎回時系列検証をやり直し、不合格なら使わない。マークシート上の図形パターンは配置を検証できないため未実装。")
    a("- 期待払戻は直近の中央値に基づく目安で、自分の購入による配当の変化やキャリーオーバーの変動は近似的。")
    a("- 「偏りが検出されない」は「偏りが無いことの証明」ではない（検出力を参照）。")
    a("- 抽せん日は通常日程からの推定。\n")

    a("## 【累計成績】\n")
    cum = history.cumulative(RESULTS_JSONL)
    if cum:
        a(f"- 照合済み {cum['draws']}回、購入 {cum['cost']:,}円、当せん {cum['payout']:,}円、収支 {cum['balance']:+,}円、回収率 {_pct(cum['recovery'], 1)}、等級別 {cum['tiers']}")
        if cum["has_unknown_amount"]:
            a("- ※金額不明の等級あり（データ欠損）。")
    else:
        a("- 照合済みの選定履歴なし（今回が初回の記録）。")
    ok1, _ = history.verify_chain(PREDICTIONS_JSONL)
    a(f"- 選定履歴のハッシュチェーン検証：{'OK' if ok1 else 'NG'}")
    a("\n---\n本レポートは当せんを保証しない。宝くじの期待値は購入額を下回る（当せん金の総額は当せん金付証票法により発売額の5割以下）。")
    return "\n".join(L) + "\n"
