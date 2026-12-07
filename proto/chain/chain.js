'use strict';
// ============================================================================
//  EGO GENESIS — 魂律チェイン（試作 / PROTOTYPE）
//  The game itself does not load this file. It sits on top of the existing
//  engine (BT) and changes nothing in it: it only decides a damage multiplier
//  (BT.act's `pow`) from the order in which the player's spirits act.
//
//  Rules (data in CHAIN_RULES below — add a rule, the whole roster follows):
//   - Each player phase, the spirits act in the order the player taps them.
//   - If an action "links" with the one before it, CHAIN goes up by 1 (max 3);
//     otherwise it starts again from 0.
//   - CHAIN multiplies the action's power: ×1.0 / ×1.3 / ×1.6 / ×2.0, and adds BREAK.
//     CHAIN 3 = EGO BURST: +1 SP and +30 Ultimate gauge for the spirit that reached it.
//     Power also fills the existing BREAK gauge faster, so chains break foes.
//   - CHAIN only works when the player commands (manual). Auto plays as before,
//     so planning the order is what makes manual play stronger than Auto.
// ============================================================================
const CHAIN = (() => {
  const RAW = BT.act; // the engine's own act, captured before any page wraps it
  const MUL = [1, 1.3, 1.6, 2], BRK = [0, 30, 60, 100], MAX = 3, BURST = { on: true, sp: 1, ug: 30 }; // power and extra BREAK per chain level
  // actions that prepare the next hit (debuffs, buffs, control) — support spirits become chain starters
  const SETUP = new Set(['weak', 'mark', 'markAll', 'curse', 'erode', 'stun', 'stunAll', 'sleep', 'slow', 'silence', 'blind', 'freeze', 'charm', 'dispel',
    'buffAll', 'buff1', 'critUp', 'rage', 'ugUp', 'spUp', 'recharge', 'foresee', 'flash', 'dream', 'poison', 'guardUp', 'judge']);
  const AXES = ['pa', 'se', 'em', 'lo', 'im', 'di', 'fr', 'ha', 'am', 'in', 'cu', 'de'];
  const AXIS_L = { pa: ['情熱', 'Passion'], se: ['静寂', 'Serenity'], em: ['共感', 'Empathy'], lo: ['論理', 'Logic'], im: ['想像', 'Imagination'], di: ['規律', 'Discipline'],
    fr: ['自由', 'Freedom'], ha: ['調和', 'Harmony'], am: ['野心', 'Ambition'], in: ['内省', 'Introspection'], cu: ['探究', 'Curiosity'], de: ['献身', 'Devotion'] };
  // a spirit's two strongest personality axes (its "soul colour")
  const topAxes = ch => { const p = ch.profile || {}; return AXES.slice().sort((a, b) => (p[b] || 0) - (p[a] || 0)).slice(0, 2); };
  // element flow: the previous element feeds the next one (order matters — reversed, nothing happens)
  //   fire → wind → water → earth → fire, and light ⇄ dark
  const FLOW = { fire: 'wind', wind: 'water', water: 'earth', earth: 'fire', light: 'dark', dark: 'light' };
  const reacts = (a, b) => FLOW[a] === b;
  const isSetup = (u, which) => typeof which === 'number' && u.sk[which] && SETUP.has(u.sk[which].k);
  const bonded = (B, a, b) => (B.pairs || []).some(([x, y]) => (x === a && y === b) || (x === b && y === a));

  // The rules, in priority order. `test(prev, cur)` gets {u, which}; the first match names the link.
  const CHAIN_RULES = [
    { id: 'bond', label: ['絆', 'Bond'], test: (B, p, c) => bonded(B, p.u, c.u) },
    { id: 'setup', label: ['布石', 'Setup'], test: (B, p, c) => isSetup(p.u, p.which) },
    { id: 'react', label: ['属性連鎖', 'Element'], test: (B, p, c) => reacts(p.u.attr, c.u.attr) },
    { id: 'soul', label: ['魂の共鳴', 'Soul'], test: (B, p, c) => { const a = topAxes(p.u.ch), b = topAxes(c.u.ch); return a.some(x => b.includes(x)); } },
  ];
  function link(B, prev, cur) { if (!prev || prev.u.dead) return null; for (const r of CHAIN_RULES) if (r.test(B, prev, cur)) return r; return null; }

  // per-phase state lives on the battle object
  const st = B => B.chainP || (B.chainP = { lv: 0, prev: null, best: 0, links: 0 });
  function begin(B) { const s = st(B); s.lv = 0; s.prev = null; }
  // call instead of BT.act for a player action: returns { rule, lv, mul, ev }
  function act(B, u, which, target, pow0 = 1) {
    const s = st(B), cur = { u, which }, r = link(B, s.prev, cur);
    s.lv = r ? Math.min(MAX, s.lv + 1) : 0; if (r) s.links++; s.best = Math.max(s.best, s.lv);
    const mul = MUL[s.lv], ev = RAW(B, u, which, target, mul * pow0); s.prev = cur;
    // a chained hit also shakes the target's will: extra BREAK (bosses resist), same break rules as the engine
    let broke = false; const tg = target && !target.dead && target.side !== u.side ? target : null, g = BRK[s.lv] * (tg && tg.tag === 'boss' ? 0.45 : 1);
    if (tg && g && !tg.broken) { tg.brk = Math.min(100, tg.brk + g); if (tg.brk >= 100) { tg.broken = 2; tg.stun = Math.max(tg.stun, 1); tg.taunt = 0; broke = true; } }
    // EGO BURST: reaching CHAIN 3 gives the party momentum — 1 SP back and a push on the actor's Ultimate gauge
    let burst = false; if (s.lv === MAX && BURST.on) { B.sp.p = Math.min(BT.SP_MAX, B.sp.p + BURST.sp); u.ug = Math.min(u.ugMax || 100, u.ug + BURST.ug); burst = true; }
    return { rule: r, lv: s.lv, mul, ev, broke, tg, burst };
  }
  // how many links an order would make, given each spirit's planned action (used by the "planner" and by the hint UI)
  function score(B, seq) { let lv = 0, sum = 0, prev = null; for (const c of seq) { const r = link(B, prev, c); lv = r ? Math.min(MAX, lv + 1) : 0; sum += MUL[lv]; prev = c; } return sum; }
  function bestOrder(B, plans) { // plans: [{u, which, target}] — try every order (3! = 6)
    const perm = a => a.length <= 1 ? [a] : a.flatMap((x, i) => perm(a.slice(0, i).concat(a.slice(i + 1))).map(r => [x, ...r]));
    let best = plans, bs = -1; for (const o of perm(plans)) { const s = score(B, o); if (s > bs) { bs = s; best = o; } } return best;
  }
  // a fuller plan: each spirit may also swap to one of its ready "setup" skills if that makes a longer chain
  function bestPlan(B, units, sp) {
    const opts = units.map(u => { const d = BT.think(B, u, true), o = [{ u, which: d.a, target: d.target }];
      u.sk.forEach((s, i) => { if (!s.p && s.cd <= 0 && SETUP.has(s.k) && BT.costOf(s) <= sp && i !== d.a) o.push({ u, which: i, target: d.target, swap: true }); }); return o; });
    let best = null, bs = -1; const go = (i, acc) => { if (i === opts.length) { const o = bestOrder(B, acc), v = score(B, o) - acc.filter(x => x.swap).length * 0.25; if (v > bs) { bs = v; best = o; } return; } for (const c of opts[i]) go(i + 1, acc.concat(c)); };
    go(0, []); return best || [];
  }
  return { MUL, BRK, BURST, MAX, bestPlan, CHAIN_RULES, SETUP, AXIS_L, topAxes, link, begin, act, score, bestOrder, st };
})();
if (typeof window !== 'undefined') window.CHAIN = CHAIN;
