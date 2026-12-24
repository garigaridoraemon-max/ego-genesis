'use strict';
// ============================================================================
//  EGO GENESIS — battle effects layer. A canvas drawn ABOVE the battle
//  field (the sky canvas sits behind the cards), additive glow sprites,
//  element-specific spells, slashes, beams, shatter and dissolve.
//  Runs only while something is on screen.
// ============================================================================
const BFX = (() => {
  let cv, g, W = 0, H = 0, D = 1, on = false, last = 0;
  const P = [], K = []; // particles, shapes (slash, beam, ring, flare, circle, bolt, zap)
  const PAL = {
    fire: ['255,110,30', '255,190,70', '255,60,20', '255,235,160'], water: ['70,170,255', '170,225,255', '40,110,255', '230,250,255'],
    wind: ['120,255,200', '210,255,240', '60,220,170', '240,255,250'], earth: ['235,180,95', '190,130,70', '255,215,140', '255,240,200'],
    light: ['255,240,190', '255,215,110', '255,255,255', '255,250,225'], dark: ['185,110,255', '110,40,210', '255,110,220', '235,205,255'],
    heal: ['120,255,170', '210,255,225', '80,230,150', '240,255,245'], guard: ['130,200,255', '210,235,255', '90,160,255', '240,250,255'],
    gold: ['255,220,140', '255,245,210', '255,180,80', '255,255,240'], red: ['255,80,100', '255,160,140', '200,30,60', '255,220,220'],
  };
  const sprites = new Map();
  function glow(c) { // soft round sprite per colour
    let s = sprites.get(c); if (s) return s;
    s = document.createElement('canvas'); s.width = s.height = 64; const x = s.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, `rgba(${c},0.95)`); r.addColorStop(0.5, `rgba(${c},0.32)`); r.addColorStop(1, `rgba(${c},0)`);
    x.fillStyle = r; x.fillRect(0, 0, 64, 64); sprites.set(c, s); return s;
  }
  function resize() { D = Math.min(window.EG_LITE ? 1.25 : 2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  function init() {
    cv = document.createElement('canvas'); cv.id = 'bfx'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv); g = cv.getContext('2d');
    resize(); addEventListener('resize', resize); if (!on) cv.style.display = 'none';
  }
  function wake() { if (!on) { on = true; last = 0; cv.style.display = ''; requestAnimationFrame(frame); } }
  const R = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.floor(Math.random() * l.length)];
  function part(o) { P.push(Object.assign({ vx: 0, vy: 0, life: 0, max: 1, s: 4, c: '255,255,255', t: 'dot', drag: 2, gr: 0, rot: R(0, 6.28), vr: R(-10, 10), a: 1, delay: 0 }, o)); wake(); }
  function shape(o) { const k = Object.assign({ life: 0, delay: 0 }, o); K.push(k); wake(); return k; }

  function frame(now) {
    const t = now / 1000, dt = Math.min(0.04, last ? t - last : 0.016); last = t;
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    // shapes
    for (let i = K.length - 1; i >= 0; i--) { const k = K[i]; if (k.delay > 0) { k.delay -= dt; continue; } k.life += dt; if (k.life > k.max) { K.splice(i, 1); continue; } drawShape(k, k.life / k.max, t); }
    // particles
    g.globalCompositeOperation = 'lighter';
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; if (p.delay > 0) { p.delay -= dt; continue; } p.life += dt; if (p.life > p.max) { P.splice(i, 1); continue; }
      if (p.to) { const dx = p.to[0] - p.x, dy = p.to[1] - p.y, d = Math.hypot(dx, dy) || 1, sp = p.sp || 600; p.vx += dx / d * sp * dt * 6; p.vy += dy / d * sp * dt * 6;
        const tx = -dy / d, ty = dx / d; p.vx += tx * (p.swirl || 0) * dt; p.vy += ty * (p.swirl || 0) * dt; }
      const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy = p.vy * k + p.gr * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      const f = p.life / p.max, a = p.a * (f < 0.12 ? f / 0.12 : 1 - (f - 0.12) / 0.88);
      g.globalAlpha = Math.max(0, a);
      if (p.t === 'dot' || p.t === 'ember') { const s = p.s * (p.t === 'ember' ? 0.7 + 0.3 * Math.sin(p.life * 30 + p.rot) : 1) * (p.grow ? 1 + f * p.grow : 1); g.drawImage(glow(p.c), p.x - s * 2, p.y - s * 2, s * 4, s * 4); }
      else if (p.t === 'streak') { const l = Math.hypot(p.vx, p.vy) * (p.len || 0.05); const n = Math.atan2(p.vy, p.vx); g.save(); g.translate(p.x, p.y); g.rotate(n);
        const gr = g.createLinearGradient(-l, 0, 0, 0); gr.addColorStop(0, `rgba(${p.c},0)`); gr.addColorStop(1, `rgba(${p.c},1)`); g.fillStyle = gr; g.fillRect(-l, -p.s / 2, l, p.s);
        g.fillStyle = '#fff'; g.fillRect(-Math.min(l, 6), -p.s / 4, Math.min(l, 6), p.s / 2); g.restore(); }
      else if (p.t === 'shard') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = `rgba(${p.c},1)`; g.beginPath(); g.moveTo(0, -p.s * 1.6); g.lineTo(p.s * 0.7, 0); g.lineTo(0, p.s * 1.1); g.lineTo(-p.s * 0.6, -p.s * 0.2); g.closePath(); g.fill();
        g.globalAlpha *= 0.8; g.strokeStyle = '#fff'; g.lineWidth = 0.8; g.stroke(); g.restore(); }
      else if (p.t === 'star') { const s = p.s * (1 - f * 0.4); g.save(); g.translate(p.x, p.y); g.rotate(p.rot * 0.2); g.fillStyle = `rgba(${p.c},1)`; g.beginPath();
        for (let j = 0; j < 8; j++) { const r = j % 2 ? s * 0.28 : s * 1.6, an = j * Math.PI / 4; g.lineTo(Math.cos(an) * r, Math.sin(an) * r); } g.closePath(); g.fill(); g.restore(); }
      else if (p.t === 'leaf') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = `rgba(${p.c},1)`; g.beginPath(); g.ellipse(0, 0, p.s * 1.6, p.s * 0.45, 0, 0, 6.283); g.fill(); g.restore(); }
      else if (p.t === 'glyph') { const s = p.s * (p.grow ? 1 + f * p.grow : 1); g.drawImage(glow(p.c), p.x - s * 2.2, p.y - s * 2.2, s * 4.4, s * 4.4);
        g.save(); g.translate(p.x, p.y); g.rotate(p.rot * 0.12); g.font = `700 ${Math.round(s * 3.4)}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = `rgba(${p.c},1)`; g.fillText(p.ch, 0, 0); g.globalAlpha *= 0.7; g.fillStyle = '#fff'; g.font = `700 ${Math.round(s * 2.2)}px serif`; g.fillText(p.ch, 0, 0); g.restore(); }
      else if (p.t === 'smoke') { g.globalCompositeOperation = 'source-over'; const s = p.s * (1 + f * 1.6); g.globalAlpha = Math.max(0, a) * 0.35; g.drawImage(glow(p.c), p.x - s * 2, p.y - s * 2, s * 4, s * 4); g.globalCompositeOperation = 'lighter'; }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (P.length > 900) P.splice(0, P.length - 900);
    if (P.length || K.length) requestAnimationFrame(frame); else { on = false; g.clearRect(0, 0, W, H); cv.style.display = 'none'; }
  }
  const ease = x => 1 - Math.pow(1 - x, 3);
  function drawShape(k, f, t) {
    g.globalCompositeOperation = k.normal ? 'source-over' : 'lighter';
    if (k.t === 'slash') { // crescent blade trail
      const grow = ease(Math.min(1, f / 0.35)), fade = f < 0.35 ? 1 : 1 - (f - 0.35) / 0.65, a0 = k.a0, a1 = k.a0 + (k.a1 - k.a0) * grow, n = 22;
      for (const [w, col, al] of [[k.w * 2.2, k.c, 0.35], [k.w, k.c, 0.9], [k.w * 0.4, '255,255,255', 1]]) {
        g.globalAlpha = al * fade; g.fillStyle = `rgba(${col},1)`; g.beginPath();
        for (let i = 0; i <= n; i++) { const an = a0 + (a1 - a0) * i / n, th = Math.sin(Math.PI * i / n) * w; g.lineTo(k.x + Math.cos(an) * (k.r + th / 2), k.y + Math.sin(an) * (k.r + th / 2) * k.sq); }
        for (let i = n; i >= 0; i--) { const an = a0 + (a1 - a0) * i / n, th = Math.sin(Math.PI * i / n) * w; g.lineTo(k.x + Math.cos(an) * (k.r - th / 2), k.y + Math.sin(an) * (k.r - th / 2) * k.sq); }
        g.closePath(); g.fill(); } }
    else if (k.t === 'beam') { // vertical pillar from the sky
      const o = f < 0.2 ? f / 0.2 : 1 - (f - 0.2) / 0.8, w = k.w * (0.4 + 0.6 * ease(Math.min(1, f / 0.2))) * (1 - f * 0.5);
      const gr = g.createLinearGradient(k.x - w, 0, k.x + w, 0); gr.addColorStop(0, `rgba(${k.c},0)`); gr.addColorStop(0.3, `rgba(${k.c},${0.5 * o})`); gr.addColorStop(0.5, `rgba(255,255,255,${o})`); gr.addColorStop(0.7, `rgba(${k.c},${0.5 * o})`); gr.addColorStop(1, `rgba(${k.c},0)`);
      g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(k.x - w, (k.y0 ?? -20), w * 2, k.y - (k.y0 ?? -20) + 20);
      g.globalAlpha = o; g.drawImage(glow(k.c), k.x - w * 2.5, k.y - w * 1.2, w * 5, w * 2.4); }
    else if (k.t === 'ring') { const r = k.r0 + (k.r1 - k.r0) * ease(f), a = 1 - f; g.globalAlpha = a; g.strokeStyle = `rgba(${k.c},1)`; g.lineWidth = k.w * (1 - f * 0.7) + 0.5;
      g.beginPath(); g.ellipse(k.x, k.y, r, r * (k.sq || 1), 0, 0, 6.283); g.stroke(); if (k.fill) { g.globalAlpha = a * 0.18; g.fillStyle = `rgba(${k.c},1)`; g.fill(); } }
    else if (k.t === 'flare') { const s = k.s * (f < 0.15 ? f / 0.15 : 1) * (1 - f * 0.3), a = f < 0.15 ? 1 : 1 - (f - 0.15) / 0.85; g.globalAlpha = a;
      g.drawImage(glow(k.c), k.x - s, k.y - s, s * 2, s * 2); g.fillStyle = '#fff';
      for (const [an, l, th] of [[0, 2.6, 0.05], [Math.PI / 2, 2.6, 0.05], [Math.PI / 4, 1.3, 0.035], [-Math.PI / 4, 1.3, 0.035]]) { g.save(); g.translate(k.x, k.y); g.rotate(an + (k.spin || 0) * f);
        const gr = g.createLinearGradient(-s * l, 0, s * l, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(${k.c},1)`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(-s * l, -s * th, s * l * 2, s * th * 2); g.restore(); } }
    else if (k.t === 'circle') { // rotating magic circle (flattened)
      const a = f < 0.15 ? f / 0.15 : f > 0.75 ? 1 - (f - 0.75) / 0.25 : 1, r = k.r * (0.7 + 0.3 * ease(Math.min(1, f / 0.25))); g.save(); g.translate(k.x, k.y); g.scale(1, k.sq || 0.42); g.rotate(t * (k.spin || 1.2));
      g.globalAlpha = a; g.strokeStyle = `rgba(${k.c},1)`; g.lineWidth = 2.2; g.beginPath(); g.arc(0, 0, r, 0, 6.283); g.stroke(); g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, r * 0.82, 0, 6.283); g.stroke();
      g.beginPath(); for (let j = 0; j <= 7; j++) { const an = j * 6.283 * 3 / 7; g.lineTo(Math.cos(an) * r * 0.82, Math.sin(an) * r * 0.82); } g.stroke();
      for (let j = 0; j < 12; j++) { const an = j / 12 * 6.283; g.fillStyle = `rgba(${k.c},1)`; g.fillRect(Math.cos(an) * r * 0.91 - 2, Math.sin(an) * r * 0.91 - 2, 4, 4); }
      g.globalAlpha = a * 0.25; g.drawImage(glow(k.c), -r, -r, r * 2, r * 2); g.restore(); }
    else if (k.t === 'bolt' || k.t === 'zap') { // projectile trail or lightning
      const a = k.t === 'zap' ? (Math.random() < 0.7 ? 1 - f : 0.2) : 1 - f; g.globalAlpha = a; g.strokeStyle = `rgba(${k.c},1)`; g.lineCap = 'round';
      const pts = k.pts || (k.pts = jag(k.x0, k.y0, k.x1, k.y1, k.t === 'zap' ? 9 : 1, k.t === 'zap' ? 26 : 0));
      for (const [w, col] of [[k.w * 3, k.c], [k.w, '255,255,255']]) { g.lineWidth = w; g.strokeStyle = `rgba(${col},${w > k.w ? 0.45 : 1})`; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
      if (k.t === 'zap' && Math.random() < 0.3) k.pts = null; }
    else if (k.t === 'draw') { g.save(); k.fn(g, f, k, t); g.restore(); }
    else if (k.t === 'vignette') { const a = (f < 0.2 ? f / 0.2 : 1 - (f - 0.2) / 0.8) * k.a; const gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.75);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(${k.c},1)`); g.globalCompositeOperation = 'source-over'; g.globalAlpha = a; g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    else if (k.t === 'crack') { const a = f < 0.1 ? 1 : 1 - (f - 0.1) / 0.9; g.globalAlpha = a; g.strokeStyle = `rgba(${k.c},1)`; g.lineWidth = 2;
      (k.lines || (k.lines = Array.from({ length: 7 }, (_, i) => jag(k.x, k.y, k.x + Math.cos(i / 7 * 6.283 + R(-0.3, 0.3)) * R(30, 70), k.y + Math.sin(i / 7 * 6.283) * R(10, 26), 4, 8)))).forEach(l => { g.beginPath(); l.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  function jag(x0, y0, x1, y1, n, amp) { const pts = [[x0, y0]], dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    for (let i = 1; i < n; i++) { const f = i / n, o = R(-amp, amp); pts.push([x0 + dx * f + nx * o, y0 + dy * f + ny * o]); } pts.push([x1, y1]); return pts; }

  // ---------------- composed effects ----------------
  const fx = {
    init, PAL, part, shape, glow, R, pick, jag, ease, get W() { return W; }, get H() { return H; },
    // generic sparks
    sparks(x, y, n, el = 'gold', sp = 320, o = {}) { const c = PAL[el] || PAL.gold; for (let i = 0; i < n; i++) { const a = R(0, 6.283), v = R(0.3, 1) * sp;
      part({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), t: o.t || 'streak', s: R(1.5, 3), c: pick(c), max: R(0.35, 0.7), drag: 3.2, len: 0.06, gr: o.gr || 0 }); } },
    impact(x, y, el = 'gold', big) { const c = PAL[el] || PAL.gold; shape({ t: 'flare', x, y, s: big ? 90 : 56, c: c[0], max: big ? 0.5 : 0.36, spin: 0.6 });
      shape({ t: 'ring', x, y, r0: 8, r1: big ? 110 : 64, w: big ? 7 : 4, c: c[1], max: big ? 0.5 : 0.36 }); fx.sparks(x, y, big ? 30 : 14, el, big ? 520 : 360); },
    slash(x, y, el = 'gold', i = 0) { const c = PAL[el] || PAL.gold, dir = i % 2 ? -1 : 1, a0 = dir > 0 ? -2.6 : -0.5;
      shape({ t: 'slash', x: x + R(-8, 8), y: y + R(-6, 6), r: 46, sq: 0.62, a0, a1: a0 + dir * 2.3, w: 14, c: c[0], max: 0.34 }); },
    // energy gathers into the caster before a skill
    charge(x, y, el = 'gold', n = 26) { const c = PAL[el] || PAL.gold; for (let i = 0; i < n; i++) { const a = R(0, 6.283), d = R(70, 140);
      part({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, to: [x, y], sp: 260, swirl: 260, drag: 4, t: 'dot', s: R(2, 4), c: pick(c), max: 0.42 }); }
      shape({ t: 'circle', x, y: y + 34, r: 62, c: c[0], max: 0.9, spin: 2.4 }); },
    // orb flying from caster to target
    bolt(x0, y0, x1, y1, el = 'gold') { const c = PAL[el] || PAL.gold, n = 14; for (let i = 0; i < n; i++) { const f = i / n;
      part({ x: x0 + (x1 - x0) * f, y: y0 + (y1 - y0) * f - Math.sin(Math.PI * f) * 40, delay: f * 0.18, t: 'dot', s: 7 - f * 3, c: c[0], max: 0.28, drag: 1 });
      part({ x: x0 + (x1 - x0) * f, y: y0 + (y1 - y0) * f - Math.sin(Math.PI * f) * 40, delay: f * 0.18, t: 'dot', s: 3, c: '255,255,255', max: 0.2, drag: 1 }); } },
    // element spells landing on a target
    fire(x, y, big, P = PAL.fire) { for (let i = 0; i < (big ? 46 : 28); i++) part({ x: x + R(-26, 26), y: y + R(0, 30), vx: R(-40, 40), vy: R(-260, -90), t: 'ember', s: R(4, 9), c: pick(P), max: R(0.5, 0.95), drag: 1.4 });
      for (let i = 0; i < 8; i++) part({ x: x + R(-20, 20), y: y + R(-10, 20), vx: R(-20, 20), vy: R(-80, -30), t: 'smoke', s: R(10, 16), c: '60,30,20', max: 1.1, drag: 1 });
      shape({ t: 'ring', x, y: y + 30, r0: 10, r1: big ? 120 : 80, sq: 0.32, w: 6, c: P[0], max: 0.5, fill: true }); fx.sparks(x, y, 16, 'fire', 420, { up: 120 }); },
    water(x, y, big, P = PAL.water) { for (let i = 0; i < (big ? 40 : 26); i++) { const a = R(-3.0, -0.15); part({ x, y: y + 10, vx: Math.cos(a) * R(120, 340), vy: Math.sin(a) * R(160, 380), gr: 900, t: 'dot', s: R(2.5, 5), c: pick(P), max: R(0.5, 0.9), drag: 0.6 }); }
      for (let j = 0; j < 3; j++) shape({ t: 'ring', x, y: y + 28, r0: 6, r1: 70 + j * 26, sq: 0.3, w: 3, c: P[j % 2], max: 0.7, delay: j * 0.1 });
      for (let i = 0; i < 10; i++) part({ x: x + R(-30, 30), y: y + R(0, 30), vy: R(-90, -40), t: 'dot', s: R(1.5, 3), c: P[3], max: 1, drag: 0.5 }); },
    wind(x, y, big, P = PAL.wind) { for (let j = 0; j < (big ? 5 : 3); j++) { const a0 = R(-3.1, 0); shape({ t: 'slash', x: x + R(-14, 14), y: y + R(-14, 14), r: R(36, 56), sq: R(0.3, 0.7), a0, a1: a0 + (Math.random() < 0.5 ? 2.4 : -2.4), w: 9, c: pick(P), max: 0.32, delay: j * 0.07 }); }
      for (let i = 0; i < 26; i++) { const a = R(0, 6.283); part({ x: x + Math.cos(a) * 50, y: y + Math.sin(a) * 30, vx: -Math.sin(a) * 320, vy: Math.cos(a) * 200 - 60, t: 'leaf', s: R(2, 4), c: pick(P), max: R(0.5, 0.8), drag: 1.5 }); } },
    earth(x, y, big, P = PAL.earth) { shape({ t: 'crack', x, y: y + 34, c: P[0], max: 0.9 }); shape({ t: 'ring', x, y: y + 34, r0: 10, r1: big ? 140 : 96, sq: 0.28, w: 8, c: P[2], max: 0.55 });
      for (let i = 0; i < (big ? 30 : 20); i++) part({ x: x + R(-30, 30), y: y + 30, vx: R(-160, 160), vy: R(-420, -180), gr: 1100, t: 'shard', s: R(3, 7), c: pick(P), max: R(0.6, 0.9), drag: 0.4 });
      for (let i = 0; i < 6; i++) part({ x: x + R(-40, 40), y: y + 30, vx: R(-40, 40), vy: R(-40, -10), t: 'smoke', s: R(12, 18), c: '120,90,60', max: 1, drag: 1 }); },
    light(x, y, big, P = PAL.light) { shape({ t: 'beam', x, y: y + 20, w: big ? 46 : 32, c: P[1], max: 0.7 }); shape({ t: 'flare', x, y, s: big ? 110 : 70, c: P[0], max: 0.6, spin: 1, delay: 0.08 });
      for (let i = 0; i < (big ? 30 : 18); i++) part({ x: x + R(-30, 30), y: y + R(-50, 30), vy: R(-140, -40), t: 'star', s: R(3, 6), c: pick(P), max: R(0.5, 0.9), drag: 1.5, delay: 0.1 }); },
    dark(x, y, big, P = PAL.dark) { for (let i = 0; i < (big ? 44 : 30); i++) { const a = R(0, 6.283), d = R(60, 110); part({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.8, to: [x, y], sp: 220, swirl: 520, drag: 3.5, t: 'dot', s: R(2.5, 5), c: pick(P), max: 0.5 }); }
      shape({ t: 'circle', x, y, r: 56, sq: 0.9, c: P[0], max: 0.6, spin: -5 });
      setTimeout(() => { shape({ t: 'flare', x, y, s: big ? 100 : 66, c: P[2], max: 0.45 }); fx.sparks(x, y, 22, 'dark', 440); shape({ t: 'ring', x, y, r0: 6, r1: 90, w: 5, c: P[0], max: 0.45 }); }, 300); },
    zap(x0, y0, x1, y1, el = 'light') { shape({ t: 'zap', x0, y0, x1, y1, w: 2.4, c: (PAL[el] || PAL.light)[0], max: 0.4 }); },
    spell(el, x, y, big, P) { (fx[el] || fx.light)(x, y, big, P); },
    heal(x, y) { for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283 * 2; part({ x: x + Math.cos(a) * 34, y: y + 40 - i * 3, vx: -Math.sin(a) * 60, vy: R(-130, -70), t: i % 3 ? 'dot' : 'star', s: R(2.5, 4.5), c: pick(PAL.heal), max: R(0.7, 1.1), drag: 1, delay: i * 0.012 }); }
      shape({ t: 'circle', x, y: y + 40, r: 46, c: PAL.heal[0], max: 0.9, spin: 1.6 }); },
    barrier(x, y) { shape({ t: 'ring', x, y, r0: 30, r1: 62, w: 5, c: PAL.guard[0], max: 0.6, fill: true }); shape({ t: 'flare', x, y: y - 30, s: 40, c: PAL.guard[1], max: 0.45 });
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; part({ x: x + Math.cos(a) * 56, y: y + Math.sin(a) * 56, vx: Math.cos(a) * 30, vy: Math.sin(a) * 30, t: 'dot', s: 3, c: PAL.guard[1], max: 0.5 }); } },
    buff(x, y) { for (let i = 0; i < 14; i++) part({ x: x + R(-30, 30), y: y + R(0, 40), vy: R(-200, -120), t: 'streak', s: 2.4, len: 0.08, c: pick(PAL.gold), max: 0.6, drag: 0.8 }); },
    debuff(x, y) { for (let i = 0; i < 14; i++) part({ x: x + R(-30, 30), y: y + R(-40, 0), vy: R(120, 200), t: 'streak', s: 2.4, len: 0.08, c: pick(PAL.dark), max: 0.6, drag: 0.8 }); },
    // BREAK: glass shards burst out
    shatter(x, y) { for (let i = 0; i < 46; i++) { const a = R(0, 6.283), v = R(160, 620); part({ x: x + R(-20, 20), y: y + R(-20, 20), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, gr: 700, t: 'shard', s: R(3, 8), c: pick(['255,200,120', '255,240,210', '255,160,70', '200,230,255']), max: R(0.7, 1.2), drag: 1.2 }); }
      shape({ t: 'flare', x, y, s: 140, c: '255,180,80', max: 0.6, spin: 2 }); shape({ t: 'ring', x, y, r0: 10, r1: 170, w: 9, c: '255,190,90', max: 0.55 }); shape({ t: 'ring', x, y, r0: 10, r1: 120, w: 4, c: '255,255,240', max: 0.4, delay: 0.08 }); },
    // KO: the card turns into rising ash
    dissolve(r, el = 'dark') { for (let i = 0; i < 60; i++) part({ x: R(r.left, r.right), y: R(r.top, r.bottom), vx: R(-30, 30), vy: R(-110, -30), t: 'dot', s: R(1.5, 3.5), c: pick([...PAL[el] || PAL.dark, '200,190,230']), max: R(0.8, 1.5), drag: 0.6, delay: R(0, 0.35) }); },
    vignette(c = '120,0,30', a = 0.65, max = 1.2) { shape({ t: 'vignette', c, a, max }); },
    meteor(x, y, el = 'gold', delay = 0) { const c = PAL[el] || PAL.gold, sx = x + R(80, 160), sy = -40;
      for (let i = 0; i < 12; i++) { const f = i / 12; part({ x: sx + (x - sx) * f, y: sy + (y - sy) * f, delay: delay + f * 0.22, t: 'dot', s: 9 - f * 4, c: c[0], max: 0.26, drag: 1 }); }
      setTimeout(() => { fx.impact(x, y, el, true); fx.spell(el, x, y, true); }, (delay + 0.24) * 1000); },
    burstRing(x, y, el = 'gold', r1 = 220) { const c = PAL[el] || PAL.gold; shape({ t: 'ring', x, y, r0: 10, r1, w: 10, c: c[0], max: 0.7 }); shape({ t: 'circle', x, y, r: r1 * 0.6, c: c[1], max: 1.3, spin: 1 }); },
  };
  return fx;
})();
