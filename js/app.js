/* EGO GENESIS — main game flow */
'use strict';
// (top-level scope is shared with compat.js)
const $ = s => document.querySelector(s);
const wait = ms => new Promise(r => setTimeout(r, ms));
const ROMAN = n => { const m = [[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']]; let s = ''; for (const [v, r] of m) while (n >= v) { s += r; n -= v; } return s; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
// a spirit's name for headings: break only at the ・ between given and family name, never mid-word
const escNm = s => esc(s).replace(/・/g, '・<wbr>');
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
                set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

// ---------- i18n ----------
const T = {
 ja:{ tap:'画面に触れて、魂を目覚めさせる', sound:'音ありでのプレイがおすすめです', sound2:'BGMと効果音で、戦いがもっと熱くなります。iPhoneはマナーモード（消音）を解除して、音量を上げてお楽しみください。', pre:'魂は、形を持つ。', sub:'エゴ・ジェネシス ― 魂の創世記', start:'魂の診断を始める', dex:'英霊図鑑',
  disclaimer:'本作は創作エンターテインメントです。科学的・医学的な性格診断ではありません。',
  p1:'この世界のすべての魂には、ひとつの「英霊」が宿っている。', p2:'二十の問いに答え、あなたの魂の十二の位相を明かすとき――', p3:'眠れる英霊は、あなたの呼び声に応える。', begin:'問いを受ける',
  analyzing:'魂の位相を解析中', summonHint:'魔法陣に触れ、英霊を召喚せよ', flipHint:'カードに触れて、真名を開く', skip:'スキップ',
  q:'第', qs:'の問い', resonance:'魂の共鳴率', yourSoul:'あなたの魂の位相', archetype:'魂の型', traits:'際立つ位相', shadow:'眠れる位相',
  profile:'英霊の記録', race:'種族', element:'属性', rarity:'等級', personality:'性格', story:'伝承', skills:'能力', share:'共有用の画像をつくる', again:'診断をやり直す', toTitle:'タイトルへ',
  awakened:'英霊、顕現', pending:'ILLUSTRATION<br>IN PRODUCTION<small>原画制作中</small>',
  artNote:'※ このキャラクターの原画は制作待ちです。生成済みでない画像は表示していません。',
  resNote:'診断結果は物語上の演出です。あなたの価値や能力を判定するものではありません。',
  viewArt:'カードをタップすると原画を表示します', shareTitle:'共有用画像', shareHow:'画像を長押しして「写真に保存」または「共有」を選んでください。', close:'閉じる', making:'画像を生成中…',
  dexLocked:'未契約', owned:'契約済み', notYet:'まだ契約していません。診断を受けて召喚しましょう。', soulcode:'SOUL CODE',
  shadowText:n=>`「${n}」の位相は、まだ静かに眠っている。それは欠落ではなく、いつか目覚める余白である。`,
  archFmt:(a,b)=>a+b },
 en:{ tap:'Touch the screen to awaken your soul', sound:'Best played with sound on', sound2:'Music and sound effects make every battle hit harder. On iPhone, turn off Silent Mode and turn the volume up.', pre:'Every soul has a shape.', sub:'Genesis of the Soul', start:'Begin the Soul Reading', dex:'Codex of Spirits',
  disclaimer:'A work of entertainment fiction — not a scientific or medical personality test.',
  p1:'In this world, every soul is home to a single Spirit.', p2:'Answer twenty questions, reveal the twelve phases of your soul —', p3:'and the sleeping Spirit will answer your call.', begin:'Receive the Questions',
  analyzing:'Reading your soul’s phases', summonHint:'Touch the circle to summon your Spirit', flipHint:'Touch the card to reveal its true name', skip:'SKIP',
  q:'Question ', qs:'', resonance:'Soul Resonance', yourSoul:'The Phases of Your Soul', archetype:'Soul Archetype', traits:'Radiant Phases', shadow:'Dormant Phase',
  profile:'Spirit Chronicle', race:'Race', element:'Element', rarity:'Rarity', personality:'Personality', story:'Legend', skills:'Abilities', share:'Create a share image', again:'Take the reading again', toTitle:'Back to title',
  awakened:'SPIRIT AWAKENED', pending:'ILLUSTRATION<br>IN PRODUCTION<small>artwork pending</small>',
  artNote:'* This character’s illustration is still in production. No image is shown in place of art that has not been created.',
  resNote:'Results are story flavor, not a judgment of your worth or ability.',
  viewArt:'Tap the card to view the full illustration', shareTitle:'Share image', shareHow:'Press and hold the image, then choose “Save to Photos” or “Share”.', close:'Close', making:'Creating image…',
  dexLocked:'Unbound', owned:'Bound', notYet:'Not yet bound. Take the reading and summon a Spirit.', soulcode:'SOUL CODE',
  shadowText:n=>`Your ${n} phase still sleeps. It is not a lack — it is room for what will one day awaken.`,
  archFmt:(a,b)=>a+' '+b },
};
const TRAIT = {
 pa:['心に灯した火を、決して絶やさない。思い立った瞬間に世界を動かし始める推進力の持ち主。','You never let the fire inside you die. The moment you decide, the world begins to move.'],
 se:['嵐の只中でも凪いでいられる。あなたの静けさは、周囲の者にとっての避難所になる。','You stay still at the heart of the storm, and your calm becomes a refuge for others.'],
 em:['他者の痛みを、言葉より先に感じ取る。その優しさは時に、どんな魔法よりも強い。','You sense pain before it is spoken. Your kindness is at times stronger than any spell.'],
 lo:['混沌の中に理を見出す。あなたの冷静な分析は、仲間を幾度も救うだろう。','You find order within chaos; your clear reasoning will save your companions many times.'],
 im:['見えないものを見る目を持つ。現実の向こうに、まだ誰も知らない景色を描ける。','You see what others cannot, painting landscapes beyond the edge of the real.'],
 di:['積み重ねることの尊さを知っている。揺るがぬ規律が、あなたを鋼に変える。','You know the worth of steady effort; unwavering discipline forges you into steel.'],
 fr:['誰の地図にも従わない。自分だけの風を読み、自分だけの空を飛ぶ。','You follow no one’s map. You read your own wind and fly your own sky.'],
 ha:['人と人とを結ぶ糸を紡ぐ。あなたのいる場所には、自然と温かな輪が生まれる。','You weave the threads between people; warm circles form wherever you are.'],
 am:['頂を見据え、迷わず登る。あなたの意志は、やがて国さえ動かすかもしれない。','You fix your eyes on the summit and climb without doubt. Your will may one day move kingdoms.'],
 in:['心の深淵を恐れずに覗き込む。己を知る者だけが持つ、静かな強さがある。','You gaze unafraid into your own depths — the quiet strength of one who knows themself.'],
 cu:['「なぜ」を決して手放さない。未知への渇望が、あなたを星の果てまで連れていく。','You never let go of “why.” Your thirst for the unknown will carry you to the edge of the stars.'],
 de:['誰かのために、自分を捧げられる。その献身は、闇夜を照らす白銀の灯火。','You can give yourself for another; your devotion is a silver lamp in the dark.'],
};

let lang = store.get('eg_lang', (navigator.language || 'ja').startsWith('ja') ? 'ja' : 'en');
const t = k => T[lang][k];
const L = o => (o && typeof o === 'object') ? o[lang] : o;
let answers = new Array(Q.length).fill(null), qi = 0, busy = false, result = store.get('eg_result', null);
let owned = new Set(store.get('eg_owned', []));
// secret spirits (ids starting with 'S') live in the same set but never count toward the 100
Object.defineProperty(owned, 'size', { get() { let n = 0; for (const id of this) if (id[0] !== 'S') n++; return n; } });

function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i]').forEach(el => { const v = t(el.dataset.i); if (typeof v === 'string') el.textContent = v; });
  $('#btn-lang').textContent = lang === 'ja' ? 'EN' : '日本語';
  if ($('#s-quiz').classList.contains('on')) renderQ(false);
  if ($('#s-result').classList.contains('on') && result) renderResult();
  if ($('#s-dex').classList.contains('on')) renderDex();
}

// ---------- screen manager ----------
let cur = 's-boot';
const BGM_OF = { 's-title': 'title', 's-dex': 'title', 's-compat': 'title', 's-prologue': 'quiz', 's-quiz': 'quiz', 's-analyze': 'build', 's-summon': 'summon', 's-result': 'result', 's-hall': 'hall' };
function show(id) { if (cur === id) return; if (BGM_OF[id]) SFX.bgm(BGM_OF[id]); if (id !== 's-summon') { FX.orbit(null); FX.lines = 0; FX.dim = 0; $('#s-summon').classList.remove('cine'); } $('#' + cur).classList.remove('on'); $('#' + id).classList.add('on'); cur = id; if (typeof SCENE !== 'undefined') SCENE.screen(id); if (id === 's-result' || id === 's-dex') $('#' + id).scrollTop = 0; }

// ---------- tween ----------
function tween(obj, key, to, ms, ease = x => 1 - Math.pow(1 - x, 3)) { const from = obj[key], t0 = performance.now();
  return new Promise(res => { const step = now => { const k = Math.min(1, (now - t0) / ms); obj[key] = from + (to - from) * ease(k); if (k < 1) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); }); }

// ---------- sigil canvas (procedural magic circle, used as UI ornament) ----------
function paintSigil(cv, color = '255,214,140', alpha = 1) {
  const r = cv.getBoundingClientRect(), s = Math.max(60, Math.round((r.width || 200) * Math.min(devicePixelRatio || 1, 2)));
  cv.width = cv.height = s; const g = cv.getContext('2d');
  FX.drawCircle(g, { x: s / 2, y: s / 2, r: s * 0.47, prog: 1, alpha, spin: 0, color, intensity: 0.4 }, 1.3);
}
function hydrate(root) { root.querySelectorAll('canvas[data-sigil]').forEach(c => paintSigil(c, c.dataset.sigil || undefined, +(c.dataset.a || 1))); }

// ---------- card markup ----------
const nameSize = n => { const w = [...n].reduce((s, c) => s + (c.charCodeAt(0) > 255 ? 1 : 0.62), 0); return Math.min(6.8, 62 / Math.max(1, w)).toFixed(2); };
function cardHTML(ch, small) {
  const art = ch.art ? `<img src="${esc(small && ch.thumb ? ch.thumb : ch.art)}" alt="${esc(L(ch.name))}" decoding="async" style="object-position:${esc(ch.artPos || '50% 30%')}">` : `<div class="pending"><canvas data-sigil="200,170,255"></canvas><p>${t('pending')}</p></div>`;
  const corners = ['tl','tr','bl','br'].map(c => `<svg class="corner ${c}" viewBox="0 0 100 100"><use href="#filigree"/></svg>`).join('');
  return `<div class="card"><div class="card-in">
    <div class="card-art">${art}</div>
    ${corners}
    <div class="cost">${ch.stats.cost}</div><div class="rar rar-${esc(ch.rarity)}">${esc(ch.rarity)}</div>
    <div class="plate"><p class="ttl">${esc(L(ch.title))}</p><p class="nm gild" style="font-size:${nameSize(L(ch.name))}cqw">${esc(L(ch.name))}</p><p class="en">${esc(lang === 'ja' ? ch.name.en.toUpperCase() : ch.race.en.toUpperCase())}</p></div>
    <div class="gem atk">${ch.stats.atk}</div><div class="gem hp">${ch.stats.hp}</div>
  </div><div class="foil"></div><div class="glint"></div></div>`;
}
const backHTML = () => `<div class="back"><div class="card-in"><canvas data-sigil="255,214,140"></canvas><div class="bk-t gild">EGO GENESIS</div></div></div>`;

// ---------- scoring: 12-axis soul analysis ----------
function analyze() {
  const raw = {}, mx = {}, mn = {}; AXES.forEach(a => { raw[a.k] = 0; mx[a.k] = 0; mn[a.k] = 0; });
  Q.forEach((q, i) => {
    AXES.forEach(a => { const ws = q[2].map(o => o[2][a.k] || 0); mx[a.k] += Math.max(...ws); mn[a.k] += Math.min(...ws); });
    const pick = answers[i]; if (pick != null) for (const [k, w] of Object.entries(q[2][pick][2])) raw[k] += w;
  });
  const norm = {}; AXES.forEach(a => norm[a.k] = (raw[a.k] - mn[a.k]) / Math.max(1, mx[a.k] - mn[a.k]));
  const vals = Object.values(norm), mean = vals.reduce((s, v) => s + v, 0) / vals.length;
  const sd = Math.sqrt(vals.reduce((s, v) => s + (v - mean) ** 2, 0) / vals.length) || 1;
  const sc = {}; AXES.forEach(a => sc[a.k] = Math.round(Math.max(6, Math.min(98, 52 + (norm[a.k] - mean) / sd * 19))));
  // character match: cosine similarity of centered profiles
  const ranked = CHARS.filter(ch => !ch.secret).map(ch => { let d = 0, nu = 0, nc = 0; AXES.forEach(a => { const u = sc[a.k] - 50, c = ch.profile[a.k] - 50; d += u * c; nu += u * u; nc += c * c; });
    const sim = d / (Math.sqrt(nu * nc) || 1); return { id: ch.id, sim, pct: Math.round(58 + 41 * (sim + 1) / 2) }; }).sort((a, b) => b.sim - a.sim);
  // personality first: the spirit whose profile is closest to yours wins. Only when several are practically tied
  // (within 0.02) does a small offset pick the rarer-matched one, so every Spirit can still appear.
  const near = ranked.filter(r => r.sim >= ranked[0].sim - 0.02);
  if (near.length > 1 && typeof MATCH_BIAS !== 'undefined') near.sort((a, b) => (b.sim + (MATCH_BIAS[b.id] || 0)) - (a.sim + (MATCH_BIAS[a.id] || 0))), ranked[0] = near[0];
  const order = AXES.map(a => a.k).sort((a, b) => sc[b] - sc[a]);
  return { sc, order, match: ranked[0] };
}

// ---------- radar chart ----------
function radarSVG(sc, opt = {}) {
  const S = 400, c = S / 2, R = opt.labels === false ? 180 : 124, n = AXES.length;
  const pt = (i, v) => { const a = -Math.PI / 2 + i / n * Math.PI * 2; return [c + Math.cos(a) * R * v, c + Math.sin(a) * R * v]; };
  let s = `<svg class="radar" viewBox="${opt.labels === false ? '0 0 400 400' : '-34 -6 468 412'}" role="img" aria-label="${esc(t('yourSoul'))}"><defs>
    <radialGradient id="rf" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff3cf" stop-opacity=".55"/><stop offset="1" stop-color="#8b6cff" stop-opacity=".35"/></radialGradient>
    <filter id="rg"><feGaussianBlur stdDeviation="4"/></filter></defs>`;
  [0.25, 0.5, 0.75, 1].forEach((k, j) => s += `<polygon points="${AXES.map((_, i) => pt(i, k).join(',')).join(' ')}" fill="${j === 3 ? 'rgba(20,12,40,.45)' : 'none'}" stroke="rgba(227,191,120,${j === 3 ? .55 : .2})" stroke-width="${j === 3 ? 1.4 : 1}"/>`);
  AXES.forEach((_, i) => { const [x, y] = pt(i, 1); s += `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" stroke="rgba(227,191,120,.18)"/>`; });
  const poly = AXES.map((a, i) => pt(i, (sc[a.k] || 0) / 100).join(',')).join(' ');
  s += `<polygon class="rp" points="${poly}" fill="url(#rf)" stroke="#fff1c8" stroke-width="2" filter="url(#rg)" opacity=".7"/>`;
  s += `<polygon class="rp" points="${poly}" fill="url(#rf)" stroke="#fff6dc" stroke-width="1.6" stroke-linejoin="round"/>`;
  AXES.forEach((a, i) => { const [x, y] = pt(i, (sc[a.k] || 0) / 100); s += `<circle cx="${x}" cy="${y}" r="3.6" fill="${a.c}" stroke="#fff" stroke-width="1"/>`; });
  if (opt.labels !== false) AXES.forEach((a, i) => { const [x, y] = pt(i, 1.22); const big = opt.top && opt.top.includes(a.k);
    s += `<text x="${x}" y="${y - 2}" text-anchor="middle" font-size="${(big ? 17 : 15) - (lang === 'en' ? 2 : 0)}" font-weight="${big ? 800 : 600}" fill="${big ? a.c : '#e6d9bd'}" font-family="${lang === 'ja' ? 'Shippori Mincho B1,serif' : 'Cinzel,serif'}">${esc(a[lang])}</text>
      <text x="${x}" y="${y + 16}" text-anchor="middle" font-size="12" fill="rgba(232,220,194,.6)" font-family="Cinzel,serif">${sc[a.k] ?? ''}</text>`; });
  return s + '</svg>';
}

// ---------- BOOT ----------
const bootSig = document.createElement('canvas'); bootSig.dataset.sigil = '255,214,140'; $('.boot-sigil').appendChild(bootSig);
FX.init($('#sky')); SCENE.init();
requestAnimationFrame(() => hydrate($('#s-boot')));
applyLang();
$('#s-boot').addEventListener('click', async () => {
  SFX.init(); SFX.padStart(); SFX.select(0); FX.flash(0.5);
  $('#btn-mute').classList.toggle('off', SFX.muted);
  goTitle();
}, { once: true });

async function goTitle() {
  show('s-title'); FX.setTint('#7b5cff');
  const c = FX.circle({ x: FX.W / 2, y: FX.H * 0.4, r: Math.min(FX.W, FX.H) * 0.46, alpha: 0.42, spin: 0.06, prog: 0 });
  tween(c, 'prog', 1, 3200);
  const l = document.querySelectorAll('.logo span'); l.forEach(s => { if (!s.querySelector('.sheen')) { const sh = document.createElement('span'); sh.className = 'sheen'; sh.textContent = s.textContent; sh.setAttribute('aria-hidden', 'true'); s.appendChild(sh); } });
}
addEventListener('resize', () => { const c = FX.circleObj; if (c) { c.x = FX.W / 2; c.y = cur === 's-title' ? FX.H * 0.4 : FX.H * 0.5; } });

$('#btn-lang').onclick = () => { lang = lang === 'ja' ? 'en' : 'ja'; store.set('eg_lang', lang); SFX.tap(); applyLang(); };
$('#btn-mute').onclick = () => { const m = SFX.toggle(); $('#btn-mute').classList.toggle('off', m); };
$('#btn-start').onclick = async () => { SFX.select(1); newQuiz(); qi = 0; const c = FX.circleObj; if (c) tween(c, 'alpha', 0, 1200); show('s-prologue'); };
$('#btn-begin').onclick = () => { SFX.select(2); FX.circle(null); show('s-quiz'); renderQ(true); };
$('#btn-dex').onclick = () => { SFX.tap(); renderDex(); show('s-dex'); };
$('#btn-dex-back').onclick = () => { SFX.tap(); show(result ? 's-result' : 's-title'); if (result) renderResult(); };

// ---------- QUIZ ----------
function renderQ(anim = true) {
  const q = Q[qi];
  $('#qnum').textContent = `${ROMAN(qi + 1)} / ${ROMAN(Q.length)}`;
  $('#qbar').style.transform = `scaleX(${qi / Q.length})`;
  const lab = $('#qlabel'), tx = $('#qtext');
  lab.textContent = lang === 'ja' ? `${t('q')}${ROMAN(qi + 1)}${t('qs')}` : `QUESTION ${ROMAN(qi + 1)}`;
  tx.textContent = lang === 'ja' ? q[0] : q[1];
  if (anim) { [lab, tx].forEach(e => { e.classList.remove('swap'); void e.offsetWidth; e.classList.add('swap'); }); }
  $('#opts').innerHTML = q[2].map((o, i) => `<button class="opt${answers[qi] === i ? ' pick' : ''}" data-i="${i}" data-n="${'ⅠⅡⅢⅣ'[i]}">${esc(lang === 'ja' ? o[0] : o[1])}</button>`).join('');
  $('#opts').querySelectorAll('.opt').forEach((b, i) => { if (anim) setTimeout(() => b.classList.add('in'), 250 + i * 90); else b.classList.add('in'); b.onclick = e => pick(i, b, e); });
  $('#btn-back').style.visibility = qi > 0 ? 'visible' : 'hidden';
}
async function pick(i, el, e) {
  if (busy) return; busy = true; answers[qi] = i;
  el.classList.add('pick'); SFX.answer(i, qi);
  const w = Q[qi][2][i][2], top = Object.keys(w).sort((a, b) => w[b] - w[a])[0], ax = AXES.find(a => a.k === top);
  FX.setTint(ax.c);
  const n = parseInt(ax.c.slice(1), 16), col = `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
  FX.burst(e.clientX || FX.W / 2, e.clientY || FX.H / 2, 38, { speed: 380, colors: [col, '255,236,190', '255,255,255'], size: 2.2, life: 0.9 });
  $('#qbar').style.transform = `scaleX(${(qi + 1) / Q.length})`;
  if ((qi + 1) % 5 === 0 && qi < Q.length - 1) { FX.ring(FX.W / 2, FX.H * 0.5, { speed: 900, w: 4, c: col }); const qb = $('#qbar'); qb.classList.remove('lvl'); void qb.offsetWidth; qb.classList.add('lvl'); }
  await wait(420);
  $('#opts').querySelectorAll('.opt').forEach((b, k) => { if (b !== el) b.classList.add('fade'); });
  await wait(260);
  if (qi < Q.length - 1) { qi++; SFX.page(); renderQ(true); busy = false; }
  else { busy = false; runAnalysis(); }
}
$('#btn-back').onclick = () => { if (busy || qi === 0) return; SFX.tap(); qi--; renderQ(true); };

// ---------- ANALYSIS ----------
async function runAnalysis() {
  if (typeof ritualMode !== 'undefined' && ritualMode) { ritualDone(); return; }
  const res = analyze(); show('s-analyze'); FX.setTint('#8b6cff');
  const box = $('#an-radar'), cur = {}; AXES.forEach(a => cur[a.k] = 0);
  const t0 = performance.now(), D = 2600;
  await new Promise(done => { const step = now => { const k = Math.max(0, Math.min(1, (now - t0) / D)), e = 1 - Math.pow(1 - k, 3);
    AXES.forEach((a, i) => cur[a.k] = Math.round(res.sc[a.k] * Math.min(1, e * 1.3 - i * 0.02)));
    box.innerHTML = radarSVG(cur, { labels: false });
    $('#an-axis').textContent = AXES[Math.floor(k * 11.99)][lang === 'ja' ? 'ja' : 'en'].toUpperCase();
    if (k < 1) requestAnimationFrame(step); else done(); }; requestAnimationFrame(step); });
  await wait(700);
  if (typeof partnerMode !== 'undefined' && partnerMode) { partnerDone(res); return; }
  result = { sc: res.sc, order: res.order, id: res.match.id, pct: res.match.pct, at: Date.now() };
  store.set('eg_result', result);
  startSummon();
}

// ---------- SUMMON ----------
let skipFlag = false, summoning = false;
let summonId = null, summonAfter = null;   // set by the collection system to summon a specific spirit
const summonTarget = () => summonId || result.id;
function startSummon() {
  { const ch = CHARS.find(x => x.id === summonTarget()); if (ch.art) { const im = new Image(); im.src = ch.art; } }
  show('s-summon'); SFX.bgm('summon'); FX.orbit(null); skipFlag = false; summoning = false;
  $('#sm-stage').innerHTML = ''; $('#sm-flip').classList.remove('show'); $('#sm-hint').style.display = '';
  const c = FX.circle({ x: FX.W / 2, y: FX.H * 0.5, r: Math.min(FX.W * 0.46, FX.H * 0.3), alpha: 0.55, spin: 0.12, prog: 0, intensity: 0.1 });
  tween(c, 'prog', 0.18, 1400);
  const go = () => { $('#s-summon').removeEventListener('click', go); summonSequence(); };
  setTimeout(() => $('#s-summon').addEventListener('click', go), 400);
}
const sleep = ms => skipFlag ? Promise.resolve() : wait(ms);
const RORD = ['RARE', 'EPIC', 'LEGEND', 'GENESIS', 'SECRET'], RRGB = ['111,183,255', '192,123,255', '255,200,97', '255,190,250', '150,90,255'];
const PRISM = ['255,170,235', '160,235,255', '255,244,190', '200,170,255', '170,255,210', '255,255,255'];
const CUTIN = { ja: { LEGEND: ['伝説降臨', 'A LEGEND AWAKENS'], GENESIS: ['創世降臨', 'GENESIS DESCENDS'], SECRET: ['禁忌開封', 'A SECRET UNSEALED'] }, en: { LEGEND: ['A LEGEND AWAKENS', '伝説降臨'], GENESIS: ['GENESIS DESCENDS', '創世降臨'], SECRET: ['A SECRET UNSEALED', '禁忌開封'] } };
function cine(on) { const sc = $('#s-summon'); if (!sc.querySelector('.cine-t')) sc.insertAdjacentHTML('afterbegin', '<div class="cine-t"></div><div class="cine-b"></div>'); sc.classList.toggle('cine', on); }
async function summonSequence() {
  if (summoning) return; summoning = true;
  $('#sm-hint').style.display = 'none'; SFX.padStop(); cine(true);
  const c = FX.circleObj; SFX.riser(3.2);
  if (typeof SPR !== 'undefined') { const z = Math.min(FX.W, 460); SPR.play('circle', c.x, c.y + z * 0.06, { size: z * 1.05, dur: 3.3, a: 0.8 }); }
  tween(c, 'prog', 1, 1800); tween(c, 'alpha', 1, 1200); tween(c, 'intensity', 1, 3000); tween(c, 'spin', 0.9, 3000, x => x * x);
  tween(FX, 'lines', 0.35, 1200);
  await sleep(700); FX.gather = 1; FX.shake(3);
  await sleep(1300); tween(FX, 'pillar', 0.6, 1100, x => x * x); FX.shake(6); tween(FX, 'lines', 1.2, 900);
  await sleep(900);
  // the hold: a breath of darkness before the blast
  FX.gather = 0; FX.lines = 0; tween(FX, 'dim', 0.9, 220);
  await sleep(380); FX.dim = 0;
  // climax
  FX.flash(1.2); FX.shake(28); SFX.impact();
  if (typeof SPR !== 'undefined') { SPR.play('u_light', c.x, c.y, { size: Math.min(FX.W, 460) * 1.4, dur: 1 }); SPR.play('u_water', c.x, c.y, { size: Math.min(FX.W, 460), dur: 0.9, delay: 0.08, a: 0.7 }); }
  FX.ring(c.x, c.y, { speed: 1600, w: 10, life: 1.1 }); FX.ring(c.x, c.y, { speed: 900, w: 4, life: 1.4, c: '200,170,255' }); FX.ring(c.x, c.y, { speed: 2400, w: 16, life: 0.8, c: '255,255,255' });
  FX.burst(c.x, c.y, 300, { speed: 1000, colors: ['255,236,190', '255,255,255', '200,170,255', '255,200,120'], size: 2.6, life: 1.6, drag: 1.4 });
  FX.burst(c.x, c.y, 60, { speed: 700, colors: ['255,255,255', '255,236,190'], size: 2.4, life: 1.6, kind: 'star', drag: 1.6 });
  FX.pillar = 1; tween(FX, 'pillar', 0, 1800); tween(c, 'alpha', 0.35, 1600); tween(c, 'spin', 0.15, 2000);
  const ch = CHARS.find(x => x.id === summonTarget()), top = RORD.indexOf(ch.rarity);
  if (ch.art) { const im = new Image(); im.src = ch.art; try { await im.decode(); } catch (e) {} }
  const st = $('#sm-stage');
  const word = ch.rarity.split('').map((l, i) => `<span style="--i:${i}">${esc(l)}</span>`).join('');
  st.innerHTML = `<div class="rarity-burst r-${ch.rarity}">${word}<small>${esc(t('awakened'))}</small></div>
    <div class="rays r-${ch.rarity}"></div><div class="drop r-${ch.rarity}"><div class="flipper"><div class="face">${backHTML()}</div><div class="face front">${cardHTML(ch)}<i class="holo"></i></div></div></div>`;
  hydrate(st);
  const drop = st.querySelector('.drop'); drop.classList.add('fall');
  await wait(skipFlag ? 200 : 1500); drop.classList.remove('fall'); drop.style.opacity = 1; drop.classList.add('idle');
  FX.burst(FX.W / 2, drop.getBoundingClientRect().bottom, 50, { speed: 380, colors: ['255,236,190', '255,255,255'], size: 1.8, life: 0.8, up: 120 });
  // rarity tease: the sealed card's glow climbs blue → violet → gold → rainbow
  let queued = false; const early = () => { queued = true; }; drop.addEventListener('click', early);
  if (!skipFlag) await wait(350);
  for (let s = 0; s <= top; s++) {
    drop.dataset.glow = RORD[s]; drop.classList.remove('pulse'); void drop.offsetWidth; drop.classList.add('pulse'); SFX.tease(s);
    const r = drop.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    FX.burst(cx, cy, 40 + s * 50, { speed: 300 + s * 180, colors: s >= 3 ? PRISM : [RRGB[s], '255,255,255'], size: 2.2, life: 1 });
    FX.burst(cx, cy, 8 + s * 8, { speed: 260 + s * 100, colors: s >= 3 ? PRISM : [RRGB[s], '255,255,255'], size: 2, life: 1.1, kind: 'star' });
    if (s) { FX.ring(cx, cy, { speed: 700 + s * 300, w: 3 + s * 2, c: RRGB[s], prism: s >= 3 }); FX.shake(3 + s * 4); FX.flash(0.15 + s * 0.12, s >= 3 ? '255,230,255' : RRGB[s]); }
    if (typeof SPR !== 'undefined') SPR.play('star', cx, cy, { size: 150 + s * 50, dur: 0.75, a: 0.9 });
    FX.setTint(s === 5 ? '#e8a838' : s === 4 ? '#7a3cff' : s >= 3 ? '#ff9bf0' : ['#3f7fff', '#9b5cff', '#ffb347'][s]);
    await wait(skipFlag ? 120 : (s < top ? 640 : 380));
  }
  // confirmed-rarity cut-in for LEGEND / GENESIS
  if (top >= 2) {
    const big = top >= 3, [w1, w2] = CUTIN[lang === 'ja' ? 'ja' : 'en'][ch.rarity];
    const ci = document.createElement('div'); ci.className = `cutin c-${ch.rarity}`; ci.innerHTML = `<div class="ci-band"><b>${esc(w1)}</b><small>${esc(w2)}</small></div>`;
    $('#s-summon').appendChild(ci); SFX.cutin(big); FX.shake(big ? 18 : 10);
    setTimeout(() => { FX.flash(big ? 0.7 : 0.45, big ? '255,235,255' : '255,225,160'); FX.burst(FX.W / 2, FX.H / 2, big ? 200 : 120, { speed: 1100, colors: big ? PRISM : ['255,214,140', '255,255,255'], size: 2.4, life: 1.2, drag: 1 }); }, 350);
    await wait(skipFlag ? 500 : (big ? 2000 : 1500)); ci.classList.add('out'); setTimeout(() => ci.remove(), 500);
  }
  drop.removeEventListener('click', early);
  $('#sm-flip').classList.add('show');
  const flip = async () => { drop.removeEventListener('click', flip); $('#sm-flip').classList.remove('show');
    drop.classList.add('flipped'); SFX.roll(0.5); FX.setTint(ch.palette[1]); cine(false);
    await wait(550); SFX.fanfare(ch.rarity); st.querySelector('.rays').classList.add('on'); drop.classList.add('boom');
    const r = drop.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const cols = top >= 3 ? PRISM : top === 2 ? ['255,214,140', '255,255,255', '255,240,200'] : [RRGB[top], '255,255,255', '255,236,190'];
    FX.flash(0.7, top >= 3 ? '255,240,255' : '255,250,240'); FX.shake(10 + top * 5);
    FX.burst(cx, cy, 180 + top * 60, { speed: 700 + top * 120, colors: cols, size: 2.4, life: 1.5 });
    FX.burst(cx, cy, 20 + top * 15, { speed: 500, colors: cols, size: 2.2, life: 1.6, kind: 'star', drag: 1.5 });
    FX.ring(cx, cy, { speed: 1300, w: 6, c: RRGB[top], prism: top >= 3 });
    FX.orbit({ x: cx, y: cy + r.height * 0.05, rx: r.width * 0.68, ry: r.height * 0.1, n: 10 + top * 4, sp: 1.2 + top * 0.2, c: RRGB[top], prism: top >= 3 });
    const rb = st.querySelector('.rarity-burst'); rb.classList.add('go'); setTimeout(() => SFX.slams(ch.rarity.length), 120);
    if (top >= 1) FX.rain(top === 1 ? 50 : top === 2 ? 130 : 220, { colors: cols, kind: top === 1 ? 'star' : 'conf', size: top === 1 ? 2.4 : 6 });
    if (top >= 2) { const big = top >= 3; setTimeout(() => { FX.flash(big ? 0.9 : 0.5, big ? '255,230,255' : '255,230,170'); FX.shake(big ? 16 : 8); SFX.sparkle();
      FX.burst(cx, cy, big ? 340 : 180, { speed: big ? 1200 : 850, colors: cols, size: 2.8, life: 1.8, drag: 1.2 });
      FX.ring(cx, cy, { speed: 1800, w: 9, c: big ? '220,190,255' : '255,214,140', prism: big }); if (big) FX.ring(cx, cy, { speed: 1100, w: 5, prism: true, life: 1.4 }); }, 420);
      if (big) { setTimeout(() => { FX.rain(200, { colors: PRISM, kind: 'conf', size: 7 }); FX.rain(40, { colors: PRISM, kind: 'star', size: 2.6 }); FX.ring(cx, cy, { speed: 2200, w: 12, prism: true, life: 1.2 }); FX.flash(0.5, '230,240,255'); }, 2300); } }
    const wasNew = !owned.has(ch.id); owned.add(ch.id); store.set('eg_owned', [...owned]);
    if (wasNew && !summonAfter && typeof REC !== 'undefined') REC.meet(ch.id, 'q');
    if (summonAfter) { await wait(top >= 3 ? 3400 : top === 2 ? 2600 : 2200); FX.orbit(null); const f = summonAfter; summonAfter = null; summonId = null; f(ch, wasNew); return; }
    await wait(top >= 3 ? 3800 : 2800); FX.orbit(null); FX.circle(null); renderResult(); show('s-result'); SFX.padStart(); };
  drop.addEventListener('click', flip);
  if (skipFlag || queued) flip();
}
$('#sm-skip').onclick = e => { e.stopPropagation(); skipFlag = true; const c = FX.circleObj; if (c && c.prog < 0.2) summonSequence(); };

// ---------- RESULT ----------
// why this Spirit: the phases where both you and the Spirit stand out the most
function whyHTML(ch, sc) {
  const ps = (typeof PROFILE_SHIFT !== 'undefined' && PROFILE_SHIFT[ch.id]) || 0, sh = AXES.map(a => ({ a, v: Math.min(sc[a.k] - 50, ch.profile[a.k] + ps - 50) })).sort((x, y) => y.v - x.v).filter(x => x.v > 2).slice(0, 3);
  if (!sh.length) return '';
  const names = sh.map(x => lang === 'ja' ? x.a.ja : x.a.en), J = lang === 'ja';
  return `<p class="reso-why"><small>${J ? '共鳴した位相' : 'Shared phases'}</small>${names.map(n => `<b>${esc(n)}</b>`).join('')}<br><span>${J ? 'あなたの魂のこの部分が、この英霊と最も強く重なりました。' : 'These parts of your soul overlap most strongly with this Spirit.'}</span></p>`;
}
function renderResult() {
  const ch = CHARS.find(x => x.id === result.id), sc = result.sc, order = result.order;
  const a1 = AXES.find(a => a.k === order[0]), a2 = AXES.find(a => a.k === order[1]), low = AXES.find(a => a.k === order[order.length - 1]);
  const arch = lang === 'ja' ? T.ja.archFmt(a1.ej, a2.rj) : T.en.archFmt(a1.ee, a2.re);
  const code = order.slice(0, 4).map(k => AXES.find(a => a.k === k).en[0]).join(' · ');
  const top3 = order.slice(0, 3).map(k => AXES.find(a => a.k === k));
  $('#res').innerHTML = `
    <div class="res-card"><div class="tilt" id="tilt">${cardHTML(ch)}</div></div>${ch.art ? `<p class="art-note">${esc(t('viewArt'))}</p>` : ''}
    ${ch.art ? '' : `<p class="art-note">${esc(t('artNote'))}</p>`}
    <div class="res-head"><p class="kicker">${esc(L(ch.race))} ・ ${esc(L(ch.element))}</p>
      <h2 class="gild nmw" style="font-size:${Math.min(40, Math.floor(330 / Math.max(1, [...L(ch.name)].reduce((s, c) => s + (c.charCodeAt(0) > 255 ? 1 : 0.6), 0))))}px">${escNm(L(ch.name))}</h2><p class="en">${esc(L(ch.title))}</p></div>
    <blockquote class="quote">${esc(L(ch.quote))}</blockquote>
    <section class="panel"><h3>${esc(t('resonance'))}</h3><div class="reso"><b class="gild">${result.pct}</b><span>%</span></div>${whyHTML(ch, sc)}</section>
    <section class="panel"><h3>${esc(t('yourSoul'))}</h3>
      <div class="arch"><p class="code">${esc(t('soulcode'))}　${esc(code)}</p><h4 class="gild">${esc(arch)}</h4></div>
      ${radarSVG(sc, { top: order.slice(0, 3) })}
      <div class="traits">${top3.map(a => `<div class="trait"><i style="background:${a.c};box-shadow:0 0 10px ${a.c}"></i><span class="tn">${esc(a[lang])}</span><span class="tv">${sc[a.k]}</span>
        <div class="bar"><div style="width:${sc[a.k]}%;background:linear-gradient(90deg,${a.c}55,${a.c})"></div></div><p style="grid-column:1/-1;font-size:${lang === 'ja' ? 14 : 16.5}px">${esc(TRAIT[a.k][lang === 'ja' ? 0 : 1])}</p></div>`).join('')}</div>
    </section>
    <section class="panel"><h3>${esc(t('shadow'))}</h3><p>${esc(T[lang].shadowText(low[lang]))}</p></section>
    <section class="panel"><h3>${esc(t('profile'))}</h3>
      <dl class="meta"><dt>${esc(t('race'))}</dt><dd>${esc(L(ch.race))}</dd><dt>${esc(t('element'))}</dt><dd>${esc(L(ch.element))}</dd><dt>${esc(t('rarity'))}</dt><dd>${esc(ch.rarity)}</dd></dl>
      <p><b style="color:var(--gold2)">${esc(t('personality'))}</b><br>${esc(L(ch.personality))}</p>
      <p style="margin-top:14px"><b style="color:var(--gold2)">${esc(t('story'))}</b><br>${esc(L(ch.story))}</p></section>
    <section class="panel"><h3>${esc(t('skills'))}</h3>${ch.skills.map(s => `<div class="skill"><b>${esc(L(s.n))}</b><p>${esc(L(s.d))}</p></div>`).join('')}</section>
    <div class="res-actions">
      <button class="btn-main" id="btn-share"><span>${esc(t('share'))}</span></button>
      <button class="btn-ghost" id="btn-cp2">${esc(t('compat'))}</button>
      <button class="btn-ghost" id="btn-dex2">${esc(t('dex'))}</button>
      <button class="btn-ghost" id="btn-title">${esc(t('toTitle'))}</button>
    </div>
    <p class="res-note">${esc(t('resNote'))}<br>${esc(t('disclaimer'))}</p>
    <button class="res-redo" id="btn-again">${esc(t('again'))}</button>`;
  hydrate($('#res')); bindTilt($('#tilt'), ch.art ? () => { SFX.select(0); openModal(`<img class="fullart" src="${esc(ch.art)}" alt="${esc(L(ch.name))}"><p class="gild" style="font-size:20px;font-weight:800">${esc(L(ch.name))}</p><p>${esc(L(ch.title))}</p><button class="btn-ghost" id="mclose">${esc(t('close'))}</button>`); } : null);
  $('#btn-share').onclick = () => { SFX.select(3); makeShare(); };
  $('#btn-cp2').onclick = () => { SFX.select(2); openCompat(); };
  $('#btn-dex2').onclick = () => { SFX.tap(); renderDex(); show('s-dex'); };
  // redoing the reading is rare: a small link, and it asks first (契約した英霊・塔・アイテムは消えない)
  $('#btn-again').onclick = () => { SFX.tap(); const J = lang === 'ja';
    openModal(`<p class="gild" style="font-size:18px;font-weight:800">${J ? '診断をやり直しますか？' : 'Take the reading again?'}</p>
      <p>${J ? '20問の診断を最初から受け直します。結果の英霊が変わることがあります。<br>契約した英霊・塔の記録・アイテムはそのまま残ります。' : 'You will answer the 20 questions again, and your result may change.<br>Your bound spirits, tower records and items all stay.'}</p>
      <button class="btn-main" id="rd-go"><span>${J ? 'やり直す' : 'Retake'}</span></button><button class="btn-ghost" id="mclose">${esc(t('cancel'))}</button>`);
    $('#rd-go').onclick = () => { closeModal(); SFX.select(1); newQuiz(); qi = 0; show('s-quiz'); renderQ(true); }; };
  $('#btn-title').onclick = () => { SFX.tap(); goTitle(); };
}
function bindTilt(el, onTap) {
  let down = null;
  const card = el.querySelector('.card'); let raf = 0;
  const move = (x, y) => { const r = el.getBoundingClientRect(), px = (x - r.left) / r.width, py = (y - r.top) / r.height;
    cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { el.style.transform = `rotateY(${(px - 0.5) * 22}deg) rotateX(${(0.5 - py) * 22}deg) scale(1.03)`;
      card.style.setProperty('--fx', `${px * 100}%`); card.style.setProperty('--fy', `${py * 100}%`); card.style.setProperty('--gx', `${px * 100}%`); card.style.setProperty('--gy', `${py * 100}%`); }); };
  el.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; el.style.transition = 'transform .12s'; move(e.clientX, e.clientY); });
  el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) move(e.clientX, e.clientY); });
  const reset = () => { el.style.transition = ''; el.style.transform = ''; };
  el.addEventListener('pointerup', e => { reset(); if (onTap && down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12 && performance.now() - down.t < 400) onTap(); down = null; }); el.addEventListener('pointercancel', reset); el.addEventListener('pointerleave', reset);
  // idle shimmer
  let k = 0; const idle = () => { if (!document.body.contains(card)) return; k += 0.01; card.style.setProperty('--fx', `${50 + Math.sin(k) * 40}%`); card.style.setProperty('--fy', `${50 + Math.cos(k * 0.8) * 40}%`); setTimeout(idle, 50); }; idle();
}

// ---------- DEX ----------
function renderDex() {
  $('#dexcount').textContent = `${ownedMain()} / ${TOTAL_CHARS}`;
  let h = '';
  for (let i = 1; i <= TOTAL_CHARS; i++) { const id = String(i).padStart(3, '0'), ch = CHARS.find(c => c.id === id);
    if (ch && owned.has(id)) h += `<button class="dx own" data-id="${id}" aria-label="${esc(L(ch.name))}">${cardHTML(ch, true)}</button>`;
    else h += `<div class="dx" aria-label="${esc(t('dexLocked'))}"><em>?</em><span>No.${id}</span></div>`; }
  $('#dexgrid').innerHTML = h; hydrate($('#dexgrid'));
  $('#dexgrid').querySelectorAll('.dx.own').forEach(b => b.onclick = () => { SFX.select(0); const ch = CHARS.find(c => c.id === b.dataset.id);
    openModal(`<div style="width:min(78vw,320px)">${cardHTML(ch)}</div><p class="gild nmw" style="font-size:22px;font-weight:800">${escNm(L(ch.name))}</p><p>${esc(L(ch.personality))}</p><button class="btn-ghost" id="mclose">${esc(t('close'))}</button>`); });
}

// ---------- CHARACTER DETAIL (codex / bonds) ----------
function charDetailHTML(ch, extra = '') {
  return `<div class="cdx">
    <div class="cdx-card" id="cdx-card">${cardHTML(ch)}</div>
    <p class="cdx-hint">${esc(t('viewArt'))}</p>
    <p class="kicker">${esc(L(ch.race))} ・ ${esc(L(ch.element))} ・ ${esc(ch.rarity)}</p>
    <h2 class="gild cdx-name nmw">${escNm(L(ch.name))}</h2><p class="cdx-title">${esc(L(ch.title))}</p>
    <blockquote class="quote">${esc(L(ch.quote))}</blockquote>
    <section class="panel"><h3>${esc(t('personality'))}</h3><p>${esc(L(ch.personality))}</p></section>
    <section class="panel"><h3>${esc(t('story'))}</h3><p>${esc(L(ch.story))}</p></section>
    <section class="panel"><h3>${esc(t('skills'))}</h3>${ch.skills.map(s => `<div class="skill"><b>${esc(L(s.n))}</b><p>${esc(L(s.d))}</p></div>`).join('')}</section>
    ${extra}
    <button class="btn-ghost" id="mclose">${esc(t('close'))}</button></div>`;
}
function openCharDetail(ch, extra) {
  openModal(charDetailHTML(ch, extra));
  const c = $('#cdx-card'); if (c && ch.art) c.onclick = () => { SFX.select(0); openModal(`<img class="fullart" src="${esc(ch.art)}" alt="${esc(L(ch.name))}"><p class="gild" style="font-size:20px;font-weight:800">${esc(L(ch.name))}</p><p>${esc(L(ch.title))}</p><button class="btn-ghost" id="mback">${esc(t('close'))}</button>`); $('#mback').onclick = () => openCharDetail(ch, extra); };
}

// ---------- MODAL ----------
function openModal(html) { $('#modal-box').innerHTML = html; hydrate($('#modal-box')); $('#modal-box').scrollTop = 0; if (!$('#modal').classList.contains('on')) SFX.open(); $('#modal').classList.add('on'); const c = $('#mclose'); if (c) c.onclick = closeModal; }
function closeModal() { const m = $('#modal'); if (m.classList.contains('on')) SFX.close(); m.classList.remove('on'); }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });

// ---------- SHARE IMAGE ----------
async function makeShare() {
  openModal(`<p>${esc(t('making'))}</p>`);
  try { await document.fonts.ready; } catch (e) {}
  const ch = CHARS.find(x => x.id === result.id), sc = result.sc, order = result.order;
  const Wd = 1080, Hd = 1920, cv = document.createElement('canvas'); cv.width = Wd; cv.height = Hd; const g = cv.getContext('2d');
  const JP = '"Shippori Mincho B1","Hiragino Mincho ProN",serif', CZ = 'Cinzel,serif';
  // background: deep night, nebula glow, stars, magic circle
  g.fillStyle = '#06030f'; g.fillRect(0, 0, Wd, Hd);
  [[540, 700, 900, 'rgba(110,80,255,0.45)'], [200, 1500, 700, 'rgba(255,170,90,0.18)'], [950, 300, 600, 'rgba(80,200,255,0.16)']].forEach(([x, y, r, c]) => { const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, Wd, Hd); });
  for (let i = 0; i < 420; i++) { g.globalAlpha = Math.random() * 0.8 + 0.1; g.fillStyle = '#fff'; const s = Math.random() < 0.95 ? 1.5 : 3.2; g.fillRect(Math.random() * Wd, Math.random() * Hd, s, s); }
  g.globalAlpha = 1; FX.drawCircle(g, { x: 540, y: 760, r: 520, prog: 1, alpha: 0.38, spin: 0, color: '255,214,140', intensity: 0.4 }, 2);
  const gold = (y0, y1) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#fffaf0'); gr.addColorStop(0.35, '#f6dc9a'); gr.addColorStop(0.55, '#b98636'); gr.addColorStop(0.75, '#fbe6b0'); gr.addColorStop(1, '#a8762c'); return gr; };
  g.textAlign = 'center';
  g.font = `900 92px ${CZ}`; g.fillStyle = gold(70, 160); g.shadowColor = 'rgba(255,200,120,.5)'; g.shadowBlur = 30; g.fillText('EGO GENESIS', 540, 150); g.shadowBlur = 0;
  g.font = `500 30px ${lang === 'ja' ? JP : CZ}`; g.fillStyle = '#e8dcc2'; g.fillText(lang === 'ja' ? '― 私の魂に宿る英霊 ―' : '— THE SPIRIT OF MY SOUL —', 540, 210);
  // card
  const cw = 600, chh = 838, cx0 = 240, cy0 = 260;
  const fr = g.createLinearGradient(cx0, cy0, cx0 + cw, cy0 + chh); ['#fff3cf', '#b88838', '#5a3a12', '#e9c27a', '#8a5f22', '#f8e2a6'].forEach((c, i) => fr.addColorStop(i / 5, c));
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 60; g.shadowOffsetY = 30; rr(cx0, cy0, cw, chh, 28); g.fillStyle = fr; g.fill(); g.shadowBlur = 0; g.shadowOffsetY = 0;
  rr(cx0 + 16, cy0 + 16, cw - 32, chh - 32, 18); g.fillStyle = '#0b0718'; g.fill();
  const ax = cx0 + 34, ay = cy0 + 34, aw = cw - 68, ah = chh - 68 - 180;
  g.fillStyle = '#d8b064'; g.fillRect(ax - 5, ay - 5, aw + 10, ah + 10);
  if (ch.art) { const im = new Image(); im.src = ch.art; try { await im.decode(); const s = Math.max(aw / im.width, ah / im.height); g.save(); g.beginPath(); g.rect(ax, ay, aw, ah); g.clip(); g.drawImage(im, ax + (aw - im.width * s) / 2, ay + (ah - im.height * s) / 2, im.width * s, im.height * s); g.restore(); } catch (e) {} }
  else { const rg = g.createRadialGradient(ax + aw / 2, ay + ah * 0.42, 0, ax + aw / 2, ay + ah * 0.42, aw * 0.8); rg.addColorStop(0, '#2c1f66'); rg.addColorStop(1, '#08051a'); g.fillStyle = rg; g.fillRect(ax, ay, aw, ah);
    g.save(); g.beginPath(); g.rect(ax, ay, aw, ah); g.clip(); FX.drawCircle(g, { x: ax + aw / 2, y: ay + ah * 0.44, r: aw * 0.36, prog: 1, alpha: 0.9, spin: 0, color: '200,170,255', intensity: 0.5 }, 1.3); g.restore();
    g.fillStyle = '#f8e7b8'; g.font = `700 22px ${CZ}`; g.fillText('ILLUSTRATION IN PRODUCTION', ax + aw / 2, ay + ah - 40); }
  g.fillStyle = '#140c24'; g.fillRect(cx0 + 26, cy0 + chh - 200, cw - 52, 174); g.strokeStyle = '#d8b064'; g.lineWidth = 4; g.strokeRect(cx0 + 30, cy0 + chh - 196, cw - 60, 166);
  g.fillStyle = '#d9c7a0'; g.font = `500 26px ${lang === 'ja' ? JP : CZ}`; g.fillText(L(ch.title), 540, cy0 + chh - 145);
  g.font = `800 ${lang === 'ja' ? 50 : 44}px ${lang === 'ja' ? JP : CZ}`; g.fillStyle = gold(cy0 + chh - 130, cy0 + chh - 70); g.fillText(L(ch.name), 540, cy0 + chh - 82, cw - 110);
  g.font = `700 20px ${CZ}`; g.fillStyle = '#b9a57e'; g.fillText(ch.rarity + '  ·  ' + ch.race.en.toUpperCase(), 540, cy0 + chh - 46);
  // archetype + radar
  const a1 = AXES.find(a => a.k === order[0]), a2 = AXES.find(a => a.k === order[1]);
  const arch = lang === 'ja' ? a1.ej + a2.rj : a1.ee + ' ' + a2.re;
  g.font = `500 28px ${lang === 'ja' ? JP : CZ}`; g.fillStyle = '#e3bf78'; g.fillText(t('archetype'), 540, 1180);
  g.font = `800 64px ${lang === 'ja' ? JP : CZ}`; g.fillStyle = gold(1200, 1270); g.fillText(arch, 540, 1258);
  g.font = `700 34px ${CZ}`; g.fillStyle = '#f8e7b8'; g.fillText(`${t('resonance').toUpperCase()}  ${result.pct}%`, 540, 1318);
  const rcx = 540, rcy = 1600, R = 158, n = AXES.length, P = (i, v) => [rcx + Math.cos(-Math.PI / 2 + i / n * 6.2832) * R * v, rcy + Math.sin(-Math.PI / 2 + i / n * 6.2832) * R * v];
  [0.25, 0.5, 0.75, 1].forEach(k => { g.beginPath(); AXES.forEach((_, i) => { const [x, y] = P(i, k); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.strokeStyle = `rgba(227,191,120,${k === 1 ? .6 : .22})`; g.lineWidth = 2; g.stroke(); });
  g.beginPath(); AXES.forEach((a, i) => { const [x, y] = P(i, sc[a.k] / 100); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath();
  const pf = g.createRadialGradient(rcx, rcy, 0, rcx, rcy, R); pf.addColorStop(0, 'rgba(255,243,207,.7)'); pf.addColorStop(1, 'rgba(139,108,255,.45)'); g.fillStyle = pf; g.fill(); g.strokeStyle = '#fff6dc'; g.lineWidth = 3; g.stroke();
  g.font = `600 ${lang === 'ja' ? 28 : 22}px ${lang === 'ja' ? JP : CZ}`; AXES.forEach((a, i) => { const [x, y] = P(i, 1.3); g.fillStyle = order.slice(0, 3).includes(a.k) ? a.c : '#e6d9bd'; g.fillText(a[lang], x, y + 9); });
  g.font = `500 22px ${lang === 'ja' ? JP : CZ}`; g.fillStyle = 'rgba(232,220,194,.55)'; g.fillText(lang === 'ja' ? '#エゴジェネシス  ※創作エンターテインメントです' : '#EGOGENESIS  · entertainment fiction', 540, 1892);
  let url; try { url = cv.toDataURL('image/png'); } catch (e) { url = null; }
  openModal(url ? `<p class="gild" style="font-size:18px;font-weight:800;letter-spacing:.2em">${esc(t('shareTitle'))}</p><img src="${url}" alt="${esc(t('shareTitle'))}"><p>${esc(t('shareHow'))}</p>${typeof SHARE !== 'undefined' ? SHARE.html() : ''}<button class="btn-ghost" id="mclose">${esc(t('close'))}</button>`
                  : `<p>Error</p><button class="btn-ghost" id="mclose">${esc(t('close'))}</button>`);
  if (url && typeof SHARE !== 'undefined') SHARE.wire(cv, SHARE.resultText(ch, arch));
}
