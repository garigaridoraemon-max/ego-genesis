'use strict';
// ============================================================================
//  検証版 (beta) — effects for the screens around the battles (P5).
//  Added on top of what the game already shows; nothing is removed or re-timed.
//   · Forge: a rising light on level up, the LIMIT BREAK burst on a limit break
//   · rewards: a soft orb that opens into light per item, and a quiet chime instead of
//     the coin sound (no coins, no glitter)
//   · summoning: a ring and rising light in the rarity's colour at the reveal
//   · battle: a red edge and a crack in space when a boss arrives, a warm edge on victory,
//     a dark edge on defeat; a short edge glow when a battle or summon screen opens
// ============================================================================
(() => {
  const on = () => typeof BHOOK === 'undefined' || BHOOK.on;
  const mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  function wrap() {
    if (typeof SFX === 'undefined' || typeof P2FX === 'undefined' || typeof show !== 'function') return false;
    // ---- Forge (level up / limit break): the card gets class "up" or "brk" ----
    new MutationObserver(ms => { if (!on()) return; for (const m of ms) for (const n of m.addedNodes) { if (!n.querySelector) continue;
      const c = n.classList && n.classList.contains('fg-card') ? n : n.querySelector('.fg-card.up, .fg-card.brk'); if (!c) continue;
      const [x, y] = mid(c); if (c.classList.contains('brk')) { P2FX.limitBreak(x, y, 'soul'); SND2.play('charge', 0.3, { cut: 1 }); } else if (c.classList.contains('up')) { P2FX.levelUp(x, y); SND2.play('heal', 0.25, { rate: 1.1, cut: 0.7 }); } } })
      .observe(document.getElementById('modal-box') || document.body, { childList: true, subtree: true });
    // ---- rewards: no coin sound; an orb of light at each item ----
    const RAW_COIN = SFX.coin;
    SFX.coin = function (i) { if (!on()) return RAW_COIN.apply(this, arguments);
      const items = document.querySelectorAll('#modal-box .rw-i'), el = items[i] || document.querySelector('#modal-box .shg, #modal-box #shg-bar');
      if (el) { const [x, y] = mid(el); P2FX.reward(x, y, 'gold'); }
      if (!SND2.play('heal', 0.28, { rate: 1 + Math.min(4, i || 0) * 0.06, cut: 0.6 })) return RAW_COIN.apply(this, arguments); };
    // ---- summoning: the reveal ----
    const RAW_FAN = SFX.fanfare, RCOL = { RARE: 'water', EPIC: 'soul', LEGEND: 'gold', GENESIS: 'light', SECRET: 'dark', ORIGIN: 'gold' };
    SFX.fanfare = function (r) { const out = RAW_FAN.apply(this, arguments); if (!on()) return out;
      const x = innerWidth / 2, y = innerHeight * 0.42, el = RCOL[r] || 'light', big = r !== 'RARE';
      P2FX.ring(x, y, el, { r: big ? 200 : 130, w: 4, fill: 1, dur: 0.8 }); P2FX.burst(x, y + 40, el, { n: big ? 28 : 14, t: 'core', dir: -Math.PI / 2, spread: 0.9, speed: 160, ay: -60, drag: 1.2, life: 1.4, s: 2.2, stagger: 0.4 });
      if (r === 'GENESIS' || r === 'SECRET' || r === 'ORIGIN') setTimeout(() => P2FX.ring(x, y, el, { r: 260, w: 3, dur: 1 }), 2300);
      return out; };
    // ---- battle start (boss), victory, defeat ----
    const RAW_BS = SFX.battleStart;
    SFX.battleStart = function (boss) { const out = RAW_BS.apply(this, arguments);
      if (on() && boss) setTimeout(() => { const f = document.querySelector('#tw-e'); if (!f) return; const r = f.getBoundingClientRect(); P2FX.edge('150,10,40', 0.45, 1.2); P2FX.spaceCrack(r.left + r.width / 2, r.top + r.height * 0.5, 'dark'); }, 450);
      return out; };
    const RAW_FIN = SFX.finish; SFX.finish = function () { const out = RAW_FIN.apply(this, arguments); if (on()) P2FX.edge('255,210,140', 0.35, 1.2); return out; };
    const RAW_DEF = SFX.defeat; SFX.defeat = function () { const out = RAW_DEF.apply(this, arguments); if (on()) P2FX.edge('40,10,60', 0.6, 1.6); return out; };
    // ---- screen changes: a short glow at the edges when a battle or a summon opens ----
    const RAW_SHOW = window.show;
    window.show = function (id) { const r = RAW_SHOW.apply(this, arguments); if (on() && (id === 's-battle' || id === 's-summon')) P2FX.edge('233,196,106', 0.22, 0.6); return r; };
    return true;
  }
  const boot = () => { if (!wrap()) setTimeout(boot, 200); };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot); else boot();
})();
