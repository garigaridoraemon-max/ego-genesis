'use strict';
// ============================================================================
//  EGO GENESIS — "add to Home Screen" guide. A small banner in the hall (until dismissed) and a
//  button that is always there explain, for the player's own phone and browser, how to keep the game
//  on the Home Screen. Hidden once the game is already running from the Home Screen, or inside a frame.
// ============================================================================
const A2HS = (() => {
  const ua = navigator.userAgent || '';
  const standalone = () => navigator.standalone === true || (matchMedia && matchMedia('(display-mode: standalone)').matches);
  let framed = false; try { framed = window.self !== window.top; } catch (e) { framed = true; }
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  const inApp = /Line\/|Instagram|FBAN|FBAV|FB_IAB|Twitter|TikTok|musical_ly|BytedanceWebview|YJApp/i.test(ua);
  const iosChrome = ios && /CriOS/.test(ua), iosOther = ios && /FxiOS|EdgiOS|OPiOS/.test(ua);
  let prompt = null;   // Android Chrome can install with one tap
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; });
  addEventListener('appinstalled', () => { prompt = null; store.set('eg_a2hs', 1); });
  const avail = () => !standalone() && !framed;
  const J = () => lang === 'ja';
  // iOS share icon (a square with an arrow going up), drawn inline so it matches what the player sees
  const SHARE = '<svg class="a2-ico" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M7 10H5v11h14V10h-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function steps() {
    const j = J();
    if (inApp) return { h: j ? 'まずはブラウザで開いてください' : 'Open it in your browser first', s: j ? [
      '今はLINEやSNSアプリの中の画面で開いています。この画面からはホーム画面に追加できません。',
      `右上か右下のメニュー（「…」や ${SHARE}）から「<b>ブラウザで開く</b>」（iPhoneなら「<b>Safariで開く</b>」）を選んでください。`,
      'ブラウザで開いたら、もう一度この案内を見てください。' ] : [
      'You are inside an app’s built-in browser (LINE, social media…). It cannot add the game to the Home Screen.',
      `From its menu (“…” or ${SHARE}), choose “<b>Open in browser</b>” (on iPhone, “<b>Open in Safari</b>”).`,
      'Then open this guide again there.' ] };
    if (ios) return { h: j ? (iosChrome ? 'iPhone（Chrome）の場合' : 'iPhone（Safari）の場合') : (iosChrome ? 'iPhone (Chrome)' : 'iPhone (Safari)'), s: j ? [
      iosChrome ? `アドレスバーの右にある共有ボタン ${SHARE} をタップします。` : `画面の下（または上）にある共有ボタン ${SHARE} をタップします。見当たらないときは「<b>…</b>」をタップすると出てきます。`,
      '出てきたメニューを下にスクロールして「<b>ホーム画面に追加</b>」をタップします。（見つからなければ「もっと見る」の中にあります）',
      '「Webアプリとして開く」がある場合はオンのまま、右上の「<b>追加</b>」をタップします。',
      'ホーム画面にEGO GENESISのアイコンができます。次からはそこから開くと、全画面で遊べます。' ] : [
      iosChrome ? `Tap the Share button ${SHARE} at the right of the address bar.` : `Tap the Share button ${SHARE} at the bottom (or top) of the screen. If you can’t see it, tap “<b>…</b>” first.`,
      'Scroll down the menu and tap “<b>Add to Home Screen</b>” (it may be under “More”).',
      'Leave “Open as Web App” on if it is shown, then tap “<b>Add</b>” at the top right.',
      'An EGO GENESIS icon appears on your Home Screen. Open it from there to play full-screen.' ] };
    if (android) return { h: j ? 'Androidの場合' : 'Android', s: j ? [
      '右上のメニュー「<b>⋮</b>」をタップします。',
      '「<b>ホーム画面に追加</b>」または「<b>アプリをインストール</b>」をタップします。',
      '「追加」「インストール」をタップすると、ホーム画面にアイコンができます。' ] : [
      'Tap the “<b>⋮</b>” menu at the top right.',
      'Tap “<b>Add to Home screen</b>” or “<b>Install app</b>”.',
      'Confirm with “Add” / “Install”. The icon appears on your Home Screen.' ] };
    return { h: j ? 'スマホで開いたときにできます' : 'On your phone', s: j ? [
      'ホーム画面への追加は、スマホのブラウザから行います。このページをスマホのSafari（iPhone）かChrome（Android）で開き、もう一度この案内を見てください。' ] : [
      'Adding to the Home Screen is done from your phone’s browser. Open this page in Safari (iPhone) or Chrome (Android) and open this guide again.' ] };
  }
  function open() {
    SFX.tap(); const j = J(), st = steps(), iosNote = ios && !inApp;
    openModal(`<p class="kick"><i class="li li-phone"></i>${j ? 'ホーム画面に追加する方法' : 'Add to Home Screen'}</p>
      <p>${j ? 'ホーム画面に追加すると、アプリのようにアイコンから一発で開けて、画面も広く使えます。' : 'Add the game to your Home Screen to open it with one tap, like an app, with more room on screen.'}</p>
      ${prompt ? `<div class="res-actions" style="margin-top:14px"><button class="btn-main" id="a2-go"><span>${j ? 'ホーム画面に追加する' : 'Add to Home Screen'}</span></button></div>` : ''}
      <h4 class="a2-h">${st.h}</h4><ol class="a2-steps">${st.s.map(x => `<li>${x}</li>`).join('')}</ol>
      ${iosNote ? `<div class="a2-warn"><b>⚠ ${j ? '追加する前に' : 'Before you add it'}</b><br>${j ? 'iPhoneでは、ホーム画面から開いたゲームは今のブラウザとは<b>別のデータ</b>になります。続きから遊ぶには、先に「引き継ぎコード」をコピーしておき、ホーム画面から開いたあとタイトル画面右上の「引き継ぎ」に貼り付けてください。' : 'On iPhone, the Home Screen game keeps <b>separate data</b> from this browser. Copy your transfer code first, then paste it into “Transfer” (title screen, top right) after opening from the Home Screen.'}</div>
        <div class="res-actions" style="margin-top:10px"><button class="btn-ghost" id="a2-xf"><i class="li li-key"></i>${j ? '引き継ぎコードを出す' : 'Show my transfer code'}</button></div>` : ''}
      <div class="res-actions" style="margin-top:14px"><button class="btn-ghost" id="a2-x">${j ? '閉じる' : 'Close'}</button></div>`);
    const g = $('#a2-go'); if (g) g.onclick = async () => { const p = prompt; prompt = null; try { p.prompt(); await p.userChoice; } catch (e) {} closeModal(); };
    const x = $('#a2-xf'); if (x) x.onclick = () => openXfer();
    $('#a2-x').onclick = () => { closeModal(); SFX.tap(); };
  }
  // the hall: a banner until dismissed, and a button next to the tutorial replay
  const _rh = renderHall;
  renderHall = function () { _rh(); if (!avail()) return; const j = J();
    if (!store.get('eg_a2hs', 0)) { const b = document.createElement('div'); b.className = 'a2-bar';
      b.innerHTML = `<span><i class="li li-phone"></i>${j ? 'ホーム画面に追加すると、アプリのように遊べます' : 'Add to your Home Screen to play it like an app'}</span><button class="a2-how">${j ? 'やり方' : 'How'}</button><button class="a2-no" aria-label="${j ? '閉じる' : 'Close'}">×</button>`;
      const top = $('#hall .hall-top'); (top || $('#hall').firstElementChild).after(b);
      b.querySelector('.a2-how').onclick = open; b.querySelector('.a2-no').onclick = () => { store.set('eg_a2hs', 1); b.remove(); SFX.tap(); }; }
    const p = document.createElement('p'); p.className = 'tut-again'; p.innerHTML = `<button class="btn-ghost" id="h-a2"><i class="li li-phone"></i>${j ? 'ホーム画面に追加する方法' : 'How to add to Home Screen'}</button>`;
    const t = $('#h-tut'); if (t) t.parentElement.after(p); else { const n = $('#hall .res-note'); (n || $('#hall').lastElementChild).before(p); }
    $('#h-a2').onclick = open; };
  return { open, avail, steps };
})();
