'use strict';
// ============================================================================
//  EGO GENESIS — Options (title screen, the sliders button next to ♪):
//   · Calmer effects (eg_calm): weaker screen shake and white flashes, for players who get
//     motion-sick or tired eyes. Everything goes through FX.shake / FX.flash, so both are scaled here.
//   · Test mode (egtest_on / egtest_log): a play log kept ONLY on this device (screens visited,
//     battle results, how long things took, errors). Nothing is ever sent anywhere; the player copies
//     it by hand. The keys start with "egtest_", so they are never part of a transfer code (eg_* only).
//  Also: the second and third resonance on the result screen (worked out from the saved scores).
// ============================================================================
(() => {
  const J = () => lang === 'ja';

  // ---------------- calmer effects ----------------
  let calm = store.get('eg_calm', null);
  if (calm === null) calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const applyCalm = () => document.body.classList.toggle('calm', !!calm);
  applyCalm();
  if (typeof FX !== 'undefined') {
    const _sh = FX.shake, _fl = FX.flash;
    FX.shake = function (v) { if (calm) v = Math.min(3, (v == null ? 14 : v) * 0.2); return _sh.call(FX, v); };
    FX.flash = function (v, c) { if (calm) v = Math.min(0.18, (v == null ? 1 : v) * 0.3); return _fl.call(FX, v, c); };
  }

  // ---------------- test log (this device only) ----------------
  const LOGK = 'egtest_log', MAX = 800;
  let on = !!store.get('egtest_on', false), sess = 0, scrAt = 0, quizAt = 0;
  const log = e => { if (!on) return; try { const a = store.get(LOGK, []); e.s = sess; e.t = Date.now(); a.push(e); if (a.length > MAX) a.splice(0, a.length - MAX); store.set(LOGK, a); } catch (er) {} };
  const startSession = why => {
    const a = store.get(LOGK, []); sess = (a.length ? Math.max(...a.map(x => x.s || 0)) : 0) + 1;
    const ua = navigator.userAgent || '', dev = /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : 'other';
    const br = /CriOS|Chrome/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'other';
    log({ e: 'start', why, v: typeof GAME_VER !== 'undefined' ? GAME_VER : '?', dev, br, w: innerWidth, h: innerHeight, lang,
      pwa: !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches) || !!navigator.standalone, owned: typeof owned !== 'undefined' ? owned.size : 0 });
  };
  if (on) {
    startSession('open');
    addEventListener('load', () => log({ e: 'load', ms: Math.round(performance.now()) }));
  }
  addEventListener('error', ev => log({ e: 'err', m: String(ev.message || '').slice(0, 160), at: String(ev.filename || '').split('/').pop() + ':' + (ev.lineno || 0) }));
  addEventListener('unhandledrejection', ev => log({ e: 'err', m: String((ev.reason && ev.reason.message) || ev.reason || '').slice(0, 160), at: 'promise' }));
  document.addEventListener('visibilitychange', () => log({ e: document.hidden ? 'hide' : 'back' }));

  const _show = show;
  show = function (id) {
    const before = typeof cur !== 'undefined' ? cur : null, r = _show.apply(this, arguments);
    if (on && before !== id && cur === id) {
      if (id === 's-quiz') quizAt = Date.now();
      if (id === 's-analyze' && quizAt) { log({ e: 'quiz', n: (typeof Q !== 'undefined' && Q) ? Q.length : 0, sec: Math.round((Date.now() - quizAt) / 1000) }); quizAt = 0; }
      log({ e: 'scr', id, prev: before, stay: scrAt ? Math.round((Date.now() - scrAt) / 1000) : 0 }); scrAt = Date.now();
    }
    return r;
  };
  if (typeof finish === 'function') {
    const _fin = finish;
    finish = function () {
      try { const B = TW.B; if (on && B && B.over && B.over !== 'quit' && !B._logged) { B._logged = 1;
        log({ e: 'bat', f: TW.floor, win: B.over === 'win', auto: !!TW.auto, turn: B.turn || 0, bursts: B.cs ? B.cs.bursts || 0 : 0, best: B.cs ? B.cs.best || 0 : 0 }); } } catch (er) {}
      return _fin.apply(this, arguments);
    };
  }

  const SCR = { 's-boot': ['起動画面', 'Boot'], 's-title': ['タイトル', 'Title'], 's-prologue': ['プロローグ', 'Prologue'], 's-quiz': ['診断', 'Reading'], 's-analyze': ['解析', 'Analysis'],
    's-summon': ['召喚', 'Summon'], 's-result': ['結果', 'Result'], 's-dex': ['図鑑', 'Codex'], 's-hall': ['召喚の間', 'Hall'], 's-battle': ['塔・戦闘', 'Tower/Battle'], 's-compat': ['相性診断', 'Compatibility'] };
  const two = n => String(n).padStart(2, '0');
  const clock = t => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${two(d.getHours())}:${two(d.getMinutes())}`; };
  const mmss = s => `${Math.floor(s / 60)}:${two(s % 60)}`;
  function logText() {
    const a = store.get(LOGK, []), j = J(), sc = id => (SCR[id] || [id, id])[j ? 0 : 1];
    const L2 = [j ? `EGO GENESIS テスト記録（${a.length}件）` : `EGO GENESIS test log (${a.length} entries)`,
      j ? 'この記録は、あなたの端末の中にだけ保存されていたものです。' : 'This log was only ever stored on your device.'];
    let t0 = 0;
    a.forEach(x => {
      if (x.e === 'start') { t0 = x.t; L2.push('', `[${j ? 'セッション' : 'Session'} ${x.s}] ${clock(x.t)}  v${x.v}  ${x.dev}/${x.br}  ${x.w}x${x.h}  ${x.lang}${x.pwa ? (j ? '  ホーム画面から' : '  home screen') : ''}  ${j ? '英霊' : 'spirits'} ${x.owned}${x.why === 'enabled' ? (j ? '（テストモードをオン）' : ' (test mode on)') : ''}`); return; }
      const at = '  +' + mmss(Math.max(0, Math.round((x.t - (t0 || x.t)) / 1000))) + ' ';
      if (x.e === 'load') L2.push(at + (j ? `読み込み完了 ${(x.ms / 1000).toFixed(1)}秒` : `loaded in ${(x.ms / 1000).toFixed(1)}s`));
      else if (x.e === 'scr') L2.push(at + (j ? `画面: ${sc(x.id)}` : `screen: ${sc(x.id)}`) + (x.prev && x.stay ? (j ? `（${sc(x.prev)}に${x.stay}秒）` : ` (${x.stay}s on ${sc(x.prev)})`) : ''));
      else if (x.e === 'quiz') L2.push(at + (j ? `診断 ${x.n}問を${x.sec}秒で回答` : `answered ${x.n} questions in ${x.sec}s`));
      else if (x.e === 'bat') L2.push(at + (j ? `${x.f > 2000 ? `試練${x.f - 2000}` : `${x.f}階`} ${x.win ? '勝利' : '敗北'}（${x.auto ? 'オート' : '手動'}・${x.turn}ターン・BURST ${x.bursts}回・最大CHAIN ${x.best}）` : `${x.f > 2000 ? `trial ${x.f - 2000}` : `floor ${x.f}`} ${x.win ? 'won' : 'lost'} (${x.auto ? 'auto' : 'manual'}, ${x.turn} turns, ${x.bursts} BURST, best CHAIN ${x.best})`));
      else if (x.e === 'hide') L2.push(at + (j ? 'アプリを離れた' : 'left the app'));
      else if (x.e === 'back') L2.push(at + (j ? 'アプリに戻った' : 'came back'));
      else if (x.e === 'err') L2.push(at + (j ? 'エラー: ' : 'error: ') + x.m + ' @' + x.at);
    });
    return L2.join('\n');
  }
  function copy(text, done) {
    const fallback = () => { const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} ta.remove(); done(ok); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => done(true), fallback); else fallback();
  }

  // ---------------- the options window ----------------
  const sw = (id, v) => `<button class="opt-sw${v ? ' on' : ''}" id="${id}" role="switch" aria-checked="${v ? 'true' : 'false'}"><i></i><span>${v ? 'ON' : 'OFF'}</span></button>`;
  function openOptions() {
    const j = J(), n = store.get(LOGK, []).length;
    openModal(`<p class="kick">${j ? '設定' : 'Options'}</p>
      <div class="opt-row"><div><b>${j ? '演出を控えめに' : 'Calmer effects'}</b><small>${j ? '画面の揺れと白いフラッシュを弱くします。酔いやすい方、目が疲れやすい方に。' : 'Weaker screen shake and white flashes, for players who get motion-sick or tired eyes.'}</small></div>${sw('op-calm', calm)}</div>
      <div class="opt-row"><div><b>${j ? '描画の軽さ' : 'Graphics'}</b><small>${j ? '「自動」は、カクついたときだけ軽くします。カクつきが気になるときは「軽い」にしてください。' : '“Auto” lightens the visuals only when they stutter. Choose “Light” if it still feels choppy.'}</small></div><button class="opt-sw on" id="op-smooth"><span>${SMOOTH.name()}</span></button></div>
      <div class="opt-row"><div><b>${j ? '新しい戦闘画面' : 'New battle screen'}</b><small>${j ? '塔の戦闘を、全画面の舞台・大きな4つのボタン（防御・技・攻撃・奥義）の新しい見た目にします。ルール・報酬・セーブは同じです。いつでも戻せます。' : 'Shows tower battles on a full-screen stage with four big buttons (Guard, Skills, Attack, Ultimate). Rules, rewards and saves stay the same. Switch back any time.'}</small></div>${sw('op-nb', typeof NB !== 'undefined' && NB.on())}</div>
      <div class="opt-row"><div><b>${j ? '新しい攻撃演出と効果音' : 'New attack effects & sounds'}</b><small>${j ? '精霊ごとの武器に合わせた攻撃の演出と音、EGO CHAINの鎖・塔の天候・強化や報酬の光。オフにすると前の演出に戻ります。' : 'Attacks drawn and voiced to fit each spirit\'s weapon, EGO CHAIN chains, tower weather, and light for growth and rewards. Off brings back the previous effects.'}</small></div>${sw('op-fx2', typeof BHOOK === 'undefined' || BHOOK.on)}</div>
      <div class="opt-row"><div><b>${j ? 'テストモード' : 'Test mode'}</b><small>${j ? '遊んだ記録（見た画面・戦闘の勝ち負け・かかった時間・エラー）を<b>この端末の中にだけ</b>残します。外部には一切送りません。テストに協力してくれる方向けです。' : 'Keeps a play log (screens, battle results, time taken, errors) <b>only on this device</b>. Nothing is ever sent anywhere. For players helping to test the game.'}</small></div>${sw('op-test', on)}</div>
      ${on || n ? `<div class="opt-log"><p>${j ? `記録：${n}件` : `Log: ${n} entries`}</p>
        <button class="btn-ghost" id="op-copy">${j ? '記録をコピー' : 'Copy the log'}</button>
        <button class="btn-ghost" id="op-view">${j ? '記録を見る' : 'View the log'}</button>
        <button class="btn-ghost" id="op-clear">${j ? '記録を消す' : 'Delete the log'}</button>
        <p class="dim small">${j ? 'コピーした記録は、あなたが自分でメッセージなどに貼り付けて送ってください。ゲームが勝手に送ることはありません。' : 'Paste the copied log into a message yourself. The game never sends it.'}</p></div>` : ''}
      <button class="btn-main" id="mclose"><span>${esc(t('close'))}</span></button>`);
    $('#op-calm').onclick = () => { calm = !calm; store.set('eg_calm', calm); applyCalm(); SFX.tap(); openOptions(); };
    $('#op-smooth').onclick = () => { SMOOTH.next(); SFX.tap(); openOptions(); };
    if ($('#op-fx2')) $('#op-fx2').onclick = () => { if (typeof BHOOK !== 'undefined') BHOOK.set(!BHOOK.on); SFX.tap(); openOptions(); };
    if ($('#op-nb')) $('#op-nb').onclick = () => { if (typeof NB !== 'undefined') NB.set(!NB.on()); SFX.tap(); openOptions(); };
    $('#op-test').onclick = () => { on = !on; store.set('egtest_on', on); if (on) { startSession('enabled'); scrAt = Date.now(); log({ e: 'scr', id: cur, prev: null, stay: 0 }); } SFX.tap(); openOptions(); };
    const c = $('#op-copy'); if (c) c.onclick = () => { SFX.tap(); copy(logText(), ok => { c.textContent = ok ? (J() ? 'コピーしました' : 'Copied') : (J() ? 'コピーできませんでした（「記録を見る」から選択してください）' : 'Could not copy (use "View the log")'); }); };
    const v = $('#op-view'); if (v) v.onclick = () => { SFX.tap(); openModal(`<p class="kick">${J() ? 'テスト記録' : 'Test log'}</p><textarea class="opt-ta" readonly>${esc(logText())}</textarea><button class="btn-ghost" id="op-back">${J() ? '戻る' : 'Back'}</button>`); $('#op-back').onclick = () => { SFX.tap(); openOptions(); }; };
    const d = $('#op-clear'); if (d) d.onclick = () => { SFX.tap(); openModal(`<p>${J() ? 'テスト記録を消しますか？（ゲームのデータは消えません）' : 'Delete the test log? (Your game data is not touched.)'}</p><button class="btn-main" id="op-del"><span>${J() ? '消す' : 'Delete'}</span></button><button class="btn-ghost" id="op-back">${J() ? 'やめる' : 'Cancel'}</button>`);
      $('#op-del').onclick = () => { try { localStorage.removeItem(LOGK); } catch (e) {} if (on) startSession('cleared'); SFX.tap(); openOptions(); }; $('#op-back').onclick = () => { SFX.tap(); openOptions(); }; };
  }
  const bar = document.querySelector('#s-title .topbar');
  if (bar) { const b = document.createElement('button'); b.className = 'chip'; b.id = 'btn-opt'; b.setAttribute('aria-label', 'Options'); b.innerHTML = '<i class="li li-opt"></i>';
    bar.appendChild(b); b.onclick = () => { SFX.tap(); openOptions(); }; }

  // ---------------- second and third resonance ----------------
  function nextTwo() {
    if (!result || !result.sc) return [];
    const sc = result.sc;
    return CHARS.filter(ch => !ch.secret && ch.profile && ch.id !== result.id).map(ch => { let d = 0, nu = 0, nc = 0;
      AXES.forEach(a => { const u = sc[a.k] - 50, c = ch.profile[a.k] - 50; d += u * c; nu += u * u; nc += c * c; });
      const sim = d / (Math.sqrt(nu * nc) || 1); return { ch, sim, pct: Math.round(58 + 41 * (sim + 1) / 2) }; }).sort((a, b) => b.sim - a.sim).slice(0, 2);
  }
  const item = r => { const c = r.ch, own = owned.has(c.id), j = J();
    return `<div class="r2-i${own ? '' : ' lock'}" style="--rc:${typeof RAR_C !== 'undefined' ? RAR_C[c.rarity] : '#caa'}"><div class="r2-art">${c.thumb ? `<img src="${esc(c.thumb)}" alt="" loading="lazy" decoding="async"${own ? ` style="object-position:${esc(c.artPos || '50% 10%')}"` : ' class="sil"'}>` : ''}${own ? '' : `<em>?</em><i class="r2-r">${esc(c.rarity)}</i>`}</div>
      <p class="r2-n">${own ? escNm(L(c.name)) : (j ? `「${esc(L(c.title))}」` : `“${esc(L(c.title))}”`)}</p><p class="r2-p">${j ? '共鳴率' : 'Resonance'} <b>${r.pct}</b>%</p><p class="r2-s">${own ? (j ? '召喚済み' : 'Summoned') : (j ? '未召喚' : 'Not yet summoned')}</p></div>`; };
  const _rr = renderResult;
  renderResult = function () {
    const r = _rr.apply(this, arguments);
    try { const two2 = nextTwo(), reso = document.querySelector('#res .reso'); const sec = reso && reso.closest('section');
      if (two2.length && sec && !document.querySelector('#res .reso2')) sec.insertAdjacentHTML('afterend', `<section class="panel reso2"><h3>${J() ? '第二・第三の共鳴' : 'Second & Third Resonance'}</h3><p class="r2-lead">${J() ? 'あなたの魂は、この英霊たちとも響き合っています。' : 'Your soul also resonates with these Spirits.'}</p><div class="r2-list">${two2.map(item).join('')}</div></section>`); } catch (e) {}
    return r;
  };
})();
