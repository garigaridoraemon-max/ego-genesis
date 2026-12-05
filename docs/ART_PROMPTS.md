# EGO GENESIS — イラスト制作指示書（v0.1）

状態：**未生成**。この環境には画像生成AIが接続されていないため、以下の画像はまだ1枚も作られていません。
ゲーム内では該当部分に「ILLUSTRATION IN PRODUCTION（原画制作中）」と表示しています。

画像ができたら `assets/chars/001.webp` に置き、`js/data.js` の `art:null` を `art:'assets/chars/001.webp'` に変えるだけで、
カード・図鑑・召喚演出・共有画像のすべてに自動で反映されます。

---

## 共通スタイル指定（100体すべてに付ける）

```
masterpiece digital fantasy card illustration, painterly semi-realistic anime style,
highly detailed rendering, dramatic rim lighting, volumetric god rays, intricate ornamental
costume detail, rich jewel-tone palette with antique gold accents, deep atmospheric
background with depth of field, dynamic composition, collectible card game key art,
portrait orientation 3:4, character centered in upper two thirds, no text, no logo,
no watermark, no frame, no border
```

ネガティブ（対応ツールのみ）：
```
text, letters, watermark, signature, frame, border, lowres, blurry, extra fingers,
deformed hands, extra limbs, cropped head, flat shading, 3d render, photo
```

推奨出力：1536×2048（3:4）以上 → WebP（品質85、長辺1600px）に変換して配置。

---

## 001 セラフィナ・ルクスノクト ／ 黎明と黄昏の熾天使（GENESIS）

```
[共通スタイル], a serene seraph woman with six wings — the three wings on her right are
radiant white-gold feathers glowing like dawn, the three on her left are obsidian crystal
feathers fading into violet dusk; long platinum hair drifting weightlessly, one eye pale gold
and one eye deep violet, gentle sorrowful smile, ornate white and gold choir vestments with
cracked black lacquer armor plates on the left side, a halo split into a bright gold half and
a dark eclipse half, holding a small glowing light to her chest with both hands, standing at
the boundary between a golden sunrise sky and a violet starry abyss, floating feathers of
both colors, divine and melancholic mood
```

---

## タイトル画面キービジュアル（任意・推奨）

```
[共通スタイル をベースに portrait 9:16 に変更], epic vista of a vast floating cathedral of
light above an abyss of stars, colossal glowing magic circle in the sky, silhouettes of many
different spirits (angel, dragon, mechanical being, small cute beast, cosmic entity)
emerging from beams of light, awe-inspiring scale, empty space in the center for a logo
```

---

## 生成手段の候補（どれも費用が発生するため、実行前に承認が必要）

| 手段 | 目安費用（100体＋予備） | 備考 |
|---|---|---|
| Google Gemini API（Imagen / Gemini画像生成） | 1枚 約3〜6円 → 合計 数百〜1,000円前後 | iPhoneからAPIキー取得可。この環境から通信可能。 |
| OpenAI 画像API | 1枚 約6〜25円 | 現在この環境から通信不可。設定変更が必要。 |
| 人間のイラストレーター | 1枚 数万円〜 | 最高品質・権利が明確。期間は数か月。 |

※ 価格は変動します。実行前に最新料金を確認してからご相談します。

## 修正で分かったコツ（2026-12-04）
- 直すときは「元の絵を添付＋その部分だけ直す」が最優先。ダメなら元のプロンプトで引き直し＋短い1文。
- 注意書きは長くしない（雰囲気が崩れる）。1〜2文に絞る。
- 腕・脚・翼・尾・頭の本数は数字で明記し「各肩/腰から生える」と書く。
- ポーズは単純に（ひねり・脚を大きく開く等は崩れやすい）。脚はそろえる。
- 長い武器は「まっすぐ1本」「画面からはみ出してOK」。太さも指定（細くなりがち）。
- colossal 等は人物が巨人化する。大きさは建物や頭との比較で指定。
- 小物の大きさも比較で指定（例: 頭の80%）。
- 背景の生き物は「1体・頭1つ」と明記。
- slender/long は細すぎ・長すぎになる。体型は「健康的・自然な比率」で。
- 通常キャラは露出が増えないよう衣装の覆いを明記。
- 顔が似ないように：顔の形・目の形と色・眉・肌・年齢・表情・ほくろ等の目印を毎回指定。「上を向いて目を細める赤い唇」のAI定番顔を避け、正面寄りの表情を指定する。

## X7 (pending) Lilith Eclipse — Fallen Seraph (LEGEND, planned id 109)
masterpiece fantasy collectible card game key art, painterly semi-realistic anime illustration, extremely detailed rendering, dramatic cinematic lighting with strong rim light, rich atmospheric background with depth, intricate costume and texture detail, vivid but harmonious colors, commercial-quality digital painting.
a breathtakingly seductive fallen angel woman in her late twenties with fair skin and Eastern European features, high sharp cheekbones, narrow upturned cat-like eyes with heterochromia — the left eye gold, the right eye crimson, a small beauty mark beside her lips, a slow knowing half-smile, long platinum blonde hair falling loosely over one shoulder, a cracked broken halo tilted above her head, six large black feathered wings spread behind her with a few white feathers still mixed in.
She wears an elegant off-shoulder white silk gown with a deep neckline and a high slit up one leg, the fabric slipping off one shoulder, gold chains wrapped loosely around her waist and arms. She reclines on the broken steps of a ruined heavenly cathedral, leaning back on one elbow, looking at the viewer through half-lidded eyes. Black feathers falling, shafts of light through shattered stained glass, black, white, gold and crimson palette, sinful and alluring.
Two arms, five fingers on each hand. Six wings, three on each side, all growing from her back.

## X8–X14 (2026-12-05, 修正版) 参考画像の顔立ち・雰囲気に寄せたオリジナル（ids 110–116）
共通の頭は各プロンプトに含めてある。

### 110 X8 ヴェノム・ローズ（夜の暗殺女帝）EPIC — 参考①
masterpiece fantasy collectible card game key art, painterly semi-realistic anime illustration, extremely detailed rendering, dramatic cinematic lighting with strong rim light, rich atmospheric background with depth, intricate costume and texture detail, vivid but harmonious colors, commercial-quality digital painting, portrait orientation 3:4, character centered, no text, no logo, no card frame.
an alluring woman assassin about 28 years old with fair skin and healthy natural proportions, a voluptuous figure, a sharp oval face with a slim jaw, slightly hooded ruby-red eyes with sharp outer corners, thin straight dark brows, glossy rose lips closed in a faint cool smile, a small mole on her right cheekbone, head tilted a little, looking straight at the viewer. Long silver-lavender hair in a high ponytail with side bangs. She wears a glossy black leather bodysuit with a deep plunging zip neckline, emerald-green panel accents, geometric cut-outs at the waist, long black gloves and black thigh-high boots. She stands on a moonlit gothic rooftop, legs together, one hand on her hip, the other hand holding one curved dagger down at her side, the dagger about as long as her forearm. Green and violet city lights below, light mist, black, emerald and silver palette.
Two arms growing from her shoulders, five fingers on each hand. One dagger.

### 111 X9 クロウリア（鴉翼の剣姫）LEGEND — 参考②
masterpiece fantasy collectible card game key art, painterly semi-realistic anime illustration, extremely detailed rendering, dramatic cinematic lighting with strong rim light, rich atmospheric background with depth, intricate costume and texture detail, vivid but harmonious colors, commercial-quality digital painting, portrait orientation 3:4, character centered, no text, no logo, no card frame.
a beautiful noble knight woman about 23 years old with fair skin and healthy natural proportions, a soft oval face, large round rose-red eyes, thin light brows, a faint blush, a calm aloof expression with closed lips, a small silver earring, looking straight at the viewer. Very long pale strawberry-blonde hair flowing down past her waist. Two large raven-black feathered wings grow from her back, one on each side. She wears a black lace-and-steel corset armor with an open neckline, a short layered black skirt with silver trim, black armored thigh-high greaves and a torn deep-blue cape. She stands with legs together, holding one straight black greatsword planted point-down in front of her, both hands resting on the pommel; the sword is as tall as her shoulder and as wide as her hand. Stormy night sky with a full moon behind her, black feathers drifting, black, silver and midnight-blue palette.
Two arms growing from her shoulders, five fingers on each hand. Two wings, one on each side of her back. One sword. No birds.

### 112 X10 アビスの女帝 ネフィラ（魔族の女帝）LEGEND — 参考③
masterpiece fantasy collectible card game key art, painterly semi-realistic anime illustration, extremely detailed rendering, dramatic cinematic lighting with strong rim light, rich atmospheric background with depth, intricate costume and texture detail, vivid but harmonious colors, commercial-quality digital painting, portrait orientation 3:4, character centered, no text, no logo, no card frame.
a dominant demon empress about 32 years old with warm tan skin and a voluptuous figure with healthy natural proportions, a strong oval face, pale ice-blue eyes with a confident gaze straight at the viewer, thick dark brows, a sly one-sided smirk, a small gold piercing on her lower lip, long wavy crimson-red hair, two curved black horns growing from her head, each about as long as her head. She sits upright on a throne of black bone and red velvet, knees together and legs angled to one side, one elbow on the armrest. She wears a black-and-gold armored bikini-style top with a high collar, a long crimson loincloth skirt with a side slit, gold arm bracers and black armored boots. Two female attendants in hooded white veils sit on the throne steps, one on each side, each with one head and two arms, faces partly hidden. Violet abyss light and floating embers behind the throne, black, crimson and gold palette.
The empress has two arms growing from her shoulders, five fingers on each hand, two horns. Exactly three people in total.

### 113 X11 焔将 ヴァルキア（業火の戦将）EPIC — 参考④（改訂7：ガーター削除・スカート少し長め・太もも細め・もみじ削除）
masterpiece fantasy collectible card game key art, painterly semi-realistic anime illustration, extremely detailed rendering, dramatic cinematic lighting with strong rim light, rich atmospheric background with depth, intricate costume and texture detail, vivid but harmonious colors, commercial-quality digital painting, portrait orientation 3:4, character centered, no text, no logo, no card frame.
a fierce woman general about 27 years old with pale skin, a slender model-like build with long thin legs, slim thighs, narrow hips and a small firm rear, eye-level camera, cowboy shot from head to mid-thigh, three-quarter back view with her head turned to look back at the viewer over her shoulder, a sharp face with high cheekbones, narrow half-lidded violet eyes, sharp brows, a cold calm expression with closed lips, a thin ember scar on her left shoulder, short choppy flame-red hair. She wears dark iron armor with an open back down to the small of her back, a scorched white miniskirt that hangs straight down at the back, the hem reaching down to the crease where her buttocks meet her thighs, covering almost all of her buttocks, only the very bottom edge of her buttocks barely visible below the hem, the back of the skirt not lifted and not torn, armored gauntlets and tall iron thigh-high boots with bare skin between the boots and the skirt, no garter belt, no garter straps. She holds one straight halberd upright beside her in one hand, the shaft straight and as thick as her wrist, wreathed in fire and extending out of the frame. A burning battlefield behind her with flying embers, sparks and drifting ash, no leaves, no plants, black, orange and red palette.
Two arms growing from her shoulders, five fingers on each hand. One halberd.

（ネガティブ欄がある場合）fully exposed buttocks, butt crack, crotch, thong, upskirt, lifted skirt, torn skirt back, garter belt, garter straps, suspenders, low angle, from below, thick thighs, wide hips, large buttocks, muscular thighs, maple leaves, autumn leaves, falling leaves

### 114 X12 砂漠の女帝 イシュメラ（黄金の玉座）LEGEND — 参考⑤
masterpiece fantasy collectible card game key art, painterly semi-realistic anime illustration, extremely detailed rendering, dramatic cinematic lighting with strong rim light, rich atmospheric background with depth, intricate costume and texture detail, vivid but harmonious colors, commercial-quality digital painting, portrait orientation 3:4, character centered, no text, no logo, no card frame.
a regal desert empress about 30 years old with light fair skin and a voluptuous figure with healthy natural proportions, a soft oval face, large gently drooping violet eyes lined with gold, thin arched brows, a calm knowing smile, one finger lightly touching her lower lip, a small gold dot jewel between her brows, glossy black hair in a straight shoulder-length bob with a golden sun-disc circlet, looking straight at the viewer. She sits upright on a throne of gold and turquoise stone, knees together and legs angled to one side, holding one golden scepter upright in her other hand, the scepter as tall as her shoulder. She wears a flowing white silk gown with a deep neckline and a high slit showing one leg, a jeweled gold collar, gold arm cuffs and gold sandals laced up the calf. Behind her, a sandstone hall with turquoise pillars and shafts of sunset light, gold, white and turquoise palette.
Two arms growing from her shoulders, five fingers on each hand. One scepter.

### 115 X13 リゼット・クリムゾン（紅糸の剣姫）EPIC — 参考⑥
masterpiece fantasy collectible card game key art, painterly semi-realistic anime illustration, extremely detailed rendering, dramatic cinematic lighting with strong rim light, rich atmospheric background with depth, intricate costume and texture detail, vivid but harmonious colors, commercial-quality digital painting, portrait orientation 3:4, character centered, no text, no logo, no card frame.
a spirited woman fencer about 21 years old with fair skin and healthy natural proportions, a soft heart-shaped face, large clear sky-blue eyes, light thin brows, a serious frown with closed lips, a small crystal hair ornament above her left ear, looking straight at the viewer. Long wavy rose-pink hair blowing in the wind. She raises one ornate rapier diagonally upward in one hand, arm extended to the side, the blade straight and unbroken, about as long as her arm, with a golden basket hilt. She wears a fitted sleeveless white-and-navy fencing dress with a low neckline and a high side slit, a short layered skirt with gold trim, silver armor on one shoulder, and white thigh-high stockings with boots, standing with legs together. Long red silk ribbons swirl around her, glowing red magic circles and broken crystal shards float in a windy pale-blue sky, white, navy, red and gold palette.
Two arms growing from her shoulders, five fingers on each hand. One rapier.

### 116 X14 ノワール大尉（魔導狙撃兵）EPIC — 参考⑦
masterpiece fantasy collectible card game key art, painterly semi-realistic anime illustration, extremely detailed rendering, dramatic cinematic lighting with strong rim light, rich atmospheric background with depth, intricate costume and texture detail, vivid but harmonious colors, commercial-quality digital painting, portrait orientation 3:4, character centered, no text, no logo, no card frame.
a cool woman soldier about 24 years old with fair skin and healthy natural proportions, a voluptuous figure, seen from a slightly low angle, a sharp oval face, large sharp upturned crimson eyes, straight dark brows, a serious intense stare straight at the viewer with closed lips, a thin scar across the bridge of her nose, long straight black hair with one red streak blowing behind her, a black military beret with a red band and a silver rune badge. She stands holding one compact magitech rifle with both hands, raised near her face and aimed just past the viewer, the rifle about as long as her arm with glowing red rune lines. She wears a fitted black military jacket with red trim and silver buttons, a short pleated grey skirt, a utility belt with pouches, black thigh-high stockings and boots, legs together. A dusty amber-sky battlefield with ruined towers behind her, black, red and amber palette.
Two arms growing from her shoulders, five fingers on each hand. One rifle.
