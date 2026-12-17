'use strict';
// ============================================================================
//  検証版 (beta) — stage 2: the Director.
//
//  One timeline clock for everything an effect does: pictures, sounds, damage numbers,
//  screen shake and darkening all read the same clock, so they can never drift apart.
//
//  · The timeline runs on the game clock (GCLK, stage 1), never on the sound engine:
//    if the sound engine stops or is rebuilt, the battle and the pictures go on and only
//    the sounds are dropped.
//  · timeScale: battle speed ×1 / ×2 multiplies the timeline.
//  · hitstop(ms): the timeline stands still for a moment on a heavy hit. Particles and
//    slashes freeze with it; sounds already playing ring on.
//  · While the page is hidden the game clock stops, so the timeline stops too; on return
//    nothing is "caught up" in a burst.
//  · A cue (beta/fx/cues.js) is a list of timed steps. play(cue, ctx) runs it and resolves
//    when the cue has finished on the timeline. A real-time watchdog finishes any cue whose
//    frames stopped coming (a phone throttling a tab), running the remaining steps at once
//    so damage numbers are never lost.
//  · Drawing: one 2D canvas over the battle field (programmatic shapes only: slashes, rings,
//    sparks, fire, magic circles — no image files).
//  Nothing here changes the rules: damage values come from battle_core and are only displayed.
// ============================================================================
const DIR = (() => {
  const now = () => (typeof GCLK !== 'undefined' ? GCLK.now() : performance.now());
  const spd = () => (typeof TW !== 'undefined' && TW.spd) || 1;
  let tl = 0, lastReal = now(), stopUntil = 0, raf = 0, cv = null, g = null, W = 0, H = 0, DPR = 1;
  const runners = [], fx = [], st = { cues: 0, watchdog: 0, hitstops: 0, maxFx: 0 };
  let shakeV = 0, shakeT = 0, darkA = 0, darkTo = 0, darkRate = 0, flashA = 0, flashC = '255,255,255';
  let ON = true; try { ON = localStorage.getItem('eg_dir') !== '0'; } catch (e) {}
  const set = v => { ON = !!v; try { localStorage.setItem('eg_dir', ON ? '1' : '0'); } catch (e) {} };
  const lite = () => document.body.classList.contains('calm');

  // ---------- the clock ----------
  function advance() { const r = now(); let dt = r - lastReal; lastReal = r; if (dt > 100) dt = 100; if (dt < 0) dt = 0;
    if (r < stopUntil) return 0; const d = dt * spd(); tl += d; return d; }
  function hitstop(ms) { stopUntil = Math.max(stopUntil, now() + ms / spd()); st.hitstops++; kick(); }
  const time = () => tl;

  // ---------- canvas ----------
  function ensure() { if (cv && cv.isConnected) return true; if (!document.body) return false;
    cv = document.createElement('canvas'); cv.id = 'dir-cv'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv); g = cv.getContext('2d'); size(); return true; }
  function size() { if (!cv) return; DPR = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); }
  addEventListener('resize', size);

  // ---------- frame loop: runs only while something is playing ----------
  function kick() { if (!raf) { lastReal = now(); raf = requestAnimationFrame(frame); } }
  function frame() { raf = 0; const d = advance();
    for (let i = runners.length - 1; i >= 0; i--) step(runners[i]);
    // shake and darkening follow the timeline too (they freeze in a hitstop)
    if (d) { shakeT = Math.max(0, shakeT - d); darkA += Math.sign(darkTo - darkA) * Math.min(Math.abs(darkTo - darkA), darkRate * d); flashA = Math.max(0, flashA - d / 260); }
    const f = document.querySelector('#tw .tw-field');
    if (f) { if (shakeT > 0) { const k = shakeV * (shakeT / 260); f.style.transform = `translate(${((Math.random() - 0.5) * 2 * k).toFixed(1)}px,${((Math.random() - 0.5) * 2 * k).toFixed(1)}px)`; } else if (f.style.transform) f.style.transform = ''; }
    draw(d);
    if (runners.length || fx.length || shakeT > 0 || darkA > 0.001 || darkTo > 0 || flashA > 0.001) raf = requestAnimationFrame(frame);
    else if (g) g.clearRect(0, 0, cv.width, cv.height); }

  function draw(d) { if (!g) return; g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H);
    if (darkA > 0.002) { g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(4,2,10,${darkA.toFixed(3)})`; g.fillRect(0, 0, W, H); }
    g.globalCompositeOperation = 'lighter';
    for (let i = fx.length - 1; i >= 0; i--) { const o = fx[i]; const k = (tl - o.t0) / o.dur; if (k >= 1) { fx.splice(i, 1); continue; } if (k < 0) continue; try { o.draw(g, k, d); } catch (e) { fx.splice(i, 1); } }
    if (flashA > 0.002) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(${flashC},${flashA.toFixed(3)})`; g.fillRect(0, 0, W, H); }
    g.globalCompositeOperation = 'source-over'; st.maxFx = Math.max(st.maxFx, fx.length); }

  // ---------- cues ----------
  // cue: { id, len (seconds at ×1), steps: [{ t (seconds), do, ...params }] }  handlers: { name(step, ctx) }
  function play(cue, ctx, handlers) {
    return new Promise(res => { if (!ensure()) { res(false); return; }
      const steps = cue.steps.slice().sort((a, b) => a.t - b.t);
      const r = { cue, steps, i: 0, t0: tl, ctx, handlers, res, done: false };
      // watchdog in real time: the cue's length at the current speed, plus room for hitstops, plus a margin
      r.wd = setTimeout(() => { if (r.done) return; st.watchdog++; while (r.i < r.steps.length) run(r, r.steps[r.i++]); finish(r); }, cue.len * 1000 / spd() + 2500);
      runners.push(r); st.cues++; kick(); });
  }
  function run(r, s) { const h = r.handlers[s.do]; if (h) { try { h(s, r.ctx); } catch (e) { console.warn('cue step', s.do, e); } } }
  function step(r) { const k = (tl - r.t0) / 1000;
    while (r.i < r.steps.length && r.steps[r.i].t <= k) run(r, r.steps[r.i++]);
    if (r.i >= r.steps.length && k >= r.cue.len) finish(r); }
  function finish(r) { if (r.done) return; r.done = true; clearTimeout(r.wd); const i = runners.indexOf(r); if (i >= 0) runners.splice(i, 1); r.res(true); }

  // ---------- screen-level helpers ----------
  const shake = (v, ms = 260) => { if (lite()) v *= 0.5; shakeV = Math.max(shakeT > 0 ? shakeV : 0, v); shakeT = Math.max(shakeT, ms); kick(); };
  const darken = (a, ms = 200) => { darkTo = a; darkRate = Math.abs(a - darkA) / Math.max(1, ms); kick(); };
  const flash = (a, c = '255,255,255') => { flashA = Math.max(flashA, a); flashC = c; kick(); };
  const add = (dur, drawFn) => { fx.push({ t0: tl, dur, draw: drawFn }); kick(); };
  const clear = () => { fx.length = 0; darkTo = 0; darkA = 0; shakeT = 0; flashA = 0; };

  // ---------- integer split for HIT markers (display only) ----------
  // parts always add up to exactly v; never shows a 0 part unless v itself is 0
  function split(v, w) { v = Math.max(0, Math.round(v)); if (!w || w.length < 2 || v < 2) return [v];
    let n = Math.min(w.length, v), ws = w.slice(w.length - n); const sum = ws.reduce((a, b) => a + b, 0);
    const out = ws.map(x => Math.max(1, Math.floor(v * x / sum))); let rest = v - out.reduce((a, b) => a + b, 0);
    for (let i = out.length - 1; rest < 0 && i >= 0; i--) { const take = Math.min(out[i] - 1, -rest); out[i] -= take; rest += take; }
    out[out.length - 1] += rest; return out; }

  return { on: () => ON, set, play, hitstop, time, shake, darken, flash, add, clear, split, ensure, lite, get W() { return W; }, get H() { return H; }, get stats() { return Object.assign({ runners: runners.length, fx: fx.length, tl: Math.round(tl) }, st); } };
})();
