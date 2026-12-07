'use strict';
// ============================================================================
//  EGO GENESIS — EGO CHAIN「鎖砕き」 試作 第4版 (PROTOTYPE v4)
//  The game itself does not load this file. It sits on top of the existing
//  engine (BT) and changes nothing in it.
//
//  1. SEALS   Every foe is bound by a chain of element links (2, bosses 3),
//             drawn from your own party's elements, shown on its card.
//             Hit it with the element of its NEXT link → the link shatters.
//             All links shattered → BREAK (the foe loses its next action and
//             takes ×1.6 damage — the engine's own break), then a longer chain.
//  2. CHAIN   Shatters in a row within one turn grow: ×1.3 → ×1.6 → ×2.
//             A non-shattering attack or a guard ends the run; support skills
//             (buffs, debuffs, healing, control) don't end it.
//  3. EGO     Each shatter fills the EGO gauge by 1 (a BREAK by 1 more). At 3:
//             EGO BURST — SP +2, every foe's break gauge +35, every ally +20 Ultimate.
//  Only when you command by hand. On Auto the spirits fight as in the real game.
//  Prototype only: both sides have ×1.9 HP so a battle lasts 5-6 rounds — long enough to plan.
//  Tuned by simulation (see README.md): manual beats today's game by ~+15 / +26 / +22
//  win-rate points on floors 15 / 20 / 25 (sim3, N=600).
// ============================================================================
const CHAIN = (() => {
  const RAW = BT.act, RAW_BATTLE = BT.battle;
  const CFG = { mul: [1.3, 1.6, 2], hpx: 1.9, len: { normal: 2, boss: 3 }, grow: 0, maxLen: 4, ego: 3, burst: { sp: 2, brk: 35, ug: 20 } };
  const SUPPORT = new Set(['weak', 'mark', 'markAll', 'curse', 'erode', 'stun', 'stunAll', 'sleep', 'slow', 'silence', 'blind', 'freeze', 'charm', 'dispel',
    'buffAll', 'buff1', 'critUp', 'rage', 'ugUp', 'spUp', 'recharge', 'foresee', 'flash', 'dream', 'poison', 'guardUp', 'judge', 'heal', 'healAll', 'regenAll',
    'revive', 'cleanseAll', 'ward', 'ward1', 'ark', 'halve', 'reflect', 'evade', 'taunt', 'vanish', 'bulwark', 'full']);
  const isSupport = (u, which) => typeof which === 'number' && u.sk[which] && SUPPORT.has(u.sk[which].k);
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  function seal(f, els, n) { f.chain = Array.from({ length: n }, () => rnd(els)); f.ci = 0; f.chainN = n; }
  BT.battle = function (team, foes) {
    [...team, ...foes].forEach(u => { u.max = Math.round(u.max * CFG.hpx); u.hp = u.max; });
    const B = RAW_BATTLE.apply(this, arguments), els = team.map(u => u.attr);
    foes.forEach(f => seal(f, els, f.tag === 'boss' ? CFG.len.boss : CFG.len.normal));
    B.cs = { run: 0, ego: 0, shatter: 0, breaks: 0, bursts: 0 }; return B;
  };
  const next = f => f && f.chain && !f.dead ? f.chain[f.ci] : null;
  const matches = (u, f) => !!(u && f && f.side === 'e' && !f.dead && next(f) === u.attr);
  const begin = B => { if (B && B.cs) B.cs.run = 0; };
  // a player action by hand: returns what happened, for the screen
  function act(B, u, which, target, pow0 = 1) {
    const s = B.cs, tg = target && target.side === 'e' && !target.dead ? target : null;
    const hit = !!tg && which !== 'guard' && !isSupport(u, which) && matches(u, tg);
    if (hit) { s.run++; s.best = Math.max(s.best || 0, s.run); } else if (!isSupport(u, which)) s.run = 0;
    const mul = hit ? CFG.mul[Math.min(CFG.mul.length - 1, s.run - 1)] : 1;
    const ev = RAW(B, u, which, target, pow0 * mul);
    const r = { ev, hit, run: s.run, mul, tg, broke: false, burst: false };
    if (hit) { tg.ci++; s.shatter++; s.ego++;
      if (tg.ci >= tg.chain.length) { r.broke = true; s.breaks++; s.ego++;
        if (!tg.dead) { if (!tg.broken) { tg.brk = 100; tg.broken = 2; tg.stun = Math.max(tg.stun, 1); tg.taunt = 0; }
          seal(tg, B.p.filter(m => !m.dead).map(m => m.attr), Math.min(CFG.maxLen, tg.chainN + CFG.grow)); } }
      if (s.ego >= CFG.ego) { s.ego = 0; s.bursts++; r.burst = true;
        B.sp.p = Math.min(BT.SP_MAX, B.sp.p + CFG.burst.sp);
        BT.alive(B.e).forEach(f => { if (f.broken) return; f.brk = Math.min(100, f.brk + CFG.burst.brk * (f.tag === 'boss' ? 0.45 : 1)); if (f.brk >= 100) { f.broken = 2; f.stun = Math.max(f.stun, 1); f.taunt = 0; } });
        BT.alive(B.p).forEach(m => { m.ug = Math.min(m.ugMax || 100, m.ug + CFG.burst.ug); }); } }
    return r;
  }
  // the single best "who hits whom next" among the spirits still to act (for the ★ hint)
  function suggest(B, waiting) {
    let best = null, bs = -1;
    for (const u of waiting) for (const f of BT.alive(B.e)) { if (!matches(u, f)) continue;
      const left = f.chain.length - f.ci, sc = (left === 1 ? 10 : 0) + (f.tag === 'boss' ? 2 : 0) + (f.intentBig ? 3 : 0) + (1 - f.hp / f.max);
      if (sc > bs) { bs = sc; best = { u, f }; } }
    return best;
  }
  return { CFG, act, begin, matches, next, isSupport, suggest, seal };
})();
if (typeof window !== 'undefined') window.CHAIN = CHAIN;
