'use strict';
// 検証版 (beta) — the badge and its small menu: new effects on/off, copy the main save, clear the beta save.
(() => {
  if (!window.BETA || !BETA.ok) return;
  const J = () => (typeof lang === 'undefined' ? 'ja' : lang) === 'ja';
  const b = document.createElement('button'); b.id = 'beta-badge'; b.type = 'button'; b.textContent = '検証版 β';
  const m = document.createElement('div'); m.id = 'beta-menu'; m.hidden = true;
  function paint() {
    const on = typeof BHOOK === 'undefined' || BHOOK.on;
    m.innerHTML = `<b>${J() ? '検証版（テスト用）' : 'Test version'}</b>
      <p>${J() ? '新しい攻撃演出と効果音を試すためのページです。セーブは本編と別に保存されます（本編のセーブは変わりません）。' : 'A page for trying the new attack effects and sounds. It keeps its own save; your real save is never changed.'}</p>
      <button data-k="fx">${J() ? '新しい演出' : 'New effects'}：<em>${on ? 'ON' : 'OFF'}</em></button>
      ${typeof GLFX !== 'undefined' ? `<button data-k="gl">${J() ? 'GPU奥義演出（試作）' : 'GPU Ultimate (trial)'}：<em>${GLFX.on() ? 'ON' : 'OFF'}</em></button>
      <div class="gl-ab"><button data-k="glA">${J() ? '比較：今の奥義' : 'Compare: current'}</button><button data-k="glB">${J() ? '比較：GPU奥義' : 'Compare: GPU'}</button></div>` : ''}
      ${typeof TWB !== 'undefined' ? `<button data-k="tw31">${J() ? '塔31階〜の新ルール（属性の盾・先制攻撃）' : 'Tower 31+ rules (ward, ambush)'}：<em>${TWB.on() ? 'ON' : 'OFF'}</em></button>` : ''}
      ${typeof DIR !== 'undefined' ? `<button data-k="dir">${J() ? '新しい演出（全英霊の攻撃・スキル・奥義）' : 'New effects (every spirit)'}：<em>${DIR.on() ? 'ON' : 'OFF'}</em></button>` : ''}
      ${typeof GLS !== 'undefined' ? `<button data-k="gls">${J() ? 'GPUの光のにじみ・衝撃波（段階3）' : 'GPU bloom & shockwave (stage 3)'}：<em>${GLS.on() ? 'ON' : 'OFF'}</em></button>` : ''}
      ${typeof SFX !== 'undefined' && SFX.vol ? `<div class="b-vol"><b>${J() ? '音量（検証版のみ）' : 'Volume (test version only)'}</b>${[['bgm', 'BGM', 'Music'], ['se', '効果音', 'Effects'], ['ui', 'メニュー音', 'Menu']].map(([k, ja, en]) => `<label><span>${J() ? ja : en}</span><input type="range" min="0" max="100" step="5" data-vol="${k}" value="${Math.round(SFX.vol(k) * 100)}"><em>${Math.round(SFX.vol(k) * 100)}</em></label>`).join('')}</div>` : ''}
      ${typeof SEBANK !== 'undefined' ? `<div class="gl-ab"><button data-k="se1">${J() ? '効果音テスト' : 'Sound test'}</button><button data-k="se20">${J() ? '同時20発' : '20 at once'}</button><button data-k="seT">${J() ? '連打8発' : '8 in a row'}</button></div>` : ''}
      ${typeof PERF !== 'undefined' ? `<div class="gl-ab"><button data-k="perf">${J() ? '性能計測' : 'Performance'}：<em>${PERF.on ? 'ON' : 'OFF'}</em></button><button data-k="perfc">${J() ? '計測レポートをコピー' : 'Copy report'}</button></div>` : ''}
      <button data-k="copy">${J() ? '本編のセーブをコピーして始める' : 'Start from a copy of my save'}</button>
      <button data-k="wipe">${J() ? '検証版のセーブを消す' : 'Clear the test save'}</button>
      <a href="lab/">${J() ? '試聴室（LAB）を開く' : 'Open the LAB'}</a>
      <a href="./">${J() ? '本編に戻る' : 'Back to the game'}</a>
      <button data-k="close">${J() ? '閉じる' : 'Close'}</button>`;
  }
  b.onclick = () => { paint(); m.hidden = !m.hidden; };
  m.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.vol; if (!k) return; const v = SFX.vol(k, e.target.value / 100); const em = e.target.nextElementSibling; if (em) em.textContent = Math.round(v * 100); });
  m.onclick = e => { const k = e.target.closest('button') && e.target.closest('button').dataset.k; if (!k) return;
    if (k === 'close') m.hidden = true;
    if (k === 'perf') { PERF.set(!PERF.on); paint(); }
    if (k === 'dir') { DIR.set(!DIR.on()); paint(); }
    if (k === 'tw31') { TWB.set(!TWB.on()); paint(); }
    if (k === 'gls') { GLS.set(!GLS.on()); paint(); }
    if (k === 'perfc') { const r = PERF.report(); const done = () => alert(J() ? '計測レポートをコピーしました。メッセージに貼り付けて送ってください。' : 'Copied. Paste it into a message.');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(r).then(done, () => prompt('', r)); else prompt('', r); }
    if (k === 'se1' || k === 'se20' || k === 'seT') { SFX.init && SFX.init(); const ids = ['test_hit', 'test_magic', 'test_boom', 'test_aac'];
      SEBANK.load(ids).then(() => { const n = GCLK.now();
        if (k === 'se1') { SEBANK.play('test_magic'); SEBANK.play('test_hit', { at: n + 450 }); SEBANK.play('test_boom', { at: n + 700 }); }
        if (k === 'se20') for (let i = 0; i < 20; i++) SEBANK.play(i % 7 ? 'test_hit' : 'test_magic', { at: n + i * 5, pan: (i % 5 - 2) * 0.3 });
        if (k === 'seT') for (let i = 0; i < 8; i++) SEBANK.play('test_hit', { at: n + i * 110 }); }); }
    if (k === 'gl') { GLFX.set(!GLFX.on()); try { sessionStorage.removeItem('eg_glfx_slow'); } catch (e) {} paint(); }
    if (k === 'glA' || k === 'glB') { m.hidden = true; let id = null; try { id = (col.team && col.team[0]) || (result && result.id); } catch (e) {} GLFX.preview(id, k === 'glB'); }
    if (k === 'fx' && typeof BHOOK !== 'undefined') { BHOOK.set(!BHOOK.on); paint(); }
    if (k === 'copy' && confirm(J() ? '本編のセーブを検証版にコピーします（本編のセーブはそのまま残ります）。今の検証版のセーブは上書きされます。よろしいですか？' : 'Copy your real save into the test version? (Your real save stays as it is.) The current test save will be replaced.')) {
      BETA.wipe(); const n = BETA.copyMain(); alert((J() ? 'コピーしました：' : 'Copied: ') + n); location.reload(); }
    if (k === 'wipe' && confirm(J() ? '検証版のセーブを消します（本編のセーブは消えません）。よろしいですか？' : 'Clear the test save? (Your real save is not touched.)')) { BETA.wipe(); location.reload(); } };
  const add = () => { document.body.appendChild(b); document.body.appendChild(m); };
  if (document.body) add(); else addEventListener('DOMContentLoaded', add);
})();
