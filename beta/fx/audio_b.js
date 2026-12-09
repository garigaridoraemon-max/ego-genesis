/* EGO GENESIS — synthesized audio (Web Audio, no external files) */
/* 検証版 (beta) COPY of js/audio.js — stage 1 audio foundation. Loaded by beta/index.html INSTEAD of js/audio.js;
   the game itself never loads this file. Differences from js/audio.js (search "[β]"):
   · three buses under the master: BGM / SE / UI, each with its own volume (eg_vol_bgm / eg_vol_se / eg_vol_ui, 0..1)
     and its own reverb send, so a bus turned down also takes its echo down
   · the music (file and synth) plays through the BGM bus, menu sounds through the UI bus, everything else through SE
   · active-voice counter for the performance panel; api.ext.bus() for the beta sound bank
   Keep the rest identical to js/audio.js so the two can be merged when the user approves. */
'use strict';
const SFX = (() => {
  const MV = 0.62; // master volume, leaves headroom so stacked effects never clip
  let ctx = null, master = null, verb = null, muted = false, pendingBgm = false;
  try { muted = localStorage.getItem('eg_mute') === '1'; } catch (e) {}

  function impulse(sec, decay) { // stereo, pre-delayed, tail darkens over time (smoother "hall")
    const len = ctx.sampleRate * sec, pre = ctx.sampleRate * 0.02 | 0, b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0;
      for (let i = pre; i < len; i++) { const k = (i - pre) / (len - pre), a = 0.1 + 0.85 * k; y = y * a + (Math.random() * 2 - 1) * (1 - a); d[i] = y * Math.pow(1 - k, decay) * (1.6 + 2 * k); } }
    return b;
  }
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    // iOS: a context made again after coming back can start paused; resume it and play one silent sample inside this tap
    try { if (ctx.state !== 'running') ctx.resume(); const sb = ctx.createBuffer(1, 1, 22050), ss = ctx.createBufferSource(); ss.buffer = sb; ss.connect(ctx.destination); ss.start(0); } catch (e) {}
    // start silent and fade in: a sound engine switched on at full volume can pop on phone speakers
    master = ctx.createGain(); master.gain.setValueAtTime(0.0001, ctx.currentTime); if (!muted) master.gain.setTargetAtTime(MV, ctx.currentTime + 0.05, 0.12);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.008; comp.release.value = 0.3;
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.25;
    const air = ctx.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 9000; air.gain.value = 1;
    master.connect(comp); comp.connect(air); air.connect(lim); lim.connect(ctx.destination);
    verb = ctx.createConvolver(); verb.buffer = impulse(4.2, 2.4);
    const vg = ctx.createGain(); vg.gain.value = 0.45; verb.connect(vg); vg.connect(master); buses();   // [β]
    nbuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const nd = nbuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    if (bgmMode && pendingBgm) api.bgm(bgmMode);
    setTimeout(loadSmp, 1200);
  }
  // [β] buses: BGM / SE / UI → master. CUR is the bus new sounds go to (the music scheduler and menu sounds switch it while they run)
  const VK = ['bgm', 'se', 'ui']; let B = null, CUR = 'se';
  const volOf = k => { try { const v = parseFloat(localStorage.getItem('eg_vol_' + k)); return isFinite(v) ? Math.max(0, Math.min(1, v)) : 1; } catch (e) { return 1; } };
  const gainOf = v => v * v;   // a natural-feeling slider: half way is clearly quieter, not almost full
  function buses() { B = {}; VK.forEach(k => { const g = ctx.createGain(), s = ctx.createGain(); g.gain.value = s.gain.value = gainOf(volOf(k)); g.connect(master); s.connect(verb); B[k] = { g, s }; }); }
  const D = () => B ? B[CUR].g : master, S = () => B ? B[CUR].s : verb;
  const inBus = (k, f) => function () { const was = CUR; CUR = k; try { return f.apply(this, arguments); } finally { CUR = was; } };
  let voices = 0; const voice = src => { voices++; src.addEventListener('ended', () => { voices = Math.max(0, voices - 1); }); };
  function out(node, wet = 0.5) { node.connect(D()); if (wet) { const g = ctx.createGain(); g.gain.value = wet; node.connect(g); g.connect(S()); } }
  function tone(f, t0, dur, { type = 'sine', vol = 0.2, att = 0.01, wet = 0.5, glide = 0 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (glide) o.frequency.exponentialRampToValueAtTime(f * glide, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); out(g, wet); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(t0, dur, { vol = 0.2, f0 = 400, f1 = 4000, q = 1.2, wet = 0.6, hit = false } = {}) {
    const n = ctx.createBufferSource(), len = ctx.sampleRate * dur, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    n.buffer = b; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
    bp.frequency.setValueAtTime(f0, t0); bp.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(hit ? vol : 0.0001, t0); if (!hit) g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.85);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    n.connect(bp); bp.connect(g); out(g, wet); n.start(t0); n.stop(t0 + dur);
  }
  const N = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // ---------- modern RPG-style BGM: FM piano, string ensemble, spiccato, sub bass, cinematic drums,
  //            ping-pong delay, sidechain pump. Lookahead scheduler; 8-bar form (A: intro, B: full + melody) ----------
  let bgmBus = null, padBus = null, dryBus = null, dlyIn = null, nbuf = null, bgmMode = 'title', bgmOn = false, timer = null, nextT = 0, step = 0, curBpm = 90;
  const C = (b, ...v) => ({ b, v });
  const SONGS = {
    title: { bpm: 84, vol: 0.75, piano: 'arp', strings: 1, spic: 0, drums: 'cine', lead: 0.06,
      ch: [C(47, 54, 57, 61, 62), C(43, 54, 57, 59, 62), C(42, 54, 57, 62, 64), C(45, 52, 57, 62, 64)],
      mel: [[[0, 78, 6], [6, 76, 2], [8, 74, 4], [12, 73, 4]], [[0, 74, 8], [8, 71, 4], [12, 73, 4]], [[0, 74, 6], [6, 76, 2], [8, 78, 4], [12, 81, 4]], [[0, 79, 8], [8, 76, 8]]] },
    quiz: { bpm: 88, vol: 0.7, piano: 'arp', strings: 1, spic: 0, drums: 'soft', lead: 0,
      ch: [C(43, 54, 57, 59, 62), C(45, 54, 57, 61, 64), C(42, 52, 57, 61, 64), C(47, 54, 57, 61, 62)], mel: null,
      bell: [[[0, 86], [6, 85], [10, 81]], [[0, 85], [8, 88]], [[0, 81], [6, 83], [12, 85]], [[0, 86], [8, 78]]] },
    hall: { bpm: 96, vol: 0.62, piano: 'arp', strings: 1, spic: 1, drums: 'epic', lead: 0.075,
      ch: [C(47, 54, 59, 62, 66), C(43, 55, 59, 62, 67), C(38, 57, 62, 66, 69), C(42, 54, 58, 61, 66)],
      mel: [[[0, 74, 4], [4, 78, 4], [8, 83, 6], [14, 81, 2]], [[0, 79, 6], [6, 78, 2], [8, 74, 8]], [[0, 74, 4], [4, 78, 4], [8, 81, 4], [12, 86, 4]], [[0, 85, 10], [10, 82, 2], [12, 78, 4]]] },
    build: { bpm: 132, vol: 0.6, piano: 'none', strings: 1, spic: 2, drums: 'toms', lead: 0,
      ch: [C(47, 54, 59, 62, 66), C(43, 55, 59, 62, 67), C(40, 52, 55, 59, 64), C(42, 54, 58, 61, 66)], mel: null },
    summon: { bpm: 60, vol: 0.62, piano: 'none', strings: 2, spic: 0, drums: 'heart', lead: 0,
      ch: [C(35, 54, 59, 62, 66)], mel: null },
    result: { bpm: 92, vol: 0.6, piano: 'arp', strings: 1, spic: 1, drums: 'epic', lead: 0.075,
      ch: [C(47, 54, 59, 62, 66), C(43, 55, 59, 62, 67), C(38, 57, 62, 66, 69), C(42, 54, 58, 61, 66)],
      mel: [[[0, 78, 4], [4, 81, 4], [8, 83, 8]], [[0, 83, 4], [4, 81, 4], [8, 79, 8]], [[0, 78, 4], [4, 81, 4], [8, 86, 8]], [[0, 85, 6], [6, 82, 2], [8, 78, 8]]] },
  };
  const pan = (node, p) => { if (!p || !ctx.createStereoPanner) return node; const s = ctx.createStereoPanner(); s.pan.value = p; node.connect(s); return s; };
  const buildBgm = inBus('bgm', function () {   // [β] music bus
    bgmBus = ctx.createGain(); bgmBus.gain.value = 0.0001; out(bgmBus, 0.42);
    dryBus = ctx.createGain(); dryBus.connect(bgmBus);
    padBus = ctx.createGain(); const plp = ctx.createBiquadFilter(); plp.type = 'lowpass'; plp.frequency.value = 2600; plp.Q.value = 0.5; padBus.connect(plp); plp.connect(bgmBus); padBus.lp = plp;
    // ping-pong delay (dotted eighth), darkened in the loop
    dlyIn = ctx.createGain(); const dl = ctx.createDelay(2), dr = ctx.createDelay(2), fb = ctx.createGain(), dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 3200; fb.gain.value = 0.38;
    const L = pan(dl, -0.7), R = pan(dr, 0.7); dlyIn.connect(dl); dl.connect(dlp); dlp.connect(dr); dr.connect(fb); fb.connect(dl); L.connect(bgmBus); R.connect(bgmBus);
    dlyIn.dl = dl; dlyIn.dr = dr;
  });
  function env(g, t0, att, peak, dec, sus, end) { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + att);
    if (dec) g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * sus), t0 + att + dec); g.gain.exponentialRampToValueAtTime(0.0001, end); }
  function epiano(m, t0, dur, vol, p = 0, send = 0.25) { // 2-op FM: warm, bell-like attack, soft body
    const f = N(m), c = ctx.createOscillator(), mo = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain();
    c.frequency.value = f; mo.frequency.value = f; mg.gain.setValueAtTime(f * 2.4, t0); mg.gain.exponentialRampToValueAtTime(f * 0.25, t0 + 0.7);
    mo.connect(mg); mg.connect(c.frequency); c.connect(g); env(g, t0, 0.006, vol, 0.5, 0.35, t0 + dur + 0.9);
    const o = pan(g, p); o.connect(dryBus); if (send) { const s = ctx.createGain(); s.gain.value = send; o.connect(s); s.connect(dlyIn); }
    [c, mo].forEach(x => { x.start(t0); x.stop(t0 + dur + 1); });
  }
  function strings(notes, t0, dur, vol, att = 0.5) {
    notes.forEach((m, j) => [-1, 1].forEach(side => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = N(m); o.detune.value = side * (6 + j);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + att); g.gain.setValueAtTime(vol, t0 + dur - 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.7);
      o.connect(g); pan(g, side * 0.55).connect(padBus); o.start(t0); o.stop(t0 + dur + 0.75); })); }
  function spic(m, t0, vol, p) { const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = N(m);
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(3200, t0); lp.frequency.exponentialRampToValueAtTime(700, t0 + 0.12); env(g, t0, 0.006, vol, 0, 0, t0 + 0.16);
    o.connect(lp); lp.connect(g); pan(g, p).connect(padBus); o.start(t0); o.stop(t0 + 0.2); }
  function sub(m, t0, dur, vol) { const o = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain(); o.frequency.value = N(m); o2.type = 'sawtooth'; o2.frequency.value = N(m);
    lp.type = 'lowpass'; lp.frequency.value = 320; const g2 = ctx.createGain(); g2.gain.value = 0.35; o2.connect(lp); lp.connect(g2); g2.connect(g); o.connect(g);
    env(g, t0, 0.02, vol, 0, 0, t0 + dur); g.connect(padBus); [o, o2].forEach(x => { x.start(t0); x.stop(t0 + dur + 0.05); }); }
  function lead(m, t0, dur, vol) { const f = N(m), o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    o.frequency.value = f; o2.type = 'triangle'; o2.frequency.value = f * 2; const g2 = ctx.createGain(); g2.gain.value = 0.18; o2.connect(g2); g2.connect(g);
    lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t0); lg.gain.linearRampToValueAtTime(f * 0.006, t0 + Math.min(0.5, dur)); lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.05); g.gain.setTargetAtTime(vol * 0.75, t0 + 0.1, 0.3); g.gain.setTargetAtTime(0.0001, t0 + dur, 0.12);
    o.connect(g); g.connect(dryBus); const s = ctx.createGain(); s.gain.value = 0.45; g.connect(s); s.connect(dlyIn);
    [o, o2, lfo].forEach(x => { x.start(t0); x.stop(t0 + dur + 0.8); }); }
  function kick(t0, vol = 0.5, dest) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(170, t0); o.frequency.exponentialRampToValueAtTime(52, t0 + 0.1);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5); o.connect(g); g.connect(dest || bgmBus); o.start(t0); o.stop(t0 + 0.55);
    hiss(t0, 0.012, vol * 0.25, 3000, 'highpass', dest); }
  function hiss(t0, dur, vol, f, type = 'highpass', dest, p = 0) { const n = ctx.createBufferSource(); n.buffer = nbuf; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    n.connect(fl); fl.connect(g); pan(g, p).connect(dest || bgmBus); n.start(t0, Math.random() * 0.5); n.stop(t0 + dur + 0.02); }
  function snare(t0, vol) { hiss(t0, 0.22, vol, 1700, 'bandpass'); const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(210, t0); o.frequency.exponentialRampToValueAtTime(150, t0 + 0.1);
    env(g, t0, 0.002, vol * 0.6, 0, 0, t0 + 0.14); o.connect(g); g.connect(bgmBus); o.start(t0); o.stop(t0 + 0.16);
    const s = ctx.createGain(); s.gain.value = 0.6; g.connect(s); s.connect(S()); }
  function tom(t0, m, vol) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(N(m) * 1.6, t0); o.frequency.exponentialRampToValueAtTime(N(m), t0 + 0.08);
    env(g, t0, 0.003, vol, 0, 0, t0 + 0.6); o.connect(g); g.connect(bgmBus); const s = ctx.createGain(); s.gain.value = 0.5; g.connect(s); s.connect(S()); o.start(t0); o.stop(t0 + 0.65); }
  function swell(t0, dur, vol) { const n = ctx.createBufferSource(); n.buffer = nbuf; n.loop = true; const fl = ctx.createBiquadFilter(); fl.type = 'highpass'; fl.frequency.setValueAtTime(6000, t0); fl.frequency.exponentialRampToValueAtTime(1500, t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + dur); g.gain.linearRampToValueAtTime(0, t0 + dur + 0.02);
    n.connect(fl); fl.connect(g); g.connect(bgmBus); n.start(t0); n.stop(t0 + dur + 0.05); }
  function pump(t0, s16, depth = 0.4) { const g = padBus.gain; g.cancelScheduledValues(t0); g.setValueAtTime(depth, t0); g.linearRampToValueAtTime(1, t0 + s16 * 3); }
  function startBgm() {
    if (!bgmBus) buildBgm();
    const S = SONGS[bgmMode] || SONGS.title, t = ctx.currentTime;
    bgmBus.gain.cancelScheduledValues(t); bgmBus.gain.setTargetAtTime(S.vol, t, 0.5);
    padBus.lp.frequency.setTargetAtTime(bgmMode === 'summon' ? 900 : 2600, t, 0.6);
    if (curBpm !== S.bpm) { curBpm = S.bpm; const d = 60 / S.bpm * 0.75; dlyIn.dl.delayTime.setTargetAtTime(d, t, 0.05); dlyIn.dr.delayTime.setTargetAtTime(d, t, 0.05); }
    if (!bgmOn) { bgmOn = true; if (nextT < t) { nextT = t + 0.1; step = 0; } else step = Math.ceil(step / 16) * 16; }
    else step = Math.ceil(step / 16) * 16; // mode switch: start a fresh phrase on the next bar
    if (!timer) timer = setInterval(sched, 60);
  }
  const sched = inBus('bgm', sched0);   // [β] music bus
  function sched0() {
    if (!ctx) return;
    if (!bgmOn) { if (bgmBus && bgmBus.gain.value < 0.002) { clearInterval(timer); timer = null; } return; }
    const S = SONGS[bgmMode] || SONGS.title, s16 = 60 / S.bpm / 4;
    while (nextT < ctx.currentTime + 0.3) {
      const t = nextT, bar = Math.floor(step / 16), i = step % 16, ch = S.ch[bar % S.ch.length], B = bar % 8 >= 4, full = B || bgmMode === 'hall' || bgmMode === 'build';
      // harmony
      if (i === 0) { if (S.strings) strings(S.strings === 2 ? [ch.v[0] - 12, ch.v[1], ch.v[3]] : ch.v, t, s16 * 16, S.strings === 2 ? 0.018 : (B ? 0.016 : 0.012), S.strings === 2 ? 1.5 : 0.45);
        if (B && S.strings === 1 && bgmMode !== 'quiz') strings([ch.v[2] + 12, ch.v[3] + 12], t, s16 * 16, 0.008, 0.8);
        sub(ch.b, t, s16 * (bgmMode === 'hall' ? 7 : 15), bgmMode === 'summon' ? 0.2 : 0.16); if (bgmMode === 'hall') sub(ch.b, t + s16 * 8, s16 * 7, 0.16); }
      if (S.piano === 'arp') { const seq = [0, 1, 2, 3, 2, 1, 3, 2], k = seq[(i / 2 | 0) % 8]; if (i % 2 === 0) epiano(ch.v[k] + 12 + (i >= 8 && B ? 12 : 0), t, s16 * 3, i === 0 ? 0.07 : 0.05, (k - 1.5) * 0.3); if (i === 0) epiano(ch.b, t, s16 * 14, 0.06, 0, 0.05); }
      if (S.piano === 'arp16') { const k = [0, 1, 2, 3, 1, 2, 3, 2][i % 8]; epiano(ch.v[k] + 12, t, s16 * 2, i % 4 === 0 ? 0.05 : 0.032, (k - 1.5) * 0.35, 0.2); }
      if (S.piano === 'stab' && (i === 3 || i === 6 || i === 10 || i === 14)) ch.v.forEach((m, j) => epiano(m + 12, t, s16 * 1.5, 0.03, (j - 1.5) * 0.25, 0.3));
      if (S.spic && (S.spic === 2 || full)) { const k = [0, 2, 1, 2][i % 4]; spic(ch.v[k], t, i % 4 === 0 ? 0.05 : 0.032, (i % 2 ? 0.3 : -0.3)); }
      if (S.bell && B) { const nb = S.bell[bar % 4].find(x => x[0] === i); if (nb) epiano(nb[1], t, s16 * 6, 0.05, 0.2, 0.5); }
      // drums
      const D = S.drums;
      if (D === 'pop') { if (i % 4 === 0) { kick(t, 0.5); pump(t, s16); } if (i === 4 || i === 12) { snare(t, 0.14); hiss(t, 0.15, 0.06, 1200, 'bandpass'); }
        if (i % 4 === 2) hiss(t, 0.12, 0.05, 7500, 'highpass', null, 0.3); hiss(t, 0.04, i % 2 ? 0.02 : 0.03, 9000, 'highpass', null, -0.3); }
      if (D === 'epic') { if (i === 0 || i === 10) { kick(t, 0.55); pump(t, s16, 0.5); } if (i === 8) snare(t, 0.2); if (i % 2 === 0) hiss(t, 0.05, 0.028, 8500, 'highpass', null, 0.25);
        if (bar % 4 === 3 && i >= 12) tom(t, [50, 47, 45, 43][i - 12], 0.22); }
      if (D === 'cine' && B) { if (i === 0) kick(t, 0.4); if (i === 8) snare(t, 0.09); if (i % 4 === 2) hiss(t, 0.06, 0.018, 7000, 'highpass', null, 0.3); }
      if (D === 'soft') { if (i % 4 === 2) hiss(t, 0.07, B ? 0.03 : 0.02, 6500, 'highpass', null, 0.35); if (B && i === 0) kick(t, 0.28); }
      if (D === 'toms') { if (i % 4 === 0) { kick(t, 0.5); pump(t, s16, 0.55); } tom(t, [43, 43, 47, 43, 50, 43, 47, 50][i % 8], i % 4 === 0 ? 0.16 : 0.09); if (i === 4 || i === 12) snare(t, 0.12); hiss(t, 0.03, 0.025, 9000); }
      if (D === 'heart' && (i === 0 || i === 3)) { kick(t, i ? 0.25 : 0.4); if (i === 0) epiano(ch.v[3] + 24, t + s16 * 8, s16 * 8, 0.02, 0.4, 0.6); }
      // phrase transitions: reverse swell into bar 0 / 4, light crash on arrival
      if ((bar % 4 === 3) && i === 8 && D !== 'heart' && D !== 'soft') swell(t, s16 * 8, bgmMode === 'title' ? 0.05 : 0.08);
      if (i === 0 && bar % 4 === 0 && bar > 0 && D !== 'heart' && D !== 'soft') hiss(t, 2.2, 0.06, 5000, 'highpass', null, 0);
      // melody (B section, or always in hall after the first phrase)
      if (S.mel && S.lead && (B || (bgmMode === 'hall' && bar >= 4))) { const nb = S.mel[bar % 4].find(x => x[0] === i); if (nb) lead(nb[1], t, s16 * nb[2] * 0.95, S.lead); }
      nextT += s16; step++;
    }
  }
  // ---------- coming back to the game ----------
  // iOS often leaves the audio engine dead after the app was in the background (state 'interrupted'/'suspended',
  // or 'running' with the clock frozen). Try a soft resume first; if the clock does not move, rebuild the whole
  // engine on the next touch (a touch is required by iOS) and restart the current music.
  let broken = false, hiddenAt = 0, back = false;
  function rebuild() {
    const old = ctx; if (!old) return; fadeOut();
    // don't stop the music mid-wave here (that cut is a click): the old engine fades out and is closed 150 ms later
    fileNow = null; if (timer) { clearInterval(timer); timer = null; } bgmOn = false; nextT = 0; step = 0;
    bgmBus = padBus = dryBus = dlyIn = null; shaper = null; ctx = master = verb = null; broken = false; back = false; hiddenAt = 0;
    setTimeout(() => { try { old.close(); } catch (e) {} }, 150);
    pendingBgm = true; init();                                  // decoded music/sample buffers are reused
  }
  function check() { if (!ctx || document.hidden) return; const t0 = ctx.currentTime;
    setTimeout(() => { if (!ctx || document.hidden) return; if (ctx.state !== 'running' || ctx.currentTime - t0 < 0.15) { broken = true; return; }
      // the engine is alive again: make sure the volume faded out on leaving comes back (iOS may only resume on a later tap)
      if (master && !muted && master.gain.value < MV * 0.5) fadeIn(); }, 450); }
  // leaving / coming back: fade the whole mix out before the engine is paused and in again after it resumes,
  // so the sound is never cut or started mid-wave (that cut is the "zap" / "beep" heard on phone speakers)
  // fast = leaving the app: iPhone freezes the sound engine almost at once when another app opens, and whatever is still
  // sounding at that moment can ring on as a steady tone (the "ツーン"), so the volume has to be down within ~20 ms
  const fadeOut = fast => { if (!ctx || !master) return; const t = ctx.currentTime; try { master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0.0001, t + (fast === true ? 0.02 : 0.08)); } catch (e) {} };
  const fadeIn = () => { if (!ctx || !master) return; const t = ctx.currentTime; try { master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(0.0001, t); if (!muted) master.gain.setTargetAtTime(MV, t + 0.12, 0.15); } catch (e) {} };
  let susT = 0;
  // silent at once while the engine is paused (nothing is playing, so no click), so it restarts from silence
  const hush = () => { if (!ctx || !master) return; try { const t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(0.0001, t); master.gain.value = 0.0001; } catch (e) {} };
  document.addEventListener('visibilitychange', () => { if (!ctx) return; clearTimeout(susT);
    if (document.hidden) { hiddenAt = Date.now(); fadeOut(true); susT = setTimeout(() => { if (document.hidden && ctx) { try { ctx.suspend(); } catch (e) {} } }, 220); return; }   // 220 ms: the 80 ms fade has surely reached silence before the pause (90 ms could catch it mid-way on a busy phone)
    back = !!hiddenAt && Date.now() - hiddenAt > 400;
    // coming back: before, the volume was faded down only after the engine restarted, so the first moment played at full volume (the "プツン")
    if (ctx.state !== 'running') hush(); else fadeOut();
    const p = ctx.resume(); if (p && p.then) p.then(() => { fadeIn(); check(); }, () => { broken = true; }); else { fadeIn(); check(); } });
  // leaving: iOS sends blur / pagehide / freeze before the page is hidden, so the fade starts earlier and has time to finish
  addEventListener('pagehide', () => fadeOut(true));
  // (not inside claude.ai's frame: there a tap on the page around the game also blurs it, and the music would go quiet)
  if (window.self === window.top) addEventListener('blur', () => { if (ctx && ctx.state === 'running') fadeOut(true); });
  document.addEventListener('freeze', () => fadeOut(true));
  addEventListener('pageshow', e => { if (e.persisted && ctx) { broken = true; } });
  addEventListener('focus', () => { if (!ctx || document.hidden) return; if (ctx.state !== 'running') { hush(); const p = ctx.resume(); if (p && p.then) p.then(() => { fadeIn(); check(); }, () => { broken = true; }); } else if (master && !muted && master.gain.value < MV * 0.5) fadeIn(); });
  ['touchend', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, () => { if (!ctx || document.hidden) return;
    // the first touch after coming back from another app: iOS can report the engine as running while it stays silent
    // for good, and that cannot be detected, so it is always rebuilt inside this touch (the music starts again from silence)
    if (back || broken) { back = false; rebuild(); return; }
    // still paused after coming back (iOS can refuse to resume until a tap, and sometimes for good): rebuild the engine
    // inside this tap, which iOS always allows, so the music is back on the first touch instead of staying silent
    if (ctx.state !== 'running') { if (hiddenAt) { rebuild(); return; } const p = ctx.resume(); if (p && p.then) p.then(() => { fadeIn(); check(); }, () => { broken = true; }); }
    else if (master && !muted && master.gain.value < MV * 0.5) fadeIn(); }, true));   // never stay silent after a fade-out
  // ---------- composed tracks (user-made, loaded as script files so they work in any sandbox) ----------
  const TRACKS = { title: 'audio/title.js', hall: 'audio/hall.js', quiz: 'audio/quiz.js', result: 'audio/result.js', battle: 'audio/battle.js', boss: 'audio/boss.js', boss2: 'audio/boss2.js', boss3: 'audio/boss3.js', nemesis: 'audio/nemesis.js' }, FILE_VOL = 0.64, VOL = { quiz: 0.46 };
  const fvol = m => VOL[m] || FILE_VOL;
  const trk = {}, bufs = {}, failed = {}; let fileNow = null;
  // Each track is fetched as a plain MP3 (audio/bgm/<mode>.mp3, the very same bytes, about 25% smaller than the script copy).
  // If that cannot be fetched here (some sandboxes block it, or it takes over 12 s), the script copy (audio/<mode>.js) is used instead.
  const viaScript = m => new Promise(res => { const s = document.createElement('script'); s.src = TRACKS[m]; s.async = true;
    s.onload = () => res((window.BGM_DATA || {})[m] || null); s.onerror = () => res(null); document.head.appendChild(s); });
  const viaFetch = m => new Promise(res => { let done = false; const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const tm = setTimeout(() => { if (!done) { done = true; try { ac && ac.abort(); } catch (e) {} res(null); } }, 12000);
    try { fetch('audio/bgm/' + m + '.mp3', ac ? { signal: ac.signal } : undefined).then(r => r.ok ? r.arrayBuffer() : null).then(ab => { if (done) return; done = true; clearTimeout(tm); res(ab && ab.byteLength > 1000 ? ab : null); }, () => { if (!done) { done = true; clearTimeout(tm); res(null); } }); }
    catch (e) { done = true; clearTimeout(tm); res(null); } });
  function loadTrack(m) { if (!trk[m]) trk[m] = (location.protocol === 'file:' ? Promise.resolve(null) : viaFetch(m)).then(ab => ab || viaScript(m)); return trk[m]; }
  // title first, then the rest one by one in the background (keeps the first launch light on phones)
  // only the title theme is fetched up front; every other track is fetched when it is about to be needed
  // (each is 2.5–3.7 MB: fetching all eight at start-up made the first minutes heavy on phones)
  let seen = false; try { seen = !!localStorage.getItem('eg_result'); } catch (e) {}
  const NEXT = { title: [seen ? 'hall' : 'quiz'], quiz: ['result'], result: ['hall'], hall: ['battle'], battle: [], summon: ['result'] };
  let pfq = Promise.resolve();
  const prefetch = (...ms) => ms.forEach(m => { if (TRACKS[m] && !trk[m]) pfq = pfq.then(() => new Promise(r => setTimeout(r, 1500))).then(() => loadTrack(m)); });
  addEventListener('load', () => setTimeout(() => loadTrack('title'), 300));
  const decode = ab => new Promise(res => { try { const pr = ctx.decodeAudioData(ab, res, () => res(null)); if (pr && pr.catch) pr.catch(() => res(null)); } catch (e) { res(null); } });
  async function getBuf(m) {
    if (bufs[m]) return bufs[m];
    const got = await loadTrack(m); if (!got) return null;
    let ab = got; if (typeof got === 'string') { const bin = atob(got), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); ab = u8.buffer; }
    else ab = got.slice(0);                            // decodeAudioData detaches its buffer; keep the fetched copy reusable
    const buf = await decode(ab); if (!buf) return null;
    bufs[m] = buf; Object.keys(bufs).forEach(k => { if (k !== m && (!fileNow || fileNow.mode !== k)) delete bufs[k]; }); // keep phone memory low
    return buf;
  }
  function stopFile() { if (!fileNow) return; const f = fileNow; fileNow = null;
    if (f.g) { f.g.gain.cancelScheduledValues(ctx.currentTime); f.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.35); setTimeout(() => { try { f.src.stop(); } catch (e) {} f.g.disconnect(); }, 2500); } }
  async function playFile(m) {
    if (fileNow && fileNow.mode === m) { if (fileNow.g) { fileNow.g.gain.cancelScheduledValues(ctx.currentTime); fileNow.g.gain.setTargetAtTime(fvol(m), ctx.currentTime, 0.4); } return; }
    stopFile(); const tok = { mode: m }; fileNow = tok;
    const buf = await getBuf(m);
    if (fileNow !== tok) return;                       // the player moved on while it loaded
    if (!buf) { failed[m] = true; fileNow = null; if (bgmMode === m) startBgm(); return; }
    const t = ctx.currentTime, src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = buf; src.loop = true;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(fvol(m), t + 1.5); src.connect(g); g.connect(B ? B.bgm.g : master); src.start(t);   // [β] music bus
    tok.src = src; tok.g = g;
  }
  function synthOff() { if (bgmBus) bgmBus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.35); bgmOn = false; }
  // ---------- jingles ----------
  function brass(f, t0, dur, vol = 0.09) { vol *= 0.62; const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    o1.type = o2.type = 'sawtooth'; o1.frequency.value = f; o2.frequency.value = f; o2.detune.value = 9; lp.type = 'lowpass';
    lp.frequency.setValueAtTime(f * 1.5, t0); lp.frequency.exponentialRampToValueAtTime(f * 4.5, t0 + 0.1); lp.frequency.exponentialRampToValueAtTime(f * 2.2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.03); g.gain.setTargetAtTime(vol * 0.7, t0 + 0.1, 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o1.connect(lp); o2.connect(lp); lp.connect(g); out(g, 0.5); [o1, o2].forEach(o => { o.start(t0); o.stop(t0 + dur + 0.05); }); }
  const bell = (m, t0, vol = 0.07, dur = 1.4) => { tone(N(m), t0, dur, { vol, type: 'sine', att: 0.003, wet: 0.6 }); tone(N(m) * 2.76, t0, dur * 0.4, { vol: vol * 0.25, att: 0.002, wet: 0.6 }); };
  function choir(notes, t0, dur, vol = 0.05) { notes.forEach((m, j) => { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol * 0.55, t0 + Math.min(0.35, dur * 0.25)); g.gain.setTargetAtTime(0.0001, t0 + dur * 0.6, dur * 0.15);
    [[1, 'sine', 1, -5], [1, 'sine', 1, 5], [2, 'triangle', 0.18, 0]].forEach(([h, ty, a, dt]) => { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = ty; o.frequency.value = N(m) * h; o.detune.value = dt; og.gain.value = a; o.connect(og); og.connect(g); o.start(t0); o.stop(t0 + dur + 0.6); }); out(g, 0.9); }); }
  const timp = (t0, vol = 0.5, m = 38) => { tone(N(m), t0, 1.4, { vol, att: 0.004, glide: 0.92, wet: 0.4 }); noise(t0, 0.08, { vol: vol * 0.3, f0: 500, f1: 200, q: 1, wet: 0.2, hit: true }); };
  const crash = (t0, vol = 0.25, dur = 2.2) => noise(t0, Math.min(dur, 1.1), { vol: vol * 0.45, f0: 7000, f1: 3500, q: 0.5, wet: 0.5 });
  // fast filtered noise from the shared buffer (no per-call allocation); sw = swept (rise to peak), hit = instant attack
  let lastHit = 0, shaper = null;
  function nz(t0, dur, { vol = 0.1, f0 = 800, f1 = 4000, q = 1, wet = 0.4, p = 0, hit = 0, sw = 0, type = 'bandpass' } = {}) {
    const n = ctx.createBufferSource(); n.buffer = nbuf; const fl = ctx.createBiquadFilter(); fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f0, t0); fl.frequency.exponentialRampToValueAtTime(f1, t0 + dur); const g = ctx.createGain();
    if (hit || !sw) { g.gain.setValueAtTime(vol, t0); } else { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.7); }
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); n.connect(fl); fl.connect(g); out(pan(g, p), wet); n.start(t0, Math.random() * 0.4); n.stop(t0 + dur + 0.02); }
  // saturated low-mid thump for the really big moments
  function crunch(t0, dur, vol) { if (!shaper) { shaper = ctx.createWaveShaper(); const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; c[i] = Math.tanh(x * 1.3) / Math.tanh(1.3); } shaper.curve = c; const sg = ctx.createGain(); sg.gain.value = 0.5; shaper.connect(sg); out(sg, 0.3); }
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, t0); o.frequency.exponentialRampToValueAtTime(38, t0 + dur); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.2);
    o.connect(g); g.connect(shaper); o.start(t0); o.stop(t0 + dur + 0.25);
    const n = ctx.createBufferSource(); n.buffer = nbuf; const ng = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2500; ng.gain.setValueAtTime(vol * 0.6, t0); ng.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.6);
    n.connect(lp); lp.connect(ng); ng.connect(shaper); n.start(t0); n.stop(t0 + dur); }
  // per-element root note + scale colour (fire: lydian brass, water: pentatonic, wind: sus, earth: low dorian, light: major 9, dark: phrygian)
  const ELS = { fire: { r: 62, sc: [0, 4, 6, 7, 11, 14] }, water: { r: 64, sc: [0, 2, 4, 7, 9, 12] }, wind: { r: 66, sc: [0, 5, 7, 10, 12, 17] },
    earth: { r: 57, sc: [0, 3, 5, 7, 10, 12] }, light: { r: 69, sc: [0, 4, 7, 11, 14, 16] }, dark: { r: 60, sc: [0, 1, 5, 7, 8, 13] } };
  ELS.thunder = ELS.light; ELS.freeze = ELS.water;
  // ---------- recorded CC0 samples (OpenGameArt; see audio/CREDITS.txt), layered over the synth ----------
  const SMP = {}; let smpReq = false;
  function loadSmp() { if (smpReq || !ctx) return; smpReq = true;
    const go = async d => { for (const k in d) { const bin = atob(d[k]), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const b = await decode(u8.buffer); if (b) { const g = k.replace(/\d+$/, ''); (SMP[g] = SMP[g] || []).push(b); } } };
    const load = (src, key) => { if (window[key]) { go(window[key]); return; } const sc = document.createElement('script'); sc.src = src; sc.async = true; sc.onload = () => window[key] && go(window[key]); document.head.appendChild(sc); };
    // menu and quiz sounds first; the battle/summon packs follow a few seconds later so the title isn't starved
    load('audio/sfx3.js', 'SFX3_DATA'); load('audio/sfx6.js', 'SFX6_DATA');
    setTimeout(() => { load('audio/sfx.js', 'SFX_DATA'); load('audio/sfx4.js', 'SFX4_DATA'); load('audio/sfx7.js', 'SFX7_DATA'); }, 5000);
    setTimeout(() => { load('audio/sfx2.js', 'SFX2_DATA'); load('audio/sfx5.js', 'SFX5_DATA'); }, 9000); }
  function smp(name, vol = 0.6, { t = 0, rate = 1, p = 0, wet = 0.25 } = {}) { const l = SMP[name]; if (!l || !l.length || !ctx) return false;
    const src = ctx.createBufferSource(); src.buffer = l[Math.floor(Math.random() * l.length)]; src.playbackRate.value = rate * (0.97 + Math.random() * 0.06);
    const g = ctx.createGain(); g.gain.value = vol; src.connect(g); out(pan(g, p), wet); src.start(t || ctx.currentTime); voice(src); return g; }
  const X = n => !!(SMP[n] && SMP[n].length && ctx);   // a recorded sample is ready
  const api = {
    init,
    get muted() { return muted; },
    get smpN() { return Object.keys(SMP).length; },
    get track() { return fileNow && fileNow.src ? fileNow.mode : null; },
    toggle() { muted = !muted; try { localStorage.setItem('eg_mute', muted ? '1' : '0'); } catch (e) {}
      if (master) master.gain.setTargetAtTime(muted ? 0 : MV, ctx.currentTime, 0.05); return muted; },
    // premium crystal tap: glass transient + bell pair on a pentatonic step (never the same twice in a row) + air
    tap() { if (!ctx) return; const t = ctx.currentTime; if (t - (api._tt || 0) < 0.035) return; api._tt = t;
      const P = [0, 2, 4, 7, 9]; let k; do { k = Math.floor(Math.random() * 5); } while (k === api._tk); api._tk = k; const m = 86 + P[k];
      hiss(t, 0.012, 0.07, 7000, 'highpass', D());
      tone(N(m), t, 0.28, { vol: 0.045, type: 'triangle', att: 0.001, wet: 0.45 }); tone(N(m) * 2.76, t, 0.12, { vol: 0.012, att: 0.001, wet: 0.5 });
      tone(N(m + 7), t + 0.03, 0.4, { vol: 0.016, att: 0.003, wet: 0.75 }); tone(N(m - 24), t, 0.06, { vol: 0.05, type: 'sine', att: 0.001 }); },
    select(i = 0, lift = 0) { if (!ctx) return; const t = ctx.currentTime, base = [76, 79, 81, 83][i % 4] + lift;
      tone(N(base), t, 0.9, { vol: 0.12, type: 'sine' }); tone(N(base + 7), t + 0.06, 1.1, { vol: 0.08 }); tone(N(base + 12), t + 0.12, 1.4, { vol: 0.05, type: 'triangle' });
      smp('cast', 0.22, { rate: 1.25, wet: 0.5 }); kick(t, 0.18, D());
      [0, 4, 7, 12, 16].forEach((d, j) => bell(base + 12 + d, t + 0.08 + j * 0.035, 0.022, 0.6)); noise(t, 0.3, { vol: 0.05, f0: 2000, f1: 9000, q: 0.7, wet: 0.5 }); },
    page() { if (!ctx) return; noise(ctx.currentTime, 0.35, { vol: 0.05, f0: 1200, f1: 5000, wet: 0.3 }); },
    padStart() { api.bgm(bgmMode || 'title'); },
    padStop() { api.bgm(null); },
    bgm(mode) { if (!ctx) { bgmMode = mode || bgmMode; pendingBgm = !!mode; return; } if (mode) bgmMode = mode;
      if (!mode) { synthOff(); stopFile(); return; }
      if (TRACKS[mode] && !failed[mode]) { synthOff(); playFile(mode); } else { stopFile(); startBgm(); } prefetch(...(NEXT[mode] || [])); },
    prefetch(m) { prefetch(m); },
    state() { return { st: ctx && ctx.state, g: master ? +master.gain.value.toFixed(3) : null, broken, bgm: fileNow && fileNow.mode, playing: !!(fileNow && fileNow.src), synth: bgmOn }; },
    // answer i on question q: pentatonic ladder climbs with progress, every 5th answer a chord blooms
    answer(i, q) { if (!ctx) return; const t = ctx.currentTime, P = [0, 2, 4, 7, 9], k = q % 10, m = 69 + P[k % 5] + 12 * Math.floor(k / 5);
      // a clean confirm click (the old layer used a glass sample, but that group is glass-BREAK recordings, so some picks crackled)
      smp('u_ok', 0.32, { wet: 0.2 });
      bell(m, t, 0.09, 1.1); tone(N(m + 7), t + 0.05, 0.8, { vol: 0.04, type: 'triangle' }); tone(N(m + 12 + [0, 4, 7, 12][i % 4]), t + 0.09, 0.6, { vol: 0.03, type: 'triangle' });
      if ((q + 1) % 5 === 0) { [62, 66, 69, 74, 78].forEach((n, j) => tone(N(n + 12), t + 0.12 + j * 0.05, 1.8, { vol: 0.05, type: j % 2 ? 'triangle' : 'sine' })); noise(t + 0.1, 0.8, { vol: 0.06, f0: 3000, f1: 9000, q: 0.8 }); } },
    // rarity tease on the sealed card: stage 0..3, each one higher and brighter
    tease(s) { if (!ctx) return; const t = ctx.currentTime, root = [62, 67, 71, 74, 70, 64][s];
      if (s >= 1) smp('cast', 0.25 + s * 0.08, { rate: 0.9 + s * 0.1, wet: 0.6 });
      if (s >= 2) smp('light', 0.3 + s * 0.08, { wet: 0.7 }); if (s >= 3) { smp('gong', 0.5, { wet: 0.8 }); smp('boom', 0.35, { rate: 0.85 }); }
      [0, 4, 7, 12].forEach((d, j) => bell(root + d + 12, t + j * 0.045, 0.06 + s * 0.012, 1 + s * 0.3));
      kick(t, 0.25 + s * 0.12, D()); if (s) { noise(t, 0.3, { vol: 0.03 + s * 0.015, f0: 3000, f1: 8000, q: 0.6, hit: true }); }
      if (s >= 3) { tone(N(26), t, 2.5, { vol: 0.4, att: 0.005, glide: 0.6, wet: 0.3 }); for (let j = 0; j < 12; j++) bell(86 + [0, 2, 4, 7, 9, 12][j % 6] + (j > 5 ? 12 : 0), t + 0.15 + j * 0.04, 0.035, 0.9); } },
    roll(dur = 1.4) { if (!ctx) return; const t = ctx.currentTime; smp('swish', 0.2, { rate: 0.7, wet: 0.5 }); smp('swish', 0.25, { t: t + dur * 0.7, rate: 1.2, wet: 0.5 }); let x = 0; for (let k = 0; k < 40; k++) { x += 0.11 * Math.pow(0.93, k); if (x > dur) break; hiss(t + x, 0.08, 0.06 + k * 0.004, 1400, 'bandpass', D()); } },
    fanfare(r) { if (!ctx) return; const t = ctx.currentTime + 0.02;
      smp('light', r === 'RARE' ? 0.3 : 0.55, { wet: 0.8 }); if (r !== 'RARE') smp('gong', r === 'EPIC' ? 0.3 : 0.5, { wet: 0.9 });
      if (r === 'RARE') { [74, 78, 81, 86].forEach((m, j) => bell(m, t + j * 0.08, 0.07)); crash(t, 0.08, 1.2); return; }
      if (r === 'EPIC') { [74, 78, 81, 86, 90].forEach((m, j) => bell(m, t + j * 0.07, 0.07)); [62, 66, 69].forEach(m => brass(N(m), t + 0.36, 1.2, 0.05)); crash(t, 0.14, 1.8); kick(t, 0.5, D()); return; }
      const big = r === 'GENESIS' || r === 'SECRET' || r === 'ORIGIN';
      kick(t, 0.7, D()); crash(t, big ? 0.35 : 0.24, big ? 3.2 : 2.4);
      // ta-ta-ta TAAA  (D major)
      [[69, 0, 0.14], [69, 0.15, 0.14], [69, 0.3, 0.14], [74, 0.46, 1.6]].forEach(([m, d, l]) => { brass(N(m), t + d, l, 0.08); brass(N(m - 12), t + d, l, 0.05); });
      [62, 66, 69, 74].forEach(m => brass(N(m), t + 0.46, 1.8, 0.045)); kick(t + 0.46, 0.6, D()); timp(t + 0.46, 0.6, 38); choir([62, 66, 69, 74], t + 0.46, 2.6, 0.04); crash(t + 0.46, 0.2, 2.6);
      for (let j = 0; j < 16; j++) bell(86 + [0, 4, 7, 12][j % 4] + 12 * Math.floor(j / 8), t + 0.5 + j * 0.05, 0.03, 1.2);
      smp('light', 0.5, { t: t + 0.46, wet: 0.8 }); smp('boom', 0.45, { t: t + 0.46 });
      if (big) { smp('boom', 0.65, { t: t + 2.4 }); smp('light', 0.6, { t: t + 2.4, wet: 0.9 }); smp('gong', 0.55, { t: t + 2.4, wet: 0.9 }); [[76, 2.1, 0.14], [78, 2.25, 0.14], [81, 2.4, 2.2]].forEach(([m, d, l]) => { brass(N(m), t + d, l, 0.075); brass(N(m - 12), t + d, l, 0.05); });
        [66, 69, 74, 78].forEach(m => { brass(N(m), t + 2.4, 2.4, 0.04); tone(N(m + 12), t + 2.4, 3.2, { vol: 0.035, att: 0.5, wet: 0.9 }); });
        choir([66, 69, 74, 78, 81], t + 2.4, 3.6, 0.05); timp(t + 2.4, 0.8, 26);
        tone(N(26), t + 2.4, 3, { vol: 0.45, att: 0.005, glide: 0.6, wet: 0.3 }); crash(t + 2.4, 0.3, 3.4); kick(t + 2.4, 0.7, D()); } },
    cutin(big) { if (!ctx) return; const t = ctx.currentTime; smp('gong', big ? 0.55 : 0.4, { t: t + 0.35, wet: 0.7 }); smp('boom', big ? 0.5 : 0.35, { t: t + 0.35 }); if (big) smp('light', 0.4, { t: t + 0.4, wet: 0.7 });
      [74, 78, 81, 86, 90, 93].forEach((m, j) => bell(m, t + j * 0.05, 0.035, 0.7)); timp(t + 0.35, 0.7, 26);
      [1, 2.76, 5.4, 8.9].forEach((h, j) => tone(N(38) * h, t + 0.35, 3.5 - j * 0.6, { vol: 0.12 / (j + 1), att: 0.003, wet: 0.8 }));
      choir(big ? [62, 66, 69, 74, 78] : [62, 69, 74], t + 0.35, big ? 2.6 : 2, 0.05);
      brass(N(big ? 74 : 69), t + 0.35, 1.6, 0.07); brass(N(62), t + 0.35, 1.6, 0.06); },
    slams(n, gap = 0.075) { if (!ctx) return; const t = ctx.currentTime; for (let j = 0; j < n; j++) { kick(t + j * gap, 0.35, D()); tone(N(74 + j * 2), t + j * gap, 0.25, { vol: 0.04, type: 'triangle', att: 0.002, wet: 0.3 }); } },
    sparkle() { if (!ctx) return; const t = ctx.currentTime; for (let j = 0; j < 8; j++) bell(91 + [0, 4, 7, 12, 16, 19, 24, 28][j], t + j * 0.035, 0.025, 0.7); },
    hit(big) { if (!ctx) return; const t = ctx.currentTime; smp(big ? 'heavy' : 'med', big ? 0.6 : 0.4); kick(t, big ? 0.75 : 0.42, D()); noise(t, big ? 0.22 : 0.13, { vol: big ? 0.3 : 0.2, f0: 4200, f1: 700, q: 0.8, wet: big ? 0.35 : 0.15, hit: true }); },
    whoosh() { },   // cut-in exit: silent by request
    stamp() { if (!ctx) return; const t = ctx.currentTime; kick(t, 0.8, D()); smp('heavy', 0.5); noise(t, 0.18, { vol: 0.3, f0: 3000, f1: 600, q: 0.7, wet: 0.2, hit: true });
      [86, 90, 93, 98].forEach((m, j) => bell(m, t + 0.05 + j * 0.04, 0.05, 0.9)); },
    tick(k = 0) { if (!ctx) return; const t = ctx.currentTime; tone(N(84 + Math.min(k, 14)), t, 0.09, { vol: 0.06, type: 'triangle', att: 0.002, wet: 0.15 }); },
    slowmo() { if (!ctx) return; const t = ctx.currentTime; smp('swish', 0.5, { rate: 0.55, wet: 0.7 });
      tone(N(50), t, 1.1, { type: 'sine', vol: 0.35, att: 0.01, glide: 0.35, wet: 0.6 }); noise(t, 0.9, { vol: 0.18, f0: 3000, f1: 200, q: 1.2, wet: 0.9 });
      [74, 69, 62].forEach((m, j) => bell(m, t + 0.05 + j * 0.18, 0.035, 0.6)); },
    rank(r) { if (!ctx) return; const t = ctx.currentTime; kick(t, 0.9, D()); smp('heavy', 0.55); crash(t, 0.22, 2.4);
      const ch = r === 'S' ? [74, 78, 81, 86, 90] : r === 'A' ? [72, 76, 79, 84] : r === 'B' ? [69, 72, 76] : [62, 65];
      ch.forEach((m, j) => { bell(m + 12, t + 0.04 + j * 0.06, 0.05, 1); tone(N(m), t + 0.04, 2.4, { vol: 0.05, type: 'triangle', att: 0.01, wet: 0.9 }); });
      if (r === 'S') { choir([62, 66, 69, 74, 78], t, 2.8, 0.05); brass(N(74), t, 1.6, 0.05); for (let j = 0; j < 10; j++) bell(91 + j * 2, t + 0.3 + j * 0.04, 0.025, 0.7); } },
    heart(k = 1) { if (!ctx) return; const t = ctx.currentTime; tone(N(31), t, 0.16, { type: 'sine', vol: 0.32 * k, att: 0.004, glide: 0.6 }); tone(N(29), t + 0.2, 0.2, { type: 'sine', vol: 0.24 * k, att: 0.004, glide: 0.6 }); },
    coin(k = 0) { if (!ctx) return; const t = ctx.currentTime, b = 83 + k * 2; tone(N(b), t, 0.12, { vol: 0.07, type: 'triangle', att: 0.002, wet: 0.3 }); tone(N(b + 5), t + 0.08, 0.6, { vol: 0.07, type: 'triangle', att: 0.002, wet: 0.4 }); bell(b + 17, t + 0.08, 0.03, 0.8); },
    // summon charge: a warm chord that opens up, a rising pure tone and quickening crystal twinkles; it cuts to silence
    // just before the blast (matches the "breath of darkness" on screen), so the release feels huge. No thumps.
    riser(dur = 3.2) { if (!ctx) return; const t = ctx.currentTime, end = t + dur * 0.9;
      const bus = ctx.createGain(); bus.gain.setValueAtTime(1, t); bus.gain.setValueAtTime(1, end - 0.03); bus.gain.linearRampToValueAtTime(0.0001, end + 0.03); out(bus, 0.55);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.7; lp.frequency.setValueAtTime(260, t); lp.frequency.exponentialRampToValueAtTime(4200, end); lp.connect(bus);
      const osc = (type, f, dt, v, dest, f2) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, end);
        o.detune.value = dt; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, end); o.connect(g); g.connect(dest); o.start(t); o.stop(end + 0.1); };
      [50, 57, 62, 66, 69, 74].forEach((m, j) => [-7, 7].forEach(dt => osc(j < 2 ? 'triangle' : 'sawtooth', N(m), dt, j < 2 ? 0.05 : 0.022, lp)));
      osc('sine', N(38), 0, 0.12, bus); osc('sine', N(62), 0, 0.04, bus, N(86)); osc('sine', N(69), 0, 0.02, bus, N(93));
      
      const P = [0, 2, 4, 7, 9]; let x = 0.12, gap = 0.3, k = 0;
      while (x < dur * 0.9 - 0.06) { bell(86 + P[k % 5] + 12 * (Math.floor(k / 5) % 2), t + x, 0.016 + 0.026 * x / dur, 0.6); x += gap; gap = Math.max(0.045, gap * 0.88); k++; } },
    // the blast: deep drop + gong, then a bright harp sweep blooming into a D-major chord with a sparkling tail
    impact() { if (!ctx) return; const t = ctx.currentTime; api.duck(0.3, 2.5);
      smp('boom', 0.7); smp('gong', 0.45, { wet: 0.9 }); smp('light', 0.5, { wet: 0.85 });
      tone(N(26), t, 2.6, { type: 'sine', vol: 0.45, att: 0.004, glide: 0.5, wet: 0.2 }); timp(t, 0.55, 38); crash(t, 0.1, 0.8);
      choir([50, 62, 66, 69, 74, 78], t, 3.8, 0.07);
      [62, 66, 69, 74, 76, 78, 81, 86, 88, 90, 93, 98].forEach((m, i) => bell(m, t + 0.03 + i * 0.032, 0.055 * (1 - i / 18), 2.4));
      [74, 78, 81, 86].forEach((m, i) => tone(N(m), t + 0.05 + i * 0.03, 4.2, { vol: 0.03, type: 'triangle', att: 0.03, wet: 0.95 }));
      for (let j = 0; j < 12; j++) bell(98 + [0, 2, 4, 7, 9][j % 5] + (j > 7 ? 12 : 0), t + 0.55 + j * 0.085, 0.014, 1.1); },
    reveal() { if (!ctx) return; const t = ctx.currentTime; smp('light', 0.35, { wet: 0.85 });
      [[64, 68, 71, 76], [61, 66, 69, 73, 78]].forEach((ch, k) => ch.forEach((m, i) => { tone(N(m), t + k * 0.9 + i * 0.05, 3.2, { vol: 0.06, type: 'triangle', att: 0.4, wet: 0.95 }); tone(N(m + 12), t + k * 0.9, 3, { vol: 0.04, att: 0.3 }); }));
      for (let i = 0; i < 14; i++) tone(N(84 + [0, 3, 7, 10, 12, 15, 19][i % 7]), t + 0.15 + i * 0.07, 1.2, { vol: 0.035, type: 'triangle' }); },
    // ======== Battle 2.0 sound kit: element-flavoured hits, buffs, ultimates (all synthesized) ========
    duck(d = 0.3, hold = 1.6) { if (!ctx) return; const t = ctx.currentTime;
      const f = fileNow && fileNow.g; if (f) { const v = fvol(fileNow.mode); f.gain.cancelScheduledValues(t); f.gain.setTargetAtTime(v * d, t, 0.06); f.gain.setTargetAtTime(v, t + hold, 0.7); }
      if (bgmBus && bgmOn) { const v = (SONGS[bgmMode] || SONGS.title).vol; bgmBus.gain.cancelScheduledValues(t); bgmBus.gain.setTargetAtTime(v * d, t, 0.06); bgmBus.gain.setTargetAtTime(v, t + hold, 0.7); } },
    swing(k = 0) { if (!ctx) return; const t = ctx.currentTime, p = k % 2 ? 0.35 : -0.35; smp('swish', 0.5, { p });
      nz(t, 0.22, { vol: 0.16, f0: 700, f1: 6000, q: 2, wet: 0.2, p, sw: 1 }); nz(t + 0.1, 0.14, { vol: 0.1, f0: 6000, f1: 1500, q: 1.5, wet: 0.1, p: -p });
      tone(N(96), t + 0.08, 0.18, { vol: 0.012, type: 'triangle', att: 0.002, wet: 0.4 }); },
    cast(el = 'light', big = false) { if (!ctx) return; const t = ctx.currentTime, E = ELS[el] || ELS.light, d = big ? 0.75 : 0.45; smp('cast', big ? 0.55 : 0.4, { wet: 0.5 });
            E.sc.forEach((s, j) => bell(E.r + 12 + s, t + j * d / 6, 0.035, 0.9));
    },
    elHit(el, strong, crit, n = 0) { if (!ctx) return; const t = ctx.currentTime, gap = t - lastHit; lastHit = t;
      const k = gap < 0.06 ? 0.55 : 1, p = ((n * 0.37) % 1.2) - 0.6;
      kick(t, (crit ? 0.8 : strong ? 0.6 : 0.42) * k, master); nz(t, crit ? 0.2 : 0.12, { vol: (crit ? 0.28 : 0.18) * k, f0: 5000, f1: 600, q: 0.8, wet: 0.2, p, hit: 1 });
      const v = (strong ? 1.2 : 0.8) * k;
      smp(crit || strong ? 'heavy' : 'med', (crit ? 0.8 : 0.6) * k, { p }); if (crit) smp(Math.random() < 0.5 ? 'slash' : 'blade', 0.55, { p });
      if (el && smp(el, (strong ? 0.5 : 0.36) * k, { p, wet: 0.35 })) { /* recorded element layer */ }
      else if (el === 'fire') { nz(t, 0.5, { vol: 0.2 * v, f0: 2500, f1: 160, q: 0.7, wet: 0.4, p, hit: 1, type: 'lowpass' }); for (let j = 0; j < 6; j++) nz(t + 0.03 + Math.random() * 0.35, 0.025, { vol: 0.08 * v, f0: 3000 + Math.random() * 4000, f1: 2000, q: 4, wet: 0.2, p: p + (Math.random() - 0.5), hit: 1 }); }
      else if (el === 'water') { for (let j = 0; j < 4; j++) tone(500 + Math.random() * 900, t + j * 0.045, 0.12, { vol: 0.05 * v, glide: 2.2, att: 0.004, wet: 0.5 }); nz(t, 0.4, { vol: 0.16 * v, f0: 1800, f1: 5000, q: 0.6, wet: 0.6, p, hit: 1 }); }
      else if (el === 'wind') { nz(t, 0.35, { vol: 0.2 * v, f0: 1200, f1: 7000, q: 5, wet: 0.5, p, hit: 1 }); tone(N(91), t, 0.3, { vol: 0.03 * v, glide: 0.6, att: 0.005, wet: 0.6 }); }
      else if (el === 'earth') { tone(70, t, 0.5, { vol: 0.35 * v, glide: 0.5, att: 0.003, wet: 0.15 }); for (let j = 0; j < 4; j++) nz(t + j * 0.05, 0.08, { vol: 0.12 * v, f0: 900, f1: 200, q: 1, wet: 0.2, p, hit: 1, type: 'lowpass' }); }
      else if (el === 'light') { [0, 4, 7, 12].forEach((s, j) => bell(86 + s + (strong ? 7 : 0), t + j * 0.025, 0.03 * v, 0.9)); nz(t, 0.3, { vol: 0.12 * v, f0: 8000, f1: 4000, q: 0.5, wet: 0.7, p, hit: 1 }); }
      else if (el === 'dark') { [0, 1, 6].forEach(s => tone(N(38 + s), t, 0.6, { type: 'sawtooth', vol: 0.035 * v, glide: 0.7, att: 0.004, wet: 0.5 })); nz(t, 0.45, { vol: 0.14 * v, f0: 300, f1: 2500, q: 2, wet: 0.7, p, sw: 1 }); }
      else nz(t, 0.25, { vol: 0.14 * v, f0: 3000, f1: 400, q: 0.8, wet: 0.3, p, hit: 1 });
      if (crit) { [2200, 3350, 5100, 7300].forEach((f, j) => tone(f, t + 0.01, 1.1 - j * 0.2, { vol: 0.03 / (j + 1), att: 0.001, wet: 0.7 })); crunch(t, 0.16, 0.35); } },
    combo(n) { if (!ctx || n < 2) return; const t = ctx.currentTime, P = [0, 2, 4, 7, 9], k = Math.min(n - 2, 14), m = 76 + P[k % 5] + 12 * Math.floor(k / 5) * 0.5 | 0;
      tone(N(m), t, 0.12, { vol: 0.045, type: 'triangle', att: 0.002, wet: 0.25 }); tone(N(m + 12), t + 0.02, 0.25, { vol: 0.03, type: 'triangle', att: 0.002, wet: 0.5 });
      if (n % 10 === 0) { [0, 4, 7, 12, 16, 19].forEach((s, j) => bell(81 + s, t + 0.05 + j * 0.04, 0.05, 1.4)); brass(N(69), t + 0.05, 0.6, 0.06); brass(N(76), t + 0.05, 0.6, 0.05); crash(t, 0.14, 1.5); } },
    chain(n = 2) { if (!ctx) return; const t = ctx.currentTime, r = 62 + Math.min(n - 2, 5) * 2; smp('gong', 0.6, { rate: 1 + Math.min(n - 2, 5) * 0.12, wet: 0.6 });
      kick(t, 0.7, D()); crash(t, 0.18, 1.8); [0, 4, 7, 12].forEach(s => brass(N(r + s), t, 0.7, 0.05)); brass(N(r - 12), t, 0.8, 0.07);
      for (let j = 0; j < n; j++) tone(N(r + 24 + j * 5), t + 0.06 * j, 0.5, { vol: 0.04, type: 'triangle', att: 0.002, wet: 0.6 }); },
    react(k) { if (!ctx) return; const t = ctx.currentTime;
      const M = { vapor: ['water', 'fire', 74], wildfire: ['fire', 'wind', 72], magma: ['earth', 'boom', 67], frost: ['glass', 'water', 81], mire: ['earth', 'water', 64],
        sandstorm: ['wind', 'earth', 69], annihilate: ['boom', 'gong', 62], radiance: ['heal', 'light', 79], corrode: ['dark', 'drain', 63] }[k] || ['boom', null, 72];
      smp(M[0], 0.6, { wet: 0.4 }); if (M[1]) smp(M[1], 0.45, { t: t + 0.04, wet: 0.5 }); kick(t, 0.6, D());
      const sc = k === 'corrode' || k === 'mire' ? [0, 3, 7, 10, 15] : [0, 4, 7, 12, 16];
      sc.forEach((d, j) => bell(M[2] + d, t + 0.03 + j * 0.035, 0.04, 1.2)); nz(t, 0.5, { vol: 0.1, f0: 2000, f1: 9000, q: 0.7, wet: 0.7, sw: 1 });
      if (k === 'annihilate') { crunch(t, 0.35, 0.6); crash(t, 0.3, 3); choir([62, 69, 74, 78], t, 2.4, 0.05); } },
    gaugeFull() { if (!ctx) return; const t = ctx.currentTime;
      [0, 7, 12, 16, 19, 24].forEach((s, j) => bell(79 + s, t + j * 0.05, 0.045, 1.6)); nz(t, 0.6, { vol: 0.08, f0: 3000, f1: 11000, q: 0.6, wet: 0.8, sw: 1 });
      tone(N(55), t, 1.2, { vol: 0.05, type: 'sawtooth', att: 0.3, glide: 2, wet: 0.7 }); },
    heal() { if (!ctx) return; const t = ctx.currentTime; smp('heal', 0.45, { wet: 0.5 });
      [72, 76, 79, 84, 88].forEach((m, j) => { tone(N(m), t + j * 0.06, 1.4, { vol: 0.04, att: 0.02, wet: 0.8 }); bell(m + 12, t + j * 0.06 + 0.03, 0.02, 1); });
      nz(t, 0.9, { vol: 0.05, f0: 4000, f1: 10000, q: 0.5, wet: 0.9, sw: 1 }); },
    buff() { if (!ctx) return; const t = ctx.currentTime; smp('buff', 0.4, { wet: 0.5 });
      [67, 71, 74, 79].forEach((m, j) => { tone(N(m), t + j * 0.05, 0.35, { vol: 0.045, type: 'triangle', att: 0.003, wet: 0.35 }); tone(N(m + 12), t + j * 0.05, 0.6, { vol: 0.025, att: 0.003, wet: 0.6 }); });
      nz(t, 0.4, { vol: 0.08, f0: 800, f1: 8000, q: 1.5, wet: 0.5, sw: 1 }); },
    shield() { if (!ctx) return; const t = ctx.currentTime; smp('shield', 0.55);
      [520, 1310, 2090, 3170].forEach((f, j) => tone(f, t, 1.4 - j * 0.25, { vol: 0.06 / (j + 1), att: 0.002, wet: 0.75 })); kick(t, 0.3, D());
      nz(t, 0.6, { vol: 0.06, f0: 6000, f1: 2500, q: 0.8, wet: 0.8, hit: 1 }); },
    debuff() { if (!ctx) return; const t = ctx.currentTime; smp('drain', 0.4, { rate: 1.3 });
      [74, 70, 67, 63].forEach((m, j) => { tone(N(m), t + j * 0.07, 0.5, { vol: 0.035, att: 0.004, wet: 0.6, glide: 0.97 }); });
      nz(t, 0.5, { vol: 0.07, f0: 3000, f1: 300, q: 2, wet: 0.6, sw: 1 }); },
    stun() { if (!ctx) return; const t = ctx.currentTime; smp('zap', 0.45);
      
      nz(t, 0.25, { vol: 0.14, f0: 6000, f1: 1500, q: 3, wet: 0.4, hit: 1 }); [88, 91, 88, 91].forEach((m, j) => tone(N(m), t + 0.2 + j * 0.1, 0.12, { vol: 0.025, type: 'triangle', wet: 0.5 })); },
    sleep() { if (!ctx) return; const t = ctx.currentTime; [84, 79, 76, 72].forEach((m, j) => bell(m, t + j * 0.16, 0.035, 1.6)); nz(t, 1, { vol: 0.04, f0: 2000, f1: 600, q: 0.6, wet: 0.9 }); },
    curse() { if (!ctx) return; const t = ctx.currentTime; smp('dark', 0.45, { wet: 0.5 });
      [0, 1, 6].forEach(s => tone(N(45 + s), t, 1.2, { type: 'sawtooth', vol: 0.035, att: 0.05, wet: 0.8, glide: 0.9 }));
      for (let j = 0; j < 5; j++) nz(t + 0.05 + j * 0.07, 0.05, { vol: 0.1, f0: 4500, f1: 2500, q: 6, wet: 0.4, hit: 1 }); },
    evade() { if (!ctx) return; const t = ctx.currentTime; bell(93, t, 0.025, 0.5); bell(98, t + 0.05, 0.018, 0.5); },   // soft chime only (the swish was removed by request)
    ko(foe) { if (!ctx) return; const t = ctx.currentTime; smp('ko', 0.7);
      tone(N(foe ? 55 : 50), t, 1, { type: 'sawtooth', vol: 0.06, att: 0.005, glide: 0.25, wet: 0.5 }); kick(t, 0.8, D()); tone(50, t, 1.2, { vol: 0.4, glide: 0.5, att: 0.003, wet: 0.2 });
      nz(t + 0.1, 1.4, { vol: 0.1, f0: 9000, f1: 2000, q: 0.5, wet: 0.9 }); for (let j = 0; j < 8; j++) bell(96 - j * 2, t + 0.15 + j * 0.06, 0.015, 0.7); },
    brk() { if (!ctx) return; const t = ctx.currentTime; crunch(t, 0.3, 0.5); smp('glass', 0.8); smp('boom', 0.6);
      for (let j = 0; j < 14; j++) tone(2500 + Math.random() * 7000, t + Math.random() * 0.25, 0.3 + Math.random() * 0.5, { vol: 0.03, att: 0.001, wet: 0.6 });
      nz(t, 0.7, { vol: 0.3, f0: 9000, f1: 2500, q: 0.6, wet: 0.6, hit: 1 }); kick(t, 0.9, D()); tone(45, t, 0.9, { vol: 0.45, glide: 0.5, att: 0.003, wet: 0.2 }); timp(t, 0.5, 33); },
    // the ultimate: riser into a giant choir + brass chord; then the impact with a long, glittering tail
    ultCut(el = 'light', foe = false, two = false) { if (!ctx) return; const t = ctx.currentTime, E = ELS[el] || ELS.light, r = foe ? E.r - 1 : E.r; api.duck(0.22, two ? 4.4 : 3.4);
      if (two) { smp('gong', 0.6, { t: t + 0.35, rate: 0.75, wet: 0.7 }); choir([r - 12, r - 5, r, r + 4, r + 7], t + 1.2, 3.4, 0.05); smp('boom', 0.8, { t: t + 1.25, rate: 0.85 }); for (let j = 0; j < 20; j++) bell(r + 36 + E.sc[j % E.sc.length], t + 1.25 + j * 0.035, 0.022, 1.4); }
      tone(N(r - 12), t, 0.7, { type: 'triangle', vol: 0.06, att: 0.6, glide: 2, wet: 0.4 }); E.sc.forEach((sd, j) => bell(r + 12 + sd, t + j * 0.1, 0.03, 0.8));
      for (let j = 0; j < 8; j++) kick(t + 0.7 * (1 - Math.pow(0.72, j)), 0.2 + j * 0.05, master);
      const h = t + 0.72, ch = foe ? [0, 3, 6, 10] : [0, 4, 7, 11, 14]; smp('gong', 0.7, { t: h, rate: foe ? 0.8 : 1, wet: 0.6 }); smp('boom', 0.55, { t: h });
      kick(h, 0.8, D()); timp(h, 0.75, r - 36); timp(h + 0.02, 0.5, r - 24);
      tone(N(r - 36), h, 2.6, { vol: 0.5, att: 0.004, glide: 0.55, wet: 0.25 });
      ch.forEach(s => { brass(N(r - 12 + s), h, 1.8, 0.055); brass(N(r + s), h + 0.02, 1.6, 0.04); });
      choir(ch.map(s => r + s), h, 3, 0.06); choir([r - 12, r - 5], h, 3, 0.05);
      for (let j = 0; j < 16; j++) bell(r + 24 + E.sc[j % E.sc.length] + 12 * (j >> 3), h + 0.08 + j * 0.045, 0.028, 1.4); },
    ultBoom(el = 'light', foe = false) { if (!ctx) return; const t = ctx.currentTime, E = ELS[el] || ELS.light; api.duck(0.3, 2.2);
      crunch(t, 0.45, 0.4); kick(t, 0.8, D()); kick(t + 0.09, 0.55, D()); timp(t, 0.8, 26); smp('boom', 0.75); smp('boom', 0.5, { t: t + 0.1, rate: 0.8 }); smp(el, 0.6, { wet: 0.5 }); timp(t + 0.12, 0.7, 33);
      tone(N(24), t, 3.4, { vol: 0.6, att: 0.004, glide: 0.5, wet: 0.2 }); crash(t, 0.45, 4.5);
      nz(t, 1.5, { vol: 0.35, f0: 7000, f1: 120, q: 0.5, wet: 0.9, hit: 1 }); api.elHit(el, true, false);
      const ch = foe ? [0, 3, 7, 10] : [0, 4, 7, 12, 16];
      ch.forEach((s, j) => tone(N(E.r + s), t + 0.03 * j, 5, { vol: 0.05, type: j % 2 ? 'triangle' : 'sine', att: 0.03, wet: 0.95 }));
      choir(ch.map(s => E.r - 12 + s), t, 4, 0.05);
      for (let j = 0; j < 22; j++) bell(E.r + 24 + E.sc[j % E.sc.length] + (j > 10 ? 12 : 0), t + 0.25 + j * 0.06, 0.022, 1.6); },
    finish(big) { if (!ctx) return; const t = ctx.currentTime; smp('boom', 0.9); smp('gong', 0.6, { t: t + 0.6, wet: 0.6 }); api.duck(0.2, big ? 5 : 2.8); crunch(t, 0.3, 0.5); kick(t, 1, D()); crash(t, 0.4, 4);
      tone(N(26), t, 2.5, { vol: 0.5, att: 0.004, glide: 0.55, wet: 0.2 }); timp(t, 0.9, 38);
      [[74, 0.18, 0.12], [74, 0.32, 0.12], [78, 0.46, 0.12], [81, 0.6, 1.8]].forEach(([m, d, l]) => { brass(N(m), t + d, l, 0.08); brass(N(m - 12), t + d, l, 0.05); });
      [62, 66, 69, 74, 78].forEach(m => brass(N(m), t + 0.6, 2, 0.04)); choir([62, 66, 69, 74, 78], t + 0.6, 2.8, 0.05); kick(t + 0.6, 0.8, D()); crash(t + 0.6, 0.3, 3); timp(t + 0.6, 0.8, 26);
      for (let j = 0; j < 18; j++) bell(86 + [0, 4, 7, 12][j % 4] + 12 * Math.floor(j / 9), t + 0.65 + j * 0.04, 0.03, 1.4);
      if (big) { [[76, 2.3, 0.14], [78, 2.45, 0.14], [81, 2.6, 2.4]].forEach(([m, d, l]) => { brass(N(m), t + d, l, 0.075); brass(N(m - 12), t + d, l, 0.05); });
        [66, 69, 74, 78].forEach(m => { brass(N(m), t + 2.6, 2.4, 0.04); tone(N(m + 12), t + 2.6, 3.2, { vol: 0.035, att: 0.5, wet: 0.9 }); });
        choir([66, 69, 74, 78, 81], t + 2.6, 3.6, 0.05); timp(t + 2.6, 0.8, 26); tone(N(26), t + 2.6, 3, { vol: 0.45, att: 0.005, glide: 0.6, wet: 0.3 }); crash(t + 2.6, 0.3, 3.4); kick(t + 2.6, 0.7, D()); } },
    defeat() { if (!ctx) return; const t = ctx.currentTime; api.duck(0.25, 3);
      tone(N(26), t, 3, { vol: 0.4, att: 0.01, glide: 0.7, wet: 0.4 }); kick(t, 0.6, D()); crash(t, 0.15, 3);
      [[57, 0], [55, 0.5], [53, 1.0], [50, 1.5]].forEach(([m, d]) => brass(N(m), t + d, 1.2, 0.05)); choir([50, 53, 57, 62], t + 1.5, 3, 0.045); },
    open() { if (!ctx) return; const t = ctx.currentTime; smp('swish', 0.16, { rate: 1.25, wet: 0.5 }); nz(t, 0.22, { vol: 0.06, f0: 700, f1: 4000, q: 1.2, wet: 0.4, sw: 1 }); tone(N(81), t + 0.05, 0.5, { vol: 0.03, att: 0.005, wet: 0.7 }); tone(N(88), t + 0.09, 0.6, { vol: 0.02, att: 0.005, wet: 0.7 }); },
    close() { if (!ctx) return; const t = ctx.currentTime; smp('swish', 0.12, { rate: 0.9, wet: 0.4 }); nz(t, 0.18, { vol: 0.05, f0: 4000, f1: 700, q: 1.2, wet: 0.3, sw: 1 }); tone(N(79), t, 0.25, { vol: 0.025, att: 0.004, wet: 0.5 }); },
    screen() { if (!ctx) return; const t = ctx.currentTime; nz(t, 0.45, { vol: 0.07, f0: 400, f1: 6000, q: 1, wet: 0.6, sw: 1 }); tone(N(62), t + 0.2, 0.9, { vol: 0.03, att: 0.05, wet: 0.9 }); tone(N(69), t + 0.24, 0.9, { vol: 0.025, att: 0.05, wet: 0.9 }); },
  };
  // ======== recorded cinematic layer (CC-BY; see audio/CREDITS.txt). Falls back to the synth versions above until loaded ========
  const S0 = { riser: api.riser, impact: api.impact, fanfare: api.fanfare, cutin: api.cutin, tease: api.tease };
  api.riser = function (dur = 3.2) { if (!X('rise')) return S0.riser(dur); const t = ctx.currentTime, end = t + dur * 0.9;
    // the riser swells to its peak right at the "breath" before the blast, then is cut to silence
    const st = Math.max(0, end - 2.95), g = smp('rise', 0.95, { t: st, wet: 0.35 }); if (g) { g.gain.setValueAtTime(0.95, end - 0.04); g.gain.linearRampToValueAtTime(0.0001, end + 0.03); }
    if (st > t + 0.05) smp('shine', 0.25, { wet: 0.7 });
    const P = [0, 2, 4, 7, 9]; let x = 0.2, gap = 0.3, k = 0;
    while (x < dur * 0.9 - 0.06) { bell(86 + P[k % 5] + 12 * (Math.floor(k / 5) % 2), t + x, 0.008 + 0.012 * x / dur, 0.6); x += gap; gap = Math.max(0.05, gap * 0.88); k++; } };
  api.impact = function () { if (!X('orch')) return S0.impact(); const t = ctx.currentTime; api.duck(0.25, 3);
    smp('orch', 0.9, { wet: 0.35 }); smp('boomx', 0.8, { wet: 0.2 }); smp('fimp', 0.4, { wet: 0.3 }); smp('gong', 0.35, { wet: 0.8 });
    smp('shine', 0.45, { t: t + 0.25, wet: 0.7 }); tone(N(26), t, 2.2, { type: 'sine', vol: 0.3, att: 0.004, glide: 0.5, wet: 0.1 }); };
  // battle: an awakened skill's surge — a heavy, non-melodic hit (the orchestral stinger of impact() sounded like a fanfare mid-battle)
  api.awake = function () { if (!ctx) return; if (!X('boomx')) { if (X('heavy')) smp('heavy', 0.6); return; } const t = ctx.currentTime; api.duck(0.2, 1.6);
    smp('boomx', 0.75, { wet: 0.2 }); if (X('fimp')) smp('fimp', 0.45, { wet: 0.25 }); tone(N(26), t, 1.4, { type: 'sine', vol: 0.3, att: 0.004, glide: 0.5, wet: 0.1 }); };
  api.tease = function (s) { if (!X('spell')) return S0.tease(s); const t = ctx.currentTime, root = [62, 67, 71, 74, 70, 64][s];
    if (s >= 1) smp(s >= 2 ? 'spellb' : 'spell', 0.18 + s * 0.08, { wet: 0.5 });
    if (s >= 2) smp('shine', 0.25 + s * 0.08, { wet: 0.7 }); if (s >= 3) { smp('boomx', 0.5, { wet: 0.3 }); smp('gong', 0.45, { wet: 0.8 }); }
    [0, 4, 7, 12].forEach((d, j) => bell(root + d + 12, t + j * 0.045, 0.035 + s * 0.008, 1 + s * 0.3)); };
  api.cutin = function (big) { if (!X('smite')) return S0.cutin(big); const t = ctx.currentTime;
    smp('smite', big ? 0.6 : 0.42, { wet: 0.4 }); smp('boomx', big ? 0.6 : 0.38, { t: t + 0.3 });
    if (big) smp('shine', 0.35, { t: t + 0.4, wet: 0.7 }); };
  api.fanfare = function (r) { if (!X('won')) return S0.fanfare(r); const t = ctx.currentTime + 0.02;
    if (r === 'RARE') { smp('shine', 0.55, { wet: 0.6 }); [74, 78, 81, 86].forEach((m, j) => bell(m, t + j * 0.08, 0.05)); return; }
    if (r === 'EPIC') { smp('ach', 0.8, { wet: 0.35 }); smp('shine', 0.4, { wet: 0.7 }); smp('boomx', 0.4); return; }
    smp('won', 0.85, { wet: 0.35 }); smp('boomx', 0.6); smp('shine', 0.5, { t: t + 0.2, wet: 0.7 }); smp('gong', 0.4, { wet: 0.8 });
    if (r === 'GENESIS' || r === 'SECRET' || r === 'ORIGIN') { smp('orch', 0.8, { t: t + 2.3, wet: 0.4 }); smp('boomx', 0.7, { t: t + 2.3 }); smp('fimp', 0.35, { t: t + 2.3 }); smp('shine', 0.55, { t: t + 2.6, wet: 0.8 }); } };
  // battle: recorded layers on top of the existing hits (the synth brass/choir drop out once the orchestra is loaded)
  const B0 = { cast: api.cast, ultCut: api.ultCut, ultBoom: api.ultBoom, finish: api.finish, brk: api.brk, hit: api.hit, rank: api.rank };
  api.cast = function (el = 'light', big = false) { B0.cast(el, big); if (X('spell')) smp(big ? 'spellb' : 'spell', big ? 0.42 : 0.26, { wet: 0.4 }); };
  api.ultCut = function (el = 'light', foe = false, two = false) { if (!X('boomx')) return; const t = ctx.currentTime, E = ELS[el] || ELS.light, r = foe ? E.r - 1 : E.r; api.duck(0.22, two ? 4.4 : 3.4);
    if (X('b_lsl')) smp('b_lsl', 0.4, { rate: 0.75, wet: 0.25 });   // no smite whine / chime run / eye glint (pachislot-like, by request)
    const h = t + 0.72; smp('boomx', 0.7, { t: h }); if (X('k_ti')) smp('k_ti', foe ? 0.45 : 0.55, { t: h, wet: 0.3, rate: foe ? 0.88 : 1 });
    tone(N(r - 36), h, 2.2, { vol: 0.3, att: 0.004, glide: 0.55, wet: 0.15 });
    if (two) { smp('fimp', 0.5, { t: t + 1.25 }); smp('shine', 0.5, { t: t + 1.3, wet: 0.8 }); }
    for (let j = 0; j < 12; j++) bell(r + 24 + E.sc[j % E.sc.length] + 12 * (j >> 3), h + 0.1 + j * 0.05, 0.016, 1.2); };
  api.ultBoom = function (el = 'light', foe = false) { B0.ultBoom(el, foe); if (X('fimp')) { smp('fimp', 0.5, { wet: 0.3 }); if (el === 'fire') smp('firec', 0.45); else smp('mecha', 0.35); } };
  api.finish = function (big) { if (!X('orch')) return B0.finish(big); const t = ctx.currentTime; api.duck(0.2, big ? 5 : 3);
    smp('fimp', 0.6, { wet: 0.3 }); smp('boomx', 0.8); smp('mecha', 0.45); tone(N(26), t, 2.2, { vol: 0.35, att: 0.004, glide: 0.55, wet: 0.15 });
    if (X('k_bexp')) smp('k_bexp', big ? 0.5 : 0.38, { t: t + 0.4, wet: 0.35 }); smp('shine', 0.45, { t: t + 0.7, wet: 0.8 }); };
  api.brk = function () { B0.brk(); if (X('mecha')) smp('mecha', 0.5); };
  api.hit = function (big) { B0.hit(big); if (big && X('mecha')) smp('mecha', 0.25); };
  api.rank = function (r) { B0.rank(r); if (r === 'S' && X('won')) smp('won', 0.6, { t: ctx.currentTime + 0.1, wet: 0.35 }); else if (r === 'A' && X('ach')) smp('ach', 0.55, { wet: 0.35 }); };
  // ======== game-sound layer (効果音ラボ recordings): UI, gacha stages, weapon hits and element magic, mixed with the synth ========
  const L0 = { tap: api.tap, select: api.select, page: api.page, open: api.open, close: api.close, reveal: api.reveal, stamp: api.stamp, swing: api.swing, elHit: api.elHit,
    heal: api.heal, buff: api.buff, shield: api.shield, debuff: api.debuff, stun: api.stun, curse: api.curse, ko: api.ko, gaugeFull: api.gaugeFull, cast: api.cast,
    ultCut: api.ultCut, ultBoom: api.ultBoom, finish: api.finish, brk: api.brk, rank: api.rank, riser: api.riser, tease: api.tease, cutin: api.cutin, fanfare: api.fanfare };
  const R = () => X('u_tap');
  api.tap = function () { if (!R()) return L0.tap(); const t = ctx.currentTime; if (t - (api._tt || 0) < 0.035) return; api._tt = t; smp('u_tap', 0.3, { wet: 0.12 }); };
  api.select = function (i = 0, lift = 0) { if (!R()) return L0.select(i, lift); const t = ctx.currentTime, base = [76, 79, 81, 83][i % 4] + lift;
    smp('u_ok', 0.42, { wet: 0.2 }); [0, 4, 7, 12].forEach((d, j) => bell(base + 12 + d, t + 0.05 + j * 0.035, 0.014, 0.6)); };
  api.page = function () { if (!R()) return L0.page(); smp('u_page', 0.22, { wet: 0.1 }); };
  api.open = function () { if (!R()) return L0.open(); smp('u_open', 0.26, { wet: 0.2 }); };
  api.close = function () { if (!R()) return L0.close(); smp('u_close', 0.28, { wet: 0.1 }); };
  api.reveal = function () { L0.reveal(); if (R()) smp('u_kira', 0.35, { wet: 0.4 }); };
  api.stamp = function () { L0.stamp(); if (R()) smp(X('k_ti') ? 'k_ti' : 'b_hv', 0.45, { wet: 0.25 }); };
  api.swing = function (k = 0) { if (!X('b_sl')) return L0.swing(k); smp('b_sl', 0.5, { p: k % 2 ? 0.3 : -0.3, wet: 0.15 }); };
  api.elHit = function (el, strong, crit, n = 0) { if (!X('b_hit')) return L0.elHit(el, strong, crit, n); const t = ctx.currentTime, gap = t - lastHit; lastHit = t;
    const k = gap < 0.06 ? 0.55 : 1, p = ((n * 0.37) % 1.2) - 0.6;
    kick(t, (crit ? 0.55 : strong ? 0.4 : 0.25) * k, master);
    smp(crit ? 'b_sah' : strong ? 'b_hv' : 'b_hit', (crit ? 0.65 : strong ? 0.55 : 0.45) * k, { p, wet: crit ? 0.3 : 0.15 });
    if (el) smp(el, (strong ? 0.4 : 0.28) * k, { p, wet: 0.3 }); if (crit) smp('b_sl', 0.4, { p });
    if (crit) [2200, 3350, 5100].forEach((f, j) => tone(f, t + 0.01, 0.9 - j * 0.2, { vol: 0.025 / (j + 1), att: 0.001, wet: 0.7 })); };
  api.heal = function () { L0.heal(); if (X('b_cure')) smp('b_cure', 0.42, { wet: 0.35 }); };
  api.buff = function () { L0.buff(); if (X('b_up')) smp('b_up', 0.42, { wet: 0.3 }); };
  api.shield = function () { L0.shield(); if (X('b_refl')) { smp('b_refl', 0.35, { wet: 0.35 }); smp('b_shield', 0.35); } };
  api.debuff = function () { L0.debuff(); if (X('b_poison')) smp('b_poison', 0.38, { wet: 0.3 }); };
  api.stun = function () { L0.stun(); if (X('e_thunder')) smp('e_thunder', 0.42, { wet: 0.3 }); };
  api.curse = function () { L0.curse(); if (X('b_drain')) smp('b_drain', 0.38, { wet: 0.35 }); };
  api.ko = function (foe) { L0.ko(foe); if (X('b_down')) smp('b_down', 0.45); };
  api.gaugeFull = function () { L0.gaugeFull(); if (X('b_charge')) smp('b_charge', 0.42, { wet: 0.35 }); };
  api.cast = function (el = 'light', big = false) { if (!X('e_' + el)) return L0.cast(el, big); B0.cast(el, big); smp('e_' + el, big ? 0.55 : 0.4, { wet: 0.35 }); };
  api.ultCut = function (el = 'light', foe = false, two = false) { L0.ultCut(el, foe, two); if (X('b_sam')) smp('b_sam', 0.5, { wet: 0.3 }); };
  api.ultBoom = function (el = 'light', foe = false) { L0.ultBoom(el, foe); if (X('b_exp')) { smp('b_exp', 0.45, { wet: 0.3 }); smp('b_sah', 0.5); } };
  api.finish = function (big) { L0.finish(big); if (X('b_sah')) { smp('b_sah', 0.6, { wet: 0.3 }); smp('b_exp', 0.45, { wet: 0.3 }); } };
  api.brk = function () { L0.brk(); if (X('b_hv')) smp('b_hv', 0.55); };
  api.rank = function (r) { L0.rank(r); if (!R()) return; if (r === 'S' || r === 'A') smp('u_lvup', r === 'S' ? 0.5 : 0.42, { wet: 0.3 }); else smp('u_kira', 0.4, { wet: 0.3 }); };
  api.awaken = function () { if (!X('b_gogo')) return; smp('b_gogo', 0.5, { wet: 0.2 }); if (X('u_timp')) smp('u_timp', 0.45, { t: ctx.currentTime + 0.1, wet: 0.3 }); };
  api.warn = function () { if (X('u_timp')) { const t = ctx.currentTime; smp('u_timp', 0.5, { t: t + 0.05, rate: 0.85, wet: 0.3 }); smp('u_timp', 0.42, { t: t + 0.4, rate: 0.8, wet: 0.3 }); } };
  // gacha: magic-circle deploy under the build-up, a brighter chime per rarity step, "skill" stinger on the confirmed cut-in, classic fanfares on reveal
  api.riser = function (dur = 3.2) { L0.riser(dur); if (R()) smp('u_circle', 0.38, { wet: 0.4 }); };
  api.tease = function (s) { L0.tease(s); if (R()) smp(['u_kira', 'u_eye', 'u_shakin', 'u_shakin', 'u_shakin'][s] || 'u_kira', 0.3 + s * 0.06, { wet: 0.35, rate: 1 + s * 0.03 }); };
  // cut-in (battle start / skill banner): no glints or "kyuiin" (felt like a pachislot by request) — a low swoosh and a deep drum only
  api.cutin = function (big) { if (!X('boomx')) return; const t = ctx.currentTime;
    if (X('b_lsl')) smp('b_lsl', big ? 0.34 : 0.26, { rate: 0.8, wet: 0.2 }); smp('boomx', big ? 0.5 : 0.34, { t: t + 0.12, rate: 0.9 });
    if (big && X('u_timp')) smp('u_timp', 0.42, { t: t + 0.12, wet: 0.25 }); };
  api.fanfare = function (r) { L0.fanfare(r); if (!R()) return; const t = ctx.currentTime;
    if (r === 'RARE') { smp('u_kira', 0.45, { wet: 0.4 }); smp('u_chest', 0.35); }
    else if (r === 'EPIC') smp('u_lvup', 0.5, { wet: 0.3 });
    else { smp('u_trump', 0.5, { wet: 0.3 }); if (r === 'GENESIS' || r === 'SECRET' || r === 'ORIGIN') smp('u_bell', 0.45, { t: t + 2.3, wet: 0.5 }); } };
  // ---------- per-skill / per-spirit voices: every skill kind has its own recorded layers, and every spirit plays them in its own key,
  // with its own seeded extra layer and a short personal motif on its element's scale; every Ultimate gets its own seeded "signature" ----------
  const hsh = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const sr = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const mf = m => 440 * Math.pow(2, (m - 69) / 12);
  const EL = el => ['fire', 'water', 'wind', 'earth', 'light', 'dark'].includes(el) ? el : 'light';
  // kind: [[sample, vol, delay s, rate], ...]  ('@' = the caster's element sample)
  const KS = {
    hit: [['b_hit', .45, 0], ['k_blow', .4, .04]], pierce: [['k_kat', .5, 0], ['k_blow', .38, .06]], cleave: [['b_lsl', .5, 0], ['b_sl', .35, .1, 1.1]],
    aoe: [['k_bomb', .45, .05], ['@', .35, 0]], burn: [['k_flame', .45, 0], ['e_fire', .35, .15]], poison: [['b_poison', .5, 0], ['k_grav', .25, .1, 1.3]],
    rand: [['b_hit', .4, 0], ['b_hit', .38, .11, 1.1], ['b_hit', .38, .22, .92], ['k_blow', .35, .3]], blood: [['b_sah', .45, 0], ['b_drain', .4, .12]],
    nova: [['k_bexp', .45, .05], ['k_shine', .35, 0]], execute: [['b_sam', .45, 0], ['k_punch', .5, .25], ['k_ti', .35, .3]],
    gamble: [['u_chest', .45, 0], ['u_kira', .4, .2, 1.15]], drain: [['b_drain', .48, 0]], dream: [['u_twinkle', .4, 0, .8], ['k_shine', .3, .1, .85]],
    stun: [['k_elec', .5, 0]], stunAll: [['e_thunder', .45, 0], ['k_elec', .42, .1]], freeze: [['k_ice', .48, 0], ['e_freeze', .35, .15]],
    weak: [['k_grav', .48, 0]], silence: [['k_stcure', .42, 0, .75]], mark: [['k_kat', .45, 0], ['k_blow', .3, .1]],
    charm: [['u_kira', .45, 0, 1.2], ['u_bell', .3, .1, 1.25]], judge: [['k_solemn', .45, 0], ['e_light', .35, .2]], blind: [['k_shine', .45, 0], ['e_dark', .3, .1]],
    heal: [['b_cure', .48, 0]], healAll: [['b_cure', .45, 0], ['k_stcure', .32, .15]], full: [['b_cure', .45, 0], ['u_lvup', .4, .2]],
    ward: [['b_shield', .5, 0], ['b_refl', .38, .08]], ark: [['b_refl', .45, 0], ['k_shine', .3, .05]], halve: [['k_grav', .45, 0], ['b_hv', .42, .2]],
    taunt: [['b_gogo', .42, 0], ['k_blow', .36, .1]], buffAll: [['b_up', .45, 0], ['k_stup', .38, .12]], rage: [['b_gogo', .42, 0], ['k_blow', .4, .1]],
    recharge: [['k_gauge', .48, 0], ['b_charge', .35, .1]], haste: [['k_wind', .42, 0, 1.2]], revive: [['k_solemn', .42, 0], ['u_lvup', .42, .3]],
    vanish: [['k_wind', .42, 0, 1.1]], dispel: [['k_stcure', .48, 0]], foresee: [['k_solemn', .4, 0], ['u_timp', .3, .1]],
    blaze: [['k_flame', .45, 0], ['k_bomb', .4, .15]], tide: [['e_water', .45, 0], ['k_ice', .3, .1, .8]], gale: [['k_wind', .48, 0], ['e_wind', .35, .1]],
    bulwark: [['b_shield', .5, 0], ['k_punch', .38, .08]], flash: [['k_shine', .45, 0], ['e_light', .38, .05]], erode: [['e_earth', .45, 0], ['k_grav', .35, .1]],
  };
  // samples that carry an element's colour: with a skill theme (SKTH) they are replaced by the theme's own sounds
  const ELEM = new Set(['@', 'k_flame', 'e_fire', 'k_elec', 'e_thunder', 'k_ice', 'e_freeze', 'e_water', 'k_wind', 'e_wind', 'e_earth', 'e_light', 'e_dark', 'k_shine', 'u_kira', 'u_twinkle']);
  function motif(el, r, n, t0, vol, step) { const E = ELS[EL(el)], sc = E.sc, start = Math.floor(r() * 3), dir = r() < 0.5 ? 1 : -1, type = ['triangle', 'sine', 'triangle'][Math.floor(r() * 3)];
    for (let i = 0; i < n; i++) { const k = (start + dir * i * (1 + (r() < 0.3 ? 1 : 0)) + sc.length * 4) % sc.length; tone(mf(E.r + 12 + sc[k]), t0 + i * step, 0.5, { type, vol: vol * (1 - i * 0.08), att: 0.005, wet: 0.6 }); } }
  // skill: the kind's mechanic sound + the theme's own sound (炎→flame, 雷→electric, 氷→ice …), never another element's
  api.skillK = function (kind, id, el, idx = 0, big = false, th = null) { if (!X('k_ti') && !X('b_hit')) return; const r = sr(hsh(id) * 7 + idx * 131 + 17), t = ctx.currentTime, rate = 0.92 + r() * 0.16;
    let L = KS[kind] || [['@', .45, 0], ['b_hit', .35, .05]];
    if (th) { L = L.filter(([n]) => !ELEM.has(n)); (th.sn || []).forEach((n, j) => L.push([n, j ? .3 : .45, j ? .12 : .02])); }
    L.forEach(([n, v, d, rt = 1]) => { const nm = n === '@' ? 'e_' + EL(el) : n; if (X(nm)) smp(nm, v * (big ? 1.12 : 1), { t: t + d, rate: rt * rate, wet: 0.3, p: (r() - 0.5) * 0.4 }); });
    motif(th ? th.el : el, r, big ? 3 : 2, t + 0.02, 0.05, 0.07); };
  // Ultimate: a seeded opening, the theme's own sound layers, a motif in the theme's key, and a finisher of the theme's element
  const US = [[['b_sam', .42, 0], ['u_timp', .32, .1]], [['k_solemn', .42, 0], ['u_bell', .3, .3]], [['k_solemn', .4, 0], ['k_bexp', .32, .2]], [['k_ti', .42, 0], ['k_bexp', .38, .2]],
    [['k_shine', .4, 0], ['u_bell', .3, .2]], [['k_elec', .42, 0], ['e_thunder', .35, .15]], [['b_gogo', .42, 0], ['k_bexp', .32, .1]], [['spell', .4, 0], ['k_stup', .32, .2]]];
  const UST = [[['b_sam', .42, 0], ['u_timp', .32, .1]], [['k_solemn', .4, 0]], [['k_ti', .42, 0], ['k_bexp', .3, .2]], [['k_solemn', .4, 0], ['u_bell', .3, .3]], [['spell', .4, 0], ['k_stup', .32, .2]]];
  const UF = ['k_bexp', 'b_exp', 'k_bomb', 'k_ti', 'fimp', 'boomx'];
  const UFT = { fire: ['k_bexp', 'e_fire'], thunder: ['e_thunder', 'k_elec'], freeze: ['e_freeze', 'glass'], water: ['e_water', 'k_bomb'], wind: ['e_wind', 'boomx'], earth: ['k_bomb', 'e_earth'], light: ['boomx', 'e_light'], dark: ['b_exp', 'e_dark'] };
  api.ultSig = function (id, el, two = false, ms = 1350, th = null) { if (!X('k_ti') && !X('orch')) return; const r = sr(hsh(id) * 13 + (two ? 7741 : 991)), t = ctx.currentTime, rate = 0.9 + r() * 0.2, hit = t + ms / 1000 * 0.75;
    if (th) { UST[Math.floor(r() * UST.length)].forEach(([n, v, d]) => X(n) && smp(n, v, { t: t + d, rate, wet: 0.35 }));
      (th.sn || []).forEach((n, j) => X(n) && smp(n, j ? 0.3 : 0.4, { t: t + 0.25 + j * 0.15, rate, wet: 0.4 }));
      motif(th.el, r, two ? 6 : 4, t + 0.1, 0.06, 0.09);
      const F = th.uf || UFT[th.se] || UFT.light; if (th.cs && X(th.cs)) smp(th.cs, 0.4, { t: t + 0.05, rate, wet: 0.35 }); F.forEach((n, j) => X(n) && smp(n, j ? 0.32 : 0.42, { t: hit + j * 0.05, rate: rate * 0.95, wet: 0.3 }));
      if (two && th.sn && X(th.sn[0])) smp(th.sn[0], 0.38, { t: t + ms / 1000 * 0.9, rate: rate * 0.9, wet: 0.35 }); return; }
    US[Math.floor(r() * US.length)].forEach(([n, v, d]) => X(n) && smp(n, v, { t: t + d, rate, wet: 0.35 }));
    smp('e_' + EL(el), 0.34, { t: t + 0.25, rate, wet: 0.4 });
    motif(el, r, two ? 6 : 4, t + 0.1, 0.06, 0.09);
    const f = UF[Math.floor(r() * UF.length)]; if (X(f)) smp(f, 0.42, { t: hit, rate: rate * 0.95, wet: 0.3 });
    if (two) { const f2 = UF[(UF.indexOf(f) + 2) % UF.length]; if (X(f2)) smp(f2, 0.38, { t: t + ms / 1000 * 0.9, rate, wet: 0.3 }); } };
  // cast: the element tone + the skill theme's own casting sound (雷→放電, 時→振り子時計, 恋→きらめき …)
  const C5 = api.cast; api.cast = function (el = 'light', big = false, th = null) { C5(el, big); if (th && th.cs && X(th.cs)) smp(th.cs, big ? 0.46 : 0.38, { wet: 0.35 }); };

  // ======== RPG layer (2026.12.06.20): battle sounds are recorded material only — no synth melodies, chimes, glides or cute UI sparkles.
  // Weapons and magic from On-Jin / 効果音ラボ (audio/sfx6.js). ========
  const RV = n => X(n) ? n : null;
  const play = (n, v, o = {}) => { if (X(n)) smp(n, v, Object.assign({ wet: 0.22 }, o)); };
  const ELSND = { fire: 'r_fire', thunder: 'r_thunder', freeze: 'r_ice', water: 'e_water', wind: 'r_wind', earth: 'r_quake', light: 'r_holy', dark: 'r_dark' };
  const elS = (el, th) => ELSND[(th && th.se) || el] || ELSND[EL(el)] || 'r_magic';
  // each spirit's weapon, read from its title/race (剣→slash, 銃→gun, 弓→arrow, 拳/獣→blow, 機→heavy metal, otherwise magic)
  const WPN = {};
  const wpn = id => { if (WPN[id]) return WPN[id]; const c = typeof CHARS !== 'undefined' && CHARS.find(x => x.id === id); const s = c ? c.title.ja + ' ' + c.race.ja : '';
    const w = /銃/.test(s) ? 'gun' : /射手|弓/.test(s) ? 'arrow' : /糸繰|鞭|道化/.test(s) ? 'whip' : /拳|僧|狼|熊|獅子|獣|鯨|鹿|鷲|猫|犬|うさぎ|くらげ/.test(s) ? 'blow'
      : /剣|刃|騎士|戦士|戦将|舞士|暗殺|怪盗|海賊|勇者|団長|竜帝|覇王/.test(s) ? 'slash' : /機|兵器|巨神|巨人|人形/.test(s) ? 'metal' : /竜/.test(s) ? 'blow' : 'magic';
    return (WPN[id] = w); };
  const WS = { slash: ['r_slash', 'r_bigslash'], gun: ['r_gun', 'r_mg'], arrow: ['r_arrow', 'r_stab'], whip: ['r_whip', 'r_whip'], blow: ['r_blow', 'r_smash'], metal: ['r_smash', 'r_cannon'], magic: ['r_magic', 'r_magic'] };
  const PHYS = /^(hit|pierce|cleave|rand|blood|execute)$/, SPELL = /^(aoe|burn|poison|nova|drain|dream|stun|stunAll|freeze|weak|silence|mark|charm|judge|blind|blaze|tide|gale|flash|erode|curse)$/;
  const SUP = { heal: ['r_cure'], healAll: ['r_cure'], full: ['r_cure', 'r_stcure'], revive: ['r_stcure', 'r_cure'], ward: ['r_refl'], ark: ['r_refl'], bulwark: ['r_refl', 'r_clash'],
    buffAll: ['r_up'], rage: ['r_aura'], haste: ['r_wind'], recharge: ['r_aura'], dispel: ['r_stcure'], halve: ['r_grav'], weak: ['r_grav'], vanish: ['r_wind'], foresee: ['r_holy'], taunt: ['r_clash'], gamble: ['r_magic'] };
  api.skillK = function (kind, id, el, idx = 0, big = false, th = null) { if (!X('r_slash')) return; const t = ctx.currentTime, k = big ? 1.15 : 1, w = WS[wpn(id)];
    if (SUP[kind]) { SUP[kind].forEach((n, j) => play(n, (j ? 0.3 : 0.48) * k, { t: t + j * 0.12, wet: 0.3 })); return; }
    if (kind === 'poison') { play('r_poison', 0.5 * k); return; }
    if (kind === 'drain' || kind === 'blood') { play(w[0], 0.42 * k); play('r_drain', 0.4 * k, { t: t + 0.1 }); return; }
    if (PHYS.test(kind)) { const n = kind === 'cleave' || kind === 'execute' ? w[1] : w[0];
      play(n, 0.55 * k); if (kind === 'rand') { play(w[0], 0.45, { t: t + 0.12 }); play(w[0], 0.42, { t: t + 0.24 }); }
      if (th && th.se) play(elS(el, th), 0.28 * k, { t: t + 0.05 }); return; }
    const e = elS(el, th); play(e, 0.55 * k);
    if (/aoe|nova|blaze|stunAll|erode/.test(kind)) play('r_bomb', 0.38 * k, { t: t + 0.15 });
    if (kind === 'freeze') play('r_freeze', 0.4 * k, { t: t + 0.2 }); };
  api.ultSig = function (id, el, two = false, ms = 1350, th = null) { if (!X('r_slash')) return; const t = ctx.currentTime, hit = t + ms / 1000 * 0.75, w = WS[wpn(id)], e = elS(el, th);
    play('r_aura', 0.4, { wet: 0.3 }); play(w[1], 0.5, { t: t + 0.25 }); play(e, 0.55, { t: t + 0.35, wet: 0.3 });
    play('r_bigbomb', 0.55, { t: hit }); play(e, 0.45, { t: hit + 0.04, wet: 0.3 });
    if (two) { play(w[0], 0.45, { t: t + ms / 1000 * 0.45 }); play('r_bigbomb', 0.5, { t: t + ms / 1000 * 0.92 }); } };
  api.cast = function (el = 'light', big = false, th = null) { if (!X('b_lsl')) return; smp('b_lsl', big ? 0.3 : 0.2, { rate: 0.85, wet: 0.2 }); if (big) play('r_aura', 0.3, { wet: 0.3 }); };
  api.swing = function (k = 0, id = null) { const w = id ? WS[wpn(id)] : null; if (w && X(w[0])) play(w[0], 0.42, { p: k % 2 ? 0.3 : -0.3 }); else if (X('b_sl')) smp('b_sl', 0.45, { p: k % 2 ? 0.3 : -0.3, wet: 0.15 }); };
  api.elHit = function (el, strong, crit, n = 0) { if (!X('b_hit')) return; const t = ctx.currentTime, gap = t - lastHit; lastHit = t; const k = gap < 0.06 ? 0.55 : 1, p = ((n * 0.37) % 1.2) - 0.6;
    smp(crit ? 'b_sah' : strong ? 'b_hv' : 'b_hit', (crit ? 0.6 : strong ? 0.5 : 0.4) * k, { p, wet: 0.15 });
    if (crit) play('r_smash', 0.45 * k, { p }); else if (strong) play('r_blow', 0.3 * k, { p }); };
  api.hit = function (big) { if (X('b_hit')) smp('b_hit', big ? 0.4 : 0.28, { wet: 0.15 }); };
  api.ultCut = function (el = 'light', foe = false, two = false) { if (!X('boomx')) return; const t = ctx.currentTime; api.duck(0.22, two ? 4.4 : 3.4);
    play('r_draw', 0.4); if (X('b_lsl')) smp('b_lsl', 0.35, { rate: 0.75, wet: 0.25 }); smp('boomx', 0.6, { t: t + 0.7 }); if (two) play('r_aura', 0.4, { t: t + 0.2 }); };
  api.ultBoom = function (el = 'light', foe = false) { play('r_bigbomb', 0.55); play(elS(el), 0.35, { wet: 0.3 }); };
  api.finish = function (big) { if (!X('boomx')) return; const t = ctx.currentTime; api.duck(0.2, big ? 5 : 3); play('r_smash', 0.6); smp('boomx', 0.7); play('r_bigbomb', big ? 0.55 : 0.42, { t: t + 0.08 }); };
  api.brk = function () { play('r_glass', 0.45); if (X('b_hv')) smp('b_hv', 0.5); };
  api.heal = function () { play('r_cure', 0.38, { wet: 0.3 }); };
  api.buff = function () { play('r_up', 0.36, { wet: 0.3 }); };
  api.shield = function () { play('r_refl', 0.38, { wet: 0.3 }); };
  api.debuff = function () { play('r_grav', 0.34); };
  api.stun = function () { play('r_thunder', 0.38); };
  api.curse = function () { play('r_dark', 0.36, { wet: 0.3 }); };
  api.ko = function (foe) { play('r_ko', 0.5); };
  api.gaugeFull = function () { play('r_aura', 0.22, { wet: 0.3 }); };
  api.awaken = function () { const t = ctx && ctx.currentTime; play('r_aura', 0.5); if (X('b_gogo')) smp('b_gogo', 0.45, { wet: 0.2 }); play('r_dragon', 0.3, { t: t + 0.2, rate: 0.85 }); };
  api.warn = function () { play('r_advent', 0.5); };
  api.cutin = function (big) { if (!X('b_lsl')) return; const t = ctx.currentTime; smp('b_lsl', big ? 0.32 : 0.24, { rate: 0.8, wet: 0.2 }); if (big) smp('boomx', 0.4, { t: t + 0.12, rate: 0.9 }); };
  // new battle screen (Options): the sounds picked for its big moments, CC0 clips in audio/sfx7.js.
  // Returns false when the clips have not arrived yet, so the caller plays the usual sound instead.
  api.nbCue = function (ev, run = 1) { if (muted || !ctx) return false; const t = ctx.currentTime;
    if (ev === 'link') { if (!X('nb_link_metal')) return false; smp('nb_link_metal', 0.7, { rate: 1 + 0.05 * Math.min(3, run), wet: 0.18 }); smp('nb_link_bing', 0.35, { t: t + 0.03, rate: 1.1, wet: 0.3 }); return true; }
    if (ev === 'burst') { if (!X('nb_burst_thud')) return false; smp('nb_burst_thud', 0.8, { wet: 0.2 }); smp('nb_burst_bong', 0.7, { t: t + 0.03, wet: 0.35 }); return true; }
    if (ev === 'boss') { if (!X('nb_boss_bong')) return false; smp('nb_brk_thud', 0.9, { rate: 0.7, wet: 0.2 }); smp('nb_boss_bong', 0.8, { t: t + 0.12, wet: 0.35 }); return true; }
    return false; };
  api.battleStart = function (boss) { if (boss) { play('r_advent', 0.5); return; } play('r_encount', 0.5); };
  api.rank = function (r) { if (r === 'S' && X('won')) smp('won', 0.6, { wet: 0.35 }); else if (r === 'A' && X('ach')) smp('ach', 0.5, { wet: 0.35 }); };
  // voices were tried and removed by request (2026.12.06.21): spirits do not speak in battle
  // gacha / UI: no accelerating chime runs, eye-glints or sparkle stingers — cinematic riser, magic and orchestra only
  api.riser = function (dur = 3.2) { if (!X('rise')) return; const t = ctx.currentTime, end = t + dur * 0.9, st = Math.max(0, end - 2.95), g = smp('rise', 0.9, { t: st, wet: 0.35 });
    if (g) { g.gain.setValueAtTime(0.9, end - 0.04); g.gain.linearRampToValueAtTime(0.0001, end + 0.03); } play('r_aura', 0.3, { wet: 0.35 }); };
  api.tease = function (s) { if (!X('spell')) return; const t = ctx.currentTime; play(s >= 2 ? 'r_holy' : 'r_magic', 0.25 + s * 0.07, { wet: 0.4 });
    if (s >= 3) { smp('boomx', 0.5, { wet: 0.3 }); smp('gong', 0.4, { t: t + 0.05, wet: 0.8 }); } };
  api.fanfare = function (r) { if (!X('won')) return; const t = ctx.currentTime + 0.02;
    if (r === 'RARE') { play('r_holy', 0.4, { wet: 0.4 }); return; }
    if (r === 'EPIC') { smp('ach', 0.8, { wet: 0.35 }); smp('boomx', 0.4); return; }
    smp('won', 0.85, { wet: 0.35 }); smp('boomx', 0.6); smp('gong', 0.4, { wet: 0.8 });
    if (r === 'GENESIS' || r === 'SECRET' || r === 'ORIGIN') { smp('orch', 0.8, { t: t + 2.3, wet: 0.4 }); smp('boomx', 0.7, { t: t + 2.3 }); smp('fimp', 0.35, { t: t + 2.3 }); } };
  api.select = function () { if (!X('u_ok')) return; smp('u_ok', 0.4, { wet: 0.2 }); };
  api.reveal = function () { play('r_holy', 0.3, { wet: 0.4 }); };
  // battle quiz, right answer: a short non-melodic power surge (the old one was a held holy chord that sounded like a jingle)
  const QOK = { A: ['r_advent', 0.5], B: ['r_up', 0.55] };
  api.quizOk = function (k = 'B') { const [n, v] = QOK[k] || QOK.A; if (X(n)) smp(n, v, { wet: 0.18 }); else play('r_magic', 0.35); };
  // optional hook for the test version (beta/): play an already-decoded clip through the same output, mute and recovery.
  // Nothing in the game calls it.
  api.ext = { ctx: () => ctx, muted: () => muted,
    play(buf, vol = 0.6, { t = 0, rate = 1, p = 0, wet = 0.2, lp = 0 } = {}) { if (muted || !ctx || !buf || ctx.state !== 'running') return null;
      const src = ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate; const g = ctx.createGain(); g.gain.value = vol; let n = src;
      if (lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; src.connect(f); n = f; }
      n.connect(g); out(pan(g, p), wet); src.start(t || ctx.currentTime); voice(src); return { src, g }; },
    // [β] the sound bank plays through these
    bus: k => B && B[k] ? B[k] : null, voice, get voices() { return voices; } };
  // [β] volumes: 0..1 per bus, saved; rebuilt engines pick them up in buses()
  api.vol = function (k, v) { if (!VK.includes(k)) return null; if (v == null) return volOf(k);
    v = Math.max(0, Math.min(1, +v || 0)); try { localStorage.setItem('eg_vol_' + k, String(v)); } catch (e) {}
    if (ctx && B) { const t = ctx.currentTime, x = gainOf(v); [B[k].g, B[k].s].forEach(n => { n.gain.cancelScheduledValues(t); n.gain.setTargetAtTime(x, t, 0.03); }); } return v; };
  api.voices = () => voices;
  // [β] menu sounds go to the UI bus
  ['tap', 'select', 'page', 'answer', 'tick', 'open', 'close', 'screen'].forEach(k => { if (typeof api[k] === 'function') api[k] = inBus('ui', api[k]); });
  return api;
})();

