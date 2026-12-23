'use strict';
// ============================================================================
//  EGO GENESIS — the Abyss Trials (深淵の試練): a new challenge every week, worked out from the date on the
//  phone itself (no server, the same for everyone).
//   · PARTY RULE  Only spirits of one realm, one element or one rarity band may enter, so the whole collection gets its turn.
//   · LAW         One rule of the battlefield that binds both sides.
//   · RESONANT LEVEL  Every spirit is raised to the level of your best three, so a spirit you never trained can fight at once.
//                 Empty places are filled by this week's guests.
//   · FIVE DEPTHS, three stars each (win / nobody falls / within 5 turns).
//   · No rush: each week's trial stays open for four weeks. Rewards are paid once per star and kept modest.
//  Saved in col.tr {from: first week, w: {week: {a: anchor floor, s: [star bits ×5], tm: [ids]}}, st: lifetime stars, n: wins}.
//  Floors 2001–2005 stand for depth 1–5 (as 1005 stands for the super boss).
// ============================================================================
const TRIAL = (() => {
  const BASE = 2000, OPEN_AT = 10, KEEP = 4, FAST = 5;
  const J = () => lang === 'ja', T2 = (a, b) => J() ? a : b;
  const is = f => f > BASE && f <= BASE + 5, depth = f => f - BASE;
  const weekNo = (d = new Date()) => Math.floor((Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) + 3) / 7);   // weeks begin on Monday, local time
  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const open = () => (col.tower || 0) >= OPEN_AT;
  const st = () => { const s = col.tr && typeof col.tr === 'object' ? col.tr : (col.tr = {}); s.w = s.w || {}; s.st = s.st || 0; s.n = s.n || 0; return s; };

  // ---------- this week's rule and law ----------
  const FACS = Object.keys(FAC), ELS = ['fire', 'water', 'wind', 'earth', 'light', 'dark'];
  const RULES = [
    ...FACS.map(k => ({ k: 'fac', v: k, ok: c => FAC_OF[c.id] === k, n: () => T2(`${FAC_NAME(k)}の英霊だけ`, `Spirits of ${FAC_NAME(k)} only`) })),
    ...ELS.map(e => ({ k: 'el', v: e, ok: c => BT.attrOf(c) === e, n: () => T2(`${BT.ATTR_L[e][0]}属性の英霊だけ`, `${BT.ATTR_L[e][1]} spirits only`) })),
    { k: 'rar', v: 'RARE', ok: c => c.rarity === 'RARE', n: () => T2('RAREの英霊だけ', 'RARE spirits only') },
    { k: 'rar', v: 'EPIC', ok: c => c.rarity === 'RARE' || c.rarity === 'EPIC', n: () => T2('RAREとEPICの英霊だけ', 'RARE and EPIC spirits only') },
  ];
  const each = (B, f) => [...B.p, ...B.e].forEach(f);
  const LAWS = [
    { n: ['血月', 'Blood Moon'], d: ['敵も味方も、攻撃が30%上がる。', 'Everyone, friend and foe, attacks 30% harder.'], go: B => each(B, u => { u.atk *= 1.3; }) },
    { n: ['幻霧', 'Phantom Mist'], d: ['敵も味方も、15%の確率で攻撃をかわす。', 'Everyone has a 15% chance to evade attacks.'], go: B => each(B, u => { u.pas.dodge = Math.min(0.4, (u.pas.dodge || 0) + 0.15); }) },
    { n: ['奥義の満ち潮', 'Rising Tide'], d: ['敵も味方も、奥義ゲージが60たまった状態で始まる。', 'Everyone starts with 60 Ultimate gauge.'], go: B => each(B, u => { u.ug = Math.min(99, u.ug + 60); }) },
    { n: ['灼熱の地', 'Scorched Ground'], d: ['自分の番の始めに、最大HPの5%を失う（倒れることはない）。敵も同じ。', 'At the start of its turn each side loses 5% of max HP (this never defeats). Foes too.'],
      turn: (B, side, ev) => BT.alive(side === 'p' ? B.p : B.e).forEach(u => { const v = Math.min(u.hp - 1, Math.round(u.max * 0.05)); if (v > 0) { u.hp -= v; ev.push({ t: 'dmg', u, v, dot: true }); } }) },
    { n: ['生命の泉', 'Spring of Life'], d: ['自分の番の始めに、最大HPの6%を回復する。敵も同じ。', 'At the start of its turn each side recovers 6% of max HP. Foes too.'],
      turn: (B, side, ev) => BT.alive(side === 'p' ? B.p : B.e).forEach(u => BT.mend(B, u, u.max * 0.06, ev)) },
    { n: ['鋼の誓い', 'Oath of Steel'], d: ['敵が受けるダメージは30%減る。ただし、BREAK中は減らない。', 'Foes take 30% less damage, except while in BREAK.'], hp: 0.95, go: B => steel(B), tick: B => steel(B) },
    { n: ['力の奔流', 'Surging Power'], d: ['自分の番の始めに、SPが2回復する。敵も同じ。', 'At the start of its turn each side recovers 2 SP. Foes too.'], turn: (B, side) => { B.sp[side] = Math.min(BT.SP_MAX, B.sp[side] + 2); } },
    { n: ['孤高の王', 'The Lone King'], d: ['どの深度も、待つのはただ1体の強敵。', 'At every depth a single mighty foe awaits.'], lone: true },
    { n: ['研ぎ澄まされた刃', 'Honed Blades'], d: ['敵も味方も、会心が出る確率が25%上がる。', 'Everyone’s critical chance rises by 25%.'], go: B => each(B, u => { u.crit = Math.max(u.crit, 0.25); u.critT = 99; }) },
  ];
  function steel(B) { B.e.forEach(u => { u.dr = !u.dead && !u.broken ? 0.3 : 0; }); }
  // both lists are walked in a shuffled order, so nothing repeats until every entry has had its week
  const pickOf = (list, w, salt) => { const n = list.length, c = Math.floor(w / n), r = rng(c * 977 + salt), a = list.map((_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return list[a[w % n]]; };
  const cache = {};
  function week(w) {
    if (cache[w]) return cache[w];
    const rule = pickOf(RULES, w, 41), law = pickOf(LAWS, w, 97), r = rng(w * 7919 + 5), ok = CHARS.filter(c => !c.secret && !c.apex && rule.ok(c));
    const take = (l, n) => { const a = l.slice(), o = []; while (o.length < n && a.length) o.push(a.splice(Math.floor(r() * a.length), 1)[0]); return o; };
    return cache[w] = { w, rule, law, guests: take(ok, Math.min(3, ok.length)).map(c => c.id) };
  }
  const now = () => weekNo();
  const weeks = () => { const s = st(), n = now(), a = []; for (let w = n; w > n - KEEP && w >= Math.min(s.from || n, n); w--) a.push(w); return a; };
  let wk = 0;   // the week on screen

  // ---------- foes ----------
  const anchor = w => { const r = st().w[w]; return r && r.a ? r.a : Math.max(OPEN_AT, Math.min(BT.MAX_FLOOR, col.tower || 0)); };
  const STEP = [-6, -4, -2, 0, 3], HP = [1.1, 1.2, 1.35, 1.5, 1.65], ATK = [1.1, 1.25, 1.4, 1.5, 1.65];
  const baseFoes = BT.foesOf;
  BT.foesOf = (f, chars) => {
    if (!is(f)) return baseFoes(f, chars);
    const d = depth(f), W = week(wk || now()), fl = Math.max(4, anchor(W.w) + STEP[d - 1]), r = rng(W.w * 131 + d * 17), sc = BT.scaleOf(fl) * 0.96;
    const tier = fl < 12 ? ['EPIC', 'RARE'] : fl < 24 ? ['EPIC', 'LEGEND'] : ['LEGEND', 'GENESIS'], used = new Set(W.guests);
    // with a one-element party no foe may resist it: the week must be winnable with any three of them
    const fair = c => W.rule.k !== 'el' || BT.aff(W.rule.v, BT.attrOf(c)) >= 1;
    const pick = rs => { const l = chars.filter(c => !c.secret && !c.apex && rs.includes(c.rarity) && !used.has(c.id) && fair(c)), c = l[Math.floor(r() * l.length)]; used.add(c.id); return c; };
    const mk = (rs, boss, k) => { const u = BT.unit(pick(rs), 'e', sc * (boss ? 1.06 : 1), boss ? 'boss' : ''); u.max = u.hp = Math.round(u.max * k * HP[d - 1] * (W.law.hp || 1)); u.atk *= ATK[d - 1]; return u; };
    if (W.law.lone) { const k = mk(d >= 3 ? ['GENESIS', 'LEGEND'] : tier, true, 2.7); k.atk *= 1.35; return [k]; }
    const boss = d === 3 || d === 5; return [mk(tier, false, 1), boss ? mk(['LEGEND', 'GENESIS'], true, d === 5 ? 1.5 : 1.3) : mk(tier, false, 1), mk(tier, false, 1)];
  };

  // ---------- the party ----------
  const mine = W => [...owned].map(id => CHARS.find(c => c.id === id)).filter(c => c && W.rule.ok(c));
  const syncLv = () => { const l = [...owned].map(id => FORGE.lv(id)).sort((a, b) => b - a).slice(0, 3); while (l.length < 3) l.push(1); return Math.max(1, Math.round((l[0] + l[1] + l[2]) / 3)); };
  const lvOf = c => Math.max(owned.has(c.id) ? FORGE.lv(c.id) : 1, syncLv());
  const bonus = () => 1 + Math.min(owned.size, 100) * 0.003;
  function units() {
    const W = week(wk), t = TW.team.map(id => CHARS.find(c => c.id === id)).filter(c => c && owned.has(c.id) && W.rule.ok(c)).slice(0, 3);
    const out = t.map(c => { const u = BT.unit(c, 'p', bonus() * FORGE.mulAt(c, lvOf(c))); u.slv = lvOf(c); return typeof LIMIT !== 'undefined' ? LIMIT.equip(u) : u; });
    W.guests.filter(id => !t.some(c => c.id === id)).slice(0, 3 - out.length).forEach(id => { const c = CHARS.find(x => x.id === id); out.push(BT.unit(c, 'p', bonus() * FORGE.mulAt(c, syncLv()) * 0.95, 'helper')); });
    return out;
  }
  function begin(B) {
    const W = week(wk), s = st(), r = s.w[W.w] = s.w[W.w] || { s: [0, 0, 0, 0, 0] };
    if (!r.a) r.a = anchor(W.w);   // the difficulty of a week is fixed when you first set foot in it
    r.tm = TW.team.slice(); saveCol(); B.law = W.law; if (W.law.go) W.law.go(B);
  }
  const baseStart = BT.startPhase, baseAct = BT.act;
  BT.startPhase = function (B, side) { const ev = baseStart.apply(this, arguments); if (B.law && !B.over) { if (B.law.turn) B.law.turn(B, side, ev); if (B.law.tick) B.law.tick(B); BT.check(B); } return ev; };
  BT.act = function (B) { if (B.law && B.law.tick) B.law.tick(B); const ev = baseAct.apply(this, arguments); if (B.law && B.law.tick) B.law.tick(B); return ev; };

  // ---------- the win ----------
  const TITLES = [[1, '深淵に触れし者', 'Touched by the Abyss'], [15, '試練を歩む者', 'Walker of Trials'], [45, '深淵を識る者', 'Reader of the Abyss'], [90, '理を越える者', 'Beyond the Laws'], [180, '深淵の踏破者', 'Conqueror of Depths'], [365, '百律の英雄', 'Hero of a Hundred Laws'], [730, '深淵に名を刻む者', 'Name Carved in the Abyss'], [1500, '終わりなき挑戦者', 'The Endless Challenger']];
  const titleOf = n => { let t = null; TITLES.forEach(x => { if (n >= x[0]) t = x; }); return t; };
  const stars = b => (b & 1) + (b >> 1 & 1) + (b >> 2 & 1), sum = r => r ? r.s.reduce((a, b) => a + stars(b), 0) : 0;
  function win() {
    const B = TW.B, d = depth(TW.floor), W = week(wk), s = st(), r = s.w[W.w], old = r.s[d - 1], turns = B.turn, t0 = titleOf(s.st);
    const got = 1 | (B.p.some(m => m.dead) ? 0 : 2) | (turns <= FAST ? 4 : 0), add = got & ~old; r.s[d - 1] = old | got; s.st += stars(add); s.n++;
    const rw = { soul: 0, sh: 0, key: 0, cr: null };
    if (add & 1) { rw.soul += 8 + d * 4; rw.sh = 1; if (d === 5) { rw.key = 1; rw.cr = W.rule.k === 'el' ? W.rule.v : ELS[W.w % 6]; } }
    if (add & 2) rw.soul += 4 + d; if (add & 4) rw.soul += 4 + d; if (!add) rw.soul = 3;
    const it = FORGE.items(); it.soul += rw.soul; col.shards += rw.sh; col.keys += rw.key; if (rw.cr) it[rw.cr] = (it[rw.cr] || 0) + 2; saveCol();
    const t1 = titleOf(s.st), sb = $('#s-battle'), fs = document.createElement('div'); fs.className = 'brkstamp finish'; fs.innerHTML = `<b>${esc(t('twFinish'))}</b>`; sb.appendChild(fs); setTimeout(() => fs.remove(), 1300);
    FX.flash(0.5, '226,205,255'); FX.shake(14); SFX.finish(d === 5); hitstop(true); setTimeout(() => banner('win', 'VICTORY', label(TW.floor)), 800);
    const fe = $('#tw-e'); if (fe) { const q = fe.getBoundingClientRect(); BFX.burstRing(q.left + q.width / 2, q.top + q.height / 2, 'gold', 260); }
    const here = W.w;
    setTimeout(() => { if (cur !== 's-battle' || TW.B !== B) return;
      const cond = [T2('勝利', 'Victory'), T2('誰も倒れない', 'Nobody falls'), T2(`${FAST}ターン以内`, `Within ${FAST} turns`)];
      openModal(`<div class="rs tr-win"><p class="kick tw-k">${esc(label(TW.floor))}</p><p class="gild end-h">${T2('試練突破', 'Trial cleared')}</p>
        <div class="tr-st3">${cond.map((c, i) => `<p class="${r.s[d - 1] >> i & 1 ? 'on' : ''}"><i>★</i><span>${esc(c)}${add >> i & 1 ? `<em>NEW</em>` : ''}</span></p>`).join('')}</div>
        <p class="dim small">${T2(`${turns}ターン`, `Turns: ${turns}`)}　${T2('通算', 'Lifetime')} ★${s.st}</p>
        <p class="tw-rw"><i class="ai ai-soul" aria-hidden="true"></i> ${T2('霊晶', 'Soul Crystal')} ×${rw.soul}${rw.sh ? `　✦ ${T2('星の欠片', 'Star Shards')} ×${rw.sh}` : ''}${rw.key ? `<br>🗝 ${T2('召喚の鍵', 'Summon Keys')} ×${rw.key}` : ''}${rw.cr ? `　${aIco(rw.cr)}×2` : ''}</p>
        ${t1 && (!t0 || t0[0] !== t1[0]) ? `<p class="tr-title">${T2('新しい称号', 'New title')}<b class="gild">${esc(T2(t1[1], t1[2]))}</b></p>` : ''}${typeof REC !== 'undefined' ? REC.lineHTML() : ''}</div>
        ${d < 5 ? `<button class="btn-main" id="tr-n"><span>${T2('次の深度へ', 'Next depth')}</span></button>` : ''}<button class="btn-ghost" id="tr-b">${T2('試練へ戻る', 'Back to the trial')}</button>`);
      SFX.reveal();
      const go = f => { closeModal(); wk = here; TW.floor = f; };
      if ($('#tr-n')) $('#tr-n').onclick = () => { SFX.select(3); go(BASE + d + 1); startBattle(); };
      $('#tr-b').onclick = () => { SFX.tap(); go(BASE + Math.min(5, d + (d < 5 ? 1 : 0))); renderPrep(); };
    }, 2100);
  }

  // ---------- screens ----------
  const label = f => T2(`深淵の試練 深度${'ⅠⅡⅢⅣⅤ'[depth(f) - 1]}`, `Abyss · Depth ${['I', 'II', 'III', 'IV', 'V'][depth(f) - 1]}`);
  ['ja', 'en'].forEach(l => { const f0 = T[l].twFloor; T[l].twFloor = n => is(n) ? label(n) : f0(n); });
  function enter() {
    const s = st(); if (!s.from) { s.from = now(); saveCol(); }
    const n = now(); Object.keys(s.w).forEach(w => { if (+w <= n - KEEP) delete s.w[w]; });
    wk = n; pickWeek(n); TW.B = null; if (cur !== 's-battle') { show('s-battle'); FX.setTint('#9a6bff'); } renderPrep(); $('#s-battle').scrollTop = 0;
  }
  function pickWeek(w) { wk = w; const r = st().w[w], W = week(w); let d = 0; while (d < 4 && r && r.s[d] & 1) d++; TW.floor = BASE + d + 1;
    const ok = id => { const c = CHARS.find(x => x.id === id); return c && owned.has(id) && W.rule.ok(c); };
    const saved = r && r.tm ? r.tm.filter(ok) : []; TW.team = saved.length ? saved : mine(W).sort((a, b) => BT.RMUL[b.rarity] * FORGE.mulAt(b, lvOf(b)) * (b.stats.atk + b.stats.hp) - BT.RMUL[a.rarity] * FORGE.mulAt(a, lvOf(a)) * (a.stats.atk + a.stats.hp)).slice(0, 3).map(c => c.id); }
  const leftTxt = w => { const d = (w + KEEP) * 7 - 3 - Math.floor(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) / 864e5); return T2(`あと${d}日`, `${d} days left`); };
  const starRow = b => [0, 1, 2].map(i => `<i class="${b >> i & 1 ? 'on' : ''}">★</i>`).join('');
  function prep() {
    if (!weeks().includes(wk)) pickWeek(now());   // the app stayed open past a week's end
    if (SFX.prefetch) SFX.prefetch(floorBgm(TW.floor)); TW.B = null; TW.busy = false; paintAuto(); SFX.bgm('battle');
    $('#tw-h').textContent = T2('深淵の試練', 'Abyss Trials');
    const W = week(wk), f = TW.floor, s = st(), r = s.w[wk] || { s: [0, 0, 0, 0, 0] }, foes = BT.foesOf(f, CHARS), us = units(), l = mine(W).sort((a, b) => a.id.localeCompare(b.id)), tt = titleOf(s.st), nt = TITLES.find(x => x[0] > s.st);
    $('#tw').innerHTML = `<button class="tw-howbtn tr-back" id="tr-out">‹ ${T2('塔へ戻る', 'Back to the tower')}</button>
      ${weeks().length > 1 ? `<div class="tr-weeks">${weeks().map((w, i) => `<button data-w="${w}" class="${w === wk ? 'on' : ''}"><b>${i === 0 ? T2('今週', 'This week') : T2(`${i}週前`, i === 1 ? 'Last week' : `${i} weeks ago`)}</b><small>★${sum(s.w[w])}/15・${leftTxt(w)}</small></button>`).join('')}</div>` : ''}
      <section class="panel tr-top"><p class="tr-rule"><small>${T2('参加できる英霊', 'Who may enter')}</small><b>${W.rule.k === 'el' ? aIco(W.rule.v) : ''}${esc(W.rule.n())}</b></p>
        <p class="tr-rule"><small>${T2('戦場の理', 'Law of the field')}</small><b>${esc(W.law.n[J() ? 0 : 1])}</b><span>${esc(W.law.d[J() ? 0 : 1])}</span></p>
        <div class="tr-deps">${[1, 2, 3, 4, 5].map(d => { const lock = d > 1 && !(r.s[d - 2] & 1); return `<button data-d="${d}" class="${depth(f) === d ? 'on' : ''}" ${lock ? 'disabled' : ''} aria-label="${esc(label(BASE + d))}"><b>${'ⅠⅡⅢⅣⅤ'[d - 1]}</b><span>${starRow(r.s[d - 1])}</span></button>`; }).join('')}</div>
        <p class="dim small tr-cond">★${T2('勝利', 'Win')}　★${T2('誰も倒れない', 'Nobody falls')}　★${T2(`${FAST}ターン以内`, `Within ${FAST} turns`)}</p></section>
      <section class="panel"><h3>${esc(t('twFoes'))}</h3><div class="tw-row foes">${foes.map(u => unitHTML(u, true)).join('')}</div></section>
      <section class="panel"><h3>${esc(t('twTeam'))}</h3><div class="tw-row">${us.map((u, i) => unitHTML(u, true, i)).join('')}</div>
        <p class="tw-bonus">${T2(`共鳴同調：全員 Lv${syncLv()} 以上で戦えます`, `Resonant level: everyone fights at Lv${syncLv()} or higher`)}</p>
        <p class="dim small">${T2('育てていない英霊も、主力3体の平均レベルまで引き上げられます。空いた枠には今週の客将が入ります。', 'Untrained spirits are raised to the average level of your best three. Guests of the week fill empty places.')}</p>
        <div class="res-actions" style="margin-top:14px"><button class="btn-main" id="tw-go"><span>${esc(t('twStart'))}</span></button></div></section>
      <p class="dim small tw-hint">${l.length ? T2(`参加できる手持ちの英霊：${l.length}体（タップで編成）`, `Your spirits who may enter: ${l.length} (tap to choose)`) : T2('参加できる英霊をまだ持っていません。今週の客将3体と挑めます。', 'You have no spirit who may enter yet. You can still go with three guests.')}</p>
      <div class="dexgrid tw-pick">${l.map(c => `<button class="dx own ${TW.team.includes(c.id) ? 'picked' : ''}" data-id="${c.id}">${cardHTML(c, true)}<i class="tw-no">${TW.team.indexOf(c.id) + 1 || ''}</i></button>`).join('')}</div>
      <section class="panel tr-life"><h3>${T2('試練の足跡', 'Your trials')}</h3><p><b class="gild">★ ${s.st}</b>　${tt ? esc(T2(tt[1], tt[2])) : T2('称号はまだありません', 'No title yet')}</p>${nt ? `<div class="hall-bar"><div style="width:${s.st / nt[0] * 100}%"></div></div><p class="dim small">${T2(`次の称号まで ★${nt[0] - s.st}`, `★${nt[0] - s.st} to the next title`)}</p>` : ''}
        <p class="dim small">${T2('毎週月曜日に新しい試練がひらきます。どの試練も4週間挑めるので、急がなくて大丈夫です。', 'A new trial opens every Monday. Each stays open for four weeks, so there is no need to hurry.')}</p></section>`;
    hydrate($('#tw')); if (typeof SCENE !== 'undefined' && cur === 's-battle') SCENE.refresh();
    const redo = () => { const y = $('#s-battle').scrollTop; renderPrep(); $('#s-battle').scrollTop = y; };
    $('#tr-out').onclick = () => { SFX.tap(); openTower(); };
    $('#tw').querySelectorAll('.tr-weeks button').forEach(b => b.onclick = () => { SFX.tap(); pickWeek(+b.dataset.w); redo(); });
    $('#tw').querySelectorAll('.tr-deps button').forEach(b => b.onclick = () => { SFX.tap(); TW.floor = BASE + +b.dataset.d; redo(); });
    $('#tw').querySelectorAll('.tw-pick .dx').forEach(b => b.onclick = () => { const id = b.dataset.id, i = TW.team.indexOf(id);
      if (i >= 0) { TW.team.splice(i, 1); SFX.tap(); } else if (TW.team.length < 3) { TW.team.push(id); SFX.select(TW.team.length); } else { SFX.tick(); return; } redo(); });
    $('#tw-go').onclick = () => { SFX.select(3); startBattle(); };
    $('#tw').querySelectorAll('.tw-row .bu[data-cid]').forEach(el => { const ch = CHARS.find(c => c.id === el.dataset.cid); if (!ch || el.classList.contains('foe') && !owned.has(ch.id)) return; el.classList.add('tappable');
      el.onclick = () => { SFX.tap(); openModal(`<p class="gild" style="font-size:20px;font-weight:800">${esc(L(ch.name))}</p>${kitHTML(ch)}<button class="btn-ghost" id="mclose">${esc(t('close'))}</button>`); }; });
  }
  const _prep = renderPrep;
  renderPrep = function () { if (is(TW.floor)) { prep(); return; } _prep.apply(this, arguments);
    const tools = $('#tw .tw-tools'); if (tools && open() && !(typeof NEM !== 'undefined' && NEM.is(TW.floor))) { const b = document.createElement('button'); b.className = 'tw-howbtn tr-go'; b.id = 'tw-trial'; b.textContent = T2('◈ 深淵の試練', '◈ Abyss Trials'); tools.appendChild(b); b.onclick = () => { SFX.select(3); enter(); }; } };
  const _rh = renderHall;
  renderHall = function () { _rh(); const tp = $('#hall .tw-panel'); if (!tp) return; const p = document.createElement('section'); p.className = 'panel tr-panel';
    if (!open()) { p.innerHTML = `<h3>${T2('深淵の試練', 'Abyss Trials')}</h3><p class="dim">${T2(`試練の塔 ${OPEN_AT}階を突破すると、週替わりの試練がひらきます。`, `Clear floor ${OPEN_AT} of the tower to open the weekly trials.`)}</p>`; tp.after(p); return; }
    const W = week(now()), r = st().w[W.w];
    p.innerHTML = `<h3>${T2('深淵の試練', 'Abyss Trials')}</h3><p class="tr-sum"><b>${esc(W.rule.n())}</b><span>${T2('理', 'Law')}：${esc(W.law.n[J() ? 0 : 1])}</span><em>★ ${sum(r)}/15</em></p>
      <p class="dim small">${T2('週替わりのルールで、集めた英霊が主役になります。育てていない英霊も活躍できます。', 'Weekly rules put your whole collection on stage. Even untrained spirits can shine.')}</p>
      <div class="res-actions" style="margin-top:12px"><button class="btn-ghost" id="h-trial">${T2('試練へ挑む', 'Enter the trial')}</button></div>`;
    tp.after(p); $('#h-trial').onclick = () => { SFX.select(2); enter(); }; };

  return { is, depth, units, begin, win, enter, open, week, weekNo, now, RULES, LAWS, syncLv, setWeek: w => { wk = w; }, titleOf, BASE, _pick: pickWeek };
})();
