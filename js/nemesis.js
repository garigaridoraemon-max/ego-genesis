'use strict';
// ============================================================================
//  EGO GENESIS — the hidden super boss 「黒陽の熾天騎士 ソル＝ネメシス」 and the ORIGIN rarity
//  (one step above GENESIS and SECRET).
//  · Open to every player from the start. Its hall, 黒陽の間 (the Black Sun Sanctum), is a separate challenge,
//    an otherworld under a black sun, reached from the tower's party screen. The first win makes the knight one of your spirits.
//  · Battle (pure logic, wrapped around BT so the headless sims see it too):
//      – it fights ALONE (no guards), built so that even a party that cleared floor 50 may lose
//      – 黒陽の審判 (Judgement): a counted-down blow to the whole party. BREAK resets the count;
//        Guard, halving, shields and invincibility soften it. A quiz parry cannot stop it.
//      – at 60% HP 黒翼展開: it acts twice a turn and its black wings cut damage by 50%
//        (a BREAK tears the wings for 3 of its turns); the count shortens
//      – at 25% the Eclipse: it grows stronger, strips the party's buffs and burns everyone
//        a little at the start of each of its turns
// ============================================================================
const NEM = (() => {
  const NX = 1005, ID = 'X01';
  const J = () => lang === 'ja';
  const a = (k, ...v) => ({ k, v }), p = (k, x = 1) => ({ k, x, p: true });
  const beta = () => !!(window.BETA && BETA.ok);
  // anyone who has reached the tower may knock on its door (beta only until the user approves it for the main game);
  // it is meant to crush the unprepared, so a fresh party learns at once how far there is to climb
  const open = () => beta();

  // ---------- ORIGIN rarity ----------
  BT.RMUL.ORIGIN = 1.42;
  if (!RORD.includes('ORIGIN')) { RORD.push('ORIGIN'); RRGB.push('255,190,90'); }
  CUTIN.ja.ORIGIN = ['黒陽顕現', 'THE ORIGIN DESCENDS']; CUTIN.en.ORIGIN = ['THE ORIGIN DESCENDS', '黒陽顕現'];
  SHARD.ORIGIN = 30; RAR_C.ORIGIN = '#ffc65a';

  // ---------- the spirit ----------
  const X = {
    id: ID, secret: true, origin: true, rarity: 'ORIGIN',
    element: { ja: '闇 × 黒陽', en: 'Dark × Black Sun' }, race: { ja: '堕ちた熾天使', en: 'Fallen Seraph' },
    name: { ja: 'ソル＝ネメシス', en: 'Sol Nemesis' },
    title: { ja: '黒陽の熾天騎士', en: 'Seraph Knight of the Black Sun' },
    art: 'assets/chars/X01.webp', thumb: 'assets/chars/X01_s.webp', artPos: '50% 12%',
    palette: ['#fff1cf', '#7fb0ff', '#e8a838', '#050308'],
    profile: { pa: 40, se: 92, em: 30, lo: 86, im: 70, di: 98, fr: 20, ha: 40, am: 70, in: 80, cu: 50, de: 96 },
    stats: { atk: 10, hp: 10, cost: 10 },
    quote: { ja: '……来たか。黒き陽の下で、なお立っていられるか――その光、見せてもらおう。',
             en: '…So you have come. Can you still stand beneath a black sun? Show me that light of yours.' },
    personality: { ja: '寡黙で、礼節を重んじる武人。全力で挑んでくる者には敵であっても敬意を払い、決して手加減はしない。それこそが最大の礼だと信じている。剣を預けると決めた相手には、どこまでも静かに付き従う。',
                   en: 'A silent warrior who holds to courtesy. It honours anyone who faces it with all they have, foe or not, and never holds back: to it, that is the highest respect. To the one it gives its sword, it follows quietly to the very end.' },
    story: { ja: 'かつて天の最上位に座し、太陽そのものを一振りの剣に鍛えた熾天使の騎士。世界を照らす光が、同時に数えきれない影を生むことに耐えられず、自ら太陽を黒く染めて天を去った。以来、塔のどの階にも属さない異界――黒い太陽だけが昇る「黒陽の間」で、ただ一人、挑む者を待ち続けている。彼が求めているのは勝利ではない。黒い太陽の下でもなお折れない光を持つ者に、その剣を預けることだ。',
             en: 'Once a seraph knight who sat at the very top of heaven and forged the sun itself into a single sword. Unable to bear that the light which lit the world also cast countless shadows, it dyed the sun black with its own hands and left heaven. Since then it has waited alone in the Black Sun Sanctum, an otherworld that belongs to no floor of the tower, where only a black sun rises. It does not seek victory. It seeks someone whose light does not break even beneath a black sun, to entrust its sword to.' },
    skills: [
      { n: { ja: '黒陽の審判', en: 'Judgement of the Black Sun' }, d: { ja: '黒い太陽の光を束ね、敵全体を焼き払う。', en: 'Gathers the black sun’s light and burns every foe.' } },
      { n: { ja: '熾天の黒翼', en: 'Black Wings of the Seraph' }, d: { ja: 'いる限り、味方は倒されても一度だけ黒翼に守られて踏みとどまる。', en: 'While it stands, its black wings save each ally from one fatal blow.' } },
    ],
    hint: { ja: '塔の外にひらく異界。黒い太陽の下で、剣を預ける相手を待つ騎士がいる。', en: 'In an otherworld outside the tower, a knight waits beneath a black sun for someone to entrust its sword to.' },
  };
  CHARS.push(X);
  BT.SIG[ID] = [a('aoe', 1.6), p('guardian')];
  BX[ID] = ['黒翼の帳', 'Veil of Black Wings', ['halve'], '黒陽審判・ソルネメシス', 'Black Sun Judgement: Sol Nemesis', ['all', 3.2, 1, 'curse', 'brk']];
  BX2[ID] = ['黒陽の剣閃', 'Black Sun Slash', ['combo', 0.75, 4], '日蝕の宣告', 'Decree of the Eclipse', ['weak', 0.8, 'all'],
    '終焉黒陽・エクリプスオリジン', 'Eclipse Origin', ['all', 4.4, 1, 'curse', 'brk', 'dispel']];

  const BOSS = Object.assign({}, X, { apex: true });

  // the judgement, by phase: share of each target's max HP before guard and the like
  const JUDGE = [null,
    { n: { ja: '黒陽の審判', en: 'Judgement of the Black Sun' }, k: 0.95 },
    { n: { ja: '黒陽の審判・再臨', en: 'Judgement of the Black Sun: Return' }, k: 1.05 },
    { n: { ja: '終焉審判・エクリプス', en: 'Final Judgement: Eclipse' }, k: 1.2 }];
  const TUNE = { hp: 30, atk: 1.45, dr: 0.5, wingT: 3, cd: [0, 3, 2, 2] };

  // ---------- battle logic (wrapped around BT) ----------
  const is = f => f === NX;
  const bossOf = B => B && B.e.find(u => u.nem);
  const baseFoes = BT.foesOf;
  BT.foesOf = (f, chars) => {
    if (!is(f)) return baseFoes(f, chars);
    const sc = BT.scaleOf(50), k = BT.unit(BOSS, 'e', sc * 1.06, 'boss');
    k.max = k.hp = Math.round(k.max * TUNE.hp); k.atk *= TUNE.atk; k.pas.unshaken = 1; k.apex = true;
    k.ul = { n: JUDGE[1].n, r: ['all', 0, 1] }; k.ul2 = null; k.ugMax = 100;
    k.nem = { cd: TUNE.cd[1], ph: 1 };
    return [k];
  };
  const shieldUp = B => { const k = bossOf(B); if (k) k.dr = !k.dead && k.nem.wing ? TUNE.dr : 0; };
  const bn = (u, main, sub) => ({ t: 'nemb', u, main, sub });

  // after anything happens: BREAK, phase changes, the wings
  function after(B, ev) {
    const k = bossOf(B); if (!k || k.dead) return ev;
    if (k.broken && !k.nem.br) { k.nem.br = 1; k.nem.cd = Math.max(k.nem.cd, TUNE.cd[k.nem.ph]);
      if (k.nem.wing) { k.nem.wing = false; k.nem.wingT = TUNE.wingT; }
      ev.push(bn(k, J() ? '審判阻止' : 'JUDGEMENT BROKEN', k.nem.wingT === TUNE.wingT ? (J() ? '黒翼が裂けた　審判のカウントが戻る' : 'Its wings are torn: the count resets') : (J() ? '黒陽の光が砕けた　審判のカウントが戻る' : 'The black sun’s light shatters: the count resets'))); }
    if (!k.broken) k.nem.br = 0;
    if (k.nem.ph === 1 && k.hp <= k.max * 0.6) { k.nem.ph = 2; k.nem.cd = Math.min(k.nem.cd, TUNE.cd[2]); k.ul.n = JUDGE[2].n;
      k.nem.wing = true; k.nem.wingT = 0;
      ev.push(bn(k, J() ? '黒翼展開' : 'BLACK WINGS', J() ? '2回行動になり、黒翼がダメージを50%防ぐ' : 'It now acts twice a turn; its wings block 50% of damage')); }
    if (k.nem.ph === 2 && k.hp <= k.max * 0.25) { k.nem.ph = 3; k.nem.cd = Math.min(k.nem.cd, TUNE.cd[3]); k.atk *= 1.3; k.ul.n = JUDGE[3].n;
      ev.push(bn(k, J() ? '日蝕' : 'ECLIPSE', J() ? '太陽が完全に黒く染まる　強化が剥がされる' : 'The sun turns wholly black: your buffs are stripped'));
      BT.alive(B.p).forEach(m => { m.buf = m.bufT = 0; m.sh = 0; m.gupT = 0; m.critT = 0; m.crit = 0; m.evaT = 0; m.eva = 0; m.reflT = 0; ev.push({ t: 'dispel', u: m }); }); }
    shieldUp(B); return ev;
  }
  function judge(B, k) {
    const J0 = JUDGE[k.nem.ph], ev = [{ t: 'use', u: k, a: 'ult', ul: { n: J0.n, r: ['all', 0, 1] } }];
    k.ug = 0; BT.alive(B.p).forEach(m => BT.strike(B, k, m, m.max * J0.k, ev));
    BT.alive(B.p).forEach(m => BT.curse(B, m, ev));
    k.nem.cd = TUNE.cd[k.nem.ph]; k.nem.fired = (k.nem.fired || 0) + 1; return ev;
  }
  const baseAct = BT.act;
  BT.act = (B, u, which, target, pow) => {
    const k = bossOf(B); if (!k) return baseAct(B, u, which, target, pow);
    if (u === k && (which === 'ult' || which === 'ult2')) return after(B, judge(B, k));
    return after(B, baseAct(B, u, which, target, pow));
  };
  const baseResolve = BT.resolve;
  BT.resolve = (B, u) => {
    if (!u.nem) return baseResolve(B, u);
    // the count goes down once per turn, however many times it acts
    if (u.nem.lastT !== B.turn) { u.nem.lastT = B.turn; u.nem.cd--; if (u.nem.cd <= 0) return { a: 'ult', target: null, judge: true }; }
    u.ug = Math.min(u.ug, 99); const d = baseResolve(B, u); if (d.a === 'ult' || d.a === 'ult2') d.a = 'atk'; return d;
  };
  const basePlan = BT.plan;
  BT.plan = (B, side) => { basePlan(B, side); const k = bossOf(B); if (side !== 'e' || !k || k.dead) return; if (!k.stun && k.nem.cd <= 1) k.intent = { a: 'ult', judge: true }; else if (k.intent && (k.intent.a === 'ult' || k.intent.a === 'ult2')) k.intent.a = 'atk'; };
  const baseStart = BT.startPhase;
  BT.startPhase = (B, side) => { const ev = baseStart(B, side), k = bossOf(B);
    // its seal on the EGO CHAIN screen is the longest there is (4 links)
    if (k && !k.dead && k.chain && k.chainN < 4 && typeof CHAIN !== 'undefined') CHAIN.seal(k, BT.alive(B.p).map(m => m.attr), 4);
    if (k && !k.dead && side === 'e' && k.nem.wingT > 0 && !k.broken && !--k.nem.wingT) { k.nem.wing = true;
      ev.push(bn(k, J() ? '黒翼再展開' : 'WINGS RESTORED', J() ? '裂けた黒翼が再び広がる' : 'Its torn wings spread once more')); }
    if (k && !k.dead && side === 'e' && k.nem.ph === 3) { ev.push(bn(k, J() ? '黒陽の灼熱' : 'BLACK SUN BURNS', J() ? '黒い陽光が全員を焼く' : 'Black sunlight burns everyone'));
      BT.alive(B.p).forEach(m => BT.strike(B, k, m, m.max * 0.06, ev)); BT.check(B); }
    if (k) shieldUp(B); return ev; };
  // how many times a foe acts this turn (battle.js and the sims ask)
  const acts = u => u.nem && u.nem.ph >= 2 ? 2 : 1;

  // ---------- text ----------
  const TX = {
    ja: { hall: '黒陽の間', sub: '塔の外にひらく異界', enter: '☀ 黒陽の間へ', back: '‹ 塔へ戻る', foe: '待ち受ける者',
      lore: [['☀ 黒陽の審判', '数ターンごとに全体へ致命の一撃。頭上のカウントが0になると放たれる。ブレイクで阻止、防御・バリア・無敵で軽減できる。クイズで防ぐことはできない。'],
        ['🛡 黒翼展開', 'HPが60%を切ると2回行動になり、黒翼でダメージを50%防ぐ。ブレイクすると黒翼が裂ける。'], ['🌑 日蝕', 'HPが25%を切ると、さらに強くなり、毎ターン全員を焼く。'], ['言い伝え', '黒き陽を討つのは、光の刃。']],
      cd: n => n <= 1 ? '⚠ 審判 次ターン' : `☀審判まで${n}`, dr: '🛡', win: '黒き陽が、膝をついた', winT: '「……見事だ。その光、確かに見せてもらった。――この剣、お前に預けよう」',
      take: '剣を受け取る', again: 'もう一度挑む', toTower: '塔へ戻る', rep: n => `再戦報酬：星の欠片 ×${n}`, rec: (n, t) => `撃破 ${n}回　最短 ${t}ターン`, judgeNow: '黒陽の審判が下る…！' },
    en: { hall: 'Black Sun Sanctum', sub: 'An otherworld outside the tower', enter: '☀ Black Sun Sanctum', back: '‹ Back to the tower', foe: 'Who waits here',
      lore: [['☀ Judgement of the Black Sun', 'Every few turns, a deadly blow to the whole party when the count above it hits 0. BREAK stops it; Guard, barriers and invincibility soften it. A quiz cannot parry it.'],
        ['🛡 Black Wings', 'Under 60% HP it acts twice a turn and its wings block 50% of damage. A BREAK tears the wings.'], ['🌑 Eclipse', 'Under 25% HP it grows stronger still and burns everyone every turn.'], ['Legend says', 'A blade of light brings down the black sun.']],
      cd: n => n <= 1 ? '⚠ JUDGEMENT NEXT' : `☀Judge in ${n}`, dr: '🛡', win: 'The black sun kneels', winT: '“…Well fought. I have seen your light. This sword, I entrust to you.”',
      take: 'Take the sword', again: 'Challenge again', toTower: 'Back to the tower', rep: n => `Rematch reward: ${n} Star Shards`, rec: (n, t) => `Defeated ${n}× · best ${t} turns`, judgeNow: 'The Judgement of the Black Sun falls…!' },
  };
  const tx = k => TX[J() ? 'ja' : 'en'][k];
  // floor label
  ['ja', 'en'].forEach(l => { const f0 = T[l].twFloor; T[l].twFloor = n => is(n) ? TX[l].hall : f0(n); });

  // ---------- the hall itself: an otherworld under a black sun (drawn in code; no image file) ----------
  // a void sky, a black sun in a burning gold corona, islands of stone floating upside-down and right-side up,
  // a rune ring on the ground, and motes of light that fall UP
  let world = null;
  function paintWorld(cv) {
    const W = cv.width = innerWidth, H = cv.height = innerHeight, g = cv.getContext('2d'), sx = W / 2, sy = H * 0.24, R = Math.min(W, H) * 0.17;
    let r0 = 7; const rnd = () => (r0 = (r0 * 16807) % 2147483647) / 2147483647;
    let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#07030f'); gr.addColorStop(0.45, '#170a22'); gr.addColorStop(0.75, '#0c0614'); gr.addColorStop(1, '#020104'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // a reversed nebula: teal and gold veils where a normal sky would be dark
    [[0.2, 0.5, '40,150,160', 0.16], [0.85, 0.35, '200,140,40', 0.14], [0.55, 0.62, '120,60,190', 0.18]].forEach(([x, y, c, a]) => { const q = g.createRadialGradient(W * x, H * y, 0, W * x, H * y, W * 0.7); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(0, 0, W, H); });
    for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(255,${200 + rnd() * 55 | 0},${150 + rnd() * 100 | 0},${0.2 + rnd() * 0.6})`; g.fillRect(rnd() * W, rnd() * H * 0.7, rnd() < 0.9 ? 1 : 2, rnd() < 0.9 ? 1 : 2); }
    // corona and the black disc
    let q = g.createRadialGradient(sx, sy, R * 0.9, sx, sy, R * 3.2); q.addColorStop(0, 'rgba(255,200,110,.75)'); q.addColorStop(0.25, 'rgba(232,150,50,.32)'); q.addColorStop(1, 'rgba(120,40,10,0)'); g.fillStyle = q; g.beginPath(); g.arc(sx, sy, R * 3.2, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,225,160,.9)'; g.lineWidth = 2.5; g.beginPath(); g.arc(sx, sy, R * 1.03, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(255,210,130,.35)'; g.lineWidth = 1; [1.32, 1.6].forEach(k => { g.beginPath(); g.arc(sx, sy, R * k, 0, 7); g.stroke(); });
    g.fillStyle = '#000'; g.beginPath(); g.arc(sx, sy, R, 0, 7); g.fill();
    q = g.createRadialGradient(sx - R * 0.3, sy - R * 0.3, 0, sx, sy, R); q.addColorStop(0, 'rgba(60,30,10,.35)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(sx, sy, R, 0, 7); g.fill();
    // floating islands: some hang upside-down from the sky
    const island = (x, y, w, flip, a) => { g.save(); g.translate(x, y); if (flip) g.scale(1, -1); g.globalAlpha = a;
      g.fillStyle = '#05030a'; g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); const n = 6; for (let i = n; i >= 0; i--) { const t = i / n, px = -w / 2 + w * t, d = w * (0.25 + 0.55 * Math.sin(Math.PI * t)) * (0.7 + rnd() * 0.5); g.lineTo(px, d); } g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,190,90,.55)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); g.stroke();
      g.fillStyle = '#05030a'; for (let i = 0; i < 3; i++) { const px = (rnd() - 0.5) * w * 0.7, ph = w * (0.15 + rnd() * 0.35), pw = w * 0.05 + rnd() * w * 0.05; g.beginPath(); g.moveTo(px - pw, 0); g.lineTo(px, -ph); g.lineTo(px + pw, 0); g.fill(); }
      g.restore(); };
    island(W * 0.12, H * 0.08, W * 0.34, true, 0.9); island(W * 0.9, H * 0.13, W * 0.28, true, 0.85);
    island(W * 0.15, H * 0.47, W * 0.22, false, 0.75); island(W * 0.86, H * 0.43, W * 0.3, false, 0.8); island(W * 0.6, H * 0.52, W * 0.12, false, 0.6);
    // shards drifting around the sun
    for (let i = 0; i < 18; i++) { const a = rnd() * 6.28, d = R * (1.8 + rnd() * 2.2), x = sx + Math.cos(a) * d, y = sy + Math.sin(a) * d * 0.7, s0 = 2 + rnd() * 6;
      g.fillStyle = '#060309'; g.strokeStyle = 'rgba(255,200,120,.5)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y - s0); g.lineTo(x + s0 * 0.6, y); g.lineTo(x, y + s0 * 1.4); g.lineTo(x - s0 * 0.5, y); g.closePath(); g.fill(); g.stroke(); }
    // ground: a dark plain with a vast rune ring
    const gy = H * 0.7; gr = g.createLinearGradient(0, gy, 0, H); gr.addColorStop(0, 'rgba(20,10,24,.9)'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, gy, W, H - gy);
    g.strokeStyle = 'rgba(255,190,90,.35)'; g.lineWidth = 1.5; [1, 0.78, 0.5].forEach((k, i) => { g.beginPath(); g.ellipse(sx, gy + H * 0.09, W * 0.62 * k, H * 0.055 * k, 0, 0, 7); g.stroke(); });
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.28; g.beginPath(); g.moveTo(sx + Math.cos(a) * W * 0.49, gy + H * 0.09 + Math.sin(a) * H * 0.043); g.lineTo(sx + Math.cos(a) * W * 0.62, gy + H * 0.09 + Math.sin(a) * H * 0.055); g.stroke(); }
    q = g.createLinearGradient(0, gy - 30, 0, gy + 40); q.addColorStop(0, 'rgba(255,170,70,0)'); q.addColorStop(0.5, 'rgba(255,170,70,.18)'); q.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = q; g.fillRect(0, gy - 30, W, 70);
    return [sx, sy, R];
  }
  function showWorld(on) {
    document.body.classList.toggle('nemw', on); if (!on) return;
    if (!world) { world = document.createElement('div'); world.id = 'nemworld'; world.setAttribute('aria-hidden', 'true');
      world.innerHTML = '<canvas></canvas><i class="nw-rays"></i><i class="nw-rays b"></i>' + Array.from({ length: 16 }, (_, i) => `<b class="nw-m" style="left:${(i * 37 + 11) % 100}%;animation-delay:${-(i * 1.7) % 12}s;animation-duration:${9 + (i * 5) % 7}s"></b>`).join('');
      const bg = document.getElementById('bgart'); (bg ? bg.after(world) : document.body.prepend(world));
      // a painted backdrop, once installed as assets/bg/nem_world.webp, replaces the drawn sky (the rising motes stay)
      const im = new Image(); im.onload = () => { const l = document.createElement('i'); l.className = 'nw-img'; l.style.backgroundImage = `url("${im.src}")`; world.insertBefore(l, world.firstChild.nextSibling); world.classList.add('img'); }; im.src = 'assets/bg/nem_world.webp'; addEventListener('resize', () => { if (document.body.classList.contains('nemw')) place(); }); }
    place();
  }
  function place() { const [x, y, R] = paintWorld(world.querySelector('canvas')); world.style.setProperty('--sx', x + 'px'); world.style.setProperty('--sy', y + 'px'); world.style.setProperty('--sr', R + 'px'); }

  // the otherworld only stays while the battle screen is up
  const _show = show; show = function (id) { _show.apply(this, arguments); if (id !== 's-battle') showWorld(false); };

  // ---------- UI hooks ----------
  const _intent = intentHTML;
  intentHTML = function (u) { const s = _intent(u); if (!u.nem || u.dead || !TW.B || TW.B.over) return s;
    if (u.broken) return s;
    return `<span class="i-boss nem-cd${u.nem.cd <= 1 && !u.stun ? ' now' : ''}">${u.dr ? esc(tx('dr')) : ''}${esc(tx('cd')(u.stun ? u.nem.cd + 1 : u.nem.cd))}</span>`; };
  const _prep = renderPrep;
  renderPrep = function () {
    showWorld(is(TW.floor));
    if (!is(TW.floor)) { _prep(); if (open()) { const tools = $('#tw .tw-tools'); if (tools) { const b = document.createElement('button'); b.className = 'tw-howbtn nem-go'; b.id = 'tw-nem'; b.textContent = tx('enter'); tools.appendChild(b);
        b.onclick = () => { SFX.select(3); TW.floor = NX; renderPrep(); $('#s-battle').scrollTop = 0; }; } } return; }
    _prep();
    const fs = $('#tw .tw-floorsel'); if (fs) { fs.classList.add('nem-sel'); fs.innerHTML = `<button class="chip" id="tw-nback">${esc(tx('back'))}</button><div><p class="tw-fl gild">${esc(tx('hall'))}</p><span class="tw-bosstag nem-tag">${esc(tx('sub'))}</span></div><span></span>`;
      $('#tw-nback').onclick = () => { SFX.tap(); TW.floor = Math.min(BT.MAX_FLOOR, (col.tower || 0) + 1); renderPrep(); }; }
    const fp = $('#tw .tw-row.foes'); if (fp) { const sec = fp.closest('section'); if (sec) { const h = sec.querySelector('h3'); if (h) h.textContent = tx('foe');
      const L0 = tx('lore'); const d = document.createElement('div'); d.className = 'nem-lore'; d.innerHTML = L0.map(([h2, b]) => `<p><b>${esc(h2)}</b>${esc(b)}</p>`).join('') + (col.nem ? `<p class="nem-rec">${esc(tx('rec')(col.nem.n, col.nem.best))}</p>` : ''); sec.appendChild(d); } }
    $('#tw').querySelectorAll('.tw-row.foes .bu[data-cid]').forEach(el => { el.classList.add('tappable'); el.onclick = () => { SFX.tap(); const c = BOSS;
      openModal(`${c.art ? `<img class="ap-art" src="${esc(c.art)}" alt="">` : ''}<p class="kick">${esc(L(c.title))}</p><p class="gild" style="font-size:20px;font-weight:800">${esc(L(c.name))}</p><p>${esc(L(c.story))}</p><button class="btn-ghost" id="mclose">${esc(t('close'))}</button>`); }; });
  };
  // the win
  function win() {
    const B = TW.B, first = !owned.has(ID), turns = B.turn, sb = $('#s-battle');
    col.nem = col.nem || { n: 0, best: 99 }; col.nem.n++; col.nem.best = Math.min(col.nem.best, turns);
    const sh = first ? 0 : 10; col.shards += sh; saveCol();
    const fs = document.createElement('div'); fs.className = 'brkstamp finish'; fs.innerHTML = `<b>${esc(t('twFinish'))}</b>`; sb.appendChild(fs); setTimeout(() => fs.remove(), 1300);
    FX.flash(0.55, '255,236,200'); FX.shake(16); SFX.finish(true); hitstop(true);
    setTimeout(() => banner('win', 'VICTORY', tx('hall')), 800);
    const fe = $('#tw-e'); if (fe) { const r = fe.getBoundingClientRect(); BFX.burstRing(r.left + r.width / 2, r.top + r.height / 2, 'gold', 280); BFX.light(r.left + r.width / 2, r.top + r.height / 2, true); }
    setTimeout(() => {
      openModal(`<div class="nem-win"><img class="ap-art" src="${esc(X.art)}" alt=""><p class="kick">${esc(tx('hall'))}</p><p class="gild end-h">${esc(tx('win'))}</p><p class="end-t">${esc(tx('winT'))}</p>
        <p class="dim small">${esc(tx('rec')(col.nem.n, col.nem.best))}</p>${sh ? `<p class="tw-rw">${esc(tx('rep')(sh))}</p>` : ''}</div>
        ${first ? `<button class="btn-main" id="nm-take"><span>${esc(tx('take'))}</span></button>` : `<button class="btn-main" id="nm-again"><span>${esc(tx('again'))}</span></button><button class="btn-ghost" id="nm-tw"><span>${esc(tx('toTower'))}</span></button>`}`);
      SFX.reveal();
      if ($('#nm-take')) $('#nm-take').onclick = () => { SFX.select(3); closeModal(); TW.floor = Math.min(BT.MAX_FLOOR, (col.tower || 0) + 1); doSummon(ID); };
      if ($('#nm-again')) $('#nm-again').onclick = () => { SFX.select(3); closeModal(); startBattle(); };
      if ($('#nm-tw')) $('#nm-tw').onclick = () => { SFX.tap(); closeModal(); TW.floor = Math.min(BT.MAX_FLOOR, (col.tower || 0) + 1); renderPrep(); };
    }, 2100);
  }

  // ---------- codex: an ORIGIN slot under the SECRET row ----------
  // wrapped once every script has loaded, so it sits outside secret.js's own SECRET row
  document.addEventListener('DOMContentLoaded', () => { const _dex = renderDex;
  renderDex = function () { _dex(); const box = $('#dexsecret'); if (!box || dexFilter !== 'all' || (!beta() && !owned.has(ID))) return;
    const has = owned.has(ID), d = document.createElement('div'); d.className = 'dexorigin';
    d.innerHTML = `<p class="sec-h org-h"><b>ORIGIN</b><span>${esc(J() ? '黒い太陽の下に記された英霊' : 'A spirit written beneath a black sun')}</span></p><div class="dexgrid">${has ? `<button class="dx own" data-id="${ID}" aria-label="${esc(L(X.name))}">${cardHTML(X, true)}</button>` : `<button class="dx lock sec org" aria-label="ORIGIN"><em>?</em><i class="lr">ORIGIN</i><span>No.X1</span></button>`}</div>`;
    box.appendChild(d); hydrate(d);
    const b = d.querySelector('.dx'); b.onclick = () => { if (has) { SFX.select(0); openCharDetail(X); return; } SFX.tap();
      openModal(`<div class="lock-big sec org"><em>?</em></div><p class="sum-meta">No.X1　<span style="color:${RAR_C.ORIGIN}">ORIGIN</span></p><p class="dim">${esc(t('secHintH'))}</p><p class="gild" style="font-size:17px;font-weight:800;margin:4px 0 10px">${esc(L(X.hint))}</p><button class="btn-ghost" id="mclose">${esc(t('close'))}</button>`); }; }; });

  return { NX, ID, is, open, win, acts, X, TUNE, JUDGE, bossOf };
})();
