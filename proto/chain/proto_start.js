// 魂律チェイン 試作版 — after the first tap, explain the rules (2 short pages) and go straight to the Trial Tower.
(() => {
  const ja = () => lang === 'ja';
  const P = [
    { ja: ['魂律チェイン（試作）', '手動で戦うときだけ使える新しいルールです。<br><br>① 自分の英霊をタップすると、<b>その子から先に</b>行動します。<br>② 前の英霊と「つながる」順番で動くと <b>CHAIN</b> が増えます（最大3）。<br>③ つながりそうな英霊は<b>金色に光り</b>、上に理由が出ます。'],
      en: ['Soul Chain (prototype)', 'A new rule that works only when you command by hand.<br><br>① Tap one of your spirits to make <b>it act next</b>.<br>② Acting in an order that <b>links</b> to the previous spirit raises <b>CHAIN</b> (max 3).<br>③ Spirits that would link <b>glow gold</b> and show the reason.'] },
    { ja: ['つながる条件と効果', '<b>絆</b>：絆のある相手の次<br><b>布石</b>：弱体化・強化・封印などの技の次<br><b>属性連鎖</b>：炎→風→水→土→炎、光⇄闇の順<br><b>魂の共鳴</b>：性格の強い軸が同じ相手の次<br><br>CHAIN 1/2/3 で威力 ×1.3 / ×1.6 / ×2.0、BREAKゲージも大きく削ります。<br>CHAIN 3 は <b>EGO BURST</b>（SP+1・奥義ゲージ+30）。<br><br>オートでは使えません（今までどおり）。'],
      en: ['Links and effects', '<b>Bond</b>: after a bonded partner<br><b>Setup</b>: after a debuff, buff or control skill<br><b>Element</b>: fire→wind→water→earth→fire, light⇄dark<br><b>Soul</b>: after a spirit with the same strongest trait<br><br>CHAIN 1/2/3: power ×1.3 / ×1.6 / ×2.0 and a big BREAK push.<br>CHAIN 3 = <b>EGO BURST</b> (SP +1, Ultimate +30).<br><br>Not used on Auto (Auto plays as before).'] },
  ];
  function page(i) {
    const p = P[i][ja() ? 'ja' : 'en'];
    openModal(`<p class="gild" style="font-size:19px;font-weight:800">${p[0]}</p><p style="text-align:left;line-height:1.7;font-size:14px">${p[1]}</p>
      <button class="btn-main" id="chp-next"><span>${i < P.length - 1 ? (ja() ? '次へ' : 'Next') : (ja() ? '試練の塔へ' : 'To the Tower')}</span></button>`);
    document.getElementById('chp-next').onclick = () => { if (i < P.length - 1) page(i + 1); else { closeModal(); openTower(); } };
  }
  const boot = document.getElementById('s-boot');
  if (boot) boot.addEventListener('click', () => setTimeout(() => { try { closeModal(); } catch (e) {} page(0); }, 1600), { once: true });
})();
