'use strict';
// ============================================================================
//  EGO GENESIS — texture layer for battle hits. Adds soft, hand-made glow
//  textures (Kenney "Particle Pack", CC0 — see ASSET_LICENSES.md) on top of the
//  procedural slashes and impacts: a blade arc, an impact burst, a shockwave
//  on strong hits, and one element accent. Textures are white-on-alpha and are
//  tinted per element at run time. Loaded lazily; if a file is missing, the
//  hit simply looks as it did before.
// ============================================================================
(() => {
  if (typeof BFX === 'undefined') return;
  const NAMES = ['slash_02', 'slash_04', 'twirl_01', 'scratch_01', 'scorch_02', 'circle_02', 'smoke_08', 'spark_01', 'spark_05', 'flame_02', 'light_02', 'twirl_03', 'trace_02'];
  const IMG = {}, TINT = new Map(); let asked = false;
  function load() { if (asked) return; asked = true; for (const n of NAMES) { const i = new Image(); i.decoding = 'async'; i.onload = () => { IMG[n] = i; }; i.src = `assets/fx/k/${n}.webp`; } }
  function tinted(n, c) { // white texture → coloured canvas, cached per colour
    const key = n + c; let cv = TINT.get(key); if (cv) return cv; const im = IMG[n]; if (!im) return null;
    cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const x = cv.getContext('2d');
    x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = `rgb(${c})`; x.fillRect(0, 0, cv.width, cv.height);
    x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.3; x.drawImage(im, 0, 0); // keep a hot white core
    TINT.set(key, cv); return cv;
  }
  const E = t => 1 - Math.pow(1 - t, 3);
  // one textured sprite: grows from s0 to s1, fades in fast and out slow, may spin
  function tex(n, x, y, c, o = {}) {
    if (!IMG[n]) return; const s0 = o.s0 ?? 60, s1 = o.s1 ?? s0 * 1.4, rot = o.rot || 0, spin = o.spin || 0, sq = o.sq || 1, al = o.a ?? 1;
    BFX.shape({ t: 'draw', max: o.max || 0.35, delay: o.delay || 0, fn(g, f) {
      const im = tinted(n, c); if (!im) return; const s = s0 + (s1 - s0) * E(f), a = (f < 0.12 ? f / 0.12 : 1 - (f - 0.12) / 0.88) * al;
      g.globalAlpha = Math.max(0, a); g.translate(x, y); g.rotate(rot + spin * f); g.scale(1, sq); g.drawImage(im, -s / 2, -s / 2, s, s);
    } });
  }
  const P = el => (BFX.PAL[el] || BFX.PAL.gold);
  const ACC = { // element accent on impact
    fire: (x, y, c, big) => tex('flame_02', x, y - 10, c[0], { s0: 50, s1: big ? 130 : 95, max: 0.45, a: 0.8, rot: -0.1 }),
    water: (x, y, c, big) => tex('twirl_03', x, y, c[1], { s0: 40, s1: big ? 140 : 100, spin: 2.2, max: 0.42, a: 0.75 }),
    wind: (x, y, c, big) => tex('twirl_01', x, y, c[0], { s0: 50, s1: big ? 140 : 105, spin: -3, max: 0.36, a: 0.8, sq: 0.7 }),
    earth: (x, y, c, big) => tex('smoke_08', x, y + 8, '200,160,110', { s0: 40, s1: big ? 150 : 110, max: 0.6, a: 0.45, sq: 0.7 }),
    light: (x, y, c, big) => tex('light_02', x, y, c[0], { s0: 30, s1: big ? 150 : 110, max: 0.5, a: 0.7, sq: 0.8 }),
    dark: (x, y, c, big) => { tex('twirl_03', x, y, c[0], { s0: 50, s1: big ? 150 : 110, spin: -2.4, max: 0.5, a: 0.85 }); tex('smoke_08', x, y, c[1], { s0: 40, s1: big ? 140 : 100, max: 0.6, a: 0.4 }); },
  };
  const oSlash = BFX.slash, oImpact = BFX.impact, oInit = BFX.init;
  BFX.init = function () { load(); return oInit.apply(this, arguments); };
  BFX.slash = function (x, y, el = 'gold', i = 0) {
    oSlash.apply(this, arguments); load(); const c = P(el), dir = i % 2 ? -1 : 1;
    tex(el === 'red' ? 'scratch_01' : (i % 3 === 2 ? 'slash_04' : 'slash_02'), x + dir * 4, y - 4, c[0], { s0: 90, s1: 150, rot: dir > 0 ? -0.5 : 0.5 + Math.PI, max: 0.26 });
    tex('trace_02', x, y, '255,255,255', { s0: 70, s1: 120, rot: (dir > 0 ? 0.9 : -0.9), max: 0.18, a: 0.7 });
  };
  BFX.impact = function (x, y, el = 'gold', big) {
    oImpact.apply(this, arguments); load(); const c = P(el);
    tex('scorch_02', x, y, c[0], { s0: big ? 50 : 34, s1: big ? 120 : 80, max: big ? 0.3 : 0.22, spin: 0.6, rot: Math.random() * 6.28, a: 0.7 });
    if (big) { tex('circle_02', x, y, c[1], { s0: 30, s1: 220, max: 0.42, a: 0.55, sq: 0.55 }); tex('spark_01', x, y, c[3] || c[0], { s0: 60, s1: 130, max: 0.24, a: 0.5, rot: Math.random() * 6.28 }); }
    const f = ACC[el]; if (f) f(x, y, c, big);
  };
  BFX.tex = tex;
})();
