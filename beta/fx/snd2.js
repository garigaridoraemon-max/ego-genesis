'use strict';
// ============================================================================
//  検証版 (beta) — sound layer for the new attack effects.
//  · CC0 clips from lab/sfx (see lab/sfx/SOURCES.txt), grouped into named pools
//    (beta/fx/pools.json: clip id + a gain measured with ffmpeg so the pools sit at
//    similar loudness and none peaks above -1 dBFS)
//  · nothing is fetched at start: a battle asks only for the pools its party uses (one file per pool)
//  · plays through the game's own output (SFX.ext), so mute, volume and the iPhone
//    audio recovery work exactly as for every other sound
//  · at most 8 voices at once, the same pool is not stacked within 40 ms, and a pool
//    never repeats the clip it played last
//  All of these sounds are 暫定採用 (provisional): chosen by type and measured, not yet
//  listened to on a phone.
// ============================================================================
const SND2 = (() => {
  let POOLS = null, poolsP = null;
  const BUF = new Map(), LAST = {}, LASTT = {}, live = [];
  const MAXV = 6, VOL = 0.55;   // lowered 2026-12-08: layered with the game's own hit sound it was overdriving the limiter
  const ext = () => (typeof SFX !== 'undefined' && SFX.ext) || null;
  function pools() { if (poolsP) return poolsP; poolsP = fetch('beta/fx/pools.json').then(r => r.json()).then(j => (POOLS = j)).catch(() => (POOLS = {})); return poolsP; }
  // each pool is one file (beta/fx/snd/<pool>.json: clip id → base64 mp3), fetched the first time a battle needs it
  const BUND = {};
  const b64 = t => { const bin = atob(t), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
  const dec = (ctx, ab) => new Promise(res => { try { const pr = ctx.decodeAudioData(ab, res, () => res(null)); if (pr && pr.catch) pr.catch(() => res(null)); } catch (er) { res(null); } });
  function loadPool(name) { if (BUND[name]) return BUND[name];
    const e = ext(), ctx = e && e.ctx(); if (!ctx) return Promise.resolve();            // the game starts its audio on the first tap
    BUND[name] = fetch(`beta/fx/snd/${name}.json`).then(r => r.json()).then(async d => { for (const id of Object.keys(d)) { if (BUF.has(id)) continue; BUF.set(id, null); const b = await dec(ctx, b64(d[id])); if (b) BUF.set(id, b); else BUF.delete(id); } })
      .catch(() => { delete BUND[name]; }); return BUND[name]; }
  async function need(names) { await pools(); for (const n of names) if (POOLS[n]) await loadPool(n); }
  const ready = n => !!(POOLS && POOLS[n] && POOLS[n].some(c => { const b = BUF.get(c[0]); return !!b; }));
  // dry by default (the game's long reverb turned bright clips into a hiss) and softened above 6 kHz
  // play(pool, vol, { t: delay in s, rate, p: pan, wet, cut: fade out after s, lp: low-pass Hz })
  function play(name, vol = 0.6, o = {}) {
    if (document.hidden) return false;   // leaving the app: no new sound (a sound started while iOS pauses the engine can ring on)
    const e = ext(); if (!e || e.muted() || !POOLS) return false; const ctx = e.ctx(); if (!ctx) return false;
    const L = (POOLS[name] || []).filter(c => { const b = BUF.get(c[0]); return !!b; });
    if (!L.length) { need([name]); return false; }
    const now = ctx.currentTime, at = now + (o.t || 0);
    if (LASTT[name] && Math.abs(at - LASTT[name]) < 0.04) return false; LASTT[name] = at;
    for (let i = live.length - 1; i >= 0; i--) if (live[i].end < now) live.splice(i, 1);
    if (live.length >= MAXV) { const v = live.shift(); try { v.g.gain.setTargetAtTime(0.0001, now, 0.02); v.src.stop(now + 0.1); } catch (er) {} }
    let pick = L; if (L.length > 1) pick = L.filter(c => c[0] !== LAST[name]); const c = pick[Math.floor(Math.random() * pick.length)]; LAST[name] = c[0];
    const buf = BUF.get(c[0]), rate = (o.rate || 1) * (0.97 + Math.random() * 0.06);
    const n = e.play(buf, vol * c[1] * VOL, { t: at, rate, p: o.p || 0, wet: o.wet || 0, lp: o.lp || 6000 }); if (!n) return false;
    let end = at + buf.duration / rate;
    if (o.cut && o.cut < buf.duration / rate) { const ce = at + o.cut; n.g.gain.setValueAtTime(vol * c[1] * VOL, ce - 0.12); n.g.gain.linearRampToValueAtTime(0.0001, ce); try { n.src.stop(ce + 0.02); } catch (er) {} end = ce; }
    live.push({ src: n.src, g: n.g, end }); return true;
  }
  // leaving the app: every sound of this layer stops at once, with a short fade (also the ones scheduled for later)
  function hush() { const e = ext(), ctx = e && e.ctx(); if (!ctx) { live.length = 0; return; } const now = ctx.currentTime;
    live.forEach(v => { try { v.g.gain.cancelScheduledValues(now); v.g.gain.setValueAtTime(v.g.gain.value, now); v.g.gain.linearRampToValueAtTime(0.0001, now + 0.04); v.src.stop(now + 0.05); } catch (er) {} }); live.length = 0; }
  document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
  addEventListener('pagehide', hush); document.addEventListener('freeze', hush);
  return { pools, need, play, ready, hush, get loaded() { let k = 0; BUF.forEach(b => { if (b) k++; }); return k; }, get voices() { return live.length; } };
})();
