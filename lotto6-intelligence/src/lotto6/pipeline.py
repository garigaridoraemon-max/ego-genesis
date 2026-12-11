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
from . import history, popularity, randomness, simulation, stats
from .config import PREDICTIONS_JSONL, REPORTS_DIR, RESULTS_JSONL, ROOT, load_config
from .data import NUM_COLS, load_draws, load_meta, validate
from .probability import TOTAL, portfolio_exact, tier_counts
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
    tickets, sel_log = select_tickets(past, cfg["selection"], cfg["game"]["tickets_per_draw"])
    exact = portfolio_exact(tickets)
    mc = simulation.mc_check(tickets, 1_000_000, cfg["analysis"]["seed"])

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
        "reason": "一様ランダム + 人気仮説パターン除外 + 口間共通数字≤1（下位等級の当せん機会を分散）",
    }
    if record:
        history.record_prediction(pred)
    full = {"pred": pred, "analysis": an, "backtest": bres, "simulation": sims, "portfolio_exact": exact,
            "mc_check": mc, "meta": meta, "env": {"python": platform.python_version()},
            "runtime_sec": (datetime.now(timezone.utc) - started).total_seconds()}
    (out_dir / "analysis.json").write_text(json.dumps(full, ensure_ascii=False, indent=1, default=_js), encoding="utf-8")
    md = render_report(df, cfg, meta, pred, tdate, an, bres, sims, exact, mc)
    (out_dir / "report.md").write_text(md, encoding="utf-8")
    return out_dir / "report.md"


def _fmt_ticket(t):
    return "・".join(f"{x:02d}" for x in t)


def _pct(x, d=2):
    return f"{x * 100:.{d}f}%"


def render_report(df, cfg, meta, pred, tdate, an, bres, sims, exact, mc) -> str:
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
        a(f"- 相互検証（{k}）：{v['compared']}回を比較、不一致 {len(v['mismatches'])}件")
    a(f"- 品質検査（重複・欠番・範囲外・回内重複・ボーナス重複・日付順）：{'合格' if not validate(df) else '不合格'}")
    mf = meta.get("missing_fields", {})
    a(f"- 欠損：{', '.join(f'{k}({v}回)' for k, v in mf.items()) or 'なし'}")
    a("  - 2〜5等の当せん口数・金額、販売実績は採用データに含まれない。回収率計算は1等実額と5等固定額（1,000円）のみ。\n")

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
    pop = an["popularity"]
    a("### 配当分割リスク（探索的）\n")
    a(f"- 1等口数と当せん番号の特徴（Spearman、{pop['draws_used']}回）：" + "、".join(
        f"{k} ρ={v['spearman_rho']:.3f}(p={v['p']:.1e})" for k, v in pop["correlations"].items()))
    a(f"- 当せん番号中の31以下の個数別 1等平均口数 [平均, 回数]：{pop['mean_win1_by_le31_count']}")
    a("- 当せん番号は販売状況と独立に抽せんされるため、販売口数・キャリーオーバーはこの関連の交絡因子にならない（自然実験）。"
      "したがって「31以下が多い・合計が小さい組ほど購入が多い」ことの実データ上の根拠となる。ただし効果量は小さく（|ρ|≈0.16）、"
      "個々の組の購入口数や重複確率は推定できない。4つの相関を見たが p 値は多重比較補正後も十分小さい。")
    rf = an["filter_rejected_fraction"]
    a(f"- 除外フィルタで除かれる組み合わせ割合（全組の厳密計算）：" + "、".join(f"{k} {_pct(v)}" for k, v in rf.items()) + "\n")

    a("## 【予測モデル検証結果】\n")
    sp = bres["split"]
    a(f"- ウォークフォワード：チューニング期間 第{sp['min_history_draw']}〜{sp['tune_end_draw']}回、"
      f"最終評価（ホールドアウト）第{sp['holdout_from']}〜{sp['holdout_to']}回（{sp['holdout_draws']}回）")
    a(f"- 各モデルは同一期間・同一予算（毎回5口1,000円）・乱数シード{len(cfg['backtest']['seeds'])}本で評価。")
    a("- 検定：(1) 対数スコア（当せん数字に置いた重み）、(2) 5口の一致数。どちらも H0 下の厳密な平均・分散による片側z検定、Holm補正。\n")
    a("| モデル | 選ばれたパラメータ | 対数スコア超過/回 | z | Holm p | 1口平均一致数（理論0.8372） | z | Holm p | 3個以上率 | 4個以上率 | 部分回収率 |")
    a("|---|---|---|---|---|---|---|---|---|---|---|")
    for r in bres["results"].itertuples():
        hp = "-" if pd.isna(getattr(r, "p_logscore_holm", np.nan)) else f"{r.p_logscore_holm:.3f}"
        ht = "-" if pd.isna(getattr(r, "p_ticket_holm", np.nan)) else f"{r.p_ticket_holm:.3f}"
        params = json.dumps(r.params, ensure_ascii=False) if r.model != "ensemble" else "上位3モデル"
        a(f"| {r.model} | {params} | {r.logscore_excess_per_draw:+.4f} | {r.z_logscore:+.2f} | {hp} | "
          f"{r.mean_match_per_ticket:.4f} | {r.z_ticket_matches:+.2f} | {ht} | {_pct(r.rate_ge3)} | {_pct(r.rate_ge4, 3)} | {_pct(r.recovery_partial, 1)} |")
    a(f"\n- 1口あたり理論値：3個以上一致 {_pct(sum(bres['tier_theory_per_ticket'][k] for k in ['5等','4等','3等','2等','1等']))}、"
      f"4個以上 {_pct(sum(bres['tier_theory_per_ticket'][k] for k in ['4等','3等','2等','1等']), 3)}")
    a("- 部分回収率 = （5等×1,000円 + 1等実額）÷ 購入額。2〜4等の金額が欠損のため実際より低く、モデル間比較にのみ使う。実際に購入した場合の配当の再現ではない。")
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
    a("- 各口は OS の暗号学的乱数（secrets.SystemRandom）で 43個から6個を一様に抽出。過去の頻度・間隔・外れ履歴は一切使っていない。")
    a("- 人気が集中すると推定される形（全数字31以下、4項以上の等差・連番、同じ下一桁4個以上、全て5/7の倍数、過去の1等番号そのもの）のみ除外。"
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

    a("## 【分析の限界】\n")
    a("- 公式サイト（みずほ銀行）はこの実行環境から 403 で拒否されたため、非公式の公開データ（GitHub、上流は mk-mode.com のCSV）を使用。"
      "独立した別の非公式データと第1〜2157回で照合し不一致0件だが、公式との直接照合はできていない。")
    a("- 2〜5等の当せん口数・金額と販売実績は未取得。回収率は部分的な仮想計算。")
    a("- 購入者の数字選択データは非公開のため、人気パターンは仮説。重複確率は数値化していない。マークシート上の幾何学パターンは配置を検証できないため未実装。")
    a("- 検定の検出力には限界がある（約2,000回のデータでは小さな偏りは検出できない）。「偏りが検出されない」は「偏りが無いことの証明」ではない。")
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
