# LOTO6 Intelligence System

日本のロト6（1〜43から6個、毎回5口・1,000円）を対象にした、検証可能な統計分析・数字選定システム。

**前提:** 公平な抽せんである限り、全 6,096,454 通りの組み合わせの1等当せん確率は等しい。
本システムは当せんを予測・保証するものではなく、「予測できると称する手法が本当にランダムより良いか」を
厳密に検証し、その結果に基づいて最も合理的な5口（現状は透明な一様ランダム＋配当分割リスクの仮説的低減）を選ぶ。

## セットアップ
```bash
cd lotto6-intelligence
pip install -r requirements.txt
python -m pytest -q
python main.py all            # 取得→検査→照合→分析→バックテスト→シミュレーション→選定→記録→レポート
python main.py status         # データ・履歴・累計成績
```

## 構成
| パス | 内容 |
|---|---|
| `main.py` | CLI |
| `config.json` | ゲーム条件・データ取得元・分析/バックテスト/選定の設定 |
| `src/lotto6/data.py` | 取得（公式→非公式ミラー）、正規化、品質検査、相互検証、手動CSV取込 |
| `src/lotto6/probability.py` | 厳密確率（等級確率、全組列挙による5口構成の成績分布、一致数の厳密な平均・分散） |
| `src/lotto6/stats.py` | 記述統計（頻度・間隔・ペア/3数字共起・奇偶・合計・最小/最大・連番・下一桁・数字帯・前回重複・時系列） |
| `src/lotto6/randomness.py` | ランダム性検定（非復元補正カイ二乗、厳密分布GOF、自己相関、ラン検定、MC、置換検定、ブートストラップ、変化点、Holm/BH補正） |
| `src/lotto6/models.py` | 研究対象モデル（一様、頻度、時系列重み、ベイズ、間隔、共起、ロジスティック回帰、アンサンブル） |
| `src/lotto6/backtest.py` | ウォークフォワード（チューニング/ホールドアウト分離、複数シード、厳密帰無分布のz検定、Holm補正） |
| `src/lotto6/simulation.py` | 5口の重複構成による下位等級・同時当せん・分散の比較（厳密列挙＋MC検算） |
| `src/lotto6/popularity.py` | 配当分割リスク（人気仮説パターン、1等口数との関連の検証） |
| `src/lotto6/selection.py` | 最終5口（OS CSPRNG による一様ランダム＋除外フィルタ＋口間重複制約） |
| `src/lotto6/history.py` | 追記専用・ハッシュチェーンの選定履歴と自動照合、累計成績 |
| `data/` | `draws.csv`（正規化データ）、`source_meta.json`（取得元・日時・ハッシュ・欠損）、`raw/` |
| `reports/draw_XXXX/` | `report.md`（日本語レポート）、`analysis.json`（全結果） |
| `history/` | `predictions.jsonl`, `results.jsonl`, `CHANGELOG.md` |

## 制約
- 公式サイトがクラウド環境から 403 のため、非公式公開データを相互検証して使用。公式CSVは `import-csv` で取込可能。
- 2〜5等の口数・金額、販売実績は未取得。
- 購入者の数字選択データは非公開。人気パターンは仮説（1等口数との関連のみ実データで検証）。
