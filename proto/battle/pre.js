'use strict';
// EGO GENESIS — battle screen prototype (separate page). Runs before the game's scripts.
// 1) This page's saves never touch the real game: every eg_* key is stored as egproto2_* instead.
// 2) Small globals the battle engine expects (lang, L) and the bond list, copied from collect.js so the
//    real title/collection screens don't have to be loaded here.
(() => {
  const S = Storage.prototype, g = S.getItem, s = S.setItem, r = S.removeItem;
  const map = k => (typeof k === 'string' && k.startsWith('eg_')) ? 'egproto2_' + k.slice(3) : k;
  S.getItem = function (k) { return g.call(this, map(k)); };
  S.setItem = function (k, v) { return s.call(this, map(k), v); };
  S.removeItem = function (k) { return r.call(this, map(k)); };
})();
var lang = (() => { try { const q = new URLSearchParams(location.search).get('lang'); if (q) return q === 'en' ? 'en' : 'ja'; const v = localStorage.getItem('eg_proto_lang'); if (v) return v; } catch (e) {} return /^ja/i.test(navigator.language || 'ja') ? 'ja' : 'en'; })();
var L = o => o && typeof o === 'object' ? (o[lang] || o.ja || o.en || '') : (o || '');
