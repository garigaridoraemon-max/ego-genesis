'use strict';
// ============================================================================
//  EGO GENESIS — Trial Tower battle engine (pure logic, no DOM).
//  3 vs 3 turn-based battles. Every spirit has its own signature kit: each of
//  its two skills becomes an active skill or an always-on trait (SIG table),
//  following what the skill's description says.
// ============================================================================
const BT = (() => {
  const RMUL = { RARE: 1, EPIC: 1.08, LEGEND: 1.17, GENESIS: 1.27 };

  // ---- signature kits. a(kind, ...args) = active skill, p(kind, value) = trait
  const a = (k, ...v) => ({ k, v }), p = (k, x = 1) => ({ k, x, p: true });
  const SIG = {
    '001': [a('healAll', 1.0, 'ward'), a('revive', 0.6)],
    '002': [a('blood', 2.1), a('buffAll', 0.4)],
    '003': [a('burn', 0.8), p('berserk', 1.8)],
    '004': [a('heal', 1.8), a('revive', 0.35)],
    '005': [a('foresee'), p('avenger', 0.2)],
    '006': [a('mark', 0.8), a('execute', 1.7, 0.3)],
    '007': [a('aoe', 0.85, 'grow'), a('recharge', 1)],
    '008': [a('judge', 1.4), a('halve')],
    '009': [a('charm'), p('feast', 0.15)],
    '010': [a('hit', 2.2, 1, 'S'), p('guard')],
    '011': [a('pierce', 2.0), p('dodge', 0.25)],
    '012': [a('cleave', 1.6, 0.8), p('unity', 0.25)],
    '013': [a('recharge', 1), p('deathHeal', 0.25)],
    '014': [a('vanish', 1.2), a('hit', 1.05, 2)],
    '015': [a('buff1', 0.5), a('blind', 0.6)],
    '016': [a('drain', 1.8, 1), p('grow', 0.08)],
    '017': [a('freeze', 0.5), p('armor', 0.25)],
    '018': [a('weak', 0.6), p('regen', 0.08)],
    '019': [a('buffAll', 0.3), a('recharge', 2)],
    '020': [a('healAll', 0.9), a('aoe', 1.0, 'holy')],
    '021': [a('foresee'), a('heal', 1.6, 'cleanse')],
    '022': [a('stun', 1.0, 1), a('dream', 1.2)],
    '023': [a('healAll', 0.8), p('sap', 0.2)],
    '024': [a('rage', 0.45), p('guard')],
    '025': [a('mark', 0.6), a('heal', 1.5)],
    '026': [a('revive', 0.25), a('healAll', 0.7)],
    '027': [a('cleave', 1.7, 0.7), a('ward', 1.0)],
    '028': [a('taunt', 1.5), p('endure')],
    '029': [a('buff1', 0.4), p('lotus', 0.25)],
    '030': [a('ward', 1.3), p('berserk', 2)],
    '031': [a('charm'), p('avenger', 0.2)],
    '032': [a('recharge', 1), p('rebirth', 0.3)],
    '033': [a('rand', 0.6, 3), a('drain', 1.4, 1)],
    '034': [a('buffAll', 0.3), p('mend', 0.1)],
    '035': [a('aoe', 0.8), p('echo', 0.4)],
    '036': [a('stun', 0.6, 1), a('rand', 0.7, 2)],
    '037': [a('hit', 2.4, 1, 'S'), p('again')],
    '038': [a('recharge', 1), a('full')],
    '039': [a('weak', 0, 'all'), p('auraHp', 0.15)],
    '040': [a('revive', 0.5), a('foresee')],
    '041': [a('drain', 1.0, 1), p('deathBurst', 0.8)],
    '042': [a('rand', 0.8, 2), p('grow', 0.1)],
    '043': [a('dispel', 0.8), p('deathWeak')],
    '044': [a('buffAll', 0.3), a('freeze', 0.35)],
    '045': [a('hit', 2.0, 1, 'S'), p('auraAtk', 0.2)],
    '046': [a('rand', 0.8, 2), a('ward1')],
    '047': [a('aoe', 0.6), p('thorns', 0.5)],
    '048': [a('execute', 1.5, 0.25), p('unshaken')],
    '049': [p('rebirth', 0.35), p('avenger', 0.25)],
    '050': [a('poison', 0.6), a('rand', 0.7, 2)],
    '051': [a('recharge', 1), a('stun', 0.4, 1)],
    '052': [a('cleave', 1.1, 1.1), p('feast', 0.1)],
    '053': [a('vanish', 0.8), a('silence', 0.8)],
    '054': [p('teamRegen', 0.04), a('stun', 0.5, 1)],
    '055': [a('healAll', 0.8, 'cleanse'), a('ward1')],
    '056': [a('taunt', 1.2), p('thorns', 0.4)],
    '057': [p('teamRegen', 0.06), a('aoe', 0.9)],
    '058': [p('regen', 0.1), a('rand', 0.6, 2)],
    '059': [a('execute', 2.0, 0.35), p('auraWeak', 0.15)],
    '060': [a('burn', 0.7, 'poison'), p('rebirth', 0.3)],
    '061': [a('stun', 0.8, 1), a('recharge', 1)],
    '062': [a('foresee'), a('aoe', 1.0)],
    '063': [a('hit', 1.6, 1, 'S'), p('pierceP')],
    '064': [a('dispel', 1.0), p('unshaken')],
    '065': [p('dodge', 0.35), a('aoe', 0.85)],
    '066': [a('full'), a('buff1', 0.6)],
    '067': [a('buffAll', 0.45), a('nova', 1.6)],
    '068': [a('recharge', 1), a('buff1', 0.35)],
    '069': [a('silence', 1.2), p('armor', 0.2)],
    '070': [a('ark'), a('healAll', 1.1)],
    '071': [p('deathHeal', 0.2), a('buff1', 0.4)],
    '072': [a('heal', 2.2), a('ward1')],
    '073': [a('taunt', 1.0), a('healAll', 0.7, 'cleanse')],
    '074': [a('drain', 1.8, 1), p('antiHeal')],
    '075': [p('rebirth', 1), a('healAll', 0.8)],
    '076': [a('revive', 0.25), p('rebirth', 0.25)],
    '077': [a('silence', 0.9), p('auraHp', 0.1)],
    '078': [a('taunt', 0.8), a('buffAll', 0.2)],
    '079': [p('mend', 0.08), a('buff1', 1.0)],
    '080': [a('healAll', 0.7), a('buff1', 0.5)],
    '081': [a('silence', 0.6), a('ward1')],
    '082': [a('aoe', 1.1, 'heal'), p('guardian')],
    '083': [p('regen', 0.12), a('silence', 0.5)],
    '084': [a('gamble'), a('hit', 2.4)],
    '085': [a('buffAll', 0.4), a('hit', 2.6, 1, 'A')],
    '086': [a('stun', 0.3, 1, 'weak'), a('poison', 0.8)],
    '087': [a('aoe', 1.3, 'recoil'), p('rebirth', 0.3)],
    '088': [a('healAll', 2.0, 'atk'), a('rand', 0.9, 2)],
    '089': [a('haste', 0.6), p('dodge', 0.3)],
    '090': [a('stun', 0.2, 2), a('rand', 0.7, 3)],
    '091': [a('stunAll', 1), a('heal', 1.6)],
    '092': [a('vanish', 2.0), a('recharge', 1)],
    '093': [a('buffAll', 0.4), a('hit', 1.8, 1, 'A')],
    '094': [p('teamRegen', 0.08), a('stunAll', 2)],
    '095': [p('engine'), a('revive', 1)],
    '096': [a('taunt', 1.0), a('heal', 1.6)],
    '097': [a('stunAll', 1), a('full')],
    '098': [a('taunt', 1.6), a('healAll', 0.8)],
    '099': [a('recharge', 1), a('foresee')],
    '100': [a('hit', 2.4, 1, 'R'), p('endure', 0.25)],
    '101': [a('healAll', 1.0), a('nova', 1.7)],
    '102': [a('aoe', 1.05), a('revive', 0.6)],
    '103': [a('dream', 1.4), a('charm')],
    '104': [a('burn', 1.1), a('charm')],
    '105': [a('buffAll', 0.35), a('haste', 0.55)],
    '106': [a('weak', 0.5, 'all'), a('charm')],
    '107': [a('dispel', 1.5), p('dodge', 0.3)],
    '108': [a('hit', 1.05, 2), a('blaze', 1.6)],
    '109': [a('nova', 1.6), a('revive', 0.5)],
    '110': [a('poison', 0.8), a('execute', 1.7, 0.3)],
    '111': [a('cleave', 1.6, 0.8), a('aoe', 1.0)],
    '112': [a('drain', 1.4, 1), a('charm')],
    '113': [a('cleave', 1.7, 0.7), a('burn', 0.8)],
    '114': [a('aoe', 1.05), a('stun', 0.5, 1)],
    '115': [a('hit', 0.75, 3), a('haste', 0.6)],
    '116': [a('hit', 0.55, 4), a('mark', 0.8)],
  };
  // cooldowns (in own turns) of each active kind
  const CD = { hit: 3, pierce: 3, cleave: 3, aoe: 4, burn: 4, poison: 3, rand: 3, blood: 3, execute: 4, gamble: 4, drain: 3, stun: 4, stunAll: 6, freeze: 6,
    weak: 4, silence: 3, mark: 3, charm: 5, judge: 4, dream: 3, blind: 3, heal: 3, healAll: 4, full: 5, ward: 3, ward1: 3, ark: 6, halve: 4, taunt: 4,
    buffAll: 4, buff1: 3, rage: 4, recharge: 3, haste: 5, revive: 5, vanish: 4, dispel: 3, foresee: 4, nova: 5, blaze: 3, tide: 3, gale: 3, bulwark: 3, flash: 3, erode: 3,
    guardUp: 4, critUp: 4, regenAll: 5, reflect: 4, evade: 4, sleep: 4, curse: 3, slow: 4, ugUp: 5, cleanseAll: 4, markAll: 4, combo: 3, detonate: 4, spUp: 4 };
  // short labels shown on buttons and trait chips
  const LBL = {
    hit: ['強撃', 'Strike'], pierce: ['貫通撃', 'Pierce'], cleave: ['貫き＋余波', 'Cleave'], aoe: ['全体攻撃', 'All foes'], burn: ['全体＋燃焼', 'Burn all'], poison: ['毒', 'Poison'],
    rand: ['連続攻撃', 'Barrage'], blood: ['捨て身', 'Reckless'], execute: ['とどめ', 'Execute'], gamble: ['一か八か', 'Gamble'], drain: ['吸収', 'Drain'], stun: ['行動封じ', 'Stun'],
    stunAll: ['全体封印', 'Stun all'], freeze: ['全体＋凍結', 'Freeze all'], weak: ['弱体化', 'Weaken'], silence: ['技封じ', 'Silence'], mark: ['弱点暴き', 'Expose'], charm: ['支配', 'Charm'],
    judge: ['天秤', 'Judgement'], dream: ['悪夢', 'Nightmare'], blind: ['空振り', 'Blind'], heal: ['回復', 'Heal'], healAll: ['全体回復', 'Heal all'], full: ['全快', 'Full heal'],
    ward: ['全体守護', 'Ward all'], ward1: ['無敵の守り', 'Aegis'], ark: ['全体無敵', 'Ark'], halve: ['被ダメ半減', 'Halve dmg'], taunt: ['挑発＋盾', 'Taunt'], buffAll: ['全体強化', 'Rally'],
    buff1: ['味方強化', 'Empower'], rage: ['自己強化', 'Rage'], recharge: ['再詠唱', 'Recharge'], haste: ['一斉攻撃', 'Haste'], revive: ['蘇生', 'Revive'], vanish: ['隠れ身', 'Vanish'],
    dispel: ['強化奪取', 'Steal'], foresee: ['未来視', 'Foresight'], nova: ['捨て身の全体', 'Nova'],
    blaze: ['烈火', 'Blaze'], tide: ['清流', 'Stream'], gale: ['疾風', 'Gale'], bulwark: ['岩壁', 'Rampart'], flash: ['閃光', 'Flash'], erode: ['侵蝕', 'Erode'],
    guardUp: ['守りの構え', 'Guard up'], critUp: ['会心強化', 'Crit up'], regenAll: ['継続回復', 'Regen'], reflect: ['反射', 'Reflect'], evade: ['回避強化', 'Evade up'],
    sleep: ['眠り', 'Sleep'], curse: ['呪い', 'Curse'], slow: ['遅延', 'Slow'], ugUp: ['奥義加速', 'Ult charge'], cleanseAll: ['全体浄化', 'Cleanse all'], combo: ['連撃', 'Combo'], detonate: ['起爆', 'Detonate'], spUp: ['SP回復', 'SP charge'], markAll: ['全体弱点暴き', 'Expose all'],
    regen: ['自己再生', 'Regenerate'], teamRegen: ['全体再生', 'Team regen'], mend: ['毎ターン癒し', 'Tend'], thorns: ['反撃', 'Thorns'], armor: ['堅牢', 'Armor'], berserk: ['逆境', 'Berserk'],
    grow: ['成長', 'Growth'], avenger: ['弔い', 'Avenger'], feast: ['喰らう', 'Feast'], again: ['追撃', 'Follow-up'], endure: ['踏みとどまる', 'Endure'], rebirth: ['不死', 'Rebirth'],
    deathBurst: ['死に際の一撃', 'Death burst'], deathWeak: ['置き土産', 'Parting curse'], deathHeal: ['最期の祈り', 'Last prayer'], auraAtk: ['鼓舞', 'Inspire'], auraHp: ['加護', 'Blessing'],
    auraWeak: ['威圧', 'Intimidate'], dodge: ['回避', 'Evasion'], guard: ['かばう', 'Guardian'], unity: ['結束', 'Unity'], echo: ['追加攻撃', 'Echo'], lotus: ['癒しの歩み', 'Lotus'],
    antiHeal: ['回復封じ', 'No healing'], guardian: ['大地の守り', 'Bulwark'], unshaken: ['不動', 'Unshaken'], pierceP: ['守り無視', 'Piercing'], engine: ['永久機関', 'Engine'], sap: ['吸精', 'Sap'],
  };
  // one-line effect text for the info sheet
  const N = x => Math.round(x * 100) / 100, P = x => Math.round(x * 100);
  const DESC = {
    ja: {
      hit: v => `敵1体に攻撃力×${N(v[0])}${v[1] > 1 ? `を${v[1]}回` : ''}${v[2] === 'S' ? '（最初から使える）' : v[2] === 'A' ? '。倒したらもう一度攻撃' : v[2] === 'R' ? '。味方全体の攻撃力アップ' : ''}`,
      pierce: v => `守りを無視して敵1体に×${N(v[0])}`, cleave: v => `敵1体に×${N(v[0])}、他の敵にも×${N(v[1])}`, aoe: v => `敵全体に×${N(v[0])}${v[1] === 'holy' ? '（闇・深淵・冥の敵には2倍）' : v[1] === 'heal' ? '＋味方全体を回復' : v[1] === 'recoil' ? '（味方にも少し反動）' : v[1] === 'grow' ? '。使うたびに威力アップ' : ''}`,
      burn: v => `敵全体に×${N(v[0])}＋${v[1] === 'poison' ? '毒' : '燃焼'}（2ターン継続ダメージ）`, poison: v => `敵1体に×${N(v[0])}＋毒（3ターン継続ダメージ）`, rand: v => `ランダムな敵に×${N(v[0])}を${v[1]}回`,
      blood: v => `体力を削って敵1体に×${N(v[0])}。体力が少ないほど強力`, execute: v => `敵1体に×${N(v[0])}。体力${P(v[1])}%以下なら倒す`, gamble: () => '50%で敵1体を倒す（ボスには大ダメージ）。外れると自分がダメージ',
      drain: v => `敵1体に×${N(v[0])}、与えた分だけ回復`, stun: v => `敵1体に×${N(v[0])}＋${v[1]}ターン行動不能${v[2] === 'weak' ? '・攻撃力ダウン' : ''}`, stunAll: v => `敵全体を${v[0]}ターン行動不能`, freeze: v => `敵全体に×${N(v[0])}＋1ターン行動不能`,
      weak: v => `${v[1] === 'all' ? '敵全体' : '敵1体'}の攻撃力を30%ダウン${v[0] ? `＋×${N(v[0])}` : ''}`, silence: v => `敵1体に×${N(v[0])}＋スキルを2ターン封じる`, mark: v => `敵1体に×${N(v[0])}＋受けるダメージ35%アップ`,
      charm: () => '敵1体を操り、仲間を攻撃させる（その敵は次の行動不能）', judge: v => `全員の中で一番高い攻撃力×${N(v[0])}のダメージ`, dream: v => `敵1体に×${N(v[0])}（行動不能の敵には2倍）、与えた分回復`, blind: v => `敵1体に×${N(v[0])}＋次の攻撃を空振りさせる`,
      heal: v => `一番弱っている味方を回復${v[1] === 'cleanse' ? '＋弱体解除' : ''}`, healAll: v => `味方全体を回復${v[1] === 'ward' ? '＋次のダメージを1回無効' : v[1] === 'cleanse' ? '＋弱体解除' : v[1] === 'atk' ? '＋攻撃力アップ' : ''}`, full: () => '一番弱っている味方を全回復',
      ward: v => `味方全体にシールド（攻撃力×${N(v[0])}）`, ward1: () => '一番弱っている味方が次のダメージを1回無効', ark: () => '味方全員が次のダメージを1回無効', halve: () => '次の敵のターン、味方の受けるダメージ半分',
      taunt: v => `2ターン敵の攻撃を引きつけ、自分にシールド（×${N(v[0])}）`, buffAll: v => `味方全体の攻撃力+${P(v[0])}%（2ターン）`, buff1: v => `一番強い味方の攻撃力+${P(v[0])}%（2ターン）`, rage: v => `自分の攻撃力+${P(v[0])}%（3ターン）`,
      recharge: v => `他の味方のスキル待ち時間を${v[0]}短縮`, haste: v => `他の味方全員がすぐに追加攻撃（×${N(v[0])}）`, revive: v => `倒れた味方を体力${P(v[0])}%で蘇生（いなければ全体回復）`,
      vanish: v => `次のターンまで狙われなくなり、敵1体に×${N(v[0])}`, dispel: v => `敵1体の強化とシールドを奪い×${N(v[0])}`, foresee: () => '次に味方が受ける攻撃を1回無効', nova: v => `体力を削って敵全体に×${N(v[0])}`,
      blaze: v => `敵1体に×${N(v[0])}＋燃焼（2ターン継続ダメージ）`, tide: () => '一番弱っている味方を回復＋弱体解除', gale: v => `敵全体に×${N(v[0])}。ブレイクゲージを大きく削る`,
      bulwark: v => `自分にシールド（×${N(v[0])}）＋1ターン敵の攻撃を引きつける`, flash: v => `敵1体に×${N(v[0])}。ブレイクゲージを非常に大きく削る`, erode: v => `敵1体に×${N(v[0])}＋2ターン受けるダメージ35%アップ`,
      guardUp: v => `${v[0] === 'self' ? '自分' : '味方全体'}の受けるダメージ30%カット（2ターン）`, critUp: v => `${v[1] === 'self' ? '自分' : '味方全体'}の会心率+${P(v[0])}%・会心ダメージアップ（2ターン）`,
      regenAll: v => `味方全体に継続回復（3ターン、毎ターン体力${P(v[0])}%）`, reflect: v => `2ターン、受けたダメージの${P(v[0])}%を反射＋敵の攻撃を引きつける`, evade: v => `味方全体の回避率+${P(v[0])}%（2ターン）`,
      sleep: v => `${v[1] === 'all' ? '敵全体' : '敵1体'}に×${N(v[0])}＋眠り（2ターン行動不能。攻撃を受けると目覚める）`, curse: v => `敵1体に×${N(v[0])}＋呪い（2ターン回復できない）`,
      combo: v => `敵1体に×${N(v[0])}の連撃を${v[1]}回（倒したら次の敵へ）`, detonate: v => `敵1体に×${N(v[0])}。相手の弱体1つごとに威力+45%し、弱体をすべて起爆して消す`, spUp: v => `チームのSPを+${v[0]}`,
      slow: v => `敵全体に×${N(v[0])}＋スキル待ち時間+1・奥義ゲージ減少`, ugUp: v => `他の味方全員の奥義ゲージ+${v[0]}`, cleanseAll: () => '味方全体の弱体を解除して少し回復', markAll: v => `敵全体に×${N(v[0])}＋受けるダメージ35%アップ（2ターン）`,
      regen: x => `毎ターン自分の体力を${P(x)}%回復`, teamRegen: x => `毎ターン味方全体の体力を${P(x)}%回復`, mend: x => `毎ターン一番弱っている味方を${P(x)}%回復`,
      thorns: x => `攻撃を受けると反撃（攻撃力×${N(x)}）`, armor: x => `受けるダメージ${P(x)}%カット`, berserk: x => `体力が半分以下で攻撃力×${N(x)}`, grow: x => `毎ターン攻撃力+${P(x)}%`,
      avenger: x => `味方が倒れるたび攻撃力+${P(x)}%`, feast: x => `敵を倒すたび回復＋攻撃力+${P(x)}%`, again: () => '敵を倒すと、もう一度攻撃', endure: () => '倒されても1回だけ踏みとどまる',
      rebirth: x => `倒されても1回だけ、次のターンに体力${P(x)}%で復活`, deathBurst: x => `倒されたとき敵全体に×${N(x)}`, deathWeak: () => '倒されたとき敵全体の攻撃力ダウン', deathHeal: x => `倒されたとき味方全体を${P(x)}%回復`,
      auraAtk: x => `いる限り味方全体の攻撃力+${P(x)}%`, auraHp: x => `味方全体の最大体力+${P(x)}%`, auraWeak: x => `いる限り敵全体の攻撃力-${P(x)}%`, dodge: x => `${P(x)}%の確率で攻撃を回避`,
      guard: () => '弱った味方への攻撃をかばう', unity: x => `味方が3体そろうと攻撃力+${P(x)}%`, echo: x => `攻撃のたびランダムな敵に追加攻撃（×${N(x)}）`, lotus: () => '攻撃のたび味方全体を少し回復',
      antiHeal: () => 'いる限り敵は回復できない', guardian: () => 'いる限り味方は倒されても1回踏みとどまる', unshaken: () => '行動不能・弱体化・技封じが効かない', pierceP: () => '通常攻撃がシールドを貫く', engine: () => '毎ターン味方全員のスキル待ち時間を追加で短縮', sap: () => '攻撃してきた敵の攻撃力を下げる',
    },
    en: {
      hit: v => `Hit one foe for ×${N(v[0])}${v[1] > 1 ? `, ${v[1]} times` : ''}${v[2] === 'S' ? ' (ready from turn 1)' : v[2] === 'A' ? '. Attack again on a kill' : v[2] === 'R' ? '. Rallies all allies' : ''}`,
      pierce: v => `Ignore shields, hit one foe ×${N(v[0])}`, cleave: v => `Hit one foe ×${N(v[0])}, the others ×${N(v[1])}`, aoe: v => `Hit all foes ×${N(v[0])}${v[1] === 'holy' ? ' (double vs shadow/abyss/death)' : v[1] === 'heal' ? ' and heal all allies' : v[1] === 'recoil' ? ' (slight recoil to allies)' : v[1] === 'grow' ? '. Grows with each use' : ''}`,
      burn: v => `Hit all foes ×${N(v[0])} and ${v[1] === 'poison' ? 'poison' : 'burn'} them (2 turns)`, poison: v => `Hit one foe ×${N(v[0])} and poison it (3 turns)`, rand: v => `Hit random foes ×${N(v[0])}, ${v[1]} times`,
      blood: v => `Pay HP to hit one foe ×${N(v[0])}; stronger when hurt`, execute: v => `Hit one foe ×${N(v[0])}; finish it below ${P(v[1])}% HP`, gamble: () => '50%: defeat a foe (heavy damage to bosses). Miss: take damage',
      drain: v => `Hit one foe ×${N(v[0])} and heal that much`, stun: v => `Hit one foe ×${N(v[0])}; it cannot act for ${v[1]} turn(s)${v[2] === 'weak' ? ' and is weakened' : ''}`, stunAll: v => `All foes cannot act for ${v[0]} turn(s)`, freeze: v => `Hit all foes ×${N(v[0])}; they cannot act next turn`,
      weak: v => `Lower ${v[1] === 'all' ? 'all foes’' : 'one foe’s'} attack by 30%${v[0] ? ` and hit ×${N(v[0])}` : ''}`, silence: v => `Hit one foe ×${N(v[0])} and seal its skills for 2 turns`, mark: v => `Hit one foe ×${N(v[0])}; it takes 35% more damage`,
      charm: () => 'Control a foe to strike its ally (it then loses a turn)', judge: v => `Deal the highest attack on the field ×${N(v[0])}`, dream: v => `Hit one foe ×${N(v[0])} (double if it cannot act) and heal`, blind: v => `Hit one foe ×${N(v[0])}; its next attack misses`,
      heal: v => `Heal the weakest ally${v[1] === 'cleanse' ? ' and cleanse' : ''}`, healAll: v => `Heal all allies${v[1] === 'ward' ? ' and block their next hit' : v[1] === 'cleanse' ? ' and cleanse' : v[1] === 'atk' ? ' and raise attack' : ''}`, full: () => 'Fully heal the weakest ally',
      ward: v => `Shield all allies (×${N(v[0])})`, ward1: () => 'The weakest ally blocks the next hit', ark: () => 'Every ally blocks the next hit', halve: () => 'Allies take half damage next enemy turn',
      taunt: v => `Draw attacks for 2 turns and gain a shield (×${N(v[0])})`, buffAll: v => `All allies +${P(v[0])}% attack (2 turns)`, buff1: v => `Strongest ally +${P(v[0])}% attack (2 turns)`, rage: v => `Self +${P(v[0])}% attack (3 turns)`,
      recharge: v => `Other allies’ skills recharge ${v[0]} turn(s) faster`, haste: v => `Every other ally attacks at once (×${N(v[0])})`, revive: v => `Revive a fallen ally at ${P(v[0])}% HP (else heal all)`,
      vanish: v => `Untargetable until your next turn; hit one foe ×${N(v[0])}`, dispel: v => `Steal a foe’s buffs and shield, hit ×${N(v[0])}`, foresee: () => 'Block the next attack on your party', nova: v => `Pay HP to hit all foes ×${N(v[0])}`,
      blaze: v => `Hit one foe ×${N(v[0])} and burn it (2 turns)`, tide: () => 'Heal the weakest ally and cleanse', gale: v => `Hit all foes ×${N(v[0])}; fills their break gauge fast`,
      bulwark: v => `Shield yourself (×${N(v[0])}) and draw attacks for 1 turn`, flash: v => `Hit one foe ×${N(v[0])}; fills its break gauge hugely`, erode: v => `Hit one foe ×${N(v[0])}; it takes 35% more damage for 2 turns`,
      guardUp: v => `${v[0] === 'self' ? 'You take' : 'All allies take'} 30% less damage (2 turns)`, critUp: v => `${v[1] === 'self' ? 'Self' : 'All allies'}: +${P(v[0])}% crit rate and harder crits (2 turns)`,
      regenAll: v => `All allies regenerate ${P(v[0])}% HP per turn (3 turns)`, reflect: v => `Reflect ${P(v[0])}% of damage taken and draw attacks (2 turns)`, evade: v => `All allies +${P(v[0])}% evasion (2 turns)`,
      sleep: v => `Hit ${v[1] === 'all' ? 'all foes' : 'one foe'} ×${N(v[0])} and put to sleep (2 turns; wakes when hit)`, curse: v => `Hit one foe ×${N(v[0])} and curse it (no healing, 2 turns)`,
      combo: v => `Hit one foe ×${N(v[0])}, ${v[1]} times (moves on if it falls)`, detonate: v => `Hit one foe ×${N(v[0])}, +45% per debuff on it, then detonate (clear) them`, spUp: v => `Team SP +${v[0]}`,
      slow: v => `Hit all foes ×${N(v[0])}; their skills slow by 1 and ult gauges drain`, ugUp: v => `Other allies +${v[0]} ult gauge`, cleanseAll: () => 'Cleanse all allies and heal a little', markAll: v => `Hit all foes ×${N(v[0])}; they take 35% more damage (2 turns)`,
      regen: x => `Recover ${P(x)}% HP every turn`, teamRegen: x => `All allies recover ${P(x)}% HP every turn`, mend: x => `Heal the weakest ally ${P(x)}% every turn`,
      thorns: x => `Strike back when hit (×${N(x)})`, armor: x => `Take ${P(x)}% less damage`, berserk: x => `Attack ×${N(x)} below half HP`, grow: x => `+${P(x)}% attack every turn`,
      avenger: x => `+${P(x)}% attack whenever an ally falls`, feast: x => `On a kill: heal and +${P(x)}% attack`, again: () => 'Attack again after a kill', endure: () => 'Survive a fatal blow once',
      rebirth: x => `Once, return next turn at ${P(x)}% HP`, deathBurst: x => `On defeat, hit all foes ×${N(x)}`, deathWeak: () => 'On defeat, weaken all foes', deathHeal: x => `On defeat, heal all allies ${P(x)}%`,
      auraAtk: x => `While alive, allies +${P(x)}% attack`, auraHp: x => `Allies +${P(x)}% max HP`, auraWeak: x => `While alive, foes −${P(x)}% attack`, dodge: x => `${P(x)}% chance to evade`,
      guard: () => 'Protects badly hurt allies', unity: x => `+${P(x)}% attack with a full party`, echo: x => `Each attack also hits a random foe (×${N(x)})`, lotus: () => 'Each attack heals all allies a little',
      antiHeal: () => 'While alive, foes cannot heal', guardian: () => 'While alive, allies survive a fatal blow once', unshaken: () => 'Immune to stun, weaken and silence', pierceP: () => 'Attacks pierce shields', engine: () => 'All allies’ skills recharge faster', sap: () => 'Weakens foes that strike it',
    },
  };
  const UFX = {
    ja: { heal: '味方全体を回復', revive: '倒れた味方を蘇生', inv: '味方全員が次の攻撃を無効', shield: '味方全体にシールド', buff: x => `味方の攻撃力+${P(x)}%`, crit: '味方の会心率アップ', regen: '味方に継続回復',
      guardUp: '味方の被ダメージ軽減', evade: '味方の回避アップ', cleanse: '味方の弱体解除', ug: x => `他の味方の奥義ゲージ+${x}`, stun: '行動不能', sleep: '眠り', burn: '燃焼', poison: '毒', weak: '攻撃力ダウン',
      mark: '被ダメージアップ', curse: '呪い（回復封じ）', slow: 'スキル遅延', dispel: '強化とシールドを剥がす', exec: x => `体力${P(x)}%以下の敵を即撃破`, drain: '与えたダメージで回復', pierce: '守り無視', brk: 'ブレイク特大' },
    en: { heal: 'heal all allies', revive: 'revive fallen allies', inv: 'allies block the next hit', shield: 'shield all allies', buff: x => `allies +${P(x)}% attack`, crit: 'allies crit up', regen: 'allies regenerate',
      guardUp: 'allies take less damage', evade: 'allies evasion up', cleanse: 'cleanse allies', ug: x => `other allies +${x} ult gauge`, stun: 'stun', sleep: 'sleep', burn: 'burn', poison: 'poison', weak: 'weaken',
      mark: 'expose', curse: 'curse (no healing)', slow: 'slow skills', dispel: 'strip buffs and shields', exec: x => `finish foes below ${P(x)}% HP`, drain: 'heal from damage dealt', pierce: 'ignores shields', brk: 'huge break' },
  };
  const ultDesc = (ul, lang) => { const ja = lang === 'ja', r = ul.r, [sc, m, h] = r, F = UFX[ja ? 'ja' : 'en'];
    const head = sc === 'one' ? (ja ? `敵1体に×${N(m)}${h > 1 ? `を${h}回` : ''}` : `Hit one foe ×${N(m)}${h > 1 ? `, ${h} times` : ''}`) : sc === 'all' ? (ja ? `敵全体に×${N(m)}` : `Hit all foes ×${N(m)}`)
      : sc === 'rand' ? (ja ? `ランダムな敵に×${N(m)}を${h}回` : `Hit random foes ×${N(m)}, ${h} times`) : '';
    const tail = r.slice(3).map(t => { const [k, s] = t.split(':'), f = F[k]; return typeof f === 'function' ? f(+s) : f || ''; }).filter(Boolean);
    return [head, ...tail].filter(Boolean).join(ja ? '・' : ', '); };
  const costOf = s => s.k === 'spUp' ? 0 : (CD[s.k] || 3) >= 5 && !s.el ? 2 : 1;
  const SP_MAX = 6;
  const descOf = (s, lang) => { const d = DESC[lang === 'ja' ? 'ja' : 'en'][s.k]; return d ? (s.p ? d(s.x) : d(s.v || [])) : ''; };
  const labelOf = (s, lang) => (LBL[s.k] || ['', ''])[lang === 'ja' ? 0 : 1];

  // fallback for spirits without a table entry (e.g. added later): read the text
  const RULES = [['revive', /呼び戻|蘇|復活/], ['aoe', /敵全体|すべての敵/], ['stun', /眠|行動できな|凍|封じ/], ['drain', /(ダメージ|喰ら|奪)[^。]*回復/],
    ['healAll', /(全体|すべて)[^。]*回復/], ['heal', /回復|癒/], ['ward', /無効|減らす|半分|守/], ['buffAll', /攻撃力[^。]*上/]];
  const ARGS = { revive: [0.4], aoe: [0.95], stun: [1.1, 1], drain: [1.6, 0.8], healAll: [1.1], heal: [2.2], ward: [1.4], buffAll: [0.35], hit: [2.1] };
  const guess = s => { const k = (RULES.find(([, r]) => r.test(s.d.ja)) || ['hit'])[0]; return a(k, ...ARGS[k]); };

  // ---- battle attributes: each spirit's element maps to one of six
  const ATTRS = ['fire', 'water', 'wind', 'earth', 'light', 'dark'];
  const ATTR_KEY = [['fire', /[炎焔陽機]|狐火/], ['water', /[水氷雨海露涙沼月夢雲]/], ['wind', /[風雷嵐空音歌鈴鐘]/], ['dark', /[闇影冥虚無血毒腐魂夜]/],
    ['light', /[光聖星虹]/], ['earth', /[地岩樹森花草鋼蜜金宝結晶竜泥拳獣]/]];
  const attrOf = ch => { if (ch._attr) return ch._attr; const e = ch.element.ja;
    let best = null, at = 99; for (const [k, r] of ATTR_KEY) { const m = e.search(r); if (m >= 0 && m < at) { at = m; best = k; } }
    return (ch._attr = best || ATTRS[parseInt(ch.id, 10) % 6]); };
  const ATTR_L = { fire: ['炎', 'Fire', '🔥'], water: ['水', 'Water', '💧'], wind: ['風', 'Wind', '🌪'], earth: ['地', 'Earth', '⛰'], light: ['光', 'Light', '✨'], dark: ['闇', 'Dark', '🌑'] };
  const BEATS = { fire: 'wind', wind: 'earth', earth: 'water', water: 'fire', light: 'dark', dark: 'light' };
  const aff = (a, b) => BEATS[a] === b ? 1.4 : BEATS[b] === a && !/light|dark/.test(a) ? 0.75 : 1;
  const ELEM_SK = {
    fire: [a('blaze', 1.4), { ja: '烈火の型', en: 'Blazing Form' }], water: [a('tide', 1.2), { ja: '清流の型', en: 'Clear Stream' }],
    wind: [a('gale', 0.55), { ja: '疾風の型', en: 'Gale Form' }], earth: [a('bulwark', 1.4), { ja: '岩壁の型', en: 'Stone Rampart' }],
    light: [a('flash', 1.1), { ja: '閃光の型', en: 'Flash Form' }], dark: [a('erode', 0.9), { ja: '侵蝕の型', en: 'Eroding Form' }],
  };

  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  function unit(ch, side, scale = 1, tag = '') {
    const m = RMUL[ch.rarity] * scale, max = Math.round((34 + ch.stats.hp * 8) * m);
    const at = attrOf(ch), es = ELEM_SK[at];
    const kit = (SIG[ch.id] || ch.skills.map(guess)).map((spec, i) => ({ ...spec, v: spec.v ? spec.v.slice() : undefined, s: ch.skills[i] || ch.skills[0] }));
    const X = typeof BX !== 'undefined' && BX[ch.id];
    if (X) kit.push({ k: X[2][0], v: X[2].slice(1), s: { n: { ja: X[0], en: X[1] } }, s3: true });
    const X2 = typeof BX2 !== 'undefined' && BX2[ch.id];
    if (X2) [[0, 2], [3, 5]].forEach(([n, k], j) => kit.push({ k: X2[k][0], v: X2[k].slice(1), s: { n: { ja: X2[n], en: X2[n + 1] } }, s3: true, sx: j + 4 }));
    kit.push({ ...es[0], v: es[0].v.slice(), s: { n: es[1] }, el: true });
    const u = { ch, side, tag, max, hp: max, atk: (7 + ch.stats.atk * 2.1) * m, sh: 0, stun: 0, buf: 0, bufT: 0, weak: 0, weakT: 0, mark: 0, markT: 0, dot: 0, dotT: 0,
      inv: 0, halve: 0, taunt: 0, vanish: 0, blind: 0, brk: 0, broken: 0, guard: 0, intent: null,
      gupT: 0, crit: 0, critT: 0, rgn: 0, rgnT: 0, refl: 0, reflT: 0, eva: 0, evaT: 0, sleep: 0, curseT: 0, ug: 0,
      ul: X ? { n: { ja: X[3], en: X[4] }, r: X[5] } : { n: { ja: '奥義', en: 'Ultimate' }, r: ['all', 2, 1] }, attr: at, dead: false, used: {}, pas: {}, sk: [], kit, aura: 0, auraT: 0,
      ul2: X2 && X2[8] ? { n: { ja: X2[6], en: X2[7] }, r: X2[8], two: 1 } : null };
    u.ugMax = u.ul2 ? 200 : 100;
    kit.forEach(s => { if (s.p) u.pas[s.k] = s.x; else u.sk.push({ ...s, cd: s.v && s.v[2] === 'S' ? 0 : u.sk.length % 3 + 1 }); });
    return u;
  }

  const MAX_FLOOR = 30;
  const isBoss = f => f % 5 === 0;
  const scaleOf = f => (0.54 + f * 0.035) * (f <= 3 ? 1 : 1.06) * (f >= 9 ? 0.95 : 1);
  function foesOf(f, chars) {
    const r = rng(f * 7919 + 13), n = f <= 2 ? 1 : f <= 4 ? 2 : 3;
    const tier = f < 4 ? ['RARE'] : f < 9 ? ['RARE', 'EPIC'] : f < 16 ? ['EPIC', 'LEGEND'] : f < 24 ? ['EPIC', 'LEGEND', 'GENESIS'] : ['LEGEND', 'GENESIS'];
    const used = new Set(), pick = rs => { const l = chars.filter(c => rs.includes(c.rarity) && !used.has(c.id)); const c = l[Math.floor(r() * l.length)]; used.add(c.id); return c; };
    const out = [];
    for (let i = 0; i < n; i++) out.push(unit(pick(tier), 'e', scaleOf(f)));
    if (isBoss(f)) { const b = unit(pick(f >= 15 ? ['GENESIS'] : ['LEGEND']), 'e', scaleOf(f) * 1.06, 'boss'); b.max = b.hp = Math.round(b.max * 1.35); out.splice(Math.min(1, out.length), n >= 3 ? 1 : 0, b); }
    return out.slice(0, 3);
  }

  function battle(team, foes) {
    const BB = { p: team, e: foes, turn: 1, side: 'p', over: null, parry: { p: 0, e: 0 }, hits: { p: 0, e: 0 }, chain: { p: 0, e: 0 }, bond: 0, sp: { p: 4, e: 4 } };
    // bonds: only the bonded spirits themselves get a small lift (+6% attack, +20 ult gauge, once however many bonds they share),
    // so a bonded team is a little stronger and gets the Bond Arte, but never so much stronger that it crowds out every other team
    BB.pairs = []; BB.bondUsed = {};
    if (typeof LINKS !== 'undefined') { const bonded = new Set();
      for (let i = 0; i < team.length; i++) for (let j = i + 1; j < team.length; j++) if ((LINKS.by[team[i].ch.id] || []).includes(team[j].ch.id)) { BB.pairs.push([team[i], team[j]]); bonded.add(team[i]); bonded.add(team[j]); }
      BB.bond = BB.pairs.length; bonded.forEach(u => { u.atk *= 1.06; u.ug = Math.min(u.ugMax, u.ug + 20); }); }
    for (const side of ['p', 'e']) { const l = BB[side], hp = l.reduce((s, u) => s + (u.pas.auraHp || 0), 0); if (hp) l.forEach(u => { u.max = Math.round(u.max * (1 + hp)); u.hp = u.max; }); }
    return BB;
  }
  const alive = l => l.filter(u => !u.dead);
  const mates = u => u.side === 'p' ? B.p : B.e;
  const rivals = u => u.side === 'p' ? B.e : B.p;
  const has = (l, k) => alive(l).some(u => u.pas[k] !== undefined);
  const sum = (l, k) => alive(l).reduce((s, u) => s + (u.pas[k] || 0), 0);
  const targetable = l => { const al = alive(l), v = al.filter(u => !u.vanish); return v.length ? v : al; };

  let B = null, chain = 0; const brokeNow = []; // the battle being resolved
  function eatk(u) {
    let m = 1 + u.buf + sum(mates(u), 'auraAtk') - u.weak - sum(rivals(u), 'auraWeak');
    if (u.pas.unity && alive(mates(u)).length >= 3) m += u.pas.unity;
    let v = u.atk * Math.max(0.3, m);
    if (u.pas.berserk && u.hp <= u.max / 2) v *= u.pas.berserk;
    return v;
  }
  // elemental reactions: a hit leaves its element on the target for 2 turns; a different element then reacts
  const RX = {
    'fire+water': { k: 'vapor', m: 1.6 },
    'fire+wind': { k: 'wildfire', m: 1.2, fx: (s, t, ev) => alive(mates(t)).forEach(f => { f.dot = Math.max(f.dot, eatk(s) * 0.28); f.dotT = Math.max(f.dotT, 2); ev.push({ t: 'dot', u: f }); }) },
    'earth+fire': { k: 'magma', m: 1.35, fx: (s, t) => { if (!t.broken) t.brk = Math.min(99, t.brk + 30); } },
    'water+wind': { k: 'frost', m: 1.2, fx: (s, t, ev) => { if (t.dead) return; if (t.tag === 'boss') { if (!t.broken) t.brk = Math.min(99, t.brk + 25); } else { t.stun = Math.max(t.stun, 1); ev.push({ t: 'stun', u: t }); } } },
    'earth+water': { k: 'mire', m: 1.2, fx: (s, t, ev) => slowU(t, ev) },
    'earth+wind': { k: 'sandstorm', m: 1.2, fx: (s, t, ev) => alive(mates(t)).forEach(f => { f.weak = Math.max(f.weak, 0.3); f.weakT = 2; ev.push({ t: 'weak', u: f }); }) },
    'dark+light': { k: 'annihilate', m: 2.0, fx: (s, t) => { if (!t.broken) t.brk = Math.min(99, t.brk + 40); } },
  };
  const REACT = (a, b) => { const k = [a, b].sort().join('+'); if (RX[k]) return RX[k];
    if (a === 'light' || b === 'light') return { k: 'radiance', m: 1.3, fx: s => alive(mates(s)).forEach(m => { m.hp = Math.min(m.max, m.hp + Math.round(m.max * 0.05)); }) };
    if (a === 'dark' || b === 'dark') return { k: 'corrode', m: 1.3, fx: (s, t, ev) => { if (t.dead) return; t.mark = 1; t.markT = 2; curseU(t, ev); } };
    return null; };
  function hurt(src, tg, mul, ev, o = {}) {
    if (!tg || tg.dead) return 0;
    if (!o.fixed && tg.pas.dodge && Math.random() < tg.pas.dodge) { ev.push({ t: 'miss', u: tg }); return 0; }
    if (!o.fixed && tg.evaT && Math.random() < tg.eva) { ev.push({ t: 'miss', u: tg }); return 0; }
    if (!o.fixed && B.parry[tg.side] > 0) { B.parry[tg.side]--; ev.push({ t: 'block', u: tg }); return 0; }
    if (!o.fixed && tg.inv > 0) { tg.inv--; ev.push({ t: 'block', u: tg }); return 0; }
    const cb = src && src.critT ? src.crit : 0, crit = !o.fixed && Math.random() < 0.12 + cb, af = !o.fixed && src ? aff(src.attr, tg.attr) : 1;
    let v = (o.fixed || eatk(src) * mul * (0.9 + Math.random() * 0.2)) * (crit ? (cb ? 1.75 : 1.5) : 1);
    if (!o.fixed && src) v *= 1 + Math.min(0.45, (B.hits[src.side] || 0) * 0.015);
    if (tg.gupT) v *= 0.7;
    if (!o.fixed) { v *= af; if (tg.broken) v *= 1.6; if (tg.mark) v *= 1.35; if (tg.halve) v *= 0.5; if (tg.guard) v *= 0.5; if (tg.dr) v *= 1 - tg.dr; if (tg.pas.armor && !o.pierce) v *= 1 - tg.pas.armor;
      if (!tg.broken && src) { let g = (o.brk || 13) * Math.max(0.6, Math.min(2.2, mul)) * (af > 1 ? 1.8 : af < 1 ? 0.6 : 1) * (crit ? 1.3 : 1);
        if (tg.tag === 'boss') g *= 0.45; if (tg.guard) g *= 0.4; if (tg.side === 'p') g *= 0.7;
        tg.brk = Math.min(100, tg.brk + g);
        if (tg.brk >= 100) { tg.broken = 2; tg.stun = Math.max(tg.stun, 1); tg.taunt = 0; brokeNow.push(tg); gain(src, 12); } } }
    let rx = null;
    if (!o.fixed && !o.dot && src && src.side !== tg.side) { const el = o.el || src.attr;
      if (tg.aura && tg.aura !== el) { rx = REACT(tg.aura, el); tg.aura = 0; tg.auraT = 0; if (rx) v *= rx.m; } else { tg.aura = el; tg.auraT = 2; } }
    // elemental ward (beta tower floors 31+; no unit in the main game has one): only the attribute that beats the bearer breaks it at once,
    // other hits are cut to 45% and wear it down one layer each, so a team without that attribute is slowed, never locked out
    let wd = '';
    if (tg.ward > 0 && !o.fixed && !o.dot && src && src.side !== tg.side) { const el = o.el || src.attr;
      if (BEATS[el] === tg.attr) { tg.ward = 0; v *= 1.25; wd = 'weak'; } else { v *= 0.45; tg.ward--; wd = tg.ward ? 'hold' : 'wear'; } }
    v = Math.max(1, Math.round(v));
    let absorbed = 0; if (tg.sh > 0 && !o.pierce && (!o.fixed || o.sh)) { absorbed = Math.min(tg.sh, v); tg.sh -= absorbed; v -= absorbed; }
    const hp0 = tg.hp; tg.hp = Math.max(0, tg.hp - v);
    if (!o.fixed && src) B.hits[src.side] = (B.hits[src.side] || 0) + 1;
    ev.push({ t: 'dmg', u: tg, v, crit, absorbed, dot: !!o.dot, af, over: tg.hp <= 0 ? v - hp0 : 0, rx: rx ? rx.k : '', hits: src && !o.fixed ? B.hits[src.side] : 0, by: src ? src.side : '', wd });
    if (wd === 'weak' || wd === 'wear') ev.push({ t: 'ward', u: tg, weak: wd === 'weak' });
    // boss awakening: first time under half HP it powers up once (atk +25% for the rest of the fight, gauge +50, break reset)
    if (tg.tag === 'boss' && !tg.ph2 && tg.hp > 0 && tg.hp <= tg.max * 0.5) { tg.ph2 = 1; tg.atk *= 1.25; tg.ug = Math.min(tg.ugMax || 100, tg.ug + 50); if (!tg.broken) tg.brk = 0; ev.push({ t: 'phase', u: tg }); }
    if (rx) { ev.push({ t: 'react', u: tg, r: rx.k, by: src.side }); spAdd(src.side, 1); gain(src, 6); rx.fx && rx.fx(src, tg, ev); }
    if (!o.dot) gain(tg, 8); if (src && !o.fixed) gain(src, 4 + (af > 1 ? 3 : 0) + (crit ? 2 : 0));
    if (tg.sleep && !o.dot && tg.hp > 0) { tg.sleep = 0; tg.stun = 0; ev.push({ t: 'wake', u: tg }); }
    while (brokeNow.length) ev.push({ t: 'break', u: brokeNow.shift() });
    if (tg.hp <= 0) {
      if (tg.pas.endure !== undefined && !tg.used.endure) { tg.used.endure = 1; tg.hp = Math.max(1, Math.round(tg.max * (tg.pas.endure < 1 ? tg.pas.endure : 0))); ev.push({ t: 'endure', u: tg }); }
      else if (!tg.used.guardian && alive(mates(tg)).some(m => m !== tg && m.pas.guardian !== undefined)) { tg.used.guardian = 1; tg.hp = 1; ev.push({ t: 'endure', u: tg }); }
      else ko(src, tg, ev);
    }
    if (!o.fixed && !o.noThorns && !tg.dead && src && !src.dead && src !== tg && src.side !== tg.side) {
      if (tg.pas.thorns) hurt(tg, src, tg.pas.thorns, ev, { noThorns: true });
      if (tg.reflT && v > 0) hurt(tg, src, 0, ev, { fixed: Math.max(1, Math.round(v * tg.refl)), noThorns: true });
      if (tg.pas.sap && !src.pas.unshaken) { src.weak = Math.max(src.weak, tg.pas.sap); src.weakT = 2; }
    }
    return v;
  }
  function ko(src, tg, ev) {
    tg.dead = true; tg.hp = 0; tg.sh = 0; tg.stun = 0; tg.brk = 0; tg.broken = 0; tg.guard = 0; tg.dot = tg.dotT = 0; tg.taunt = 0; ev.push({ t: 'ko', u: tg });
    if (tg.pas.rebirth && !tg.used.rebirth) { tg.used.rebirth = 1; tg.reborn = 1; ev.push({ t: 'soon', u: tg }); }
    alive(mates(tg)).forEach(m => { if (m.pas.avenger) { m.atk *= 1 + m.pas.avenger; ev.push({ t: 'buff', u: m }); } });
    (B.pairs || []).forEach(([a, b]) => { const m = a === tg ? b : b === tg ? a : null; if (m && !m.dead && !m.oath) { m.oath = 1; m.atk *= 1.15; gain(m, 30); ev.push({ t: 'oath', u: m, by: tg }); } });
    if (tg.pas.deathBurst) alive(rivals(tg)).forEach(f => hurt(tg, f, tg.pas.deathBurst, ev, { noThorns: true }));
    if (tg.pas.deathWeak) alive(rivals(tg)).forEach(f => { if (!f.pas.unshaken) { f.weak = 0.3; f.weakT = 2; ev.push({ t: 'weak', u: f }); } });
    if (tg.pas.deathHeal) alive(mates(tg)).forEach(m => mend(m, m.max * tg.pas.deathHeal, ev));
    if (src && !src.dead && src.side !== tg.side) {
      if (src.pas.feast) { src.atk *= 1 + src.pas.feast; mend(src, src.max * 0.15, ev); }
      if (src.pas.again !== undefined || src.flagA) src.killed = 1;
    }
  }
  function mend(tg, v, ev) {
    if (!tg || tg.dead) return 0;
    if (has(rivals(tg), 'antiHeal') || tg.curseT) { ev.push({ t: 'noheal', u: tg }); return 0; }
    const h = Math.min(tg.max - tg.hp, Math.round(v)); if (h > 0) { tg.hp += h; ev.push({ t: 'heal', u: tg, v: h }); } return h;
  }
  const cleanse = m => { m.weak = m.weakT = 0; m.mark = m.markT = 0; m.dot = m.dotT = 0; m.stun = 0; m.curseT = 0; m.sleep = 0; };
  const gain = (u, n) => { if (!u || u.dead) return; u.ug = Math.min(u.ugMax || 100, u.ug + n * (u.side === 'e' ? 0.6 : 1)); };
  const spAdd = (side, n) => { if (B && B.sp) B.sp[side] = Math.max(0, Math.min(SP_MAX, B.sp[side] + n)); };
  function sleepU(m, n, ev) { if (m.dead || m.pas.unshaken !== undefined) return; m.stun = Math.max(m.stun, m.tag === 'boss' ? 1 : n); m.sleep = 1; ev.push({ t: 'sleep', u: m }); }
  function curseU(m, ev) { if (m.dead) return; m.curseT = 2; ev.push({ t: 'curse', u: m }); }
  function slowU(m, ev) { if (m.dead || m.pas.unshaken !== undefined) return; m.sk.forEach(s => { s.cd = Math.max(s.cd, 0) + 1; }); m.ug = Math.max(0, m.ug - 20); ev.push({ t: 'slow', u: m }); }
  const status = (m, k, ev) => { if (m.dead || (m.pas.unshaken !== undefined && /stun|weak|sil/.test(k))) return false; ev.push({ t: k, u: m }); return true; };

  // perform one action: act = 'atk' | 'ougi' | skill index ; returns the events to animate
  function act(BB, u, which, target, pow = 1) {
    B = BB; const base = u.atk; if (pow !== 1) u.atk = base * pow;
    try { return act0(u, which, target); } finally { if (pow !== 1) u.atk = u.atk / pow; }
  }
  function act0(u, which, target) {
    const ev = [], fr = mates(u), en = rivals(u), foes = targetable(en);
    if (!foes.length) return ev;
    if (which === 'ult2' && (!u.ul2 || u.ug < 200)) which = 'ult';
    if (which === 'ult' && u.ug < 100) which = 'atk';
    if (which === 'bond') { const p = bondOf(B, u); if (p) return bondAct(u, p, ev); which = u.ug >= 100 ? 'ult' : 'atk'; }
    if (which === 'ult' || which === 'ult2') { if (!target || target.dead || target.side === u.side) target = foes[0]; return ultAct(u, target, ev, which === 'ult2'); }
    if (typeof which === 'number' && u.side === 'p' && u.sk[which] && costOf(u.sk[which]) > B.sp.p) which = 'atk';
    if (u.blind) { u.blind = 0; ev.push({ t: 'use', u, a: 'atk' }, { t: 'miss', u }); return ev; }
    if (!target || target.dead || target.side === u.side || (target.vanish && foes.some(f => !f.vanish))) target = foes[0];
    // guardians step in front of badly hurt allies
    const cover = t => { if (!t || t.hp / t.max > 0.35) return t; const g = alive(mates(t)).find(m => m !== t && m.pas.guard !== undefined && m.hp / m.max > 0.4); return g && Math.random() < 0.7 ? g : t; };
    const A = eatk(u);
    if (which === 'atk') {
      ev.push({ t: 'use', u, a: 'atk' }); hurt(u, cover(target), 1, ev, { pierce: u.pas.pierceP !== undefined });
      if (u.pas.echo) { const l = alive(en); if (l.length) hurt(u, l[Math.floor(Math.random() * l.length)], u.pas.echo, ev); }
      if (u.pas.lotus) alive(fr).forEach(m => mend(m, A * u.pas.lotus * 0.4, ev));
      gain(u, 18); spAdd(u.side, 1); followUp(u, ev); return ev;
    }
    if (which === 'guard') { gain(u, 10); spAdd(u.side, 2); u.guard = 1; u.brk = Math.max(0, u.brk - 25); u.sk.forEach(s => { if (s.cd > 0) s.cd--; }); ev.push({ t: 'use', u, a: 'guard' }, { t: 'guard', u }, { t: 'cd', u }); return ev; }
    if (which === 'ougi') { ev.push({ t: 'use', u, a: 'ougi' }); alive(fr).forEach(m => alive(en).forEach(f => hurt(m, f, 0.75, ev))); return ev; }
    const sk = u.sk[which], v = sk.v || []; sk.cd = (CD[sk.k] || 3) + 1; spAdd(u.side, -costOf(sk)); ev.push({ t: 'use', u, a: which, sk });
    const weakest = () => alive(fr).sort((x, y) => x.hp / x.max - y.hp / y.max)[0];
    const stun = (m, n) => { if (status(m, 'stun', ev)) m.stun = Math.max(m.stun, m.tag === 'boss' ? 1 : n); };
    switch (sk.k) {
      case 'hit': { let t = cover(target); u.flagA = v[2] === 'A'; for (let i = 0; i < (v[1] || 1); i++) { if (t.dead) t = targetable(en)[0]; if (!t) break; hurt(u, t, v[0], ev); }
        if (v[2] === 'R') alive(fr).forEach(m => { m.buf = Math.max(m.buf, 0.15); m.bufT = 2; ev.push({ t: 'buff', u: m }); }); break; }
      case 'pierce': hurt(u, target, v[0], ev, { pierce: true }); break;
      case 'cleave': hurt(u, cover(target), v[0], ev); alive(en).filter(f => f !== target).forEach(f => hurt(u, f, v[1], ev)); break;
      case 'aoe': alive(en).forEach(f => { const holy = v[1] === 'holy' && /闇|深淵|冥/.test(f.ch.element.ja); hurt(u, f, v[0] * (holy ? 2 : 1), ev); });
        if (v[1] === 'heal') alive(fr).forEach(m => mend(m, A * 0.6, ev));
        if (v[1] === 'recoil') alive(fr).forEach(m => { if (m !== u) hurt(u, m, 0, ev, { fixed: Math.max(1, Math.round(A * 0.12)) }); });
        if (v[1] === 'grow') v[0] += 0.2; break;
      case 'burn': alive(en).forEach(f => { hurt(u, f, v[0], ev); if (!f.dead) { f.dot = Math.max(f.dot, A * 0.25); f.dotT = 2; ev.push({ t: 'dot', u: f }); } }); break;
      case 'poison': hurt(u, target, v[0], ev); if (!target.dead) { target.dot = Math.max(target.dot, A * 0.35); target.dotT = 3; ev.push({ t: 'dot', u: target }); } break;
      case 'rand': for (let i = 0; i < v[1]; i++) { const l = alive(en); if (!l.length) break; hurt(u, l[Math.floor(Math.random() * l.length)], v[0], ev); } break;
      case 'blood': { const c = Math.round(u.hp * 0.15); u.hp = Math.max(1, u.hp - c); ev.push({ t: 'dmg', u, v: c, self: true }); hurt(u, target, v[0] * (1 + (1 - u.hp / u.max)), ev); break; }
      case 'nova': { const c = Math.round(u.hp * 0.2); u.hp = Math.max(1, u.hp - c); ev.push({ t: 'dmg', u, v: c, self: true }); alive(en).forEach(f => hurt(u, f, v[0], ev)); break; }
      case 'execute': hurt(u, target, v[0], ev); if (!target.dead && target.hp / target.max <= v[1] * (target.tag === 'boss' ? 0.5 : 1)) { ev.push({ t: 'exec', u: target }); ko(u, target, ev); } break;
      case 'gamble': if (Math.random() < 0.5) { if (target.tag === 'boss') hurt(u, target, 3, ev); else { ev.push({ t: 'exec', u: target }); ko(u, target, ev); } }
        else { const c = Math.round(u.max * 0.2); u.hp = Math.max(1, u.hp - c); ev.push({ t: 'dmg', u, v: c, self: true }); } break;
      case 'drain': { const d = hurt(u, target, v[0], ev); mend(u, d * (v[1] || 1), ev); break; }
      case 'dream': { const d = hurt(u, target, v[0] * (target.stun ? 2 : 1), ev); mend(u, d, ev); break; }
      case 'stun': hurt(u, target, v[0], ev); if (!target.dead) { stun(target, v[1] || 1); if (v[2] === 'weak' && status(target, 'weak', ev)) { target.weak = 0.3; target.weakT = 2; } } break;
      case 'stunAll': alive(en).forEach(f => stun(f, v[0])); break;
      case 'freeze': alive(en).forEach(f => { hurt(u, f, v[0], ev); if (!f.dead) stun(f, 1); }); break;
      case 'weak': (v[1] === 'all' ? alive(en) : [target]).forEach(f => { if (v[0]) hurt(u, f, v[0], ev); if (!f.dead && status(f, 'weak', ev)) { f.weak = 0.3; f.weakT = 2; } }); break;
      case 'silence': hurt(u, target, v[0], ev); if (!target.dead && status(target, 'sil', ev)) target.sk.forEach(s => { s.cd = Math.max(s.cd, 0) + 2; }); break;
      case 'mark': if (v[0]) hurt(u, target, v[0], ev); if (!target.dead) { target.mark = 1; target.markT = 2; ev.push({ t: 'mark', u: target }); } break;
      case 'blind': hurt(u, target, v[0], ev); if (!target.dead) { target.blind = 1; ev.push({ t: 'blind', u: target }); } break;
      case 'charm': { const others = alive(en).filter(f => f !== target); ev.push({ t: 'charm', u: target });
        hurt(target, others.length ? others[Math.floor(Math.random() * others.length)] : target, others.length ? 1.2 : 0.6, ev, { noThorns: true }); if (!target.dead) stun(target, 1); break; }
      case 'judge': { const top = Math.max(...[...alive(B.p), ...alive(B.e)].map(eatk)); hurt(u, target, v[0] * top / A, ev); break; }
      case 'heal': { const m = weakest(); if (v[1] === 'cleanse') cleanse(m); mend(m, A * v[0] + m.max * 0.12, ev); break; }
      case 'healAll': alive(fr).forEach(m => { if (v[1] === 'cleanse') cleanse(m); mend(m, A * v[0] + m.max * 0.07, ev);
        if (v[1] === 'ward') { m.inv = Math.max(m.inv, 1); ev.push({ t: 'shield', u: m }); } if (v[1] === 'atk') { m.buf = Math.max(m.buf, 0.3); m.bufT = 2; ev.push({ t: 'buff', u: m }); } }); break;
      case 'full': { const m = weakest(); mend(m, m.max, ev); break; }
      case 'ward': alive(fr).forEach(m => { m.sh += Math.round(A * v[0]); ev.push({ t: 'shield', u: m }); }); break;
      case 'ward1': { const m = weakest(); m.inv += 1; ev.push({ t: 'shield', u: m }); break; }
      case 'ark': alive(fr).forEach(m => { m.inv = Math.max(m.inv, 1); ev.push({ t: 'shield', u: m }); }); break;
      case 'halve': alive(fr).forEach(m => { m.halve = 1; ev.push({ t: 'shield', u: m }); }); break;
      case 'taunt': u.taunt = 2; u.sh += Math.round(A * v[0]); ev.push({ t: 'taunt', u }, { t: 'shield', u }); break;
      case 'buffAll': alive(fr).forEach(m => { m.buf = Math.max(m.buf, v[0]); m.bufT = 2; ev.push({ t: 'buff', u: m }); }); break;
      case 'buff1': { const m = alive(fr).sort((x, y) => eatk(y) - eatk(x))[0]; m.buf = Math.max(m.buf, v[0]); m.bufT = 2; ev.push({ t: 'buff', u: m }); break; }
      case 'rage': u.buf = Math.max(u.buf, v[0]); u.bufT = 3; ev.push({ t: 'buff', u }); break;
      case 'recharge': alive(fr).forEach(m => { if (m === u) return; m.sk.forEach(s => { s.cd = Math.max(0, s.cd - v[0]); }); ev.push({ t: 'cd', u: m }); }); break;
      case 'haste': alive(fr).forEach(m => { if (m === u || m.stun) return; const l = targetable(en); if (l.length) hurt(m, l.includes(target) ? target : l[0], v[0], ev); }); break;
      case 'revive': { const d = fr.find(m => m.dead && !m.reborn);
        if (d) { d.dead = false; cleanse(d); d.hp = Math.round(d.max * v[0]); ev.push({ t: 'revive', u: d }); } else alive(fr).forEach(m => mend(m, A * 0.9 + m.max * 0.06, ev)); break; }
      case 'vanish': u.vanish = 1; ev.push({ t: 'vanish', u }); if (v[0]) hurt(u, target, v[0], ev); break;
      case 'dispel': { const g = target.buf; target.buf = target.bufT = 0; target.sh = 0; hurt(u, target, v[0], ev, { pierce: true }); if (g) { u.buf = Math.max(u.buf, g); u.bufT = 2; ev.push({ t: 'buff', u }); } break; }
      case 'foresee': B.parry[u.side] += 1; alive(fr).forEach(m => ev.push({ t: 'shield', u: m })); break;
      case 'blaze': hurt(u, cover(target), v[0], ev); if (!target.dead) { target.dot = Math.max(target.dot, A * 0.3); target.dotT = 2; ev.push({ t: 'dot', u: target }); } break;
      case 'tide': { const m = weakest(); cleanse(m); mend(m, A * v[0] + m.max * 0.1, ev); break; }
      case 'gale': alive(en).forEach(f => hurt(u, f, v[0], ev, { brk: 34 })); break;
      case 'bulwark': u.taunt = Math.max(u.taunt, 1); u.sh += Math.round(A * v[0]); ev.push({ t: 'taunt', u }, { t: 'shield', u }); break;
      case 'flash': hurt(u, cover(target), v[0], ev, { brk: 52 }); break;
      case 'erode': hurt(u, target, v[0], ev, { brk: 24 }); if (!target.dead) { target.mark = 1; target.markT = 2; ev.push({ t: 'mark', u: target }); } break;
      case 'combo': { let t = cover(target); for (let i = 0; i < v[1]; i++) { if (!t || t.dead) { const l = targetable(en); if (!l.length) break; t = l[0]; } hurt(u, t, v[0], ev, { brk: 9 }); } break; }
      case 'detonate': { const n = [target.weak, target.mark, target.dotT > 0, target.curseT > 0, target.stun > 0, target.blind].filter(Boolean).length;
        ev.push({ t: 'deto', u: target, n }); hurt(u, target, v[0] * (1 + 0.45 * n), ev, { brk: 20 + n * 10 });
        if (!target.dead) { target.weak = target.weakT = 0; target.mark = target.markT = 0; target.dot = target.dotT = 0; target.curseT = 0; target.blind = 0; } break; }
      case 'spUp': spAdd(u.side, v[0]); alive(fr).forEach(m => ev.push({ t: 'spup', u: m })); break;
      case 'guardUp': (v[0] === 'self' ? [u] : alive(fr)).forEach(m => { m.gupT = 2; ev.push({ t: 'gup', u: m }); }); break;
      case 'critUp': (v[1] === 'self' ? [u] : alive(fr)).forEach(m => { m.crit = Math.max(m.crit, v[0]); m.critT = 2; ev.push({ t: 'critup', u: m }); }); break;
      case 'regenAll': alive(fr).forEach(m => { m.rgn = Math.max(m.rgn, v[0]); m.rgnT = 3; ev.push({ t: 'rgn', u: m }); }); break;
      case 'reflect': u.refl = v[0]; u.reflT = 2; u.taunt = Math.max(u.taunt, 1); ev.push({ t: 'refl', u }, { t: 'taunt', u }); break;
      case 'evade': alive(fr).forEach(m => { m.eva = Math.max(m.eva, v[0]); m.evaT = 2; ev.push({ t: 'eva', u: m }); }); break;
      case 'sleep': (v[1] === 'all' ? alive(en) : [target]).forEach(f => { if (v[0]) hurt(u, f, v[0], ev); if (!f.dead) sleepU(f, 2, ev); }); break;
      case 'curse': hurt(u, target, v[0], ev); if (!target.dead) curseU(target, ev); break;
      case 'slow': alive(en).forEach(f => { if (v[0]) hurt(u, f, v[0], ev); if (!f.dead) slowU(f, ev); }); break;
      case 'ugUp': alive(fr).forEach(m => { if (m === u) return; m.ug = Math.min(100, m.ug + v[0]); ev.push({ t: 'ugup', u: m }); }); break;
      case 'cleanseAll': alive(fr).forEach(m => { cleanse(m); mend(m, A * v[0] + m.max * 0.05, ev); }); break;
      case 'markAll': alive(en).forEach(f => { if (v[0]) hurt(u, f, v[0], ev); if (!f.dead) { f.mark = 1; f.markT = 2; ev.push({ t: 'mark', u: f }); } }); break;
    }
    gain(u, 24); followUp(u, ev); return ev;
  }
  // personal Ultimate: one big composite move, chaining ults in a turn stacks power
  function ultAct(u, target, ev, two) {
    const ul = two ? u.ul2 : u.ul, fr = mates(u), en = rivals(u), r = ul.r, sc = r[0], mul = r[1], hits = r[2] || 1, fx = r.slice(3), A = eatk(u);
    ev.push({ t: 'use', u, a: two ? 'ult2' : 'ult', ul }); u.ug = Math.max(0, u.ug - (two ? 200 : 100));
    const n = B.chain[u.side] = (B.chain[u.side] || 0) + 1, cm = 1 + 0.25 * (n - 1); if (n > 1) ev.push({ t: 'chain', u, n });
    const o = { brk: fx.includes('brk') ? 45 : 22, pierce: fx.includes('pierce') }, hit = new Set(); let dealt = 0;
    const strike = t => { if (!t || t.dead) return; dealt += hurt(u, t, mul * cm, ev, o); hit.add(t); };
    if (sc === 'one') { let t = target; for (let i = 0; i < hits; i++) { if (!t || t.dead) t = targetable(en)[0]; strike(t); } }
    else if (sc === 'all') for (let i = 0; i < hits; i++) alive(en).forEach(strike);
    else if (sc === 'rand') for (let i = 0; i < hits; i++) { const l = alive(en); if (!l.length) break; strike(l[Math.floor(Math.random() * l.length)]); }
    for (const tok of fx) { const [k, s] = tok.split(':'), x = +s || 0;
      if (k === 'heal') alive(fr).forEach(m => mend(m, A * x + m.max * 0.12, ev));
      else if (k === 'revive') fr.filter(m => m.dead && !m.reborn).forEach(m => { m.dead = false; cleanse(m); m.hp = Math.max(1, Math.round(m.max * x)); ev.push({ t: 'revive', u: m }); });
      else if (k === 'inv') alive(fr).forEach(m => { m.inv = Math.max(m.inv, 1); ev.push({ t: 'shield', u: m }); });
      else if (k === 'shield') alive(fr).forEach(m => { m.sh += Math.round(A * x); ev.push({ t: 'shield', u: m }); });
      else if (k === 'buff') alive(fr).forEach(m => { m.buf = Math.max(m.buf, x); m.bufT = 2; ev.push({ t: 'buff', u: m }); });
      else if (k === 'crit') alive(fr).forEach(m => { m.crit = Math.max(m.crit, 0.35); m.critT = 2; ev.push({ t: 'critup', u: m }); });
      else if (k === 'regen') alive(fr).forEach(m => { m.rgn = Math.max(m.rgn, 0.08); m.rgnT = 3; ev.push({ t: 'rgn', u: m }); });
      else if (k === 'guardUp') alive(fr).forEach(m => { m.gupT = 2; ev.push({ t: 'gup', u: m }); });
      else if (k === 'evade') alive(fr).forEach(m => { m.eva = Math.max(m.eva, 0.3); m.evaT = 2; ev.push({ t: 'eva', u: m }); });
      else if (k === 'cleanse') alive(fr).forEach(m => cleanse(m));
      else if (k === 'ug') alive(fr).forEach(m => { if (m !== u) { m.ug = Math.min(m.ugMax || 100, m.ug + x); ev.push({ t: 'ugup', u: m }); } });
      else if (k === 'drain') mend(u, dealt * 0.4, ev);
      else [...hit].filter(f => !f.dead).forEach(f => {
        if (k === 'stun') { if (status(f, 'stun', ev)) f.stun = Math.max(f.stun, f.tag === 'boss' ? 1 : x || 1); }
        else if (k === 'sleep') sleepU(f, 2, ev);
        else if (k === 'burn' || k === 'poison') { f.dot = Math.max(f.dot, A * (k === 'burn' ? 0.3 : 0.35)); f.dotT = k === 'burn' ? 2 : 3; ev.push({ t: 'dot', u: f }); }
        else if (k === 'weak') { if (status(f, 'weak', ev)) { f.weak = 0.3; f.weakT = 2; } }
        else if (k === 'mark') { f.mark = 1; f.markT = 2; ev.push({ t: 'mark', u: f }); }
        else if (k === 'curse') curseU(f, ev);
        else if (k === 'slow') slowU(f, ev);
        else if (k === 'dispel') { f.buf = f.bufT = 0; f.sh = 0; f.gupT = 0; f.critT = 0; f.evaT = 0; f.reflT = 0; ev.push({ t: 'dispel', u: f }); }
        else if (k === 'exec') { if (f.hp / f.max <= x * (f.tag === 'boss' ? 0.5 : 1)) { ev.push({ t: 'exec', u: f }); ko(u, f, ev); } }
      });
    }
    followUp(u, ev); return ev;
  }
  // Bond Arte: two bonded spirits strike together. It spends the user's full gauge and half the partner's, once per pair per battle:
  // about as strong as the gauge it uses, so it is a flourish for bonded teams rather than a reason to always field them
  const pairKey = (a, b) => [a.ch.id, b.ch.id].sort().join('-');
  function bondOf(BB, u) { if (!BB || !BB.pairs || u.dead || u.ug < 100) return null;
    for (const [a, b] of BB.pairs) { const p = a === u ? b : b === u ? a : null; if (p && !p.dead && p.ug >= 50 && !BB.bondUsed[pairKey(u, p)]) return p; } return null; }
  const BN = { ja: ['比翼', '双華', '連理', '双星', '共鳴', '契環', '連舞', '双刃'], en: ['Twin Wings', 'Twin Blossoms', 'Entwined Roots', 'Twin Stars', 'Resonance', 'Oath Ring', 'Twin Dance', 'Twin Blades'] };
  // rival pairs (enemies by legend) strike together too, but as a Fated Arte with harsher names
  const RN = { ja: ['相剋', '宿命', '修羅', '因果', '逆鱗', '決闘', '仇花', '鬩牙'], en: ['Clash', 'Fate', 'Carnage', 'Karma', 'Wrath', 'Duel', 'Grudge Bloom', 'Feud Fang'] };
  const kindOf = (a, b) => typeof linkKind === 'function' ? linkKind(a.id, b.id) : 'bond';
  function bondName(a, b, lang) { const [x, y] = [a, b].sort((p, q) => p.id < q.id ? -1 : 1); let h = 0; for (const c of x.id + y.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const ex = c => c.element.ja.split(/\s*×\s*/)[0].slice(0, 1), ee = c => c.element.en.split(/\s*×\s*/)[0];
    if (kindOf(a, b) === 'rival') return lang === 'ja' ? `宿縁奥義・${ex(x)}${ex(y)}${RN.ja[h % 8]}` : `Fated Arte: ${ee(x)}-${ee(y)} ${RN.en[h % 8]}`;
    return lang === 'ja' ? `絆奥義・${ex(x)}${ex(y)}${BN.ja[h % 8]}` : `Bond Arte: ${ee(x)}-${ee(y)} ${BN.en[h % 8]}`; }
  function bondAct(u, p, ev) {
    const en = rivals(u); B.bondUsed[pairKey(u, p)] = 1;
    ev.push({ t: 'use', u, a: 'bond', p }); u.ug = Math.max(0, u.ug - 100); p.ug = Math.max(0, p.ug - 50);
    alive(en).forEach(f => hurt(u, f, 1.6, ev, { brk: 35 }));
    alive(en).forEach(f => hurt(p, f, 1.2, ev, { brk: 20 }));
    [u, p].forEach(m => { if (m.dead) return; mend(m, m.max * 0.12, ev); m.crit = Math.max(m.crit, 0.25); m.critT = 2; ev.push({ t: 'critup', u: m }); });
    followUp(u, ev); return ev;
  }
  function followUp(u, ev) { // "attack again after a kill"
    if (u.killed && !u.dead && chain < 1) { const l = targetable(rivals(u)); if (l.length) { chain++; u.killed = 0; ev.push({ t: 'again', u }); hurt(u, l[0], 1, ev); chain--; } }
    u.killed = 0; u.flagA = false;
  }

  // simple AI used by foes and by the player's "auto" mode
  function think(BB, u, smart = true, ahead = 0) {
    B = BB; const fr = alive(mates(u)), foes = targetable(rivals(u)), dead = mates(u).some(m => m.dead && !m.reborn);
    const hurtMost = Math.min(...fr.map(m => m.hp / m.max)), anyCd = fr.some(m => m !== u && m.sk.some(s => s.cd > 1));
    const want = s => {
      switch (s.k) {
        case 'revive': return dead ? 9 : hurtMost < 0.6 ? 4 : 0;
        case 'heal': case 'healAll': case 'full': return hurtMost < 0.55 ? 8 : hurtMost < 0.8 && s.k === 'healAll' ? 2 : 0;
        case 'stunAll': case 'charm': return foes.length >= 2 ? 7 : 5;
        case 'aoe': case 'burn': case 'freeze': case 'nova': return foes.length >= 2 ? 6 : 2;
        case 'recharge': return anyCd ? 4 : 0;
        case 'ward': case 'ward1': case 'ark': case 'halve': case 'foresee': case 'taunt': return hurtMost < 0.7 ? 5 : 3;
        case 'buffAll': case 'buff1': case 'rage': return 3;
        case 'tide': return hurtMost < 0.6 ? 7 : 0;
        case 'bulwark': return hurtMost < 0.5 ? 6 : 2;
        case 'gale': return foes.length >= 2 ? 5 : 3;
        case 'flash': case 'erode': return foes.some(f => f.tag === 'boss' || f.brk >= 50) ? 6 : 4;
        case 'guardUp': case 'evade': case 'reflect': return hurtMost < 0.75 ? 5 : 3;
        case 'critUp': case 'ugUp': return 3;
        case 'regenAll': return hurtMost < 0.7 ? 6 : 2;
        case 'cleanseAll': return fr.some(m => m.weak || m.dotT || m.curseT || m.mark) ? 7 : hurtMost < 0.6 ? 4 : 1;
        case 'markAll': case 'slow': return foes.length >= 2 ? 5 : 3;
        case 'sleep': case 'curse': return 5;
        case 'combo': return foes.some(f => f.tag === 'boss') ? 6 : 5;
        case 'detonate': { const t = foes.slice().sort((x, y) => x.hp - y.hp)[0]; return t ? 2 + 2 * [t.weak, t.mark, t.dotT > 0, t.curseT > 0, t.stun > 0].filter(Boolean).length : 0; }
        case 'spUp': return u.side === 'p' && B.sp.p <= 2 ? 7 : 1;
        default: return 5;
      }
    };
    const spOk = s => u.side !== 'p' || costOf(s) <= B.sp.p;
    const ready = u.sk.filter(s => s.cd <= ahead && spOk(s)).map(s => [want(s), s]).filter(([w]) => w > 0).sort((x, y) => y[0] - x[0])[0];
    const useSkill = ready && (smart || Math.random() < 0.7);
    const taunter = foes.find(f => f.taunt > 0);
    let tg = taunter || (smart && foes.find(f => f.broken)) || foes.slice().sort((x, y) => x.hp - y.hp)[0];
    if (!smart && !taunter && Math.random() < 0.45) tg = foes[Math.floor(Math.random() * foes.length)];
    if (u.ul2 && u.ug >= 200) return { a: 'ult2', target: tg };
    if (u.ug >= 100 && (u.ugMax === 100 || foes.length === 1 && foes[0].hp / foes[0].max < 0.3 || Math.random() < 0.3) && (smart || Math.random() < 0.85)) return { a: 'ult', target: tg };
    return { a: useSkill ? u.sk.indexOf(ready[1]) : 'atk', target: tg };
  }

  // foes announce what they will do next turn (computed one turn ahead)
  function plan(BB, side) {
    B = BB; const eng = has(side === 'p' ? B.p : B.e, 'engine');
    (side === 'p' ? B.p : B.e).forEach(u => { u.intent = null; if (u.dead) return;
      if (u.stun > 0) { u.intent = { a: 'stun' }; return; }
      const d = think(BB, u, false, eng ? 2 : 1); u.intent = { a: d.a, target: d.target }; });
  }
  // resolve a planned action at the moment it happens (silence, taunt, deaths can change it)
  function resolve(BB, u) {
    B = BB; const it = u.intent, foes = targetable(rivals(u)); let a = it ? it.a : 'atk', tg = it && it.target;
    if (a === 'stun' || (typeof a === 'number' && (!u.sk[a] || u.sk[a].cd > 0))) a = 'atk';
    if (u.ul2 && u.ug >= 200) a = 'ult2'; else if (u.ug >= 100 && (u.ugMax === 100 || a === 'ult')) a = 'ult'; else if (a === 'ult' || a === 'ult2') a = 'atk';
    const taunter = foes.find(f => f.taunt > 0);
    if (taunter) tg = taunter; else if (!tg || tg.dead || !foes.includes(tg)) tg = foes.slice().sort((x, y) => x.hp - y.hp)[0];
    return { a, target: tg };
  }

  // start of a side's turn: rebirth, recharge, regeneration, damage over time
  function startPhase(BB, side) {
    B = BB; B.side = side; const l = side === 'p' ? B.p : B.e, ev = [], eng = has(l, 'engine'); B.hits[side] = 0; B.chain[side] = 0;
    l.forEach(u => {
      if (u.dead && u.reborn) { u.reborn = 0; u.dead = false; cleanse(u); u.hp = Math.max(1, Math.round(u.max * u.pas.rebirth)); ev.push({ t: 'revive', u }); }
      if (u.dead) return;
      u.sk.forEach(s => { s.cd -= eng ? 2 : 1; });
      u.vanish = 0; u.halve = 0; u.guard = 0; if (u.taunt) u.taunt--;
      if (u.pas.regen) mend(u, u.max * u.pas.regen, ev);
      if (u.rgnT > 0) mend(u, u.max * u.rgn, ev);
      if (u.dotT > 0) { u.dotT--; const d = Math.max(1, Math.round(u.dot)); if (!u.dotT) u.dot = 0; hurt(null, u, 0, ev, { fixed: d, dot: true, noThorns: true }); }
    });
    alive(l).forEach(u => { if (u.pas.teamRegen) alive(l).forEach(m => mend(m, m.max * u.pas.teamRegen, ev));
      if (u.pas.mend) { const m = alive(l).sort((x, y) => x.hp / x.max - y.hp / y.max)[0]; mend(m, m.max * u.pas.mend, ev); } });
    check(B); return ev;
  }
  function endPhase(BB, side) {
    B = BB; (side === 'p' ? B.p : B.e).forEach(u => {
      if (u.bufT && !--u.bufT) u.buf = 0; if (u.weakT && !--u.weakT) u.weak = 0; if (u.markT && !--u.markT) u.mark = 0;
      if (u.gupT) u.gupT--; if (u.critT && !--u.critT) u.crit = 0; if (u.rgnT && !--u.rgnT) u.rgn = 0; if (u.reflT && !--u.reflT) u.refl = 0; if (u.evaT && !--u.evaT) u.eva = 0; if (u.curseT) u.curseT--; if (u.auraT && !--u.auraT) u.aura = 0;
      if (!u.dead && u.pas.grow) u.atk *= 1 + u.pas.grow;
      if (u.broken) { if (!--u.broken) u.brk = 0; } else if (u.brk) u.brk = Math.max(0, u.brk - 12); });
    check(B);
  }
  // a sure blow of fixed size that guard, halving, guard-up, shields and invincibility still soften (the super boss's telegraphed judgement)
  function strike(BB, src, tg, v0, ev) { B = BB; if (!tg || tg.dead) return 0; if (tg.inv > 0) { tg.inv--; ev.push({ t: 'block', u: tg }); return 0; }
    let v = v0; if (tg.gupT) v *= 0.7; if (tg.halve) v *= 0.5; if (tg.guard) v *= 0.5; return hurt(src, tg, 0, ev, { fixed: Math.max(1, Math.round(v)), noThorns: true, sh: true }); }
  const curse = (BB, m, ev) => { B = BB; curseU(m, ev); };
  function check(BB) { const b = BB || B; if (!alive(b.e).length && !b.e.some(u => u.reborn)) b.over = 'win'; else if (!alive(b.p).length && !b.p.some(u => u.reborn)) b.over = 'lose'; return b.over; }

  return { strike, curse, mend: (BB, tg, v, ev) => { B = BB; return mend(tg, v, ev); }, bondOf, bondName, kindOf, costOf, SP_MAX, ultDesc, RMUL, SIG, CD, MAX_FLOOR, ATTRS, ATTR_L, BEATS, attrOf, aff, plan, resolve, unit, foesOf, isBoss, scaleOf, battle, act, think, alive, startPhase, endPhase, check, descOf, labelOf };
})();
if (typeof module !== 'undefined') module.exports = BT;
