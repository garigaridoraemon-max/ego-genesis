/* EGO GENESIS — alternate wording for each of the 30 question slots.
   Each option keeps the scoring weights of the same option in the original question,
   so any mix of originals and alternates measures the soul the same way. */
'use strict';
const Q_ALT = [
 ['星降る祭りの夜、ある街に着いた。まず向かうのは？','You arrive in a town on the night of a starfall festival. Where do you go first?',[
  ['広場の踊りの輪へ飛び込む','Jump into the dancing circle in the square'],
  ['祭りの由来を刻んだ石碑を読みに行く','Read the stone tablet that tells the festival’s origin'],
  ['喧騒を離れ、丘の上で流れ星を数える','Leave the noise and count shooting stars from a hill'],
  ['祭りを取り仕切る長老に挨拶に行く','Go and greet the elder who runs the festival']]],
 ['弟子が大切な魔導書を燃やしてしまった。','Your apprentice has accidentally burned a precious grimoire.',[
  ['怪我がないか、まず弟子を気づかう','First make sure your apprentice isn’t hurt'],
  ['燃えた原因を調べ、保管の仕組みを見直す','Find out why it burned and rethink how the books are kept'],
  ['「燃やしたのは私です」と師匠に名乗り出る','Tell your own master, “I was the one who burned it”'],
  ['燃え残った頁から、新しい魔法を編み出す','Invent a new spell from the surviving pages']]],
 ['流れ星がひとつだけ願いを叶えてくれる。願うのは？','A shooting star will grant a single wish. You wish for…',[
  ['どんな嵐の中でも揺るがない心','A heart that never wavers, even in a storm'],
  ['動物や草木の声が聞こえる耳','Ears that can hear animals and plants'],
  ['思い描いたものが形になる筆','A brush that makes whatever you imagine real'],
  ['世界のどこへでも行ける扉','A door that opens anywhere in the world']]],
 ['突然、丸一日の自由な時間ができた。','You suddenly have an entire day to yourself.',[
  ['行ったことのない街へ、ふらりと出かける','Wander off to a town you’ve never visited'],
  ['本や音楽に、ひとりで浸る','Lose yourself alone in books or music'],
  ['ずっと会いたかった人に会いに行く','Go and see someone you’ve been missing'],
  ['後回しにしていた鍛錬や勉強を片付ける','Catch up on the training or study you’ve put off']]],
 ['明日、長い眠りの呪いにかかると告げられた。今夜することは？','You learn that tomorrow a curse will put you into a long sleep. Tonight you…',[
  ['大切な人たちに会い、ありがとうを伝える','Visit the people you love and thank them'],
  ['呪いを解く方法を、一晩中探し続ける','Search all night for a way to break the curse'],
  ['いつもと同じように、静かな夜を過ごす','Spend a quiet night, just like any other'],
  ['目覚めた自分に宛てて、手紙を書く','Write a letter to the self who will wake up']]],
 ['作戦会議で、あなたの案が却下されそうだ。','At a war council, your plan is about to be rejected.',[
  ['地図と数字で、案の正しさを証明する','Prove your plan right with maps and numbers'],
  ['他の案の良いところと組み合わせる','Combine it with the best parts of the other plans'],
  ['「必ず成功させる」と熱く言い切る','Declare with fire, “I will make it work”'],
  ['いったん持ち帰り、ひとりで練り直す','Take it back and rework it on your own']]],
 ['森の奥で、淡く光る小箱を拾った。','Deep in the forest, you find a small, softly glowing box.',[
  ['その場で開けてみる','Open it right there'],
  ['落とし主を探し、開けずに届ける','Find its owner and return it unopened'],
  ['仲間に見せて、どうするか話し合う','Show your companions and decide together'],
  ['中に何があるか、あれこれ想像しながら眠る','Fall asleep imagining what might be inside']]],
 ['あなたにとって「伝統」とは？','What does “tradition” mean to you?',[
  ['受け継ぎ、守っていくべき宝','A treasure to inherit and protect'],
  ['時代に合わせて作り変えるもの','Something to reshape for the times'],
  ['自分を縛る、古い殻','An old shell that holds me back'],
  ['誰かの心の拠り所になるもの','Something people can lean on']]],
 ['旅の仲間から贈られるなら、どの呼び名がうれしい？','Which nickname from your companions would make you happiest?',[
  ['「頼れる盾」','“Our Steady Shield”'],
  ['「奇策の名手」','“Master of Bold Schemes”'],
  ['「安らぎの灯」','“Our Peaceful Lantern”'],
  ['「型破りの風」','“The Untamed Wind”']]],
 ['道が二つに分かれている。どちらへ進むか、どう決める？','The road splits in two. How do you choose your way?',[
  ['地図を広げ、距離と危険を比べる','Spread out the map and compare distance and danger'],
  ['心が「こっちだ」と叫ぶ方へ','Go wherever your heart shouts “this way”'],
  ['どちらが自分らしいか、胸に問う','Ask yourself which path is truly you'],
  ['仲間の意見を聞いて決める','Listen to your companions and decide']]],
 ['乗っていた船が、深い霧に包まれて進めなくなった。','Your ship is swallowed by thick fog and can no longer move.',[
  ['自ら舵を取り、霧を突き抜ける','Take the helm yourself and break through'],
  ['船員たちと語らいながら、霧が晴れるのを待つ','Chat with the crew while you wait for it to clear'],
  ['甲板で、霧の向こうの景色を思い描く','Stand on deck imagining what lies beyond the fog'],
  ['星図と羅針盤で、進路を計算し直す','Recalculate the course with star charts and a compass']]],
 ['生まれ変わるなら、どんな英雄譚の主人公になりたい？','If you were reborn, whose legend would you want to live?',[
  ['国を救い、民に慕われる名君','A great ruler who saved the nation, beloved by the people'],
  ['七つの海を渡る冒険家','An adventurer who crossed the seven seas'],
  ['星の謎を解き明かした天文学者','An astronomer who unraveled the mystery of the stars'],
  ['山奥で千年を生きた仙人','A hermit sage who lived a thousand years in the mountains']]],
 ['大きな祭りの準備。あなたが引き受ける役目は？','Preparing for a grand festival. Which job do you take on?',[
  ['全体をまとめる実行委員長','Leading the whole committee'],
  ['誰も思いつかない出し物の企画','Dreaming up an attraction no one has thought of'],
  ['班どうしのもめごとの仲裁','Settling quarrels between the teams'],
  ['裏方で準備を黙々と進める係','Quietly handling the work behind the scenes']]],
 ['理不尽なことを言われた。','Someone says something unfair to you.',[
  ['すぐに言い返す','Talk back right away'],
  ['なぜそう言われたのか、冷静に考える','Calmly think about why they said it'],
  ['場の空気を壊さないよう、笑って流す','Laugh it off so the mood isn’t spoiled'],
  ['帰ってから、その気持ちを日記や絵にぶつける','Go home and pour the feeling into a diary or a drawing']]],
 ['傷ついた小さな竜が、庭に落ちてきた。','A wounded baby dragon falls into your garden.',[
  ['どんな種類の竜か、図鑑で調べる','Look it up to learn what kind of dragon it is'],
  ['そっと話しかけ、落ち着かせる','Speak softly to calm it'],
  ['家族を守るため、まず安全な距離を取る','First keep a safe distance, to protect your family'],
  ['名前をつけ、一緒に旅に出る日を夢見る','Give it a name and dream of traveling together']]],
 ['過去へ一度だけ戻れる砂時計を手に入れた。','You obtain an hourglass that can take you back in time — once.',[
  ['使わずに、ただ時の流れを眺める','Don’t use it — simply watch time flow'],
  ['壊す。過去があったから今の自分がいる','Break it. My past made me who I am'],
  ['使って、もっと大きなことを成し遂げる','Use it to achieve something even greater'],
  ['大切な人の悲しみを消すためになら使う','Use it only to erase a loved one’s sorrow']]],
 ['自分の部屋に、ひとつだけ魔法の品を置けるなら？','You may place one magical thing in your room. You choose…',[
  ['世界を見下ろせる魔法の窓','A magic window that overlooks the whole world'],
  ['雨音が聞こえる小さな中庭','A tiny courtyard where you can hear the rain'],
  ['旅人がいつでも立ち寄れる暖炉','A hearth where travelers can always drop by'],
  ['何でも答えてくれる知恵の書棚','A bookshelf of wisdom that can answer anything']]],
 ['友と旅に出る約束の日、憧れの師から弟子入りの誘いが届いた。','On the day you promised to travel with a friend, an invitation arrives from the master you’ve always admired.',[
  ['友との約束を守る','Keep your promise to your friend'],
  ['弟子入りの誘いに飛びつく','Jump at the invitation'],
  ['どちらも叶う方法をひねり出す','Work out a way to do both'],
  ['友に正直に気持ちを話す','Tell your friend honestly how you feel']]],
 ['大事な試合に負けた夜。','The night after losing an important match.',[
  ['悔しさをばねに、すぐ練習を始める','Turn the sting into fuel and start practicing at once'],
  ['負けた理由を、ひとりで書き出す','Write down alone why you lost'],
  ['仲間と集まって語り合う','Gather with friends and talk it through'],
  ['よく眠り、明日の風に任せる','Sleep well and leave it to tomorrow’s wind']]],
 ['いちばん心惹かれる宝石は？','Which gem draws your heart the most?',[
  ['炎を閉じ込めたような紅玉','A ruby that seems to hold a flame'],
  ['深い湖のような青玉','A sapphire like a deep lake'],
  ['王冠を飾る金剛石','A diamond fit for a crown'],
  ['虹色に揺らめく月長石','A moonstone shimmering with rainbow light']]],
 ['親友が「誰にも言わずに旅に出る」と打ち明けた。','Your best friend confides, “I’m leaving on a journey without telling anyone.”',[
  ['誰に聞かれても、決して口を割らない','Never reveal it, no matter who asks'],
  ['安全に旅立てるよう、一緒に準備を考える','Help plan so they can set out safely'],
  ['何も聞かず、そっと見送る','Ask nothing and quietly see them off'],
  ['「なら私も行く」とついていく','“Then I’m coming too” — and you go along']]],
 ['魔法の杖を一本だけ選べるなら？','You may choose a single magic staff.',[
  ['精霊と心を通わせる、樹の杖','A staff of living wood that lets you bond with spirits'],
  ['万物の成り立ちを映す、水晶の杖','A crystal staff that reveals how all things work'],
  ['描いた夢を夜空に映す、月光の杖','A moonlight staff that paints your dreams across the sky'],
  ['雷を呼び寄せる、鋼の杖','A steel staff that calls down lightning']]],
 ['自分の作品に、厳しい批評がついた。','Your work receives harsh criticism.',[
  ['自分が好きなら、それでいい','If I love it, that’s enough'],
  ['次の作品をもっと良くする材料にする','Use it to make the next one better'],
  ['しばらく落ち込んでしまう','I feel down for a while'],
  ['大切な人が褒めてくれたなら、それで十分','If someone dear to me liked it, that’s all I need']]],
 ['大掃除の日。あなたのやり方は？','It’s cleaning day. How do you go about it?',[
  ['手順を決め、部屋ごとに片付ける','Make a plan and go room by room'],
  ['気になったところから、のんびりと','Start wherever catches your eye, at an easy pace'],
  ['懐かしい物を見つけて、つい脱線する','Find something nostalgic and get sidetracked'],
  ['家族や仲間と分担して、一気に終わらせる','Split the work with others and finish in one go']]],
 ['目を閉じると、浮かんでくる景色は？','When you close your eyes, what scene appears?',[
  ['雲の上まで続く塔','A tower rising above the clouds'],
  ['月を映した静かな湖','A still lake reflecting the moon'],
  ['夕焼けに燃える草原','A meadow blazing in the sunset'],
  ['窓辺で誰かが待つ、灯りのともる家','A lamplit house where someone waits by the window']]],
 ['「強さ」とは何だと思う？','What do you think “strength” is?',[
  ['決めたことを守り抜く力','The power to see your decisions through'],
  ['誰かの痛みに寄り添える心','A heart that can stay close to someone’s pain'],
  ['誰に何と言われても、自分を貫くこと','Staying true to yourself, whatever anyone says'],
  ['変化を恐れず、学び続けること','Learning endlessly, unafraid of change']]],
 ['一生、一曲だけ聴き続けるなら？','If you could listen to only one piece of music for life?',[
  ['勇壮な行進曲','A heroic march'],
  ['静かで緻密なフーガ','A quiet, intricate fugue'],
  ['胸を締めつける恋の歌','A heart-wrenching love song'],
  ['まだ誰も聴いたことのない新しい曲','A new song no one has ever heard']]],
 ['あなたの本音を、どれくらい人に見せている？','How much of your true self do you show to others?',[
  ['ほとんど隠さない','I hide almost nothing'],
  ['心を許した数人にだけ','Only to the few I trust'],
  ['本音がどこにあるのか、自分でも探している','I’m still searching for where my true self lies'],
  ['見せる必要を感じない','I don’t feel any need to show it']]],
 ['夜空の星になるなら、どんな星？','If you became a star in the night sky, which would you be?',[
  ['迷う人を照らす北の星','The north star that guides the lost'],
  ['誰にも気づかれない、遠い星','A distant star that no one notices'],
  ['宇宙を旅する彗星','A comet roaming the universe'],
  ['燃え尽きても、また生まれる新星','A nova that is born again after burning out']]],
 ['最後の問い。旅の終わりに、その手にあってほしいものは？','The last question. At your journey’s end, what do you hope to hold?',[
  ['自らの手で切り拓いた王国','A kingdom carved out with your own hands'],
  ['誰も知らなかった、世界の答え','An answer about the world that no one knew'],
  ['隣で笑う、大切な人の手','The hand of someone dear, laughing beside you'],
  ['穏やかな陽だまりと、静かな時間','A gentle patch of sunlight, and quiet time']]],
];
