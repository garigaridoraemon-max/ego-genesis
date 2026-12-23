'use strict';
// ============================================================================
//  EGO GENESIS — Collection: daily summon, summon keys, star shards, pity,
//  milestones & realm sets, legend bonds, codex upgrades, backup code,
//  and a rotating question pool.
// ============================================================================

// ---------- text ----------
Object.assign(T.ja, {
  hall: '召喚の間', hallShort: '召喚の間', readShort: '魂の診断', dexShort: '英霊図鑑', cpShort: '相性診断',
  hTitle: '称号', hNext: (n, ttl) => `あと${n}体で称号「${ttl}」`, hDone: '全ての英霊と契約しました',
  hDaily: '今日の占い', hDailyText: '今日だけの三つの問いに答えると、星があなたの「今日」を占い、守護英霊が一体降りてきます。守護英霊は今日中、試練の塔で力が増します。',
  hDailyBtn: '今日を占う', hDailyDone: '今日の占いは済みました。', hNextIn: (h, m) => `次の占いまで あと${h}時間${m}分`,
  hStreak: n => `通算 ${n} 日目`, hStreakHint: '通算3日目と、7日ごとに「召喚の鍵」が届きます。休んでも記録は減りません。',
  hMore: '追加の召喚', hKeys: '召喚の鍵', hKeyBtn: '鍵を使って召喚', hShards: '星の欠片',
  hShardSummon: '欠片10個で召喚', hShardPick: '欠片50個で指名契約', hPity: n => `LEGEND以上 確定まで あと${n}回`,
  hRates: '出現率　GENESIS 3% ／ LEGEND 12% ／ EPIC 35% ／ RARE 50%（未契約の英霊ほど出やすい）',
  hShardHint: 'すでに契約している英霊が出ると、星の欠片に変わります。',
  todayQ: '今日の占い', moodLine: ax => `今日のあなたの魂は、「${ax}」の位相が強く揺らいでいる。`,
  sNew: 'NEW', sNewText: '新たな英霊と契約しました！', sDup: n => `契約済みの英霊 ― 星の欠片 +${n}`,
  sAgainKey: n => `続けて召喚（召喚の鍵 残り${n}）`, sToHall: '召喚の間へ', sToDex: '図鑑で見る',
  giftTitle: '創世の祝福', giftText: 'ようこそ、召喚の間へ。はじまりの贈り物として「召喚の鍵」を3本授けます。',
  rTitle: '報酬', rMile: (ttl, k) => `${ttl}の称号を得た！${k ? `　召喚の鍵 +${k}` : ''}`,
  rFac: (f, ttl) => `${f}の英霊をすべて集めた！　称号「${ttl}」・召喚の鍵 +2`,
  rStreak: (n, k) => `通算 ${n} 日目の召喚！　召喚の鍵 +${k}`,
  rBond: (n) => `伝承の縁を${n}組そろえた！　星の欠片 +10`,
  pickTitle: '指名契約', pickText: '星の欠片50個で、まだ契約していない英霊を一体選んで召喚できます（GENESIS・SECRETは指名できません）。', pickConfirm: n => `${n}を召喚する`,
  dexAll: 'すべて', dexBonds: n => `伝承の縁 ${n}`, dexBondList: '伝承の縁', dexHidden: '？？？', dexHint: '伝承によれば、この英霊の肩書きは――',
  dexBondHint: (n) => `契約済みの英霊のうち${n}体と、伝承の縁がある。`,
  dexSilNote: '診断・今日の占い・相性診断で契約できます。',
  bkTitle: '引き継ぎコード', bkText: '図鑑と星の欠片・召喚の鍵の記録です。メモやスクリーンショットで保存しておくと、データが消えても元に戻せます。',
  bkIn: '引き継ぎコードを入力して復元', bkGo: '復元する', bkOk: n => `復元しました（契約 ${n}体）`, bkBad: 'コードが読み取れませんでした。',
  bondGet: '絆の契約', bondNew: n => `相手の英霊「${n}」が、あなたの図鑑に加わりました！`, bondHave: n => `相手の英霊「${n}」とは、すでに契約しています。`,
  endTitle: '創世の書',
  endText: 'すべての英霊が、ひとつの書に集った。天界も深淵も、竜も機械も、星の海も人の世も――ばらばらだった物語は、あなたの手の中で一冊になった。創世の書は、ここに完成する。けれど物語は終わらない。英霊たちは今日もまた、あなたの呼び声を待っている。',
  endBadge: '称号「創世の主」を得ました', ok: 'とじる', cancel: 'やめる',
});
Object.assign(T.en, {
  hall: 'Summoning Hall', hallShort: 'Hall', readShort: 'Reading', dexShort: 'Codex', cpShort: 'Compatibility',
  hTitle: 'Title', hNext: (n, ttl) => `${n} more to earn “${ttl}”`, hDone: 'You have bound every Spirit',
  hDaily: 'Today’s Fortune', hDailyText: 'Answer three questions about today. The stars read your day and a Guardian Spirit descends — stronger in the Tower until midnight.',
  hDailyBtn: 'Read my day', hDailyDone: 'Today’s fortune has been read.', hNextIn: (h, m) => `Next fortune in ${h}h ${m}m`,
  hStreak: n => `Day ${n} in total`, hStreakHint: 'Summon Keys arrive on your 3rd day and every 7th day. Missing a day never resets it.',
  hMore: 'Extra Summons', hKeys: 'Summon Keys', hKeyBtn: 'Use a key to summon', hShards: 'Star Shards',
  hShardSummon: 'Summon for 10 shards', hShardPick: 'Choose a Spirit for 50', hPity: n => `LEGEND or higher guaranteed in ${n}`,
  hRates: 'Rates  GENESIS 3% / LEGEND 12% / EPIC 35% / RARE 50% (unbound Spirits appear more often)',
  hShardHint: 'A Spirit you already have turns into Star Shards.',
  todayQ: 'TODAY’S FORTUNE', moodLine: ax => `Today, the ${ax} phase of your soul is stirring strongly.`,
  sNew: 'NEW', sNewText: 'A new Spirit has been bound!', sDup: n => `Already bound — Star Shards +${n}`,
  sAgainKey: n => `Summon again (${n} key${n === 1 ? '' : 's'} left)`, sToHall: 'Back to the Hall', sToDex: 'View in Codex',
  giftTitle: 'Blessing of Genesis', giftText: 'Welcome to the Summoning Hall. As a first gift, you receive three Summon Keys.',
  rTitle: 'Rewards', rMile: (ttl, k) => `You earned the title “${ttl}”!${k ? `  Summon Keys +${k}` : ''}`,
  rFac: (f, ttl) => `Every Spirit of ${f} collected! Title “${ttl}” · Summon Keys +2`,
  rStreak: (n, k) => `Summon day ${n} in total! Summon Keys +${k}`,
  rBond: (n) => `${n} legend bonds complete! Star Shards +10`,
  pickTitle: 'Chosen Pact', pickText: 'Spend 50 Star Shards to summon any one Spirit you have not yet bound (GENESIS and SECRET spirits cannot be chosen).', pickConfirm: n => `Summon ${n}`,
  dexAll: 'All', dexBonds: n => `Legend bonds ${n}`, dexBondList: 'Bonds in Legend', dexHidden: '???', dexHint: 'Legend names this Spirit —',
  dexBondHint: (n) => `Bound in legend to ${n} of your Spirits.`,
  dexSilNote: 'Bind it through a Reading, Today’s Fortune, or Soul Compatibility.',
  bkTitle: 'Backup Code', bkText: 'A record of your Codex, Star Shards and Summon Keys. Save it as a note or screenshot to restore your data if it is ever lost.',
  bkIn: 'Enter a backup code to restore', bkGo: 'Restore', bkOk: n => `Restored (${n} Spirits bound)`, bkBad: 'That code could not be read.',
  bondGet: 'Bond Pact', bondNew: n => `Their Spirit, ${n}, has joined your Codex!`, bondHave: n => `You are already bound to their Spirit, ${n}.`,
  endTitle: 'The Book of Genesis',
  endText: 'Every Spirit has gathered into a single book. The heavens and the abyss, dragons and machines, the sea of stars and the world of humankind — scattered stories have become one volume in your hands. The Book of Genesis is complete. Yet the story does not end. Even today, the Spirits are waiting for your call.',
  endBadge: 'You earned the title “Lord of Genesis”', ok: 'Close', cancel: 'Cancel',
});

// ---------- static data ----------
const FAC = {
  CE: { ja: '天界', en: 'Celestium', tj: '天界の友', te: 'Friend of Celestium', c: '#fff1c2', ids: [1,8,15,20,26,29,34,45,54,63,65,73,81,91,109,111] },
  AB: { ja: '深淵', en: 'the Abyss', tj: '深淵の盟約者', te: 'Pactbearer of the Abyss', c: '#c44dff', ids: [2,9,16,22,31,43,47,49,50,59,74,76,77,86,98,103,110,112] },
  DR: { ja: '竜域', en: 'the Dragon Realm', tj: '竜の友', te: 'Dragonfriend', c: '#ff7a3c', ids: [3,10,17,18,35,36,52,55,60,64,70,75,82,85] },
  SY: { ja: '幻獣郷', en: 'the Fae Lands', tj: '幻獣郷の守り手', te: 'Warden of the Fae Lands', c: '#7dffc4', ids: [4,11,21,24,25,41,51,56,57,58,80,89,90,94,96,104,106] },
  MK: { ja: '機界', en: 'the Machine Realm', tj: '機界の技師長', te: 'Chief Engineer of the Machine Realm', c: '#6fd6ff', ids: [5,12,28,32,33,37,44,62,66,79,83,87,95,97,116] },
  AS: { ja: '星海', en: 'the Star Sea', tj: '星海の旅人', te: 'Voyager of the Star Sea', c: '#8f8cff', ids: [6,13,23,27,38,39,40,46,67,68,69,71,88,92,115] },
  HU: { ja: '人界', en: 'the Human Realm', tj: '人界の英雄', te: 'Hero of the Human Realm', c: '#ffd88a', ids: [7,14,19,30,42,48,53,61,72,78,84,93,99,100,105,107,108,113,114] },
};
const FAC_OF = {}; for (const k in FAC) FAC[k].ids.forEach(n => FAC_OF[String(n).padStart(3, '0')] = k);
const FAC_NAME = k => !FAC[k] ? (lang === 'ja' ? '世界の外側' : 'Beyond the World') : lang === 'ja' ? FAC[k].ja : FAC[k].en.replace(/^the /, '').replace(/^./, c => c.toUpperCase());
const MILES = [ // owned count → title, keys
  { n: 1, ja: '見習い契約者', en: 'Apprentice Binder', k: 0 },
  { n: 10, ja: '契約者', en: 'Binder', k: 2 },
  { n: 25, ja: '英霊使い', en: 'Spirit Caller', k: 3 },
  { n: 50, ja: '英霊の導き手', en: 'Guide of Spirits', k: 3 },
  { n: 75, ja: '星詠みの盟主', en: 'Starsworn Sovereign', k: 5 },
  { n: TOTAL_CHARS, ja: '創世の主', en: 'Lord of Genesis', k: 0 },
];
const RATE = { GENESIS: 3, LEGEND: 12, EPIC: 35, RARE: 50 };
const SHARD = { RARE: 2, EPIC: 3, LEGEND: 6, GENESIS: 12, SECRET: 20 };
const RAR_C = { SECRET: '#b48cff', GENESIS: '#e8c8ff', LEGEND: '#ffd27a', EPIC: '#c48bff', RARE: '#7aa8ff' };

// legend bonds: two Spirits whose stories name each other
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LINKS = (() => {
  const pats = CHARS.map(c => ({ id: c.id,
    ja: new RegExp('(?<![ァ-ヶー・])' + reEsc(c.name.ja) + '(?![ァ-ヶー])'),
    en: new RegExp('(?<![A-Za-z])' + reEsc(c.name.en) + '(?![A-Za-z])') }));
  const set = new Set(), by = {}; CHARS.forEach(c => by[c.id] = []);
  CHARS.forEach(a => pats.forEach(p => { if (p.id === a.id) return;
    if (p.ja.test(a.story.ja) || p.en.test(a.story.en)) { const key = [a.id, p.id].sort().join('-'); if (!set.has(key)) { set.add(key); by[a.id].push(p.id); by[p.id].push(a.id); } } }));
  return { pairs: [...set].map(k => k.split('-')), by };
})();
function isLinked(a, b) { return LINKS.by[a] ? LINKS.by[a].includes(b) : false; }
// pairs whose stories tie them by hostility (an enemy, a thief and its victim, a hunter and its prey) rather than friendship.
// They still fight together when summoned side by side, but as 因縁 (fated rivals), not 絆, so the wording and the joint Arte differ
const RIVALS = new Set(['030-031', '011-041', '041-050', '033-046', '012-033', '060-075', '006-039', '006-067', '006-069', '006-088', '006-092', '082-087', '028-087', '002-008', '043-052', '043-086', '067-074', '107-110']);
const linkKind = (a, b) => RIVALS.has([a, b].sort().join('-')) ? 'rival' : 'bond';

// ---------- state ----------
const col = Object.assign({ keys: 0, shards: 0, pity: 0, total: 0, last: '', streak: 0, gift: false, miles: [], facs: [], bondTier: 0, ended: false }, store.get('eg_col', {}));
const saveCol = () => store.set('eg_col', col);
const saveOwned = () => store.set('eg_owned', [...owned]);
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dailyReady = () => col.last !== dayKey();
// .58: login days are cumulative (never reset by a missed day). Old saves start from their current streak, so no key is granted twice.
if (col.days == null) col.days = col.streak || 0;
const streakAlive = () => col.days > 0;

// ---------- rotating question pool ----------
const qSeen = store.get('eg_qseen', Q_BASE.map(() => [0, 0]));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function slotQ(i) {
  const c = qSeen[i] || (qSeen[i] = [0, 0]);
  const v = c[0] === c[1] ? (Math.random() < 0.5 ? 0 : 1) : (c[0] < c[1] ? 0 : 1);
  const base = Q_BASE[i], alt = Q_ALT[i];
  const q = v === 0 ? base : [alt[0], alt[1], alt[2].map((o, j) => [o[0], o[1], base[2][j][2]])];
  const out = [q[0], q[1], shuffle(q[2].slice())]; out.slot = i; out.v = v; return out;
}
// a wording counts as "seen" only once it is actually shown
const _renderQ = renderQ;
renderQ = function (anim) { const q = Q[qi]; if (q && q.slot != null && !q.seen) { q.seen = true; qSeen[q.slot][q.v]++; store.set('eg_qseen', qSeen); } return _renderQ(anim); };
// the reading uses 20 of the 30 slots, picked so all 12 phases stay evenly covered (the last question stays last)
const QUIZ_SLOTS = [0, 1, 2, 3, 4, 5, 6, 7, 10, 11, 14, 16, 17, 18, 21, 22, 23, 25, 28, 29];
function newQuiz() { Q = QUIZ_SLOTS.map(i => slotQ(i)); answers = new Array(Q.length).fill(null); }
function ritualQuiz() {
  const slots = shuffle([...Array(Q_BASE.length - 1).keys()]).slice(0, 3);
  Q = slots.map(i => slotQ(i)); answers = new Array(Q.length).fill(null);
}

// ---------- summoning ----------
let ritualMode = false, sumModal = false;
// tapping outside the summon-result window returns to the hall instead of leaving you on an empty stage
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' && sumModal) { sumModal = false; FX.circle(null); setTimeout(openHall, 50); } });
function soulVec() { const v = {}; AXES.forEach(a => v[a.k] = result ? result.sc[a.k] : 50); return v; }
function rollSpirit(mood, forced, o = {}) {
  let r;
  if (forced) r = forced;
  else if (col.pity >= 9) r = Math.random() < 0.2 ? 'GENESIS' : 'LEGEND';
  else { const x = Math.random() * 100; r = x < RATE.GENESIS ? 'GENESIS' : x < RATE.GENESIS + RATE.LEGEND ? 'LEGEND' : x < 50 ? 'EPIC' : 'RARE'; }
  col.total++; col.pity = (r === 'GENESIS' || r === 'LEGEND') ? 0 : col.pity + 1;
  const pool = CHARS.filter(c => c.rarity === r);
  const w = pool.map(c => { let d = 0, nu = 0, nc = 0; AXES.forEach(a => { const u = mood[a.k] - 50, v = c.profile[a.k] - 50; d += u * v; nu += u * u; nc += v * v; });
    const sim = d / (Math.sqrt(nu * nc) || 1);
    if (o.daily) return c.id === (result && result.id) ? 0 : Math.exp(3 * sim) * (owned.has(c.id) ? 0.15 : 1) * ((col.recent || []).includes(c.id) ? 0.25 : 1);
    return Math.exp(2.2 * sim) * (owned.has(c.id) ? 0.22 : 1); });
  if (o.daily && !w.some(v => v > 0)) w.fill(1);
  let x = Math.random() * w.reduce((s, v) => s + v, 0);
  for (let i = 0; i < pool.length; i++) { x -= w[i]; if (x <= 0) return pool[i].id; }
  return pool[pool.length - 1].id;
}
function doSummon(id, extra) {
  summonId = id; summonAfter = (ch, wasNew) => afterSummon(ch, wasNew, extra || {});
  FX.circle(null); startSummon();
}
function afterSummon(ch, wasNew, extra) {
  if (wasNew && typeof REC !== 'undefined') REC.meet(ch.id, extra.fort ? 'd' : 's');
  let gain = 0; const sh0 = col.shards; if (!wasNew) { gain = SHARD[ch.rarity] || 2; col.shards += gain; }
  saveCol();
  const rewards = checkRewards();
  const fk = FAC_OF[ch.id];
  let h = `<div class="sum-res"><div class="sum-card r-${ch.rarity}">${cardHTML(ch)}<i class="holo"></i></div>${wasNew ? `<p class="sum-new">${esc(t('sNew'))}</p>` : ''}
    <p class="gild nmw" style="font-size:24px;font-weight:800;margin:4px 0 0">${escNm(L(ch.name))}</p><p style="margin:2px 0 8px">${esc(L(ch.title))}</p>
    <p class="sum-meta"><span style="color:${RAR_C[ch.rarity]}">${esc(ch.rarity)}</span>　${esc(FAC_NAME(fk))}</p>
    <p class="sum-line">${esc(wasNew ? t('sNewText') : T[lang].sDup(gain))}</p>
    ${wasNew ? '' : `<div class="shg"><span>${esc(t('hShards'))}</span><b id="shg-n">✦ ${sh0}</b><i><em id="shg-bar" style="transform:scaleX(${(sh0 % 10) / 10})"></em></i></div>`}
    ${extra.fort ? fortuneHTML(extra.fort) : ''}${extra.mood ? `<p class="sum-mood">${esc(T[lang].moodLine(extra.mood))}${extra.star ? `<br><small>${esc(lang === 'ja' ? `今日の宿星：「${extra.star}」` : `Today's guiding star: ${extra.star}`)}</small>` : ''}</p>` : ''}
    ${rewardsHTML(rewards)}</div>
    <div class="sum-btns">${col.keys > 0 ? `<button class="btn-main" id="sm-again"><span>${esc(T[lang].sAgainKey(col.keys))}</span></button>` : ''}
    <button class="btn-ghost" id="sm-hall">${esc(t('sToHall'))}</button><button class="btn-ghost" id="sm-dex">${esc(t('sToDex'))}</button></div>`;
  openModal(h); sumModal = true; celebrate(ch, wasNew, sh0, rewards.length);
  const leave = () => { sumModal = false; closeModal(); FX.circle(null); };
  if ($('#sm-again')) $('#sm-again').onclick = () => { SFX.select(2); sumModal = false; closeModal(); useKey(); };
  $('#sm-hall').onclick = () => { SFX.tap(); leave(); openHall(); };
  $('#sm-dex').onclick = () => { SFX.tap(); leave(); dexFilter = 'all'; renderDex(); show('s-dex'); };
  if (ownedMain() >= TOTAL_CHARS && !col.ended) { const fin = () => { sumModal = false; showEnding(); }; ['#sm-hall', '#sm-dex'].forEach(id => { const b = $(id), f = b.onclick; b.onclick = () => { f(); setTimeout(fin, 400); }; }); }
}
// --- the "dopamine" sequence on the summon result: stamp → count-up → rewards one by one ---
function celebrate(ch, wasNew, sh0, nRewards) {
  const box = $('#modal-box'), at = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const gold = ['255,214,140', '255,255,255', '255,240,200'], rain = ['255,180,240', '170,240,255', '255,246,200', '200,176,255'];
  let tm = 450; const top = RORD.indexOf(ch.rarity);
  if (top >= 2 && wasNew) setTimeout(() => { if (sumModal) FX.rain(top >= 3 ? 140 : 80, { colors: top >= 3 ? PRISM : gold, kind: 'conf', size: 7 }); }, 300);
  if (wasNew) { setTimeout(() => { const n = box.querySelector('.sum-new'); if (!n || !sumModal) return; SFX.stamp(); FX.shake(8); const [x, y] = at(n);
    FX.burst(x, y, 90, { speed: 520, colors: rain, size: 2.4, life: 1.1 }); FX.ring(x, y, { speed: 700, w: 4, c: '255,220,250' }); }, tm); tm += 700; }
  else { const end = col.shards, steps = end - sh0; setTimeout(() => { let k = 0; const nEl = $('#shg-n'), bar = $('#shg-bar'); if (!nEl) return;
      const go = () => { if (!sumModal || !nEl.isConnected) return; k++; const v = sh0 + k; nEl.textContent = `✦ ${v}`; nEl.classList.remove('pop'); void nEl.offsetWidth; nEl.classList.add('pop');
        bar.style.transform = `scaleX(${v % 10 === 0 ? 1 : (v % 10) / 10})`; SFX.tick(k);
        if (v % 10 === 0) { SFX.coin(3); const [x, y] = at(bar); FX.burst(x, y, 60, { speed: 420, colors: gold, size: 2.2, life: 1 }); bar.parentNode.classList.add('full'); }
        if (k < steps) setTimeout(go, Math.max(55, 150 - k * 12)); };
      go(); }, tm); tm += 250 + steps * 110; }
  box.querySelectorAll('.rw-i').forEach((el, i) => { el.style.animationDelay = `${tm + 150 + i * 380}ms`;
    setTimeout(() => { if (!sumModal) return; SFX.coin(i); const [x, y] = at(el); FX.burst(x, y, 50, { speed: 380, colors: gold, size: 2, life: 0.9 }); }, tm + 150 + i * 380); });
  const rw = box.querySelector('.rw'); if (rw) { rw.style.animationDelay = `${tm}ms`; setTimeout(() => { if (sumModal) FX.flash(0.3); }, tm); tm += 150 + nRewards * 380; }
  setTimeout(() => { if (sumModal) SFX.bgm('result'); }, Math.max(1600, tm));
}
function useKey() { if (col.keys <= 0) return; col.keys--; saveCol(); doSummon(rollSpirit(soulVec())); }
function useShards() { if (col.shards < 10) return; col.shards -= 10; saveCol(); doSummon(rollSpirit(soulVec())); }
function startRitual() { ritualMode = true; ritualQuiz(); qi = 0; document.body.classList.add('ritual'); show('s-quiz'); renderQ(true); }
function ritualDone() {
  ritualMode = false; document.body.classList.remove('ritual');
  // today's soul = mostly today's 3 answers + today's guiding star (changes every day), lightly coloured by your base reading,
  // so the daily summon wanders toward different Spirits instead of repeating your main match
  const base = soulVec(), push = {}, mood = {}; AXES.forEach(a => push[a.k] = 0);
  Q.forEach((q, i) => { const pick = answers[i]; if (pick != null) for (const [k, w] of Object.entries(q[2][pick][2])) push[k] += w; });
  const star = AXES[[...dayKey()].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % AXES.length];
  AXES.forEach(a => mood[a.k] = Math.max(0, Math.min(100, 50 + (base[a.k] - 50) * 0.3 + push[a.k] * 13 + (a === star ? 14 : 0))));
  const top = AXES.slice().sort((a, b) => push[b.k] - push[a.k])[0];
  const today = dayKey(), y = new Date(); y.setDate(y.getDate() - 1);
  const fresh = col.last !== today;
  col.streak = col.last === dayKey(y) ? col.streak + 1 : (fresh ? 1 : col.streak); col.last = today;
  if (fresh) { col.days = (col.days || 0) + 1;
    const k = col.days === 3 ? 1 : (col.days % 7 === 0 ? 2 : 0);
    if (k) { col.keys += k; pendingRewards.push(T[lang].rStreak(col.days, k)); } }
  saveCol(); newQuiz(); qi = 0;
  const id = rollSpirit(mood, null, { daily: true }); col.recent = [id, ...(col.recent || [])].slice(0, 6);
  col.fort = { d: today, id, ax: top.k, star: star.k, usual: result ? result.order[0] : top.k }; saveCol();
  doSummon(id, { fort: col.fort });
}

// ---------- rewards ----------
const pendingRewards = [];
const titleNow = () => { const owned_n = ownedMain(); let m = MILES[0]; MILES.forEach(x => { if (owned_n >= x.n) m = x; }); return owned_n ? m[lang] : (lang === 'ja' ? '―' : '—'); };
function checkRewards() {
  const out = pendingRewards.splice(0);
  MILES.forEach(m => { if (ownedMain() >= m.n && !col.miles.includes(m.n)) { col.miles.push(m.n); col.keys += m.k; if (m.n > 1) out.push(T[lang].rMile(m[lang], m.k)); } });
  for (const k in FAC) { if (!col.facs.includes(k) && FAC[k].ids.every(n => owned.has(String(n).padStart(3, '0')))) { col.facs.push(k); col.keys += 2; out.push(T[lang].rFac(FAC_NAME(k), lang === 'ja' ? FAC[k].tj : FAC[k].te)); } }
  const bonds = LINKS.pairs.filter(([a, b]) => owned.has(a) && owned.has(b)).length, tier = Math.floor(bonds / 10);
  if (tier > col.bondTier) { for (let i = col.bondTier + 1; i <= tier; i++) { col.shards += 10; out.push(T[lang].rBond(i * 10)); } col.bondTier = tier; }
  saveCol(); return out;
}
const rewardsHTML = list => list.length ? `<div class="rw"><p class="rw-h">${esc(t('rTitle'))}</p>${list.map(x => `<p class="rw-i">✦ ${esc(x)}</p>`).join('')}</div>` : '';
function showRewardsIfAny() { const r = checkRewards(); if (r.length) { openModal(`${rewardsHTML(r)}<button class="btn-ghost" id="mclose">${esc(t('ok'))}</button>`); SFX.reveal();
  if (ownedMain() >= TOTAL_CHARS && !col.ended) $('#mclose').onclick = () => { closeModal(); setTimeout(showEnding, 250); }; } return r.length; }
function showEnding() {
  col.ended = true; saveCol(); SFX.reveal(); FX.flash(1); FX.burst(FX.W / 2, FX.H / 2, 360, { speed: 1000, colors: ['255,180,240', '170,240,255', '255,246,200', '200,176,255', '255,255,255'], size: 2.8, life: 2, drag: 1.2 });
  openModal(`<div class="ending"><p class="kick">ALL ${TOTAL_CHARS} SPIRITS</p><p class="gild end-h">${esc(t('endTitle'))}</p><p class="end-t">${esc(t('endText'))}</p><p class="end-b">${esc(t('endBadge'))}</p></div><button class="btn-ghost" id="mclose">${esc(t('ok'))}</button>`);
}

// ---------- title menu ----------
(function mountTitle() {
  const menu = $('.title-menu'), start = $('#btn-start'), dex = $('#btn-dex'), cp = $('#btn-compat');
  const row = document.createElement('div'); row.className = 'title-row';
  const rd = document.createElement('button'); rd.className = 'btn-ghost'; rd.id = 'btn-read2'; rd.innerHTML = '<span data-i="readShort"></span>';
  dex.querySelector('span').dataset.i = 'dexShort'; cp.querySelector('span').dataset.i = 'cpShort';
  row.append(rd, dex, cp); menu.appendChild(row);
  const badge = document.createElement('i'); badge.className = 'badge'; badge.id = 'hall-badge'; start.appendChild(badge);
  rd.onclick = () => { SFX.select(1); newQuiz(); qi = 0; const c = FX.circleObj; if (c) tween(c, 'alpha', 0, 1200); show('s-prologue'); };
  start.onclick = () => { if (result) { SFX.select(2); openHall(); } else rd.onclick(); };
  const tw = document.createElement('p'); tw.className = 'title-rank'; tw.id = 'title-rank'; $('.title-wrap').appendChild(tw);
})();
function updateTitle() {
  $('#btn-start span').dataset.i = result ? 'hall' : 'start';
  $('#btn-read2').style.display = result ? '' : 'none';
  const n = (dailyReady() ? 1 : 0) + col.keys + Math.floor(col.shards / 10);
  const b = $('#hall-badge'); b.textContent = n; b.style.display = result && n ? '' : 'none';
  $('#title-rank').innerHTML = result && owned.size ? `<span>${esc(titleNow())}</span><b>${ownedMain()} / ${TOTAL_CHARS}</b>` : '';
  applyLang();
}
const _goTitle = goTitle;
goTitle = async function () { updateTitle(); return _goTitle(); };

// ---------- the Summoning Hall ----------
(function mountHall() {
  const sec = document.createElement('section'); sec.className = 'screen scroll'; sec.id = 's-hall';
  sec.innerHTML = `<header class="dexhead"><button class="chip" id="btn-hall-back" aria-label="Back">‹</button><h2 data-i="hall"></h2></header><div class="res hall" id="hall"></div>`;
  $('#s-dex').after(sec);
  $('#btn-hall-back').onclick = () => { SFX.tap(); goTitle(); };
  const tag = document.createElement('span'); tag.className = 'qwho qritual'; tag.dataset.i = 'todayQ'; $('#qwho').after(tag);
  applyLang();
})();
function openHall() {
  FX.circle(null); renderHall(); show('s-hall'); FX.setTint('#c48bff'); FX.rain(24, { kind: 'star', size: 2.2, colors: ['255,236,190', '220,200,255'], grav: 30, life: 4 });
  if (!col.gift) { col.gift = true; col.keys += 3; saveCol(); renderHall();
    setTimeout(() => { openModal(`<p class="gild" style="font-size:22px;font-weight:800">${esc(t('giftTitle'))}</p><p>${esc(t('giftText'))}</p><p class="keyicons">🗝 🗝 🗝</p><button class="btn-ghost" id="mclose">${esc(t('ok'))}</button>`); SFX.reveal(); }, 350); }
  else setTimeout(() => { if (showRewardsIfAny()) renderHall(); else if (ownedMain() >= TOTAL_CHARS && !col.ended) showEnding(); }, 350);
}
function renderHall() {
  const n = ownedMain(), cnt = r => [CHARS.filter(c => c.rarity === r && owned.has(c.id)).length, CHARS.filter(c => c.rarity === r).length];
  const next = MILES.find(m => m.n > n);
  const mid = new Date(); mid.setHours(24, 0, 0, 0); const left = Math.max(0, mid - Date.now()), hh = Math.floor(left / 3600000), mm = Math.floor(left / 60000) % 60;
  $('#hall').innerHTML = `
    <section class="panel hall-top"><p class="hall-rank">${esc(t('hTitle'))}　<b class="gild">${esc(titleNow())}</b></p>
      <p class="hall-count"><b class="gild">${n}</b><span>/ ${TOTAL_CHARS}</span></p>
      <div class="hall-bar"><div style="width:${n / TOTAL_CHARS * 100}%"></div></div>
      <div class="hall-rar">${['GENESIS', 'LEGEND', 'EPIC', 'RARE'].map(r => { const [a, b] = cnt(r); return `<span style="color:${RAR_C[r]}">${r}<b>${a}/${b}</b></span>`; }).join('')}</div>
      <p class="hall-next">${esc(next ? T[lang].hNext(next.n - n, next[lang]) : t('hDone'))}</p></section>
    <section class="panel hall-daily ${dailyReady() ? 'ready' : ''}"><h3>${esc(t('hDaily'))}</h3>
      ${dailyReady() ? `<p>${esc(t('hDailyText'))}</p><div class="res-actions" style="margin-top:16px"><button class="btn-main" id="h-daily"><span>${esc(t('hDailyBtn'))}</span></button></div>`
        : `<p>${esc(t('hDailyDone'))}<br><span class="dim">${esc(T[lang].hNextIn(hh, mm))}</span></p>${guardId() ? `<p class="ft-mini">⚔ ${esc(lang === 'ja' ? '今日の守護英霊' : 'Today’s Guardian')}：<b>${esc(L(CHARS.find(c => c.id === guardId()).name))}</b></p><div class="res-actions" style="margin-top:10px"><button class="btn-ghost" id="h-fort">${esc(lang === 'ja' ? '今日の占いを見る' : 'See today’s fortune')}</button></div>` : ''}`}
      <p class="hall-streak">${streakAlive() ? `${esc(T[lang].hStreak(col.days))}　` : ''}<span class="dim">${esc(t('hStreakHint'))}</span></p></section>
    <section class="panel"><h3>${esc(t('hMore'))}</h3>
      <div class="hall-res"><div><span>${esc(t('hKeys'))}</span><b>🗝 ${col.keys}</b></div><div><span>${esc(t('hShards'))}</span><b>✦ ${col.shards}</b></div></div>
      <div class="hall-btns"><button class="btn-ghost" id="h-key" ${col.keys ? '' : 'disabled'}>${esc(t('hKeyBtn'))}</button>
        <button class="btn-ghost" id="h-sh" ${col.shards >= 10 ? '' : 'disabled'}>${esc(t('hShardSummon'))}</button>
        <button class="btn-ghost" id="h-pick" ${col.shards >= 50 && n < TOTAL_CHARS ? '' : 'disabled'}>${esc(t('hShardPick'))}</button></div>
      <p class="hall-pity">${esc(T[lang].hPity(10 - col.pity))}</p>
      <p class="dim small">${esc(t('hShardHint'))}<br>${esc(t('hRates'))}</p></section>
    <p class="res-note">${esc(t('disclaimer'))}</p>`;
  if ($('#h-daily')) $('#h-daily').onclick = () => { SFX.select(2); startRitual(); };
  if ($('#h-fort')) $('#h-fort').onclick = () => { SFX.tap(); openModal(`${fortuneHTML(col.fort)}<button class="btn-ghost" id="mclose">${esc(t('close'))}</button>`); };
  $('#h-key').onclick = () => { SFX.select(2); useKey(); };
  $('#h-sh').onclick = () => { SFX.select(2); useShards(); };
  $('#h-pick').onclick = () => { SFX.tap(); openPick(); };
}
function openPick() {
  const list = CHARS.filter(c => !c.secret && c.rarity !== 'GENESIS' && c.rarity !== 'SECRET' && !owned.has(c.id));
  const J = lang === 'ja', RS = ['LEGEND', 'EPIC', 'RARE'].filter(r => list.some(c => c.rarity === r));
  const row = c => `<button class="pk-row" data-id="${c.id}" data-r="${c.rarity}" style="--rc:${RAR_C[c.rarity]}">${c.thumb ? `<img class="sil" src="${esc(c.thumb)}" alt="" loading="lazy" decoding="async">` : '<i class="sil"></i>'}
    <span class="pk-t"><b>No.${c.id}</b><em>${esc(c.rarity)}</em><small>${esc(FAC_NAME(FAC_OF[c.id]))}</small></span><i class="pk-go">›</i></button>`;
  openModal(`<p class="gild" style="font-size:20px;font-weight:800">${esc(t('pickTitle'))}</p><p class="pk-txt">${esc(t('pickText'))}</p>
    <p class="pk-have">${J ? `星の欠片 ${col.shards} 個` : `Star Shards: ${col.shards}`}${col.shards < 50 ? `<small>${J ? '（50個で指名できます）' : ' (50 needed)'}</small>` : ''}</p>
    <div class="pk-tabs"><button class="on" data-f="">${J ? 'すべて' : 'All'} ${list.length}</button>${RS.map(r => `<button data-f="${r}" style="--rc:${RAR_C[r]}">${r} ${list.filter(c => c.rarity === r).length}</button>`).join('')}</div>
    <div class="pk-list">${list.map(row).join('')}</div><button class="btn-ghost" id="mclose">${esc(t('cancel'))}</button>`);
  const box = $('#modal-box');
  box.querySelectorAll('.pk-tabs button').forEach(b => b.onclick = () => { SFX.tap(); box.querySelectorAll('.pk-tabs button').forEach(x => x.classList.toggle('on', x === b));
    box.querySelectorAll('.pk-row').forEach(r => r.hidden = !!b.dataset.f && r.dataset.r !== b.dataset.f); box.querySelector('.pk-list').scrollTop = 0; });
  box.querySelectorAll('.pk-row').forEach(b => b.onclick = () => { const c = CHARS.find(x => x.id === b.dataset.id); SFX.select(0);
    openModal(`${lockBig(c)}<button class="btn-main" id="pk-go"><span>${esc(T[lang].pickConfirm('No.' + c.id))}</span></button><button class="btn-ghost" id="mclose">${esc(t('cancel'))}</button>`);
    $('#pk-go').onclick = () => { if (col.shards < 50) return; col.shards -= 50; saveCol(); closeModal(); SFX.select(3); doSummon(c.id); }; });
}

// ---------- codex ----------
let dexFilter = 'all';
const lockTile = c => `<button class="dx lock" data-id="${c.id}" style="--rc:${RAR_C[c.rarity]}" aria-label="No.${c.id}">${c.thumb ? `<img class="sil" src="${esc(c.thumb)}" alt="" loading="lazy" decoding="async">` : ''}<em>?</em><i class="lr">${esc(c.rarity)}</i><span>No.${c.id}</span></button>`;
const lockBig = c => { const bonds = (LINKS.by[c.id] || []).filter(id => owned.has(id)).length;
  return `<div class="lock-big" style="--rc:${RAR_C[c.rarity]}">${c.art ? `<img class="sil" src="${esc(c.thumb || c.art)}" alt="">` : ''}<em>?</em></div>
    <p class="sum-meta">No.${c.id}　<span style="color:${RAR_C[c.rarity]}">${esc(c.rarity)}</span>　${esc(FAC_NAME(FAC_OF[c.id]))}</p>
    <p class="dim">${esc(t('dexHint'))}</p><p class="gild" style="font-size:20px;font-weight:800;margin:2px 0 8px">「${esc(L(c.title))}」</p>
    ${bonds ? `<p>${esc(T[lang].dexBondHint(bonds))}</p>` : ''}<p class="dim small">${esc(t('dexSilNote'))}</p>`; };
renderDex = function () {
  $('#dexcount').textContent = `${ownedMain()} / ${TOTAL_CHARS}`;
  const bondsDone = LINKS.pairs.filter(([a, b]) => owned.has(a) && owned.has(b)).length;
  let info = $('#dexinfo'); if (!info) { info = document.createElement('div'); info.id = 'dexinfo'; info.className = 'dexinfo'; $('#dexgrid').before(info); }
  let foot = $('#dexfoot'); if (!foot) { foot = document.createElement('div'); foot.id = 'dexfoot'; foot.className = 'dexfoot'; $('#dexgrid').after(foot); }
  info.innerHTML = `<div class="hall-bar"><div style="width:${ownedMain() / TOTAL_CHARS * 100}%"></div></div>
    <p class="dex-sub"><span>${esc(titleNow())}</span><span>${esc(T[lang].dexBonds(`${bondsDone} / ${LINKS.pairs.length}`))}</span></p>
    <div class="dex-tabs"><button data-f="all" class="${dexFilter === 'all' ? 'on' : ''}">${esc(t('dexAll'))}</button>${Object.keys(FAC).map(k => { const ids = FAC[k].ids.map(n => String(n).padStart(3, '0')), got = ids.filter(id => owned.has(id)).length;
      return `<button data-f="${k}" class="${dexFilter === k ? 'on' : ''} ${got === ids.length ? 'done' : ''}" style="--fc:${FAC[k].c}">${esc(FAC_NAME(k))}<b>${got}/${ids.length}</b></button>`; }).join('')}</div>`;
  info.querySelectorAll('.dex-tabs button').forEach(b => b.onclick = () => { SFX.tap(); dexFilter = b.dataset.f; renderDex(); });
  const list = CHARS.filter(c => !c.secret && (dexFilter === 'all' || FAC_OF[c.id] === dexFilter));
  $('#dexgrid').innerHTML = list.map(ch => owned.has(ch.id) ? `<button class="dx own" data-id="${ch.id}" aria-label="${esc(L(ch.name))}">${cardHTML(ch, true)}</button>` : lockTile(ch)).join('');
  hydrate($('#dexgrid'));
  $('#dexgrid').querySelectorAll('.dx.own').forEach(b => b.onclick = () => { SFX.select(0); const ch = CHARS.find(c => c.id === b.dataset.id);
    const bl = (LINKS.by[ch.id] || []).map(id => CHARS.find(c => c.id === id));
    openCharDetail(ch, `${bl.length ? `<div class="bondlist"><p class="rw-h">${esc(t('dexBondList'))}</p>${bl.map(c => owned.has(c.id) ? `<span class="b-on${linkKind(ch.id, c.id) === 'rival' ? ' b-rv' : ''}">${linkKind(ch.id, c.id) === 'rival' ? '⚔ ' : ''}${esc(L(c.name))}</span>` : `<span class="b-off">${esc(t('dexHidden'))}<small>${esc(FAC_NAME(FAC_OF[c.id]))}</small></span>`).join('')}</div>` : ''}`); });
  $('#dexgrid').querySelectorAll('.dx.lock').forEach(b => b.onclick = () => { SFX.tap(); openModal(`${lockBig(CHARS.find(c => c.id === b.dataset.id))}<button class="btn-ghost" id="mclose">${esc(t('close'))}</button>`); });
  foot.innerHTML = `<button class="btn-ghost" id="bk-open">${esc(t('bkTitle'))}</button>`;
  $('#bk-open').onclick = () => { SFX.tap(); openBackup(); };
  document.body.classList.toggle('complete', ownedMain() >= TOTAL_CHARS);
  setTimeout(() => { if (cur === 's-dex' && !$('#modal').classList.contains('on')) { if (!showRewardsIfAny() && ownedMain() >= TOTAL_CHARS && !col.ended) showEnding(); } }, 400);
};
$('#btn-dex-back').onclick = () => { SFX.tap(); goTitle(); };

// ---------- backup code (owned bitmap + shards + keys + pity) ----------
const BK_A = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
// v1 (25 chars): ids 001–100, shards, keys, pity.  v2 (35 chars): + ids 101–140 and secret spirits S01–S08.
const BK_SEC = ['S01', 'S02', 'S03', 'S04', 'S05', 'S06', 'S07', 'X01'];   // the last slot holds the ORIGIN spirit X01
function bkPack(bits) { const idx = []; for (let i = 0; i < bits.length; i += 5) idx.push(parseInt(bits.slice(i, i + 5), 2));
  idx.push(idx.reduce((s, v, i) => s + v * (i + 5), 11) % 32); return idx.map(i => BK_A[i]).join('').match(/.{5}/g).join('-'); }
function backupCode() {
  let bits = ''; for (let i = 1; i <= 100; i++) bits += owned.has(String(i).padStart(3, '0')) ? '1' : '0';
  bits += Math.min(511, col.shards).toString(2).padStart(9, '0') + Math.min(63, col.keys).toString(2).padStart(6, '0') + Math.min(15, col.pity).toString(2).padStart(4, '0') + '1';
  for (let i = 101; i <= 140; i++) bits += owned.has(String(i)) ? '1' : '0';
  BK_SEC.forEach(id => bits += owned.has(id) ? '1' : '0');
  bits += (col.midnight ? '1' : '0') + (col.mirror ? '1' : '0');   // 170 bits = 34 chars + checksum
  return bkPack(bits);
}
function restoreCode(txt) {
  const s = String(txt || '').toUpperCase().replace(/[^2-9A-HJ-NP-Z]/g, '');
  if (s.length !== 25 && s.length !== 35) return false;
  const idx = [...s].map(c => BK_A.indexOf(c)); if (idx.some(i => i < 0)) return false;
  const n = idx.length - 1;
  if (idx.slice(0, n).reduce((a, v, i) => a + v * (i + 5), 11) % 32 !== idx[n]) return false;
  const bits = idx.slice(0, n).map(i => i.toString(2).padStart(5, '0')).join('');
  for (let i = 0; i < 100; i++) if (bits[i] === '1') owned.add(String(i + 1).padStart(3, '0'));
  col.shards = Math.max(col.shards, parseInt(bits.slice(100, 109), 2)); col.keys = Math.max(col.keys, parseInt(bits.slice(109, 115), 2)); col.pity = parseInt(bits.slice(115, 119), 2);
  if (n === 34) {
    for (let i = 0; i < 40; i++) if (bits[120 + i] === '1' && CHARS.find(c => c.id === String(101 + i))) owned.add(String(101 + i));
    BK_SEC.forEach((id, i) => { if (bits[160 + i] === '1' && CHARS.find(c => c.id === id)) owned.add(id); });
    if (bits[168] === '1') col.midnight = true; if (bits[169] === '1') col.mirror = true;
  }
  col.gift = true; saveOwned(); saveCol(); return true;
}
function openBackup() {
  const code = backupCode();
  openModal(`<p class="gild" style="font-size:20px;font-weight:800">${esc(t('bkTitle'))}</p><p>${esc(t('bkText'))}</p>
    <p class="cp-code bk-code" id="bk-code">${esc(code)}</p><button class="btn-ghost" id="bk-copy">${esc(t('cpCopy'))}</button>
    <p class="dim" style="margin-top:18px">${esc(t('bkIn'))}</p><input class="cp-input bk-in" id="bk-in" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="60">
    <p class="cp-err" id="bk-err"></p><button class="btn-main" id="bk-go"><span>${esc(t('bkGo'))}</span></button><button class="btn-ghost" id="mclose">${esc(t('close'))}</button>`);
  $('#bk-copy').onclick = async () => { SFX.tap(); let ok = false; try { await navigator.clipboard.writeText(code); ok = true; } catch (e) {}
    if (!ok) { const r = document.createRange(); r.selectNodeContents($('#bk-code')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } else $('#bk-copy').textContent = t('cpCopied'); };
  $('#bk-go').onclick = () => { if (restoreCode($('#bk-in').value)) { SFX.reveal(); $('#bk-err').style.color = '#9ff0c8'; $('#bk-err').textContent = T[lang].bkOk(owned.size); setTimeout(() => { closeModal(); renderDex(); }, 1200); } else { SFX.tap(); $('#bk-err').style.color = ''; $('#bk-err').textContent = t('bkBad'); } };
}

// ---------- compatibility: the partner's spirit joins your codex ----------
const _revealPair = revealPair;
revealPair = async function (p) {
  const them = CHARS.find(c => c.id === p.id), had = owned.has(them.id);
  owned.add(them.id); saveOwned(); if (!had && typeof REC !== 'undefined') REC.meet(them.id, 'c');
  const run = _revealPair(p);
  const box = $('#cp'), panel = document.createElement('section'); panel.className = 'panel cp-gain';
  panel.innerHTML = `<h3>${esc(t('bondGet'))}</h3><p>${esc(had ? T[lang].bondHave(L(them.name)) : T[lang].bondNew(L(them.name)))}</p>`;
  const anchor = box.querySelector('.panel'); if (anchor) anchor.after(panel);
  await run;
  if (!had) { const r = checkRewards(); if (r.length) panel.insertAdjacentHTML('beforeend', rewardsHTML(r)); }
};

updateTitle();
