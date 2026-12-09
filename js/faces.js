'use strict';
// ============================================================================
//  EGO GENESIS — where each illustration's face is (x%, y% of the image), checked by eye for every spirit.
//  Cut-ins crop the art to a band or a narrow panel; frameArt() aims that crop at the face so no one's
//  face is cut off. (Cards keep their own artPos.)
// ============================================================================
const FACE = {
  '001':[47,14],'002':[50,12],'003':[52,12],'004':[57,19],'005':[52,12],'006':[63,16],'007':[37,12],'008':[46,10],'009':[40,19],'010':[36,20],
  '011':[40,16],'012':[50,8],'013':[62,9],'014':[54,9],'015':[45,16],'016':[50,15],'017':[65,13],'018':[52,17],'019':[36,11],'020':[50,35],
  '021':[75,18],'022':[41,9],'023':[58,18],'024':[67,10],'025':[52,13],'026':[47,10],'027':[50,9],'028':[54,15],'029':[78,22],'030':[53,10],
  '031':[30,14],'032':[50,20],'033':[72,9],'034':[38,14],'035':[83,20],'036':[22,12],'037':[47,14],'038':[47,27],'039':[55,30],'040':[43,11],
  '041':[58,13],'042':[60,12],'043':[30,38],'044':[46,18],'045':[49,10],'046':[43,16],'047':[77,15],'048':[57,9],'049':[52,11],'050':[47,23],
  '051':[35,23],'052':[57,15],'053':[62,11],'054':[40,23],'055':[25,18],'056':[40,26],'057':[33,18],'058':[50,18],'059':[50,10],'060':[87,13],
  '061':[47,12],'062':[47,20],'063':[52,23],'064':[65,16],'065':[78,11],'066':[37,11],'067':[50,13],'068':[36,23],'069':[48,12],'070':[22,23],
  '071':[53,28],'072':[57,15],'073':[47,13],'074':[45,11],'075':[65,14],'076':[52,16],'077':[52,10],'078':[25,15],'079':[62,12],'080':[33,15],
  '081':[42,20],'082':[70,17],'083':[33,34],'084':[53,15],'085':[37,12],'086':[52,19],'087':[50,23],'088':[46,17],'089':[57,10],'090':[65,20],
  '091':[45,38],'092':[38,18],'093':[36,12],'094':[46,8],'095':[50,16],'096':[55,13],'097':[47,15],'098':[50,25],'099':[46,17],'100':[47,12],
  '101':[46,16],'102':[55,26],'103':[47,17],'104':[42,18],'105':[35,19],'106':[32,12],'107':[47,11],'108':[58,12],'109':[27,11],'110':[48,13],
  '111':[47,10],'112':[43,7],'113':[41,10],'114':[37,11],'115':[32,17],'116':[38,13],'S01':[48,13],'S02':[38,18],'S03':[50,18],'Z01':[47,13],'Z01g':[50,11],'X01':[51,15],
};
// aim an object-fit:cover <img> (3:4 art) at the face: the face lands at (centre of the visible width, ty of the box height)
// view = [left, width] of the visible part in the img box's own coordinates (default: the whole box)
// free: if the face sits too close to the image's top edge to reach ty, slide the whole picture down
// (the band's top edge then shows a soft fade instead of a cut-off head)
function frameArt(img, id, ty = 0.42, view, free) {
  const f = FACE[id]; if (!img || !f) return; const bw = img.offsetWidth, bh = img.offsetHeight; if (!bw || !bh) return;
  const s = Math.max(bw / 3, bh / 4), W = 3 * s, H = 4 * s, fx = f[0] / 100, fy = f[1] / 100;
  const [vl, vw] = view || [0, bw], tx = vl + vw / 2, cl = v => Math.max(0, Math.min(1, v));
  const px = W - bw > 1 ? cl((fx * W - tx) / (W - bw)) : 0.5, py = H - bh > 1 ? cl((fy * H - bh * ty) / (H - bh)) : 0.5;
  img.style.objectPosition = `${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%`;
  if (free) { const top = py * (bh - H), left = px * (bw - W);
    const dy = Math.max(0, bh * ty - fy * H - top), dx = Math.max(-bw * 0.3, Math.min(bw * 0.3, tx - fx * W - left));   // how far the face still is from where we want it
    if (dy > 1 || Math.abs(dx) > 1) img.style.transform = `translate(${Math.round(dx)}px,${Math.round(dy)}px)`;
    if (dy > 1) { const fl = Math.max(8, Math.min(28, bh * ty - dy - 0.08 * H)); const m = `linear-gradient(180deg,transparent 0,#000 ${Math.round(fl)}px)`; img.style.webkitMaskImage = m; img.style.maskImage = m; } }
}
