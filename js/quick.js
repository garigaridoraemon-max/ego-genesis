'use strict';
// ============================================================================
//  EGO GENESIS — Quick reading: answer 10 questions now, the other 10 later.
//  The 10 were chosen by simulation so the quick result agrees with the full 20-question
//  reading as often as the full reading agrees with itself when retaken (~6 in 10 the same
//  spirit, ~8 in 10 within the top three).
//  The quick answers are kept with the result (eg_result.qa = [[slot, option], …]); finishing
//  the other 10 later re-reads all 20. If that brings a different spirit, it is summoned too
//  (the first one stays yours).
// ============================================================================
(() => {
  const QUICK = [3, 4, 5, 7, 10, 11, 14, 23, 25, 29];
  const J = () => lang === 'ja';
  let mode = null, pendQA = null, refineOld = null;
  // which of the question's original options was picked (wordings and order vary; the weights object is shared)
  const baseIdx = (q, i) => { const w = q[2][i][2]; return Q_BASE[q.slot][2].findIndex(o => o[2] === w); };
  const isQuick = () => !!(result && result.quick && Array.isArray(result.qa) && result.qa.length);

  // ---- the prologue: a second, shorter way in ----
  const beg = $('#btn-begin');
  if (beg) {
    const qb = document.createElement('button'); qb.className = 'btn-ghost pl qk-btn'; qb.id = 'btn-quick'; beg.after(qb);
    const label = () => { qb.innerHTML = J() ? '10問でさくっと診断<small>残りの10問は、あとで答えて仕上げられます</small>' : 'Quick reading — 10 questions<small>Answer the other 10 later to complete it</small>'; };
    label(); const _al = applyLang; applyLang = function () { const r = _al.apply(this, arguments); label(); return r; };
    qb.onclick = () => { SFX.select(2); FX.circle(null); mode = 'quick'; Q = QUICK.map(i => slotQ(i)); answers = new Array(Q.length).fill(null); qi = 0; show('s-quiz'); renderQ(true); };
    const _ob = beg.onclick; beg.onclick = function () { mode = null; return _ob.apply(this, arguments); };
  }
  const _nq = newQuiz; newQuiz = function () { mode = null; return _nq.apply(this, arguments); };

  // ---- finishing a reading ----
  const _ra = runAnalysis;
  runAnalysis = function () {
    if (mode === 'quick') { pendQA = Q.map((q, i) => [q.slot, baseIdx(q, answers[i])]); mode = null; }
    else if (mode === 'refine') {
      // all 20: the 10 kept from the quick reading + the 10 just answered, in the usual order
      const fq = [], fa = [];
      for (const s of QUIZ_SLOTS) { const kept = result.qa.find(x => x[0] === s);
        if (kept) { fq.push(Q_BASE[s]); fa.push(kept[1]); continue; }
        const k = Q.findIndex(q => q.slot === s); if (k < 0) continue; fq.push(Q_BASE[s]); fa.push(baseIdx(Q[k], answers[k])); }
      Q = fq; answers = fa; refineOld = result.id; mode = null;
    } else { pendQA = null; refineOld = null; }
    return _ra.apply(this, arguments);
  };
  // runAnalysis stores the new result and then summons; mark it (quick) or settle it (refined) first
  const _ss = startSummon;
  startSummon = function () {
    if (pendQA && result) { result.quick = true; result.qa = pendQA; store.set('eg_result', result); pendQA = null; }
    else if (refineOld && result) { const old = refineOld; refineOld = null; delete result.quick; delete result.qa; store.set('eg_result', result);
      if (result.id === old) { const ch = CHARS.find(c => c.id === old); renderResult(); show('s-result'); SFX.select(3);
        openModal(`<p class="kick">${J() ? '診断が仕上がりました' : 'Your reading is complete'}</p><p>${J() ? `20問すべての答えで読み直しました。<br>あなたの英霊は変わらず <b>${esc(L(ch.name))}</b>（共鳴率 ${result.pct}%）です。` : `All 20 answers have been read.<br>Your spirit is still <b>${esc(L(ch.name))}</b> (resonance ${result.pct}%).`}</p><button class="btn-main" id="mclose"><span>${esc(t('close'))}</span></button>`);
        return; } }
    return _ss.apply(this, arguments);
  };

  // ---- the way back in: on the result screen and in the hall ----
  function refine() {
    if (!isQuick()) return; SFX.select(2); closeModal();
    const done = new Set(result.qa.map(x => x[0]));
    mode = 'refine'; Q = QUIZ_SLOTS.filter(s => !done.has(s)).map(i => slotQ(i)); answers = new Array(Q.length).fill(null); qi = 0;
    FX.circle(null); show('s-quiz'); renderQ(true);
  }
  const box = () => `<div class="qk-note"><p>${J() ? '<b>10問のクイック診断</b>です。残りの10問に答えると、20問すべてで読み直して診断が仕上がります（約1分半）。' : 'This is a <b>10-question quick reading</b>. Answer the other 10 to re-read with all 20 and complete it (about 90 seconds).'}</p><button class="btn-main qk-go"><span>${J() ? '残り10問に答えて仕上げる' : 'Answer the other 10'}</span></button></div>`;
  const _rr = renderResult;
  renderResult = function () { const r = _rr.apply(this, arguments);
    try { if (isQuick()) { const h = document.querySelector('#res .res-head') || document.querySelector('#res > *'); if (h) { h.insertAdjacentHTML('afterend', box()); document.querySelector('#res .qk-go').onclick = refine; } } } catch (e) {}
    return r; };
  if (typeof renderHall === 'function') { const _rh = renderHall;
    renderHall = function () { const r = _rh.apply(this, arguments);
      try { if (isQuick() && !document.querySelector('#hall .qk-note')) { const top = document.querySelector('#hall .hall-top'); if (top) { top.insertAdjacentHTML('afterend', box()); document.querySelector('#hall .qk-go').onclick = refine; } } } catch (e) {}
      return r; }; }
})();
