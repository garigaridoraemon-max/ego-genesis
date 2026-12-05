'use strict';
// ============================================================================
//  EGO GENESIS — one signature effect per skill kind. Each recipe draws its
//  spell, then returns how long (ms) to wait before the hits land.
//  ctx: { c:[x,y] caster, T:[[x,y]] foes hit, A:[[x,y]] allies touched,
//         row: rect of the target row, mine: rect of own row, el, big, P }
// ============================================================================
const SKFX = (() => {
  const { part, shape, glow, R, pick, jag, ease } = BFX, PAL = BFX.PAL;
  const col = (ctx, i = 0) => (PAL[ctx.el] || PAL.gold)[i];
  // skill theme (SKTH): its palette replaces the fixed element colours, its shape replaces the fixed element forms
  const tp = (ctx, d) => (ctx.thm && ctx.thm.pal) || PAL[d] || PAL.gold;
  const ef = (ctx, d, x, y, big) => ctx.thm ? BFX.spell(ctx.thm.key, x, y, big) : BFX[d](x, y, big);
  const emb = ctx => ctx.thm && ctx.thm.el !== 'fire' ? 'dot' : 'ember';
  const isT = (ctx, k) => !ctx.thm || ctx.thm.list.includes(k);
  const mid = r => [r.left + r.width / 2, r.top + r.height / 2];
  const draw = (fn, max, o = {}) => shape(Object.assign({ t: 'draw', fn, max }, o));

  // ---- primitives ----
  function spear(x0, y0, x1, y1, c, w = 10, max = 0.45) { // thrusting beam with a white core
    draw((g, f) => { const k = ease(Math.min(1, f / 0.25)), a = f < 0.25 ? 1 : 1 - (f - 0.25) / 0.75, ex = x0 + (x1 - x0) * k * 1.25, ey = y0 + (y1 - y0) * k * 1.25;
      g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      for (const [lw, cc, al] of [[w * 3, c, 0.3], [w, c, 0.9], [w * 0.35, '255,255,255', 1]]) { g.globalAlpha = a * al; g.strokeStyle = `rgba(${cc},1)`; g.lineWidth = lw * (1 - f * 0.6); g.beginPath(); g.moveTo(x0, y0); g.lineTo(ex, ey); g.stroke(); } }, max); }
  function reticle(x, y, c, max = 0.9) {
    draw((g, f) => { const r = 70 - 40 * ease(Math.min(1, f / 0.5)), a = f < 0.7 ? 1 : 1 - (f - 0.7) / 0.3; g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.strokeStyle = `rgba(${c},1)`; g.lineWidth = 2.5;
      g.beginPath(); g.arc(x, y, r, 0, 6.283); g.stroke(); g.beginPath(); g.arc(x, y, r * 0.55, 0, 6.283); g.stroke();
      for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2 + f * 2; g.beginPath(); g.moveTo(x + Math.cos(an) * r * 0.7, y + Math.sin(an) * r * 0.7); g.lineTo(x + Math.cos(an) * r * 1.35, y + Math.sin(an) * r * 1.35); g.stroke(); } }, max); }
  function hexDome(x, y, c, r = 64, max = 0.9) {
    draw((g, f) => { const k = ease(Math.min(1, f / 0.3)), a = f < 0.6 ? 1 : 1 - (f - 0.6) / 0.4; g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * 0.9; g.strokeStyle = `rgba(${c},1)`; g.lineWidth = 1.6;
      const R0 = r * k; for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 6 + ring * 6; i++) { const an = i / (6 + ring * 6) * 6.283, d = R0 * (0.3 + ring * 0.32), hx = x + Math.cos(an) * d, hy = y + Math.sin(an) * d * 0.9, hr = R0 * 0.16;
        g.beginPath(); for (let j = 0; j <= 6; j++) { const b = j / 6 * 6.283 + Math.PI / 6; g.lineTo(hx + Math.cos(b) * hr, hy + Math.sin(b) * hr); } g.stroke(); }
      g.globalAlpha = a * 0.25; g.drawImage(glow(c), x - R0 * 1.2, y - R0 * 1.2, R0 * 2.4, R0 * 2.4); }, max); }
  function chains(x, y, c, max = 0.9) {
    draw((g, f) => { const a = f < 0.75 ? 1 : 1 - (f - 0.75) / 0.25, k = ease(Math.min(1, f / 0.35)); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.strokeStyle = `rgba(${c},1)`; g.lineWidth = 2.2;
      for (const [ang, len] of [[0.5, 1], [-0.5, 1], [2.6, 1], [-2.6, 1]]) { const sx = x + Math.cos(ang) * 120, sy = y + Math.sin(ang) * 120, ex = sx + (x - sx) * k, ey = sy + (y - sy) * k, n = 9;
        for (let i = 0; i < n; i++) { const f0 = i / n, cx = sx + (ex - sx) * f0, cy = sy + (ey - sy) * f0; g.beginPath(); g.ellipse(cx, cy, 6, 3.4, Math.atan2(ey - sy, ex - sx) + (i % 2 ? Math.PI / 2 : 0) * 0.4, 0, 6.283); g.stroke(); } } }, max); }
  function seal(x, y, c, max = 1) { // rune circle closing in
    draw((g, f, k, t) => { const r = 90 - 52 * ease(Math.min(1, f / 0.55)), a = f < 0.75 ? 1 : 1 - (f - 0.75) / 0.25; g.globalCompositeOperation = 'lighter'; g.translate(x, y); g.rotate(t * 3); g.globalAlpha = a; g.strokeStyle = `rgba(${c},1)`; g.lineWidth = 2;
      g.beginPath(); g.arc(0, 0, r, 0, 6.283); g.stroke(); g.beginPath(); for (let j = 0; j <= 5; j++) { const an = j * 6.283 * 2 / 5 - Math.PI / 2; g.lineTo(Math.cos(an) * r * 0.86, Math.sin(an) * r * 0.86); } g.stroke();
      for (let j = 0; j < 10; j++) { const an = j / 10 * 6.283; g.save(); g.translate(Math.cos(an) * r * 1.14, Math.sin(an) * r * 1.14); g.rotate(an); g.strokeRect(-3, -5, 6, 10); g.restore(); } }, max); }
  function cyclone(x, y, c, h = 170, max = 1.0) {
    draw((g, f, k, t) => { const a = f < 0.15 ? f / 0.15 : f > 0.7 ? 1 - (f - 0.7) / 0.3 : 1; g.globalCompositeOperation = 'lighter'; g.lineWidth = 2;
      for (let i = 0; i < 26; i++) { const y0 = y + 40 - i / 26 * h, w = 14 + i * 2.6, ph = t * 14 + i * 0.7; g.globalAlpha = a * (0.35 + 0.5 * (i % 3 === 0)); g.strokeStyle = `rgba(${i % 2 ? c : '255,255,255'},1)`;
        g.beginPath(); g.ellipse(x + Math.sin(ph * 0.3) * 6, y0, w, w * 0.22, 0, ph % 6.283, ph % 6.283 + 3.6); g.stroke(); } }, max); }
  function spikes(x, y, c, n = 7, max = 0.9, w = 90) { // crystals / rocks rising from the ground
    const S = Array.from({ length: n }, (_, i) => ({ dx: (i / (n - 1) - 0.5) * w * 2 + R(-8, 8), h: R(40, 90) * (1 - Math.abs(i / (n - 1) - 0.5)) + 30, w: R(8, 15), d: R(0, 0.12) }));
    draw((g, f) => { const a = f < 0.7 ? 1 : 1 - (f - 0.7) / 0.3; g.globalCompositeOperation = 'lighter';
      for (const s of S) { const k = ease(Math.max(0, Math.min(1, (f - s.d) / 0.22))), bx = x + s.dx, by = y + 40, top = by - s.h * k;
        g.globalAlpha = a * 0.85; const gr = g.createLinearGradient(0, by, 0, top); gr.addColorStop(0, `rgba(${c},0.2)`); gr.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = gr;
        g.beginPath(); g.moveTo(bx - s.w, by); g.lineTo(bx, top); g.lineTo(bx + s.w, by); g.closePath(); g.fill(); g.globalAlpha = a; g.strokeStyle = `rgba(${c},1)`; g.lineWidth = 1.2; g.stroke(); } }, max); }
  function wall(r, c, max = 1) { // horizontal barrier in front of a row
    draw((g, f, k, t) => { const a = f < 0.2 ? f / 0.2 : f > 0.7 ? 1 - (f - 0.7) / 0.3 : 1, y = r.top - 6, h = r.height + 12; g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * 0.5;
      const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, `rgba(${c},0.0)`); gr.addColorStop(0.5, `rgba(${c},0.5)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(r.left - 10, y, r.width + 20, h);
      g.globalAlpha = a; g.strokeStyle = `rgba(${c},1)`; g.lineWidth = 1.2; for (let i = 0; i < 14; i++) { const xx = r.left + ((i / 14 + t * 0.3) % 1) * r.width; g.beginPath(); g.moveTo(xx, y); g.lineTo(xx + 20, y + h); g.stroke(); } }, max); }
  function speedLines(x, y, c = '255,255,255', max = 0.5, n = 34) {
    const L = Array.from({ length: n }, () => ({ a: R(0, 6.283), w: R(0.004, 0.014), r0: R(0.22, 0.4) }));
    draw((g, f) => { const W = BFX.W, H = BFX.H, Rr = Math.hypot(W, H), a = f < 0.2 ? f / 0.2 : 1 - (f - 0.2) / 0.8; g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * 0.55; g.fillStyle = `rgba(${c},1)`;
      for (const l of L) { g.beginPath(); g.moveTo(x + Math.cos(l.a - l.w) * Rr, y + Math.sin(l.a - l.w) * Rr); g.lineTo(x + Math.cos(l.a) * Rr * l.r0, y + Math.sin(l.a) * Rr * l.r0); g.lineTo(x + Math.cos(l.a + l.w) * Rr, y + Math.sin(l.a + l.w) * Rr); g.closePath(); g.fill(); } }, max); }
  function screenWave(x, y, c, max = 0.8) { shape({ t: 'ring', x, y, r0: 20, r1: Math.hypot(BFX.W, BFX.H), w: 26, c, max }); shape({ t: 'ring', x, y, r0: 10, r1: Math.hypot(BFX.W, BFX.H) * 0.8, w: 10, c: '255,255,255', max: max * 0.8, delay: 0.06 }); }
  function scales(x, y, max = 1.1) { // judgement: golden balance in the sky
    draw((g, f) => { const a = f < 0.2 ? f / 0.2 : f > 0.75 ? 1 - (f - 0.75) / 0.25 : 1, tilt = Math.sin(f * 9) * 0.25 * (1 - f); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.strokeStyle = 'rgba(255,220,130,1)'; g.lineWidth = 3;
      g.translate(x, Math.max(130, y - 120)); g.beginPath(); g.moveTo(0, -30); g.lineTo(0, 50); g.stroke(); g.rotate(tilt); g.beginPath(); g.moveTo(-70, 0); g.lineTo(70, 0); g.stroke();
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 70, 0); g.lineTo(s * 52, 36); g.moveTo(s * 70, 0); g.lineTo(s * 88, 36); g.stroke(); g.beginPath(); g.ellipse(s * 70, 38, 22, 6, 0, 0, 3.14); g.stroke(); }
      g.globalAlpha = a * 0.4; g.drawImage(glow('255,220,130'), -110, -80, 220, 160); }, max); }
  function hearts(x, y, n = 14) { for (let i = 0; i < n; i++) draw((g, f, k) => { const a = 1 - f, s = 7 + f * 6; g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.fillStyle = 'rgba(255,120,200,1)';
      const px = k.px + Math.sin(f * 8 + k.ph) * 16, py = k.py - f * 110; g.beginPath(); g.moveTo(px, py + s * 0.3); g.bezierCurveTo(px, py - s * 0.4, px - s, py - s * 0.4, px - s, py + s * 0.2); g.bezierCurveTo(px - s, py + s * 0.8, px, py + s, px, py + s * 1.3);
      g.bezierCurveTo(px, py + s, px + s, py + s * 0.8, px + s, py + s * 0.2); g.bezierCurveTo(px + s, py - s * 0.4, px, py - s * 0.4, px, py + s * 0.3); g.fill(); }, R(0.8, 1.2), { px: x + R(-40, 40), py: y + R(-10, 40), ph: R(0, 6), delay: i * 0.04 }); }
  function coin(x, y, max = 0.9) { draw((g, f, k, t) => { const a = f < 0.8 ? 1 : 1 - (f - 0.8) / 0.2, sw = Math.abs(Math.cos(t * 16)), py = y - 80 * Math.sin(Math.PI * Math.min(1, f * 1.3)); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a;
      g.fillStyle = 'rgba(255,205,90,1)'; g.beginPath(); g.ellipse(x, py, 22 * sw + 2, 22, 0, 0, 6.283); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.globalAlpha = a * 0.5; g.drawImage(glow('255,210,110'), x - 60, py - 60, 120, 120); }, max); }
  function stream(x0, y0, x1, y1, c, n = 34, max = 0.7) { for (let i = 0; i < n; i++) part({ x: x0 + R(-20, 20), y: y0 + R(-20, 20), to: [x1, y1], sp: 380, swirl: R(-200, 200), drag: 3, t: 'dot', s: R(2.5, 5), c, max, delay: i * 0.012 }); }
  function guillotine(x, y, c) { draw((g, f) => { const k = ease(Math.min(1, f / 0.22)), a = f < 0.3 ? 1 : 1 - (f - 0.3) / 0.7, top = -20, by = top + (y + 60 - top) * k; g.globalCompositeOperation = 'lighter';
      for (const [w, cc, al] of [[30, c, 0.35], [10, c, 0.9], [3, '255,255,255', 1]]) { g.globalAlpha = a * al; g.fillStyle = `rgba(${cc},1)`; g.fillRect(x - w / 2, top, w, by - top); } }, 0.7); }
  function feathers(x, y, c, n = 20) { for (let i = 0; i < n; i++) part({ x: x + R(-60, 60), y: y - R(60, 140), vx: R(-40, 40), vy: R(30, 90), t: 'leaf', s: R(4, 7), c, max: R(1, 1.6), drag: 1, vr: R(-3, 3), delay: R(0, 0.3) }); }
  function clock(x, y, c, max = 1) { draw((g, f, k, t) => { const a = f < 0.75 ? 1 : 1 - (f - 0.75) / 0.25, r = 54; g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.strokeStyle = `rgba(${c},1)`; g.lineWidth = 2.4;
      g.beginPath(); g.arc(x, y, r, 0, 6.283); g.stroke(); for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283; g.beginPath(); g.moveTo(x + Math.cos(an) * r * 0.82, y + Math.sin(an) * r * 0.82); g.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); g.stroke(); }
      const h = -f * 6.283 * 2.5; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(h - 1.57) * r * 0.75, y + Math.sin(h - 1.57) * r * 0.75); g.stroke(); g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(h * 3 - 1.57) * r * 0.9, y + Math.sin(h * 3 - 1.57) * r * 0.9); g.stroke(); }, max); }
  function eye(x, y, c, max = 1) { draw((g, f) => { const op = Math.sin(Math.PI * Math.min(1, f * 1.2)), a = f < 0.8 ? 1 : 1 - (f - 0.8) / 0.2; g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.strokeStyle = `rgba(${c},1)`; g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(x - 70, y); g.quadraticCurveTo(x, y - 46 * op, x + 70, y); g.quadraticCurveTo(x, y + 46 * op, x - 70, y); g.stroke(); g.globalAlpha = a * op; g.drawImage(glow(c), x - 30, y - 30, 60, 60); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 9 * op, 0, 6.283); g.fill(); }, max); }
  function bubbles(x, y, c, n = 18) { for (let i = 0; i < n; i++) draw((g, f, k) => { const a = f < 0.85 ? 0.9 : (1 - f) * 6, r = k.r * (1 + f * 0.5); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.strokeStyle = `rgba(${c},1)`; g.lineWidth = 1.4;
      g.beginPath(); g.arc(k.px + Math.sin(f * 7 + k.ph) * 8, k.py - f * 90, r, 0, 6.283); g.stroke(); }, R(0.7, 1.1), { px: x + R(-40, 40), py: y + R(0, 40), r: R(4, 10), ph: R(0, 6), delay: R(0, 0.3) }); }
  function smoke(x, y, c = '30,20,40', n = 12) { for (let i = 0; i < n; i++) part({ x: x + R(-30, 30), y: y + R(-20, 20), vx: R(-80, 80), vy: R(-80, 20), t: 'smoke', s: R(14, 24), c, max: R(0.9, 1.3), drag: 1.6 }); }
  function orbRain(r, c, n = 18, max = 0.9) { for (let i = 0; i < n; i++) { const x = r.left + R(0, r.width), y = r.top + R(0, r.height), sx = x + R(-60, 60), d = R(0, 0.35);
      for (let j = 0; j < 7; j++) part({ x: sx + (x - sx) * j / 7, y: -30 + (y + 30) * j / 7, delay: d + j * 0.03, t: 'dot', s: 6 - j * 0.5, c: pick(c), max: 0.22, drag: 1 });
      setTimeout(() => BFX.sparks(x, y, 6, 'gold', 260), (d + 0.24) * 1000); } }

  // ---- recipes per skill kind ----
  const S = {
    hit(ctx) { ctx.T.forEach(([x, y], i) => { BFX.slash(x, y, ctx.el, 0); setTimeout(() => BFX.slash(x, y, ctx.el, 1), 90); setTimeout(() => { shape({ t: 'flare', x, y, s: 90, c: col(ctx), max: 0.4, spin: 1 }); BFX.sparks(x, y, 22, ctx.el, 480); }, 170); }); return 260; },
    pierce(ctx) { ctx.T.forEach(([x, y]) => { spear(ctx.c[0], ctx.c[1], x, y, col(ctx), 12); for (let j = 0; j < 4; j++) shape({ t: 'ring', x: ctx.c[0] + (x - ctx.c[0]) * j / 4, y: ctx.c[1] + (y - ctx.c[1]) * j / 4, r0: 6, r1: 40, w: 3, c: col(ctx, 1), max: 0.4, delay: j * 0.05 }); }); return 230; },
    cleave(ctx) { const [x, y] = mid(ctx.row); shape({ t: 'slash', x, y, r: ctx.row.width * 0.62, sq: 0.18, a0: Math.PI * 1.1, a1: Math.PI * 1.9, w: 26, c: col(ctx), max: 0.45 }); speedLines(x, y, col(ctx, 1), 0.4); return 200; },
    aoe(ctx) { const [x, y] = mid(ctx.row); shape({ t: 'circle', x, y: ctx.row.top - 10, r: ctx.row.width * 0.48, sq: 0.35, c: col(ctx), max: 1.2, spin: 2 }); orbRain(ctx.row, PAL[ctx.el] || tp(ctx, 'gold'), 20);
      if (ctx.v && ctx.v[1] === 'holy') ctx.T.forEach(([tx, ty]) => shape({ t: 'beam', x: tx, y: ty + 20, w: 34, c: tp(ctx, 'light')[1], max: 0.8, delay: 0.25 })); return 520; },
    burn(ctx) { const r = ctx.row; for (let i = 0; i < 70; i++) part({ x: r.left + R(0, r.width), y: r.bottom - R(0, 20), vx: R(-20, 20), vy: R(-340, -120), t: emb(ctx), s: R(5, 11), c: pick(tp(ctx, 'fire')), max: R(0.6, 1.1), drag: 1.2, delay: R(0, 0.25) });
      shape({ t: 'ring', x: mid(r)[0], y: r.bottom, r0: 20, r1: r.width * 0.7, sq: 0.18, w: 10, c: tp(ctx, 'fire')[0], max: 0.7, fill: true }); return 380; },
    poison(ctx) { ctx.T.forEach(([x, y]) => { bubbles(x, y, '160,255,120', 20); bubbles(x, y, '200,120,255', 10); smoke(x, y, '60,120,40', 8); BFX.sparks(x, y, 14, 'heal', 260); }); return 380; },
    rand(ctx) { const n = Math.max(3, ctx.T.length * 2); for (let i = 0; i < n; i++) { const [x, y] = pick(ctx.T); setTimeout(() => { BFX.bolt(ctx.c[0] + R(-30, 30), ctx.c[1], x + R(-12, 12), y + R(-12, 12), ctx.el); }, i * 70); } return 300; },
    blood(ctx) { shape({ t: 'flare', x: ctx.c[0], y: ctx.c[1], s: 70, c: tp(ctx, 'red')[0], max: 0.5 }); ctx.T.forEach(([x, y]) => { shape({ t: 'slash', x, y, r: 60, sq: 0.7, a0: -2.8, a1: 0.2, w: 22, c: tp(ctx, 'red')[2], max: 0.45 });
      for (let i = 0; i < 26; i++) part({ x, y, vx: R(-260, 260), vy: R(-300, 50), gr: 900, t: 'dot', s: R(2, 4.5), c: pick(tp(ctx, 'red')), max: R(0.5, 0.9), drag: 0.8 }); }); return 230; },
    nova(ctx) { const [x, y] = ctx.c; shape({ t: 'flare', x, y, s: 160, c: col(ctx), max: 0.7, spin: 2 }); screenWave(x, y, col(ctx)); speedLines(x, y, col(ctx, 1), 0.6, 50); BFX.vignette('255,255,255', 0.25, 0.5); return 330; },
    execute(ctx) { ctx.T.forEach(([x, y]) => { reticle(x, y, tp(ctx, 'red')[0], 0.6); setTimeout(() => { guillotine(x, y, tp(ctx, 'red')[0]); BFX.vignette('120,0,0', 0.6, 0.8); }, 380); }); return 520; },
    gamble(ctx) { const [x, y] = ctx.T[0] || ctx.c; coin(x, y); for (let i = 0; i < 18; i++) part({ x: x + R(-50, 50), y: y - R(40, 120), vy: R(40, 160), gr: 400, t: 'star', s: R(3, 5), c: pick(tp(ctx, 'gold')), max: 0.9, drag: 0.5 }); return 650; },
    drain(ctx) { ctx.T.forEach(([x, y]) => { ef(ctx, 'dark', x, y, false); setTimeout(() => stream(x, y, ctx.c[0], ctx.c[1], tp(ctx, 'red')[0], 30), 250); }); return 300; },
    dream(ctx) { ctx.T.forEach(([x, y]) => { draw((g, f) => { const a = f < 0.7 ? 1 : 1 - (f - 0.7) / 0.3; g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.fillStyle = 'rgba(220,180,255,1)'; g.beginPath(); g.arc(x, y - 70, 30, 0.6, 5.7); g.arc(x + 14, y - 74, 24, 5.3, 1.0, true); g.fill(); }, 1);
      for (let i = 0; i < 20; i++) part({ x: x + R(-50, 50), y: y + R(-50, 30), vx: R(-30, 30), vy: R(-60, -10), t: 'star', s: R(2.5, 5), c: pick(tp(ctx, 'dark')), max: R(0.8, 1.2), drag: 1 }); bubbles(x, y, '230,200,255', 10); }); return 420; },
    stun(ctx) { ctx.T.forEach(([x, y]) => { if (!isT(ctx, 'thunder')) { ef(ctx, 'light', x, y, false); BFX.sparks(x, y, 18, ctx.el, 380); return; }
      for (let i = 0; i < 3; i++) setTimeout(() => { BFX.zap(x + R(-30, 30), -20, x + R(-8, 8), y, ctx.thm ? ctx.el : 'light'); FX.flash(0.15, '255,250,200'); }, i * 90); BFX.sparks(x, y, 18, ctx.thm ? ctx.el : 'light', 380); }); return 300; },
    stunAll(ctx) { ctx.T.forEach(([x, y], i) => { setTimeout(() => { chains(x, y, tp(ctx, 'gold')[1]); if (isT(ctx, 'thunder')) BFX.zap(x, -20, x, y, ctx.thm ? ctx.el : 'light'); else ef(ctx, 'light', x, y, false); }, i * 90); }); BFX.vignette(tp(ctx, 'gold')[3], 0.25, 0.8); return 420; },
    freeze(ctx) { ctx.T.forEach(([x, y]) => { spikes(x, y - 10, tp(ctx, 'water')[1], 7, 1, 46); shape({ t: 'ring', x, y: y + 34, r0: 10, r1: 90, sq: 0.3, w: 5, c: '200,240,255', max: 0.6, fill: true });
      for (let i = 0; i < 16; i++) part({ x: x + R(-40, 40), y: y + R(-50, 20), vy: R(10, 40), t: 'star', s: R(2, 4), c: '220,245,255', max: 1, drag: 1 }); }); BFX.vignette('150,210,255', 0.35, 0.9); return 360; },
    weak(ctx) { ctx.T.forEach(([x, y]) => { chains(x, y, tp(ctx, 'dark')[0], 0.8); BFX.debuff(x, y); BFX.debuff(x + 20, y - 20); }); return 330; },
    silence(ctx) { ctx.T.forEach(([x, y]) => seal(x, y, tp(ctx, 'dark')[3])); return 480; },
    mark(ctx) { ctx.T.forEach(([x, y]) => reticle(x, y, tp(ctx, 'red')[0])); return 420; },
    charm(ctx) { ctx.T.forEach(([x, y]) => { hearts(x, y, 16); shape({ t: 'circle', x, y, r: 50, sq: 0.9, c: '255,130,210', max: 0.8, spin: 4 }); }); return 480; },
    judge(ctx) { const [x, y] = ctx.T[0] || ctx.c; scales(x, y); setTimeout(() => { shape({ t: 'beam', x, y: y + 20, w: 60, c: tp(ctx, 'gold')[0], max: 0.7 }); FX.flash(0.4, '255,240,200'); }, 560); return 760; },
    blind(ctx) { ctx.T.forEach(([x, y]) => { smoke(x, y, '20,10,30', 16); for (let i = 0; i < 10; i++) part({ x, y, vx: R(-200, 200), vy: R(-200, 200), t: 'dot', s: 3, c: tp(ctx, 'dark')[1], max: 0.6 }); }); return 300; },
    heal(ctx) { ctx.A.forEach(([x, y]) => { BFX.heal(x, y); feathers(x, y, '200,255,220', 8); }); return 200; },
    healAll(ctx) { const [x, y] = mid(ctx.mine); shape({ t: 'circle', x, y: ctx.mine.bottom - 20, r: ctx.mine.width * 0.5, sq: 0.3, c: PAL.heal[0], max: 1.3, spin: 1.4 });
      for (let i = 0; i < 50; i++) part({ x: ctx.mine.left + R(0, ctx.mine.width), y: ctx.mine.bottom - R(0, 30), vx: R(-20, 20), vy: R(-180, -60), t: i % 3 ? 'dot' : 'star', s: R(2.5, 5), c: pick(PAL.heal), max: R(0.8, 1.3), drag: 0.8, delay: R(0, 0.3) }); return 260; },
    full(ctx) { ctx.A.forEach(([x, y]) => { shape({ t: 'beam', x, y: y + 30, w: 50, c: PAL.heal[0], max: 1 }); feathers(x, y, '255,250,220', 16); BFX.heal(x, y); }); return 300; },
    ward(ctx) { ctx.A.forEach(([x, y]) => hexDome(x, y, tp(ctx, 'guard')[0], 58)); return 220; },
    ward1(ctx) { ctx.A.forEach(([x, y]) => { hexDome(x, y, tp(ctx, 'gold')[0], 66); shape({ t: 'flare', x, y, s: 70, c: tp(ctx, 'gold')[1], max: 0.6 }); }); return 220; },
    ark(ctx) { wall(ctx.mine, tp(ctx, 'gold')[0], 1.2); ctx.A.forEach(([x, y]) => hexDome(x, y, tp(ctx, 'gold')[1], 60)); return 280; },
    halve(ctx) { wall(ctx.mine, tp(ctx, 'guard')[0], 1.1); return 260; },
    taunt(ctx) { const [x, y] = ctx.c; for (let i = 0; i < 4; i++) shape({ t: 'ring', x, y, r0: 20, r1: 150, w: 6, c: tp(ctx, 'red')[0], max: 0.6, delay: i * 0.12 }); hexDome(x, y, tp(ctx, 'red')[1], 60); return 260; },
    buffAll(ctx) { ctx.A.forEach(([x, y]) => { for (let i = 0; i < 24; i++) part({ x: x + R(-34, 34), y: y + R(0, 50), vy: R(-260, -140), t: emb(ctx), s: R(3, 6), c: pick(tp(ctx, 'gold')), max: R(0.6, 0.9), drag: 0.8 }); shape({ t: 'ring', x, y: y + 40, r0: 10, r1: 60, sq: 0.3, w: 4, c: tp(ctx, 'gold')[0], max: 0.6 }); }); return 240; },
    buff1(ctx) { ctx.A.forEach(([x, y]) => { for (let i = 0; i < 34; i++) part({ x: x + R(-34, 34), y: y + R(0, 50), vy: R(-300, -160), t: 'streak', s: 3, len: 0.1, c: pick(tp(ctx, 'gold')), max: 0.7, drag: 0.6 }); shape({ t: 'flare', x, y: y - 40, s: 70, c: tp(ctx, 'gold')[0], max: 0.6 }); }); return 240; },
    rage(ctx) { const [x, y] = ctx.c; for (let i = 0; i < 40; i++) part({ x: x + R(-34, 34), y: y + R(-10, 50), vy: R(-320, -160), t: emb(ctx), s: R(4, 8), c: pick(tp(ctx, 'red')), max: R(0.6, 1), drag: 0.8 }); BFX.vignette('160,0,0', 0.4, 0.8); FX.shake(8); return 260; },
    recharge(ctx) { clock(ctx.c[0], ctx.c[1], '140,230,255'); ctx.A.forEach(([x, y]) => setTimeout(() => stream(ctx.c[0], ctx.c[1], x, y, '140,230,255', 14, 0.5), 300)); return 500; },
    haste(ctx) { speedLines(ctx.c[0], ctx.c[1], '255,255,255', 0.6, 46); ctx.T.forEach(([x, y]) => { for (let i = 0; i < 3; i++) setTimeout(() => BFX.slash(x, y, ctx.el, i), i * 80); }); return 300; },
    revive(ctx) { const d = ctx.A[0] || ctx.c; shape({ t: 'beam', x: d[0], y: d[1] + 30, w: 64, c: tp(ctx, 'gold')[1], max: 1.2 }); feathers(d[0], d[1], '255,220,150', 26); for (let i = 0; i < 40; i++) part({ x: d[0] + R(-30, 30), y: d[1] + 40, vx: R(-120, 120), vy: R(-360, -160), t: emb(ctx), s: R(4, 8), c: pick(tp(ctx, 'fire')), max: R(0.8, 1.2), drag: 1 }); FX.flash(0.4, '255,240,210'); return 500; },
    vanish(ctx) { smoke(ctx.c[0], ctx.c[1], '40,30,60', 16); for (let i = 0; i < 4; i++) draw((g, f) => { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - f) * 0.5; g.drawImage(glow(tp(ctx, 'dark')[0]), ctx.c[0] - 50 + i * 26 * f, ctx.c[1] - 60, 100, 120); }, 0.6); ctx.T.forEach(([x, y]) => setTimeout(() => BFX.slash(x, y, 'dark', 1), 260)); return 360; },
    dispel(ctx) { ctx.T.forEach(([x, y]) => { BFX.shatter(x, y); setTimeout(() => stream(x, y, ctx.c[0], ctx.c[1], tp(ctx, 'gold')[0], 22), 200); }); return 280; },
    foresee(ctx) { eye(mid(ctx.mine)[0], ctx.mine.top - 40, tp(ctx, 'light')[0]); ctx.A.forEach(([x, y]) => shape({ t: 'ring', x, y, r0: 20, r1: 70, w: 3, c: tp(ctx, 'light')[1], max: 0.8, delay: 0.3 })); return 450; },
    // element forms
    blaze(ctx) { ctx.T.forEach(([x, y]) => { cyclone(x, y, tp(ctx, 'fire')[0], 190); for (let i = 0; i < 40; i++) part({ x: x + R(-26, 26), y: y + 40, vx: R(-40, 40), vy: R(-420, -160), t: emb(ctx), s: R(5, 10), c: pick(tp(ctx, 'fire')), max: R(0.6, 1), drag: 1.2 }); }); return 380; },
    tide(ctx) { ctx.A.forEach(([x, y]) => { cyclone(x, y, tp(ctx, 'water')[0], 140, 0.9); ef(ctx, 'water', x, y, true); }); return 300; },
    gale(ctx) { const [x, y] = mid(ctx.row); cyclone(x, y, tp(ctx, 'wind')[0], 240, 1.1); speedLines(x, y, tp(ctx, 'wind')[1], 0.6, 40); ctx.T.forEach(([tx, ty]) => ef(ctx, 'wind', tx, ty, true)); return 380; },
    bulwark(ctx) { const [x, y] = ctx.c; spikes(x, y - 20, tp(ctx, 'earth')[0], 9, 1.1, 70); ef(ctx, 'earth', x, y, true); hexDome(x, y, tp(ctx, 'earth')[2], 60); return 300; },
    flash(ctx) { ctx.T.forEach(([x, y]) => { shape({ t: 'beam', x, y: y + 20, w: 70, c: tp(ctx, 'light')[1], max: 0.9 }); setTimeout(() => { shape({ t: 'flare', x, y, s: 180, c: tp(ctx, 'light')[0], max: 0.7, spin: 3 }); FX.flash(0.55, '255,250,230'); screenWave(x, y, tp(ctx, 'light')[1], 0.6); }, 160); }); return 330; },
    erode(ctx) { ctx.T.forEach(([x, y]) => { ef(ctx, 'dark', x, y, true); seal(x, y, tp(ctx, 'dark')[0], 0.8); }); return 420; },
  };
  // camera punch toward the action
  function camera(x, y, s = 1.06) { const f = document.querySelector('#tw .tw-field'); if (!f) return; const r = f.getBoundingClientRect();
    f.style.transformOrigin = `${x - r.left}px ${y - r.top}px`; f.classList.remove('cam'); void f.offsetWidth; f.style.setProperty('--cz', s); f.classList.add('cam'); setTimeout(() => f.classList.remove('cam'), 700); }
  function run(kind, ctx) { const fn = S[kind]; if (!fn) return 0; const ms = fn(ctx) || 0; const tgt = ctx.T[0] || ctx.A[0]; if (tgt && /aoe|burn|nova|stunAll|gale|judge|execute|flash|revive|cleave/.test(kind)) camera(tgt[0], tgt[1], /nova|judge|execute|flash|revive/.test(kind) ? 1.08 : 1.05); return ms; }
  return { run, has: k => !!S[k], camera, speedLines, screenWave };
})();
