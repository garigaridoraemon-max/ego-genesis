'use strict';
// ============================================================================
//  検証版 (beta) — attack recipes for all 116 spirits.
//
//  Each spirit gets:
//   · a family (lab/spirit_style.json: 30 kinds, chosen from the weapon or body part
//     that is actually drawn in its illustration — no weapon is added that is not there)
//   · an accent from its race / element / title (black feathers for a fallen angel,
//     sparks for machines, blood drops, petals, foxfire, souls, scales, star motes …)
//   · small differences from its id (angle, size, pitch), so two spirits of the same
//     family never look or sound exactly the same
//
//  A normal attack is played in up to 9 steps, kept short for tempo:
//   windup (at the caster) → release → projectile / slash → impact → shock → debris → afterglow
//  The game's own element hit (BFX.impact + SFX.elHit) still plays on top, so the rules,
//  numbers and timings of the battle are unchanged.
// ============================================================================
const RCP = (() => {
  let STY = null;
  const R = (a, b) => a + Math.random() * (b - a), PI = Math.PI;
  const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  async function load() { if (STY) return STY; try { STY = await (await fetch('lab/spirit_style.json')).json(); } catch (e) { STY = { spirits: {} }; } return STY; }

  // ---------- accents: race first, then the element's name, then the title ----------
  const ACC = [
    ['feather', /堕天|天使|熾天|座天|鳥人|不死鳥|天使獣/], ['fox', /狐/], ['undead', /不死者|屍|骨|亡|冥|霊|墓/], ['dragon', /竜/],
    ['mech', /機|兵|時計|鋼|歯車|工/], ['blood', /吸血|血/], ['venom', /毒|腐|寄生|沼/], ['ice', /氷|雪|極光/], ['thunder', /雷|嵐|電/],
    ['flower', /花|森|樹|草|蜜|茸|葉|春|薔薇|妖精|エルフ|世界樹/], ['dream', /夢|眠|魅惑|夢魔/], ['void', /虚|無|演算|宇宙異形|異形|深淵/],
    ['star', /星|銀河|月|天空|宙/], ['flame', /焔|炎|獄|陽|焦/], ['holy', /聖|祈|光|天/], ['water', /海|水|潮|雨|涙|人魚/] ];
  function accentOf(ch) { const parts = [ch.race && ch.race.ja, ch.element && ch.element.ja, ch.title && ch.title.ja];
    for (const p of parts) for (const [k, re] of ACC) if (p && re.test(p)) return k; return 'spark'; }
  // the colour used for drawing: the element, or a stronger cue from the accent
  const TONE = { thunder: 'thunder', ice: 'ice', star: 'light', dream: 'soul', mech: 'gold', holy: 'light', void: 'dark', undead: 'dark', blood: 'fire', venom: 'wind', fox: 'water', flower: 'wind', water: 'water', flame: 'fire', dragon: null, feather: null, spark: null };
  const PROF = new Map();
  function profile(u) { const ch = u.ch || u, id = ch.id; if (PROF.has(id)) return PROF.get(id);
    const s = (STY && STY.spirits && STY.spirits[id]) || {}, acc = accentOf(ch), h = hash(id), at = u.attr || 'light';
    const dark = /堕|魔|悪|闇|冥|黒|夜|影/.test((ch.race && ch.race.ja || '') + (ch.title && ch.title.ja || '') + (ch.element && ch.element.ja || ''));
    const p = { id, fam: s.fam || (u.side === 'e' ? 'claw' : 'slash'), wp: s.wp || '', acc, at, el: TONE[acc] || at, dark, h,
      v: k => ((h >>> (k * 3)) % 1000) / 1000, rare: ch.rarity || '' };
    PROF.set(id, p); return p; }

  // ---------- sounds (pool names from beta/fx/pools.json) ----------
  const ELS = { fire: 'fire', water: 'water', wind: 'wind', earth: 'earth', light: 'heal', dark: 'dark', thunder: 'zap', ice: 'ice', soul: 'heal', gold: 'heal' };  // light magic: clear Cure tones (the short 'spell' clips were harsh)
  const elSnd = p => p.acc === 'thunder' ? 'zap' : p.acc === 'ice' ? 'ice' : p.acc === 'flower' && p.at === 'wind' ? 'plant' : ELS[p.at] || 'heal';
  let VK = 1;   // volume scale: skills set it lower, because the game's own spell sound plays at the same time
  const S = (n, v, o) => { try { SND2.play(n, v * VK, o); } catch (e) {} };
  const soft = (k, fn) => { const o = VK; VK = k; try { fn(); } finally { VK = o; } };
  const FAM_POOLS = { slash: ['swish', 'blade'], heavy: ['swish', 'heavy', 'clash'], iai: ['draw', 'sheathe', 'blade'], dual: ['swish', 'blade'], thrust: ['swish', 'tap'],
    lance: ['swish', 'heavy'], arrow: ['bow', 'tap'], shot: ['shoot', 'gun', 'tap'], cannon: ['gun', 'blast', 'boom'], cast: ['charge', 'heal'], chain: ['chain', 'lock'],
    claw: ['swish', 'blade'], bite: ['punch', 'crack'], fist: ['punch', 'heavy'], body: ['heavy', 'swish'], horn: ['heavy', 'stone'], breath: ['wind'], beam: ['laser', 'zap'],
    bell: ['heal'], song: ['heal'], dance: ['swish'], ghost: ['dark', 'gravity'], erase: ['gravity'], mirror: ['glass', 'heal'], swarm: ['tap', 'swish'],
    thread: ['scrape', 'swish'], throw: ['swish', 'tap', 'glass'], time: ['lock'], whip: ['swish', 'crack'], wing: ['swish', 'wind'] };
  const ACC_POOLS = { mech: ['clash'], blood: [], ice: ['ice'], thunder: ['zap'] };
  function poolsFor(units) { const set = new Set(['tap', 'chain', 'lock', 'glass', 'crack', 'boom', 'charge']);
    units.forEach(u => { const p = profile(u); (FAM_POOLS[p.fam] || []).forEach(n => set.add(n)); (ACC_POOLS[p.acc] || []).forEach(n => set.add(n)); set.add(elSnd(p)); }); return [...set]; }
  const IMGS = { slash: ['slashes'], dual: ['slashes'], heavy: ['slashes'], iai: ['slashes'], claw: ['slashes'], cannon: ['explosion'], whip: ['slashes'] };
  function imgsFor(units) { const s = new Set(); units.forEach(u => (IMGS[profile(u).fam] || []).forEach(k => s.add(k))); return [...s]; }

  // ---------- accent particles (at each hit; smaller on skills) ----------
  function accent(p, x, y, k = 1) { const F = P2FX, at = p.at;
    switch (p.acc) {
      case 'feather': F.burst(x, y - 10, at, { n: 5 * k, t: 'feather', c: p.dark ? '45,35,60' : '250,246,255', add: false, speed: 140, ay: 70, drag: 2, life: 1.3, s: 6, wob: [3, 40] }); break;
      case 'fox': F.burst(x, y, 'water', { n: 6 * k, c: '130,200,255', speed: 70, ay: -60, drag: 1.2, life: 1.1, s: 4, wob: [4, 30] }); break;
      case 'undead': F.burst(x, y, 'dark', { n: 5 * k, t: 'mist', c: '150,120,200', speed: 50, ay: -70, drag: 1, life: 1.2, s: 10 }); F.burst(x, y, 'dark', { n: 4 * k, c: '200,230,255', speed: 60, ay: -90, life: 1, s: 2.5 }); break;
      case 'dragon': F.burst(x, y, at, { n: 7 * k, t: 'shard', speed: 320, ay: 300, life: 0.8, s: 5, add: false, ci: 2 }); break;
      case 'mech': F.burst(x, y, 'gold', { n: 9 * k, t: 'streak', speed: 520, ay: 700, drag: 2, life: 0.45, s: 2.2, k: 0.04 }); break;
      case 'blood': F.burst(x, y, 'fire', { n: 7 * k, t: 'drop', c: '150,10,30', add: false, speed: 260, ay: 650, drag: 1.5, life: 0.7, s: 3 }); break;
      case 'venom': F.burst(x, y, 'wind', { n: 5 * k, t: 'drop', c: '120,190,70', add: false, speed: 200, ay: 500, life: 0.7, s: 3 }); F.burst(x, y, 'dark', { n: 3 * k, t: 'mist', c: '120,60,150', speed: 40, life: 1, s: 10 }); break;
      case 'ice': F.burst(x, y, 'ice', { n: 6 * k, t: 'shard', speed: 300, ay: 400, life: 0.6, s: 5 }); F.burst(x, y, 'ice', { n: 4 * k, t: 'flake', speed: 80, ay: 40, life: 1, s: 4 }); break;
      case 'thunder': F.burst(x, y, 'thunder', { n: 8 * k, t: 'streak', speed: 600, drag: 4, life: 0.25, s: 2, k: 0.05 }); break;
      case 'flower': F.burst(x, y, 'wind', { n: 6 * k, t: 'feather', c: p.v(2) > 0.5 ? '255,180,210' : '170,230,150', add: false, speed: 150, ay: 60, drag: 2, life: 1.2, s: 4, wob: [4, 50] }); break;
      case 'dream': F.burst(x, y, 'soul', { n: 5 * k, t: 'mist', c: '255,170,225', speed: 60, ay: -20, life: 1.1, s: 12 }); break;
      case 'void': F.burst(x, y, 'dark', { n: 5 * k, t: 'mist', c: '30,15,50', add: false, speed: 40, life: 0.9, s: 12 }); F.ring(x, y, 'dark', { r: 46, dur: 0.4, w: 3 }); break;
      case 'star': F.burst(x, y, 'light', { n: 6 * k, t: 'core', speed: 90, ay: -10, drag: 1.5, life: 1, s: 2.2 }); break;
      case 'flame': F.burst(x, y, 'fire', { n: 8 * k, speed: 120, ay: -140, drag: 1.4, life: 0.9, s: 2.4 }); break;
      case 'holy': F.burst(x, y, 'light', { n: 6 * k, t: 'core', speed: 60, ay: -120, life: 0.9, s: 2 }); break;
      case 'water': F.burst(x, y, 'water', { n: 7 * k, t: 'drop', speed: 220, ay: 600, life: 0.6, s: 3 }); break;
      default: F.burst(x, y, at, { n: 7 * k, t: 'streak', speed: 420, drag: 3, life: 0.35, s: 2, k: 0.04 });
    }
  }

  // ---------- the 30 families ----------
  // pre(p, s, t): windup + release at the caster (s) toward the target (t). Returns nothing; the game waits its usual 200 ms.
  // hit(p, x, y, k, strong, s): projectile end / slash / impact / debris at the target. k = which target of this attack (0, 1, 2).
  const ang = (s, t) => Math.atan2(t[1] - s[1], t[0] - s[0]);
  const slashImg = (p, x, y, size, rot, k) => P2FX.play('slashes', x, y, { still: (p.h + k * 7) % 38, size, dur: 0.3, rot, flip: (p.h + k) % 2 === 1, tint: P2FX.col(p.el)[3] });
  const FAM = {
    slash: { pre: (p, s) => { S('swish', 0.5, { rate: 0.95 + p.v(1) * 0.15 }); P2FX.glowAt(s[0] + 14, s[1] - 18, p.el, { s: 10 }); },
      hit: (p, x, y, k) => { const a = -2.3 + p.v(1) * 0.8 + k * 0.5; P2FX.arc(x, y, 50 + p.v(2) * 14, a, a + 2.5, p.el, { w: 13, tilt: 0.75 }); if (!k) slashImg(p, x, y, 200, a + 1, k); S('blade', 0.42); } },
    heavy: { pre: (p, s) => { S('swish', 0.55, { rate: 0.7 }); P2FX.glowAt(s[0], s[1] - 30, p.el, { s: 16, dur: 0.3 }); },
      hit: (p, x, y, k) => { P2FX.arc(x, y - 10, 66, -2.7, 0.5, p.el, { w: 22, dur: 0.34 }); if (!k) slashImg(p, x, y, 220, 0.9, k); P2FX.ring(x, y + 26, p.at, { r: 90, tilt: 0.3, w: 5 });
        P2FX.burst(x, y + 20, 'earth', { n: 10, t: 'rock', c: '120,100,90', add: false, dir: -PI / 2, spread: 1.1, speed: 380, ay: 900, life: 0.8, s: 4 }); S('heavy', 0.5); S('clash', 0.25, { rate: 0.8, t: 0.02 }); if (!k) FX.shake(5); } },
    iai: { pre: (p, s) => { S('draw', 0.55); P2FX.glowAt(s[0] - 10, s[1] - 10, 'light', { s: 12, dur: 0.25 }); },
      hit: (p, x, y, k) => { P2FX.line(x - 110, y - 8 + k * 6, x + 110, y + 8 - k * 6, p.el, { w: 2.5, dur: 0.22, head: 6, len: 2 }); P2FX.glowAt(x, y, 'light', { s: 22, dur: 0.12, core: 1 });
        setTimeout(() => { P2FX.arc(x, y, 50, -0.3, 0.3, p.el, { w: 5, dur: 0.2 }); accent(p, x, y, 0.6); }, 120); S('blade', 0.45); if (!k) S('sheathe', 0.4, { t: 0.32 }); } },
    dual: { pre: p => { S('swish', 0.45, { rate: 1.15 }); S('swish', 0.4, { rate: 1.25, t: 0.08 }); },
      hit: (p, x, y, k) => { P2FX.arc(x, y, 44, -2.4, -0.2, p.el, { w: 10, dur: 0.24 }); P2FX.arc(x, y, 44, -0.8, 1.4, p.el, { w: 10, dur: 0.24, delay: 0.07 }); S('blade', 0.38); S('blade', 0.32, { t: 0.08, rate: 1.1 }); } },
    thrust: { pre: (p, s, t) => { S('swish', 0.45, { rate: 1.35 }); },
      hit: (p, x, y, k, st, s) => { const a = ang(s, [x, y]); for (let i = 0; i < 3; i++) { const ox = (i - 1) * 9, oy = (i - 1) * 6; P2FX.line(x - Math.cos(a) * 70 + ox, y - Math.sin(a) * 70 + oy, x + ox, y + oy, p.el, { w: 3, dur: 0.16, delay: i * 0.07, head: 5 }); S('tap', 0.35, { t: i * 0.07, rate: 1.1 + i * 0.05 }); } } },
    lance: { pre: (p, s, t) => { S('swish', 0.5, { rate: 0.8 }); P2FX.line(s[0], s[1], t[0], t[1], p.el, { w: 7, dur: 0.24, head: 4, len: 0.8, glow: 2.5 }); },
      hit: (p, x, y) => { P2FX.ring(x, y, p.el, { r: 70, w: 5, fill: 1 }); P2FX.glowAt(x, y, p.el, { s: 26, dur: 0.18, core: 1 }); S('heavy', 0.45, { rate: 1.05 }); } },
    arrow: { pre: (p, s, t) => { S('bow', 0.5); P2FX.line(s[0], s[1] - 10, t[0], t[1], p.el, { w: 2, dur: 0.2, head: 5, len: 0.6, glow: 4 }); },
      hit: (p, x, y) => { P2FX.burst(x, y, p.el, { n: 6, t: 'streak', speed: 280, life: 0.3, s: 1.8 }); S('tap', 0.4); } },
    shot: { pre: (p, s, t) => { const a = ang(s, t), mx = s[0] + Math.cos(a) * 26, my = s[1] + Math.sin(a) * 26; P2FX.glowAt(mx, my, 'gold', { s: 20, dur: 0.09, core: 1 }); P2FX.line(mx, my, t[0], t[1], 'gold', { w: 1.6, dur: 0.14, head: 8, len: 1.5 });
        P2FX.burst(s[0] + 10, s[1] - 4, 'gold', { n: 2, t: 'shard', c: '230,180,90', add: false, dir: -PI / 2 - 0.6, spread: 0.3, speed: 220, ay: 900, life: 0.6, s: 3 }); S('shoot', 0.5); },
      hit: (p, x, y) => { P2FX.burst(x, y, 'gold', { n: 7, t: 'streak', speed: 360, life: 0.25, s: 1.6 }); S('tap', 0.38, { rate: 1.2 }); } },
    cannon: { pre: (p, s, t) => { const a = ang(s, t); P2FX.glowAt(s[0] + Math.cos(a) * 30, s[1] + Math.sin(a) * 30, 'fire', { s: 34, dur: 0.14, core: 1 }); P2FX.line(s[0], s[1], t[0], t[1], 'fire', { w: 5, dur: 0.2, head: 6 }); S('gun', 0.5, { rate: 0.75 }); },
      hit: (p, x, y, k) => { P2FX.play('explosion', x, y - 10, { size: 160 }); P2FX.ring(x, y, 'fire', { r: 80, w: 4 }); P2FX.burst(x, y, 'earth', { n: 8, t: 'rock', c: '90,80,80', add: false, speed: 360, ay: 800, life: 0.8, s: 4 }); S('blast', 0.45); if (!k) FX.shake(6); } },
    cast: { pre: (p, s, t) => { P2FX.ring(s[0], s[1] - 6, p.el, { r: 36, w: 2, tilt: 0.45, dur: 0.4 }); P2FX.line(s[0], s[1] - 20, t[0], t[1], p.el, { w: 5, dur: 0.32, head: 2.4, len: 0.6, glow: 3 }); S('charge', 0.22, { rate: 1 + p.v(1) * 0.2, cut: 0.45, lp: 3200 }); },
      hit: (p, x, y) => { P2FX.ring(x, y, p.el, { r: 64, w: 3, fill: 1 }); S(elSnd(p), 0.34, { cut: 0.8, lp: 4500 }); } },
    chain: { pre: (p, s, t) => { P2FX.line(s[0], s[1], t[0], t[1], 'gold', { w: 3, dur: 0.3, head: 3, len: 0.9, glow: 2 }); S('chain', 0.5); },
      hit: (p, x, y) => { P2FX.burst(x, y, 'gold', { n: 4, t: 'half', speed: 200, ay: 500, life: 0.7, s: 7, add: false }); P2FX.ring(x, y, p.el, { r: 56, w: 3 }); S('lock', 0.45); } },
    claw: { pre: p => S('swish', 0.5, { rate: 1.1 }),
      hit: (p, x, y, k) => { for (let i = 0; i < 3; i++) P2FX.line(x - 40 + i * 14, y - 44, x - 10 + i * 14, y + 40, p.el, { w: 3.5, dur: 0.2, head: 5, len: 1.6, delay: i * 0.03 }); S('blade', 0.4, { rate: 1.2 }); } },
    bite: { pre: p => S('swish', 0.4, { rate: 0.8 }),
      hit: (p, x, y) => { P2FX.arc(x, y - 6, 42, PI + 0.5, 2 * PI - 0.5, p.el, { w: 7, dur: 0.22 }); P2FX.arc(x, y + 6, 42, 0.5, PI - 0.5, p.el, { w: 7, dur: 0.22 }); S('punch', 0.45); S('crack', 0.35, { t: 0.04, rate: 0.8 }); } },
    fist: { pre: (p, s) => { S('swish', 0.45, { rate: 0.9 }); P2FX.glowAt(s[0], s[1] - 14, p.el, { s: 14 }); },
      hit: (p, x, y, k) => { P2FX.ring(x, y, p.el, { r: 54, w: 6, fill: 1, dur: 0.3 }); P2FX.burst(x, y, p.el, { n: 10, t: 'streak', speed: 480, life: 0.22, s: 2.4 }); S('punch', 0.5); if (!k) S('heavy', 0.25, { t: 0.02 }); } },
    body: { pre: (p, s, t) => { P2FX.line(s[0], s[1], t[0], t[1], p.el, { w: 12, dur: 0.26, head: 3, len: 0.5, glow: 1.6 }); S('swish', 0.5, { rate: 0.75 }); },
      hit: (p, x, y, k) => { P2FX.ring(x, y + 20, p.el, { r: 80, tilt: 0.35, w: 5 }); P2FX.burst(x, y + 26, 'earth', { n: 8, t: 'mist', c: '140,120,110', add: false, speed: 160, life: 0.7, s: 10 }); S('heavy', 0.5); if (!k) FX.shake(4); } },
    horn: { pre: (p, s, t) => { P2FX.line(s[0], s[1] - 10, t[0], t[1], p.el, { w: 5, dur: 0.22, head: 4, len: 0.7 }); S('swish', 0.45, { rate: 0.85 }); },
      hit: (p, x, y) => { P2FX.ring(x, y, p.el, { r: 60, w: 5 }); P2FX.burst(x, y, 'earth', { n: 6, t: 'rock', c: '110,95,85', add: false, speed: 300, ay: 800, life: 0.7, s: 3.5 }); S('heavy', 0.45, { rate: 1.1 }); S('stone', 0.3, { t: 0.03 }); } },
    breath: { pre: (p, s, t) => { const a = ang(s, t); P2FX.burst(s[0] + Math.cos(a) * 20, s[1] + Math.sin(a) * 20, p.el, { n: 34, dir: a, spread: 0.22, speed: 760, drag: 1.2, life: 0.55, s: 5, stagger: 0.18 }); S(elSnd(p), 0.42, { cut: 0.9 }); S('wind', 0.25, { cut: 0.7 }); },
      hit: (p, x, y) => { P2FX.burst(x, y, p.el, { n: 10, t: 'mist', speed: 90, life: 0.8, s: 12 }); } },
    beam: { pre: (p, s, t) => { P2FX.glowAt(s[0], s[1] - 16, p.el, { s: 18, dur: 0.3 }); P2FX.line(s[0], s[1] - 16, t[0], t[1], p.el, { w: 7, dur: 0.42, head: 7, len: 4, glow: 3 }); S(p.acc === 'mech' ? 'laser' : 'zap', 0.38, { cut: 0.6 }); },
      hit: (p, x, y) => { P2FX.ring(x, y, p.el, { r: 50, w: 4, fill: 1 }); P2FX.glowAt(x, y, p.el, { s: 26, dur: 0.3, core: 1 }); } },
    bell: { pre: (p, s) => { for (let i = 0; i < 3; i++) P2FX.ring(s[0], s[1] - 20, p.el, { r: 110, w: 2, dur: 0.7, delay: i * 0.12, a: 0.8 }); S('heal', 0.35, { rate: 0.75, cut: 0.9 }); },
      hit: (p, x, y) => { P2FX.ring(x, y, p.el, { r: 56, w: 3, dur: 0.5 }); P2FX.ring(x, y, p.el, { r: 80, w: 2, dur: 0.6, delay: 0.1 }); } },
    song: { pre: (p, s, t) => { for (let i = 0; i < 3; i++) P2FX.ring(s[0], s[1] - 24, p.el, { r: 90, w: 2, tilt: 0.6, dur: 0.6, delay: i * 0.1, a: 0.7 }); P2FX.line(s[0], s[1] - 24, t[0], t[1], p.el, { w: 2, dur: 0.4, head: 2, len: 0.4, glow: 5 }); S('heal', 0.3, { rate: 1.15, cut: 0.8 }); },
      hit: (p, x, y) => { P2FX.burst(x, y, p.el, { n: 8, t: 'core', speed: 90, ay: -40, life: 0.8, s: 2 }); S('heal', 0.26, { rate: 1.2, cut: 0.6, lp: 4500 }); } },
    dance: { pre: (p, s) => { P2FX.arc(s[0], s[1], 40, 0, 2 * PI - 0.4, p.el, { w: 4, tilt: 0.4, dur: 0.35 }); S('swish', 0.4, { rate: 1.05 }); S('swish', 0.35, { t: 0.1, rate: 1.2 }); },
      hit: (p, x, y, k) => { P2FX.arc(x, y, 46, -PI, 0.4, p.el, { w: 6, tilt: 0.6, dur: 0.28 }); S('swish', 0.35, { rate: 1.3 }); } },
    ghost: { pre: p => S('dark', 0.35, { cut: 0.6, rate: 1.2 }),
      hit: (p, x, y) => { P2FX.burst(x, y + 30, 'dark', { n: 10, t: 'mist', c: '90,60,130', speed: 60, ay: -160, life: 0.9, s: 12 }); for (let i = 0; i < 3; i++) P2FX.line(x - 30 + i * 30, y + 60, x - 20 + i * 20, y - 10, 'dark', { w: 4, dur: 0.35, delay: i * 0.05, head: 3 }); S('gravity', 0.4); } },
    erase: { pre: p => S('gravity', 0.4, { rate: 0.8 }),
      hit: (p, x, y) => { for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI, d = 70; P2FX.burst(x + Math.cos(a) * d, y + Math.sin(a) * d, 'dark', { n: 1, dir: a + PI, spread: 0, speed: d * 3.2, drag: 0, life: 0.3, s: 3 }); }
        P2FX.glowAt(x, y, 'dark', { s: 30, dur: 0.45, ci: 2 }); P2FX.burst(x, y, 'dark', { n: 6, t: 'mist', c: '20,10,35', add: false, speed: 30, life: 0.8, s: 14 }); } },
    mirror: { pre: (p, s, t) => { const mx = (s[0] + t[0]) / 2 + 70, my = (s[1] + t[1]) / 2; P2FX.line(s[0], s[1] - 20, mx, my, p.el, { w: 3, dur: 0.2, head: 6 }); P2FX.line(mx, my, t[0], t[1], p.el, { w: 3, dur: 0.2, head: 6, delay: 0.1 }); P2FX.glowAt(mx, my, 'light', { s: 18, dur: 0.2, delay: 0.1 }); S('glass', 0.35, { rate: 1.3 }); },
      hit: (p, x, y) => { P2FX.burst(x, y, 'ice', { n: 6, t: 'shard', speed: 260, ay: 300, life: 0.6, s: 4 }); S('heal', 0.28, { rate: 1.3, cut: 0.5, lp: 4500 }); } },
    swarm: { pre: (p, s, t) => { for (let i = 0; i < 6; i++) P2FX.line(s[0] + R(-30, 30), s[1] + R(-20, 10), t[0] + R(-20, 20), t[1] + R(-20, 20), p.el, { w: 1.6, dur: 0.18, head: 6, delay: i * 0.04 }); S('swish', 0.35, { rate: 1.4 }); },
      hit: (p, x, y) => { for (let i = 0; i < 3; i++) S('tap', 0.3, { t: i * 0.05, rate: 1.2 + i * 0.1 }); P2FX.burst(x, y, p.el, { n: 10, t: 'streak', speed: 300, life: 0.25, s: 1.6, stagger: 0.15 }); } },
    thread: { pre: (p, s, t) => { for (let i = 0; i < 3; i++) P2FX.line(s[0], s[1] - 20, t[0] + (i - 1) * 24, t[1] - 30 + i * 20, p.at === 'dark' ? 'soul' : p.el, { w: 1.2, dur: 0.5, head: 2.5, len: 0.2, glow: 4, delay: i * 0.05 }); S('scrape', 0.25, { rate: 1.3, cut: 0.4 }); },
      hit: (p, x, y) => { P2FX.burst(x, y, 'soul', { n: 6, speed: 120, life: 0.5, s: 2 }); S('swish', 0.3, { rate: 1.5 }); } },
    throw: { pre: (p, s, t) => { P2FX.line(s[0], s[1] - 20, t[0], t[1], p.el, { w: 4, dur: 0.3, head: 1.6, len: 0.15, glow: 3 }); S('swish', 0.4, { rate: 1.2 }); },
      hit: (p, x, y) => { P2FX.burst(x, y, p.el, { n: 8, speed: 220, life: 0.4, s: 2.6 }); S(/フラスコ|お茶|紅茶/.test(p.wp) ? 'glass' : 'tap', 0.38); } },
    time: { pre: p => { S('lock', 0.35, { rate: 1.2 }); S('lock', 0.3, { t: 0.18, rate: 1.1 }); },
      hit: (p, x, y) => { P2FX.ring(x, y, p.el, { r: 48, w: 2, dur: 0.5 }); P2FX.arc(x, y, 40, -PI / 2, 1.5 * PI, p.el, { w: 3, dur: 0.4 }); P2FX.line(x, y, x, y - 36, 'light', { w: 2, dur: 0.3 }); } },
    whip: { pre: p => S('swish', 0.45, { rate: 0.9 }),
      hit: (p, x, y, k) => { const a = -2.8 + p.v(2) * 0.6; P2FX.arc(x - 20, y, 80, a, a + 3, p.el, { w: 4, dur: 0.3, tilt: 0.6 }); S('crack', 0.45, { t: 0.06 }); } },
    wing: { pre: (p, s) => { P2FX.arc(s[0], s[1] - 10, 60, PI + 0.3, 2 * PI - 0.3, p.el, { w: 6, dur: 0.3 }); S('swish', 0.45, { rate: 0.65 }); S('wind', 0.3, { cut: 0.6 }); },
      hit: (p, x, y) => { P2FX.burst(x, y, p.el, { n: 8, t: 'streak', dir: -PI / 2, spread: 1.5, speed: 300, life: 0.3, s: 2 }); P2FX.ring(x, y, p.el, { r: 60, w: 3 }); } },
  };
  // the game's foes have no style entry: a plain claw / bite / body by their race
  function pre(u, s, t) { const p = profile(u), f = FAM[p.fam] || FAM.slash; try { f.pre(p, s, t || s); } catch (e) {} }
  function hit(u, x, y, k = 0, strong = false, s = null) { const p = profile(u), f = FAM[p.fam] || FAM.slash;
    try { f.hit(p, x, y, k, strong, s || [x, y + 200]); if (p.fam !== 'iai') accent(p, x, y, k ? 0.6 : 1); if (strong) P2FX.glowAt(x, y, p.el, { s: 34, dur: 0.22, core: 1 }); } catch (e) {} }
  return { load, profile, pre, hit, accent, poolsFor, imgsFor, elSnd, soft, FAM, get families() { return Object.keys(FAM); } };
})();
