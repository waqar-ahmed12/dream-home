// Dev only, not part of the page. Needs three@0.160.1, pngjs and @napi-rs/canvas from npm in any folder on NODE_PATH:
//   npm i --prefix ../tools three@0.160.1 pngjs @napi-rs/canvas  then  NODE_PATH=../tools/node_modules node dev/preview.js fired-brick house shot.png
// Dev only: draw a builder's geometry with a tiny CPU rasteriser (no WebGL here). Flat colour per slot, sun + sky light.
// node preview.js <id> <sample|house> <out.png> [az,el ...]  (or --build name with a look JSON)
const fs = require('fs'), vm = require('vm'), path = require('path'), { PNG } = require('pngjs');
const THREE = require('three'); const REPO = require('path').dirname(__dirname);
const ctx = { THREE, Math, console, Map, Set, Array, Object, Float64Array, Float32Array, Uint32Array, JSON, Error, Number, Infinity, isNaN, document: undefined };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(REPO + '/materials.js', 'utf8').replace(/^const /gm, 'var ') + '\n;this.MATERIALS=MATERIALS;', ctx);
const textures = fs.readFileSync(REPO + '/textures.js', 'utf8'); vm.runInContext(textures.slice(0, textures.indexOf('/* ---- baking')).replace(/^const /gm, 'var '), ctx);
vm.runInContext(fs.readFileSync(REPO + '/shapes.js', 'utf8').replace(/^(let|const) /gm, 'var ').replace(/^function (\w+)/gm, 'var $1 = function $1'), ctx);
const hex = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
function colourOf(L, slot) {
  const sp = ctx.surfOf(L, slot);
  if (!sp) return { c: [1, 0, 1], missing: true };
  const R = ctx.SURF[sp.s]; if (!R) return { c: [1, 0, 1], missing: true };
  let c = (sp.c && sp.c[0]) || R.c[0]; if (sp.k?.paint && (sp.c?.[4] || R.c[4])) c = sp.c?.[4] || R.c[4];
  if (sp.s === 'glass') return { c: hex(c).map(v => v * .5), glass: true, two: true };
  if (sp.pat) c = '#5577cc';
  return { c: hex(c), two: !!sp.thin || sp.s === 'mesh' };   // the page draws these from both sides
}
function run(id, mode, out, views, Lover, sizeW = 1000, sizeH = 760) {
  const m = ctx.MATERIALS.find(q => q.id === id), L = Lover || m.look;
  ctx.DETAIL = 1; const t0 = Date.now();
  const k = ctx.Kit(7 + [...id].reduce((s, c) => s * 31 + c.charCodeAt(0) | 0, 0)), info = { r: 1, y: .5, x: 0, z: 0, ...(ctx.BUILD[L.build](k, L, mode) || {}) };
  const ms = Date.now() - t0; let tris = 0; const warn = [];
  for (const [s, g] of Object.entries(k.slots)) { tris += g.i.length / 3; if (colourOf(L, s).missing) warn.push('NO SURFACE ' + s); if (g.p.some(v => !isFinite(v))) warn.push('NaN in ' + s); }
  const W = sizeW * views.length, H = sizeH, img = new Float32Array(W * H * 3), zb = new Float32Array(W * H).fill(Infinity);
  for (let i = 0; i < W * H; i++) { const t = Math.floor(i / W) / H; img[i * 3] = .78 - .2 * t; img[i * 3 + 1] = .82 - .2 * t; img[i * 3 + 2] = .86 - .15 * t; }
  const sun = new THREE.Vector3(.45, .75, .5).normalize();
  views.forEach(([az, el], vi) => {
    const cam = new THREE.PerspectiveCamera(32, sizeW / sizeH, .01, 100), a = az * Math.PI / 180, e = el * Math.PI / 180, d = info.r / Math.sin(16 * Math.PI / 180) / Math.min(1, sizeW / sizeH * 1.02), aim = new THREE.Vector3(info.x || 0, info.y, info.z || 0);
    cam.position.set(aim.x + Math.sin(a) * Math.cos(e) * d, aim.y + Math.sin(e) * d, aim.z + Math.cos(a) * Math.cos(e) * d); cam.lookAt(aim); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const M = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), v = new THREE.Vector4(), ox = vi * sizeW;
    // ground disc and plinth guide
    const slots = Object.entries(k.slots);
    for (const [slot, g] of slots) {
      const col = colourOf(L, slot), P = g.p, n = P.length / 3, S = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], 1).applyMatrix4(M); S[i * 3] = (v.x / v.w * .5 + .5) * sizeW + ox; S[i * 3 + 1] = (1 - (v.y / v.w * .5 + .5)) * H; S[i * 3 + 2] = v.w > 0 ? v.z / v.w : -9; }
      for (let t = 0; t < g.i.length; t += 3) {
        const A = g.i[t], B = g.i[t + 1], C = g.i[t + 2]; if (S[A * 3 + 2] < -1 || S[B * 3 + 2] < -1 || S[C * 3 + 2] < -1) continue;
        const ax = S[A * 3], ay = S[A * 3 + 1], bx = S[B * 3], by = S[B * 3 + 1], cx = S[C * 3], cy = S[C * 3 + 1], area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(area) < 1e-9) continue;
        // face normal (world)
        const ux = P[B * 3] - P[A * 3], uy = P[B * 3 + 1] - P[A * 3 + 1], uz = P[B * 3 + 2] - P[A * 3 + 2], wx = P[C * 3] - P[A * 3], wy = P[C * 3 + 1] - P[A * 3 + 1], wz = P[C * 3 + 2] - P[A * 3 + 2];
        let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
        const vx = cam.position.x - P[A * 3], vy = cam.position.y - P[A * 3 + 1], vz = cam.position.z - P[A * 3 + 2]; const back = nx * vx + ny * vy + nz * vz < 0; if (back) { nx = -nx; ny = -ny; nz = -nz; }
        const lam = Math.max(0, nx * sun.x + ny * sun.y + nz * sun.z), sky = .5 + .5 * ny, cc = g.c.slice(A * 3, A * 3 + 3), sh = .32 * sky + .85 * lam;
        const [R, G, Bc] = back && !col.two ? [1, 0, 0] : col.c.map((v, i) => v * cc[i] * sh);   // red = a face that looks away: the real page does not draw it at all
        const x0 = Math.max(ox, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(ox + sizeW - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy)));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const px = x + .5, py = y + .5, w0 = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / area, w1 = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / area, w2 = 1 - w0 - w1; if (w0 < 0 || w1 < 0 || w2 < 0) continue;
          const z = w0 * S[A * 3 + 2] + w1 * S[B * 3 + 2] + w2 * S[C * 3 + 2], q = y * W + x; if (z >= zb[q]) continue;
          if (col.glass) { img[q * 3] = img[q * 3] * .55 + R * .45; img[q * 3 + 1] = img[q * 3 + 1] * .55 + G * .45; img[q * 3 + 2] = img[q * 3 + 2] * .55 + Bc * .45; continue; }
          zb[q] = z; img[q * 3] = R; img[q * 3 + 1] = G; img[q * 3 + 2] = Bc;
        }
      }
    }
  });
  // edge darkening from depth jumps so small pieces read
  const png = new PNG({ width: W, height: H });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = y * W + x; let e = 0; if (x > 0 && y > 0 && isFinite(zb[q])) { const dz = Math.abs(zb[q] - zb[q - 1]) + Math.abs(zb[q] - zb[q - W]); e = Math.min(.5, dz * 400); } for (let c = 0; c < 3; c++) png.data[q * 4 + c] = Math.max(0, Math.min(255, Math.pow(Math.max(0, img[q * 3 + c] * (1 - e)), 1 / 1.6) * 255)); png.data[q * 4 + 3] = 255; }
  fs.writeFileSync(out, PNG.sync.write(png));
  return { id, mode, ms, tris: Math.round(tris), info, warn };
}
module.exports = { run, ctx };
if (require.main === module) {
  const [id, mode, out, ...vs] = process.argv.slice(2), views = vs.length ? vs.map(s => s.split(',').map(Number)) : (mode === 'sample' ? [[26, 24], [-40, 50]] : [[26, 9], [-35, 30]]);
  console.log(JSON.stringify(run(id, mode, out, views)));
}
