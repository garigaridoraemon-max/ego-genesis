// EGO CHAIN「鎖砕き」 試作 第4版 — after the first tap, explain the rules (2 short pages) and go straight to the Trial Tower.
(() => {
  const ja = () => lang === 'ja';
  const P = [
    { ja: ['EGO CHAIN「鎖砕き」（試作 第4版）', '敵はそれぞれ <b>属性の鎖</b> で縛られています（カード下のマーク）。<br><br>① 光っているマークと<b>同じ属性の英霊</b>で攻撃すると、鎖が1つ砕けます。<br>② 鎖を全部砕くと <b>BREAK</b>：その敵は次の行動ができず、受けるダメージも増えます。<br>③ 1ターンの中で続けて砕くと <b>CHAIN</b>：威力 ×1.3 → ×1.6 → ×2。<br>④ 砕くたびに <b>EGO</b> が貯まり、3つで <b>EGO BURST</b>（SP+2・敵全体のブレイク値UP・奥義ゲージUP）。'],
      en: ['EGO CHAIN "Shatter" (prototype v4)', 'Every foe is bound by an <b>element chain</b> (the marks on its card).<br><br>① Hit it with a spirit of the <b>glowing mark\'s element</b> to shatter one link.<br>② Shatter them all for a <b>BREAK</b>: the foe loses its next action and takes more damage.<br>③ Shatter several in one turn for a <b>CHAIN</b>: power ×1.3 → ×1.6 → ×2.<br>④ Each shatter fills <b>EGO</b>; at 3 comes an <b>EGO BURST</b> (SP +2, all foes\' Break up, Ultimates up).'] },
    { ja: ['戦い方', '・<b>自分の英霊をタップ</b>すると、その子が次に動きます。<br>・<b>敵をタップ</b>すると、狙いを変えられます。<br>・ボタンの <b>⛓×1.3</b> は「この攻撃で鎖が砕ける」、<b>CHAIN終</b> は「連続が途切れる」の印です。<br>・<b>★おすすめ</b> は迷ったときの目安。従わなくてもOK。<br><br>「誰が、どの敵を、どの順番で叩くか」を考えるのがこのルールです。<br>いろいろな属性の英霊がいると鎖を砕きやすくなります。<br><br>オートでは鎖は使われません（今までどおり）。<br>※試作のため、敵も味方も体力が1.9倍です。'],
      en: ['How to play', '• <b>Tap one of your spirits</b> to make it act next.<br>• <b>Tap a foe</b> to aim at it.<br>• <b>⛓×1.3</b> on a button means it will shatter a link; <b>ends</b> means it breaks your CHAIN.<br>• <b>★ best</b> is just a hint — you don\'t have to follow it.<br><br>The question is "who hits whom, and in what order".<br>A party with varied elements breaks chains more easily.<br><br>Auto doesn\'t use chains (plays as before).<br>Prototype: both sides have ×1.9 HP.'] },
  ];
  function page(i) {
    const p = P[i][ja() ? 'ja' : 'en'];
    openModal(`<p class="gild" style="font-size:18px;font-weight:800">${p[0]}</p><p style="text-align:left;line-height:1.65;font-size:13.5px">${p[1]}</p>
      <button class="btn-main" id="chp-next"><span>${i < P.length - 1 ? (ja() ? '次へ' : 'Next') : (ja() ? '試練の塔へ' : 'To the Tower')}</span></button>`);
    document.getElementById('chp-next').onclick = () => { if (i < P.length - 1) page(i + 1); else { closeModal(); openTower(); } };
  }
  const boot = document.getElementById('s-boot');
  if (boot) boot.addEventListener('click', () => setTimeout(() => { try { closeModal(); } catch (e) {} page(0); }, 1600), { once: true });
})();
