'use strict';
// ============================================================================
//  検証版 (beta) — connects the new effects to the tower battle without changing its rules.
//  Only the drawing and sounds are wrapped; every battle function still runs as before.
//   · normal attacks: the spirit's own recipe (beta/fx/recipes.js) replaces the generic
//     swing sound and slash mark; the element hit of the game still plays
//   · skills and Ultimates: the spirit's accent at each hit; a great magic circle and a
//     gathering of light before an Ultimate; two souls linked before a Bond Ultimate
//   · EGO CHAIN: rings at each link, chains that shatter on BREAK, the EGO BURST shockwave
//   · the tower: light weather inside the battle field, by floor
//  Switch: Options are not touched; the beta has its own switch (the 検証版 badge).
// ============================================================================
const BHOOK = (() => {
  let ON = true, CUR = null;
  try { ON = localStorage.getItem('eg_fx2') !== '0'; } catch (e) {}
  const set = v => { ON = !!v; try { localStorage.setItem('eg_fx2', ON ? '1' : '0'); } catch (e) {} if (!ON) P2FX.weather(null); };
  const ctr = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const posOf = u => { try { const e = elOf(u); return e ? center(e) : null; } catch (e) { return null; } };
  const inBattle = () => { const sb = document.getElementById('s-battle'); return !!(sb && sb.classList.contains('on') && typeof TW !== 'undefined' && TW.B && !TW.B.over); };
  // the game's 「演出を控えめに」 setting (body.calm): half the particles, no weather, no accents on skills
  const lite = () => document.body.classList.contains('calm');
  setInterval(() => { const q = lite() ? 0.5 : 1; if (P2FX.Q !== q) P2FX.quality(q); }, 1000);

  function wrap() {
    if (typeof play !== 'function' || typeof SFX === 'undefined' || typeof BFX === 'undefined') return false;
    P2FX.init(); P2FX.imgs();
    // ---- who is acting, and at whom ----
    const RAW_PLAY = window.play;
    window.play = async function (u, ev, awake) {
      // stage 2: an action that has a Director cue (beta/fx/cues.js) draws only the cue — no recipe on top of it
      if (typeof CUES !== 'undefined' && CUES.claim(u, ev)) { CUR = null; return RAW_PLAY.apply(this, arguments); }
      const use = ev && ev[0]; CUR = ON && use ? { u, use, ev, awake, t: [] } : null;
      if (CUR) { (ev || []).slice(1).forEach(e => { if (e && e.t === 'dmg' && e.u && e.u.side !== u.side) { const p = posOf(e.u); if (p) CUR.t.push(p); } });
        const s = posOf(u);
        if (s && use.a === 'bond' && use.p && ULT2.active()) { const rv = BT.kindOf(u.ch, use.p.ch) === 'rival'; setTimeout(() => { try { ULT2.bond(u, use.p, rv); } catch (e) {} }, 250); }
        else if (s && use.a === 'bond' && use.p) { const q = posOf(use.p); if (q) setTimeout(() => P2FX.resonance(s[0], s[1], q[0], q[1], P2FX.EL[u.attr] ? u.attr : 'soul', P2FX.EL[use.p.attr] ? use.p.attr : 'light'), 250); }
        if (s && use.sk && awake) P2FX.gather(s[0], s[1], RCP.profile(u).el, 0.6); }
      try { return await RAW_PLAY.apply(this, arguments); } finally { CUR = null; }
    };
    // ---- normal attack: windup + release at the caster ----
    const RAW_SWING = SFX.swing;
    SFX.swing = function (k, id) {
      if (CUR && CUR.use.a === 'atk') { const s = posOf(CUR.u), t = CUR.t[0] || (s && [s[0], s[1] - 200]); if (s) { RCP.pre(CUR.u, s, t); CUR.pre = 1; return; } }
      return RAW_SWING.apply(this, arguments);
    };
    // ---- normal attack: the slash mark becomes the spirit's own hit ----
    const RAW_SLASH = BFX.slash;
    BFX.slash = function (x, y, el, k) {
      const C = typeof TW !== 'undefined' && TW.fx;
      if (CUR && CUR.pre && C && C.mode === 'atk' && C.u === CUR.u) { RCP.hit(CUR.u, x, y, k || 0, false, posOf(CUR.u)); return; }
      return RAW_SLASH.apply(this, arguments);
    };
    // ---- attacking skills: the spirit's own weapon — its windup at the cast, its strike on each foe ----
    // in the game too since 2026.12.08 (approved); eg_sk2 = '0' turns only this off
    const skOn = () => { try { return localStorage.getItem('eg_sk2') !== '0'; } catch (e) { return true; } };
    const hurts = () => CUR && CUR.use.sk && CUR.use.a !== 'ult' && CUR.use.a !== 'bond' && CUR.t.length && typeof SPELLY !== 'undefined' && SPELLY.test(CUR.use.sk.k);
    const RAW_CHG = BFX.charge;
    BFX.charge = function (x, y) {
      const r = RAW_CHG.apply(this, arguments);
      if (ON && skOn() && hurts() && !CUR.skPre) { CUR.skPre = 1; CUR.hitSeen = new Set(); try { const s = posOf(CUR.u); if (s) RCP.soft(0.6, () => RCP.pre(CUR.u, s, CUR.t[0])); } catch (e) {} }
      return r;
    };
    // ---- skills / Ultimates: the spirit's accent at each hit; on attacking skills, its weapon's strike on each foe once ----
    const RAW_IMP = BFX.impact;
    BFX.impact = function (x, y, el, strong) {
      const r = RAW_IMP.apply(this, arguments);
      if (CUR && CUR.skPre && CUR.hitSeen) { const key = Math.round(x / 20) + ':' + Math.round(y / 20);
        if (!CUR.hitSeen.has(key)) { CUR.hitSeen.add(key); try { ULT2.skill(CUR.u, x, y, CUR.hitSeen.size === 1); } catch (e) {} return r; } }
      if (CUR && CUR.use.a !== 'atk' && CUR.use.a !== 'guard' && !lite()) { try { RCP.accent(RCP.profile(CUR.u), x, y, strong ? 0.8 : 0.5); } catch (e) {} }
      return r;
    };
    // ---- support skills: a blessing in the spirit's own style on each ally healed, shielded or strengthened ----
    // in the game too since 2026.12.08 (approved); eg_sup2 = '0' turns only this off
    const supOn = () => { try { return localStorage.getItem('eg_sup2') !== '0'; } catch (e) { return true; } };
    [['heal', 'heal'], ['barrier', 'shield'], ['buff', 'buff']].forEach(([fn, kind]) => { const RAW = BFX[fn]; if (!RAW) return;
      BFX[fn] = function (x, y) { const r = RAW.apply(this, arguments);
        if (ON && supOn() && CUR && CUR.use.sk && CUR.use.a !== 'ult' && CUR.use.a !== 'bond' && !hurts()) { CUR.supSeen = CUR.supSeen || new Set(); const key = Math.round(x / 20) + ':' + Math.round(y / 20);
          if (!CUR.supSeen.has(key)) { CUR.supSeen.add(key); try { ULT2.support(CUR.u, x, y, kind); } catch (e) {} } }
        return r; }; });
    // ---- Ultimate: a great magic circle under the foes and light gathering at the caster ----
    if (typeof SIGFX !== 'undefined') { const RAW_ULT = SIGFX.ult;
      SIGFX.ult = function (u, cx, two) {
        if (ON && cx && cx.row && typeof ULT2 !== 'undefined' && ULT2.active()) { try { return ULT2.run(u, cx, two); } catch (e) {} }   // the spirit's own finisher (beta first)
        try { if (ON && cx && cx.row) { const r = cx.row, p = RCP.profile(u); P2FX.bigCircle(r.left + r.width / 2, r.top + r.height * 0.72, p.el, { max: two ? 2.2 : 1.7, r: Math.min(innerWidth, 460) * (two ? 0.44 : 0.38) });
          if (cx.c) P2FX.gather(cx.c[0], cx.c[1], p.el, 0.5); SND2.play('charge', 0.3, { cut: 1 }); } } catch (e) {}
        return RAW_ULT.apply(this, arguments); }; }
    // ---- BREAK: a chain across the foe shatters ----
    const RAW_SHAT = BFX.shatter;
    BFX.shatter = function (x, y) {
      const r = RAW_SHAT.apply(this, arguments);
      if (ON && inBattle()) { try { const el = CUR ? RCP.profile(CUR.u).el : 'gold', h = P2FX.chain(x - 90, y - 40, x + 90, y + 30, el, { hold: 0.1 }); setTimeout(() => P2FX.breakChain(h, el), 90); SND2.play('glass', 0.4); SND2.play('chain', 0.35, { t: 0.03 }); } catch (e) {} }
      return r;
    };
    // ---- EGO CHAIN call-outs (chain_ui.js) → rings, chain stages, the EGO BURST shockwave ----
    new MutationObserver(ms => { if (!ON || !inBattle()) return; ms.forEach(m => m.addedNodes.forEach(n => {
      if (!n.classList || !n.classList.contains('ch-pop')) return;
      const foes = document.querySelector('#tw-e'), fr = foes && foes.getBoundingClientRect(), tp = (TW.target && posOf(TW.target)) || (fr && [fr.left + fr.width / 2, fr.top + fr.height * 0.55]);
      const el = TW.actor ? RCP.profile(TW.actor).el : 'gold';
      if (n.classList.contains('burst')) { if (fr) P2FX.egoBurst(fr.left + fr.width / 2, fr.top + fr.height * 0.55, 'gold', { title: false, soft: true }); SND2.play('boom', 0.45); }
      else if (n.classList.contains('brk')) { /* the BREAK shatter above draws it */ }
      else if (tp) { const m2 = /CHAIN (\d+)/.exec(n.textContent || ''), k = m2 ? Math.min(5, +m2[1]) : 1; P2FX.chainStage(tp[0], tp[1], k, el, { text: false }); SND2.play('lock', 0.35, { rate: 1 + k * 0.05 }); }
    })); }).observe(document.body, { childList: true });
    // ---- battle start: fetch the sounds and images this party and these foes use ----
    const RAW_START = window.startBattle;
    window.startBattle = function () { const r = RAW_START.apply(this, arguments);
      try { const us = [...TW.B.p, ...TW.B.e]; SND2.need(RCP.poolsFor(us)); RCP.imgsFor(us).forEach(k => P2FX.loadImg(k)); weather(); } catch (e) {}
      return r; };
    // ---- tower weather: light, inside the battle field only, and off when the battle ends ----
    // also off at once when 「演出を控えめに」 is switched on in the middle of a battle (it is only checked at the start otherwise)
    setInterval(() => { if (P2FX.weatherKind && (!ON || !inBattle() || lite())) P2FX.weather(null); }, 700);
    return true;
  }
  function kindOf(f) { const boss = typeof BT !== 'undefined' && BT.isBoss(f); if (f % 10 === 0) return 'storm'; if (boss) return 'ash';
    return ['motes', 'fog', 'embers', 'snow', 'rain', 'feathers'][Math.floor((f - 1) / 5) % 6]; }
  function weather() { if (!ON || lite()) return; setTimeout(() => { const f = document.querySelector('#s-battle .tw-field'); if (!f || !inBattle()) return;
    const r = f.getBoundingClientRect(), top = document.querySelector('#tw-acts'), bot = top ? Math.min(r.bottom, top.getBoundingClientRect().top) : r.bottom;
    P2FX.weather(kindOf(TW.floor), { left: r.left, top: r.top, right: r.right, bottom: bot, width: r.width, height: bot - r.top }); }, 600); }
  // start once the game's scripts are all in place
  function boot() { RCP.load(); SND2.pools(); if (!wrap()) setTimeout(boot, 200); }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot); else boot();
  return { get on() { return ON; }, set, kindOf, weather };
})();
