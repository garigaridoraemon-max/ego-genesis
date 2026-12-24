/* EGO GENESIS — scene backdrops: the spirits' own illustrations, darkened and graded, behind each screen.
   The nebula canvas (fx.js) still draws stars, motes and every effect on top; it only thins its base so the art shows through. */
'use strict';
const SCENE = (() => {
  // title key visuals: grand, non-revealing pieces that read well behind a logo
  const KEY = ['101', '082', '088', '006', '017', '075', '102', '100'];
  // blurred backdrops use the small thumbnail: lighter to load and cheaper to blur on a phone
  const art = (id, small) => /^bg\//.test(id) ? `assets/${id}.webp` : `assets/chars/${id}${small ? '_s' : ''}.webp`;
  // the Trial Tower's own backdrops, by floor band (installed as assets/bg/tower_*.webp); until one exists, the floor's foe art is used
  const TOWER = [[15, 'tower_1'], [30, 'tower_2'], [49, 'tower_3'], [50, 'tower_gate']];
  const HAVE = new Set(['tower_1', 'tower_2', 'tower_3', 'tower_gate']);   // add a name here once its file is installed (avoids requesting files that are not there)
  const towerBg = f => (TOWER.find(([to]) => f <= to) || TOWER[TOWER.length - 2])[1];
  let el, layers, cur = 0, src = '', timer = 0, keyI = Math.floor(Math.random() * KEY.length);
  // per-screen look: which art, how blurred, how dark, and where the light sits
  const LOOK = {
    's-title': () => ({ id: KEY[keyI], blur: 0, dim: 0.62, cls: 'key' }),
    's-prologue': () => ({ id: '088', blur: 6, dim: 0.32 }),
    's-quiz': () => ({ id: '040', blur: 16, dim: 0.3 }),
    's-result': () => ({ id: typeof result !== 'undefined' && result && result.id, blur: 12, dim: 0.34 }),
    's-dex': () => ({ id: '020', blur: 14, dim: 0.3 }),
    's-compat': () => ({ id: '101', blur: 12, dim: 0.32 }),
    's-hall': () => ({ id: '094', blur: 10, dim: 0.34 }),
    's-battle': () => { const f0 = (typeof TW !== 'undefined' && TW.floor) || 1, bg = 'bg/' + towerBg(f0); if (HAVE.has(towerBg(f0)) && !missing[bg]) return { id: bg, blur: 0, dim: 0.78, cls: 'tower', alt: foeLook() }; return foeLook(); },
  };
  const missing = {};
  function foeLook() { let id = '085'; try { const f = BT.foesOf(TW.floor, CHARS), g = f && f.map(u => u.ch || u).find(c => c.art); if (g) id = g.id; } catch (e) {} return { id, blur: 14, dim: 0.3 }; }
  function put(o) {
    if (!el) return;
    if (!o || !o.id) { el.classList.remove('on'); src = ''; if (typeof FX !== 'undefined') FX.bgA = 1; return; }
    const s = art(o.id, o.blur > 4);
    el.style.setProperty('--blur', o.blur + 'px'); el.style.setProperty('--dim', o.dim); el.className = 'on ' + (o.cls || '');
    if (typeof FX !== 'undefined') FX.bgA = o.cls === 'key' || o.cls === 'tower' ? 0.1 : 0.22;
    if (s === src) return; src = s;
    const next = layers[cur ^ 1], prev = layers[cur]; const img = new Image(); img.decoding = 'async';
    img.onload = () => { if (src !== s) return; next.style.backgroundImage = `url("${s}")`; next.classList.remove('drift'); void next.offsetWidth; next.classList.add('show', 'drift'); prev.classList.remove('show'); cur ^= 1; setTimeout(() => { if (!prev.classList.contains('show')) prev.classList.remove('drift'); }, 2200); };
    img.onerror = () => { if (src !== s) return; if (/^bg\//.test(o.id)) { missing[o.id] = true; src = ''; if (o.alt) put(o.alt); } };
    img.src = s;
  }
  function screen(id) {
    clearInterval(timer); const f = LOOK[id]; put(f ? f() : null);
    // the title slowly cycles through its key visuals
    if (id === 's-title') timer = setInterval(() => { keyI = (keyI + 1) % KEY.length; put(LOOK['s-title']()); }, 9000);
  }
  function init() { el = document.getElementById('bgart'); if (!el) return; layers = [...el.querySelectorAll('i')]; }
  return { init, screen, put, refresh: () => { const s = document.querySelector('.screen.on'); if (s) { src = ''; screen(s.id); } } };
})();
