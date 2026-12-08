'use strict';
// ============================================================================
//  EGO GENESIS — VFX / SOUND LAB. A separate test page (not linked from the game) that
//  plays the game's own effect and sound engines (bfx / bfx_sk / bfx_sig / skfx_map /
//  bfx_spr / audio) next to the new CC0 clips in lab/sfx, so they can be compared and
//  picked. Picks are kept only on this phone (localStorage 'eg_lab_pick') and copied out
//  by hand. Nothing here reads or writes the game's save.
// ============================================================================
(() => {
  const J = () => lang === 'ja', T = (ja, en) => (J() ? ja : en);
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  let MAN = [], STY = { families: {}, spirits: {} }, CRED = '';
  let tab = 'fx', ready = false;

  // ---------------- audio for the clips (the game's own sounds go through SFX) ----------------
  let AC = null, MG = null, spd = 1, lastBuf = null;
  const BUF = new Map();
  function decode(ab) { return new Promise(res => { try { const p = AC.decodeAudioData(ab, res, () => res(null)); if (p && p.catch) p.catch(() => res(null)); } catch (e) { res(null); } }); }
  async function clipBuf(file) { if (BUF.has(file)) return BUF.get(file);
    const r = await fetch(file); if (!r.ok) throw new Error(file); const b = await decode(await r.arrayBuffer()); BUF.set(file, b); return b; }
  function playBuf(b, vol = 1) { if (!b || !AC) return; if (AC.state !== 'running') AC.resume();
    const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.playbackRate.value = spd; g.gain.value = vol; s.connect(g); g.connect(MG); s.start(); lastBuf = b; drawWave(); }
  // the game's recorded samples arrive as base64 packs (audio/sfx*.js) loaded by audio.js after the first tap
  const PACKS = ['SFX_DATA', 'SFX2_DATA', 'SFX3_DATA', 'SFX4_DATA', 'SFX5_DATA', 'SFX6_DATA', 'SFX7_DATA'];
  function oldGroups() { const G = {}; PACKS.forEach(p => { const d = window[p]; if (!d) return; for (const k in d) { const g = k.replace(/\d+$/, ''); (G[g] = G[g] || []).push([p, k]); } }); return G; }
  async function oldBuf(p, k) { const key = p + ':' + k; if (BUF.has(key)) return BUF.get(key);
    const bin = atob(window[p][k]), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const b = await decode(u8.buffer); BUF.set(key, b); return b; }
  function drawWave() { const cv = $('#wave'); if (!cv || !lastBuf) return; const w = cv.width = cv.clientWidth * 2, h = cv.height = 88, x = cv.getContext('2d'), d = lastBuf.getChannelData(0), st = Math.max(1, Math.floor(d.length / w));
    x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(233,196,106,.85)'; for (let i = 0; i < w; i++) { let m = 0; for (let j = i * st; j < i * st + st && j < d.length; j++) m = Math.max(m, Math.abs(d[j])); const hh = Math.max(1, m * h); x.fillRect(i, (h - hh) / 2, 1, hh); }
    x.fillStyle = 'rgba(255,255,255,.5)'; x.font = '20px sans-serif'; x.fillText(lastBuf.duration.toFixed(2) + 's', 6, 22); }

  // ---------------- the stage ----------------
  const cen = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  function S() { const T0 = $$('#foes .tg').map(cen), A0 = $$('#mine .al').map(cen), c = cen($('#me'));
    return { c, T: T0, A: [A0[0], c, A0[1]], row: $('#foes').getBoundingClientRect(), mine: $('#mine').getBoundingClientRect(), f: T0[1] }; }
  function now(s) { $('#now').textContent = s || ''; }
  function setMe(ch) { const m = $('#me'); m.innerHTML = ch ? `<img src="${esc(ch.thumb || ch.art)}" alt="">` : '<span class="crest">✦</span>'; }
  function lunge() { const m = $('#me'); m.classList.remove('lunge'); void m.offsetWidth; m.classList.add('lunge'); }
  function cut(chs, title, col) { const c = $('#cut'); c.innerHTML = `<div class="band ${chs.length > 1 ? 'two' : ''}" style="--c:rgb(${col || '233,196,106'})">${chs.map(ch => `<img src="${esc(ch.art)}" alt="">`).join('')}<b>${esc(title)}</b></div>`; setTimeout(() => { c.innerHTML = ''; }, 1350); }

  // ---------------- colours: an element or a skill theme ----------------
  const ELS = ['fire', 'water', 'wind', 'earth', 'light', 'dark'];
  const EL_L = { fire: ['火', 'Fire'], water: ['水', 'Water'], wind: ['風', 'Wind'], earth: ['土', 'Earth'], light: ['光', 'Light'], dark: ['闇', 'Dark'] };
  const TH_L = { fire: ['炎', 'Fire'], 'fire:v': ['紫炎', 'Violet fire'], 'fire:b': ['蒼炎', 'Blue fire'], 'fire:g': ['翠炎', 'Green fire'], ice: ['氷', 'Ice'], water: ['水', 'Water'], thunder: ['雷', 'Thunder'], 'thunder:v': ['紫雷', 'Violet thunder'],
    wind: ['風', 'Wind'], earth: ['土', 'Earth'], holy: ['聖', 'Holy'], star: ['星', 'Star'], moon: ['月', 'Moon'], rainbow: ['虹', 'Rainbow'], dark: ['闇', 'Dark'], void: ['虚無', 'Void'], spirit: ['霊', 'Spirit'], blood: ['血', 'Blood'],
    poison: ['毒', 'Poison'], dream: ['夢', 'Dream'], love: ['愛', 'Love'], sound: ['音', 'Sound'], time: ['時', 'Time'], money: ['金', 'Gold'], crystal: ['結晶', 'Crystal'], flower: ['花', 'Flower'], nature: ['自然', 'Nature'],
    steel: ['鋼', 'Steel'], ki: ['気', 'Ki'], sword: ['剣', 'Sword'], shield: ['盾', 'Shield'], heal: ['癒し', 'Healing'] };
  let colour = 'th:fire';
  function C() { // → { el: key for BFX calls, base: element, th: theme or null }
    if (colour.startsWith('el:')) { const e = colour.slice(3); return { el: e, base: e, th: null }; }
    const k = colour.slice(3), base = { fire: 'fire', ice: 'water', water: 'water', thunder: 'light', wind: 'wind', earth: 'earth', holy: 'light', dark: 'dark' }[k.split(':')[0]] || 'light';
    const th = SKTH.make([k], { attr: base }); return { el: th.key, base, th };
  }
  const elShape = c => c.th ? c.th.el : c.base;
  const pal = c => c.th ? c.th.pal : BFX.PAL[c.base];

  // ---------------- effect catalogue ----------------
  const CAT = { el: ['属性', 'Element'], phys: ['物理', 'Physical'], spec: ['特殊', 'Status'], sup: ['支援', 'Support'], big: ['必殺', 'Finisher'], ego: ['EGO固有', 'EGO'], env: ['環境', 'Ambience'], ui: ['UI', 'UI'], spr: ['連番画像', 'Sprite sheets'] };
  const SK_L = { hit: ['単体攻撃', 'Single hit'], pierce: ['貫通', 'Pierce'], cleave: ['薙ぎ払い', 'Cleave'], aoe: ['全体攻撃', 'All foes'], burn: ['燃焼', 'Burn'], poison: ['毒', 'Poison'], rand: ['乱撃', 'Flurry'], blood: ['血の代償', 'Blood price'],
    nova: ['大爆発', 'Nova'], execute: ['処刑', 'Execute'], gamble: ['賭け', 'Gamble'], drain: ['吸収', 'Drain'], dream: ['夢', 'Dream'], stun: ['気絶', 'Stun'], stunAll: ['全体気絶', 'Stun all'], freeze: ['凍結', 'Freeze'], weak: ['弱体', 'Weaken'],
    silence: ['沈黙', 'Silence'], mark: ['標的', 'Mark'], charm: ['魅了', 'Charm'], judge: ['裁き', 'Judgement'], blind: ['暗闇', 'Blind'], heal: ['回復', 'Heal'], healAll: ['全体回復', 'Heal all'], full: ['全快', 'Full heal'], ward: ['守護', 'Ward'],
    ark: ['方舟（全体防御）', 'Ark'], halve: ['半減', 'Halve'], taunt: ['挑発', 'Taunt'], buffAll: ['全体強化', 'Buff all'], rage: ['激昂', 'Rage'], recharge: ['奥義ゲージ', 'Recharge'], haste: ['加速', 'Haste'], revive: ['蘇生', 'Revive'],
    vanish: ['消失', 'Vanish'], dispel: ['解除', 'Dispel'], foresee: ['予知', 'Foresee'], blaze: ['火の型', 'Blaze form'], tide: ['水の型', 'Tide form'], gale: ['風の型', 'Gale form'], bulwark: ['土の型', 'Rampart form'], flash: ['光の型', 'Flash form'], erode: ['闇の型', 'Erode form'] };
  const SK_CAT = k => /^(hit|pierce|cleave|rand|execute|blood)$/.test(k) ? 'phys' : /^(heal|healAll|full|ward|ark|buffAll|rage|recharge|haste|revive|halve|taunt)$/.test(k) ? 'sup' : /^(aoe|nova|judge)$/.test(k) ? 'big' : /^(blaze|tide|gale|bulwark|flash|erode)$/.test(k) ? 'el' : 'spec';
  const MANY = /aoe|nova|stunAll|gale|judge|flash|blaze|tide|erode|burn|rand|cleave/;
  const SUPP = /heal|full|ward|ark|buff|rage|recharge|haste|revive|halve|taunt|foresee/;
  async function skfx(k, snd) { const s = S(), c = C(), many = MANY.test(k), sup = SUPP.test(k) && !/healAll|buffAll/.test(k) ? 1 : 0;
    const ctx = { c: s.c, T: many ? s.T : [s.f], A: /All|ark|revive/.test(k) ? s.A : [s.c], row: s.row, mine: s.mine, el: c.el, big: false, v: [1.2, 3, 1], thm: c.th, sig: c.th && c.th.sig };
    if (snd) { SFX.cast(c.th ? c.th.se : c.base, false, c.th); SFX.skillK && SFX.skillK(k, '001', c.base, 0, false, c.th); }
    BFX.charge(s.c[0], s.c[1], c.el, 22); await wait(220);
    const ms = SKFX.run(k, ctx); await wait(ms || 400);
    if (!SUPP.test(k)) ctx.T.forEach((p, i) => setTimeout(() => { BFX.impact(p[0], p[1], c.el, i === 0); if (snd) SFX.elHit(c.th ? c.th.hs : c.base, true, false, i); }, i * 90));
    void sup; }
  const FXL = [];
  const add = (cat, ja, en, run, o = {}) => FXL.push(Object.assign({ id: 'fx' + FXL.length, cat, ja, en, run }, o));
  function buildFx() {
    // 属性
    ELS.forEach(e => add('el', `${EL_L[e][0]}の魔法`, `${EL_L[e][1]} spell`, (s, c, snd) => { BFX[e](s.f[0], s.f[1], true, c.th ? c.th.pal : undefined); if (snd) { SFX.cast(e === 'light' ? 'light' : e); setTimeout(() => SFX.elHit(e, true), 260); } }, { note: 'BFX.' + e, fixed: e }));
    add('el', '魔法（色テーマ）', 'Spell (theme)', (s, c, snd) => { BFX.spell(c.el, s.f[0], s.f[1], true); if (snd) { SFX.cast(c.th ? c.th.se : c.base, false, c.th); setTimeout(() => SFX.elHit(c.th ? c.th.hs : c.base, true), 240); } }, { note: 'BFX.spell' });
    add('el', '溜め', 'Charge', (s, c, snd) => { BFX.charge(s.c[0], s.c[1], c.el, 36); if (snd) SFX.cast(c.th ? c.th.se : c.base, true, c.th); }, { note: 'BFX.charge' });
    add('el', '雷撃', 'Lightning bolt', (s, c, snd) => { BFX.bolt(s.c[0], s.c[1], s.f[0], s.f[1], c.el); if (snd) SFX.elHit('thunder', true); }, { note: 'BFX.bolt' });
    add('el', '放電', 'Arc', (s, c, snd) => { BFX.zap(s.c[0], s.c[1], s.f[0], s.f[1], c.el); if (snd) SFX.elHit('thunder', false); }, { note: 'BFX.zap' });
    // 物理
    add('phys', '斬撃（今の通常攻撃）', 'Slash (current normal attack)', async (s, c, snd) => { lunge(); if (snd) SFX.swing(0); await wait(200); BFX.slash(s.f[0], s.f[1], c.el, 0); BFX.impact(s.f[0], s.f[1], c.el, false); if (snd) SFX.elHit(c.base, false, false); }, { note: 'BFX.slash + impact' });
    add('phys', '三連斬撃', 'Triple slash', async (s, c, snd) => { for (let i = 0; i < 3; i++) { BFX.slash(s.f[0], s.f[1], c.el, i); BFX.impact(s.f[0], s.f[1], c.el, i === 2); if (snd) SFX.elHit(c.base, i === 2, false, i); await wait(150); } }, { note: 'BFX.slash ×3' });
    add('phys', '命中（弱）', 'Hit (light)', (s, c, snd) => { BFX.impact(s.f[0], s.f[1], c.el, false); if (snd) SFX.hit(false); }, { note: 'BFX.impact' });
    add('phys', '命中（強）', 'Hit (heavy)', (s, c, snd) => { BFX.impact(s.f[0], s.f[1], c.el, true); BFX.sparks(s.f[0], s.f[1], 20, c.el, 520); FX.shake(10); if (snd) SFX.elHit(c.base, true, true); }, { note: 'BFX.impact big + sparks' });
    add('phys', '火花', 'Sparks', (s, c, snd) => { BFX.sparks(s.f[0], s.f[1], 26, c.el, 420); if (snd) SFX.elHit(c.base, false, false); }, { note: 'BFX.sparks' });
    // 特殊・支援
    [['buff', '強化', 'Buff', 'buff'], ['debuff', '弱体', 'Debuff', 'debuff'], ['barrier', '結界', 'Barrier', 'shield'], ['heal', '回復', 'Heal', 'heal']].forEach(([f, ja, en, sn]) =>
      add(f === 'debuff' ? 'spec' : 'sup', ja, en, (s, c, snd) => { const p = f === 'debuff' ? s.f : s.c; BFX[f](p[0], p[1]); if (snd) SFX[sn](); }, { note: 'BFX.' + f }));
    add('spec', '砕け散り', 'Shatter', (s, c, snd) => { BFX.shatter(s.f[0], s.f[1]); if (snd) SFX.brk(); }, { note: 'BFX.shatter' });
    add('spec', '消滅', 'Dissolve', (s, c, snd) => { BFX.dissolve($$('#foes .tg')[1].getBoundingClientRect(), c.base); if (snd) SFX.ko(true); }, { note: 'BFX.dissolve' });
    // スキル演出（46種）
    Object.keys(SK_L).forEach(k => { if (SKFX.has(k)) add(SK_CAT(k), SK_L[k][0], SK_L[k][1], (s, c, snd) => skfx(k, snd), { note: 'SKFX.' + k }); });
    // 必殺
    add('big', '隕石', 'Meteor', (s, c, snd) => { s.T.forEach((p, i) => BFX.meteor(p[0], p[1], c.el, i * 0.12)); if (snd) setTimeout(() => SFX.ultBoom(c.th ? c.th.se : c.base), 500); }, { note: 'BFX.meteor' });
    add('big', '光の輪', 'Burst ring', (s, c, snd) => { const r = s.row; BFX.burstRing(r.left + r.width / 2, r.top + r.height / 2, c.el, 220); if (snd) SFX.ultBoom(c.th ? c.th.se : c.base); }, { note: 'BFX.burstRing' });
    add('big', '画面の暗転', 'Vignette', (s, c, snd) => { BFX.vignette('60,20,40', 0.75, 2.2); if (snd) SFX.ultCut(c.base); }, { note: 'BFX.vignette' });
    add('big', '集中線', 'Speed lines', (s, c) => { SKFX.speedLines(s.f[0], s.f[1], pal(c)[3], 0.6); }, { note: 'SKFX.speedLines' });
    add('big', '衝撃の波', 'Screen wave', (s, c, snd) => { SKFX.screenWave(s.f[0], s.f[1], pal(c)[0]); if (snd) (SFX.awake || SFX.impact)(); }, { note: 'SKFX.screenWave' });
    add('big', 'フラッシュ＋揺れ', 'Flash + shake', (s, c, snd) => { FX.flash(0.6, pal(c)[2]); FX.shake(16); if (snd) SFX.finish(true); }, { note: 'FX.flash / shake' });
    add('big', '奥義（今の型）', 'Ultimate (current)', () => spiritAct(demoId(), 'ult'), { note: tr2('ためしに選んだ英霊で', 'with a sample spirit') });
    add('big', '絆奥義（今の型）', 'Bond Arte (current)', () => spiritAct(demoId(), 'bond'), { note: tr2('ためしに選んだ英霊で', 'with a sample spirit') });
    // EGO固有
    add('ego', '鎖の連結（音）', 'Chain link (sound)', (s, c) => { BFX.zap(s.T[0][0], s.T[0][1], s.T[2][0], s.T[2][1], 'gold'); SFX.nbCue && SFX.nbCue('link', 2); }, { note: 'nbCue link' });
    add('ego', 'EGO BURST（音）', 'EGO BURST (sound)', (s) => { const r = s.row; BFX.burstRing(r.left + r.width / 2, r.top + r.height / 2, 'gold', 260); FX.flash(0.5, '255,220,150'); SFX.nbCue && SFX.nbCue('burst'); }, { note: 'nbCue burst' });
    add('ego', 'ボス登場（音）', 'Boss arrival (sound)', () => { BFX.vignette('80,0,20', 0.7, 1.6); SFX.nbCue && SFX.nbCue('boss'); }, { note: 'nbCue boss' });
    [['鎖が出てくる', 'Chains appear'], ['属性ごとの鎖の砕け方', 'Chains break by element'], ['鎖の破片', 'Chain shards'], ['CHAINの段階演出', 'CHAIN stages'], ['EGO BURST専用の画面演出', 'EGO BURST screen'], ['魂の共鳴', 'Soul resonance']]
      .forEach(([ja, en]) => add('ego', ja, en, null, { todo: 1 }));
    // 環境（まだ無い）
    [['霧', 'Fog'], ['火の粉', 'Embers'], ['灰', 'Ash'], ['雨', 'Rain'], ['雪', 'Snow'], ['雷', 'Lightning'], ['羽根', 'Feathers'], ['光の粒子', 'Light motes']].forEach(([ja, en]) => add('env', ja, en, null, { todo: 1 }));
    // UI
    add('ui', '画面フラッシュ', 'Screen flash', (s, c, snd) => { FX.flash(0.45, '255,250,240'); if (snd) SFX.reveal(); }, { note: 'FX.flash' });
    add('ui', '魔法陣の光', 'Rune glow', (s, c, snd) => { SPR.play('circle', s.c[0], s.c[1], { size: 260, dur: 2, a: 0.8 }); if (snd) SFX.open(); }, { note: 'SPR circle' });
    [['レベルアップ', 'Level up'], ['限界突破', 'Limit break'], ['報酬', 'Reward'], ['画面の切り替え', 'Screen change']].forEach(([ja, en]) => add('ui', ja, en, null, { todo: 1 }));
    // 連番画像（ぴぽや）
    Object.keys(SPR.SPEC).forEach(k => add('spr', k, k, (s, c, snd) => { SPR.play(k, s.f[0], s.f[1], { size: 230, dur: 0.8, tint: k.startsWith('w_') ? pal(c)[0] : undefined }); if (snd) SFX.elHit(c.base, true); }, { note: 'assets/fx/' + k }));
  }
  function tr2(ja, en) { return { ja, en }; }
  let demoPick = null;
  const demoId = () => demoPick || '001';

  // ---------------- the spirits ----------------
  const FAM_EN = { slash: 'Slash', heavy: 'Heavy blow', iai: 'Iaido', dual: 'Twin blades', thrust: 'Thrust', lance: 'Lance charge', fist: 'Fists', claw: 'Claws', bite: 'Fangs', breath: 'Breath', beam: 'Beam', shot: 'Gunfire', cannon: 'Cannon',
    arrow: 'Bow', cast: 'Magic', song: 'Song', bell: 'Bell', thread: 'Threads', chain: 'Chains', throw: 'Thrown', whip: 'Vines / whip', body: 'Body slam', wing: 'Wings', horn: 'Horns', swarm: 'Swarm', ghost: 'Ghost hands', erase: 'Erasure', mirror: 'Mirror', time: 'Time', dance: 'Dance' };
  const famL = f => J() ? (STY.families[f] || f) : (FAM_EN[f] || f);
  // the sound class the game uses today for normal attacks (same rule as audio.js)
  const WPN_L = { gun: ['銃', 'Gun'], arrow: ['弓', 'Bow'], whip: ['鞭', 'Whip'], blow: ['打撃', 'Blow'], slash: ['斬撃', 'Slash'], metal: ['金属', 'Metal'], magic: ['魔法', 'Magic'] };
  function wpnNow(c) { const s = c.title.ja + ' ' + c.race.ja;
    return /銃/.test(s) ? 'gun' : /射手|弓/.test(s) ? 'arrow' : /糸繰|鞭|道化/.test(s) ? 'whip' : /拳|僧|狼|熊|獅子|獣|鯨|鹿|鷲|猫|犬|うさぎ|くらげ/.test(s) ? 'blow'
      : /剣|刃|騎士|戦士|戦将|舞士|暗殺|怪盗|海賊|勇者|団長|竜帝|覇王/.test(s) ? 'slash' : /機|兵器|巨神|巨人|人形/.test(s) ? 'metal' : /竜/.test(s) ? 'blow' : 'magic'; }
  // legend bonds (same rule as collect.js): two spirits whose stories name each other
  let LINK = null;
  function links() { if (LINK) return LINK; const re = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); LINK = {}; CHARS.forEach(c => LINK[c.id] = []);
    const P = CHARS.map(c => ({ id: c.id, ja: new RegExp('(?<![ァ-ヶー・])' + re(c.name.ja) + '(?![ァ-ヶー])'), en: new RegExp('(?<![A-Za-z])' + re(c.name.en) + '(?![A-Za-z])') }));
    CHARS.forEach(a => P.forEach(p => { if (p.id !== a.id && (p.ja.test(a.story.ja) || p.en.test(a.story.en)) && !LINK[a.id].includes(p.id)) { LINK[a.id].push(p.id); LINK[p.id].push(a.id); } })); return LINK; }
  const chOf = id => CHARS.find(c => c.id === id);
  const unitOf = id => { const u = BT.unit(chOf(id), 'p'); u.ug = 100; return u; };
  // sounds of the new CC0 clips per attack family (a sound-only sketch; the moves come later)
  const FAM_SND = { slash: [['phys', 'swing'], ['phys', 'blade']], iai: [['phys', 'swing'], ['phys', 'blade']], dual: [['phys', 'swing'], ['phys', 'blade']], thrust: [['phys', 'swing'], ['phys', 'blade']], lance: [['phys', 'swing'], ['phys', 'metal']],
    heavy: [['phys', 'swing'], ['phys', 'blunt']], fist: [null, ['phys', 'blunt']], body: [null, ['phys', 'blunt']], horn: [null, ['phys', 'blunt']], claw: [['phys', 'swing'], ['phys', 'blade']], bite: [null, ['phys', 'blunt']],
    shot: [['phys', 'gun'], ['phys', 'impact']], cannon: [['phys', 'gun'], ['phys', 'explosion']], arrow: [['phys', 'bow'], ['phys', 'impact']], chain: [['phys', 'chain'], ['phys', 'metal']], thread: [['phys', 'swing'], ['phys', 'chain']], whip: [['phys', 'swing'], ['phys', 'impact']], throw: [['phys', 'swing'], ['phys', 'impact']] };
  const EL_TAG = { fire: 'fire', water: 'water', wind: 'wind', earth: 'earth', light: 'thunder', dark: 'dark' };
  function famClips(fam, attr) { const pick = f => { if (!f) return null; const l = MAN.filter(m => m.cat === f[0] && m.tags.includes(f[1])); return l.length ? rnd(l) : null; };
    const p = FAM_SND[fam]; if (p) return [pick(p[0]), pick(p[1])];
    const mg = MAN.filter(m => m.cat === 'magic' && m.tags.includes(EL_TAG[attr])), any = MAN.filter(m => m.cat === 'magic');
    return [null, rnd(mg.length ? mg : any)]; }

  async function spiritAct(id, what, idx = 0) {
    const ch = chOf(id); if (!ch) return; setMe(ch); await wait(30); const s = S(), u = unitOf(id), J0 = J();
    if (what === 'atk') { now(`${L(ch.name)} — ${T('通常攻撃（今）', 'normal attack (now)')}`); lunge(); SFX.swing(0, id); await wait(200);
      BFX.slash(s.f[0], s.f[1], u.attr, 0); BFX.impact(s.f[0], s.f[1], u.attr, false); SFX.elHit(u.attr, false, false); return; }
    if (what === 'atkNew') { const fam = (STY.spirits[id] || {}).fam, [a, b] = famClips(fam, u.attr); now(`${L(ch.name)} — ${T('新案の音', 'new sound')}: ${[a, b].filter(Boolean).map(x => x.id).join(' + ')}`); lunge();
      if (a) clipBuf(a.file).then(x => playBuf(x, 0.9)); await wait(a ? 190 : 120);
      BFX.slash(s.f[0], s.f[1], u.attr, 0); BFX.impact(s.f[0], s.f[1], u.attr, false); if (b) clipBuf(b.file).then(x => playBuf(x, 1)); return; }
    if (what === 'sk') { const sk = u.sk[idx]; if (!sk) return; const TH = SKTH.sk(u, sk), TK = TH.key, many = MANY.test(sk.k), sup = SUPP.test(sk.k);
      now(`${L(ch.name)} — ${L(sk.s.n)} [${sk.k}]`);
      SFX.cast(TH.se, false, TH); BFX.charge(s.c[0], s.c[1], TK, 26); await wait(260);
      const cx = { c: s.c, T: many ? s.T : [s.f], A: /All|ark|revive/.test(sk.k) ? s.A : [s.c], row: s.row, mine: s.mine, el: TK, big: false, v: sk.v, thm: TH, sig: TH.sig };
      let ms = 500; if (SKFX.has(sk.k)) { ms = SKFX.run(sk.k, cx); SIGFX.skill(u, idx, cx); } else { SIGFX.skill(u, idx, cx); if (!sup) BFX.spell(TK, s.f[0], s.f[1], false); }
      await wait(ms || 400); if (!sup) cx.T.forEach((p, i) => setTimeout(() => { BFX.impact(p[0], p[1], TK, i === 0); SFX.elHit(TH.hs, true, false, i); }, i * 90)); return; }
    if (what === 'ult' || what === 'ult2') { const two = what === 'ult2' && !!u.ul2, TH = SKTH.ult(u, two), ul = two ? u.ul2 : u.ul;
      now(`${L(ch.name)} — ${L(ul.n)}`); cut([ch], L(ul.n), TH.pal[0]); SFX.ultCut(TH.se, false, two); FX.flash(0.4, TH.pal[2]); FX.shake(two ? 10 : 6); await wait(two ? 1500 : 1250);
      SFX.cast(TH.se, true, TH); const ms = SIGFX.ult(u, { c: s.c, T: s.T, A: s.A, row: s.row, thm: TH, sig: TH.sig }, two); await wait(ms);
      FX.flash(0.42, TH.pal[2]); FX.shake(16); SFX.ultBoom(TH.se, false); s.T.forEach(p => BFX.impact(p[0], p[1], TH.key, true)); if (two) setTimeout(() => { SFX.ultBoom(TH.se, false); FX.shake(20); }, 260); return; }
    if (what === 'bond') { const L1 = links()[id], pid = L1 && L1.length ? L1[0] : (CHARS.find(c => c.id !== id && BT.attrOf(c) === u.attr) || CHARS[0]).id, p = unitOf(pid), pc = chOf(pid);
      const nm = BT.bondName(ch, pc, lang); now(`${L(ch.name)} × ${L(pc.name)} — ${nm}${L1 && L1.length ? '' : T('（絆の相手がいないため仮の相手）', ' (no bond partner; a stand-in)')}`);
      [s.A[0], s.c].forEach((q, i) => BFX.charge(q[0], q[1], i ? u.attr : p.attr, 36)); SFX.ultCut(u.attr, false, true); BFX.vignette('60,20,40', 0.75, 2.6); cut([ch, pc], nm, BFX.PAL[u.attr][0]); await wait(1500);
      SFX.cast(u.attr, true); SFX.ultSig && SFX.ultSig(id, u.attr, true, 1400); const r = s.row; BFX.burstRing(r.left + r.width / 2, r.top + r.height * 0.55, u.attr, 240);
      setTimeout(() => BFX.burstRing(r.left + r.width / 2, r.top + r.height * 0.55, p.attr, 280), 260); s.T.forEach((q, i) => { BFX.meteor(q[0] - 12, q[1], u.attr, i * 0.12); BFX.meteor(q[0] + 12, q[1], p.attr, i * 0.12 + 0.22); });
      await wait(900); FX.flash(0.7, '255,225,235'); FX.shake(18); SFX.ultBoom(u.attr); }
    void J0;
  }

  // ---------------- compare slots and picks ----------------
  let slot = 0, scene = '';
  const SL = [{}, {}, {}];
  let PICK = (() => { try { return JSON.parse(localStorage.getItem('eg_lab_pick') || '[]'); } catch (e) { return []; } })();
  const savePick = () => { try { localStorage.setItem('eg_lab_pick', JSON.stringify(PICK)); } catch (e) {} };
  let fillMode = false;
  // an item: { k:'fx'|'clip'|'old'|'fn'|'sp', id, label, sub }
  function isSnd(it) { return it.k === 'clip' || it.k === 'old' || it.k === 'fn'; }
  function put(it) { const s = SL[slot]; if (isSnd(it)) s.snd = it; else s.fx = it; toast(`${'ABC'[slot]} ← ${it.label}`); if (tab === 'cmp') render(); }
  async function playItem(it, withSnd = true) {
    if (it.k === 'clip') { const m = MAN.find(x => x.id === it.id); if (m) { now(`${m.id} ${m.name}`); playBuf(await clipBuf(m.file)); } }
    else if (it.k === 'old') { const G = oldGroups()[it.id]; if (G) { const [p, k] = G[(it.n = ((it.n || 0) + 1) % G.length)]; now(`${it.id} (${k})`); playBuf(await oldBuf(p, k)); } }
    else if (it.k === 'fn') { const f = FN.find(x => x.id === it.id); if (f) { now(f.id); try { f.run(); } catch (e) {} } }
    else if (it.k === 'fx') { const f = FXL.find(x => x.id === it.id); if (f && f.run) { now(L(f) + (f.note ? ' — ' + (typeof f.note === 'string' ? f.note : L(f.note)) : '')); f.run(S(), C(), withSnd); } }
    else if (it.k === 'sp') { const [id, what, i] = it.id.split('|'); spiritAct(id, what, +i || 0); }
  }
  async function playSlot(i) { const s = SL[i]; if (s.fx) playItem(s.fx, !s.snd); if (s.snd) { if (s.fx) await wait(+($('#ofs') ? $('#ofs').value : 0)); playItem(s.snd); } }
  function adopt(it, sc) { PICK.push({ scene: sc || scene || T('（場面名なし）', '(no scene)'), k: it.k, id: it.id, label: it.label, at: new Date().toISOString().slice(0, 16).replace('T', ' ') }); savePick(); toast(T('採用に記録しました', 'Saved as a pick')); }
  function toast(s) { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 1300); }

  // ---------------- the game's sound functions ----------------
  const FN = [];
  const fn = (id, ja, en, run) => FN.push({ id, ja, en, run });
  function buildFn() {
    fn('tap', 'タップ', 'Tap', () => SFX.tap()); fn('select', '選択', 'Select', () => SFX.select(0)); fn('page', 'ページ', 'Page', () => SFX.page()); fn('open', '開く', 'Open', () => SFX.open()); fn('close', '閉じる', 'Close', () => SFX.close());
    fn('reveal', '登場', 'Reveal', () => SFX.reveal()); fn('stamp', 'スタンプ', 'Stamp', () => SFX.stamp()); fn('coin', 'コイン', 'Coin', () => SFX.coin()); fn('tick', 'カウント', 'Tick', () => SFX.tick(3)); fn('heart', 'ハート', 'Heart', () => SFX.heart(1));
    fn('rank', '評価', 'Rank', () => SFX.rank('S')); fn('fanfare', '召喚ファンファーレ', 'Summon fanfare', () => SFX.fanfare('LEGEND')); fn('riser', '高まり', 'Riser', () => SFX.riser(2)); fn('slowmo', 'スロー', 'Slow-mo', () => SFX.slowmo());
    fn('swing', '空振り（武器別）', 'Swing (by weapon)', () => SFX.swing(0, demoId())); fn('hit', '命中', 'Hit', () => SFX.hit(false)); fn('hit_big', '命中（強）', 'Hit (big)', () => SFX.hit(true)); fn('impact', '衝撃（診断結果の演出）', 'Impact (diagnosis reveal)', () => SFX.impact()); fn('awake', '覚醒スキルの衝撃', 'Awakened skill surge', () => SFX.awake());
    fn('whoosh', '風切り', 'Whoosh', () => SFX.whoosh());
    ELS.concat(['thunder', 'freeze']).forEach(e => { fn('cast_' + e, `詠唱・${(EL_L[e] || [e === 'thunder' ? '雷' : '氷'])[0]}`, `Cast · ${e}`, () => SFX.cast(e, false)); fn('elHit_' + e, `属性命中・${(EL_L[e] || [e === 'thunder' ? '雷' : '氷'])[0]}`, `Element hit · ${e}`, () => SFX.elHit(e, true, false)); });
    fn('heal', '回復', 'Heal', () => SFX.heal()); fn('buff', '強化', 'Buff', () => SFX.buff()); fn('shield', '盾', 'Shield', () => SFX.shield()); fn('debuff', '弱体', 'Debuff', () => SFX.debuff()); fn('stun', '気絶', 'Stun', () => SFX.stun());
    fn('sleep', '眠り', 'Sleep', () => SFX.sleep()); fn('curse', '呪い', 'Curse', () => SFX.curse()); fn('evade', '回避', 'Evade', () => SFX.evade()); fn('ko', '撃破', 'KO', () => SFX.ko(true)); fn('brk', 'BREAK', 'BREAK', () => SFX.brk());
    fn('combo', 'コンボ', 'Combo', () => SFX.combo(3)); fn('chain', 'チェイン', 'Chain', () => SFX.chain(3)); fn('react', '属性反応', 'Reaction', () => SFX.react(1)); fn('gaugeFull', 'ゲージ満タン', 'Gauge full', () => SFX.gaugeFull());
    fn('ultCut', '奥義カットイン', 'Ultimate cut-in', () => SFX.ultCut('light')); fn('ultBoom', '奥義の爆発', 'Ultimate blast', () => SFX.ultBoom('fire')); fn('finish', 'とどめ', 'Finisher', () => SFX.finish(true)); fn('defeat', '敗北', 'Defeat', () => SFX.defeat());
    fn('battleStart', '戦闘開始', 'Battle start', () => SFX.battleStart(false)); fn('battleBoss', 'ボス戦開始', 'Boss battle start', () => SFX.battleStart(true));
    ['link', 'burst', 'boss'].forEach(e => fn('nb_' + e, `新画面の音・${{ link: '鎖の連結', burst: 'EGO BURST', boss: 'ボス登場' }[e]}`, `New screen · ${e}`, () => SFX.nbCue && SFX.nbCue(e, 2)));
  }

  // ---------------- screens ----------------
  const TABS = [['fx', 'エフェクト', 'Effects'], ['snd', '効果音', 'Sounds'], ['sp', '英霊', 'Spirits'], ['cmp', '比較・採用', 'Compare'], ['src', '出典', 'Sources']];
  let fxCat = 'el', sndSrc = 'new', sndCat = 'all', q = '', withSnd = true, spId = '001', famF = '';
  const SND_CAT = { all: ['すべて', 'All'], phys: ['物理', 'Physical'], magic: ['魔法', 'Magic'], support: ['支援', 'Support'], foe: ['敵・魔物', 'Monsters'], summon: ['召喚・報酬', 'Summon'], big: ['必殺', 'Big'], chain: ['鎖・EGO', 'Chain'], ui: ['UI', 'UI'], amb: ['環境', 'Ambience'] };
  function tabs() { $('#tabs').innerHTML = TABS.map(([k, ja, en]) => `<button data-t="${k}" class="${tab === k ? 'on' : ''}">${J() ? ja : en}</button>`).join('');
    $$('#tabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; tabs(); render(); scrollTo(0, 0); }); $('#lng').textContent = J() ? 'EN' : '日本語'; }
  const slotPick = () => `<span class="tools"><label>${T('入れる先', 'Slot')}</label>${[0, 1, 2].map(i => `<button class="mini sl ${slot === i ? 'on' : ''}" data-s="${i}">${'ABC'[i]}</button>`).join('')}</span>`;
  function bindSlot() { $$('.mini.sl').forEach(b => b.onclick = () => { slot = +b.dataset.s; $$('.mini.sl').forEach(x => x.classList.toggle('on', +x.dataset.s === slot)); }); }
  function colourSel() { return `<select id="col">${ELS.map(e => `<option value="el:${e}" ${colour === 'el:' + e ? 'selected' : ''}>${T('属性', 'Element')}・${EL_L[e][J() ? 0 : 1]}</option>`).join('')}
    ${Object.keys(SKTH.THEME).map(k => `<option value="th:${k}" ${colour === 'th:' + k ? 'selected' : ''}>${T('テーマ', 'Theme')}・${(TH_L[k] || [k, k])[J() ? 0 : 1]}</option>`).join('')}</select>`; }

  function render() { const m = $('#main');
    if (tab === 'fx') {
      const cnt = c => FXL.filter(f => f.cat === c && !f.todo).length, td = c => FXL.filter(f => f.cat === c && f.todo).length;
      m.innerHTML = `<div class="chips">${Object.keys(CAT).map(c => `<button data-c="${c}" class="${fxCat === c ? 'on' : ''}">${CAT[c][J() ? 0 : 1]}<small>${cnt(c)}${td(c) ? '+' + td(c) : ''}</small></button>`).join('')}</div>
        <div class="tools">${colourSel()}<label><input type="checkbox" id="ws" ${withSnd ? 'checked' : ''}>${T('音も', 'Sound')}</label></div>
        <div class="tools"><label><input type="checkbox" id="fm" ${fillMode ? 'checked' : ''}>${T('タップで比較に入れる', 'Tap also fills a slot')}</label>${slotPick()}</div>
        <p class="note">${T('点線は「まだ無い演出」です（P2以降で作ります）。表示は今のゲームと同じ仕組みです。', 'Dashed = not made yet (from P2). Everything else runs on the game\'s own engine.')}</p>
        <div class="grid">${FXL.filter(f => f.cat === fxCat).map(f => `<button class="it ${f.todo ? 'todo' : ''}" data-id="${f.id}" ${f.todo ? 'disabled' : ''}><b>${esc(L(f))}</b><small>${f.todo ? T('未作成', 'to make') : esc(typeof f.note === 'string' ? f.note : L(f.note || {}))}</small></button>`).join('')}</div>`;
      $$('.chips button').forEach(b => b.onclick = () => { fxCat = b.dataset.c; render(); });
      $('#col').onchange = e => { colour = e.target.value; }; $('#ws').onchange = e => { withSnd = e.target.checked; }; $('#fm').onchange = e => { fillMode = e.target.checked; }; bindSlot();
      $$('.grid .it').forEach(b => b.onclick = () => { const f = FXL.find(x => x.id === b.dataset.id); if (!f || !f.run) return; const it = { k: 'fx', id: f.id, label: L(f) + (f.fixed ? '' : ` [${$('#col').selectedOptions[0].textContent}]`) };
        $$('.it.play').forEach(x => x.classList.remove('play')); b.classList.add('play'); playItem(it, withSnd); if (fillMode) put(it); });
      return; }
    if (tab === 'snd') {
      const G = oldGroups(), gk = Object.keys(G).sort();
      const counts = c => c === 'all' ? MAN.length : MAN.filter(x => x.cat === c).length;
      let rows = '';
      if (sndSrc === 'new') { const l = MAN.filter(x => (sndCat === 'all' || x.cat === sndCat) && (!q || (x.id + ' ' + x.name + ' ' + x.tags.join(' ') + ' ' + x.pack).toLowerCase().includes(q)));
        rows = l.map(x => `<div class="row" data-k="clip" data-id="${x.id}"><button class="pl"><b>▶ ${esc(x.name)}</b><small>${x.id} · ${x.dur}s · ${esc(x.tags.join(', ') || '-')} · ${esc(x.pack)}</small></button><button class="mini add">＋${'ABC'[slot]}</button><button class="mini star">★</button></div>`).join('') || `<p class="note">${T('該当なし', 'No match')}</p>`; }
      else if (sndSrc === 'old') rows = gk.length ? gk.filter(g => !q || g.toLowerCase().includes(q)).map(g => `<div class="row" data-k="old" data-id="${esc(g)}"><button class="pl"><b>▶ ${esc(g)}</b><small>${G[g].length}${T('種（押すたびに次）', ' takes (next on each tap)')} · ${esc([...new Set(G[g].map(x => x[0].replace('_DATA', '').toLowerCase()))].join(', '))}</small></button><button class="mini add">＋${'ABC'[slot]}</button><button class="mini star">★</button></div>`).join('')
        : `<p class="note">${T('ゲームの録音素材を読み込み中です（開始から10秒ほど）…', 'Loading the game\'s recorded sounds (about 10 s after start)…')}</p>`;
      else rows = FN.filter(f => !q || (f.id + L(f)).toLowerCase().includes(q)).map(f => `<div class="row" data-k="fn" data-id="${f.id}"><button class="pl"><b>▶ ${esc(L(f))}</b><small>SFX.${esc(f.id)}</small></button><button class="mini add">＋${'ABC'[slot]}</button><button class="mini star">★</button></div>`).join('');
      m.innerHTML = `<div class="chips">${[['new', T('新しいCC0素材', 'New CC0 clips'), MAN.length], ['old', T('今のゲームの録音', 'Game recordings'), gk.length], ['fn', T('今のゲームの効果音', 'Game sound calls'), FN.length]].map(([k, l, n]) => `<button data-s="${k}" class="${sndSrc === k ? 'on' : ''}">${l}<small>${n}</small></button>`).join('')}</div>
        ${sndSrc === 'new' ? `<div class="chips">${Object.keys(SND_CAT).map(c => `<button data-c="${c}" class="${sndCat === c ? 'on' : ''}">${SND_CAT[c][J() ? 0 : 1]}<small>${counts(c)}</small></button>`).join('')}</div>` : ''}
        <div class="tools"><input type="search" id="q" placeholder="${T('検索（名前・タグ・素材集）', 'Search (name, tag, pack)')}" value="${esc(q)}">${slotPick()}</div>
        <canvas class="wave" id="wave"></canvas>
        <p class="note">${sndSrc === 'fn' ? T('ゲーム内と同じ鳴り方です（音量・速度のつまみは効きません）。', 'Plays exactly as in the game (volume/speed sliders do not apply).') : T('音量・速度は上のつまみで変えられます。★で採用に記録。', 'Use the sliders above for volume/speed. ★ saves a pick.')}</p>
        <div class="list">${rows}</div>`;
      $$('.chips button[data-s]').forEach(b => b.onclick = () => { sndSrc = b.dataset.s; render(); });
      $$('.chips button[data-c]').forEach(b => b.onclick = () => { sndCat = b.dataset.c; render(); });
      $('#q').oninput = e => { q = e.target.value.trim().toLowerCase(); clearTimeout(render.t); render.t = setTimeout(() => { const p = e.target.selectionStart; render(); const n = $('#q'); n.focus(); try { n.setSelectionRange(p, p); } catch (er) {} }, 350); };
      bindSlot(); $$('.mini.sl').forEach(b => b.addEventListener('click', () => $$('.row .add').forEach(a => a.textContent = '＋' + 'ABC'[slot])));
      const itOf = r => ({ k: r.dataset.k, id: r.dataset.id, label: r.querySelector('b').textContent.replace(/^▶ /, '') + (r.dataset.k === 'clip' ? ` (${r.dataset.id})` : '') });
      $$('.list .row').forEach(r => { r.querySelector('.pl').onclick = () => { $$('.row.play').forEach(x => x.classList.remove('play')); r.classList.add('play'); playItem(itOf(r)); };
        r.querySelector('.add').onclick = () => put(itOf(r)); r.querySelector('.star').onclick = () => adopt(itOf(r)); });
      drawWave(); return; }
    if (tab === 'sp') {
      const ch = chOf(spId), u = unitOf(spId), st = STY.spirits[spId] || {}, L1 = links()[spId] || [];
      const order = CHARS.slice().sort((a, b) => a.id.localeCompare(b.id));
      const act = (w, i, ja, en, sub) => `<button class="big" data-w="${w}" data-i="${i || 0}">${ja && J() ? ja : en}${sub ? `<small>${esc(sub)}</small>` : ''}</button>`;
      const fams = Object.keys(STY.families).map(f => [f, order.filter(c => (STY.spirits[c.id] || {}).fam === f).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
      m.innerHTML = `<div class="tools"><select id="spsel">${order.map(c => `<option value="${c.id}" ${c.id === spId ? 'selected' : ''}>${c.id} ${esc(L(c.name))}（${c.rarity}）</option>`).join('')}</select><button class="mini" id="sprnd">🎲</button></div>
        <div class="sp-head"><img src="${esc(ch.thumb || ch.art)}" alt=""><div class="tx"><b>${esc(L(ch.name))}</b><small>${esc(L(ch.title))} · ${ch.rarity} · ${EL_L[u.attr] ? EL_L[u.attr][J() ? 0 : 1] : u.attr}</small>
          <span class="tag">${T('武器', 'Weapon')}：${esc(st.wp || '-')}</span><span class="tag">${T('動きの型', 'Family')}：${esc(famL(st.fam))}</span><span class="tag g">${T('今の通常攻撃の音', 'Attack sound now')}：${WPN_L[wpnNow(ch)][J() ? 0 : 1]}</span></div></div>
        <div class="tools"><label><input type="checkbox" id="fm" ${fillMode ? 'checked' : ''}>${T('タップで比較に入れる', 'Tap also fills a slot')}</label>${slotPick()}</div>
        <div class="pair">${act('atk', 0, '通常攻撃（今）', 'Normal attack (now)', T('全員共通の斬撃＋属性色', 'shared slash + element colour'))}${act('atkNew', 0, '通常攻撃（新案の音）', 'Normal attack (new sound)', T('動きの型に合わせたCC0の音（見た目は今のまま）', 'CC0 sound by family (visual unchanged)'))}</div>
        ${u.sk.map((sk, i) => act('sk', i, `スキル${i + 1}：${sk.s.n.ja}`, `Skill ${i + 1}: ${sk.s.n.en}`, `${sk.k} · ${T('テーマ', 'theme')} ${SKTH.list(sk.s.n.ja, u).map(k => (TH_L[k] || [k, k])[J() ? 0 : 1]).join('＋')}`)).join('')}
        ${act('ult', 0, `奥義：${u.ul.n.ja}`, `Ultimate: ${u.ul.n.en}`, T('カットイン＋英霊ごとの演出', 'cut-in + personal choreography'))}
        ${u.ul2 ? act('ult2', 0, `真奥義：${u.ul2.n.ja}`, `True Ultimate: ${u.ul2.n.en}`) : ''}
        ${act('bond', 0, '絆奥義', 'Bond Arte', L1.length ? `${T('相手', 'with')}：${L1.map(x => L(chOf(x).name)).join(' / ')}` : T('絆の相手なし（仮の相手で試演）', 'no bond partner (a stand-in)'))}
        <h2>${T('116体の武器と動きの型（案）', 'Weapons and attack families of all 116 (draft)')}</h2>
        <p class="note">${T('イラストと設定から決めた案です。違うと思うものは、番号と直したい内容を教えてください。行を押すとその英霊を選びます。', 'Drafted from each illustration and story. Tell me the number and the fix for anything that looks wrong. Tap a row to select.')}</p>
        <div class="chips"><button data-f="" class="${famF ? '' : 'on'}">${T('すべて', 'All')}<small>116</small></button>${fams.map(([f, n]) => `<button data-f="${f}" class="${famF === f ? 'on' : ''}">${esc(famL(f))}<small>${n}</small></button>`).join('')}</div>
        <table class="wt">${order.filter(c => !famF || (STY.spirits[c.id] || {}).fam === famF).map(c => { const s2 = STY.spirits[c.id] || {}; return `<tr data-id="${c.id}"><td>${c.id}</td><td><b>${esc(L(c.name))}</b><br><small>${esc(s2.wp || '-')}</small></td><td>${esc(famL(s2.fam))}</td></tr>`; }).join('')}</table>`;
      $('#spsel').onchange = e => { spId = e.target.value; demoPick = spId; setMe(chOf(spId)); render(); };
      $('#sprnd').onclick = () => { spId = rnd(CHARS).id; demoPick = spId; setMe(chOf(spId)); render(); };
      $('#fm').onchange = e => { fillMode = e.target.checked; }; bindSlot();
      $$('.big').forEach(b => b.onclick = () => { const it = { k: 'sp', id: `${spId}|${b.dataset.w}|${b.dataset.i}`, label: `${L(ch.name)}・${b.childNodes[0].textContent}` }; playItem(it); if (fillMode) put(it); });
      $$('.chips button[data-f]').forEach(b => b.onclick = () => { famF = b.dataset.f; render(); });
      $$('table.wt tr').forEach(r => r.onclick = () => { spId = r.dataset.id; demoPick = spId; setMe(chOf(spId)); render(); scrollTo(0, 0); });
      return; }
    if (tab === 'cmp') {
      const sl = i => { const s = SL[i], em = !s.fx && !s.snd; return `<div class="slot ${em ? 'empty' : ''}"><i>${'ABC'[i]}</i><div class="tx">${em ? `<small>${T('空き：各タブの「＋」や「タップで比較に入れる」で入れます', 'Empty: fill it from the other tabs')}</small>` : `${s.fx ? `<b>🎆 ${esc(s.fx.label)}</b>` : ''}${s.snd ? `<b>🔊 ${esc(s.snd.label)}</b>` : ''}`}</div>
        <button class="mini pl" data-i="${i}" ${em ? 'disabled' : ''}>▶</button><button class="mini ad" data-i="${i}" ${em ? 'disabled' : ''}>${T('採用', 'Pick')}</button><button class="mini cl" data-i="${i}">✕</button></div>`; };
      const txt = PICK.map((p, i) => `${i + 1}. [${p.scene}] ${p.label} — ${p.k}:${p.id}`).join('\n');
      m.innerHTML = `<h2>${T('A/B/C 比較', 'A/B/C compare')}</h2>
        <div class="tools"><input type="search" id="scene" list="scenes" placeholder="${T('場面の名前（例：通常攻撃・斬撃）', 'Scene (e.g. normal attack · slash)')}" value="${esc(scene)}"></div>
        <datalist id="scenes">${['通常攻撃・斬撃', '通常攻撃・銃', '通常攻撃・弓', '通常攻撃・打撃', '通常攻撃・魔法', '命中・弱', '命中・強', 'スキル詠唱', '回復', '強化', '弱体', '奥義カットイン', '奥義の爆発', '絆奥義', '鎖の連結', 'EGO BURST', 'BREAK', 'ボス登場', '勝利', '敗北', 'レベルアップ', '召喚', 'ボタン'].map(s => `<option value="${s}">`).join('')}</datalist>
        ${[0, 1, 2].map(sl).join('')}
        <div class="tools"><button class="mini" id="abc">${T('A→B→C を続けて再生', 'Play A→B→C')}</button><label>${T('音のずらし', 'Sound delay')}<input type="range" id="ofs" min="0" max="600" step="20" value="${playSlot.o || 0}"><em id="ofsv">${playSlot.o || 0}ms</em></label></div>
        <p class="note">${T('1つの枠に「エフェクト」と「効果音」を1つずつ入れると、組み合わせて再生します（エフェクトの音は止めて、選んだ音を鳴らします）。', 'A slot can hold one effect and one sound; they play together (the effect\'s own sound is muted).')}</p>
        <h2>${T('採用リスト', 'Picks')}（${PICK.length}）</h2>
        <p class="note">${T('この端末だけに保存されます。「コピー」してチャットに貼ってください。', 'Stored on this phone only. Copy and paste it into the chat.')}</p>
        <textarea class="out" id="out" readonly>${esc(txt || T('（まだありません）', '(none yet)'))}</textarea>
        <div class="tools"><button class="mini" id="cp">${T('コピー', 'Copy')}</button><button class="mini" id="undo">${T('最後の1件を消す', 'Remove last')}</button><button class="mini" id="clr">${T('全部消す', 'Clear all')}</button></div>`;
      $('#scene').oninput = e => { scene = e.target.value; };
      $('#ofs').oninput = e => { playSlot.o = +e.target.value; $('#ofsv').textContent = e.target.value + 'ms'; };
      $$('.slot .pl').forEach(b => b.onclick = () => playSlot(+b.dataset.i));
      $$('.slot .ad').forEach(b => b.onclick = () => { const s = SL[+b.dataset.i]; const it = s.fx && s.snd ? { k: 'combo', id: `${s.fx.k}:${s.fx.id}+${s.snd.k}:${s.snd.id}`, label: `${s.fx.label} ＋ ${s.snd.label}` } : (s.fx || s.snd); adopt(it); render(); });
      $$('.slot .cl').forEach(b => b.onclick = () => { SL[+b.dataset.i] = {}; render(); });
      $('#abc').onclick = async () => { for (let i = 0; i < 3; i++) { if (!SL[i].fx && !SL[i].snd) continue; toast('ABC'[i]); playSlot(i); await wait(SL[i].fx && SL[i].fx.k === 'sp' ? 4200 : 1600); } };
      $('#cp').onclick = async () => { const v = $('#out').value; try { await navigator.clipboard.writeText(v); toast(T('コピーしました', 'Copied')); } catch (e) { const o = $('#out'); o.removeAttribute('readonly'); o.select(); document.execCommand('copy'); o.setAttribute('readonly', ''); toast(T('コピーしました', 'Copied')); } };
      $('#undo').onclick = () => { PICK.pop(); savePick(); render(); };
      $('#clr').onclick = () => { if (!PICK.length || !confirm(T('採用リストを全部消しますか？', 'Clear all picks?'))) return; PICK = []; savePick(); render(); };
      return; }
    if (tab === 'src') {
      const by = {}; MAN.forEach(x => { (by[x.pack] = by[x.pack] || { n: 0, x, orig: new Set() }).n++; if (x.orig) by[x.pack].orig.add(x.orig); });
      m.innerHTML = `<h2>${T('新しいCC0の効果音（試聴室だけで使用中）', 'New CC0 sounds (used only in this lab)')}</h2>
        <p class="note">${T('すべて CC0 1.0（著作権放棄・商用利用可・クレジット不要）。配布ページで1つずつ確認しました。', 'All CC0 1.0 (public domain dedication; commercial use OK; no credit needed). Each checked on its download page.')}</p>
        ${Object.keys(by).sort((a, b) => by[b].n - by[a].n).map(k => { const v = by[k]; return `<div class="src"><b>${esc(k)}（${v.n}）</b>${T('作者', 'by')}：${esc(v.x.author)} · ${esc(v.x.license)}<br><a href="${esc(v.x.page)}" target="_blank" rel="noopener">${esc(v.x.page)}</a>${v.orig.size ? `<br><small>${T('元の素材', 'Original sources')}：${esc([...v.orig].join(' / '))}</small>` : ''}</div>`; }).join('')}
        <h2>${T('今のゲームの素材の出典', 'Credits of the game\'s current sounds')}</h2>
        <pre class="cr">${esc(CRED || T('読み込み中…', 'Loading…'))}</pre>
        <h2>${T('エフェクト画像', 'Effect images')}</h2>
        <div class="src"><b>ぴぽや（pipoya.net）</b>${T('連番画像のエフェクト（assets/fx）。無料・商用利用可。', 'Sprite-sheet effects (assets/fx). Free, commercial use OK.')}</div>
        <div class="src"><b>Kenney — Particle Pack</b>CC0 1.0 · ${T('光の質感（assets/fx/k）', 'glow textures (assets/fx/k)')}<br><a href="https://kenney.nl/assets/particle-pack" target="_blank" rel="noopener">https://kenney.nl/assets/particle-pack</a></div>
        <p class="note">${T('それ以外の演出は、ゲームのプログラムで描いています（素材なし）。', 'Everything else is drawn by the game\'s own code (no assets).')}</p>`;
      return; }
  }

  // ---------------- start ----------------
  let fpsN = 0, fpsT = 0;
  function fps(t) { fpsN++; if (t - fpsT > 1000) { $('#fps').textContent = `${Math.round(fpsN * 1000 / (t - fpsT))} fps`; fpsN = 0; fpsT = t; } requestAnimationFrame(fps); }
  function start() { if (ready) return; ready = true; $('#unlock').classList.add('off');
    try { SFX.init(); } catch (e) {}
    try { const A = window.AudioContext || window.webkitAudioContext; AC = new A(); MG = AC.createGain(); MG.gain.value = $('#vol').value / 100; MG.connect(AC.destination);
      const sb = AC.createBuffer(1, 1, 22050), ss = AC.createBufferSource(); ss.buffer = sb; ss.connect(AC.destination); ss.start(0); } catch (e) {}
    // the game's recorded packs arrive in steps (about 1, 6 and 10 s after start)
    let n = 0; const iv = setInterval(() => { if (tab === 'snd' && sndSrc === 'old') render(); if (++n > 14 || PACKS.every(p => window[p])) clearInterval(iv); }, 1000);
  }
  async function boot() {
    try { FX.init($('#fx')); } catch (e) {}
    BFX.init(); try { SPR.load(); } catch (e) {}
    buildFn();
    try { MAN = await (await fetch('lab/sfx/manifest.json')).json(); } catch (e) { MAN = []; }
    try { STY = await (await fetch('lab/spirit_style.json')).json(); } catch (e) {}
    try { CRED = await (await fetch('audio/CREDITS.txt')).text(); } catch (e) {}
    buildFx(); tabs(); render(); requestAnimationFrame(fps);
    $('#unlock button').onclick = start;
    document.addEventListener('pointerdown', () => { if (AC && AC.state !== 'running') AC.resume(); }, true);
    $('#vol').oninput = e => { if (MG) MG.gain.value = e.target.value / 100; };
    $('#spd').oninput = e => { spd = e.target.value / 100; $('#spdv').textContent = spd.toFixed(1) + '×'; };
    $('#lng').onclick = () => { lang = J() ? 'en' : 'ja'; try { localStorage.setItem('eg_lab_lang', lang); } catch (e) {} document.documentElement.lang = lang; tabs(); render(); };
    window.LAB = { S, FXL, FN, playItem, spiritAct, get MAN() { return MAN; }, oldGroups };
  }
  boot();
})();
