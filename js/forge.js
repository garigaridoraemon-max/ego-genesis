'use strict';
// ============================================================================
//  EGO GENESIS — Spirit Forge (英霊強化): levels and limit breaks, paid for with items won in the tower.
//  · 霊晶 Soul Crystal: levels up any spirit.
//  · 6 crests (炎/水/風/地/光/闇の紋章): break a spirit's level cap; a spirit uses its own element's crest.
//  Lower rarities grow more per level, so a RARE raised to the top can stand with an untouched GENESIS.
//  Built for a 1000-floor tower: when a new 100-floor domain opens, add a cap to CAPS.
//  Saved inside eg_col: col.lv {id: level}, col.lb {id: breaks}, col.it {soul, fire, …}.
// ============================================================================
const FORGE = (() => {
  const CAPS = [20, 30, 40, 50];                       // level cap after 0, 1, 2, 3 limit breaks
  const GROW = { RARE: 0.102, EPIC: 0.0653, LEGEND: 0.0449, GENESIS: 0.0367, SECRET: 0.034, ORIGIN: 0.032 };
  const EL = ['fire', 'water', 'wind', 'earth', 'light', 'dark'];
  const J = () => lang === 'ja';
  col.lv = col.lv || {}; col.lb = col.lb || {}; col.it = Object.assign({ soul: 0, fire: 0, water: 0, wind: 0, earth: 0, light: 0, dark: 0, any: 0 }, col.it || {});
  const it = () => col.it;
  const lv = id => col.lv[id] || 1, lb = id => col.lb[id] || 0, cap = id => CAPS[Math.min(lb(id), CAPS.length - 1)];
  const canBreak = id => lb(id) < CAPS.length - 1;
  const mulAt = (ch, l) => 1 + (l - 1) * (GROW[ch.rarity] || 0.04);
  const mul = ch => ch && owned.has(ch.id) ? mulAt(ch, lv(ch.id)) : 1;
  // built to last: each level costs more than the one before (Lv1→50 ≈ 1100 crystals, ≈ 1400 with the breaks),
  // so raising one spirit fully takes many climbs, and a whole roster takes years
  const stepCost = l => 2 + Math.floor(l * l / 40);   // soul crystals to go from level l to l + 1
  const lbCost = s => ({ crest: [5, 10, 18][s] || 18 + (s - 2) * 8, soul: 50 * (s + 1) });
  const SHARD_PER_CREST = 5;
  const elOf = ch => BT.attrOf(ch);
  const CREST = { fire: ['炎の紋章', 'Fire Crest'], water: ['水の紋章', 'Water Crest'], wind: ['風の紋章', 'Wind Crest'], earth: ['地の紋章', 'Earth Crest'], light: ['光の紋章', 'Light Crest'], dark: ['闇の紋章', 'Dark Crest'] };
  const crestName = e => CREST[e][J() ? 0 : 1];
  const ico = e => e === 'soul' ? '<i class="ai ai-soul" aria-hidden="true"></i>' : e === 'any' ? '<i class="ai ai-any" aria-hidden="true"></i>' : aIco(e);
  // how far n levels go and what they cost
  function plan(id, want) { let l = lv(id), c = 0; const top = cap(id);
    while (l < top && (want === 'max' ? true : l < lv(id) + want)) { const s = stepCost(l); if (c + s > it().soul) break; c += s; l++; } return { to: l, cost: c }; }

  // ---- tower rewards: first clears pay well, repeats keep a steady drip; crests follow the foes' elements
  function reward(f, first, foes, rank) {
    const boss = BT.isBoss(f), r = { soul: 0, cr: {} };
    r.soul = first ? 10 + Math.floor(f / 2) : 3 + Math.floor(f / 10); if (boss) r.soul = Math.round(r.soul * 1.5); if (rank === 'S') r.soul += 2;
    const els = (foes || []).map(u => u.attr), add = (e, n = 1) => { r.cr[e] = (r.cr[e] || 0) + n; };
    if (first) { els.forEach(e => add(e)); if (boss) add((foes.find(u => u.tag === 'boss') || foes[0]).attr, 2); }
    else { add(els[Math.floor(Math.random() * els.length)] || 'light'); if (boss) add((foes.find(u => u.tag === 'boss') || foes[0]).attr); }
    it().soul += r.soul; for (const e in r.cr) it()[e] += r.cr[e]; saveCol(); return r;
  }
  // returns HTML (icons); the numbers and the fixed names in it are safe to insert as they are
  const rewardText = r => `${J() ? '霊晶' : 'Soul Crystal'} ×${r.soul}　${Object.entries(r.cr).filter(([e]) => BT.ATTR_L[e] || e === 'any').map(([e, n]) => `${ico(e)}×${+n}`).join(' ')}`;

  // players who climbed before the Forge existed get what those first clears would have paid
  function backpay() {
    if (col.forgePaid) return null; col.forgePaid = true;
    const top = Math.min(col.tower || 0, BT.MAX_FLOOR), tot = { soul: 30, cr: {} };
    for (let f = 1; f <= top; f++) { const foes = BT.foesOf(f, CHARS), boss = BT.isBoss(f);
      tot.soul += Math.round((10 + Math.floor(f / 2)) * (boss ? 1.5 : 1)); foes.forEach(u => { tot.cr[u.attr] = (tot.cr[u.attr] || 0) + 1; });
      if (boss) { const b = foes.find(u => u.tag === 'boss') || foes[0]; tot.cr[b.attr] = (tot.cr[b.attr] || 0) + 2; } }
    EL.forEach(e => { tot.cr[e] = (tot.cr[e] || 0) + 2; });   // a starter crest pair of every element
    it().soul += tot.soul; for (const e in tot.cr) it()[e] += tot.cr[e]; saveCol(); return tot;
  }

  // ---- the Forge screen (a modal: pick a spirit, raise it, break its cap)
  let sel = null, after = null;
  const mine = () => [...owned].map(id => CHARS.find(c => c.id === id)).filter(Boolean)
    .sort((a, b) => ((TW.team || []).includes(b.id) - (TW.team || []).includes(a.id)) || (lv(b.id) - lv(a.id)) || a.id.localeCompare(b.id));
  function statsAt(ch, l) { const u = BT.unit(ch, 'p', mulAt(ch, l)); return { hp: u.max, atk: Math.round(u.atk) }; }
  function html() {
    const ch = CHARS.find(c => c.id === sel), id = ch.id, l = lv(id), top = cap(id), e = elOf(ch), s0 = statsAt(ch, l);
    const p1 = plan(id, 1), p10 = plan(id, 10), pm = plan(id, 'max'), n = statsAt(ch, Math.min(top, l + 1));
    const atCap = l >= top, br = canBreak(id) ? lbCost(lb(id)) : null, have = it()[e] + (it().any || 0), okBr = br && atCap && have >= br.crest && it().soul >= br.soul;
    const stars = CAPS.slice(1).map((_, i) => `<i class="${i < lb(id) ? 'on' : ''}">◆</i>`).join('');
    const btn = (k, p, lab) => `<button class="fg-b" data-k="${k}" ${p.to > l ? '' : 'disabled'}><b>${lab}</b><small>${p.to > l ? `→Lv${p.to}　${ico('soul')}${p.cost}` : (atCap ? (J() ? '上限' : 'Cap') : (J() ? '霊晶不足' : 'Need more'))}</small></button>`;
    return `<p class="gild fg-h">⚒ ${J() ? '英霊強化' : 'Spirit Forge'}</p>
      <div class="fg-inv"><span class="fg-soul">${ico('soul')} ${J() ? '霊晶' : 'Soul'} <b>${it().soul}</b></span>${EL.map(x => `<span class="${x === e ? 'me' : ''}">${ico(x)}<b>${it()[x]}</b></span>`).join('')}${it().any ? `<span class="me">${ico('any')}<b>${it().any}</b></span>` : ''}</div>
      <div class="fg-card" style="--rc:${RAR_C[ch.rarity]}">
        <div class="fg-art">${ch.thumb ? `<img src="${esc(ch.thumb)}" alt="" style="object-position:${esc(ch.artPos || '50% 10%')}">` : ''}</div>
        <div class="fg-info"><p class="fg-name">${esc(L(ch.name))}</p><p class="fg-rar" style="color:${RAR_C[ch.rarity]}">${esc(ch.rarity)}　${ico(e)}<span class="fg-stars">${stars}</span></p>
          <p class="fg-lv">Lv <b>${l}</b><small> / ${top}</small></p>
          <div class="fg-bar"><i style="width:${(l - 1) / (CAPS[CAPS.length - 1] - 1) * 100}%"></i><em style="left:${(top - 1) / (CAPS[CAPS.length - 1] - 1) * 100}%"></em></div>
          <p class="fg-st">HP <b>${s0.hp}</b>${l < top ? `<small>→${n.hp}</small>` : ''}　${J() ? '攻撃' : 'ATK'} <b>${s0.atk}</b>${l < top ? `<small>→${n.atk}</small>` : ''}</p></div></div>
      <div class="fg-btns">${btn('1', p1, 'Lv +1')}${btn('10', p10, 'Lv +10')}${btn('max', pm, J() ? '上げられるだけ' : 'As far as I can')}</div>
      ${arteHTML(id)}
      ${br ? `<div class="fg-lb ${atCap ? 'ready' : ''}"><p><b>${J() ? '限界突破' : 'Limit Break'}</b>　${J() ? `上限 Lv${top} → Lv${CAPS[lb(id) + 1]}` : `Cap Lv${top} → Lv${CAPS[lb(id) + 1]}`}</p>
        <p class="fg-need">${ico(e)} ${esc(crestName(e))} <b class="${have >= br.crest ? '' : 'short'}">${it()[e]}${it().any ? `+${ico('any')}${it().any}` : ''}/${br.crest}</b>　${ico('soul')} <b class="${it().soul >= br.soul ? '' : 'short'}">${it().soul}/${br.soul}</b></p>
        <button class="btn-main" id="fg-lb" ${okBr ? '' : 'disabled'}><span>${atCap ? (J() ? '限界突破する' : 'Break the limit') : (J() ? `Lv${top}で解放` : `Opens at Lv${top}`)}</span></button>
        ${atCap && have < br.crest ? `<button class="btn-ghost fg-x3" id="fg-ex" ${col.shards >= SHARD_PER_CREST ? '' : 'disabled'}>✦${J() ? `星の欠片${SHARD_PER_CREST} → ${esc(crestName(e))}1` : `${SHARD_PER_CREST} Star Shards → 1 ${esc(crestName(e))}`}</button>` : ''}</div>`
        : `<p class="fg-done gild">${J() ? '✦ 現在の最大レベルに到達 ✦' : '✦ Highest level reached ✦'}</p>`}
      <p class="dim small">${J() ? '霊晶と紋章は試練の塔で手に入ります（初めて突破した階は多め・ボス階は1.5倍）。レア度が低い英霊ほど、1レベルで大きく伸びます。' : 'Soul Crystals and crests come from the Trial Tower (more on first clears, ×1.5 on boss floors). Lower-rarity spirits grow more with each level.'}</p>
      <div class="fg-list">${mine().map(c => `<button class="fg-pick ${c.id === id ? 'on' : ''}" data-id="${c.id}" style="--rc:${RAR_C[c.rarity]}">${c.thumb ? `<img src="${esc(c.thumb)}" alt="" loading="lazy" style="object-position:${esc(c.artPos || '50% 10%')}">` : ''}<span>Lv${lv(c.id)}</span>${(TW.team || []).includes(c.id) ? '<em>⚔</em>' : ''}</button>`).join('')}</div>
      <button class="btn-ghost" id="fg-x">${esc(t('close'))}</button>`;
  }
  // the spirit's Limit Arte: what it knows now and what the next break teaches
  function arteHTML(id) { if (typeof LIMIT === 'undefined') return ''; const cur = LIMIT.of(id, lb(id)), nx = canBreak(id) ? LIMIT.of(id, lb(id) + 1) : null;
    const d = s => esc(BT.descOf(s, lang)), row = (s, tag) => `<p class="fg-arte ${tag}"><small>${tag === 'now' ? (J() ? '習得済み' : 'Learned') : (J() ? '次の突破で' + (cur ? '強化' : '習得') : 'Next break ' + (cur ? 'upgrades to' : 'teaches'))}</small><b>${esc(L(s.s.n))}</b><span>${d(s)}</span></p>`;
    return `<div class="fg-artes"><p class="fg-ah">✦ ${J() ? '限界突破技' : 'Limit Arte'}</p>${cur ? row(cur, 'now') : ''}${nx ? row(nx, 'next') : ''}</div>`; }
  function paint(fx) {
    const box = $('#modal-box'), y = box.querySelector('.fg-list') ? box.querySelector('.fg-list').scrollLeft : 0;
    openModal(html()); const ls = box.querySelector('.fg-list'); if (ls) ls.scrollLeft = y;
    if (fx) { const c = box.querySelector('.fg-card'); if (c) { c.classList.add(fx); const r = c.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, fx === 'brk' ? 60 : 24, { kind: 'star', colors: fx === 'brk' ? ['255,236,190', '196,139,255', '255,255,255'] : ['255,236,190', '255,210,120'], speed: fx === 'brk' ? 480 : 300 }); } }
    box.querySelectorAll('.fg-b').forEach(b => b.onclick = () => { const p = plan(sel, b.dataset.k === 'max' ? 'max' : +b.dataset.k); if (p.to <= lv(sel)) return;
      it().soul -= p.cost; col.lv[sel] = p.to; saveCol(); SFX.select(2); paint('up'); });
    const lbB = $('#fg-lb'); if (lbB) lbB.onclick = () => { const ch = CHARS.find(c => c.id === sel), e = elOf(ch), c = lbCost(lb(sel));
      if (lv(sel) < cap(sel) || it()[e] + (it().any || 0) < c.crest || it().soul < c.soul) return; const use = Math.min(it()[e], c.crest); it()[e] -= use; it().any -= c.crest - use; it().soul -= c.soul; col.lb[sel] = lb(sel) + 1; saveCol();
      SFX.reveal(); FX.flash(0.35, '255,236,190'); paint('brk');
      const n = typeof LIMIT !== 'undefined' && LIMIT.of(sel, lb(sel)), ar = $('#modal-box .fg-artes');
      if (n && ar) { const p = document.createElement('p'); p.className = 'fg-learn'; p.innerHTML = `<small>✦ ${J() ? (lb(sel) === 1 ? '限界突破技を習得' : '限界突破技が進化') : (lb(sel) === 1 ? 'Limit Arte learned' : 'Limit Arte evolved')} ✦</small><b>${esc(L(n.s.n))}</b>`; ar.before(p); } };
    const ex = $('#fg-ex'); if (ex) ex.onclick = () => { if (col.shards < SHARD_PER_CREST) return; col.shards -= SHARD_PER_CREST; it()[elOf(CHARS.find(c => c.id === sel))] += 1; saveCol(); SFX.tick(5); paint(); };
    box.querySelectorAll('.fg-pick').forEach(b => b.onclick = () => { sel = b.dataset.id; SFX.tap(); paint(); });
    $('#fg-x').onclick = () => { closeModal(); SFX.tap(); const f = after; after = null; if (f) f(); };
  }
  function open(id, onClose) {
    if (!owned.size) return; sel = id && owned.has(id) ? id : (mine()[0] || {}).id; after = onClose || null; paint();
    if (typeof TUT !== 'undefined') TUT.run('forge');
  }
  // climbers from before the Forge get their back pay once, on their next visit to the hall
  const _oh = openHall;
  openHall = function () { _oh(); const had = col.tower || 0, bp = backpay(); if (!bp) return; renderHall(); if (!had) return;
    let n = 0; const show = () => { if ($('#modal').classList.contains('on') && n++ < 120) return setTimeout(show, 500);
      openModal(`<p class="gild" style="font-size:20px;font-weight:800">⚒ ${J() ? '英霊強化が解放されました' : 'The Spirit Forge is open'}</p><p>${J() ? `これまで塔で突破した${had}階ぶんの報酬として、強化アイテムを受け取りました。` : `For the ${had} floors you have already cleared, you receive Forge items.`}</p>
        <p class="fg-inv big"><span class="fg-soul">${ico('soul')} ${J() ? '霊晶' : 'Soul'} <b>×${bp.soul}</b></span>${EL.filter(e => bp.cr[e]).map(e => `<span>${ico(e)}<b>×${bp.cr[e]}</b></span>`).join('')}</p>
        <button class="btn-main" id="bp-go"><span>${J() ? '強化してみる' : 'Try the Forge'}</span></button><button class="btn-ghost" id="mclose">${esc(t('close'))}</button>`); SFX.reveal();
      $('#bp-go').onclick = () => { SFX.select(2); open(null, () => renderHall()); }; };
    setTimeout(show, 900); };
  // the hall gets a Forge panel under the tower
  const _rh = renderHall;
  renderHall = function () { _rh();
    const p = document.createElement('section'); p.className = 'panel fg-panel';
    p.innerHTML = `<h3>⚒ ${J() ? '英霊強化' : 'Spirit Forge'}</h3><p>${J() ? '試練の塔で手に入る霊晶と紋章で、英霊のレベルを上げられます。レア度が低い英霊ほど大きく伸びるので、お気に入りの英霊で頂を目指せます。' : 'Raise your spirits’ levels with Soul Crystals and crests from the Trial Tower. Lower rarities grow the most, so you can climb with your favourites.'}</p>
      <div class="fg-inv">${`<span class="fg-soul">${ico('soul')} <b>${it().soul}</b></span>` + EL.map(x => `<span>${ico(x)}<b>${it()[x]}</b></span>`).join('')}</div>
      <div class="res-actions" style="margin-top:12px"><button class="btn-main" id="h-forge" ${owned.size ? '' : 'disabled'}><span>${J() ? '強化する' : 'Open the Forge'}</span></button></div>`;
    const tw = $('#hall .tw-panel'); (tw || $('#hall .hall-daily')).after(p);
    $('#h-forge').onclick = () => { SFX.select(2); open(null, () => renderHall()); };
  };
  // owned spirits' codex pages get a Forge button
  const _cd = charDetailHTML;
  charDetailHTML = function (ch, extra = '') { const own = ch && owned.has(ch.id) && !ch.apex;
    return _cd(ch, (own ? `<div class="res-actions fg-cd"><button class="btn-ghost" data-forge="${ch.id}">⚒ ${J() ? `英霊強化（Lv${lv(ch.id)}）` : `Forge (Lv${lv(ch.id)})`}</button></div>` : '') + extra); };
  document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-forge]'); if (!b) return; ev.stopPropagation(); SFX.select(1); open(b.dataset.forge); }, true);
  return { CAPS, GROW, lv, lb, cap, mul, mulAt, reward, rewardText, backpay, open, items: it };
})();
