'use strict';
// Bond and rival pairs: the same rule as js/collect.js (two spirits whose stories name each other).
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LINKS = (() => {
  const pats = CHARS.map(c => ({ id: c.id,
    ja: new RegExp('(?<![ァ-ヶー・])' + reEsc(c.name.ja) + '(?![ァ-ヶー])'),
    en: new RegExp('(?<![A-Za-z])' + reEsc(c.name.en) + '(?![A-Za-z])') }));
  const set = new Set(), by = {}; CHARS.forEach(c => by[c.id] = []);
  CHARS.forEach(a => pats.forEach(p => { if (p.id === a.id) return;
    if (p.ja.test(a.story.ja) || p.en.test(a.story.en)) { const key = [a.id, p.id].sort().join('-'); if (!set.has(key)) { set.add(key); by[a.id].push(p.id); by[p.id].push(a.id); } } }));
  return { pairs: [...set].map(k => k.split('-')), by };
})();
const RIVALS = new Set(['030-031', '011-041', '041-050', '033-046', '012-033', '060-075', '006-039', '006-067', '006-069', '006-088', '006-092', '082-087', '028-087', '002-008', '043-052', '043-086', '067-074', '107-110']);
const linkKind = (a, b) => RIVALS.has([a, b].sort().join('-')) ? 'rival' : 'bond';
