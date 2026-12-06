'use strict';
// ============================================================================
//  EGO GENESIS — Chant Quiz. A 4-choice question appears when a skill is
//  cast in the Trial Tower. General-knowledge questions live in
//  js/quiz_bank*.js (QZ); lore questions are built from the codex.
// ============================================================================
Object.assign(T.ja, {
  qzChant: '詠唱クイズ', qzBoss: 'ボスの大技を見切れ！', qzRight: '正解！', qzWrong: '不正解…', qzTime: '時間切れ…',
  qzAwake: '覚醒！威力1.5倍・SP+1・奥義+10', qzUlt: '真奥義・完全詠唱', qzUltOk: '完全詠唱！真奥義の威力1.3倍', qzUltNg: '詠唱不完全…そのまま発動', qzNormal: 'そのまま発動', qzParry: '見切った！大技を無効化', qzHit: '大技が来る！',
  qzAns: a => `答え：${a}`, qzCombo: '詠唱コンボ', qzOugi: '連携奥義', qzOugiSub: '全員で敵全体を攻撃',
  qzLore: '英霊の伝承', qzQuote: s => `「${s}」\nこの言葉を残した英霊は？`, qzRace: n => `${n}の種族は？`, qzTitle: s => `「${s}」と呼ばれる英霊は？`,
  qzElem: n => `${n}の属性は？`, qzSkill: s => `「${s}」の能力を持つ英霊は？`, qzStory: s => `${s}\n——これは誰の伝承？`,
  qzCat: { sci: '科学', geo: '地理', his: '歴史', bio: '生き物', space: '宇宙', body: '人体', word: 'ことば', food: '食', art: '芸術', ent: 'エンタメ', sport: 'スポーツ', myth: '神話', math: '数', life: '暮らし', game: 'ゲーム' },
});
Object.assign(T.en, {
  qzChant: 'Chant Quiz', qzBoss: 'Read the boss’s attack!', qzRight: 'Correct!', qzWrong: 'Wrong…', qzTime: 'Time’s up…',
  qzAwake: 'Awakened! Power ×1.5 · SP+1 · Ult +10', qzUlt: 'True Ultimate: Full Chant', qzUltOk: 'Full chant! True Ultimate ×1.3', qzUltNg: 'Chant incomplete… casting as is', qzNormal: 'Cast as normal', qzParry: 'Parried! Attack nullified', qzHit: 'The attack lands!',
  qzAns: a => `Answer: ${a}`, qzCombo: 'Chant combo', qzOugi: 'Team Ultimate', qzOugiSub: 'All allies strike every foe',
  qzLore: 'Spirit Lore', qzQuote: s => `“${s}”\nWhich spirit said this?`, qzRace: n => `What race is ${n}?`, qzTitle: s => `Which spirit is called “${s}”?`,
  qzElem: n => `What is ${n}’s element?`, qzSkill: s => `Which spirit has the ability “${s}”?`, qzStory: s => `${s}\n— Whose legend is this?`,
  qzCat: { sci: 'Science', geo: 'Geography', his: 'History', bio: 'Living things', space: 'Space', body: 'Human body', word: 'Language', food: 'Food', art: 'Arts', ent: 'Entertainment', sport: 'Sports', myth: 'Myth', math: 'Numbers', life: 'Everyday', game: 'Games' },
});

const QZ = window.QZ || (window.QZ = []);
// q(category, jaQuestion, [jaCorrect, jaWrong×3], enQuestion, [enCorrect, enWrong×3])
function q(c, jq, ja, eq, ea) { QZ.push({ c, ja: [jq, ...ja], en: [eq, ...ea] }); }

const QUIZ = (() => {
  let deck = [];
  const pick = l => l[Math.floor(Math.random() * l.length)];
  const mix = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  function general() {
    if (!deck.length) deck = mix(QZ.map((_, i) => i));
    const it = QZ[deck.pop()], v = it[lang === 'ja' ? 'ja' : 'en'];
    return { cat: T[lang].qzCat[it.c] || '', q: v[0], right: v[1], wrong: v.slice(2, 5) };
  }
  const distinct = (right, pool, n) => mix([...new Set(pool.filter(x => x && x !== right))]).slice(0, n);
  function lore() {
    const own = CHARS.filter(c => owned.has(c.id)); if (own.length < 4) return null;
    const c = pick(own), others = own.filter(x => x !== c), nm = x => L(x.name);
    const names = () => distinct(nm(c), others.map(nm), 3);
    const make = (q, right, wrong) => wrong.length === 3 ? { cat: t('qzLore'), q, right, wrong } : null;
    const kinds = [
      () => make(T[lang].qzQuote(L(c.quote).slice(0, 70) + (L(c.quote).length > 70 ? '…' : '')), nm(c), names()),
      () => make(T[lang].qzRace(nm(c)), L(c.race), distinct(L(c.race), CHARS.map(x => L(x.race)), 3)),
      () => make(T[lang].qzTitle(L(c.title)), nm(c), names()),
      () => make(T[lang].qzElem(nm(c)), L(c.element), distinct(L(c.element), CHARS.map(x => L(x.element)), 3)),
      () => make(T[lang].qzSkill(L(pick(c.skills).n)), nm(c), names()),
      () => { let s = L(c.story).split(lang === 'ja' ? '。' : '. ')[0];
        const parts = [L(c.name), ...L(c.name).split(/[・\s]/)].filter(p => p.length > 1); parts.forEach(p => { s = s.split(p).join(lang === 'ja' ? '〇〇' : '???'); });
        return make(T[lang].qzStory(s.slice(0, 90) + (s.length > 90 ? '…' : '') + (lang === 'ja' ? '。' : '.')), nm(c), names()); },
    ];
    return pick(kinds)();
  }
  function next() { return general(); }  // story questions removed by request

  // shows the quiz over the battle; resolves true / false
  function ask(mode = 'chant') {
    const Q = next(), opts = mix([Q.right, ...Q.wrong]), secs = Q.q.length > 60 ? 15 : 11;
    return new Promise(res => {
      const ov = document.createElement('div'); ov.className = `qz ${mode}`;
      ov.innerHTML = `<div class="qz-box"><p class="qz-kick">${esc(t(mode === 'boss' ? 'qzBoss' : mode === 'ult' ? 'qzUlt' : 'qzChant'))}<span>${esc(Q.cat)}</span></p>
        <div class="qz-time"><i style="animation-duration:${secs}s"></i></div>
        <p class="qz-q">${esc(Q.q).replace(/\n/g, '<br>')}</p>
        <div class="qz-opts">${opts.map((o, i) => `<button class="qz-o" data-i="${i}">${esc(o)}</button>`).join('')}</div>
        <p class="qz-res"></p></div>`;
      document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add('on')); SFX.tease(mode === 'boss' || mode === 'ult' ? 3 : 1);
      let done = false;
      const end = (ok, why, btn) => { if (done) return; done = true; clearTimeout(tm);
        ov.querySelectorAll('.qz-o').forEach(b => { b.disabled = true; if (b.textContent === Q.right) b.classList.add('right'); });
        if (btn && !ok) btn.classList.add('wrong'); ov.querySelector('.qz-time i').style.animationPlayState = 'paused';
        const r = ov.querySelector('.qz-res');
        r.innerHTML = ok ? `<b class="ok">${esc(t('qzRight'))}</b>${esc(t(mode === 'boss' ? 'qzParry' : mode === 'ult' ? 'qzUltOk' : 'qzAwake'))}`
          : `<b class="ng">${esc(t(why))}</b>${esc(T[lang].qzAns(Q.right))}<br>${esc(t(mode === 'boss' ? 'qzHit' : mode === 'ult' ? 'qzUltNg' : 'qzNormal'))}`;
        if (ok) { if (SFX.quizOk) SFX.quizOk(); else SFX.reveal(); const rc = ov.querySelector('.qz-box').getBoundingClientRect(); FX.burst(rc.left + rc.width / 2, rc.top + rc.height / 2, 40, { kind: 'star', colors: ['255,236,190', '255,210,120', '196,139,255'], speed: 420 }); FX.flash(0.3, '255,236,190'); }
        else SFX.tick(0);
        setTimeout(() => { ov.classList.remove('on'); setTimeout(() => ov.remove(), 300); res(ok); }, ok ? 1100 : 1900); };
      const tm = setTimeout(() => end(false, 'qzTime'), secs * 1000);
      ov.querySelectorAll('.qz-o').forEach(b => b.onclick = () => { SFX.tap(); end(b.textContent === Q.right, 'qzWrong', b); });
    });
  }
  return { ask, next, count: () => QZ.length };
})();
