'use strict';
// ============================================================================
//  魂律チェイン 試作版 — battle screen hooks (prototype page only).
//  - Tap one of your spirits (whose turn has not come yet) to make it act next.
//  - Cards that would link if they acted next glow and show the reason.
//  - Each link raises CHAIN (max 3): stronger hits + extra BREAK; CHAIN 3 = EGO BURST.
//  - Works only when you command by hand. Auto plays exactly like the real game.
// ============================================================================
(() => {
  const J = () => lang === 'ja';
  const css = document.createElement('style');
  css.textContent = `
  .ch-bar{position:absolute;left:2px;top:50%;transform:translateY(-50%);display:flex;justify-content:flex-start;gap:6px;align-items:center;font:700 11px var(--jp,sans-serif);letter-spacing:.12em;color:#ffe9b0;text-shadow:0 0 8px #000;pointer-events:none;z-index:5}
  .ch-bar i{width:9px;height:9px;transform:rotate(45deg);border:1px solid #ffd27a;display:inline-block}
  .ch-bar i.on{background:linear-gradient(135deg,#fff3c8,#ffb84a);box-shadow:0 0 8px #ffb84a}
  .ch-bar.l3 i.on{background:linear-gradient(135deg,#fff,#ff8ad8,#8ad8ff);box-shadow:0 0 10px #fff}
  .bu.ally.ch-next .bu-art{outline:2px solid #ffd27a;outline-offset:1px;box-shadow:0 0 16px rgba(255,210,122,.75)}
  .bu.ally .ch-tag{position:absolute;left:50%;top:-9px;transform:translateX(-50%);z-index:6;white-space:nowrap;padding:1px 7px;border-radius:9px;font:700 9.5px var(--jp,sans-serif);letter-spacing:.04em;background:linear-gradient(90deg,#5a3a18,#b0702a);color:#fff3d0;border:1px solid #ffd27a;box-shadow:0 0 8px rgba(255,180,80,.6)}
  .bu.ally.ch-wait .bu-art{cursor:pointer}
  .ch-pop{position:fixed;left:50%;top:42%;transform:translate(-50%,-50%);z-index:60;pointer-events:none;text-align:center;font:800 26px var(--disp,serif);letter-spacing:.12em;color:#fff3c8;text-shadow:0 0 14px #ffb84a,0 2px 6px #000;animation:chPop 1.1s ease-out forwards}
  .ch-pop small{display:block;font:700 13px var(--jp,sans-serif);letter-spacing:.2em;color:#ffe2a8}
  .ch-pop.burst{color:#fff;text-shadow:0 0 18px #ff8ad8,0 0 30px #8ad8ff,0 2px 6px #000;font-size:30px}
  @keyframes chPop{0%{opacity:0;transform:translate(-50%,-30%) scale(.7)}18%{opacity:1;transform:translate(-50%,-50%) scale(1.08)}70%{opacity:1}100%{opacity:0;transform:translate(-50%,-70%) scale(1)}}
  .ch-proto{position:fixed;left:50%;transform:translateX(-50%);top:calc(var(--sat,0px) + 2px);z-index:50;font:700 9px sans-serif;letter-spacing:.1em;color:rgba(255,230,170,.55);pointer-events:none}`;
  document.head.appendChild(css);
  const mark = document.createElement('div'); mark.className = 'ch-proto'; mark.textContent = 'PROTOTYPE · 魂律チェイン'; document.body.appendChild(mark);

  const manual = () => TW.B && !TW.auto;
  const ruleName = r => r ? r.label[J() ? 0 : 1] : '';
  // every player action goes through the chain when the player commands by hand
  const RAW_ACT = BT.act;
  BT.act = function (B, u, which, target, pow = 1) {
    if (!B || u.side !== 'p' || B !== TW.B || !manual()) return RAW_ACT.apply(this, arguments);
    const r = CHAIN.act(B, u, which, target, pow);
    setTimeout(() => announce(r), 60); return r.ev;
  };
  const RAW_START = BT.startPhase;
  BT.startPhase = function (B, side) { if (side === 'p' && B) CHAIN.begin(B); return RAW_START.apply(this, arguments); };

  function pop(html, cls) { const d = document.createElement('div'); d.className = 'ch-pop ' + (cls || ''); d.innerHTML = html; document.body.appendChild(d); setTimeout(() => d.remove(), 1200); }
  function announce(r) {
    if (r.lv > 0) { pop(`CHAIN ${r.lv}<small>${esc(ruleName(r.rule))} ×${CHAIN.MUL[r.lv]}</small>`, r.lv >= 3 ? 'burst' : ''); if (typeof SFX !== 'undefined' && SFX.tick) SFX.tick(4 + r.lv * 2); }
    if (r.burst) setTimeout(() => pop(`EGO BURST<small>${J() ? 'SP+1・奥義ゲージ+30' : 'SP +1 · Ultimate +30'}</small>`, 'burst'), 700);
    if (r.broke) setTimeout(() => log(J() ? `チェインで ${unitName(r.tg)} の意志が砕けた！（BREAK）` : `The chain breaks ${unitName(r.tg)}'s will! (BREAK)`), 300);
    deco();
  }
  // show the chain meter and which waiting spirits would link next
  function deco() {
    const B = TW.B, mid = document.querySelector('.tw-mid'); if (!B || !mid) return;
    let bar = mid.querySelector('.ch-bar'); if (!bar) { bar = document.createElement('div'); bar.className = 'ch-bar'; mid.appendChild(bar); }
    const s = CHAIN.st(B); bar.className = 'ch-bar' + (s.lv >= 3 ? ' l3' : ''); bar.style.visibility = manual() ? 'visible' : 'hidden';
    bar.innerHTML = `CHAIN ${[1, 2, 3].map(i => `<i class="${i <= s.lv ? 'on' : ''}"></i>`).join('')}`;
    document.querySelectorAll('#tw-p .bu.ally').forEach(el => { el.classList.remove('ch-next', 'ch-wait'); const t = el.querySelector('.ch-tag'); if (t) t.remove(); });
    if (!manual() || !TW.actor) return;
    const waiting = [TW.actor, ...(TW.queue || [])].filter(u => u && !u.dead && !u.stun);
    for (const u of waiting) {
      const el = document.querySelector(`#tw-p .bu[data-k="p${B.p.indexOf(u)}"]`); if (!el) continue; if (u !== TW.actor) el.classList.add('ch-wait');
      const r = CHAIN.link(B, s.prev, { u }); if (!r) continue; el.classList.add('ch-next');
      const t = document.createElement('span'); t.className = 'ch-tag'; t.textContent = `⛓ ${ruleName(r)}`; el.appendChild(t);
    }
  }
  // tap a waiting spirit to make it act next
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('#tw-p .bu.ally'); if (!el || !manual() || TW.busy || !TW.actor) return;
    const B = TW.B, u = B.p[+String(el.dataset.k || '').slice(1)]; if (!u || u === TW.actor || !(TW.queue || []).includes(u) || u.dead || u.stun) return;
    e.stopPropagation(); e.preventDefault();
    TW.queue = TW.queue.filter(x => x !== u); TW.queue.unshift(TW.actor); TW.actor = u;
    if (typeof SFX !== 'undefined') SFX.tap(); paint(); renderActs(u); deco();
  }, true);
  // repaint our marks whenever the game repaints
  const RAW_PAINT = window.paint; window.paint = function () { const v = RAW_PAINT.apply(this, arguments); try { deco(); } catch (e) {} return v; };
  const RAW_RENDER = window.renderActs; window.renderActs = function () { const v = RAW_RENDER.apply(this, arguments); try { deco(); } catch (e) {} return v; };
})();
