/* Builds every material in both views, laptop and phone detail, and says what is wrong. Run it after every change to a shape or a look.
   In the browser: open dev/sheet.html and type  await checkAll()     Without a browser: node dev/checkall.js (see HANDOFF.md) */
async function checkAll(ids) {
  const bad = [], say = (m, mode, t) => bad.push(`${m.id} ${mode}: ${t}`), was = DETAIL; let most = [0, ''];
  for (const m of MATERIALS) if (!ids || ids.includes(m.id)) for (const mode of ['sample', 'house']) for (DETAIL of [1, .45]) try {
    const L = m.look, full = DETAIL === 1, parts = [], k = Kit(7 + [...m.id].reduce((s, c) => s * 31 + c.charCodeAt(0) | 0, 0)), add = k.add; boxes.clear();
    k.add = (slot, ...a) => { const from = k.slots[slot]?.p.length || 0; add(slot, ...a); const p = k.slots[slot].p, b = [9, 9, 9, -9, -9, -9]; for (let i = from; i < p.length; i++) { const q = i % 3; if (p[i] < b[q]) b[q] = p[i]; if (p[i] > b[q + 3]) b[q + 3] = p[i]; } parts.push({ slot, b }); return k; };
    const info = { r: 1, y: .5, x: 0, z: 0, ...BUILD[L.build](k, L, mode) }; let tris = 0;
    for (const [s, g] of Object.entries(k.slots)) {
      const spec = surfOf(L, s), n = g.p.length / 3; tris += g.i.length / 3;
      if (!spec || !SURF[spec.s]) say(m, mode, 'no surface for ' + s); else if (spec.pat && !PATTERN[spec.pat]) say(m, mode, 'no drawing ' + spec.pat);
      if ([g.p, g.n, g.u, g.c].some(a => a.some(v => !Number.isFinite(v)))) say(m, mode, 'broken number in ' + s); if (g.i.some(i => i < 0 || i >= n)) say(m, mode, 'triangle without a point in ' + s);
      let off = 0; for (let i = 0; i < n; i++) if (Math.abs(Math.hypot(g.n[i * 3], g.n[i * 3 + 1], g.n[i * 3 + 2]) - 1) > .05) off++; if (off > n * .002) say(m, mode, `${off} of ${n} surface directions are wrong in ${s}`);
    }
    if (!tris) say(m, mode, 'nothing was built'); if (tris > (full ? 2e5 : 1e5)) say(m, mode, `${Math.round(tris / 1000)}k triangles at detail ${DETAIL}`); if (full && tris > most[0]) most = [Math.round(tris), m.id + ' ' + mode];
    if (!full) continue;
    // every part must rest on the ground or touch a part that does (their boxes, 4 mm apart at most)
    const near = (a, b) => [0, 1, 2].every(i => a[i] < b[i + 3] + .004 && b[i] < a[i + 3] + .004), todo = parts.filter(p => p.b[1] < .006), left = new Set(parts.filter(p => p.b[1] >= .006)); while (todo.length) { const p = todo.pop(); for (const q of left) if (near(p.b, q.b)) { left.delete(q); todo.push(q); } }
    if (left.size) say(m, mode, 'floating: ' + Object.entries([...left].reduce((o, p) => { o[p.slot] = (o[p.slot] || 0) + 1; return o; }, {})).map(([s, n]) => s + ' x' + n).join(', '));
    if (mode === 'sample') { const low = parts.filter(p => p.b[1] < -.012); if (low.length) say(m, mode, 'sinks into the table: ' + [...new Set(low.map(p => p.slot))]); }
    // the first view must hold the whole piece and must not leave it small. Of a ceiling, seen from below, the foot of the walls does not count
    for (const asp of [1.5, .95]) { const c = new THREE.PerspectiveCamera(32, asp, .01, 50), a = (info.az ?? 26) * Math.PI / 180, e = (info.el ?? (mode === 'sample' ? 24 : info.up ? 14 : 9)) * Math.PI / 180, d = info.r / Math.sin(16 * Math.PI / 180) / Math.min(1, asp * 1.02), v = new THREE.Vector3(); c.position.set(info.x + Math.sin(a) * Math.cos(e) * d, Math.max(mode === 'sample' ? -.8 : -.05, info.y + Math.sin(e) * d), info.z + Math.cos(a) * Math.cos(e) * d); c.lookAt(info.x, info.y, info.z); c.updateMatrixWorld();
      let out = 0, all = 0, far = 0; for (const g of Object.values(k.slots)) for (let i = 0; i < g.p.length; i += 9) { if (info.el < 0 && g.p[i + 1] < info.y - .3) continue; v.set(g.p[i], g.p[i + 1], g.p[i + 2]).project(c); const q = Math.max(Math.abs(v.x), Math.abs(v.y)); all++; if (q > 1) out++; else if (q > far) far = q; } if (out > all * (asp > 1 ? .03 : .1)) say(m, mode, `${Math.round(out / all * 100)}% is outside the picture (${asp > 1 ? 'laptop' : 'phone'})`); if (far < .5) say(m, mode, 'too small in the picture'); }
    if (typeof room !== 'undefined') for (const [side, share] of Object.entries(backwards(k, L, info))) if (share > (side === 'front' ? .0015 : .05)) say(m, mode, `${(share * 100).toFixed(1)}% of the picture shows the back of a face (${side})`);
  } catch (e) { say(m, mode, 'crashed: ' + e.message); }
  DETAIL = was; boxes.clear(); bad.push(...checkStage()); const all = [...new Set(bad)]; console.log(all.join('\n') + `\n${all.length} problems. Most triangles: ${most.join(', ')}`); return all;
}

// Comparing four and changing the view must not throw away a piece that is on the stage (once it did, and joints turned black). Browser only
function checkStage() {
  if (typeof room === 'undefined') return []; const bad = [], low = room.low, four = MATERIALS.slice(0, 4);
  for (const q of [true, false]) { room.quality(q); for (const mode of ['house', 'sample', 'house']) { room.show(four.map(m => ({ id: m.id, mode }))); const lost = room.items.filter(P => room.pieces.get(P.key) !== P); if (lost.length) bad.push(`thrown away while on the stage (${q ? 'low' : 'full'} detail): ${lost.map(P => P.key).join(', ')}`); } }
  room.quality(low); return bad;
}

// The room draws only the front of a face. Paint fronts green and backs red, look from all round, and give the share of red. Browser only
function backwards(k, L, info) {
  const R = room.renderer, W = 320, H = 240, t = new THREE.WebGLRenderTarget(W, H), sc = new THREE.Scene(), mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'void main(){ gl_FragColor=gl_FrontFacing?vec4(0.,1.,0.,1.):vec4(1.,0.,0.,1.); }' }), px = new Uint8Array(W * H * 4), res = {}, was = R.getClearColor(new THREE.Color()), wa = R.getClearAlpha();
  for (const [s, g] of Object.entries(k.slots)) { const q = surfOf(L, s) || {}; if (q.thin || q.s === 'glass' || q.s === 'mesh') continue; const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(new Float32Array(g.p), 3)); b.setIndex(g.i); sc.add(new THREE.Mesh(b, mat)); }
  for (const [side, views] of [['front', [[-55, 10], [-20, 40], [26, 9], [60, 24], [85, 10]]], ['back', [[130, 12], [180, 30], [230, 12]]]]) for (const [az, el] of views) {
    const a = az * Math.PI / 180, e = (info.el < 0 && side === 'front' ? -el : el) * Math.PI / 180, d = info.r / Math.sin(16 * Math.PI / 180), c = new THREE.PerspectiveCamera(32, W / H, d * .3, d * 3); c.position.set(info.x + Math.sin(a) * Math.cos(e) * d, info.y + Math.sin(e) * d, info.z + Math.cos(a) * Math.cos(e) * d); c.lookAt(info.x, info.y, info.z);
    R.setRenderTarget(t); R.setClearColor(0, 1); R.clear(); R.render(sc, c); R.readRenderTargetPixels(t, 0, 0, W, H, px); let red = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 128) red++; res[side] = Math.max(res[side] || 0, red / W / H);
  }
  R.setRenderTarget(null); R.setClearColor(was, wa); t.dispose(); mat.dispose(); sc.children.forEach(m => m.geometry.dispose()); return res;
}

if (typeof document === 'undefined' && typeof require === 'function') { const { ctx } = require('./preview.js'); require('vm').runInContext(require('fs').readFileSync(__filename, 'utf8') + ';this.checkAll=checkAll;', ctx); ctx.checkAll().then(b => { process.exitCode = b.length ? 1 : 0; }); }
