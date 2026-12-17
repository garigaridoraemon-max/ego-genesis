'use strict';
// ============================================================================
//  検証版 (beta) — stage 2: the three quality-reference effects, written as cues.
//
//   1. a sword's normal attack   (every spirit whose drawn weapon is a blade: slash / dual / iai)
//   2. a fire spell              (every attacking skill of a fire spirit)
//   3. a sword Ultimate           (Leon Arklight, 始まりの勇者)
//
//  Each cue is a timed list of steps on the Director's timeline (beta/fx/director.js).
//  `hit` steps are the HIT markers: the damage that battle_core already computed is split
//  into parts for display only, and the parts always add up to exactly the real value.
//  Totals, win/loss, records and saves only ever see the real value.
//
//  Pictures are drawn in code (no image files). Sounds use the beta sound bank when the
//  ElevenLabs files exist (ids in beta/se/manifest.json); until then each step falls back
//  to the game's current sound, so nothing is silent and nothing plays twice.
//
//  These actions replace the old drawing for the same action entirely (the old play() is
//  not called), so old and new effects are never drawn on top of each other.
//  Off switch: the beta menu (演出の台本), or localStorage eg_dir = '0'.
// ============================================================================
const CUES = (() => {
  const R = (a, b) => a + Math.random() * (b - a), PI = Math.PI, TAU = PI * 2;
  const COL = { fire: '255,128,48', water: '90,170,255', wind: '120,230,170', earth: '220,170,90', light: '255,226,150', dark: '190,110,255' };
  const ease = k => 1 - Math.pow(1 - k, 3), easeIn = k => k * k;
  const n = (a) => DIR.lite() ? Math.max(1, Math.round(a * 0.5)) : a;

  // ---------------- drawing primitives (all on the Director's timeline) ----------------
  // a crescent slash that is drawn out along a curve, then fades
  function slash(x, y, o) {
    const ang = o.ang || 0, len = o.len || 150, w = o.w || 14, bend = o.bend == null ? 0.28 : o.bend, col = o.col || '255,255,255';
    const ca = Math.cos(ang), sa = Math.sin(ang), x0 = x - ca * len / 2, y0 = y - sa * len / 2, x1 = x + ca * len / 2, y1 = y + sa * len / 2;
    const cx = x - sa * len * bend, cy = y + ca * len * bend;
    const P = u => { const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u; return [a * x0 + b * cx + c * x1, a * y0 + b * cy + c * y1]; };
    const nrm = u => { const d = [2 * (1 - u) * (cx - x0) + 2 * u * (x1 - cx), 2 * (1 - u) * (cy - y0) + 2 * u * (y1 - cy)], l = Math.hypot(d[0], d[1]) || 1; return [-d[1] / l, d[0] / l]; };
    DIR.add(o.dur || 260, (g, k) => {
      const p = Math.min(1, k / 0.32), a = k < 0.32 ? 1 : 1 - (k - 0.32) / 0.68, tail = Math.max(0, (k - 0.2) / 0.8);
      const N = 22, top = [], bot = [];
      for (let i = 0; i <= N; i++) { const u = tail + (p - tail) * i / N; const [px, py] = P(u), [nx, ny] = nrm(u), th = Math.sin(PI * (i / N)) * w * (0.6 + 0.4 * a);
        top.push([px + nx * th, py + ny * th]); bot.push([px - nx * th * 0.25, py - ny * th * 0.25]); }
      const shape = s => { g.beginPath(); top.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); for (let i = bot.length - 1; i >= 0; i--) g.lineTo(bot[i][0], bot[i][1]); g.closePath(); };
      g.save(); g.translate(x, y); g.scale(1.7, 1.7); g.translate(-x, -y); shape(); g.fillStyle = `rgba(${col},${(0.2 * a).toFixed(3)})`; g.fill(); g.restore();
      g.save(); g.translate(x, y); g.scale(1.25, 1.25); g.translate(-x, -y); shape(); g.fillStyle = `rgba(${col},${(0.6 * a).toFixed(3)})`; g.fill(); g.restore();
      shape(); g.fillStyle = `rgba(255,255,255,${(0.95 * a).toFixed(3)})`; g.fill();
      // the cutting edge: a thin bright line along the outer rim
      g.lineWidth = 1.6; g.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`; g.beginPath(); top.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.stroke();
      g.lineWidth = 5; g.strokeStyle = `rgba(${col},${(0.35 * a).toFixed(3)})`; g.stroke();
    });
  }
  // sparks thrown out from a point; they fall and slow down; drawn as short streaks
  function sparks(x, y, cnt, col, o = {}) {
    const P = []; const sp = o.speed || 520, base = o.dir == null ? null : o.dir, spread = o.spread || PI;
    for (let i = 0; i < n(cnt); i++) { const a = base == null ? R(0, TAU) : base + R(-spread / 2, spread / 2), v = sp * R(0.35, 1);
      P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), s: R(1, 2.6) * (o.size || 1) }); }
    const grav = o.grav == null ? 900 : o.grav;
    DIR.add(o.life || 520, (g, k, d) => { const dt = d / 1000; g.lineCap = 'round';
      P.forEach(p => { p.vy += grav * dt; p.vx *= 1 - 2.6 * dt; p.vy *= 1 - 2.6 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        const a = 1 - k; g.strokeStyle = `rgba(${col},${(0.9 * a).toFixed(3)})`; g.lineWidth = p.s; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.028, p.y - p.vy * 0.028); g.stroke();
        g.strokeStyle = `rgba(255,255,255,${(0.8 * a).toFixed(3)})`; g.lineWidth = p.s * 0.45; g.stroke(); }); });
  }
  function ring(x, y, r0, r1, col, o = {}) {
    DIR.add(o.dur || 420, (g, k) => { const r = r0 + (r1 - r0) * ease(k), a = (1 - k) * (o.a || 0.9);
      g.lineWidth = (o.w || 6) * (1 - k * 0.7); g.strokeStyle = `rgba(${col},${a.toFixed(3)})`; g.beginPath(); g.ellipse(x, y, r, r * (o.flat || 1), 0, 0, TAU); g.stroke();
      g.lineWidth = Math.max(1, (o.w || 6) * 0.3 * (1 - k)); g.strokeStyle = `rgba(255,255,255,${(a * 0.8).toFixed(3)})`; g.stroke(); });
  }
  function glow(x, y, r, col, o = {}) {
    DIR.add(o.dur || 360, (g, k) => { const a = (k < 0.18 ? k / 0.18 : 1 - (k - 0.18) / 0.82) * (o.a || 0.8), rr = r * (0.7 + 0.5 * ease(k));
      const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(255,255,255,${a.toFixed(3)})`); gr.addColorStop(0.25, `rgba(${col},${(a * 0.8).toFixed(3)})`); gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); });
  }
  // particles drawn in toward a point (charging)
  function gather(x, y, cnt, col, o = {}) {
    const P = []; for (let i = 0; i < n(cnt); i++) { const a = R(0, TAU), r = R(60, o.r || 150); P.push({ a, r, s: R(1.2, 3), d: R(0, 0.35) }); }
    DIR.add(o.dur || 600, (g, k) => { P.forEach(p => { const q = Math.max(0, Math.min(1, (k - p.d) / (1 - p.d))); if (q <= 0) return; const rr = p.r * (1 - easeIn(q)), px = x + Math.cos(p.a + q * 1.2) * rr, py = y + Math.sin(p.a + q * 1.2) * rr * 0.8;
      g.fillStyle = `rgba(${col},${(0.9 * Math.sin(PI * q)).toFixed(3)})`; g.beginPath(); g.arc(px, py, p.s, 0, TAU); g.fill(); }); });
  }
  // a magic circle drawn in code: rings, rune ticks and a hexagram, drawn stroke by stroke, turning
  function circle(x, y, R0, col, o = {}) {
    const flat = o.flat || 0.42, spin = o.spin || 0.5;
    DIR.add(o.dur || 900, (g, k) => { const p = Math.min(1, k / 0.45), a = (k < 0.8 ? 1 : 1 - (k - 0.8) / 0.2) * (o.a || 0.9), rot = DIR.time() / 1000 * spin;
      g.save(); g.translate(x, y); g.scale(1, flat); g.lineWidth = 2.2; g.strokeStyle = `rgba(${col},${a.toFixed(3)})`;
      g.beginPath(); g.arc(0, 0, R0, rot, rot + TAU * p); g.stroke();
      g.beginPath(); g.arc(0, 0, R0 * 0.78, -rot * 1.4, -rot * 1.4 + TAU * Math.min(1, p * 1.2)); g.stroke();
      g.lineWidth = 1.4; for (let i = 0; i < 24 * p; i++) { const t = rot + i / 24 * TAU, r1 = R0 * 0.8, r2 = R0 * (i % 3 ? 0.9 : 0.97);
        g.beginPath(); g.moveTo(Math.cos(t) * r1, Math.sin(t) * r1); g.lineTo(Math.cos(t) * r2, Math.sin(t) * r2); g.stroke(); }
      if (p > 0.4) { const q = (p - 0.4) / 0.6, r3 = R0 * 0.74; g.lineWidth = 1.6; g.strokeStyle = `rgba(255,255,255,${(a * 0.7).toFixed(3)})`;
        for (let tri = 0; tri < 2; tri++) { g.beginPath(); for (let i = 0; i <= 3 * q; i++) { const t = -rot * 0.6 + tri * PI / 3 + i * TAU / 3 - PI / 2; i ? g.lineTo(Math.cos(t) * r3, Math.sin(t) * r3) : g.moveTo(Math.cos(t) * r3, Math.sin(t) * r3); } g.stroke(); } }
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, R0); gr.addColorStop(0, `rgba(${col},${(0.25 * a).toFixed(3)})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R0, 0, TAU); g.fill();
      g.restore(); });
  }
  // a fireball flying from a to b, leaving embers
  function fireball(x0, y0, x1, y1, o = {}) {
    const E = [], dur = o.dur || 240; let last = 0;
    DIR.add(dur + 260, (g, k, d) => { const q = Math.min(1, k * (dur + 260) / dur), e = easeIn(q), hx = x0 + (x1 - x0) * e, hy = y0 + (y1 - y0) * e - Math.sin(PI * q) * 40;
      if (q < 1 && d) { for (let i = 0; i < (DIR.lite() ? 1 : 3); i++) E.push({ x: hx + R(-6, 6), y: hy + R(-6, 6), vx: R(-40, 40), vy: R(-60, 10), l: 1 }); }
      E.forEach(p => { p.l -= d / 380; p.x += p.vx * d / 1000; p.y += p.vy * d / 1000; if (p.l > 0) { g.fillStyle = `rgba(255,${Math.round(120 + 100 * p.l)},60,${(0.8 * p.l).toFixed(3)})`; g.beginPath(); g.arc(p.x, p.y, 2.4 * p.l + 0.6, 0, TAU); g.fill(); } });
      if (q < 1) { const r = 26, gr = g.createRadialGradient(hx, hy, 0, hx, hy, r); gr.addColorStop(0, 'rgba(255,255,235,1)'); gr.addColorStop(0.3, 'rgba(255,200,90,.95)'); gr.addColorStop(0.7, 'rgba(255,90,30,.5)'); gr.addColorStop(1, 'rgba(255,60,20,0)');
        g.fillStyle = gr; g.fillRect(hx - r, hy - r, r * 2, r * 2); }
      last = q; });
  }
  // a layered fire burst: hot core, rolling flame blobs, then dark smoke
  function explode(x, y, R0, o = {}) {
    const B = []; for (let i = 0; i < n(9); i++) { const a = R(0, TAU), d = R(0.2, 0.75) * R0; B.push({ dx: Math.cos(a) * d, dy: Math.sin(a) * d * 0.8 - R(0, R0 * 0.3), r: R(0.35, 0.6) * R0, dl: R(0, 0.15) }); }
    DIR.add(o.dur || 700, (g, k) => {
      B.forEach(b => { const q = Math.max(0, (k - b.dl) / (1 - b.dl)); if (q <= 0) return; const rr = b.r * (0.4 + 0.9 * ease(q)), bx = x + b.dx * ease(q), by = y + b.dy * ease(q) - q * 30;
        // smoke (drawn normally, so it darkens)
        if (q > 0.35) { g.globalCompositeOperation = 'source-over'; const sa = Math.min(1, (q - 0.35) / 0.3) * (1 - q) * 0.55, gs = g.createRadialGradient(bx, by - 10, 0, bx, by - 10, rr * 1.15);
          gs.addColorStop(0, `rgba(40,18,12,${sa.toFixed(3)})`); gs.addColorStop(1, 'rgba(20,10,8,0)'); g.fillStyle = gs; g.fillRect(bx - rr * 1.2, by - 10 - rr * 1.2, rr * 2.4, rr * 2.4); g.globalCompositeOperation = 'lighter'; }
        const fa = Math.max(0, 1 - q * 1.25), gr = g.createRadialGradient(bx, by, 0, bx, by, rr);
        gr.addColorStop(0, `rgba(255,250,220,${(fa * 0.95).toFixed(3)})`); gr.addColorStop(0.35, `rgba(255,190,70,${(fa * 0.85).toFixed(3)})`); gr.addColorStop(0.7, `rgba(255,80,20,${(fa * 0.5).toFixed(3)})`); gr.addColorStop(1, 'rgba(160,20,0,0)');
        g.fillStyle = gr; g.fillRect(bx - rr, by - rr, rr * 2, rr * 2); }); });
  }
  // speed lines toward a point (Ultimate)
  function lines(x, y, col, o = {}) {
    const L = []; for (let i = 0; i < n(36); i++) L.push({ a: R(0, TAU), r: R(0.55, 0.9), w: R(1, 3.2) });
    DIR.add(o.dur || 700, (g, k) => { const a = (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85) * 0.55, M = Math.hypot(DIR.W, DIR.H);
      L.forEach(l => { const r0 = M * l.r * (1 - 0.15 * k), r1 = M; g.strokeStyle = `rgba(${col},${a.toFixed(3)})`; g.lineWidth = l.w; g.beginPath(); g.moveTo(x + Math.cos(l.a) * r0, y + Math.sin(l.a) * r0); g.lineTo(x + Math.cos(l.a) * r1, y + Math.sin(l.a) * r1); g.stroke(); }); });
  }

  // ---------------- sounds: bank first, the game's current sound as fallback ----------------
  const BANK = ['slash_swing', 'slash_hit', 'hit_heavy', 'magic_charge', 'el_fire_cast', 'el_fire_hit', 'ult_riser', 'cutin_impact', 'ult_finish'];
  let asked = false;
  function snd(id, c, o = {}) {
    if (!asked && typeof SEBANK !== 'undefined') { asked = true; SEBANK.load(BANK).catch(() => {}); }
    if (typeof SEBANK !== 'undefined' && SEBANK.ready(id) && SEBANK.play(id, { vol: o.vol })) return;
    if (typeof SFX === 'undefined') return; const u = c.u, at = c.attr;
    try {
      if (id === 'slash_swing') SFX.swing(TW.B ? TW.B.turn : 0, u.ch.id);
      else if (id === 'slash_hit' || id === 'hit_heavy') SFX.elHit(at, !!o.strong, !!o.crit, 0);
      else if (id === 'magic_charge') SFX.cast(at, false);
      else if (id === 'el_fire_hit') SFX.elHit('fire', !!o.strong, !!o.crit, 0);
      else if (id === 'ult_riser') SFX.cast(at, true);
      else if (id === 'ult_finish') SFX.ultBoom(at, u.side === 'e');
    } catch (e) {}
  }

  // ---------------- HIT markers: split the real damage for display only ----------------
  function hitStep(s, c) {
    c.T.forEach(tg => { const e = tg.e, el = elOf(e.u); if (!el) return;
      // fewer parts than markers (tiny damage): the remaining markers show nothing more
      const k = tg.parts.length < (c.nHits || 1) ? s.i - ((c.nHits || 1) - tg.parts.length) : s.i;
      if (k < 0 || k >= tg.parts.length) return; const part = tg.parts[k];
      const isLast = k === tg.parts.length - 1;
      el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit');
      if (!tg.first) { tg.first = 1; if (e.by === 'p' && e.hits) hitCount(e.hits); paint();
        if (e.af > 1) num(e.u, t('twWeakEv'), 'crit w2'); else if (e.af < 1) num(e.u, t('twResEv'), 'sh w2'); if (e.absorbed) num(e.u, '🛡' + e.absorbed, 'sh'); }
      const huge = isLast && e.v >= e.u.max * 0.3, ea = c.attr;
      num(e.u, part.toLocaleString(), (isLast && e.crit ? 'crit' : 'dmg') + ' el-' + ea + (huge ? ' huge' : '') + (isLast && e.rx ? ' rxn' : ''), { lbl: isLast && e.crit ? 'CRITICAL' : '', long: isLast && (huge || e.crit) });
      if (isLast && e.over > e.u.max * 0.25) setTimeout(() => num(e.u, 'OVERKILL', 'crit brk okill', { long: true }), 160);
      c.shown = (c.shown || 0) + part; });
  }

  // ---------------- step handlers ----------------
  const H = {
    se: (s, c) => snd(s.id, c, { strong: s.strong, crit: c.crit, vol: s.vol }),
    hit: hitStep,
    hitstop: (s, c) => DIR.hitstop(c.crit && s.crit ? s.crit : s.ms),
    shake: (s, c) => DIR.shake(c.crit && s.crit ? s.crit : s.v, s.ms),
    darken: s => DIR.darken(s.a, s.ms),
    flash: (s, c) => { if (!s.critOnly || c.crit) DIR.flash(s.a, s.col || c.col); },
    lunge: (s, c) => { const el = elOf(c.u); if (el) el.classList.add(c.u.side === 'e' ? 'lunge-d' : 'lunge-u'); },
    slash: (s, c) => c.T.forEach((t, i) => slash(t.x + (s.dx || 0), t.y + (s.dy || 0), { ang: s.ang + (c.u.side === 'e' ? PI : 0), len: s.len, w: s.w, bend: s.bend, col: s.col || c.col, dur: s.dur })),
    slashRow: (s, c) => slash(c.row[0] + (s.dx || 0), c.row[1] + (s.dy || 0), { ang: s.ang, len: s.len, w: s.w, bend: s.bend, col: s.col || c.col, dur: s.dur }),
    sparks: (s, c) => (s.row ? [{ x: c.row[0], y: c.row[1] }] : c.T).forEach(t => sparks(t.x, t.y, s.n, s.col || c.col, { speed: s.speed, life: s.life, up: s.up, size: s.size, grav: s.grav })),
    ring: (s, c) => (s.row ? [{ x: c.row[0], y: c.row[1] }] : c.T).forEach(t => ring(t.x, t.y, s.r0, s.r1, s.col || c.col, { dur: s.dur, w: s.w, flat: s.flat })),
    glow: (s, c) => (s.at === 'src' ? [{ x: c.src[0], y: c.src[1] }] : s.row ? [{ x: c.row[0], y: c.row[1] }] : c.T).forEach(t => glow(t.x, t.y, s.r, s.col || c.col, { dur: s.dur, a: s.a })),
    gather: (s, c) => { const p = s.at === 'row' ? c.row : c.src; gather(p[0], p[1], s.n, s.col || c.col, { dur: s.dur, r: s.r }); },
    circle: (s, c) => { const p = s.at === 'row' ? c.row : c.src; circle(p[0], p[1] + (s.dy || 0), s.r, s.col || c.col, { dur: s.dur, flat: s.flat, spin: s.spin }); },
    fireball: (s, c) => c.T.forEach((t, i) => fireball(c.src[0], c.src[1] - 20, t.x, t.y, { dur: s.dur })),
    explode: (s, c) => c.T.forEach(t => explode(t.x, t.y, s.r, { dur: s.dur })),
    lines: (s, c) => lines(c.row[0], c.row[1], s.col || c.col, { dur: s.dur }),
  };

  // ---------------- the three cues (times in seconds at ×1 speed) ----------------
  const CUE = {
    // 1. sword normal attack: two crossing cuts, the second one heavy
    slash: { id: 'atk.sword.base', len: 0.62, hits: [0.42, 0.58], steps: [
      { t: 0.00, do: 'lunge' }, { t: 0.00, do: 'se', id: 'slash_swing' },
      { t: 0.10, do: 'slash', ang: -0.75, len: 190, w: 18, bend: 0.26, dur: 260 },
      { t: 0.12, do: 'hit', i: 0 }, { t: 0.12, do: 'se', id: 'slash_hit' }, { t: 0.12, do: 'sparks', n: 10, speed: 420, life: 380 },
      { t: 0.12, do: 'hitstop', ms: 40 }, { t: 0.12, do: 'shake', v: 3, ms: 160 },
      { t: 0.25, do: 'slash', ang: 0.65, len: 230, w: 24, bend: -0.3, dur: 320 },
      { t: 0.27, do: 'hit', i: 1, last: true }, { t: 0.27, do: 'se', id: 'hit_heavy', strong: true },
      { t: 0.27, do: 'sparks', n: 22, speed: 640, life: 520 }, { t: 0.27, do: 'ring', r0: 14, r1: 86, w: 5, dur: 360 }, { t: 0.27, do: 'glow', r: 70, dur: 260, a: 0.6 },
      { t: 0.27, do: 'hitstop', ms: 70, crit: 115 }, { t: 0.27, do: 'shake', v: 6, crit: 11, ms: 240 }, { t: 0.27, do: 'flash', a: 0.16, critOnly: true, col: '255,240,210' } ] },
    // 2. fire spell: a magic circle and gathering embers, a fireball, a three-stage blast
    fire: { id: 'spell.fire.base', len: 1.18, hits: [0.22, 0.28, 0.5], steps: [
      { t: 0.00, do: 'darken', a: 0.28, ms: 220 }, { t: 0.00, do: 'circle', r: 58, dy: 34, dur: 1000, spin: 0.9 }, { t: 0.00, do: 'gather', n: 26, dur: 420 }, { t: 0.00, do: 'se', id: 'magic_charge' },
      { t: 0.30, do: 'glow', at: 'src', r: 46, dur: 220 },
      { t: 0.36, do: 'fireball', dur: 220 },
      { t: 0.58, do: 'explode', r: 54, dur: 620 }, { t: 0.58, do: 'hit', i: 0 }, { t: 0.58, do: 'se', id: 'el_fire_hit' }, { t: 0.58, do: 'ring', r0: 10, r1: 70, w: 5, dur: 320, col: '255,190,90' },
      { t: 0.58, do: 'hitstop', ms: 45 }, { t: 0.58, do: 'shake', v: 4, ms: 180 },
      { t: 0.71, do: 'hit', i: 1 }, { t: 0.71, do: 'sparks', n: 14, speed: 380, life: 600, up: 160, grav: 420, col: '255,170,70' },
      { t: 0.84, do: 'explode', r: 82, dur: 760 }, { t: 0.84, do: 'hit', i: 2, last: true }, { t: 0.84, do: 'se', id: 'el_fire_hit', strong: true },
      { t: 0.84, do: 'ring', r0: 20, r1: 120, w: 7, dur: 440, col: '255,150,60' }, { t: 0.84, do: 'sparks', n: 26, speed: 620, life: 700, up: 120, grav: 520, col: '255,190,90' },
      { t: 0.84, do: 'hitstop', ms: 80, crit: 120 }, { t: 0.84, do: 'shake', v: 8, crit: 12, ms: 280 }, { t: 0.84, do: 'flash', a: 0.12, col: '255,170,90' }, { t: 0.84, do: 'darken', a: 0, ms: 300 } ] },
    // 3. Leon's Ultimate: light gathers, four cuts through the whole row, then a great cross
    ult: { id: 'ult.sword.leon', len: 1.78, hits: [0.1, 0.1, 0.1, 0.15, 0.55], steps: [
      { t: 0.00, do: 'darken', a: 0.55, ms: 240 }, { t: 0.00, do: 'lines', dur: 1500, col: '255,236,190' }, { t: 0.00, do: 'circle', at: 'row', r: 110, dur: 1500, spin: 0.6, flat: 0.38 },
      { t: 0.00, do: 'gather', at: 'row', n: 40, r: 190, dur: 700 }, { t: 0.00, do: 'se', id: 'ult_riser' },
      { t: 0.34, do: 'slashRow', ang: 0.05, len: 340, w: 20, bend: 0.12, dur: 260 }, { t: 0.36, do: 'hit', i: 0 }, { t: 0.36, do: 'se', id: 'slash_hit' }, { t: 0.36, do: 'shake', v: 3, ms: 140 }, { t: 0.36, do: 'hitstop', ms: 35 },
      { t: 0.49, do: 'slashRow', ang: -0.62, len: 320, w: 20, bend: 0.22, dur: 260 }, { t: 0.51, do: 'hit', i: 1 }, { t: 0.51, do: 'se', id: 'slash_hit' }, { t: 0.51, do: 'sparks', n: 8, speed: 420, life: 360 },
      { t: 0.63, do: 'slashRow', ang: 0.62, len: 320, w: 20, bend: -0.22, dur: 260 }, { t: 0.65, do: 'hit', i: 2 }, { t: 0.65, do: 'se', id: 'slash_hit' }, { t: 0.65, do: 'sparks', n: 8, speed: 420, life: 360 },
      { t: 0.77, do: 'slashRow', ang: 1.45, len: 280, w: 24, bend: 0.1, dur: 280 }, { t: 0.79, do: 'hit', i: 3 }, { t: 0.79, do: 'se', id: 'hit_heavy', strong: true }, { t: 0.79, do: 'shake', v: 5, ms: 200 }, { t: 0.79, do: 'hitstop', ms: 50 },
      { t: 0.95, do: 'glow', row: true, r: 150, dur: 420, a: 0.55, col: '255,236,180' }, { t: 0.95, do: 'gather', at: 'row', n: 30, r: 160, dur: 360, col: '255,255,230' },
      { t: 1.24, do: 'slashRow', ang: -0.78, len: 440, w: 34, bend: 0.06, dur: 380, col: '255,240,200' }, { t: 1.24, do: 'slashRow', ang: 0.78, len: 440, w: 34, bend: -0.06, dur: 380, col: '255,240,200' },
      { t: 1.27, do: 'hit', i: 4, last: true }, { t: 1.27, do: 'se', id: 'ult_finish' },
      { t: 1.27, do: 'ring', row: true, r0: 30, r1: 260, w: 10, dur: 560, col: '255,220,140', flat: 0.6 }, { t: 1.27, do: 'sparks', row: true, n: 70, speed: 820, life: 760, size: 1.3 },
      { t: 1.27, do: 'flash', a: 0.5, col: '255,244,215' }, { t: 1.27, do: 'hitstop', ms: 120, crit: 150 }, { t: 1.27, do: 'shake', v: 14, ms: 380 }, { t: 1.30, do: 'darken', a: 0, ms: 420 } ] },
  };

  // ---------------- which actions get a cue ----------------
  const BLADE = new Set(['slash', 'dual', 'iai']);
  function kindOf(u, use) {
    if (!use || !u || !u.ch) return null;
    if (use.a === 'atk') { try { return typeof RCP !== 'undefined' && BLADE.has(RCP.profile(u).fam) ? 'slash' : null; } catch (e) { return null; } }
    if (use.a === 'ult' && u.ch.id === '100') return 'ult';
    if (use.sk && !use.a && u.attr === 'fire' && typeof SPELLY !== 'undefined' && SPELLY.test(use.sk.k)) return 'fire';
    if (use.sk && use.a !== 'ult' && use.a !== 'ult2' && use.a !== 'bond' && use.a !== 'ougi' && use.a !== 'guard' && use.a !== 'atk' && u.attr === 'fire' && typeof SPELLY !== 'undefined' && SPELLY.test(use.sk.k)) return 'fire';
    return null;
  }

  // ---------------- one action, played through the Director ----------------
  async function run(kind, u, ev, awake) {
    const src = elOf(u), use = ev[0], foe = u.side === 'e', fast = TW.auto, J = lang === 'ja';
    const [sx, sy] = center(src);
    const fx = TW.fx = { attr: u.attr, mode: kind === 'slash' ? 'atk' : kind === 'fire' ? 'spell' : 'custom', seen: new Set(), u, cue: kind };
    const all = ev.slice(1);
    const dm = all.filter(e => e.t === 'dmg' && e.u && e.u.side !== u.side && !e.dot && !e.self && elOf(e.u));
    let lb = null, TH = null;
    if (kind === 'slash') log(`${unitName(u)}${J ? 'の攻撃！' : ' attacks!'}`);
    else if (kind === 'fire') { const sk = use.sk; if (!foe || u.tag === 'boss' || awake) await skillCut(u, L(sk.s.n), awake, fast);
      log(`${awake ? '✦' : ''}${unitName(u)}${J ? 'の' : ': '}「${L(sk.s.n)}」${J ? '！' : '!'}`); src.classList.add('cast'); if (awake) (SFX.awake || SFX.impact)(); }
    else if (kind === 'ult') { const ul = use.ul || u.ul; TH = typeof SKTH !== 'undefined' ? SKTH.ult(u, false) : null; if (!foe && TW.st) TW.st.ult++;
      log(`${unitName(u)}${J ? 'の奥義' : '’s Ultimate'}「${L(ul.n)}」${J ? '！' : '!'}`); src.classList.add('cast'); lb = letterbox(true); await (window.ultCut || ultCut)(u, fast, false); }
    const cue = CUE[kind], rowEl = $(foe ? '#tw-p' : '#tw-e'), rr = rowEl ? rowEl.getBoundingClientRect() : null;
    const T = dm.map(e => { const [x, y] = center(elOf(e.u)); return { e, x, y, parts: DIR.split(e.v, cue.hits) }; });
    const c = { u, attr: kind === 'fire' ? 'fire' : u.attr, col: kind === 'ult' ? COL.light : COL[kind === 'fire' ? 'fire' : u.attr] || COL.light, src: [sx, sy], T,
      row: rr ? [rr.left + rr.width / 2, rr.top + rr.height * 0.5] : T[0] ? [T[0].x, T[0].y] : [sx, sy - 200], crit: dm.some(e => e.crit), nHits: cue.hits.length };
    if (kind === 'slash' && c.col === COL.light) c.col = '255,244,220';
    await DIR.play(cue, c, H);
    // the battle's own bookkeeping for the hits shown above (same as events() does for 'dmg')
    dm.forEach(e => { if (!TW.st) return; if (e.by === 'p' && fx.u && fx.u.side === 'p') TW.st.dmg.set(fx.u, (TW.st.dmg.get(fx.u) || 0) + e.v); if (e.by === 'p' && e.crit) TW.st.crit++; if (e.u.side === 'e' && e.u.hp <= 0) TW.st.last = e.u; });
    if (kind === 'ult') { ultTotal(dm.reduce((a, e) => a + e.v, 0), TH ? TH.sig : SIGFX.sig(u.ch)); letterbox(false, lb); }
    paint();
    const rest = all.filter(e => !dm.includes(e));
    const big = await events(rest, ev.length > 4);
    src.classList.remove('lunge-u', 'lunge-d', 'cast'); if (TW.fx === fx) TW.fx = null; paint(); await bw(big ? 420 : kind === 'slash' ? 160 : 260);
    STAT[kind] = (STAT[kind] || 0) + 1;
  }
  const STAT = {};

  function hook() {
    if (typeof play !== 'function' || typeof DIR === 'undefined') return false;
    const RAW = window.play;
    window.play = async function (u, ev, awake) {
      let kind = null; try { kind = DIR.on() && ev && ev[0] && elOf(u) ? kindOf(u, ev[0]) : null; } catch (e) { kind = null; }
      if (!kind) return RAW.apply(this, arguments);
      return run(kind, u, ev, awake);
    };
    return true;
  }
  const tryHook = () => { if (!hook()) setTimeout(tryHook, 200); };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', tryHook); else tryHook();
  const claim = (u, ev) => { try { return !!(DIR.on() && ev && ev[0] && elOf(u) && kindOf(u, ev[0])); } catch (e) { return false; } };
  return { CUE, kindOf, claim, split: DIR.split, prim: { slash, sparks, ring, glow, gather, circle, fireball, explode, lines }, get stats() { return Object.assign({}, STAT); } };
})();
