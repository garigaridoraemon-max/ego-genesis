'use strict';
// ============================================================================
//  検証版 (beta) — stage 0: performance meter.
//  Off by default (it costs a little itself). Turned on from the β menu, it shows in a corner:
//    FPS · frame time (average / 95 % / worst of the last 2 s) · long frames (> 50 ms) per minute
//    sound engine state · voices playing · sound-bank memory · GPU cut-in on/off · canvases · page nodes · JS memory (where the browser tells it)
//  and keeps a line per battle (length, average / 95 % / worst frame, long frames, voices peak) for the last 30 battles,
//  so a run of battles shows whether the phone slows down as it warms up (heat) or as memory grows.
//  「計測レポートをコピー」 copies everything as text, to paste into a message.
// ============================================================================
const PERF = (() => {
  const KEY = 'eg_perf', LOG = 'eg_perf_log';
  let on = false, el = null, raf = 0, last = 0, fr = [], long = [], vpk = 0, bat = null, t0 = performance.now();
  const logs = (() => { try { return JSON.parse(sessionStorage.getItem(LOG) || '[]'); } catch (e) { return []; } })();
  const saveLog = () => { try { sessionStorage.setItem(LOG, JSON.stringify(logs.slice(-30))); } catch (e) {} };
  const q = (a, p) => { if (!a.length) return 0; const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(b.length * p))]; };
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  function snap() {
    const now = performance.now(), recent = fr.filter(f => now - f[0] < 2000).map(f => f[1]);
    const c = typeof SFX !== 'undefined' && SFX.ext && SFX.ext.ctx(), bank = typeof SEBANK !== 'undefined' ? SEBANK.stats : null;
    const mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null;
    return { fps: recent.length ? Math.round(1000 / avg(recent)) : 0, avg: +avg(recent).toFixed(1), p95: +q(recent, 0.95).toFixed(1), worst: +Math.max(0, ...recent).toFixed(1),
      longPerMin: long.filter(t => now - t < 60000).length, audio: c ? c.state : 'none', clock: typeof GCLK !== 'undefined' ? GCLK.state.moving : null,
      voices: (typeof SFX !== 'undefined' && SFX.voices ? SFX.voices() : 0), bankKB: bank ? Math.round(bank.bytes / 1024) : 0,
      gl: typeof GLFX !== 'undefined' ? GLFX.ok : false, canvases: document.querySelectorAll('canvas').length, nodes: document.getElementsByTagName('*').length,
      heapMB: mem, dpr: window.devicePixelRatio || 1, min: +((now - t0) / 60000).toFixed(1) };
  }
  function paint() { if (!el) return; const s = snap();
    el.innerHTML = `<b>${s.fps}</b> fps　${s.avg} / ${s.p95} / ${s.worst} ms<br>長いコマ ${s.longPerMin}/分　音 ${s.audio}${s.clock === false ? '(停止)' : ''}　声 ${s.voices}<br>` +
      `SE ${s.bankKB}KB　GPU ${s.gl ? 'ON' : '–'}　canvas ${s.canvases}　要素 ${s.nodes}${s.heapMB != null ? '　JS ' + s.heapMB + 'MB' : ''}<br>戦闘 ${logs.length}回　経過 ${s.min}分`; }
  function loop(now) {
    const dt = now - last; last = now;
    if (dt > 0 && dt < 1000) { fr.push([now, dt]); if (dt > 50) long.push(now); if (bat) { bat.f.push(dt); if (dt > 50) bat.long++; } }
    if (fr.length > 400) fr.splice(0, fr.length - 400); if (long.length > 600) long.splice(0, long.length - 600);
    const v = typeof SFX !== 'undefined' && SFX.voices ? SFX.voices() : 0; if (v > vpk) vpk = v; if (bat && v > bat.v) bat.v = v;
    raf = requestAnimationFrame(loop);
  }
  // battles: a record from the moment a battle exists until it is gone
  setInterval(() => { if (!on) return; paint();
    const B = typeof TW !== 'undefined' && TW.B;
    if (B && !bat) bat = { s: performance.now(), f: [], long: 0, v: 0, floor: TW.floor };
    else if (!B && bat) { const f = bat.f; if (f.length > 30) { logs.push({ n: logs.length + 1, floor: bat.floor, sec: +((performance.now() - bat.s) / 1000).toFixed(1), avg: +avg(f).toFixed(1), p95: +q(f, 0.95).toFixed(1), worst: +Math.max(...f).toFixed(1), long: bat.long, voices: bat.v, heapMB: snap().heapMB }); saveLog(); } bat = null; } }, 500);
  function set(v) { on = !!v; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
    if (on) { if (!el) { el = document.createElement('div'); el.id = 'perf-hud'; document.body.appendChild(el); } el.hidden = false; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); paint(); }
    else { cancelAnimationFrame(raf); if (el) el.hidden = true; } }
  function report() { const r = { at: new Date().toISOString(), ua: navigator.userAgent, screen: [screen.width, screen.height, window.devicePixelRatio], now: snap(), battles: logs, bank: typeof SEBANK !== 'undefined' ? SEBANK.stats : null, vol: typeof SFX !== 'undefined' && SFX.vol ? { bgm: SFX.vol('bgm'), se: SFX.vol('se'), ui: SFX.vol('ui') } : null, ver: typeof GAME_VER !== 'undefined' ? GAME_VER : '' };
    return JSON.stringify(r, null, 1); }
  addEventListener('DOMContentLoaded', () => { try { if (localStorage.getItem(KEY) === '1') set(true); } catch (e) {} });
  return { set, get on() { return on; }, snap, report, clear() { logs.length = 0; saveLog(); } };
})();
