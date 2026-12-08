'use strict';
// ============================================================================
//  EGO GENESIS — new battle screen prototype (separate page; the game itself is untouched).
//  The rules are the game's own: BT (battle_core / ex / ex2) and EGO CHAIN (chain.js), unchanged.
//  Only the presentation is new: the illustrations stand in the hall, three main buttons,
//  hit-stop, one headline at a time, boss entrance, cut-ins, victory and rewards one by one.
//  Nothing here writes the game's save (pre.js maps every key to egproto2_*), and rewards are display only.
// ============================================================================
const $ = s => document.querySelector(s);
const J = () => lang === 'ja';
const tx = (ja, en) => J() ? ja : en;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RGB = { fire: '255,154,106', water: '124,200,255', wind: '154,240,200', earth: '224,184,120', light: '255,232,154', dark: '200,160,255' };
const ico = a => RGB[a] ? `<i class="ai ai-${a}" aria-hidden="true"></i>` : '';
const nm = u => L(u.ch.name);
const short = u => nm(u).split(/[・\s]/)[0];
const G = { spd: 1, auto: false, floor: 15, team: ['001', '101', '037'], str: 1, B: null, queue: [], actor: null, target: null, busy: false, st: null };
const wait = ms => new Promise(r => setTimeout(r, ms / G.spd));
const real = ms => new Promise(r => setTimeout(r, ms));
document.documentElement.lang = lang;
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
Object.assign(G, store.get('eg_proto_setup', {}));
const byId = id => CHARS.find(c => c.id === id);
G.team = (G.team || []).filter(byId).slice(0, 3); if (G.team.length < 3) G.team = ['001', '101', '037'];
document.addEventListener('pointerdown', () => ABC.init(), { capture: true });
// the game's skill effects (bfx*.js, skfx_map.js) call FX.flash / FX.shake: here they use this screen's own, gentler versions
const FX = { flash(v = 1, c) { wash(c || '255,250,240', Math.min(0.22, v * 0.3), 420); }, shake(v = 14) { shake(v >= 14); }, lines: 0, ring() {} };
new MutationObserver(() => { ['bfx', 'bspr'].forEach(id => { const c = document.getElementById(id); if (c && c.parentNode === document.body) { c.style.zIndex = 9; $('#v-battle').appendChild(c); } }); }).observe(document.body, { childList: true });
BFX.init();
const rowRect = side => (side === 'e' ? $('#foes') : $('#party')).getBoundingClientRect();
const posOf = l => [...l].filter(m => elOf(m)).map(m => ctr(m, m.side === 'e' ? 0.42 : 0.35));

// ===================== setup =====================
const FLOORS = [[7, '通常', 'Normal'], [14, '通常', 'Normal'], [15, 'ボス', 'Boss'], [20, 'ボス', 'Boss'], [30, 'ボス', 'Boss']];
const bondPairs = () => { const ps = []; for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const a = G.team[i], b = G.team[j]; if (a && b && (LINKS.by[a] || []).includes(b)) ps.push([a, b]); } return ps; };
let slot = 0;
function renderSetup() {
  const v = $('#v-setup'), team = G.team.map(byId), bp = bondPairs();
  v.innerHTML = `<div class="su-h"><small>PROTOTYPE</small><b>${tx('新しい戦闘画面 ・ 試作', 'New Battle Screen · Prototype')}</b></div>
    <p class="su-p">${tx('本編とは別のページです。ルールは本編と同じ（EGO CHAIN・ブレイク・奥義）で、見た目と演出だけを作り直しています。本編のセーブには一切さわらず、報酬も表示だけです。', 'A separate page from the game. The rules are the game\'s own (EGO CHAIN, Break, Ultimates); only the look and the presentation are new. It never touches your save, and rewards are display only.')}</p>
    <div class="su-sec">${tx('言語', 'Language')}</div>
    <div class="chips"><button class="chip ${J() ? 'on' : ''}" data-lang="ja">日本語</button><button class="chip ${J() ? '' : 'on'}" data-lang="en">English</button></div>
    <div class="su-sec">${tx('階層', 'Floor')}</div>
    <div class="chips">${FLOORS.map(([f, ja, en]) => `<button class="chip ${G.floor === f ? 'on' : ''}" data-f="${f}">${tx(`第${f}層・${ja}`, `F${f} · ${en}`)}</button>`).join('')}</div>
    <div class="su-sec">${tx('編成（下の一覧から3体）', 'Party (pick 3 below)')}</div>
    <div class="chips"><button class="chip" data-pre="bond">${tx('絆ペア入り', 'With a bonded pair')}</button><button class="chip" data-pre="rival">${tx('宿縁ペア入り', 'With fated rivals')}</button><button class="chip" data-pre="rare">${tx('RAREだけ', 'RARE only')}</button><button class="chip" data-pre="rnd">${tx('おまかせ', 'Random')}</button></div>
    <div class="team">${[0, 1, 2].map(i => { const c = team[i]; return `<button class="slot ${slot === i ? 'sel' : ''}" data-slot="${i}">${c ? `<img src="${c.thumb}" alt=""><span>${ico(BT.attrOf ? BT.attrOf(c) : '')}${esc(L(c.name))}</span>` : ''}</button>`; }).join('')}</div>
    <p class="bondnote">${bp.map(([a, b]) => `${linkKind(a, b) === 'rival' ? tx('⚔ 宿縁', '⚔ Fated') : tx('✦ 絆', '✦ Bond')}：${esc(L(byId(a).name))} × ${esc(L(byId(b).name))}`).join('<br>')}</p>
    <div class="su-sec">${tx('強さ', 'Strength')}</div>
    <div class="chips"><button class="chip ${G.str === 1 ? 'on' : ''}" data-str="1">${tx('本編と同じ', 'Same as the game')}</button><button class="chip ${G.str === 2 ? 'on' : ''}" data-str="2">${tx('楽に勝てる', 'Easy win')}</button></div>
    <div class="su-sec">${tx('効果音', 'Sound')}</div>
    <div class="chips"><button class="chip" id="su-abc">${tx('効果音 A / B / C を選ぶ', 'Choose sounds A / B / C')}</button></div>
    <div class="su-sec">${tx('英霊（116体）', 'Spirits (116)')}</div>
    <div class="grid">${CHARS.filter(c => /^\d+$/.test(c.id)).map(c => `<button data-id="${c.id}" class="${G.team.includes(c.id) ? 'in' : ''}" aria-label="${esc(L(c.name))}"><img loading="lazy" src="${c.thumb}" alt="">${ico(BT.attrOf(c))}</button>`).join('')}</div>
    <div class="su-go"><button class="btn" id="su-go">${tx('戦闘開始', 'Start battle')}</button></div>`;
  v.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { store.set('eg_proto_lang', b.dataset.lang); localStorage.setItem('eg_proto_lang', b.dataset.lang); location.search = '?lang=' + b.dataset.lang; });
  v.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { G.floor = +b.dataset.f; save(); renderSetup(); });
  v.querySelectorAll('[data-str]').forEach(b => b.onclick = () => { G.str = +b.dataset.str; save(); renderSetup(); });
  v.querySelectorAll('[data-slot]').forEach(b => b.onclick = () => { slot = +b.dataset.slot; renderSetup(); });
  v.querySelectorAll('[data-pre]').forEach(b => b.onclick = () => { preset(b.dataset.pre); save(); renderSetup(); });
  v.querySelectorAll('.grid [data-id]').forEach(b => b.onclick = () => { const id = b.dataset.id; if (G.team.includes(id)) return; G.team[slot] = id; slot = (slot + 1) % 3; save(); const st = v.scrollTop; renderSetup(); $('#v-setup').scrollTop = st; });
  $('#su-abc').onclick = () => openABC();
  $('#su-go').onclick = () => { ABC.init(); start(); };
}
function preset(k) {
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  if (k === 'bond' || k === 'rival') { const ps = LINKS.pairs.filter(([a, b]) => (linkKind(a, b) === 'rival') === (k === 'rival') && byId(a) && byId(b)), p = rnd(ps); const rest = CHARS.filter(c => !p.includes(c.id) && /^\d+$/.test(c.id)); G.team = [p[0], p[1], rnd(rest).id]; }
  else if (k === 'rare') { const l = CHARS.filter(c => c.rarity === 'RARE').sort(() => Math.random() - 0.5); G.team = l.slice(0, 3).map(c => c.id); }
  else { const l = CHARS.filter(c => /^\d+$/.test(c.id)).sort(() => Math.random() - 0.5); G.team = l.slice(0, 3).map(c => c.id); }
}
const save = () => store.set('eg_proto_setup', { floor: G.floor, team: G.team, str: G.str, spd: G.spd });

// ===================== battle: build =====================
const view = id => { document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === id)); };
const floorBgm = f => f % 10 === 0 ? 'boss2' : BT.isBoss(f) ? 'boss' : 'battle';
function artLoad(img, ch, ty) {   // small picture first, the full illustration as soon as it has arrived
  img.src = ch.thumb || ch.art; const hi = new Image(); hi.onload = () => { img.src = ch.art; requestAnimationFrame(() => frameArt(img, ch.id, ty)); }; hi.src = ch.art;
  requestAnimationFrame(() => frameArt(img, ch.id, ty));
}
function layout(B) {
  const n = B.e.length, bi = B.e.findIndex(f => f.tag === 'boss');
  if (n === 1) return [{ l: 22, w: 56, h: 96, b: 0 }];
  if (n === 2) return bi >= 0 ? B.e.map((f, i) => f.tag === 'boss' ? { l: 30, w: 56, h: 100, b: 0, z: 1 } : { l: -2, w: 36, h: 66, b: 8, z: 0 }) : [{ l: 6, w: 44, h: 86, b: 2 }, { l: 50, w: 44, h: 86, b: 2 }];
  if (bi >= 0) return B.e.map((f, i) => f.tag === 'boss' ? { l: 22, w: 56, h: 100, b: 0, z: 1 } : i < bi ? { l: -4, w: 33, h: 64, b: 9, z: 0 } : { l: 71, w: 33, h: 64, b: 9, z: 0 });
  return [{ l: -1, w: 36, h: 74, b: 6 }, { l: 32, w: 36, h: 86, b: 0, z: 1 }, { l: 65, w: 36, h: 74, b: 6 }];
}
function build() {
  const B = G.B, P = layout(B);
  $('#stage').classList.toggle('boss', B.e.some(f => f.tag === 'boss'));
  $('#foes').innerHTML = B.e.map((f, i) => { const p = P[i]; return `<div class="foe ${f.tag === 'boss' ? 'boss' : ''} enter" data-i="${i}" style="left:${p.l}%;width:${p.w}%;height:${p.h}%;bottom:${p.b}%;z-index:${p.z || 0};--rc:${RGB[f.attr] || '180,60,80'}">
      <div class="body"><i class="rim"></i><img alt=""></div><div class="seals"></div><div class="intent"></div><i class="tgt"></i>
      <div class="info"><div class="nm">${f.tag === 'boss' ? '<b style="font-family:var(--disp);font-size:9px;letter-spacing:.2em;color:#e88">BOSS </b>' : ''}${ico(f.attr)} ${esc(nm(f))}</div><div class="bar hp"><u></u><i></i></div><div class="bar brk"><i></i></div></div></div>`; }).join('');
  $('#party').innerHTML = B.p.map((u, i) => `<div class="ally" data-i="${i}"><div class="art"><div class="b2"><img alt=""></div></div><i class="edge"></i><i class="el ai ai-${u.attr}"></i><i class="ug"></i><i class="ready-t">READY</i>
      <div class="aim"></div><div class="st"></div><div class="hpn"></div><div class="info"><div class="nm">${esc(short(u))}</div><div class="bar"><i></i><b></b></div></div></div>`).join('');
  B.e.forEach((f, i) => artLoad(elOf(f).querySelector('img'), f.ch, f.tag === 'boss' ? 0.3 : 0.32));
  B.p.forEach((u, i) => artLoad(elOf(u).querySelector('img'), u.ch, 0.34));
  document.querySelectorAll('.foe').forEach(el => el.onclick = () => { const f = G.B.e[+el.dataset.i]; if (!f || f.dead || G.B.side !== 'p') return; G.target = f; SFX.tap(); paint(); renderCmd(); });
  document.querySelectorAll('.ally').forEach(el => el.onclick = () => pickActor(G.B.p[+el.dataset.i]));
  $('#fxl').innerHTML = '<div class="darken" id="darken"></div>';
}
const elOf = u => u.side === 'e' ? document.querySelector(`.foe[data-i="${G.B.e.indexOf(u)}"]`) : document.querySelector(`.ally[data-i="${G.B.p.indexOf(u)}"]`);
function ctr(u, fy = 0.4) { const el = elOf(u); if (!el) return [innerWidth / 2, innerHeight / 2]; const r = (el.querySelector('.body') || el.querySelector('.art') || el).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * fy]; }

// ===================== paint =====================
function paint() {
  const B = G.B; if (!B) return;
  if (!G.target || G.target.dead) G.target = BT.alive(B.e)[0] || null;
  const you = B.side === 'p' && !B.over;
  B.e.forEach(f => { const el = elOf(f); if (!el) return;
    el.classList.toggle('dead', f.dead); el.classList.toggle('broken', !!f.broken); el.classList.toggle('stun', !!f.stun);
    el.classList.toggle('target', f === G.target && you);
    const hp = Math.max(0, f.hp / f.max * 100); el.querySelector('.bar.hp i').style.width = hp + '%'; el.querySelector('.bar.hp u').style.width = hp + '%';
    el.querySelector('.bar.brk i').style.width = (f.broken ? 100 : f.brk) + '%';
    const s = el.querySelector('.seals'); if (f.chain && !f.dead) { const can = G.actor && G.actor.side === 'p' && CHAIN.matches(G.actor, f);
      s.innerHTML = f.chain.map((x, j) => `<b class="${j < f.ci ? 'done' : j === f.ci ? 'nx' + (can ? ' hit' : '') : ''}" style="color:rgb(${RGB[x]})">${ico(x)}</b>`).join('<s></s>'); } else s.innerHTML = '';
    const it = el.querySelector('.intent'); const big = you && f.intent && !f.stun && !f.broken && (f.tag === 'boss' && f.intent.a !== 'atk' || f.intent.a === 'ult' || f.intent.a === 'ult2');
    it.classList.toggle('on', !!big); if (big) { const i = f.intent; it.textContent = '⚠ ' + (i.a === 'ult' ? L(f.ul.n) : i.a === 'ult2' ? L(f.ul2.n) : BT.labelOf(f.sk[i.a], lang)); } });
  B.p.forEach(u => { const el = elOf(u); if (!el) return;
    el.classList.toggle('dead', u.dead); el.classList.toggle('act', u === G.actor && !B.over); el.classList.toggle('done', you && !u.dead && u !== G.actor && !G.queue.includes(u));
    const hp = Math.max(0, u.hp / u.max * 100), bar = el.querySelector('.bar'); bar.querySelector('i').style.width = hp + '%'; bar.classList.toggle('low', hp < 30);
    bar.querySelector('b').style.width = Math.min(100, (u.sh || 0) / u.max * 100) + '%';
    el.querySelector('.hpn').textContent = Math.max(0, u.hp).toLocaleString();
    const ug = Math.min(100, Math.floor(u.ug / (u.ugMax > 100 && u.ug >= 100 ? u.ugMax : 100) * 100)); el.querySelector('.ug').style.setProperty('--u', ug);
    const rd = !u.dead && u.ug >= 100; if (rd && !el.classList.contains('ready') && G.st) SFX.gaugeFull(); el.classList.toggle('ready', rd);
    const st = []; if (u.sh > 0) st.push(['up', tx('障壁', 'SHD')]); if (u.buf) st.push(['up', tx('強化', 'UP')]); if (u.weak) st.push(['dn', tx('弱体', 'WK')]); if (u.stun) st.push(['dn', tx('気絶', 'STN')]); if (u.dotT) st.push(['dn', tx('毒', 'PSN')]);
    el.querySelector('.st').innerHTML = st.slice(0, 2).map(([c, t]) => `<i class="${c}">${t}</i>`).join('');
    const aim = you ? B.e.filter(f => !f.dead && !f.stun && f.intent && f.intent.target === u).length : 0; const a = el.querySelector('.aim'); a.classList.toggle('on', aim > 0); a.textContent = aim ? tx(`狙われている${aim > 1 ? '×' + aim : ''}`, `targeted${aim > 1 ? ' ×' + aim : ''}`) : ''; });
  hud();
}
function hud() {
  const B = G.B; if (!B) return; const s = B.cs || { ego: 0, run: 0 };
  $('#hud').innerHTML = `<div class="fl">${esc(tx(`第${G.floor}層`, `F${G.floor}`))}<small>${esc(tx(`${B.turn || 1}ターン`, `Turn ${B.turn || 1}`))}</small></div>
    <div class="ego">EGO ${Array.from({ length: CHAIN.CFG.ego }, (_, i) => `<i class="${i < s.ego ? 'on' : ''}"></i>`).join('')}<span class="run ${s.run ? 'on' : ''}">CHAIN ${s.run}</span></div>
    <button class="hb" id="hb-abc" aria-label="sound">♪ABC</button><button class="hb ${G.auto ? 'on' : ''}" id="hb-auto">AUTO</button><button class="hb ${G.spd === 2 ? 'on' : ''}" id="hb-spd">×${G.spd}</button><button class="hb" id="hb-menu" aria-label="menu">≡</button>`;
  $('#hb-abc').onclick = () => { SFX.tap(); openABC(); };
  $('#hb-auto').onclick = () => { G.auto = !G.auto; SFX.tap(); hud(); renderCmd(); if (G.auto && G.actor && !G.busy && G.B.side === 'p') act(null); };
  $('#hb-spd').onclick = () => { G.spd = G.spd === 2 ? 1 : 2; save(); SFX.tap(); hud(); };
  $('#hb-menu').onclick = () => { SFX.tap(); openMenu(); };
}
function log(s, ms = 1600) { let l = $('#mid .log'); if (!l) { $('#mid').innerHTML = '<div class="log"></div>'; l = $('#mid .log'); } l.textContent = s; l.classList.add('on'); clearTimeout(l._t); l._t = setTimeout(() => l.classList.remove('on'), ms); }

// ===================== commands =====================
function pickActor(u) {
  const B = G.B; if (!B || B.side !== 'p' || G.busy || G.auto || !u || u.dead || u === G.actor || !G.queue.includes(u) || u.stun) return;
  G.queue = G.queue.filter(x => x !== u); G.queue.unshift(G.actor); G.actor = u; SFX.tap(); closeDrawer(); paint(); renderCmd();
}
function chainTag(u, which) {   // what this action does to the chain on the current target
  const B = G.B; if (!u || CHAIN.isSupport(u, which)) return ''; const run = B.cs.run;
  if (which !== 'guard' && CHAIN.matches(u, G.target)) return `<em class="pv">⛓×${CHAIN.CFG.mul[Math.min(CHAIN.CFG.mul.length - 1, run)]}</em>`;
  return run ? `<em class="pv no">${tx('CHAIN終', 'ends')}</em>` : '';
}
function renderCmd() {
  const B = G.B, u = G.actor, c = $('#cmd'); if (!B) return;
  c.classList.toggle('foe', B.side !== 'p' || !u || B.over);
  if (!u || B.side !== 'p' || B.over) { c.innerHTML = `<div class="who"><b>${B.over ? '' : esc(tx('敵の行動', 'Enemy turn'))}</b></div><div class="btns">${btns(null)}</div>`; return; }
  c.innerHTML = `<div class="who">${ico(u.attr)}<b>${esc(nm(u))}</b><span class="sp">SP ${Array.from({ length: BT.SP_MAX }, (_, i) => `<i class="${i < B.sp.p ? 'on' : ''}"></i>`).join('')}</span></div><div class="btns ${G.auto ? 'off' : ''}">${btns(u)}</div>`;
  c.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { if (G.busy || G.auto) return; const a = b.dataset.a;
    if (a === 'sk') return openDrawer('sk'); if (a === 'ultm') return openDrawer('ult'); SFX.select(1); act(a); });
}
function btns(u) {
  if (!u) return `<button class="cb grd" disabled><b>${tx('防御', 'Guard')}</b></button><button class="cb" disabled><b>${tx('技', 'Skill')}</b></button><button class="cb atk" disabled><b>${tx('攻撃', 'Attack')}</b></button><button class="cb ult" disabled><b>${tx('奥義', 'Ult')}</b></button>`;
  const B = G.B, okSk = u.sk.filter(s => s.cd <= 0 && BT.costOf(s) <= B.sp.p).length, ready = u.ug >= 100, bp = BT.bondOf(B, u), two = u.ul2 && u.ug >= 200;
  const opts = (ready ? 1 : 0) + (bp ? 1 : 0) + (two ? 1 : 0), ugp = Math.min(100, Math.floor(u.ug));
  return `<button class="cb grd" data-a="guard"><b>${tx('防御', 'Guard')}</b><small>SP+2</small>${chainTag(u, 'guard')}</button>
    <button class="cb" data-a="sk" ${u.sk.length ? '' : 'disabled'}><b>${tx('技', 'Skill')}</b><small>${tx(`使える ${okSk}`, `${okSk} ready`)}</small></button>
    <button class="cb atk" data-a="atk"><b>${tx('攻撃', 'Attack')}</b><small>${G.target ? esc(tx(`→ ${short(G.target)}`, `→ ${short(G.target)}`)) : ''}</small>${chainTag(u, 'atk')}</button>
    <button class="cb ult ${opts ? 'ready' : ''} ${bp ? 'bond' : ''}" data-a="${opts > 1 ? 'ultm' : two ? 'ult2' : bp && !ready ? 'bond' : 'ult'}" ${opts ? '' : 'disabled'}><b>${bp ? tx('奥義・絆', 'Ult/Bond') : tx('奥義', 'Ult')}</b><small>${opts ? (opts > 1 ? tx(`${opts}つから選ぶ`, `choose of ${opts}`) : 'READY') : ugp + '%'}</small>${opts ? '' : `<span class="gauge"><i style="width:${ugp}%"></i></span>`}</button>`;
}
function openDrawer(kind) {
  const B = G.B, u = G.actor, d = $('#drawer'); if (!u) return; SFX.tap();
  if (kind === 'sk') {
    d.innerHTML = `<h4>${tx('技', 'Skills')} ・ ${esc(nm(u))}<span>SP ${B.sp.p}/${BT.SP_MAX}</span></h4>` + u.sk.map((s, i) => { const c = BT.costOf(s), no = s.cd <= 0 && c > B.sp.p, sup = CHAIN.isSupport(u, i);
      return `<button class="sk" data-i="${i}" ${s.cd > 0 || no ? 'disabled' : ''}><span class="c">${c ? '◆'.repeat(c) : 'FREE'}</span><span class="t"><b>${s.el ? ico(u.attr) + ' ' : ''}${esc(L(s.s.n))}</b><small>${s.cd > 0 ? esc(tx(`あと${s.cd}ターン`, `${s.cd} turn(s)`)) : no ? esc(tx('SPが足りない', 'Not enough SP')) : esc(BT.labelOf(s, lang))}</small></span>${sup ? `<span class="tag no">${tx('支援', 'support')}</span>` : chainTag(u, i).replace('<em class="pv', '<span class="tag').replace('</em>', '</span>')}</button>`; }).join('');
    d.querySelectorAll('.sk').forEach(b => b.onclick = () => { closeDrawer(); SFX.select(2); act(+b.dataset.i); });
  } else {
    const bp = BT.bondOf(B, u), rows = [];
    if (u.ul2 && u.ug >= 200) rows.push(['ult2', 'ultc', tx('真奥義', 'TRUE ULTIMATE'), L(u.ul2.n)]);
    if (u.ug >= 100) rows.push(['ult', 'ultc', tx('奥義', 'ULTIMATE'), L(u.ul.n)]);
    if (bp) { const rv = BT.kindOf(u.ch, bp.ch) === 'rival'; rows.push(['bond', 'bondc', (rv ? tx('宿縁奥義', 'FATED ARTE') : tx('絆奥義', 'BOND ARTE')) + ' × ' + short(bp), BT.bondName(u.ch, bp.ch, lang)]); }
    d.innerHTML = `<h4>${tx('奥義を選ぶ', 'Choose an Ultimate')}</h4>` + rows.map(([a, c, s, n]) => `<button class="sk ${c}" data-a="${a}"><span class="t"><small>${esc(s)}</small><b>${esc(n)}</b></span></button>`).join('');
    d.querySelectorAll('.sk').forEach(b => b.onclick = () => { closeDrawer(); SFX.select(3); act(b.dataset.a); });
  }
  d.classList.add('on');
}
function closeDrawer() { $('#drawer').classList.remove('on'); }
document.addEventListener('pointerdown', e => { const d = $('#drawer'); if (d.classList.contains('on') && !e.target.closest('#drawer') && !e.target.closest('[data-a="sk"],[data-a="ultm"]')) closeDrawer(); });

// ===================== turn flow (same order as the game) =====================
async function start() {
  const B0 = G.B; G.B = null; save();
  const team = G.team.map(byId).map(c => BT.unit(c, 'p', G.str === 2 ? 2.2 : 1));
  const B = BT.battle(team, BT.foesOf(G.floor, CHARS)); G.B = B; G.queue = []; G.actor = null; G.target = null; G.busy = false;
  G.st = { dmg: new Map(), turns: 0 };
  const v = $('#veil'); v.innerHTML = `<div class="fl">${BT.isBoss(G.floor) ? 'BOSS FLOOR' : 'TRIAL TOWER'}<b>${esc(tx(`第${G.floor}層`, `Floor ${G.floor}`))}</b></div>`; v.classList.add('on'); await real(60); v.classList.add('txt');
  SFX.bgm(floorBgm(G.floor)); await real(500);
  view('v-battle'); closeResult(); build(); paint(); renderCmd(); await real(700);
  v.classList.remove('txt'); await real(250); v.classList.remove('on');
  if (B.e.some(f => f.tag === 'boss')) await bossEntrance(B); else await entrance(B);
  if (G.B !== B) return; playerPhase();
}
async function entrance(B) {
  const els = [...document.querySelectorAll('.foe')]; for (const el of els) { el.classList.add('entering'); el.classList.remove('enter'); await real(160); }
  await real(700); els.forEach(el => el.classList.remove('entering'));
}
async function bossEntrance(B, demo) {
  const boss = B.e.find(f => f.tag === 'boss'), bel = elOf(boss); if (!bel) return;
  const o = document.createElement('div'); o.className = 'boss-in'; o.innerHTML = `<div class="bk"></div><div class="plate"><small>BOSS</small><b>${esc(nm(boss))}</b><em>${esc(L(boss.ch.title))}</em></div>`; $('#stage').appendChild(o);
  if (demo) { document.querySelectorAll('.foe').forEach(el => { el.classList.remove('entering'); el.classList.add('enter'); }); await real(400); }
  $('#cmd').style.opacity = 0; $('#party').style.opacity = 0; $('#hud').style.opacity = 0;
  await real(350); ABC.play('boss'); await real(250);
  bel.classList.add('entering'); bel.classList.remove('enter'); o.querySelector('.bk').style.opacity = .35;
  await real(900); $('#stage').classList.add('shake'); setTimeout(() => $('#stage').classList.remove('shake'), 450);
  o.classList.add('show'); await real(1700);
  o.classList.remove('show'); o.querySelector('.bk').style.opacity = 0;
  for (const el of document.querySelectorAll('.foe.enter')) { el.classList.add('entering'); el.classList.remove('enter'); await real(140); }
  ['#cmd', '#party', '#hud'].forEach(s => { $(s).style.transition = 'opacity .5s'; $(s).style.opacity = 1; });
  await real(800); o.remove(); document.querySelectorAll('.foe').forEach(el => el.classList.remove('entering'));
}
async function playerPhase() {
  const B = G.B; if (!B || B.over) return; G.st.turns = B.turn;
  CHAIN.begin(B); const ev = BT.startPhase(B, 'p'); await hits(null, ev, {}); if (G.B !== B) return; if (B.over) return end();
  BT.plan(B, 'e'); G.queue = B.p.filter(u => !u.dead); paint(); log(tx('あなたのターン', 'Your turn'), 1100); nextActor();
}
async function nextActor() {
  const B = G.B; if (!B || B.over) return;
  while (G.queue.length) { const u = G.queue.shift(); if (u.dead) continue; if (!BT.alive(B.e).length) { G.queue = []; break; }
    if (u.stun) { u.stun--; if (!u.stun) u.sleep = 0; log(tx(`${short(u)}は動けない`, `${short(u)} cannot move`)); paint(); await wait(700); continue; }
    G.actor = u; paint(); renderCmd(); if (G.auto) setTimeout(() => act(null), 420 / G.spd); return; }
  G.actor = null; BT.endPhase(B, 'p'); paint(); renderCmd(); if (B.over) return end(); await wait(450); foePhase();
}
async function act(a) {
  const B = G.B, u = G.actor; if (!B || B.over || !u || G.busy) return;
  let tg = G.target;
  if (a === null) { const d = BT.think(B, u, true); a = d.a; tg = d.target && d.target.side === 'e' ? d.target : tg; }
  else if (/^\d+$/.test(a)) a = +a;
  if (typeof a === 'number') { const sk = u.sk[a]; if (!sk || sk.cd > 0 || BT.costOf(sk) > B.sp.p) return; }
  if (a === 'bond' && !BT.bondOf(B, u)) return; if (a === 'ult' && u.ug < 100) return;
  G.busy = true; $('#cmd .btns') && $('#cmd .btns').classList.add('off');
  const r = CHAIN.act(B, u, a, tg, 1);
  await present(u, r); BT.check(B);
  G.busy = false; if (G.B !== B) return; if (B.over) { G.actor = null; return end(); } nextActor();
}
async function foePhase() {
  const B = G.B; if (!B || B.over) return; renderCmd(); log(tx('敵のターン', 'Enemy turn'), 1000);
  await hits(null, BT.startPhase(B, 'e'), {}); if (G.B !== B) return; if (B.over) return end(); await wait(300);
  for (const u of B.e) { if (u.dead || B.over || G.B !== B) continue; if (!BT.alive(B.p).length) break;
    if (u.stun) { u.stun--; if (!u.stun) u.sleep = 0; log(u.broken ? tx(`${short(u)}は崩れている`, `${short(u)} is broken`) : tx(`${short(u)}は動けない`, `${short(u)} cannot move`)); paint(); await wait(650); continue; }
    G.actor = u; paint(); await wait(260);
    const d = BT.resolve(B, u); await present(u, { ev: BT.act(B, u, d.a, d.target) }); BT.check(B); }
  if (G.B !== B) return; G.actor = null; BT.endPhase(B, 'e'); paint(); if (B.over) return end(); await wait(300); B.turn++; playerPhase();
}

// ===================== presentation =====================
const fxl = () => $('#fxl');
function put(cls, x, y, css = '', ms = 900) { const d = document.createElement('div'); d.className = cls; d.style.cssText = `left:${x}px;top:${y}px;${css}`; fxl().appendChild(d); setTimeout(() => d.remove(), ms); return d; }
function ring(x, y, c, s = 9, ms = 600) { put('ring', x, y, `--c:${c};--s:${s};animation-duration:${ms}ms`, ms + 50); }
function sparks(x, y, c, n = 10, r = 70) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, d = r * (0.4 + Math.random() * 0.6); put('spark', x, y, `--c:${c};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px`, 560); } }
function shards(x, y, c, n = 14, r = 120) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, d = r * (0.5 + Math.random() * 0.6); put('shard', x, y, `--c:${c};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 20}px;--r:${Math.round(Math.random() * 540 - 270)}deg`, 850); } }
function slash(x, y, c, len = 150, ang = -22) { put('slash', x - len / 2 * Math.cos(ang * Math.PI / 180), y - len / 2 * Math.sin(ang * Math.PI / 180), `--c:${c};width:${len}px;rotate:${ang}deg`, 320); }
function wash(c, o = 0.3, ms = 450) { put('wash', 0, 0, `--c:${c};--o:${o};--d:${ms}ms`, ms + 50); }
function shake(big) { const s = $('#stage'), k = big ? 'shake2' : 'shake'; s.classList.remove('shake', 'shake2'); void s.offsetWidth; s.classList.add(k); setTimeout(() => s.classList.remove(k), big ? 620 : 400); }
function num(u, txt, cls, c) { const [x, y] = ctr(u, u.side === 'e' ? 0.45 : 0.3), el = elOf(u), k = el ? (el._nk = ((el._nk || 0) + 1) % 4) : 0;
  put('num ' + cls, x + [0, -24, 22, -10][k], y - [0, 12, 20, 6][k], `--c:${c || '255,255,255'}`, 1050).textContent = txt; }
async function hitstop(ms) { const s = $('#stage'); s.classList.add('hs'); await real(ms); s.classList.remove('hs'); }
const LBL = { shield: ['障壁', 'Shield', 1], buff: ['強化', 'Power up', 1], weak: ['弱体', 'Weakened'], stun: ['気絶', 'Stunned'], mark: ['弱点', 'Marked'], curse: ['呪い', 'Cursed'], sleep: ['睡眠', 'Asleep'],
  blind: ['暗闇', 'Blinded'], charm: ['魅了', 'Charmed'], slow: ['鈍足', 'Slowed'], revive: ['復活', 'Revived', 1], miss: ['MISS', 'MISS'], block: ['無効', 'Blocked', 1], eva: ['回避', 'Evade', 1], refl: ['反射', 'Reflect', 1],
  taunt: ['挑発', 'Taunt', 1], critup: ['会心↑', 'Crit up', 1], gup: ['守り↑', 'Guard up', 1], rgn: ['再生', 'Regen', 1], ugup: ['奥義↑', 'Ult up', 1], spup: ['SP↑', 'SP up', 1], dispel: ['解除', 'Dispel'],
  endure: ['踏みとどまった', 'Endured', 1], vanish: ['消えた', 'Vanished', 1], wake: ['目覚めた', 'Woke up', 1], again: ['再行動', 'Acts again', 1], noheal: ['回復不可', 'No healing'], exec: ['処刑', 'Execute'], dot: ['蝕み', 'Afflicted'] };
const RXN = { vapor: ['蒸発', 'VAPORIZE', '255,150,90'], wildfire: ['延焼', 'WILDFIRE', '255,120,40'], magma: ['溶岩', 'MAGMA', '255,90,30'], frost: ['凍結', 'FREEZE', '150,225,255'],
  mire: ['泥濘', 'QUAGMIRE', '170,140,90'], sandstorm: ['砂嵐', 'SANDSTORM', '230,200,130'], annihilate: ['対消滅', 'ANNIHILATION', '235,205,255'], radiance: ['聖輝', 'RADIANCE', '255,240,170'], corrode: ['侵蝕', 'CORROSION', '180,90,230'] };

// the headline queue: one at a time, never two over each other
let callQ = Promise.resolve();
function call(big, small, kind = '', ms = 900, c) {
  const p = callQ.then(async () => { const d = document.createElement('div'); d.className = 'call in ' + kind; if (c) d.style.setProperty('--c', c);
    d.innerHTML = `<b>${big}</b>${small ? `<small>${small}</small>` : ''}`; $('#v-battle').appendChild(d); await real(ms / Math.min(G.spd, 1.5)); d.classList.remove('in'); d.classList.add('out'); setTimeout(() => d.remove(), 300); await real(140); });
  callQ = p; return p;
}

async function present(u, r) {
  const B = G.B, ev = r.ev, use = ev[0]; if (!use || !elOf(u)) return; const foe = u.side === 'e', rest = ev.slice(1), el = elOf(u), C = RGB[u.attr] || '255,255,255';
  const o = { u, r, kind: 'atk', c: C };
  if (use.a === 'atk') { log(tx(`${short(u)}の攻撃`, `${short(u)} attacks`), 1000); el.classList.add('lunge'); SFX.swing(B.turn); await wait(150); }
  else if (use.a === 'guard') { log(tx(`${short(u)}は身を守る`, `${short(u)} guards`), 1000); SFX.shield(); const [x, y] = ctr(u); ring(x, y, '150,210,255', 6, 500); }
  else if (use.a === 'ult' || use.a === 'ult2') { o.kind = 'ult'; await ultCut(u, use.a === 'ult2'); }
  else if (use.a === 'bond') { o.kind = 'ult'; await bondCut(u, use.p); }
  else if (use.sk) { o.kind = 'sk'; const sk = use.sk; log(`${short(u)}「${L(sk.s.n)}」`, 1300);
    const TH = SKTH.sk(u, sk), TK = TH ? TH.key : u.attr, [sx, sy] = ctr(u, foe ? 0.42 : 0.35);
    o.mode = /hit|pierce|cleave|aoe|burn|poison|rand|blood|nova|execute|gamble|drain|dream|stun|freeze|weak|silence|mark|blind|charm|judge|dispel|vanish|blaze|gale|flash|erode/.test(sk.k) ? 'spell' : 'support'; o.wide = /aoe|burn|freeze|nova|stunAll|gale|haste/.test(sk.k); o.hs = TH && TH.hs; o.fa = TK;
    if (foe && u.tag === 'boss') { $('#darken').classList.add('on'); await wait(450); $('#darken').classList.remove('on'); }
    el.classList.add(foe ? 'lunge' : 'cast'); SFX.cast(TH ? TH.se : u.attr, false, TH); BFX.charge(sx, sy, TK, 26);
    await wait(260);
    const tgs = new Set(), als = new Set();
    rest.forEach(e => { if (!e.u || e.self) return; if (e.u.side !== u.side && /dmg|stun|weak|mark|sil|blind|charm|exec|dot/.test(e.t)) tgs.add(e.u); else if (e.u.side === u.side && /heal|shield|buff|revive|cd|taunt|guard/.test(e.t)) als.add(e.u); });
    if (!tgs.size && o.mode === 'spell') BT.alive(foe ? B.p : B.e).slice(0, 1).forEach(x => tgs.add(x));
    if (!als.size && o.mode !== 'spell') als.add(u);
    const cx = { c: [sx, sy], T: posOf(tgs), A: posOf(als), row: rowRect(foe ? 'p' : 'e'), mine: rowRect(u.side), el: TK, big: false, v: sk.v, thm: TH, sig: TH && TH.sig };
    if (SKFX.has(sk.k)) { o.mode = 'custom'; const ms = SKFX.run(sk.k, cx); SIGFX.skill(u, u.sk.indexOf(sk), cx); await wait(Math.min(ms, 900)); }
    else { SIGFX.skill(u, u.sk.indexOf(sk), cx); if (o.mode === 'spell' && !o.wide && cx.T[0]) { BFX.bolt(sx, sy, cx.T[0][0], cx.T[0][1], TK); await wait(200); } else await wait(160); } }
  await hits(u, rest, o);
  el.classList.remove('lunge', 'cast'); if (foe) { el.classList.add('back'); setTimeout(() => el.classList.remove('back'), 400); }
  if (!foe && r.tg) await chainCalls(r);
  paint(); await wait(260);
}
// animate the engine's events; the first hit on the chain target shatters a link, with its sound, at the moment of impact
async function hits(u, list, o) {
  if (!list || !list.length) return; let first = true, n = 0, healed = false;
  for (const e of list) { const tu = e.u; if (!tu || !elOf(tu)) continue; const tel = elOf(tu);
    if (e.t === 'dmg') {
      const [x, y] = ctr(tu, tu.side === 'e' ? 0.42 : 0.35), C = o.c || '255,255,255', big = o.kind === 'ult' || e.crit || e.v >= tu.max * 0.25;
      if (u && G.st && u.side === 'p' && tu.side === 'e') G.st.dmg.set(u, (G.st.dmg.get(u) || 0) + e.v);
      const at = o.fa || (u ? u.attr : 'red'), strong = e.crit || e.af > 1;
      if (e.dot) BFX.sparks(x, y, 10, 'dark', 160, { up: 80 });
      else if (o.mode === 'custom' || o.kind === 'ult') { BFX.impact(x, y, at, strong || o.kind === 'ult'); if (strong) BFX.sparks(x, y, 20, at, 520); }
      else if (o.mode === 'spell') { if (first) BFX.spell(at, x, y, strong || o.wide); BFX.impact(x, y, at, strong); }
      else { BFX.slash(x, y, at, n); BFX.impact(x, y, at, strong); }
      // hit-stop: the whole stage holds for a moment on contact, the target flashes white
      tel.classList.add('flash-w'); const hs = e.dot ? 0 : o.kind === 'ult' && first ? 150 : e.crit ? 110 : 65;
      if (e.dot) SFX.hit(false); else SFX.elHit(o.hs || (u ? u.attr : 'dark'), big, e.crit, n);
      if (first && o.r && o.r.hit && tu === o.r.tg) { ABC.play('link', o.r.run); shards(x, y - 40, RGB[u.attr] || C, 8, 80); }
      if (first && o.kind === 'ult') { ABC.play('ult', u ? u.attr : 'light'); wash(C, 0.16, 420); }
      if (hs) await hitstop(hs); tel.classList.remove('flash-w');
      const k = big ? 'knock-big' : 'knock'; tel.classList.remove('knock', 'knock-big'); void tel.offsetWidth; tel.classList.add(k); setTimeout(() => tel.classList.remove(k), 520);
      if (big && first) shake(o.kind === 'ult');
      num(tu, e.v.toLocaleString(), (e.crit ? 'crit' : '') + (tu.side === 'p' ? ' foe' : '') + (e.v >= tu.max * 0.3 ? ' big' : ''), RGB[u && u.attr] || '255,255,255');
      first = false; n++; paint(); await wait(o.kind === 'ult' ? 110 : 90); continue;
    }
    if (e.t === 'heal') { num(tu, '+' + (e.v || 0).toLocaleString(), 'heal'); BFX.heal(...ctr(tu, 0.4)); if (!healed) { SFX.heal(); healed = true; } await wait(60); continue; }
    if (e.t === 'ko') { await wait(120); SFX.ko(tu.side === 'e'); { const bd = tel.querySelector('.body') || tel.querySelector('.art'); if (bd) BFX.dissolve(bd.getBoundingClientRect(), tu.side === 'e' ? 'dark' : 'red'); } paint(); if (tu.side === 'e') { const [x, y] = ctr(tu, 0.45); sparks(x, y, '255,255,255', 14, 90); await wait(380); } continue; }
    if (e.t === 'break') { const [x, y] = ctr(tu, 0.4); shards(x, y, '255,236,180', 16, 140); ABC.play('brk'); shake(true); paint(); call('BREAK', tx('崩れた ― 次の行動を封じる', 'Broken — its next action is lost'), 'brk', 950); await callQ; continue; }
    if (e.t === 'react') { const R = RXN[e.r]; if (R) { num(tu, J() ? R[0] : R[1], 'sm', R[2]); const [x, y] = ctr(tu, 0.42); ring(x, y, R[2], 8, 600); } await wait(140); continue; }
    if (e.t === 'phase') { SFX.awaken && SFX.awaken(); wash('255,40,70', 0.35, 700); shake(true); await call(tx('覚醒', 'AWAKENED'), esc(tx(`${nm(tu)}が真の力を解放した`, `${nm(tu)} unleashes true power`)), 'lose', 1300, '255,60,90'); continue; }
    const lb = LBL[e.t]; if (lb && !e.self) { num(tu, J() ? lb[0] : lb[1], 'sm', lb[2] ? '150,210,255' : '255,120,140');
      { const [x, y] = ctr(tu, 0.4); if (e.t === 'shield' || e.t === 'block' || e.t === 'refl') BFX.barrier(x, y); else if (lb[2]) BFX.buff(x, y); else BFX.debuff(x, y); }
      if (e.t === 'stun' || e.t === 'sleep') SFX.stun(); else if (e.t === 'buff' || e.t === 'critup' || e.t === 'gup') SFX.buff(); else if (e.t === 'weak' || e.t === 'curse' || e.t === 'mark') SFX.debuff();
      await wait(70); }
  }
}
// EGO CHAIN headlines, in order: the link (already heard at impact) → BREAK → (darkness first) EGO BURST
async function chainCalls(r) {
  if (!r.hit) return; const tg = r.tg, B = G.B;
  if (r.broke) { const [x, y] = ctr(tg, 0.4); await callQ; shards(x, y - 20, RGB[G.actor ? G.actor.attr : 'light'] || '255,236,180', 18, 150); ABC.play('brk'); shake(true); paint();
    await call('BREAK', tx('鎖をすべて砕いた ― 次の行動を封じる', 'Chain shattered — its next action is lost'), 'brk', 1000); }
  else await call(r.run >= 2 ? 'CHAIN ' + r.run : tx('鎖砕き', 'LINK BREAK'), tx(`鎖 ${tg.ci}/${tg.chain.length}　威力 ×${r.mul}`, `link ${tg.ci}/${tg.chain.length} · power ×${r.mul}`), 'link', 700, RGB[r.ev[0].u.attr]);
  if (r.burst) await burstFx();
}
async function burstFx(demo) {
  await callQ; const st = $('#stage'); st.classList.add('dim'); $('#darken').classList.add('on'); await real(380);
  const d = ABC.play('burst'); if (d) await real(d * 1000 - 60);
  $('#darken').classList.remove('on'); st.classList.remove('dim');
  ring(innerWidth / 2, innerHeight * 0.3, '190,140,255', 16, 900); wash('170,120,255', 0.22, 600); shake(false);
  if (!demo) paint();
  await call('EGO BURST', tx('SP +2 ／ 敵のブレイク +35 ／ 味方の奥義 +20%', 'SP +2 / foes Break +35 / allies Ultimate +20%'), 'burst', 1500);
}
// Ultimate: darkness and the illustration first, the light only on impact
function cutHTML(heroes, small, big, lines, c) {
  return `<i class="shade"></i><i class="lb t"></i><i class="lb b"></i><i class="rule"></i>${heroes.map((u, i) => `<div class="hero h${i + 1}"><img alt=""></div>`).join('')}
    <div class="ttl"><small>${small}</small><b>${big}</b>${lines.map(([w, s]) => `<q>${w ? `<em>${esc(w)}</em>` : ''}${esc(s)}</q>`).join('')}</div><span class="skip">${tx('タップで進む', 'tap to continue')}</span>`;
}
async function showCut(cls, heroes, html, c, ms) {
  const cut = $('#cut'); cut.className = 'cut ' + cls; cut.style.setProperty('--c', c); cut.innerHTML = html;
  heroes.forEach((u, i) => { const img = cut.querySelector(`.h${i + 1} img`); img.src = u.ch.art; img.onload = () => frameArt(img, u.ch.id, 0.3); frameArt(img, u.ch.id, 0.3); });
  await real(30); cut.classList.add('on');
  await new Promise(res => { const t = setTimeout(res, ms / Math.min(G.spd, 1.6)); cut.onclick = () => { clearTimeout(t); res(); }; });
  cut.onclick = null; cut.classList.remove('on'); await real(260); cut.innerHTML = ''; cut.className = 'cut';
}
async function ultCut(u, two) {
  const ul = two ? u.ul2 : u.ul, LN = typeof ULT_LINES !== 'undefined' && ULT_LINES[u.ch.id], line = LN ? (two && LN[2] ? (J() ? LN[2] : LN[3]) : (J() ? LN[0] : LN[1])) : '';
  log(tx(`${short(u)}の${two ? '真奥義' : '奥義'}`, `${short(u)}'s ${two ? 'True ' : ''}Ultimate`), 1500);
  SFX.ultCut(u.attr, u.side === 'e', two); $('#stage').classList.add('dim');
  const sm = (u.side === 'e' ? 'ENEMY ' : '') + (two ? 'TRUE ULTIMATE' : 'ULTIMATE');
  await showCut('', [u], cutHTML([u], sm, esc(L(ul.n)), line ? [['', line]] : [], RGB[u.attr]), RGB[u.attr], line ? 2000 : 1400);
  $('#stage').classList.remove('dim');
  const TH = SKTH.ult(u, two), foe = u.side === 'e', tg = BT.alive(foe ? G.B.p : G.B.e);
  SFX.cast(TH ? TH.se : u.attr, true, TH);
  const ms = SIGFX.ult(u, { c: ctr(u, 0.35), T: posOf(tg), A: [], row: rowRect(foe ? 'p' : 'e'), thm: TH, sig: TH && TH.sig }, two);
  await wait(Math.min(ms, 1500) * 0.75);
}
async function bondCut(u, p) {
  const rv = BT.kindOf(u.ch, p.ch) === 'rival', name = BT.bondName(u.ch, p.ch, lang), D = typeof BOND_LINES !== 'undefined' && BOND_LINES[[u.ch.id, p.ch.id].sort().join('-')];
  const lines = []; if (D) { const a = D[0] === u.ch.id ? u : p, b = a === u ? p : u; lines.push([short(a), J() ? D[1] : D[2]], [short(b), J() ? D[3] : D[4]]); }
  log(`${short(u)} × ${short(p)}`, 1800); SFX.ultCut(u.attr, false, true); $('#stage').classList.add('dim');
  await showCut('duo', [u, p], cutHTML([u, p], (rv ? 'FATED ARTE' : 'BOND ARTE') + ` ・ ${esc(short(u))} × ${esc(short(p))}`, esc(name), lines, rv ? '255,120,120' : '255,190,220'), rv ? '255,120,120' : '255,190,220', lines.length ? 2800 : 1600);
  $('#stage').classList.remove('dim'); SFX.cast(u.attr, true);
  const r = rowRect('e'); BFX.burstRing(r.left + r.width / 2, r.top + r.height * 0.55, u.attr, 240); setTimeout(() => BFX.burstRing(r.left + r.width / 2, r.top + r.height * 0.55, p.attr, 280), 260);
  BT.alive(G.B.e).forEach((f, i) => { const [x, y] = ctr(f, 0.42); BFX.meteor(x - 12, y, u.attr, i * 0.12); BFX.meteor(x + 12, y, p.attr, i * 0.12 + 0.22); });
  await wait(900);
}

// ===================== end =====================
async function end() {
  const B = G.B; if (!B || G.ended === B) return; G.ended = B; await callQ; renderCmd();
  const win = B.over === 'win'; await wait(500); SFX.bgm(null);
  if (!win) { $('#stage').classList.add('dim'); await call(tx('敗北', 'DEFEAT'), tx('英霊たちは退いた', 'Your spirits withdraw'), 'lose', 1600); }
  else { ABC.p('burst_bong', 0, 0.45, 1); $('#stage').classList.add('dim'); }
  const mvp = win ? [...G.st.dmg.entries()].sort((a, b) => b[1] - a[1])[0] : null, m = mvp ? mvp[0] : BT.alive(B.p)[0] || B.p[0], s = B.cs || {};
  const f = G.floor, soul = 20 + f * 4, els = [...new Set(B.e.map(x => x.attr))].slice(0, 2);
  const rows = win ? [['<i class="ai ai-soul"></i>', tx('魂の結晶', 'Soul crystals'), '+' + soul], ...els.map(a => [ico(a), tx(`${BT.ATTR_L[a][0]}の結晶`, `${BT.ATTR_L[a][1]} crystal`), '×' + (2 + Math.floor(f / 6))]), ...(BT.isBoss(f) ? [['✦', tx('初回突破の報酬', 'First-clear reward'), tx('召喚の鍵 ×1', 'Summon key ×1')]] : [])] : [];
  const o = document.createElement('div'); o.className = 'result'; o.id = 'result';
  o.innerHTML = `${win ? `<div class="mvp"><img alt=""></div>` : ''}<div class="head"><b>${win ? 'VICTORY' : 'DEFEAT'}</b><small>${esc(win ? tx(`第${f}層 突破`, `Floor ${f} cleared`) : tx(`第${f}層`, `Floor ${f}`))}</small></div>
    <div class="box">${win && m ? `<div class="say"><em>MVP ・ ${esc(nm(m))}</em>${esc(tx('「', '“'))}${esc(L(m.ch.quote))}${esc(tx('」', '”'))}</div>` : ''}${rows.map(([i, n, v]) => `<div class="rw"><span class="ic">${i}</span><span>${esc(n)}</span><b>${esc(v)}</b></div>`).join('')}
      <p class="stat">${esc(tx(`鎖砕き ${s.shatter || 0} ・ BREAK ${s.breaks || 0} ・ EGO BURST ${s.bursts || 0} ・ 最大CHAIN ${s.best || 0} ・ ${B.turn}ターン`, `Links ${s.shatter || 0} · BREAK ${s.breaks || 0} · EGO BURST ${s.bursts || 0} · Best CHAIN ${s.best || 0} · ${B.turn} turns`))}</p>
      <div class="acts"><button class="btn" id="rs-again">${tx('もう一度', 'Again')}</button><button class="btn ghost" id="rs-back">${tx('編成へ', 'Party')}</button></div>
      <p class="note">${tx('試作のため、報酬は表示だけで保存されません', 'Prototype: rewards are shown only, never saved')}</p></div>`;
  $('#v-battle').appendChild(o); if (win && m) { const im = o.querySelector('.mvp img'); im.src = m.ch.art; im.onload = () => frameArt(im, m.ch.id, 0.34); frameArt(im, m.ch.id, 0.34); }
  await real(60); o.classList.add('on'); await real(win ? 1500 : 600);
  const rw = [...o.querySelectorAll('.rw')]; for (let i = 0; i < rw.length; i++) { rw[i].classList.add('on'); ABC.p('link_clink', 0, 0.3, 0.75 + i * 0.06); await real(380); }
  o.querySelector('.stat').classList.add('on'); await real(250); o.querySelector('.acts').classList.add('on');
  $('#rs-again').onclick = () => { SFX.select(3); start(); };
  $('#rs-back').onclick = () => back();
}
function closeResult() { const r = $('#result'); if (r) r.remove(); $('#stage').classList.remove('dim'); G.ended = null; }
async function back() { const v = $('#veil'); v.innerHTML = ''; v.classList.add('on'); await real(450); G.B = null; closeResult(); closeSheet(); SFX.bgm(null); view('v-setup'); renderSetup(); v.classList.remove('on'); }

// ===================== sheets: menu, sound A/B/C =====================
function openSheet(html) { const s = $('#sheet'); s.innerHTML = html; s.classList.add('on'); return s; }
function closeSheet() { $('#sheet').classList.remove('on'); }
function openMenu() {
  const s = openSheet(`<h3>${tx('メニュー', 'Menu')}<button id="sh-x">${tx('閉じる', 'Close')}</button></h3>
    <div class="row"><button class="btn ghost" id="mn-back">${tx('退却して編成へ', 'Retreat to party')}</button><button class="btn ghost" id="mn-mute">${SFX.muted ? tx('音を出す', 'Sound on') : tx('音を消す', 'Mute')}</button></div>
    <p>${tx('この画面は試作です。本編の戦闘・セーブには影響しません。', 'This screen is a prototype. It never affects the game\'s battles or save.')}</p>`);
  $('#sh-x').onclick = closeSheet; $('#mn-back').onclick = () => back(); $('#mn-mute').onclick = () => { SFX.toggle(); closeSheet(); };
}
const ABC_EV = [['link', '鎖砕き', 'Link break', '鎖が1つ砕ける音', 'one link snaps'], ['brk', 'BREAK', 'BREAK', '鎖をすべて砕いた時', 'all links shattered'], ['burst', 'EGO BURST', 'EGO BURST', '暗くなってから鳴る', 'after the screen darkens'],
  ['ult', tx('奥義の命中', 'Ultimate impact'), tx('奥義の命中', 'Ultimate impact'), '奥義の1撃目', 'first hit of an Ultimate'], ['boss', tx('ボス登場', 'Boss entrance'), tx('ボス登場', 'Boss entrance'), 'ボス階の始まり', 'start of a boss floor']];
function openABC() {
  const inB = !!(G.B && $('#v-battle').classList.contains('on') && !G.B.over);
  const s = openSheet(`<h3>${tx('効果音 A / B / C', 'Sounds A / B / C')}<button id="sh-x">${tx('閉じる', 'Close')}</button></h3>
    <p>${tx('A＝今の本編の音、B・C＝新しい候補（CC0 素材）。▶で', 'A = the game\'s current sound, B / C = new candidates (CC0). ▶ plays it')}${inB ? tx('演出つきで鳴らします（戦闘には影響しません）。', ' with its effect on this screen (the battle is not affected).') : tx('音だけ鳴らします。戦闘中に開くと演出つきで比べられます。', ' as sound only. Open this during a battle to compare it with the effect.')}</p>
    ${ABC_EV.map(([k, ja, en, dj, de]) => `<div class="ab"><span>${esc(J() ? ja : en)}<small>${esc(J() ? dj : de)}</small></span>${['A', 'B', 'C'].map(v => `<button class="o ${ABC.pick[k] === v ? 'on' : ''}" data-k="${k}" data-v="${v}">${v}</button>`).join('')}<button class="pl" data-play="${k}">▶</button></div>`).join('')}
    <p class="src">${tx('B・C の素材：OpenGameArt.org の CC0（パブリックドメイン）作品。rubberduck「75 CC0 breaking/falling/hit sfx」、BMacZero「Metal Impact Sounds」、IgnasD「Ice breaking/shattering」、bart「Chain winch sounds」。短く切り出し・音量をそろえ・一部を逆再生/低速化しています。', 'B / C sources: CC0 (public domain) works on OpenGameArt.org — rubberduck "75 CC0 breaking/falling/hit sfx", BMacZero "Metal Impact Sounds", IgnasD "Ice breaking/shattering", bart "Chain winch sounds". Trimmed, level-matched, some reversed or slowed.')}</p>`);
  $('#sh-x').onclick = closeSheet;
  s.querySelectorAll('.o').forEach(b => b.onclick = () => { ABC.set(b.dataset.k, b.dataset.v); s.querySelectorAll(`.o[data-k="${b.dataset.k}"]`).forEach(x => x.classList.toggle('on', x === b)); demo(b.dataset.k, inB); });
  s.querySelectorAll('[data-play]').forEach(b => b.onclick = () => demo(b.dataset.play, inB));
}
let demoing = false;
async function demo(k, withFx) {
  ABC.init(); if (!withFx) { ABC.play(k, 1); return; } if (demoing || G.busy) return; demoing = true;
  const s = $('#sheet'); s.classList.remove('on'); await real(260);
  const B = G.B, f = G.target && !G.target.dead ? G.target : BT.alive(B.e)[0], a = G.actor || BT.alive(B.p)[0];
  try {
    if (k === 'link') { const [x, y] = ctr(f, 0.42); slash(x, y, RGB[a.attr], 170); ABC.play('link', 1); shards(x, y - 40, RGB[a.attr], 8, 80); f && elOf(f).classList.add('flash-w'); await hitstop(70); elOf(f).classList.remove('flash-w'); await call(tx('鎖砕き', 'LINK BREAK'), tx('試聴', 'preview'), 'link', 700, RGB[a.attr]); }
    else if (k === 'brk') { const [x, y] = ctr(f, 0.4); shards(x, y - 20, RGB[a.attr], 18, 150); ABC.play('brk'); shake(true); await call('BREAK', tx('試聴', 'preview'), 'brk', 1000); }
    else if (k === 'burst') await burstFx(true);
    else if (k === 'ult') { $('#stage').classList.add('dim'); await showCut('', [a], cutHTML([a], 'ULTIMATE', esc(L(a.ul.n)), [], RGB[a.attr]), RGB[a.attr], 1000); $('#stage').classList.remove('dim');
      const [x, y] = ctr(f, 0.42); ABC.play('ult', a.attr); wash(RGB[a.attr], 0.16, 420); elOf(f).classList.add('flash-w'); await hitstop(150); elOf(f).classList.remove('flash-w'); ring(x, y, RGB[a.attr], 10, 700); sparks(x, y, RGB[a.attr], 16, 110); shake(true); await real(700); }
    else if (k === 'boss') { if (B.e.some(x => x.tag === 'boss' && !x.dead)) await bossEntrance(B, true); else { ABC.play('boss'); shake(true); await real(1500); } }
  } catch (e) { console.error(e); }
  await real(300); demoing = false; s.classList.add('on');
}

renderSetup();
