'use strict';
// ============================================================================
//  EGO GENESIS — EGO CHAIN「鎖砕き」: the hand-command layer of the Trial Tower battle.
//  Sits on top of the battle engine (BT) without changing it. Tried first as /proto/chain/ (v4).
//
//  1. SEALS   Every foe is bound by a chain of element links (2, bosses 3), drawn from your
//             own party's elements, shown on its card. Hit it with the element of its NEXT link
//             → the link shatters. All links shattered → BREAK (the foe loses its next action and
//             takes ×1.6 damage — the engine's own break), then a fresh chain.
//  2. CHAIN   Shatters in a row within one turn grow: ×1.3 → ×1.6 → ×2. A non-shattering attack
//             or a guard ends the run; support skills (buffs, debuffs, healing, control) don't.
//  3. EGO     Each shatter fills the EGO gauge by 1 (a BREAK by 1 more). From 3 the player may fire an
//             EGO BURST whenever they like (it takes no action; up to two can be stored) —
//             SP +2, every foe's break gauge +35 (bosses 45%), every ally +20 Ultimate.
//             Fired while a foe is readying its Ultimate (⚠), it also INTERRUPTS: that foe loses half its
//             Ultimate gauge and its break gauge jumps. (.60; before that the BURST fired by itself.)
//  4. BOSS CHAINS  From floor 15 a tower boss's chain has a nature of its own: on 15/25/35/45 it SHIFTS
//             (the next link changes every turn), on 20/30/40 it is THICK (4 links). Breaking either gives +1 EGO.
//  Only when you command by hand. On Auto the spirits fight exactly as before.
//  Both sides have ×1.6 HP so a battle lasts long enough to plan (Auto win rates unchanged in
//  simulation; manual beats Auto by about +15 / +25 / +20 points on floors 15 / 20 / 25).
// ============================================================================
const CHAIN = (() => {
  const RAW = BT.act, RAW_BATTLE = BT.battle;
  const CFG = { mul: [1.3, 1.6, 2], hpx: 1.6, len: { normal: 2, boss: 3 }, grow: 0, maxLen: 4, ego: 3, store: 2, autoBurst: false, burst: { sp: 2, brk: 35, ug: 20, cut: 45 } };
  const SUPPORT = new Set(['weak', 'mark', 'markAll', 'curse', 'erode', 'stun', 'stunAll', 'sleep', 'slow', 'silence', 'blind', 'freeze', 'charm', 'dispel',
    'buffAll', 'buff1', 'critUp', 'rage', 'ugUp', 'spUp', 'recharge', 'foresee', 'flash', 'dream', 'poison', 'guardUp', 'judge', 'heal', 'healAll', 'regenAll',
    'revive', 'cleanseAll', 'ward', 'ward1', 'ark', 'halve', 'reflect', 'evade', 'taunt', 'vanish', 'bulwark', 'full']);
  const isSupport = (u, which) => typeof which === 'number' && u.sk[which] && SUPPORT.has(u.sk[which].k);
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  function seal(f, els, n) { f.chain = Array.from({ length: n }, () => rnd(els)); f.ci = 0; f.chainN = n; }
  BT.battle = function (team, foes) {
    [...team, ...foes].forEach(u => { u.max = Math.round(u.max * CFG.hpx); u.hp = u.max; });
    const B = RAW_BATTLE.apply(this, arguments), els = team.map(u => u.attr);
    foes.forEach(f => seal(f, els, f.chainKind === 'thick' ? CFG.maxLen : f.tag === 'boss' ? CFG.len.boss : CFG.len.normal));
    B.cs = { run: 0, ego: 0, shatter: 0, breaks: 0, bursts: 0 }; return B;
  };
  const baseFoes = BT.foesOf;
  BT.foesOf = function (f) { const l = baseFoes.apply(this, arguments); if (f >= 15 && f < 50 && f % 5 === 0) l.forEach(u => { if (u.tag === 'boss') u.chainKind = f % 10 ? 'shift' : 'thick'; }); return l; };
  const next = f => f && f.chain && !f.dead ? f.chain[f.ci] : null;
  const matches = (u, f) => !!(u && f && f.side === 'e' && !f.dead && next(f) === u.attr);
  const begin = B => { if (!B || !B.cs) return; B.cs.run = 0;
    if (B.turn > 1) B.e.forEach(f => { if (f.chainKind !== 'shift' || f.dead || !f.chain) return;   // to another of the living party's elements, if there is one
      const l = [...new Set(B.p.filter(m => !m.dead).map(m => m.attr))].filter(x => x !== f.chain[f.ci]); if (l.length) f.chain[f.ci] = rnd(l); }); };
  // a player action by hand: returns what happened, for the screen
  function act(B, u, which, target, pow0 = 1) {
    const s = B.cs, tg = target && target.side === 'e' && !target.dead ? target : null;
    const hit = !!tg && which !== 'guard' && !isSupport(u, which) && matches(u, tg);
    if (hit) { s.run++; s.best = Math.max(s.best || 0, s.run); } else if (!isSupport(u, which)) s.run = 0;
    const mul = hit ? CFG.mul[Math.min(CFG.mul.length - 1, s.run - 1)] : 1;
    const ev = RAW(B, u, which, target, pow0 * mul);
    const r = { ev, hit, run: s.run, mul, tg, broke: false, burst: false };
    if (hit) { tg.ci++; s.shatter++; s.ego++;
      if (tg.ci >= tg.chain.length) { r.broke = true; s.breaks++; s.ego += tg.chainKind ? 2 : 1;
        if (!tg.dead) { if (!tg.broken) { tg.brk = 100; tg.broken = 2; tg.stun = Math.max(tg.stun, 1); tg.taunt = 0; }
          seal(tg, B.p.filter(m => !m.dead).map(m => m.attr), Math.min(CFG.maxLen, tg.chainN + CFG.grow)); } }
      s.ego = Math.min(CFG.ego * CFG.store, s.ego); r.ready = s.ego >= CFG.ego;
      if (r.ready && CFG.autoBurst) { burst(B); r.burst = true; } }   // only the old prototype page fires it by itself
    return r;
  }
  // the foes whose Ultimate is telegraphed right now (the super boss's Judgement yields only to BREAK)
  const charging = B => BT.alive(B.e).filter(f => !f.nem && !f.stun && !f.broken && f.intent && (f.intent.a === 'ult' || f.intent.a === 'ult2'));
  const ready = B => !!(B && B.cs && !B.over && B.cs.ego >= CFG.ego);
  // EGO BURST, fired by the player; returns the foes whose big move it interrupted
  function burst(B) {
    if (!ready(B)) return null;
    const s = B.cs, cut = charging(B); s.ego -= CFG.ego; s.bursts++; s.cuts = (s.cuts || 0) + cut.length;
    B.sp.p = Math.min(BT.SP_MAX, B.sp.p + CFG.burst.sp);
    BT.alive(B.e).forEach(f => { if (f.broken) return; const c = cut.includes(f);
      f.brk = Math.min(100, f.brk + CFG.burst.brk * (f.tag === 'boss' ? 0.45 : 1) + (c ? CFG.burst.cut * (f.tag === 'boss' ? 0.6 : 1) : 0));
      if (c) { f.ug = Math.min(f.ug / 2, 99); f.intent = { a: 'atk', target: null }; }
      if (f.brk >= 100) { f.broken = 2; f.stun = Math.max(f.stun, 1); f.taunt = 0; } });
    BT.alive(B.p).forEach(m => { m.ug = Math.min(m.ugMax || 100, m.ug + CFG.burst.ug); });
    return cut;
  }
  // the single best "who hits whom next" among the spirits still to act (for the ★ hint)
  function suggest(B, waiting) {
    let best = null, bs = -1;
    for (const u of waiting) for (const f of BT.alive(B.e)) { if (!matches(u, f)) continue;
      const left = f.chain.length - f.ci, sc = (left === 1 ? 10 : 0) + (f.tag === 'boss' ? 2 : 0) + (f.intentBig ? 3 : 0) + (1 - f.hp / f.max);
      if (sc > bs) { bs = sc; best = { u, f }; } }
    return best;
  }
  return { CFG, act, burst, ready, charging, begin, matches, next, isSupport, suggest, seal };
})();
if (typeof window !== 'undefined') window.CHAIN = CHAIN;
