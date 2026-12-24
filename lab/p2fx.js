'use strict';
// ============================================================================
//  EGO GENESIS — P2 effects (made in the LAB first; not used by the game yet).
//  Everything is drawn by code on one canvas above the battle effects — no images.
//   · chains: appear link by link, rattle, and break by element (fire melts,
//     ice shatters, thunder bursts, darkness fades to mist, wind blows apart,
//     earth falls heavy), with flying half-links
//   · CHAIN stages, EGO BURST, soul resonance
//   · a great magic circle, a crack in space, gathering energy
//   · weather inside a rectangle: fog, embers, ash, rain, snow, storm, feathers, light motes
//   · UI: level up, limit break, reward, screen transition
//  The loop sleeps when nothing is on screen. P2FX.quality(0.5) halves particle counts.
// ============================================================================
const P2FX = (() => {
  let cv, g, W = 0, H = 0, D = 1, on = false, last = 0, Q = 1;
  const P = [], K = [], CH = [];       // particles, timed shapes, live chains
  let WX = null;                       // weather { kind, rect, list, t, flash }
  const MAXP = 900;
  const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const ease = t => 1 - Math.pow(1 - t, 3), easeIn = t => t * t * t, cl = v => Math.max(0, Math.min(1, v));
  const EL = { // main, glow, deep, pale
    fire: ['255,120,40', '255,190,80', '200,40,10', '255,235,170'], water: ['110,190,255', '190,235,255', '40,110,230', '240,252,255'],
    ice: ['170,225,255', '230,250,255', '90,160,240', '255,255,255'], wind: ['130,255,200', '210,255,235', '50,200,150', '240,255,250'],
    earth: ['220,170,100', '250,215,150', '140,95,50', '255,240,210'], light: ['255,235,150', '255,250,215', '255,190,70', '255,255,240'],
    thunder: ['255,240,120', '255,255,220', '160,190,255', '255,255,240'], dark: ['175,110,255', '220,180,255', '90,30,190', '240,220,255'],
    gold: ['255,215,130', '255,245,210', '230,160,60', '255,255,235'], soul: ['255,140,200', '255,210,235', '200,60,150', '255,240,250'] };
  const col = el => Array.isArray(el) ? el : EL[el] || EL.gold;   // an element key, or a spirit's own palette [main, glow, deep, pale]
  const sprites = new Map();
  function glow(c) { let s = sprites.get(c); if (s) return s; s = document.createElement('canvas'); s.width = s.height = 64; const x = s.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, `rgba(${c},1)`); r.addColorStop(0.35, `rgba(${c},.45)`); r.addColorStop(1, `rgba(${c},0)`); x.fillStyle = r; x.fillRect(0, 0, 64, 64); sprites.set(c, s); return s; }
  function resize() { D = Math.min(window.EG_LITE ? 1.25 : 2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  function init() { if (cv) return; cv = document.createElement('canvas'); cv.id = 'p2fx'; cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;z-index:31;pointer-events:none'; document.body.appendChild(cv); g = cv.getContext('2d'); resize(); addEventListener('resize', resize); if (!on) cv.style.display = 'none'; }
  function wake() { if (!on) { on = true; last = 0; cv.style.display = ''; requestAnimationFrame(frame); } }
  function part(o) { if (P.length >= MAXP) return; P.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, ay: 0, drag: 1.5, life: 0, max: 1, s: 4, c: '255,255,255', t: 'dot', a: 1, rot: R(0, 6.28), vr: R(-6, 6), delay: 0, add: true }, o)); wake(); }
  function shape(o) { const k = Object.assign({ life: 0, delay: 0, max: 1 }, o); K.push(k); wake(); return k; }
  const n = v => Math.max(1, Math.round(v * Q));

  // ---------------- the loop ----------------
  function frame(now) {
    // weather alone moves slowly: half the frames are enough
    if (WX && !P.length && !K.length && !CH.length && last && now - last < (window.EG_LITE ? 48 : 30)) { requestAnimationFrame(frame); return; }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    if (WX) weatherStep(dt);
    for (let i = CH.length - 1; i >= 0; i--) { const c = CH[i]; c.t += dt; if (!drawChain(c)) CH.splice(i, 1); }
    for (let i = K.length - 1; i >= 0; i--) { const k = K[i]; if (k.delay > 0) { k.delay -= dt; continue; } k.life += dt; const f = k.life / k.max; if (f >= 1) { K.splice(i, 1); continue; }
      g.save(); k.draw(g, f, k); g.restore(); }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; if (p.delay > 0) { p.delay -= dt; continue; } p.life += dt; const f = p.life / p.max; if (f >= 1) { P.splice(i, 1); continue; }
      const dr = Math.exp(-p.drag * dt); p.vx *= dr; p.vy = p.vy * dr + p.ay * dt; if (p.wob) p.vx += Math.sin(p.life * p.wob[0] + p.rot) * p.wob[1] * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; drawPart(p, f); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (P.length || K.length || CH.length || WX) requestAnimationFrame(frame); else { on = false; g.clearRect(0, 0, W, H); cv.style.display = 'none'; }
  }
  function drawPart(p, f) {
    const a = p.a * (p.fade === 'in' ? Math.sin(f * Math.PI) : 1 - f * f), s = p.s * (p.grow ? 1 + f * p.grow : 1);
    g.globalCompositeOperation = p.add ? 'lighter' : 'source-over'; g.globalAlpha = Math.max(0, a);
    if (p.t === 'dot') { const z = s * 4; g.drawImage(glow(p.c), p.x - z / 2, p.y - z / 2, z, z); }
    else if (p.t === 'core') { const z = s * 4; g.drawImage(glow(p.c), p.x - z / 2, p.y - z / 2, z, z); g.fillStyle = 'rgba(255,255,255,1)'; g.beginPath(); g.arc(p.x, p.y, s * 0.35, 0, 7); g.fill(); }
    else if (p.t === 'mist') { const z = s * 4; g.globalAlpha = a * 0.5; g.drawImage(glow(p.c), p.x - z / 2, p.y - z / 2, z, z); }
    else if (p.t === 'streak') { const l = Math.hypot(p.vx, p.vy) * (p.k || 0.05) + 2; const an = Math.atan2(p.vy, p.vx); g.strokeStyle = `rgba(${p.c},1)`; g.lineWidth = s * 0.5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - Math.cos(an) * l, p.y - Math.sin(an) * l); g.stroke(); }
    else if (p.t === 'shard') { g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = `rgba(${p.c},.9)`; g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.45, s * 0.3); g.lineTo(-s * 0.35, s * 0.6); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 0.8; g.stroke(); g.setTransform(D, 0, 0, D, 0, 0); }
    else if (p.t === 'half') { g.translate(p.x, p.y); g.rotate(p.rot); metalArc(g, s, p.c, p.hot || 0, true); g.setTransform(D, 0, 0, D, 0, 0); }
    else if (p.t === 'rock') { g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = `rgba(${p.c},1)`; g.beginPath(); for (let i = 0; i < 6; i++) { const an = i / 6 * 6.283, r = s * (0.7 + ((i * 37) % 5) / 10); g.lineTo(Math.cos(an) * r, Math.sin(an) * r); } g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,230,180,.5)'; g.lineWidth = 1; g.stroke(); g.setTransform(D, 0, 0, D, 0, 0); }
    else if (p.t === 'drop') { g.fillStyle = `rgba(${p.c},1)`; g.beginPath(); g.ellipse(p.x, p.y, s * 0.5, s * (0.9 + Math.min(1.4, Math.abs(p.vy) / 260)), 0, 0, 7); g.fill(); const z = s * 5; g.drawImage(glow(p.c), p.x - z / 2, p.y - z / 2, z, z); }
    else if (p.t === 'feather') { g.translate(p.x, p.y); g.rotate(p.rot); g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(${p.c},.85)`; g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(s * 0.5, -s * 0.2, 0, s); g.quadraticCurveTo(-s * 0.45, -s * 0.2, 0, -s); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(0, -s); g.lineTo(0, s * 1.15); g.stroke(); g.setTransform(D, 0, 0, D, 0, 0); }
    else if (p.t === 'flake') { g.translate(p.x, p.y); g.rotate(p.rot); g.strokeStyle = `rgba(${p.c},1)`; g.lineWidth = 1; for (let i = 0; i < 3; i++) { g.rotate(1.047); g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke(); } g.setTransform(D, 0, 0, D, 0, 0); }
    else if (p.t === 'ash') { g.globalCompositeOperation = 'source-over'; g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = `rgba(${p.c},1)`; g.fillRect(-s / 2, -s / 3, s, s * 0.66); g.setTransform(D, 0, 0, D, 0, 0); }
  }
  // one chain link: a metal ring with a dark rim, a lit edge and an element glow
  function metalArc(x, r, c, hot = 0, half = false) {
    const rx = r, ry = r * 0.55, end = half ? Math.PI : Math.PI * 2;
    x.globalCompositeOperation = 'source-over';
    x.lineWidth = r * 0.42; x.strokeStyle = 'rgba(25,20,35,.95)'; x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, end); x.stroke();
    const m = hot ? `rgba(${Math.round(150 + 105 * hot)},${Math.round(150 + 20 * hot)},${Math.round(170 - 120 * hot)},1)` : 'rgba(165,160,185,1)';
    x.lineWidth = r * 0.24; x.strokeStyle = m; x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, end); x.stroke();
    x.lineWidth = r * 0.09; x.strokeStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.ellipse(0, 0, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.6); x.stroke();
    x.globalCompositeOperation = 'lighter'; x.lineWidth = r * 0.5; x.strokeStyle = `rgba(${c},.25)`; x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, end); x.stroke();
  }

  // ---------------- chains ----------------
  // chain(x0,y0,x1,y1,el,{hold}) → handle; P2FX.breakChain(handle) shatters it by element
  function chain(x0, y0, x1, y1, el = 'gold', o = {}) {
    const len = Math.hypot(x1 - x0, y1 - y0), r = o.r || 9, step = r * 1.55, N = Math.max(3, Math.floor(len / step));
    const c = { x0, y0, x1, y1, el, r, N, t: 0, hold: o.hold != null ? o.hold : 99, broken: false, an: Math.atan2(y1 - y0, x1 - x0), sag: o.sag != null ? o.sag : 0.08, rattle: 0 };
    CH.push(c); wake();
    const C = col(el); part({ x: x0, y: y0, t: 'core', s: 10, c: C[1], max: 0.4 });
    return c;
  }
  function linkPos(c, i) { const f = (i + 0.5) / c.N, sag = Math.sin(f * Math.PI) * c.sag * Math.hypot(c.x1 - c.x0, c.y1 - c.y0), w = Math.sin(c.t * 7 + i * 0.9) * (1 + c.rattle * 6);
    return [c.x0 + (c.x1 - c.x0) * f - Math.sin(c.an) * (sag + w * 0.6), c.y0 + (c.y1 - c.y0) * f + Math.cos(c.an) * (sag + w * 0.6)]; }
  function drawChain(c) {
    if (c.broken) return false;
    if (c.t > c.hold) { c.broken = true; return false; }
    c.rattle = Math.max(0, c.rattle - 0.03);
    const C = col(c.el), shown = Math.min(c.N, Math.floor(ease(cl(c.t / 0.38)) * c.N + 0.999));
    for (let i = 0; i < shown; i++) { const [x, y] = linkPos(c, i), pop = cl((c.t - i / c.N * 0.38) / 0.12), sc = 0.6 + 0.4 * ease(pop) + (pop < 1 ? 0.25 * Math.sin(pop * Math.PI) : 0);
      g.save(); g.translate(x, y); g.rotate(c.an + (i % 2 ? 0 : 0)); g.scale(sc, i % 2 ? 0.42 * sc : sc); metalArc(g, c.r, C[0], c.hot || 0); g.restore(); }
    // a light running along the links
    const run = (c.t * 0.9) % 1.4; if (run < 1 && shown === c.N) { const [x, y] = linkPos(c, Math.floor(run * c.N)); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6; const z = c.r * 4; g.drawImage(glow(C[1]), x - z / 2, y - z / 2, z, z); g.globalAlpha = 1; }
    if (shown < c.N) { const [x, y] = linkPos(c, shown - 1); g.globalCompositeOperation = 'lighter'; const z = c.r * 6; g.drawImage(glow(C[3]), x - z / 2, y - z / 2, z, z); }
    g.globalCompositeOperation = 'source-over'; return true;
  }
  function rattle(c) { if (c) c.rattle = 1; }
  function breakChain(c, el) {
    if (!c || c.broken) return; c.broken = true; el = el || c.el; const C = col(el), mid = Math.floor(c.N / 2), [bx, by] = linkPos(c, mid);
    const fly = (x, y, k) => { const d = Math.sign(k - mid) || pick([-1, 1]), out = Math.abs(k - mid) / c.N;
      return { vx: Math.cos(c.an) * d * R(90, 260) * (1 - out) + R(-60, 60), vy: Math.sin(c.an) * d * R(90, 260) * (1 - out) + R(-220, -60) }; };
    // the flash at the break
    shape({ max: 0.35, draw: (x, f) => { x.globalCompositeOperation = 'lighter'; x.globalAlpha = 1 - f; const z = 70 + 160 * ease(f); x.drawImage(glow(C[3]), bx - z / 2, by - z / 2, z, z);
      x.strokeStyle = `rgba(${C[1]},${1 - f})`; x.lineWidth = 3; x.beginPath(); x.arc(bx, by, 10 + 90 * ease(f), 0, 7); x.stroke(); } });
    for (let i = 0; i < c.N; i++) { const [x, y] = linkPos(c, i), v = fly(x, y, i);
      if (el === 'dark') { for (let j = 0; j < 3; j++) part({ x: x + R(-6, 6), y: y + R(-6, 6), vx: v.vx * 0.2 + R(-20, 20), vy: R(-50, -15), drag: 1.2, t: 'mist', s: R(8, 14), c: pick([C[0], C[2], '60,20,90']), max: R(0.9, 1.5), delay: i * 0.02, add: false, grow: 1.4, fade: 'in' }); continue; }
      const hot = el === 'fire' ? 1 : 0;
      part({ x, y, vx: v.vx, vy: v.vy, ay: el === 'earth' ? 900 : 620, drag: 0.6, t: 'half', s: c.r, c: C[0], hot, max: R(0.7, 1.1), vr: R(-14, 14), add: false });
      if (i % 2 === 0) part({ x, y, vx: v.vx * 0.6, vy: v.vy * 0.6, ay: 620, drag: 0.6, t: 'half', s: c.r * 0.9, c: C[0], hot, max: R(0.6, 1), vr: R(-14, 14), add: false }); }
    if (el === 'fire') { for (let i = 0; i < n(26); i++) part({ x: bx + R(-40, 40), y: by + R(-8, 8), vx: R(-30, 30), vy: R(10, 80), ay: 520, drag: 0.8, t: 'drop', s: R(2, 3.6), c: pick([C[0], C[1]]), max: R(0.6, 1.1), delay: R(0, 0.25) });
      for (let i = 0; i < n(22); i++) part({ x: bx + R(-60, 60), y: by, vx: R(-40, 40), vy: R(-160, -40), ay: -40, drag: 1, t: 'dot', s: R(1.5, 3), c: pick([C[0], C[1], C[3]]), max: R(0.6, 1.3), wob: [6, 60] }); }
    else if (el === 'water' || el === 'ice') { for (let i = 0; i < n(30); i++) { const an = R(0, 6.28), sp = R(120, 420); part({ x: bx, y: by, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 80, ay: 500, drag: 1.2, t: 'shard', s: R(4, 9), c: pick([C[1], C[3], C[0]]), max: R(0.6, 1.1), vr: R(-12, 12), add: false }); }
      for (let i = 0; i < n(10); i++) part({ x: bx + R(-30, 30), y: by + R(-20, 20), t: 'core', s: R(2, 4), c: C[3], max: R(0.3, 0.6), delay: R(0, 0.3), fade: 'in' }); }
    else if (el === 'thunder' || el === 'light') { for (let i = 0; i < n(34); i++) { const an = R(0, 6.28), sp = R(200, 620); part({ x: bx, y: by, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, drag: 3.5, t: 'streak', s: R(1.6, 3), c: pick([C[0], C[1], C[3]]), max: R(0.25, 0.5), k: 0.05 }); }
      shape({ max: 0.4, draw: (x, f) => { x.globalCompositeOperation = 'lighter'; x.strokeStyle = `rgba(${C[1]},${1 - f})`; x.lineWidth = 2; for (let k = 0; k < 4; k++) { x.beginPath(); let px = bx, py = by; const an = k * 1.57 + f * 2; x.moveTo(px, py); for (let s = 0; s < 6; s++) { px += Math.cos(an) * 14 + R(-9, 9); py += Math.sin(an) * 14 + R(-9, 9); x.lineTo(px, py); } x.stroke(); } } }); }
    else if (el === 'wind') { for (let i = 0; i < n(26); i++) part({ x: bx + R(-60, 60), y: by + R(-30, 30), vx: R(380, 700) * pick([-1, 1]), vy: R(-60, 30), drag: 2.4, t: 'streak', s: R(1.2, 2.2), c: pick([C[1], C[3]]), max: R(0.35, 0.6), k: 0.08 }); }
    else if (el === 'earth') { for (let i = 0; i < n(16); i++) part({ x: bx + R(-40, 40), y: by, vx: R(-120, 120), vy: R(-200, -40), ay: 980, drag: 0.4, t: 'rock', s: R(3, 7), c: pick([C[2], '110,80,55', '150,115,80']), max: R(0.8, 1.2), add: false });
      for (let i = 0; i < n(10); i++) part({ x: bx + R(-50, 50), y: by + R(0, 20), vx: R(-40, 40), vy: R(-30, 0), drag: 1.4, t: 'mist', s: R(10, 18), c: '160,130,95', max: R(0.8, 1.3), add: false, grow: 1, fade: 'in' }); }
    else if (el === 'dark') { shape({ max: 0.9, draw: (x, f) => { x.globalCompositeOperation = 'lighter'; x.globalAlpha = (1 - f) * 0.8; const z = 120 + 140 * f; x.drawImage(glow(C[2]), bx - z / 2, by - z / 2, z, z); } }); }
    else for (let i = 0; i < n(20); i++) { const an = R(0, 6.28), sp = R(120, 360); part({ x: bx, y: by, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, drag: 3, t: 'dot', s: R(1.5, 3), c: pick(C), max: R(0.4, 0.8) }); }
  }

  // ---------------- CHAIN stages, EGO BURST, soul resonance ----------------
  function chainStage(x, y, k = 1, el = 'gold', o = {}) { // k: 1..5 — grows with each link of the chain
    const C = col(el), big = 0.6 + k * 0.22;
    shape({ max: 0.8 + k * 0.08, draw: (x2, f) => { x2.globalCompositeOperation = 'lighter'; const a = f < 0.15 ? f / 0.15 : 1 - (f - 0.15) / 0.85;
      for (let i = 0; i < k; i++) { x2.strokeStyle = `rgba(${i % 2 ? C[1] : C[0]},${a * (0.9 - i * 0.1)})`; x2.lineWidth = 2 + k * 0.4; x2.beginPath(); x2.arc(x, y, (30 + i * 14) * big * (0.7 + 0.3 * ease(f)), f * 4 + i, f * 4 + i + 4.4); x2.stroke(); }
      x2.globalAlpha = a; const z = 80 * big; x2.drawImage(glow(C[1]), x - z / 2, y - z / 2, z, z);
      if (o.text === false) return; x2.globalCompositeOperation = 'source-over'; x2.font = `900 ${Math.round(18 + k * 4)}px Georgia, "Times New Roman", serif`; x2.textAlign = 'center'; x2.textBaseline = 'middle';
      x2.lineWidth = 4; x2.strokeStyle = `rgba(20,10,30,${a})`; x2.strokeText(`CHAIN ${k}`, x, y - 6 * (1 - ease(Math.min(1, f * 4)))); x2.fillStyle = `rgba(${C[3]},${a})`; x2.fillText(`CHAIN ${k}`, x, y - 6 * (1 - ease(Math.min(1, f * 4)))); } });
    if (k >= 3) edge(C[0], 0.25 + k * 0.08, 0.7);
    for (let i = 0; i < n(8 + k * 6); i++) { const an = R(0, 6.28), sp = R(80, 160 + k * 60); part({ x, y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, drag: 3, t: 'dot', s: R(1.5, 2.5 + k * 0.3), c: pick(C), max: R(0.4, 0.8) }); }
  }
  function edge(c, a = 0.4, max = 0.8) { shape({ max, draw: (x, f) => { const k = Math.sin(f * Math.PI) * a, gr = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.6);
    gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(1, `rgba(${c},${k})`); x.globalCompositeOperation = 'lighter'; x.fillStyle = gr; x.fillRect(0, 0, W, H); } }); }
  function egoBurst(x, y, el = 'gold', o = {}) {
    const C = col(el);
    // 1) the world dims and the light is pulled in
    shape({ max: 1.6, draw: (x2, f) => { const a = f < 0.3 ? f / 0.3 * 0.7 : f < 0.45 ? 0.7 : 0.7 * (1 - (f - 0.45) / 0.55); x2.fillStyle = `rgba(4,2,12,${a})`; x2.fillRect(0, 0, W, H); } });
    for (let i = 0; i < n(70); i++) { const an = R(0, 6.28), d = R(140, Math.max(W, H) * 0.7); part({ x: x + Math.cos(an) * d, y: y + Math.sin(an) * d, vx: -Math.cos(an) * d / 0.42, vy: -Math.sin(an) * d / 0.42, drag: 0, t: 'streak', s: R(1.2, 2.4), c: pick([C[0], C[1], C[3]]), max: 0.42, k: 0.03, delay: R(0, 0.15) }); }
    shape({ max: 0.6, draw: (x2, f) => { x2.globalCompositeOperation = 'lighter'; const z = 30 + 120 * easeIn(f); x2.globalAlpha = 0.4 + 0.6 * f; x2.drawImage(glow(C[1]), x - z / 2, y - z / 2, z, z);
      x2.strokeStyle = `rgba(${C[3]},${f})`; x2.lineWidth = 2; x2.beginPath(); x2.arc(x, y, 120 * (1 - ease(f)) + 8, 0, 7); x2.stroke(); } });
    // 2) the burst: rays, a shockwave, a split colour ring and the title
    shape({ delay: 0.58, max: 1.1, draw: (x2, f) => { x2.globalCompositeOperation = 'lighter'; const a = 1 - f;
      for (let i = 0; i < 18; i++) { const an = i / 18 * 6.283 + f * 0.5, l = Math.hypot(W, H) * (0.3 + 0.7 * ease(f)), w = 0.05 + (i % 3) * 0.02; x2.fillStyle = `rgba(${i % 2 ? C[1] : C[0]},${a * 0.5})`;
        x2.beginPath(); x2.moveTo(x, y); x2.lineTo(x + Math.cos(an - w) * l, y + Math.sin(an - w) * l); x2.lineTo(x + Math.cos(an + w) * l, y + Math.sin(an + w) * l); x2.closePath(); x2.fill(); }
      [['255,60,90', -3], ['60,200,255', 3], [C[3], 0]].forEach(([c, o]) => { x2.strokeStyle = `rgba(${c},${a})`; x2.lineWidth = 6 * a + 1; x2.beginPath(); x2.arc(x + o, y, 20 + Math.hypot(W, H) * 0.55 * ease(f), 0, 7); x2.stroke(); });
      const z = 260 * (1 - f * 0.5); x2.globalAlpha = a; x2.drawImage(glow(C[3]), x - z / 2, y - z / 2, z, z); } });
    if (!o.soft) shape({ delay: 0.58, max: 0.25, draw: (x2, f) => { x2.fillStyle = `rgba(255,250,235,${(1 - f) * 0.85})`; x2.fillRect(0, 0, W, H); } });
    if (o.title !== false) shape({ delay: 0.62, max: 1.2, draw: (x2, f) => { const s = f < 0.12 ? 1.6 - 0.6 * (f / 0.12) : 1, a = f < 0.75 ? 1 : 1 - (f - 0.75) / 0.25; x2.translate(Math.min(W - 110, Math.max(110, x)), y); x2.scale(s, s);
      x2.font = '900 34px Georgia, "Times New Roman", serif'; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.lineWidth = 7; x2.strokeStyle = `rgba(25,8,30,${a})`; x2.strokeText('EGO BURST', 0, 0);
      const gr = x2.createLinearGradient(0, -18, 0, 18); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, `rgba(${C[0]},${a})`); x2.fillStyle = gr; x2.fillText('EGO BURST', 0, 0); } });
    setTimeout(() => { for (let i = 0; i < n(60); i++) { const an = R(0, 6.28), sp = R(200, 900); part({ x, y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, drag: 2.6, t: i % 3 ? 'streak' : 'dot', s: R(1.6, 3.4), c: pick(C), max: R(0.5, 1), k: 0.04 }); } edge(C[0], 0.6, 1); }, 580);
  }
  function resonance(x0, y0, x1, y1, c0 = 'soul', c1 = 'light') {
    const A = col(c0), B = col(c1);
    shape({ max: 1.8, draw: (x, f) => { x.globalCompositeOperation = 'lighter'; const a = Math.sin(f * Math.PI), k = ease(cl(f / 0.5)), mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - 30;
      [[A, 0], [B, Math.PI]].forEach(([C, ph]) => { x.strokeStyle = `rgba(${C[0]},${a * 0.9})`; x.lineWidth = 3; x.beginPath();
        for (let i = 0; i <= 40; i++) { const t = i / 40; if (t > k) break; const bx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1, by = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1, w = Math.sin(t * Math.PI) * 16 * Math.sin(t * 12 + f * 10 + ph);
          i ? x.lineTo(bx, by + w) : x.moveTo(bx, by + w); } x.stroke(); });
      [[x0, y0, A], [x1, y1, B]].forEach(([px, py, C]) => { const z = 60 + 20 * Math.sin(f * 20); x.globalAlpha = a; x.drawImage(glow(C[1]), px - z / 2, py - z / 2, z, z); x.globalAlpha = 1; });
      if (f > 0.5) { const q = (f - 0.5) / 0.5; for (let r = 0; r < 3; r++) { const rr = ((q * 1.5 + r / 3) % 1); x.strokeStyle = `rgba(${r % 2 ? A[1] : B[1]},${(1 - rr) * a})`; x.lineWidth = 2; x.beginPath(); x.arc(mx, my + 30, 20 + rr * 110, 0, 7); x.stroke(); } } } });
    for (let i = 0; i < n(30); i++) { const t = Math.random(); part({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 30, vx: R(-20, 20), vy: R(-50, -10), drag: 1, t: 'dot', s: R(1.5, 3), c: pick([A[1], B[1], A[3]]), max: R(0.8, 1.4), delay: R(0.4, 1.1), fade: 'in' }); }
  }

  // ---------------- a great magic circle, a crack in space, gathering energy ----------------
  const RUNE = (x, s, k) => { x.beginPath(); const v = (k * 7919) % 6; // small invented marks (not any real script)
    if (v === 0) { x.moveTo(-s, s); x.lineTo(0, -s); x.lineTo(s, s); } else if (v === 1) { x.arc(0, 0, s * 0.7, 0, 5); x.moveTo(0, -s); x.lineTo(0, s); } else if (v === 2) { x.moveTo(-s, -s); x.lineTo(s, -s); x.lineTo(-s, s); x.lineTo(s, s); }
    else if (v === 3) { x.moveTo(-s, 0); x.lineTo(s, 0); x.moveTo(0, -s); x.lineTo(s * 0.6, s); x.moveTo(0, -s); x.lineTo(-s * 0.6, s); } else if (v === 4) { x.rect(-s * 0.6, -s * 0.6, s * 1.2, s * 1.2); x.moveTo(-s, s); x.lineTo(s, -s); } else { x.arc(0, -s * 0.4, s * 0.45, 0, 7); x.moveTo(0, 0); x.lineTo(0, s); x.moveTo(-s * 0.6, s * 0.5); x.lineTo(s * 0.6, s * 0.5); } x.stroke(); };
  function bigCircle(x, y, el = 'gold', o = {}) { const C = col(el), Rr = o.r || Math.min(W, 460) * 0.42, tilt = o.tilt != null ? o.tilt : 0.42, max = o.max || 2.4;
    shape({ max, draw: (x2, f) => { const draw = cl(f / 0.35), a = f < 0.8 ? 1 : 1 - (f - 0.8) / 0.2, sp = f * 1.6; x2.globalCompositeOperation = 'lighter'; x2.translate(x, y); x2.scale(1, tilt);
      const z = Rr * 2.6; x2.globalAlpha = a * 0.35; x2.drawImage(glow(C[2]), -z / 2, -z / 2, z, z); x2.globalAlpha = 1;
      const ring = (r, w, c, s, dash) => { x2.save(); x2.rotate(s); x2.strokeStyle = `rgba(${c},${a})`; x2.lineWidth = w; if (dash) x2.setLineDash(dash); x2.beginPath(); x2.arc(0, 0, r, 0, 6.283 * ease(draw)); x2.stroke(); x2.restore(); };
      ring(Rr, 3, C[1], sp); ring(Rr * 0.92, 1.4, C[0], -sp * 0.7); ring(Rr * 0.62, 2.4, C[1], -sp); ring(Rr * 0.55, 1, C[0], sp * 1.3, [6, 5]); ring(Rr * 0.25, 2, C[3], sp * 2);
      // runes between the outer rings
      x2.save(); x2.rotate(sp * 0.5); x2.strokeStyle = `rgba(${C[3]},${a})`; x2.lineWidth = 1.4; const nR = 24; for (let i = 0; i < nR; i++) { if (i / nR > ease(cl((f - 0.15) / 0.35))) break; x2.save(); x2.rotate(i / nR * 6.283); x2.translate(0, -Rr * 0.77); RUNE(x2, Rr * 0.05, i + 3); x2.restore(); } x2.restore();
      // a star of two triangles and a hexagram of lines
      if (f > 0.2) { const q = ease(cl((f - 0.2) / 0.3)); x2.save(); x2.rotate(-sp * 0.6); x2.strokeStyle = `rgba(${C[0]},${a})`; x2.lineWidth = 1.8; for (let t = 0; t < 2; t++) { x2.beginPath(); for (let i = 0; i <= 3; i++) { const an = i / 3 * 6.283 + t * Math.PI / 3; const px = Math.cos(an) * Rr * 0.62 * q, py = Math.sin(an) * Rr * 0.62 * q; i ? x2.lineTo(px, py) : x2.moveTo(px, py); } x2.stroke(); } x2.restore(); }
    } });
    if (o.pillar !== false) shape({ delay: max * 0.35, max: max * 0.55, draw: (x2, f) => { x2.globalCompositeOperation = 'lighter'; const a = Math.sin(f * Math.PI); const w = Rr * 0.9; x2.globalAlpha = a * 0.75; x2.drawImage(glow(C[1]), x - w / 2, y - H * 1.1, w, H * 2.2); x2.globalAlpha = a; x2.drawImage(glow(C[3]), x - w * 0.18, y - H * 0.9, w * 0.36, H * 1.8); } });
    for (let i = 0; i < n(36); i++) { const an = R(0, 6.28), d = R(0.2, 1) * Rr; part({ x: x + Math.cos(an) * d, y: y + Math.sin(an) * d * tilt, vx: 0, vy: R(-120, -40), drag: 0.6, t: 'dot', s: R(1.4, 2.6), c: pick(C), max: R(0.8, 1.6), delay: R(0.3, max * 0.6), fade: 'in' }); }
  }
  function spaceCrack(x, y, el = 'dark') { const C = col(el), cr = [];
    const branch = (px, py, an, len, depth) => { const pts = [[px, py]]; let cx = px, cy = py; const seg = 6; for (let i = 0; i < seg; i++) { an += R(-0.5, 0.5); cx += Math.cos(an) * len / seg; cy += Math.sin(an) * len / seg; pts.push([cx, cy]); if (depth < 2 && Math.random() < 0.3) branch(cx, cy, an + R(-1, 1), len * 0.5, depth + 1); } cr.push({ pts, depth }); };
    for (let i = 0; i < 7; i++) branch(x, y, i / 7 * 6.283 + R(-0.3, 0.3), R(90, 190), 0);
    shape({ max: 1.6, draw: (x2, f) => { const grow = ease(cl(f / 0.25)), a = f < 0.7 ? 1 : 1 - (f - 0.7) / 0.3;
      // the void behind the glass
      x2.globalCompositeOperation = 'source-over'; const gr = x2.createRadialGradient(x, y, 0, x, y, 120 * grow); gr.addColorStop(0, `rgba(0,0,0,${0.85 * a})`); gr.addColorStop(0.5, `rgba(${C[2]},${0.35 * a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); x2.fillStyle = gr; x2.fillRect(x - 130, y - 130, 260, 260);
      x2.globalCompositeOperation = 'lighter'; cr.forEach(c => { const k = Math.floor(c.pts.length * grow); if (k < 2) return; [[6, C[0], 0.35], [2.2, C[1], 0.9], [0.9, '255,255,255', 1]].forEach(([w, cc, aa]) => { x2.strokeStyle = `rgba(${cc},${a * aa})`; x2.lineWidth = w / (1 + c.depth * 0.6); x2.beginPath(); c.pts.slice(0, k).forEach((p, i) => i ? x2.lineTo(p[0], p[1]) : x2.moveTo(p[0], p[1])); x2.stroke(); }); }); } });
    shape({ max: 0.18, draw: (x2, f) => { x2.fillStyle = `rgba(255,255,255,${(1 - f) * 0.6})`; x2.fillRect(0, 0, W, H); } });
    setTimeout(() => { for (let i = 0; i < n(26); i++) { const an = R(0, 6.28), d = R(10, 120); part({ x: x + Math.cos(an) * d, y: y + Math.sin(an) * d, vx: Math.cos(an) * R(20, 80), vy: R(-40, 40), ay: 700, drag: 0.5, t: 'shard', s: R(5, 12), c: pick(['210,220,255', '160,170,220', C[1]]), max: R(0.8, 1.3), vr: R(-6, 6), add: false }); } }, 1000);
  }
  function gather(x, y, el = 'gold', dur = 1.1) { const C = col(el);
    for (let i = 0; i < n(60); i++) { const an = R(0, 6.28), d = R(80, 220), t0 = R(0, dur * 0.5), T = dur - t0; part({ x: x + Math.cos(an) * d, y: y + Math.sin(an) * d, vx: -Math.cos(an) * d / T + Math.sin(an) * 60, vy: -Math.sin(an) * d / T - Math.cos(an) * 60, drag: 0, t: 'streak', s: R(1, 2.2), c: pick(C), max: T, k: 0.06, delay: t0 }); }
    shape({ max: dur, draw: (x2, f) => { x2.globalCompositeOperation = 'lighter'; for (let r = 0; r < 3; r++) { x2.strokeStyle = `rgba(${C[r % 2]},${0.3 + 0.6 * f})`; x2.lineWidth = 1.5; x2.beginPath(); x2.arc(x, y, (160 - r * 40) * (1 - ease(f)) + 6, 0, 7); x2.stroke(); }
      const z = 20 + 110 * easeIn(f); x2.globalAlpha = 0.3 + 0.7 * f; x2.drawImage(glow(C[3]), x - z / 2, y - z / 2, z, z); } });
    shape({ delay: dur, max: 0.5, draw: (x2, f) => { x2.globalCompositeOperation = 'lighter'; x2.strokeStyle = `rgba(${C[1]},${1 - f})`; x2.lineWidth = 4 * (1 - f) + 1; x2.beginPath(); x2.arc(x, y, 10 + 160 * ease(f), 0, 7); x2.stroke(); const z = 150 * (1 - f); x2.globalAlpha = 1 - f; x2.drawImage(glow(C[3]), x - z / 2, y - z / 2, z, z); } });
  }

  // ---------------- weather inside a rectangle ----------------
  const WK = {
    fog: { n: 14, mk: r => ({ x: R(r.left - 60, r.right), y: R(r.top, r.bottom), vx: R(6, 18), vy: 0, s: R(50, 110), a: R(0.10, 0.22), c: '190,180,230', t: 'fog' }) },
    embers: { n: 46, mk: (r, init) => ({ x: R(r.left, r.right), y: init ? R(r.top, r.bottom) : r.bottom + 6, vx: R(-10, 10), vy: R(-55, -20), s: R(1, 2.4), a: R(0.5, 1), c: pick(['255,140,50', '255,190,90', '255,90,30']), t: 'ember', ph: R(0, 6) }) },
    ash: { n: 40, mk: (r, init) => ({ x: R(r.left, r.right), y: init ? R(r.top, r.bottom) : r.top - 6, vx: R(-6, 6), vy: R(12, 30), s: R(1.6, 3.2), a: R(0.35, 0.7), c: pick(['150,145,150', '110,105,115', '190,185,190']), t: 'ash', ph: R(0, 6) }) },
    rain: { n: 90, mk: (r, init) => ({ x: R(r.left - 40, r.right), y: init ? R(r.top, r.bottom) : r.top - R(0, 40), vx: 90, vy: R(520, 720), s: 1, a: R(0.25, 0.5), c: '170,200,255', t: 'rain' }) },
    snow: { n: 60, mk: (r, init) => ({ x: R(r.left, r.right), y: init ? R(r.top, r.bottom) : r.top - 6, vx: R(-8, 8), vy: R(18, 45), s: R(1.2, 3), a: R(0.5, 0.95), c: '240,245,255', t: 'snow', ph: R(0, 6) }) },
    storm: { n: 110, flash: true, mk: (r, init) => ({ x: R(r.left - 60, r.right), y: init ? R(r.top, r.bottom) : r.top - R(0, 40), vx: 220, vy: R(700, 900), s: 1, a: R(0.25, 0.5), c: '170,190,255', t: 'rain' }) },
    feathers: { n: 14, mk: (r, init) => ({ x: R(r.left, r.right), y: init ? R(r.top, r.bottom) : r.top - 10, vx: R(-10, 10), vy: R(16, 32), s: R(5, 8), a: R(0.6, 0.9), c: pick(['250,248,255', '235,225,255', '255,240,220']), t: 'feather', ph: R(0, 6), rot: R(0, 6) }) },
    motes: { n: 34, mk: (r, init) => ({ x: R(r.left, r.right), y: init ? R(r.top, r.bottom) : r.bottom + 4, vx: R(-6, 6), vy: R(-18, -6), s: R(1.2, 2.6), a: 0, c: pick(['255,225,150', '255,245,210', '200,190,255']), t: 'mote', ph: R(0, 6) }) },
  };
  function weather(kind, rect) { if (!kind || !WK[kind]) { WX = null; return; } init(); const r = rect || { left: 0, top: 0, right: W, bottom: H, width: W, height: H };
    const k = WK[kind], list = []; for (let i = 0; i < Math.round(k.n * Q); i++) list.push(k.mk(r, true)); WX = { kind, rect: r, list, t: 0, flash: 0, next: R(1.5, 3.5), bolt: null }; wake(); }
  function weatherStep(dt) { const w = WX, r = w.rect, k = WK[w.kind]; w.t += dt;
    g.save(); g.beginPath(); g.rect(r.left, r.top, r.right - r.left, r.bottom - r.top); g.clip();
    if (k.flash) { w.next -= dt; if (w.next <= 0) { w.flash = 1; w.next = R(2.5, 5.5); const x0 = R(r.left + 20, r.right - 20); const pts = [[x0, r.top]]; let x = x0, y = r.top; while (y < r.bottom - 10) { x += R(-22, 22); y += R(12, 26); pts.push([x, y]); } w.bolt = { pts, life: 0 }; }
      if (w.flash > 0) { g.fillStyle = `rgba(200,210,255,${w.flash * 0.35})`; g.fillRect(r.left, r.top, r.right - r.left, r.bottom - r.top); w.flash = Math.max(0, w.flash - dt * 3.2); }
      if (w.bolt) { w.bolt.life += dt; const a = 1 - w.bolt.life / 0.35; if (a <= 0) w.bolt = null; else { g.globalCompositeOperation = 'lighter'; [[5, '150,170,255', 0.4], [1.6, '255,255,255', 1]].forEach(([lw, c, aa]) => { g.strokeStyle = `rgba(${c},${a * aa})`; g.lineWidth = lw; g.beginPath(); w.bolt.pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }); } } }
    for (let i = 0; i < w.list.length; i++) { const p = w.list[i];
      if (p.t === 'ash' || p.t === 'snow' || p.t === 'feather') p.vx += Math.sin(w.t * 1.3 + p.ph) * 14 * dt;
      if (p.t === 'ember') p.vx += Math.sin(w.t * 3 + p.ph) * 30 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const out = p.y > r.bottom + 12 || p.y < r.top - 14 || p.x > r.right + 120;
      if (out) { w.list[i] = k.mk(r, false); continue; }
      if (p.t === 'fog') { const z = p.s * 3; g.globalCompositeOperation = 'source-over'; g.globalAlpha = p.a; g.drawImage(glow(p.c), p.x - z / 2, p.y - z * 0.3, z, z * 0.6); if (p.x > r.right + 60) w.list[i] = k.mk(r, false); }
      else if (p.t === 'ember') { g.globalCompositeOperation = 'lighter'; g.globalAlpha = p.a * (0.6 + 0.4 * Math.sin(w.t * 9 + p.ph)); const z = p.s * 5; g.drawImage(glow(p.c), p.x - z / 2, p.y - z / 2, z, z); }
      else if (p.t === 'ash') { g.globalCompositeOperation = 'source-over'; g.globalAlpha = p.a; g.fillStyle = `rgb(${p.c})`; g.save(); g.translate(p.x, p.y); g.rotate(w.t * 2 + p.ph); g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66); g.restore(); }
      else if (p.t === 'rain') { g.globalCompositeOperation = 'lighter'; g.globalAlpha = p.a; g.strokeStyle = `rgb(${p.c})`; g.lineWidth = 1; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); g.stroke();
        if (p.y > r.bottom - 4) { g.beginPath(); g.ellipse(p.x, r.bottom - 2, 4, 1.2, 0, 0, 7); g.stroke(); } }
      else if (p.t === 'snow') { g.globalCompositeOperation = 'lighter'; g.globalAlpha = p.a; const z = p.s * 3; g.drawImage(glow(p.c), p.x - z / 2, p.y - z / 2, z, z); }
      else if (p.t === 'feather') { p.rot += Math.sin(w.t * 1.5 + p.ph) * dt * 1.5; g.globalAlpha = p.a; g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(${p.c},.9)`; const s = p.s;
        g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(s * 0.5, -s * 0.2, 0, s); g.quadraticCurveTo(-s * 0.45, -s * 0.2, 0, -s); g.fill(); g.strokeStyle = 'rgba(200,190,220,.8)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(0, -s); g.lineTo(0, s * 1.2); g.stroke(); g.restore(); }
      else if (p.t === 'mote') { p.a = Math.min(1, p.a + dt * 0.8); g.globalCompositeOperation = 'lighter'; g.globalAlpha = p.a * (0.5 + 0.5 * Math.sin(w.t * 2 + p.ph)); const z = p.s * 5; g.drawImage(glow(p.c), p.x - z / 2, p.y - z / 2, z, z); }
    }
    g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  // ---------------- UI ----------------
  function title(x, y, text, c, o = {}) { shape({ delay: o.delay || 0, max: o.max || 1.3, draw: (x2, f) => { const s = f < 0.12 ? 0.6 + 0.4 * ease(f / 0.12) : 1, a = f < 0.75 ? Math.min(1, f / 0.08) : 1 - (f - 0.75) / 0.25, dy = -14 * ease(f);
    x2.translate(x, y + dy); x2.scale(s, s); x2.font = `900 ${o.size || 26}px Georgia, "Times New Roman", serif`; x2.textAlign = 'center'; x2.textBaseline = 'middle';
    x2.globalCompositeOperation = 'lighter'; x2.globalAlpha = a * 0.7; const z = (o.size || 26) * 6; x2.drawImage(glow(c[0]), -z / 2, -z / 4, z, z / 2); x2.globalAlpha = 1; x2.globalCompositeOperation = 'source-over';
    x2.lineWidth = 5; x2.strokeStyle = `rgba(20,10,30,${a})`; x2.strokeText(text, 0, 0); const gr = x2.createLinearGradient(0, -14, 0, 14); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, `rgba(${c[0]},${a})`); x2.fillStyle = gr; x2.fillText(text, 0, 0); } }); }
  function levelUp(x, y) { const C = col('light');
    shape({ max: 1.3, draw: (x2, f) => { x2.globalCompositeOperation = 'lighter'; const a = Math.sin(f * Math.PI), w = 70 * (1 - f * 0.4); const gr = x2.createLinearGradient(0, y - 220, 0, y + 30); gr.addColorStop(0, `rgba(${C[0]},0)`); gr.addColorStop(0.8, `rgba(${C[1]},${a * 0.5})`); gr.addColorStop(1, `rgba(${C[1]},0)`); x2.globalAlpha = a * 0.8; x2.drawImage(glow(C[1]), x - w / 2, y - 230, w, 300); x2.globalAlpha = 1;
      for (let i = 0; i < 3; i++) { const q = (f * 1.6 + i / 3) % 1, cy = y + 10 - q * 170; x2.strokeStyle = `rgba(${C[3]},${a * (1 - q)})`; x2.lineWidth = 3; x2.beginPath(); x2.moveTo(x - 22, cy + 10); x2.lineTo(x, cy - 6); x2.lineTo(x + 22, cy + 10); x2.stroke(); }
      x2.strokeStyle = `rgba(${C[1]},${a})`; x2.lineWidth = 2; x2.beginPath(); x2.ellipse(x, y + 22, 60 * ease(Math.min(1, f * 2)), 14 * ease(Math.min(1, f * 2)), 0, 0, 7); x2.stroke(); } });
    for (let i = 0; i < n(26); i++) part({ x: x + R(-36, 36), y: y + R(0, 24), vx: R(-10, 10), vy: R(-180, -70), drag: 0.8, t: 'dot', s: R(1.4, 2.6), c: pick(C), max: R(0.7, 1.2), delay: R(0, 0.4) });
    title(x, y - 70, 'LEVEL UP', C, { delay: 0.15, size: 24 }); }
  function limitBreak(x, y, el = 'soul') { const C = col(el);
    shape({ max: 0.7, draw: (x2, f) => { x2.globalCompositeOperation = 'lighter'; x2.strokeStyle = `rgba(${C[1]},${1 - f * 0.4})`; x2.lineWidth = 4; x2.setLineDash([10, 6]); x2.beginPath(); x2.arc(x, y, 60 - 30 * ease(f), f * 3, f * 3 + 6.28); x2.stroke(); } });
    setTimeout(() => { for (let i = 0; i < 16; i++) { const an = i / 16 * 6.283; part({ x: x + Math.cos(an) * 30, y: y + Math.sin(an) * 30, vx: Math.cos(an) * R(160, 300), vy: Math.sin(an) * R(160, 300), ay: 300, drag: 1.4, t: 'shard', s: R(5, 9), c: pick([C[1], C[3]]), max: R(0.6, 0.9), add: false }); }
      shape({ max: 0.9, draw: (x2, f) => { x2.globalCompositeOperation = 'lighter'; for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283, l = 40 + 220 * ease(f); x2.strokeStyle = `rgba(${i % 2 ? C[0] : C[1]},${1 - f})`; x2.lineWidth = 3 * (1 - f) + 1; x2.beginPath(); x2.moveTo(x + Math.cos(an) * l * 0.3, y + Math.sin(an) * l * 0.3); x2.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); x2.stroke(); }
        const z = 200 * (1 - f * 0.6); x2.globalAlpha = 1 - f; x2.drawImage(glow(C[3]), x - z / 2, y - z / 2, z, z); } });
      title(x, y - 76, 'LIMIT BREAK', C, { size: 24 }); edge(C[0], 0.4, 0.8); }, 650); }
  // reward: a soft orb that opens into light (no coins and no glittering stars)
  function reward(x, y, el = 'gold') { const C = col(el);
    shape({ max: 0.6, draw: (x2, f) => { x2.globalCompositeOperation = 'lighter'; const z = 30 + 50 * Math.sin(f * Math.PI * 3) * 0.2 + 50 * f; x2.globalAlpha = 0.6 + 0.4 * f; x2.drawImage(glow(C[1]), x - z / 2, y - z / 2, z, z); } });
    shape({ delay: 0.6, max: 1.2, draw: (x2, f) => { x2.globalCompositeOperation = 'lighter'; const a = 1 - f; for (let r = 0; r < 2; r++) { x2.strokeStyle = `rgba(${C[r]},${a})`; x2.lineWidth = 2; x2.beginPath(); x2.arc(x, y, 14 + (90 + r * 40) * ease(f), 0, 7); x2.stroke(); }
      const z = 140 * (1 - f * 0.5); x2.globalAlpha = a; x2.drawImage(glow(C[3]), x - z / 2, y - z / 2, z, z); } });
    setTimeout(() => { for (let i = 0; i < n(30); i++) { const an = R(-Math.PI, 0), sp = R(60, 200); part({ x, y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, ay: 60, drag: 1.6, t: 'dot', s: R(1.6, 3), c: pick(C), max: R(0.8, 1.4) }); } }, 600); }
  // a screen change: ink spreads from one corner, holds, then opens from the centre
  function transition(c = '8,5,18') { shape({ max: 1.2, draw: (x2, f) => { x2.fillStyle = `rgb(${c})`; const L = Math.hypot(W, H);
    if (f < 0.45) { const k = ease(f / 0.45); x2.beginPath(); for (let i = 0; i <= 24; i++) { const an = i / 24 * Math.PI / 2, r = L * k * (1 + 0.08 * Math.sin(i * 2.3 + f * 10)); x2.lineTo(Math.cos(an) * r, Math.sin(an) * r); } x2.lineTo(0, 0); x2.fill(); }
    else if (f < 0.55) x2.fillRect(0, 0, W, H);
    else { const k = ease((f - 0.55) / 0.45); x2.fillRect(0, 0, W, H); x2.globalCompositeOperation = 'destination-out'; x2.beginPath(); for (let i = 0; i <= 32; i++) { const an = i / 32 * 6.283, r = L * 0.6 * k * (1 + 0.07 * Math.sin(i * 3.1)); x2.lineTo(W / 2 + Math.cos(an) * r, H / 2 + Math.sin(an) * r); } x2.fill();
      x2.globalCompositeOperation = 'lighter'; x2.strokeStyle = `rgba(233,196,106,${1 - k})`; x2.lineWidth = 2; x2.beginPath(); x2.arc(W / 2, H / 2, L * 0.6 * k, 0, 7); x2.stroke(); } } }); }

  // ---------------- CC0 effect images (lab/fx2, from OpenGameArt; see the LAB's sources) ----------------
  let IM = null; const IMG = {}, TINTC = new Map();
  // ---------------- small building blocks for per-spirit attacks (P3) ----------------
  // burst(x,y,el,{n,speed,t,dir,spread,r,ay,drag,life,s,ci,c,grow,wob,delay,add}) — a spray of one particle shape
  function burst(x, y, el, o = {}) { init(); const c = col(el), N = n(o.n || 12), sp0 = o.speed || 300, spr = o.spread == null ? 0.6 : o.spread, r = o.r || 0;
    for (let i = 0; i < N; i++) { const an = o.dir != null ? o.dir + R(-spr, spr) : R(0, 6.283), sp = R(0.35, 1) * sp0;
      part({ x: x + R(-r, r), y: y + R(-r, r), vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, ay: o.ay || 0, drag: o.drag || 3, max: R(0.6, 1) * (o.life || 0.6), s: R(0.6, 1.2) * (o.s || 4),
        c: o.c || c[o.ci || 0], t: o.t || 'dot', add: o.add !== false, grow: o.grow, wob: o.wob, delay: (o.delay || 0) + (o.stagger ? R(0, o.stagger) : 0), k: o.k }); } }
  // arc(x,y,r,a0,a1,el,{w,dur,delay,tilt}) — a swing trail: a bright crescent that sweeps from a0 to a1 and thins out
  function arc(x, y, r, a0, a1, el, o = {}) { init(); const c = col(el), w = o.w || 10, tilt = o.tilt || 1;
    return shape({ max: o.dur || 0.28, delay: o.delay || 0, draw: (x2, f) => { const head = a0 + (a1 - a0) * ease(Math.min(1, f * 1.8)), tail = a0 + (a1 - a0) * ease(Math.max(0, f * 1.8 - 0.55));
      x2.translate(x, y); x2.scale(1, tilt); x2.globalCompositeOperation = 'lighter'; const a = 1 - f * f, seg = 14;
      x2.strokeStyle = `rgba(${c[0]},${a * 0.32})`; x2.lineWidth = w * 2.6 * (1 - f * 0.5); x2.lineCap = 'round'; x2.beginPath(); x2.arc(0, 0, r, Math.min(head, tail), Math.max(head, tail)); x2.stroke();
      for (let i = 0; i < seg; i++) { const t0 = tail + (head - tail) * i / seg, t1 = tail + (head - tail) * (i + 1) / seg, k = (i + 1) / seg;
        x2.strokeStyle = `rgba(${c[1]},${a * k})`; x2.lineWidth = w * k * (1 - f * 0.6); x2.lineCap = 'round'; x2.beginPath(); x2.arc(0, 0, r, t0, t1, a1 < a0); x2.stroke(); }
      x2.strokeStyle = `rgba(255,255,255,${a * 0.9})`; x2.lineWidth = Math.max(1, w * 0.25); x2.beginPath(); x2.arc(0, 0, r, Math.max(Math.min(head, tail), Math.min(head, tail)), Math.max(head, tail), false); x2.stroke(); } }); }
  // line(x0,y0,x1,y1,el,{w,dur,delay,glow,head}) — a tracer / beam / thrust line that shoots out and fades
  function line(x0, y0, x1, y1, el, o = {}) { init(); const c = col(el), w = o.w || 4;
    return shape({ max: o.dur || 0.22, delay: o.delay || 0, draw: (x2, f) => { const hd = Math.min(1, f * (o.head || 3)), tl = Math.max(0, f * (o.head || 3) - (o.len || 1.2)), a = 1 - f * f * 0.8;
      const ax = x0 + (x1 - x0) * tl, ay = y0 + (y1 - y0) * tl, bx = x0 + (x1 - x0) * hd, by = y0 + (y1 - y0) * hd; x2.globalCompositeOperation = 'lighter'; x2.lineCap = 'round';
      x2.strokeStyle = `rgba(${c[0]},${a * 0.45})`; x2.lineWidth = w * (o.glow || 3); x2.beginPath(); x2.moveTo(ax, ay); x2.lineTo(bx, by); x2.stroke();
      x2.strokeStyle = `rgba(${c[1]},${a})`; x2.lineWidth = w; x2.stroke(); x2.strokeStyle = `rgba(255,255,255,${a})`; x2.lineWidth = Math.max(1, w * 0.35); x2.stroke(); } }); }
  // ring(x,y,el,{r,dur,w,delay,tilt,fill}) — an expanding ring (shock, pulse, sound wave)
  function ring(x, y, el, o = {}) { init(); const c = col(el), r = o.r || 80, w = o.w || 4, tilt = o.tilt || 1;
    return shape({ max: o.dur || 0.45, delay: o.delay || 0, draw: (x2, f) => { const e = ease(f), a = (1 - f) * (o.a || 1); x2.translate(x, y); x2.scale(1, tilt); x2.globalCompositeOperation = 'lighter';
      if (o.fill) { const gr = x2.createRadialGradient(0, 0, 0, 0, 0, r * e + 1); gr.addColorStop(0, `rgba(${c[3]},${a * 0.5})`); gr.addColorStop(1, `rgba(${c[0]},0)`); x2.fillStyle = gr; x2.beginPath(); x2.arc(0, 0, r * e + 1, 0, 7); x2.fill(); }
      x2.strokeStyle = `rgba(${c[1]},${a})`; x2.lineWidth = w * (1 - f * 0.7); x2.beginPath(); x2.arc(0, 0, r * (0.15 + 0.85 * e), 0, 7); x2.stroke(); } }); }
  // glowAt(x,y,el,{s,dur,delay}) — one soft flash of light (muzzle flash, spark core, afterglow)
  function glowAt(x, y, el, o = {}) { part({ x, y, max: o.dur || 0.18, s: o.s || 18, c: col(el)[o.ci == null ? 1 : o.ci], t: o.core ? 'core' : 'dot', delay: o.delay || 0, vr: 0 }); }
  async function imgs(base = '') { if (IM) return IM; try { IM = await (await fetch(base + 'lab/fx2/manifest.json')).json(); } catch (e) { IM = {}; } return IM; }
  function loadImg(k) { if (IMG[k] || !IM || !IM[k]) return; const im = new Image(); im.decoding = 'async'; IMG[k] = { im, ok: false }; im.onload = () => { IMG[k].ok = true; }; im.src = IM[k].file; }
  function tinted(k, c) { const key = k + '|' + c; let t = TINTC.get(key); if (t) return t; const im = IMG[k].im; t = document.createElement('canvas'); t.width = im.naturalWidth; t.height = im.naturalHeight; const x = t.getContext('2d');
    x.drawImage(im, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = `rgb(${c})`; x.fillRect(0, 0, t.width, t.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0);
    x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.35; x.drawImage(im, 0, 0); TINTC.set(key, t); return t; }
  // play(name, x, y, { size, dur, tint, rot, flip, delay, a, add, still: frame index for single shapes })
  function play(k, x, y, o = {}) { const m = IM && IM[k]; if (!m) return; loadImg(k);
    shape({ delay: o.delay || 0, max: o.dur || Math.max(0.6, m.n / 16), draw: (x2, f) => { const e = IMG[k]; if (!e || !e.ok) return; const src = o.tint ? tinted(k, o.tint) : e.im;
      const i = o.still != null ? o.still : Math.min(m.n - 1, Math.floor(Math.min(1, f * (m.n <= 11 ? 1.25 : 1)) * m.n)), sx = (i % m.cols) * m.w, sy = Math.floor(i / m.cols) * m.h, sc = (o.size || 200) / Math.max(m.w, m.h);
      const a = (o.a || 1) * (o.still != null ? (f < 0.15 ? f / 0.15 : 1 - (f - 0.15) / 0.85) : f > 0.75 ? 1 - (f - 0.75) / 0.25 : 1), grow = o.still != null ? 0.85 + 0.25 * ease(Math.min(1, f * 3)) : 1;
      x2.globalCompositeOperation = o.add === false ? 'source-over' : 'lighter'; x2.globalAlpha = Math.max(0, a); x2.translate(x, y); if (o.rot) x2.rotate(o.rot); if (o.flip) x2.scale(-1, 1); x2.scale(sc * grow, sc * grow);
      x2.drawImage(src, sx, sy, m.w, m.h, -m.w / 2, -m.h / 2, m.w, m.h); } }); }
  return { imgs, play, loadImg, init, burst, arc, line, ring, glowAt, col, chain, breakChain, rattle, chainStage, egoBurst, resonance, bigCircle, spaceCrack, gather, weather, levelUp, limitBreak, reward, transition, edge,
    quality(v) { Q = v; }, get Q() { return Q; }, get count() { return P.length + K.length + CH.length + (WX ? WX.list.length : 0); }, get weatherKind() { return WX ? WX.kind : null }, EL };
})();
