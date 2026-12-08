'use strict';
// ============================================================================
//  New battle screen — a switchable skin over the tower battle (Options, or the switch on
//  the tower's preparation screen). Kept on this phone in localStorage 'eg_nb'; on by default since 2026.12.08.41 (everyone is moved to it once).
//
//  It changes only how the battle looks and how its buttons are laid out:
//   · the field fills the screen: the tower hall behind, foes standing as illustrations
//     without card frames, the party as three busts (css/newbattle.css)
//   · four big commands — Guard / Skills / Attack / Ultimate; skills and Ultimates open a
//     drawer. The drawer holds the game's own buttons, moved there, so each tap still goes
//     through playerAct (chant quizzes, SP, cooldowns, EGO CHAIN previews are untouched)
//   · the sounds chosen for the big chain moments (links, EGO BURST, a boss's arrival)
//  The rules, rewards, quizzes and saves are the same as with the switch off.
// ============================================================================
const NB = (() => {
  const J = () => lang === 'ja';
  try { if (!localStorage.getItem('eg_nb_v2')) { localStorage.setItem('eg_nb', '1'); localStorage.setItem('eg_nb_v2', '1'); } } catch (e) {}
  let on = (() => { try { return localStorage.getItem('eg_nb') !== '0'; } catch (e) { return false; } })();
  const apply = () => { document.body.classList.toggle('nb', on); mark(); };
  function set(v) { on = !!v; try { localStorage.setItem('eg_nb', on ? '1' : '0'); } catch (e) {} apply();
    // switching during a battle: lay out the current turn's commands again
    try { if (TW.B && !TW.B.over && TW.actor && TW.actor.side === 'p' && !TW.busy) renderActs(TW.actor); } catch (e) {} }
  // #s-battle.nbf marks "a battle field is on screen and the new look is on"
  function mark() {
    const sb = document.getElementById('s-battle'); if (!sb) return;
    const f = sb.querySelector('.tw-field'), act = on && !!f;
    sb.classList.toggle('nbf', act);
    if (act && !f.querySelector('.nb-bg')) { const bg = document.createElement('div'); bg.className = 'nb-bg' + (TW.floor && BT.isBoss(TW.floor) ? ' boss' : '');
      bg.innerHTML = '<i class="img"></i><i class="fog"></i><i class="shade"></i>'; f.prepend(bg); }
  }

  // ---------- commands: Guard / Skills / Attack / Ultimate ----------
  function layout() {
    const box = document.getElementById('tw-acts'); if (!on || !box || !box.querySelector('.tw-btn.atk')) return;
    const u = TW.actor; if (!u) return;
    const q = s => box.querySelector(s), all = s => [...box.querySelectorAll(s)];
    const who = q('.tw-who'), sp = q('.tw-sp'), atk = q('.tw-btn.atk'), grd = q('.tw-btn.grd'), traits = q('.tw-traits');
    const skills = all('.tw-btn.sk:not(.ph)'), ults = all('.tw-btn.ult, .tw-btn.ougi');
    const top = document.createElement('div'); top.className = 'nb-top'; if (who) top.appendChild(who); if (sp) top.appendChild(sp);
    const cmd = document.createElement('div'); cmd.className = 'nb-cmd';
    const drS = document.createElement('div'); drS.className = 'nb-dr sk'; skills.forEach(b => drS.appendChild(b)); if (traits) drS.appendChild(traits);
    const drU = document.createElement('div'); drU.className = 'nb-dr ul';
    const tg = (cls, label, sub) => { const b = document.createElement('button'); b.className = 'nb-tg ' + cls; b.innerHTML = `<b>${esc(label)}</b>${sub ? `<small>${sub}</small>` : ''}`; return b; };
    // skills: how many can be used right now
    const usable = skills.filter(b => !b.disabled).length;
    const tS = tg('sk', J() ? '技' : 'SKILLS', skills.length ? (J() ? `使える ${usable}/${skills.length}` : `${usable}/${skills.length} ready`) : '');
    if (!skills.length) tS.disabled = true;
    // Ultimate: one choice → the button itself; several → a drawer; none → the gauge
    let tU;
    if (ults.length === 1) tU = ults[0];
    else if (ults.length > 1) { tU = tg('ul ready', J() ? '奥義' : 'ULT', J() ? `${ults.length}つから選ぶ` : `pick 1 of ${ults.length}`); ults.forEach(b => drU.appendChild(b)); }
    else { const pc = Math.floor(Math.min(100, u.ug)); tU = tg('ul', J() ? '奥義' : 'ULT', `${pc}%`);
      tU.insertAdjacentHTML('beforeend', `<span class="nb-ugb"><i style="width:${pc}%"></i></span>`); tU.disabled = true; }
    [grd, tS, atk, tU].forEach(b => b && cmd.appendChild(b));
    box.innerHTML = ''; box.append(top, drS, drU, cmd);
    const open = (dr, btn) => { const was = dr.classList.contains('on'); close(); if (!was) { dr.classList.add('on'); btn.classList.add('open'); } };
    tS.onclick = e => { e.stopPropagation(); if (TW.busy || TW.auto) return; SFX.tap(); open(drS, tS); };
    if (tU.classList.contains('nb-tg') && ults.length > 1) tU.onclick = e => { e.stopPropagation(); if (TW.busy || TW.auto) return; SFX.tap(); open(drU, tU); };
  }
  function close() { document.querySelectorAll('#tw-acts .nb-dr.on').forEach(d => d.classList.remove('on')); document.querySelectorAll('#tw-acts .nb-tg.open').forEach(b => b.classList.remove('open')); }
  // a tap anywhere outside an open drawer closes it (a tap on a foe still aims at it)
  document.addEventListener('click', e => { if (!e.target.closest || e.target.closest('.nb-dr') || e.target.closest('.nb-tg')) return; close(); }, true);

  // ---------- hooks into the battle ----------
  const RAW_RENDER = window.renderActs;
  window.renderActs = function () { const v = RAW_RENDER.apply(this, arguments); try { mark(); layout(); } catch (e) {} return v; };
  const RAW_START = window.startBattle;
  window.startBattle = function () { const v = RAW_START.apply(this, arguments); try { mark(); } catch (e) {} return v; };
  const RAW_PREP = window.renderPrep;
  window.renderPrep = function () { const v = RAW_PREP.apply(this, arguments); try { mark(); prepSwitch(); } catch (e) {} return v; };
  // a boss's arrival: the chosen sound when the new screen is on and its clips have loaded
  if (typeof SFX !== 'undefined' && SFX.battleStart) { const RAW_BS = SFX.battleStart;
    SFX.battleStart = function (boss) { if (on && boss && SFX.nbCue && SFX.nbCue('boss')) return; return RAW_BS.apply(this, arguments); }; }

  // a switch on the tower's preparation screen
  function prepSwitch() {
    const tw = document.getElementById('tw'); if (!tw || tw.querySelector('.tw-field') || document.getElementById('nb-sw')) return;
    const go = document.getElementById('tw-go'); if (!go) return;
    const b = document.createElement('button'); b.id = 'nb-sw'; b.className = 'tw-howbtn nb-sw';
    const paintSw = () => { b.innerHTML = `${J() ? '新しい戦闘画面' : 'New battle screen'}：<b>${on ? 'ON' : 'OFF'}</b>`; b.classList.toggle('on', on); };
    paintSw(); b.onclick = () => { SFX.tap(); set(!on); paintSw(); };
    go.insertAdjacentElement('afterend', b);
  }

  apply();
  return { on: () => on, set, mark };
})();
