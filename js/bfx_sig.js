'use strict';
// ============================================================================
//  EGO GENESIS — personal effects. Every spirit gets its own colours (from its
//  art palette) and motif glyphs (from its element), and every skill / Ultimate
//  gets its own seeded choreography, so no two spirits cast alike.
// ============================================================================
const SIGFX = (() => {
  const { part, shape, R, ease } = BFX, PAL = BFX.PAL;
  const T = '︎'; // force text (not emoji) presentation
  const MOTIF = [
    [/狐火|焔|炎|陽|火/, ['✺', '✹', '❂']], [/雷|電/, ['ϟ', '✦']], [/氷|極光|凍/, ['❄' + T, '✧', '❅' + T]],
    [/水|海|雨|涙|沼|露|潮/, ['≋', '◌', '❍']], [/風|嵐|空|雲|天空/, ['〜', '☁' + T, '༄']], [/音|歌|鈴|鐘|舞/, ['♪', '♫', '♬']],
    [/薔薇/, ['❀', '❦', '✾']], [/花|春|草|森|樹|蔦|蜜|癒/, ['✿', '❀', '❁', '❦']], [/星|宇宙/, ['★', '✦', '✧']],
    [/月|夜|夢/, ['☾', '✧', '☽']], [/魅惑|夢魔/, ['♥' + T, '♡']], [/光|聖|鈴/, ['✦', '✧', '✚']],
    [/冥|屍|腐|毒|骨|魂|霊/, ['☠' + T, '◉', '✶']], [/闇|影|虚|無|血|黒/, ['✶', '✴', '◈']], [/機|鋼|演算|時|永久|古代/, ['⚙' + T, '◇', '⌬']],
    [/剣|刃|拳|誓/, ['⚔' + T, '†', '✠']], [/金|宝|結晶|運|宝石/, ['◆', '♦', '✧']], [/竜|獣|覇|獅子|狼/, ['✸', '◆', '❖']],
    [/創生|創世|始まり|大地|岩|地/, ['❖', '◈', '✦']], [/予言|鏡|記|知|智|眼|契約/, ['◎', '⌖', '✧']], [/錬金|命|再生/, ['⚗' + T, '✚', '◌']],
  ];
  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const mix = (c, w, k) => c.map((v, i) => Math.round(v + (w[i] - v) * k));
  const str = c => c.join(',');
  const lum = c => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  const sat = c => { const m = (c[0] + c[1] + c[2]) / 3; return c.map(v => Math.max(0, Math.min(255, Math.round(m + (v - m) * 1.5)))); };
  const hash = s => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  const cache = {};
  // colours + motif of one spirit (registered as BFX palette 'c<id>')
  function sig(ch) {
    if (cache[ch.id]) return cache[ch.id];
    const p = (ch.palette || ['#ffffff', '#ffd27a', '#c48bff', '#100818']).map(hex), W = [255, 255, 255];
    let main = sat(p[2]), acc = sat(p[1]);
    if (lum(main) < 110) main = mix(main, W, 0.35); if (lum(acc) < 110) acc = mix(acc, W, 0.35);
    const key = 'c' + ch.id; PAL[key] = [str(main), str(acc), str(mix(main, W, 0.45)), str(mix(p[0], W, 0.3))];
    const e = ch.element.ja, gl = [];
    for (const [re, g] of MOTIF) if (re.test(e)) gl.push(...g);
    if (!gl.length) gl.push('✦', '✧');
    return (cache[ch.id] = { key, c: PAL[key], gl: [...new Set(gl)].slice(0, 5), dark: str(mix(p[3], [0, 0, 0], 0.2)) });
  }
  const pick = (r, l) => l[Math.floor(r() * l.length)];
  function glyph(o) { part(Object.assign({ t: 'glyph', s: R(4, 7), drag: 2, vr: R(-3, 3) }, o)); }

  // a seeded rune circle: n-point star + rings + orbiting glyphs
  function sigil(x, y, S, r, rad, max = 1.1, delay = 0) {
    const n = 3 + Math.floor(r() * 6), skip = n >= 5 ? 2 : 1, dir = r() < 0.5 ? 1 : -1, rings = 1 + Math.floor(r() * 3), sq = 0.35 + r() * 0.25, gl = pick(r, S.gl), c0 = S.c[0], c1 = S.c[1];
    shape({ t: 'draw', max, delay, fn: (g, f) => { const k = ease(Math.min(1, f / 0.35)), a = f < 0.75 ? 1 : 1 - (f - 0.75) / 0.25, rot = f * 2.4 * dir;
      g.translate(x, y); g.scale(1, sq); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.lineWidth = 2.2;
      for (let i = 0; i < rings; i++) { g.strokeStyle = `rgba(${i % 2 ? c1 : c0},1)`; g.beginPath(); g.arc(0, 0, rad * k * (1 - i * 0.16), 0, 6.283); g.stroke(); }
      g.strokeStyle = `rgba(${c1},1)`; g.beginPath();
      for (let i = 0; i <= n; i++) { const an = rot + (i * skip % n) / n * 6.283 - 1.571; g[i ? 'lineTo' : 'moveTo'](Math.cos(an) * rad * 0.84 * k, Math.sin(an) * rad * 0.84 * k); } g.stroke();
      g.fillStyle = `rgba(${c0},1)`; g.font = `700 ${Math.round(rad * 0.22)}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 0; i < n; i++) { const an = -rot + i / n * 6.283; g.fillText(gl, Math.cos(an) * rad * 1.1 * k, Math.sin(an) * rad * 1.1 * k); } } });
  }

  // ---- skill choreography: a cast pattern at the caster + a landing pattern on targets
  const CAST = [
    (c, S, r) => { for (let i = 0; i < 18; i++) { const a = i / 18 * 12.56; glyph({ x: c[0], y: c[1], vx: Math.cos(a) * (60 + i * 9), vy: Math.sin(a) * (60 + i * 9), ch: pick(r, S.gl), c: pick(r, S.c), max: 0.7, delay: i * 0.012 }); } }, // spiral
    (c, S, r) => { for (let i = 0; i < 16; i++) glyph({ x: c[0] + R(-20, 20), y: c[1] + 20, vx: R(-120, 120), vy: R(-420, -260), gr: 700, ch: pick(r, S.gl), c: pick(r, S.c), max: 0.8, drag: 0.6 }); }, // fountain
    (c, S, r) => { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; glyph({ x: c[0] + Math.cos(a) * 70, y: c[1] + Math.sin(a) * 40, to: c, sp: 160, swirl: 700, ch: pick(r, S.gl), c: pick(r, S.c), max: 0.6, drag: 3 }); } }, // orbit
    (c, S, r) => { sigil(c[0], c[1] + 30, S, r, 70, 0.7); }, // caster rune
  ];
  const LAND = [
    (t, S, r, d) => { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; glyph({ x: t[0], y: t[1], vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, ch: pick(r, S.gl), c: pick(r, S.c), max: 0.6, delay: d, drag: 3.5 }); } }, // bloom
    (t, S, r, d) => { for (let i = 0; i < 10; i++) glyph({ x: t[0] + R(-50, 50), y: t[1] - R(140, 240), vy: R(380, 560), ch: pick(r, S.gl), c: pick(r, S.c), max: 0.45, delay: d + i * 0.025, drag: 0.2 }); }, // rain
    (t, S, r, d) => { sigil(t[0], t[1] + 10, S, r, 58, 0.8, d); }, // rune on target
    (t, S, r, d) => { for (let i = 0; i < 12; i++) { const a = R(0, 6.283), dd = R(70, 110); glyph({ x: t[0] + Math.cos(a) * dd, y: t[1] + Math.sin(a) * dd, to: t, sp: 300, swirl: 400, ch: pick(r, S.gl), c: pick(r, S.c), max: 0.45, delay: d, drag: 3 }); } }, // implode
    (t, S, r, d) => { shape({ t: 'beam', x: t[0], y: t[1] + 20, w: 26, c: S.c[0], max: 0.55, delay: d }); for (let i = 0; i < 6; i++) glyph({ x: t[0] + R(-18, 18), y: t[1] + 30, vy: R(-260, -160), ch: pick(r, S.gl), c: S.c[1], max: 0.7, delay: d + 0.05 }); }, // pillar
  ];
  function skill(u, idx, ctx) {
    const S = ctx.sig || sig(u.ch), r = rng(hash(u.ch.id) * 7 + idx * 131 + 17), ci = Math.floor(r() * CAST.length), li = Math.floor(r() * LAND.length);
    CAST[ci](ctx.c, S, r);
    const pts = ctx.T.length ? ctx.T : ctx.A; pts.forEach((t, i) => LAND[(li + (ctx.T.length ? 0 : 2)) % LAND.length](t, S, r, 0.12 + i * 0.06));
    return 0;
  }

  // ---- Ultimate: giant sigil, motif storm, then a seeded finisher on every target
  const FIN = [
    (t, S, r, d) => { shape({ t: 'beam', x: t[0], y: t[1] + 20, w: 60, c: S.c[0], max: 0.8, delay: d }); shape({ t: 'flare', x: t[0], y: t[1], s: 150, c: S.c[2], max: 0.6, delay: d + 0.1, spin: 1 }); }, // heaven pillar
    (t, S, r, d) => { [[-1, 1], [1, 1]].forEach(([sx], k) => { const a0 = sx > 0 ? -2.4 : -0.7; shape({ t: 'slash', x: t[0], y: t[1], r: 90, sq: 0.5, a0, a1: a0 + sx * 2.6, w: 20, c: S.c[k], max: 0.4, delay: d + k * 0.1 }); }); }, // cross slash
    (t, S, r, d) => { for (let j = 0; j < 3; j++) shape({ t: 'ring', x: t[0], y: t[1], r0: 10, r1: 150 + j * 40, w: 8 - j * 2, c: S.c[j % 2], max: 0.6, delay: d + j * 0.08 }); }, // nova
    (t, S, r, d) => { for (let i = 0; i < 5; i++) { const sx = t[0] + R(80, 180), sy = -40; for (let k = 0; k < 8; k++) { const f = k / 8; part({ x: sx + (t[0] - sx) * f, y: sy + (t[1] - sy) * f, t: 'dot', s: 10 - k, c: S.c[i % 2], max: 0.3, delay: d + i * 0.08 + f * 0.2, drag: 1 }); } } }, // meteors
    (t, S, r, d) => { for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; glyph({ x: t[0] + Math.cos(a) * 160, y: t[1] + Math.sin(a) * 110, to: t, sp: 380, swirl: 900, ch: pick(r, S.gl), c: pick(r, S.c), max: 0.55, s: R(5, 8), delay: d, drag: 3 }); } }, // vortex
  ];
  function ult(u, ctx, two) {
    const S = ctx.sig || sig(u.ch), r = rng(hash(u.ch.id) * 13 + (two ? 7741 : 991)), row = ctx.row, cx = row.left + row.width / 2, cy = row.top + row.height / 2;
    BFX.vignette(S.dark, 0.85, 2.6);
    sigil(cx, cy + 20, S, r, Math.min(190, row.width * 0.48), 2.2);
    sigil(ctx.c[0], ctx.c[1] + 30, S, r, 90, 1.6);
    const storm = Math.floor(r() * 3), W = BFX.W, H = BFX.H;
    if (two) { sigil(cx, cy + 20, S, r, Math.min(240, row.width * 0.62), 2.8); sigil(cx, cy + 20, S, r, Math.min(120, row.width * 0.3), 2.6); }
    for (let i = 0; i < (two ? 96 : 46); i++) {
      const ch = pick(r, S.gl), c = pick(r, S.c), d = 0.15 + i * 0.012;
      if (storm === 0) glyph({ x: R(0, W), y: R(-80, -10), vy: R(420, 680), vx: R(-60, 60), ch, c, s: R(5, 9), max: 1.1, delay: d, drag: 0.3 }); // rain
      else if (storm === 1) { const a = R(0, 6.283); glyph({ x: cx + Math.cos(a) * W, y: cy + Math.sin(a) * H * 0.6, to: [cx, cy], sp: 420, swirl: 600, ch, c, s: R(5, 9), max: 1, delay: d, drag: 2.5 }); } // vortex in
      else glyph({ x: ctx.c[0], y: ctx.c[1], vx: R(-200, 200), vy: R(-760, -420), gr: 520, ch, c, s: R(5, 9), max: 1.2, delay: d, drag: 0.5 }); // eruption
    }
    // god rays fanning out from the foe row, then layered shockwaves and a golden burst on the finisher
    const nr = (two ? 26 : 14) + Math.floor(r() * 6), off = r() * 6.283, rc = pick(r, S.c);
    shape({ t: 'draw', max: two ? 2.1 : 1.5, delay: 0.55, fn: (g, f) => { const a = (f < 0.2 ? f / 0.2 : 1 - (f - 0.2) / 0.8) * 0.55, L = Math.hypot(W, H);
      g.globalCompositeOperation = 'lighter'; g.translate(cx, cy); g.rotate(off + f * 0.5);
      for (let i = 0; i < nr; i++) { const an = i / nr * 6.283, w = 0.05 + 0.04 * Math.sin(i * 7.1); const gr = g.createLinearGradient(0, 0, Math.cos(an) * L, Math.sin(an) * L);
        gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.25, `rgba(${i % 2 ? rc : S.c[0]},${a * 0.7})`); gr.addColorStop(1, `rgba(${S.c[1]},0)`);
        g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, L, an - w, an + w); g.closePath(); g.fill(); } } });
    (two ? [0, 0.1, 0.2, 0.32, 0.46] : [0, 0.12, 0.26]).forEach((d, i) => shape({ t: 'ring', x: cx, y: cy, r0: 10, r1: Math.hypot(W, H) * (0.55 + i * 0.2), w: 22 - i * 6, c: i === 1 ? '255,255,255' : S.c[i % S.c.length], max: 0.9 + i * 0.15, delay: 1.25 + d }));
    for (let i = 0; i < (two ? 160 : 70); i++) { const a = R(0, 6.283), sp = R(260, two ? 1200 : 900); part({ t: i % 3 ? 'star' : 'streak', x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.75, s: R(3, 7), c: i % 4 ? (ctx.sig ? S.c[i % 2] : '255,214,120') : pick(r, S.c), max: R(0.9, 1.7), drag: 1.6, gr: 120, delay: 1.3 + R(0, 0.15) }); }
    const fi = Math.floor(r() * FIN.length), tg = ctx.T.length ? ctx.T : ctx.A;
    tg.forEach((t, i) => { FIN[fi](t, S, r, 0.9 + i * 0.12); FIN[(fi + 2) % FIN.length](t, S, r, 1.15 + i * 0.12);
      if (two) { FIN[(fi + 1) % FIN.length](t, S, r, 1.35 + i * 0.1); FIN[(fi + 3) % FIN.length](t, S, r, 1.55 + i * 0.1); FIN[(fi + 4) % FIN.length](t, S, r, 1.7 + i * 0.1); } });
    return two ? 1850 : 1350;
  }
  return { sig, skill, ult };
})();
