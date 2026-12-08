'use strict';
// ============================================================================
//  奥義（Ultimate）— a finisher for each of the 30 weapon families, in the spirit's own colours.
//  Same length as before (1.35 s, TRUE Ultimate 1.85 s), so the battle's timing does not change.
//    0.00  the world darkens · a great circle opens under the foes · light gathers at the caster
//    0.05  the build-up, by weapon (a blade's glint, a bow drawn, a breath drawn in, runes rising …)
//    0.45  the release (slashes cross the whole row, arrows rain, a beam sweeps, chains fly …)
//    0.85  the finisher on every foe, the spirit's accent (feathers, sparks, blood, petals …)
//    1.20  a shockwave and the afterglow — the game's own impact, number and sound follow
//  TRUE Ultimate: a second wave on top and a crack in space.
//  Used by the game and the test version alike; off with the 「新しい攻撃演出と効果音」 switch in Options.
// ============================================================================
const ULT2 = (() => {
  const R = (a, b) => a + Math.random() * (b - a), PI = Math.PI;
  let VK = 1;   // volume scale (skills play these smaller and quieter)
  const S = (n, v, o) => { try { SND2.play(n, v * VK, o); } catch (e) {} };
  const sh = o => BFX.shape(o);
  // colours: the spirit's art palette (SIGFX) as [main, glow, deep, pale]
  const palOf = u => { const s = SIGFX.sig(u.ch); return [s.c[0], s.c[1], s.c[2], s.c[3] || '255,255,255']; };
  // on in the game too (2026.12.08, approved); follows the 「新しい攻撃演出と効果音」 switch through BHOOK, and eg_ult2 = '0' turns only this off
  const active = () => { try { return localStorage.getItem('eg_ult2') !== '0'; } catch (e) { return true; } };

  // ---- the 30 finishers: build(p, C, c, T, row, mid) at 0.05 s, release at ~0.45 s, finish at ~0.85 s ----
  // c = caster [x,y], T = foe positions, row = foe row rect, mid = [x,y] centre of the foe row
  const across = (row, y, C, o = {}) => P2FX.line(row.left - 30, y + (o.dy || 0), row.right + 30, y - (o.dy || 0), C, Object.assign({ w: 5, dur: 0.3, head: 4, len: 2 }, o));

  // ---- magic (25 spirits): the spell itself differs by what the spirit is — holy light, stars, flame, fox-fire, petals, tide, dream, blood, the dead, wind ----
  // in the game too since 2026.12.08 (approved); eg_ult2m = '0' brings back the light pillar for magic only
  const magicOn = () => { try { return localStorage.getItem('eg_ult2m') !== '0'; } catch (e) { return true; } };
  const magicOf = p => !magicOn() ? 'pillar' : ({ feather: 'holy', holy: 'holy', star: 'star', flame: 'flame', fox: 'foxfire', flower: 'petal', water: 'tide', dream: 'dream', blood: 'blood', undead: 'grave', dragon: 'gale' })[p.acc]
    || ({ fire: 'flame', water: 'tide', wind: 'gale', earth: 'petal', dark: 'grave', light: 'holy' })[p.at] || 'pillar';
  const MAGIC = {
    pillar: { r: (p, C, c, T) => T.forEach((t, i) => sh({ t: 'beam', x: t[0], y: t[1] + 20, w: 56, c: C[0], max: 0.7, delay: i * 0.08 })),
      f: (p, C, c, T) => T.forEach(t => P2FX.ring(t[0], t[1], C, { r: 110, w: 5, fill: 1, dur: 0.55 })) },
    // 聖なる十字: a cross of light stands on each foe, feathers fall
    holy: { r: (p, C, c, T) => T.forEach((t, i) => { const y = t[1] - 40, d = i * 0.08, o = { w: 9, dur: 0.5, head: 5, len: 9, glow: 3 };   // four arms grow out from the centre and stand
        [[0, -110], [0, 130], [-70, 0], [70, 0]].forEach(([dx, dy], k) => P2FX.line(t[0], y, t[0] + dx, y + dy, 'light', Object.assign({ delay: d + (k > 1 ? 0.08 : 0) }, o))); P2FX.glowAt(t[0], y, 'light', { s: 30, dur: 0.5, core: 1, delay: d }); }),
      f: (p, C, c, T, row, m) => { T.forEach(t => P2FX.glowAt(t[0], t[1] - 40, 'light', { s: 70, dur: 0.5, core: 1 })); P2FX.burst(m[0], row.top - 40, C, { n: 22, t: 'feather', c: '255,250,235', add: false, speed: 80, ay: 90, life: 1.4, s: 5, wob: [3, 40], r: row.width * 0.45 }); } },
    // 流星雨: stars fall slanting onto the foes and burst
    star: { r: (p, C, c, T, row) => { for (let i = 0; i < 9; i++) { const t = T[i % T.length], x = t[0] + R(-40, 40), y = t[1] + R(-30, 30); P2FX.line(x + 120, y - 190, x, y, C, { w: 5, dur: 0.22, delay: i * 0.05, head: 6, len: 1.2, glow: 3 }); } S('charge', 0.2, { rate: 1.5, cut: 0.4 }); },
      f: (p, C, c, T) => T.forEach(t => { P2FX.burst(t[0], t[1], C, { n: 18, t: 'core', speed: 260, life: 0.6, s: 2.6 }); P2FX.ring(t[0], t[1], C, { r: 90, w: 3 }); }) },
    // 火柱: fire rises from under each foe
    flame: { r: (p, C, c, T) => T.forEach((t, i) => { sh({ t: 'beam', x: t[0], y: t[1] + 40, w: 70, c: '255,120,40', max: 0.75, delay: i * 0.07 }); P2FX.burst(t[0], t[1] + 40, 'fire', { n: 30, dir: -PI / 2, spread: 0.35, speed: 520, drag: 1, ay: -200, life: 0.7, s: 6, stagger: 0.3 }); }),
      f: (p, C, c, T) => T.forEach(t => P2FX.burst(t[0], t[1], 'fire', { n: 20, t: 'core', c: '255,190,80', speed: 120, ay: -180, life: 1, s: 2.4, r: 40 })) },
    // 狐火: will-o'-wisps circle the foes, then dive in
    foxfire: { r: (p, C, c, T, row, m) => { const n = 9; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, rx = row.width * 0.42, ry = row.height * 0.3;
        for (let k = 0; k < 5; k++) { const b = a + k * 0.22; P2FX.glowAt(m[0] + Math.cos(b) * rx, m[1] + Math.sin(b) * ry, C, { s: 22 - k * 2, dur: 0.22, delay: k * 0.06 + i * 0.01 }); } } },
      f: (p, C, c, T) => T.forEach((t, i) => { P2FX.glowAt(t[0], t[1], C, { s: 60, dur: 0.4, core: 1, delay: i * 0.05 }); P2FX.burst(t[0], t[1], C, { n: 14, t: 'core', speed: 160, ay: -120, life: 0.8, s: 3 }); }) },
    // 花嵐: a whirl of petals sweeps the row
    petal: { r: (p, C, c, T, row, m) => { for (let i = 0; i < 3; i++) P2FX.arc(m[0], m[1], row.width * (0.3 + i * 0.09), i * 2, i * 2 + 2 * PI - 0.5, C, { w: 4, tilt: 0.45, dur: 0.5, delay: i * 0.08 });
        P2FX.burst(m[0], m[1], 'soul', { n: 40, t: 'feather', c: '255,190,215', add: false, speed: 380, drag: 1, ay: 60, life: 1.1, s: 5, wob: [5, 60], r: row.width * 0.2, stagger: 0.3 }); S('wind', 0.3, { cut: 0.8 }); },
      f: (p, C, c, T) => T.forEach(t => P2FX.burst(t[0], t[1], 'wind', { n: 14, t: 'feather', c: '200,255,210', add: false, speed: 200, life: 0.9, s: 4, wob: [4, 40] })) },
    // 潮: a wave crosses the whole row, then spray rises on each foe
    tide: { r: (p, C, c, T, row, m) => { for (let i = 0; i < 3; i++) P2FX.line(row.left - 40, m[1] + 36 + i * 16, row.right + 40, m[1] + 20 + i * 16, 'water', { w: 13 - i * 3, dur: 0.45, delay: i * 0.07, head: 2.2, len: 0.9, glow: 3 });
        P2FX.burst(row.left, m[1] + 30, 'water', { n: 30, t: 'core', c: '220,245,255', dir: -0.15, spread: 0.3, speed: 700, drag: 1, life: 0.6, s: 2.6, stagger: 0.3 }); S('water', 0.4, { cut: 0.9 }); },
      f: (p, C, c, T) => T.forEach(t => { P2FX.burst(t[0], t[1] + 30, 'water', { n: 26, t: 'core', c: '220,245,255', dir: -PI / 2, spread: 0.9, speed: 420, ay: 900, life: 0.8, s: 3 }); P2FX.ring(t[0], t[1] + 30, 'water', { r: 80, w: 4, tilt: 0.35 }); }) },
    // 夢: soft bubbles drift up around the foes and burst together
    dream: { r: (p, C, c, T, row, m) => { P2FX.burst(m[0], m[1], C, { n: 16, t: 'mist', speed: 60, life: 1.1, s: 20, r: row.width * 0.35 }); for (let i = 0; i < 14; i++) P2FX.ring(R(row.left + 20, row.right - 20), R(row.top + 20, row.bottom - 10), C, { r: R(10, 24), w: 2, dur: 0.5, delay: i * 0.03 }); },
      f: (p, C, c, T) => T.forEach(t => { P2FX.ring(t[0], t[1], C, { r: 100, w: 3, fill: 1 }); P2FX.glowAt(t[0], t[1], C, { s: 46, dur: 0.4 }); }) },
    // 血の槍: crimson spikes thrust up from beneath the foes
    blood: { r: (p, C, c, T) => T.forEach((t, k) => { for (let i = 0; i < 5; i++) { const x = t[0] - 50 + i * 25; P2FX.line(x, t[1] + 110, x + R(-12, 12), t[1] - 40 - R(0, 40), ['200,20,40', '255,80,90', '110,0,20', '255,200,200'], { w: 5, dur: 0.22, delay: k * 0.05 + i * 0.04, head: 5 }); } }),
      f: (p, C, c, T) => T.forEach(t => P2FX.burst(t[0], t[1], ['200,20,40', '255,80,90', '110,0,20', '255,200,200'], { n: 16, t: 'core', speed: 220, ay: 600, life: 0.7, s: 3 })) },
    // 冥火: pale fire of the dead burns on each foe
    grave: { r: (p, C, c, T) => T.forEach((t, i) => { P2FX.burst(t[0], t[1] + 30, C, { n: 24, t: 'mist', speed: 60, ay: -260, life: 0.9, s: 14, r: 30, stagger: 0.3 }); P2FX.glowAt(t[0], t[1], C, { s: 50, dur: 0.6, delay: i * 0.06 }); }),
      f: (p, C, c, T) => T.forEach(t => { P2FX.ring(t[0], t[1], 'dark', { r: 90, w: 4 }); P2FX.burst(t[0], t[1], C, { n: 12, t: 'core', speed: 90, ay: -200, life: 1, s: 2.4 }); }) },
    // 竜巻: a whirlwind rises from the middle of the row
    gale: { r: (p, C, c, T, row, m) => { for (let i = 0; i < 7; i++) P2FX.arc(m[0], row.bottom - i * row.height * 0.16, row.width * (0.18 + i * 0.05), i, i + 2 * PI - 0.8, 'wind', { w: 4, tilt: 0.3, dur: 0.5, delay: i * 0.05 }); S('wind', 0.4, { cut: 0.9 }); },
      f: (p, C, c, T, row, m) => P2FX.burst(m[0], m[1], 'wind', { n: 30, t: 'streak', speed: 500, life: 0.4, s: 2 }) },
  };
  const F = {
    slash: { b: (p, C, c) => { P2FX.glowAt(c[0] + 16, c[1] - 26, C, { s: 26, dur: 0.4, core: 1 }); S('draw', 0.5); },
      r: (p, C, c, T, row, m) => { for (let i = 0; i < 5; i++) { const a = i % 2 ? -0.5 : -2.6; P2FX.arc(m[0], m[1], row.width * 0.42, a, a + (i % 2 ? -2.2 : 2.2), C, { w: 18, tilt: 0.45, dur: 0.32, delay: i * 0.07 }); S('blade', 0.45, { t: i * 0.07, rate: 0.9 + i * 0.05 }); } },
      f: (p, C, c, T) => T.forEach((t, i) => P2FX.play('slashes', t[0], t[1], { still: (p.h + i * 5) % 38, size: 260, dur: 0.4, rot: R(-0.5, 0.5), tint: C[3], delay: i * 0.06 })) },
    heavy: { b: (p, C, c) => { P2FX.burst(c[0], c[1] - 40, C, { n: 18, speed: 60, ay: -120, life: 0.6, s: 3 }); P2FX.glowAt(c[0], c[1] - 60, C, { s: 40, dur: 0.5 }); S('swish', 0.5, { rate: 0.6, t: 0.2 }); },
      r: (p, C, c, T, row, m) => { P2FX.arc(m[0], m[1] - 30, row.width * 0.5, -PI * 0.95, PI * 0.15, C, { w: 46, dur: 0.38 }); S('heavy', 0.6); S('clash', 0.35, { t: 0.05, rate: 0.75 }); },
      f: (p, C, c, T, row, m) => { P2FX.ring(m[0], row.bottom - 10, C, { r: row.width * 0.6, tilt: 0.25, w: 8, dur: 0.6 }); P2FX.burst(m[0], row.bottom - 10, 'earth', { n: 28, t: 'rock', c: '110,95,85', add: false, dir: -PI / 2, spread: 1.2, speed: 520, ay: 1100, life: 0.9, s: 5, r: row.width * 0.3 }); FX.shake(10); } },
    iai: { b: (p, C, c) => { S('draw', 0.55); P2FX.glowAt(c[0] - 12, c[1] - 12, 'light', { s: 20, dur: 0.35, core: 1 }); BFX.vignette('0,0,0', 0.55, 1.2); },
      r: (p, C, c, T, row, m) => { P2FX.line(-20, m[1] + 6, innerWidth + 20, m[1] - 6, C, { w: 3, dur: 0.5, head: 8, len: 3, glow: 5 }); S('blade', 0.55, { rate: 1.2 }); },
      f: (p, C, c, T) => { T.forEach((t, i) => { P2FX.arc(t[0], t[1], 70, -0.25, 0.25, C, { w: 8, dur: 0.3, delay: 0.25 + i * 0.05 }); P2FX.glowAt(t[0], t[1], 'light', { s: 40, dur: 0.25, core: 1, delay: 0.25 + i * 0.05 }); }); S('sheathe', 0.5, { t: 0.2 }); S('crack', 0.4, { t: 0.3 }); } },
    dual: { b: (p, C, c) => { P2FX.arc(c[0], c[1], 40, 0, 2 * PI, C, { w: 5, dur: 0.35 }); S('swish', 0.45, { rate: 1.3 }); },
      r: (p, C, c, T) => { T.forEach((t, k) => { for (let i = 0; i < 6; i++) { const a = R(-PI, PI); P2FX.arc(t[0], t[1], 52, a, a + 2, C, { w: 9, dur: 0.18, delay: k * 0.04 + i * 0.05 }); } }); for (let i = 0; i < 6; i++) S('blade', 0.32, { t: i * 0.05, rate: 1.1 + i * 0.04 }); },
      f: (p, C, c, T) => T.forEach(t => P2FX.burst(t[0], t[1], C, { n: 16, t: 'streak', speed: 520, life: 0.3, s: 2 })) },
    thrust: { b: (p, C, c) => { P2FX.ring(c[0], c[1], C, { r: 50, w: 3, dur: 0.4 }); S('swish', 0.4, { rate: 1.4 }); },
      r: (p, C, c, T) => { T.forEach((t, k) => { for (let i = 0; i < 7; i++) { const a = R(-PI, 0); P2FX.line(t[0] + Math.cos(a) * 130, t[1] + Math.sin(a) * 130, t[0], t[1], C, { w: 3, dur: 0.15, delay: k * 0.03 + i * 0.05, head: 6 }); } }); for (let i = 0; i < 7; i++) S('tap', 0.3, { t: i * 0.05, rate: 1 + i * 0.06 }); },
      f: (p, C, c, T) => T.forEach(t => { P2FX.glowAt(t[0], t[1], C, { s: 40, dur: 0.3, core: 1 }); P2FX.ring(t[0], t[1], C, { r: 80, w: 4 }); }) },
    lance: { b: (p, C, c) => { P2FX.burst(c[0], c[1], C, { n: 20, dir: PI / 2, spread: 0.6, speed: 200, life: 0.5, s: 3 }); S('swish', 0.5, { rate: 0.7 }); },
      r: (p, C, c, T, row, m) => { P2FX.line(c[0], c[1], m[0], m[1], C, { w: 22, dur: 0.4, head: 3, len: 0.9, glow: 2 }); S('heavy', 0.55); },
      f: (p, C, c, T, row, m) => { P2FX.ring(m[0], m[1], C, { r: row.width * 0.5, w: 10, fill: 1, dur: 0.6 }); T.forEach(t => P2FX.glowAt(t[0], t[1], C, { s: 44, dur: 0.3, core: 1 })); FX.shake(8); } },
    arrow: { b: (p, C, c) => { P2FX.line(c[0], c[1], c[0], c[1] - 260, C, { w: 3, dur: 0.35, head: 4 }); S('bow', 0.55); },
      r: (p, C, c, T, row) => { for (let i = 0; i < 22; i++) { const x = R(row.left, row.right); P2FX.line(x + 40, row.top - 260, x, row.top + R(20, row.height), C, { w: 2, dur: 0.18, delay: i * 0.025, head: 6 }); } for (let i = 0; i < 5; i++) S('tap', 0.3, { t: 0.1 + i * 0.08, rate: 1.2 }); },
      f: (p, C, c, T) => T.forEach(t => P2FX.burst(t[0], t[1], C, { n: 12, t: 'streak', speed: 320, life: 0.35, s: 2 })) },
    shot: { b: (p, C, c) => { P2FX.ring(c[0], c[1] - 10, 'gold', { r: 40, w: 2, dur: 0.4 }); S('lock', 0.4, { rate: 0.9 }); },
      r: (p, C, c, T) => { for (let i = 0; i < 12; i++) { const t = T[i % T.length]; P2FX.glowAt(c[0] + 20, c[1] - 20, 'gold', { s: 18, dur: 0.06, core: 1, delay: i * 0.04 }); P2FX.line(c[0] + 20, c[1] - 20, t[0] + R(-20, 20), t[1] + R(-20, 20), 'gold', { w: 1.6, dur: 0.12, delay: i * 0.04, head: 8 }); }
        for (let i = 0; i < 6; i++) S('shoot', 0.4, { t: i * 0.08 }); P2FX.burst(c[0] + 10, c[1], 'gold', { n: 8, t: 'shard', c: '230,180,90', add: false, dir: -PI / 2 - 0.6, spread: 0.4, speed: 240, ay: 900, life: 0.7, s: 3, stagger: 0.4 }); },
      f: (p, C, c, T) => { T.forEach(t => P2FX.burst(t[0], t[1], 'gold', { n: 14, t: 'streak', speed: 420, life: 0.3, s: 2 })); S('gun', 0.45, { t: 0.05 }); } },
    cannon: { b: (p, C, c) => { P2FX.gather(c[0], c[1], 'fire', 0.4); S('charge', 0.3, { cut: 0.5 }); },
      r: (p, C, c, T, row, m) => { P2FX.glowAt(c[0], c[1] - 20, 'fire', { s: 60, dur: 0.2, core: 1 }); P2FX.line(c[0], c[1] - 20, m[0], m[1], 'fire', { w: 12, dur: 0.25, head: 5 }); S('gun', 0.6, { rate: 0.6 }); },
      f: (p, C, c, T, row) => { T.forEach((t, i) => P2FX.play('explosion', t[0], t[1] - 10, { size: 240, delay: i * 0.08 })); for (let i = 0; i < 3; i++) P2FX.play('explosion', R(row.left, row.right), R(row.top, row.bottom), { size: 160, delay: 0.15 + i * 0.1 }); S('blast', 0.55); S('boom', 0.5, { t: 0.15 }); FX.shake(12); } },
    cast: { b: (p, C, c) => { P2FX.ring(c[0], c[1] - 10, C, { r: 70, w: 3, tilt: 0.4, dur: 0.6 }); P2FX.burst(c[0], c[1], C, { n: 20, t: 'core', speed: 60, ay: -160, life: 0.7, s: 2.2 }); S('charge', 0.3, { cut: 0.7, lp: 3200 }); },
      r: (p, C, c, T, row, m) => (MAGIC[magicOf(p)] || MAGIC.pillar).r(p, C, c, T, row, m),
      f: (p, C, c, T, row, m) => { (MAGIC[magicOf(p)] || MAGIC.pillar).f(p, C, c, T, row, m); S(RCP.elSnd(p), 0.45, { cut: 1, lp: 4500 }); } },
    chain: { b: (p, C, c) => { S('chain', 0.55); },
      r: (p, C, c, T) => { const hs = T.map(t => P2FX.chain(c[0], c[1] - 20, t[0], t[1], 'gold', { hold: 0.35 })); setTimeout(() => hs.forEach(h => P2FX.rattle(h)), 200); setTimeout(() => hs.forEach(h => P2FX.breakChain(h, Array.isArray(C) ? 'gold' : C)), 420); S('lock', 0.5, { t: 0.2 }); S('glass', 0.45, { t: 0.42 }); },
      f: (p, C, c, T) => T.forEach(t => P2FX.ring(t[0], t[1], C, { r: 90, w: 5 })) },
    claw: { b: (p, C, c) => S('swish', 0.5, { rate: 0.9 }),
      r: (p, C, c, T, row, m) => { for (let i = 0; i < 3; i++) P2FX.line(row.left + i * 30, row.top - 10, row.right - 60 + i * 30, row.bottom - 10, C, { w: 10, dur: 0.3, head: 4, len: 1.6, delay: i * 0.06 }); S('blade', 0.55, { rate: 0.8 }); S('blade', 0.45, { t: 0.1, rate: 0.9 }); },
      f: (p, C, c, T) => T.forEach(t => P2FX.burst(t[0], t[1], C, { n: 12, t: 'streak', speed: 380, life: 0.3, s: 2.4 })) },
    bite: { b: (p, C, c) => S('swish', 0.45, { rate: 0.7 }),
      r: (p, C, c, T, row, m) => { const r = row.width * 0.4; P2FX.arc(m[0], m[1] - 20, r, PI + 0.4, 2 * PI - 0.4, C, { w: 22, dur: 0.32 }); P2FX.arc(m[0], m[1] + 20, r, 0.4, PI - 0.4, C, { w: 22, dur: 0.32 }); S('punch', 0.6, { rate: 0.8, t: 0.15 }); S('crack', 0.5, { t: 0.2, rate: 0.7 }); },
      f: (p, C, c, T) => { T.forEach(t => P2FX.glowAt(t[0], t[1], C, { s: 40, dur: 0.3, core: 1 })); FX.shake(8); } },
    fist: { b: (p, C, c) => { P2FX.gather(c[0], c[1], C, 0.4); },
      r: (p, C, c, T) => T.forEach((t, i) => { P2FX.ring(t[0], t[1], C, { r: 90, w: 10, fill: 1, dur: 0.3, delay: i * 0.12 }); S('punch', 0.55, { t: i * 0.12 }); }),
      f: (p, C, c, T, row, m) => { P2FX.ring(m[0], m[1], C, { r: row.width * 0.6, w: 12, fill: 1, dur: 0.5 }); P2FX.burst(m[0], m[1], C, { n: 30, t: 'streak', speed: 700, life: 0.35, s: 3 }); S('heavy', 0.6); FX.shake(12); } },
    body: { b: (p, C, c) => { P2FX.burst(c[0], c[1] + 20, 'earth', { n: 12, t: 'mist', c: '140,120,110', add: false, speed: 100, life: 0.6, s: 12 }); S('swish', 0.5, { rate: 0.6 }); },
      r: (p, C, c, T, row, m) => { P2FX.line(c[0], c[1], m[0], m[1], C, { w: 40, dur: 0.35, head: 3, len: 0.6, glow: 1.4 }); },
      f: (p, C, c, T, row, m) => { P2FX.ring(m[0], row.bottom - 10, C, { r: row.width * 0.55, tilt: 0.3, w: 8 }); P2FX.burst(m[0], row.bottom, 'earth', { n: 20, t: 'mist', c: '140,120,110', add: false, speed: 260, life: 0.8, s: 14, r: 60 }); S('heavy', 0.65); FX.shake(12); } },
    horn: { b: (p, C, c) => { P2FX.glowAt(c[0], c[1] - 40, C, { s: 30, dur: 0.4, core: 1 }); S('swish', 0.4, { rate: 0.8 }); },
      r: (p, C, c, T, row, m) => { P2FX.line(c[0], c[1] - 40, m[0], m[1], C, { w: 14, dur: 0.3, head: 4, len: 0.7 }); },
      f: (p, C, c, T, row, m) => { P2FX.ring(m[0], m[1], C, { r: row.width * 0.5, w: 8 }); P2FX.burst(m[0], m[1], 'earth', { n: 18, t: 'rock', c: '110,95,85', add: false, speed: 420, ay: 900, life: 0.8, s: 4, r: 60 }); S('heavy', 0.55); S('stone', 0.4, { t: 0.05 }); FX.shake(9); } },
    breath: { b: (p, C, c) => { P2FX.gather(c[0], c[1] - 20, C, 0.4); S('wind', 0.35, { cut: 0.5, rate: 0.7 }); },
      r: (p, C, c, T, row, m) => { const a = Math.atan2(m[1] - c[1], m[0] - c[0]); P2FX.burst(c[0], c[1] - 20, C, { n: 90, dir: a, spread: 0.35, speed: 1100, drag: 1, life: 0.7, s: 7, stagger: 0.35 }); P2FX.burst(c[0], c[1] - 20, C, { n: 30, t: 'mist', dir: a, spread: 0.3, speed: 800, drag: 1.2, life: 0.8, s: 18, stagger: 0.3 }); S(RCP.elSnd(p), 0.5, { cut: 1.1 }); },
      f: (p, C, c, T, row, m) => P2FX.burst(m[0], m[1], C, { n: 24, t: 'mist', speed: 200, life: 0.9, s: 16, r: row.width * 0.3 }) },
    beam: { b: (p, C, c) => { P2FX.gather(c[0], c[1] - 20, C, 0.4); S('charge', 0.3, { cut: 0.5 }); },
      r: (p, C, c, T, row) => { for (let i = 0; i < 5; i++) { const x = row.left + (row.width * i) / 4; P2FX.line(c[0], c[1] - 20, x, row.top + row.height * 0.55, C, { w: 26, dur: 0.22, head: 7, len: 5, glow: 2.4, delay: i * 0.06 }); } S(p.acc === 'mech' ? 'laser' : 'zap', 0.45, { cut: 0.8 }); },
      f: (p, C, c, T) => T.forEach(t => { P2FX.ring(t[0], t[1], C, { r: 100, w: 6, fill: 1 }); P2FX.glowAt(t[0], t[1], C, { s: 50, dur: 0.35, core: 1 }); }) },
    bell: { b: (p, C, c) => { S('heal', 0.35, { rate: 0.7, cut: 1.2 }); },
      r: (p, C, c, T, row, m) => { for (let i = 0; i < 6; i++) P2FX.ring(c[0], c[1] - 30, C, { r: Math.hypot(innerWidth, innerHeight) * 0.7, w: 3, dur: 0.9, delay: i * 0.1, a: 0.8 }); },
      f: (p, C, c, T) => { T.forEach(t => P2FX.ring(t[0], t[1], C, { r: 90, w: 4, dur: 0.6 })); S('heal', 0.3, { rate: 0.55, cut: 1, t: 0.1 }); } },
    song: { b: (p, C, c) => { S('heal', 0.32, { rate: 1.1, cut: 1 }); P2FX.burst(c[0], c[1] - 30, C, { n: 16, t: 'core', speed: 80, ay: -80, life: 1, s: 2.4 }); },
      r: (p, C, c, T, row, m) => { for (let i = 0; i < 5; i++) P2FX.ring(c[0], c[1] - 30, C, { r: Math.hypot(innerWidth, innerHeight) * 0.6, w: 2, tilt: 0.6, dur: 0.8, delay: i * 0.12, a: 0.7 }); T.forEach(t => P2FX.line(c[0], c[1] - 30, t[0], t[1], C, { w: 3, dur: 0.6, head: 2, len: 0.4, glow: 5 })); },
      f: (p, C, c, T) => { T.forEach(t => P2FX.burst(t[0], t[1], C, { n: 16, t: 'core', speed: 140, ay: -60, life: 0.9, s: 2.4 })); S('heal', 0.3, { rate: 1.4, cut: 0.6, t: 0.1 }); } },
    dance: { b: (p, C, c) => { for (let i = 0; i < 3; i++) P2FX.arc(c[0], c[1], 50 + i * 16, i, i + 2 * PI - 0.4, C, { w: 4, tilt: 0.4, dur: 0.4, delay: i * 0.06 }); S('swish', 0.4, { rate: 1.1 }); },
      r: (p, C, c, T, row, m) => { for (let i = 0; i < 4; i++) P2FX.arc(m[0], m[1], row.width * (0.25 + i * 0.07), i * 1.6, i * 1.6 + 2 * PI - 0.6, C, { w: 6, tilt: 0.5, dur: 0.4, delay: i * 0.07 }); for (let i = 0; i < 4; i++) S('swish', 0.35, { t: i * 0.08, rate: 1 + i * 0.08 }); },
      f: (p, C, c, T, row, m) => P2FX.burst(m[0], m[1], C, { n: 26, t: 'feather', c: C[3], add: false, speed: 260, ay: 80, life: 1.2, s: 5, wob: [4, 50], r: row.width * 0.3 }) },
    ghost: { b: (p, C, c) => { BFX.vignette('20,0,30', 0.6, 1.4); S('dark', 0.45, { cut: 1 }); },
      r: (p, C, c, T) => T.forEach((t, k) => { for (let i = 0; i < 4; i++) P2FX.line(t[0] - 50 + i * 33, t[1] + 120, t[0] - 25 + i * 17, t[1] - 10, C, { w: 6, dur: 0.4, delay: k * 0.06 + i * 0.05, head: 2.5 }); }),
      f: (p, C, c, T) => { T.forEach(t => P2FX.burst(t[0], t[1] + 30, 'dark', { n: 14, t: 'mist', c: '90,60,130', speed: 80, ay: -200, life: 1, s: 14 })); S('gravity', 0.5); } },
    erase: { b: (p, C, c) => { BFX.vignette('0,0,0', 0.75, 1.6); S('gravity', 0.45, { rate: 0.7 }); },
      r: (p, C, c, T, row, m) => { for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI, d = row.width * 0.55; P2FX.burst(m[0] + Math.cos(a) * d, m[1] + Math.sin(a) * d * 0.6, 'dark', { n: 1, dir: a + PI, spread: 0, speed: d * 2.4, drag: 0, life: 0.4, s: 3 }); } P2FX.glowAt(m[0], m[1], [ '30,10,50', '120,60,200', '10,0,20', '200,180,255' ], { s: 80, dur: 0.6, ci: 2 }); },
      f: (p, C, c, T, row, m) => { P2FX.ring(m[0], m[1], 'dark', { r: row.width * 0.7, w: 10, fill: 1 }); FX.flash(0.12, '230,220,255'); S('gravity', 0.55, { t: 0.05, rate: 0.6 }); } },
    mirror: { b: (p, C, c) => { P2FX.burst(c[0], c[1] - 20, 'ice', { n: 10, t: 'shard', speed: 120, life: 0.6, s: 5 }); S('glass', 0.4, { rate: 1.2 }); },
      r: (p, C, c, T, row) => { let a = [c[0], c[1] - 20]; for (let i = 0; i < 6; i++) { const b = [i % 2 ? row.left + 10 : row.right - 10, row.top + R(0, row.height)]; P2FX.line(a[0], a[1], b[0], b[1], C, { w: 3, dur: 0.18, delay: i * 0.06, head: 7 }); a = b; } T.forEach(t => P2FX.line(a[0], a[1], t[0], t[1], C, { w: 4, dur: 0.18, delay: 0.38, head: 7 })); S('heal', 0.3, { rate: 1.5, cut: 0.5 }); },
      f: (p, C, c, T) => { T.forEach(t => P2FX.burst(t[0], t[1], 'ice', { n: 14, t: 'shard', speed: 360, ay: 400, life: 0.7, s: 5 })); S('glass', 0.5); } },
    swarm: { b: (p, C, c) => P2FX.burst(c[0], c[1], C, { n: 20, speed: 120, life: 0.5, s: 2.4 }),
      r: (p, C, c, T, row) => { for (let i = 0; i < 30; i++) { const t = T[i % T.length], s0 = [R(0, innerWidth), R(row.bottom, innerHeight)]; P2FX.line(s0[0], s0[1], t[0] + R(-30, 30), t[1] + R(-30, 30), C, { w: 1.6, dur: 0.2, delay: i * 0.015, head: 6 }); } for (let i = 0; i < 6; i++) S('tap', 0.3, { t: i * 0.06, rate: 1.1 + i * 0.05 }); },
      f: (p, C, c, T) => T.forEach(t => P2FX.burst(t[0], t[1], C, { n: 20, t: 'streak', speed: 360, life: 0.3, s: 1.8, stagger: 0.2 })) },
    thread: { b: (p, C, c) => S('scrape', 0.3, { rate: 1.2, cut: 0.6 }),
      r: (p, C, c, T, row) => { const pts = [[c[0], c[1] - 30], ...T, [row.left, row.top], [row.right, row.top]]; pts.forEach((a, i) => pts.forEach((b, j) => { if (j > i) P2FX.line(a[0], a[1], b[0], b[1], C, { w: 1.2, dur: 0.6, head: 2.2, len: 0.2, glow: 4, delay: (i + j) * 0.03 }); })); },
      f: (p, C, c, T) => { T.forEach(t => P2FX.glowAt(t[0], t[1], C, { s: 34, dur: 0.4 })); S('scrape', 0.35, { rate: 0.8, cut: 0.5 }); } },
    throw: { b: (p, C, c) => S('swish', 0.4, { rate: 1.1 }),
      r: (p, C, c, T) => { for (let i = 0; i < 10; i++) { const t = T[i % T.length]; P2FX.line(c[0] + R(-20, 20), c[1] - 20, t[0] + R(-30, 30), t[1] + R(-30, 30), C, { w: 4, dur: 0.26, head: 1.6, len: 0.15, glow: 3, delay: i * 0.035 }); } for (let i = 0; i < 4; i++) S('swish', 0.3, { t: i * 0.08, rate: 1.2 }); },
      f: (p, C, c, T) => { T.forEach(t => P2FX.burst(t[0], t[1], C, { n: 16, speed: 300, life: 0.5, s: 3 })); S('tap', 0.45); } },
    time: { b: (p, C, c) => { S('lock', 0.4, { rate: 1.1 }); S('lock', 0.35, { t: 0.2 }); },
      r: (p, C, c, T, row, m) => { const r = row.width * 0.36; P2FX.ring(m[0], m[1], C, { r, w: 3, dur: 0.9 }); P2FX.arc(m[0], m[1], r * 0.9, -PI / 2, 1.5 * PI, C, { w: 4, dur: 0.6 }); P2FX.line(m[0], m[1], m[0], m[1] - r * 0.8, 'light', { w: 3, dur: 0.6 }); P2FX.line(m[0], m[1], m[0] + r * 0.5, m[1], 'light', { w: 4, dur: 0.6 }); S('lock', 0.4, { t: 0.3, rate: 0.8 }); },
      f: (p, C, c, T) => { T.forEach(t => P2FX.ring(t[0], t[1], C, { r: 70, w: 3, fill: 1 })); FX.flash(0.12, '230,240,255'); } },
    whip: { b: (p, C, c) => S('swish', 0.45, { rate: 0.8 }),
      r: (p, C, c, T, row, m) => { P2FX.arc(m[0], m[1], row.width * 0.55, -PI * 0.9, PI * 0.1, C, { w: 7, tilt: 0.5, dur: 0.35 }); P2FX.arc(m[0], m[1], row.width * 0.5, 0.2, -PI * 0.8, C, { w: 6, tilt: 0.4, dur: 0.35, delay: 0.15 }); S('crack', 0.5, { t: 0.1 }); S('crack', 0.45, { t: 0.25, rate: 1.1 }); },
      f: (p, C, c, T) => T.forEach(t => P2FX.burst(t[0], t[1], C, { n: 10, t: 'streak', speed: 300, life: 0.3, s: 2 })) },
    wing: { b: (p, C, c) => { P2FX.arc(c[0] - 30, c[1] - 20, 90, PI * 0.6, PI * 1.5, C, { w: 10, dur: 0.4 }); P2FX.arc(c[0] + 30, c[1] - 20, 90, PI * 0.4, -PI * 0.5, C, { w: 10, dur: 0.4 }); S('swish', 0.5, { rate: 0.6 }); },
      r: (p, C, c, T, row, m) => { P2FX.burst(c[0], c[1] - 20, C, { n: 40, t: 'feather', c: p.dark ? '45,35,60' : C[3], add: false, dir: Math.atan2(m[1] - c[1], m[0] - c[0]), spread: 0.5, speed: 900, drag: 1.4, life: 1, s: 7, stagger: 0.3 }); S('wind', 0.45, { cut: 0.9 }); },
      f: (p, C, c, T, row, m) => P2FX.ring(m[0], m[1], C, { r: row.width * 0.55, w: 6 }) },
  };

  function run(u, ctx, two) {
    const p = RCP.profile(u), C = palOf(u), fam = F[p.fam] || F.slash, row = ctx.row, c = ctx.c, T = ctx.T.length ? ctx.T : ctx.A.length ? ctx.A : [[row.left + row.width / 2, row.top + row.height / 2]];
    const m = [row.left + row.width / 2, row.top + row.height * 0.55], at = (s, fn) => setTimeout(() => { try { fn(); } catch (e) {} }, s * 1000), lite = document.body.classList.contains('calm');
    // 0.00 — the world darkens, the great circle opens under the foes, light gathers at the caster
    BFX.vignette(SIGFX.sig(u.ch).dark, 0.8, two ? 2.4 : 1.9);
    P2FX.bigCircle(m[0], row.top + row.height * 0.72, C, { pillar: false, max: two ? 2.1 : 1.6, r: Math.min(innerWidth, 460) * (two ? 0.44 : 0.38) });
    P2FX.gather(c[0], c[1], C, 0.45); S('charge', 0.28, { cut: 0.9 });
    at(0.05, () => fam.b(p, C, c, T, row, m));
    at(0.45, () => fam.r(p, C, c, T, row, m));
    at(0.85, () => { fam.f(p, C, c, T, row, m); if (!lite) T.forEach(t => RCP.accent(p, t[0], t[1], 2)); });
    at(1.2, () => { P2FX.ring(m[0], m[1], C, { r: Math.hypot(innerWidth, innerHeight) * 0.6, w: 10, dur: 0.6 }); P2FX.edge(C[0], 0.3, 0.6); });
    if (two) {   // TRUE Ultimate: space cracks, and the release comes a second time
      at(0.3, () => P2FX.spaceCrack(m[0], m[1], C));
      at(1.15, () => fam.r(p, C, c, T, row, m));
      at(1.5, () => { fam.f(p, C, c, T, row, m); P2FX.ring(m[0], m[1], C, { r: Math.hypot(innerWidth, innerHeight) * 0.7, w: 14, dur: 0.7 }); FX.shake(14); });
    }
    return two ? 1850 : 1350;
  }


  // ---- attacking skills: the same weapon finisher, small, around the foe that is hit (first foe: release + finish; others: finish) ----
  function skill(u, x, y, first) {
    const p = RCP.profile(u), C = palOf(u), fam = F[p.fam] || F.slash, s0 = (() => { try { const e = elOf(u); return e ? center(e) : [x, y + 220]; } catch (e) { return [x, y + 220]; } })();
    const row = { left: x - 95, right: x + 95, top: y - 75, bottom: y + 75, width: 190, height: 150 }, T = [[x, y]], m = [x, y];
    const quiet = fn => { const vk = VK, sh0 = FX.shake, fl0 = FX.flash; VK = 0.5; FX.shake = k => sh0.call(FX, (k || 0) * 0.35); FX.flash = (a, c) => fl0.call(FX, (a || 0) * 0.4, c);
      try { fn(); } catch (e) {} finally { VK = vk; FX.shake = sh0; FX.flash = fl0; } };
    if (first) quiet(() => fam.r(p, C, s0, T, row, m));
    setTimeout(() => quiet(() => fam.f(p, C, s0, T, row, m)), first ? 260 : 60);
  }

  // ---- support skills (heal / shield / buff): a blessing in the spirit's own style on each ally it reaches ----
  const supMotif = p => { const f = p.fam;
    if (f === 'cast') return 'm_' + MAGIC_K(p);
    if (f === 'time') return 'time'; if (f === 'mirror') return 'mirror'; if (f === 'ghost' || f === 'erase') return 'veil';
    if (f === 'song' || f === 'bell') return 'song'; if (f === 'wing' || p.acc === 'feather') return 'wing';
    if (/^(slash|heavy|iai|dual|thrust|lance)$/.test(f)) return 'blade'; if (/^(claw|bite|horn|body|breath|fist)$/.test(f)) return 'beast';
    if (/^(shot|cannon|beam)$/.test(f) || p.acc === 'mech') return 'mech'; if (/^(thread|chain|whip)$/.test(f)) return 'thread';
    return 'spiral'; };
  const MAGIC_K = p => ({ feather: 'holy', holy: 'holy', star: 'star', flame: 'flame', fox: 'foxfire', flower: 'petal', water: 'tide', dream: 'dream', blood: 'blood', undead: 'grave', dragon: 'gale' })[p.acc]
    || ({ fire: 'flame', water: 'tide', wind: 'gale', earth: 'petal', dark: 'grave', light: 'holy' })[p.at] || 'holy';
  const SUP = {
    song: (C, x, y) => { for (let i = 0; i < 3; i++) P2FX.ring(x, y - 10, C, { r: 70, w: 2, tilt: 0.5, dur: 0.6, delay: i * 0.12 }); P2FX.burst(x, y, C, { n: 8, t: 'core', speed: 60, ay: -120, life: 1, s: 2.4, wob: [3, 20] }); },
    wing: (C, x, y, p) => { P2FX.arc(x - 18, y - 10, 50, PI * 0.6, PI * 1.45, C, { w: 9, dur: 0.5 }); P2FX.arc(x + 18, y - 10, 50, PI * 0.4, -PI * 0.45, C, { w: 9, dur: 0.5 });
      P2FX.burst(x, y - 60, C, { n: 8, t: 'feather', c: p.dark ? '45,35,60' : '250,246,255', add: false, speed: 50, ay: 70, life: 1.3, s: 5, wob: [3, 30], r: 30 }); },
    blade: (C, x, y) => { P2FX.line(x - 34, y - 70, x + 34, y + 20, C, { w: 4, dur: 0.4, head: 4, len: 9, glow: 3 }); P2FX.line(x + 34, y - 70, x - 34, y + 20, C, { w: 4, dur: 0.4, head: 4, len: 9, glow: 3, delay: 0.06 }); P2FX.glowAt(x, y - 25, C, { s: 26, dur: 0.4, core: 1, delay: 0.1 }); },
    beast: (C, x, y) => { P2FX.ring(x, y + 20, C, { r: 70, w: 8, tilt: 0.35, dur: 0.5 }); P2FX.burst(x, y + 30, 'earth', { n: 8, t: 'mist', c: '150,130,110', add: false, speed: 90, life: 0.7, s: 10 }); P2FX.burst(x, y, C, { n: 10, t: 'streak', dir: -PI / 2, spread: 0.6, speed: 260, life: 0.4, s: 2 }); },
    mech: (C, x, y) => { const r = 44; for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI, b = (i + 1) / 6 * 2 * PI; P2FX.line(x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(b) * r, y + Math.sin(b) * r, 'gold', { w: 2.5, dur: 0.5, head: 5, len: 9, glow: 3, delay: i * 0.03 }); } P2FX.burst(x, y, 'gold', { n: 8, t: 'streak', speed: 200, life: 0.35, s: 1.6 }); },
    thread: (C, x, y) => { for (let i = 0; i < 3; i++) P2FX.arc(x, y - 10 + i * 8, 40 + i * 6, i * 2, i * 2 + 2 * PI - 0.6, C, { w: 2, tilt: 0.4, dur: 0.55, delay: i * 0.08 }); },
    time: (C, x, y) => { P2FX.ring(x, y, C, { r: 50, w: 2, dur: 0.7 }); P2FX.line(x, y, x, y - 36, 'light', { w: 2.5, dur: 0.6, head: 5, len: 9 }); P2FX.line(x, y, x + 24, y, 'light', { w: 3, dur: 0.6, head: 5, len: 9 }); },
    mirror: (C, x, y) => { P2FX.burst(x, y, 'ice', { n: 10, t: 'shard', speed: 90, life: 0.8, s: 4 }); P2FX.ring(x, y, C, { r: 56, w: 3, fill: 1, dur: 0.5 }); },
    veil: (C, x, y) => { P2FX.burst(x, y + 20, C, { n: 10, t: 'mist', speed: 40, ay: -60, life: 1, s: 14, r: 24 }); P2FX.glowAt(x, y, C, { s: 34, dur: 0.6 }); },
    spiral: (C, x, y) => { for (let i = 0; i < 10; i++) { const a = i * 0.9; P2FX.glowAt(x + Math.cos(a) * 34, y + 30 - i * 9, C, { s: 14, dur: 0.45, core: 1, delay: i * 0.04 }); } },
    m_holy: (C, x, y) => { [[0, -60], [0, 50], [-36, -10], [36, -10]].forEach(([dx, dy], k) => P2FX.line(x, y - 10, x + dx, y - 10 + dy, 'light', { w: 4, dur: 0.45, head: 5, len: 9, glow: 3, delay: k > 1 ? 0.06 : 0 })); },
    m_star: (C, x, y) => { for (let i = 0; i < 6; i++) P2FX.glowAt(x + R(-40, 40), y + R(-60, 20), C, { s: 14, dur: 0.5, core: 1, delay: i * 0.06 }); },
    m_flame: (C, x, y) => P2FX.burst(x, y + 30, 'fire', { n: 14, t: 'core', c: '255,190,80', speed: 60, ay: -200, life: 0.9, s: 2.4, r: 30 }),
    m_foxfire: (C, x, y) => { for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; P2FX.glowAt(x + Math.cos(a) * 44, y + Math.sin(a) * 22, C, { s: 22, core: 1, dur: 0.6, delay: i * 0.05 }); } },
    m_petal: (C, x, y) => P2FX.burst(x, y - 50, 'soul', { n: 20, t: 'feather', c: '255,170,205', add: false, speed: 70, ay: 60, life: 1.3, s: 6, wob: [4, 40], r: 40 }),
    m_tide: (C, x, y) => { P2FX.ring(x, y + 30, 'water', { r: 64, w: 5, tilt: 0.35 }); P2FX.burst(x, y + 30, 'water', { n: 10, t: 'core', c: '220,245,255', dir: -PI / 2, spread: 0.7, speed: 220, ay: 600, life: 0.7, s: 2.4 }); },
    m_dream: (C, x, y) => { for (let i = 0; i < 6; i++) P2FX.ring(x + R(-36, 36), y + R(-40, 20), C, { r: R(8, 16), w: 1.6, dur: 0.6, delay: i * 0.06 }); },
    m_blood: (C, x, y) => P2FX.ring(x, y, ['200,20,40', '255,80,90', '110,0,20', '255,200,200'], { r: 58, w: 4, fill: 1 }),
    m_grave: (C, x, y) => P2FX.burst(x, y + 20, C, { n: 8, t: 'mist', speed: 30, ay: -80, life: 1, s: 12 }),
    m_gale: (C, x, y) => { for (let i = 0; i < 3; i++) P2FX.arc(x, y + 30 - i * 22, 26 + i * 10, i, i + 2 * PI - 0.8, 'wind', { w: 4, tilt: 0.35, dur: 0.45, delay: i * 0.06 }); },
  };
  function support(u, x, y, kind) {
    const p = RCP.profile(u), C = palOf(u), f = SUP[supMotif(p)] || SUP.spiral;
    try { f(C, x, y, p); if (kind === 'shield') P2FX.ring(x, y, C, { r: 62, w: 3, tilt: 0.9, dur: 0.6, delay: 0.1 }); } catch (e) {}
  }
  // ---- 絆奥義 / 宿縁奥義 (Bond / Fated Ultimate): two colours that twine (bond) or clash (rivals) on their way ----
  function bond(u, q, rival) {
    const a = elOf(u), b = elOf(q), fr = document.querySelector('#tw-e'); if (!a || !b || !fr) return;
    const A = center(a), B = center(b), r = fr.getBoundingClientRect(), m = [r.left + r.width / 2, r.top + r.height * 0.55], CA = palOf(u), CB = palOf(q);
    if (rival) {   // rivals: their lights cross and strike sparks before they hit together
      const X = [(A[0] + B[0]) / 2, Math.min(A[1], B[1]) - 90];
      P2FX.line(A[0], A[1], X[0], X[1], CA, { w: 8, dur: 0.3, head: 4 }); P2FX.line(B[0], B[1], X[0], X[1], CB, { w: 8, dur: 0.3, head: 4 });
      setTimeout(() => { P2FX.burst(X[0], X[1], CA, { n: 20, t: 'streak', speed: 600, life: 0.35, s: 2.5 }); P2FX.burst(X[0], X[1], CB, { n: 20, t: 'streak', speed: 600, life: 0.35, s: 2.5 }); S('clash', 0.5); }, 300);
      setTimeout(() => { P2FX.line(X[0], X[1], m[0] - 20, m[1], CA, { w: 12, dur: 0.3, head: 4 }); P2FX.line(X[0], X[1], m[0] + 20, m[1], CB, { w: 12, dur: 0.3, head: 4 }); }, 420);
    } else {        // bonds: two lights spiral around each other and land as one
      for (let i = 0; i <= 10; i++) { const f = i / 10, x0 = A[0] + (m[0] - A[0]) * f, y0 = A[1] + (m[1] - A[1]) * f, x1 = B[0] + (m[0] - B[0]) * f, y1 = B[1] + (m[1] - B[1]) * f, w = Math.sin(f * PI * 3) * 26;
        P2FX.glowAt(x0 + w, y0, CA, { s: 14, dur: 0.35, delay: f * 0.5 }); P2FX.glowAt(x1 - w, y1, CB, { s: 14, dur: 0.35, delay: f * 0.5 }); }
      setTimeout(() => { P2FX.ring(m[0], m[1], CA, { r: r.width * 0.5, w: 6 }); P2FX.ring(m[0], m[1], CB, { r: r.width * 0.42, w: 4, delay: 0.08 }); S('heal', 0.32, { rate: 0.9, cut: 0.8 }); }, 520);
    }
  }
  return { run, bond, skill, support, supMotif, active, F, MAGIC, magicOf, get families() { return Object.keys(F); } };
})();
