'use strict';
// ============================================================================
//  EGO GENESIS — Limit Artes (限界突破技): every spirit learns its own technique at its 1st limit break,
//  sharpens it at the 2nd (改 / II) and perfects it at the 3rd (極 / Zenith).
//  id: [role, ja, en]. Roles set what the arte does; power rises with each break:
//   A one foe, piercing · W all foes · C flurry on one foe · H heal all · S rally (attack up) · D weaken all · G shield all
// ============================================================================
const LIMIT = (() => {
  const ARTE = {
    '001': ['H', '星冠解放・セラフィムレイ', 'Seraphim Ray'], '002': ['C', '黒翼断罪・フォールンエッジ', 'Fallen Edge'],
    '003': ['W', '紫焔竜哮・アメジストブレス', 'Amethyst Breath'], '004': ['H', 'ともしびの森', 'Forest of Little Lights'],
    '005': ['C', '感情臨界・ハートドライブ', 'Heart Drive'], '006': ['D', '終天凝視・アブソリュートアイ', 'Absolute Eye'],
    '007': ['W', '禁書星界・アルカナノヴァ', 'Arcana Nova'], '008': ['A', '天秤断絶・ジャスティスブレード', 'Justice Blade'],
    '009': ['D', '深淵戴冠・アビスロード', 'Abyss Lord'], '010': ['A', '紅竜穿翼・ドラグーンストライク', 'Dragoon Strike'],
    '011': ['A', '翠嵐一閃・テンペストアロー', 'Tempest Arrow'], '012': ['C', '誓炉臨界・オーバーピストン', 'Over Piston'],
    '013': ['S', '願い星のパレード', 'Wishing-Star Parade'], '014': ['C', '影雨無双・朧千鳥', 'Thousand Plovers in the Haze'],
    '015': ['S', 'がんばれ天使の大合奏', 'Little Angel Fanfare'], '016': ['C', '千口暴喰・グラトニーフィースト', 'Gluttony Feast'],
    '017': ['D', '氷河紀・グレイシャルエイジ', 'Glacial Age'], '018': ['D', 'わたげ大旋風', 'Dandelion Whirlwind'],
    '019': ['S', '英雄譚・第零章', 'Saga: Chapter Zero'], '020': ['W', '千眼天罰・ヘヴンズゲイズ', 'Heaven’s Gaze'],
    '021': ['H', '月虹回廊・ルナプリズム', 'Luna Prism'], '022': ['D', '夢魔深淵・ナイトメアゲート', 'Nightmare Gate'],
    '023': ['H', 'ほしくずの海', 'Sea of Stardust'], '024': ['C', '銀牙乱月・ムーンファング', 'Moon Fang'],
    '025': ['H', '妖精の朝露祭', 'Festival of Morning Dew'], '026': ['H', '雲海の灯台', 'Lighthouse in the Sea of Clouds'],
    '027': ['A', '星環断界・リングエッジ', 'Ring Edge'], '028': ['G', '古代城塞・ギガンテスウォール', 'Gigantes Wall'],
    '029': ['H', '蓮華星環・ロータスヘイロー', 'Lotus Halo'], '030': ['A', '薔薇誓剣・ロイヤルスラスト', 'Royal Thrust'],
    '031': ['D', '操糸終幕・マリオネットコード', 'Marionette Code'], '032': ['S', 'ぜんまい全開ファンファーレ', 'Full-Wind Fanfare'],
    '033': ['W', '群体臨界・ハイヴストーム', 'Hive Storm'], '034': ['H', '暁の大聖歌・アウロラ', 'Aurora Hymn'],
    '035': ['W', '雷霆竜帝・サンダーロード', 'Thunder Lord'], '036': ['D', '八岐煙竜・九天の型', 'Nine Heavens Form'],
    '037': ['A', '紫電無双・迅雷閃', 'Violet Thunderflash'], '038': ['G', 'ぷるぷる星のおふとん', 'Wobbly Star Blanket'],
    '039': ['S', '星王の大咆哮・レグルス', 'Regulus Roar'], '040': ['H', '彼岸月鏡・リターンミラー', 'Return Mirror'],
    '041': ['D', '腐花大繁殖・ブルームヘル', 'Bloom Hell'], '042': ['S', '完全錬成・マグヌスオプス', 'Magnum Opus'],
    '043': ['D', 'いたずら大魔王', 'Grand Prank King'], '044': ['W', '鋼鉄交響・アイアンシンフォニー', 'Iron Symphony'],
    '045': ['A', '白光聖槍・ソレイユランス', 'Soleil Lance'], '046': ['W', '結晶女帝・クリスタルレギオン', 'Crystal Legion'],
    '047': ['W', '獄炎咆哮・インフェルノハウル', 'Inferno Howl'], '048': ['C', '金剛千手拳', 'Thousand-Hand Diamond Fist'],
    '049': ['A', '不朽誓剣・エターナルオース', 'Eternal Oath'], '050': ['D', '毒花の晩餐会', 'Poison-Flower Banquet'],
    '051': ['D', '菌糸大樹の講義', 'Lecture of the Mycelium Tree'], '052': ['A', '黄金竜斧・ドラゴンハンター', 'Dragon Hunter'],
    '053': ['C', '怪盗ステップ・全部いただき', 'Phantom Step: Take It All'], '054': ['H', '黄昏の終鐘', 'Last Bell of Twilight'],
    '055': ['H', '水竜天恵・アクアグレイス', 'Aqua Grace'], '056': ['G', 'はちみつ要塞', 'Honey Fortress'],
    '057': ['W', '常春女王・フローラストーム', 'Flora Storm'], '058': ['G', '千年樹壁・ユグドウォール', 'Ygg Wall'],
    '059': ['A', '魔焔覇王・ヘルゲートブレイク', 'Hellgate Break'], '060': ['D', '屍竜腐界・デスミアズマ', 'Death Miasma'],
    '061': ['D', '冥府招来・ソウルゲート', 'Soul Gate'], '062': ['W', '終端演算・ラストアンサー', 'Last Answer'],
    '063': ['C', '迅雷急行・ライトニングエクスプレス', 'Lightning Express'], '064': ['G', '虹鱗の大宝殿', 'Rainbow-Scale Treasury'],
    '065': ['W', '天門白金・プラチナジャッジ', 'Platinum Judgement'], '066': ['S', '超絶フルチューン', 'Ultra Full Tune'],
    '067': ['W', '恒星神撃・コロナバースト', 'Corona Burst'], '068': ['S', '新星図・ノヴァチャート', 'Nova Chart'],
    '069': ['D', '虚無侵蝕・ヌルフィールド', 'Null Field'], '070': ['G', '天游方舟・スカイアーク', 'Sky Ark'],
    '071': ['S', 'きらきら流星ライブ', 'Twinkle Meteor Live'], '072': ['H', '戦場の聖域', 'Sanctuary of the Battlefield'],
    '073': ['D', '蒼焔贖罪・ブルーペナンス', 'Blue Penance'], '074': ['C', '永夜血宴・ブラッドワルツ', 'Blood Waltz'],
    '075': ['H', '不死鳥の大転生', 'Great Rebirth of the Phoenix'], '076': ['S', 'ほねほね大集合', 'Great Bone Round-Up'],
    '077': ['D', '忘却聖歌・サイレントクワイア', 'Silent Choir'], '078': ['G', '老騎士の最終城壁', 'Old Knight’s Last Rampart'],
    '079': ['S', '完璧なる晩餐会', 'The Perfect Banquet'], '080': ['H', '蔦の大聖堂', 'Cathedral of Ivy'],
    '081': ['D', '運命改稿・ラストページ', 'Last Page'], '082': ['W', '創世竜皇・ジェネシスブレス', 'Genesis Breath'],
    '083': ['D', 'ゆめみ電波・おやすみネットワーク', 'Sweet-Dreams Network'], '084': ['A', '大博打・デッドマンズハンド', 'Dead Man’s Hand'],
    '085': ['A', '竜帝覇砲・ドラゴニックエンド', 'Draconic End'], '086': ['D', '悪魔契約・ブラッドサイン', 'Blood Sign'],
    '087': ['W', '終焉兵装・アポカリプスキャノン', 'Apocalypse Cannon'], '088': ['H', '星海の揺籃・マザーノヴァ', 'Mother Nova'],
    '089': ['S', '虹の追い風・プリズムウィンド', 'Prism Wind'], '090': ['W', '狐火回廊・千本灯籠', 'Thousand-Lantern Foxfire'],
    '091': ['G', 'もこもこ雲の城', 'Fluffy Cloud Castle'], '092': ['A', '時空渡り・ディメンションカット', 'Dimension Cut'],
    '093': ['S', '女王の大号令・フルセイル', 'Full Sail'], '094': ['H', '世界樹の大祝福・ユグドラシル', 'Yggdrasil Blessing'],
    '095': ['S', '永久機関・インフィニティギア', 'Infinity Gear'], '096': ['G', 'ゲコ王国の大防壁', 'Great Wall of the Frog Kingdom'],
    '097': ['D', '時計塔の最終刻・ゼロアワー', 'Zero Hour'], '098': ['G', '涙の泥城', 'Castle of Tears'],
    '099': ['D', '運命の大アルカナ', 'Major Arcana of Fate'], '100': ['A', '始まりの光剣・ブレイブレイ', 'Brave Ray'],
    '101': ['H', '双神の黎明・ツインドーン', 'Twin Dawn'], '102': ['W', '原海大津波・アビスウェイブ', 'Abyss Wave'],
    '103': ['D', '夢魔女王・スウィートナイトメア', 'Sweet Nightmare'], '104': ['W', '九尾月華・宵の大狐火', 'Moonlit Ninefold Foxfire'],
    '105': ['S', '陽炎の大舞踏・サンダンス', 'Sun Dance'], '106': ['D', '月夜の大合唱・セイレーンコール', 'Siren Call'],
    '107': ['C', '黒薔薇の怪盗劇', 'Black Rose Heist'], '108': ['C', '焔双剣・千刃の舞', 'Dance of a Thousand Flames'],
    '109': ['W', '堕天福音・エクリプスゴスペル', 'Eclipse Gospel'], '110': ['A', '翠毒処刑・ヴェノムギロチン', 'Venom Guillotine'],
    '111': ['C', '鴉羽剣舞・クロウダンス', 'Crow Dance'], '112': ['D', '紅玉魔帝・クリムゾンドミニオン', 'Crimson Dominion'],
    '113': ['W', '業火戦陣・インフェルノランス', 'Inferno Lance'], '114': ['W', '黄金砂嵐・サンドエンプレス', 'Sand Empress'],
    '115': ['C', '紅糸舞踏・スカーレットステップ', 'Scarlet Step'], '116': ['A', '紅鏃狙撃・クリムゾンショット', 'Crimson Shot'],
    S01: ['D', '終焉観測・エンドオブタイム', 'End of Time'], S02: ['C', '零時の舞踏・ミッドナイトワルツ', 'Midnight Waltz'],
    S03: ['A', '自我投影・エゴリフレクション', 'Ego Reflection'],
    X01: ['W', '黒陽終剣・ブラックサンオリジン', 'Black Sun Origin'],
  };
  // role → [kind, …args] at break 1, 2, 3
  const POW = {
    A: s => ['pierce', [2.4, 3.0, 3.8][s]],
    W: s => ['aoe', [1.25, 1.55, 1.95][s]],
    C: s => ['combo', [0.7, 0.85, 0.95][s], s >= 2 ? 5 : 4],
    H: s => ['healAll', [1.1, 1.4, 1.8][s], s >= 2 ? 'cleanse' : undefined],
    S: s => ['buffAll', [0.35, 0.45, 0.6][s]],
    D: s => ['weak', [0.9, 1.15, 1.5][s], 'all'],
    G: s => ['ward', [1.2, 1.5, 1.9][s]],
  };
  const SUF = [['', ''], ['・改', ' II'], ['・極', ' — Zenith']];
  // the arte a spirit knows after `breaks` limit breaks (0 → none)
  function of(id, breaks) { const A = ARTE[id]; if (!A || !breaks) return null; const s = Math.min(breaks, 3) - 1, k = POW[A[0]](s);
    return { k: k[0], v: k.slice(1).filter(x => x !== undefined), s: { n: { ja: A[1] + SUF[s][0], en: A[2] + SUF[s][1] } }, lim: s + 1 }; }
  // put it in a player unit's skill list (at the front, so it is easy to find)
  function equip(u) { if (!u || u.side !== 'p' || u.tag === 'helper' || typeof FORGE === 'undefined') return u;
    const sp = of(u.ch.id, FORGE.lb(u.ch.id)); if (!sp) return u;
    u.kit.push(sp); u.sk.unshift({ ...sp, v: sp.v.slice(), cd: 2 }); return u; }
  return { ARTE, of, equip, role: id => (ARTE[id] || [])[0] };
})();
