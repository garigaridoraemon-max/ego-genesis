'use strict';
// ============================================================================
//  EGO GENESIS — Resonance Records (共鳴の記録): what each spirit and you have been through together.
//   · Kept in col.rec {id: {w: wins, n: battles, m: MVP, d: best damage in one battle, f: highest tower floor,
//     b: bosses beaten, t: day you met (yyyymmdd), h: how (q reading / s summon / d daily / c compatibility), s: bitmask of lines heard}}.
//     Only ever added to; older saves simply start counting from today (col.recFrom).
//   · Five milestones, each with a line of the spirit's own (js/rec_lines.js, fetched when first needed).
//   · Resonance rank: grows with victories together, to 1000. It never changes battle strength.
//   · A partner (相棒) of your choice greets you in the hall; until you choose, it is your soul's spirit.
// ============================================================================
const REC = (() => {
  const J = () => lang === 'ja';
  const today = () => +dayKey().replace(/-/g, '');
  col.rec = col.rec && typeof col.rec === 'object' ? col.rec : {};
  if (!col.recFrom) { col.recFrom = today(); saveCol(); }
  const of = id => col.rec[id] || null;
  const get = id => col.rec[id] || (col.rec[id] = { w: 0, n: 0, m: 0, d: 0, f: 0, b: 0, s: 0 });
  const chOf = id => CHARS.find(c => c.id === id);

  const STEP = [1, 5, 10, 25, 50, 100, 200, 350, 600, 1000], MAX = STEP.length;
  const rank = w => STEP.filter(x => w >= x).length;
  const MILE = [
    { ok: r => r.w >= 1, soul: 0, ja: '共に初めて勝利する', en: 'Win your first battle together' },
    { ok: r => r.w >= 10, soul: 15, ja: '共に10回勝利する', en: 'Win 10 battles together' },
    { ok: r => r.w >= 50, soul: 40, ja: '共に50回勝利する', en: 'Win 50 battles together' },
    { ok: r => r.b >= 1, soul: 10, ja: '共にボスを倒す', en: 'Defeat a boss together' },
    { ok: r => r.m >= 10, soul: 25, ja: 'MVPに10回輝く', en: 'Be MVP 10 times' },
  ];

  // ---- the lines: one 115KB file, loaded in the background when a battle starts or a record is opened
  let loading = null;
  const lines = () => typeof REC_LINES !== 'undefined' ? REC_LINES : null;
  function load() { if (lines()) return Promise.resolve(true);
    return loading || (loading = new Promise(res => { const s = document.createElement('script'); s.src = 'js/rec_lines.js'; s.onload = () => res(true); s.onerror = () => { loading = null; s.remove(); res(false); }; document.head.appendChild(s); })); }
  const line = (id, i) => { const l = lines(); return l && l[id] && l[id][i] ? l[id][i][J() ? 0 : 1] : ''; };

  // ---- recording
  function meet(id, how) { const r = get(id); if (!r.t) { r.t = today(); r.h = how; saveCol(); } }
  let pend = null;   // the one line to show on this victory's result
  function battle(B, f, win) {
    pend = null; if (B._rec) return; B._rec = 1;
    const st = TW.st, dmg = u => (st && st.dmg.get(u)) || 0, mine = B.p.filter(u => u.tag !== 'helper' && owned.has(u.ch.id));
    const mvp = [...B.p].sort((a, b) => dmg(b) - dmg(a))[0], boss = B.e.some(u => u.tag === 'boss');
    mine.forEach(u => { const r = get(u.ch.id); r.n++; r.d = Math.max(r.d, dmg(u)); if (!win) return;
      r.w++; if (boss) r.b++; if (u === mvp && dmg(u) > 0) r.m++; if (f <= BT.MAX_FLOOR) r.f = Math.max(r.f, f); });
    // one line a battle at most; anything else that was reached waits for the next victory
    if (win && lines()) for (const u of mine) { const r = get(u.ch.id), i = MILE.findIndex((m, k) => !(r.s & (1 << k)) && m.ok(r));
      if (i < 0 || !line(u.ch.id, i)) continue; r.s |= 1 << i; pend = { id: u.ch.id, i, soul: MILE[i].soul };
      if (MILE[i].soul && typeof FORGE !== 'undefined') FORGE.items().soul += MILE[i].soul; break; }
    saveCol();
  }
  function lineHTML() { if (!pend) return ''; const { id, i, soul } = pend, c = chOf(id); pend = null; if (!c) return '';
    return `<div class="rc-say"><img src="${esc(c.thumb)}" alt="" style="object-position:${esc(c.artPos || '50% 10%')}"><div><small>${J() ? '共鳴の記録' : 'Resonance Record'}・${esc(MILE[i][J() ? 'ja' : 'en'])}</small><b>${esc(L(c.name))}</b><p>${esc(line(id, i))}</p>${soul ? `<em>${J() ? '霊晶' : 'Soul Crystal'} +${soul}</em>` : ''}</div></div>`; }
  const _start = () => { const s0 = startBattle; startBattle = function () { load(); return s0.apply(this, arguments); }; };
  document.addEventListener('DOMContentLoaded', _start);

  // ---- "your journey" on the spirit's page
  const HOW = { q: ['診断で出会った', 'Met through your reading'], s: ['召喚で出会った', 'Met by summoning'], d: ['今日の診断で出会った', 'Met in a daily reading'], c: ['相性診断で出会った', 'Met through compatibility'] };
  const day = n => { const s = String(n); return J() ? `${s.slice(0, 4)}年${+s.slice(4, 6)}月${+s.slice(6)}日` : `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6)}`; };
  const daysSince = n => { const s = String(n), a = new Date(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6)), b = new Date(); b.setHours(0, 0, 0, 0); return Math.max(0, Math.round((b - a) / 864e5)); };
  const isMate = id => mateId() === id;
  function mateId() { return col.mate && owned.has(col.mate) ? col.mate : typeof result !== 'undefined' && result && owned.has(result.id) ? result.id : null; }
  const num = v => (+v || 0).toLocaleString();
  function panel(ch) {
    if (!ch || !owned.has(ch.id) || ch.apex) return '';
    const r = of(ch.id) || { w: 0, n: 0, m: 0, d: 0, f: 0, b: 0, s: 0 }, k = rank(r.w), nx = STEP[k], pv = k ? STEP[k - 1] : 0, j = J();
    const st = [[j ? '共に戦った' : 'Battles', num(r.n)], [j ? '勝利' : 'Wins', num(r.w)], ['MVP', num(r.m)], [j ? '倒したボス' : 'Bosses', num(r.b)], [j ? '最高の階' : 'Best floor', r.f ? (j ? `${r.f}階` : `F${r.f}`) : '―'], [j ? '最大ダメージ' : 'Best damage', num(r.d)]];
    return `<section class="panel rc-panel" data-rc="${esc(ch.id)}"><h3>${j ? '共鳴の記録' : 'Resonance Record'}</h3>
      <p class="rc-met">${r.t ? `${esc(day(r.t))}　${esc((HOW[r.h] || HOW.s)[j ? 0 : 1])}` : esc(j ? `${day(col.recFrom)}から記録` : `Recorded since ${day(col.recFrom)}`)}</p>
      <div class="rc-rank"><b>${j ? '共鳴度' : 'Resonance'} <em class="gild">${k}</em> <small>/ ${MAX}</small></b><span>${nx ? (j ? `次まで あと${nx - r.w}勝` : `${nx - r.w} wins to next`) : (j ? '共鳴、極まる' : 'Perfect resonance')}</span></div>
      <div class="hall-bar"><div style="width:${nx ? (r.w - pv) / (nx - pv) * 100 : 100}%"></div></div>
      <div class="rc-st">${st.map(([a, b]) => `<p><span>${esc(a)}</span><b>${esc(b)}</b></p>`).join('')}</div>
      <div class="rc-lines">${MILE.map((m, i) => r.s & (1 << i) ? `<p class="on"><small>${esc(m[j ? 'ja' : 'en'])}</small><q data-i="${i}">${esc(line(ch.id, i) || '…')}</q></p>` : `<p><small>${esc(m[j ? 'ja' : 'en'])}</small><i>${j ? 'まだ聞いていない言葉' : 'Words not yet heard'}</i></p>`).join('')}</div>
      <button class="btn-ghost rc-mate" data-mate="${esc(ch.id)}" ${isMate(ch.id) ? 'disabled' : ''}>${isMate(ch.id) ? (j ? '✦ あなたの相棒' : '✦ Your partner') : (j ? '相棒に選ぶ' : 'Choose as partner')}</button></section>`;
  }
  const base = charDetailHTML;   // loaded before battle.js, so this sits above the battle kit on the page
  charDetailHTML = function (ch, extra = '') { return base(ch, panel(ch) + extra); };
  const _open = openCharDetail;
  openCharDetail = function (ch, extra) { const v = _open.apply(this, arguments);
    if (!lines()) load().then(ok => { if (ok) document.querySelectorAll(`#modal-box .rc-panel[data-rc="${ch.id}"] q`).forEach(q => { q.textContent = line(ch.id, +q.dataset.i); }); });
    return v; };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.rc-mate'); if (!b || b.disabled) return;
    col.mate = b.dataset.mate; saveCol(); SFX.select(2); b.disabled = true; b.textContent = J() ? '✦ あなたの相棒' : '✦ Your partner'; if (cur === 's-hall') renderHall(); });

  // ---- the partner in the hall: today's words (its own quote and every line already heard take turns, one a day)
  function greet() {
    const id = mateId(), c = id && chOf(id); if (!c) return '';
    const r = of(id) || { w: 0, s: 0 }, l = [L(c.quote)]; MILE.forEach((m, i) => { if (r.s & (1 << i)) { const x = line(id, i); if (x) l.push(x); } });
    const h = [...dayKey()].reduce((a, x) => (a * 31 + x.charCodeAt(0)) >>> 0, 11), j = J();
    const met = r.t ? daysSince(r.t) : null;
    const sub = [met != null ? (met ? (j ? `出会って${met}日` : `Day ${met} together`) : (j ? '今日出会った' : 'Met today')) : '', r.w ? (j ? `共に${num(r.w)}勝` : `${num(r.w)} wins`) : '', `${j ? '共鳴度' : 'Resonance'} ${rank(r.w)}`].filter(Boolean).join(' ・ ');
    return `<section class="panel rc-mateP"><button class="rc-face" id="rc-face" aria-label="${esc(L(c.name))}"><img src="${esc(c.thumb)}" alt="" style="object-position:${esc(c.artPos || '50% 10%')}"></button>
      <div><small>${j ? '相棒' : 'Partner'}</small><b>${esc(L(c.name))}</b><p>${esc(l[h % l.length])}</p><i>${esc(sub)}</i></div></section>`;
  }
  const _rh = renderHall;
  renderHall = function () { _rh();
    const top = $('#hall .hall-top'); if (!top) return; const h = greet(); if (!h) return; top.insertAdjacentHTML('afterend', h);
    $('#rc-face').onclick = () => { SFX.select(0); openCharDetail(chOf(mateId()), ''); };
    if (!lines()) load().then(ok => { const p = $('#hall .rc-mateP'); if (ok && p) { const d = document.createElement('div'); d.innerHTML = greet(); if (d.firstElementChild) p.querySelector('p').textContent = d.querySelector('p').textContent; } }); };

  return { battle, lineHTML, meet, load, of, rank, MILE, STEP, mateId, panel };
})();
