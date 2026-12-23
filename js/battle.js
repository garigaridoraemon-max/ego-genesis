'use strict';
// ============================================================================
//  EGO GENESIS — Trial Tower (UI). Pick up to three owned spirits, climb 30
//  floors of shadow spirits, earn star shards and summon keys.
// ============================================================================
Object.assign(T.ja, {
  tower: '試練の塔', towerShort: '試練の塔',
  twIntro: '集めた英霊で「影の英霊」と戦い、上の階を目指します。初めて突破した階では星の欠片が、5階ごとのボスを倒すと召喚の鍵が手に入ります（31階からは欠片は控えめ、鍵は10階ごと）。勝つたびに英霊強化に使う霊晶と紋章も手に入り、50階では門番が待ち受けます。',
  twBest: n => n ? `到達　第${n}層 / ${BT.MAX_FLOOR}` : 'まだ挑戦していません', twEnter: '塔に挑む',
  twFloor: n => `第${n}層`, twBoss: 'BOSS', twFoes: 'この層の敵', twTeam: '出撃する英霊（3体まで）',
  twPickHint: '下の英霊をタップして編成。もう一度タップで外せます。', twBonus: p => `図鑑ボーナス　全員の力 +${p}%`,
  twBonusHint: '図鑑の英霊が増えるほど、出撃する全員が強くなります。', twHelper: '助っ人', twHelperHint: '空いた枠には助っ人が入ります。',
  twStart: '戦闘開始', twAtk: '攻撃', twCd: n => `あと${n}`, twAuto: 'オート', twSemi: 'セミオート', twFull: 'フルオート', twSemiOn: 'セミオート：自動で戦い、ときどきクイズが出ます', twFullOn: 'フルオート：クイズなしで最後まで自動で戦います', twTapFoe: '敵をタップして狙いを変更',
  twYourTurn: 'あなたのターン', twFoeTurn: '敵のターン', twStunned: n => `${n}は動けない！`,
  twWin: '勝利', twLose: '敗北', twFirst: '初回突破報酬', twRepeat: '再挑戦報酬', twNext: '次の層へ', twRetry: 'もう一度挑む', twToTeam: '編成を変える', twExit: '塔の入口へ',
  twLoseHint: '回復や全体攻撃を持つ英霊を混ぜたり、図鑑を増やしたりすると突破しやすくなります。',
  twKit: '戦闘での能力', twActive: 'スキル', twPassive: '特性', twInfo: '能力',
  twEv: { miss: '回避', block: '無効', endure: '踏みとどまる！', soon: '復活待ち…', exec: 'とどめ！', charm: '支配！', dot: '☠', mark: '🎯', blind: '🌀', sil: '技封じ', taunt: '挑発', vanish: '隠れ身', cd: '⏩', again: '追撃！', noheal: '回復封じ',
    gup: '守り⬆', critup: '会心⬆', rgn: '再生', refl: '反射', eva: '回避⬆', sleep: '💤眠り', wake: '目覚め', curse: '呪い', slow: '遅延', ugup: '奥義⬆', dispel: '強化解除' },
  twUlt: '奥義', twUltGo: '奥義発動', twHits: 'HITS', twBond: n => `絆リンク ×${n}　絆の英霊 攻撃+6%・奥義ゲージ+20／絆奥義 解放`, twChain: n => `奥義チェイン ×${n}`, twFinish: 'FINISH!!',
  twGuard: '防御', twGuardSub: '被ダメ半減', twBreakEv: 'BREAK!', twWeakEv: '弱点!', twResEv: '軽減',
  twIntAtk: n => `⚔ ${n}`, twIntStun: '💫 行動不能', twIntBroken: '💥 ブレイク中',
  twHow: '戦い方', twAttr: '属性', twStrong: '強い', twWeakTo: '弱い',
  twHowBody: [['属性の相性', '炎 → 風 → 地 → 水 → 炎 の順に強く、光と闇はお互いが弱点です。弱点を突くとダメージ1.4倍、ブレイクも大きく削れます。逆に不利な相手には0.75倍です。敵の属性を見て編成を組みましょう。'],
    ['ブレイク', 'HPの下の橙色のゲージがブレイクゲージです。攻撃を当てるほどたまり、満タンになると「BREAK!」。その敵は1回行動できなくなり、しばらく受けるダメージが1.6倍になります。弱点攻撃や「閃光」「疾風」はゲージを大きく削ります。同じ敵に攻撃を集中させるのがコツです。'],
    ['敵の行動予告', '敵の頭上に、次のターンに何をするかが出ています（⚔は通常攻撃と狙う相手、✦はスキル、⚠はボスの大技）。行動不能や技封じで大技を止めたり、狙われた味方に防御させたりしましょう。挑発すると狙いを自分に向けられます。'],
    ['防御', '受けるダメージが半分になり、自分のブレイクゲージも減ります。さらにスキルの待ち時間が1短くなります。危ない味方は防御させて、次のターンに備えましょう。'],
    ['スキル', '英霊は固有スキルに加えて、属性ごとの「型」スキルを持っています。スキルを使うと詠唱クイズが出て、正解すると威力1.5倍。3回連続で正解すると全員で攻撃する「連携奥義」が使えます。'],
    ['奥義', '英霊のHPの下の金色のゲージが奥義ゲージです。攻撃・スキル・被弾でたまり、満タンになるとその英霊だけの「奥義」が撃てます。同じターンに奥義を続けて撃つと「奥義チェイン」で威力がどんどん上がります。敵の奥義ゲージにも注意！'],
    ['クイズ（詠唱・見切り）', 'スキルを使うと詠唱クイズ。正解で威力1.5倍＋SP+1＋奥義ゲージ+10、詠唱コンボが1つたまり、3つで「連携奥義」（全員で敵全体を攻撃＋SPが満タンに）。真奥義を撃つときは「完全詠唱」クイズで正解すると威力1.3倍。ボスの大技や敵の真奥義は「見切り」クイズで正解すれば無効化できます。'],
    ['SP（スキルポイント）', 'スキルを使うにはチーム共有のSP（最大6）が必要です（◆の数）。通常攻撃で+1、防御で+2、属性反応で+1たまります。強い技ほどSPを多く使うので、「攻撃・防御でためる／一気に使う」の読み合いが大切です。'],
    ['属性反応', '攻撃が当たると、その属性が敵に2ターン残ります（敵の頭上の印）。そこへ別の属性で攻撃すると「属性反応」が起きます。炎×水＝蒸発（1.6倍）、炎×風＝延焼（敵全体に燃焼）、炎×地＝溶岩（ブレイク大）、水×風＝凍結（行動不能）、水×地＝泥濘（遅延）、風×地＝砂嵐（敵全体の攻撃ダウン）、光×闇＝対消滅（2倍）、光×他＝聖輝（味方回復）、闇×他＝侵蝕（呪い）。違う属性の英霊を組むほど強くなります。'],
    ['6つの技と真奥義', '英霊は特性を含めて6つの技を持ちます。「連撃」は何度も当ててHITを稼ぎ、「起爆」は敵の弱体の数だけ威力が上がって弱体を消し飛ばします。LEGEND以上の英霊は奥義ゲージが200までたまり、200で「真奥義」を放てます。100で普通の奥義を撃つか、ためて真奥義を狙うかはあなた次第です。'],
    ['コンボと絆', '味方の攻撃が当たるたびにHIT数が増え、ダメージが少しずつ上がります（最大+45%）。また、図鑑で「絆」のある英霊同士を一緒に出撃させると、その2人の攻撃力が少し上がり（+6%）、奥義ゲージ+20で始まります。さらに、片方の奥義ゲージが満タンで相棒のゲージが半分以上あるとき、2人で放つ「絆奥義」が1回だけ使えます（ゲージは本人100・相棒50を消費）。相棒が倒れると、残ったほうが「絆の誓い」で奮い立ちます（攻撃+15%・奥義ゲージ+30）。伝承で敵同士の英霊は「因縁」の組み合わせになり、効果は同じですが、技は「宿縁奥義」、倒れたときは「宿敵の意地」になります（図鑑では⚔印）。']],
  twTop: '50階を制覇しました。黒鉄の門番グレイヴは静かに道を開けた――けれど、その先の扉はまだ閉ざされている。', twShadow: '影', twUnknown: n => `No.${n}の影`, twReward: (s, k) => `✦ 星の欠片 ×${s}${k ? `　🗝 召喚の鍵 ×${k}` : ''}`,
});
Object.assign(T.en, {
  tower: 'Trial Tower', towerShort: 'Tower',
  twIntro: 'Fight shadow spirits with the spirits you have bound and climb. First clears grant Star Shards, and every fifth floor a boss guards a Summon Key (past floor 30: fewer shards, and a key every tenth floor). Every win also brings Soul Crystals and crests for the Forge, and a gatekeeper waits on floor 50.',
  twBest: n => n ? `Reached floor ${n} / ${BT.MAX_FLOOR}` : 'Not yet challenged', twEnter: 'Enter the tower',
  twFloor: n => `Floor ${n}`, twBoss: 'BOSS', twFoes: 'Foes on this floor', twTeam: 'Your party (up to 3)',
  twPickHint: 'Tap a spirit below to add it. Tap again to remove.', twBonus: p => `Codex bonus: all spirits +${p}%`,
  twBonusHint: 'The more spirits in your codex, the stronger your whole party.', twHelper: 'Ally', twHelperHint: 'Empty slots are filled by a guest ally.',
  twStart: 'Begin battle', twAtk: 'Attack', twCd: n => `${n} more`, twAuto: 'Auto', twSemi: 'Semi-auto', twFull: 'Full auto', twSemiOn: 'Semi-auto: fights by itself, with a quiz now and then', twFullOn: 'Full auto: fights to the end with no quizzes', twTapFoe: 'Tap a foe to change target',
  twYourTurn: 'Your turn', twFoeTurn: 'Enemy turn', twStunned: n => `${n} cannot move!`,
  twWin: 'Victory', twLose: 'Defeat', twFirst: 'First-clear reward', twRepeat: 'Reward', twNext: 'Next floor', twRetry: 'Try again', twToTeam: 'Change party', twExit: 'Tower entrance',
  twLoseHint: 'Mix in spirits that heal or strike all foes, or grow your codex to become stronger.',
  twKit: 'In battle', twActive: 'Skill', twPassive: 'Trait', twInfo: 'Kit',
  twEv: { miss: 'MISS', block: 'BLOCK', endure: 'ENDURE!', soon: 'Returning…', exec: 'FINISH!', charm: 'CHARM!', dot: '☠', mark: '🎯', blind: '🌀', sil: 'SEALED', taunt: 'TAUNT', vanish: 'VANISH', cd: '⏩', again: 'AGAIN!', noheal: 'NO HEAL',
    gup: 'GUARD⬆', critup: 'CRIT⬆', rgn: 'REGEN', refl: 'REFLECT', eva: 'EVADE⬆', sleep: '💤SLEEP', wake: 'AWAKE', curse: 'CURSE', slow: 'SLOW', ugup: 'ULT⬆', dispel: 'DISPEL' },
  twUlt: 'Ultimate', twUltGo: 'Unleash', twHits: 'HITS', twBond: n => `Bond link ×${n}: bonded Spirits +6% attack, +20 ult gauge · Bond Arte unlocked`, twChain: n => `Ult chain ×${n}`, twFinish: 'FINISH!!',
  twGuard: 'Guard', twGuardSub: 'Half damage', twBreakEv: 'BREAK!', twWeakEv: 'WEAK!', twResEv: 'RESIST',
  twIntAtk: n => `⚔ ${n}`, twIntStun: '💫 Stunned', twIntBroken: '💥 Broken',
  twHow: 'How to fight', twAttr: 'Element', twStrong: 'strong vs', twWeakTo: 'weak to',
  twHowBody: [['Elements', 'Fire beats Wind, Wind beats Earth, Earth beats Water, Water beats Fire; Light and Dark beat each other. Hitting a weakness deals ×1.4 damage and fills the break gauge fast; a bad matchup deals ×0.75. Check the foes’ elements when you build your party.'],
    ['Break', 'The orange bar under HP is the break gauge. It fills as a unit is hit. When full: BREAK! The unit loses a turn and takes ×1.6 damage for a while. Weakness hits, Flash and Gale fill it fast — focus your attacks on one foe.'],
    ['Enemy intents', 'Above each foe you can see what it will do next turn (⚔ attack and its target, ✦ a skill, ⚠ a boss’s big move). Stun or silence it to stop a big move, guard the ally being targeted, or taunt to draw the attack.'],
    ['Guard', 'Take half damage, reduce your own break gauge, and recharge your skills by 1. Guard a unit in danger and strike next turn.'],
    ['Skills', 'Every spirit has its signature skills plus a “form” skill of its element. Using a skill triggers the Chant Quiz: answer right for ×1.5 power; three in a row unlocks the Team Ultimate.'],
    ['Ultimates', 'The golden bar under each spirit’s HP is its ult gauge. It fills as the spirit attacks, uses skills and takes hits; when full, that spirit can unleash its own Ultimate. Chain several Ultimates in one turn for an “Ult chain” that grows stronger each time. Watch the foes’ gauges too!'],
    ['Quizzes (chant & read)', 'Using a skill starts a chant quiz. A right answer gives ×1.5 power, SP +1 and ult gauge +10, and fills one chant combo pip; three pips unlock the Team Ultimate (everyone hits every foe and SP refills to max). A True Ultimate gets a Full Chant quiz: right means ×1.3. Answer the read quiz to nullify a boss move or an enemy True Ultimate.'],
    ['SP (skill points)', 'Skills cost shared team SP (max 6, shown as ◆). Attacks give +1, Guard gives +2 and an elemental reaction gives +1. Stronger skills cost more, so choose when to build and when to spend.'],
    ['Elemental reactions', 'A hit leaves its element on the foe for 2 turns (the mark above it). Hitting it with a different element triggers a reaction: Fire×Water = Vaporize (1.6×), Fire×Wind = Wildfire (burn all foes), Fire×Earth = Magma (heavy break), Water×Wind = Freeze (stun), Water×Earth = Quagmire (slow), Wind×Earth = Sandstorm (weaken all foes), Light×Dark = Annihilation (2×), Light×other = Radiance (heal allies), Dark×other = Corrosion (curse). Mixed-element parties hit hardest.'],
    ['Six skills and True Ultimates', 'Every spirit has six skills including its traits. Combo hits many times to build HITs; Detonate grows stronger with each debuff on the foe and blows them all away. LEGEND and higher spirits can fill the gauge to 200 for a True Ultimate: fire the normal one at 100, or save up.'],
    ['Combos and bonds', 'Every hit your party lands adds to the HIT count and slightly raises damage (up to +45%). Spirits that share a bond in the Codex get +6% attack and start with +20 ult gauge when they fight together. When one has a full ult gauge and its partner has at least half, the pair can unleash a Bond Arte once per battle (costs 100 and 50 gauge). If one partner falls, the other rises with the Bond Oath (+15% attack, +30 ult gauge). Spirits who are enemies in legend form a Rival pair instead: same effects, but their joint move is a Fated Arte and a fallen rival triggers Rival’s Pride (marked ⚔ in the Codex).']],
  twTop: 'You have conquered floor 50. Grave, the Black-Iron Gatekeeper, quietly steps aside – yet the door beyond is still sealed.', twShadow: 'Shadow', twUnknown: n => `Shadow of No.${n}`, twReward: (s, k) => `✦ Star Shards ×${s}${k ? `   🗝 Summon Keys ×${k}` : ''}`,
});
BGM_OF['s-battle'] = 'battle';

const TW = { floor: 1, team: [], B: null, busy: false, auto: false, target: null, actor: null };
const twBonus = () => 1 + Math.min(owned.size, 100) * 0.003;
const twBest = () => col.tower || 0;
// the party's strength: collection bonus × each spirit's Forge level
const pMul = c => twBonus() * (typeof FORGE !== 'undefined' ? FORGE.mul(c) : 1);
const unitName = u => u.ch.apex || u.side === 'p' || owned.has(u.ch.id) ? L(u.ch.name) : T[lang].twUnknown(u.ch.id);

// ---------- screen ----------
BFX.init();
(function mountTower() {
  const sec = document.createElement('section'); sec.className = 'screen scroll'; sec.id = 's-battle';
  sec.innerHTML = `<header class="dexhead"><button class="chip" id="btn-tw-back" aria-label="Back">‹</button><h2 id="tw-h"></h2><button class="chip tw-auto tw-spd" id="tw-spd"></button><button class="chip tw-auto" id="tw-auto"></button></header><div class="tw" id="tw"></div>`;
  $('#s-hall').after(sec);
  $('#btn-tw-back').onclick = () => { SFX.tap(); if (TW.B && !TW.B.over) { TW.B.over = 'quit'; renderPrep(); } else openHall(); };
  $('#tw-spd').onclick = () => { TW.spd = TW.spd === 2 ? 1 : 2; store.set('eg_spd', TW.spd); SFX.tick(TW.spd === 2 ? 8 : 2); paintAuto(); };
  // オート → セミオート（クイズあり）→ フルオート（クイズなし）→ 手動 …
  $('#tw-auto').onclick = () => { if (!TW.auto) { TW.auto = true; TW.full = false; } else if (!TW.full) TW.full = true; else { TW.auto = false; TW.full = false; }
    SFX.tick(TW.auto ? (TW.full ? 8 : 6) : 0); paintAuto(); if (TW.auto) log(t(TW.full ? 'twFullOn' : 'twSemiOn')); if (TW.auto && TW.actor && !TW.busy) playerAct(null); };
  // hall panel
  const _rh = renderHall;
  renderHall = function () { _rh();
    const p = document.createElement('section'); p.className = 'panel tw-panel';
    p.innerHTML = `<h3>${esc(t('tower'))}</h3><p>${esc(t('twIntro'))}</p><p class="tw-best"><b class="gild">${esc(T[lang].twBest(twBest()))}</b></p>
      <div class="res-actions" style="margin-top:14px"><button class="btn-main" id="h-tower"><span>${esc(t('twEnter'))}</span></button></div>`;
    $('#hall .hall-daily').after(p);
    $('#h-tower').onclick = () => { SFX.select(2); openTower(); };
  };
})();
// battle speed: ×2 halves every battle pause (animations keep their own pace)
const bw = ms => wait(ms / (TW.spd || 1));
function paintAuto() { const sp = $('#tw-spd'); if (sp) { TW.spd = TW.spd || store.get('eg_spd', 1); sp.textContent = innerWidth < 380 ? (TW.spd === 2 ? '▶▶' : '▶') : '▶' + (TW.spd === 2 ? '▶ ×2' : ' ×1'); sp.classList.toggle('on', TW.spd === 2); sp.style.visibility = TW.B && !TW.B.over ? 'visible' : 'hidden'; } const b = $('#tw-auto'); b.textContent = !TW.auto ? t('twAuto') : lang !== 'ja' && innerWidth < 380 ? (TW.full ? 'Full' : 'Semi') : t(TW.full ? 'twFull' : 'twSemi'); b.classList.toggle('on', !!TW.auto); b.classList.toggle('full', !!(TW.auto && TW.full)); b.style.visibility = TW.B && !TW.B.over ? 'visible' : 'hidden'; }

function openTower() {
  TW.floor = Math.min(BT.MAX_FLOOR, twBest() + 1);
  const saved = (col.team || []).filter(id => owned.has(id));
  TW.team = saved.length ? saved.slice(0, 3) : [...owned].map(id => CHARS.find(c => c.id === id)).sort((a, b) => strength(b) - strength(a)).slice(0, 3).map(c => c.id);
  TW.B = null; show('s-battle'); FX.setTint('#ff6a6a'); renderPrep();
}
function howHTML() {
  const ch = ['fire', 'wind', 'earth', 'water'].map(a => attrTag(a)).join(' → ') + ' → ' + attrTag('fire') + '<br>' + attrTag('light') + ' ⇄ ' + attrTag('dark');
  return `<p class="gild" style="font-size:20px;font-weight:800;margin:4px 0 10px">${esc(t('twHow'))}</p><p class="tw-chart">${ch}</p>${t('twHowBody').map(([h, b]) => `<section class="panel kit"><h3>${esc(h)}</h3><p>${esc(b)}</p></section>`).join('')}<button class="btn-ghost" id="mclose">${esc(t('close'))}</button>`;
}
// element icons: line drawings from game-icons.net (Lorc, CC BY 3.0) in assets/icons/el, tinted by CSS
function aIco(a) { return BT.ATTR_L[a] ? `<i class="ai ai-${a}" aria-hidden="true"></i>` : ''; }
const attrTag = a => `<span class="at at-${a}">${aIco(a)}${esc(BT.ATTR_L[a][lang === 'ja' ? 0 : 1])}</span>`;
const strength = c => BT.RMUL[c.rarity] * (c.stats.atk + c.stats.hp);

// ---------- party prep ----------
function helpers(n) { // guest allies for players with fewer than three spirits
  const l = CHARS.filter(c => c.rarity === 'RARE' && !owned.has(c.id)).sort((a, b) => a.id.localeCompare(b.id));
  return l.slice(0, n);
}
const floorBgm = f => typeof TRIAL !== 'undefined' && TRIAL.is(f) ? (TRIAL.depth(f) === 5 ? 'boss2' : TRIAL.depth(f) === 3 ? 'boss' : 'battle') : typeof NEM !== 'undefined' && NEM.is(f) ? 'nemesis' : typeof APEX !== 'undefined' && APEX.isMaster(f) ? 'boss3' : f % 10 === 0 ? 'boss2' : BT.isBoss(f) ? 'boss' : 'battle';
function renderPrep() {
  if (SFX.prefetch) SFX.prefetch(floorBgm(TW.floor));   // fetch this floor's music while the party is being chosen
  TW.B = null; TW.busy = false; paintAuto(); SFX.bgm('battle'); if (typeof SCENE !== 'undefined' && cur === 's-battle') SCENE.refresh();
  $('#tw-h').textContent = t('tower');
  const f = TW.floor, foes = BT.foesOf(f, CHARS), team = TW.team.map(id => CHARS.find(c => c.id === id));
  const need = owned.size < 3 ? 3 - team.length : 0, guest = helpers(need);
  const mine = [...owned].map(id => CHARS.find(c => c.id === id)).filter(Boolean).sort((a, b) => strength(b) - strength(a));
  $('#tw').innerHTML = `
    <div class="tw-floorsel"><button class="chip" id="tw-prev" ${f > 1 ? '' : 'disabled'}>‹</button>
      <div><p class="tw-fl gild">${esc(T[lang].twFloor(f))}</p>${BT.isBoss(f) ? `<span class="tw-bosstag">${esc(t('twBoss'))}</span>` : ''}</div>
      <button class="chip" id="tw-next" ${f < Math.min(BT.MAX_FLOOR, twBest() + 1) ? '' : 'disabled'}>›</button></div>
    <div class="tw-tools"><button class="tw-howbtn" id="tw-how">ⓘ ${esc(t('twHow'))}</button>${owned.size ? `<button class="tw-howbtn tw-fg" id="tw-forge">⚒ ${lang === 'ja' ? '英霊強化' : 'Forge'}</button>` : ''}</div>
    <section class="panel"><h3>${esc(t('twFoes'))}</h3><div class="tw-row foes">${foes.map(u => unitHTML(u, true)).join('')}</div></section>
    <section class="panel"><h3>${esc(t('twTeam'))}</h3>
      <div class="tw-row">${[0, 1, 2].map(i => team[i] ? unitHTML(BT.unit(team[i], 'p', pMul(team[i])), true, i) : guest[i - team.length] ? unitHTML(BT.unit(guest[i - team.length], 'p', 1, 'helper'), true) : `<div class="bu empty"><em>＋</em></div>`).join('')}</div>
      <p class="tw-bonus">${esc(T[lang].twBonus(Math.round((twBonus() - 1) * 100)))}</p>
      ${(() => { const ps = []; for (let i = 0; i < team.length; i++) for (let j = i + 1; j < team.length; j++) if (isLinked(team[i].id, team[j].id)) ps.push((linkKind(team[i].id, team[j].id) === 'rival' ? (lang === 'ja' ? '⚔因縁 ' : '⚔Rival ') : (lang === 'ja' ? '✦絆 ' : '✦Bond ')) + `${L(team[i].name)} × ${L(team[j].name)}`);
        return ps.length ? `<p class="tw-bondp">${ps.map(esc).join('<br>')}<br><small>${lang === 'ja' ? '2人の合体奥義が使えます（奥義ゲージ：本人100・相棒50）' : 'Joint Arte available (ult gauge: 100 + partner 50)'}</small></p>` : ''; })()}
      ${guardId() && owned.has(guardId()) ? `<p class="tw-guard">⚔ ${esc(lang === 'ja' ? (TW.team.includes(guardId()) ? `今日の守護英霊 ${L(CHARS.find(c => c.id === guardId()).name)} が力を貸しています（HP・攻撃 +20%、奥義ゲージ +30）` : `今日の守護英霊 ${L(CHARS.find(c => c.id === guardId()).name)} を編成すると、HP・攻撃 +20%、奥義ゲージ +30`) : (TW.team.includes(guardId()) ? `Today’s Guardian ${L(CHARS.find(c => c.id === guardId()).name)} lends its power (HP & ATK +20%, ult +30)` : `Add today’s Guardian ${L(CHARS.find(c => c.id === guardId()).name)} for HP & ATK +20% and ult +30`))}</p>` : ''}
      <p class="dim small">${esc(t('twBonusHint'))}${need ? '<br>' + esc(t('twHelperHint')) : ''}</p>
      <div class="res-actions" style="margin-top:16px"><button class="btn-main" id="tw-go" ${team.length || guest.length ? '' : 'disabled'}><span>${esc(t('twStart'))}</span></button></div></section>
    <p class="dim small tw-hint">${esc(t('twPickHint'))}</p>
    <div class="dexgrid tw-pick">${mine.map(c => `<button class="dx own ${TW.team.includes(c.id) ? 'picked' : ''}" data-id="${c.id}">${cardHTML(c, true)}<i class="tw-no">${TW.team.indexOf(c.id) + 1 || ''}</i></button>`).join('')}</div>`;
  hydrate($('#tw'));
  $('#tw-prev').onclick = () => { SFX.tap(); TW.floor--; renderPrep(); };
  $('#tw-next').onclick = () => { SFX.tap(); TW.floor++; renderPrep(); };
  $('#tw').querySelectorAll('.tw-pick .dx').forEach(b => b.onclick = () => { const id = b.dataset.id, i = TW.team.indexOf(id);
    if (i >= 0) { TW.team.splice(i, 1); SFX.tap(); } else if (TW.team.length < 3) { TW.team.push(id); SFX.select(TW.team.length); } else { SFX.tick(); return; }
    col.team = TW.team.slice(); saveCol(); const y = $('#s-battle').scrollTop; renderPrep(); $('#s-battle').scrollTop = y; });
  $('#tw-go').onclick = () => { SFX.select(3); startBattle(); };
  $('#tw-how').onclick = () => { SFX.tap(); openModal(howHTML()); };
  if ($('#tw-forge')) $('#tw-forge').onclick = () => { SFX.select(1); const y = $('#s-battle').scrollTop; FORGE.open(TW.team[0], () => { renderPrep(); $('#s-battle').scrollTop = y; }); };
  if (typeof TUT !== 'undefined') TUT.run('prep');
  $('#tw').querySelectorAll('.tw-row .bu[data-cid]').forEach(el => { const ch = CHARS.find(c => c.id === el.dataset.cid);
    if (!ch) { if (typeof APEX !== 'undefined' && APEX.byId[el.dataset.cid]) { el.classList.add('tappable'); el.onclick = () => { SFX.tap(); const m = APEX.byId[el.dataset.cid]; openModal(`${m.art ? `<img class="ap-art" src="${esc(m.art)}" alt="">` : ''}<p class="kick">${esc(L(m.title))}</p><p class="gild" style="font-size:20px;font-weight:800">${esc(L(m.name))}</p><p>${esc(L(m.story))}</p>${kitHTML(m)}<button class="btn-ghost" id="mclose">${esc(t('close'))}</button>`); }; } return; }
    if (el.classList.contains('foe') && !owned.has(ch.id)) return; el.classList.add('tappable');
    el.onclick = () => { SFX.tap(); openModal(`<p class="gild" style="font-size:20px;font-weight:800">${esc(L(ch.name))}</p>${kitHTML(ch)}<button class="btn-ghost" id="mclose">${esc(t('close'))}</button>`); }; });
}

// ---------- unit tile ----------
function unitHTML(u, still, slot) {
  const foe = u.side === 'e', known = !foe || owned.has(u.ch.id) || u.ch.apex, pct = Math.round(u.hp / u.max * 100);
  return `<div class="bu ${foe ? 'foe' : 'ally'} ${known ? '' : 'unk'} ${u.tag}" data-cid="${u.ch.id}" style="--rc:${RAR_C[u.ch.rarity]}" ${still ? '' : `data-k="${u.side}${(foe ? TW.B.e : TW.B.p).indexOf(u)}"`}>
    ${foe && !still ? '<p class="bu-int"></p>' : ''}<div class="bu-art"><span class="bu-at at-${u.attr}">${aIco(u.attr)}</span><span class="bu-aim"></span>${u.side === 'p' && u.tag !== 'helper' && typeof FORGE !== 'undefined' ? `<span class="bu-lv">Lv${(u.slv || FORGE.lv(u.ch.id))}</span>` : ''}${u.ch.apex && !u.ch.thumb ? `<span class="bu-sigil ${u.tag === 'boss' ? 'king' : ''}">${u.ch.sigil || '♛'}</span>` : ''}${u.ch.thumb ? `<img src="${esc(u.ch.thumb)}" alt="" style="object-position:${esc(u.ch.artPos || '50% 10%')}">` : ''}${u.side === 'p' && guardId() === u.ch.id && u.tag !== 'helper' ? `<span class="bu-guard">${lang === 'ja' ? '守護' : 'GUARD'}</span>` : ''}${u.tag === 'boss' ? `<span class="bu-tag boss">${esc(t('twBoss'))}</span>` : u.tag === 'helper' ? `<span class="bu-tag">${esc(t('twHelper'))}</span>` : ''}<div class="bu-st"></div></div>
    <p class="bu-name">${esc(unitName(u))}</p>
    <div class="bu-hp"><i style="width:${pct}%"></i><b style="width:0"></b></div><div class="bu-brk"><i style="width:0"></i></div><div class="bu-ug"><i style="width:${Math.round(u.ug)}%"></i></div><p class="bu-hpn">${u.hp}<small>/${u.max}</small></p></div>`;
}

// ---------- battle ----------
// today's Guardian Spirit (from Today's Fortune): HP & ATK +20%, ult gauge +30 until midnight
function bless(list) { const g = guardId(); list.forEach(u => { if (g && u.ch.id === g && u.tag !== 'helper') {
  u.blessed = true; u.max = Math.round(u.max * 1.2); u.hp = u.max; u.atk *= 1.2; u.ug = Math.min(u.ugMax || 100, u.ug + 30); } }); return list; }
function startBattle() {
  const tr = typeof TRIAL !== 'undefined' && TRIAL.is(TW.floor);   // the Abyss Trials: levels raised to your main party's, guests fill empty places
  const team = tr ? TRIAL.units() : TW.team.map(id => CHARS.find(c => c.id === id)).map(c => { const u = BT.unit(c, 'p', pMul(c)); return typeof LIMIT !== 'undefined' ? LIMIT.equip(u) : u; });
  if (!tr && owned.size < 3) helpers(3 - team.length).forEach(c => team.push(BT.unit(c, 'p', 1, 'helper')));
  TW.B = BT.battle(team, BT.foesOf(TW.floor, CHARS)); bless(TW.B.p); if (tr) TRIAL.begin(TW.B); preArt([...TW.B.p, ...TW.B.e]); TW.target = null; TW.gauge = 0; TW.st = { dmg: new Map(), hits: 0, rx: 0, crit: 0, ult: 0, last: null };
  SFX.bgm(floorBgm(TW.floor));
  $('#tw-h').innerHTML = esc(T[lang].twFloor(TW.floor)) + (BT.isBoss(TW.floor) ? ` <small class="tw-hb">${esc(t('twBoss'))}</small>` : ''); paintAuto();
  $('#tw').innerHTML = `<div class="tw-field">
      <div class="tw-row foes" id="tw-e">${TW.B.e.map(u => unitHTML(u)).join('')}</div>
      <div class="tw-mid"><p class="tw-phase" id="tw-phase"></p><p class="tw-log" id="tw-log"></p><div class="tw-hits" id="tw-hits"></div></div>
      <div class="tw-row" id="tw-p">${TW.B.p.map(u => unitHTML(u)).join('')}</div>
      <div class="tw-acts" id="tw-acts"></div><p class="dim small tw-hint">${esc(t('twTapFoe'))}</p></div>`;
  $('#s-battle').scrollTop = 0;
  $('#tw-e').querySelectorAll('.bu').forEach(el => el.onclick = () => { const u = uOf(el); if (u.dead || TW.busy) return; TW.target = u; SFX.tick(3); paint(); });
  paint(); const boss = BT.isBoss(TW.floor);
  if (boss) { banner('warn', 'WARNING', T[lang].twFloor(TW.floor) + '　BOSS'); BFX.vignette('160,0,30', 0.8, 1.8); SFX.battleStart ? SFX.battleStart(true) : (SFX.cutin(true), SFX.warn && SFX.warn()); FX.shake(8); }
  else { banner('start', 'BATTLE START', T[lang].twFloor(TW.floor)); SFX.battleStart ? SFX.battleStart(false) : SFX.cutin(false); }
  FX.flash(0.25, boss ? '255,60,80' : '255,200,160');
  if (TW.B.bond) setTimeout(() => { banner('bond', '絆 LINK', T[lang].twBond(TW.B.bond)); SFX.sparkle(); TW.B.p.forEach(m => { const e = elOf(m); if (e) { const [x, y] = center(e); BFX.heal(x, y); } }); }, boss ? 1600 : 1050);
  const gu = TW.B.p.find(u => u.blessed), gd = (boss ? 1600 : 1050) + (TW.B.bond ? 1300 : 0);
  if (gu) setTimeout(() => { banner('bond', lang === 'ja' ? '守護 BLESSING' : 'GUARDIAN', lang === 'ja' ? `今日の守護英霊 ${L(gu.ch.name)} の力が高まる` : `${L(gu.ch.name)}, today’s Guardian, grows stronger`); SFX.sparkle(); const e = elOf(gu); if (e) { const [x, y] = center(e); BFX.heal(x, y); } }, gd);
  setTimeout(() => playerPhase(), gd + 100 + (gu ? 1300 : 0));
}
const uOf = el => { const k = el.dataset.k; return (k[0] === 'e' ? TW.B.e : TW.B.p)[+k.slice(1)]; };
const elOf = u => TW.B && u ? $(`#tw [data-k="${u.side}${(u.side === 'e' ? TW.B.e : TW.B.p).indexOf(u)}"]`) : null;   // null once the battle is left mid-animation

function paint() {
  const B = TW.B; if (!B) return;
  if (!TW.target || TW.target.dead) TW.target = BT.alive(B.e)[0] || null;
  [...B.p, ...B.e].forEach(u => { const el = elOf(u); if (!el) return;
    el.classList.toggle('ko', u.dead); el.classList.toggle('act', u === TW.actor); el.classList.toggle('tgt', u === TW.target && B.side === 'p' && !B.over);
    const pct = u.hp / u.max * 100; el.querySelector('.bu-hp i').style.width = pct + '%'; el.querySelector('.bu-hp').classList.toggle('low', pct < 30);
    el.querySelector('.bu-hp b').style.width = Math.min(100, u.sh / u.max * 100) + '%';
    el.querySelector('.bu-hpn').innerHTML = `${u.hp}<small>/${u.max}</small>`;
    el.querySelector('.bu-st').innerHTML = [[u.sh > 0, 'sh', 1], [u.buf, 'buf', 1], [u.weak, 'weak'], [u.stun, 'stun'], [u.dotT, 'dot'], [u.mark, 'mark'], [u.taunt, 'taunt', 1], [u.inv, 'inv', 1], [u.blind, 'blind'], [u.reborn, 'reborn', 1], [u.gupT, 'gup', 1], [u.critT, 'crit', 1], [u.rgnT, 'rgn', 1], [u.reflT, 'refl', 1], [u.evaT, 'eva', 1], [u.sleep, 'sleep'], [u.curseT, 'curse']].filter(a => a[0]).map(a => `<i class="gi ${a[2] ? 'up' : 'dn'}" style="-webkit-mask-image:url(assets/icons/st/${a[1]}.svg);mask-image:url(assets/icons/st/${a[1]}.svg)"></i>`).join('');
    el.classList.toggle('vanish', !!u.vanish); el.classList.toggle('broken', !!u.broken); el.classList.toggle('guarding', !!u.guard);
    el.querySelector('.bu-brk i').style.width = (u.broken ? 100 : u.brk) + '%';
    const ug = el.querySelector('.bu-ug i'); if (ug) ug.style.width = Math.round(u.ug / (u.ugMax || 100) * 100) + '%'; el.classList.toggle('ug2full', !u.dead && u.ugMax > 100 && u.ug >= 200);
    let au = el.querySelector('.bu-aura'); if (!au) { au = document.createElement('i'); au.className = 'bu-aura'; el.appendChild(au); } au.innerHTML = u.aura && !u.dead ? aIco(u.aura) : ''; au.className = 'bu-aura' + (u.aura && !u.dead ? ' on at-' + u.aura : ''); const full = !u.dead && u.ug >= 100; if (full && !el.classList.contains('ugfull') && u.side === 'p') SFX.gaugeFull(); el.classList.toggle('ugfull', full);
    const ip = el.querySelector('.bu-int'); if (ip) ip.innerHTML = intentHTML(u);
    const aim = B.side === 'p' && !B.over ? B.e.filter(f => !f.dead && !f.stun && f.intent && f.intent.target === u).length : 0;
    el.querySelector('.bu-aim').textContent = aim ? '⚠' + (aim > 1 ? '×' + aim : '') : ''; });
  pinch(B);
}
// low party HP: red pulsing edges + heartbeat; READY tag on charged allies
function pinch(B) {
  const sb = $('#s-battle'), hp = B.p.reduce((a, m) => a + m.hp, 0), mx = B.p.reduce((a, m) => a + m.max, 0), on = !B.over && hp / mx < 0.3;
  sb.classList.toggle('pinch', on);
  if (on && !TW.hb) { const beat = () => { if (!$('#s-battle').classList.contains('pinch') || cur !== 's-battle') { TW.hb = 0; return; } SFX.heart(0.8); TW.hb = setTimeout(beat, 1100); }; TW.hb = setTimeout(beat, 200); }
  B.p.forEach(u => { const el = elOf(u); if (!el) return; let r = el.querySelector('.bu-ready'); const on2 = !u.dead && u.ug >= 100 && !B.over;
    if (on2 && !r) { r = document.createElement('i'); r.className = 'bu-ready'; r.textContent = u.ugMax > 100 && u.ug >= 200 ? 'MAX' : 'READY'; el.appendChild(r); }
    else if (r && !on2) r.remove(); else if (r) r.textContent = u.ugMax > 100 && u.ug >= 200 ? 'MAX' : 'READY'; });
}

function intentHTML(u) {
  const B = TW.B; if (u.dead || !B || B.over || B.side !== 'p') return '';
  if (u.broken) return `<span class="i-brk">${esc(t('twIntBroken'))}</span>`;
  if (!u.intent && !u.stun) return '';
  if (u.stun || u.intent.a === 'stun') return `<span>${esc(t('twIntStun'))}</span>`;
  const it = u.intent; if (it.a === 'atk') return `<span>${esc(T[lang].twIntAtk(it.target ? L(it.target.ch.name).split(/[・\s]/)[0] : ''))}</span>`;
  if (it.a === 'ult') return `<span class="i-boss">⚠ ${esc(L(u.ul.n))}</span>`;
  if (it.a === 'ult2') return `<span class="i-boss">⚠⚠ ${esc(L(u.ul2.n))}</span>`;
  const sk = u.sk[it.a]; return `<span class="${u.tag === 'boss' ? 'i-boss' : 'i-sk'}">${u.tag === 'boss' ? '⚠' : '✦'} ${esc(BT.labelOf(sk, lang))}</span>`;
}
async function playerPhase() {
  const B = TW.B; if (!B || B.over) return;
  $('#tw-phase').textContent = t('twYourTurn'); $('#tw-phase').className = 'tw-phase you'; const hh = $('#tw-hits'); if (hh) hh.className = 'tw-hits';
  await events(BT.startPhase(B, 'p')); if (TW.B !== B) return; if (B.over) return finish();
  BT.plan(B, 'e'); paint();
  TW.queue = B.p.filter(u => !u.dead); nextActor();
}
async function nextActor() {
  const B = TW.B; if (!B || B.over) return;
  while (TW.queue.length) {
    const u = TW.queue.shift(); if (u.dead) continue;
    if (!BT.alive(B.e).length) { TW.queue = []; break; }
    if (u.stun) { u.stun--; if (!u.stun) u.sleep = 0; log(T[lang].twStunned(unitName(u))); paint(); await bw(700); continue; }
    TW.actor = u; paint(); renderActs(u);
    if (TW.auto) setTimeout(() => playerAct(null), 380);
    return;
  }
  TW.actor = null; $('#tw-acts').innerHTML = ''; BT.endPhase(B, 'p'); paint();
  if (B.over) return finish(); await bw(500); foePhase();
}
function renderActs(u) {
  const g = TW.gauge || 0;
  const S = SIGFX.sig(u.ch), ready = u.ug >= 100;
  $('#tw-acts').innerHTML = `<p class="tw-who">${esc(L(u.ch.name))}<span class="tw-gauge ${g >= 3 ? 'full' : ''}">${esc(t('qzCombo'))} ${[0, 1, 2].map(i => `<i class="${i < g ? 'on' : ''}"></i>`).join('')}</span><span class="tw-ugp ${ready ? 'full' : ''}">${esc(t('twUlt'))} ${Math.floor(u.ug)}%</span></p>
    <p class="tw-sp"><span>SP</span>${Array.from({ length: BT.SP_MAX }, (_, i) => `<i class="${i < TW.B.sp.p ? 'on' : ''}"></i>`).join('')}<small>${lang === 'ja' ? '攻撃+1・防御+2・属性反応+1' : 'Attack +1 · Guard +2 · Reaction +1'}</small></p>
    ${u.ul2 && u.ug >= 200 ? `<button class="tw-btn ult two" data-a="ult2" style="--u1:rgb(${S.c[0]});--u2:rgb(${S.c[1]})"><small>✦✦ ${lang === 'ja' ? '真奥義' : 'TRUE ULTIMATE'} ✦✦</small><b>${esc(L(u.ul2.n))}</b></button>` : ''}
    ${(() => { const bp = BT.bondOf(TW.B, u); const rv = bp && BT.kindOf(u.ch, bp.ch) === 'rival'; return bp ? `<button class="tw-btn ult bond${rv ? ' rival' : ''}" data-a="bond"><small>${rv ? '⚔' : '✦'} ${lang === 'ja' ? (rv ? '宿縁奥義' : '絆奥義') : (rv ? 'FATED ARTE' : 'BOND ARTE')} × ${esc(L(bp.ch.name))} ${rv ? '⚔' : '✦'}</small><b>${esc(BT.bondName(u.ch, bp.ch, lang))}</b></button>` : ''; })()}
    ${ready ? `<button class="tw-btn ult" data-a="ult" style="--u1:rgb(${S.c[0]});--u2:rgb(${S.c[1]})"><small>✦ ${esc(t('twUltGo'))} ✦</small><b>${esc(L(u.ul.n))}</b></button>` : ''}
    ${g >= 3 ? `<button class="tw-btn ougi" data-a="ougi"><b>${esc(t('qzOugi'))}</b><small>${esc(t('qzOugiSub'))}</small></button>` : ''}
    <button class="tw-btn atk" data-a="atk"><b>${esc(t('twAtk'))}</b></button>
    <button class="tw-btn grd" data-a="guard"><b>${esc(t('twGuard'))}</b><small>${esc(t('twGuardSub'))}</small></button>
    ${u.sk.map((s, i) => { const c = BT.costOf(s), no = s.cd <= 0 && c > TW.B.sp.p; return `<button class="tw-btn sk ${s.lim ? 'lim' : ''} ${s.cd > 0 ? 'cd' : ''} ${no ? 'nosp' : ''} ${s.el ? 'el at-' + u.attr : ''}" data-a="${i}" ${s.cd > 0 || no ? 'disabled' : ''}><em class="sp-c">${c ? '◆'.repeat(c) : 'FREE'}</em><b>${s.el ? aIco(u.attr) : ''}${esc(L(s.s.n))}</b><small>${s.cd > 0 ? esc(T[lang].twCd(s.cd)) : no ? (lang === 'ja' ? 'SP不足' : 'Need SP') : esc(BT.labelOf(s, lang))}</small></button>`; }).join('')}
    ${[0, 1, 2, 3, 4, 5].slice(u.sk.length).map(() => '<div class="tw-btn sk ph"></div>').join('')}
    <div class="tw-traits">${u.kit.filter(k => k.p).map(k => `<span class="tw-trait">${esc(t('twPassive'))}・${esc(BT.labelOf(k, lang))}</span>`).join('')}<button class="tw-info" id="tw-info">ⓘ ${esc(t('twInfo'))}</button></div>`;
  $('#tw-info').onclick = () => { SFX.tap(); openModal(`${kitHTML(u.ch)}<button class="btn-ghost" id="mclose">${esc(t('close'))}</button>`); };
  $('#tw-acts').querySelectorAll('.tw-btn').forEach(b => b.onclick = () => { if (TW.busy || TW.auto) return; const a = b.dataset.a; playerAct(a === 'atk' || a === 'ougi' || a === 'guard' || a === 'ult' || a === 'ult2' || a === 'bond' ? a : +a); });
  if (typeof TUT !== 'undefined' && !TW.auto) TUT.run('battle');
}
async function playerAct(a) {
  const B = TW.B, u = TW.actor; if (!B || B.over || !u || TW.busy) return;
  TW.busy = true; $('#tw-acts').classList.add('off');
  let tg = TW.target;
  let pow = 1;
  if (a === null && (TW.gauge || 0) >= 3) a = 'ougi';   // on auto, a full chant combo fires the Team Ultimate by itself
  if (a === null) { const d = BT.think(B, u, true); a = d.a; tg = d.target;
    // on auto, a skill now and then still asks a chant quiz (about 2 in 5, never twice in a row)
    if (typeof a === 'number' && u.sk[a] && !TW.full) { TW.aq = (TW.aq || 0) + 1; if (TW.aq >= 2 && Math.random() < 0.4) { TW.aq = 0;
      const ok = await QUIZ.ask('chant'); if (TW.B !== B) return; TW.gauge = ok ? Math.min(3, (TW.gauge || 0) + 1) : 0; pow = ok ? 1.5 : 1; TW.qzOk = ok; } } }
  else if (a === 'ougi') { TW.gauge = 0; B.sp.p = BT.SP_MAX; }
  else if (a === 'ult2') { const ok = await QUIZ.ask('ult'); if (TW.B !== B) return; pow = ok ? 1.3 : 1; if (ok) TW.gauge = Math.min(3, (TW.gauge || 0) + 1); }
  else if (a !== 'atk' && a !== 'guard' && a !== 'ult' && a !== 'bond') { const sk = u.sk[a]; if (sk && (sk.cd > 0 || BT.costOf(sk) > B.sp.p)) { TW.busy = false; $('#tw-acts').classList.remove('off'); return; }
    const ok = await QUIZ.ask('chant'); if (TW.B !== B) return; TW.gauge = ok ? Math.min(3, (TW.gauge || 0) + 1) : 0; pow = ok ? 1.5 : 1; TW.qzOk = ok; }
  const evs = BT.act(B, u, a, tg, pow); if (TW.qzOk) { TW.qzOk = false; B.sp.p = Math.min(BT.SP_MAX, B.sp.p + 1); u.ug = Math.min(u.ugMax || 100, u.ug + 10); }
  await play(u, evs, pow > 1); BT.check(B);
  TW.busy = false; if (TW.B !== B) return;   // the battle was left during the animation
  $('#tw-acts').classList.remove('off');
  if (B.over) { TW.actor = null; return finish(); }
  nextActor();
}
async function foePhase() {
  const B = TW.B; if (!B || B.over) return;
  $('#tw-phase').textContent = t('twFoeTurn'); $('#tw-phase').className = 'tw-phase foe'; paint();
  await events(BT.startPhase(B, 'e')); if (TW.B !== B) return; if (B.over) return finish();
  await bw(350);
  // a foe may act more than once a turn (the Black Sun Sanctum's knight from 60% HP); a stunned turn is lost whole
  const order = B.e.flatMap(u => Array(typeof NEM !== 'undefined' ? NEM.acts(u) : 1).fill(u)), lost = new Set();
  for (const u of order) { if (u.dead || B.over || TW.B !== B || lost.has(u)) continue; if (!BT.alive(B.p).length) break;
    if (u.stun) { lost.add(u); u.stun--; if (!u.stun) u.sleep = 0; log(T[lang].twStunned(unitName(u))); paint(); await bw(700); continue; }
    TW.actor = u; paint(); await bw(320);
    const d = BT.resolve(B, u);
    const big = (u.tag === 'boss' && d.a !== 'atk') || d.a === 'ult2';
    if (big) { BFX.vignette('170,0,30', 0.7, 1.4); }
    if (d.judge) { log(lang === 'ja' ? '黒陽の審判が下る…！' : 'The Judgement of the Black Sun falls…!'); await bw(700); }
    else if (big && !(TW.auto && TW.full)) { log(`${unitName(u)}${lang === 'ja' ? 'が力を溜めている…！' : ' gathers power…!'}`); await bw(500);
      const ok = await QUIZ.ask('boss'); if (TW.B !== B) return;
      if (ok) { if (d.a === 'ult' || d.a === 'ult2') u.ug = 45; else u.sk[d.a].cd = (BT.CD[u.sk[d.a].k] || 3) + 1; TW.gauge = Math.min(3, (TW.gauge || 0) + 1); log(t('qzParry')); const el = elOf(u); if (el) { const [x, y] = center(el); FX.ring(x, y, { c: '160,220,255', prism: true, speed: 700 }); } SFX.stamp(); paint(); await bw(800); continue; }
      TW.gauge = 0; }
    await play(u, BT.act(B, u, d.a, d.target)); BT.check(B); }
  if (TW.B !== B) return;
  TW.actor = null; BT.endPhase(B, 'e'); paint();
  if (B.over) return finish(); await bw(350); B.turn++; playerPhase();
}

function log(s) { const l = $('#tw-log'); if (!l) return; l.textContent = s; l.classList.remove('pop'); void l.offsetWidth; l.classList.add('pop'); }
function center(el) { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.42]; }
function num(u, txt, cls, o = {}) { const el = elOf(u); if (!el) return; const n = document.createElement('span'); n.className = 'bt-num ' + cls; n.textContent = txt;
  const k = (el._nk = ((el._nk || 0) + 1) % 5); if (/dmg|crit/.test(cls) && !/w2/.test(cls)) { n.style.marginLeft = [0, -22, 20, -12, 14][k] + 'px'; n.style.marginTop = -[0, 10, 18, 6, 24][k] + 'px'; }
  if (o.lbl) n.dataset.lbl = o.lbl; el.appendChild(n); setTimeout(() => n.remove(), o.long ? 1500 : 1100); }
function rgbSplit() { const s = $('#s-battle'); s.classList.remove('rgbs'); void s.offsetWidth; s.classList.add('rgbs'); setTimeout(() => s.classList.remove('rgbs'), 320); }

// ---------- effects helpers ----------
const SPELLY = /hit|pierce|cleave|aoe|burn|poison|rand|blood|nova|execute|gamble|drain|dream|stun|freeze|weak|silence|mark|blind|charm|judge|dispel|vanish|blaze|gale|flash|erode/;
const WIDE = /aoe|burn|freeze|nova|stunAll|gale|haste/;
function hitstop(big) { const f = $('#tw .tw-field'); if (!f) return; f.classList.remove('hs', 'hs2'); void f.offsetWidth; f.classList.add(big ? 'hs2' : 'hs'); }
// big illustrations (~300KB) can take seconds on mobile data: fetch every unit's art when the battle starts,
// and until one has arrived show its small thumbnail (already on screen) so a cut-in is never empty
const ARTOK = new Set();
function preArt(units) { units.forEach(u => { const a = u && u.ch && u.ch.art; if (!a || ARTOK.has(a)) return; const i = new Image(); i.onload = () => ARTOK.add(a); i.src = a; }); }
function artImg(ch, pos) { const full = ch.art, now = ARTOK.has(full) || !ch.thumb ? full : ch.thumb;
  return `<img src="${esc(now)}" alt="" style="object-position:${esc(pos)}"${now !== full ? ` data-full="${esc(full)}"` : ''}>`; }
function artUp(root) { if (root) root.querySelectorAll('img[data-full]').forEach(im => { const f = im.dataset.full, i = new Image(); i.onload = () => { ARTOK.add(f); if (im.isConnected) im.src = f; }; i.src = f; }); }
// big skill cut-in: portrait sweeps across with the skill name
async function skillCut(u, name, awake, fast) {
  const foe = u.side === 'e', at = u.attr, ci = document.createElement('div');
  ci.className = `skcut at-${at} ${foe ? 'foe' : ''} ${awake ? 'awake' : ''}`;
  ci.innerHTML = `<div class="skc-band"><div class="skc-art">${u.ch.art ? artImg(u.ch, u.ch.artPos || '50% 10%') : ''}</div>
    <div class="skc-txt"><small>${awake ? '✦ AWAKEN ✦' : foe && u.tag === 'boss' ? '⚠ WARNING' : aIco(at) + ' ' + esc(unitName(u))}</small><b>${esc(name)}</b></div><i class="skc-shine"></i></div>`;
  $('#s-battle').appendChild(ci); artUp(ci); { const im = ci.querySelector('.skc-art img'); if (im) frameArt(im, u.ch.id, 0.44, [im.offsetWidth * 0.22, im.offsetWidth * 0.48], true); } SFX.cutin(!!awake || u.tag === 'boss'); if (awake) { FX.flash(0.35, '255,236,190'); SFX.slams(2); }
  await bw(fast ? 420 : awake ? 900 : 720); ci.classList.add('out'); setTimeout(() => ci.remove(), 400);
}
// personal Ultimate cut-in: the spirit's art fills the screen with its name
async function ultCut(u, fast, two) {
  const TH = typeof SKTH !== 'undefined' ? SKTH.ult(u, two) : null, S = TH ? TH.sig : SIGFX.sig(u.ch), foe = u.side === 'e', ul = two ? u.ul2 : u.ul, ci = document.createElement('div'); ci.className = `ultcut ${foe ? 'foe' : ''} ${two ? 'two' : ''}`;
  ci.style.setProperty('--u1', `rgb(${S.c[0]})`); ci.style.setProperty('--u2', `rgb(${S.c[1]})`); ci.style.setProperty('--u3', `rgb(${S.dark})`);
  const gl = S.gl.join(' ');
  // the spirit's own line for this Ultimate (player side only: enemies are shadows and stay silent)
  const LN = !foe && typeof ULT_LINES !== 'undefined' && ULT_LINES[u.ch.id], line = LN ? (two && LN[2] ? (lang === 'ja' ? LN[2] : LN[3]) : (lang === 'ja' ? LN[0] : LN[1])) : '';
  ci.innerHTML = `<div class="uc-bg"></div><div class="uc-gl">${esc((gl + ' ').repeat(14))}</div>
    <div class="uc-art">${u.ch.art ? artImg(u.ch, u.ch.artPos || '50% 10%') : ''}</div>
    <div class="uc-txt"><small>${foe ? '⚠ ' : '✦ '}${esc(unitName(u))}${foe ? ' ⚠' : ' ✦'}</small>${two ? `<em class="uc-two">${lang === 'ja' ? '真 奥 義' : 'TRUE ULTIMATE'}</em>` : ''}<b>${esc(L(ul.n))}</b>${line ? `<p class="uc-line">${esc(/^[「“]/.test(line) ? line : lang === 'ja' ? `「${line}」` : `“${line}”`)}</p>` : ''}</div><i class="uc-flash"></i>`;
  $('#s-battle').appendChild(ci); artUp(ci); SFX.ultCut(TH ? TH.se : u.attr, foe, two); FX.flash(0.4, S.c[2]); FX.shake(two ? 10 : 6);
  await bw((fast ? 700 : two ? 1900 : 1500) + (line ? (fast ? 500 : 900) : 0)); ci.classList.add('out'); SFX.whoosh(); setTimeout(() => ci.remove(), 450);
}
const RXN = { vapor: ['蒸発', 'VAPORIZE', '255,150,90'], wildfire: ['延焼', 'WILDFIRE', '255,120,40'], magma: ['溶岩', 'MAGMA', '255,90,30'], frost: ['凍結', 'FREEZE', '150,225,255'],
  mire: ['泥濘', 'QUAGMIRE', '170,140,90'], sandstorm: ['砂嵐', 'SANDSTORM', '230,200,130'], annihilate: ['対消滅', 'ANNIHILATION', '235,205,255'], radiance: ['聖輝', 'RADIANCE', '255,240,170'], corrode: ['侵蝕', 'CORROSION', '180,90,230'] };
const RXD = { vapor: ['炎×水：ダメージ1.6倍', 'Fire×Water: 1.6× damage'], wildfire: ['炎×風：敵全体に燃焼', 'Fire×Wind: burn spreads to all foes'], magma: ['炎×地：1.35倍＋ブレイク大', 'Fire×Earth: 1.35× + heavy break'],
  frost: ['水×風：凍結（行動不能）', 'Water×Wind: freeze (stun)'], mire: ['水×地：遅延（スキル待ち+1・奥義ゲージ減）', 'Water×Earth: slow'], sandstorm: ['風×地：敵全体の攻撃ダウン', 'Wind×Earth: all foes weakened'],
  annihilate: ['光×闇：ダメージ2倍＋ブレイク特大', 'Light×Dark: 2× damage + huge break'], radiance: ['光×他：1.3倍＋味方回復', 'Light×other: 1.3× + heal allies'], corrode: ['闇×他：1.3倍＋呪い・弱点', 'Dark×other: 1.3× + curse & mark'] };
function rxStamp(e) { const R = RXN[e.r]; if (!R) return; const el = elOf(e.u); const c = document.createElement('div'); c.className = 'rxstamp'; c.style.setProperty('--rc', `rgb(${R[2]})`);
  c.innerHTML = `<small>REACTION</small><b>${esc(lang === 'ja' ? R[0] : R[1])}</b>`; if (el) { const [x, y] = center(el); c.style.left = x + 'px'; c.style.top = (y - 40) + 'px'; BFX.burstRing(x, y, 'gold', 150); FX.burst(x, y, 26, { colors: [R[2], '255,255,255'], speed: 420, life: 1 }); }
  $('#s-battle').appendChild(c); setTimeout(() => c.remove(), 1300); FX.flash(0.22, R[2]); SFX.react(e.r); }
function hitCount(n) {
  if (TW.st) TW.st.hits = Math.max(TW.st.hits, n); const h = $('#tw-hits'); if (!h || n < 2) return;
  const tag = n >= 30 ? 'GODLIKE!!' : n >= 20 ? 'EXCELLENT!' : n >= 10 ? 'GREAT!' : '';
  h.innerHTML = `<b>${n}</b><small>${esc(t('twHits'))}</small>${tag ? `<em>${tag}</em>` : ''}`; h.className = 'tw-hits on' + (n >= 10 ? ' lv' + Math.min(3, Math.floor(n / 10)) : '');
  void h.offsetWidth; h.classList.add('pop'); SFX.combo(n);
  const sb = $('#s-battle'), lv = n >= 30 ? 3 : n >= 20 ? 2 : n >= 10 ? 1 : 0; ['cmb1', 'cmb2', 'cmb3'].forEach((c, i) => sb.classList.toggle(c, lv === i + 1)); clearTimeout(TW.cmbT); TW.cmbT = setTimeout(() => sb.classList.remove('cmb1', 'cmb2', 'cmb3'), 2600); if (n === 10 || n === 20 || n === 30) FX.flash(0.2, '255,220,140');
}
function letterbox(on, el) { if (!on) { if (el) { el.classList.add('out'); setTimeout(() => el.remove(), 500); } return; }
  const d = document.createElement('div'); d.className = 'lbox'; d.innerHTML = '<i></i><i></i>'; $('#s-battle').appendChild(d); return d; }
function zoomPunch() { const s = $('#s-battle'); s.classList.remove('zpunch'); void s.offsetWidth; s.classList.add('zpunch'); setTimeout(() => s.classList.remove('zpunch'), 600); }
function ultTotal(v, S) { if (!v) return; const d = document.createElement('div'); d.className = 'ult-total'; d.style.setProperty('--u1', `rgb(${S.c[0]})`); d.style.setProperty('--u2', `rgb(${S.c[1]})`);
  d.innerHTML = `<small>TOTAL DAMAGE</small><b>0</b>`; $('#s-battle').appendChild(d); const b = d.querySelector('b'), t0 = performance.now();
  const step = now => { const k = Math.min(1, (now - t0) / 650); b.textContent = Math.round(v * (1 - Math.pow(1 - k, 3))).toLocaleString(); if (k < 1) requestAnimationFrame(step); else d.classList.add('done'); };
  requestAnimationFrame(step); setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 500); }, 1900); }
function banner(kind, main, sub) {
  const b = document.createElement('div'); b.className = 'twban ' + kind;
  b.innerHTML = `<div class="twb-band"><small>${esc(sub || '')}</small><b>${esc(main)}</b><i class="skc-shine"></i></div>`;
  $('#s-battle').appendChild(b); setTimeout(() => { b.classList.add('out'); setTimeout(() => b.remove(), 500); }, kind === 'warn' ? 1500 : 1100);
}
function breakStamp() { const b = document.createElement('div'); b.className = 'brkstamp'; b.innerHTML = '<b>BREAK!!</b>'; $('#s-battle').appendChild(b); setTimeout(() => b.remove(), 1100); }

// animate one action's events
async function play(u, ev, awake) {
  const src = elOf(u), use = ev[0], foe = u.side === 'e'; if (!use || !src) return;
  const [sx, sy] = center(src), fast = TW.auto;
  const fx = TW.fx = { attr: u.attr, mode: 'atk', seen: new Set(), u };
  if (use.a === 'ougi') {
    fx.mode = 'ougi'; log(`${t('qzOugi')}！`); SFX.ultCut('light'); BFX.vignette('40,20,0', 0.75, 2.4); FX.lines = 1;
    TW.B.p.forEach(m => { const e = elOf(m); if (e && !m.dead) { e.classList.add('cast'); const [x, y] = center(e); BFX.charge(x, y, m.attr, 30); } });
    const ci = document.createElement('div'); ci.className = 'skcut ougi';
    ci.innerHTML = `<div class="ougi-arts">${BT.alive(TW.B.p).map((m, i) => `<div class="oa at-${m.attr}" style="animation-delay:${i * 0.12}s">${m.ch.art ? artImg(m.ch, m.ch.artPos || '50% 10%') : ''}</div>`).join('')}</div>
      <div class="skc-band"><div class="skc-txt"><small>${esc(t('qzOugiSub'))}</small><b>${esc(t('qzOugi'))}</b></div><i class="skc-shine"></i></div>`;
    $('#s-battle').appendChild(ci); artUp(ci); { const IDS = BT.alive(TW.B.p).map(m => m.ch.id); ci.querySelectorAll('.oa img').forEach((im, i) => frameArt(im, IDS[i], 0.38, [im.offsetWidth * 0.14, im.parentElement.offsetWidth])); } await bw(1300); ci.classList.add('out'); setTimeout(() => ci.remove(), 400); FX.lines = 0;
    const fe = $('#tw-e'); if (fe) { const r = fe.getBoundingClientRect(); BFX.burstRing(r.left + r.width / 2, r.top + r.height * 0.55, 'gold', 260); }
    BT.alive(TW.B.e).forEach((f, i) => { const e = elOf(f); if (!e) return; const [x, y] = center(e); TW.B.p.filter(m => !m.dead).forEach((m, k) => BFX.meteor(x + (k - 1) * 14, y, m.attr, i * 0.12 + k * 0.18)); });
    await bw(700); FX.flash(0.7, '255,240,210'); FX.shake(18); SFX.ultBoom('light');
  }
  else if (use.a === 'bond') { const p = use.p, nm = BT.bondName(u.ch, p.ch, lang); if (!foe && TW.st) TW.st.ult++;
    fx.mode = 'ougi'; log(`${unitName(u)} × ${unitName(p)}「${nm}」${lang === 'ja' ? '！' : '!'}`);
    [u, p].forEach(m => { const e = elOf(m); if (e) { e.classList.add('cast'); const [x, y] = center(e); BFX.charge(x, y, m.attr, 36); } });
    const lb = letterbox(true); SFX.ultCut(u.attr, false, true); BFX.vignette('60,20,40', 0.75, 2.6); FX.lines = 1;
    const rv = BT.kindOf(u.ch, p.ch) === 'rival'; const ci = document.createElement('div'); ci.className = 'skcut ougi bondc' + (rv ? ' rivalc' : '');
    ci.innerHTML = `<div class="ougi-arts">${[u, p].map((m, i) => `<div class="oa at-${m.attr}" style="animation-delay:${i * 0.16}s">${m.ch.art ? artImg(m.ch, m.ch.artPos || '50% 10%') : ''}</div>`).join('')}</div>
      <div class="skc-band"><div class="skc-txt"><small>${rv ? '⚔' : '✦'} ${lang === 'ja' ? (rv ? '宿縁奥義' : '絆奥義') : (rv ? 'FATED ARTE' : 'BOND ARTE')} ${rv ? '⚔' : '✦'}　${esc(L(u.ch.name))} × ${esc(L(p.ch.name))}</small><b>${esc(nm.replace(/^(絆|宿縁)奥義・|^(Bond|Fated) Arte: /, ''))}</b></div><i class="skc-shine"></i></div>${(() => { const D = typeof BOND_LINES !== 'undefined' && BOND_LINES[[u.ch.id, p.ch.id].sort().join('-')]; if (!D || foe) return '';
        const first = D[0] === u.ch.id ? u : p, second = first === u ? p : u, q = s => /^[「“(（]/.test(s) ? s : lang === 'ja' ? `「${s}」` : `“${s}”`;
        return `<div class="bond-talk"><p class="bt1"><em>${esc(L(first.ch.name))}</em>${esc(q(lang === 'ja' ? D[1] : D[2]))}</p><p class="bt2"><em>${esc(L(second.ch.name))}</em>${esc(q(lang === 'ja' ? D[3] : D[4]))}</p></div>`; })()}`;
    $('#s-battle').appendChild(ci); artUp(ci); { const IDS = [u.ch.id, p.ch.id]; ci.querySelectorAll('.oa img').forEach((im, i) => frameArt(im, IDS[i], 0.38, [im.offsetWidth * 0.14, im.parentElement.offsetWidth])); } await bw((fast ? 900 : 1800) + (!foe && typeof BOND_LINES !== 'undefined' && BOND_LINES[[u.ch.id, p.ch.id].sort().join('-')] ? (fast ? 900 : 1700) : 0)); ci.classList.add('out'); setTimeout(() => ci.remove(), 400); FX.lines = 0;
    SFX.cast(u.attr, true); SFX.ultSig && SFX.ultSig(u.ch.id, u.attr, true, 1400);
    const fe = $('#tw-e'); if (fe) { const r = fe.getBoundingClientRect(); BFX.burstRing(r.left + r.width / 2, r.top + r.height * 0.55, u.attr, 240); setTimeout(() => BFX.burstRing(r.left + r.width / 2, r.top + r.height * 0.55, p.attr, 280), 260); }
    BT.alive(TW.B.e).forEach((f, i) => { const e = elOf(f); if (!e) return; const [x, y] = center(e); BFX.meteor(x - 12, y, u.attr, i * 0.12); BFX.meteor(x + 12, y, p.attr, i * 0.12 + 0.22); });
    await bw(fast ? 500 : 900); FX.flash(0.7, '255,225,235'); FX.shake(18); SFX.ultBoom(u.attr); letterbox(false, lb);
  }
  else if (use.a === 'ult' || use.a === 'ult2') { const two = use.a === 'ult2', ul = use.ul || u.ul;
    const TH = typeof SKTH !== 'undefined' ? SKTH.ult(u, two) : null; fx.mode = 'custom'; fx.attr = TH ? TH.key : SIGFX.sig(u.ch).key; fx.hs = TH && TH.hs; if (!foe && TW.st) TW.st.ult++;
    log(`${unitName(u)}${lang === 'ja' ? (two ? 'の真奥義' : 'の奥義') : (two ? '’s TRUE Ultimate' : '’s Ultimate')}「${L(ul.n)}」${lang === 'ja' ? '！' : '!'}`);
    src.classList.add('cast'); const lb = letterbox(true); await ultCut(u, fast, two);
    const tgs = new Set(), als = new Set();
    ev.slice(1).forEach(e => { if (!e.u || e.self) return; if (e.u.side !== u.side && e.t === 'dmg') tgs.add(e.u); else if (e.u.side === u.side && /heal|shield|buff|revive|gup|critup|rgn|eva|ugup/.test(e.t)) als.add(e.u); });
    if (!als.size && !tgs.size) als.add(u);
    const pos = l => [...l].map(m => elOf(m)).filter(Boolean).map(center), rowR = $(foe ? '#tw-p' : '#tw-e');
    SFX.cast(TH ? TH.se : u.attr, true, TH); const ms = SIGFX.ult(u, { c: [sx, sy], T: pos(tgs), A: pos(als), row: rowR.getBoundingClientRect(), thm: TH, sig: TH && TH.sig }, two);
    await bw(fast ? ms * 0.6 : ms); ultTotal(ev.filter(e => e.t === 'dmg' && e.u.side !== u.side).reduce((a, e) => a + e.v, 0), TH ? TH.sig : SIGFX.sig(u.ch)); FX.flash(0.42, TH ? TH.pal[2] : SIGFX.sig(u.ch).c[2]); FX.shake(16); SFX.ultBoom(TH ? TH.se : u.attr, foe); if (two) setTimeout(() => { SFX.ultBoom(TH ? TH.se : u.attr, foe); FX.shake(20); zoomPunch(); }, 260); hitstop(true); zoomPunch(); letterbox(false, lb);
  }
  else if (use.a === 'guard') { log(`${unitName(u)}${lang === 'ja' ? 'は身を守っている' : ' guards'}`); SFX.shield(); }
  else if (use.a === 'atk') { log(`${unitName(u)}${lang === 'ja' ? 'の攻撃！' : ' attacks!'}`); src.classList.add(foe ? 'lunge-d' : 'lunge-u'); SFX.swing(TW.B.turn, u.ch.id); await bw(200); }
  else {
    const sk = use.sk, wide = WIDE.test(sk.k);
    const TH = typeof SKTH !== 'undefined' ? SKTH.sk(u, sk) : null, TK = TH ? TH.key : u.attr;
    fx.mode = SPELLY.test(sk.k) ? 'spell' : 'support'; fx.wide = wide; fx.hs = TH && TH.hs;
    if (!foe || u.tag === 'boss' || awake) await skillCut(u, L(sk.s.n), awake, fast);
    log(`${awake ? '✦' : ''}${unitName(u)}${lang === 'ja' ? 'の' : ': '}「${L(sk.s.n)}」${lang === 'ja' ? '！' : '!'}`);
    src.classList.add('cast'); SFX.cast(TH ? TH.se : u.attr, !!awake, TH); BFX.charge(sx, sy, TK, awake ? 40 : 26);
    if (awake) { (SFX.awake || SFX.impact)(); FX.shake(10); }
    await bw(fast ? 260 : 420);
    const tgs = new Set(), als = new Set();
    ev.slice(1).forEach(e => { if (!e.u || e.self) return; if (e.u.side !== u.side && /dmg|stun|weak|mark|sil|blind|charm|exec|dot/.test(e.t)) tgs.add(e.u); else if (e.u.side === u.side && /heal|shield|buff|revive|cd|taunt|guard/.test(e.t)) als.add(e.u); });
    if (!tgs.size && fx.mode === 'spell') BT.alive(foe ? TW.B.p : TW.B.e).slice(0, 1).forEach(x => tgs.add(x));
    if (!als.size && fx.mode !== 'spell') als.add(u);
    const pos = l => [...l].map(m => elOf(m)).filter(Boolean).map(center), rowR = $(foe ? '#tw-p' : '#tw-e'), mineR = $(foe ? '#tw-e' : '#tw-p');
    if (rowR && mineR && !SKFX.has(sk.k)) { const sg = SIGFX.sig(u.ch); SIGFX.skill(u, u.sk.indexOf(sk), { c: [sx, sy], T: pos(tgs), A: pos(als), thm: TH, sig: TH && TH.sig }); fx.attr = TH ? TK : sg.key; }
    if (SKFX.has(sk.k) && rowR && mineR) {
      fx.mode = 'custom';
      const sg = SIGFX.sig(u.ch), cx = { c: [sx, sy], T: pos(tgs), A: pos(als), row: rowR.getBoundingClientRect(), mine: mineR.getBoundingClientRect(), el: TH ? TK : sk.el ? u.attr : sg.key, big: !!awake, v: sk.v, thm: TH, sig: TH && TH.sig };
      fx.attr = cx.el; const ms = SKFX.run(sk.k, cx); SIGFX.skill(u, u.sk.indexOf(sk), cx);
      if (WIDE.test(sk.k)) FX.flash(0.3, '255,230,190'); await bw(ms);
    }
    else if (fx.mode === 'spell') {
      if (wide) { const row = $(foe ? '#tw-p' : '#tw-e'); if (row) { const r = row.getBoundingClientRect(); BFX.burstRing(r.left + r.width / 2, r.top + r.height * 0.5, TK, 200); } FX.flash(0.3, '255,230,190'); }
      else { const d = ev.find(e => e.t === 'dmg' && e.u.side !== u.side); const te = d && elOf(d.u); if (te) { const [tx, ty] = center(te); BFX.bolt(sx, sy, tx, ty, TK); await bw(200); } }
    }
  }
  const big = await events(ev.slice(1), ev.length > 4);
  src && src.classList.remove('lunge-u', 'lunge-d', 'cast'); if (use.a === 'ougi') TW.B.p.forEach(m => { const e = elOf(m); if (e) e.classList.remove('cast'); });
  if (TW.fx === fx) TW.fx = null; paint(); await bw(big ? 520 : 360);
}
// animate a list of battle events; returns true if something big happened
async function events(list, fast) {
  let big = false; if (!list || !list.length) return false;
  for (const e of list) { const el = elOf(e.u); if (!el) continue; const [x, y] = center(el), W = { ...T[lang].twEv, weakHit: t('twWeakEv'), resHit: t('twResEv') }, C = TW.fx;
    if (e.t === 'dmg' && TW.st) { if (e.by === 'p' && C && C.u && C.u.side === 'p') TW.st.dmg.set(C.u, (TW.st.dmg.get(C.u) || 0) + e.v); if (e.by === 'p' && e.crit) TW.st.crit++; if (e.u.side === 'e' && e.u.hp <= 0) TW.st.last = e.u; }
    if (e.t === 'react' && e.by === 'p' && TW.st) TW.st.rx++;
    if (e.t === 'nemb') { banner('warn', e.main, e.sub); SFX.cutin(true); FX.flash(0.45, '255,190,90'); FX.shake(12); BFX.vignette('40,20,0', 0.8, 1.6); BFX.burstRing(x, y, 'gold', 240); big = true; await bw(fast ? 700 : 1300); continue; }
    if (e.t === 'phase') { const J = lang === 'ja'; banner('warn', J ? '覚醒' : 'AWAKENED', J ? `${L(e.u.ch.name)}が真の力を解放した` : `${L(e.u.ch.name)} unleashes true power`);
      SFX.cutin(true); SFX.awaken && SFX.awaken(); FX.flash(0.5, '255,40,70'); FX.shake(18); BFX.vignette('80,0,20', 0.8, 1.8); BFX.burstRing(x, y, 'dark', 260); el.classList.add('awake'); rgbSplit(); await bw(fast ? 500 : 1200); continue; }
    if (e.t === 'dmg') { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); if (e.by === 'p' && e.hits) hitCount(e.hits);
      { const ea = C && C.u ? C.u.attr : '', huge = !e.dot && e.v >= e.u.max * 0.3;
        num(e.u, e.v.toLocaleString(), (e.crit ? 'crit' : e.dot ? 'weak' : 'dmg') + (ea && !e.dot ? ' el-' + ea : '') + (huge ? ' huge' : '') + (e.rx ? ' rxn' : ''), { lbl: e.crit ? 'CRITICAL' : e.rx ? '' : '', long: huge || e.crit });
        if (e.crit || huge) rgbSplit();
        if (e.over > e.u.max * 0.25) setTimeout(() => num(e.u, 'OVERKILL', 'crit brk okill', { long: true }), 160); } if (e.absorbed) num(e.u, '🛡' + e.absorbed, 'sh');
      if (e.af > 1) num(e.u, W.weakHit, 'crit w2'); else if (e.af < 1) num(e.u, W.resHit, 'sh w2');
      const at = C ? C.attr : 'red', strong = e.crit || e.af > 1;
      if (e.self) BFX.sparks(x, y, 10, 'red', 200);
      else if (e.dot) BFX.sparks(x, y, 10, 'dark', 160, { up: 80 });
      else if (C && C.mode === 'custom') { BFX.impact(x, y, at, strong); if (strong) BFX.sparks(x, y, 20, at, 520); }
      else if (C && (C.mode === 'spell' || C.mode === 'ougi')) { if (!C.seen.has(e.u)) { C.seen.add(e.u); if (C.mode === 'spell') BFX.spell(at, x, y, strong || C.wide); } BFX.impact(x, y, at, strong); }
      else { BFX.slash(x, y, C ? at : 'red', C ? C.seen.size : 0); if (C) C.seen.add(e.u); BFX.impact(x, y, C ? at : 'red', strong); }
      if (e.dot) SFX.hit(false); else SFX.elHit(C && C.hs ? C.hs : C && C.u ? C.u.attr : (e.by === 'e' ? 'dark' : null), strong, e.crit, e.hits || 0); if (strong && !e.dot) { FX.shake(e.crit ? 12 : 7); hitstop(e.crit); big = big || e.crit; } }
    else if (e.t === 'heal') { num(e.u, '+' + e.v, 'heal'); BFX.heal(x, y); SFX.heal(); }
    else if (e.t === 'shield') { num(e.u, '🛡', 'sh'); BFX.barrier(x, y); SFX.shield(); }
    else if (e.t === 'buff') { num(e.u, '⬆', 'buff'); BFX.buff(x, y); SFX.buff(); }
    else if (e.t === 'weak') { num(e.u, '⬇', 'weak'); BFX.debuff(x, y); SFX.debuff(); }
    else if (e.t === 'stun') { num(e.u, '💫', 'stun'); SFX.stun(); BFX.zap(x + 10, y - 120, x, y, 'light'); BFX.zap(x - 16, y - 110, x + 4, y + 6, 'wind'); }
    else if (e.t === 'revive') { num(e.u, lang === 'ja' ? '復活' : 'REVIVE', 'heal'); BFX.light(x, y, true); BFX.heal(x, y); SFX.reveal(); }
    else if (e.t === 'ko') { BFX.dissolve(el.getBoundingClientRect(), e.u.side === 'e' ? 'dark' : 'red'); FX.burst(x, y, 30, { colors: ['200,190,230', '120,100,160'], speed: 360, life: 1.4 }); SFX.ko(e.u.side === 'e'); big = true; }
    else if (e.t === 'break') { num(e.u, t('twBreakEv'), 'crit brk'); BFX.shatter(x, y); breakStamp(); FX.flash(0.45, '255,170,80'); FX.shake(16); hitstop(true); SFX.brk(); log(`${unitName(e.u)} BREAK!`); big = true; await bw(260); }
    else if (e.t === 'guard') { num(e.u, t('twGuard'), 'sh'); BFX.barrier(x, y); SFX.shield(); }
    else if (e.t === 'miss' || e.t === 'block') { num(e.u, W[e.t], 'sh'); if (e.t === 'block') SFX.shield(); else SFX.evade(); if (e.t === 'block') BFX.barrier(x, y); }
    else if (e.t === 'endure' || e.t === 'exec' || e.t === 'charm' || e.t === 'again') { num(e.u, W[e.t], e.t === 'endure' ? 'heal' : 'crit'); if (e.t === 'exec') { BFX.spell('dark', x, y, true); hitstop(true); } else BFX.impact(x, y, e.t === 'endure' ? 'light' : 'red', true); SFX.stamp(); big = true; }
    else if (e.t === 'oath') { const rv = BT.kindOf(e.u.ch, e.by.ch) === 'rival'; num(e.u, lang === 'ja' ? (rv ? '宿敵の意地' : '絆の誓い') : (rv ? 'RIVAL’S PRIDE' : 'BOND OATH'), 'crit', { long: true }); BFX.buff(x, y); BFX.light(x, y, true); SFX.awaken && SFX.awaken(); FX.flash(0.3, rv ? '255,170,150' : '255,200,220');
      log(lang === 'ja' ? (rv ? `「${unitName(e.by)}を倒すのは、この私だ」――${unitName(e.u)}が怒りに燃える！` : `${unitName(e.by)}の想いを胸に、${unitName(e.u)}が奮い立つ！`) : (rv ? `“Only I may defeat ${unitName(e.by)}!” ${unitName(e.u)} burns with fury!` : `${unitName(e.u)} rises, carrying ${unitName(e.by)}’s resolve!`)); big = true; await bw(fast ? 200 : 500); }
    else if (e.t === 'react') { rxStamp(e); big = true; await bw(fast ? 120 : 260); }
    else if (e.t === 'deto') { if (e.n) { num(e.u, (lang === 'ja' ? '起爆×' : 'DETONATE×') + e.n, 'crit brk'); BFX.shatter(x, y); SFX.brk(); FX.shake(10); } }
    else if (e.t === 'spup') { num(e.u, 'SP+', 'buff'); BFX.buff(x, y); SFX.buff(); }
    else if (e.t === 'chain') { const c = document.createElement('div'); c.className = 'brkstamp chain'; c.innerHTML = `<b>${esc(T[lang].twChain(e.n))}</b>`; $('#s-battle').appendChild(c); setTimeout(() => c.remove(), 1100); SFX.chain(e.n); FX.flash(0.3, '255,210,120'); big = true; }
    else if (W[e.t]) { const neg = /noheal|dot|sleep|curse|slow|dispel|mark|sil|blind/.test(e.t); num(e.u, W[e.t], neg ? 'weak' : 'buff');
      if (e.t === 'sleep') SFX.sleep(); else if (e.t === 'curse' || e.t === 'noheal') SFX.curse(); else if (neg) SFX.debuff(); else if (/gup|refl/.test(e.t)) SFX.shield(); else if (e.t === 'rgn') SFX.heal(); else SFX.buff();
      if (neg) BFX.debuff(x, y); else if (/gup|refl/.test(e.t)) BFX.barrier(x, y); else if (e.t === 'rgn') BFX.heal(x, y); else if (/critup|eva|ugup|wake/.test(e.t)) BFX.buff(x, y); }
    paint(); await bw(fast ? 130 : 240); }
  return big;
}
// what a spirit can do in battle (codex, party prep, in battle)
function kitHTML(ch) {
  const u = BT.unit(ch, 'p'); if (owned.has(ch.id) && typeof LIMIT !== 'undefined') LIMIT.equip(u);
  const at = u.attr, beats = BT.BEATS[at], loses = Object.keys(BT.BEATS).find(k => BT.BEATS[k] === at);
  return `<section class="panel kit"><h3>${esc(t('twKit'))}</h3><p class="kit-attr">${esc(t('twAttr'))}　${attrTag(at)}　<small>${beats === loses ? `${attrTag(beats)}${esc(lang === 'ja' ? 'とは互いに弱点' : ': mutual weakness')}` : `${attrTag(beats)}${esc(lang === 'ja' ? 'に' + t('twStrong') : ' ' + t('twStrong'))}・${attrTag(loses)}${esc(lang === 'ja' ? 'に' + t('twWeakTo') : ' ' + t('twWeakTo'))}`}</small></p>${u.kit.map(k => `<div class="skill ${k.lim ? 'lim' : ''}"><b>${k.lim ? `<em class="kit-lim">${lang === 'ja' ? '限界突破技' : 'LIMIT ARTE'}</em>` : ''}${esc(L(k.s.n))}<span class="kit-tag ${k.p ? 'p' : ''}">${esc(t(k.p ? 'twPassive' : 'twActive'))}・${esc(BT.labelOf(k, lang))}${k.p ? '' : ` · SP${BT.costOf(k)}`}</span></b><p>${esc(BT.descOf(k, lang))}</p></div>`).join('')}<div class="skill ult"><b>${esc(L(u.ul.n))}<span class="kit-tag u">${esc(t('twUlt'))}</span></b><p>${esc(BT.ultDesc(u.ul, lang))}</p></div>${u.ul2 ? `<div class="skill ult two"><b>${esc(L(u.ul2.n))}<span class="kit-tag u">${lang === 'ja' ? '真奥義（ゲージ200）' : 'True Ultimate (gauge 200)'}</span></b><p>${esc(BT.ultDesc(u.ul2, lang))}</p></div>` : ''}</section>`;
}
const _charDetail = charDetailHTML;
charDetailHTML = function (ch, extra = '') { return _charDetail(ch, kitHTML(ch) + extra); };

// ---------- result ----------
async function killCam(f) {
  const B = TW.B, sb = $('#s-battle');   // no zoom-in on the last blow: straight to the FINISH stamp
  const fs = document.createElement('div'); fs.className = 'brkstamp finish'; fs.innerHTML = `<b>${esc(t('twFinish'))}</b>`; sb.appendChild(fs); setTimeout(() => fs.remove(), 1300);
  FX.flash(0.55, '255,240,210'); FX.shake(16); SFX.finish(BT.isBoss(f)); hitstop(true); rgbSplit();
  const first = f > twBest(); let s = 1, k = 0;
  // floors past 30 pay fewer shards and a key every 10th floor, so new spirits keep arriving at a steady, unhurried pace
  if (first) { col.tower = f; s = f > 30 ? (BT.isBoss(f) ? 3 : 1) : BT.isBoss(f) ? 6 : 3; k = f > 30 ? (f % 10 === 0 ? 1 : 0) : BT.isBoss(f) ? 1 : 0; const am = typeof APEX !== 'undefined' && APEX.master(f); if (am) { s = am.reward.shards; k = am.reward.keys; } }
  const lost = B.p.filter(m => m.dead).length, turns = B.turn, rank = !lost && turns <= 3 ? 'S' : lost <= 1 && turns <= 5 ? 'A' : turns <= 8 ? 'B' : 'C';
  if (rank === 'S') s += 1; col.shards += s; col.keys += k; saveCol();
  const fr = typeof FORGE !== 'undefined' ? FORGE.reward(f, first, B.e, rank) : null;
  const sp = first && typeof APEX !== 'undefined' ? APEX.grant(f) : [];
  setTimeout(() => banner('win', 'VICTORY', T[lang].twFloor(f)), 800); const fe = $('#tw-e'); if (fe) { const r = fe.getBoundingClientRect(); BFX.burstRing(r.left + r.width / 2, r.top + r.height / 2, 'gold', 260); BFX.light(r.left + r.width / 2, r.top + r.height / 2, true); }
  FX.rain(BT.isBoss(f) ? 80 : 40, { kind: 'conf', colors: ['255,220,150', '255,240,200', '196,139,255'] });
  const top = f >= BT.MAX_FLOOR, st = TW.st || { dmg: new Map(), hits: 0, rx: 0, crit: 0, ult: 0 };
  const mvp = [...st.dmg.entries()].sort((a, b) => b[1] - a[1])[0], mu = mvp ? mvp[0] : B.p.find(m => !m.dead) || B.p[0], total = [...st.dmg.values()].reduce((a, b) => a + b, 0);
  const SG = SIGFX.sig(mu.ch), J = lang === 'ja';
  const rows = [[J ? '総ダメージ' : 'Total damage', total], [J ? '最大HIT' : 'Max HITs', st.hits], [J ? '属性反応' : 'Reactions', st.rx], [J ? '会心' : 'Crits', st.crit], [J ? '奥義' : 'Ultimates', st.ult], [J ? 'ターン' : 'Turns', turns]];
  setTimeout(() => {
    openModal(`<div class="rs" style="--u1:rgb(${SG.c[0]});--u2:rgb(${SG.c[1]})"><p class="kick tw-k">${esc(T[lang].twFloor(f))}</p>
      <div class="rs-mvp"><div class="rs-art">${mu.ch.art ? `<img src="${esc(mu.ch.art)}" alt="" style="object-position:${esc(mu.ch.artPos || '50% 10%')}">` : ''}<i class="rs-shine"></i></div>
        <div class="rs-mvpt"><small>MVP</small><b>${esc(L(mu.ch.name))}</b><em>${esc(mvp ? mvp[1].toLocaleString() : '—')} DMG</em></div><div class="rs-rank r-${rank}"><b>${rank}</b><small>RANK</small></div></div>
      <div class="rs-st">${rows.map(([n, v], i) => `<p style="animation-delay:${0.35 + i * 0.12}s"><span>${esc(n)}</span><b data-v="${v}">0</b></p>`).join('')}</div>
      <p class="rw-h">${esc(t(first ? 'twFirst' : 'twRepeat'))}</p><p class="tw-rw">${esc(T[lang].twReward(s, k))}${fr ? `<br><span class="fg-rw"><i class="ai ai-soul" aria-hidden="true"></i> ${FORGE.rewardText(fr)}</span>` : ''}${sp.length ? `<span class="ap-sp"><small>✦ ${J ? '特別報酬' : 'SPECIAL REWARD'} ✦</small>${sp.map(x => `<b>${esc(x)}</b>`).join('')}</span>` : ''}${rank === 'S' ? `<br><small class="rs-bonus">${J ? 'Sランクボーナス 星の欠片+1' : 'S-rank bonus: +1 Star Shard'}</small>` : ''}</p>${top && first ? `<p>${esc(t('twTop'))}</p>` : ''}
      ${typeof REC !== 'undefined' ? REC.lineHTML() : ''}
      ${!top ? `<button class="btn-main" id="tw-n"><span>${esc(t('twNext'))}</span></button>` : ''}<button class="btn-ghost" id="tw-t">${esc(t('twToTeam'))}</button><button class="btn-ghost" id="tw-x">${esc(t('twExit'))}</button></div>`);
    SFX.reveal();
    $('#modal-box').querySelectorAll('.rs-st b').forEach((b, i) => { const v = +b.dataset.v; setTimeout(() => { const t0 = performance.now(); let tk = 0;
      const step = now => { const q = Math.min(1, (now - t0) / 700); b.textContent = Math.round(v * (1 - Math.pow(1 - q, 3))).toLocaleString(); if (++tk % 4 === 0) SFX.tick(i * 2 + Math.floor(q * 6)); if (q < 1) requestAnimationFrame(step); else b.classList.add('done'); };
      requestAnimationFrame(step); }, 450 + i * 130); });
    setTimeout(() => { const r = $('#modal-box .rs-rank'); if (r) { r.classList.add('on'); SFX.rank(rank); const b = r.getBoundingClientRect(); FX.burst(b.left + b.width / 2, b.top + b.height / 2, rank === 'S' ? 60 : 30, { kind: 'star', colors: ['255,236,190', '255,210,120', '196,139,255'], speed: 520 }); if (rank === 'S') FX.flash(0.3, '255,230,160'); } }, 1500);
    if ($('#tw-n')) $('#tw-n').onclick = () => { closeModal(); SFX.select(3); TW.floor = f + 1; startBattle(); };
    $('#tw-t').onclick = () => { closeModal(); SFX.tap(); TW.floor = Math.min(BT.MAX_FLOOR, f + (top ? 0 : 1)); renderPrep(); };
    $('#tw-x').onclick = () => { closeModal(); SFX.tap(); openHall(); };
  }, 2100);
}
function finish() {
  const B = TW.B; if (!B || B.over === 'quit') return; paint(); paintAuto(); $('#tw-acts').innerHTML = '';
  const f = TW.floor, win = B.over === 'win';
  if (typeof REC !== 'undefined') REC.battle(B, f, win);
  if (win && typeof TRIAL !== 'undefined' && TRIAL.is(f)) { TRIAL.win(); return; }
  if (win && typeof NEM !== 'undefined' && NEM.is(f)) { NEM.win(); return; }
  if (win) { killCam(f); return; }
  if (false) {
    const fs = document.createElement('div'); fs.className = 'brkstamp finish'; fs.innerHTML = `<b>${esc(t('twFinish'))}</b>`; $('#s-battle').appendChild(fs); setTimeout(() => fs.remove(), 1300);
    FX.flash(0.55, '255,240,210'); FX.shake(14); SFX.finish(BT.isBoss(f)); hitstop(true);
    const first = f > twBest(); let s = 1, k = 0;
    if (first) { col.tower = f; s = BT.isBoss(f) ? 6 : 3; k = BT.isBoss(f) ? 1 : 0; }
    col.shards += s; col.keys += k; saveCol();
    setTimeout(() => banner('win', 'VICTORY', T[lang].twFloor(f)), 800); const fe = $('#tw-e'); if (fe) { const r = fe.getBoundingClientRect(); BFX.burstRing(r.left + r.width / 2, r.top + r.height / 2, 'gold', 260); BFX.light(r.left + r.width / 2, r.top + r.height / 2, true); }
    FX.rain(BT.isBoss(f) ? 70 : 36, { kind: 'conf', colors: ['255,220,150', '255,240,200', '196,139,255'] });
    const top = f >= BT.MAX_FLOOR;
    setTimeout(() => {
      openModal(`<p class="kick tw-k">${esc(T[lang].twFloor(f))}</p><p class="gild tw-res">${esc(t('twWin'))}</p>
        <p class="rw-h">${esc(t(first ? 'twFirst' : 'twRepeat'))}</p><p class="tw-rw">${esc(T[lang].twReward(s, k))}</p>${top && first ? `<p>${esc(t('twTop'))}</p>` : ''}
        ${!top ? `<button class="btn-main" id="tw-n"><span>${esc(t('twNext'))}</span></button>` : ''}<button class="btn-ghost" id="tw-t">${esc(t('twToTeam'))}</button><button class="btn-ghost" id="tw-x">${esc(t('twExit'))}</button>`);
      if ($('#tw-n')) $('#tw-n').onclick = () => { closeModal(); SFX.select(3); TW.floor = f + 1; startBattle(); };
      $('#tw-t').onclick = () => { closeModal(); SFX.tap(); TW.floor = Math.min(BT.MAX_FLOOR, f + (top ? 0 : 1)); renderPrep(); };
      $('#tw-x').onclick = () => { closeModal(); SFX.tap(); openHall(); };
    }, 2000);
  } else {
    SFX.defeat(); FX.flash(0.3, '80,40,120');
    setTimeout(() => {
      openModal(`<p class="kick tw-k">${esc(T[lang].twFloor(f))}</p><p class="tw-res lose">${esc(t('twLose'))}</p><p>${esc(t('twLoseHint'))}</p>
        <button class="btn-main" id="tw-r"><span>${esc(t('twRetry'))}</span></button><button class="btn-ghost" id="tw-t">${esc(t('twToTeam'))}</button><button class="btn-ghost" id="tw-x">${esc(t('twExit'))}</button>`);
      $('#tw-r').onclick = () => { closeModal(); SFX.select(3); startBattle(); };
      $('#tw-t').onclick = () => { closeModal(); SFX.tap(); renderPrep(); };
      $('#tw-x').onclick = () => { closeModal(); SFX.tap(); openHall(); };
    }, 900);
  }
}
