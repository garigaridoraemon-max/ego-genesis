'use strict';
// ============================================================================
//  EGO GENESIS — 魂の相性診断 (Soul Compatibility)
//  * Soul Code: 12 phase scores + spirit id, packed into 15 characters
//  * Pair reading: code from a friend, or a friend answers on this device
// ============================================================================

Object.assign(T.ja, {
  compat: '魂の相性診断', cpTitle: '魂の相性診断', cpNeed: '相性診断には、まずあなた自身の魂の診断が必要です。', cpStartReading: '魂の診断を始める',
  cpMyCode: 'あなたのソウルコード', cpMyHint: 'このコードを相手に送ってください。相手のコードと合わせると、二人の相性がわかります。',
  cpCopy: 'コードをコピー', cpCopied: 'コピーしました', cpShareCode: 'コードを送る',
  cpEnter: '相手のソウルコードを入力', cpPlaceholder: '例）ABCDE-FGHJK-LMNPQ', cpGo: '相性を見る', cpBad: 'コードが読み取れませんでした。もう一度確かめてください。',
  cpHere: 'この端末で相手も診断する', cpHereHint: '相手にスマホを渡して、20の問いに答えてもらいます。あなたの診断結果は消えません。', cpHereBtn: '相手の診断を始める',
  cpBond: 'あなたの英霊と縁の深い英霊', cpBondHint: 'すべての英霊の中で、あなたの魂と特に響き合う3体です。',
  cpPartnerTurn: '相手の診断中',
  cpYou: 'あなた', cpThem: '相手', cpRate: '魂の相性', cpType: '二人の縁', cpShared: '共鳴する位相', cpFill: '補い合う位相', cpRadar: '二人の魂の位相',
  cpLegend: '伝承の縁', cpLegendText: (a, b) => `${a}と${b}は、伝承の中でも縁で結ばれている。物語の外でも、二つの魂は引き合うのかもしれない。`,
  cpSharedText: (x, y) => `二人とも「${x}」と「${y}」の位相が強く輝いている。同じ景色を見て、同じところで心が動く二人。`,
  cpFillText: (who, x, other) => `${who}の「${x}」が、${other}の眠れる位相をそっと照らす。足りないところを自然と補い合える関係。`,
  cpAgain: '別の相手と診断する', cpBack: '戻る', cpShareImg: '相性の画像をつくる', cpSameCode: 'それはあなた自身のコードです。相手のコードを入力してください。',
  cpShareMsg: c => `EGO GENESIS 魂の相性診断\n私のソウルコード：${c}\nゲームの「魂の相性診断」でこのコードを入力してね。`,
  cpNote: '相性診断は物語上の演出です。実際の人間関係を判定するものではありません。',
});
Object.assign(T.en, {
  compat: 'Soul Compatibility', cpTitle: 'Soul Compatibility', cpNeed: 'Take your own Soul Reading first, then you can check compatibility.', cpStartReading: 'Begin the Soul Reading',
  cpMyCode: 'Your Soul Code', cpMyHint: 'Send this code to the other person. Combine it with theirs to reveal your compatibility.',
  cpCopy: 'Copy code', cpCopied: 'Copied', cpShareCode: 'Send code',
  cpEnter: 'Enter their Soul Code', cpPlaceholder: 'e.g. ABCDE-FGHJK-LMNPQ', cpGo: 'Reveal compatibility', cpBad: 'That code could not be read. Please check it and try again.',
  cpHere: 'Read them on this device', cpHereHint: 'Hand your phone to the other person and let them answer the twenty questions. Your own result is kept.', cpHereBtn: 'Start their reading',
  cpBond: 'Spirits Bound to Yours', cpBondHint: 'Of all the Spirits, these three resonate most with your soul.',
  cpPartnerTurn: 'THEIR READING',
  cpYou: 'You', cpThem: 'Them', cpRate: 'Soul Compatibility', cpType: 'Your Bond', cpShared: 'Resonant Phases', cpFill: 'Complementary Phase', cpRadar: 'Your Two Souls',
  cpLegend: 'A Bond in Legend', cpLegendText: (a, b) => `${a} and ${b} are bound together in legend, too. Perhaps the two souls draw each other even outside the story.`,
  cpSharedText: (x, y) => `Both of you shine brightly in ${x} and ${y}. You see the same views, and are moved by the same things.`,
  cpFillText: (who, x, other) => `${who} bring ${x} that gently lights up a phase still sleeping in ${other}. Each naturally fills what the other lacks.`,
  cpAgain: 'Try with someone else', cpBack: 'Back', cpShareImg: 'Create a compatibility image', cpSameCode: 'That is your own code. Please enter the other person’s code.',
  cpShareMsg: c => `EGO GENESIS Soul Compatibility\nMy Soul Code: ${c}\nEnter this code in “Soul Compatibility” in the game.`,
  cpNote: 'Compatibility is story flavor, not a judgment of any real relationship.',
});

const CP_TYPES = {
  mirror:     { ja: ['鏡合わせの魂', '二人の魂は、まるで一枚の鏡の表と裏。言葉にしなくても通じ合い、同じ速さで歩いていける。似ているからこそ、ときどきは違う景色を見せ合うと、絆はもっと深くなる。'],
                en: ['Mirrored Souls', 'Your souls are like the two sides of a single mirror. You understand each other without words and walk at the same pace. Because you are so alike, showing each other different views now and then will deepen the bond even further.'] },
  twin:       { ja: ['共鳴する双星', '寄り添って輝く二つの星。大切にしているものが近く、一緒にいると互いの光が強くなる。安心できる居場所を、自然と分け合える二人。'],
                en: ['Resonant Twin Stars', 'Two stars that shine side by side. What you each hold dear is close, and together your light grows stronger. You naturally share a place where both of you can feel at ease.'] },
  complement: { ja: ['光と影の契り', '片方が持たないものを、もう片方が持っている。違いがあるからこそ、二人そろうと欠けた円が満ちる。互いの「当たり前」を面白がれたら、最強の相棒になる。'],
                en: ['Pact of Light and Shadow', 'What one lacks, the other has. Because you differ, together you complete an unfinished circle. If you can enjoy each other’s “normal,” you become the strongest of partners.'] },
  opposite:   { ja: ['対極の螺旋', '正反対の方向から、同じ中心へ向かって回る二つの螺旋。ぶつかることもあるが、そのたびに二人とも新しい自分を見つけていく。成長をくれる、特別な縁。'],
                en: ['Opposing Spiral', 'Two spirals turning toward the same center from opposite directions. You may clash at times, yet each time you both discover a new side of yourselves. A special bond that brings growth.'] },
  crossing:   { ja: ['交差する旅路', '違う道を歩いてきた二人の旅路が、ここで交わった。近すぎず遠すぎない距離が心地よく、話すたびに知らない世界の扉が開く。'],
                en: ['Crossing Journeys', 'Two journeys along different roads have crossed here. The distance — not too close, not too far — feels comfortable, and every conversation opens a door to a world you didn’t know.'] },
};

// ---------- Soul Code ----------
const CP_ALPHA = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const CP_KEYS = AXES.map(a => a.k);
function encodeSoul(r) {
  let bits = '';
  CP_KEYS.forEach(k => { const q = Math.max(0, Math.min(31, Math.round((r.sc[k] - 6) / 92 * 31))); bits += q.toString(2).padStart(5, '0'); });
  bits += Math.max(0, Math.min(127, parseInt(r.id, 10))).toString(2).padStart(7, '0');
  bits = bits.padEnd(70, '0');
  const idx = []; for (let i = 0; i < 70; i += 5) idx.push(parseInt(bits.slice(i, i + 5), 2));
  idx.push(idx.reduce((s, v, i) => s + v * (i + 3), 7) % 32);
  const s = idx.map(i => CP_ALPHA[i]).join('');
  return `${s.slice(0, 5)}-${s.slice(5, 10)}-${s.slice(10, 15)}`;
}
function decodeSoul(text) {
  const up = String(text || '').toUpperCase();
  const m = up.match(/([2-9A-HJ-NP-Z]{5})[\s\-–—・.]*([2-9A-HJ-NP-Z]{5})[\s\-–—・.]*([2-9A-HJ-NP-Z]{5})/);
  if (!m) return null;
  const idx = [...(m[1] + m[2] + m[3])].map(c => CP_ALPHA.indexOf(c));
  if (idx.some(i => i < 0)) return null;
  const chk = idx.slice(0, 14).reduce((s, v, i) => s + v * (i + 3), 7) % 32;
  if (chk !== idx[14]) return null;
  const bits = idx.slice(0, 14).map(i => i.toString(2).padStart(5, '0')).join('');
  const sc = {}; CP_KEYS.forEach((k, i) => sc[k] = Math.round(6 + parseInt(bits.slice(i * 5, i * 5 + 5), 2) * 92 / 31));
  const id = String(parseInt(bits.slice(60, 67), 2)).padStart(3, '0');
  if (!CHARS.find(c => c.id === id)) return null;
  const order = [...CP_KEYS].sort((a, b) => sc[b] - sc[a]);
  return { sc, order, id };
}

// ---------- scoring ----------
function cpScore(A, B) {
  let d = 0, na = 0, nb = 0, fill = 0;
  CP_KEYS.forEach(k => { const a = (A[k] - 50) / 50, b = (B[k] - 50) / 50; d += a * b; na += a * a; nb += b * b;
    fill += Math.max(0, a) * Math.max(0, -b) + Math.max(0, b) * Math.max(0, -a); });
  const sim = d / (Math.sqrt(na * nb) || 1); fill /= CP_KEYS.length;
  const mix = 0.55 * (sim + 1) / 2 + 0.45 * Math.min(1, fill / 0.2);
  const pct = Math.round(58 + 41 * Math.max(0, Math.min(1, (mix - 0.25) / 0.5)));
  const type = sim >= 0.55 ? 'mirror' : sim >= 0.2 ? 'twin' : sim <= -0.35 ? 'opposite' : fill >= 0.1 ? 'complement' : 'crossing';
  return { sim, fill, pct, type };
}
const cpLinked = (a, b) => isLinked(a.id, b.id);

// ---------- screen ----------
let partnerMode = false, cpPair = null;
(function mountCompat() {
  const sec = document.createElement('section'); sec.className = 'screen scroll'; sec.id = 's-compat';
  sec.innerHTML = `<header class="dexhead"><button class="chip" id="btn-cp-back" aria-label="Back">‹</button><h2 data-i="cpTitle"></h2></header><div class="res cp" id="cp"></div>`;
  $('#s-dex').after(sec);
  const tb = document.createElement('button'); tb.className = 'btn-ghost'; tb.id = 'btn-compat'; tb.innerHTML = '<span data-i="compat"></span>';
  $('#btn-dex').after(tb);
  const who = document.createElement('span'); who.className = 'qwho'; who.id = 'qwho'; who.dataset.i = 'cpPartnerTurn'; $('.qhead').after(who);
  tb.onclick = () => { SFX.tap(); openCompat(); };
  $('#btn-cp-back').onclick = () => { SFX.tap(); if (cpPair) { cpPair = null; renderCompatHome(); return; } if (result) { renderResult(); show('s-result'); } else goTitle(); };
  applyLang();
})();

function openCompat() { cpPair = null; renderCompatHome(); show('s-compat'); FX.setTint('#ff8fc7'); }

function renderCompatHome() {
  const box = $('#cp');
  if (!result) {
    box.innerHTML = `<section class="panel"><p>${esc(t('cpNeed'))}</p></section><div class="res-actions"><button class="btn-main" id="cp-read"><span>${esc(t('cpStartReading'))}</span></button></div>`;
    $('#cp-read').onclick = () => { SFX.select(1); newQuiz(); qi = 0; show('s-prologue'); };
    $('#s-compat').scrollTop = 0; return;
  }
  const code = encodeSoul(result), me = CHARS.find(c => c.id === result.id);
  const bonds = CHARS.filter(c => !c.secret && c.id !== me.id).map(c => ({ c, r: cpScore(result.sc, c.profile) })).sort((a, b) => b.r.pct - a.r.pct || b.r.sim - a.r.sim).slice(0, 3);
  box.innerHTML = `
    <section class="panel cp-mine"><h3>${esc(t('cpMyCode'))}</h3>
      <div class="cp-me"><div class="cp-mini">${cardHTML(me, true)}</div><p class="cp-hint">${esc(t('cpMyHint'))}</p></div>
      <p class="cp-code" id="cp-code">${esc(code)}</p>
      <div class="cp-row"><button class="btn-ghost cp-half" id="cp-copy">${esc(t('cpCopy'))}</button>${navigator.share ? `<button class="btn-ghost cp-half" id="cp-send">${esc(t('cpShareCode'))}</button>` : ''}</div>
    </section>
    <section class="panel"><h3>${esc(t('cpEnter'))}</h3>
      <input class="cp-input" id="cp-in" inputmode="text" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="40" placeholder="${esc(t('cpPlaceholder'))}">
      <p class="cp-err" id="cp-err"></p>
      <div class="res-actions" style="margin-top:6px"><button class="btn-main" id="cp-go"><span>${esc(t('cpGo'))}</span></button></div>
    </section>
    <section class="panel"><h3>${esc(t('cpHere'))}</h3><p>${esc(t('cpHereHint'))}</p>
      <div class="res-actions" style="margin-top:16px"><button class="btn-ghost" id="cp-here">${esc(t('cpHereBtn'))}</button></div></section>
    <section class="panel"><h3>${esc(t('cpBond'))}</h3><p>${esc(t('cpBondHint'))}</p>
      <div class="cp-bonds">${bonds.map(b => `<button class="cp-bond" data-id="${b.c.id}">${cardHTML(b.c, true)}<b>${b.r.pct}%</b><span>${esc(CP_TYPES[b.r.type][lang][0])}</span></button>`).join('')}</div></section>
    <p class="res-note">${esc(t('cpNote'))}<br>${esc(t('disclaimer'))}</p>`;
  hydrate(box); $('#s-compat').scrollTop = 0;
  const copy = async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(code); ok = true; } catch (e) {}
    if (!ok) { const ta = document.createElement('textarea'); ta.value = code; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, 99);
      try { ok = document.execCommand('copy'); } catch (e) {} ta.remove(); }
    if (ok) { $('#cp-copy').textContent = t('cpCopied'); setTimeout(() => { const b = $('#cp-copy'); if (b) b.textContent = t('cpCopy'); }, 1800); }
    else { const r = document.createRange(); r.selectNodeContents($('#cp-code')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  };
  $('#cp-copy').onclick = () => { SFX.tap(); copy(); };
  if ($('#cp-send')) $('#cp-send').onclick = async () => { SFX.tap(); try { await navigator.share({ text: T[lang].cpShareMsg(code) }); } catch (e) { if (e && e.name !== 'AbortError') copy(); } };
  const go = () => {
    const p = decodeSoul($('#cp-in').value);
    if (!p) { $('#cp-err').textContent = t('cpBad'); SFX.tap(); return; }
    if (encodeSoul(p) === code) { $('#cp-err').textContent = t('cpSameCode'); SFX.tap(); return; }
    $('#cp-in').blur(); SFX.select(3); revealPair(p);
  };
  $('#cp-go').onclick = go;
  $('#cp-in').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  $('#cp-in').addEventListener('input', () => { $('#cp-err').textContent = ''; });
  $('#cp-here').onclick = () => { SFX.select(1); partnerMode = true; newQuiz(); qi = 0; document.body.classList.add('partner'); show('s-quiz'); renderQ(true); };
  box.querySelectorAll('.cp-bond').forEach(b => b.onclick = () => { SFX.select(0); const ch = CHARS.find(c => c.id === b.dataset.id);
    openCharDetail(ch); });
}

// called from runAnalysis() when the partner finished on this device
function partnerDone(res) {
  partnerMode = false; document.body.classList.remove('partner');
  const p = { sc: res.sc, order: res.order, id: res.match.id };
  answers.fill(null); qi = 0;
  show('s-compat'); revealPair(p);
}

function cpRadar(A, B) {
  const S = 400, c = S / 2, R = 124, n = AXES.length;
  const pt = (i, v) => { const a = -Math.PI / 2 + i / n * Math.PI * 2; return [c + Math.cos(a) * R * v, c + Math.sin(a) * R * v]; };
  let s = `<svg class="radar" viewBox="-34 -6 468 412" role="img" aria-label="${esc(t('cpRadar'))}">`;
  [0.25, 0.5, 0.75, 1].forEach((k, j) => s += `<polygon points="${AXES.map((_, i) => pt(i, k).join(',')).join(' ')}" fill="${j === 3 ? 'rgba(20,12,40,.45)' : 'none'}" stroke="rgba(227,191,120,${j === 3 ? .55 : .2})" stroke-width="${j === 3 ? 1.4 : 1}"/>`);
  AXES.forEach((_, i) => { const [x, y] = pt(i, 1); s += `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" stroke="rgba(227,191,120,.18)"/>`; });
  const poly = sc => AXES.map((a, i) => pt(i, sc[a.k] / 100).join(',')).join(' ');
  s += `<polygon points="${poly(A)}" fill="rgba(255,214,140,.30)" stroke="#ffe2a0" stroke-width="2" stroke-linejoin="round"/>`;
  s += `<polygon points="${poly(B)}" fill="rgba(111,214,255,.26)" stroke="#8fe2ff" stroke-width="2" stroke-linejoin="round"/>`;
  AXES.forEach((a, i) => { const [x, y] = pt(i, 1.2); s += `<text x="${x}" y="${y + 5}" text-anchor="middle" font-size="${lang === 'en' ? 13 : 15}" font-weight="600" fill="#e6d9bd" font-family="${lang === 'ja' ? 'Shippori Mincho B1,serif' : 'Cinzel,serif'}">${esc(a[lang])}</text>`; });
  return s + '</svg>';
}

function pairInsight(A, B) {
  const s = k => [(A[k] - 50) / 50, (B[k] - 50) / 50];
  const shared = [...CP_KEYS].sort((x, y) => Math.min(...s(y)) - Math.min(...s(x))).slice(0, 2).map(k => AXES.find(a => a.k === k));
  let best = null; CP_KEYS.forEach(k => { const [a, b] = s(k); const v = Math.abs(a - b); if (!best || v > best.v) best = { k, v, aHigh: a > b }; });
  return { shared, fill: { ax: AXES.find(a => a.k === best.k), aHigh: best.aHigh } };
}

async function revealPair(p) {
  const me = CHARS.find(c => c.id === result.id), them = CHARS.find(c => c.id === p.id);
  const r = cpScore(result.sc, p.sc), linked = me.id !== them.id && cpLinked(me, them);
  const pct = Math.min(99, r.pct + (linked ? 4 : 0));
  cpPair = { p, r, pct, linked };
  const ins = pairInsight(result.sc, p.sc), ty = CP_TYPES[r.type][lang];
  const you = t('cpYou'), they = t('cpThem');
  const fillText = ins.fill.aHigh ? T[lang].cpFillText(you, ins.fill.ax[lang], lang === 'ja' ? they : 'them') : T[lang].cpFillText(lang === 'ja' ? they : 'They', ins.fill.ax[lang], lang === 'ja' ? you : 'you');
  const box = $('#cp');
  box.innerHTML = `
    <div class="cp-pair"><div class="cp-side"><p class="cp-who">${esc(you)}</p><div class="cp-card l">${cardHTML(me, true)}</div><p class="cp-nm">${esc(L(me.name))}</p></div>
      <div class="cp-x gild">×</div>
      <div class="cp-side"><p class="cp-who">${esc(they)}</p><div class="cp-card r">${cardHTML(them, true)}</div><p class="cp-nm">${esc(L(them.name))}</p></div></div>
    <section class="panel"><h3>${esc(t('cpRate'))}</h3><div class="reso cp-reso"><b class="gild" id="cp-pct">0</b><span>%</span></div>
      <div class="arch" style="margin-top:12px"><p class="code">${esc(t('cpType'))}</p><h4 class="gild">${esc(ty[0])}</h4></div><p>${esc(ty[1])}</p></section>
    <section class="panel"><h3>${esc(t('cpShared'))}</h3>
      <div class="cp-tags">${ins.shared.map(a => `<span style="border-color:${a.c};color:${a.c}">${esc(a[lang])}</span>`).join('')}</div>
      <p>${esc(T[lang].cpSharedText(ins.shared[0][lang], ins.shared[1][lang]))}</p></section>
    <section class="panel"><h3>${esc(t('cpFill'))}</h3>
      <div class="cp-tags"><span style="border-color:${ins.fill.ax.c};color:${ins.fill.ax.c}">${esc(ins.fill.ax[lang])}</span></div><p>${esc(fillText)}</p></section>
    ${linked ? `<section class="panel cp-legend"><h3>${esc(t('cpLegend'))}</h3><p>${esc(T[lang].cpLegendText(L(me.name), L(them.name)))}</p></section>` : ''}
    <section class="panel"><h3>${esc(t('cpRadar'))}</h3>${cpRadar(result.sc, p.sc)}
      <div class="cp-key"><span><i style="background:#ffe2a0"></i>${esc(you)}</span><span><i style="background:#8fe2ff"></i>${esc(they)}</span></div></section>
    <div class="res-actions">
      <button class="btn-main" id="cp-img"><span>${esc(t('cpShareImg'))}</span></button>
      <button class="btn-ghost" id="cp-again">${esc(t('cpAgain'))}</button>
      <button class="btn-ghost" id="cp-title">${esc(t('toTitle'))}</button>
    </div>
    <p class="res-note">${esc(t('cpNote'))}<br>${esc(t('disclaimer'))}</p>`;
  hydrate(box); $('#s-compat').scrollTop = 0;
  $('#cp-img').onclick = () => { SFX.select(3); makeCompatShare(); };
  $('#cp-again').onclick = () => { SFX.tap(); cpPair = null; renderCompatHome(); };
  $('#cp-title').onclick = () => { SFX.tap(); cpPair = null; goTitle(); };
  // reveal animation
  SFX.riser(1.6); FX.setTint(them.palette[1]);
  const el = $('#cp-pct'), t0 = performance.now(), D = 1700;
  await new Promise(done => { const step = now => { const k = Math.min(1, (now - t0) / D); el.textContent = Math.round(pct * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(step); else done(); }; requestAnimationFrame(step); });
  if (!document.body.contains(el)) return;
  SFX.reveal(); FX.flash(0.45);
  const rc = el.getBoundingClientRect();
  FX.burst(rc.left + rc.width / 2, rc.top + rc.height / 2, 140, { speed: 620, colors: ['255,236,190', '255,143,199', '143,226,255', '255,255,255'], size: 2.4, life: 1.4 });
  FX.ring(rc.left + rc.width / 2, rc.top + rc.height / 2, { speed: 900, w: 4 });
}

// ---------- compatibility share image ----------
async function makeCompatShare() {
  if (!cpPair) return;
  openModal(`<p>${esc(t('making'))}</p>`);
  try { await document.fonts.ready; } catch (e) {}
  const me = CHARS.find(c => c.id === result.id), them = CHARS.find(c => c.id === cpPair.p.id), ty = CP_TYPES[cpPair.r.type][lang];
  const Wd = 1080, Hd = 1920, cv = document.createElement('canvas'); cv.width = Wd; cv.height = Hd; const g = cv.getContext('2d');
  const JP = '"Shippori Mincho B1","Hiragino Mincho ProN",serif', CZ = 'Cinzel,serif', F = lang === 'ja' ? JP : CZ;
  g.fillStyle = '#06030f'; g.fillRect(0, 0, Wd, Hd);
  [[300, 640, 700, 'rgba(255,190,110,0.28)'], [780, 640, 700, 'rgba(110,200,255,0.26)'], [540, 1300, 800, 'rgba(255,120,190,0.22)']].forEach(([x, y, r, c]) => { const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, Wd, Hd); });
  for (let i = 0; i < 380; i++) { g.globalAlpha = Math.random() * 0.8 + 0.1; g.fillStyle = '#fff'; const s = Math.random() < 0.95 ? 1.5 : 3.2; g.fillRect(Math.random() * Wd, Math.random() * Hd, s, s); }
  g.globalAlpha = 1; FX.drawCircle(g, { x: 540, y: 1260, r: 460, prog: 1, alpha: 0.32, spin: 0, color: '255,200,220', intensity: 0.4 }, 2);
  const gold = (y0, y1) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#fffaf0'); gr.addColorStop(0.35, '#f6dc9a'); gr.addColorStop(0.55, '#b98636'); gr.addColorStop(0.75, '#fbe6b0'); gr.addColorStop(1, '#a8762c'); return gr; };
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  g.textAlign = 'center';
  g.font = `900 84px ${CZ}`; g.fillStyle = gold(60, 150); g.shadowColor = 'rgba(255,200,120,.5)'; g.shadowBlur = 30; g.fillText('EGO GENESIS', 540, 136); g.shadowBlur = 0;
  g.font = `500 32px ${F}`; g.fillStyle = '#e8dcc2'; g.fillText(lang === 'ja' ? '― 魂の相性診断 ―' : '— SOUL COMPATIBILITY —', 540, 196);
  const drawCard = async (ch, x, y, w, h, tint) => {
    const fr = g.createLinearGradient(x, y, x + w, y + h); ['#fff3cf', '#b88838', '#5a3a12', '#e9c27a', '#8a5f22', '#f8e2a6'].forEach((c, i) => fr.addColorStop(i / 5, c));
    g.shadowColor = tint; g.shadowBlur = 50; rr(x, y, w, h, 22); g.fillStyle = fr; g.fill(); g.shadowBlur = 0;
    rr(x + 12, y + 12, w - 24, h - 24, 14); g.fillStyle = '#0b0718'; g.fill();
    const ax = x + 24, ay = y + 24, aw = w - 48, ah = h - 48 - 110;
    if (ch.art) { const im = new Image(); im.src = ch.art; try { await im.decode(); const s = Math.max(aw / im.width, ah / im.height); g.save(); g.beginPath(); g.rect(ax, ay, aw, ah); g.clip();
      const pos = (ch.artPos || '50% 0%').split(' ').map(v => parseFloat(v) / 100); g.drawImage(im, ax + (aw - im.width * s) * pos[0], ay + (ah - im.height * s) * pos[1], im.width * s, im.height * s); g.restore(); } catch (e) {} }
    g.fillStyle = '#140c24'; g.fillRect(x + 20, y + h - 128, w - 40, 108); g.strokeStyle = '#d8b064'; g.lineWidth = 3; g.strokeRect(x + 24, y + h - 124, w - 48, 100);
    g.font = `500 20px ${F}`; g.fillStyle = '#d9c7a0'; g.fillText(L(ch.title), x + w / 2, y + h - 88, w - 70);
    g.font = `800 ${lang === 'ja' ? 36 : 30}px ${F}`; g.fillStyle = gold(y + h - 80, y + h - 40); g.fillText(L(ch.name), x + w / 2, y + h - 44, w - 70);
  };
  g.font = `700 30px ${F}`; g.fillStyle = '#ffe2a0'; g.fillText(t('cpYou'), 290, 268); g.fillStyle = '#8fe2ff'; g.fillText(t('cpThem'), 790, 268);
  await drawCard(me, 70, 290, 440, 616, 'rgba(255,200,120,.6)');
  await drawCard(them, 570, 290, 440, 616, 'rgba(110,200,255,.6)');
  g.font = `900 92px ${CZ}`; g.fillStyle = gold(560, 660); g.shadowColor = 'rgba(255,150,200,.8)'; g.shadowBlur = 30; g.fillText('×', 540, 640); g.shadowBlur = 0;
  g.font = `500 30px ${F}`; g.fillStyle = '#e3bf78'; g.fillText(t('cpRate'), 540, 1010);
  g.font = `900 190px ${CZ}`; g.fillStyle = gold(1040, 1200); g.shadowColor = 'rgba(255,190,140,.6)'; g.shadowBlur = 40; g.fillText(`${cpPair.pct}`, 500, 1196); g.shadowBlur = 0;
  const wNum = g.measureText(`${cpPair.pct}`).width; g.font = `700 64px ${CZ}`; g.fillStyle = '#f8e7b8'; g.textAlign = 'left'; g.fillText('%', 500 + wNum / 2 + 10, 1196); g.textAlign = 'center';
  g.font = `500 28px ${F}`; g.fillStyle = '#e3bf78'; g.fillText(t('cpType'), 540, 1290);
  g.font = `800 66px ${F}`; g.fillStyle = gold(1310, 1380); g.fillText(ty[0], 540, 1372, 980);
  // wrap description
  g.font = `500 ${lang === 'ja' ? 30 : 28}px ${F}`; g.fillStyle = '#e9dfc8';
  const words = lang === 'ja' ? [...ty[1]] : ty[1].split(' '), lines = []; let line = '';
  words.forEach(w => { const test = line + (lang === 'ja' || !line ? '' : ' ') + w; if (g.measureText(test).width > 900 && line) { lines.push(line); line = w; } else line = test; }); if (line) lines.push(line);
  lines.slice(0, 5).forEach((ln, i) => g.fillText(ln, 540, 1460 + i * 52));
  const ins = pairInsight(result.sc, cpPair.p.sc);
  g.font = `700 30px ${F}`; ins.shared.forEach((a, i) => { const x = i ? 680 : 400, y = 1790; g.strokeStyle = a.c; g.lineWidth = 2.5; rr(x - 120, y - 44, 240, 62, 31); g.stroke(); g.fillStyle = a.c; g.fillText(a[lang], x, y); });
  g.font = `500 22px ${F}`; g.fillStyle = 'rgba(232,220,194,.6)'; g.fillText(t('cpShared'), 540, 1720);
  g.font = `500 22px ${F}`; g.fillStyle = 'rgba(232,220,194,.55)'; g.fillText(lang === 'ja' ? '#エゴジェネシス  ※創作エンターテインメントです' : '#EGOGENESIS  · entertainment fiction', 540, 1892);
  let url; try { url = cv.toDataURL('image/png'); } catch (e) { url = null; }
  openModal(url ? `<p class="gild" style="font-size:18px;font-weight:800;letter-spacing:.2em">${esc(t('shareTitle'))}</p><img src="${url}" alt="${esc(t('shareTitle'))}"><p>${esc(t('shareHow'))}</p>${typeof SHARE !== 'undefined' ? SHARE.html() : ''}<button class="btn-ghost" id="mclose">${esc(t('close'))}</button>`
                  : `<p>Error</p><button class="btn-ghost" id="mclose">${esc(t('close'))}</button>`);
  if (url && typeof SHARE !== 'undefined') SHARE.wire(cv, SHARE.compatText(me, them, Array.isArray(ty) ? ty[0] : ty));
}
