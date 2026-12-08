'use strict';
// ============================================================================
//  Sound candidates A / B / C for the big battle moments, heard together with the effects.
//   A = the sounds the game uses now (js/audio.js)
//   B / C = new CC0 clips from OpenGameArt.org in proto/battle/sfx (see proto/battle/SFX_SOURCES.txt)
//  The choice per moment is kept on this phone only (prototype key, never the game's save).
// ============================================================================
const ABC = (() => {
  const DIR = 'proto/battle/sfx/', FILES = ['link_clink', 'link_clink2', 'link_winch', 'link_metal', 'link_bing', 'brk_rock', 'brk_thud', 'brk_metal', 'brk_shard',
    'burst_bong', 'burst_swell', 'burst_thud', 'ult_rock', 'boss_chain', 'boss_bong'];
  let ac = null, out = null; const buf = {}, KEY = 'eg_proto_sfx';
  const pick = (() => { try { return Object.assign({ link: 'B', brk: 'B', burst: 'B', ult: 'B', boss: 'B' }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { link: 'B', brk: 'B', burst: 'B', ult: 'B', boss: 'B' }; } })();
  function init() {
    if (typeof SFX !== 'undefined' && SFX.init) try { SFX.init(); } catch (e) {}
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); out = ac.createDynamicsCompressor(); out.threshold.value = -10; out.ratio.value = 4; out.connect(ac.destination);
    const g = ac.createGain(); g.gain.value = 0.9; g.connect(out); out = g;
    // iOS: a silent buffer inside the first tap unlocks the context
    try { const b = ac.createBuffer(1, 1, 22050), s = ac.createBufferSource(); s.buffer = b; s.connect(ac.destination); s.start(0); } catch (e) {}
    if (location.protocol === 'file:') return;
    FILES.forEach(n => fetch(DIR + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => new Promise((ok, ng) => ac.decodeAudioData(a, ok, ng))).then(b => { buf[n] = b; }).catch(() => {}));
  }
  const muted = () => typeof SFX !== 'undefined' && SFX.muted;
  // play one clip: at seconds from now, volume, rate, stereo pan
  function p(n, at = 0, vol = 0.8, rate = 1, pan = 0) {
    if (!ac || !buf[n] || muted()) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.playbackRate.value = rate; g.gain.value = vol;
    let node = g; if (ac.createStereoPanner && pan) { const pn = ac.createStereoPanner(); pn.pan.value = pan; g.connect(pn); node = pn; }
    s.connect(g); node.connect(out); s.start(ac.currentTime + at);
  }
  const dur = n => buf[n] ? buf[n].duration : 0;
  const A = {
    link: run => SFX.tick && SFX.tick(5 + Math.min(3, run)),
    brk: () => { SFX.brk(); SFX.tick && SFX.tick(10); },
    burst: () => { SFX.tick && SFX.tick(12); },
    ult: el => SFX.ultBoom(el || 'light'),
    boss: () => { SFX.warn && SFX.warn(); SFX.cutin && SFX.cutin(true); },
  };
  const B = {   // clink of a link snapping + the chain's slack / stone breaking + a deep thud / a struck bell
    link: run => { p('link_clink', 0, 0.75, 1 + 0.06 * Math.min(3, run)); p('link_winch', 0.06, 0.32, 1.15); },
    brk: () => { p('brk_thud', 0, 0.9); p('brk_rock', 0.02, 0.85); },
    burst: () => { p('burst_thud', 0, 0.8); p('burst_bong', 0.03, 0.7); },
    ult: () => { p('brk_thud', 0, 0.95, 0.85); p('ult_rock', 0.03, 0.8); },
    boss: () => { p('brk_thud', 0, 0.9, 0.7); p('boss_bong', 0.12, 0.8); },
  };
  const C = {   // heavier metal / ice shards / a reversed swell that lands on a thud
    link: run => { p('link_metal', 0, 0.7, 1 + 0.05 * Math.min(3, run)); p('link_bing', 0.03, 0.35, 1.1); },
    brk: () => { p('brk_metal', 0, 0.8); p('brk_shard', 0.04, 0.7); },
    burst: () => { const d = dur('burst_swell') || 1.2; p('burst_swell', 0, 0.55); p('burst_thud', d - 0.05, 0.95); p('burst_bong', d - 0.03, 0.5, 0.8); return d; },
    ult: () => { p('burst_thud', 0, 0.9); p('burst_bong', 0.02, 0.55, 0.9); p('link_metal', 0.05, 0.45, 0.7); },
    boss: () => { p('boss_chain', 0, 0.8); p('brk_thud', 1.0, 0.95, 0.65); },
  };
  const SETS = { A, B, C };
  // returns a delay in seconds when the sound lands later than it starts (C's burst swell), else 0
  function play(ev, ...a) { try { const r = SETS[pick[ev] || 'A'][ev](...a); return typeof r === 'number' ? r : 0; } catch (e) { return 0; } }
  function set(ev, v) { pick[ev] = v; try { localStorage.setItem(KEY, JSON.stringify(pick)); } catch (e) {} }
  return { init, play, set, pick, p };
})();
