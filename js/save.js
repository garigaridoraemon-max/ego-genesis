'use strict';
// ============================================================================
//  EGO GENESIS — save safety
//  * Diagnosis progress is saved after every answer and can be resumed
//  * Save-data version + migration: updates never wipe progress
//  * Transfer code: copy all progress as text, paste it on another device / URL
//  * Ask the browser to keep storage (navigator.storage.persist)
// ============================================================================
const SAVE_VER = 1;
const SV = {
  ja: { resumeT: '診断の続きがあります', resumeP: n => `前回は ${n} 問目まで進んでいました。`, resumeGo: '続きから', resumeNew: '最初から',
    xfer: '引き継ぎ', xferT: 'データ引き継ぎ', xferP: 'このコードをメモ帳などに保存しておくと、別の端末や別のURLでも続きから遊べます。',
    xferCopy: 'コードをコピー', xferCopied: 'コピーしました', xferIn: '引き継ぎコードを貼り付け', xferLoad: 'このコードで復元',
    xferBad: 'コードが正しくありません', xferOk: '復元しました。再読み込みします…', xferWarn: '今のデータは上書きされます。よろしいですか？', close: '閉じる',
    xferChk: '復元する前に確認', xferNew: 'このコードのデータ', xferCur: '今のこの端末のデータ', xferSp: n => `英霊 ${n}体`, xferTw: n => `塔 ${n}階まで突破`,
    xferRep: '今のデータは、このコードの内容に<b>置き換わります</b>（混ざりません）。<br>直前のデータは1回分だけ保管するので、間違えたときは、引き継ぎ画面の「直前のデータに戻す」で戻せます。',
    xferGo: '復元する', xferNo: 'やめる', xferUndo: '直前のデータに戻す', xferUndoQ: '引き継ぎする前のデータに戻します。よろしいですか？', xferUndone: '元に戻しました。再読み込みします…' },
  en: { resumeT: 'Reading in progress', resumeP: n => `You stopped at question ${n}.`, resumeGo: 'Continue', resumeNew: 'Start over',
    xfer: 'Transfer', xferT: 'Data transfer', xferP: 'Keep this code somewhere safe (e.g. Notes). Paste it on another device or URL to continue your progress.',
    xferCopy: 'Copy code', xferCopied: 'Copied', xferIn: 'Paste a transfer code', xferLoad: 'Restore from code',
    xferBad: 'That code is not valid', xferOk: 'Restored. Reloading…', xferWarn: 'Your current data will be overwritten. Continue?', close: 'Close',
    xferChk: 'Check before restoring', xferNew: 'In this code', xferCur: 'On this device now', xferSp: n => `${n} spirits`, xferTw: n => `Tower floor ${n} cleared`,
    xferRep: 'Your current data will be <b>replaced</b> by this code (not mixed).<br>The previous data is kept once, so you can undo a mistake with "Undo the last restore" on the Transfer screen.',
    xferGo: 'Restore', xferNo: 'Cancel', xferUndo: 'Undo the last restore', xferUndoQ: 'Go back to the data from before the last restore?', xferUndone: 'Undone. Reloading…' } };
const sv = k => SV[lang][k];

// ---------- version + migration (never deletes data) ----------
(function migrate() {
  const v = store.get('eg_ver', 0);
  if (v < 1) { /* v0 → v1: no shape change; just stamp it */ }
  if (v !== SAVE_VER) store.set('eg_ver', SAVE_VER);
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
})();

// quitting during the summon cut-scene after a reading must not lose the spirit you were matched with
(function healResult() {
  try { if (result && result.id && CHARS.some(c => c.id === result.id) && !owned.has(result.id)) { owned.add(result.id); store.set('eg_owned', [...owned]); if (typeof updateTitle === 'function') updateTitle(); } } catch (e) {}
})();

// a damaged save or a transfer code from a newer version may list spirits this version does not know:
// hide them from the game (they used to crash the hall) but keep them in the save, so nothing is lost
(function healOwned() {
  try {
    const raw = store.get('eg_owned', []); if (!Array.isArray(raw)) { owned.clear(); return; }
    const known = new Set(CHARS.map(c => c.id)), keep = [];
    for (const id of [...owned]) if (!known.has(id)) { owned.delete(id); if (typeof id === 'string' && id.length < 12) keep.push(id); }
    if (!keep.length) return;
    const set = store.set; store.set = function (k, v) { return set.call(this, k, k === 'eg_owned' && Array.isArray(v) ? v.concat(keep.filter(id => !v.includes(id))) : v); };
  } catch (e) {}
})();

// ---------- diagnosis progress ----------
const QP_KEY = 'eg_qprog';
const qpMode = () => !(typeof ritualMode !== 'undefined' && ritualMode) && !(typeof partnerMode !== 'undefined' && partnerMode);
function qpSave() {
  if (!qpMode() || !Q || !Q.length || Q.length < QUIZ_SLOTS.length) return;
  const qs = Q.map(q => { const src = q.v === 0 ? Q_BASE[q.slot][2] : Q_ALT[q.slot][2]; return [q.slot, q.v, q[2].map(o => src.findIndex(s => s[0] === o[0]))]; });
  if (!answers.some(a => a != null)) return;
  store.set(QP_KEY, { qs, a: answers, qi, at: Date.now() });
}
function qpClear() { try { localStorage.removeItem(QP_KEY); } catch (e) {} }
function qpLoad() {
  const p = store.get(QP_KEY, null);
  if (!p || !Array.isArray(p.qs) || (p.qs.length !== QUIZ_SLOTS.length && p.qs.length !== Q_BASE.length)) return false;
  try {
    Q = p.qs.map(([slot, v, ord]) => { const base = Q_BASE[slot], alt = Q_ALT[slot];
      const q = v === 0 ? base : [alt[0], alt[1], alt[2].map((o, j) => [o[0], o[1], base[2][j][2]])];
      if (ord.some(j => j < 0 || !q[2][j])) throw 0;
      const out = [q[0], q[1], ord.map(j => q[2][j])]; out.slot = slot; out.v = v; out.seen = true; return out; });
    answers = p.a.slice(0, Q.length); while (answers.length < Q.length) answers.push(null);
    qi = Math.max(0, Math.min(Q.length - 1, p.qi | 0)); return true;
  } catch (e) { qpClear(); return false; }
}
const _svRenderQ = renderQ;
renderQ = function (anim) { const r = _svRenderQ(anim); qpSave(); return r; };
const _svRun = runAnalysis;
runAnalysis = function () { if (qpMode()) qpClear(); return _svRun(); };

(function hookStart() {
  const rd = $('#btn-read2'); if (!rd) return; const orig = rd.onclick;
  rd.onclick = () => {
    const p = store.get(QP_KEY, null);
    if (!p || !(p.a || []).some(a => a != null)) return orig();
    SFX.tap();
    openModal(`<p class="kick">${esc(sv('resumeT'))}</p><p>${esc(sv('resumeP')(Math.min((p.qs || []).length || QUIZ_SLOTS.length, (p.qi | 0) + 1)))}</p>
      <button class="btn-main" id="qp-go"><span>${esc(sv('resumeGo'))}</span></button><button class="btn-ghost" id="qp-new">${esc(sv('resumeNew'))}</button>`);
    $('#qp-go').onclick = () => { closeModal(); if (!qpLoad()) return orig(); SFX.select(2); const c = FX.circleObj; if (c) tween(c, 'alpha', 0, 600); FX.circle(null); show('s-quiz'); renderQ(true); };
    $('#qp-new').onclick = () => { closeModal(); qpClear(); orig(); };
  };
})();

// ---------- transfer code ----------
const XF_PRE = 'EGO1-';
function xfSum(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
function xfExport() {
  const d = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('eg_')) d[k] = localStorage.getItem(k); } } catch (e) {}
  const json = JSON.stringify(d), b = btoa(unescape(encodeURIComponent(json)));
  return XF_PRE + xfSum(json) + '-' + b;
}
function xfParse(code) {
  const m = String(code || '').replace(/\s+/g, '').match(/^EGO1-([0-9a-z]+)-([A-Za-z0-9+/=]+)$/); if (!m) return null;
  let json; try { json = decodeURIComponent(escape(atob(m[2]))); } catch (e) { return null; }
  if (xfSum(json) !== m[1]) return null;
  let d; try { d = JSON.parse(json); } catch (e) { return null; }
  if (!d || typeof d !== 'object' || Array.isArray(d) || !Object.keys(d).length || !Object.keys(d).every(k => k.startsWith('eg_') && typeof d[k] === 'string')) return null;
  return d;
}
// what a save holds, for the check before restoring
function xfInfo(get) { let n = 0, tw = 0; try { const o = JSON.parse(get('eg_owned') || '[]'); n = Array.isArray(o) ? o.length : 0; } catch (e) {}
  try { const c = JSON.parse(get('eg_col') || '{}'); tw = +(c && c.tower) || 0; } catch (e) {} return { n, tw }; }
const XF_BAK = 'egbak_prev';   // not an eg_ key, so it is never part of a transfer code
// replace (never mix) the save with the code's; the data from just before is kept once for "undo"
function xfImport(code, keepBak = true) {
  const d = xfParse(code); if (!d) return false;
  try { if (keepBak) localStorage.setItem(XF_BAK, xfExport());
    const ks = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('eg_')) ks.push(k); }
    ks.forEach(k => localStorage.removeItem(k)); Object.keys(d).forEach(k => localStorage.setItem(k, d[k])); } catch (e) { return false; }
  return true;
}
function openXfer() {
  SFX.tap(); const code = xfExport();
  openModal(`<p class="kick">${esc(sv('xferT'))}</p><p>${esc(sv('xferP'))}</p>
    <textarea class="xf-code" id="xf-out" readonly rows="3">${esc(code)}</textarea>
    <button class="btn-main" id="xf-copy"><span>${esc(sv('xferCopy'))}</span></button>
    <textarea class="xf-code" id="xf-in" rows="3" placeholder="${esc(sv('xferIn'))}"></textarea>
    <button class="btn-ghost" id="xf-load">${esc(sv('xferLoad'))}</button><p class="xf-msg" id="xf-msg"></p>
    <button class="btn-ghost" id="xf-x">${esc(sv('close'))}</button>`);
  const out = $('#xf-out'), msg = $('#xf-msg');
  $('#xf-copy').onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(code); ok = true; } catch (e) { out.focus(); out.select(); try { ok = document.execCommand('copy'); } catch (e2) {} }
    msg.textContent = ok ? sv('xferCopied') : ''; SFX.tap(); };
  $('#xf-load').onclick = () => { const v = $('#xf-in').value.trim(); if (!v) return;
    const d = xfParse(v); if (!d) { msg.textContent = sv('xferBad'); SFX.tap(); return; }
    const a = xfInfo(k => d[k]), b = xfInfo(k => localStorage.getItem(k)), row = (t, x) => `<p class="xf-row"><b>${esc(t)}</b>${esc(sv('xferSp')(x.n))}・${esc(sv('xferTw')(x.tw))}</p>`;
    openModal(`<p class="kick">${esc(sv('xferChk'))}</p>${row(sv('xferNew'), a)}${row(sv('xferCur'), b)}<p style="font-size:13px;line-height:1.7">${sv('xferRep')}</p>
      <button class="btn-main" id="xf-go"><span>${esc(sv('xferGo'))}</span></button><button class="btn-ghost" id="xf-no">${esc(sv('xferNo'))}</button><p class="xf-msg" id="xf-msg2"></p>`);
    $('#xf-no').onclick = () => openXfer();
    $('#xf-go').onclick = () => { const m2 = $('#xf-msg2'); if (!xfImport(v)) { m2.textContent = sv('xferBad'); SFX.tap(); return; }
      m2.textContent = sv('xferOk'); SFX.select(3); setTimeout(() => location.reload(), 900); }; };
  const bak = (() => { try { return localStorage.getItem(XF_BAK); } catch (e) { return null; } })();
  if (bak) { const u = document.createElement('button'); u.className = 'btn-ghost'; u.id = 'xf-undo'; u.textContent = sv('xferUndo'); $('#xf-x').before(u);
    u.onclick = () => { if (!confirm(sv('xferUndoQ'))) return; const cur = xfExport();
      if (!xfImport(bak, false)) { msg.textContent = sv('xferBad'); return; } try { localStorage.setItem(XF_BAK, cur); } catch (e) {}
      msg.textContent = sv('xferUndone'); SFX.select(3); setTimeout(() => location.reload(), 900); }; }
  $('#xf-x').onclick = () => { closeModal(); SFX.tap(); };
}
(function mountXfer() {
  const bar = $('#s-title .topbar'); if (!bar) return;
  const b = document.createElement('button'); b.className = 'chip'; b.id = 'btn-xfer'; b.textContent = sv('xfer'); b.onclick = openXfer; bar.appendChild(b);
  const _al = applyLang; applyLang = function () { const r = _al(); const x = $('#btn-xfer'); if (x) x.textContent = sv('xfer'); return r; };
})();

// ---------- sound credits (CC-BY sound effects need visible attribution) ----------
const SND_CREDITS = ['Gregor Quendel — Free Cinematic Sound Effects (CC BY 4.0)', 'tcarisland — Orchestral Stinger: Dramatic Entrance (CC BY 4.0)', 'spuispuin — Won! orchestral jingle (CC BY 4.0)',
  'Little Robot Sound Factory — Fantasy Sound Effects Library (CC BY 3.0) www.littlerobotsoundfactory.com', 'ViRiX — Magic SFX Sample (CC BY 3.0)', 'spookymodem — Magic Smite (CC BY 3.0)',
  'dklon — Boom Pack 1 (CC BY 3.0)', 'qubodup / cosmicd — Epic Amulet Item (CC BY 3.0)', '効果音ラボ (soundeffect-lab.info) — 効果音素材', 'On-Jin ～音人～ (https://on-jin.com/) — 効果音素材。素材の二次配布・無断利用は禁止です / Sound effects; redistribution or reuse of the sounds is prohibited', 'ぴぽや (pipoya.net) — 戦闘エフェクト素材 / battle effect sprites', 'rubberduck, untamedpixels, JaggedStone, qubodup, artisticdude, StarNinjas — CC0 sound effects', 'Icons made by Lorc and Delapouite. Available on https://game-icons.net (CC BY 3.0) — 戦闘の状態アイコン・属性アイコン（炎・水・風・地・光・闇・霊晶・万能の紋章） / battle status and element icons', 'Kenney (kenney.nl) — Particle Pack (CC0) — 戦闘エフェクトのテクスチャ / battle effect textures'];
(function mountCredits() {
  const w = $('#s-title [data-i="disclaimer"]'); if (!w) return;
  const b = document.createElement('button'); b.className = 'snd-cred'; b.textContent = '♪ Credits';
  b.onclick = () => { SFX.tap(); openModal(`<p class="gild" style="font-size:18px;font-weight:800">${lang === 'ja' ? '素材クレジット' : 'Asset Credits'}</p><p class="dim small">${lang === 'ja' ? '以下の素材を、加工（切り出し・音量調整・色の変更など）して使用しています。' : 'Used with edits (trimming, levels, recolouring).'}</p><ul class="cred-l">${SND_CREDITS.map(x => `<li>${esc(x)}</li>`).join('')}</ul><button class="btn-ghost" id="mclose">${esc(t('close'))}</button>`); };
  w.after(b);
})();

// ---------- home-screen app (only when the page is opened directly, not inside claude.ai) ----------
(function pwa() {
  let top = false; try { top = window.top === window; } catch (e) {}
  if (!top || !('serviceWorker' in navigator) || location.protocol !== 'https:') return;
  try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}
})();

// ---------- update notice ----------
// Bump GAME_VER and add an entry to NEWS on every release: returning players see what changed once.
const GAME_VER = '2026.12.24.61';
const NEWS = [
  { v: '2026.12.24.61', ja: ['画面のカクつきを減らしました。背景・図鑑・天候などの描画を軽くしています。それでもカクつくときは、自動で軽い表示に切り替わります。設定の「描画の軽さ」で、自動・軽い・きれいを自分で選ぶこともできます。'],
    en: ['Smoother visuals: the backgrounds, Codex and weather are lighter to draw. If the screen still stutters, the game switches to lighter graphics by itself. You can also choose Auto, Light or Rich under Options → Graphics.'] },
  { v: '2026.12.24.60', ja: ['新モード「深淵の試練」が開きました（試練の塔10階を突破すると挑めます）。「RAREの英霊だけ」「火属性だけ」のように参加できる英霊が毎週変わり、戦場のルールも変わります。英霊は主力3体の平均レベルまで引き上げられるので、育てていない英霊もそのまま戦えます。どの試練も4週間挑めるので、急がなくて大丈夫です。', '「共鳴の記録」を始めました。一緒に戦った回数・勝利・MVPなどが英霊ごとに残り、節目には120体それぞれの新しい言葉が聞けます。記録は今日から数え始めます。召喚の間には、好きな英霊を「相棒」として迎えられます（図鑑の英霊のページで選べます）。', '「EGO BURST」を自分で撃てるようになりました。EGOが3つ貯まると出るボタンを、好きな時にタップしてください。敵が⚠奥義を構えているターンに撃つと、大技を止められます。15階からのボスは、鎖が毎ターン変わったり、4つあったりします。'],
    en: ['New mode: the Abyss Trials (clear Trial Tower floor 10 to enter). Each week changes who may fight — only RARE spirits, only fire spirits and so on — and the law of the battlefield. Every spirit is raised to the average level of your best three, so even untrained ones can fight right away. Each trial stays open for four weeks, so there is no need to hurry.', 'New: Resonance Records. Battles, wins, MVPs and more are now kept for each spirit, and at milestones each of the 120 spirits has new words for you. Counting starts today. You can also welcome a favourite as your partner in the Summoning Hall (choose on a spirit’s Codex page).', 'You now fire EGO BURST yourself: when 3 EGO are filled, tap the button whenever you like. Fire it on a turn when a foe shows ⚠ its Ultimate and you stop the big move. From floor 15, some boss chains shift every turn and others have four links.'] },
  { v: '2026.12.09.59', ja: ['検証版（β）の新しい演出を、全英霊に広げました。通常攻撃は武器（剣・大剣・槍・爪・拳・弓や銃・魔法・歌・鞭・光線）ごとに動きが変わり、スキルと奥義は属性（炎・水・風・地・光・闇）ごとの爆発・水しぶき・旋風・岩・光の柱・闇の渦で決まります。ダメージの合計は今までと同じです。', '検証版（β）で、スマホのGPUを使った「光のにじみ」と、とどめの一撃の「衝撃波」を試し始めました。スマホが重いときは自動で切れます。βメニューからON/OFFを切り替えられます。', '検証版（β）の新しい演出の効果音を、無料素材（CC0）の剣・打撃・各属性の魔法の音に差し替えました。'],
    en: ['The beta’s new effects now cover every spirit: normal attacks move differently by weapon (sword, greatsword, spear, claw, fist, bow and gun, magic, song, whip, beam), and skills and Ultimates end in an attribute burst — fire, splash, whirlwind, rocks, a pillar of light or a dark vortex. Damage totals are unchanged.', 'The beta is trying GPU bloom and a shockwave on finishing blows. It switches itself off if the phone struggles; toggle it from the beta menu.', 'The beta’s new effects now use free (CC0) sword, impact and elemental spell sounds.'] },
  { v: '2026.12.09.58', ja: ['召喚の間の「連続ログイン」を「通算ログイン」に変えました。1日休んでも記録は0に戻らず、通算3日目と、7日ごとに「召喚の鍵」が届きます。これまでの連続日数は、そのまま通算日数として引き継がれます。', '検証版（β）の試練の塔31階から上で、新しいルールを試し始めました。31階からは一部の敵が「属性の盾」を持ち、印と同じ属性で攻撃すると一撃で割れます（それ以外の攻撃は半分以下になり、4回当てると消えます）。41階からは敵が先に動く「先制攻撃」で戦いが始まります。そのぶん、敵の体力は少し下げています。'],
    en: ['The Summon Hall’s login bonus now counts total days instead of days in a row. Missing a day no longer resets it: Summon Keys arrive on your 3rd day and every 7th day. Your current streak carries over as your total.', 'The beta is trying new rules from Trial Tower floor 31: some foes carry an Elemental Ward that one hit of the attribute on its badge breaks (other hits deal under half and wear it off in 4), and from floor 41 the foes strike first. Foes have a little less HP to make up for it.'] },
  { v: '2026.12.09.57', ja: ['診断結果と相性診断の共有画像に「画像を共有する」「Xでポスト」「LINEで送る」ボタンを付けました。LINEやXにゲームのURLを貼ったときにも、タイトル画像が表示されるようになりました。', '試練の塔の「戦い方」「英霊強化」「黒陽の間へ」ボタンの文字が途中で折り返していたのを直しました。また、小さい「っ」や「ー」が行の頭に来ないように、日本語の改行を整えました。', '検証版（β）で、新しい演出の仕組みを試し始めました。剣の通常攻撃・炎の魔法・レオン・アークライトの奥義の3つで、斬撃や爆発に合わせてダメージ数字が数回に分かれて表示され、当たった瞬間に一瞬止まります（ダメージの合計は今までと同じです）。'],
    en: ['The share images for your reading and for compatibility now have “Share image”, “Post on X” and “Send on LINE” buttons, and the game’s link now shows a title picture when pasted into LINE or X.', 'Fixed the tower buttons (How to fight, Forge, To the Black Sun Hall) breaking their words onto two lines, and tidied Japanese line breaks.', 'The beta is trying a new effect system on three actions — a sword’s normal attack, a fire spell and Leon Arklight’s Ultimate: the damage appears in several hits in time with the cuts and blasts, with a short freeze on impact (the total damage is unchanged).'] },
  { v: '2026.12.09.56', ja: ['検証版（β）で、奥義のカットインをスマホのGPUで描く試作を始めました。光のにじみ・背後の光の筋・衝撃の波紋・舞い上がる光の粒が加わり、英霊の髪や衣が風に揺れます（顔は動かしません）。βのメニューから、今の演出と見比べられます。'],
    en: ['The beta is trying a GPU-drawn Ultimate cut-in: glowing light, rays behind the spirit, a shockwave ripple, rising sparks, and hair and cloth that sway in the wind (the face stays still). Compare it with the current one from the beta menu.'] },
  { v: '2026.12.09.55', ja: ['裏ボス「黒陽の熾天騎士 ソル＝ネメシス」が本編に登場しました。試練の塔の編成画面の「☀ 黒陽の間へ」から、いつでも挑めます。今の英霊たちでは倒せないかもしれないほど強いので、属性・ブレイク・防御を総動員して挑んでください。初めて倒すと、新レア度「ORIGIN」の英霊として仲間になります。'],
    en: ['The hidden super boss Sol Nemesis, Seraph Knight of the Black Sun, has arrived in the main game. Challenge it any time from “☀ Black Sun Sanctum” on the Trial Tower party screen. It may be beyond today’s spirits, so bring every trick you have — elements, BREAK, guarding. Beat it once and it joins you as the first spirit of the new ORIGIN rarity.'] },
  { v: '2026.12.09.54', ja: ['検証版（β）の黒陽の間に、専用の戦闘BGM「Wrath of the Final God」をつけました。'],
    en: ['The beta’s Black Sun Sanctum now has its own battle theme, “Wrath of the Final God”.'] },
  { v: '2026.12.09.53', ja: ['検証版（β）に裏ボス「黒陽の熾天騎士 ソル＝ネメシス」を追加しました。試練の塔の編成画面の「☀ 黒陽の間へ」から、いつでも挑めます。とても強いので、属性・ブレイク・防御を総動員して挑んでください。初めて倒すと、新レア度「ORIGIN」の英霊として仲間になります。', '図鑑の英霊数やコンプリートの判定に、シークレット英霊を数えないように直しました。'],
    en: ['The beta now has a hidden super boss, Sol Nemesis, Seraph Knight of the Black Sun. Challenge it any time from “☀ Black Sun Sanctum” on the Trial Tower party screen. It is extremely strong: bring every trick you have — elements, BREAK, guarding. Beat it once and it joins you as the first spirit of the new ORIGIN rarity.', 'Secret spirits no longer count toward the Codex total or the completion check.'] },
  { v: '2026.12.08.52', ja: ['戦闘中に「演出を控えめに」をオンにしたとき、塔の天候（雨・雪など）もすぐ止まるようにしました'],
    en: ['Turning on "Calmer effects" in the middle of a battle now stops the tower weather (rain, snow …) at once'] },
  { v: '2026.12.08.51', ja: ['回復・守り・強化の技にも、精霊ごとの加護の演出（20種類）がつきました：歌は音の波、剣は交差する刃、機械は六角の盾、魔法は属性ごとの光など。オプションの「新しい攻撃演出と効果音」をオフにすると以前の演出に戻ります'],
    en: ['Heal / shield / buff skills now show a blessing in each spirit\'s own style (20 kinds: sound waves for singers, crossed blades for swords, a hex shield for machines, an elemental light for mages …). Turning off "New attack effects & sounds" in Options brings back the old ones'] },
  { v: '2026.12.08.50', ja: ['検証版（β）で、回復・守り・強化の技にも精霊ごとの加護の演出（20種類）をつけました。本編の補助の技はまだ変わりません'],
    en: ['In the test version (beta), heal / shield / buff skills now show a blessing in each spirit\'s own style (20 kinds); the main game is unchanged for now'] },
  { v: '2026.12.08.49', ja: ['ほかのアプリに切り替えたときに音が残って鳴ることがあったのを抑えました（効果音をすぐ止め、音量を下げきってから音を止めるようにしました）'],
    en: ['Switching to another app could leave a sound ringing; effects now stop at once and the volume fully fades before the sound pauses'] },
  { v: '2026.12.08.48', ja: ['敵に当てる技にも、精霊の武器の演出がつきました：構えのあと、命中した敵に武器の小さな決め技（剣の弧・居合の一閃・砲撃・火柱など）が出ます。オプションの「新しい攻撃演出と効果音」をオフにすると以前の演出に戻ります'],
    en: ['Attacking skills now show the spirit\'s own weapon: a windup, then a small finisher on each foe hit (a blade arc, an iai flash, a cannon shot, a fire pillar …). Turning off "New attack effects & sounds" in Options brings back the old ones'] },
  { v: '2026.12.08.47', ja: ['検証版（β）で、敵に当てる技にも精霊の武器の演出をつけました（構えと、命中時の小さな決め技）。本編の技はまだ変わりません'],
    en: ['In the test version (beta), attacking skills now show the spirit\'s own weapon too (its windup, and a small finisher on the foe it hits); the main game is unchanged for now'] },
  { v: '2026.12.08.46', ja: ['魔法系25体の奥義を10種類に分けました：聖十字・流星雨・火柱・狐火・花嵐・潮・夢・血の槍・冥火・竜巻。精霊の姿や属性に合わせて決まります'],
    en: ['The 25 magic users now have 10 kinds of Ultimate: holy cross, meteor rain, fire pillar, fox-fire, petal storm, tide, dream, blood spears, grave-fire and whirlwind, chosen to fit each spirit'] },
  { v: '2026.12.08.45', ja: ['検証版（β）で、魔法系25体の奥義を10種類に分けました（聖十字・流星雨・火柱・狐火・花嵐・潮・夢・血の槍・冥火・竜巻）。本編の魔法系の奥義はまだ変わりません'],
    en: ['In the test version (beta), the 25 magic users now have 10 kinds of Ultimate (holy cross, meteor rain, fire pillar, fox-fire, petal storm, tide, dream, blood spears, grave-fire, whirlwind); the main game is unchanged for now'] },
  { v: '2026.12.08.44', ja: ['奥義を作り直しました：剣・居合・弓・砲・鎖・時・翼など武器ごとに30種類の決め技を、それぞれの精霊の色で放ちます（真・奥義は空間が割れて二撃目）', '絆奥義は2人の光が絡み合って一つに、宿縁奥義は2人の光がぶつかり火花を散らしてから着弾します', '奥義の長さは今までと同じです。オプションの「新しい攻撃演出と効果音」をオフにすると以前の奥義に戻ります'],
    en: ['Ultimates remade: 30 finishers, one per weapon type (blade, iai, bow, cannon, chain, time, wings …), in each spirit\'s own colours; a TRUE Ultimate cracks space and strikes twice', 'Bond Artes twine two lights into one; Fated Artes make them clash in sparks before they land', 'Ultimates take the same time as before. Turning off "New attack effects & sounds" in Options brings back the old ones'] },
  { v: '2026.12.08.43', ja: ['検証版（β）で、奥義を武器ごとの30種類の決め技に作り直しました。絆奥義・宿縁奥義にも2人の関係に合わせた演出をつけています（本編の奥義はまだ変わりません）'],
    en: ['In the test version (beta), Ultimates now have 30 finishers, one per weapon type, and Bond / Fated Artes show the pair\'s bond or rivalry (the main game is unchanged for now)'] },
  { v: '2026.12.08.42', ja: ['指名契約を見やすく：1体ずつ大きな行で並べ、LEGEND・EPIC・RAREで絞り込めるようにしました', '診断結果の「もう一度診断する」を目立たない「診断をやり直す」に変え、押すと確認が出るようにしました（契約した英霊などは消えません）'],
    en: ['Chosen Pact is easier to use: one large row per spirit, with LEGEND / EPIC / RARE filters', 'On the result screen, "Take the reading again" is now a small link that asks first (your spirits and records stay)'] },
  { v: '2026.12.08.41', ja: ['116体すべての通常攻撃に、それぞれの武器や姿に合わせた新しい演出と効果音をつけました（剣・大剣・居合・銃・弓・魔法・爪・翼など30種類＋種族ごとの飾り）', '奥義の前に魔法陣、EGO CHAINで鎖が砕ける演出、EGO BURSTの衝撃波、塔の階ごとの天候を追加しました', '強化・限界突破・報酬・召喚にも光の演出を追加し、報酬のコインの音をやわらかい音に変えました', '新しい戦闘画面と新しい演出を標準にしました（どちらも設定で前の形に戻せます）'],
    en: ['Every one of the 116 spirits now attacks with its own effects and sounds, fitted to its weapon or body (30 kinds such as swords, greatswords, iaido, guns, bows, magic, claws and wings, plus touches by race)', 'Added a magic circle before Ultimates, chains that shatter in EGO CHAIN, the EGO BURST shockwave, and weather on each tower floor', 'Added light for leveling, limit breaks, rewards and summons, and the reward coin sound is now a soft tone', 'The new battle screen and the new effects are now the default (both can be switched back in Options)'] },
  { v: '2026.12.08.40', ja: ['戦闘で覚醒したスキルを使ったときの音から、ファンファーレのような音を外し、重い衝撃音に変えました'], en: ['Awakened skills in battle no longer play a fanfare-like sting; they now hit with a heavy, non-melodic impact'] },
  { v: '2026.12.08.39', ja: ['「新しい戦闘画面」を追加（設定、または塔の「戦闘開始」の下のボタンでON/OFF）：全画面の舞台に敵が立ち、味方は下に並ぶ新しい見た目と、大きな4つのボタン（防御・技・攻撃・奥義）で戦えます', '技と奥義はボタンを押すと一覧が開きます。ルール・報酬・クイズ・セーブは今までと同じで、いつでも元の画面に戻せます', '新しい戦闘画面では、鎖砕き・EGO BURST・ボス登場の効果音が新しい音（CC0素材）になります'],
    en: ['Added the "New battle screen" (Options, or the button under "Start Battle" in the tower): foes stand on a full-screen stage, your party lines up below, and you fight with four big buttons — Guard, Skills, Attack, Ultimate', 'Skills and Ultimates open a list when tapped. Rules, rewards, quizzes and saves are unchanged, and you can switch back any time', 'On the new screen, link breaks, EGO BURST and a boss\'s arrival use new sounds (CC0)'] },
  { v: '2026.12.06.38', ja: ['タイトル画面の右上に「設定」ボタンを追加', '「演出を控えめに」：画面の揺れと白いフラッシュを弱くできます（酔いやすい方、目が疲れやすい方に）', '「テストモード」：遊んだ記録を、この端末の中にだけ残せます。外部には一切送りません（テストに協力してくれる方向け）', '診断結果に「第二・第三の共鳴」を表示：あなたの魂と響き合う英霊をあと2体見られます', '相性診断の説明が「30の問い」になっていたのを「20の問い」に修正', '診断を調整：これまで診断ではほとんど出会えなかった英霊（レオン・アークライトなど）とも、性格が合えば出会えるようになりました。すでに受けた診断の結果と、手元の英霊はそのままです', '属性のアイコン（炎・水・風・地・光・闇）を、ゲームに合う線の絵に統一', '戦闘で「鎖砕き」などの表示が、奥義の演出の上に重ならないように', '音楽の読み込みを軽く（約25%）。ホーム画面から開いたときは、絵と音楽を端末に保存して2回目以降の読み込みを減らします'], en: ['New Options button at the top right of the title screen', '"Calmer effects": weaker screen shake and white flashes (for players who get motion-sick or tired eyes)', '"Test mode": keep a play log only on this device. Nothing is ever sent anywhere (for players helping to test)', 'The result screen now shows your Second & Third Resonance: two more Spirits your soul resonates with', 'Fixed a Japanese line in the compatibility check that still said 30 questions', 'Reading tuned: Spirits you could almost never meet before (such as Leon Arklight) can now be your match when your personality fits. Readings you already took and the Spirits you own stay exactly as they are', 'Element icons (fire, water, wind, earth, light, dark) are now line drawings that suit the game', 'In battle, call-outs such as LINK BREAK no longer cover Ultimate cut-ins', 'Lighter music loading (about 25% less). From the home screen, pictures and music are kept on the device so later launches download less'] },
  { v: '2026.12.06.37', ja: ['「10問でさくっと診断」を追加：はじめの診断を10問（約1分半）で受けられるようになりました', 'あとから残りの10問に答えると、20問すべてで読み直して診断が仕上がります（結果画面と召喚の間にボタンがあります）。英霊が変わった場合は新しい英霊も召喚され、最初の英霊もそのまま手元に残ります'], en: ['New "Quick reading": take your first reading with 10 questions (about 90 seconds)', 'Answer the other 10 later to re-read with all 20 and complete it (the button is on the result screen and in the Summoning Hall). If your spirit changes, the new one is summoned too, and you keep the first'] },
  { v: '2026.12.06.36', ja: ['引き継ぎを安心に：復元する前に「コードの中身（英霊の数・塔の階）」と「今のデータ」を見比べられるように。データは混ざらずに置き換わり、間違えたときは「直前のデータに戻す」で1回分戻せます', '診断結果の画面を短く：長い説明は「もっと読む」で開くようにしました', 'ボタンの絵文字（📖📲🔑🎧）を、ゲームに合う線のアイコンに', '小さいボタン（戦い方・英霊強化・能力・ⓘ EGO）を押しやすく', '行動の演出中にオートへ切り替えると、まれに戦闘が止まることがあったのを修正'], en: ['Safer transfers: before restoring, compare what the code holds (spirits, tower floor) with your current data. Data is replaced, never mixed, and "Undo the last restore" brings back the previous data once', 'Shorter result screen: long write-ups open with "Read more"', 'Emoji on buttons (📖📲🔑🎧) replaced with line icons that suit the game', 'Small buttons (How to play, Forge, Kit, ⓘ EGO) are easier to tap', 'Fixed a rare battle freeze when switching to Auto during an action'] },
  { v: '2026.12.06.35', ja: ['新ルール「EGO CHAIN 鎖砕き」：手動で戦うと、敵が属性の鎖で縛られます。光るマークと同じ属性の英霊で攻撃すると鎖が砕け、全部砕くとBREAK（敵は次の行動ができません）', '1ターンの中で続けて砕くとCHAIN（威力×1.3→×1.6→×2）。砕くたびにEGOが貯まり、3つでEGO BURST（SP+2・敵全体のブレイク値UP・奥義ゲージUP）', '自分の英霊をタップすると、その子を先に動かせます。★おすすめとボタンの「⛓×1.3」が目安になります', 'オートは今までどおり（鎖は使いません）。作戦を立てやすいよう、塔の戦闘は敵も味方も体力が1.6倍になりました'], en: ['New rule "EGO CHAIN": when you command by hand, foes are bound by element chains. Hit the glowing mark with a spirit of that element to shatter a link; shatter them all for a BREAK (the foe loses its next action)', 'Shatter in a row within one turn for a CHAIN (power ×1.3 → ×1.6 → ×2). Each shatter fills EGO; at 3 comes an EGO BURST (SP +2, Break up on all foes, Ultimates up)', 'Tap one of your spirits to make it act first. ★ best and the ⛓×1.3 badges on buttons are your guides', 'Auto plays as before (no chains). To leave room for tactics, both sides in tower battles now have ×1.6 HP'] },
  { v: '2026.12.06.34', ja: ['奥義のカットインで、頭の上が見切れていた英霊を修正（絵の上に余白を作りました。全員共通）', 'スキルや奥義の演出で、通信が遅いときに英霊の絵が映らないことがあったのを修正（戦闘開始時に絵を先読みし、間に合わないときは小さい絵をすぐ表示します）'], en: ['Ultimate cut-ins no longer cut off the top of some spirits\' heads (all spirits)', 'Skill and Ultimate cut-ins now always show the spirit, even on a slow connection (art is fetched when the battle starts; the small picture fills in until it arrives)'] },
  { v: '2026.12.06.33', ja: ['戦闘画面をコンパクトにして、攻撃・防御・技のボタンがスクロールなしで全部見えるように（iPhone SEでも確認）', '起動を軽く：最初に読み込むデータを約半分に（演出の画像や効果音は、必要になる少し前に読み込みます）', '保存データが一部壊れていても止まらないように修正', 'タイトル画面の「Credits」と注意書きの重なりを修正'], en: ['Compact battle screen: Attack, Guard and every skill now fit on one screen without scrolling (checked on iPhone SE)', 'Faster start: about half as much data before the first screen (effect images and sounds load shortly before they are needed)', 'A partly damaged save no longer stops the game', 'Fixed the Credits label overlapping the notice on the title screen'] },
  { v: '2026.12.06.32', ja: ['スキル・奥義・絆のカットインで、英霊の顔が見切れないように全121体を調整（iPhone SEでも確認）', 'クイズに正解したときの音を変更', '戦闘中の状態アイコン（シールド・毒・眠りなど）を、ファンタジー風のアイコンに統一。強化は金色、弱体は紫で一目でわかります', '攻撃が当たった瞬間のエフェクトを強化：斬撃の軌跡・衝撃・衝撃波に加え、属性ごとの演出（炎のゆらめき・闇の渦など）が重なります', 'タイトル画面のクレジットに、新しく使った素材の作者を追加'], en: ['Skill, Ultimate and Bond cut-ins: all 121 Spirits re-framed so faces are never cut off (checked on iPhone SE too)', 'New sound for a correct quiz answer', 'Battle status icons (shield, poison, sleep…) redrawn as one fantasy icon set; buffs in gold, debuffs in violet', 'Stronger hit effects: blade trails, impact bursts and shockwaves, plus an element touch (flickering flame, dark vortex…)', 'Credits on the title screen now list the authors of the new assets'] },
  { v: '2026.12.06.31', ja: ['【セミオート／フルオート】戦闘のオートボタンを押すたびに「セミオート → フルオート → 手動」と切り替わります',
    '・セミオート（金色）：自動で戦い、ときどきクイズが出ます。正解するとスキル強化やボスの大技を防げます',
    '・フルオート（青色）：クイズなしで最後まで自動で戦います。手軽ですが、クイズのボーナスはありません'],
    en: ['Semi-auto / Full auto: each tap of the Auto button switches Semi-auto → Full auto → manual',
    '• Semi-auto (gold): fights by itself with a quiz now and then; right answers power up skills or block boss moves',
    '• Full auto (blue): fights to the end with no quizzes; easy, but no quiz bonuses'] },
  { v: '2026.12.06.30', ja: ['ゲームを閉じて戻ったあと、音が鳴らないままになることがあったのを直しました'], en: ['Fixed sound sometimes staying silent after leaving the game and coming back'] },
  { v: '2026.12.06.29', ja: ['【オートでもクイズ】オート中もクイズが出るようになりました',
    '・味方がスキルを使うとき（だいたい5回に2回。2回続けては出ません）→ 正解：スキルの威力1.5倍＋詠唱コンボ+1＋SP+1・奥義ゲージ+10　／　不正解・時間切れ：いつもの威力で発動、詠唱コンボは0に戻る',
    '・ボスが大技を構えたとき → 正解：大技を打ち消す（ダメージなし）＋詠唱コンボ+1　／　不正解・時間切れ：大技をそのまま受ける、詠唱コンボは0に戻る',
    '・詠唱コンボが3つたまると「連携奥義」（全員で敵全体を攻撃）が使えます。オート中は自動で発動します',
    '・答えなくても大丈夫。時間切れになっても、戦闘はそのままオートで進みます',
    '奥義のカットインで、英霊の頭や足が切れていたのを直し、絵全体が見えるようにしました',
    '起動時の読み込みを軽くしました（曲を必要になったときに読み込むように）',
    'ゲームを開いた時・閉じた時に「ザッ」「ピー」という雑音が入ることがあったのを直しました'],
    en: ['Quizzes on Auto: quizzes now appear during Auto too',
    '• When your spirit uses a skill (about 2 in 5, never twice in a row) → Right: ×1.5 skill power, +1 chant combo, +1 SP, +10 ult gauge / Wrong or time-out: normal power, chant combo resets',
    '• When a boss winds up a big move → Right: the move is cancelled (no damage) and +1 chant combo / Wrong or time-out: you take the hit and the chant combo resets',
    '• Three chant combos unlock the Team Ultimate (all allies strike every foe); on Auto it fires by itself',
    '• No need to answer: on a time-out the battle simply carries on on Auto',
    'Ultimate cut-ins now show the whole illustration (no more cut-off heads or feet)',
    'Lighter start-up: music is now loaded only when it is needed',
    'Fixed a “zap” / “beep” noise when opening or closing the game'] },
  { v: '2026.12.06.28', ja: ['【英霊強化】塔で手に入る「霊晶」でレベルアップ、属性の「紋章」で限界突破（最大Lv50）。レア度が低い英霊ほど大きく伸びるので、お気に入りの英霊で戦えます', '【限界突破技】限界突破すると、その英霊だけの限界突破技を習得。2回目で「改」、3回目で「極」に進化します', '【試練の塔】50階まで拡張。50階には最初の大ボス「黒鉄の門番 グレイヴ」と門衛の影兵が待ち受けます。初めて倒すと、LEGEND以上確定召喚券・万能の紋章・称号「門を越えし者」の特別報酬', '【チュートリアル】召喚の間・塔・戦闘・強化の遊び方を案内。召喚の間からいつでも見直せます', 'これまで塔を進めていた方には、突破済みの階ぶんの強化アイテムをお届けします', '31階から先は、星の欠片が控えめ・召喚の鍵は10階ごとになります。英霊強化は長く育てていける重さにしています', '【試練の塔】階層ごとに塔の中の背景を追加', '【ホーム画面に追加】やり方の案内を召喚の間に追加。iPhone・Android・LINEなどアプリ内で開いた場合に合わせて案内します', '50階の門番戦に専用BGM「Fatal Encounter」を追加', '起動画面に「音ありでのプレイがおすすめ」の案内を追加'], en: ['Spirit Forge: level up with Soul Crystals from the tower and break level caps with elemental crests (up to Lv50). Lower rarities grow the most, so your favourites can keep up', 'Limit Artes: each limit break teaches the spirit its own Limit Arte, which evolves to II and then Zenith', 'Trial Tower: now 50 floors. On floor 50 the first great boss, Grave the Black-Iron Gatekeeper, waits with his gate sentries. The first victory brings a special reward: a LEGEND+ Summon Ticket, Prism Crests and the title “Through the First Gate”', 'Tutorials for the hall, the tower, battles and the Forge; replay them any time from the hall', 'If you had already climbed the tower, you receive Forge items for every floor you cleared', 'Past floor 30, floors pay fewer Star Shards and a Summon Key every tenth floor. The Forge is built for the long haul', 'Trial Tower: new backdrops inside the tower for each band of floors', 'Add to Home Screen: a guide in the hall, tailored to iPhone, Android or an in-app browser', 'New music for the floor-50 gatekeeper battle: “Fatal Encounter”', 'The start screen now recommends playing with sound on'] },
  { v: '2026.12.06.27', ja: ['10・20・30階のボス戦に新BGMを追加（5・15・25階はこれまでのボス曲）'], en: ['New boss music on floors 10, 20 and 30 (floors 5, 15 and 25 keep the previous boss theme)'] },
  { v: '2026.12.06.25', ja: ['デザインを一新。タイトルや各画面の背景に英霊たちのイラストを敷き、文字とボタン・枠のデザインを引き締めました', '質問で選択肢を選んだときに、ときどき「パキッ」と割れるような音が鳴っていたのを修正', 'エフェクトを見直し：紫電の技が紫の雷に、雷が緑っぽく見えていたのを白金色に、光属性の黄色いもや・大きすぎる十字や煙・黄色い星を控えめで上品な光に'], en: ['A fresh look: Spirit illustrations now sit behind the title and each screen, with sharper type, buttons and frames', 'Fixed a cracking sound that sometimes played when picking a quiz answer', 'Effects pass: violet-lightning skills now show violet lightning, thunder no longer looks greenish, and the light element’s yellow haze, oversized crosses and smoke, and cartoon stars are now subtler'] },
  { v: '2026.12.06.24', ja: ['絆奥義・宿縁奥義のカットインに、2人の掛け合いセリフを追加。全150組それぞれ、伝承の関係（幼なじみ・師弟・戦友・宿敵など）に合わせた専用の掛け合いです', '英語版で絆奥義の技名が画面からはみ出していたのを修正'], en: ['Bond Arte and Fated Arte cut-ins now show a two-line exchange between the pair. All 150 pairs have their own, written to fit their legend (childhood friends, master and pupil, comrades, sworn rivals and more)', 'Fixed long Bond Arte names running off the screen in English'] },
  { v: '2026.12.06.23', ja: ['奥義のカットインにセリフを追加。全英霊（隠し英霊を含む）に、性格と奥義の内容に合わせた専用のセリフがあります', '真奥義を持つ英霊は、真奥義用の別のセリフも'], en: ['Ultimate cut-ins now show a line of dialogue. Every Spirit (secret ones included) has its own line, written to fit its personality and its Ultimate', 'Spirits with a True Ultimate have a separate line for it'] },
  { v: '2026.12.06.22', ja: ['全150組の絆の伝承を見直し。伝承で敵同士の18組（マリアンヌとギニョールなど）は「因縁」として区別し、合体奥義は「宿縁奥義」、相棒が倒れたときは「宿敵の意地」に（効果は絆と同じ。図鑑では⚔印）', '新しく追加した絆の設定を補強：ミラージュホーンとオベリア、アエリオスとソレイユ、クロウリアとリリス、ヴァルキアとイシュメラ・ノワール、ノワールとリゼットの伝承を双方向に', 'ゼノヴァルグとノクターナ、ザ・ホロウとヴィクトルの伝承にも一文を追加し、関係がわかるように'], en: ['Reviewed the lore of all 150 bonds. The 18 pairs who are enemies in legend (such as Marianne and Guignol) are now Rival pairs: their joint move is a Fated Arte and a fallen rival triggers Rival’s Pride (same effects as a bond; marked ⚔ in the Codex)', 'Strengthened the new bonds so both sides tell the story: Miragehorn & Oberia, Aerios & Soleil, Crowlia & Lilith, Valkia with Ishmela and Noir, Noir & Lizette', 'Added a line to Xenovarg & Nocturna and The Hollow & Viktor so their tie is clear'] },
  { v: '2026.12.06.21', ja: ['新システム「絆奥義」：図鑑で絆のある英霊同士を一緒に出撃させると、2人で放つ合体奥義が1バトル1回使えます（奥義ゲージは本人100・相棒50を消費）', '「絆の誓い」：絆の相棒が倒れると、残ったほうが奮い立ちます（攻撃+15%・奥義ゲージ+30）', '絆のボーナスは絆のある2人だけに（攻撃+6%・奥義ゲージ+20）。編成が絆チームに偏りすぎないよう調整', 'これまで絆のなかった6体（ミラージュホーン・アエリオス・ヴァルキア・イシュメラ・リゼット・ノワール）にも絆を追加。全英霊に絆の相手がいます', 'バトルのボイスは廃止しました'], en: ['New: Bond Arte — Spirits who share a bond in the Codex can unleash a joint Ultimate once per battle (costs 100 ult gauge plus 50 from the partner)', 'Bond Oath: when a bonded partner falls, the other rises (+15% attack, +30 ult gauge)', 'The bond bonus now applies only to the bonded pair (+6% attack, +20 ult gauge), so bonded teams do not crowd out every other lineup', 'The six Spirits without a bond (Mirage Horn, Aerios, Valkia, Ishmela, Lizette, Noir) now have one; every Spirit has a bond partner', 'Battle voices have been removed'] },
  { v: '2026.12.06.20', ja: ['バトル・召喚の効果音を総入れ替え。電子音のメロディやチャイム、キラキラ系の音をすべて外し、剣・銃・弓・拳・魔法・爆発などRPGらしい本物の録音素材に（On-Jin・効果音ラボ）', '英霊が武器に合った音で戦うように：剣士は斬撃、銃兵は銃声、射手は弓、獣は打撃、機械は重い金属音', 'ボイスを追加：奥義・スキル・会心被弾・戦闘不能・勝利・バトル開始で英霊が声を上げます（プロ声優の掛け声素材）。竜や獣は咆哮'], en: ['All battle and summon sound effects replaced: no more synth melodies, chimes or sparkles — real recorded swords, guns, bows, fists, magic and explosions (On-Jin, 効果音ラボ)', 'Each Spirit now fights with sounds that match its weapon: blades slash, gunners fire, archers loose arrows, beasts strike, machines clang', 'Voices added: Spirits shout on Ultimates, skills, critical hits taken, KO, victory and battle start (professional voice-actor clips); dragons and beasts roar'] },
  { v: '2026.12.06.19', ja: ['バトル開始・スキル発動・奥義のカットイン音から「キラーン」「キュイーン」系のきらびやかな音を撤去。低い風切り音と重い太鼓だけの落ち着いた音に', 'ボス階の「WARNING」と覚醒時の高い上昇音も、重い太鼓の音に変更'], en: ['Removed the glittery "kiraan / kyuiin" sounds from battle-start, skill and finisher cut-ins; they now use only a low swoosh and a deep drum', 'The boss-floor WARNING and Awaken sounds now use deep drums instead of a high rising tone'] },
  { v: '2026.12.06.18', ja: ['スキル発動時の高い「キュイーン」という上昇音を取り除き、打撃音・きらめき音に差し替え', 'とどめの一撃のあとの画面ズームを廃止。そのまま「FINISH」が表示されます'], en: ['Removed the high rising "whine" when skills fire; replaced with impact and shimmer sounds', 'No more screen zoom after the finishing blow — "FINISH" appears right away'] },
  { v: '2026.12.06.17', ja: ['英霊どうしの絆を調整：リリスとクロウリア、ネフィラとセルペンティナが図鑑の「絆」でつながるように', '長い名前（ノワール・アッシュフォードなど）が単語の途中で改行されないように。区切りの「・」で折り返します', '細かな不具合の修正'], en: ['Bonds tuned: Lilith and Crowlia, and Nephira and Serpentina, are now linked as bonds in the Codex', 'Long names (such as Noir Ashford) no longer break mid-word; they wrap at the "・" between names', 'Minor fixes'] },
  { v: '2026.12.06.16', ja: ['新たな英霊「ノワール・アッシュフォード」（No.116・EPIC・機×紅）が降臨。機界の国境を守る紅鏃隊の大尉。紅鏃の連射と照準固定、奥義は鋼と炎の専用エフェクトと効果音つき'], en: ['A new Spirit arrives: Noir Ashford (No.116, EPIC, Machine × Crimson), captain of the Crimson Arrowheads guarding the Machine Realm. Her skills and finisher have their own steel and fire effects and sounds'] },
  { v: '2026.12.06.15', ja: ['新たな英霊「リリス・エクリプス」（No.109・LEGEND・闇×聖）が降臨。人に恋をして天を堕ちた六枚翼の熾天使。堕天の福音と黒羽の再誕、2つの奥義は光と闇がまじる専用エフェクトと効果音つき'], en: ['A new Spirit arrives: Lilith Eclipse (No.109, LEGEND, Shadow × Holy), the six-winged seraph who fell for love of a human. Her skills and both finishers have their own effects and sounds of mingled light and shadow'] },
  { v: '2026.12.06.14', ja: ['新たな英霊「リゼット・クリムゾン」（No.115・EPIC・風×紅糸）が降臨。天空都市生まれの元気な細剣使い。紅糸の三段突きと追い風のステップ、奥義は風と紅い糸の専用エフェクトと効果音つき'], en: ['A new Spirit arrives: Lizette Crimson (No.115, EPIC, Wind × Crimson Thread), a cheerful fencer born in a sky city. Her skills and finisher have their own wind and crimson-thread effects and sounds'] },
  { v: '2026.12.06.13', ja: ['新たな英霊「イシュメラ・ソルディア」（No.114・LEGEND・陽×砂）が降臨。南の大砂漠に栄える黄金都市の女帝。灼熱の砂嵐と女帝の眼差し、2つの奥義は太陽・黄金・砂の専用エフェクトと効果音つき'], en: ['A new Spirit arrives: Ishmela Soldia (No.114, LEGEND, Sun × Sand), empress of the golden city in the great southern desert. Her skills and both finishers have their own sun, gold and sand effects and sounds'] },
  { v: '2026.12.06.12', ja: ['新たな英霊「ヴァルキア・ブレイズハート」（No.113・EPIC・炎×鋼）が降臨。人界の国境を守る緋焔騎士団の若き総大将。業火の薙ぎと焔槍の烙印、奥義は炎と鋼の専用エフェクトと効果音つき'], en: ['A new Spirit arrives: Valkia Blazeheart (No.113, EPIC, Flame × Steel), young commander of the Scarlet Flame Knights who guard the Human Realm. Her skills and finisher have their own flame and steel effects and sounds'] },
  { v: '2026.12.06.11', ja: ['金貨のエフェクトを廃止。黄金系のスキルは金色の光の花と星のきらめきに変更'], en: ['Removed the gold-coin effect. Golden skills now burst into flowers of golden light and twinkling stars'] },
  { v: '2026.12.06.10', ja: ['新たな英霊「ネフィラ・ヴァーミリオン」（No.112・LEGEND・血×闇）が降臨。深淵の紅玉座に君臨する魔族の女帝。血の支配と魔帝の魅惑、2つの奥義は血・闇・魅了の専用エフェクトと効果音つき'], en: ['A new Spirit arrives: Nephira Vermilion (No.112, LEGEND, Blood × Shadow), the demon empress of the Abyss’s Ruby Throne. Her skills and both finishers have their own blood, shadow and charm effects and sounds'] },
  { v: '2026.12.06.9', ja: ['新たな英霊「クロウリア・ルナフェザー」（No.111・LEGEND・闇×月）が降臨。天界を追われた鴉翼の剣姫。黒羽の剣閃と鴉羽の嵐、2つの奥義は刃・闇・月の専用エフェクトと効果音つき'], en: ['A new Spirit arrives: Crowlia Lunafeather (No.111, LEGEND, Shadow × Moon), the Raven-Winged Sword Princess cast out of Celestium. Her skills and both finishers have their own blade, shadow and moon effects and sounds'] },
  { v: '2026.12.06.8', ja: ['新たな英霊「セルペンティナ・ヴェイル」（No.110・EPIC・毒×夜）が降臨。翠毒の刃と月下の処刑で敵を追い詰める暗殺女帝。スキルは毒・月・刃の専用エフェクトと効果音つき'], en: ['A new Spirit arrives: Serpentina Veil (No.110, EPIC, Venom × Night), the Emerald-Venom Queen of Assassins. Her skills have their own venom, moon and blade effects and sounds'] },
  { v: '2026.12.06.7', ja: ['エフェクト素材を16種類追加：花吹雪・音の波紋・黄金の剣・稲妻の柱・魔法陣・氷の閃光・桃色の渦・気の爆発など。花・音・月・魂・結晶・恋などのテーマが専用の演出に', '効果音を51種類追加：属性ごとの魔法音、聖なる光、重力、地割れ、ハープ、鈴、振り子時計、コイン、心音、居合など。テーマごとに「詠唱の音」「命中の音」「奥義のフィニッシュ音」をすべて専用に', '一部の効果音（炎・氷・電撃・刀など約20種）が鳴っていなかった不具合を修正', 'エフェクトが重なっても白く飛ばず、色が残るように調整'],
    en: ['16 new effect sprites: flower storms, sound ripples, golden swords, lightning pillars, mandalas, ice flashes and more, so flower, sound, moon, spirit, crystal and love themes get their own visuals', '51 new sound effects: per-element magic, holy light, gravity, quakes, harp, bells, pendulum clock, coins, heartbeat, iaido and more; every theme now has its own cast, impact and Ultimate finisher sounds', 'Fixed about 20 sound effects (flame, ice, electric, katana…) that were not playing', 'Stacked effects keep their colour instead of washing out to white'] },
  { v: '2026.12.06.6', ja: ['スキル・奥義の「技名」ごとにテーマを設定：雷の技は雷、氷の技は氷、星の技は星…と、エフェクトの色・形・効果音がすべて技の内容に合うように（約700の技を1つずつ割り当て）', '雷の技なのに炎が出る、といった食い違いをなくしました', 'スキル発動カットインの「でぇーん」というラッパ音を削除し、シャープな効果音に変更'],
    en: ['Every skill and Ultimate now has its own theme chosen from its name: thunder skills look and sound like thunder, ice like ice, stars like stars (about 700 skills assigned one by one)', 'No more mismatches such as a thunder skill throwing fire', 'Removed the brassy trumpet sting from skill cut-ins and replaced it with a sharper sound'] },
  { v: '2026.12.06.5', ja: ['スキルのエフェクトを技の種類ごとに個別化：審判は光の十字架、魅了はキスとハート、加速は時計の魔法陣、賭けはコイン、夢はお菓子、吸収は血の棘など、40種類以上それぞれ専用の演出に', 'さらに英霊ごとに、絵の色に合わせてエフェクトの色・形・角度が変わるので、同じ技でも英霊によって見た目が違います', '奥義は英霊ごとに専用の組み合わせ（魔法陣→連撃→大爆発）に。2回目の奥義はさらに豪華に', '効果音も技の種類ごとに専用の音を用意し、英霊ごとに音の高さ・重ねる音・短いメロディが変わるようにしました。奥義には英霊ごとの専用サウンドが鳴ります'],
    en: ['Skill effects are now unique per skill type: crosses of light for judgement, kisses and hearts for charm, clockwork circles for haste, coins for gambles, sweets for dreams, thorns of blood for drains and more — over 40 kinds', 'Every spirit also tints and shapes its effects in the colours of its own art, so the same skill looks different on each spirit', 'Each spirit\'s Ultimate now has its own layered sequence (rune circle → flurry → giant burst); the second Ultimate is even bigger', 'New sounds for every skill type, played in each spirit\'s own pitch with its own extra layer and a short motif; each Ultimate has its own signature sound'] },
  { v: '2026.12.06.4', ja: ['エフェクトを作り直し：属性ごとの斬撃・ヒット爆発、スキル/奥義の大技エフェクト、回復の光の十字、召喚の時計仕掛けの魔法陣など、手描きアニメーション素材を追加しました', 'タップ・決定・ページ切替・宝箱・レベルアップ風の音など、ボタンや画面の効果音をソシャゲ風に一新', '斬撃・打撃・属性魔法・回復・バフ・状態異常・覚醒・ボス警告の効果音も録音素材で作り直しました'],
    en: ['Rebuilt the visual effects: hand-drawn animated slashes and hit bursts per element, big skill/ultimate bursts, a healing cross of light and a clockwork summoning circle', 'New UI sounds for taps, confirms, page turns, rewards and level-ups', 'Re-recorded battle sounds for slashes, hits, elemental magic, healing, buffs, ailments, awakening and boss warnings'] },
  { v: '2026.12.06.3', ja: ['召喚とバトルの効果音を豪華に：本物のオーケストラや魔法の録音素材で、召喚の溜め・召喚の瞬間・レア度ごとのファンファーレ・カットイン・奥義・とどめの一撃を作り直しました', '使用した効果音の作者クレジットをタイトル画面下に追加'],
    en: ['Richer summon and battle sounds: real orchestral and magic recordings for the summon build-up and blast, rarity fanfares, cut-ins, ultimates and finishing blows', 'Sound credits added at the bottom of the title screen'] },
  { v: '2026.12.06.2', ja: ['召喚演出の音を一新：「どっどっど」という溜めの音をやめ、光が集まっていくようなきらめきと、和音が花開く召喚の瞬間に'], en: ['New summon sounds: the thumping build-up is gone — shimmering light gathers, then a chord blooms at the moment of summoning'] },
  { v: '2026.12.06', ja: ['「今日の召喚」が「今日の占い」に生まれ変わりました。性格ではなく「今日のあなた」を占う、60問以上の新しい問いから毎日3問', '占い結果で「いつものあなた」と「今日のあなた」を比べて表示。ラッキーアクションとラッキーカラーも', '占いで降りてきた「今日の守護英霊」は、その日のうち試練の塔で HP・攻撃 +20%、奥義ゲージ +30', '効果音を調整：音割れを解消し、アビリティやカットインの「サー」という音と、召喚時の声のような音をなくしました'],
    en: ['“Today’s Summon” is now “Today’s Fortune”: three questions a day about today, drawn from 60+ new ones', 'Your fortune compares “usual you” with “today’s you”, with a lucky action and colour', 'Today’s Guardian Spirit gets HP & ATK +20% and +30 ult gauge in the Tower until midnight', 'Sound fixes: no more clipping, no hiss on skills and cut-ins, and no voice-like drone when summoning'] },
  { v: '2026.12.05.2', ja: ['試練の塔の戦闘曲を新曲「Radiant Will」に変更しました'], en: ['New battle music for the Tower: "Radiant Will"'] },
  { v: '2026.12.05', ja: ['魂の診断が30問 → 20問になりました（全ての位相をバランスよく測れるよう厳選）',
      'アプリを離れて戻ったときに音楽が鳴らなくなる問題を修正',
      '診断結果は、あなたの性格に一番近い英霊が出るように調整（結果画面に「共鳴した位相」を表示）',
      '「今日の診断」は、その日の答えと日替わりの「宿星」で英霊が決まるように。最初の英霊や最近出た英霊は出にくくなりました',
      'バトルのクイズに新しい問題を104問追加（合計515問）',
      'アップデート時にこのお知らせが表示されるようになりました'],
    en: ['The Soul Reading is now 20 questions (chosen to keep all twelve phases balanced)',
      'Fixed music not coming back after leaving the app and returning',
      'Your Reading now gives the Spirit closest to your personality (the result shows your "Shared phases")',
      'The daily reading now follows that day’s answers and a daily "guiding star"; your first Spirit and recent pulls come up less',
      '104 new battle quiz questions (515 in total)',
      'You will now see this notice whenever the game is updated'] },
  { v: '2026.12.04', ja: ['診断の途中保存「続きから」／データ引き継ぎコード（タイトル右上「引き継ぎ」）',
      'バトル：とどめのスロー演出、MVP・ランク評価のリザルト、ボス覚醒、倍速ボタン',
      'タップ音・召喚の効果音を強化'],
    en: ['Resume a Reading midway / data transfer code ("Transfer" at the top right of the title)',
      'Battle: finishing slow-mo, MVP & rank results, boss awakening, ×2 speed',
      'Richer tap and summoning sounds'] }];
// compare versions part by part as numbers ('2026.12.06.10' is newer than '2026.12.06.9')
function verGT(a, b) { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; } return false; }
function newsHTML(since) {
  const J = lang === 'ja', list = NEWS.filter(n => !since || verGT(n.v, since)).slice(0, 3);
  return `<p class="kick">${J ? 'アップデートのお知らせ' : 'Update notes'}</p><p class="nw-ver">ver ${esc(GAME_VER)}</p>` +
    list.map(n => `<div class="nw-box"><b>${esc(n.v)}</b><ul>${(J ? n.ja : n.en).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('') +
    `<button class="btn-main" id="nw-ok"><span>OK</span></button>`;
}
(function newsOnStart() {
  const seen = store.get('eg_seenver', null);
  let played = false; try { played = !!(localStorage.getItem('eg_result') || localStorage.getItem('eg_owned') || localStorage.getItem('eg_qprog')); } catch (e) {}
  if (seen === GAME_VER || (seen && !verGT(GAME_VER, seen))) return;   // an older cached build after a newer one: nothing new to show
  if (!played) { store.set('eg_seenver', GAME_VER); return; }          // brand-new players have nothing to compare with
  let tries = 0; const iv = setInterval(() => {
    if (++tries > 240) { clearInterval(iv); return; }
    if (cur !== 's-title' || $('#modal').classList.contains('on')) return;
    clearInterval(iv); store.set('eg_seenver', GAME_VER);
    openModal(newsHTML(seen)); SFX.reveal && SFX.reveal(); $('#nw-ok').onclick = () => { closeModal(); SFX.tap(); };
  }, 600);
})();
// players who keep the game open (home-screen app) get a banner when a newer version is published
(function watchUpdate() {
  let shown = false;
  const check = async () => {
    if (shown || document.hidden) return;
    try { const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; const j = await r.json();
      if (j && j.v && j.v !== GAME_VER) { shown = true; const b = document.createElement('button'); b.className = 'upd-bar';
        b.textContent = lang === 'ja' ? '✦ 新しいアップデートがあります　タップで更新' : '✦ A new update is available — tap to refresh';
        b.onclick = () => { SFX.tap(); location.reload(); }; document.body.appendChild(b); } } catch (e) {}
  };
  setTimeout(check, 8000); setInterval(check, 10 * 60 * 1000); document.addEventListener('visibilitychange', check);
})();

// ---------- result screen: fold the long sections behind "Read more" ----------
// the screen was about five phone screens long; the long write-ups now open on a tap
(function foldResult() {
  if (typeof renderResult !== 'function') return;
  const FOLD = { yourSoul: 560, profile: 190, skills: 170 };   // shown height in px before "Read more"
  const _rr = renderResult;
  renderResult = function () { const r = _rr.apply(this, arguments);
    try { document.querySelectorAll('#res > section.panel').forEach(sec => { const h = sec.querySelector('h3'); if (!h) return;
      const key = Object.keys(FOLD).find(k => h.textContent.trim() === t(k)); if (!key || sec.scrollHeight <= FOLD[key] + 80) return;
      sec.classList.add('fold'); sec.style.setProperty('--fold', FOLD[key] + 'px');
      const b = document.createElement('button'); b.className = 'fold-more'; b.textContent = lang === 'ja' ? 'もっと読む ▾' : 'Read more ▾';
      b.onclick = () => { SFX.tap(); sec.classList.remove('fold'); b.remove(); }; sec.appendChild(b); }); } catch (e) {}
    return r; };
})();
