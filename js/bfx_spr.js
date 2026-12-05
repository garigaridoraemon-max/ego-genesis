'use strict';
// ============================================================================
//  EGO GENESIS — sprite-sheet effects (hand-drawn animation frames from
//  ぴぽや / pipoya.net free battle effects), layered on top of the coded
//  particle effects of bfx.js / bfx_sk.js / bfx_sig.js.
//  - element layer: slashes, hit bursts and spell bursts per element
//  - skill layer: one recipe per skill kind (crosses for judgement, hearts and
//    kisses for charm, clockwork for haste, coins for gambles, ...)
//  - spirit layer: white "w_" sheets are tinted at runtime in each spirit's own
//    colours, and the shapes / angles / sizes are seeded by the spirit's id,
//    so no two spirits cast alike; Ultimates stack several layers in sequence.
//  Own canvas above #bfx, additive blending, idle when nothing plays.
// ============================================================================
const SPR = (() => {
  // name: [frames, cell px, columns]
  const SPEC = {"s_fire":[9,176,9],"s_water":[9,176,9],"s_wind":[9,176,9],"s_light":[9,176,9],"s_dark":[9,176,9],"s_phys":[9,176,9],"s_earth":[9,176,9],"b_fire":[10,176,5],"b_water":[10,176,5],"b_wind":[10,176,5],"b_light":[10,176,5],"b_dark":[10,176,5],"b_earth":[10,176,5],"u_fire":[10,224,5],"u_water":[10,256,5],"u_wind":[10,256,5],"u_light":[10,256,5],"u_dark":[10,224,5],"u_earth":[10,224,5],"heal":[10,224,5],"circle":[15,288,5],"star":[15,144,5],
    "w_fl1":[10,192,5],"w_fl2":[10,192,5],"w_fl3":[10,192,5],"w_fl4":[10,192,5],"w_orb":[10,160,5],"w_vsl":[6,192,6],"w_star":[15,144,5],"w_heart":[20,128,5],"w_spark":[10,160,5],
    "x_cross2":[10,224,5],"x_cross3":[10,224,5],"x_cross4":[10,224,5],"x_kiss":[15,224,5],"x_spike":[10,224,5],"x_clk1":[15,200,5],"x_clk2":[20,200,5],"x_clk3":[15,200,5],"x_candy":[15,224,5],"x_coin":[10,128,5]};
  const ELS = ['fire', 'water', 'wind', 'earth', 'light', 'dark'];
  const IMG = {}, TINT = new Map(), L = [];
  let cv, g, W = 0, H = 0, D = 1, on = false, loading = false;
  function load() { if (loading) return; loading = true;
    Object.keys(SPEC).forEach((k, i) => setTimeout(() => { const im = new Image(); im.decoding = 'async'; im.onload = () => { IMG[k] = im; }; im.src = 'assets/fx/' + k + '.webp'; }, i * 45)); }
  function resize() { if (!cv) return; D = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  function init() { if (cv) return; cv = document.createElement('canvas'); cv.id = 'bspr'; cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;z-index:9;pointer-events:none'; document.body.appendChild(cv); g = cv.getContext('2d'); resize(); addEventListener('resize', resize); }
  // a sheet recoloured in one spirit's colour: multiply by the colour, keep the alpha, then lay a little of the white core back on top
  function tinted(name, c) { const key = name + '|' + c; let t = TINT.get(key); if (t) return t; const im = IMG[name]; if (!im) return null;
    t = document.createElement('canvas'); t.width = im.naturalWidth; t.height = im.naturalHeight; const x = t.getContext('2d');
    x.drawImage(im, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = `rgb(${c})`; x.fillRect(0, 0, t.width, t.height);
    x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.32; x.drawImage(im, 0, 0);
    if (TINT.size > 60) TINT.delete(TINT.keys().next().value); TINT.set(key, t); return t; }
  // play(name, x, y, {size, dur, rot, flip, delay, a, sy, tint:'r,g,b', over:true})
  function play(name, x, y, o = {}) { const sp = SPEC[name]; if (!sp) return; init(); load(); if (!IMG[name]) return;
    const src = o.tint ? tinted(name, o.tint) : IMG[name]; if (!src) return;
    L.push({ src, x, y, sp, size: o.size || sp[1], dur: o.dur || 0.5, rot: o.rot || 0, flip: !!o.flip, t0: performance.now() / 1000 + (o.delay || 0), a: o.a == null ? 1 : o.a, sy: o.sy || 1, over: !!o.over });
    if (!on) { on = true; requestAnimationFrame(frame); } }
  function frame(now) { const t = now / 1000; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    for (let i = 0; i < L.length; i++) { const s = L[i], f = (t - s.t0) / s.dur; if (f < 0 || f >= 1) continue;
      const [n, c, cols] = s.sp, k = Math.min(n - 1, Math.floor(f * n));
      g.globalCompositeOperation = s.over ? 'source-over' : 'lighter';
      g.save(); g.globalAlpha = s.a; g.translate(s.x, s.y); if (s.rot) g.rotate(s.rot); g.scale(s.flip ? -1 : 1, s.sy);
      g.drawImage(s.src, (k % cols) * c, Math.floor(k / cols) * c, c, c, -s.size / 2, -s.size / 2, s.size, s.size); g.restore(); }
    for (let i = L.length - 1; i >= 0; i--) if (t - L[i].t0 >= L[i].dur) L.splice(i, 1);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    if (L.length) requestAnimationFrame(frame); else { on = false; g.clearRect(0, 0, W, H); } }
  const elk = el => ELS.includes(el) ? el : el === 'gold' ? 'light' : el === 'heal' ? 'wind' : el === 'guard' ? 'water' : null;
  const R = (a, b) => a + Math.random() * (b - a);
  const hash = s => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pk = (r, l) => l[Math.floor(r() * l.length)];
  const FL = ['w_fl1', 'w_fl2', 'w_fl3', 'w_fl4'];
  const BIG = { fire: 'u_fire', water: 'u_water', wind: 'u_wind', earth: 'u_earth', light: 'u_light', dark: 'u_dark' };

  // ---- per-spirit style: colours from its art palette (SIGFX), shapes seeded by its id
  function style(u, idx) { const S = (typeof SIGFX !== 'undefined' && u && u.ch) ? SIGFX.sig(u.ch) : null, el = elk(u && u.attr) || 'light';
    const r = rng(hash(u && u.ch ? u.ch.id : 'x') * 31 + (idx || 0) * 977 + 5);
    const c = S ? S.c : ['255,220,140', '255,245,210', '255,255,255', '255,255,255'];
    return { r, el, c0: c[0], c1: c[1], fl: pk(r, FL), fl2: pk(r, FL), rot: (r() - 0.5) * 1.2, flip: r() < 0.5, sz: 0.9 + r() * 0.3, big: BIG[el] }; }
  const pts = ctx => ctx.T && ctx.T.length ? ctx.T : ctx.A || [];
  const each = (P, fn) => P.forEach((p, i) => fn(p[0], p[1], i));
  const fl = (st, x, y, d = 0, k = 1, c) => play(st.fl, x, y, { size: 200 * st.sz * k, dur: 0.6, rot: st.rot, flip: st.flip, delay: d, tint: c || st.c0 });
  const orb = (st, x, y, d = 0, k = 1, c) => play('w_orb', x, y, { size: 150 * k, dur: 0.45, delay: d, tint: c || st.c0 });
  const spark = (st, x, y, d = 0, k = 1, c) => play('w_spark', x, y, { size: 170 * k, dur: 0.7, delay: d, tint: c || st.c1 });
  const starB = (st, x, y, d = 0, k = 1, c) => play('w_star', x, y, { size: 150 * k, dur: 0.65, delay: d, tint: c || st.c1 });
  const vsl = (st, x, y, d = 0, rot = 0, k = 1, c) => play('w_vsl', x, y, { size: 200 * k, dur: 0.32, rot, delay: d, tint: c || st.c0 });
  const clk = (n, x, y, d = 0, k = 1, a = 0.85) => play(n, x, y, { size: 170 * k, dur: 0.95, delay: d, a, sy: 0.9 });
  // one recipe per skill kind (ctx: c caster, T foes, A allies, row / mine rects, big)
  const K = {
    hit: (st, c) => each(pts(c), (x, y, i) => { vsl(st, x, y, 0.1 + i * 0.05, st.rot); orb(st, x, y, 0.16 + i * 0.05); }),
    pierce: (st, c) => each(pts(c), (x, y, i) => { vsl(st, x, y, 0.1 + i * 0.05, 1.571, 1.25); spark(st, x, y, 0.18 + i * 0.05); }),
    cleave: (st, c) => each(pts(c), (x, y, i) => { play('s_' + st.el, x, y, { size: 200, dur: 0.32, delay: 0.08 + i * 0.04, rot: st.rot }); play('s_' + st.el, x, y, { size: 200, dur: 0.32, delay: 0.16 + i * 0.04, rot: -st.rot, flip: true }); orb(st, x, y, 0.2, 0.8); }),
    rand: (st, c) => { const P = pts(c); for (let k = 0; k < 4; k++) { const p = P[k % P.length]; if (!p) return; vsl(st, p[0] + R(-14, 14), p[1] + R(-14, 14), 0.08 + k * 0.1, R(-1, 1), 0.9); orb(st, p[0], p[1], 0.12 + k * 0.1, 0.7); } },
    aoe: (st, c) => { each(pts(c), (x, y, i) => fl(st, x, y, 0.1 + i * 0.07)); },
    nova: (st, c) => { each(pts(c), (x, y, i) => { play(st.big, x, y, { size: 230, dur: 0.6, delay: 0.1 + i * 0.06 }); starB(st, x, y, 0.2 + i * 0.06); }); },
    blaze: (st, c) => each(pts(c), (x, y, i) => { fl(st, x, y, 0.1 + i * 0.07, 1.1, '255,130,50'); fl(st, x, y + 10, 0.22 + i * 0.07, 0.9, st.c0); }),
    burn: (st, c) => each(pts(c), (x, y, i) => { play('u_fire', x, y, { size: 200, dur: 0.6, delay: 0.1 + i * 0.06, rot: st.rot, flip: st.flip }); orb(st, x, y, 0.2, 0.7, '255,150,60'); }),
    tide: (st, c) => each(pts(c), (x, y, i) => { play('u_water', x, y, { size: 220, dur: 0.6, delay: 0.1 + i * 0.06, tint: st.c0 }); fl(st, x, y + 8, 0.2 + i * 0.06, 0.8, '120,200,255'); }),
    gale: (st, c) => each(pts(c), (x, y, i) => { play('u_wind', x, y, { size: 220, dur: 0.55, delay: 0.1 + i * 0.06, flip: i % 2 === 1, tint: st.c0 }); }),
    erode: (st, c) => each(pts(c), (x, y, i) => { fl(st, x, y, 0.1 + i * 0.06, 1, '235,180,95'); play('x_spike', x, y + 10, { size: 170, dur: 0.6, delay: 0.18 + i * 0.06, a: 1 }); }),
    flash: (st, c) => each(pts(c), (x, y, i) => { play('u_light', x, y, { size: 220, dur: 0.55, delay: 0.1 + i * 0.05 }); starB(st, x, y, 0.15); }),
    poison: (st, c) => each(pts(c), (x, y, i) => { orb(st, x, y, 0.1 + i * 0.06, 1, '170,110,255'); orb(st, x, y - 10, 0.25 + i * 0.06, 0.7, '140,240,110'); }),
    blood: (st, c) => each(pts(c), (x, y, i) => { play('x_spike', x, y, { size: 210, dur: 0.6, delay: 0.1 + i * 0.06 }); vsl(st, x, y, 0.15 + i * 0.06, st.rot, 1, '255,70,90'); }),
    drain: (st, c) => { each(pts(c), (x, y, i) => { play('x_spike', x, y, { size: 190, dur: 0.6, delay: 0.1 + i * 0.06 }); orb(st, x, y, 0.12 + i * 0.06, 0.9, '255,60,100'); }); if (c.c) orb(st, c.c[0], c.c[1], 0.45, 1, '255,90,120'); },
    execute: (st, c) => each(pts(c), (x, y, i) => { play('x_spike', x, y, { size: 250, dur: 0.6, delay: 0.08 + i * 0.06 }); orb(st, x, y, 0.1 + i * 0.06, 1.2, '255,60,80'); vsl(st, x, y, 0.2, 0.7, 1.4); vsl(st, x, y, 0.28, -0.7, 1.4); }),
    gamble: (st, c) => each(pts(c), (x, y, i) => { for (let k = 0; k < 3; k++) play('x_coin', x + (k - 1) * 30, y - 10 - k * 8, { size: 90, over: true, dur: 0.6, delay: 0.08 + k * 0.08 + i * 0.05 }); starB(st, x, y, 0.3, 1, '255,220,120'); }),
    dream: (st, c) => each(pts(c), (x, y, i) => { play('x_candy', x, y, { size: 200, over: true, dur: 0.9, delay: 0.1 + i * 0.07, a: 0.9 }); }),
    stun: (st, c) => each(pts(c), (x, y, i) => { play('u_light', x, y, { size: 200, dur: 0.5, delay: 0.1 + i * 0.05 }); }),
    stunAll: (st, c) => each(pts(c), (x, y, i) => { play('u_light', x, y, { size: 220, dur: 0.5, delay: 0.06 + i * 0.08 }); spark(st, x, y, 0.2); }),
    freeze: (st, c) => each(pts(c), (x, y, i) => { play('u_water', x, y, { size: 220, dur: 0.65, delay: 0.1 + i * 0.06 }); }),
    weak: (st, c) => each(pts(c), (x, y, i) => { play('x_spike', x, y + 10, { size: 170, dur: 0.55, delay: 0.1 + i * 0.05 }); orb(st, x, y, 0.12 + i * 0.05, 0.8, '160,90,255'); }),
    silence: (st, c) => each(pts(c), (x, y, i) => { orb(st, x, y, 0.1 + i * 0.05, 0.9, '150,120,220'); spark(st, x, y, 0.2, 0.8, '200,190,255'); }),
    mark: (st, c) => each(pts(c), (x, y, i) => { starB(st, x, y, 0.1 + i * 0.05, 1.2); clk('x_clk2', x, y, 0.05 + i * 0.05, 0.9, 0.7); }),
    blind: (st, c) => each(pts(c), (x, y, i) => { play('u_light', x, y, { size: 190, dur: 0.45, delay: 0.1 + i * 0.05, a: 0.8 }); orb(st, x, y, 0.25, 0.8, '120,90,200'); }),
    charm: (st, c) => each(pts(c), (x, y, i) => { play('x_kiss', x, y, { size: 220, dur: 0.85, delay: 0.08 + i * 0.06 }); play('w_heart', x, y - 10, { size: 140, over: true, dur: 0.85, delay: 0.15 + i * 0.06, tint: st.c0 }); }),
    judge: (st, c) => each(pts(c), (x, y, i) => { play('x_cross2', x, y - 10, { size: 230, dur: 0.8, delay: 0.08 + i * 0.07 }); }),
    heal: (st, c) => each(pts(c), (x, y, i) => { play('heal', x, y - 10, { size: 180, dur: 0.75, delay: 0.08 + i * 0.05, a: 0.85 }); spark(st, x, y, 0.15, 1, '140,255,180'); }),
    healAll: (st, c) => each(pts(c), (x, y, i) => { play('x_cross3', x, y, { size: 200, dur: 0.85, delay: 0.06 + i * 0.07 }); spark(st, x, y, 0.2, 1, '140,255,180'); }),
    full: (st, c) => each(pts(c), (x, y, i) => { play('x_cross4', x, y, { size: 220, dur: 0.9, delay: 0.06 + i * 0.07 }); }),
    revive: (st, c) => each(pts(c), (x, y, i) => { play('x_cross3', x, y, { size: 240, dur: 0.95, delay: 0.05 }); play('x_cross4', x, y - 20, { size: 200, dur: 0.9, delay: 0.25 }); }),
    dispel: (st, c) => each(pts(c), (x, y, i) => { play('x_cross4', x, y, { size: 180, dur: 0.7, delay: 0.08 + i * 0.05, a: 0.85 }); spark(st, x, y, 0.15); }),
    ward: (st, c) => each(pts(c), (x, y, i) => clk('x_clk3', x, y, 0.05 + i * 0.06, 0.95)),
    bulwark: (st, c) => each(pts(c), (x, y, i) => { clk('x_clk3', x, y, 0.05 + i * 0.06, 1.05); spark(st, x, y, 0.2); }),
    ark: (st, c) => { const r = c.mine; if (r) clk('x_clk3', r.left + r.width / 2, r.top + r.height / 2, 0.05, 2.1, 0.8); each(pts(c), (x, y, i) => spark(st, x, y, 0.25 + i * 0.05)); },
    halve: (st, c) => each(pts(c), (x, y, i) => { play('x_spike', x, y, { size: 200, dur: 0.6, delay: 0.1 + i * 0.05 }); orb(st, x, y, 0.2, 1, '200,160,255'); }),
    taunt: (st, c) => { if (c.c) { orb(st, c.c[0], c.c[1], 0.05, 1.3, '255,90,90'); play('s_phys', c.c[0], c.c[1], { size: 180, dur: 0.3, delay: 0.1 }); } },
    buffAll: (st, c) => each(pts(c), (x, y, i) => { fl(st, x, y + 10, 0.06 + i * 0.06, 0.8, st.c1); spark(st, x, y - 10, 0.15 + i * 0.06); }),
    rage: (st, c) => { if (c.c) { fl(st, c.c[0], c.c[1], 0.02, 1.3, '255,80,60'); fl(st, c.c[0], c.c[1], 0.15, 1.1, st.c0); } },
    recharge: (st, c) => each(pts(c), (x, y, i) => { clk('x_clk1', x, y, 0.05 + i * 0.06, 1); }),
    haste: (st, c) => each(pts(c), (x, y, i) => { clk('x_clk1', x, y, 0.04 + i * 0.05, 0.9); play('u_wind', x, y, { size: 180, dur: 0.5, delay: 0.15, tint: st.c0, a: 0.8 }); }),
    foresee: (st, c) => { const r = c.mine; if (r) clk('x_clk2', r.left + r.width / 2, r.top + r.height / 2, 0.05, 2, 0.8); },
    vanish: (st, c) => { if (c.c) { spark(st, c.c[0], c.c[1], 0.02, 1.3); starB(st, c.c[0], c.c[1], 0.1, 1.1); } },
  };
  function skill(u, idx, ctx) { if (!u || !ctx) return; const sk = (u.sk || [])[idx], kind = sk && sk.k, st = style(u, idx);
    const fn = K[kind] || (st.r() < 0.5 ? K.aoe : K.hit); fn(st, ctx);
    if (ctx.big && ctx.c) fl(st, ctx.c[0], ctx.c[1], 0, 0.9, st.c1); }
  // Ultimate: a seeded rune clock under the foe row, a flurry on every target, then a giant burst in the spirit's own colours
  function ult(u, ctx, two, ms) { if (!u || !ctx || !ctx.row) return; const st = style(u, two ? 99 : 77), r = st.r, row = ctx.row, cx = row.left + row.width / 2, cy = row.top + row.height / 2, T = pts(ctx), z = Math.min(W || innerWidth, 440);
    const ms1 = (ms || 1350) / 1000;
    play(pk(r, ['x_clk1', 'x_clk2', 'x_clk3', 'circle']), cx, cy + 10, { size: z * 1.0, dur: ms1 * 0.9, a: 0.7, sy: 0.85 });
    if (ctx.c) fl(st, ctx.c[0], ctx.c[1], 0.05, 1.2, st.c1);
    const fin = Math.floor(r() * 4);
    each(T, (x, y, i) => { const d = 0.55 + i * 0.09;
      if (fin === 0) { vsl(st, x, y, d, 0.7, 1.4); vsl(st, x, y, d + 0.08, -0.7, 1.4); }
      else if (fin === 1) fl(st, x, y, d, 1.2);
      else if (fin === 2) play('x_cross2', x, y - 10, { size: 230, dur: 0.75, delay: d });
      else { orb(st, x, y, d, 1.3); starB(st, x, y, d + 0.1, 1.2); } });
    const boom = pk(r, ['big', 'fl', 'tint']), bd = ms1 * 0.78;
    if (boom === 'big') play(st.big, cx, cy, { size: z * 1.25, dur: 0.95, delay: bd });
    else if (boom === 'fl') { fl(st, cx, cy, bd, z / 140); fl(st, cx, cy, bd + 0.1, z / 170, st.c1); }
    else play(pk(r, ['u_water', 'u_wind']), cx, cy, { size: z * 1.25, dur: 0.95, delay: bd, tint: st.c0 });
    starB(st, cx, cy, bd + 0.05, z / 110); spark(st, cx, cy, bd + 0.15, z / 120);
    if (two) { play(st.big, cx, cy, { size: z * 1.5, dur: 1.1, delay: bd + 0.3 }); each(T, (x, y, i) => { fl(st, x, y, bd + 0.2 + i * 0.07, 1.3, st.c1); }); play('x_cross4', cx, cy, { size: z * 0.9, dur: 1, delay: bd + 0.45, a: 0.8 }); } }
  const api = {
    SPEC, play, load, init, skill, ult,
    slash(x, y, el, i = 0) { const k = elk(el); play('s_' + (k || 'phys'), x, y, { size: 168, dur: 0.3, rot: R(-0.5, 0.5) + (i % 3 === 2 ? 1.2 : 0), flip: i % 2 === 1, a: k ? 1 : 0.9 }); },
    hit(x, y, el, big) { const k = elk(el) || (el === 'red' ? 'fire' : null);
      if (!k) { const P = typeof BFX !== 'undefined' && BFX.PAL[el]; if (P) { play('w_orb', x + R(-6, 6), y + R(-6, 6), { size: big ? 180 : 120, dur: big ? 0.5 : 0.4, tint: P[0] }); if (big) play('w_star', x, y, { size: 150, dur: 0.55, delay: 0.05, tint: P[1] }); } return; }
      play('b_' + k, x + R(-6, 6), y + R(-6, 6), { size: big ? 190 : 130, dur: big ? 0.5 : 0.4, a: el === 'red' ? 0.7 : 1 });
      if (big) play('star', x, y, { size: 150, dur: 0.55, a: 0.8, delay: 0.05 }); },
    spell(el, x, y, big) { const k = elk(el); if (!k) return; play('u_' + k, x, y - (k === 'earth' ? 0 : 6), { size: big ? 300 : 220, dur: big ? 0.75 : 0.6, rot: k === 'fire' || k === 'dark' || k === 'earth' ? R(-0.3, 0.2) : 0 }); },
    heal(x, y, big) { play('heal', x, y - 10, { size: big ? 220 : 160, dur: 0.75, a: 0.85 }); },
    wide(x, y, el) { const k = elk(el); if (!k) return; play('u_' + k, x, y, { size: Math.min(W || innerWidth, 420) * 1.05, dur: 0.85 });
      play('u_' + k, x - 80, y + 10, { size: 220, dur: 0.7, delay: 0.12, flip: true }); play('u_' + k, x + 80, y + 10, { size: 220, dur: 0.7, delay: 0.2 }); },
  };
  // hook into the coded effects so every existing call gets the sprite layer too
  if (typeof BFX !== 'undefined') {
    const o = { slash: BFX.slash, impact: BFX.impact, spell: BFX.spell, heal: BFX.heal, shatter: BFX.shatter, burstRing: BFX.burstRing, init: BFX.init };
    BFX.init = (...a) => { o.init(...a); init(); setTimeout(load, 2500); };
    BFX.slash = (x, y, el, i) => { o.slash(x, y, el, i); api.slash(x, y, el, i); };
    BFX.impact = (x, y, el, big) => { o.impact(x, y, el, big); api.hit(x, y, el, big); };
    BFX.spell = (el, x, y, big) => { o.spell(el, x, y, big); api.spell(el, x, y, big); };
    BFX.heal = (x, y) => { o.heal(x, y); api.heal(x, y); };
    BFX.shatter = (x, y) => { o.shatter(x, y); play('u_light', x, y, { size: 260, dur: 0.6, a: 0.9 }); play('star', x, y, { size: 200, dur: 0.7, delay: 0.1 }); };
    BFX.burstRing = (x, y, el, r1) => { o.burstRing(x, y, el, r1); api.wide(x, y, el); };
  }
  // per-skill and per-Ultimate layers (sprites + recorded voices), riding on the spirit choreography of bfx_sig.js
  if (typeof SIGFX !== 'undefined') {
    const os = SIGFX.skill, ou = SIGFX.ult;
    SIGFX.skill = (u, idx, ctx) => { const v = os(u, idx, ctx); try { skill(u, idx, ctx); const sk = (u.sk || [])[idx];
      if (typeof SFX !== 'undefined' && SFX.skillK) SFX.skillK(sk && sk.k, u.ch.id, u.attr, idx, !!(ctx && ctx.big)); } catch (e) {} return v; };
    SIGFX.ult = (u, ctx, two) => { const ms = ou(u, ctx, two); try { ult(u, ctx, two, ms); if (typeof SFX !== 'undefined' && SFX.ultSig) SFX.ultSig(u.ch.id, u.attr, !!two, ms); } catch (e) {} return ms; };
  }
  return api;
})();
