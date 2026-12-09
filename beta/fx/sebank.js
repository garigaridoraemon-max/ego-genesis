'use strict';
// ============================================================================
//  検証版 (beta) — stage 1: game clock + sound bank.
//
//  GCLK — the game's own clock, independent of the sound engine
//    · now(): milliseconds of game time (performance.now, minus the time the page was hidden)
//    · audioOK(): the sound engine is running AND its clock is really moving (iOS can say 'running' while frozen)
//    · the battle never waits on sound: if the engine is paused, broken or rebuilt, sounds are simply dropped
//      and everything else keeps going on game time
//    · at(): turns a game time into the engine's time, for sample-accurate scheduling while the engine is healthy
//
//  SEBANK — named sound effects from files (beta/se/manifest.json)
//    · loads only the sounds asked for (a battle will ask for its own), decodes them once, keeps them while used
//    · round-robin variations (_01, _02, _03) and a ±3 % pitch wobble so repeats never sound identical
//    · at most 16 voices: when full, the lowest-priority oldest voice is faded out in 10 ms (no click) and replaced
//    · the same sound is not stacked within its cooldown (default 30 ms)
//    · a sound scheduled for a moment that has already passed by more than 60 ms is dropped, not played late
//      (after coming back from the background, a queue of old sounds would otherwise burst out at once)
//    · plays through the SE / UI bus of the beta audio engine, so the volume sliders, mute and the iPhone
//      recovery all apply
//  Nothing in the battle calls this yet (stage 2 will); the beta menu has test buttons.
// ============================================================================
const GCLK = (() => {
  let hiddenSum = 0, hiddenAt = 0;
  document.addEventListener('visibilitychange', () => { const t = performance.now(); if (document.hidden) hiddenAt = t; else if (hiddenAt) { hiddenSum += t - hiddenAt; hiddenAt = 0; } });
  const now = () => (hiddenAt || performance.now()) - hiddenSum;
  // is the engine's clock moving with the wall clock? sampled every 400 ms
  let lastA = -1, lastP = 0, moving = false, offset = null;   // offset: engine seconds − game seconds
  const ctx = () => (typeof SFX !== 'undefined' && SFX.ext && SFX.ext.ctx()) || null;
  setInterval(() => { const c = ctx(); if (!c || document.hidden) { moving = false; lastA = -1; return; }
    const a = c.currentTime, p = now();
    if (lastA >= 0) { const da = a - lastA, dp = (p - lastP) / 1000; moving = c.state === 'running' && da > dp * 0.5 && da < dp * 1.5 + 0.1; }
    lastA = a; lastP = p; offset = moving ? a - p / 1000 : null; }, 400);
  const audioOK = () => { const c = ctx(); return !!c && c.state === 'running' && moving && !document.hidden; };
  // engine time for a game time; re-measured on each call while healthy so a rebuilt engine is followed at once
  const at = gameMs => { const c = ctx(); if (!c) return null; const off = c.currentTime - now() / 1000; return Math.max(c.currentTime, gameMs / 1000 + off); };
  return { now, audioOK, at, get state() { const c = ctx(); return { st: c ? c.state : 'none', moving, hidden: document.hidden }; } };
})();

const SEBANK = (() => {
  const MAXV = 16, LATE = 60;
  let man = null, manP = null;
  const buf = {}, loading = {}, rr = {}, lastAt = {}, active = [];
  const st = { plays: 0, drop: { notReady: 0, noAudio: 0, cool: 0, late: 0, muted: 0, full: 0 }, steal: 0, bytes: 0, decodeMs: 0 };
  const ext = () => (typeof SFX !== 'undefined' && SFX.ext) || null;
  const manifest = () => manP || (manP = fetch('beta/se/manifest.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(m => (man = m)));
  async function decode(ab) { const c = ext() && ext().ctx(); if (!c) return null;
    return new Promise(res => { try { const p = c.decodeAudioData(ab, res, () => res(null)); if (p && p.catch) p.catch(() => res(null)); } catch (e) { res(null); } }); }
  // load (fetch + decode) the named sounds; resolves when all have finished, failed ones are skipped
  async function load(ids) { await manifest(); const c = ext() && ext().ctx(); if (!c) return false;
    await Promise.all(ids.map(id => { const m = man[id]; if (!m || buf[id]) return null;
      return loading[id] || (loading[id] = Promise.all(m.files.map(async f => { const t0 = performance.now();
        try { const r = await fetch(f); if (!r.ok) return null; const b = await decode(await r.arrayBuffer()); st.decodeMs += performance.now() - t0;
          if (b) st.bytes += b.length * b.numberOfChannels * 4; return b; } catch (e) { return null; } }))
        .then(list => { const ok = list.filter(Boolean); if (ok.length) buf[id] = ok; delete loading[id]; })); }));
    return true; }
  function unload(ids) { (ids || Object.keys(buf)).forEach(id => { (buf[id] || []).forEach(b => { st.bytes -= b.length * b.numberOfChannels * 4; }); delete buf[id]; }); }
  const ready = id => !!buf[id];
  function release(v) { const i = active.indexOf(v); if (i >= 0) active.splice(i, 1); }
  // play a named sound. o: { at: game time ms (default now), vol, rate, pan }
  function play(id, o = {}) {
    const E = ext(), m = man && man[id];
    if (!m || !buf[id]) { st.drop.notReady++; return null; }
    if (!E || !GCLK.audioOK()) { st.drop.noAudio++; return null; }
    if (E.muted()) { st.drop.muted++; return null; }
    const tg = o.at == null ? GCLK.now() : o.at, late = GCLK.now() - tg;
    if (late > LATE) { st.drop.late++; return null; }
    if (tg - (lastAt[id] || -1e9) < (m.cool == null ? 30 : m.cool)) { st.drop.cool++; return null; }
    lastAt[id] = tg;
    const c = E.ctx(), bus = E.bus(m.bus || 'se'); if (!bus) { st.drop.noAudio++; return null; }
    // voice limit: steal the lowest-priority, oldest voice
    const pri = m.pri || 1;
    if (active.length >= MAXV) { let w = null; active.forEach(v => { if (v.pri <= pri && (!w || v.pri < w.pri || (v.pri === w.pri && v.t0 < w.t0))) w = v; });
      if (!w) { st.drop.full++; return null; }
      try { const t = c.currentTime; w.g.gain.cancelScheduledValues(t); w.g.gain.setValueAtTime(w.g.gain.value, t); w.g.gain.linearRampToValueAtTime(0.0001, t + 0.01); w.src.stop(t + 0.012); } catch (e) {}
      release(w); st.steal++; }
    const L = buf[id], k = (rr[id] = ((rr[id] == null ? -1 : rr[id]) + 1) % L.length);
    const src = c.createBufferSource(); src.buffer = L[k]; src.playbackRate.value = (o.rate || 1) * (m.pitch === 0 ? 1 : 0.97 + Math.random() * 0.06);
    const g = c.createGain(); g.gain.value = (m.vol == null ? 0.8 : m.vol) * (o.vol == null ? 1 : o.vol);
    let n = g; if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = o.pan; g.connect(p); n = p; }
    src.connect(g); n.connect(bus.g); if (m.wet) { const w = c.createGain(); w.gain.value = m.wet; n.connect(w); w.connect(bus.s); }
    const when = GCLK.at(tg); src.start(when == null ? 0 : when);
    const v = { src, g, pri, t0: tg, id }; active.push(v); src.addEventListener('ended', () => release(v)); E.voice(src);
    st.plays++; return v;
  }
  return { load, unload, play, ready, manifest, get active() { return active.length; }, get stats() { return JSON.parse(JSON.stringify(Object.assign({ loaded: Object.keys(buf).length, voices: active.length }, st))); } };
})();
