'use strict';
// ============================================================================
//  EGO GENESIS β — Tower floors 31+: new patterns instead of bigger numbers (balance proposal B, .58)
//   31–49: some foes carry an ELEMENTAL WARD. Only the attribute that beats the bearer breaks it at once;
//          other hits are cut to 45% and wear one layer each (4 layers), so no team is ever locked out.
//          Warded foes get -8% HP to make up for it.
//   41–49: AMBUSH. On the first turn the foes strike first, with plain attacks only (announced by a banner).
//          Every foe gets -5% HP on these floors.
//   Floor 50 (the gatekeeper) and floors 1–30 are untouched. The rules live in BT (ward) + this file.
//   Switch: localStorage eg_tw31 ('0' = off). Beta only.
// ============================================================================
const TWB = (() => {
  const on = () => store.get('eg_tw31', 1) !== 0;
  const set = v => store.set('eg_tw31', v ? 1 : 0);
  const WARD = 4;
  const weakOf = a => Object.keys(BT.BEATS).find(k => BT.BEATS[k] === a);
  const wardFloor = f => f >= 31 && f <= 49, ambushFloor = f => f >= 41 && f <= 49;

  // ---- foes: decorate the normal line-up
  const base = BT.foesOf;
  BT.foesOf = (f, chars) => {
    const out = base(f, chars); if (!on() || !wardFloor(f) || (typeof APEX !== 'undefined' && APEX.isMaster(f))) return out;
    // 31–35: one ward, 36+: two. Toughest foes first (the boss if there is one), so it is always visible and meaningful.
    const n = f >= 36 ? 2 : 1;
    out.slice().sort((a, b) => b.max - a.max).slice(0, n).forEach(u => { u.ward = WARD; u.wardMax = WARD; u.max = u.hp = Math.round(u.max * 0.92); });
    if (ambushFloor(f)) out.forEach(u => { u.max = Math.round(u.max * 0.95); u.hp = u.max; });
    return out;
  };

  // ---- ambush: the first player phase of a 41–49 battle becomes a foe phase (plain attacks)
  const rawPP = window.playerPhase;
  window.playerPhase = playerPhase = async function () {
    const B = TW.B;
    if (on() && B && !B.over && !B.ambushed && B.turn === 1 && ambushFloor(TW.floor) && !(typeof APEX !== 'undefined' && APEX.isMaster(TW.floor))) {
      B.ambushed = 1; const J = lang === 'ja';
      banner('warn', J ? '先制攻撃' : 'AMBUSH', J ? '敵が先に動く！　最初の一撃は通常攻撃のみ' : 'The foes move first! Plain attacks only');
      SFX.warn ? SFX.warn() : SFX.cutin(true); FX.shake(8); BFX.vignette('160,0,30', 0.7, 1.4);
      B.e.forEach(u => { if (!u.dead) u.intent = { a: 'atk', target: null }; });
      // gauges start at 0, so BT.resolve keeps these plain attacks (no ultimate on the ambush)
      paint(); await bw(1300); if (TW.B !== B) return;
      B.turn = 0; // foePhase ends with B.turn++ → the player's first turn is still turn 1
      return foePhase();
    }
    return rawPP.apply(this, arguments);
  };

  // ---- show ward breaks (the core emits {t:'ward'}; the main game never does)
  const rawEv = window.events;
  window.events = events = async function (list, fast) {
    if (!list || !list.some(e => e && e.t === 'ward')) return rawEv.apply(this, arguments);
    let big = false, chunk = [];
    for (const e of list) {
      if (e.t !== 'ward') { chunk.push(e); continue; }
      if (chunk.length) { big = (await rawEv(chunk, fast)) || big; chunk = []; }
      const el = elOf(e.u); if (!el) continue; const [x, y] = center(el), J = lang === 'ja';
      num(e.u, e.weak ? (J ? '盾破壊！' : 'WARD BROKEN!') : (J ? '盾消滅' : 'WARD FADED'), 'crit brk');
      if (typeof BFX !== 'undefined') BFX.shatter(x, y); FX.flash(e.weak ? 0.35 : 0.2, '150,210,255'); FX.shake(e.weak ? 12 : 6);
      SFX.brk && SFX.brk(); log(`${unitName(e.u)} ${J ? 'の盾が砕けた' : '— ward broken'}`); paint(); big = true; await bw(fast ? 220 : 380);
    }
    if (chunk.length) big = (await rawEv(chunk, fast)) || big;
    return big;
  };

  // ---- ward badge on the unit card (weakness icon + remaining layers)
  const rawPaint = window.paint;
  window.paint = paint = function () {
    const r = rawPaint.apply(this, arguments);
    if (TW.B) TW.B.e.forEach(u => { const el = elOf(u); if (!el) return; let b = el.querySelector('.tw-ward');
      if (!(u.ward > 0) || u.dead) { if (b) b.remove(); el.classList.remove('warded'); return; }
      if (!b) { b = document.createElement('span'); b.className = 'tw-ward'; el.appendChild(b); }
      el.classList.add('warded');
      b.innerHTML = `${aIco(weakOf(u.attr))}<i>${'◆'.repeat(u.ward)}${'◇'.repeat(Math.max(0, (u.wardMax || WARD) - u.ward))}</i>`;
      const wl = BT.ATTR_L[weakOf(u.attr)] || ['', ''];
      b.title = lang === 'ja' ? `属性の盾：${wl[0]}属性の攻撃で一撃で割れる` : `Elemental ward: one ${wl[1]} hit breaks it`; });
    return r;
  };

  // ---- first sight of a ward on a floor: one line in the battle log explaining it
  const rawSB = window.startBattle;
  window.startBattle = startBattle = function () {
    const r = rawSB.apply(this, arguments);
    const w = TW.B && TW.B.e.find(u => u.ward > 0);
    if (w) { const wl = BT.ATTR_L[weakOf(w.attr)] || ['', ''], J = lang === 'ja';
      setTimeout(() => { if (TW.B && TW.B.e.includes(w)) log(J ? `属性の盾：盾の印と同じ属性（${wl[0]}など）で攻撃すると一撃で割れます。それ以外の攻撃は半分以下になり、4回当てると消えます。`
        : `Elemental ward: hit it with the attribute on its badge to break it at once. Other hits deal under half and wear it off in 4.`); }, 900); }
    return r;
  };

  return { on, set, weakOf, wardFloor, ambushFloor, WARD };
})();
