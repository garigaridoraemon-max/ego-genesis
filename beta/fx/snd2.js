'use strict';
// ============================================================================
//  検証版 (beta) — sound layer for the new attack effects.
//  · CC0 clips from lab/sfx (see lab/sfx/SOURCES.txt), grouped into named pools
//    (beta/fx/pools.json: clip id + a gain measured with ffmpeg so the pools sit at
//    similar loudness and none peaks above -1 dBFS)
//  · nothing is fetched at start: a battle asks only for the pools its party uses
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
  const fileOf = id => `lab/sfx/${id.split('_')[0]}/${id}.mp3`;
  function load(id) {
    if (BUF.has(id)) return BUF.get(id);
    const e = ext(), ctx = e && e.ctx(); if (!ctx) return null;            // the game starts its audio on the first tap
    const p = fetch(fileOf(id)).then(r => r.arrayBuffer()).then(ab => new Promise(res => { try { const pr = ctx.decodeAudioData(ab, res, () => res(null)); if (pr && pr.catch) pr.catch(() => res(null)); } catch (er) { res(null); } }))
      .then(b => { BUF.set(id, b); return b; }).catch(() => { BUF.delete(id); return null; });
    BUF.set(id, p); return p;
  }
  // fetch every clip of these pools (a few at a time, so the battle's own start is not slowed)
  // at most 4 clips of each pool (picked at random), so a battle fetches ~60 small files, not all 154
  async function need(names) { await pools(); const ids = []; names.forEach(n => { const L = (POOLS[n] || []).slice().sort(() => Math.random() - 0.5);
      if (L.filter(c => BUF.has(c[0])).length >= 4) return; L.slice(0, 4).forEach(c => { if (!BUF.has(c[0])) ids.push(c[0]); }); });
    for (let i = 0; i < ids.length; i += 4) await Promise.all(ids.slice(i, i + 4).map(load)); }
  const ready = n => !!(POOLS && POOLS[n] && POOLS[n].some(c => { const b = BUF.get(c[0]); return b && !(b instanceof Promise); }));
  // dry by default (the game's long reverb turned bright clips into a hiss) and softened above 6 kHz
  // play(pool, vol, { t: delay in s, rate, p: pan, wet, cut: fade out after s, lp: low-pass Hz })
  function play(name, vol = 0.6, o = {}) {
    const e = ext(); if (!e || e.muted() || !POOLS) return false; const ctx = e.ctx(); if (!ctx) return false;
    const L = (POOLS[name] || []).filter(c => { const b = BUF.get(c[0]); return b && !(b instanceof Promise); });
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
  return { pools, need, play, ready, get loaded() { let k = 0; BUF.forEach(b => { if (b && !(b instanceof Promise)) k++; }); return k; }, get voices() { return live.length; } };
})();
