'use strict';
// ============================================================================
//  EGO GENESIS — keeps the game smooth on any phone.
//   eg_smooth: 'auto' (default) / 'rich' / 'light'. Light = effect canvases at a lower resolution, fewer frames for the sky and
//   the weather, and no slow background drift or glass blur. Pictures, sounds, damage and rules are untouched.
//   Auto watches how evenly frames arrive. It goes light after about 5 uneven seconds and stays light for the session; the next
//   launch starts light again only if that happened in the last 7 days (eg_smoothat), then tries rich once more.
//   A phone that is steady at 30 frames (iPhone's Low Power Mode) is not treated as slow.
// ============================================================================
const SMOOTH = (() => {
  let mode = store.get('eg_smooth', 'auto'); if (!['auto', 'rich', 'light'].includes(mode)) mode = 'auto';
  let lite = null;
  function apply(v) { if (v === lite) return; lite = v; window.EG_LITE = v; document.body.classList.toggle('lite', v); window.dispatchEvent(new Event('resize')); }
  const recent = () => Date.now() - (+store.get('eg_smoothat', 0) || 0) < 7 * 864e5;
  function set(m) { mode = m; store.set('eg_smooth', m); if (m === 'auto') store.set('eg_smoothat', 0); bad = 0; apply(m === 'light'); }
  let last = 0, buf = [], t0 = 0, bad = 0;
  function judge(l) { l.sort((a, b) => a - b); const med = l[l.length >> 1], slow = l.filter(x => x > Math.max(34, med * 1.6)).length / l.length; return med > 36 || slow > 0.12; }
  function tick(now) {
    if (mode !== 'auto' || lite) { last = 0; buf = []; setTimeout(() => requestAnimationFrame(tick), 1000); return; }
    const d = now - last; if (last && d < 400) buf.push(d); else { buf = []; t0 = now; }   // a long gap is a load or a pause, not a stutter
    last = now;
    if (now - t0 > 1000) { if (buf.length > 2) bad = judge(buf) ? bad + 1 : Math.max(0, bad - 0.5); buf = []; t0 = now; if (bad >= 5) { store.set('eg_smoothat', Date.now()); apply(true); } }
    requestAnimationFrame(tick);
  }
  apply(mode === 'light' || (mode === 'auto' && recent()));
  setTimeout(() => requestAnimationFrame(tick), 4000);   // skip the busy start
  const J = () => lang === 'ja';
  return { next() { set({ auto: 'light', light: 'rich', rich: 'auto' }[mode]); }, set, judge, get lite() { return lite; }, get mode() { return mode; },
    name: () => ({ auto: J() ? (lite ? '自動（軽量中）' : '自動') : (lite ? 'Auto (light)' : 'Auto'), rich: J() ? 'きれい' : 'Rich', light: J() ? '軽い' : 'Light' })[mode] };
})();
