// EGO GENESIS — share buttons under the share images (diagnosis result, compatibility).
//  · "Share image": the phone's own share sheet with the picture, a short line and the game's address (iPhone: Instagram, LINE, X, Photos…).
//  · "Post on X" / "Send on LINE": open those apps with the line and the address filled in (for browsers without a share sheet).
// Nothing about the player is sent anywhere by the game itself; the player chooses where it goes.
const SHARE = (() => {
  const HOME = 'https://garigaridoraemon-max.github.io/ego-genesis/';
  const J = () => lang === 'ja';
  const html = () => `<div class="sh-row">${navigator.share ? `<button class="btn-main sh-btn" id="sh-native"><span>${J() ? '画像を共有する' : 'Share image'}</span></button>` : ''}`
    + `<div class="sh-links"><a class="btn-ghost sh-half" id="sh-x" target="_blank" rel="noopener">${J() ? 'Xでポスト' : 'Post on X'}</a><a class="btn-ghost sh-half" id="sh-line" target="_blank" rel="noopener">${J() ? 'LINEで送る' : 'Send on LINE'}</a></div></div>`;
  function wire(cv, text) {
    const full = text + '\n' + HOME, x = $('#sh-x'), l = $('#sh-line'), nb = $('#sh-native');
    if (x) { x.href = 'https://x.com/intent/tweet?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(HOME); x.onclick = () => SFX.tap(); }
    if (l) { l.href = 'https://line.me/R/msg/text/?' + encodeURIComponent(full); l.onclick = () => SFX.tap(); }
    if (!nb) return;
    // make the picture file now, so the tap can open the share sheet at once (iPhone allows it only straight from the tap)
    let file = null; try { cv.toBlob(b => { if (b) try { file = new File([b], 'ego-genesis.png', { type: 'image/png' }); } catch (e) {} }, 'image/png'); } catch (e) {}
    nb.onclick = async () => { SFX.tap(); const d = { text: full };
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) d.files = [file]; else d.url = HOME;
      try { await navigator.share(d); } catch (e) { if (e && e.name !== 'AbortError') { try { await navigator.share({ text: full }); } catch (e2) {} } } };
  }
  const resultText = (ch, arch) => J() ? `私の魂に宿る英霊は「${ch.name.ja}」、${arch}でした。 #エゴジェネシス #性格診断` : `The spirit within my soul is ${ch.name.en} — ${arch}. #EGOGENESIS`;
  const compatText = (me, them, ty) => J() ? `「${me.name.ja}」と「${them.name.ja}」の相性は「${ty}」でした。 #エゴジェネシス #相性診断` : `${me.name.en} × ${them.name.en}: “${ty}”. #EGOGENESIS`;
  return { html, wire, resultText, compatText, HOME };
})();
