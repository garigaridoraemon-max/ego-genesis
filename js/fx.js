/* EGO GENESIS — canvas effects: nebula sky, particles, procedural magic circles */
'use strict';
const FX = (() => {
  let DPR = 2, lastDraw = 0;
  const mote = (() => { const c = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d'), r = g.createRadialGradient(24, 24, 0, 24, 24, 24); r.addColorStop(0, 'rgba(255,232,190,1)'); r.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = r; g.fillRect(0, 0, 48, 48); return c; })();
  let cv, cx, W = 0, H = 0, neb = null, stars = [], motes = [], parts = [], rings = [], tint = [123, 92, 255], tintTarget = [123, 92, 255];
  let circle = null; // {x,y,r,prog,alpha,spin,color,intensity}
  let pillar = 0, flash = 0, shake = 0, gather = 0, last = 0, running = true;
  let flashC = '255,250,240', pillarC = null, lines = 0, orbit = null, dim = 0, bgA = 1, bgNow = 1;

  // --- seeded RNG + value noise for the nebula ---
  function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function makeNoise(seed) {
    const r = rng(seed), p = new Float32Array(256 * 256); for (let i = 0; i < p.length; i++) p[i] = r();
    const s = t => t * t * (3 - 2 * t);
    const v = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = s(x - xi), yf = s(y - yi);
      const a = p[(yi & 255) * 256 + (xi & 255)], b = p[(yi & 255) * 256 + ((xi + 1) & 255)], c = p[((yi + 1) & 255) * 256 + (xi & 255)], d = p[((yi + 1) & 255) * 256 + ((xi + 1) & 255)];
      return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf; };
    return (x, y, o = 5) => { let t = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { t += v(x * f, y * f) * a; f *= 2.03; a *= 0.5; } return t; };
  }
  function buildNebula() {
    const w = 180, h = 320, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), img = g.createImageData(w, h), n = makeNoise(7), m = makeNoise(13);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h;
      const warp = n(u * 3 + 10, v * 3, 4) * 2.2;
      const a = n(u * 2.2 + warp, v * 2.2 + warp * 0.6, 6);
      const b = m(u * 4 - warp, v * 4, 5);
      const dust = Math.max(0, a - 0.42) * 2.6, veil = Math.pow(Math.max(0, b - 0.35), 1.6) * 2;
      const vign = 1 - Math.pow(Math.hypot(u - 0.5, (v - 0.42) * 0.8) * 1.35, 2);
      const k = Math.max(0, vign);
      const i = (y * w + x) * 4;
      // deep indigo base, violet dust, cyan-gold veil highlights
      img.data[i] = (8 + dust * 120 + veil * 160 * (1 - v)) * k;
      img.data[i + 1] = (6 + dust * 50 + veil * 120 * (1 - v * 0.5)) * k;
      img.data[i + 2] = (22 + dust * 170 + veil * 150) * k;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0); return c;
  }
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, window.EG_LITE ? 1.25 : 2);
    W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    cx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const r = rng(42); stars = [];
    const cnt = Math.round(W * H / 2600);
    for (let i = 0; i < cnt; i++) stars.push({ x: r() * W, y: r() * H, s: Math.pow(r(), 3) * 1.6 + 0.3, p: r() * 6.28, sp: 0.5 + r() * 2, d: 0.2 + r() * 0.8 });
    motes = []; for (let i = 0; i < 46; i++) motes.push(newMote(r, true));
  }
  function newMote(r = Math.random, any) { return { x: r() * W, y: any ? r() * H : H + 10, vy: -(6 + r() * 18), vx: (r() - 0.5) * 6, s: 0.6 + r() * 2.2, a: 0.2 + r() * 0.6, p: r() * 6.28 }; }

  // --- procedural rune glyphs ---
  const RUNES = (() => { const r = rng(99), out = []; const pts = []; for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) pts.push([x / 2 - 0.5, y / 3 - 0.5]);
    for (let k = 0; k < 32; k++) { const strokes = [[1, 10]]; const n = 1 + Math.floor(r() * 3); // a stem plus branches
      for (let j = 0; j < n; j++) { let a = Math.floor(r() * 12), b = Math.floor(r() * 12); if (a === b) b = (b + 4) % 12; strokes.push([a, b]); }
      if (r() < 0.5) strokes[0] = [0 + Math.floor(r() * 3), 9 + Math.floor(r() * 3)];
      out.push(strokes.map(([a, b]) => [pts[a], pts[b]])); }
    return out; })();
  function rune(g, i, x, y, s, rot) { g.save(); g.translate(x, y); g.rotate(rot); g.beginPath();
    for (const [[x1, y1], [x2, y2]] of RUNES[i % RUNES.length]) { g.moveTo(x1 * s * 0.7, y1 * s); g.lineTo(x2 * s * 0.7, y2 * s); } g.stroke(); g.restore(); }

  function poly(g, x, y, r, n, step, rot, prog) { // star polygon {n/step}
    g.beginPath(); const tot = n; const draw = Math.max(0, Math.min(1, prog)) * tot;
    for (let i = 0; i <= Math.ceil(draw); i++) { const k = Math.min(i, draw); const a0 = rot + (Math.floor(k) * step) / n * 6.2832; const a1 = rot + ((Math.floor(k) + 1) * step) / n * 6.2832; const f = k - Math.floor(k);
      const px = Math.cos(a0) * r + (Math.cos(a1) - Math.cos(a0)) * r * f, py = Math.sin(a0) * r + (Math.sin(a1) - Math.sin(a0)) * r * f;
      if (i === 0) g.moveTo(x + Math.cos(a0) * r, y + Math.sin(a0) * r); else g.lineTo(x + px, y + py); }
    g.stroke(); }
  function arc(g, x, y, r, a0, prog, w) { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a0, a0 + 6.2832 * Math.max(0, Math.min(1, prog))); g.stroke(); }

  function drawCircle(g, c, t) {
    const { x, y, r } = c, p = c.prog, al = c.alpha * (0.85 + 0.15 * Math.sin(t * 3));
    if (al <= 0.01) return;
    const col = c.color || '255,214,140';
    g.save(); g.globalCompositeOperation = 'lighter';
    // inner glow disc
    const rg = g.createRadialGradient(x, y, 0, x, y, r * 1.15);
    rg.addColorStop(0, `rgba(${col},${0.22 * al * (0.4 + c.intensity)})`); rg.addColorStop(0.6, `rgba(${col},${0.06 * al})`); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r * 1.15, 0, 6.2832); g.fill();
    for (const pass of [0, 1]) { // pass0 = soft wide glow, pass1 = crisp line
      g.strokeStyle = pass ? `rgba(255,248,228,${0.9 * al})` : `rgba(${col},${0.22 * al})`;
      const lw = pass ? 1 : 5; const S = c.spin * t;
      arc(g, x, y, r, -1.57, p * 1.6, 1.6 * lw);
      arc(g, x, y, r * 0.93, 1.57, p * 1.6 - 0.1, 0.8 * lw);
      arc(g, x, y, r * 0.70, -1.57 + S * 0.3, p * 1.5 - 0.25, 1.2 * lw);
      arc(g, x, y, r * 0.64, S * 0.3, p * 1.5 - 0.3, 0.6 * lw);
      arc(g, x, y, r * 0.30, -S, p * 1.4 - 0.4, 1 * lw);
      arc(g, x, y, r * 0.12, S, p * 1.4 - 0.5, 1 * lw);
      g.lineWidth = 1.1 * lw;
      poly(g, x, y, r * 0.64, 7, 3, S * 0.3 - 1.57, (p - 0.25) * 1.6);
      poly(g, x, y, r * 0.30, 6, 2, -S - 1.57, (p - 0.45) * 2);
      poly(g, x, y, r * 0.30, 6, 1, -S - 1.57, (p - 0.5) * 2);
      // tick marks
      const ticks = 72, tp = Math.max(0, Math.min(1, (p - 0.1) * 1.5)) * ticks; g.lineWidth = 0.8 * lw; g.beginPath();
      for (let i = 0; i < tp; i++) { const a = i / ticks * 6.2832 - S * 0.15; const l = i % 6 === 0 ? 0.055 : 0.025;
        g.moveTo(x + Math.cos(a) * r * 0.93, y + Math.sin(a) * r * 0.93); g.lineTo(x + Math.cos(a) * r * (0.93 - l), y + Math.sin(a) * r * (0.93 - l)); }
      g.stroke();
      // rune band
      const nR = 28, rp = Math.max(0, Math.min(1, (p - 0.2) * 1.6)) * nR; g.lineWidth = 0.9 * lw;
      for (let i = 0; i < rp; i++) { const a = i / nR * 6.2832 - S * 0.15; rune(g, i * 7 + 3, x + Math.cos(a) * r * 0.815, y + Math.sin(a) * r * 0.815, r * 0.07, a + 1.5708); }
      // inner rune band (counter-rotating)
      const nI = 14, ip = Math.max(0, Math.min(1, (p - 0.4) * 1.8)) * nI;
      for (let i = 0; i < ip; i++) { const a = -i / nI * 6.2832 + S * 0.3; rune(g, i * 5 + 11, x + Math.cos(a) * r * 0.47, y + Math.sin(a) * r * 0.47, r * 0.05, a + 1.5708); }
      // orbiting satellite circles
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.2832 + S * 0.3 - 1.57; const sp = (p - 0.55 - i * 0.03) * 3; if (sp <= 0) continue;
        arc(g, x + Math.cos(a) * r * 0.64, y + Math.sin(a) * r * 0.64, r * 0.045, a, sp, 0.9 * lw); }
    }
    g.restore();
  }

  function burst(x, y, n, o = {}) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.2832, sp = (o.speed || 300) * (0.25 + Math.random());
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 0), life: 0, max: (o.life || 1.1) * (0.5 + Math.random()), s: (o.size || 2) * (0.5 + Math.random()), c: o.colors ? o.colors[i % o.colors.length] : '255,220,150', drag: o.drag || 2.2, g: o.grav || 0, streak: o.streak !== false && !o.kind, kind: o.kind, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 14 }); }
  }
  // confetti / sparkle rain from the top edge
  function rain(n, o = {}) { for (let i = 0; i < n; i++) parts.push({ x: Math.random() * W, y: -20 - Math.random() * H * 0.6, vx: (Math.random() - 0.5) * 60, vy: 60 + Math.random() * 140, life: 0, max: (o.life || 3.2) * (0.7 + Math.random() * 0.5),
      s: (o.size || 4) * (0.6 + Math.random() * 0.8), c: o.colors ? o.colors[i % o.colors.length] : '255,220,150', drag: 0.4, g: o.grav || 120, streak: false, kind: o.kind || 'conf', rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 12 });
  }
  function ring(x, y, o = {}) { rings.push({ x, y, r: o.r0 || 10, v: o.speed || 900, life: 0, max: o.life || 0.9, w: o.w || 6, c: o.c || '255,230,180', prism: !!o.prism }); }
  function setTint(hex) { const n = parseInt(hex.slice(1), 16); tintTarget = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

  function frame(now) {
    if (!running) return; requestAnimationFrame(frame);
    // with only the slow sky on screen, half the frames are enough; every effect still runs at full speed
    const calmSky = !parts.length && !rings.length && !circle && !orbit && !(gather > 0) && lines < 0.01 && shake <= 0 && flash < 0.005 && Math.abs(bgA - bgNow) < 0.02;
    if (calmSky && now - lastDraw < (window.EG_LITE ? 62 : 30)) return; lastDraw = now;
    const t = now / 1000, dt = Math.min(calmSky ? 0.1 : 0.05, last ? t - last : 0.016); last = t;
    const g = cx; g.save();
    if (shake > 0) { g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= Math.pow(0.02, dt); if (shake < 0.3) shake = 0; }
    // nebula (slow drift)
    // the base thins out when a scene illustration (scene.js) sits underneath the canvas
    bgNow += (bgA - bgNow) * Math.min(1, dt * 2.5);
    g.globalCompositeOperation = 'source-over'; g.clearRect(-20, -20, W + 40, H + 40); g.globalAlpha = bgNow;
    g.fillStyle = '#05030c'; g.fillRect(-20, -20, W + 40, H + 40);
    const sc = Math.max(W / 180, H / 320) * 1.12, dx = Math.sin(t * 0.03) * 12, dy = Math.cos(t * 0.025) * 10;
    g.imageSmoothingEnabled = true; g.globalAlpha = bgNow; g.drawImage(neb, (W - 180 * sc) / 2 + dx, (H - 320 * sc) / 2 + dy, 180 * sc, 320 * sc);
    for (let i = 0; i < 3; i++) tint[i] += (tintTarget[i] - tint[i]) * Math.min(1, dt * 1.2);
    g.globalCompositeOperation = 'soft-light'; g.fillStyle = `rgb(${tint.map(Math.round).join(',')})`; g.globalAlpha = 0.55 * bgNow; g.fillRect(0, 0, W, H);
    // god rays from above
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1;
    for (let i = 0; i < 5; i++) { const a = -1.5708 + Math.sin(t * 0.12 + i * 1.7) * 0.35 + (i - 2) * 0.16;
      const x0 = W * 0.5, y0 = -H * 0.15, len = H * 1.25, wdt = 0.05 + 0.02 * Math.sin(t * 0.3 + i);
      const gr = g.createLinearGradient(x0, y0, x0, y0 + len); gr.addColorStop(0, `rgba(${tint.map(Math.round).join(',')},0.10)`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(-a - wdt) * len, y0 - Math.sin(-a - wdt) * len); g.lineTo(x0 + Math.cos(-a + wdt) * len, y0 - Math.sin(-a + wdt) * len); g.closePath(); g.fill(); }
    // stars
    for (const s of stars) { const tw = 0.5 + 0.5 * Math.sin(t * s.sp + s.p); g.globalAlpha = 0.25 + 0.75 * tw * s.d; g.fillStyle = '#fff';
      const sx = s.x + dx * s.d * 0.6, sy = s.y + dy * s.d * 0.6; g.fillRect(sx, sy, s.s, s.s);
      if (s.s > 1.5 && tw > 0.85) { g.globalAlpha = 0.35 * tw; g.fillRect(sx - 3, sy + s.s / 2 - 0.25, 6 + s.s, 0.5); g.fillRect(sx + s.s / 2 - 0.25, sy - 3, 0.5, 6 + s.s); } }
    // gathering energy (summon)
    if (gather > 0 && circle) { for (let i = 0; i < 4 * gather; i++) { const a = Math.random() * 6.2832, d = Math.max(W, H) * (0.4 + Math.random() * 0.4);
      parts.push({ x: circle.x + Math.cos(a) * d, y: circle.y + Math.sin(a) * d, vx: -Math.cos(a) * d * 1.6, vy: -Math.sin(a) * d * 1.6, life: 0, max: 0.6, s: 1 + Math.random() * 1.8, c: Math.random() < 0.5 ? '255,226,160' : '180,150,255', drag: 0, g: 0, streak: true }); } }
    // motes
    for (const m of motes) { m.y += m.vy * dt; m.x += (m.vx + Math.sin(t + m.p) * 6) * dt; if (m.y < -10) Object.assign(m, newMote());
      g.globalAlpha = m.a * (0.6 + 0.4 * Math.sin(t * 2 + m.p)); g.drawImage(mote, m.x - m.s * 3, m.y - m.s * 3, m.s * 6, m.s * 6); }
    g.globalAlpha = 1;
    if (circle) drawCircle(g, circle, t);
    // light pillar
    if (pillar > 0.01 && circle) { const pw = W * 0.28 * pillar; const gr = g.createLinearGradient(circle.x - pw, 0, circle.x + pw, 0);
      const pc = pillarC || '255,220,170'; gr.addColorStop(0, 'rgba(255,220,160,0)'); gr.addColorStop(0.35, `rgba(${pc},${0.35 * pillar})`); gr.addColorStop(0.5, `rgba(255,255,245,${0.95 * pillar})`); gr.addColorStop(0.65, `rgba(${pillarC || '200,170,255'},${0.35 * pillar})`); gr.addColorStop(1, 'rgba(160,120,255,0)');
      g.fillStyle = gr; g.fillRect(circle.x - pw, 0, pw * 2, H); }
    // darkening veil (cinematic hold)
    if (dim > 0.01) { g.globalCompositeOperation = 'source-over'; g.globalAlpha = dim; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; }
    // anime-style concentration lines toward the circle
    if (lines > 0.01) { const ox = circle ? circle.x : W / 2, oy = circle ? circle.y : H / 2, R = Math.hypot(W, H); g.globalAlpha = Math.min(1, lines);
      for (let i = 0; i < 26 * lines + 6; i++) { const a = Math.random() * 6.2832, w = 0.004 + Math.random() * 0.012, r0 = R * (0.18 + Math.random() * 0.25);
        g.fillStyle = Math.random() < 0.6 ? 'rgba(255,255,255,0.22)' : 'rgba(255,220,160,0.28)'; g.beginPath();
        g.moveTo(ox + Math.cos(a - w) * R, oy + Math.sin(a - w) * R); g.lineTo(ox + Math.cos(a) * r0, oy + Math.sin(a) * r0); g.lineTo(ox + Math.cos(a + w) * R, oy + Math.sin(a + w) * R); g.closePath(); g.fill(); } }
    // sparkles orbiting the revealed card
    if (orbit) { for (let i = 0; i < orbit.n; i++) { const a = t * orbit.sp + i / orbit.n * 6.2832, z = Math.sin(a), x = orbit.x + Math.cos(a) * orbit.rx, y = orbit.y + z * orbit.ry + Math.sin(t * 2 + i) * 6;
        const c = orbit.prism ? `hsl(${(t * 120 + i * 40) % 360},100%,80%)` : `rgb(${orbit.c})`, s = 1.6 + z * 0.9 + 1.1;
        g.globalAlpha = 0.5 + 0.5 * z; g.fillStyle = c; g.beginPath(); g.arc(x, y, s, 0, 6.2832); g.fill(); g.globalAlpha *= 0.35; g.beginPath(); g.arc(x, y, s * 3.4, 0, 6.2832); g.fill();
        if (Math.random() < 0.08) parts.push({ x, y, vx: 0, vy: -20, life: 0, max: 0.7, s: 1.6, c: orbit.prism ? '255,240,255' : orbit.c, drag: 1, g: 0, streak: false, kind: 'star', rot: 0, vr: 0 }); } }
    // particles
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.life += dt; if (p.life > p.max) { parts.splice(i, 1); continue; }
      const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy = p.vy * k + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const a = 1 - p.life / p.max; g.globalAlpha = a; g.strokeStyle = g.fillStyle = `rgb(${p.c})`;
      if (p.kind) { p.rot += p.vr * dt;
        if (p.kind === 'conf') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.globalAlpha = Math.min(1, a * 2); g.fillRect(-p.s / 2, -p.s * 0.3 * Math.abs(Math.cos(p.rot * 1.7)) - 0.5, p.s, p.s * 0.6 * Math.abs(Math.cos(p.rot * 1.7)) + 1); g.restore(); }
        else { const r = p.s * (0.6 + 0.4 * Math.sin(p.life * 18 + p.rot)) * (a * 0.7 + 0.3); g.globalAlpha = Math.min(1, a * 1.6); g.beginPath(); g.moveTo(p.x, p.y - r * 2.6); g.lineTo(p.x + r * 0.45, p.y - r * 0.45); g.lineTo(p.x + r * 2.6, p.y); g.lineTo(p.x + r * 0.45, p.y + r * 0.45); g.lineTo(p.x, p.y + r * 2.6); g.lineTo(p.x - r * 0.45, p.y + r * 0.45); g.lineTo(p.x - r * 2.6, p.y); g.lineTo(p.x - r * 0.45, p.y - r * 0.45); g.closePath(); g.fill(); } }
      else if (p.streak) { g.lineWidth = p.s; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); g.stroke(); }
      else { g.beginPath(); g.arc(p.x, p.y, p.s * a, 0, 6.2832); g.fill(); } }
    for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.life += dt; if (r.life > r.max) { rings.splice(i, 1); continue; }
      r.r += r.v * dt; r.v *= Math.pow(0.15, dt); const a = 1 - r.life / r.max; g.globalAlpha = a; g.strokeStyle = r.prism ? `hsl(${(t * 240 + r.r * 0.6) % 360},100%,78%)` : `rgb(${r.c})`; g.lineWidth = r.w * a + 0.5; g.beginPath(); g.arc(r.x, r.y, r.r, 0, 6.2832); g.stroke(); }
    if (parts.length > 1100) parts.splice(0, parts.length - 1100);
    // white flash
    if (flash > 0.005) { g.globalCompositeOperation = 'source-over'; g.globalAlpha = Math.min(1, flash); g.fillStyle = `rgb(${flashC})`; g.fillRect(0, 0, W, H); flash *= Math.pow(0.08, dt); }
    g.restore();
  }

  return {
    init(canvas) { cv = canvas; cx = cv.getContext('2d'); neb = buildNebula(); resize(); addEventListener('resize', resize); requestAnimationFrame(frame);
      document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { last = 0; requestAnimationFrame(frame); } }); },
    burst, ring, rain, setTint,
    set bgA(v) { bgA = v; }, get bgA() { return bgA; }, set lines(v) { lines = v; }, get lines() { return lines; }, set dim(v) { dim = v; }, get dim() { return dim; },
    set pillarC(v) { pillarC = v; }, orbit(o) { orbit = o ? Object.assign({ n: 14, sp: 1.4, rx: 150, ry: 26, c: '255,220,150' }, o) : null; }, drawCircle, RUNES, rune,
    get W() { return W; }, get H() { return H; },
    circle(o) { circle = o ? Object.assign({ prog: 0, alpha: 1, spin: 0.25, intensity: 0.3 }, o) : null; return circle; },
    get circleObj() { return circle; },
    set pillar(v) { pillar = v; }, get pillar() { return pillar; },
    set gather(v) { gather = v; }, flash(v = 1, c) { flash = v; flashC = c || '255,250,240'; }, shake(v = 14) { shake = v; },
  };
})();
