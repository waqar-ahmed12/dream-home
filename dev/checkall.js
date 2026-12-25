const { ctx } = require('./preview.js');
let bad = 0, maxT = [0, ''];
for (const m of ctx.MATERIALS) for (const mode of ['sample', 'house']) for (const det of [1, .45]) {
  try { ctx.DETAIL = det; const k = ctx.Kit(7), info = ctx.BUILD[m.look.build](k, m.look, mode) || {}; let tris = 0;
    for (const [s, g] of Object.entries(k.slots)) { tris += g.i.length / 3; const sp = m.look.surf?.[s] || (s.endsWith('End') && m.look.surf?.[s.slice(0, -3) + 'End']) || ctx.COMMON[s] || (s.endsWith('End') ? ctx.COMMON.timberEnd : null); if (!sp) { bad++; console.log('NO SURFACE', m.id, mode, s); } if (g.p.some(v => !isFinite(v))) { bad++; console.log('NaN', m.id, mode, s); } if (sp?.pat && !ctx.PATTERN[sp.pat]) {} }
    if (det === 1 && tris > maxT[0]) maxT = [tris, m.id + ' ' + mode]; if (det === .45 && mode === 'house' && tris > 120000) console.log('heavy on phone', m.id, Math.round(tris));
  } catch (e) { bad++; console.log('ERROR', m.id, mode, det, e.message); }
}
console.log('problems:', bad, 'most triangles:', maxT);
