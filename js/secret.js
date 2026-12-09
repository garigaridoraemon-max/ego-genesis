'use strict';
// ============================================================================
//  EGO GENESIS — Secret Spirits. They never appear in a Reading or a summon
//  roll; each one shows itself only when its hidden condition is met, and it
//  never counts toward the Codex total. Ids start with 'S'.
//  Only spirits whose illustration really exists are listed here.
// ============================================================================

const SECRETS = [
 {
  id:'S01', secret:true, rarity:'SECRET', element:{ja:'虚無 × 時',en:'Void × Time'}, race:{ja:'観測者',en:'Observer'},
  name:{ja:'ヴェル＝オメガ',en:'Vel-Omega'},
  title:{ja:'終焉を観測する者',en:'Observer at the End'},
  art:'assets/chars/S01.webp', thumb:'assets/chars/S01_s.webp', artPos:'50% 8%',
  palette:['#f4ecff','#e8c06a','#7a3cff','#06040e'],
  profile:{pa:30,se:96,em:50,lo:90,im:88,di:60,fr:50,ha:60,am:30,in:98,cu:96,de:50},
  stats:{atk:9,hp:9,cost:10},
  quote:{ja:'……ようやく、頁の外まで届いたね。すべての物語を最後まで読んだのは、君が初めてだ。',
         en:'…At last, you have reached beyond the page. You are the first to read every story to the end.'},
  personality:{ja:'静かで、何にも動じない。善も悪も、始まりも終わりも、等しく「美しい物語」として眺めている。感情を見せることはほとんどないが、物語を最後まで見届けた者にだけ、ほんのわずかに微笑む。',
               en:'Silent and unshakable. Good and evil, beginnings and endings — it watches them all equally, as “beautiful stories.” It almost never shows feeling, yet for the one who sees a story through to its end, it smiles, ever so slightly.'},
  story:{ja:'天界も深淵も、竜も機械も、星の海も人の世も――この世界のすべては、一冊の「創世の書」に記された物語にすぎない。ヴェル＝オメガは、その書の外側、時間すら流れない虚無の縁から、千年も万年も頁をめくり続けてきた観測者である。背後で砕けた時計の輪は、かつて誰かが世界の結末を書き換えようとした名残だという。すべての英霊がひとつの書に集ったとき、観測者は初めて頁の外から手を伸ばした。読み手であるあなたに、会うために。',
         en:'Heaven and the Abyss, dragons and machines, the sea of stars and the world of humankind — all of it is only a story written in a single “Book of Genesis.” Vel-Omega is the observer who has turned its pages for thousands upon thousands of years from the edge of the void beyond the book, where not even time flows. The shattered clock ring behind it is said to be the scar of someone who once tried to rewrite the world’s ending. When every Spirit gathered into one book, the observer reached out from beyond the page for the first time — to meet you, its reader.'},
  skills:[
   {n:{ja:'時の静止',en:'Stillness of Time'},d:{ja:'時の流れを止め、敵全体を行動不能にする。',en:'Halts the flow of time, stunning every foe.'}},
   {n:{ja:'終焉の頁',en:'The Final Page'},d:{ja:'物語の結末を書き記し、敵全体に大ダメージを与える。',en:'Writes the story’s ending, dealing heavy damage to every foe.'}},
  ],
  hint:{ja:'すべての物語が一冊の書に集うとき、頁の外から誰かがこちらを見る。',
        en:'When every story gathers into one book, someone beyond the page will look back at you.'},
  call:{ja:['頁の外から','すべての物語が一冊の書に集ったとき――頁の向こうから、誰かがこちらを見ていることに気づいた。','頁をめくる'],
        en:['Beyond the Page','As every story gathered into one book, you realized that someone beyond the page was looking back at you.','Turn the page']},
  ready:() => ownedMain() >= TOTAL_CHARS,
 },
 {
  id:'S02', secret:true, rarity:'SECRET', element:{ja:'夜 × 冥火',en:'Night × Ghostfire'}, race:{ja:'不明',en:'Unknown'},
  name:{ja:'ロザリンド・ヴェスペル',en:'Rosalind Vesper'},
  title:{ja:'零時の訪問者',en:'Midnight Caller'},
  art:'assets/chars/S02.webp', thumb:'assets/chars/S02_s.webp', artPos:'50% 10%',
  palette:['#ffe0e6','#c9a24a','#b3203c','#08060e'],
  profile:{pa:62,se:70,em:40,lo:56,im:90,di:30,fr:76,ha:34,am:66,in:94,cu:70,de:38},
  stats:{atk:9,hp:8,cost:9},
  quote:{ja:'こんな夜更けに、まだ起きているのね。……いいわ。今夜は、あなたの扉を叩いてあげる。',
         en:'Still awake at this hour? …Very well. Tonight, I shall knock on your door.'},
  personality:{ja:'優雅で、気まぐれで、何を考えているのか誰にも読めない。夜更かしをする者を咎めるどころか、むしろ愛おしく思っている。上品に微笑みながら、相手が一番隠しておきたい本音だけを、そっと言い当てる癖がある。',
               en:'Elegant, capricious, and impossible to read. Far from scolding those who stay up late, she finds them rather dear. With a refined smile, she has a habit of gently naming the one true feeling you most wanted to hide.'},
  story:{ja:'古い洋館の大時計が零時を打つと、どこからともなく扉を叩く音がする――人界に古くから伝わる怪談の主。喪服のドレスに身を包み、青白い炎の手燭を携えた貴婦人は、眠れずにいる者の部屋にだけ訪れるという。彼女が何者なのか、生者なのか死者なのか、知る者はいない。ただひとつ確かなのは、彼女の灯す青い炎が、昼の光では決して見えない「心の奥」を照らすということだけ。紅い月の夜、彼女はまた誰かの扉の前に立つ。――今夜は、あなたの番だ。',
         en:'When the great clock of an old mansion strikes midnight, a knock sounds at the door from nowhere — so goes a ghost story long told in the human realm. A lady wrapped in a mourning gown, carrying a candlestick of pale blue flame, is said to visit only the rooms of those who cannot sleep. No one knows who she is, or whether she is living or dead. Only one thing is certain: the blue flame she carries lights the depths of the heart that daylight never shows. On nights of the crimson moon, she stands once more before someone’s door. — Tonight, it is yours.'},
  skills:[
   {n:{ja:'零時の誘い',en:'Midnight Invitation'},d:{ja:'敵1体を魅了し、味方を攻撃させる。',en:'Charms one foe into attacking its own allies.'}},
   {n:{ja:'紅月の口づけ',en:'Kiss of the Crimson Moon'},d:{ja:'敵1体に大ダメージを与え、その分だけ自らの体力を回復する。',en:'Deals heavy damage to one foe and restores her own health by that much.'}},
  ],
  hint:{ja:'零時の鐘が鳴るころ、最後の問いまで答えた者の扉を、誰かが叩く。',
        en:'When the midnight bell tolls, someone knocks on the door of the one who answered every last question.'},
  call:{ja:['零時の訪問者','大時計が零時を打った。……こんな夜更けに、誰かが扉を叩いている。','扉を開ける'],
        en:['The Midnight Caller','The great clock struck midnight. …At this late hour, someone is knocking at your door.','Open the door']},
  ready:() => !!col.midnight,
 },
 {
  id:'S03', secret:true, rarity:'SECRET', element:{ja:'影 × 鏡',en:'Shadow × Mirror'}, race:{ja:'鏡像',en:'Reflection'},
  name:{ja:'エゴ',en:'EGO'},
  title:{ja:'鏡の中のもう一人のあなた',en:'The Other You in the Mirror'},
  art:'assets/chars/S03.webp', thumb:'assets/chars/S03_s.webp', artPos:'50% 20%',
  palette:['#efe6ff','#c0c0d8','#7a3cff','#06040c'],
  profile:{pa:50,se:50,em:50,lo:50,im:50,di:50,fr:50,ha:50,am:50,in:50,cu:50,de:50},
  stats:{atk:8,hp:9,cost:9},
  quote:{ja:'同じ答えばかり選んで、何を隠したかったの？　……いいよ。君が見ないふりをした君は、全部ここにいる。',
         en:'Choosing the same answer every time — what were you trying to hide? …It’s fine. Every you that you pretended not to see is right here.'},
  personality:{ja:'顔を持たない。笑い、泣き、怒り、すまし――砕けた鏡の欠片ごとに違う表情を見せ、どれが本当の顔なのかは本人にも分からない。相手の言葉をそのまま真似て返す癖があり、問いかけには必ず問いで答える。けれど、ふと見せる寂しげな声だけは、誰かにとてもよく似ている。',
               en:'It has no face of its own. Laughing, weeping, raging, composed — each shard of the broken mirror shows a different expression, and not even it knows which is real. It has a habit of echoing your words straight back, and always answers a question with a question. Yet the lonely voice it lets slip now and then sounds very much like someone you know.'},
  story:{ja:'魂の診断は、二十の問いであなたの心を映す鏡である。だが、もし誰かが心を映されることを拒み、すべての問いに同じ答えを返し続けたなら――鏡はひび割れ、その奥に「映されなかった心」が溜まっていく。エゴは、そうして生まれた鏡像である。答えなかった本音、選ばなかった選択肢、見ないふりをした感情。そのすべてを抱えて、鏡の中に立ち続けている。この世界の題に冠された名を持つのは偶然ではない。英霊とは、誰かの心の写し身なのだから。そして今、鏡の中のあなたが、外のあなたに手を伸ばす。',
         en:'The Soul Reading is a mirror that reflects your heart through twenty questions. But if someone refuses to be reflected, giving the same answer to every question — the mirror cracks, and behind it gathers “the heart that was never reflected.” EGO is the reflection born that way. The true feelings left unspoken, the choices never chosen, the emotions you pretended not to see — it holds them all as it stands inside the mirror. It is no accident that it bears the name of this world’s title. For every Spirit is a reflection of someone’s heart. And now, the you inside the mirror reaches out to the you outside it.'},
  skills:[
   {n:{ja:'鏡写し',en:'Mirror Image'},d:{ja:'受けたダメージの一部を、そのまま相手に映し返す。',en:'Reflects part of the damage it takes straight back at the attacker.'}},
   {n:{ja:'砕けた自我',en:'Shattered Self'},d:{ja:'無数の鏡の破片を放ち、敵全体に大ダメージを与える。',en:'Hurls countless mirror shards, dealing heavy damage to every foe.'}},
  ],
  hint:{ja:'二十の問いに、ただひとつの答えだけを返し続けた者の前で、鏡はひび割れる。',
        en:'Before the one who gives a single answer to all twenty questions, the mirror cracks.'},
  call:{ja:['鏡の中のもう一人','すべての問いに同じ答えを返したとき――鏡にひびが走った。その奥で、顔のない誰かがこちらを見ている。','鏡に触れる'],
        en:['The Other One in the Mirror','As you gave the same answer to every question, a crack ran across the mirror. Behind it, someone without a face is looking at you.','Touch the mirror']},
  ready:() => !!col.mirror,
 },
];
const SECRET_SLOTS = 3;   // how many secret spirits the Codex teases
SECRETS.forEach(c => CHARS.push(c));

// battle: rank multiplier + signature kits
BT.RMUL.SECRET = 1.35;
BT.SIG.S01 = [{ k: 'stunAll', v: [1] }, { k: 'nova', v: [1.9] }];
BT.SIG.S02 = [{ k: 'charm', v: [] }, { k: 'drain', v: [2.0, 1] }];
BT.SIG.S03 = [{ k: 'avenger', x: 0.3, p: true }, { k: 'nova', v: [1.8] }];

// ---------- text ----------
Object.assign(T.ja, {
  secH: 'SECRET', secSub: '図鑑の外に記された英霊', secLock: '？？？', secHintH: '言い伝え',
  secNote: '条件を満たすと、どこかで姿を現します。', secSoon: 'まだ誰も、その姿を知らない。',
});
Object.assign(T.en, {
  secH: 'SECRET', secSub: 'Spirits written outside the Codex', secLock: '???', secHintH: 'Legend says',
  secNote: 'When its condition is met, it will appear somewhere.', secSoon: 'No one yet knows its form.',
});

// ---------- appearance ----------
let secretBusy = false;
function nextSecret() { return SECRETS.find(c => !owned.has(c.id) && c.ready()); }
function secretCheck() {
  if (secretBusy || $('#modal').classList.contains('on') || cur === 's-summon') return false;
  const c = nextSecret(); if (!c) return false;
  secretBusy = true; SFX.reveal(); FX.flash(0.6, '120,60,255'); FX.shake(10);
  FX.burst(FX.W / 2, FX.H / 2, 220, { speed: 900, colors: ['150,90,255', '255,255,255', '255,214,140', ...PRISM], size: 2.4, life: 1.8, drag: 1.2 });
  const [h, tx, btn] = c.call[lang === 'ja' ? 'ja' : 'en'];
  openModal(`<div class="sec-call"><p class="kick">SECRET</p><p class="gild end-h">${esc(h)}</p><p class="end-t">${esc(tx)}</p></div>
    <button class="btn-main" id="sec-go"><span>${esc(btn)}</span></button>`);
  $('#sec-go').onclick = () => { SFX.select(3); closeModal(); secretBusy = false; doSummon(c.id); };
  return true;
}
// after the "Book of Genesis" ending closes, the observer steps in
const _showEnding = showEnding;
showEnding = function () { _showEnding(); const b = $('#mclose'); if (b) b.onclick = () => { closeModal(); setTimeout(secretCheck, 500); }; };
const _openHall = openHall;
openHall = function () { _openHall(); setTimeout(() => { if (cur === 's-hall') secretCheck(); }, 1100); };
// S02: a full Reading finished during the midnight hour (00:00–00:59, the player's own clock)
const _renderResult = renderResult;
renderResult = function () { const r = _renderResult.apply(this, arguments);
  if (result && result.at && !result._mid) { result._mid = 1; const fresh = Date.now() - result.at < 3600000;
    if (fresh && new Date(result.at).getHours() === 0 && !col.midnight) { col.midnight = true; saveCol(); }
    // S03: every one of the 20 questions answered with the same numeral (Ⅰ–Ⅳ)
    if (fresh && !col.mirror && answers.length >= 20 && answers[0] != null && answers.every(a => a === answers[0])) { col.mirror = true; saveCol(); } }
  setTimeout(() => { if (cur === 's-result') secretCheck(); }, 2200); return r; };

// ---------- codex section ----------
const _renderDex = renderDex;
renderDex = function () {
  _renderDex();
  let box = $('#dexsecret'); if (!box) { box = document.createElement('div'); box.id = 'dexsecret'; box.className = 'dexsecret'; $('#dexgrid').after(box); }
  if (dexFilter !== 'all') { box.innerHTML = ''; return; }
  const tiles = [];
  for (let i = 0; i < SECRET_SLOTS; i++) { const c = SECRETS[i];
    if (c && owned.has(c.id)) tiles.push(`<button class="dx own" data-id="${c.id}" aria-label="${esc(L(c.name))}">${cardHTML(c, true)}</button>`);
    else tiles.push(`<button class="dx lock sec" data-i="${i}" aria-label="SECRET"><em>?</em><i class="lr">SECRET</i><span>No.S${i + 1}</span></button>`); }
  box.innerHTML = `<p class="sec-h"><b>${esc(t('secH'))}</b><span>${esc(t('secSub'))}</span></p><div class="dexgrid">${tiles.join('')}</div>`;
  hydrate(box);
  box.querySelectorAll('.dx.own').forEach(b => b.onclick = () => { SFX.select(0); openCharDetail(CHARS.find(c => c.id === b.dataset.id)); });
  box.querySelectorAll('.dx.lock').forEach(b => b.onclick = () => { SFX.tap(); const c = SECRETS[+b.dataset.i];
    openModal(`<div class="lock-big sec"><em>?</em></div><p class="sum-meta">No.S${+b.dataset.i + 1}　<span style="color:${RAR_C.SECRET}">SECRET</span></p>
      ${c ? `<p class="dim">${esc(t('secHintH'))}</p><p class="gild" style="font-size:17px;font-weight:800;margin:4px 0 10px">${esc(L(c.hint))}</p><p class="dim small">${esc(t('secNote'))}</p>`
          : `<p class="dim">${esc(t('secSoon'))}</p>`}<button class="btn-ghost" id="mclose">${esc(t('close'))}</button>`); });
};

// players who finished the Codex before this update meet the observer on their next visit
setTimeout(() => { if (cur === 's-title') secretCheck(); }, 2500);
