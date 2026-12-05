// ---------- 今日の占い (daily fortune) ----------
// The daily reading no longer reuses the soul-reading questions: it asks about *today* (mood, sky, cravings, little
// fantasy scenes), so it feels like a fortune, not a second personality test. Three are drawn each day, avoiding the
// ones you saw recently. The answers lean today's phases; the result compares "usual you" with "today's you",
// gives a lucky action and colour, and names today's Guardian Spirit, which is stronger in the Tower until midnight.
const FORTUNE_Q = [
 ['今朝、目が覚めた瞬間の気分は？', 'How did you feel the moment you woke up today?', [
  ['すぐ動き出したいほど元気', 'Ready to leap out of bed', { pa: 2, am: 1 }],
  ['もう少しまどろんでいたい', 'I wanted to doze a little longer', { se: 2, in: 1 }],
  ['見た夢の続きが気になる', 'Still wondering how my dream ended', { im: 2, cu: 1 }],
  ['今日やることを頭の中で並べた', 'I lined up today’s tasks in my head', { di: 2, lo: 1 }]]],
 ['今日の空を色にたとえると？', 'If today’s sky were a colour, it would be…', [
  ['燃えるような茜色', 'A blazing madder red', { pa: 2, am: 1 }],
  ['澄みきった水色', 'A clear, pale blue', { se: 2, fr: 1 }],
  ['やわらかい桜色', 'A soft cherry pink', { em: 2, ha: 1 }],
  ['深い藍色', 'A deep indigo', { in: 2, im: 1 }]]],
 ['道端の占い師が、伏せたカードを差し出した。どうする？', 'A roadside fortune teller offers you face-down cards. You…', [
  ['真ん中の一枚を迷わず引く', 'Take the middle card without hesitating', { am: 2, pa: 1 }],
  ['なぜか惹かれた端の一枚を引く', 'Take the one at the edge that calls to you', { im: 2, fr: 1 }],
  ['占い師に選んでもらう', 'Ask the teller to choose for you', { de: 2, ha: 1 }],
  ['引く前に、何を占うのか聞く', 'Ask what the reading is about first', { lo: 2, cu: 1 }]]],
 ['今日ひとつだけ魔法が使えるなら？', 'If you could use one spell today…', [
  ['空を飛ぶ', 'Flight', { fr: 2, im: 1 }],
  ['誰かの疲れを癒す', 'Healing someone’s weariness', { em: 2, de: 1 }],
  ['時間を少しだけ止める', 'Stopping time for a moment', { se: 2, in: 1 }],
  ['知らない言葉が全部わかる', 'Understanding every language', { cu: 2, lo: 1 }]]],
 ['今いちばん食べたいのは？', 'What do you most want to eat right now?', [
  ['がっつり肉料理', 'A hearty meat dish', { pa: 2, am: 1 }],
  ['あたたかいスープ', 'A warm bowl of soup', { ha: 2, se: 1 }],
  ['食べたことのない異国の料理', 'Food from a land I’ve never tasted', { cu: 2, fr: 1 }],
  ['いつもの定番メニュー', 'My usual favourite', { di: 2, de: 1 }]]],
 ['今日のあなたにBGMをつけるなら？', 'If today had a soundtrack, it would be…', [
  ['疾走感のあるロック', 'Fast, driving rock', { pa: 2, fr: 1 }],
  ['静かなピアノ', 'Quiet piano', { se: 2, in: 1 }],
  ['みんなで歌える明るい曲', 'A bright sing-along', { ha: 2, em: 1 }],
  ['壮大なオーケストラ', 'A grand orchestra', { am: 2, im: 1 }]]],
 ['机の上に、見知らぬ鍵が置いてあった。', 'A strange key lies on your desk.', [
  ['合う扉を探しに行く', 'I go looking for the door it opens', { cu: 2, fr: 1 }],
  ['持ち主を探して届ける', 'I find its owner and return it', { de: 2, em: 1 }],
  ['どこの鍵か推理する', 'I deduce where it came from', { lo: 2, in: 1 }],
  ['物語の始まりだと想像する', 'I imagine it’s the start of a story', { im: 2, pa: 1 }]]],
 ['今日、一通の手紙が届くなら差出人は？', 'If a letter arrived today, who would it be from?', [
  ['昔の友人', 'An old friend', { em: 2, in: 1 }],
  ['未来の自分', 'My future self', { im: 2, am: 1 }],
  ['まだ会ったことのない誰か', 'Someone I’ve never met', { cu: 2, fr: 1 }],
  ['家族', 'My family', { de: 2, ha: 1 }]]],
 ['今の気分に近い天気は？', 'Which weather matches your mood?', [
  ['雲ひとつない快晴', 'A cloudless sky', { fr: 2, pa: 1 }],
  ['しとしと雨', 'Gentle rain', { in: 2, se: 1 }],
  ['嵐の前のざわめき', 'The stir before a storm', { am: 2, pa: 1 }],
  ['虹が出た夕方', 'An evening with a rainbow', { ha: 2, im: 1 }]]],
 ['今日の自分に足りないものは？', 'What are you missing today?', [
  ['眠り', 'Sleep', { se: 2, in: 1 }],
  ['刺激', 'Excitement', { pa: 2, cu: 1 }],
  ['誰かとの会話', 'A good talk with someone', { em: 2, ha: 1 }],
  ['自分だけの時間', 'Time to myself', { fr: 2, in: 1 }]]],
 ['旅の途中の分かれ道。標識は消えている。', 'A fork in the road, and the signpost is blank.', [
  ['太陽の向きで決める', 'I decide by the sun', { lo: 2, di: 1 }],
  ['風が吹いてきた方へ', 'I follow the wind', { fr: 2, im: 1 }],
  ['通りがかりの人に聞く', 'I ask a passer-by', { ha: 2, em: 1 }],
  ['地図を描きながら両方確かめる', 'I map both paths as I go', { cu: 2, di: 1 }]]],
 ['今日いちばん大事にしたいことは？', 'What matters most to you today?', [
  ['結果を出すこと', 'Getting results', { am: 2, di: 1 }],
  ['楽しむこと', 'Having fun', { fr: 2, pa: 1 }],
  ['誰かの役に立つこと', 'Being useful to someone', { de: 2, em: 1 }],
  ['心を落ち着けること', 'Keeping my heart calm', { se: 2, in: 1 }]]],
 ['手のひらに小さな光が降りてきた。何色？', 'A small light settles in your palm. What colour is it?', [
  ['金色', 'Gold', { am: 2, ha: 1 }],
  ['銀色', 'Silver', { de: 2, se: 1 }],
  ['虹色', 'Rainbow', { im: 2, fr: 1 }],
  ['青白い光', 'Pale blue', { lo: 2, in: 1 }]]],
 ['今、ポケットに入っていてほしいものは？', 'What would you like to find in your pocket?', [
  ['お気に入りのお菓子', 'My favourite snack', { ha: 2, em: 1 }],
  ['小さなメモ帳', 'A little notebook', { lo: 2, di: 1 }],
  ['お守り', 'A charm', { de: 2, in: 1 }],
  ['行き先の決まっていない切符', 'A ticket to anywhere', { fr: 2, cu: 1 }]]],
 ['森の奥で動物に出会った。どの子？', 'Deep in the forest you meet an animal. Which one?', [
  ['月夜の白いオオカミ', 'A white wolf under the moon', { in: 2, de: 1 }],
  ['物知りなフクロウ', 'A wise owl', { lo: 2, cu: 1 }],
  ['人懐っこい子ぎつね', 'A friendly fox cub', { em: 2, fr: 1 }],
  ['金のたてがみの獅子', 'A lion with a golden mane', { am: 2, pa: 1 }]]],
 ['今日の一歩目、どの靴で出かける？', 'Which shoes will you step out in today?', [
  ['走れるスニーカー', 'Sneakers I can run in', { pa: 2, fr: 1 }],
  ['磨いた革靴', 'Polished leather shoes', { di: 2, am: 1 }],
  ['裸足で草の上へ', 'Barefoot on the grass', { fr: 2, im: 1 }],
  ['履き慣れたいつもの靴', 'My well-worn usual pair', { ha: 2, de: 1 }]]],
 ['今いちばん聞きたい言葉は？', 'Which words would you most like to hear?', [
  ['「よくやったね」', '“Well done.”', { am: 2, de: 1 }],
  ['「ゆっくりでいいよ」', '“Take your time.”', { se: 2, em: 1 }],
  ['「一緒に行こう」', '“Let’s go together.”', { ha: 2, pa: 1 }],
  ['「どうしてそう思うの？」', '“Why do you think so?”', { cu: 2, lo: 1 }]]],
 ['窓の外から聞こえてきたら嬉しい音は？', 'What sound would you love to hear outside your window?', [
  ['鳥のさえずり', 'Birdsong', { ha: 2, se: 1 }],
  ['遠くの祭り囃子', 'A festival in the distance', { pa: 2, fr: 1 }],
  ['雨音', 'Rain', { in: 2, se: 1 }],
  ['汽笛', 'A ship’s horn', { fr: 2, cu: 1 }]]],
 ['今日、時間が一時間だけ増えたら？', 'If today had one extra hour…', [
  ['寝る', 'Sleep', { se: 2, fr: 1 }],
  ['積んでいた本を読む', 'Read the books I’ve piled up', { cu: 2, in: 1 }],
  ['大切な人に連絡する', 'Contact someone dear to me', { em: 2, de: 1 }],
  ['やり残したことを片づける', 'Finish what I left undone', { di: 2, am: 1 }]]],
 ['星がひとつ流れた。何を願う？', 'A star falls. What do you wish for?', [
  ['大きな夢が叶いますように', 'That my big dream comes true', { am: 2, im: 1 }],
  ['みんなが元気でいられますように', 'That everyone stays well', { de: 2, ha: 1 }],
  ['新しい出会いがありますように', 'A new encounter', { cu: 2, pa: 1 }],
  ['今日が穏やかに終わりますように', 'That today ends peacefully', { se: 2, ha: 1 }]]],
 ['今のあなたの心は、どんな部屋？', 'If your heart were a room right now, it would be…', [
  ['窓を全部開け放った部屋', 'A room with every window open', { fr: 2, pa: 1 }],
  ['本が積まれた書斎', 'A study stacked with books', { lo: 2, cu: 1 }],
  ['灯りのともる小さな台所', 'A small, lamplit kitchen', { ha: 2, de: 1 }],
  ['鍵のかかった屋根裏', 'A locked attic', { in: 2, im: 1 }]]],
 ['目の前に古い宝箱。開ける前にすることは？', 'An old treasure chest. Before opening it you…', [
  ['何もしない。すぐ開ける', 'Do nothing — open it at once', { pa: 2, fr: 1 }],
  ['罠がないか調べる', 'Check it for traps', { lo: 2, di: 1 }],
  ['中身を想像して楽しむ', 'Enjoy imagining what’s inside', { im: 2, cu: 1 }],
  ['仲間を呼んで一緒に開ける', 'Call friends to open it together', { ha: 2, em: 1 }]]],
 ['今日は誰と過ごしたい？', 'Who would you like to spend today with?', [
  ['ひとりで', 'Just me', { in: 2, fr: 1 }],
  ['気心の知れた友だち', 'Close friends', { ha: 2, em: 1 }],
  ['初めて会う人', 'Someone new', { cu: 2, pa: 1 }],
  ['頼ってくれる誰か', 'Someone who needs me', { de: 2, em: 1 }]]],
 ['今の自分を季節にたとえると？', 'If you were a season right now…', [
  ['芽吹く春', 'Budding spring', { cu: 2, im: 1 }],
  ['燃える夏', 'Blazing summer', { pa: 2, am: 1 }],
  ['実りの秋', 'Harvest autumn', { di: 2, ha: 1 }],
  ['静かな冬', 'Quiet winter', { se: 2, in: 1 }]]],
 ['水晶玉に、今日の運勢が映る。何が見えてほしい？', 'Today’s fortune appears in a crystal ball. What do you hope to see?', [
  ['勝利の旗', 'A victory banner', { am: 2, pa: 1 }],
  ['笑い合う人たち', 'People laughing together', { ha: 2, em: 1 }],
  ['見たことのない景色', 'A landscape I’ve never seen', { fr: 2, cu: 1 }],
  ['静かな湖', 'A still lake', { se: 2, in: 1 }]]],
 ['今すぐひとつ手放せるなら？', 'If you could let go of one thing right now…', [
  ['焦り', 'Impatience', { se: 2, lo: 1 }],
  ['遠慮', 'Holding back', { pa: 2, fr: 1 }],
  ['迷い', 'Indecision', { di: 2, am: 1 }],
  ['疲れ', 'Fatigue', { ha: 2, se: 1 }]]],
 ['好きなだけ描いていい真っ白な壁。何を描く？', 'A blank wall you may paint however you like. You paint…', [
  ['竜と空飛ぶ城', 'Dragons and a flying castle', { im: 2, pa: 1 }],
  ['世界地図', 'A map of the world', { cu: 2, fr: 1 }],
  ['みんなの似顔絵', 'Portraits of everyone I know', { ha: 2, em: 1 }],
  ['何も描かず、白を楽しむ', 'Nothing — I enjoy the white', { se: 2, in: 1 }]]],
 ['今日の口ぐせになりそうな言葉は？', 'Which phrase will you say most today?', [
  ['「やってみよう」', '“Let’s try it.”', { pa: 2, cu: 1 }],
  ['「なるほど」', '“I see.”', { lo: 2, cu: 1 }],
  ['「大丈夫？」', '“Are you okay?”', { em: 2, de: 1 }],
  ['「まあ、いっか」', '“Oh well, whatever.”', { fr: 2, se: 1 }]]],
 ['魔法の書店で、一冊だけもらえる。', 'A magic bookshop lets you take one book.', [
  ['未来が書かれた本', 'A book of the future', { am: 2, lo: 1 }],
  ['動物と話せるようになる本', 'A book that lets me talk to animals', { em: 2, im: 1 }],
  ['何も書かれていない白紙の本', 'A blank book', { im: 2, fr: 1 }],
  ['自分の過去が書かれた本', 'A book of my own past', { in: 2, de: 1 }]]],
 ['今日のおやつ時間、飲み物は？', 'What will you drink at teatime today?', [
  ['濃いめのコーヒー', 'Strong coffee', { lo: 2, di: 1 }],
  ['あたたかいハーブティー', 'Warm herbal tea', { se: 2, em: 1 }],
  ['しゅわっと炭酸', 'Something fizzy', { pa: 2, fr: 1 }],
  ['ホットミルク', 'Hot milk', { de: 2, ha: 1 }]]],
 ['夜、ひとつ灯りをともすなら？', 'At night you light one light. Which?', [
  ['たき火', 'A bonfire', { pa: 2, ha: 1 }],
  ['ろうそく一本', 'A single candle', { in: 2, se: 1 }],
  ['星明かり', 'Starlight', { im: 2, fr: 1 }],
  ['家の窓の明かり', 'The light in a home’s window', { ha: 2, de: 1 }]]],
 ['今日、ちょっと挑戦するなら？', 'A small challenge for today?', [
  ['いつもと違う道で帰る', 'Take a different way home', { cu: 2, fr: 1 }],
  ['誰かを褒めてみる', 'Compliment someone', { em: 2, ha: 1 }],
  ['後回しにしていたことを片付ける', 'Deal with something I’ve put off', { di: 2, am: 1 }],
  ['何もしない時間をつくる', 'Make time to do nothing', { se: 2, in: 1 }]]],
 ['鏡の中の自分が話しかけてきた。何と言った？', 'Your reflection speaks to you. What does it say?', [
  ['「もっといける」', '“You can go further.”', { am: 2, pa: 1 }],
  ['「無理しないで」', '“Don’t push yourself.”', { em: 2, se: 1 }],
  ['「本当はどうしたい？」', '“What do you really want?”', { in: 2, lo: 1 }],
  ['「遊びに行こう」', '“Let’s go play.”', { fr: 2, pa: 1 }]]],
 ['今、心の天秤が傾いているのは？', 'Which way is the scale of your heart tipping?', [
  ['頭（よく考えたい）', 'Head — I want to think it through', { lo: 2, di: 1 }],
  ['心（感じたままに）', 'Heart — I’ll go with my feelings', { em: 2, im: 1 }],
  ['足（とにかく動きたい）', 'Feet — I just want to move', { pa: 2, fr: 1 }],
  ['どちらにも傾かず、まっすぐ', 'Perfectly level', { se: 2, ha: 1 }]]],
 ['今日、空から何か降ってくるなら？', 'If something fell from the sky today, it would be…', [
  ['花びら', 'Petals', { ha: 2, em: 1 }],
  ['金貨', 'Gold coins', { am: 2, di: 1 }],
  ['雪', 'Snow', { se: 2, in: 1 }],
  ['流れ星', 'Shooting stars', { im: 2, cu: 1 }]]],
 ['今日の自分にあだ名をつけるなら？', 'Give yourself a nickname for today.', [
  ['ねぼすけ', 'Sleepyhead', { se: 2, fr: 1 }],
  ['がんばり屋', 'Hard worker', { di: 2, am: 1 }],
  ['冒険家', 'Adventurer', { cu: 2, pa: 1 }],
  ['世話焼き', 'Caretaker', { de: 2, em: 1 }]]],
 ['小舟が一艘。どこへ漕ぎ出す？', 'A little boat awaits. Where do you row?', [
  ['地平線の向こうへ', 'Beyond the horizon', { fr: 2, am: 1 }],
  ['霧に包まれた島へ', 'To an island in the mist', { im: 2, cu: 1 }],
  ['灯台のある港へ', 'To a harbour with a lighthouse', { de: 2, ha: 1 }],
  ['湖の真ん中で止まる', 'To the middle of the lake, and stop', { se: 2, in: 1 }]]],
 ['今いちばん整えたいのは？', 'What would you most like to tidy up now?', [
  ['部屋', 'My room', { di: 2, se: 1 }],
  ['人間関係', 'My relationships', { ha: 2, em: 1 }],
  ['頭の中', 'My thoughts', { lo: 2, in: 1 }],
  ['あえて何も整えない', 'Nothing — I’ll leave it loose', { fr: 2, im: 1 }]]],
 ['今日の幸運のしるしは？', 'What is today’s lucky sign?', [
  ['四つ葉のクローバー', 'A four-leaf clover', { ha: 2, de: 1 }],
  ['横切った黒猫', 'A black cat crossing my path', { in: 2, im: 1 }],
  ['赤い糸', 'A red thread', { em: 2, de: 1 }],
  ['光る羽根', 'A glowing feather', { fr: 2, cu: 1 }]]],
 ['ふと思い出したのは？', 'What suddenly came to mind?', [
  ['子どものころの遊び', 'A game from my childhood', { im: 2, fr: 1 }],
  ['誰かに言えなかった一言', 'Something I never said to someone', { in: 2, em: 1 }],
  ['昔立てた目標', 'A goal I once set', { am: 2, di: 1 }],
  ['最近覚えたこと', 'Something I learned recently', { cu: 2, lo: 1 }]]],
 ['今日の自分に必要な道具は？', 'Which tool do you need today?', [
  ['剣', 'A sword', { pa: 2, am: 1 }],
  ['盾', 'A shield', { de: 2, di: 1 }],
  ['羅針盤', 'A compass', { lo: 2, cu: 1 }],
  ['竪琴', 'A harp', { ha: 2, im: 1 }]]],
 ['ドラゴンが一匹、あなたの前に降り立った。', 'A dragon lands in front of you.', [
  ['背中に乗せてもらう', 'I ask to ride on its back', { fr: 2, pa: 1 }],
  ['名前を聞く', 'I ask its name', { cu: 2, em: 1 }],
  ['静かに見つめ合う', 'We gaze at each other in silence', { se: 2, in: 1 }],
  ['仲間になってくれと頼む', 'I ask it to join me', { am: 2, ha: 1 }]]],
 ['今日、誰かに贈り物をするなら？', 'If you gave someone a gift today…', [
  ['手紙', 'A letter', { em: 2, in: 1 }],
  ['手作りのお菓子', 'Homemade sweets', { de: 2, ha: 1 }],
  ['役に立つ道具', 'Something useful', { lo: 2, di: 1 }],
  ['一緒に出かける時間', 'An outing together', { pa: 2, ha: 1 }]]],
 ['今の気持ちを形にすると？', 'What shape is your mood?', [
  ['まる', 'A circle', { ha: 2, se: 1 }],
  ['とがった三角', 'A sharp triangle', { pa: 2, am: 1 }],
  ['きっちり四角', 'A neat square', { di: 2, lo: 1 }],
  ['形にならない雲', 'A shapeless cloud', { im: 2, fr: 1 }]]],
 ['今夜、見たい夢は？', 'What would you like to dream tonight?', [
  ['空を飛ぶ夢', 'Flying', { fr: 2, im: 1 }],
  ['懐かしい人に会う夢', 'Meeting someone I miss', { em: 2, in: 1 }],
  ['何かに勝つ夢', 'Winning something', { am: 2, pa: 1 }],
  ['夢は見ずにぐっすり', 'No dreams — just deep sleep', { se: 2, di: 1 }]]],
 ['今日の自分の「速さ」は？', 'What is your speed today?', [
  ['全力疾走', 'Full sprint', { pa: 2, am: 1 }],
  ['自分のペースで', 'My own pace', { in: 2, se: 1 }],
  ['みんなに合わせて', 'In step with everyone', { ha: 2, de: 1 }],
  ['寄り道しながら', 'Wandering off along the way', { cu: 2, fr: 1 }]]],
 ['古い井戸に小石を落とした。聞こえたのは？', 'You drop a pebble into an old well. What do you hear?', [
  ['澄んだ水の音', 'Clear water', { se: 2, ha: 1 }],
  ['誰かの声', 'A voice', { im: 2, em: 1 }],
  ['何も聞こえない', 'Nothing at all', { in: 2, lo: 1 }],
  ['金属に当たる音', 'The clink of metal', { cu: 2, am: 1 }]]],
 ['今日、褒められたいのは？', 'What would you like to be praised for today?', [
  ['がんばったこと', 'My hard work', { di: 2, am: 1 }],
  ['やさしさ', 'My kindness', { em: 2, de: 1 }],
  ['センス', 'My taste', { im: 2, fr: 1 }],
  ['頭の回転', 'My quick wits', { lo: 2, cu: 1 }]]],
 ['目の前に三つの扉と、小さな窓がひとつ。', 'Three doors and one small window stand before you.', [
  ['真っ赤な扉', 'The crimson door', { pa: 2, am: 1 }],
  ['古い木の扉', 'The old wooden door', { ha: 2, di: 1 }],
  ['鏡の扉', 'The mirrored door', { in: 2, im: 1 }],
  ['窓から外へ出る', 'Out through the window', { fr: 2, cu: 1 }]]],
 ['今日、思いきり声を出すなら？', 'If you let your voice out today, you would…', [
  ['歌う', 'Sing', { ha: 2, pa: 1 }],
  ['笑う', 'Laugh', { em: 2, fr: 1 }],
  ['叫ぶ', 'Shout', { pa: 2, am: 1 }],
  ['出さない。心の中だけで', 'Stay silent — only inside', { in: 2, se: 1 }]]],
 ['今日の自分は、物語のどの場面？', 'Which scene of a story are you in today?', [
  ['旅立ちの朝', 'The morning of departure', { cu: 2, fr: 1 }],
  ['決戦の前夜', 'The night before the final battle', { am: 2, pa: 1 }],
  ['宿屋でひと休み', 'Resting at an inn', { se: 2, ha: 1 }],
  ['誰かを助けに向かう途中', 'On the way to save someone', { de: 2, em: 1 }]]],
 ['ひとつだけ時間を巻き戻せるなら？', 'If you could rewind time once…', [
  ['昨日の夜。もっと早く寝る', 'Last night — I’d go to bed earlier', { se: 2, di: 1 }],
  ['あの日の会話', 'A conversation from long ago', { em: 2, in: 1 }],
  ['戻らない。前だけを見る', 'I wouldn’t. Only forward', { am: 2, pa: 1 }],
  ['子どものころ', 'My childhood', { im: 2, fr: 1 }]]],
 ['今日、少し気になっていることは？', 'What’s on your mind a little today?', [
  ['誰かの元気がないこと', 'Someone seems down', { em: 2, de: 1 }],
  ['片づかないあの用事', 'That unfinished errand', { di: 2, lo: 1 }],
  ['新しく見つけた何か', 'Something new I found', { cu: 2, im: 1 }],
  ['特にない。身軽な気分', 'Nothing — I feel light', { fr: 2, se: 1 }]]],
 ['庭に一本だけ木を植えるなら？', 'If you planted one tree in your garden…', [
  ['桜', 'A cherry tree', { ha: 2, im: 1 }],
  ['どっしりした樫の木', 'A sturdy oak', { di: 2, de: 1 }],
  ['たくさん実のなる木', 'A tree heavy with fruit', { am: 2, di: 1 }],
  ['誰も知らない不思議な木', 'A mysterious tree no one knows', { im: 2, cu: 1 }]]],
 ['今日のあなたの影は、どんな形？', 'What shape is your shadow today?', [
  ['大きな獣', 'A great beast', { pa: 2, am: 1 }],
  ['翼のある鳥', 'A winged bird', { fr: 2, im: 1 }],
  ['寄り添う二つの影', 'Two shadows side by side', { em: 2, ha: 1 }],
  ['本を抱えた人', 'Someone holding a book', { lo: 2, in: 1 }]]],
 ['今の自分にご褒美をあげるなら？', 'If you gave yourself a reward now…', [
  ['ちょっといいごはん', 'A nice meal', { ha: 2, pa: 1 }],
  ['長めのお風呂', 'A long bath', { se: 2, em: 1 }],
  ['欲しかったもの', 'Something I’ve wanted', { am: 2, fr: 1 }],
  ['ご褒美はまだ早い', 'Not yet — I haven’t earned it', { di: 2, in: 1 }]]],
 ['今朝見た夢を覚えてる？', 'Do you remember last night’s dream?', [
  ['はっきり覚えている', 'Clearly', { im: 2, in: 1 }],
  ['なんとなく', 'Vaguely', { se: 2, im: 1 }],
  ['まったく覚えていない', 'Not at all', { di: 2, pa: 1 }],
  ['夢の意味を調べたくなった', 'I want to look up what it meant', { cu: 2, lo: 1 }]]],
 ['今日、街で一軒だけ寄れるなら？', 'If you could stop at one shop in town today…', [
  ['本屋', 'A bookshop', { cu: 2, in: 1 }],
  ['パン屋', 'A bakery', { ha: 2, de: 1 }],
  ['雑貨屋', 'A curio shop', { im: 2, fr: 1 }],
  ['寄り道しない', 'None — straight home', { di: 2, lo: 1 }]]],
 ['夕焼けを見たら、何を思う？', 'Watching the sunset, you think…', [
  ['明日もがんばろう', 'I’ll do my best tomorrow too', { am: 2, di: 1 }],
  ['きれいだな、それだけ', 'Beautiful. That’s all', { se: 2, fr: 1 }],
  ['誰かと一緒に見たかった', 'I wish I were watching it with someone', { em: 2, ha: 1 }],
  ['どうして赤いんだろう', 'Why is it red?', { lo: 2, cu: 1 }]]],
 ['今の自分をひと言で言うと？', 'Describe yourself right now in one word.', [
  ['燃えている', 'Burning', { pa: 2, am: 1 }],
  ['凪いでいる', 'Calm', { se: 2, ha: 1 }],
  ['ふわふわしている', 'Floaty', { im: 2, fr: 1 }],
  ['研ぎ澄まされている', 'Sharp', { lo: 2, di: 1 }]]],
 ['ひとつだけ動物と入れ替われるなら？', 'If you could swap places with one animal for a day…', [
  ['空を渡る渡り鳥', 'A migrating bird', { fr: 2, cu: 1 }],
  ['日なたで眠る猫', 'A cat asleep in the sun', { se: 2, in: 1 }],
  ['群れを守る象', 'An elephant guarding its herd', { de: 2, ha: 1 }],
  ['獲物を追う鷹', 'A hawk on the hunt', { am: 2, pa: 1 }]]],
 ['今日の自分に一枚だけタロットを引くなら？', 'If you drew one tarot card for today…', [
  ['太陽', 'The Sun', { pa: 2, ha: 1 }],
  ['月', 'The Moon', { in: 2, im: 1 }],
  ['星', 'The Star', { cu: 2, im: 1 }],
  ['正義', 'Justice', { lo: 2, de: 1 }]]],
 ['帰り道、ふと立ち止まった理由は？', 'On the way home, why did you stop?', [
  ['きれいな花を見つけた', 'I spotted a pretty flower', { em: 2, se: 1 }],
  ['いい匂いがした', 'Something smelled good', { ha: 2, fr: 1 }],
  ['見慣れない路地が気になった', 'An unfamiliar alley caught my eye', { cu: 2, im: 1 }],
  ['明日の段取りを思いついた', 'I thought of a plan for tomorrow', { di: 2, lo: 1 }]]],
];

// lucky action and colour for each phase (three actions per phase, chosen by the date)
const LUCK = {
  pa: { cj: '緋色', ce: 'crimson', aj: ['いつもより大きな声で挨拶する', '気になっていたことに今日手をつける', '少し早足で歩いてみる'], ae: ['Greet people a little louder than usual', 'Start the thing you’ve been eyeing — today', 'Walk a little faster than usual'] },
  se: { cj: '水色', ce: 'pale blue', aj: ['寝る前に深呼吸を三回', '温かい飲み物をゆっくり味わう', 'スマホを置いて空を見上げる'], ae: ['Take three deep breaths before bed', 'Sip something warm, slowly', 'Put your phone down and look at the sky'] },
  em: { cj: '桜色', ce: 'cherry pink', aj: ['「ありがとう」をいつもより一回多く言う', '友だちに短いメッセージを送る', '人の話を最後まで聞く'], ae: ['Say “thank you” once more than usual', 'Send a friend a short message', 'Listen to someone all the way to the end'] },
  lo: { cj: '瑠璃色', ce: 'lapis blue', aj: ['やることを三つだけ書き出す', '気になったことを一つ調べる', '迷ったら理由を言葉にしてみる'], ae: ['Write down just three things to do', 'Look up one thing you were curious about', 'When unsure, put your reasons into words'] },
  im: { cj: '藤色', ce: 'wisteria purple', aj: ['好きな物語の続きを想像する', '落書きをしてみる', 'いつもと違う音楽を聴く'], ae: ['Imagine what happens next in a favourite story', 'Doodle something', 'Listen to music you don’t usually play'] },
  di: { cj: '黄金色', ce: 'gold', aj: ['机の上を少しだけ片付ける', '小さな約束を一つ守る', 'いつもより五分早く動く'], ae: ['Tidy a corner of your desk', 'Keep one small promise', 'Get moving five minutes earlier'] },
  fr: { cj: '若葉色', ce: 'fresh green', aj: ['知らない道を一本だけ歩く', '予定を一つ空白にする', '思いつきで寄り道する'], ae: ['Walk down one street you don’t know', 'Leave one slot in your day empty', 'Take a detour on a whim'] },
  ha: { cj: '山吹色', ce: 'sunny yellow', aj: ['誰かと一緒にごはんを食べる', '笑顔で一日を始める', '何かをひとつ譲ってみる'], ae: ['Share a meal with someone', 'Start the day with a smile', 'Let someone else go first once'] },
  am: { cj: '橙色', ce: 'orange', aj: ['小さな目標を一つ決めて達成する', '背筋を伸ばして歩く', '「できる」と声に出してみる'], ae: ['Set one small goal and reach it', 'Walk with your back straight', 'Say “I can do this” out loud'] },
  in: { cj: '藍色', ce: 'indigo', aj: ['日記に一行だけ書く', 'ひとりの時間を十分つくる', '今の気持ちに名前をつける'], ae: ['Write one line in a journal', 'Take ten minutes alone', 'Give your current feeling a name'] },
  cu: { cj: '翡翠色', ce: 'jade', aj: ['初めてのお店や料理を試す', '「なぜ？」を一つ追いかける', '知らない言葉を一つ覚える'], ae: ['Try a new shop or dish', 'Chase down one “why?”', 'Learn one new word'] },
  de: { cj: '白銀', ce: 'silver white', aj: ['誰かの手伝いを一つする', '大切なものを丁寧に扱う', '家族や仲間を気にかける'], ae: ['Help someone with one thing', 'Handle something precious with care', 'Check in on family or friends'] },
};

const dayHash = (s = dayKey()) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const axOf = k => AXES.find(a => a.k === k);
// today's Guardian Spirit (set by today's fortune; gone at midnight)
const guardId = () => col.fort && col.fort.d === dayKey() ? col.fort.id : null;

ritualQuiz = function () {
  const recent = col.fq || [];
  let pool = FORTUNE_Q.map((_, i) => i).filter(i => !recent.includes(i));
  if (pool.length < 3) pool = FORTUNE_Q.map((_, i) => i);
  const pick = shuffle(pool).slice(0, 3);
  col.fq = [...pick, ...recent].slice(0, 54); saveCol();
  Q = pick.map(i => { const q = FORTUNE_Q[i], o = [q[0], q[1], shuffle(q[2].slice())]; o.fq = i; return o; });
  answers = new Array(Q.length).fill(null);
};

// the fortune card shown on the summon result and again from the Hall
function fortuneHTML(f) {
  const ja = lang === 'ja', usual = axOf(f.usual), today = axOf(f.ax), star = axOf(f.star), ch = CHARS.find(c => c.id === f.id), main = result && CHARS.find(c => c.id === result.id);
  const lk = LUCK[f.ax], act = (ja ? lk.aj : lk.ae)[dayHash(f.d) % 3];
  const same = usual.k === today.k;
  const line = ja ? (same ? `いつもの「${usual.ja}」が、今日はいっそう強く輝いています。あなたらしさが追い風になる日。` : `いつもは「${usual.ja}」が強いあなた。でも今日は「${today.ja}」の気配が濃い一日。いつもと違う自分を楽しんで。`)
    : (same ? `Your usual ${usual.en} shines even brighter today. Being yourself is your tailwind.` : `Usually your ${usual.en} leads. Today, ${today.en} is in the air — enjoy a different side of yourself.`);
  return `<div class="ft"><p class="ft-h">${ja ? '今日の占い' : 'TODAY’S FORTUNE'}</p>
    <div class="ft-cmp"><div><small>${ja ? 'いつものあなた' : 'Usual you'}</small><b style="color:${usual.c}">${esc(ja ? usual.ja : usual.en)}</b>${main ? `<span>${esc(L(main.name))}</span>` : ''}</div>
      <i>›</i><div><small>${ja ? '今日のあなた' : 'Today’s you'}</small><b style="color:${today.c}">${esc(ja ? today.ja : today.en)}</b><span>${esc(ja ? `宿星「${star.ja}」` : `Star: ${star.en}`)}</span></div></div>
    <p class="ft-t">${esc(line)}</p>
    <p class="ft-l"><span>${ja ? 'ラッキーアクション' : 'Lucky action'}</span>${esc(act)}</p>
    <p class="ft-l"><span>${ja ? 'ラッキーカラー' : 'Lucky colour'}</span><i style="background:${today.c}"></i>${esc(ja ? lk.cj : lk.ce)}</p>
    ${ch ? `<p class="ft-g">⚔ ${ja ? `今日の守護英霊：<b>${esc(L(ch.name))}</b><br><small>今日中、試練の塔で編成すると HP・攻撃 +20%、奥義ゲージ +30 でスタート</small>` : `Today’s Guardian: <b>${esc(L(ch.name))}</b><br><small>Until midnight, in the Tower it gets HP & ATK +20% and starts with +30 ult gauge</small>`}</p>` : ''}</div>`;
}
