// 魂律チェイン 試作版 — runs before the game's scripts.
// 1) Keeps this prototype's save completely apart from the real game (every eg_* key is stored as egproto_*).
// 2) Gives a ready-made test save: 8 spirits (strong and weak mixed), tower at floor 14, tutorials done.
(() => {
  const S = Storage.prototype, g = S.getItem, s = S.setItem, r = S.removeItem;
  const map = k => (typeof k === 'string' && k.startsWith('eg_')) ? 'egproto_' + k.slice(3) : k;
  S.getItem = function (k) { return g.call(this, map(k)); };
  S.setItem = function (k, v) { return s.call(this, map(k), v); };
  S.removeItem = function (k) { return r.call(this, map(k)); };
  const ls = window.localStorage;
  if (!ls.getItem('eg_proto_seeded')) {
    const set = (k, v) => ls.setItem(k, JSON.stringify(v));
    set('eg_result', { sc: { pa: 70, se: 40, em: 66, lo: 44, im: 80, di: 30, fr: 72, ha: 60, am: 38, in: 58, cu: 84, de: 52 }, order: ['cu', 'im', 'fr', 'pa', 'em', 'ha', 'in', 'de', 'lo', 'se', 'am', 'di'], id: '037', pct: 90, at: 1 });
    // strong: 100 Leon, 094 Yugnoa, 017 Glaciel / middle: 037 Jin, 067 Soltis, 003 Shien / weak: 083 Mil, 015 Picoel
    set('eg_owned', ['100', '094', '017', '037', '067', '003', '083', '015']);
    set('eg_col', { keys: 0, shards: 0, gift: true, forgePaid: true, tower: 14, team: ['037', '083', '067'] });
    set('eg_tut', { hall: 1, prep: 1, battle: 1, forge: 1 });
    set('eg_seenver', '2099.01.01.1'); set('eg_proto_seeded', 1);
  }
})();
