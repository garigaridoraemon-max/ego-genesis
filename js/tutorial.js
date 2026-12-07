'use strict';
// ============================================================================
//  EGO GENESIS — tutorials: a short spotlight walk-through the first time a player reaches the hall,
//  the tower, a battle and the Forge. Each runs once (eg_tut); the hall has a button to see them again.
// ============================================================================
const TUT = (() => {
  const J = () => lang === 'ja';
  let done = store.get('eg_tut', {}), showing = false; const pending = {};
  const S = {
    hall: [
      ['.hall-top', '召喚の間へようこそ', 'ここが拠点です。集めた英霊の数と、次のごほうびまでの数がわかります。', 'Welcome to the Summoning Hall', 'This is your base. It shows how many spirits you have bound and how far the next reward is.'],
      ['.hall-daily', '毎日の診断', '1日1回、3つの質問に答えると英霊が1体召喚されます。連続で来るとボーナスもあります。', 'Daily reading', 'Once a day, answer three questions to summon a spirit. Coming back day after day earns a bonus.'],
      ['#h-key', '鍵と星の欠片', '召喚の鍵や星の欠片を使うと、さらに英霊を呼べます。欠片50個で好きな英霊を指名することもできます。', 'Keys and Star Shards', 'Summon Keys and Star Shards call more spirits. With 50 shards you can even pick the one you want.'],
      ['.tw-panel', '試練の塔', '英霊3体で「影の英霊」と戦い、上の階を目指します。強化に使うアイテムもここで手に入ります。', 'The Trial Tower', 'Fight shadow spirits with three of your spirits and climb. This is also where you win items for the Forge.'],
      ['.fg-panel', '英霊強化', '塔で手に入る霊晶でレベルを上げ、紋章で限界突破できます。レア度が低い英霊ほど大きく伸びます。', 'Spirit Forge', 'Level spirits up with Soul Crystals from the tower, and break their limits with crests. Lower rarities grow the most.'],
    ],
    prep: [
      ['.tw-floorsel', '挑む階を選ぶ', '‹ › で、突破済みの階と次の階を選べます。5階ごとにボス、50階には門番が待っています。', 'Pick a floor', 'Use ‹ › to pick any cleared floor or the next one. A boss waits every 5 floors, and a gatekeeper on floor 50.'],
      ['.tw-row.foes', '敵を見る', '敵の左上のマークが属性です。弱点の属性で攻めるとダメージ1.4倍。タップすると技も見られます。', 'Read the foes', 'The mark on each foe is its element. Hitting a weakness deals ×1.4 damage. Tap a foe to see its skills.'],
      ['.tw-pick', 'パーティを組む', '下の一覧から英霊をタップして3体まで編成します。もう一度タップで外せます。絆のある2人を組むと合体奥義も使えます。', 'Build your party', 'Tap spirits in the list to add up to three; tap again to remove. Two bonded spirits together unlock a joint Arte.'],
      ['#tw-forge', '英霊強化', '勝てないときは、ここから英霊のレベルを上げましょう。', 'The Forge', 'If a floor is too hard, raise your spirits’ levels here.'],
      ['#tw-go', '戦闘開始', '準備ができたら出発です！', 'Start', 'When you are ready, go!'],
    ],
    battle: [
      ['#tw-e', '狙う敵を選ぶ', '敵をタップすると、その敵を狙います。弱点属性の敵やHPの少ない敵を狙うのがコツです。', 'Choose a target', 'Tap a foe to target it. Go for weaknesses and foes with little HP.'],
      ['.tw-sp', 'SP（スキルポイント）', '◆の数だけスキルが使えます。通常攻撃で+1、防御で+2たまります。', 'SP', 'Skills cost the ◆ shown on them. A normal attack adds 1 SP, guarding adds 2.'],
      ['#tw-acts', '行動を選ぶ', '攻撃・防御・スキルから選びます。奥義ゲージが100%になると、その英霊だけの奥義が撃てます。', 'Choose an action', 'Pick an attack, guard or a skill. At 100% ult gauge, the spirit can unleash its own Ultimate.'],
      ['#tw-p', '味方のゲージ', '緑がHP、白い線がブレイク、下の細いゲージが奥義ゲージです。敵のブレイクゲージを削りきると大ダメージのチャンス。', 'Your party', 'Green is HP, the white line is break, and the thin bar is the ult gauge. Empty a foe’s break gauge for a big damage window.'],
      ['#tw-auto', 'オートと倍速', 'オートを押すたびに「セミオート（自動で戦い、ときどきクイズ）」→「フルオート（クイズなし）」→「手動」と切り替わります。×2で倍速にもできます。', 'Auto and speed', 'Each tap of Auto switches Semi-auto (fights by itself, with a quiz now and then) → Full auto (no quizzes) → manual. ×2 doubles the speed.'],
    ],
    forge: [
      ['.fg-inv', '持っているアイテム', '💠霊晶はレベル上げに、属性の紋章は限界突破に使います。', 'Your items', '💠 Soul Crystals raise levels; elemental crests break level caps.'],
      ['.fg-btns', 'レベルを上げる', 'Lv+1・+10・上げられるだけ、から選べます。HPと攻撃が上がります。', 'Level up', 'Choose +1, +10 or as far as you can afford. HP and attack go up.'],
      ['.fg-lb', '限界突破', 'レベルが上限に届いたら、その英霊の属性の紋章で限界突破。上限が上がり、その英霊だけの「限界突破技」を覚えます。', 'Limit Break', 'At the level cap, use crests of the spirit’s element to break it: the cap rises and the spirit learns its own Limit Arte.'],
      ['.fg-list', '英霊を選ぶ', 'ここで強化する英霊を切り替えられます。⚔は今のパーティです。', 'Pick a spirit', 'Switch spirits here. ⚔ marks your current party.'],
    ],
  };
  let ov;
  function build() {
    ov = document.createElement('div'); ov.id = 'tut'; ov.innerHTML = '<div class="tut-spot"></div><div class="tut-box"><p class="tut-n"></p><h4></h4><p class="tut-t"></p><div class="tut-b"><button class="tut-skip"></button><button class="tut-next"><span></span></button></div></div>';
    document.body.appendChild(ov);
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function run(key, force) {
    if (pending[key] || (!force && done[key]) || !S[key]) return; pending[key] = true; let mine = false;
    try {
      await wait(key === 'hall' ? 1500 : 500); let n = 0;
      // a modal on top (gift, rewards…) goes first; the Forge tutorial itself runs over the Forge modal
      while (key !== 'forge' && $('#modal').classList.contains('on') && n++ < 240) await wait(500);
      n = 0; while (showing && n++ < 600) await wait(400);   // one walk-through at a time
      const steps = S[key].filter(s => document.querySelector(s[0])); if (!steps.length) return;   // not on screen any more: try again next time
      showing = mine = true; if (!ov) build(); ov.classList.add('on');
      for (let i = 0; i < steps.length; i++) { const [sel, hj, tj, he, te] = steps[i];
        // something else popped up (a reward, a notice): step aside until it is closed
        if (key !== 'forge' && $('#modal').classList.contains('on')) { ov.classList.remove('on'); let m = 0; while ($('#modal').classList.contains('on') && m++ < 600) await wait(400); ov.classList.add('on'); }
        const el = document.querySelector(sel); if (!el) continue;
        el.scrollIntoView({ block: 'center', behavior: 'smooth' }); await wait(380);
        const r = el.getBoundingClientRect(), pad = 6, sp = ov.querySelector('.tut-spot'), bx = ov.querySelector('.tut-box');
        Object.assign(sp.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
        const below = r.top + r.height / 2 < innerHeight / 2; bx.style.top = below ? Math.min(innerHeight - 200, r.bottom + 14) + 'px' : ''; bx.style.bottom = below ? '' : Math.min(innerHeight - 200, innerHeight - r.top + 14) + 'px';
        ov.querySelector('.tut-n').textContent = `${i + 1} / ${steps.length}`; ov.querySelector('h4').textContent = J() ? hj : he; ov.querySelector('.tut-t').textContent = J() ? tj : te;
        ov.querySelector('.tut-skip').textContent = J() ? 'スキップ' : 'Skip'; ov.querySelector('.tut-next span').textContent = i === steps.length - 1 ? (J() ? 'わかった！' : 'Got it!') : (J() ? '次へ' : 'Next');
        bx.classList.remove('in'); void bx.offsetWidth; bx.classList.add('in'); SFX.tick(2 + i);
        const skip = await new Promise(res => { ov.querySelector('.tut-next').onclick = () => res(false); ov.querySelector('.tut-skip').onclick = () => res(true); });
        SFX.tap(); if (skip) break; }
      done[key] = true; store.set('eg_tut', done);
    } finally { pending[key] = false; if (mine) { showing = false; if (ov) ov.classList.remove('on'); } }
  }
  // the hall: run on arrival, and offer a replay at the bottom
  const _oh = openHall;
  openHall = function () { _oh(); run('hall'); };
  const _rh = renderHall;
  renderHall = function () { _rh();
    const b = document.createElement('p'); b.className = 'tut-again'; b.innerHTML = `<button class="btn-ghost" id="h-tut"><i class="li li-book"></i>${J() ? 'チュートリアルをもう一度見る' : 'See the tutorial again'}</button>`;
    const note = $('#hall .res-note'); (note || $('#hall').lastElementChild).before(b);
    $('#h-tut').onclick = () => { SFX.tap(); done = {}; store.set('eg_tut', done); run('hall', true); };
  };
  return { run, reset: () => { done = {}; store.set('eg_tut', done); } };
})();
