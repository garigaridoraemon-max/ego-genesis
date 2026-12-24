'use strict';
// ============================================================================
//  EGO CHAIN「鎖砕き」 — battle screen hooks (see js/chain.js).
//  - On each foe's card: its chain of element links. The next link glows.
//  - Left of the middle bar: the EGO gauge (3) and this turn's CHAIN.
//  - One ★ hint: the best "who hits whom" right now. Other matches glow softly.
//  - Tap one of your spirits (whose turn hasn't come yet) to make it act next.
//  - Auto: chains are hidden and do nothing (the spirits fight as in the real game).
// ============================================================================
(() => {
  const J = () => lang === 'ja';
  const css = document.createElement('style');
  css.textContent = `
  .ch-links{position:absolute;left:50%;bottom:3px;transform:translateX(-50%);display:flex;gap:2px;z-index:7;pointer-events:none;padding:1px 4px;border-radius:9px;background:rgba(8,5,16,.85);border:1px solid rgba(255,210,122,.45)}
  .ch-links b{width:16px;height:16px;display:grid;place-items:center;font-size:11px;line-height:1;border-radius:50%}
  .ch-links b.done{opacity:.22;filter:grayscale(1)}
  .ch-links b.nx{background:radial-gradient(circle,rgba(255,236,170,.6),transparent 70%);box-shadow:0 0 6px #ffd27a;animation:chNx 1s ease-in-out infinite alternate}
  .ch-links i{font-style:normal;color:#c4a86e;font-size:8px;align-self:center}
  @keyframes chNx{to{transform:scale(1.18)}}
  #tw-e .bu.foe{overflow:visible}
  .bu.ch-can .bu-art{box-shadow:0 0 9px rgba(255,210,122,.45)}
  .bu.foe.ch-aim .bu-art{outline:2px solid #ffd27a;outline-offset:1px;box-shadow:0 0 14px rgba(255,210,122,.85)}
  .bu.ch-star .bu-art{box-shadow:0 0 14px rgba(255,210,122,.9)}
  .bu .ch-tag{position:absolute;left:50%;top:-9px;transform:translateX(-50%);z-index:8;white-space:nowrap;padding:1px 6px;border-radius:9px;font:700 9px var(--jp,sans-serif);background:linear-gradient(90deg,#5a3a18,#b0702a);color:#fff3d0;border:1px solid #ffd27a;pointer-events:none}
  .bu.foe .ch-tag{left:6px;top:6px;transform:none;padding:1px 5px;font-size:10px}
  .ch-hud::after{content:"";position:absolute;left:-4px;right:-8px;top:-8px;bottom:-10px}
  .ch-hud{position:absolute;left:2px;top:0;display:flex;flex-direction:row;gap:5px;align-items:center;height:22px;pointer-events:auto;cursor:pointer;line-height:1}
  .ch-ego{display:flex;align-items:center;gap:3px;font:800 10.5px var(--disp,serif);letter-spacing:.12em;color:#e8cf98}
  .ch-ego i{width:9px;height:9px;transform:rotate(45deg);border:1px solid #c9a35a;background:rgba(20,12,30,.8)}
  .ch-ego i.on{background:linear-gradient(135deg,#fff2c0,#ffb84a);box-shadow:0 0 6px #ffb84a;border-color:#ffe2a0}
  .ch-run{font:900 italic 12px var(--disp,serif);letter-spacing:.08em;color:#fff2cc;text-shadow:0 0 8px #ffb347;opacity:0;transition:opacity .2s}
  .ch-run.on{opacity:1}
  .ch-pop{position:fixed;left:50%;top:33%;transform:translate(-50%,-50%);z-index:60;pointer-events:none;text-align:center;white-space:nowrap;padding:6px 14px 7px;border-radius:12px;background:radial-gradient(ellipse at center,rgba(10,6,20,.72),rgba(10,6,20,.35) 70%,transparent);font:800 24px var(--disp,serif);letter-spacing:.14em;color:#fff3c8;text-shadow:0 0 14px #ffb84a,0 2px 6px #000;animation:chPop 1s ease-out forwards}
  .ch-pop small{display:block;white-space:normal;max-width:86vw;margin:2px auto 0;font:700 12px var(--jp,sans-serif);letter-spacing:.12em;color:#ffe2a8}
  .ch-pop.brk{font-size:34px;color:#fff;text-shadow:0 0 18px #ff9a5a,0 0 34px #ffd27a,0 2px 6px #000}
  .ch-pop.burst{top:40%;font-size:30px;color:#fff;text-shadow:0 0 16px #c07aff,0 0 30px #ffd27a,0 2px 6px #000;animation-duration:1.5s}
  .ch-burst{position:absolute;right:0;top:50%;transform:translateY(-50%);z-index:12;min-height:44px;max-width:calc(50% - 66px);padding:4px 6px 5px;border-radius:12px;border:1px solid #ffd27a;background:linear-gradient(135deg,#5b2a8c,#a4551e);color:#fff6da;text-align:center;line-height:1.2;box-shadow:0 0 14px rgba(255,190,90,.55);}
  .ch-burst::after{content:"";position:absolute;inset:-1px;border-radius:12px;box-shadow:0 0 24px rgba(255,210,130,.95);opacity:0;animation:chBu 1.1s ease-in-out infinite alternate;pointer-events:none}
  .ch-burst b{display:block;font:800 12.5px var(--disp,serif);letter-spacing:.04em;white-space:nowrap}
  .ch-burst small{display:block;font:700 10.5px var(--jp,sans-serif);color:#ffe9bd}
  .ch-burst.cut{background:linear-gradient(135deg,#a01a3a,#e07a1e);border-color:#fff0c0;box-shadow:0 0 20px rgba(255,90,70,.8)}
  @keyframes chBu{to{opacity:1}}
  body.calm .ch-burst::after{animation:none}
  .ch-links em{font:800 9.5px var(--jp,sans-serif);color:#ffd9a0;margin-left:3px}
  @keyframes chPop{0%{opacity:0;transform:translate(-50%,-30%) scale(.7)}18%{opacity:1;transform:translate(-50%,-50%) scale(1.08)}70%{opacity:1}100%{opacity:0;transform:translate(-50%,-70%) scale(1)}}
  .ch-flash{position:fixed;inset:0;z-index:59;pointer-events:none;background:radial-gradient(circle at 50% 46%,rgba(255,236,190,.55),rgba(150,90,220,.25) 45%,transparent 75%);animation:chFl .9s ease-out forwards}
  @keyframes chFl{0%{opacity:0}15%{opacity:1}100%{opacity:0}}
  .tw-btn .ch-pv{position:absolute;left:3px;top:3px;padding:0 4px;border-radius:7px;font:800 9px var(--jp,sans-serif);line-height:14px;pointer-events:none;background:linear-gradient(90deg,#7a4a14,#d0902e);color:#fff6da;border:1px solid #ffd27a}
  .tw-btn .ch-pv.no{background:rgba(30,20,40,.85);color:#b9a6c8;border-color:rgba(185,166,200,.5)}
  .tw-btn{position:relative}
  .ch-sum{position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:61;pointer-events:none;padding:8px 16px;border-radius:12px;background:rgba(10,6,20,.82);border:1px solid rgba(255,210,122,.6);text-align:center;font:700 12px var(--jp,sans-serif);color:#ffe8b8;white-space:nowrap;animation:chSum 2.6s ease-out forwards}
  .ch-sum b{display:block;font:800 15px var(--disp,serif);letter-spacing:.14em;color:#fff3c8;margin-bottom:3px}
  @keyframes chSum{0%{opacity:0;transform:translate(-50%,8px)}12%{opacity:1;transform:translate(-50%,0)}80%{opacity:1}100%{opacity:0}}`;
  document.head.appendChild(css);

  const manual = () => TW.B && !TW.auto;
  const icon = el => BT.ATTR_L[el] ? aIco(el) : '?';
  const tick = n => { try { if (typeof SFX !== 'undefined' && SFX.tick) SFX.tick(n); } catch (e) {} };
  // with the new battle screen on, its chosen sounds play instead of the tick (the tick stays if they are not loaded yet)
  const cue = (ev, n, run) => { try { if (window.NB && NB.on() && SFX.nbCue && SFX.nbCue(ev, run)) return; } catch (e) {} tick(n); };
  // the turn's CHAIN starts over at the start of each of your turns
  const RAW_START = BT.startPhase;
  BT.startPhase = function (B, side) { if (side === 'p' && window.CHAIN) CHAIN.begin(B); return RAW_START.apply(this, arguments); };
  // player actions go through the chain when the player commands by hand
  const RAW_ACT = BT.act;
  BT.act = function (B, u, which, target, pow = 1) {
    if (!B || u.side !== 'p' || B !== TW.B || !manual()) return RAW_ACT.apply(this, arguments);
    const r = CHAIN.act(B, u, which, target, pow); setTimeout(() => announce(r), 80); return r.ev;
  };
  // a call-out never shows over a skill / Ultimate / Bond cut-in: it waits for the cut-in to close (at most ~4 s)
  const cutOn = () => !!document.querySelector('.skcut, .ultcut');
  function pop(html, cls, ms, tries = 0) {
    if (cutOn() && tries < 40) { setTimeout(() => pop(html, cls, ms, tries + 1), 100); return; }
    const d = document.createElement('div'); d.className = 'ch-pop ' + (cls || ''); d.innerHTML = html; document.body.appendChild(d); setTimeout(() => d.remove(), ms || 1100); }
  function announce(r) {
    if (r.broke) { pop(`BREAK!<small>${J() ? '鎖をすべて砕いた — 次の行動を封じる' : 'Chain shattered — its next action is lost'}</small>`, 'brk'); tick(10); }
    else if (r.hit) { const n = r.tg.ci, L = r.tg.chain.length;
      pop(`${r.run >= 2 ? 'CHAIN ' + r.run : (J() ? '鎖砕き' : 'LINK BREAK')}<small>${J() ? '鎖' : 'link'} ${n}/${L}　${J() ? '威力' : 'power'} ×${r.mul}</small>`); cue('link', 5 + Math.min(3, r.run), r.run); }
    deco();
  }
  // EGO BURST: the player's own button. It takes no action, so it can be fired before any spirit moves.
  function fire() {
    const B = TW.B; if (!manual() || TW.busy || !TW.actor || !CHAIN.ready(B)) return;
    const was = BT.alive(B.e).filter(f => f.broken), cut = CHAIN.burst(B); if (!cut) return;
    const f = document.createElement('div'); f.className = 'ch-flash'; document.body.appendChild(f); setTimeout(() => f.remove(), 950);
    if (typeof FX !== 'undefined' && FX.shake) FX.shake(cut.length ? 14 : 8);
    if (cut.length) pop(`${J() ? '構え崩し' : 'INTERRUPT'}<small>${J() ? `EGO BURST ― ${cut.map(x => esc(unitName(x))).join('・')} の大技を止めた！` : `EGO BURST — ${cut.map(x => esc(unitName(x))).join(', ')}: big move stopped!`}</small>`, 'burst', 1700);
    else pop(`EGO BURST<small>${J() ? 'SP +2 ／ 敵全体のブレイク値 +35 ／ 味方の奥義 +20%' : 'SP +2 / all foes Break +35 / allies Ultimate +20%'}</small>`, 'burst', 1600);
    cue('burst', 12);
    if (BT.alive(B.e).some(x => x.broken && !was.includes(x))) setTimeout(() => { pop(`BREAK!<small>${J() ? '次の行動を封じる' : 'Its next action is lost'}</small>`, 'brk'); tick(10); }, 1250);
    paint(); renderActs(TW.actor);
  }
  function burstBtn(B, mid) {
    let b = mid.querySelector('.ch-burst'); const on = CHAIN.ready(B) && !!TW.actor;
    if (!on) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('button'); b.className = 'ch-burst'; b.type = 'button'; b.onclick = e => { e.stopPropagation(); fire(); }; mid.appendChild(b); }
    const cut = CHAIN.charging(B).length > 0, n = Math.floor(B.cs.ego / CHAIN.CFG.ego);
    b.classList.toggle('cut', cut);
    b.innerHTML = `<b>EGO BURST${n > 1 ? ` ×${n}` : ''}</b><small>${cut ? (J() ? '大技を止める！' : 'Interrupt!') : (J() ? 'タップで発動' : 'Tap to fire')}</small>`;
  }
  function hud(B) {
    const mid = document.querySelector('#s-battle .tw-mid'); if (!mid) return;
    let h = mid.querySelector('.ch-hud');
    if (!manual() || B.over) { if (h) h.remove(); const b = mid.querySelector('.ch-burst'); if (b) b.remove(); return; }
    burstBtn(B, mid);
    if (!h) { h = document.createElement('div'); h.className = 'ch-hud'; mid.appendChild(h); }
    const s = B.cs, n = CHAIN.CFG.ego;
    h.innerHTML = `<span class="ch-ego">ⓘ EGO ${Array.from({ length: n }, (_, i) => `<i class="${i < (s.ego >= n && s.ego % n === 0 ? n : s.ego % n) ? 'on' : ''}"></i>`).join('')}</span>`
      + `<span class="ch-run ${s.run >= 1 ? 'on' : ''}">⛓${s.run}</span>`;
  }
  function deco() {
    const B = TW.B; if (!B || !B.cs) return;
    document.querySelectorAll('#tw-e .ch-links, #s-battle .ch-tag').forEach(e => e.remove());
    document.querySelectorAll('#tw-e .bu, #tw-p .bu').forEach(e => e.classList.remove('ch-can', 'ch-aim', 'ch-star'));
    hud(B);
    if (!manual()) return;
    preview(B); firstTime();
    const actor = TW.actor, elP = u => document.querySelector(`#tw-p .bu[data-k="p${B.p.indexOf(u)}"]`), elE = f => document.querySelector(`#tw-e .bu[data-k="e${B.e.indexOf(f)}"]`);
    B.e.forEach(f => { const el = elE(f); if (!el || f.dead || !f.chain) return;
      const box = document.createElement('div'); box.className = 'ch-links';
      box.innerHTML = f.chain.map((x, j) => `<b class="${j < f.ci ? 'done' : j === f.ci ? 'nx' : ''}">${icon(x)}</b>`).join('<i>›</i>') + (f.chainKind ? `<em>${f.chainKind === 'shift' ? (J() ? '揺' : 'SHIFT') : (J() ? '厚' : 'THICK')}</em>` : '');
      (el.querySelector('.bu-art') || el).appendChild(box);
      if (actor && CHAIN.matches(actor, f)) el.classList.add('ch-aim'); });
    // waiting spirits that could break a link get a soft glow; the single best pair gets ★
    const waiting = [actor, ...(TW.queue || [])].filter(u => u && !u.dead && !u.stun);
    for (const u of waiting) if (BT.alive(B.e).some(f => CHAIN.matches(u, f))) { const el = elP(u); if (el) el.classList.add('ch-can'); }
    const best = CHAIN.suggest(B, waiting);
    if (best) { const a = elP(best.u), b = elE(best.f);
      if (a) { a.classList.add('ch-star'); const t = document.createElement('span'); t.className = 'ch-tag'; t.textContent = `★ ${J() ? 'おすすめ' : 'best'}`; a.appendChild(t); }
      if (b) { b.classList.add('ch-star'); const t = document.createElement('span'); t.className = 'ch-tag'; t.textContent = '★'; b.appendChild(t); } }
  }
  // on each attack button: what it will do to the chain on the current target
  function preview(B) {
    const u = TW.actor, f = TW.target, box = document.getElementById('tw-acts'); if (!box || !u) return;
    box.querySelectorAll('.ch-pv').forEach(e => e.remove());
    const hit = CHAIN.matches(u, f), run = B.cs.run, mul = CHAIN.CFG.mul[Math.min(CHAIN.CFG.mul.length - 1, run)];
    box.querySelectorAll('.tw-btn').forEach(b => { const a = b.dataset.a; if (!a || b.classList.contains('ph') || a === 'ougi') return;
      const which = /^\d+$/.test(a) ? +a : a; if (CHAIN.isSupport(u, which)) return;
      const t = document.createElement('span');
      if (a === 'guard') { if (!run) return; t.className = 'ch-pv no'; t.textContent = J() ? 'CHAIN終' : 'ends'; }
      else if (hit) { t.className = 'ch-pv'; t.textContent = `⛓×${mul}`; }
      else if (run) { t.className = 'ch-pv no'; t.textContent = J() ? 'CHAIN終' : 'ends'; }
      else return;
      b.appendChild(t); });
  }
  // after a battle fought by hand: a short summary
  const RAW_FINISH = window.finish; window.finish = function () {
    try { const B = TW.B, s = B && B.cs; if (s && (s.shatter || s.bursts) && B.over !== 'quit') { const d = document.createElement('div'); d.className = 'ch-sum';
      d.innerHTML = `<b>EGO CHAIN</b>${J() ? `鎖砕き ${s.shatter}　BREAK ${s.breaks}　EGO BURST ${s.bursts}${s.cuts ? `　構え崩し ${s.cuts}` : ''}　最大CHAIN ${s.best || 0}` : `Links ${s.shatter} · BREAK ${s.breaks} · EGO BURST ${s.bursts}${s.cuts ? ` · Interrupts ${s.cuts}` : ''} · Best CHAIN ${s.best || 0}`}`;
      document.body.appendChild(d); setTimeout(() => d.remove(), 2700); } } catch (e) {}
    return RAW_FINISH.apply(this, arguments); };
  // the rules: shown once, the first time the player commands by hand; tap the EGO display to read them again
  const P = [
    { ja: ['EGO CHAIN「鎖砕き」', '手動で戦うと、敵は <b>属性の鎖</b> で縛られます（カード下のマーク）。<br><br>① 光っているマークと<b>同じ属性の英霊</b>で攻撃すると、鎖が1つ砕けます。<br>② 鎖を全部砕くと <b>BREAK</b>：その敵は次の行動ができず、受けるダメージも増えます。<br>③ 1ターンの中で続けて砕くと <b>CHAIN</b>：威力 ×1.3 → ×1.6 → ×2。<br>④ 砕くたびに <b>EGO</b> が貯まり、3つで <b>EGO BURST</b> のボタンが出ます。好きな時にタップで発動（SP+2・敵全体のブレイク値UP・奥義ゲージUP。行動は消費しません）。'],
      en: ['EGO CHAIN "Shatter"', 'When you command by hand, every foe is bound by an <b>element chain</b> (the marks on its card).<br><br>① Hit it with a spirit of the <b>glowing mark\'s element</b> to shatter one link.<br>② Shatter them all for a <b>BREAK</b>: the foe loses its next action and takes more damage.<br>③ Shatter several in one turn for a <b>CHAIN</b>: power ×1.3 → ×1.6 → ×2.<br>④ Each shatter fills <b>EGO</b>; at 3 an <b>EGO BURST</b> button appears. Tap it whenever you like (SP +2, all foes\' Break up, Ultimates up; it takes no action).'] },
    { ja: ['戦い方', '・敵の頭上に <b>⚠奥義</b> が出ているターンに <b>EGO BURST</b> を撃つと、<b>構え崩し</b>：大技を止められます。今撃つか、取っておくか（2回分まで貯まります）。<br>・15階からのボスは鎖が特別です。<b>揺</b>：次の鎖が毎ターン変わる。<b>厚</b>：鎖が4つある。どちらも砕くとEGOが1つ多く貯まります。<br>・<b>自分の英霊をタップ</b>すると、その子が次に動きます。<br>・<b>敵をタップ</b>すると、狙いを変えられます。<br>・ボタンの <b>⛓×1.3</b> は「この攻撃で鎖が砕ける」、<b>CHAIN終</b> は「連続が途切れる」の印です。<br>・<b>★おすすめ</b> は迷ったときの目安。従わなくてもOK。<br><br>「誰が、どの敵を、どの順番で叩くか」を考えるのがこのルールです。いろいろな属性の英霊がいると鎖を砕きやすくなります。<br><br>オートでは鎖は使われません（今までどおり）。<br>左上の <b>ⓘ EGO</b> をタップすると、この説明をもう一度見られます。'],
      en: ['How to play', '• Fire <b>EGO BURST</b> on a turn when a foe shows <b>⚠ its Ultimate</b> and you <b>interrupt</b> the big move. Fire now, or save it? (Up to two can be stored.)<br>• From floor 15, boss chains differ: <b>SHIFT</b> — the next link changes every turn; <b>THICK</b> — four links. Breaking either gives +1 EGO.<br>• <b>Tap one of your spirits</b> to make it act next.<br>• <b>Tap a foe</b> to aim at it.<br>• <b>⛓×1.3</b> on a button means it will shatter a link; <b>ends</b> means it breaks your CHAIN.<br>• <b>★ best</b> is just a hint — you don\'t have to follow it.<br><br>The question is "who hits whom, and in what order". A party with varied elements breaks chains more easily.<br><br>Auto doesn\'t use chains (plays as before).<br>Tap <b>ⓘ EGO</b> at the top left to read this again.'] },
  ];
  function rules(i = 0) {
    const p = P[i][J() ? 'ja' : 'en'];
    openModal(`<p class="gild" style="font-size:18px;font-weight:800">${p[0]}</p><p style="text-align:left;line-height:1.65;font-size:13.5px">${p[1]}</p>
      <button class="btn-main" id="chp-next"><span>${i < P.length - 1 ? (J() ? '次へ' : 'Next') : (J() ? '戦闘にもどる' : 'Back to battle')}</span></button>`);
    document.getElementById('chp-next').onclick = () => { if (i < P.length - 1) rules(i + 1); else closeModal(); };
  }
  let seen = (() => { try { return !!store.get('eg_chaintut', 0); } catch (e) { return false; } })(), waitT = null;
  function firstTime() {
    if (seen || waitT || !manual()) return;
    const tryShow = () => { waitT = null; if (seen || !manual() || !TW.B || TW.B.over) return;
      const busy = $('#modal').classList.contains('on') || document.querySelector('#tut.on') || TW.busy || !TW.actor;
      if (busy) { waitT = setTimeout(tryShow, 700); return; }
      seen = true; try { store.set('eg_chaintut', 1); } catch (e) {} rules(0); };
    waitT = setTimeout(tryShow, 900);
  }
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.ch-hud') && manual()) { e.stopPropagation(); if (typeof SFX !== 'undefined') SFX.tap(); rules(0); } }, true);
  // tap a waiting spirit to make it act next
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('#tw-p .bu.ally'); if (!el || !manual() || TW.busy || !TW.actor) return;
    const B = TW.B, u = B.p[+String(el.dataset.k || '').slice(1)]; if (!u || u === TW.actor || !(TW.queue || []).includes(u) || u.dead || u.stun) return;
    e.stopPropagation(); e.preventDefault();
    TW.queue = TW.queue.filter(x => x !== u); TW.queue.unshift(TW.actor); TW.actor = u;
    if (typeof SFX !== 'undefined') SFX.tap(); paint(); renderActs(u); deco();
  }, true);
  const RAW_PAINT = window.paint; window.paint = function () { const v = RAW_PAINT.apply(this, arguments); try { deco(); } catch (e) {} return v; };
  const RAW_RENDER = window.renderActs; window.renderActs = function () { const v = RAW_RENDER.apply(this, arguments); try { deco(); } catch (e) {} return v; };
})();
