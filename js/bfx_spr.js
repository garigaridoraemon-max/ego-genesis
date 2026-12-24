'use strict';
// ============================================================================
//  EGO GENESIS — sprite-sheet effects (hand-drawn animation frames from
//  ぴぽや / pipoya.net free battle effects), layered on top of the coded
//  particle effects of bfx.js / bfx_sk.js / bfx_sig.js.
//  - element layer: slashes, hit bursts and spell bursts per element
//  - skill layer: one recipe per skill kind (crosses for judgement, hearts and
//    kisses for charm, clockwork for haste, ...)
//  - spirit layer: white "w_" sheets are tinted at runtime in each spirit's own
//    colours, and the shapes / angles / sizes are seeded by the spirit's id,
//    so no two spirits cast alike; Ultimates stack several layers in sequence.
//  Own canvas above #bfx, additive blending, idle when nothing plays.
// ============================================================================
const SPR = (() => {
  // name: [frames, cell px, columns]
  const SPEC = {"s_fire":[9,176,9],"s_water":[9,176,9],"s_wind":[9,176,9],"s_light":[9,176,9],"s_dark":[9,176,9],"s_phys":[9,176,9],"s_earth":[9,176,9],"b_fire":[10,176,5],"b_water":[10,176,5],"b_wind":[10,176,5],"b_light":[10,176,5],"b_dark":[10,176,5],"b_earth":[10,176,5],"u_fire":[10,224,5],"u_water":[10,256,5],"u_wind":[10,256,5],"u_light":[10,256,5],"u_dark":[10,224,5],"u_earth":[10,224,5],"heal":[10,224,5],"circle":[15,288,5],"star":[15,144,5],
    "w_fl1":[10,192,5],"w_fl2":[10,192,5],"w_fl3":[10,192,5],"w_fl4":[10,192,5],"w_orb":[10,160,5],"w_vsl":[6,192,6],"w_star":[15,144,5],"w_heart":[20,128,5],"w_spark":[10,160,5],
    "x_cross2":[10,224,5],"x_cross3":[10,224,5],"x_cross4":[10,224,5],"x_kiss":[15,224,5],"x_spike":[10,224,5],"x_clk1":[15,200,5],"x_clk2":[20,200,5],"x_clk3":[15,200,5],"x_candy":[15,224,5],"x_coin":[10,128,5],
    "n_ice":[6,224,5],"n_mand":[6,224,5],"n_kal":[7,224,5],"n_orb":[24,176,5],"n_sonar":[15,176,5],"n_claw":[14,192,5],"n_aura":[12,192,5],"n_swords":[6,224,5],"n_beam":[20,224,5],"n_spir":[14,192,5],"n_pspir":[16,192,5],"n_flower":[15,192,5],"n_elec":[25,192,5],"n_pillar":[18,192,5],"n_leaf":[10,224,5],"n_leaf2":[10,224,5]};
  const ELS = ['fire', 'water', 'wind', 'earth', 'light', 'dark'];
  const IMG = {}, TINT = new Map(), L = []; let GA = 1;
  let cv, g, W = 0, H = 0, D = 1, on = false, loading = false;
  function load() { if (loading) return; loading = true;
    Object.keys(SPEC).forEach((k, i) => setTimeout(() => { const im = new Image(); im.decoding = 'async'; im.onload = () => { IMG[k] = im; }; im.src = 'assets/fx/' + k + '.webp'; }, i * 45)); }
  function resize() { if (!cv) return; D = Math.min(window.EG_LITE ? 1.25 : 2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  function init() { if (cv) return; cv = document.createElement('canvas'); cv.id = 'bspr'; cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;z-index:9;pointer-events:none'; document.body.appendChild(cv); g = cv.getContext('2d'); resize(); addEventListener('resize', resize); if (!on) cv.style.display = 'none'; }
  // a sheet recoloured in one spirit's colour: multiply by the colour, keep the alpha, then lay a little of the white core back on top
  function tinted(name, c) { const key = name + '|' + c; let t = TINT.get(key); if (t) return t; const im = IMG[name]; if (!im) return null;
    t = document.createElement('canvas'); t.width = im.naturalWidth; t.height = im.naturalHeight; const x = t.getContext('2d');
    x.drawImage(im, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = `rgb(${c})`; x.fillRect(0, 0, t.width, t.height);
    x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.32; x.drawImage(im, 0, 0);
    if (TINT.size > 60) TINT.delete(TINT.keys().next().value); TINT.set(key, t); return t; }
  // play(name, x, y, {size, dur, rot, flip, delay, a, sy, tint:'r,g,b', over:true})
  function play(name, x, y, o = {}) { const sp = SPEC[name]; if (!sp) return; init(); load(); if (!IMG[name]) return;
    const src = o.tint ? tinted(name, o.tint) : IMG[name]; if (!src) return;
    L.push({ src, x, y, sp, size: o.size || sp[1], dur: o.dur || 0.5, rot: o.rot || 0, flip: !!o.flip, t0: performance.now() / 1000 + (o.delay || 0), a: (o.a == null ? 1 : o.a) * GA, sy: o.sy || 1, over: !!o.over });
    if (!on) { on = true; cv.style.display = ''; requestAnimationFrame(frame); } }
  function frame(now) { const t = now / 1000; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    for (let i = 0; i < L.length; i++) { const s = L[i], f = (t - s.t0) / s.dur; if (f < 0 || f >= 1) continue;
      const [n, c, cols] = s.sp, k = Math.min(n - 1, Math.floor(f * n));
      g.globalCompositeOperation = s.over ? 'source-over' : 'screen';
      g.save(); g.globalAlpha = s.a; g.translate(s.x, s.y); if (s.rot) g.rotate(s.rot); g.scale(s.flip ? -1 : 1, s.sy);
      g.drawImage(s.src, (k % cols) * c, Math.floor(k / cols) * c, c, c, -s.size / 2, -s.size / 2, s.size, s.size); g.restore(); }
    for (let i = L.length - 1; i >= 0; i--) if (t - L[i].t0 >= L[i].dur) L.splice(i, 1);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    if (L.length) requestAnimationFrame(frame); else { on = false; g.clearRect(0, 0, W, H); cv.style.display = 'none'; } }
  const elk = el => ELS.includes(el) ? el : el === 'gold' ? 'light' : el === 'heal' ? 'wind' : el === 'guard' ? 'water' : null;
  const R = (a, b) => a + Math.random() * (b - a);
  const hash = s => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pk = (r, l) => l[Math.floor(r() * l.length)];
  const FL = ['w_fl1', 'w_fl2', 'w_fl3', 'w_fl4'];
  const BIG = { fire: 'u_fire', water: 'u_water', wind: 'u_wind', earth: 'u_earth', light: 'u_light', dark: 'u_dark' };

  // ---- per-skill style: colours from the skill's theme (SKTH), shapes seeded by spirit id + skill
  function style(u, idx, th) { const S = !th && typeof SIGFX !== 'undefined' && u && u.ch ? SIGFX.sig(u.ch) : null, el = (th && th.el) || elk(u && u.attr) || 'light';
    const r = rng(hash(u && u.ch ? u.ch.id : 'x') * 31 + (idx || 0) * 977 + 5);
    const c = th ? th.pal : S ? S.c : ['255,220,140', '255,245,210', '255,255,255', '255,255,255'];
    return { r, el, th, c, c0: c[0], c1: c[1], fl: pk(r, FL), fl2: pk(r, FL), rot: (r() - 0.5) * 1.2, flip: r() < 0.5, sz: 0.9 + r() * 0.3, big: BIG[el] }; }
  const pts = ctx => ctx.T && ctx.T.length ? ctx.T : ctx.A || [];
  const each = (P, fn) => P.forEach((p, i) => fn(p[0], p[1], i));
  const fl = (st, x, y, d = 0, k = 1, c) => play(st.fl, x, y, { size: 200 * st.sz * k, dur: 0.6, rot: st.rot, flip: st.flip, delay: d, tint: c || st.c0 });
  const orb = (st, x, y, d = 0, k = 1, c) => play('w_orb', x, y, { size: 150 * k, dur: 0.45, delay: d, tint: c || st.c0 });
  const spark = (st, x, y, d = 0, k = 1, c) => play('w_spark', x, y, { size: 170 * k, dur: 0.7, delay: d, tint: c || st.c1 });
  const starB = (st, x, y, d = 0, k = 1, c) => play('w_star', x, y, { size: 150 * k, dur: 0.65, delay: d, tint: c || st.c1 });
  const vsl = (st, x, y, d = 0, rot = 0, k = 1, c) => play('w_vsl', x, y, { size: 200 * k, dur: 0.32, rot, delay: d, tint: c || st.c0 });
  const clk = (n, x, y, d = 0, k = 1, a = 0.85, tint) => play(n, x, y, { size: 170 * k, dur: 0.95, delay: d, a, sy: 0.9, tint });
  // ---- one landing per THEME: what a skill of that theme looks like where it lands (k = size, P = theme palette)
  const TL = {
    fire: (st, x, y, d, k) => { play('u_fire', x, y, { size: 210 * k, dur: 0.6, delay: d, rot: st.rot * 0.4, flip: st.flip }); orb(st, x, y, d + 0.08, 0.6 * k, '255,150,60'); },
    'fire:v': (st, x, y, d, k, P) => { fl(st, x, y, d, 1.05 * k, P[0]); fl(st, x, y + 8, d + 0.1, 0.8 * k, P[1]); },
    ice: (st, x, y, d, k) => { play('n_ice', x, y, { size: 230 * k, dur: 0.5, delay: d, a: 0.8 }); play('u_water', x, y, { size: 210 * k, dur: 0.65, delay: d + 0.06 }); spark(st, x, y, d + 0.14, 0.8 * k, '210,245,255'); },
    water: (st, x, y, d, k, P) => { play('n_pillar', x, y - 10, { size: 220 * k, dur: 0.75, delay: d, tint: P[0], a: 0.9 }); play('b_water', x, y, { size: 180 * k, dur: 0.5, delay: d + 0.1 }); },
    thunder: (st, x, y, d, k) => { play('n_elec', x, y, { size: 210 * k, dur: 0.7, delay: d, tint: '235,240,255', rot: 1.571 }); vsl(st, x, y - 10, d, 1.571, 1.2 * k, '255,248,200'); spark(st, x, y, d + 0.08, 0.9 * k, '255,236,150'); orb(st, x, y, d + 0.04, 0.6 * k, '200,220,255'); },
    'thunder:v': (st, x, y, d, k, P) => { play('n_elec', x, y, { size: 210 * k, dur: 0.7, delay: d, tint: P[0], rot: 1.571 }); vsl(st, x, y - 10, d, 1.571, 1.2 * k, P[3]); spark(st, x, y, d + 0.08, 0.9 * k, P[1]); orb(st, x, y, d + 0.04, 0.7 * k, P[0]); },
    wind: (st, x, y, d, k, P) => { play('u_wind', x, y, { size: 220 * k, dur: 0.55, delay: d, flip: st.flip, tint: P[0] }); play('n_leaf', x, y, { size: 180 * k, dur: 0.5, delay: d + 0.08, tint: P[1], a: 0.6 }); },
    earth: (st, x, y, d, k) => { play('b_earth', x, y, { size: 200 * k, dur: 0.5, delay: d }); fl(st, x, y + 10, d + 0.1, 0.8 * k, '235,180,95'); },
    holy: (st, x, y, d, k) => { play('x_cross4', x, y - 6, { size: 165 * k, dur: 0.8, delay: d, a: 0.9 }); play('n_mand', x, y, { size: 190 * k, dur: 0.55, delay: d + 0.05, tint: '255,235,170', a: 0.7 }); play('w_star', x, y, { size: 130 * k, dur: 0.5, delay: d + 0.1, tint: '255,246,225', a: 0.85 }); },
    star: (st, x, y, d, k, P) => { starB(st, x, y, d, 1.2 * k, P[0]); play('n_spir', x, y, { size: 180 * k, dur: 0.7, delay: d + 0.05, tint: P[0], a: 0.8 }); play('w_star', x, y, { size: 150 * k, dur: 0.65, delay: d + 0.14, a: 0.8, tint: P[1] }); },
    moon: (st, x, y, d, k) => { play('n_mand', x, y, { size: 210 * k, dur: 0.65, delay: d, tint: '255,228,150' }); play('u_wind', x, y, { size: 180 * k, dur: 0.6, delay: d + 0.06, tint: '255,220,130', a: 0.55 }); starB(st, x, y, d + 0.15, 0.7 * k, '210,215,255'); },
    rainbow: (st, x, y, d, k, P) => { P.forEach((c, j) => play('n_kal', x + (j - 1.5) * 26 * k, y - 8 + (j % 2) * 16, { size: 130 * k, dur: 0.55, delay: d + j * 0.07, tint: c, a: 0.6 })); spark(st, x, y, d + 0.2, 0.9 * k, P[1]); },
    dark: (st, x, y, d, k) => { play('u_dark', x, y, { size: 210 * k, dur: 0.6, delay: d, rot: st.rot * 0.4 }); play('b_dark', x, y, { size: 150 * k, dur: 0.45, delay: d + 0.1 }); },
    void: (st, x, y, d, k, P) => { play('n_kal', x, y, { size: 210 * k, dur: 0.6, delay: d, tint: P[1] }); orb(st, x, y, d + 0.1, 1 * k, P[2]); orb(st, x, y, d + 0.2, 0.6 * k, P[0]); },
    spirit: (st, x, y, d, k, P) => { play('n_mand', x, y, { size: 200 * k, dur: 0.6, delay: d, tint: P[0] }); fl(st, x, y, d + 0.08, 0.8 * k, P[1]); },
    blood: (st, x, y, d, k) => { play('n_claw', x, y, { size: 210 * k, dur: 0.55, delay: d, tint: '255,60,80' }); play('x_spike', x, y, { size: 190 * k, dur: 0.6, delay: d + 0.08 }); },
    poison: (st, x, y, d, k) => { play('n_pspir', x, y, { size: 180 * k, dur: 0.7, delay: d, tint: '170,110,255', a: 0.85 }); orb(st, x, y, d + 0.1, 0.9 * k, '170,110,255'); orb(st, x, y - 10, d + 0.22, 0.7 * k, '140,240,110'); },
    dream: (st, x, y, d, k, P) => { play('n_pspir', x, y, { size: 200 * k, dur: 0.85, delay: d, tint: P[0], a: 0.8 }); starB(st, x, y, d + 0.1, 0.8 * k, P[1]); play('n_mand', x, y, { size: 160 * k, dur: 0.6, delay: d + 0.05, tint: P[1], a: 0.5 }); },
    love: (st, x, y, d, k, P) => { play('n_pspir', x, y, { size: 200 * k, dur: 0.8, delay: d }); play('x_kiss', x, y, { size: 200 * k, dur: 0.85, delay: d + 0.05 }); play('w_heart', x, y - 10, { size: 130 * k, over: true, dur: 0.85, delay: d + 0.12, tint: P[0] }); },
    sound: (st, x, y, d, k, P) => { play('n_sonar', x, y, { size: 230 * k, dur: 0.8, delay: d, tint: P[0] }); play('n_sonar', x, y, { size: 160 * k, dur: 0.7, delay: d + 0.18, tint: P[1], a: 0.8 }); starB(st, x, y, d + 0.1, 0.7 * k, P[0]); },
    time: (st, x, y, d, k, P) => { clk('x_clk1', x, y, d, 1 * k); play('n_spir', x, y, { size: 160 * k, dur: 0.7, delay: d + 0.1, tint: P[0], a: 0.7 }); },
    money: (st, x, y, d, k, P) => { play('n_spir', x, y, { size: 200 * k, dur: 0.7, delay: d }); play('n_kal', x, y, { size: 150 * k, dur: 0.6, delay: d + 0.08, a: 0.8, tint: P[0] }); },
    crystal: (st, x, y, d, k, P) => { play('n_kal', x, y, { size: 220 * k, dur: 0.6, delay: d, tint: P[0] }); spark(st, x, y, d + 0.12, 0.9 * k, P[1]); },
    flower: (st, x, y, d, k, P) => { play('n_flower', x, y, { size: 220 * k, dur: 0.8, delay: d }); fl(st, x, y, d + 0.08, 0.8 * k, P[0]); },
    nature: (st, x, y, d, k, P) => { play('n_leaf', x, y, { size: 210 * k, dur: 0.55, delay: d }); fl(st, x, y, d + 0.08, 0.8 * k, P[0]); },
    steel: (st, x, y, d, k) => { play('s_phys', x, y, { size: 190 * k, dur: 0.32, delay: d, rot: st.rot }); vsl(st, x, y, d + 0.08, -st.rot, 1 * k, '220,235,255'); spark(st, x, y, d + 0.12, 0.6 * k, '230,240,255'); },
    ki: (st, x, y, d, k) => { play('n_spir', x, y, { size: 200 * k, dur: 0.65, delay: d }); orb(st, x, y, d + 0.06, 1 * k, '255,210,110'); },
    sword: (st, x, y, d, k, P) => { const e = elk(st.u && st.u.attr) || 'phys'; play('s_' + e, x, y, { size: 190 * k, dur: 0.32, delay: d, rot: st.rot }); vsl(st, x, y, d + 0.08, -st.rot - 0.6, 1 * k, P[0]); },
    shield: (st, x, y, d, k, P) => { play('n_aura', x, y + 20, { size: 200 * k, dur: 0.8, delay: d, tint: P[0] }); clk('x_clk3', x, y, d + 0.06, 0.9 * k, 0.8); },
    heal: (st, x, y, d, k) => { play('heal', x, y - 10, { size: 180 * k, dur: 0.75, delay: d, a: 0.85 }); play('n_leaf2', x, y, { size: 150 * k, dur: 0.6, delay: d + 0.1, tint: '150,255,190', a: 0.5 }); },
  };
  TL['fire:b'] = TL['fire:g'] = TL['fire:v'];
  const MAGIC = /^(holy|star|moon|rainbow|dark|void|spirit|dream|love|sound|time|money|crystal|shield|heal)$/;
  // land a theme object (from SKTH.make) at x,y: primary full size, secondary smaller and a beat later
  function land(th, x, y, d = 0, k = 1, st, am = 1) { if (!th) return; st = st || style(null, 0, th); const g0 = GA;
    try { const [a, b] = th.list; GA = g0 * am; (TL[a] || TL.holy)(st, x, y, d, k, th.th[0].pal);
      GA = g0 * am * 0.75; if (b && b !== a && TL[b]) TL[b](st, x + 6, y - 6, d + 0.12, k * 0.65, th.th[1].pal); } finally { GA = g0; } }
  // small kind accents that keep the mechanic readable — always drawn in the skill's theme colours
  const KA = {
    pierce: (st, c) => each(pts(c), (x, y, i) => vsl(st, x, y, 0.08 + i * 0.05, 1.571, 1.25)),
    cleave: (st, c) => each(pts(c), (x, y, i) => { vsl(st, x, y, 0.06 + i * 0.04, 0.8, 1.2); vsl(st, x, y, 0.14 + i * 0.04, -0.8, 1.2, st.c1); }),
    rand: (st, c) => { const P = pts(c); for (let k = 0; k < 4; k++) { const p = P[k % P.length]; if (!p) return; vsl(st, p[0] + R(-14, 14), p[1] + R(-14, 14), 0.08 + k * 0.1, R(-1, 1), 0.85); } },
    execute: (st, c) => each(pts(c), (x, y, i) => { vsl(st, x, y, 0.3, 0.7, 1.4); vsl(st, x, y, 0.38, -0.7, 1.4, st.c1); }),
    ark: (st, c) => { const r = c.mine; if (r) clk('x_clk3', r.left + r.width / 2, r.top + r.height / 2, 0.05, 2.1, 0.55, st.c0); },
    ward: (st, c) => { if (!st.th || !st.th.list.includes('shield')) each(pts(c), (x, y, i) => clk('x_clk3', x, y, 0.2 + i * 0.05, 0.75, 0.5, st.c0)); },
    revive: (st, c) => each(pts(c), (x, y) => play('x_cross4', x, y - 20, { size: 190, dur: 0.9, delay: 0.3, tint: st.c0 })),
  };
  KA.bulwark = KA.ward; KA.halve = KA.ark;
  function skill(u, idx, ctx) { if (!u || !ctx) return; const sk = (u.sk || [])[idx], kind = sk && sk.k;
    const th = ctx.thm || (typeof SKTH !== 'undefined' ? SKTH.sk(u, sk) : null), st = style(u, idx, th); st.u = u;
    if (th) each(pts(ctx), (x, y, i) => land(th, x, y, 0.1 + i * 0.07, 1, st, 0.85));
    if (KA[kind]) KA[kind](st, ctx);
    if (ctx.big && ctx.c) fl(st, ctx.c[0], ctx.c[1], 0, 0.9, st.c1); }
  // Ultimate: (magic themes) a rune clock under the foe row, a flurry of the theme on every target, then a giant burst of it
  function ult(u, ctx, two, ms) { if (!u || !ctx || !ctx.row) return;
    const th = ctx.thm || (typeof SKTH !== 'undefined' ? SKTH.ult(u, two) : null), st = style(u, two ? 99 : 77, th), r = st.r; st.u = u;
    const row = ctx.row, cx = row.left + row.width / 2, cy = row.top + row.height / 2, T = pts(ctx), z = Math.min(W || innerWidth, 440), ms1 = (ms || 1350) / 1000;
    const a = th ? th.list[0] : 'holy';
    if (MAGIC.test(a)) play(a === 'time' ? 'x_clk1' : a === 'shield' ? 'x_clk3' : pk(r, ['x_clk2', 'circle']), cx, cy + 10, { size: z * 1.0, dur: ms1 * 0.9, a: 0.6, sy: 0.85, tint: st.c0 });
    if (ctx.c) fl(st, ctx.c[0], ctx.c[1], 0.05, 1.2, st.c1);
    each(T, (x, y, i) => land(th, x, y, 0.55 + i * 0.09, 1.1, st));
    const bd = ms1 * 0.78; land(th, cx, cy, bd, z / 235, st, 0.85);
    const UX = { sword: 'n_swords', steel: 'n_swords', holy: 'n_swords', fire: 'n_beam', ki: 'n_beam', thunder: 'n_elec', 'thunder:v': 'n_elec', water: 'n_pillar', crystal: 'n_pillar', flower: 'n_flower', love: 'n_pspir', sound: 'n_sonar', money: 'n_spir', star: 'n_spir', void: 'n_orb', spirit: 'n_mand', moon: 'n_mand' }, ux = UX[a];
    if (ux) play(ux, cx, cy - 10, { size: z * (ux === 'n_swords' ? 0.8 : 0.85), dur: ux === 'n_orb' ? 1.1 : 0.85, delay: bd - (ux === 'n_swords' ? 0.25 : 0.05), tint: /n_(elec|pillar|mand|sonar)/.test(ux) ? st.c0 : undefined, a: 0.9 });
    starB(st, cx, cy, bd + 0.05, z / 200); spark(st, cx, cy, bd + 0.15, z / 200);
    if (two) { land(th, cx, cy, bd + 0.3, z / 140, st); each(T, (x, y, i) => land(th, x, y, bd + 0.2 + i * 0.07, 1.25, st)); } }
  // theme of a coded-effect key ('t_…' keys come from SKTH)
  const thOf = el => typeof el === 'string' && el[0] === 't' && el[1] === '_' && typeof SKTH !== 'undefined' ? SKTH.get(el) : null;
  const BASE = /^(fire|water|wind|earth|dark|holy)$/;
  const api = {
    SPEC, play, load, init, skill, ult, land,
    slash(x, y, el, i = 0) { const th = thOf(el), k = th ? th.el : elk(el), tint = th && !BASE.test(th.list[0]) ? th.pal[0] : undefined;
      play('s_' + (k || 'phys'), x, y, { size: 168, dur: 0.3, rot: R(-0.5, 0.5) + (i % 3 === 2 ? 1.2 : 0), flip: i % 2 === 1, a: k ? 1 : 0.9, tint }); },
    hit(x, y, el, big) { const th = thOf(el);
      if (th) { const st = style(null, 0, th); if (big) land(th, x + R(-6, 6), y + R(-6, 6), 0, 0.7, st, 0.55); else { orb(st, x + R(-6, 6), y + R(-6, 6), 0, 0.8); spark(st, x, y, 0.03, 0.55); } return; }
      const k = elk(el) || (el === 'red' ? 'fire' : null);
      if (!k) { const P = typeof BFX !== 'undefined' && BFX.PAL[el]; if (P) { play('w_orb', x + R(-6, 6), y + R(-6, 6), { size: big ? 180 : 120, dur: big ? 0.5 : 0.4, tint: P[0] }); if (big) play('w_star', x, y, { size: 150, dur: 0.55, delay: 0.05, tint: P[1] }); } return; }
      play('b_' + k, x + R(-6, 6), y + R(-6, 6), { size: big ? 190 : 130, dur: big ? 0.5 : 0.4, a: el === 'red' ? 0.7 : 1 });
      if (big) play('w_star', x, y, { size: 140, dur: 0.55, a: 0.75, delay: 0.05, tint: '255,246,225' }); },
    spell(el, x, y, big) { const th = thOf(el); if (th) { land(th, x, y - 6, 0, big ? 1.3 : 1.05, null, 0.7); return; }
      const k = elk(el); if (!k) return; if (k === 'light') { TL.holy(style(null, 0, null), x, y - 6, 0, big ? 1.3 : 1.05); return; } play('u_' + k, x, y - (k === 'earth' ? 0 : 6), { size: big ? 300 : 220, dur: big ? 0.75 : 0.6, rot: k === 'fire' || k === 'dark' || k === 'earth' ? R(-0.3, 0.2) : 0 }); },
    heal(x, y, big) { play('heal', x, y - 10, { size: big ? 220 : 160, dur: 0.75, a: 0.85 }); },
    wide(x, y, el) { const th = thOf(el), z = Math.min(W || innerWidth, 420);
      if (th) { land(th, x, y, 0, z / 280); land(th, x - 80, y + 10, 0.12, 0.85); land(th, x + 80, y + 10, 0.2, 0.85); return; }
      const k = elk(el); if (!k) return; if (k === 'light') { const st = style(null, 0, null); TL.holy(st, x, y, 0, z / 300); TL.holy(st, x - 80, y + 10, 0.12, 0.75); TL.holy(st, x + 80, y + 10, 0.2, 0.75); return; } play('u_' + k, x, y, { size: z * 0.72, dur: 0.85, a: 0.85 });
      play('u_' + k, x - 80, y + 10, { size: 170, dur: 0.7, delay: 0.12, flip: true, a: 0.85 }); play('u_' + k, x + 80, y + 10, { size: 170, dur: 0.7, delay: 0.2, a: 0.85 }); },
  };
  // hook into the coded effects so every existing call gets the sprite layer too
  if (typeof BFX !== 'undefined') {
    const o = { slash: BFX.slash, impact: BFX.impact, spell: BFX.spell, heal: BFX.heal, shatter: BFX.shatter, burstRing: BFX.burstRing, init: BFX.init };
    // effect sheets (~4.7MB) are only needed for summons and battles: start fetching them after the player's
    // second tap (leaving the title), so the title music and screen get the bandwidth first. play() still loads on demand.
    BFX.init = (...a) => { o.init(...a); init(); let n = 0; const tap = () => { if (++n < 2) return; removeEventListener('pointerdown', tap); setTimeout(load, 1500); }; addEventListener('pointerdown', tap); };
    BFX.slash = (x, y, el, i) => { o.slash(x, y, el, i); api.slash(x, y, el, i); };
    BFX.impact = (x, y, el, big) => { o.impact(x, y, el, big); api.hit(x, y, el, big); };
    // a themed key draws the theme's coded element shape in the theme's colours (a thunder skill never borrows fire)
    BFX.spell = (el, x, y, big, P) => { const th = thOf(el); if (th) o.spell(th.el, x, y, big, th.pal); else o.spell(el, x, y, big, P); api.spell(el, x, y, big); };
    BFX.heal = (x, y) => { o.heal(x, y); api.heal(x, y); };
    BFX.shatter = (x, y) => { o.shatter(x, y); play('w_star', x, y, { size: 240, dur: 0.6, a: 0.85, tint: '255,246,225' }); play('w_spark', x, y, { size: 220, dur: 0.7, delay: 0.08, a: 0.8, tint: '255,236,190' }); };
    BFX.burstRing = (x, y, el, r1) => { o.burstRing(x, y, el, r1); api.wide(x, y, el); };
  }
  // per-skill and per-Ultimate layers (sprites + sounds), riding on the spirit choreography of bfx_sig.js
  if (typeof SIGFX !== 'undefined') {
    const os = SIGFX.skill, ou = SIGFX.ult, HAS = typeof SKTH !== 'undefined';
    SIGFX.skill = (u, idx, ctx) => { const sk = (u.sk || [])[idx]; if (HAS && ctx && !ctx.thm) { ctx.thm = SKTH.sk(u, sk); ctx.sig = ctx.thm.sig; }
      const v = os(u, idx, ctx); try { skill(u, idx, ctx);
      if (typeof SFX !== 'undefined' && SFX.skillK) SFX.skillK(sk && sk.k, u.ch.id, u.attr, idx, !!(ctx && ctx.big), ctx && ctx.thm); } catch (e) {} return v; };
    SIGFX.ult = (u, ctx, two) => { if (HAS && ctx && !ctx.thm) { ctx.thm = SKTH.ult(u, two); ctx.sig = ctx.thm.sig; }
      const ms = ou(u, ctx, two); try { ult(u, ctx, two, ms); if (typeof SFX !== 'undefined' && SFX.ultSig) SFX.ultSig(u.ch.id, u.attr, !!two, ms, ctx && ctx.thm); } catch (e) {} return ms; };
  }
  return api;
})();
