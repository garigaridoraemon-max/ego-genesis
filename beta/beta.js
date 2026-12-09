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
      <button data-k="copy">${J() ? '本編のセーブをコピーして始める' : 'Start from a copy of my save'}</button>
      <button data-k="wipe">${J() ? '検証版のセーブを消す' : 'Clear the test save'}</button>
      <a href="lab/">${J() ? '試聴室（LAB）を開く' : 'Open the LAB'}</a>
      <a href="./">${J() ? '本編に戻る' : 'Back to the game'}</a>
      <button data-k="close">${J() ? '閉じる' : 'Close'}</button>`;
  }
  b.onclick = () => { paint(); m.hidden = !m.hidden; };
  m.onclick = e => { const k = e.target.closest('button') && e.target.closest('button').dataset.k; if (!k) return;
    if (k === 'close') m.hidden = true;
    if (k === 'gl') { GLFX.set(!GLFX.on()); try { sessionStorage.removeItem('eg_glfx_slow'); } catch (e) {} paint(); }
    if (k === 'glA' || k === 'glB') { m.hidden = true; let id = null; try { id = (col.team && col.team[0]) || (result && result.id); } catch (e) {} GLFX.preview(id, k === 'glB'); }
    if (k === 'fx' && typeof BHOOK !== 'undefined') { BHOOK.set(!BHOOK.on); paint(); }
    if (k === 'copy' && confirm(J() ? '本編のセーブを検証版にコピーします（本編のセーブはそのまま残ります）。今の検証版のセーブは上書きされます。よろしいですか？' : 'Copy your real save into the test version? (Your real save stays as it is.) The current test save will be replaced.')) {
      BETA.wipe(); const n = BETA.copyMain(); alert((J() ? 'コピーしました：' : 'Copied: ') + n); location.reload(); }
    if (k === 'wipe' && confirm(J() ? '検証版のセーブを消します（本編のセーブは消えません）。よろしいですか？' : 'Clear the test save? (Your real save is not touched.)')) { BETA.wipe(); location.reload(); } };
  const add = () => { document.body.appendChild(b); document.body.appendChild(m); };
  if (document.body) add(); else addEventListener('DOMContentLoaded', add);
})();
