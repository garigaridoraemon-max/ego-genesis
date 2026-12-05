'use strict';
// ============================================================================
//  EGO GENESIS — save safety
//  * Diagnosis progress is saved after every answer and can be resumed
//  * Save-data version + migration: updates never wipe progress
//  * Transfer code: copy all progress as text, paste it on another device / URL
//  * Ask the browser to keep storage (navigator.storage.persist)
// ============================================================================
const SAVE_VER = 1;
const SV = {
  ja: { resumeT: '診断の続きがあります', resumeP: n => `前回は ${n} 問目まで進んでいました。`, resumeGo: '続きから', resumeNew: '最初から',
    xfer: '引き継ぎ', xferT: 'データ引き継ぎ', xferP: 'このコードをメモ帳などに保存しておくと、別の端末や別のURLでも続きから遊べます。',
    xferCopy: 'コードをコピー', xferCopied: 'コピーしました', xferIn: '引き継ぎコードを貼り付け', xferLoad: 'このコードで復元',
    xferBad: 'コードが正しくありません', xferOk: '復元しました。再読み込みします…', xferWarn: '今のデータは上書きされます。よろしいですか？', close: '閉じる' },
  en: { resumeT: 'Reading in progress', resumeP: n => `You stopped at question ${n}.`, resumeGo: 'Continue', resumeNew: 'Start over',
    xfer: 'Transfer', xferT: 'Data transfer', xferP: 'Keep this code somewhere safe (e.g. Notes). Paste it on another device or URL to continue your progress.',
    xferCopy: 'Copy code', xferCopied: 'Copied', xferIn: 'Paste a transfer code', xferLoad: 'Restore from code',
    xferBad: 'That code is not valid', xferOk: 'Restored. Reloading…', xferWarn: 'Your current data will be overwritten. Continue?', close: 'Close' } };
const sv = k => SV[lang][k];

// ---------- version + migration (never deletes data) ----------
(function migrate() {
  const v = store.get('eg_ver', 0);
  if (v < 1) { /* v0 → v1: no shape change; just stamp it */ }
  if (v !== SAVE_VER) store.set('eg_ver', SAVE_VER);
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
})();

// quitting during the summon cut-scene after a reading must not lose the spirit you were matched with
(function healResult() {
  try { if (result && result.id && CHARS.some(c => c.id === result.id) && !owned.has(result.id)) { owned.add(result.id); store.set('eg_owned', [...owned]); if (typeof updateTitle === 'function') updateTitle(); } } catch (e) {}
})();

// ---------- diagnosis progress ----------
const QP_KEY = 'eg_qprog';
const qpMode = () => !(typeof ritualMode !== 'undefined' && ritualMode) && !(typeof partnerMode !== 'undefined' && partnerMode);
function qpSave() {
  if (!qpMode() || !Q || !Q.length || Q.length < Q_BASE.length) return;
  const qs = Q.map(q => { const src = q.v === 0 ? Q_BASE[q.slot][2] : Q_ALT[q.slot][2]; return [q.slot, q.v, q[2].map(o => src.findIndex(s => s[0] === o[0]))]; });
  if (!answers.some(a => a != null)) return;
  store.set(QP_KEY, { qs, a: answers, qi, at: Date.now() });
}
function qpClear() { try { localStorage.removeItem(QP_KEY); } catch (e) {} }
function qpLoad() {
  const p = store.get(QP_KEY, null);
  if (!p || !Array.isArray(p.qs) || p.qs.length !== Q_BASE.length) return false;
  try {
    Q = p.qs.map(([slot, v, ord]) => { const base = Q_BASE[slot], alt = Q_ALT[slot];
      const q = v === 0 ? base : [alt[0], alt[1], alt[2].map((o, j) => [o[0], o[1], base[2][j][2]])];
      if (ord.some(j => j < 0 || !q[2][j])) throw 0;
      const out = [q[0], q[1], ord.map(j => q[2][j])]; out.slot = slot; out.v = v; out.seen = true; return out; });
    answers = p.a.slice(0, Q.length); while (answers.length < Q.length) answers.push(null);
    qi = Math.max(0, Math.min(Q.length - 1, p.qi | 0)); return true;
  } catch (e) { qpClear(); return false; }
}
const _svRenderQ = renderQ;
renderQ = function (anim) { const r = _svRenderQ(anim); qpSave(); return r; };
const _svRun = runAnalysis;
runAnalysis = function () { if (qpMode()) qpClear(); return _svRun(); };

(function hookStart() {
  const rd = $('#btn-read2'); if (!rd) return; const orig = rd.onclick;
  rd.onclick = () => {
    const p = store.get(QP_KEY, null);
    if (!p || !(p.a || []).some(a => a != null)) return orig();
    SFX.tap();
    openModal(`<p class="kick">${esc(sv('resumeT'))}</p><p>${esc(sv('resumeP')(Math.min(Q_BASE.length, (p.qi | 0) + 1)))}</p>
      <button class="btn-main" id="qp-go"><span>${esc(sv('resumeGo'))}</span></button><button class="btn-ghost" id="qp-new">${esc(sv('resumeNew'))}</button>`);
    $('#qp-go').onclick = () => { closeModal(); if (!qpLoad()) return orig(); SFX.select(2); const c = FX.circleObj; if (c) tween(c, 'alpha', 0, 600); FX.circle(null); show('s-quiz'); renderQ(true); };
    $('#qp-new').onclick = () => { closeModal(); qpClear(); orig(); };
  };
})();

// ---------- transfer code ----------
const XF_PRE = 'EGO1-';
function xfSum(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
function xfExport() {
  const d = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('eg_')) d[k] = localStorage.getItem(k); } } catch (e) {}
  const json = JSON.stringify(d), b = btoa(unescape(encodeURIComponent(json)));
  return XF_PRE + xfSum(json) + '-' + b;
}
function xfImport(code) {
  const m = String(code || '').replace(/\s+/g, '').match(/^EGO1-([0-9a-z]+)-([A-Za-z0-9+/=]+)$/); if (!m) return false;
  let json; try { json = decodeURIComponent(escape(atob(m[2]))); } catch (e) { return false; }
  if (xfSum(json) !== m[1]) return false;
  let d; try { d = JSON.parse(json); } catch (e) { return false; }
  if (!d || typeof d !== 'object' || !Object.keys(d).every(k => k.startsWith('eg_') && typeof d[k] === 'string')) return false;
  try { Object.keys(d).forEach(k => localStorage.setItem(k, d[k])); } catch (e) { return false; }
  return true;
}
function openXfer() {
  SFX.tap(); const code = xfExport();
  openModal(`<p class="kick">${esc(sv('xferT'))}</p><p>${esc(sv('xferP'))}</p>
    <textarea class="xf-code" id="xf-out" readonly rows="3">${esc(code)}</textarea>
    <button class="btn-main" id="xf-copy"><span>${esc(sv('xferCopy'))}</span></button>
    <textarea class="xf-code" id="xf-in" rows="3" placeholder="${esc(sv('xferIn'))}"></textarea>
    <button class="btn-ghost" id="xf-load">${esc(sv('xferLoad'))}</button><p class="xf-msg" id="xf-msg"></p>
    <button class="btn-ghost" id="xf-x">${esc(sv('close'))}</button>`);
  const out = $('#xf-out'), msg = $('#xf-msg');
  $('#xf-copy').onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(code); ok = true; } catch (e) { out.focus(); out.select(); try { ok = document.execCommand('copy'); } catch (e2) {} }
    msg.textContent = ok ? sv('xferCopied') : ''; SFX.tap(); };
  $('#xf-load').onclick = () => { const v = $('#xf-in').value.trim(); if (!v) return;
    if (!/^EGO1-/.test(v.replace(/\s+/g, ''))) { msg.textContent = sv('xferBad'); return; }
    if (!confirm(sv('xferWarn'))) return;
    if (!xfImport(v)) { msg.textContent = sv('xferBad'); SFX.tap(); return; }
    msg.textContent = sv('xferOk'); SFX.select(3); setTimeout(() => location.reload(), 900); };
  $('#xf-x').onclick = () => { closeModal(); SFX.tap(); };
}
(function mountXfer() {
  const bar = $('#s-title .topbar'); if (!bar) return;
  const b = document.createElement('button'); b.className = 'chip'; b.id = 'btn-xfer'; b.textContent = sv('xfer'); b.onclick = openXfer; bar.appendChild(b);
  const _al = applyLang; applyLang = function () { const r = _al(); const x = $('#btn-xfer'); if (x) x.textContent = sv('xfer'); return r; };
})();

// ---------- home-screen app (only when the page is opened directly, not inside claude.ai) ----------
(function pwa() {
  let top = false; try { top = window.top === window; } catch (e) {}
  if (!top || !('serviceWorker' in navigator) || location.protocol !== 'https:') return;
  try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}
})();
