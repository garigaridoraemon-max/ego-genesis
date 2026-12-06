'use strict';
// ============================================================================
//  EGO GENESIS — the Trial Tower's milestone masters ("塔主").
//  The tower is planned to reach floor 1000 in 50-floor domains (層域); each domain ends in a
//  master of its own on floor 50, 100, 150, … 1000 (20 masters). The tower opens up to the highest master
//  defined below (this update: floor 50), so adding a domain = adding its master here and raising the
//  Forge's level caps (FORGE.CAPS).
//  Masters are not collectible spirits: the codex stays at 100 + secrets.
//  Art: none yet. Set art: true on a master once assets/chars/<id>.webp (+ _s.webp) are installed.
// ============================================================================
const APEX = (() => {
  const a = (k, ...v) => ({ k, v }), p = (k, x = 1) => ({ k, x, p: true });
  // floor → master. hp/atk multiply the floor's normal boss strength.
  const MASTERS = {
    // floor 50 — the FIRST master: a gatekeeper, not a king. Grounded, iron and shadow; later masters grow grander.
    50: {
      id: 'Z01', art: true, sigil: '⚔', hp: 1.55, atk: 1,
      name: { ja: '黒鉄の門番 グレイヴ', en: 'Grave, the Black-Iron Gatekeeper' },
      title: { ja: '第一の門を守る者', en: 'Keeper of the First Gate' },
      element: { ja: '影 × 鉄', en: 'Shadow × Iron' }, race: { ja: '影に堕ちた騎士', en: 'Knight Fallen to Shadow' },
      stats: { hp: 12, atk: 8, cost: 0 },
      skills: [
        { n: { ja: '鉄門の大薙ぎ', en: 'Iron Gate Sweep' }, d: { ja: '大斧槍で敵全体をなぎ払う。', en: 'Sweeps every foe with a great halberd.' } },
        { n: { ja: '折れぬ誓い', en: 'Unbroken Oath' }, d: { ja: '一度だけ、倒れても誓いの力で立ち上がる。', en: 'Once, its oath lifts it back to its feet after falling.' } },
      ],
      story: {
        ja: '遥か昔、初めて50階にたどり着いた挑戦者。けれど彼は扉の先へは進まず、「次に来る者が、この先へ進むにふさわしいか」を見定める門番となった。長い年月の果てに体は影に呑まれたが、その誓いだけは錆びていない。門の向こうには、彼さえ知らない階が続いている。',
        en: 'Long ago he was the first climber to reach floor 50. Instead of going through the door, he stayed to judge whether those who came after were worthy to pass. Over the ages shadow swallowed his body, but his oath never rusted. Beyond the gate lie floors even he has never seen.',
      },
      sig: [a('aoe', 1.0), p('rebirth', 0.5)],
      bx: ['盾撃ち', 'Shield Bash', ['stun', 1.0, 1], '黒鉄門・閉門', 'Black-Iron Gate: Shut', ['all', 2.4, 1, 'weak', 'mark']],
      bx2: ['鉄槌三連', 'Triple Iron Hammer', ['combo', 0.6, 4], '門番の威圧', 'Gatekeeper’s Glare', ['weak', 0.7, 'all'], '百層審判・ゲートジャッジメント', 'Gate Judgement', ['all', 3.0, 1, 'slow', 'brk']],
      // first-clear special reward: a LEGEND+ summon ticket, all-element crests and a title
      reward: { shards: 15, keys: 2, ticket: 1, any: 5, badge: { ja: '門を越えし者', en: 'Through the First Gate' } },
      // his gate sentries: two of the same soldier stand at his sides
      guards: Array(2).fill({ id: 'Z01g', art: true, sigil: '🛡', hp: 1.05, atk: 0.95,
        name: { ja: '門衛の影兵', en: 'Shadow Gate Sentry' }, title: { ja: '黒鉄の門番に従う兵', en: 'Soldier of the Gatekeeper' },
        element: { ja: '影 × 鉄', en: 'Shadow × Iron' }, race: { ja: '影の兵', en: 'Shadow Soldier' }, stats: { hp: 10, atk: 7, cost: 0 },
        skills: [{ n: { ja: '影鉄の槍', en: 'Shadow-Iron Spear' }, d: { ja: '敵1体を突き、力を奪う。', en: 'Spears one foe and saps its strength.' } },
                 { n: { ja: '門を守れ', en: 'Hold the Gate' }, d: { ja: '倒れそうな仲間を身を挺して守る。', en: 'Shields allies who are about to fall.' } }],
        story: { ja: '門番グレイヴの誓いに引き寄せられた影の兵たち。門の左右に立ち、決してそこを離れない。', en: 'Shadow soldiers drawn to Grave’s oath. They stand at either side of the gate and never leave it.' },
        sig: [a('weak', 1.0), p('guard')], bx: ['影鉄の一撃', 'Shadow-Iron Blow', ['stun', 0.9, 1], '門衛の槍衾', 'Sentries’ Spear Wall', ['all', 1.8, 1, 'weak']] }),
    },
  };
  const chOf = {}, byId = {}, guardsOf = {};
  const mk = (m, f, rar) => { const ch = { id: m.id, apex: true, floor: +f, rarity: rar, sigil: m.sigil || '♛', name: m.name, title: m.title, element: m.element, race: m.race, stats: m.stats, skills: m.skills, story: m.story };
    if (m.art) { ch.art = `assets/chars/${m.id}.webp`; ch.thumb = `assets/chars/${m.id}_s.webp`; ch.artPos = '50% 14%'; }
    BT.SIG[m.id] = m.sig; if (typeof BX !== 'undefined' && m.bx) BX[m.id] = m.bx; if (typeof BX2 !== 'undefined' && m.bx2) BX2[m.id] = m.bx2;
    byId[m.id] = ch; return ch; };
  for (const [f, m] of Object.entries(MASTERS)) { chOf[f] = mk(m, f, 'SECRET'); guardsOf[f] = (m.guards || []).map(g => ({ g, ch: mk(g, f, 'GENESIS') })); }
  if (!BT.RMUL.SECRET) BT.RMUL.SECRET = 1.35;
  const TOP = Math.max(...Object.keys(MASTERS).map(Number));
  BT.MAX_FLOOR = TOP; BT.PLANNED_FLOOR = 1000;
  const base = BT.foesOf;
  BT.foesOf = (f, chars) => {
    const m = MASTERS[f]; if (!m) return base(f, chars);
    // the master in the centre, its own royal guard at its sides
    const k = BT.unit(chOf[f], 'e', BT.scaleOf(f) * 1.06, 'boss');
    k.max = k.hp = Math.round(k.max * m.hp); k.atk *= m.atk; k.pas.unshaken = 1; k.apex = true;
    const gs = guardsOf[f].map(({ g, ch }) => { const u = BT.unit(ch, 'e', BT.scaleOf(f)); u.max = u.hp = Math.round(u.max * g.hp); u.atk *= g.atk; u.apex = true; return u; });
    if (gs.length < 2) { const esc = base(f, chars).filter(u => u.tag !== 'boss'); while (gs.length < 2 && esc.length) gs.push(esc.shift()); }
    return [gs[0], k, gs[1]].filter(Boolean);
  };
  // ---- special rewards (first clear of a master's floor)
  function grant(f) { const m = MASTERS[f]; if (!m || !m.reward) return []; const r = m.reward, J = lang === 'ja', out = [];
    if (r.ticket) { col.tix = (col.tix || 0) + r.ticket; out.push(J ? `🎫 LEGEND以上確定召喚券 ×${r.ticket}` : `🎫 LEGEND+ Summon Ticket ×${r.ticket}`); }
    if (r.any && typeof FORGE !== 'undefined') { FORGE.items().any = (FORGE.items().any || 0) + r.any; out.push(J ? `🌈 万能の紋章 ×${r.any}` : `🌈 Prism Crest ×${r.any}`); }
    if (r.badge) { col.badges = col.badges || []; if (!col.badges.some(b => b.ja === r.badge.ja)) col.badges.push(r.badge); out.push(J ? `👑 称号「${r.badge.ja}」` : `👑 Title: “${r.badge.en}”`); }
    saveCol(); return out; }
  // a LEGEND+ ticket: one spirit of LEGEND or GENESIS rarity you do not have yet (GENESIS 20%); shards if none are left
  function useTicket() { if (!(col.tix > 0)) return; const l = CHARS.filter(c => !c.secret && !owned.has(c.id)), G = l.filter(c => c.rarity === 'GENESIS'), Lg = l.filter(c => c.rarity === 'LEGEND');
    col.tix--; const pool = G.length && (Math.random() < 0.2 || !Lg.length) ? G : Lg;
    if (!pool.length) { col.shards += 30; saveCol(); renderHall(); return; } saveCol(); doSummon(pool[Math.floor(Math.random() * pool.length)].id); }
  // the hall shows unused tickets and earned titles
  const _rh = renderHall;
  renderHall = function () { _rh(); const J = lang === 'ja';
    if (col.badges && col.badges.length) { const top = $('#hall .hall-top'); if (top) { const p = document.createElement('p'); p.className = 'hall-badges'; p.innerHTML = col.badges.map(b => `<span>👑 ${esc(J ? b.ja : b.en)}</span>`).join(''); top.appendChild(p); } }
    if (col.tix > 0) { const p = document.createElement('section'); p.className = 'panel ap-tix';
      p.innerHTML = `<h3>🎫 ${J ? '特別召喚券' : 'Special Summon Ticket'}</h3><p>${J ? `LEGEND以上確定召喚券を ${col.tix} 枚持っています。まだ持っていないLEGENDかGENESISの英霊が1体必ず現れます。` : `You hold ${col.tix} LEGEND+ ticket(s). Each calls one LEGEND or GENESIS spirit you do not have yet.`}</p>
        <div class="res-actions" style="margin-top:12px"><button class="btn-main" id="h-tix"><span>${J ? '召喚券を使う' : 'Use a ticket'}</span></button></div>`;
      $('#hall .hall-daily').before(p); $('#h-tix').onclick = () => { SFX.select(3); useTicket(); }; } };
  return { grant, useTicket, MASTERS, chOf, byId, TOP, master: f => MASTERS[f] || null, isMaster: f => !!MASTERS[f] };
})();
