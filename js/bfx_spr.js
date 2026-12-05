'use strict';
// ============================================================================
//  EGO GENESIS — sprite-sheet effects (hand-drawn animation frames from
//  ぴぽや / pipoya.net free battle effects), layered on top of the coded
//  particle effects of bfx.js: elemental slashes, hit bursts, big spell
//  bursts for skills and ultimates, the healing cross and the summon circle.
//  Own canvas above #bfx, additive blending, idle when nothing plays.
// ============================================================================
const SPR = (() => {
  // name: [frames, cell px, columns]
  const SPEC = {"s_fire":[9,176,9],"s_water":[9,176,9],"s_wind":[9,176,9],"s_light":[9,176,9],"s_dark":[9,176,9],"s_phys":[9,176,9],"s_earth":[9,176,9],"b_fire":[10,176,5],"b_water":[10,176,5],"b_wind":[10,176,5],"b_light":[10,176,5],"b_dark":[10,176,5],"b_earth":[10,176,5],"u_fire":[10,224,5],"u_water":[10,256,5],"u_wind":[10,256,5],"u_light":[10,256,5],"u_dark":[10,224,5],"u_earth":[10,224,5],"heal":[10,224,5],"circle":[15,288,5],"star":[15,144,5]};
  const ELS = ['fire', 'water', 'wind', 'earth', 'light', 'dark'];
  const IMG = {}, L = [];
  let cv, g, W = 0, H = 0, D = 1, on = false, loading = false;
  function load() { if (loading) return; loading = true;
    Object.keys(SPEC).forEach((k, i) => setTimeout(() => { const im = new Image(); im.decoding = 'async'; im.onload = () => { IMG[k] = im; }; im.src = 'assets/fx/' + k + '.webp'; }, i * 40)); }
  function resize() { if (!cv) return; D = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  function init() { if (cv) return; cv = document.createElement('canvas'); cv.id = 'bspr'; cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;z-index:9;pointer-events:none'; document.body.appendChild(cv); g = cv.getContext('2d'); resize(); addEventListener('resize', resize); }
  // play(name, x, y, {size, dur, rot, flip, delay, a, sy, hold})
  function play(name, x, y, o = {}) { const sp = SPEC[name]; if (!sp) return; init(); load(); if (!IMG[name]) return;
    L.push({ name, x, y, sp, size: o.size || sp[1], dur: o.dur || 0.5, rot: o.rot || 0, flip: !!o.flip, t0: performance.now() / 1000 + (o.delay || 0), a: o.a == null ? 1 : o.a, sy: o.sy || 1 });
    if (!on) { on = true; requestAnimationFrame(frame); } }
  function frame(now) { const t = now / 1000; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    for (let i = L.length - 1; i >= 0; i--) { const s = L[i], f = (t - s.t0) / s.dur; if (f < 0) continue; if (f >= 1) { L.splice(i, 1); continue; }
      const [n, c, cols] = s.sp, k = Math.min(n - 1, Math.floor(f * n)), im = IMG[s.name]; if (!im) continue;
      g.save(); g.globalAlpha = s.a; g.translate(s.x, s.y); if (s.rot) g.rotate(s.rot); g.scale(s.flip ? -1 : 1, s.sy);
      g.drawImage(im, (k % cols) * c, Math.floor(k / cols) * c, c, c, -s.size / 2, -s.size / 2, s.size, s.size); g.restore(); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    if (L.length) requestAnimationFrame(frame); else { on = false; g.clearRect(0, 0, W, H); } }
  const elk = el => ELS.includes(el) ? el : el === 'gold' ? 'light' : el === 'heal' ? 'wind' : el === 'guard' ? 'water' : null;
  const R = (a, b) => a + Math.random() * (b - a);
  const api = {
    SPEC, play, load, init,
    slash(x, y, el, i = 0) { const k = elk(el); play('s_' + (k || 'phys'), x, y, { size: 168, dur: 0.3, rot: R(-0.5, 0.5) + (i % 3 === 2 ? 1.2 : 0), flip: i % 2 === 1, a: k ? 1 : 0.9 }); },
    hit(x, y, el, big) { const k = elk(el) || (el === 'red' ? 'fire' : null); if (!k) return; play('b_' + k, x + R(-6, 6), y + R(-6, 6), { size: big ? 190 : 130, dur: big ? 0.5 : 0.4, a: el === 'red' ? 0.7 : 1 });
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
  return api;
})();
