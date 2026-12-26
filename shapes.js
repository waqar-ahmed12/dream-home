/* Shapes. Real pieces at real size (metres): bricks are laid brick by brick, tiles tile by tile.
   A builder in BUILD gets a kit k, the material's look from materials.js, and 'sample' or 'house'.
   The kit collects geometry into slots; each slot gets one surface from look.surf (or COMMON below).
   Axes: x east, y up, z south. The front of every piece looks south. */
let DETAIL = 1;                                                    // 1 laptop, .45 phone

const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash3 = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 2147483648 - 1; };
const noise3 = (x, y, z) => {                                      // smooth random hills, -1..1
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k);
  return mix(mix(mix(hash3(i, j, k), hash3(i + 1, j, k), u), mix(hash3(i, j + 1, k), hash3(i + 1, j + 1, k), u), v), mix(mix(hash3(i, j, k + 1), hash3(i + 1, j, k + 1), u), mix(hash3(i, j + 1, k + 1), hash3(i + 1, j + 1, k + 1), u), v), w);
};
const fbm3 = (x, y, z) => noise3(x, y, z) * .6 + noise3(x * 2.1, y * 2.1, z * 2.1) * .28 + noise3(x * 4.3, y * 4.3, z * 4.3) * .14;

/* ---- single shapes: {p positions, n normals, u uv in metres, i triangles} ---- */
const boxes = new Map();
// a box with worn edges. r edge radius, wob = how uneven (m), wf bumps per metre, chip = broken arrises (m), grain = axis the texture runs along
function rbox(w, h, d, o = {}) {
  const { r = .003, wob = 0, wf = 14, chip = 0, seed = 0, grain = 'y', faces = 'xXyYzZ', len = .14 } = o, key = [w, h, d, r, wob, wf, chip, seed, grain, faces, len, DETAIL].join();
  const old = boxes.get(key); if (old) return old;
  const S = [w / 2, h / 2, d / 2], R = Math.min(r, ...S.map(s => s * .98)), Q = S.map(s => s - R), g = 'xyz'.indexOf(grain), out = { p: [], n: [], u: [], i: [] };
  const D = (x, y, z, e) => (wob ? wob * fbm3(x * wf + seed * 7.3, y * wf + seed * 3.1, z * wf + seed * 5.7) : 0) - (chip ? chip * e * Math.max(0, noise3(x * 34 + seed, y * 34, z * 34 + seed * 9) - .12) * 2.2 : 0);
  const cuts = k => { const s = S[k], q = Q[k], n = Math.max(1, Math.round(2 * q / len * (DETAIL > .7 ? 1 : .6) * (wob || chip ? 1 : .4))), a = [-s]; if (R > .0006 && DETAIL > .7) a.push(-s + R * .3); for (let i = 0; i <= n; i++) a.push(-q + 2 * q * i / n); if (R > .0006 && DETAIL > .7) a.push(s - R * .3); a.push(s); return a; };
  for (let f = 0; f < 6; f++) {
    if (!faces.includes('xXyYzZ'[f])) continue;
    const k = f >> 1, s = f & 1 ? 1 : -1, a = (k + 1) % 3, b = (k + 2) % 3, A = cuts(a), B = cuts(b), base = out.p.length / 3;
    for (const pb of B) for (const pa of A) {
      const P = [0, 0, 0]; P[k] = s * S[k]; P[a] = pa; P[b] = pb; const C = P.map((v, i) => clamp(v, -Q[i], Q[i])), n = P.map((v, i) => v - C[i]), l = Math.hypot(...n) || 1; for (let i = 0; i < 3; i++) n[i] /= l;
      const e = 1 - Math.max(Math.abs(n[0]), Math.abs(n[1]), Math.abs(n[2])), ed = Math.min(1, e * 3.4), X = C.map((v, i) => v + n[i] * R);
      if (wob || chip) { const t = .0015, d0 = D(...X, ed), G = [D(X[0] + t, X[1], X[2], ed) - d0, D(X[0], X[1] + t, X[2], ed) - d0, D(X[0], X[1], X[2] + t, ed) - d0].map(v => v / t), gn = G[0] * n[0] + G[1] * n[1] + G[2] * n[2]; for (let i = 0; i < 3; i++) X[i] += n[i] * d0; const m = n.map((v, i) => v - (G[i] - gn * v)), q = Math.hypot(...m); for (let i = 0; i < 3; i++) n[i] = m[i] / q; }
      out.p.push(...X); out.n.push(...n); const along = k === g ? b : g, across = k === g ? a : 3 - k - g; out.u.push(X[across] + f * .173, X[along] + f * .091);
    }
    const na = A.length; for (let j = 0; j < B.length - 1; j++) for (let i = 0; i < na - 1; i++) { const q = base + j * na + i; s > 0 ? out.i.push(q, q + 1, q + na, q + 1, q + na + 1, q + na) : out.i.push(q, q + na, q + 1, q + 1, q + na, q + na + 1); }
  }
  if (boxes.size > 900) boxes.clear(); boxes.set(key, out); return out;
}
// normals from the triangles; points that sit on each other share one unless hard
function normals(s, hard) {
  const N = new Float64Array(s.p.length), id = new Map(), at = i => { if (hard) return i; const k = Math.round(s.p[i * 3] * 2e4) + ',' + Math.round(s.p[i * 3 + 1] * 2e4) + ',' + Math.round(s.p[i * 3 + 2] * 2e4); let v = id.get(k); if (v === undefined) id.set(k, v = i); return v; }, m = s.p.length / 3, w = Array.from({ length: m }, (_, i) => at(i));
  for (let t = 0; t < s.i.length; t += 3) { const [a, b, c] = [s.i[t] * 3, s.i[t + 1] * 3, s.i[t + 2] * 3], P = s.p, x1 = P[b] - P[a], y1 = P[b + 1] - P[a + 1], z1 = P[b + 2] - P[a + 2], x2 = P[c] - P[a], y2 = P[c + 1] - P[a + 1], z2 = P[c + 2] - P[a + 2], n = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2]; for (const v of [a, b, c]) for (let i = 0; i < 3; i++) N[w[v / 3] * 3 + i] += n[i]; }
  s.n = []; for (let i = 0; i < m; i++) { const q = w[i] * 3, l = Math.hypot(N[q], N[q + 1], N[q + 2]) || 1; s.n.push(N[q] / l, N[q + 1] / l, N[q + 2] / l); } return s;
}
const bend = (s, f, hard) => { const p = []; for (let i = 0; i < s.p.length; i += 3) p.push(...f(s.p[i], s.p[i + 1], s.p[i + 2])); return normals({ p, u: s.u, i: s.i }, hard); };   // push every point through f
// a surface from f(a, b) -> [x, y, z], a and b 0..1. uv(a, b) in metres
function sheet(f, na, nb, uv) {
  const s = { p: [], u: [], i: [] }; for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) { s.p.push(...f(i / na, j / nb)); s.u.push(...uv(i / na, j / nb)); }
  for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const q = j * (na + 1) + i; s.i.push(q, q + 1, q + na + 1, q + 1, q + na + 2, q + na + 1); } return normals(s);
}
// a stone or tile from an outline of [x, z] points, standing on y = 0. r = rounded edge, bump = uneven top
function prism(poly, h, o = {}) {
  const { r = .004, bump = 0, bf = 20, seed = 0, side = true, base } = o, n = poly.length, s = { p: [], u: [], i: [] }; let ax = 0, az = 0; for (const q of poly) { ax += q[0] / n; az += q[1] / n; }
  let area = 0; poly.forEach((q, i) => { const t = poly[(i + 1) % n]; area += q[0] * t[1] - t[0] * q[1]; }); if (area > 0) poly = [...poly].reverse();   // so that the top looks up
  const nrm = poly.map((q, i) => { const e = poly[(i + 1) % n], a = e[0] - q[0], b = e[1] - q[1], l = Math.hypot(a, b) || 1; return [-b / l, a / l]; }), size = Math.min(...poly.map((q, i) => Math.abs((ax - q[0]) * nrm[i][0] + (az - q[1]) * nrm[i][1]))) || .001, sgn = Math.sign((ax - poly[0][0]) * nrm[0][0] + (az - poly[0][1]) * nrm[0][1]) || 1;
  const ring = (inset, y, top, f = 1) => { const b = s.p.length / 3, d = Math.min(inset, size * .9) * sgn; let L = 0; poly.forEach((q, i) => { const A = nrm[(i + n - 1) % n], B = nrm[i], m = d / Math.max(.35, 1 + A[0] * B[0] + A[1] * B[1]), x = ax + (q[0] + (A[0] + B[0]) * m - ax) * f, z = az + (q[1] + (A[1] + B[1]) * m - az) * f; s.p.push(x, y + (top && bump && y ? bump * fbm3(x * bf + seed, seed * 3.3, z * bf) : 0), z); if (top) s.u.push(x, z); else { s.u.push(L, y); const t = poly[(i + 1) % n]; L += Math.hypot(t[0] - q[0], t[1] - q[1]); } }); return b; };
  const join = (a, b) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; s.i.push(a + i, a + j, b + i, a + j, b + j, b + i); } };
  if (base) { const a = ring(0, 0, 1), b = ring(Math.min(r, .003), 0, 1), c = s.p.length / 3; join(b, a); s.p.push(ax, 0, az); s.u.push(ax, az); for (let i = 0; i < n; i++) s.i.push(b + (i + 1) % n, b + i, c); }   // the underside, for pieces that lean
  let last = ring(0, h - r, 1); const steps = DETAIL > .7 ? [[.3, .55], [.65, .88], [1, 1]] : [[1, 1]]; for (const [a, b] of steps) { const q = ring(r * a * a, h - r + r * b, 1); join(last, q); last = q; }
  for (const f of bump && size > .03 ? [.68, .35] : [.5]) { const q = ring(r, h, 1, f); join(last, q); last = q; }
  const c = s.p.length / 3; s.p.push(ax, h + (bump ? bump * fbm3(ax * bf + seed, seed * 3.3, az * bf) : 0), az); s.u.push(ax, az); for (let i = 0; i < n; i++) s.i.push(last + i, last + (i + 1) % n, c); normals(s);
  if (side) for (let i = 0, L = 0; i < n; i++) {                   // the sides: a sharp edge at every corner, smooth where the outline curves
    const q = poly[i], t = poly[(i + 1) % n], N = nrm[i], l = Math.hypot(t[0] - q[0], t[1] - q[1]), b = s.p.length / 3, up = ([x, z]) => h - r + (bump ? bump * fbm3(x * bf + seed, seed * 3.3, z * bf) : 0), at = M => { const v = N[0] * M[0] + N[1] * M[1] > .8 ? [N[0] + M[0], N[1] + M[1]] : N, e = -sgn / Math.hypot(...v); return [v[0] * e, 0, v[1] * e]; }, A = at(nrm[(i + n - 1) % n]), B = at(nrm[(i + 1) % n]);
    s.p.push(q[0], 0, q[1], t[0], 0, t[1], q[0], up(q), q[1], t[0], up(t), t[1]); s.n.push(...A, ...B, ...A, ...B); s.u.push(L, 0, L + l, 0, L, h - r, L + l, h - r); s.i.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); L += l;
  }
  return s;
}
// a round rod along a line of points. r a number or r(t); flat squashes it
function tube(pts, r, sides = 8, cap = true) {
  const s = { p: [], u: [], i: [] }, m = pts.length, V = pts.map(q => new THREE.Vector3(...q)), R = typeof r === 'function' ? r : () => r; let L = 0, up = new THREE.Vector3(.13, .97, .21), a = new THREE.Vector3(), b = new THREE.Vector3(), t = new THREE.Vector3();
  for (let j = 0; j < m; j++) { t.subVectors(V[Math.min(m - 1, j + 1)], V[Math.max(0, j - 1)]).normalize(); a.crossVectors(up, t); if (a.lengthSq() < 1e-4) a.crossVectors(up.set(1, 0, 0), t); a.normalize(); b.crossVectors(t, a); up.copy(b); if (j) L += V[j].distanceTo(V[j - 1]); const q = R(j / (m - 1));
    for (let i = 0; i <= sides; i++) { const A = i / sides * Math.PI * 2, c = Math.cos(A) * q, d = Math.sin(A) * q; s.p.push(V[j].x + a.x * c + b.x * d, V[j].y + a.y * c + b.y * d, V[j].z + a.z * c + b.z * d); s.u.push(A * R(0), L); } }
  const w = sides + 1; for (let j = 0; j < m - 1; j++) for (let i = 0; i < sides; i++) { const q = j * w + i; s.i.push(q, q + 1, q + w, q + 1, q + w + 1, q + w); }
  normals(s); if (cap) for (const [j, flip] of [[0, 1], [m - 1, 0]]) { const c = s.p.length / 3; t.subVectors(V[Math.min(m - 1, j + 1)], V[Math.max(0, j - 1)]).normalize().multiplyScalar(flip ? -1 : 1); s.p.push(V[j].x, V[j].y, V[j].z); s.n.push(t.x, t.y, t.z); s.u.push(0, 0); for (let i = 0; i <= sides; i++) { const q = (j * w + i) * 3; s.p.push(s.p[q], s.p[q + 1], s.p[q + 2]); s.n.push(t.x, t.y, t.z); s.u.push(s.p[q] - V[j].x, s.p[q + 2] - V[j].z + s.p[q + 1] - V[j].y); } for (let i = 1; i <= sides; i++) flip ? s.i.push(c, c + i + 1, c + i) : s.i.push(c, c + i, c + i + 1); }
  return s;
}
// a flat drawing (THREE.Shape, holes allowed) with thickness d along z, front face at z = d
function cutout(shape, d, bevel = .002, curve = 8) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.0002, d - 2 * bevel), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: DETAIL > .7 ? 2 : 1, curveSegments: curve }), P = g.attributes.position.array, N = g.attributes.normal.array, s = { p: [], n: [...N], u: [], i: [] };
  for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2] + bevel, a = Math.abs(N[i]), b = Math.abs(N[i + 1]), c = Math.abs(N[i + 2]); s.p.push(x, y, z); c >= a && c >= b ? s.u.push(x, y) : a > b ? s.u.push(z, y) : s.u.push(x, z); s.i.push(i / 3); } g.dispose(); return s;
}
const outline = pts => { const s = new THREE.Shape(); pts.forEach((q, i) => i ? s.lineTo(q[0], q[1]) : s.moveTo(q[0], q[1])); s.closePath(); return s; };

/* ---- the kit ---- */
function Kit(seed) {
  const slots = {}, m4 = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), P0 = new THREE.Vector3(), S0 = new THREE.Vector3(1, 1, 1), rand = rng(seed), stack = [new THREE.Matrix4()], M = new THREE.Matrix4();
  const k = {
    slots, rand, between: (a, b) => a + (b - a) * rand(), pick: a => a[rand() * a.length | 0],
    // a slightly different colour for every piece: v = lighter or darker, h = warmer or cooler. A shape can also carry a shade for every point (s)
    tint: (v = .1, h = .03) => { const a = 1 + (rand() * 2 - 1) * v, b = (rand() * 2 - 1) * h; return [a * (1 + b), a, a * (1 - b)]; },
    add(slot, s, x = 0, y = 0, z = 0, o = {}) {                    // o: rx ry rz, c colour, uv offset (default random), flat = no random offset
      const g = slots[slot] ??= { p: [], n: [], u: [], c: [], i: [] }, b = g.p.length / 3, c = o.c || [1, 1, 1], uo = o.uv ? o.uv[0] : o.flat ? 0 : rand() * 7, vo = o.uv ? o.uv[1] : o.flat ? 0 : rand() * 7;
      M.multiplyMatrices(stack[stack.length - 1], m4.compose(P0.set(x, y, z), q.setFromEuler(e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), S0)); const t = M.elements, n = s.p.length;
      for (let i = 0; i < n; i += 3) { const X = s.p[i], Y = s.p[i + 1], Z = s.p[i + 2], A = s.n[i], B = s.n[i + 1], C = s.n[i + 2]; g.p.push(t[0] * X + t[4] * Y + t[8] * Z + t[12], t[1] * X + t[5] * Y + t[9] * Z + t[13], t[2] * X + t[6] * Y + t[10] * Z + t[14]); g.n.push(t[0] * A + t[4] * B + t[8] * C, t[1] * A + t[5] * B + t[9] * C, t[2] * A + t[6] * B + t[10] * C); const v = s.s ? s.s[i / 3] : 1; g.c.push(c[0] * v, c[1] * v, c[2] * v); }
      for (let i = 0; i < s.u.length; i += 2) g.u.push(s.u[i] + uo, s.u[i + 1] + vo); for (const v of s.i) g.i.push(v + b); return k;
    },
    box: (slot, w, h, d, x, y, z, o = {}) => k.add(slot, rbox(w, h, d, o), x, y, z, o),
    // a timber: sides in one slot, the two cut ends in slot + 'End'
    beam(slot, w, h, d, x, y, z, o = {}) { const g = o.grain || (w >= h && w >= d ? 'x' : h >= d ? 'y' : 'z'), a = { r: .003, grain: g, ...o }, ends = g + g.toUpperCase(), c = o.c || k.tint(.09, .03); k.add(slot, rbox(w, h, d, { ...a, faces: 'xXyYzZ'.replace(ends, '') }), x, y, z, { ...o, c }); return k.add(slot + 'End', rbox(w, h, d, { ...a, faces: ends }), x, y, z, { ...o, c, uv: [.15 + rand() * .05, .15 + rand() * .05] }); },
    within(o, f) { const p = stack[stack.length - 1]; stack.push(new THREE.Matrix4().multiplyMatrices(p, new THREE.Matrix4().compose(new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), new THREE.Vector3(1, 1, 1)))); f(); stack.pop(); return k; },   // build inside a moved and turned frame
  };
  return k;
}

/* ---- parts used by several materials ---- */
// A concrete block with its cores open, standing on y = 0. n cores, wall = shell thickness (mm)
function hollow(l, h, d, { n, wall }) { const w = wall / 1000, c = (l - (n + 1) * w * .9) / n, s = outline([[-l / 2, -d / 2], [l / 2, -d / 2], [l / 2, d / 2], [-l / 2, d / 2]]), e = .014; for (let i = 0; i < n; i++) { const a = -l / 2 + w * .9 + i * (c + w * .9), b = a + c, y = d / 2 - w; s.holes.push(new THREE.Path([[a + e, -y], [b - e, -y], [b, -y + e], [b, y - e], [b - e, y], [a + e, y], [a, y - e], [a, -y + e]].reverse().map(q => new THREE.Vector2(...q)))); } const g = cutout(s, h, .0022), f = a => { for (let i = 0; i < a.length; i += 3) { const v = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = -v; } }; f(g.p); f(g.n); return g; }
// A round timber through a line of points, its two cut ends in slot + 'End'
function pole(k, slot, pts, r, o = {}) { const c = o.c || k.tint(.12, .04), R = typeof r === 'function' ? r : () => r; k.add(slot, tube(pts, r, o.sides || (DETAIL > .7 ? 14 : 8), false), 0, 0, 0, { c }); for (const [a, b, q] of [[0, 1, R(0)], [pts.length - 1, pts.length - 2, R(1)]]) { const n = new THREE.Vector3(...pts[a]).sub(new THREE.Vector3(...pts[b])).normalize(), s = { p: [0, 0, 0], n: [0, 0, 1], u: [.2, -.01], i: [] }; for (let i = 0; i < 16; i++) { const A = i / 16 * Math.PI * 2, x = Math.cos(A) * q, y = Math.sin(A) * q; s.p.push(x, y, 0); s.n.push(0, 0, 1); s.u.push(.2 + x, y - .01); s.i.push(0, i + 1, (i + 1) % 16 + 1); } k.add(slot + 'End', s, ...pts[a], { rx: -Math.asin(n.y), ry: Math.atan2(n.x, n.z), c, flat: 1 }); } return k; }

// Bricks laid course by course round a corner. The corner is at x = 0, z = 0: the long side runs west, the short side north.
// o: L W H brick, j joint, bond, len, ret, h, rake (joint depth), end = how far the broken end steps back (0..1), unit = box options
function brickwork(k, o) {
  const { L, W, H, j, bond = 'english', len, ret = .55, h, rake = .004, end = .5, unit = {}, v = .12, hue = .05, slot = 'unit', joint = 'joint', y0 = 0, T = L, tilt = .004, dirt = 0 } = o, n = Math.round((h + j) / (H + j)), q = (L - 3 * j) / 4;
  const limit = (main, c) => (main ? len * (1 - end * smooth(.12, 1, c / n)) : ret * (1 - end * .7 * smooth(.2, 1, c / n))) + (c % 2 ? L * .3 : 0);
  let end1 = 0; const lay = (main, c, s, l, dep, d) => {                         // s along the wall, l long, dep = distance in from the face, d deep
    const lim = limit(main, c), y = y0 + c * (H + j); if (s + l > lim) return;
    const X = main ? -(s + l / 2) : -(dep + d / 2), Z = main ? -(dep + d / 2) : -(s + l / 2), sw = main ? l : d, sd = main ? d : l, t = k.tint(v, hue), g = 1 - dirt * smooth(.5, 0, y) * k.rand();
    // only the faces that can be seen: outside, inside, the corner, and everything near the broken end
    const last = s + l + L + j > lim || c === n - 1, over = s + l + L > limit(main, c + 1) || c === n - 1, faces = (dep < .001 ? main ? 'Z' : 'X' : '') + (dep + d > T - .001 || last ? main ? 'z' : 'x' : '') + (s < .001 || (main && s < T + .03) ? main ? 'X' : 'Z' : '') + (last ? main ? 'x' : 'z' : '') + (over ? 'Y' : '');
    if (faces && o.hollow && over) { k.add(slot, hollow(l, H, d, o.hollow), X, y, Z, { ry: main ? 0 : Math.PI / 2, rx: 0, c: t.map(x => x * g) }); o.onTop?.(X, y + H, Z, main, c); }
    else if (faces) k.add(slot, rbox(sw, H, sd, { seed: k.rand() * 9 | 0, ...unit, faces }), X, y + H / 2, Z, { rx: (k.rand() - .5) * tilt, ry: (k.rand() - .5) * tilt, rz: (k.rand() - .5) * tilt, c: t.map(x => x * g) });
    if (o.hollow) for (const q of [last ? 0 : s + l + j / 2, s > .01 && s < T + .03 ? s - j / 2 : 0]) if (q) k.box(joint, main ? j + .002 : d - 2 * rake, H, main ? d - 2 * rake : j + .002, main ? -q : X, y + H / 2, main ? Z : -q, { r: .0004 });
    end1 = Math.max(end1, s + l);
  };
  // the mortar: one long bed for every course, set back from the face, that the bricks stand out of
  const bed = (main, c) => { if (!joint || !end1) return; if (o.hollow) { const a = main ? rake : W, l = end1 - a, sh = o.hollow.wall / 1000; if (c) for (const q of [rake + sh / 2, T - rake - sh / 2]) k.box(joint, main ? l : sh, j + .002, main ? sh : l, main ? -(a + l / 2) : -q, y0 + c * (H + j) - j / 2, main ? -q : -(a + l / 2), { r: .0004 }); end1 = 0; return; } const a = main ? rake : T / 2, D = T - 2 * rake, l = end1 - a - .012, h1 = H + j + .002, f = { r: .0006, wob: .0009, wf: 26, len: .10, seed: c % 5, faces: main ? 'xXYyzZ' : 'xXYyz' }; k.add(joint, main ? rbox(l, h1, D, f) : rbox(D, h1, l, f), main ? -(a + l / 2) : -T / 2, y0 + c * (H + j) - j - .0045 + h1 / 2, main ? -T / 2 : -(a + l / 2), { c: k.tint(.05, .02) }); end1 = 0; };
  const row = (main, c) => {
    const lead = main === (c % 2 === 0), lim = main ? len : ret; let s = 0;
    if (bond === 'stretcher') { for (s = lead ? 0 : W + j; s < lim; s += L + j) lay(main, c, s, L, 0, W); return; }
    if (bond === 'loose') { for (s = 0; s < lim;) { const l = s < .01 ? (lead ? L : W) : k.rand() < .62 ? L : W, w = l === L ? W : L; lay(main, c, s, l, 0, w); if (w + j + .04 < T && s > 0) lay(main, c, s, l, w + j, T - w - j); s += l + j * (.8 + .5 * k.rand()); } return; }   // old walls: long and short as they came to hand
    if (lead && bond === 'english') { for (s = 0; s < lim; s += L + j) { lay(main, c, s, L, 0, W); if (s > 0 || ret <= 0) lay(main, c, s, L, W + j, L - W - j); } return; }
    if (!lead) { if (ret <= 0) lay(main, c, 0, W, 0, L); lay(main, c, W + j, q, 0, L); s = W + q + 2 * j; }                                  // ret 0: no corner, the wall ends here
    if (bond === 'english') for (; s < lim; s += W + j) lay(main, c, s, W, 0, L);
    else for (let i = lead ? 0 : 1; s < lim; i++) { if (i % 2 === 0 || (!lead && i % 2 === 0)) { lay(main, c, s, L, 0, W); if (s > 0) lay(main, c, s, L, W + j, L - W - j); s += L + j; } else { lay(main, c, s, W, 0, L); s += W + j; } }   // flemish: long, short, long, short
  };
  for (let c = 0; c < n; c++) for (const main of [true, false]) { row(main, c); bed(main, c); }
}
// A coat of plaster round the same corner. top(a) = height of its torn edge; a < 0 on the long side, a > 0 on the short side
function coat(k, slot, o) {
  const { t, len, ret = .55, top, base = 0, off = 0, wave = .002, wf = 3, step = DETAIL > .7 ? .012 : .025, rows = DETAIL > .7 ? 34 : 14, c } = o, seed = k.rand() * 50, R = Math.min(o.R || .03, (t + off) * (t + off < .006 ? 1.3 : 2.2)), arc = R * Math.PI / 2;
  // grid lines on both ends and the middle of the rounded corner: a coarse grid would cut the corner off and show the bricks
  const n1 = Math.ceil(len / step), n2 = 2 * Math.ceil(arc / step / 2), n3 = Math.ceil(ret / step), na = n1 + n2 + n3, along = u => { const i = u * na; return i <= n1 ? len * (i / n1 - 1) : i <= n1 + n2 ? arc * (i - n1) / n2 : arc + ret * (i - n1 - n2) / n3; };
  const pt = (a, d) => { if (a <= 0) return [a - R, d + R - R, 0, 1]; if (a < arc) { const A = a / arc * Math.PI / 2, q = R + d + .002 * Math.sin(2 * A); return [-R + Math.sin(A) * q, -R + Math.cos(A) * q, Math.sin(A), Math.cos(A)]; } return [d, -R - (a - arc), 1, 0]; };
  const f = (u, v) => { const a = along(u), T = Math.max(0, top(a > arc ? a - arc + R : a > 0 ? 0 : a - R)), body = Math.min(1, v / .94), y = T * body, th = off + (v > .94 ? t * (1 - (v - .94) / .06 * 1.02) : t + wave * fbm3(a * wf + seed, y * wf, 3)); const q = pt(a, th); return [q[0], base + y + (v > .94 ? (noise3(a * 60, seed, v * 9)) * .002 : 0), q[1]]; };
  k.add(slot, sheet(f, na, rows, (u, v) => [along(u), top(along(u)) * Math.min(1, v / .94) + Math.max(0, v - .94) * .2]), 0, 0, 0, { c });
}
const torn = (hi, lo, at, soft, seed, rough = .05) => a => { const x = a < 0 ? -a : a * .8, t = mix(hi, lo, smooth(at, at + soft, x)); return Math.max(0, t + rough * fbm3(a * 6 + seed, seed, 0) + rough * .45 * noise3(a * 34, seed, 1) + rough * .2 * noise3(a * 110, seed, 2)); };

// Rounded, slightly random outline of a stone, from a cell of points
const chaikin = (p, n = 1) => { for (; n--;) p = p.flatMap((q, i) => { const t = p[(i + 1) % p.length]; return [[q[0] * .75 + t[0] * .25, q[1] * .75 + t[1] * .25], [q[0] * .25 + t[0] * .75, q[1] * .25 + t[1] * .75]]; }); return p; };
// Split a rectangle w x h into cells round the points, with a gap between them
function cells(w, h, pts, gap, even = 1, stretch = 1) {
  const far = 6 * Math.sqrt(w * h / pts.length) + gap;
  const near = (relax) => pts.map((s, i) => { let P = [[0, 0], [w, 0], [w, h], [0, h]]; for (let j = 0; j < pts.length; j++) { if (j === i) continue; const t = pts[j], nx = (t[0] - s[0]) / stretch / stretch, ny = t[1] - s[1], L = Math.hypot(nx, ny); if (L > far) continue; const m = ((t[0] + s[0]) / 2) * nx + ((t[1] + s[1]) / 2) * ny - (relax ? 0 : gap / 2 * L), o = []; for (let a = 0; a < P.length; a++) { const A = P[a], B = P[(a + 1) % P.length], da = A[0] * nx + A[1] * ny - m, db = B[0] * nx + B[1] * ny - m; if (da <= 0) o.push(A); if (da * db < 0) { const q = da / (da - db); o.push([mix(A[0], B[0], q), mix(A[1], B[1], q)]); } } P = o; if (!P.length) break; } return P; });
  while (even-- > 0) pts = near(true).map((P, i) => P.length ? P.reduce((a, q) => [a[0] + q[0] / P.length, a[1] + q[1] / P.length], [0, 0]) : pts[i]); return near(false).filter(P => P.length > 2);
}
// Cut an outline [[x, z]...] to a rectangle. Returns the part inside, or null
function clip(poly, x0, x1, z0, z1) {
  for (const [ax, lim, keep] of [[0, x0, 1], [0, x1, -1], [1, z0, 1], [1, z1, -1]]) {
    const o = []; for (let i = 0; i < poly.length; i++) { const A = poly[i], B = poly[(i + 1) % poly.length], da = (A[ax] - lim) * keep, db = (B[ax] - lim) * keep; if (da >= 0) o.push(A); if (da * db < 0) { const t = da / (da - db); o.push([mix(A[0], B[0], t), mix(A[1], B[1], t)]); } }
    poly = o; if (poly.length < 3) return null;
  }
  return poly;
}
const centre = poly => poly.reduce((a, q) => [a[0] + q[0] / poly.length, a[1] + q[1] / poly.length], [0, 0]);
const area2 = poly => Math.abs(poly.reduce((s, q, i) => { const t = poly[(i + 1) % poly.length]; return s + q[0] * t[1] - t[0] * q[1]; }, 0)) / 2;
// A rectangle l x w turned by a about its centre (x, z), as an outline
const rect = (x, z, l, w, a = 0) => { const c = Math.cos(a), s = Math.sin(a); return [[-l / 2, -w / 2], [l / 2, -w / 2], [l / 2, w / 2], [-l / 2, w / 2]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]); };
const cutUp = (P, n) => P.flatMap((q, i) => { const e = P[(i + 1) % P.length]; return Array.from({ length: n }, (_, a) => [mix(q[0], e[0], a / n), mix(q[1], e[1], a / n)]); });   // more points along every edge
// a flat curved bar: part of a ring of radius r, b wide, d thick
function arc(r, b, a0, a1, d, bevel = .002) { const s = new THREE.Shape(); s.absarc(0, 0, r + b / 2, a0, a1, false); s.absarc(0, 0, r - b / 2, a1, a0, true); s.closePath(); return cutout(s, d, bevel, DETAIL > .7 ? 9 : 5); }
const star = (R, n = 8, q = .7654) => Array.from({ length: n * 2 }, (_, i) => { const A = i * Math.PI / n, r = i % 2 ? R * q : R; return [Math.cos(A) * r, Math.sin(A) * r]; });
// One tile, board or stone of a floor: an outline in its own frame, turned by ry, laid at x, z and cut where the floor ends. The top is at y
function lay(k, slot, poly, t, x, z, ry, area, o = {}) {
  const c = Math.cos(ry), s = Math.sin(ry), P = clip(poly.map(([a, b]) => [x + a * c + b * s, z - a * s + b * c]), ...area)?.filter((q, i, A) => { const p = A[(i || A.length) - 1]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > .004; }); if (!P || P.length < 3 || area2(P) < 4e-5) return;
  const Q = P.map(([a, b]) => [(a - x) * c - (b - z) * s, (a - x) * s + (b - z) * c]); if (o.skin) { k.add('bed', prism(Q, t - o.skin, { r: .0008, base: o.base }), x, (o.y || 0) - t, z, { ry }); t = o.skin; }   // a thin coloured face on a grey body
  k.add(slot, prism(Q, t, { r: .001, ...o, seed: k.rand() * 99 }), x, (o.y || 0) - t, z, { ry, c: o.c || k.tint(o.v ?? .1, o.hue ?? .03), uv: o.uv });
}
// A 90 degree herringbone of l x w pieces inside a circle R: calls f(x, z, turn) for each
function herring(l, w, j, R, turn, f) { const n = Math.max(2, Math.round((l + j) / (w + j))), P = (l + j) / n, c = Math.cos(turn), s = Math.sin(turn), m = Math.ceil(R / P) + n; for (let q = -Math.ceil(R / P / n) - 1; q <= Math.ceil(R / P / n) + 1; q++) for (let i = -m; i <= m; i++) for (const [a, b, v] of [[i + 2 * n * q + n / 2, i + .5, 0], [i + n + 2 * n * q + .5, i + 1 - n / 2, 1]]) { const x = a * P, z = b * P; if (Math.hypot(x, z) < R + l) f(x * c + z * s, -x * s + z * c, turn + (v ? 0 : Math.PI / 2)); } }
// Cut an outline by a convex outline (both [[x, z]...])
function clipTo(poly, conv) {
  let sgn = 0; conv.forEach((q, i) => { const t = conv[(i + 1) % conv.length]; sgn += q[0] * t[1] - t[0] * q[1]; }); sgn = Math.sign(sgn) || 1;
  for (let e = 0; e < conv.length && poly.length > 2; e++) { const A = conv[e], B = conv[(e + 1) % conv.length], side = q => sgn * ((B[0] - A[0]) * (q[1] - A[1]) - (B[1] - A[1]) * (q[0] - A[0])), o = [];
    for (let i = 0; i < poly.length; i++) { const P = poly[i], Q = poly[(i + 1) % poly.length], a = side(P), b = side(Q); if (a >= 0) o.push(P); if (a * b < 0) { const t = a / (a - b); o.push([mix(P[0], Q[0], t), mix(P[1], Q[1], t)]); } } poly = o; }
  return poly.length > 2 ? poly : null;
}
// Move every edge of a convex outline inwards by d
const shrink = (poly, d) => { const c = centre(poly); return poly.map(q => { const l = Math.hypot(q[0] - c[0], q[1] - c[1]) || 1; return [q[0] - (q[0] - c[0]) / l * d * 1.4, q[1] - (q[1] - c[1]) / l * d * 1.4]; }); };

// A wall W x H x T, its middle at z, with a square opening [x0, x1, y0, y1]. One piece, so no seams show at sill and lintel
function openWall(k, slot, W, H, T, z, [x0, x1, y0, y1]) {
  const r = .005, step = DETAIL > .7 ? .11 : .22, X = W / 2, d = T / 2, s = { p: [], n: [], u: [], i: [] }, line = (...a) => a.flatMap((p, i) => { const q = a[i + 1], n = Math.max(1, Math.round((q - p) / step)); return q === undefined ? [p] : Array.from({ length: n }, (_, j) => mix(p, q, j / n)); });
  const xs = line(-X, -X + r, x0 - r, x0, x1, x1 + r, X - r, X), ys = line(0, ...(y0 > 0 ? [y0 - r, y0] : []), y1, y1 + r, H - r, H), zs = line(-d + r, d - r), m = xs.length, hole = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  for (const f of [1, -1]) {                                       // front and back, bent back a little at every edge
    const b = s.p.length / 3; for (const y of ys) for (const x of xs) { const h = hole(x, y), nx = (x === X) - (x === -X) + h * ((x === x0) - (x === x1)), ny = (y === H) + h * ((y === y0 && y0 > 0) - (y === y1)), l = Math.hypot(nx, ny); s.p.push(x, y, f * (d - (l ? r : 0))); s.n.push(...l ? [nx / l, ny / l, 0] : [0, 0, f]); s.u.push(x * f, y); }
    for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < m - 1; i++) { const q = b + j * m + i; if (!hole((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2)) s.i.push(...f > 0 ? [q, q + 1, q + m, q + 1, q + m + 1, q + m] : [q, q + m, q + 1, q + 1, q + m, q + m + 1]); }
  }
  const band = (pts, nx, ny) => { const b = s.p.length / 3, m = zs.length; for (const [x, y] of pts) for (const v of zs) { s.p.push(x, y, v); s.n.push(nx, ny, 0); s.u.push(nx ? v : x, nx ? y : v); } for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < m - 1; j++) { const q = b + i * m + j; s.i.push(q + 1, q + m + 1, q, q + m + 1, q + m, q); } };
  const up = (x, a = ys) => a.map(y => [x, y]), over = (y, a = xs) => a.map(x => [x, y]), iy = ys.filter(y => y >= y0 && y <= y1), ix = xs.filter(x => x >= x0 && x <= x1);
  band(up(-X), -1, 0); band(over(H), 0, 1); band(up(X).reverse(), 1, 0); band(up(x0, iy).reverse(), 1, 0); if (y0 > 0) band(over(y0, ix), 0, 1); band(up(x1, iy), -1, 0); band(over(y1, ix).reverse(), 0, -1); k.add(slot, s, 0, 0, z);
}
// Lean a flat piece against a small block of wood. f builds it standing on y = 0, its front at z = 0 and its back at z = -d
const lean = (k, { x = 0, z = 0, ry = 0, tilt = .3, d = .03, w = .3, h = .07 }, f) => k.within({ x, z, ry }, () => { k.within({ y: d * Math.sin(tilt), rx: -tilt }, f); k.beam('board', w, h, .045, 0, h / 2, -d * Math.cos(tilt) - h * Math.tan(tilt) - .0225, { grain: 'x' }); });
// A small piece of roof on the table. f builds it with x across, y up the slope and z out of the roof, reaching `under` below z = 0; a block of wood holds its upper end
const ramp = (k, { s, w, tilt = .42, under = 0, z = .17 }, f) => { const c = Math.cos(tilt), n = Math.sin(tilt), d = s * .8 * c, h = (d - .0225) * n / c; k.within({ y: under * c, z, rx: tilt - Math.PI / 2 }, f); k.beam('board', w * .8, h, .045, 0, h / 2, z - under * n - d, { grain: 'x' }); };
// Rolled steel along x, standing on y = 0: a tee with its flat side down, and a joist. h high, f wide, tk thick
const steelBars = (len, bars) => { const s = { p: [], n: [], u: [], i: [] }; for (const [w, h, y] of bars) { const b = rbox(len, h, w, { r: .001, grain: 'x', len: .2 }), o = s.p.length / 3; for (let i = 0; i < b.p.length; i += 3) s.p.push(b.p[i], b.p[i + 1] + y, b.p[i + 2]); s.n.push(...b.n); s.u.push(...b.u); s.i.push(...b.i.map(v => v + o)); } return s; };
const tee = (len, h, f, tk) => steelBars(len, [[f, tk, tk / 2], [tk, h - tk, (h + tk) / 2]]), ibeam = (len, h, f, tk) => steelBars(len, [[f, tk, tk / 2], [tk, h - 2 * tk, h / 2], [f, tk, h - tk / 2]]);
// A round relief that looks south. f(t, angle) = its height, t from 0 in the middle to 1 at the rim R
const relief = (R, n, m, f) => sheet((a, t) => { const A = -a * Math.PI * 2; return [Math.cos(A) * R * t, Math.sin(A) * R * t, f(t, A)]; }, n, m, (a, t) => [a * R * 3, t * R]);

// Many thin stalks or blades of grass in one shape. f(i) = [foot, tip, radius at the foot, radius at the tip, shade at the foot, shade at the tip]
function stalks(n, f) {
  const s = { p: [], n: [], u: [], i: [], s: [] }, d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const [A, B, r0, r1 = 0, s0 = 1, s1 = 1] = f(i), o = s.p.length / 3; d.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]); const l = d.length(); d.normalize(); a.set(0, 1, 0); if (Math.abs(d.y) > .9) a.set(1, 0, 0); a.cross(d).normalize(); b.crossVectors(d, a);
    for (const [P, r, t, v] of [[A, r0, 0, s0], [B, r1, l, s1]]) for (let j = 0; j < 3; j++) { const q = j * 2.0944 + i, c = Math.cos(q), e = Math.sin(q), N = [a.x * c + b.x * e, a.y * c + b.y * e, a.z * c + b.z * e]; s.p.push(P[0] + N[0] * r, P[1] + N[1] * r, P[2] + N[2] * r); s.n.push(...N); s.u.push(j * .003 + i * .013, t); s.s.push(v); }
    for (let j = 0; j < 3; j++) { const q = (j + 1) % 3; s.i.push(o + j, o + q, o + 3 + j); if (r1) s.i.push(o + q, o + 3 + q, o + 3 + j); }
  }
  return s;
}
// A tied sheaf of n real stalks, for close looks: its cut ends at y = 0, R thick, len long, r = one stalk, tied at t
function sheaf(k, slot, n, R, len, r, t = .45, wild = 1) { for (let i = 0; i < n; i++) { const a = i * 2.399963, q = Math.sqrt((i + .5) / n) * R, l = len * k.between(1 - .16 * wild, 1), e = k.between(-.004, .004) * wild, w = k.between(-.5, .5) * R * .35 * wild; k.add(slot, tube([0, .22, .45, .7, 1].map(v => { const g = 1 - .20 * Math.exp(-(((v - t) * 5) ** 2)) + .10 * v * v; return [Math.cos(a) * q * g + w * v * v, e + v * l, Math.sin(a) * q * g]; }), v => r * (1 - .35 * v), 5), 0, 0, 0, { c: k.tint(.16, .06) }); } }
// Cord wound round the y axis: r = radius of the turns, t = thickness of the cord
const lash = (r, turns, t) => tube(Array.from({ length: turns * 14 + 1 }, (_, i) => [Math.cos(i * .4488) * r, (i / 14 - turns / 2) * t * 1.9, Math.sin(i * .4488) * r]), t, 5);

// The lower wall that carries a roof piece: brick core with a smooth coat
const stub = (k, slot, w, h, d, x, z) => k.box(slot, w, h, d, x, h / 2, z, { r: .012, wob: .003, wf: 3, len: .12 });

/* ---- surfaces shared by many pieces ---- */
const COMMON = {
  ground: { s: 'earth', film: .3, macro: .1 }, plinth: { s: 'concrete', c: ['#b7b4ad', '#a19e97', '#c9c6bf'], k: { hole: .25, stain: .25 }, tile: 1.2 },
  joint: { s: 'mortar' }, white: { s: 'plaster', c: ['#efece4', '#dcd6c9', '#b3a998'], k: { trowel: .7, stain: .3 } }, paint: { s: 'plain', c: ['#e9e8e3'], k: { rough: .55, soak: .05, grain: .6 } },
  timber: { s: 'wood', c: ['#a87b50', '#7d5333', '#c79c6c'] }, board: { s: 'wood', c: ['#c2a073', '#9c7649', '#d8bd93'], k: { knot: .7, saw: .4 } },
  steel: { s: 'metal', c: ['#8f9496'], k: { rust: .25, dull: .8 } }, paper: { s: 'plain', c: ['#33332f'], k: { rough: .85 } }, concrete: { s: 'concrete' }, screed: { s: 'concrete', c: ['#9b978e', '#827e75', '#b3afa5'], k: { hole: .3, grit: .35 } },
  poleR: { s: 'plain', c: ['#b3241d'], k: { rough: .5, soak: .05 } }, poleW: { s: 'plain', c: ['#eceae4'], k: { rough: .5, soak: .05 } }, brick: { s: 'brick' }, mud: { s: 'mud' }, lampMetal: { s: 'metal', c: ['#2f3336'], k: { dull: .7 } },
};

// The surface of a part: the material's own or a shared one. The cut end of a timber takes the colour of that timber
function surfOf(L, slot) {
  const own = L.surf?.[slot] || COMMON[slot]; if (own || !slot.endsWith('End')) return own;
  const w = surfOf(L, slot.slice(0, -3)); return w?.s === 'wood' && !w.k?.paint ? { s: 'endgrain', c: (w.c || []).slice(0, 2), k: { grey: w.k?.grey || 0 } } : w;
}

/* ---- builders ---- */
const BUILD = {
  // Any wall of bricks or blocks, bare or with coats of plaster that are torn back to show what is underneath
  brickwall(k, L, mode) {
    const [l, w, h] = L.unit.map(v => v / 1000), j = L.joint / 1000, u = { r: .004, wob: .0022, chip: .003, wf: 13, len: .035, ...L.worn };
    if (mode === 'sample') {
      const C = L.coats || [], film = C[0]?.t < 5, slab = C.length && !film, wide = l > .5, zq = w * .475 + l * .157 + .014, zf = Math.min(zq, .314 - zq), zb = zf - zq - w / 2 - .014;   // two at the back, one on top, one turned in front (and not on the ruler)
      const one = (a, b, c, x, y, z, o) => k.add('unit', rbox(a, b, c, { ...u, seed: k.rand() * 9 | 0, len: Math.max(.02, a / 14) }), x, y, z, { c: k.tint(L.v ?? .1, .04), ...o });
      const coats = (x, z, a, b) => k.within({ x, z, ry: -.2 }, () => { let y = 0; C.forEach((c, i) => { const t = Math.max(.003, c.t / 1000), f = 1 - i * .32; k.box('coat' + i, a * f, t, b, -a * (1 - f) / 2, y + t / 2, 0, { r: Math.min(.006, t * .45), wob: Math.min(.003, t * .12), wf: 9, len: .02 }); y += t; }); });   // the coats as a small slab, each one shorter than the one below
      if (L.hollow) {
        const t = L.hollow.wall * .0009, core = (l - 3 * t) / 2, q = core / 2 + t / 2; k.within({ x: slab ? -.04 : 0, z: -.05, ry: .30 }, () => { k.add('unit', hollow(l, h, w, L.hollow), 0, 0, 0, { c: k.tint(.05, .02) }); if (L.bars) { k.box('grout', core - .004, h - .03, w - 2 * t, q, (h - .03) / 2, 0, { r: .006, wob: .003, wf: 30, len: .03 }); k.add('bar', tube([[q, .02, 0], [q + .002, h + .16, .002]], .0065, 8)); } });
        if (slab) coats(.13, .17, .24, .15); return { r: L.bars ? .37 : .36, y: L.bars ? .14 : .10, el: 30 };
      }
      if (wide) { const flat = w < h / 3, x = -l * .20; one(l, h, w, 0, h / 2, -w / 2 - .10); if (flat) one(l * .36, w, .30, x, w / 2, .10, { ry: .25 }); else one(l * .36, h, w, x, h / 2, .11, { ry: .45 }); if (slab) coats(l * .24, .08, .30, .20); return { r: l * .66, y: h * .45 }; }
      one(l, h, w, -l * .62, h / 2, zb, { ry: .02 }); one(l, h, w, l * .42, h / 2, zb, { ry: -.03 }); one(l, h, w, slab ? -l * .5 : -l * .09, h / 2, zf, { ry: .32 }); if (slab) coats(l * .72, zf, l, Math.min(l, .24) * .8);
      if (film) k.within({ x: -l * .09, z: zf, ry: .32 }, () => k.box('coat0', l * .55, h + .003, w + .003, l * .225 + .0015, h / 2 + .0015, 0, { ...u, len: .02 }));
      if (L.frog) { const [a, b, d] = L.frog.map(v => v / 1000); k.add('unit', bend(rbox(l, h, w, { ...u, seed: 4, len: .009 }), (x, Y, z) => [x, Y > h * .4 ? Y - d * smooth(a / 2 + .006, a / 2 - .008, Math.abs(x)) * smooth(b / 2 + .006, b / 2 - .006, Math.abs(z)) : Y, z]), -l * .1, h * 1.5 + .001, zb, { ry: .05, c: k.tint(.08, .04) }); } else one(l, h, w, -l * .1, h * 1.5 + .001, zb, { ry: .05 });
      return { r: l * (slab ? 1.42 : 1.26), y: h * .9, x: slab ? .03 : -l * .06 };
    }
    const H = L.h ?? 2.02, len = L.len ?? 1.95, ret = L.ret ?? .8, T = L.bond === 'stretcher' ? w : l, wall = { j, bond: L.bond, len, ret, h: H, tilt: L.tilt ?? .006, dirt: .25 };
    const bar = (x, y, z) => { if (y < H * .72 && k.rand() < .5) return; for (const [s, r] of [[.0975, .34], [-.0975, 0]]) if (r) { k.box('grout', .13, .03, .115, x + s, y - .022, z, { r: .006, wob: .003, wf: 30, len: .03 }); k.add('bar', tube([[0, -.1, 0], [.004, .2, .002], [0, r + k.between(-.03, .03), 0]], .0065, 8), x + s, y, z); } };
    brickwork(k, { ...wall, L: l, W: w, H: h, unit: { ...u, len: .10 }, rake: Math.max(2.5, L.rake ?? 4) / 1000, end: L.end ?? (L.back ? .72 : L.coats ? .22 : .5), v: L.v ?? .12, hue: L.hue ?? .05, T, hollow: L.hollow, onTop: L.bars && ((x, y, z, main) => { if (main) bar(x, y, z); }) });
    if (L.back) { const [bl, bw, bh] = L.back.unit.map(v => v / 1000), g = w + .012; k.within({ x: -g, z: -g }, () => brickwork(k, { ...wall, L: bl, W: bw, H: bh, j: .012, bond: 'stretcher', len: len - .1, ret: ret - .06, unit: { r: .003, wob: .0012, chip: .002, wf: 11, len: .1 }, rake: .003, end: .2, v: .08, hue: .02, T: bw, slot: 'back', joint: L.surf.backJoint ? 'backJoint' : 'joint' })); }
    if (L.vigas) for (const x of [-.40, -.88, -1.36]) { const y = H - .30 + k.between(-.01, .01), r = k.between(.050, .060); pole(k, 'pole', [[x, y + .02, -.3], [x + .004, y + .008, 0], [x - .003, y, .20], [x + .002, y - .010, .36 + k.between(-.03, .03)]], q => r * (1 + .05 * noise3(q * 5, x * 9, 1))); }
    (L.coats || []).forEach((c, i) => coat(k, 'coat' + i, { t: c.t / 1000, off: L.coats.slice(0, i).reduce((s, q) => s + q.t / 1000, 0), len, ret: ret - Math.max(0, l - .3), R: (c.R || 20) / 1000, wave: (c.wave || 1) / 1000, wf: c.wf || 3, top: torn(H * (c.hi ?? .97 - i * .04), H * (c.lo ?? .05), c.at ?? .75 - i * .22, c.soft ?? .75, 3 + i * 7, c.rough ?? .06) }));
    return { r: L.h ? 1.12 : 1.35, y: L.h ? .74 : .95, x: -.55, el: L.bars ? 20 : undefined };
  },

  // Wooden shingles on boards, with a painted corner post
  shingles(k, L, mode) {
    const lenS = L.length / 1000, exp = L.exposure / 1000, butt = L.butt / 1000, tip = L.tip / 1000, one = (w, seed) => { const b = rbox(w, lenS, butt, { r: .0012, wob: .0007, wf: 30, len: .045, seed, grain: 'y' }), cup = k.between(-.004, .010) * (w / .15) ** 2; return bend(b, (x, y, z) => { const t = clamp(.5 - y / lenS, 0, 1), th = mix(tip, butt, t) / butt; return [x + .0008 * noise3(y * 30, seed, x * 4), y, (z + butt / 2) * th + cup * (4 * x * x / w / w) * t]; }); };
    const lay = (w, i, x, y, z, o) => k.add(L.surf.old && o.old ? 'old' : 'unit', one(w, i), x, y, z, { c: k.tint(.15, .05), ...o });
    if (mode === 'sample') {
      lay(.125, 1, -.235, .001, .055, { rx: -Math.PI / 2, ry: .10, old: 1 }); lay(.15, 2, .02, .001, .075, { rx: -Math.PI / 2, ry: -.05 });
      k.within({ x: .05, y: .0, z: -.17, rx: -.30 }, () => { for (let r = 0; r < 2; r++) for (let x = -.26, i = 0; x < .22; i++) { const w = k.between(.09, .16); lay(w, i + r * 5 + 3, x + w / 2, lenS / 2 + r * exp, .004 + r * .012, { rx: -.02, old: x < -.02 }); x += w + .004; } }); k.beam('timber', .44, .05, .09, .05, .24, -.285, { rx: -.30 }); k.beam('timber', .05, .30, .05, .05, .15, -.35, { rx: .2 });
      return { r: .42, y: .19, z: -.05 };
    }
    const W = 1.9, H = 2.02, ret = .75, n = Math.floor((H - .10 - lenS) / exp) + 1, face = (w0, cut) => { for (let r = 0; r < n; r++) { const lim = w0 * (1 - cut * smooth(.35, 1, r / (n - 1))); for (let x = .100; x < lim;) { const w = Math.min(k.between(.075, .20), Math.max(.06, lim - x)); lay(w, k.rand() * 30 | 0, -(x + w / 2), .13 + r * exp + lenS / 2 + k.between(-.002, .003), .0135, { rx: -.024, rz: k.between(-.004, .004), c: k.tint(.20, .07), old: 1 }); x += w + k.between(.003, .007); } }
      for (let y = .02; y < H - .1; y += .143) { const b = w0 * (1 - .35 * cut * smooth(.6, 1, y / H)); k.beam('board', b, .140, .02, -b / 2, y + .07, 0, { grain: 'x' }); } k.box('paper', w0 * (1 - cut * .5), H - .06, .0012, -w0 * (1 - cut * .5) / 2, H / 2, .0112, { r: .0002 }); };
    face(W, .55); k.within({ ry: Math.PI / 2 }, () => k.within({ x: ret + .1 }, () => face(ret, 0)));
    for (let x = .02; x < W; x += .406) k.beam('stud', .038, H + .10, .089, -x - .02, (H + .10) / 2, -.055, { grain: 'y' }); k.beam('stud', W, .038, .089, -W / 2, .019, -.055, { grain: 'x' });
    k.beam('paint', .130, H + .05, .024, -.031, (H + .05) / 2, .024, { grain: 'y' }); k.beam('paint', .024, H + .05, .100, .023, (H + .05) / 2, -.037, { grain: 'y' }); k.beam('paint', W, .13, .026, -W / 2 + .03, .075, .025, { grain: 'x' }); k.beam('paint', .026, .13, ret, .0235, .075, -ret / 2 - .02, { grain: 'z' });
    return { r: 1.32, y: 1.0, x: -.6 };
  },

  // Half-round clay tiles: channels below, covers above, on boards and rafters over a white wall
  canal(k, L, mode) {
    const len = L.unit[0] / 1000, w0 = L.unit[1] / 1000, w1 = L.unit[2] / 1000, th = L.thick / 1000, hump = L.rise ?? .42, nA = DETAIL > .7 ? 14 : 8;
    const tile = seed => { const f = d => (a, b) => { const A = Math.PI * (a - .5) * .98, r = mix(w0, w1, b) / 2 - d, y = (b - .5) * len, q = 1 + .02 * noise3(b * 3, seed, a * 2); return [Math.sin(A) * r * q, y, (Math.cos(A) * r * hump * 2) * q + .003 * noise3(a * 3, b * 4, seed)]; }, o = sheet(f(0), nA, 7, (a, b) => [a * w0 * 1.5, b * len]), i = sheet((a, b) => f(th)(1 - a, b), nA, 7, (a, b) => [a * w0 * 1.5 + .4, b * len]), rim = (g1, g2, n) => sheet((a, b) => { const p = g1(a), q = g2(a); return p.map((v, i) => mix(v, q[i], b)); }, n, 1, (a, b) => [a * .3, b * th]);
      const s = { p: [], n: [], u: [], i: [] }; for (const q of [o, i, rim(a => f(th)(a, 0), a => f(0)(a, 0), nA), rim(a => f(0)(a, 1), a => f(th)(a, 1), nA), rim(b => f(0)(0, b), b => f(th)(0, b), 7), rim(b => f(th)(1, b), b => f(0)(1, b), 7)]) { const b = s.p.length / 3; s.p.push(...q.p); s.n.push(...q.n); s.u.push(...q.u); for (const v of q.i) s.i.push(v + b); } return s; }, T = [1, 2, 3, 4, 5, 6].map(tile), t = () => k.pick(T), col = () => { const a = k.tint(.13, .07); if (k.rand() < .16) return [a[0] * 1.18, a[1] * 1.22, a[2] * 1.2]; return k.rand() < .12 ? a.map(v => v * .72) : a; };
    if (mode === 'sample') { k.add('unit', t(), -.25, .004, .05, { rx: -Math.PI / 2, ry: .22, c: col() }); k.within({ x: .15, y: .0, z: -.03, rx: -Math.PI / 2, ry: -.30 }, () => { for (const x of [-.1075, .1075]) k.add('unit', t(), x, 0, .084, { ry: Math.PI, rz: Math.PI, c: col() }); k.add('unit', t(), 0, -.03, .054, { c: col() }); k.add('unit', t(), 0, .22, .068, { rx: .03, c: col() }); }); return { r: .37, y: .06 }; }
    const W = 1.95, S = 1.75, pitch = L.pitch * Math.PI / 180, step = L.gauge / 1000, cw = L.centres / 1000, y0 = 1.32;
    k.within({ x: 0, y: y0, z: .62, rx: pitch - Math.PI / 2 }, () => {                                 // inside: x across, y up the slope, z out of the roof
      for (let y = .02; y < S + .1; y += .147) k.beam('board', W + .02, .143, .024, 0, y + .07, -.012, { grain: 'x', c: k.tint(.12, .04) });
      for (let x = -W / 2 + .12; x < W / 2; x += .57) k.beam('timber', .075, S + .42, .11, x, S / 2 - .10, -.079, { grain: 'y', r: .006 });
      const n = Math.floor(W / cw), x0 = -(n - 1) * cw / 2, m = Math.ceil(S / step);
      for (let c = -1; c < n; c++) for (let r = 0; r < m; r++) { const y = r * step + len / 2 - .07; if (r > m - 2 - Math.max(0, c - n + 4)) continue; k.add('unit', t(), x0 + (c + .5) * cw + k.between(-.004, .004), y + k.between(-.008, .008), .078 + .006, { ry: Math.PI, rz: Math.PI + k.between(-.012, .012), rx: .022, c: col() }); }
      for (let c = 0; c < n; c++) for (let r = 0; r < m; r++) { const y = r * step + len / 2 - .055; if (r > m - 2 - Math.max(0, c - n + 4)) continue; k.add('unit', t(), x0 + c * cw + k.between(-.005, .005), y + k.between(-.010, .010), .052, { rz: k.between(-.018, .018), rx: -.022, c: col() }); if (!r) k.add('joint', bend(rbox(cw * .74, .07, .07, { r: .006, wob: .005, wf: 24, len: .02, seed: c + 3 }), (x, y, z) => [x, y, z > 0 ? z * Math.sqrt(Math.max(.05, 1 - (x / cw * 2.1) ** 2)) * 1.5 : z]), x0 + c * cw, -.005, .045, {}); }
    });
    stub(k, 'white', W - .06, y0 - .02, .36, 0, .22); return { r: 1.35, y: 1.3, up: 1 };
  },

  // A floor cast in place, with dividing strips, dark border, and one corner cut open. Behind it a wall with skirting
  castfloor(k, L, mode) {
    const cut = (slot, x0, x1, z0, z1, y0, y1, n = 1, o = {}) => k.box(slot, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, { r: .001, len: .1, wob: .0001, uv: [0, 0], ...o });
    if (mode === 'sample') { k.box('top', .30, .025, .30, -.10, .0125, .05, { r: .0012, ry: .16, len: .05, wob: .0001 }); k.within({ x: .13, y: .0, z: -.16, ry: -.25, rx: -.25 }, () => { k.box('band', .30, .30, .025, 0, .15, 0, { r: .0012, len: .05, wob: .0001 }); }); k.box('timber', .16, .06, .06, .15, .03, -.235, { ry: -.25, grain: 'x' }); return { r: .33, y: .10 }; }
    const W = 1.9, D = 1.75, a = -W / 2, b = W / 2, z0 = -D / 2, z1 = D / 2, t = L.topping / 1000, B = .17, s = L.strip / 1000;
    cut('hardcore', a, b, z0, z1, -.20, -.10, 1, { wob: .012, wf: 9, r: .01, len: .06 }); cut('screed', a, b - .10, z0, z1 - .10, -.10, -.026, 1, { wob: .002, r: .003, wf: 20, len: .05 });
    const X1 = b - .22, Z1 = z1 - .22, inX = [a + B, X1 - B], inZ = [z0 + B, Z1 - B], y1 = 0, y = -.026; cut('bed', a, X1 + .05, z0, Z1 + .05, y - .001, -t, 1, { wob: .001, r: .002, len: .04 });
    cut('band', a, X1, z0, z0 + B, -t, y1); cut('band', a, X1, Z1 - B, Z1, -t, y1); cut('band', a, a + B, z0 + B + s, Z1 - B - s, -t, y1); cut('band', X1 - B, X1, z0 + B + s, Z1 - B - s, -t, y1);
    const mx = (inX[0] + inX[1]) / 2, mz = (inZ[0] + inZ[1]) / 2; for (const [p, q] of [[inX[0] + s, mx - s / 2], [mx + s / 2, inX[1] - s]]) for (const [u, v] of [[inZ[0] + s, mz - s / 2], [mz + s / 2, inZ[1] - s]]) cut('top', p, q, u, v, -t, y1);
    for (const z of [inZ[0] + s / 2, mz, inZ[1] - s / 2]) cut('strip', inX[0], inX[1], z - s / 2, z + s / 2, -t, y1 + .0001); for (const x of [inX[0] + s / 2, mx, inX[1] - s / 2]) cut('strip', x - s / 2, x + s / 2, inZ[0], inZ[1], -t, y1 + .0001);
    k.box('white', W + .115, 1.05, .115, -.0575, .525, z0 - .0575, { r: .004, wob: .0015, wf: 3 }); k.box('white', .115, .8, D + .03, a - .0575, .40, -.015, { r: .004, wob: .0015, wf: 3 }); k.box('band', W, .11, .013, 0, .055, z0 + .0066, { r: .004 }); k.box('band', .013, .11, D - .013, a + .0066, .055, .0066, { r: .004 });
    return { r: 1.12, y: .12, x: 0, el: 30, sunk: .2 };
  },

  // Glazed tiles set as a framed panel in a brick wall
  tilepanel(k, L, mode) {
    const [s, , th] = (L.unit || [L.tile, L.tile, 9]).map(v => v / 1000), j = L.joint / 1000, p = s + j, z = .006, skew = a => k.between(-a, a);
    const one = (slot, x, y, z, w, h, o, i = 0, q = 0) => { const f = { r: .0016, wob: .0012, wf: 9, len: .05, seed: k.rand() * 9 | 0 }; k.add(slot, rbox(w, h, th, { ...f, faces: 'Z' }), x, y, z, { uv: [(i + .5) * s - .865, (q + .5) * s - .455], c: k.tint(.045, .02), ...o }); k.add('body', rbox(w, h, th, { ...f, faces: 'xXyYz' }), x, y, z, o); };
    if (mode === 'sample') {
      k.within({ x: .02, y: 0, z: -.12, rx: -.30, ry: -.10 }, () => { if (L.rows) for (let i = 0; i < 2; i++) for (let q = 0; q < 2; q++) one('glaze', (i - .5) * p, (q + .5) * p, 0, s, s, {}, i, q); else for (const x of [-.12, .11]) one('glaze', x, s / 2, 0, s, s, {}); }); k.box('timber', .34, .08, .04, .02, .04, -.198, { grain: 'x', ry: -.1 });
      one('glaze', -.08, th / 2, .085, s, s, { rx: -Math.PI / 2, ry: .18 }); one('glaze', .22, th / 2, .10, s, s, { rx: Math.PI / 2, rz: .3 }); return { r: .32, y: .09 };
    }
    // a strip of the border drawing, B wide, turned by rz
    const B = L.rows ? s : .075, edge = (x, y, len, rz) => { const o = { rz, rx: skew(.006), ry: skew(.006), c: k.tint(.045, .02) }, f = { r: .0016, wob: .0010, wf: 9, len: .05, seed: k.rand() * 9 | 0 }, q = rbox(len, B - .004, th, { ...f, faces: 'Z' }), u = q.u.map((v, i) => i % 2 ? (v - .455) / (B - .004) * s + s / 2 : v - .865 + s / 2); k.add('border', { ...q, u }, x, y, z + th / 2 + .004, { ...o, uv: [0, 0] }); k.add('body', rbox(len, B - .004, th, { ...f, faces: 'xXyYz' }), x, y, z + th / 2 + .004, o); };
    const tiles = (cx, y0, nx, ny) => { for (let i = 0; i < nx; i++) for (let q = 0; q < ny; q++) one('glaze', cx - nx * p / 2 + (i + .5) * p, y0 + (q + .5) * p, z + th / 2 + .002 + k.between(0, .0014), s, s, { rx: skew(.006), ry: skew(.006), rz: skew(.004) }, i, q); };
    if (L.rows) {                                                        // round a corner, up to the height of a chair back, plaster above
      const H = 2.02, side = (nx, gap) => { const w = nx * p, y0 = .09; tiles(-w / 2 - gap, y0, nx, L.rows); for (let i = 0; i < nx; i++) edge(-gap - (i + .5) * p, y0 + (L.rows + .5) * p, s, 0); k.box('joint', w, (L.rows + 1) * p + .02, .02, -w / 2 - gap, y0 + (L.rows + 1) * p / 2, z - .008, { r: .002 }); k.box('white', w, y0 + .004, .03, -w / 2 - gap, y0 / 2, z, { r: .004 }); };
      k.box('white', 1.95, H, .30, -.975, H / 2, -.15, { r: .02, wob: .003, wf: 3, len: .1 }); k.box('white', .30, H, .75, -.15, H / 2, -.60, { r: .02, wob: .003, wf: 3, len: .1 }); side(13, -.012); k.within({ ry: Math.PI / 2 }, () => k.within({ x: 6 * p - .004 }, () => side(6, 0)));
      return { r: 1.25, y: .86, x: -.55 };
    }
    const nx = 4, ny = 6, w = nx * p, h = ny * p, cx = -.80, y0 = .52, [bl, bw, bh] = [.226, .11, .07];
    brickwork(k, { L: bl, W: bw, H: bh, j: .010, bond: 'english', len: 1.95, ret: .62, h: 2.06, unit: { r: .004, wob: .002, chip: .003, wf: 13, len: .10 }, end: .22, slot: 'brick', dirt: .3 });
    k.box('joint', w + 2 * B + .024, h + 2 * B + .024, .02, cx, y0 + h / 2, z - .008, { r: .002, wob: .001 }); tiles(cx, y0, nx, ny);
    for (const y of [y0 - B / 2 - .003, y0 + h + B / 2 + .003]) for (let i = 0; i < nx; i++) edge(cx - w / 2 + (i + .5) * p, y, s, 0); for (const x of [cx - w / 2 - B / 2 - .003, cx + w / 2 + B / 2 + .003]) { for (let q = 0; q < ny; q++) edge(x, y0 + (q + .5) * p, s, Math.PI / 2); for (const y of [y0 - B / 2 - .003, y0 + h + B / 2 + .003]) one('border', x, y, z + th / 2 + .004, B - .004, B - .004, { uv: [.025 - .065, .10 - .055] }); }
    return { r: 1.3, y: 1.0, x: -.62 };
  },

  // Floors and paving laid from pieces. One corner is left open to show the bed and the base
  floor(k, L, mode) {
    const [l, w, th] = L.unit.map(v => v / 1000), j = L.joint / 1000 || 0, pat = L.pattern, wood = L.surf.unit.s === 'wood', bevel = wood ? .0005 : pat === 'grid' ? .0008 : pat === 'bond' ? .004 : pat === 'uni' ? .006 : .005, opt = { r: bevel, v: pat === 'grid' ? .03 : wood ? .13 : .12, hue: wood ? .05 : .035, bump: { flag: .004, herring: wood ? 0 : .002, bond: .0025, calcada: .003 }[pat] || 0, bf: pat === 'calcada' ? 40 : 9 }, one = L.patUv ? { uv: [l / 2, l / 2], skin: .004 } : {};
    const zig = (() => { const a = .011, e = u => { const q = ((u / .1125) % 1 + 1) % 1; return q < .25 ? a * q * 4 : q < .75 ? a * (2 - q * 4) : a * (q * 4 - 4); }, us = [0, .25, .75, 1, 1.25, 1.75, 2], X = l / 2, Z = w / 2, P = []; for (const q of us) P.push([q * .1125 - X, -Z + e(q * .1125)]); for (const q of [.25, .75]) P.push([X - e(q * .1125), -Z + q * w]); for (const q of [...us].reverse()) P.push([q * .1125 - X, Z + e(q * .1125)]); for (const q of [.75, .25]) P.push([-X - e(q * .1125), -Z + q * w]); const g = 1 - j / w; return P.map(([x, z]) => [x * (1 - j / l), z * g]); })();
    const shape = pat === 'uni' ? zig : rect(0, 0, wood ? w : l, wood ? l : w);
    if (mode === 'sample') {
      const big = [-9, 9, -9, 9], s = Math.min(l, .30), d = Math.min(w, .30);
      if (pat === 'mud') { k.add('unit', bend(rbox(.34, .036, .26, { r: .008, wob: .006, wf: 9, len: .012, chip: .006 }), (x, y, z) => [x + .02 * noise3(z * 14, 1, 2) * Math.sign(x), y, z + .02 * noise3(x * 14, 3, 4) * Math.sign(z)]), -.05, .018, .04, { ry: .2 }); k.add('unit', rbox(.11, .034, .09, { r: .01, wob: .008, wf: 14, len: .012, chip: .01 }), .22, .017, .10, { ry: .8 }); return { r: .30, y: .03, el: 32 }; }
      if (pat === 'calcada') { for (let i = 0; i < 6; i++) for (let q = 0; q < 4; q++) lay(k, i + q === 4 || i + q === 5 ? 'unitB' : 'unit', rect(0, 0, l * .97, w * .97).map(([x, z]) => [x + k.between(-.004, .004), z + k.between(-.004, .004)]), th, -.14 + i * .058, -.06 + q * .058, k.between(-.06, .06), big, { ...opt, r: .007, y: th }); lay(k, 'unitB', rect(0, 0, l, w), th, .27, .08, .6, big, { ...opt, r: .007, y: th }); return { r: .28, y: .03, el: 34 }; }
      if (wood) { const n = pat === 'strip' ? 4 : 3, q = .34; for (let i = 0; i < n; i++) lay(k, 'unit', rect(0, 0, w, q - (i % 2) * .05), th, .02, .10 - i * (w + j), Math.PI / 2 - .12, big, { ...opt, y: th }); lay(k, 'unit', rect(0, 0, w, .30), th, -.02, .20, Math.PI / 2 + .25, big, { ...opt, y: th }); return { r: .30, y: .03, el: 30 }; }
      if (th > .1) { for (let i = 0; i < 3; i++) lay(k, 'unit', shape, th, .02, .01 - i * (w + j), .10, big, { ...opt, y: th }); k.add('unit', prism(rect(0, 0, l, th), w, { r: .005, bump: .0025 }), -.03, 0, .16, { ry: .3, c: k.tint(.12, .035) }); return { r: .27, y: .05 }; }   // bricks on edge, and one lying flat
      const poly = pat === 'uni' ? zig : rect(0, 0, s, d), t2 = Math.min(th, .06);
      lay(k, 'unit', poly, th, -.05, .09, .16, big, { ...opt, ...one, y: th }); k.within({ x: .04, y: .004, z: -.10, rx: 1.24, ry: -.14 }, () => { lay(k, L.surf.unitB ? 'unitB' : L.surf.border && !L.patUv ? 'border' : 'unit', poly, t2, 0, -d / 2, 0, big, { ...opt, ...one, y: t2, base: 1 }); }); k.box('timber', Math.min(.34, s * 1.1), .07, .05, .06, .035, -.215, { grain: 'x', ry: -.14 });
      return { r: Math.max(.26, s * 1.07), y: .07 };
    }
    const big = L.patUv ? l + j : 0, W = big ? 9 * big : 1.9, D = big ? 8 * big : pat === 'uni' ? 15 * w : 1.75, a = -W / 2, b = W / 2, z0 = -D / 2, z1 = D / 2, B = (L.border || 0) / 1000, bed = pat === 'strip' ? .003 : .032, y1 = -th - bed, cx = pat === 'grid' && !big ? a + B + Math.floor((W - B - .42) / (l + j)) * (l + j) : b - .46, cz = pat === 'grid' && !big ? z0 + B + Math.floor((D - B - .38) / (w + j)) * (w + j) : z1 - .42, open = (x, z) => x > cx && z > cz, all = [a, b, z0, z1], inner = [a + B, b - B, z0 + B, z1 - B];
    const flat = (slot, X0, X1, Z0, Z1, Y0, Y1, o) => X1 > X0 && Z1 > Z0 && k.box(slot, X1 - X0, Y1 - Y0, Z1 - Z0, (X0 + X1) / 2, (Y0 + Y1) / 2, (Z0 + Z1) / 2, { r: .002, len: .08, wob: .0008, wf: 12, ...o }), ell = (slot, X, Z, Y0, Y1, o = {}) => { const e = o.in || 0; flat(slot, a + e, X, z0, z1 - e, Y0, Y1, o); flat(slot, X, b - e, z0, Z, Y0, Y1, o); };
    flat('base', a, b, z0, z1, -.2, y1, { wob: .006, wf: 14, r: .006, len: .05 }); ell('bed', b - .20, z1 - .18, y1, -th + .001, { wob: .0016 }); if (j && pat !== 'mud') ell('joint', cx - .01, cz - .01, -th, pat === 'grid' || wood ? -.0006 : -.004, { wob: pat === 'grid' || wood ? 0 : .0012, in: pat === 'grid' || wood ? .001 : .008 });
    const put = (slot, P, x, z, ry, area, o) => { if (!open(x, z)) lay(k, slot, P, th, x, z, ry, area, { ...opt, ...o, y: (o?.y || 0) + (pat === 'grid' || wood ? 0 : k.between(-.0015, .0010)) }); };
    if (pat === 'grid') { for (let x = inner[0] + l / 2, i = 0; x - l / 2 < inner[1] - .001; x += l + j, i++) for (let z = inner[2] + w / 2; z - w / 2 < inner[3] - .001; z += w + j) put('unit', shape, x, z, big ? 0 : (k.rand() * 2 | 0) * Math.PI, inner, one);
      if (big) { for (let i = 0; i < 9; i++) for (let q = 0; q < 8; q++) if (i % 8 === 0 || q % 7 === 0) { const c = i % 8 === 0 && q % 7 === 0; put(c ? 'unit' : 'border', shape, a + (i + .5) * big, z0 + (q + .5) * big, c ? 0 : q === 0 ? 0 : q === 7 ? Math.PI : i === 0 ? Math.PI / 2 : -Math.PI / 2, all, one); } }
      else { const g = j; for (const [x, z, p, q] of [[0, z0 + B / 2, W, B - g], [a + B / 2, 0, B - g, D - 2 * B], [b - B / 2, (z0 + cz) / 2, B - g, cz - z0 - 2 * B], [(a + cx) / 2, z1 - B / 2, cx - a, B - g]]) lay(k, 'border', rect(0, 0, p, q), th, x, z, 0, all, { ...opt, r: .0008 }); } }
    if (pat === 'uni') for (let r = 0, z = z0; z < z1 + w; z += w, r++) for (let x = a + (r % 2 ? -.25 : .25) * l; x < b + l; x += l) put(r % 5 === 2 ? 'unitB' : 'unit', shape, x, z, 0, all);
    if (pat === 'bond') for (let r = 0, z = z0 + w / 2; z < z1 + w; z += w + j, r++) for (let x = a + (r % 2 ? 0 : l / 2); x < b + l; x += l + j) put('unit', shape, x, z, 0, all);
    if (pat === 'strip') for (let r = 0, z = z0 + w / 2; z < z1 + w; z += w + j, r++) for (let x = a - k.between(0, .6); x < b;) { const q = k.between(.55, l), m = x + q / 2; if (z < cz) lay(k, 'unit', rect(0, 0, w, q), th, m, z, Math.PI / 2, all, opt); else lay(k, 'unit', rect(0, 0, w, q), th, m, z, Math.PI / 2, [a, cx + (r % 3) * .05, z0, z1], opt); x += q + j; }
    if (pat === 'herring') { const E = L.surf.edge ? w + j : B, F = [a + E, b, z0 + E, z1]; herring(l, w, j, 1.4, Math.PI / 4, (x, z, ry) => put('unit', wood ? shape : rect(0, 0, w, l), x, z, ry, F)); if (L.surf.edge) { for (let x = a + l / 2; x < b + l; x += l + j) put('edge', rect(0, 0, l, w), x, z0 + w / 2, 0, all); for (let z = z0 + E + l / 2; z < z1 + l; z += l + j) put('edge', rect(0, 0, w, l), a + w / 2, z, 0, all); } else { lay(k, 'border', rect(0, 0, B - j, W), th, 0, z0 + B / 2, Math.PI / 2, all, opt); lay(k, 'border', rect(0, 0, B - j, D - B), th, a + B / 2, B / 2, 0, all, opt); } }
    if (pat === 'flag') { const m = .1525, nx = 12, nz = 11, used = new Set(), sizes = [[4, 4], [6, 4], [4, 6], [4, 3], [3, 4], [4, 2], [2, 4], [3, 3], [2, 3], [3, 2], [2, 2]]; const fits = (x, z, p, q) => { if (x + p > nx || z + q > nz) return 0; for (let i = 0; i < p; i++) for (let e = 0; e < q; e++) if (used.has((x + i) + ',' + (z + e))) return 0; const right = nx - x - p, down = nz - z - q; return right !== 1 && down !== 1; };
      for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { if (used.has(x + ',' + z)) continue; const ok = sizes.filter(([p, q]) => fits(x, z, p, q)), [p, q] = ok.length ? ok[Math.min(ok.length - 1, k.rand() * k.rand() * ok.length | 0)] : [1, 1]; for (let i = 0; i < p; i++) for (let e = 0; e < q; e++) used.add((x + i) + ',' + (z + e)); const X = -nx * m / 2 + (x + p / 2) * m, Z = -nz * m / 2 + (z + q / 2) * m; put('unit', chaikin(rect(0, 0, p * m - j, q * m - j).flatMap((A, i, R) => { const C = R[(i + 1) % 4]; return [A, [mix(A[0], C[0], .04), mix(A[1], C[1], .04)], [mix(A[0], C[0], .96), mix(A[1], C[1], .96)]]; }), 0), X, Z, 0, all, { v: .16, hue: .05 }); } }
    if (pat === 'calcada') { const pts = [], s = l + j; for (let r = 0, z = s / 2; z < D; z += s, r++) for (let x = (r % 2 ? .5 : 1) * s; x < W; x += s) pts.push([x + k.between(-.16, .16) * s, z + k.between(-.14, .14) * s]); for (const P of cells(W, D, pts, j, 0)) { const m = centre(P), x = a + m[0], z = z0 + m[1], v = (z + .19 * Math.sin(x * 4.6) + 1.02) / .58, dark = v - Math.floor(v) < .42; put(dark ? 'unitB' : 'unit', P.map(q => [q[0] - m[0], q[1] - m[1]]), x, z, 0, all, { r: .007 }); } }
    if (pat === 'mud') k.add('unit', sheet((u, v) => { const x = mix(a, b, u), z = mix(z1, z0, v), n = fbm3(x * 2.2, z * 2.2, 4), e = .04 * noise3(x * 13, z * 13, 1) + .02 * noise3(x * 40, z * 40, 5), f = smooth(0, .03, x - cx - .05 + e) * smooth(0, .03, z - cz - .05 + e); return [x, .007 * n + .0015 * noise3(x * 16, z * 5, 2) - f * (th + .012) + .05 * (1 - smooth(0, .09, x - a)) ** 2 + .05 * (1 - smooth(0, .09, z - z0)) ** 2, z]; }, DETAIL > .7 ? 150 : 60, DETAIL > .7 ? 140 : 56, (u, v) => [u * W, v * D]), 0, 0, 0, { flat: 1 });
    const wall = L.surf.wall ? 'wall' : 'white', h = L.outdoor && !L.surf.wall ? .42 : 1.05, soft = L.surf.wall ? { r: .02, wob: .014, wf: 3, len: .05 } : { r: .004, wob: .0015, wf: 3 }; k.box(wall, W + .115, h + .2, .115, -.0575, h / 2 - .1, z0 - .0575, soft); if (!L.outdoor || L.surf.wall) k.box(wall, .115, h, D + .03, a - .0575, h / 2 - .20, -.015, soft);
    if (L.skirting) { const q = L.skirting / 1000, s = L.skirtWood ? 'skirt' : pat === 'grid' && L.surf.border ? 'border' : pat === 'bond' ? 'unit' : 'unit', e = L.skirtWood ? .016 : .012; if (L.skirtWood) { k.beam(s, W, q, e, 0, q / 2, z0 + e / 2, { grain: 'x', r: .004 }); k.beam(s, e, q, D - e, a + e / 2, q / 2, e / 2, { grain: 'z', r: .004 }); } else for (let x = 0; x < W - .01; x += l + j) { const g = Math.min(l, W - x); k.box(s, g, q, e, a + x + g / 2, q / 2, z0 + e / 2 + .001, { r: .0015 }); if (x < D - .01) { const f = Math.min(l, D - x); k.box(s, e, q, f, a + e / 2 + .001, q / 2, z0 + x + f / 2, { r: .0015 }); } } }
    return { r: L.outdoor ? 1.08 : 1.12, y: L.outdoor ? .02 : .12, x: 0, el: L.outdoor ? 34 : 30, sunk: .2 };
  },

  // A timber stud wall built up layer by layer and cut back in steps, so every layer shows: studs, sheathing, wrap and the outer skin
  // (painted boards, fibre cement planks, board and batten, three-coat stucco) or, seen from the room, insulation and drywall
  framewall(k, L, mode) {
    const sample = mode === 'sample', W = sample ? .44 : 1.9, H = sample ? .34 : 2.02, ret = sample ? 0 : .75, sk = L.skin, inside = sk === 'drywall' || sk === 'batt', cs = .406, sd = .089, st = .038, sh = .012, view = sample ? { r: .30, y: .17, x: -.2, el: 20 } : { r: 1.32, y: 1.0, x: -.6 };
    const tint = (v = .1) => k.tint(v, .04), side = (f) => { f(W, 1); if (ret) k.within({ ry: Math.PI / 2 }, () => f(ret, -1)); };   // f(length, dir): build one face running from the corner along -x (main) or, turned, along the return
    // the frame: studs at 406 mm, a bottom plate and a double top plate. Studs stand behind the face z = -sh
    side((len, dir) => { const X = v => -dir * v, zc = -sh - sd / 2, xs = []; for (let x = dir > 0 ? st / 2 : sd + sh + st / 2; x < len - st / 2 + .001; x += cs) xs.push(x); if (dir > 0 && len - xs[xs.length - 1] > .1) xs.push(len - st / 2);
      for (const x of xs) k.beam('stud', st, H - 3 * st, sd, X(x), st + (H - 3 * st) / 2, zc, { grain: 'y', c: tint() }); k.beam('stud', len, st, sd, X(len / 2), st / 2, zc, { grain: 'x', c: tint() }); for (const y of [H - 1.5 * st, H - .5 * st]) k.beam('stud', len, st, sd, X(len / 2), y, zc, { grain: 'x', c: tint() }); });
    const cut = (len, f, dir) => dir < 0 ? len : len * f;                                          // outer layers stop shorter on the main face, so the ones under them show
    const layer = (slot, f, z, t, o = {}) => side((len, dir) => { const l = cut(len, f, dir); k.box(slot, l, H, t, -dir * l / 2, H / 2, z + t / 2, { r: .0008, len: .2, grain: 'y', c: o.c || tint(.04) }); });
    if (inside) {                                                                                  // seen from the room: insulation between the studs, then drywall, tape and paint
      side((len, dir) => { for (let x = dir > 0 ? st : sd + sh + st; x < len - st - .05; x += cs) { const w = Math.min(cs - st, len - st - x), batt = bend(rbox(w + .004, H - 3 * st + .004, sd - .006, { r: .012, wob: .004, wf: 7, len: .04, seed: x * 9 | 0 }), (X, Y, Z) => [X, Y, Z + (Z > 0 ? .002 * Math.cos(X / w * Math.PI) : 0)]); k.add('batt', batt, -dir * (x + w / 2), st + (H - 3 * st) / 2, -sh - sd / 2 - .002, { c: tint(.06) }); } });
      if (L.surf.sheath) side((len, dir) => k.box('sheath', len, H, sh, -dir * len / 2, H / 2, -sh - sd - sh / 2, { r: .001, grain: 'y', c: tint(.04) }));
      const dw = .0127, l = W * (sk === 'drywall' ? .62 : .45), pw = 1.22; for (let x = 0; x < l; x += pw) { const w = Math.min(pw, l - x); k.box('unit', w - .002, H - .012, dw, -(x + w / 2), H / 2 + .006, -sh + dw / 2 + .0002, { r: .0012, c: tint(.025) }); if (x > 0 && L.surf.tape) k.box('tape', .055, H - .03, .0012, -x, H / 2 + .006, -sh + dw + .0008, { r: .0005, wob: .0004, wf: 9, c: tint(.02) }); }
      if (L.surf.screw) for (let x = st / 2; x < l; x += cs) for (let y = .15; y < H - .1; y += .30) k.add('screw', tube([[0, 0, 0], [0, 0, .0008]], .0045, 10), -x, y, -sh + dw + .0002, {});
      if (L.surf.coat0) k.box('coat0', l * .55, H - .02, .0015, -l * .55 / 2, H / 2 + .006, -sh + dw + .0016, { r: .0006, wob: .0003, wf: 5 }); return view;
    }
    layer('sheath', sk === 'bare' ? .5 : .94, -sh, sh); if (L.surf.paper) layer('paper', .84, 0, .0008, { c: [1, 1, 1] });
    const z0 = .0012, tz = !sample && L.surf.trim ? sk === 'falu' ? .046 : .030 : 0, e0 = tz ? .092 : 0;   // tz: thickness of the corner boards. The cladding starts beside them, e0 from the corner
    if (sk === 'bare') side((len, dir) => { const l = cut(len, .5, dir); for (let y = .25; y < H; y += .30) for (let x = st / 2; x < l; x += cs) k.add('steel', tube([[0, 0, 0], [0, 0, .001]], .0028, 8), -dir * x, y, .0002, {}); });
    if (sk === 'stucco') {                                                                         // wire lath, then scratch, brown and finish coats, each torn back further
      side((len, dir) => { const l = cut(len, .78, dir), h = H - .04; k.add('lath', sheet((a, b) => [(a - .5) * l, (b - .5) * h, 0], 8, 8, (a, b) => [a * l, b * h]), -dir * l / 2, H / 2 - .01, z0 + .001, {}); });
      if (!sample) [[.010, .9, .66], [.010, .84, .45], [.004, .8, .25]].forEach(([t, hi, at], i) => coat(k, 'coat' + i, { t, off: z0 + .0014 + [0, .010, .020][i], len: W * (1 - i * .12), ret, R: .006, wave: .0015, wf: 4, top: torn(H * hi, H * (hi - .5), at, .5, 3 + i * 7, .05) }));
      else [.010, .010, .004].forEach((t, i) => k.box('coat' + i, W * (.7 - i * .2), H * (.9 - i * .2), t, -W * (.7 - i * .2) / 2, H * (.9 - i * .2) / 2, z0 + .0014 + [0, .010, .020][i] + t / 2, { r: .002, wob: .0015, wf: 9 }));
    }
    if (sk === 'clapboard' || sk === 'fibre') {                                                    // lapped boards. Each one leans out over the top of the one below, by the thickness that board has there
      const bw = sk === 'fibre' ? .21 : .15, ex = sk === 'fibre' ? .178 : .115, tt = sk === 'fibre' ? .008 : .005, tb = sk === 'fibre' ? .008 : .016, lean = Math.atan(tt / ex);
      const board = (l, h, seed) => bend(rbox(l, h, tb, { r: .0012, len: .1, seed, grain: 'x', wob: sk === 'fibre' ? 0 : .0004, wf: 14 }), (x, y, z) => [x, y, (z + tb / 2) * mix(tb, tt, (y + h / 2) / bw) / tb]);
      side((len, dir) => { for (let r = 0, y = 0; y < H - .04; r++, y += ex) { const h = Math.min(bw, H - y), lim = dir < 0 ? len : W * (.66 - .26 * smooth(.2, 1, y / H)) + (r % 2) * .06 * W; for (let x = e0; x < lim - .01;) { const l = Math.min(lim - x, k.between(1.2, 2.4)); k.add('unit', board(l - .002, h, k.rand() * 9 | 0), -dir * (x + l / 2), y + h / 2, z0 + Math.sin(lean) * (bw - h / 2), { rx: -lean, c: tint(.03) }); x += l; } } });
    }
    if (sk === 'falu') {                                                                            // boards up the wall with battens over the gaps, rough sawn and painted
      const bw = .195, bt = .022, gap = .012, aw = .05, up = (w, h, t, x, z, i) => k.add('unit', rbox(w, h, t, { r: .0015, len: .1, seed: i % 9, grain: 'y', wob: .0006, wf: 9 }), x, h / 2 + .01, z + t / 2, { c: tint(.05) });
      side((len, dir) => { const l = cut(len, .68, dir); for (let x = e0, i = 0; x < l - .04; x += bw + gap, i++) { const w = Math.min(bw, l - x), h = (dir < 0 ? H : H - .35 * smooth(l * .5, l, x) * k.rand()) - .02; up(w, h, bt, -dir * (x + w / 2), z0, i); if (x + bw + aw / 2 < l) up(aw, h, .019, -dir * (x + bw + gap / 2), z0 + bt, i + 4); } });
    }
    if (tz) { k.beam('trim', .09 + tz, H, tz, (tz - .09) / 2 + z0, H / 2, tz / 2 + z0, { grain: 'y' }); k.beam('trim', tz, H, .09, tz / 2 + z0, H / 2, z0 - .045, { grain: 'y' }); }
    return view;
  },

  // A sloping roof on rafters over a white wall: corrugated iron on purlins, asphalt shingles or standing-seam metal on boards and felt,
  // or slates hung on battens. The covering is cut back towards the ridge so the layers under it show. The sample is a small cut of the same roof
  pitched(k, L, mode) {
    const K = L.kind, sample = mode === 'sample', tint = (v = .08, h = .03) => k.tint(v, h), wv = L.wave / 1000, dp = L.depth / 1000, [uw, ul, ut] = (L.unit || [0, 0, 0]).map(v => v / 1000), g = L.gauge / 1000, pw = L.width / 1000;
    const corr = (n, l, x, y, z) => { const w = n * wv, m = n * (DETAIL > .7 ? 10 : 6), f = d => (a, b) => [(a - .5) * w, (b - .5) * l, dp / 2 * Math.cos((a - .5) * n * Math.PI * 2) + d + .0008 * noise3(a * 3 + x, b * 3 + y, 1)], uv = (a, b) => [a * w, b * l]; k.add('unit', sheet(f(0), m, 8, uv), x, y, z + dp / 2, {}); k.add('raw', sheet((a, b) => f(-.0011)(1 - a, b), m, 8, uv), x, y, z + dp / 2, {}); };
    const screw = (x, y, z) => { k.add('steel', tube([[x, y, z], [x, y, z + .002]], .011, 12), 0, 0, 0); k.add('steel', tube([[x, y, z + .002], [x, y, z + .007]], .0055, 6), 0, 0, 0); };
    const pan = (l, x) => k.add('unit', bend(rbox(pw - .003, l, .0008, { r: .0003, len: .04, grain: 'y' }), (X, Y, Z) => [X, Y, Z + .004 * smooth(pw / 2, pw / 2 - .08, Math.abs(X)) * Math.max(0, .5 + noise3(X * 5 + x, Y * 4, 1))]), x, l / 2, .0018, { c: tint(.02) });
    const seam = (l, x) => { const h = L.rib / 1000, c = tint(.02); k.box('unit', .004, l, h, x, l / 2, h / 2, { r: .001, len: .2, grain: 'y', c }); k.box('unit', .007, l, h * .4, x + .0045, l / 2, h * .78, { r: .002, len: .2, grain: 'y', c }); };   // two edges folded over each other
    const unit = (w, h, x, y, z, lean) => k.add('unit', rbox(w, h, ut, K === 'slate' ? { r: .0015, wob: .0012, chip: .0025, wf: 22, len: .03, seed: k.rand() * 9 | 0 } : { r: .0006, len: .05, seed: k.rand() * 9 | 0 }), x, y + h / 2, z + Math.sin(lean) * (ul - h / 2) + ut / 2, { rx: -lean, rz: K === 'slate' ? k.between(-.006, .006) : 0, c: tint(.07, .02) });
    const lean = ut ? Math.atan(ut * (K === 'slate' ? 1.25 : 1.02) / g) : 0;                          // a piece rests on the ones below, so its lower edge stands up
    if (sample) {
      const S = .34, W = .44, boards = K !== 'corrugated'; ramp(k, { s: S, w: W, under: boards ? .018 : .04 }, () => {
        if (boards) { for (let i = 0; i < 3; i++) k.beam('deck', W, .112, .018, 0, .057 + i * .1135, -.009, { grain: 'x' }); k.box('felt', W, .31, .0012, 0, .155, .0006, { r: .0003 }); }
        if (K === 'corrugated') { for (const y of [.05, .29]) k.beam('timber', W, .05, .04, 0, y, -.02, { grain: 'x' }); corr(3, .34, -wv, .17, 0); corr(3, .30, wv, .19, .0014); for (const x of [-2, 0, 2]) for (const y of [.055, .29]) screw(x * wv, y, dp + .002); }
        if (K === 'seam') k.within({ x: -.02 }, () => { const cut = (x0, x1, l) => k.add('unit', bend(rbox(x1 - x0, l, .0008, { r: .0003, len: .04, grain: 'y' }), (X, Y, Z) => [X, Y, Z + .003 * smooth(.09, .03, Math.abs(X)) * Math.max(0, .5 + noise3(X * 9 + x0, Y * 8, 1))]), (x0 + x1) / 2, l / 2, .0018, { c: tint(.02) }); cut(-.18, -.0015, .25); cut(.0015, .23, S); seam(.25, 0); });
        if (K === 'asphalt') for (const [y, h, X] of [[0, .235, [-.22, .085, .222]], [g, S - g, [-.03, .222]]]) X.slice(1).forEach((x, i) => unit(x - X[i] - .006, h, (x + X[i]) / 2, y, .0012, lean));
        if (K === 'slate') { for (const y of [.03, .135, .24]) k.beam('batten', W, .04, .02, 0, y + .02, .0112, { grain: 'x' }); for (const [y, xs] of [[0, [-.112, .112]], [g, [0]], [2 * g, [.10]]]) for (const x of xs) unit(Math.min(uw, .22), Math.min(ul, S - y), x, y, .0212, lean); }
      }); return { r: .29, y: .075, z: .02, el: 30 };
    }
    const W = 1.95, S = 1.75, pitch = L.pitch * Math.PI / 180, y0 = 1.32, lim = (x, f) => S * (1 - f * smooth(-.1, W / 2, x));   // how far up the slope a layer reaches, less towards the east
    k.within({ x: 0, y: y0, z: .62, rx: pitch - Math.PI / 2 }, () => {                                 // inside: x across, y up the slope, z out of the roof
      for (let x = -W / 2 + .12; x < W / 2; x += .57) k.beam('timber', .05, S + .42, .15, x, S / 2 - .10, -.075, { grain: 'y', r: .004 });
      if (K === 'corrugated') {                                                                            // purlins across the rafters, sheets screwed to them: a full row below, one sheet of the row above
        const P = [.03, .46, .90, 1.36, 1.80]; for (const y of P) k.beam('timber', W + .06, .075, .05, 0, y, .025, { grain: 'x' });
        [[-8, 11, .46, 0], [2, 11, .46, 0], [10, 7, .46, 0], [-8, 11, 1.34, 2]].forEach(([x, n, yc, p], c) => { const z = .05 + c * .0014; corr(n, 1.04, x * wv, yc, z); for (const y of P.slice(p, p + 3)) for (let i = -(n >> 1) + 1; i < n / 2; i += 3) screw((x + i) * wv, y, z + dp + .001); });
        return;
      }
      for (let y = .02; y < S + .1; y += .147) k.beam('deck', W + .02, .143, .018, 0, y + .07, -.009, { grain: 'x', c: tint(.12, .04) });
      for (const [x0, x1, top] of [[-W / 2, .25, S * .97], [.25, W / 2, S * .70]]) k.box('felt', x1 - x0, top, .0012, (x0 + x1) / 2, top / 2, .0006, { r: .0003 });
      if (K === 'seam') for (let x = -W / 2, l = lim(x, .45); ; x += pw) { const last = x + pw > W / 2 + .01, next = last ? l : lim(x + pw / 2, .45); seam(Math.max(l, next), x); if (last) break; l = next; pan(l, x + pw / 2); }
      const n = K === 'slate' ? { gap: .004, z: .0262, top: .3, f: .62 } : { gap: .006, z: .0012, top: .4, f: .5 };
      if (K === 'slate') for (let y = .03; y < Math.min(S, lim(-W / 2, .6)); y += g) k.beam('batten', W, .05, .025, 0, y, .0137, { grain: 'x' });
      if (ut) for (let r = 0, y = 0; y < S - ul * n.top; r++, y += g) for (let x = -W / 2 - (r % 2) * uw / 2; x < W / 2; x += uw + (K === 'slate' ? n.gap : 0)) { const p = Math.max(x, -W / 2), w = Math.min(x + uw - (K === 'slate' ? 0 : n.gap), W / 2) - p; if (w > .04 && y + ul < lim(x + uw / 2, n.f) + .02) unit(w, ul, p + w / 2, y, n.z, lean); }
    });
    stub(k, 'white', W - .06, y0 - .02, .36, 0, .22); return { r: 1.35, y: 1.34, up: 1 };
  },

  // A window set in a plastered wall: aluminium sliders behind a painted grille, a wooden lattice (pinjra), a sliding sash,
  // a casement with louvred shutters, or a triple-glazed timber and aluminium window. In the sample it stands alone, small or cut
  window(k, L, mode) {
    const K = L.kind, sample = mode === 'sample', ow = sample ? .44 : 1.0, oh = sample ? .40 : 1.25, sill = sample ? K === 'sash' ? .043 : 0 : .62, tint = (v = .05) => k.tint(v, .02), A = -ow / 2, B = ow / 2, face = .085;   // face = front of the wall
    const bar = (slot, x0, y0, x1, y1, d, z, o = {}) => k.box(slot, Math.abs(x1 - x0), Math.abs(y1 - y0), d, (x0 + x1) / 2, sill + (y0 + y1) / 2, z, { r: .0012, len: .06, grain: Math.abs(x1 - x0) > Math.abs(y1 - y0) ? 'x' : 'y', c: o.c || tint(), ...o });
    const frame = (slot, x0, y0, x1, y1, w, d, z, o) => { bar(slot, x0, y0, x1, y0 + w, d, z, o); bar(slot, x0, y1 - w, x1, y1, d, z, o); bar(slot, x0, y0 + w, x0 + w, y1 - w, d, z, o); bar(slot, x1 - w, y0 + w, x1, y1 - w, d, z, o); };
    const glass = (x0, y0, x1, y1, z, t = .005) => k.box('glass', x1 - x0, y1 - y0, t, (x0 + x1) / 2, sill + (y0 + y1) / 2, z, { r: .0005, len: .3, flat: 1 });
    if (K === 'grille') {
      frame('frame', A, 0, B, oh, .045, .07, 0); for (const [i, z] of [[0, -.014], [1, .014]]) { const x0 = i ? -.02 : A + .04, x1 = i ? B - .04 : .02; frame('frame', x0, .04, x1, oh - .04, .035, .022, z); glass(x0 + .03, .07, x1 - .03, oh - .07, z); }
      const gz = .058, y2 = oh * .66; frame('grille', A + .002, .002, B - .002, oh - .002, .025, .006, gz); for (const y of [oh * .33, y2]) bar('grille', A + .02, y - .012, B - .02, y + .012, .006, gz);
      for (let x = A + .11; x < B - .06; x += .11) { bar('grille', x - .006, .02, x + .006, oh - .02, .006, gz - .0045); if (Math.round((x - A) / .11) % 2 && x + .11 < B - .03) k.add('grille', tube(Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 12; return [x + .055 + Math.cos(a) * .055, y2 + .012 + Math.sin(a) * .055, gz]; }), .004, 6), 0, sill, 0, {}); }
      for (const x of [A + .014, B - .014]) for (const y of [.09, oh - .09]) k.add('grille', tube([[x, sill + y, .03], [x, sill + y, gz]], .006, 8));   // lugs that hold it to the frame
    }
    if (K === 'pinjra') {                                                                                // strips crossing at 60 degrees make a lattice of triangles and stars
      const fw = .07; frame('timber', A, 0, B, oh, fw, .07, 0); bar('timber', A + fw, oh / 2 - .025, B - fw, oh / 2 + .025, .06, 0);
      for (const [y0, y1] of [[fw, oh / 2 - .025], [oh / 2 + .025, oh - fw]]) { const x0 = A + fw, x1 = B - fw, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, sp = .055, R = Math.hypot(x1 - x0, y1 - y0) / 2 + sp;
        [0, Math.PI / 3, -Math.PI / 3].forEach((ang, f) => { for (let o = -R; o <= R; o += sp) { const nx = -Math.sin(ang), ny = Math.cos(ang), px = cx + nx * o, py = cy + ny * o, dx = Math.cos(ang), dy = Math.sin(ang); let t0 = -9, t1 = 9;
          for (const [p, d, lo, hi] of [[px, dx, x0, x1], [py, dy, y0, y1]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) t0 = 9; continue; } const a = (lo - p) / d, b = (hi - p) / d; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); }
          if (t1 - t0 < .02) continue; const len = t1 - t0, mx = px + dx * (t0 + t1) / 2, my = py + dy * (t0 + t1) / 2; k.add('strip', rbox(len, .011, .018 - f * .002, { r: .0012, len: .05, grain: 'x' }), mx, sill + my, (f - 1) * .006, { rz: ang, c: tint(.06) }); } }); }
    }
    if (K === 'sash') {                                                                                  // a box frame and two sashes of six panes. The upper one runs in front, so rain falls clear; the lower one is pushed up behind it
      frame('timber', A, 0, B, oh, .065, .12, 0); const mid = oh / 2, lift = .14 * oh / 1.25, x0 = A + .062, x1 = B - .062;
      [[mid - .02, oh - .063, .0225], [.063 + lift, mid + .02 + lift, -.0225]].forEach(([y0, y1, z]) => { frame('timber', x0, y0, x1, y1, .045, .045, z); glass(x0 + .04, y0 + .04, x1 - .04, y1 - .04, z, .004);
        for (const f of [1 / 3, 2 / 3]) bar('timber', mix(x0, x1, f) - .010, y0 + .044, mix(x0, x1, f) + .010, y1 - .044, .028, z); bar('timber', x0 + .044, (y0 + y1) / 2 - .010, x1 - .044, (y0 + y1) / 2 + .010, .027, z); });
      k.box('brass', .05, .012, .022, 0, sill + mid + .026 + lift, -.0225, { r: .004 }); for (const x of [-ow * .22, ow * .22]) k.box('brass', .06, .014, .014, x, sill + .085 + lift, -.052, { r: .005 }); k.box('timber', ow + .12, .042, .17, 0, sill - .021, .03, { r: .004, grain: 'x' });
    }
    if (K === 'shutter') {
      const leaf = (dir, w, h) => {                                                                      // hinged at x = 0, its outer side at z = 0
        const X = (a, b) => dir > 0 ? [a, b] : [-b, -a], [x0, x1] = X(0, w), parts = h > .8 ? [[.05, h / 2 - .025], [h / 2 + .025, h - .05]] : [[.05, h - .05]];
        frame('shutter', x0, 0, x1, h, .05, .032, -.016); if (parts[1]) bar('shutter', x0 + .05, h / 2 - .025, x1 - .05, h / 2 + .025, .032, -.016);
        for (const [a, b] of parts) { const n = Math.round((b - a) / .031), p = (b - a) / n; for (let i = 0; i < n; i++) k.add('shutter', rbox(w - .096, .042, .007, { r: .002, grain: 'x' }), (x0 + x1) / 2, sill + a + (i + .5) * p, -.016, { rx: -.72, c: tint() }); }   // slats fall outwards
        for (const y of [h * .12, h * .88]) { const [a, b] = X(-.004, Math.min(.17, w * .5)); k.box('iron', b - a, .024, .004, (a + b) / 2, sill + y, .0018, { r: .001 }); k.add('iron', tube([[0, sill + y - .025, .002], [0, sill + y + .025, .002]], .007, 10)); }
      };
      if (sample) { lean(k, { z: -.06, ry: -.15, tilt: .2, d: .032, w: .24 }, () => k.within({ x: -.17 }, () => leaf(1, .34, .42))); return { r: .30, y: .19, el: 16 }; }
      frame('timber', A, 0, B, oh, .055, .07, 0); for (const s of [-1, 1]) { const [x0, x1] = s < 0 ? [A + .05, -.001] : [.001, B - .05]; frame('timber', x0, .05, x1, oh - .05, .05, .045, -.004); glass(x0 + .045, .095, x1 - .045, oh - .095, -.004, .004); for (const f of [1 / 3, 2 / 3]) bar('timber', x0 + .049, oh * f - .011, x1 - .049, oh * f + .011, .03, -.004); }
      for (const [x, s, open] of [[A, 1, -2.4], [B, -1, .65]]) { k.within({ x, z: face + .034, ry: open }, () => leaf(s, ow / 2 - .003, oh)); for (const y of [oh * .12, oh * .88]) k.box('iron', .012, .05, .05, x - s * .004, sill + y - .045, face + .014, { r: .002 }); }
    }
    if (K === 'triple') {
      const fw = .078, fd = .092, sd = .078, sw = .075, zi = -fd / 2 - .012, panes = [.010, -.010, -.030], c = [1, 1, 1];   // the glass unit: 4 mm panes, 16 mm apart
      if (sample) {                                                                                      // a cut corner: both skins, the sash and the three panes, each cut a little shorter than the next
        const W = .36, H = .34, a = -W / 2, s = a + fw - .016, y = fw - .016, g = s + sw - .012, h = y + sw - .012, L2 = (slot, x0, y0, x1, y1, w, d, z, f = 'beam') => { k[f](slot, x1 - x0, w, d, (x0 + x1) / 2, y0 + w / 2, z, { grain: 'x', r: .0015 }); k[f](slot, w, y1 - y0 - w, d, x0 + w / 2, (y0 + w + y1) / 2, z, { grain: 'y', r: .0015 }); };
        L2('timber', a, 0, a + W, H, fw, fd, 0); L2('frame', a, 0, a + W, H, .056, .006, fd / 2 + .003, 'box'); L2('timber', s, y, a + W - .02, H - .02, sw, sd, zi + sd / 2); L2('frame', s + .006, y + .006, a + W - .02, H - .02, sw - .010, .006, zi + sd + .003, 'box');
        panes.forEach((z, i) => glass(g, h, a + W - .11 + i * .035, H - .11 + i * .035, z, .004)); [0, -.020].forEach((z, i) => L2('spacer', g + .001, h + .001, a + W - .112 + i * .035, H - .112 + i * .035, .014, .016, z, 'box')); return { r: .27, y: .16, el: 14 };
      }
      frame('timber', A, 0, B, oh, fw, fd, 0); frame('frame', A, 0, B, oh, .056, .006, fd / 2 + .003, { c });
      k.within({ x: A + fw - .016, z: zi, ry: .5 }, () => { const w = ow - 2 * fw + .032, y0 = fw - .016, y1 = oh - y0; frame('timber', 0, y0, w, y1, sw, sd, sd / 2); frame('frame', .006, y0 + .006, w - .006, y1 - .006, sw - .010, .006, sd + .003, { c });
        for (const z of panes) glass(sw - .012, y0 + sw - .012, w - sw + .012, y1 - sw + .012, z - zi, .004); for (const z of [0, -.020]) frame('spacer', sw - .011, y0 + sw - .011, w - sw + .011, y1 - sw + .011, .014, .016, z - zi, { c }); k.add('frame', tube([[w - .035, sill + oh / 2, 0], [w - .035, sill + oh / 2, -.04], [w - .035, sill + oh / 2 - .11, -.045]], .008, 10)); });
    }
    if (sample) return { r: .32, y: .22, el: 14 };
    openWall(k, 'white', 1.9, 2.05, .23, -.03, [A, B, sill, sill + oh]); return { r: 1.25, y: 1.05, x: 0 };
  },

  // A heavy double door of raised panels with carved rosettes, iron studs and a ring, one leaf open, in a plastered wall
  door(k, L, mode) {
    const d = .065, tint = () => k.tint(.06, .03), hill = (t, c, w) => Math.max(0, 1 - ((t - c) / w) ** 2);
    const rose = (R, n) => relief(R, n, 14, (t, A) => .005 * hill(t, .93, .07) + .011 * smooth(.15, .32, t) * smooth(.88, .62, t) * (.2 + .8 * Math.abs(Math.cos(A * 4)) ** .8) + (t < .2 ? .012 * Math.sqrt(1 - (t / .2) ** 2) : 0)), big = rose(.105, 64), stud = relief(.011, 12, 3, t => .007 * Math.sqrt(1 - t * t));
    const leaf = (dir, w, h, rails, ring) => {                                                           // hinged at x = 0, its front at z = 0; rails = heights of the cross pieces between foot and head
      const st = w > .4 ? .10 : .07, rl = st * 1.05, X = v => dir * v, b = (x0, y0, x1, y1) => k.beam('timber', x1 - x0, y1 - y0, d, X((x0 + x1) / 2), (y0 + y1) / 2, -d / 2, { grain: x1 - x0 > y1 - y0 ? 'x' : 'y', r: .003 }), R = [0, ...rails, h - rl];
      b(0, 0, st, h); b(w - st, 0, w, h); for (const y of R) b(st, y, w - st, y + rl);
      for (let i = 1; i < R.length; i++) { const y0 = R[i - 1] + rl, y1 = R[i], pw = w - 2 * st, ph = y1 - y0, n = Math.max(1, Math.round(ph / pw / 1.1));
        k.add('timber', bend(rbox(pw + .01, ph + .01, .036, { r: .004, len: .02, grain: 'y' }), (x, y, z) => [x, y, z + (z > 0 ? .012 * smooth(0, .035, Math.min(pw / 2 - Math.abs(x), ph / 2 - Math.abs(y))) : 0)]), X(w / 2), (y0 + y1) / 2, -.032, { c: tint() });
        for (let q = 0; q < n; q++) k.add('timber', pw > .24 ? big : rose(.075, 48), X(w / 2), y0 + (q + .5) * ph / n, -.003, { c: tint() }); }
      const m = Math.round((h - .10) / .19); for (let i = 0; i <= m; i++) for (const x of [st / 2, w - st / 2]) k.add('iron', stud, X(x), .05 + i * (h - .10) / m, -.0004);
      if (ring) { const [x, y, q] = ring, r = q * .36; k.add('iron', relief(r, 20, 4, t => .006 * (1 - t ** 4)), X(x), y, 0); k.add('iron', tube([[-.008, 0, 0], [-.008, 0, .020], [.008, 0, .020], [.008, 0, 0]], .004, 8), X(x), y, 0); k.add('iron', tube(Array.from({ length: 29 }, (_, i) => { const a = i / 28 * Math.PI * 2; return [Math.sin(a) * q, Math.cos(a) * q - q, 0]; }), q * .11, 8, false), X(x), y + .004, .013); }
    };
    if (mode === 'sample') { lean(k, { x: .02, z: -.05, ry: -.14, tilt: .28, d, w: .26 }, () => k.within({ x: -.18 }, () => leaf(1, .36, .42, [], [.325, .245, .036]))); k.beam('timber', .20, .035, .075, -.12, .0175, .16, { ry: .35, grain: 'x' }); return { r: .33, y: .17, el: 20 }; }
    const dw = 1.15, dh = 2.15, w = .472, h = 1.975, rails = [.70, 1.42]; openWall(k, 'white', 1.9, 2.45, .30, -.05, [-dw / 2, dw / 2, 0, dh]);
    for (const s of [-1, 1]) k.beam('timber', .10, dh, .16, s * (dw / 2 - .05), dh / 2, 0, { grain: 'y' }); k.beam('timber', dw - .2, .12, .16, 0, dh - .06, 0, { grain: 'x' }); k.beam('timber', dw - .2, .05, .18, 0, .025, 0, { grain: 'x' }); const small = rose(.036, 40); for (let i = -3; i <= 3; i++) k.add('timber', small, i * .13, dh - .06, .0795, { c: tint() });
    k.within({ x: -.475, y: .052, z: .068 }, () => { leaf(1, w, h, rails, [w - .05, 1.02, .055]); k.beam('timber', .05, h, .022, w, h / 2, .011, { grain: 'y', r: .006 }); }); k.within({ x: .475, y: .052, z: .068, ry: .7 }, () => leaf(-1, w, h, rails));
    return { r: 1.35, y: 1.2, x: 0 };
  },

  // A blind of thin split reeds tied with thread and edged with cloth, half rolled up, hung from a pole over an opening
  blind(k, L, mode) {
    const rw = .0042, gap = .0012, loop = (R, x, y, z) => k.add('tie', tube(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * Math.PI * 2; return [0, Math.cos(a) * R, Math.sin(a) * R]; }), .0018, 5, false), x, y, z);
    const mat = (w, h, roll, rp) => {                                                                      // hangs down from y = 0, the underside of a pole of radius rp; roll = how much is rolled up at the bottom
      const n = Math.floor(h / (rw + gap)), hang = Math.floor(n * (1 - roll)); if (roll < .45) k.box('mat', w, hang * (rw + gap), .005, 0, -hang * (rw + gap) / 2, 0, { r: .001, len: .1, grain: 'x' });   // from far away single reeds make false stripes, so there they are drawn
      else for (let i = 0; i < hang; i++) k.add('reed', tube([[-w / 2, 0, 0], [w / 2, 0, 0]], rw / 2 * k.between(.85, 1.1), 5, false), 0, -i * (rw + gap) - .004, .002 * noise3(i * .3, 1, 2), { c: k.tint(.12, .05) });
      const yb = -hang * (rw + gap), R = Math.max(.014, Math.sqrt((n - hang) * (rw + gap) * rw / Math.PI) + .006); k.add('reed', tube([[-w / 2, 0, 0], [w / 2, 0, 0]], R, 18, true), 0, yb - R, R * .4, { c: k.tint(.08, .04) });
      for (const x of [-w / 2 + .012, w / 2 - .012]) k.box('cloth', .025, .02 - yb, .006, x, yb / 2 - .01, 0, { r: .002, grain: 'y' }); k.box('cloth', w, .04, .007, 0, -.02, 0, { r: .002, grain: 'x' });
      for (let x = -w / 2 + .012, m = Math.round(w / .24); x < w / 2; x += (w - .024) / m) loop(rp + .003, x, rp, 0);
      for (let x = -w / 2 + .12; x < w / 2 - .08; x += w / 6) k.box('tie', .002, -yb, .0055, x, yb / 2, 0, { r: .0006 }); for (const x of [-w / 3, w / 3]) { k.add('tie', tube([[0, 0, .004], [0, yb - 2 * R + .004, R * .4 + R * .55]], .0016, 5), x, 0, 0); loop(R + .002, x, yb - R, R * .4); }
    };
    if (mode === 'sample') { k.within({ y: .32, z: -.02 }, () => mat(.44, .30, .45, .015)); k.box('timber', .54, .03, .03, 0, .335, -.02, { grain: 'x' }); for (const x of [-.255, .255]) { k.box('timber', .03, .32, .03, x, .16, -.02, { grain: 'y' }); k.box('timber', .03, .03, .20, x, .015, -.02, { grain: 'z' }); } return { r: .33, y: .17, el: 14 }; }
    openWall(k, 'white', 1.9, 2.4, .35, -.05, [-.65, .65, 0, 2.0]); const y = 2.06, z = .165; pole(k, 'timber', [[-.82, y, z], [.82, y, z]], .022); for (const x of [-.76, .76]) k.add('steel', tube([[x, y - .027, .11], [x, y - .027, z + .02], [x, y + .008, z + .028]], .005, 8));
    k.within({ y: y - .022, z }, () => mat(1.42, 1.92, .42, .022)); return { r: 1.3, y: 1.15, x: 0 };
  },

  // Stones fitted by hand in rough courses: bedded in mortar, or dry with upright stones along the top
  rubble(k, L, mode) {
    const S = L.size / 1000, g = L.joint / 1000, dry = L.dry, rock = (w, h, d, o) => rbox(w, h, d, { r: dry ? .007 : .014, wob: dry ? .008 : .012, wf: 8, chip: .012, len: .024, seed: k.rand() * 99 | 0, ...o }), col = () => ({ c: k.tint(.2, .07) });
    if (mode === 'sample') { const f = dry ? .55 : 1, e = dry ? 1.2 : 1; for (const [w, h, d, x, z, ry] of [[.23, .12, .16, -.13, .05, .3], [.17, .095, .13, .12, .11, -.5], [.19, .10, .14, .10, -.10, .15], [.08, .05, .07, .25, .02, .8], [.06, .04, .05, -.02, .17, .2]]) k.add('unit', rock(w * e, h * f, d * e), x, h * f / 2 - .002, z, { ry, ...col() }); k.add('unit', rock(.16 * e, .08 * f, .13 * e), .07, .134 * f, -.10, { ry: -.35, rz: .04, ...col() }); if (dry) k.add('unit', rock(.22, .045, .14), .08, .115, -.10, { ry: .2, ...col() }); return { r: .30, y: .07 }; }
    const H = dry ? 1.10 : 1.98, T = dry ? .48 : .40, len = 1.95, ret = .80, dug = dry ? .05 : .014; let y = 0, c = 0, top = [len, ret];
    while (y < H - .08) {
      let h = k.between(...(dry ? [.17, .27] : [.24, .33])); if (H - y - h < .13) h = H - y; const q = [k.between(.36, .46), k.between(.22, .28)], [a, b] = c % 2 ? q : [q[1], q[0]], s = smooth(.1, 1, y / H), lm = len * (1 - (dry ? .22 : .45) * s) + k.between(-.05, .05), lr = ret * (1 - .3 * s), e = dry ? .09 * (y + h / 2) / H : 0; top = [lm, lr];
      k.add('unit', rock(a, h - g, b), -a / 2 - e, y + h / 2, -b / 2 - e, col());
      // mortar: stones as they came, fitted together. Dry: flat stones stacked, wide ones over narrow ones
      const face = (sg, from, to) => { const w = to - from - g, rows = Math.max(1, Math.round(h / (S * .72))), cols = Math.max(1, Math.round(w / (S * 1.15))), pts = [], list = [], v = () => k.between(-.006, .006);
        if (dry) for (let x = 0; x < w - .03;) { let q = k.between(.17, .36), n = h > .2 ? k.pick([2, 3, 3]) : k.pick([1, 2, 2]), yy = 0; if (w - x - q < .10) q = w - x; for (let i = 0; i < n; i++) { const t = i === n - 1 ? h - yy : h / n * k.between(.75, 1.25), s = q > .22 && k.rand() < .5 ? k.between(.35, .65) * q : 0; for (const [a, b] of s ? [[0, s], [s, q]] : [[0, q]]) { const c = k.between(.006, .016), X0 = x + a + g / 2, X1 = x + b - g / 2, Y0 = yy + g / 2, Y1 = yy + t - g / 2; list.push([[X0 + c, Y0 + v()], [X1 - c, Y0 + v()], [X1 + v(), Y0 + c], [X1 + v(), Y1 - c], [X1 - c, Y1 + v()], [X0 + c, Y1 + v()], [X0 + v(), Y1 - c], [X0 + v(), Y0 + c]]); } yy += t; } x += q; }
        else { for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) pts.push([(i + .5 + (rows > 1 ? r % 2 ? .22 : -.22 : 0) + k.between(-.2, .2)) * w / cols, (r + .5 + k.between(-.2, .2)) * h / rows]); list.push(...cells(w, h, pts, g, 1, 1.3).map(P => chaikin(P))); }
        for (const P of list) { const m = centre(P), d = k.between(.12, .17); k.add('unit', prism(P.map(p => [sg * (p[0] - m[0]), m[1] - p[1]]), d, { r: dry ? .007 : .012, bump: dry ? .010 : .013, bf: 8, seed: k.rand() * 99 }), sg * (from + g + m[0]), y + m[1], k.between(-.007, .010) - d - e, { rx: Math.PI / 2, ...col() }); } };
      face(-1, a, lm); k.within({ ry: Math.PI / 2 }, () => face(1, b, lr)); k.within({ ry: Math.PI, z: -T }, () => face(1, T, lm)); k.within({ ry: -Math.PI / 2, x: -T }, () => face(-1, T, lr));
      const w = lm - .10, D = T - 2 * (dug + e), f = { r: .004, wob: .004, wf: 16, len: .06 }; k.box('joint', w, h + .003, D, -w / 2 - dug - e, y + h / 2, -T / 2, f); k.box('joint', D, h + .003, lr - .1 - T / 2, -T / 2, y + h / 2, -(lr - .1 + T / 2) / 2, f); k.add('unit', rock(.17, h * .75, .16), -lm + .07, y + h * .42, -T / 2, { ry: k.rand(), ...col() }); y += h; c++;
    }
    for (const [along, lim] of [[1, top[0]], [0, top[1]]]) for (let s = along ? .05 : T * .8; s < lim - .06;) { const t = dry ? k.between(.055, .10) : k.between(.12, .2), hh = dry ? k.between(.18, .26) : k.between(.05, .08), D = dry ? T - .15 : k.between(.11, .15), q = dry ? 0 : k.between(-.08, .08); k.add('unit', along ? rock(t, hh, D) : rock(D, hh, t), along ? -(s + t / 2) : -T / 2 + q, H + hh / 2 - .015, along ? -T / 2 + q : -(s + t / 2), { ...(dry ? along ? { rz: k.between(.10, .22) } : { rx: k.between(.08, .2) } : { ry: k.rand() * 3 }), ...col() }); s += t * (dry ? 1.04 : 1.1); }
    return dry ? { r: 1.22, y: .62, x: -.6 } : { r: 1.35, y: .95, x: -.55 };
  },

  // A reinforced concrete slab cast on two walls and running out over them as a sunshade, with one edge left unfinished: bars stick out
  rcslab(k, L, mode) {
    const t = .125, sp = .15, d = .010, bar = (x0, x1, y, z, along) => k.add('bar', tube(along === 'x' ? [[x0, y, z], [x1, y, z]] : [[z, y, x0], [z, y, x1]], d / 2, 7), 0, 0, 0, {});
    if (mode === 'sample') { const w = .32, D = .26; k.box('unit', w, t, D, 0, t / 2, 0, { r: .003, wob: .002, wf: 9, chip: .004, len: .03 }); for (let z = -D / 2 + .04; z < D / 2; z += sp) bar(-w / 2 - .06, w / 2 + .05, .03, z, 'x'); for (let x = -w / 2 + .05; x < w / 2; x += sp) bar(-D / 2 - .05, D / 2 + .06, .03 + d, x, 'z'); return { r: .30, y: .07 }; }
    const W = 1.9, D = 1.6, y0 = 1.45, a = -W / 2, b = W / 2, z0 = -D / 2, z1 = D / 2, open = .32;     // the east strip is left as bars only
    k.box('white', .23, y0, D - .45, a + .115, y0 / 2, z0 + (D - .45) / 2, { r: .004, wob: .0015, wf: 3 }); k.box('white', W - .2, y0, .23, -.1, y0 / 2, z0 + .115, { r: .004, wob: .0015, wf: 3 });
    const sx = b - open; k.box('unit', sx - a, t, D, (a + sx) / 2, y0 + t / 2, 0, { r: .004, wob: .003, wf: 6, len: .06 });
    for (let z = z0 + .05; z < z1; z += sp) bar(a + .03, b - .02, y0 + .025, z, 'x'); for (let x = a + .05; x < b; x += sp) bar(z0 + .03, z1 - .03, y0 + .025 + d, x, 'z');
    for (let x = a + .05; x < b - open + .2; x += sp) { const pts = [[x, y0 + .025 + d, z0 + .05], [x, y0 + .095, z0 + .25], [x, y0 + .095, z0 + .55], [x, y0 + .025 + d, z0 + .75]]; k.add('bar', tube(pts, d / 2, 7), 0, 0, 0, {}); }
    for (const x of [sx + .3, b - .05]) k.box('board', .02, .14, D, x, y0 + .06, 0, { r: .002, grain: 'z' }); k.box('board', open, .02, D, sx + open / 2, y0 - .01, 0, { r: .002, grain: 'x' });
    for (let z = z0 + .1; z < z1; z += .5) k.beam('timber', .07, y0 - .02, .07, sx + open / 2, (y0 - .02) / 2, z, { grain: 'y' });
    return { r: 1.3, y: 1.0, x: 0, el: 14 };
  },

  // A flat roof on beams between two walls: steel tees with brick tiles between them (tiron), shallow brick arches between steel joists
  // (jack arch) or round timbers with reed matting and mud. The layers above are cut back so each one shows
  beamroof(k, L, mode) {
    const K = L.kind, sample = mode === 'sample', tint = (v = .1) => k.tint(v, .04), brick = (slot, w, h, d, x, y, z, o = {}) => k.add(slot, rbox(w, h, d, { r: .004, wob: .0012, chip: .002, wf: 13, len: .04, seed: k.rand() * 9 | 0 }), x, y, z, { c: tint(), ...o }), side = { ry: Math.PI / 2 };
    const reeds = (x0, x1, y, z0, z1) => { for (let x = x0; x < x1; x += .0095) k.add('reed', tube([[x, y, z0 + k.rand() * .01], [x, y + .002 * Math.sin(x * 40), (z0 + z1) / 2], [x, y, z1 - k.rand() * .01]], .0045, 5, sample), 0, 0, 0, { c: tint(.15) }); };
    // a brick arch .85 m from joist to joist, seen along z, its feet at y0; part = how much of it is there, from the left
    const arch = (len, y0, part = 1, fill = 0) => {
      const a = .365, f = .09, R = (a * a + f * f) / 2 / f, hw = Math.asin(a / R), C = y0 + .012 + f - R, n = 10, m = Math.round(n * part), s1 = hw * (2 * m / n - 1), on = (r, s) => [Math.sin(s) * r, C + Math.cos(s) * r], line = (r, p, q) => Array.from({ length: 21 }, (_, i) => on(r, mix(p, q, i / 20))), yk = on(R + .106, hw)[1], y1 = y0 + .009;
      k.add('joint', cutout(outline([[-.42, yk], [-.42, y1], [-.387, y1], ...line(R + .004, -hw, s1), ...(part < 1 ? [] : [[.387, y1], [.42, y1], [.42, yk]]), ...line(R + .106, s1, -hw)]), len - .008, .0008), 0, 0, .004, {});
      for (let i = 0; i < m; i++) { const s = hw * ((2 * i + 1) / n - 1), [X, Y] = on(R + .055, s); for (let z = i % 2 ? -.1165 : 0; z < len - .03; z += .233) { const p = Math.max(z, 0), q = Math.min(z + .225, len); brick('tile', 2 * hw * R / n - .008, .11, q - p, X, Y, (p + q) / 2, { rz: -s }); } }
      if (fill) k.add('fill', cutout(outline([[-.36, y0 + fill], ...line(R + .109, -Math.asin(.36 / (R + .109)), hw), [.42, yk], [.49, yk], [.49, y0 + fill]]), len - .03, .002), 0, 0, .015, {});
    };
    if (sample) {
      if (K === 'reed') { for (const z of [-.12, .12]) pole(k, 'pole', [[-.21, .046, z], [0, .048, z + .006], [.21, .046, z - .004]], .046); reeds(-.18, .19, .0975, -.19, .20); for (const z of [-.12, .12]) k.add('tie', tube([[-.185, .1025, z], [.19, .1025, z]], .0025, 5), 0, 0, 0); k.box('mud', .20, .055, .30, -.07, .127, -.02, { r: .016, wob: .009, wf: 11, len: .02 }); return { r: .30, y: .07 }; }
      if (K === 'tiron') { const [l, w, h] = L.tile.map(v => v / 1000); k.within({ z: -.03, ry: -.12 }, () => { k.add('iron', tee(.42, .065, .06, .008), 0, 0, 0); for (const [x, s, d] of [[-.10, -1, l * .8], [.06, -1, l * .8], [-.02, 1, l * .8]]) brick('tile', w, h, d, x, .005 + h / 2, s * (.006 + d / 2), { rx: s * .008 / d }); k.box('mud', .22, .05, .16, -.03, h + .034, -.12, { r: .014, wob: .008, wf: 11, len: .02 }); }); return { r: .27, y: .04, el: 28 }; }
      k.within({ x: .24, z: -.12 }, () => { k.add('iron', ibeam(.23, .15, .075, .009), -.425, 0, .115, side); arch(.225, 0, .4); k.beam('board', .05, .055, .23, -.10, .0275, .115, { grain: 'z' }); }); return { r: .28, y: .08, el: 14, az: 20 };
    }
    const W = 1.9, D = K === 'jack' ? 1.94 : 1.7, y0 = 1.25, wt = .23, sx = W / 2 - wt, z0 = -D / 2, z1 = D / 2, wall = (s, h, d, z) => k.box('white', wt, h, d, s * (W / 2 - wt / 2), h / 2, z, { r: .004, wob: .0015, wf: 3, len: .12 });   // walls east and west; the roof spans between them along x
    wall(-1, y0, D, 0); if (K !== 'tiron') wall(1, y0, D, 0);
    if (K === 'tiron') {                                                                                    // on the east a steel girder on two short walls, so you can look under
      const [l, w, h] = L.tile.map(v => v / 1000), sp = l + .012; for (const s of [-1, 1]) wall(1, y0 - .2, .23, s * (D / 2 - .115)); k.add('iron', ibeam(D, .2, .1, .011), W / 2 - wt / 2, y0 - .2, 0, side);
      for (let z = z0 + .05; z < z1; z += sp) { k.add('iron', tee(W - .06, .065, .06, .008), 0, y0, z); if (z + l < z1 + .01) for (let x = -sx; x < sx - w / 2; x += w + .006) brick('tile', w, h, l - .002, x + w / 2, y0 + .008 + h / 2, z + sp / 2); }
      const ym = y0 + .008 + h; k.box('mud', 2 * sx, .075, D - .5, 0, ym + .0375, z0 + (D - .5) / 2, { r: .01, wob: .006, wf: 5, len: .1 });
      for (let z = z0; z < z1 - .95; z += .152 + .008) for (let x = -sx - (Math.round(z / .16) % 2) * .15; x < sx; x += .305 + .008) { const xa = Math.max(x, -sx), xb = Math.min(x + .305, sx); if (xb - xa > .05) brick('top', xb - xa, .038, .152, (xa + xb) / 2, ym + .094, z + .076); }
    }
    if (K === 'jack') { for (const z of [-.85, 0, .85]) k.add('iron', ibeam(W - .06, .15, .075, .009), 0, y0, z); for (const [z, fill] of [[-.425, .24], [.425, 0]]) k.within({ x: -sx, z, ry: Math.PI / 2 }, () => arch(2 * sx, y0, 1, fill)); for (const x of [-.4, .4]) k.add('steel', tube([[x, y0 + .05, -.87], [x, y0 + .05, .87]], .008, 8), 0, 0, 0); }
    if (K === 'reed') {
      for (let z = z0 + .1; z < z1; z += .34) pole(k, 'pole', [[-W / 2 + .03, y0 + .05, z], [0, y0 + .045 + .01 * k.rand(), z + k.between(-.02, .02)], [W / 2 - .03, y0 + .05, z + k.between(-.03, .03)]], q => .058 * (1 - .15 * q));
      const ry = y0 + .105; reeds(-sx, sx, ry, z0, z1); for (let z = z0 + .1; z < z1; z += .34) k.add('tie', tube([[-sx, ry + .005, z], [sx, ry + .005, z]], .003, 5), 0, 0, 0);
      k.box('mud', 2 * sx, .09, D - .55, 0, ry + .048, z0 + (D - .55) / 2, { r: .02, wob: .012, wf: 4, len: .05 }); k.box('mud', 2 * sx - .3, .05, D - 1.0, -.15, ry + .116, z0 + (D - 1.0) / 2, { r: .015, wob: .008, wf: 5, len: .05 });
    }
    return { r: 1.3, y: 1.1, x: 0, el: 22 };
  },

  // Layers on a roof slab, each cut back a little further than the one below
  topping(k, L, mode) {
    const s = mode === 'sample', W = s ? .40 : 1.9, D = s ? .32 : 1.7, dx = s ? .055 : .24, dz = s ? .045 : .20, a = -W / 2 + (s ? .02 : 0), z0 = -D / 2; let y = 0, n = 0; const last = L.layers.length - 1;
    for (const [i, q] of L.layers.entries()) {
      const t = q.t / 1000, X = a + W - dx * n, Z = z0 + D - dz * n, o = { r: q.rough ? .008 : .002, len: s ? .02 : .06, wob: q.rough ? .005 : .0008, wf: q.rough ? 11 : 9 }, area = [a, X, z0, Z];
      if (q.unit) { const [l, w] = q.unit.map(v => v / 1000), j = q.joint / 1000, e = i === last ? 1 : 0; if (j > .003) k.box('bed', X - a - .012, t - .003, Z - z0 - .012, (a + X) / 2 - .006, y + (t - .003) / 2, (z0 + Z) / 2 - .006, { r: .002, wob: .001, len: .05 }); for (let r = 0, z = z0 + w / 2; z < Z + w; z += w + j, r++) for (let x = a + (r % 2 ? 0 : l / 2); x < X + l; x += l + j) if (!e || (x < X && z < Z)) lay(k, q.slot, rect(0, 0, l, w), t, x, z, 0, [a, X + e * l * .4, z0, Z + e * w * .3], { r: q.slot === 'tile' ? .004 : .001, bump: q.slot === 'tile' ? .0025 : 0, y: y + t + (q.slot === 'tile' ? k.between(-.001, .001) : 0), v: q.slot === 'tile' ? .13 : .03 }); }
      else if (q.pour && !s) { const [l, w] = q.pour.map(v => v / 1000); for (let x = a; x < X - .01; x += l) for (let z = z0; z < Z - .01; z += w) { const g = Math.min(l, X - x) - .006, f = Math.min(w, Z - z) - .006; k.box(q.slot, g, t, f, x + g / 2, y + t / 2, z + f / 2, { ...o, r: .003 }); } }
      else if (t < .004) k.add(q.slot, sheet((u, v) => { const x = mix(a, X, u), z = mix(Z, z0, v), e = .004 * noise3(x * 26, z * 26, i); return [x + (u > .99 ? e : 0), y + t + .0006 * noise3(x * 9, z * 9, 3) + .001 * Math.max(0, noise3(x * 5, z * 22, 7)), z + (v < .01 ? e : 0)]; }, 40, 36, (u, v) => [u * W, v * D]), 0, 0, 0, {});
      else k.box(q.slot, X - a, t, Z - z0, (a + X) / 2, y + t / 2, (z0 + Z) / 2, o);
      y += t; if (t > .004 || i === 1) n++;
    }
    if (s) return { r: .33, y: y / 2, el: 26 };
    k.box('white', W + .115, .62, .115, a + W / 2 - .0575, .31, z0 - .0575, { r: .006, wob: .0015, wf: 3 }); k.box('white', .115, .62, D + .03, a - .0575, .31, -.015, { r: .006, wob: .0015, wf: 3 }); const X1 = W - dx * (n - 1), q = .085, cove = [[0, 0], [q, 0]]; for (let i = 1; i < 6; i++) { const A = i / 6 * Math.PI / 2; cove.push([q * (1 - Math.sin(A)) + .004, q * (1 - Math.cos(A)) + .004]); } cove.push([0, q]); k.add('bed', cutout(outline(cove), X1, .0005), a + X1, y - .001, z0 - .001, { ry: -Math.PI / 2 }); k.add('bed', cutout(outline(cove), D - dz * (n - 1), .0005), a - .001, y - .001, z0);
    return { r: 1.12, y: .16, el: 32 };
  },

  // A screen of pierced blocks between two plastered piers. It throws its pattern on the floor behind
  jaliwall(k, L, mode) {
    const s = L.unit[0] / 1000 - .004, d = L.unit[2] / 1000, p = (L.unit[0] + L.joint) / 1000, petal = L.motif === 'petal', f = petal ? .022 : .010, b = petal ? .017 : .011, R = s / 2 - f / 2 - (petal ? .001 : 0), sq = q => [[-q, -q], [q, -q], [q, q], [-q, q]], frame = (() => { const o = outline(sq(s / 2)); o.holes.push(new THREE.Path(sq(s / 2 - f).reverse().map(q => new THREE.Vector2(...q)))); return cutout(o, d, .0025); })();
    const half = arc(R, b, 0, Math.PI, d - .003), q1 = arc(R, b, 0, Math.PI / 2, d - .003), q2 = arc(R, b, Math.PI / 2, Math.PI, d - .003), dot = petal ? cutout(outline(chaikin(sq(.030), 2)), d + .004, .003) : null;
    const block = (x, y, z, o = {}) => { const c = k.tint(petal ? .05 : .14, petal ? .02 : .06), at = { c, uv: [k.rand(), k.rand()], ...o }; k.within({ x, y, z, ...o }, () => { k.add('unit', frame, 0, 0, 0, at.uv ? { c, uv: at.uv } : {}); if (petal) { for (let i = 0; i < 4; i++) k.add('unit', half, [0, R, 0, -R][i], [-R, 0, R, 0][i], .0015 + (i % 2) * .0004, { rz: i * Math.PI / 2, c, uv: at.uv }); k.add('unit', dot, 0, 0, -.002, { c, uv: at.uv }); } else { const e = s / 2 - .004; k.add('unit', half, 0, -e, .0015, { c, uv: at.uv }); k.add('unit', q1, -e, -.004, .0019, { c, uv: at.uv }); k.add('unit', q2, e, -.004, .0019, { c, uv: at.uv }); k.add('unit', half, 0, e - .003 - R * .06, .0011, { c, uv: at.uv }); } }); };
    if (mode === 'sample') { const q = petal ? 1 : 0; block(q ? -.02 : -.12, s / 2 * Math.cos(.28) + .003, -.09, { rx: -.28, ry: .14 }); if (!q) { block(.10, s / 2 + .002, -.05, { ry: -.25 }); } else block(.02, .001, .10, { rx: -Math.PI / 2, rz: -.2 }); return { r: petal ? .34 : .30, y: petal ? .12 : .10 }; }
    const n = petal ? 5 : 7, w = n * p, y0 = .26, D = .23, P = .17, zz = -D / 2 - d / 2; for (let i = 0; i < n; i++) for (let q = 0; q < n; q++) block(-P - (i + .5) * p, y0 + (q + .5) * p, zz + k.between(-.0015, .0015));
    for (let i = 1; i < n; i++) { k.box('joint', .008, w, d * .7, -P - i * p, y0 + w / 2, zz + d / 2, { r: .0005 }); k.box('joint', w, .008, d * .7, -P - w / 2, y0 + i * p, zz + d / 2, { r: .0005 }); }
    const W = w + 2 * P, o = { r: .010, wob: .0025, wf: 3, len: .10 }; k.box('white', W + .04, y0, D + .02, -W / 2, y0 / 2, -D / 2, o); for (const x of [-P / 2, -W + P / 2]) k.box('white', P, w + .01, D, x, y0 + w / 2, -D / 2, o); k.box('white', W + .10, .11, D + .08, -W / 2, y0 + w + .055, -D / 2, { ...o, r: .006 });
    return { r: 1.36, y: .97, x: -W / 2, d: 3.0, z: -.25 };
  },

  // A ceiling seen from below: gypsum tiles in a grid hung on wires, painted boards between timber beams, or pressed tin on furring strips.
  // One tile is out of its place to show what holds the others up
  ceiling(k, L, mode) {
    const K = L.kind, tint = (v = .04) => k.tint(v, .02);
    const tin = (slot, s, o) => {                                                                         // a pressed sheet, its good side at z = 0 facing +z. The folds are darker, as old paint is
      const half = [0, .03, .06, .09, .12, .15, .18, .21, .24, .285, .33, .42, .445, .47, .55, .575, .60, .72, .75, .78, .91, .94, .97, 1], M = [...half.slice(1).reverse().map(v => -v), ...half].filter((v, i) => DETAIL > .7 || i % 2 || Math.abs(v) > .4), n = M.length - 1, step = smooth, e = (x, y) => { const m = Math.max(Math.abs(x), Math.abs(y)) / (s / 2), r = Math.hypot(x, y) / (s / 2), A = Math.atan2(y, x); return .007 * step(.97, .91, m) * step(.72, .78, m) + .005 * step(.60, .55, m) * step(.42, .47, m) + .010 * step(.33, .24, r) * step(.05, .12, r) * (.35 + .65 * Math.abs(Math.cos(A * 4))) + .008 * step(.08, .04, r); };
      const at = a => M[Math.round(a * n)] * s / 2, f = d => (a, b) => [at(a), at(b), e(at(a), at(b)) + d], uv = (a, b) => [at(a), at(b)], g = sheet(f(0), n, n, uv), q = .0015; g.s = []; for (let i = 0; i < g.p.length; i += 3) { const x = g.p[i], y = g.p[i + 1]; g.s.push(1 - .5 * Math.min(1, Math.hypot(e(x + q, y) - e(x - q, y), e(x, y + q) - e(x, y - q)) / q / .8)); }
      k.add(slot, g, 0, 0, 0, o); k.add('raw', sheet((a, b) => f(-.0008)(1 - a, b), n, n, uv), 0, 0, 0, {});
    };
    const board = (w, h) => { k.beam('timber', w, h, .022, 0, h / 2, -.0115, { grain: 'x' }); k.box('panel', w - .002, h - .002, .0008, 0, h / 2, 0, { r: .0003, flat: 1 }); };   // painted on one side
    if (mode === 'sample') {
      if (K === 'gypsum') { k.within({ z: -.03, ry: -.12 }, () => { k.add('grid', tee(.42, .032, .024, .0015), 0, 0, 0); for (const [w, d, x, s] of [[.38, .19, 0, -1], [.24, .19, -.07, 1]]) k.box('panel', w, .012, d, x, .0078, s * (d / 2 + .002), { r: .001, rx: s * .0075, c: tint(.015) }); k.add('steel', tube([[.15, .022, .004], [.15, .032, .004], [.15, .036, 0], [.15, .13, 0]], .002, 6), 0, 0, 0); k.add('steel', tube([[.15, .022, .004], [.15, .021, 0], [.15, .024, -.004], [.15, .036, -.002]], .002, 6), 0, 0, 0); }); return { r: .29, y: .06 }; }
      if (K === 'tin') { lean(k, { x: -.02, z: -.04, ry: -.12, tilt: .45, d: .002, w: .26 }, () => k.within({ y: .152 }, () => tin('panel', .30, {}))); k.within({ x: .17, y: .001, z: .11, rx: -Math.PI / 2, rz: .3 }, () => tin('raw', .13, {})); return { r: .28, y: .10, x: .02 }; }
      lean(k, { z: -.05, ry: -.12, tilt: .42, d: .023, w: .30 }, () => board(.40, .28)); return { r: .27, y: .12 };
    }
    const W = 1.9, D = 1.7, a = -W / 2, z0 = -D / 2, z1 = D / 2, Y = 2.6, top = K === 'gypsum' ? .36 : .02, wall = (w, d, x, z) => k.box('white', w, Y + top, d, x, (Y + top) / 2, z, { r: .004, wob: .0015, wf: 3, len: .12 });
    wall(W + .115, .115, -.0575, z0 - .0575); wall(.115, D, a - .0575, 0); k.box('concrete', W + .115, .12, D + .115, -.0575, Y + top + .06, -.0575, { r: .004, len: .15 });
    if (K === 'gypsum') {
      const p = .6; for (let x = a + .35; x < W / 2; x += p) k.add('grid', tee(D, .032, .024, .0015), x, Y, 0, { ry: Math.PI / 2 }); for (let z = z0 + p; z < z1; z += p) k.add('grid', tee(W, .032, .024, .0018), 0, Y, z); for (const z of [z0 + p, z0 + 2 * p]) for (let x = a + .35; x < W / 2; x += p) k.add('steel', tube([[x, Y + .03, z], [x, Y + top, z]], .0016, 6), 0, 0, 0);
      k.box('grid', W, .024, .002, 0, Y + .012, z0 + .001, { r: .0004 }); k.box('grid', .002, .024, D, a + .001, Y + .012, 0, { r: .0004 });
      const X = [a, a + .35, a + .95, a + 1.55, W / 2], Z = [z0, z0 + p, z0 + 2 * p, z1]; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const w = X[i + 1] - X[i] - .005, d = Z[j + 1] - Z[j] - .005; if (i === 2 && j === 1) k.box('panel', w, .012, d, X[i] + w / 2 + .24, Y + .042, Z[j] + d / 2 - .12, { r: .001, len: .1, ry: .35, c: tint(.015) }); else k.box('panel', w, .012, d, (X[i] + X[i + 1]) / 2, Y + .0078, (Z[j] + Z[j + 1]) / 2, { r: .001, len: .1, c: tint(.015) }); }
    }
    if (K === 'naqqashi') {
      const p = .36; k.beam('timber', W, .0195, D, 0, Y + .0102, 0, { grain: 'x', r: .001 }); for (let x = a + .045; x < W / 2; x += p + .09) {   // one drawing fills the width between two beams
        k.beam('timber', .09, .14, D, x, Y - .07, 0, { grain: 'z', r: .006 }); if (x + .045 + p > W / 2) break; const c = x + .045 + p / 2; k.add('panel', sheet((u, v) => [(u - .5) * p, 0, v * D], 9, 30, (u, v) => [u * p, v * D]), c, Y, z0, { flat: 1 });
        for (let z = z0 + p; z < z1; z += p) k.box('line', p, .010, .020, c, Y - .005, z, { r: .003, grain: 'x' }); for (const s of [-1, 1]) k.box('line', .010, .010, D, c + s * (p / 2 - .005), Y - .005, 0, { r: .003, grain: 'z' }); }
    }
    if (K === 'tin') {
      const s = .61; for (let z = z0 + .03; z < z1; z += .305) k.beam('timber', W, .019, .064, 0, Y + .0105, z, { grain: 'x' });
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const x = a + i * s, z = z0 + j * s; if (z + s > z1 + .14) continue; const loose = i === 2 && j === 1; k.within({ x: x + (loose ? s : s / 2), y: Y - .0005, z: z + s / 2, rx: Math.PI / 2 }, () => loose ? k.within({ ry: .5 }, () => k.within({ x: -s / 2 }, () => tin('raw', s - .002, {}))) : tin('panel', s - .002, { c: tint(.01) })); }
    }
    return { r: 1.08, y: Y - .14, x: -.08, z: -.05, el: -38, lamp: [0, 1.2, .5], exp: 1.2 };
  },

  // A slice through the bottom of a house: concrete bed, stepped brick, damp course, wall. With salt: the back half has no damp course
  footing(k, L, mode) {
    const [l, w, h] = [.228, .109, .076], j = .010, H = h + j, u = { r: .004, wob: .002, chip: .003, wf: 13 }, one = (x, y, z, ry, s = 'unit', o) => k.add(s, rbox(l, h, w, { ...u, len: .02, seed: k.rand() * 9 | 0, ...o }), x, y, z, { ry, c: k.tint() });
    if (mode === 'sample') { one(-.16, h / 2, .10, .3); if (L.salt) one(.13, h / 2, .11, -.35, 'eaten', { wob: .008, chip: .014, r: .012, wf: 16 }); k.box('unit', .30, .06, .22, .03, .03, -.12, { ...u, len: .03 }); k.box('dpc', .28, .038, .21, .03, .080, -.12, { r: .003, wob: .001, len: .03 }); k.box('bitumen', .281, .003, .211, .03, .101, -.12, { r: .001, wob: .0006 }); k.box('unit', .20, .055, .20, .07, .131, -.125, { ...u, len: .03 }); return { r: .30, y: .07 }; }
    const D = 1.15, cx = -.10, y0 = .10, G = .70, half = L.salt ? .55 : D, wd = [.72, .72, .605, .605, .49, .49, ...Array(8).fill(l)], yd = y0 + wd.length * H, T = .040, all = [...wd, ...Array(7).fill(l)];
    k.box('lean', .90, y0, D + .05, cx, y0 / 2, .02 - D / 2, { r: .012, wob: .006, wf: 12, len: .05 });
    all.forEach((W, c) => {
      const y = y0 + c * H + (c >= wd.length ? T + .004 : 0), across = c % 2 === 0, bx = across ? l : w, bz = across ? w : l, nx = Math.max(1, Math.round((W + j) / (bx + j))), pw = (W + j) / nx, nz = Math.round((D + j) / (bz + j)), pz = (D + j) / nz, wall = W === l;
      for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const f = (b ? '' : 'Z') + (a === nx - 1 ? 'X' : '') + (a ? '' : 'x') + (b === nz - 1 ? 'z' : '') + (!a || a === nx - 1 ? 'Y' : ''), z = -(b + .5) * pz + j / 2, bad = L.salt && y > G - .05 && y < 1.75 && -z > half; if (f) k.add(bad ? 'eaten' : 'unit', rbox(pw - j, h, pz - j, { ...u, ...(bad ? { wob: .007, chip: .010, r: .010, wf: 16, len: .03 } : { len: .08 }), seed: k.rand() * 9 | 0, faces: f }), cx - W / 2 + (a + .5) * pw - j / 2 - (bad && a === nx - 1 ? k.between(.002, .016) : 0), y + h / 2, z, { c: k.tint(.13, .05) }); }
      k.box('joint', W - .010, H + .001, D - .010, cx, y + H / 2 - .002, -D / 2, { r: .001, wob: .0008, wf: 24, len: .1 });
    });
    k.box('dpc', l + .012, T, half, cx, yd + T / 2 - .004, -half / 2 + .003, { r: .002, wob: .001 }); k.box('bitumen', l + .016, .005, half + .004, cx, yd + T - .002, -half / 2 + .005, { r: .001, wob: .0006 }); if (L.salt) k.box('joint', l - .012, T, D - half, cx, yd + T / 2 - .004, -(D + half) / 2, { r: .001, wob: .002 });
    // earth: filled inside up to the floor; outside the trench is still open at the front
    const E = (w, h, d, x, z, o = {}) => k.add('soil', bend(rbox(w, h, d, { r: .012, wob: .016, wf: 7, len: .045 }), (x, y, z) => [x + (o.slope || 0) * (y / h + .5) * smooth(0, -w / 2, x), y, z]), x, h / 2, z, { flat: 1 });
    const x0 = -.98, x1 = .92, fl = yd + T - .115; E(cx - x0, fl, D - .05, (cx + x0) / 2, -D / 2 - .012); E(x1 - cx, G, D - .55, (x1 + cx) / 2, -(D + .5) / 2); E(.34, G - .02, .52, x1 - .17, -.29, { slope: .10 });
    const fw = cx - l / 2 - x0; k.box('lean', fw, .075, D - .08, x0 + fw / 2, fl + .0375, -D / 2 - .02, { r: .003, wob: .002, wf: 14, len: .06 }); k.box('dpc', fw, .038, D - .12, x0 + fw / 2, fl + .094, -D / 2 - .04, { r: .003, wob: .0006 });
    // plaster outside, from the damp course up; it has fallen off where the salt climbs
    const xf = cx + l / 2, yt = y0 + all.length * H + T, skin = (z0, z1, lo) => k.add('coat0', sheet((a, b) => { const z = mix(z0, z1, a), y1 = yt - .10 - .5 * smooth(-.22, -.02, z) + .03 * fbm3(z * 9, 2, 1), yb = Math.min(y1, lo(z)), e = Math.min(a, 1 - a) * (z0 - z1), t = Math.min(1, Math.min(b, 1 - b) / .03, z0 > -.1 ? 1 : e / .004); return [xf + .014 * t + .002 * fbm3(z * 3, b * 4, 2) - .001, mix(yb, y1, b), z]; }, DETAIL > .7 ? 90 : 40, DETAIL > .7 ? 40 : 16, (a, b) => [a * (z0 - z1), b * .8]), 0, 0, 0, {});
    skin(-.03, -D + .01, z => L.salt && -z > half - .05 ? mix(yd + .04, 1.80 + .04 * fbm3(z * 11, 5, 5), smooth(half - .05, half + .06, -z)) : yd + T + .006);
    return { r: 1.32, y: .97, x: -.03, z: -.45, az: 34, el: 13, d: 2.7, lamp: [1.0, 2.15, .9] };
  },

  // A ground floor slab cut open at its edge: soil, gravel, stiff foam, plastic film, the slab with its steel mesh, and a brick wall on top.
  // The foam stands against the edge (and lies under the whole slab when `under` is set). Towards the back each layer stops shorter than the one below
  slabedge(k, L, mode) {
    const f = L.foam / 1000, under = !!L.under, rod = (a, b) => k.add('bar', tube([a, b], .005, 7), 0, 0, 0);
    if (mode === 'sample') {
      k.within({ ry: -.25, z: -.02 }, () => {
        k.box('foam', .34, f, .24, 0, f / 2, 0, { r: .0015, len: .04 }); k.box('film', .27, .0015, .238, -.034, f + .0008, 0, { r: .0003 }); k.box('slab', .17, .075, .234, -.083, f + .039, 0, { r: .004, wob: .0015, wf: 14, len: .03 });
        for (const z of [-.06, .06]) rod([-.1, f + .036, z], [.10, f + .036, z]); rod([.05, f + .0455, -.11], [.05, f + .0455, .11]);
      }); return { r: under ? .28 : .25, y: f * .8 };
    }
    const len = 1.9, D = 1.5, t = under ? .14 : .10, zE = .42, zN = zE - D, g = under ? f : 0, edge = under ? 0 : .28, top = t - .15, back = z => clamp((zE - .4 - z) / (D - .4), 0, 1) ** 1.3, low = z => edge * smooth(zE - .50, zE - .32, z);   // y = 0 is the underside of the slab; the ground outside lies 150 mm below the floor
    const layer = (slot, h, y, e, cut, f2) => k.add(slot, bend(rbox(len, h, D, { r: .002, len: .06, grain: 'x' }), (X, Y, Z) => { Z += (zE + zN) / 2; return [(X / len + .5) * (len + e - cut * back(Z)) - len, f2(Y + y, Z), Z]; }, 1), 0, 0, 0, {});
    k.box('soil', len - .008, .62 + top, D + .616, -len / 2, (top - .62) / 2, (zN + .004 + zE + .62) / 2, { r: .006, wob: .0015, wf: 7, len: .07 });
    k.box('gravel', len + .002, .12, D - edge - .06, .001 - len / 2, -g - .06, (zN + zE - edge - .06) / 2, { r: .003, wob: .0008, wf: 12, len: .06 }); k.box('foam', len + .004, .50 + t, f, .002 - len / 2, (t - .50) / 2, zE + f / 2, { r: .001, len: .1 });
    if (under) for (let z = zE, r = 0; z > zN + .1; z -= .45, r++) { const X = r % 2 ? [-.003, .3, .9, 1.5, len] : [-.003, .6, 1.2, 1.8, len], d = Math.min(.45, z - zN); X.slice(1).forEach((x, i) => k.box('foam', x - X[i] - .002, f, d - .002, -(x + X[i]) / 2, -f / 2, z - d / 2, { r: .0015, len: .1, c: k.tint(.07, .01) })); }
    layer('film', .004, 0, .006, .45, (y, z) => y - low(z) - .003); layer('slab', t + edge, (t - edge) / 2, .004, .85, (y, z) => y < 0 ? y / (edge || 1) * Math.max(.003, low(z)) : y);
    for (let z = zE - .10; z > zN; z -= .2) rod([.1 - len, .045, z], [-.03 - .45 * back(z), .045, z]); for (let x = -.1; x > -1; x -= .2) { let z = zE - .1; while (z > zN + .04 && .45 * back(z) < -x - .03) z -= .02; rod([x, .055, zE - .06], [x, .055, z]); }
    k.within({ x: -.62, y: t, z: zE }, () => brickwork(k, { L: .229, W: .114, H: .076, j: .010, bond: 'english', len: 1.25, ret: 0, h: .60, end: .30, slot: 'brick', unit: { r: .004, wob: .002, chip: .003, wf: 13, len: .1 } }));
    k.box('coat0', len - .55, t - top + .08, .012, -.55 - (len - .55) / 2, (t - .02 + top - .10) / 2, zE + f + .006, { r: .003, wob: .001, wf: 6, len: .1 });   // render on the foam, below the bricks: a strip stays open so termites can be seen
    return { r: 1.22, y: .10, x: -.80, z: .1, az: 52, el: 20, sunk: .62, lamp: [.45, 1.5, 1.3] };
  },

  // A timber frame filled between its members: braced Kashmiri dhajji with stones in mud, or a European oak frame with wattle and clay,
  // brick and lime plaster. Some panels are left open so the filling shows. The sample is one corner of the frame
  timberframe(k, L, mode) {
    const dh = L.kind === 'dhajji', sample = mode === 'sample', T = dh ? .11 : .16, bw = dh ? .09 : .16, W = sample ? (dh ? .40 : .46) : 1.9, H = sample ? .35 : 2.1, y0 = sample ? 0 : dh ? .30 : .35, tint = (v = .1) => k.tint(v, .04);
    const posts = sample ? [0] : dh ? [0, .60, 1.20, W - bw] : [0, 1.2], h1 = sample ? H : H - bw, up = { r: .006, wob: .002, wf: 5 };                                // posts: the east side of each one, going west
    // a plate with the outline p, its front at z, t thick
    const plate = (slot, p, z, t, o = {}) => k.add(slot, prism(p.map(q => [q[0], -q[1]]), t, { r: .004, base: true, ...o }), 0, 0, z - t, { rx: Math.PI / 2, ...o });
    // lay a timber w wide from (x0, y0) to (x1, y1) across the panels P: draws what lies inside them and gives back what is left
    const cross = (P, xa, ya, xb, yb, w) => P.flatMap(p => { const a = Math.atan2(yb - ya, xb - xa), mx = (xa + xb) / 2, my = (ya + yb) / 2, q = clipTo(p, rect(mx, my, 9, w, a)), c = Math.sin(a), s = -Math.cos(a); if (!q) return [p];
      k.within({ x: mx, y: my, rz: a - Math.PI / 2 }, () => k.add('timber', prism(q.map(([x, y]) => [(x - mx) * c + (y - my) * s, (x - mx) * s - (y - my) * c]), T - .002, { r: .004, base: true }), 0, 0, .001 - T, { rx: Math.PI / 2, c: tint() }));
      return [-1, 1].map(e => clipTo(p, rect(mx - e * Math.sin(a) * (w / 2 + 4.5), my + e * Math.cos(a) * (w / 2 + 4.5), 9, 9, a))).filter(r => r && area2(r) > .0008); });
    const stones = (p, z, t, slot = 'unit', size = .085) => { plate('joint', p, z - .010, t - .010); const xs = p.map(q => q[0]), ys = p.map(q => q[1]), a = Math.min(...xs), b = Math.min(...ys), w = Math.max(...xs) - a, h = Math.max(...ys) - b, pts = Array.from({ length: Math.max(3, w * h / size / size) }, () => [k.rand() * w, k.rand() * h]), room = shrink(p, .006);
      for (const c of cells(w, h, pts, .012, 2)) { const q = clipTo(c.map(v => [v[0] + a, v[1] + b]), room); if (!q || area2(q) < size * size * .08) continue; const m = centre(q); k.add(slot, prism(chaikin(chaikin(q.map(v => [v[0] - m[0], m[1] - v[1]])).filter((_, i) => i % 2 || k.rand() < .5)), .035, { r: .007, bump: .008, bf: 18, seed: k.rand() * 50 }), m[0], m[1], z - .037 + k.between(-.003, .002), { rx: Math.PI / 2, c: k.tint(.14, .05) }); } };
    const fill = (p, kind) => {
      const xs = p.map(q => q[0]), ys = p.map(q => q[1]), a = Math.min(...xs), e = Math.max(...xs), b = Math.min(...ys), t = Math.max(...ys), torn = (f, s) => [[a, b], [e, b], ...Array.from({ length: 41 }, (_, i) => [mix(e, a, i / 40), b + (t - b) * f + Math.min(.045, (t - b) * .15) * fbm3(i * .16, s, 1) + .0025 * noise3(i * .9, s, 2)])];   // the lower part of a panel, with a broken edge
      if (kind === 'stone') return stones(p, -.004, T - .008); if (kind === 'coat') { plate('joint', p, -.018, T - .022); return plate('coat0', p, -.002, .020, { r: .005, bump: .003, bf: 5 }); }
      if (kind === 'brick') { plate('joint', p, -.012, T - .016); const m = centre(p), R = shrink(p, .004); return herring(.215, .065, .012, Math.hypot(e - a, t - b) / 2, Math.PI / 4, (x, z, ry) => { const q = clipTo(rect(m[0] + x, m[1] + z, .215, .065, -ry), R); if (!q || area2(q) < .0006) return; const c = centre(q); k.add('unit', prism(q.map(v => [v[0] - c[0], c[1] - v[1]]), .05, { r: .004, bump: .003, bf: 30, seed: k.rand() * 9 }), c[0], c[1], -.056, { rx: Math.PI / 2, c: k.tint(.13, .05) }); }); }
      for (let x = a + .06; x < e; x += .11) k.add('wattle', tube([[x, b - .01, -T / 2], [x + .004, t + .01, -T / 2]], .011, 7), 0, 0, 0, { c: tint(.15) });
      for (let y = mix(b, t, .5), r = 0; y < t - .004; y += .0165, r++) k.add('wattle', tube(Array.from({ length: Math.ceil((e - a) / .055) + 1 }, (_, i) => { const x = Math.min(e, a - .01 + i * .055); return [x, y + .003 * noise3(x * 9, r, 1), -T / 2 + .015 * Math.cos(((x - a - .06) / .11 + r) * Math.PI)]; }), .0078, 6), 0, 0, 0, { c: tint(.2) });   // hazel woven round the staves
      for (const [slot, f, s, z, d] of [['joint', .70, 3, -.022, T - .044], ['coat0', .42, 8, -.004, .020]]) k.add(slot, cutout(outline(torn(f, s)), d, .003), 0, 0, z - d);
    };
    k.within({ y: y0 }, () => {
      for (const y of sample ? [bw / 2] : [bw / 2, H - bw / 2]) k.beam('timber', W, bw, T, -W / 2, y, -T / 2, { grain: 'x', ...up }); for (const x of posts) k.beam('timber', bw, h1 - bw, T, -x - bw / 2, (h1 + bw) / 2, -T / 2, { grain: 'y', ...up });
      if (!dh) for (const x of posts) for (const y of sample ? [bw * .7] : [bw * .7, H - bw * .7]) k.add('timber', tube([[-x - bw / 2, y, -.01], [-x - bw / 2 + .001, y, .009]], .011, 9), 0, 0, 0, { c: [.7, .68, .66] });   // oak pegs
      [...posts, ...(posts.at(-1) + bw < W - .01 ? [W] : [])].slice(1).forEach((x, i) => {
        let P = [[[-x, bw], [-posts[i] - bw, bw], [-posts[i] - bw, h1], [-x, h1]]]; const [[xa], [xb]] = P[0];
        if (sample) { if (dh) P = cross(P, xb, bw - .02, xa + .05, h1 + .05, .055); return P.forEach((p, n) => fill(p, dh ? (centre(p)[1] > .24 ? 'coat' : 'stone') : 'wattle')); }
        if (dh) { for (const y of [.73, 1.37]) P = cross(P, xa, y, xb, y, .06); P.sort((p, q) => centre(p)[1] - centre(q)[1]).forEach((p, q) => { const b = Math.min(...p.map(v => v[1])), t = Math.max(...p.map(v => v[1])), s = (i + q) % 2; cross([p], xa, s ? b : t, xb, s ? t : b, .055).forEach(r => fill(r, i + q > 2 || i === 2 ? 'stone' : 'coat')); }); return; }
        if (i === 0) P = cross(P, xa + .06, bw, xb - .16, h1, .14); for (const y of [.78, 1.40]) P = cross(P, xa, y, xb, y, .13); P.sort((p, q) => centre(p)[1] - centre(q)[1]).forEach((p, q) => fill(p, i ? ['coat', 'brick', 'wattle'][q] : 'coat'));
      });
    });
    if (sample) return { r: .30, y: H * .48, x: -W / 2, el: 18 };
    const d = T + .12, foot = dh ? 'unit' : 'foot'; k.within({ z: .06 }, () => stones([[-W - .04, 0], [.05, 0], [.05, y0], [-W - .04, y0]], 0, d, foot, .17)); k.within({ x: .05, z: .06, ry: Math.PI / 2 }, () => stones([[.004, 0], [d - .004, 0], [d - .004, y0 - .002], [.004, y0 - .002]], .002, .05, foot, .15));
    return { r: 1.38, y: 1.21, x: -.95 };
  },

  // Brick wall with a pair of timbers laid right round it every few courses
  laced(k, L, mode) {
    const [l, w, h] = L.unit.map(v => v / 1000), j = L.joint / 1000, u = { r: .006, wob: .003, chip: .005, wf: 12 }, B = [.105, .088], one = (x, y, z, ry) => k.add('unit', rbox(l, h, w, { ...u, len: .02, seed: k.rand() * 9 | 0 }), x, y, z, { ry, c: k.tint() });
    if (mode === 'sample') { one(-.14, h / 2, .10, .3); one(-.10, h / 2, -.09, .05); one(-.13, h * 1.5 + .001, -.09, .12); k.beam('timber', .36, B[1], B[0], .17, B[1] / 2, .0, { ry: .5, len: .03, wob: .002, chip: .004 }); return { r: .31, y: .06 }; }
    const n = 7, lift = n * (h + j) + B[1] + j, lens = [1.95, 1.78, 1.52, 1.26], ret = .80;
    lens.forEach((len, i) => { const y0 = i * lift; brickwork(k, { L: l, W: w, H: h, j, bond: 'english', len, ret: ret - i * .05, h: n * (h + j) - j, end: .10, unit: { ...u, len: .1 }, rake: .006, y0, tilt: .006, dirt: i ? 0 : .3 });
      if (i === 3) return; const y = y0 + n * (h + j) + B[1] / 2, a = lens[i + 1] + k.between(.16, .24), t = { wob: .002, chip: .003, len: .09, r: .005 }; for (const z of [-B[0] / 2 + .003, -l + B[0] / 2]) k.beam('timber', a + k.between(-.08, .06), B[1], B[0], -a / 2 + .003, y, z, { ...t, grain: 'x' }); for (const x of [-B[0] / 2 + .003, -l + B[0] / 2]) k.beam('timber', B[0], B[1], ret - B[0] - .02, x, y - .001, -B[0] - (ret - B[0] - .02) / 2, { ...t, grain: 'z' });
      for (let x = .55; x < a; x += .55) k.beam('timber', .08, B[1] * .9, l, -x, y, -l / 2, { grain: 'z', ...t }); k.box('joint', a - .12, B[1] + j, l - .02, -(a - .12) / 2, y, -l / 2, { r: .001, wob: .001, wf: 20 }); k.box('joint', l - .02, B[1] + j, ret - .1, -l / 2, y, -(ret - .1) / 2 - .05, { r: .001 }); });
    return { r: 1.35, y: .95, x: -.55 };
  },

  // Earth rammed in lifts between boards, on a brick foot, under a brick cap
  rammed(k, L, mode) {
    const T = .38, lay = (w, h, d, x, y, z, o = {}, f) => { for (const c of 'xXYzZ') { const i = 'xXyYzZ'.indexOf(c), b = rbox(w, h, d, { r: .008, wob: .005, wf: 7, chip: .006, len: .035, faces: c, ...o }); k.add('unit', f ? bend(b, f) : b, x, y, z, { uv: [x + z, y - i * .091], c: o.c }); } };
    if (mode === 'sample') { lay(.26, .19, .17, -.06, .095, -.02, { chip: .014, r: .014, len: .014 }); k.add('unit', rbox(.09, .05, .07, { r: .012, wob: .012, wf: 16, chip: .01, len: .012 }), .17, .024, .10, { ry: .5 }); k.add('unit', rbox(.06, .035, .05, { r: .01, wob: .01, wf: 20, len: .012 }), .21, .017, -.03, { ry: 1.2 }); return { r: .29, y: .09 }; }
    const F = 4 * .086, len = 1.95, ret = .80, lh = .44, n = 3; brickwork(k, { L: .228, W: .109, H: .076, j: .010, bond: 'english', len, ret, h: F, end: .02, T: .228, slot: 'foot', unit: { r: .004, wob: .002, chip: .003, wf: 13, len: .1 }, dirt: .4 }); k.box('joint', len - .1, F, T - .2, -(len - .1) / 2 - .02, F / 2 - .002, -T / 2 - .02, { r: .002, wob: .002 }); k.box('joint', T - .05, F, ret - .1, -T / 2 - .01, F / 2 - .002, -ret / 2, { r: .002, wob: .002 });
    for (let i = 0; i < n; i++) { const y = F + i * lh, s = .014 * i, a = len - .06 - i * .22, b = ret - .03 - i * .06, c = k.tint(.05, .02), torn = q => (x, Y, z) => { const e = smooth(-.18, -.5, x / q); return [x + e * Math.min(1, q * .8) * (.16 * (Y / lh + .5) + .05 * fbm3(Y * 7, z * 7, i)), Y, z]; };
      lay(a, lh - .004, T - s, -a / 2 - s / 2 - .01, y + lh / 2, -T / 2 - .01, { c }, torn(a)); k.within({ ry: Math.PI / 2 }, () => lay(b - T, lh - .004, T - s, (b + T) / 2, y + lh / 2, -T / 2 - .01 - .0005, { c }, (x, Y, z) => { const q = torn(b - T)(-x, Y, z); return [-q[0], q[1], q[2]]; })); }
    const y = F + n * lh, cap = (lim, f) => { for (let s = 0; s < lim; s += .119) f(s + .055); }, a = len - .06 - (n - 1) * .22 - .22, b = ret - .03 - (n - 1) * .06 - .05, br = (w, d, x, yy, z, o) => k.box('cap', w, .05, d, x, yy, z, { r: .004, wob: .002, chip: .004, wf: 13, len: .05, c: k.tint(.14, .05), ...o });
    k.box('joint', a, .022, T + .03, -a / 2 + .02, y + .010, -T / 2 - .01, { r: .003, wob: .002 }); k.box('joint', T + .03, .022, b, -T / 2 - .01, y + .010, -b / 2 + .02, { r: .003, wob: .002 }); cap(a - .02, s => { for (const q of [-1, 1]) br(.109, .235, .04 - s, y + .058, -T / 2 - .01 + q * .121, { rx: q * .13 }); }); cap(b - T - .08, s => { for (const q of [-1, 1]) br(.235, .109, -T / 2 - .01 + q * .121, y + .058, -T - .06 - s, { rz: -q * .13 }); });
    return { r: 1.35, y: .92, x: -.55 };
  },

  // Stars and crosses cut from brick, with small blue tiles, set in a brick wall under a saw-tooth band
  cutbrick(k, L, mode) {
    const P = .205, R = P / 2 - .004, B = .0022, cross = [[0, -.5], [.1464, -.3536], [.1464, -.1464], [.3536, -.1464], [.5, 0], [.3536, .1464], [.1464, .1464], [.1464, .3536], [0, .5], [-.1464, .3536], [-.1464, .1464], [-.3536, .1464], [-.5, 0], [-.3536, -.1464], [-.1464, -.1464], [-.1464, -.3536]].map(q => [q[0] * P * .94, q[1] * P * .94]);
    const ring = (R, hole, d) => { const s = outline(star(R)); if (hole) s.holes.push(new THREE.Path(star(hole).reverse().map(q => new THREE.Vector2(...q)))); return cutout(s, d, B); }, S0 = ring(R, 0, .020), S1 = ring(R * .74, R * .34, .036), tile = cutout(outline(star(R * .40)), .024, .001), C0 = cutout(outline(cross), .013, B), C1 = cutout(outline([[-.026, 0], [0, -.026], [.026, 0], [0, .026]]), .021, B);
    const aStar = (x, y, blue) => { const c = k.tint(.12, .05); k.add('unit', S0, x, y, 0, { c }); k.add('unit', S1, x, y, 0, { c: c.map(v => v * 1.18), rz: Math.PI / 8 }); k.add('tile', tile, x, y, 0, { uv: [blue ? .05 : .15, .1], c: k.tint(.06, .02) }); }, low = () => k.tint(.1, .04).map(v => v * .62), aCross = (x, y) => { k.add('unit', C0, x, y, 0, { c: low() }); k.add('unit', C1, x, y, 0, { c: k.tint(.1, .04).map(v => v * 1.1) }); };   // the crosses lie deeper and darker, so the stars read
    if (mode === 'sample') { k.within({ x: -.12, y: .001, z: .06, rx: -Math.PI / 2, rz: .2 }, () => aStar(0, 0, 1)); k.within({ x: .13, y: .001, z: .10, rx: -Math.PI / 2, rz: -.3 }, () => aCross(0, 0)); k.box('unit', .226, .07, .11, .07, .035, -.12, { r: .004, wob: .002, chip: .003, wf: 13, len: .02, ry: .12 }); k.within({ x: .06, y: .072, z: -.115, rx: -Math.PI / 2, rz: .5 }, () => { k.add('unit', cutout(outline(star(.055)), .03, B), 0, 0, 0, {}); }); return { r: .29, y: .04, el: 34 }; }
    const nx = 5, ny = 5, w = nx * P, cx = -.78, y0 = .46, z = .004; brickwork(k, { L: .226, W: .11, H: .07, j: .010, bond: 'english', len: 1.95, ret: .62, h: 2.06, unit: { r: .004, wob: .002, chip: .003, wf: 13, len: .10 }, end: .22, dirt: .3 });
    k.box('joint', w + .02, ny * P + .02, .02, cx, y0 + ny * P / 2, z - .006, { r: .001 }); k.within({ x: cx - w / 2, y: y0, z: z + .003 }, () => { for (let i = 0; i < nx; i++) for (let q = 0; q < ny; q++) aStar((i + .5) * P, (q + .5) * P, (i + q) % 2); for (let i = 0; i <= nx; i++) for (let q = 0; q <= ny; q++) { if (i % nx && q % ny) aCross(i * P, q * P); else { const Q = clip(cross.map(p => [p[0] + i * P, p[1] + q * P]), 0, w, 0, ny * P); if (Q) k.add('unit', cutout(outline(Q), .013, .0008), 0, 0, 0, { c: low() }); } } });
    const F = .055, cut = (W, H, x, y, d = .046) => k.box('unit', W, H, d, x, y, z + d / 2 - .004, { r: .004, wob: .0012, chip: .002, wf: 14, len: .05, c: k.tint(.1, .05) }); for (const y of [y0 - F / 2, y0 + ny * P + F / 2]) for (let i = 0; i < nx; i++) cut(P - .007, F - .006, cx - w / 2 + (i + .5) * P, y); for (const x of [cx - w / 2 - F / 2, cx + w / 2 + F / 2]) for (let q = -1; q <= ny; q++) cut(F - .006, q < 0 || q === ny ? F - .006 : P - .007, x, q < 0 ? y0 - F / 2 : q === ny ? y0 + ny * P + F / 2 : y0 + (q + .5) * P);
    const band = lim => { for (const y of [1.655, 1.79]) for (let x = 0; x < lim; x += .235) k.box('unit', .225, .05, .05, -(x + .1125) + .02, y, .012, { r: .004, wob: .0012, chip: .002, wf: 14, len: .05, c: k.tint(.1, .05) }); for (let x = .03; x < lim; x += .096) k.box('unit', .066, .066, .066, -x, 1.7225, .004, { r: .003, chip: .002, len: .03, ry: Math.PI / 4, c: k.tint(.12, .05) }); k.box('joint', lim, .075, .012, -lim / 2, 1.7225, .002, { r: .001 }); }; band(1.52); k.within({ ry: Math.PI / 2 }, () => k.within({ x: .57 }, () => band(.55)));
    return { r: 1.3, y: 1.0, x: -.62 };
  },

  // Front steps of brown sandstone with iron railings, up to the wall of the house
  steps(k, L, mode) {
    if (mode === 'sample') { k.box('unit', .30, .10, .20, -.04, .05, -.03, { r: .012, wob: .002, chip: .006, wf: 12, len: .018, ry: .25 }); k.box('unit', .13, .03, .10, .20, .015, .10, { r: .008, wob: .006, chip: .01, wf: 18, len: .014, ry: -.4 }); k.add('rail', tube([[-.16, .015, .17], [.09, .015, .21]], t => .009 + .004 * Math.exp(-(((t - .5) / .06) ** 2)) + .006 * Math.exp(-(((t - .97) / .05) ** 2)), 12), 0, 0, 0); return { r: .30, y: .07 }; }
    const n = 6, rise = .172, go = .27, W = 1.24, cx = -.05, z0 = .86, top = n * rise, land = .30, zb = z0 - n * go - land, o = { r: .014, wob: .0022, wf: 6, chip: .004, len: .07 };
    for (let i = 0; i < n; i++) { const d = i === n - 1 ? land + go + .03 : go + .09, z = z0 - i * go + .03; k.box('unit', W, rise - .004, d, cx, (i + .5) * rise, z - d / 2, { ...o, c: k.tint(.07, .03) }); k.box('unit', W - .02, i * rise + .01, go + .02, cx, i * rise / 2, z0 - (i + .5) * go - .02, { r: .002 }); }
    const run = n * go + land, slope = rise / go, side = (y0, y1, x0 = 0) => [[x0, y0], [x0, y0 + .24], [.10, y0 + .24], [.10 + (n - .6) * go, y0 + .24 + (n - .6) * rise], [run, y0 + .24 + (n - .6) * rise]].concat(y1 ? [[run, y0]] : []), line = side(.12, 1);
    for (const x of [cx - W / 2 - .15, cx + W / 2 + .01]) {
      k.add('unit', cutout(outline(line.map((q, i) => i === 0 ? [0, 0] : i === 5 ? [run, 0] : q)), .14, .006), x, 0, z0 + .05, { ry: Math.PI / 2, c: k.tint(.05, .02) }); const T = line.slice(1, 5), cap = [...T.map(q => [q[0] - .02, q[1]]), ...[...T].reverse().map(q => [q[0] - .02, q[1] + .055])]; k.add('unit', cutout(outline(cap), .19, .008), x - .025, 0, z0 + .05, { ry: Math.PI / 2, c: k.tint(.05, .02) });
      const xr = x + .07, y = z => { const u = z0 + .05 - z; return .12 + .24 + .055 + clamp(u - .10, 0, (n - .6) * go) * slope; }, rail = (h, r) => k.add('rail', tube([z0 - .02, z0 - .05, zb + land * .6 + .05, zb + .01].map(z => [xr, y(z) + h, z]), r, 10), 0, 0, 0); rail(.66, .019); rail(.60, .008); rail(.07, .008);
      for (let z = z0 - .13; z > zb + .02; z -= .105) k.add('rail', tube([[xr, y(z), z], [xr, y(z) + .66, z]], t => .0068 + .006 * Math.exp(-(((t - .5) / .05) ** 2)), 7, false), 0, 0, 0); k.add('rail', tube([[xr, y(z0), z0 - .02], [xr, y(z0) + .80, z0 - .02]], t => t > .93 ? .036 * Math.sqrt(Math.max(.02, 1 - ((t - .965) / .035) ** 2)) : .019 + .008 * Math.exp(-(((t - .12) / .04) ** 2)) + .008 * Math.exp(-(((t - .84) / .03) ** 2)), 16), 0, 0, 0); }
    let y = 0; for (let r = 0; y < 1.92; r++) { const h = r ? .30 : .36; for (let x = -1.12 - (r % 2) * .30; x < 1.02;) { const a = Math.max(x, -1.12), b = Math.min(x + .60, 1.02); if (b - a > .03) k.box('wall', b - a - .004, h - .004, .16, (a + b) / 2, y + h / 2, zb - .08 + k.between(-.001, .001), { r: .005, wob: .0012, wf: 6, len: .1, c: k.tint(.07, .03) }); x += .60; } y += h; } k.box('unit', 2.16, .10, .22, -.05, y + .05, zb - .07, o);
    return { r: 1.5, y: .98, x: -.05, z: -.10, az: 34, el: 14, d: 3.4, w: 3.1 };
  },

  // A porch with painted posts, a painted board floor and insect screens between the posts, in front of a painted board wall.
  // One bay has no screen, so you can compare
  porch(k, L, mode) {
    const tint = (v = .04) => k.tint(v, .015), put = (w, h, d, x, y, z, grain, slot = 'post', v) => k.beam(slot, w, h, d, x, y, z, { grain, c: tint(v) });
    // a slim frame w x h with mesh in it, standing on y = 0. mid = height of a middle rail with thin bars below it
    const screen = (w, h, f, mid) => {
      for (const s of [-1, 1]) { put(f, h, f * .8, s * (w - f) / 2, h / 2, 0, 'y'); put(w - 2 * f, f, f * .8, 0, s > 0 ? h - f / 2 : f / 2, 0, 'x'); }
      k.add('mesh', sheet((a, b) => [(a - .5) * (w - f), f / 2 + b * (h - f), 0], 4, 8, (a, b) => [a * (w - f), b * (h - f)]), 0, 0, 0, { flat: 1 });
      if (mid) { put(w - 2 * f, f, f, 0, mid, .004, 'x'); const n = Math.round(w / .12); for (let i = 1; i < n; i++) put(.022, mid - f * 1.5, .022, (i / n - .5) * (w - 2 * f), (mid + f * .5) / 2, .013, 'y'); }
    };
    if (mode === 'sample') {
      lean(k, { x: -.06, z: -.05, ry: .12, tilt: .2, d: .029, w: .2, h: .09 }, () => k.within({ z: -.0145 }, () => screen(.30, .27, .036))); put(.09, .21, .09, .19, .105, -.04, 'y');
      for (const z of [.135, .2255]) put(.36, .022, .089, 0, .011, z, 'x', 'deck', .06); return { r: .27, y: .10 };
    }
    const W = 1.9, D = 1.36, H = 1.95, yd = .332, p = .09, z0 = -D / 2, z1 = D / 2, a = -W / 2, b = W / 2, xm = -.24, top = yd + H;
    for (const x of [a + .1, 0, b - .1]) { for (const z of [z0 + .1, z1 - .12]) k.box('plinth', .2, .12, .2, x, .06, z, { r: .006 }); put(p, .10, D - .06, x, .17, -.02, 'z'); }   // concrete feet keep the wood off the soil
    for (const z of [z0 + .04, -.22, .22, z1 - .05]) put(W - .03, .09, .045, 0, .265, z, 'x'); for (let i = 0; i < 20; i++) put(.0935, .022, D + .03, a + (i + .5) * .095, yd - .011, .015, 'z', 'deck', .06);
    k.box('plinth', W, .16, .12, 0, .08, z0 - .06, { r: .004 }); k.box('siding', W - .01, top - .02, .08, 0, (top + .14 + .16) / 2, z0 - .06, { r: .002, len: .3 }); for (let y = .16; y < top + .05; y += .105) k.beam('siding', W, .125, .011, 0, y + .0625, z0 - .012, { grain: 'x', rx: -.085, c: tint() });
    for (const [x, z] of [[a + p / 2, z1 - p / 2], [xm, z1 - p / 2], [b - p / 2, z1 - p / 2], [b - p / 2, z0 + p / 2]]) put(p, H, p, x, yd + H / 2, z, 'y');
    put(W, .14, p, 0, top + .07, z1 - p / 2, 'x'); for (const x of [a + p / 2, b - p / 2]) put(p, .14, D - p, x, top + .07, -p / 2, 'z'); for (let z = z0 - .1; z < z1 + .08; z += .14) put(W + .1, .018, .139, 0, top + .149, z + .07, 'x', 'siding');
    const w = b - p - xm - p / 2; k.within({ x: b - p - w / 2, y: yd, z: z1 - p / 2 }, () => screen(w - .002, H, .04, .74)); k.within({ x: b - p / 2, y: yd, ry: Math.PI / 2 }, () => screen(D - 2 * p - .002, H, .04, .74));
    return { r: 1.36, y: 1.22, x: 0 };
  },

  // A fence of cedar boards nailed to rails between posts, the far end without boards so the rails and bolts show.
  // The sample: three new boards on a rail, and one that has gone silver
  fence(k, L, mode) {
    const bw = .14, bt = .019, BH = 1.8, dog = (seed, bh = BH) => bend(rbox(bw, bh, bt, { r: .002, wob: .0008, wf: 9, len: .06, seed, grain: 'y' }), (x, y, z) => [x, y - (y > bh / 2 - .04 ? Math.max(0, Math.abs(x) - bw / 2 + .04) : 0), z]), head = (x, y, z, r, l) => k.add('bolt', tube([[0, 0, 0], [0, 0, l]], r, 9), x, y, z);
    if (mode === 'sample') {
      lean(k, { x: -.01, z: -.05, ry: .12, tilt: .2, d: bt + .038, w: .3, h: .08 }, () => { for (const i of [-1, 0, 1]) { k.add('unit', dog(i + 4, .34), i * (bw + .004), .17, -bt / 2, { c: k.tint(.12, .05) }); for (const [x, y] of [[-.035, .03], [.035, .062]]) head(i * (bw + .004) + x, y, -.0005, .0035, .0015); } k.beam('post', .41, .089, .038, 0, .0455, -bt - .019, { grain: 'x' }); });
      k.add('old', dog(9, .31), -.03, bt / 2, .20, { rx: -Math.PI / 2, ry: -1.47, c: k.tint(.04, .02) }); return { r: .28, y: .12 };
    }
    const W = 1.9, ph = 2.0; for (const x of [0, -1.85]) { k.beam('post', .089, ph + .3, .089, x - .045, (ph - .3) / 2, -.07, { grain: 'y' }); for (const y of [.30, .95, 1.6]) head(x - .045, y, x ? -.0255 : -.0055, .008, .008); }
    for (const y of [.30, .95, 1.6]) k.beam('post', 1.94, .089, .038, -.97, y, -.0245, { grain: 'x' });
    for (let x = 0, i = 0; x < W * .72; x += bw + .003, i++) { k.add('unit', dog(i % 9), -x - bw / 2, BH / 2 + .05 + k.between(-.005, .005), .006, { c: k.tint(.12, .05) }); for (const y of [.30, .95, 1.6]) for (const s of [-.035, .035]) head(-x - bw / 2 + s, y + s * .4, .0150, .0035, .0015); }
    return { r: 1.25, y: 1.0, x: -.95 };
  },

  // A thatched roof of water reed on battens: a thick coat with the cut ends down at the eaves, and a ridge folded over the top, held by hazel rods.
  // It is cut back at one end, so the battens and the tied bundles show
  thatch(k, L, mode) {
    const few = DETAIL > .7 ? 1 : .4, bundle = (n, R, len, x, y, z, o = {}) => k.within({ x, y, z, ...o }, () => { sheaf(k, 'straw', Math.round(n * Math.sqrt(few)), R, len, .0036); k.add('rod', lash(R * .83 + .003, 3, .0022), 0, len * .45, 0); });
    if (mode === 'sample') {
      bundle(130, .056, .36, -.06, .060, .20, { rx: -Math.PI / 2, ry: -.5 }); bundle(75, .040, .33, -.20, .044, .10, { rx: -Math.PI / 2, ry: -.32 });
      k.add('rod', tube([[.10, .0075, .22], [.17, .008, .13], [.22, .0075, .03]], q => .0075 - .003 * q, 8), 0, 0, 0); return { r: .27, y: .05, el: 26 };
    }
    const W = 1.95, S = 1.42, pitch = 50 * Math.PI / 180, turn = 2 * pitch, y0 = .92, zo = .58, x0 = -W / 2, cut = W / 2 - .52, b0 = .025, top = b0 + .30, R = .2, yc = S + (top - R) * Math.tan(pitch), end = yc + R * turn + .30;   // x across, y up the slope, z out of the roof
    // the outer face: s runs from the eaves up, over the ridge and a little down the other side. Gives y, z and the direction outwards
    const on = s => { const q = s - yc, A = clamp(q / R, 0, turn), n = Math.max(0, q - R * turn); return [Math.min(s, yc) + Math.sin(A) * R + Math.cos(turn) * n, top - R + Math.cos(A) * R - Math.sin(turn) * n, Math.sin(A), Math.cos(A)]; };
    const at = (x, s, d) => { const [y, z, a, b] = on(s); return [x, y + a * d, z + b * d]; }, wave = (x, s) => (.013 * fbm3(x * 4, s * 3, 5) + .004 * noise3(x * 34, s * 5, 2)) * smooth(cut, cut - .1, x) * smooth(x0, x0 + .1, x);
    const eave = b => { const t = Math.min(1, b / .7), u = clamp((b - .7) / .3, 0, 1), q = (p0, p1, p2) => (1 - u) ** 2 * p0 + 2 * u * (1 - u) * p1 + u * u * p2; return u ? [q(-.028, -.012, .05), q(top - .07, top, top)] : [mix(-.10, -.028, t), mix(b0, top - .07, t)]; };   // the cut edge, rounded at the top
    const strip = (f, na, nb, uv) => sheet((a, b) => f(mix(x0, cut, a), b), na, nb, (a, b) => uv(mix(x0, cut, a), b)), nx = DETAIL > .7 ? 70 : 34;
    k.within({ y: y0, z: zo, rx: pitch - Math.PI / 2 }, () => {
      for (let x = x0 + .12; x < W / 2; x += .57) { k.beam('timber', .05, S + .12, .12, x, S / 2 - .06, -.06, { grain: 'y' }); k.beam('timber', .05, .40, .12, x, S + Math.cos(turn) * .2 - Math.sin(turn) * .06, -Math.sin(turn) * .2 - Math.cos(turn) * .06, { rx: -turn, grain: 'y' }); } for (let y = .05; y < S; y += .25) k.beam('batten', W, .05, b0, 0, y, b0 / 2, { grain: 'x' });
      k.add('straw', strip((x, b) => at(x, mix(.05, end, b), wave(x, mix(.05, end, b))), nx, DETAIL > .7 ? 60 : 28, (x, b) => [x, mix(.05, end, b)])); k.add('cut', strip((x, b) => { const [y, z] = eave(b), d = wave(x, .05); return [x, y - d * (1 - b), z + d * b]; }, nx, 14, (x, b) => [x, b * .33]));
      k.add('straw', sheet((a, b) => [mix(cut, x0, a), mix(-.10, S, b), b0], 12, 10, (a, b) => [a * 1.43, b * 1.5])); const last = [on(end), on(end)].map(([y, z, a, b], i) => [y - a * .30 * i, z - b * .30 * i]); k.add('cut', strip((x, b) => [x, mix(last[0][0], last[1][0], b), mix(last[0][1], last[1][1], b)], 12, 4, (x, b) => [x, b * .3]));
      const side = outline([...Array.from({ length: 11 }, (_, i) => eave(i / 10)), ...Array.from({ length: 40 }, (_, i) => on(mix(.06, end, i / 39))), last[1], [S + b0 * Math.tan(pitch), b0]].map(([y, z]) => [-z, y])); for (const x of [x0, cut - .004]) k.add('straw', cutout(side, .004, 0), x, 0, 0, { ry: Math.PI / 2 });
      // real reed ends on the cut edge, short strands on the face
      k.add('cut', stalks(1100 * few | 0, () => { const b = k.rand() * .97, x = mix(x0, cut, k.rand()), [y, z] = eave(b), l = k.between(.006, .028), v = k.between(.7, 1.25); return [[x, y + .01, z], [x + k.between(-.004, .004), y - l, z - l * .15 + b * .006], .0032, .0022, v * .8, v]; }));
      k.add('straw', stalks(2200 * few | 0, () => { const x = mix(x0 + .02, cut - .02, k.rand()), s = mix(.12, yc - .2, k.rand()), l = k.between(.03, .09), v = k.between(.7, 1.3); return [at(x, s, wave(x, s) - .002), at(x + k.between(-.008, .008), s - l, wave(x, s - l) + k.between(.003, .012)), .0024, 0, v * .8, v]; }));
      // the ridge: a second coat over the top with a wavy lower edge, two long rods and crossed ones between them
      const e0 = x => yc - .27 - .05 * Math.abs(Math.cos((x - x0) * Math.PI / .238)), cap = (x, b) => .05 * smooth(0, .035, b) * smooth(1, .97, b) * smooth(cut, cut - .02, x) * smooth(x0, x0 + .02, x); k.add('ridge', strip((x, b) => { const s = mix(e0(x), end - .04, b); return at(x, s, wave(x, s) + cap(x, b) + .001); }, nx, 40, (x, b) => [x, mix(e0(x), end, b)]));
      const rod = pts => k.add('rod', tube(pts, .0058, 6), 0, 0, 0, { c: k.tint(.12, .04) }), lo = yc - .21, hi = yc - .03, o = .056; for (const s of [lo, hi]) rod(Array.from({ length: 15 }, (_, i) => { const x = mix(x0 + .01, cut - .01, i / 14); return at(x, s, wave(x, s) + o); })); for (let x = x0 + .02; x < cut - .15; x += .2) for (const [p, q] of [[lo, hi], [hi, lo]]) rod([0, .5, 1].map(t => at(x + t * .2, mix(p, q, t), wave(x + t * .2, mix(p, q, t)) + o + .004)));
      [[0, 0], [1, 0], [2, 0], [3, 0], [.4, 1], [1.45, 1]].forEach(([i, r]) => bundle(60, .052, r ? .95 : 1.10, cut + .068 + i * .118, -.10 + r * .30, b0 + .053 + r * .088)); rod([[cut - .01, .22, b0 + .112], [W / 2, .22, b0 + .112]]);
    });
    k.box('white', W - .06, y0 + .075, .30, 0, (y0 + .075) / 2, zo - .37, { r: .012, wob: .003, wf: 3, len: .12 }); return { r: 1.36, y: 1.16, up: 1 };
  },

  // A turf roof: boards on rafters, layers of birch bark, soil and grass, held at the eaves by a log.
  // Each layer stops shorter so the one under it shows
  turf(k, L, mode) {
    const few = DETAIL > .7 ? 1 : .4, curl = (w, d, q) => bend(rbox(w, .0028, d, { r: .0008, len: .02, grain: 'x' }), (x, y, z) => [x, y + q * Math.max(0, Math.abs(x) - w * .18) ** 2, z]);
    // n blades of grass. at() = a foot point; up = which way is up; every blade bends over a little
    const blades = (n, up, at) => { for (let g = 0; g < 9; g++) { let q; k.add('grass', stalks((n * few / 9 | 0) * 2, i => { if (i % 2 === 0) { const f = at(), l = k.between(.05, .13), a = k.between(0, 6.283), t = k.between(.1, .45) * l; q = [f, f.map((v, j) => v + up[j] * l * .6 + [Math.cos(a) * t * .35, 0, Math.sin(a) * t * .35][j]), f.map((v, j) => v + up[j] * l * .95 + [Math.cos(a) * t * 1.2, 0, Math.sin(a) * t * 1.2][j])]; return [q[0], q[1], .0034, .0026, .55, .95]; } return [q[1], q[2], .0026, 0, .95, 1.25]; }), 0, 0, 0, { c: g > 6 ? [1.75, 1.35, 1.05] : k.tint(.22, .10) }); } };
    if (mode === 'sample') {
      k.within({ x: -.06, z: -.03, ry: .2 }, () => { k.box('soil', .28, .085, .21, 0, .0425, 0, { r: .010, wob: .007, wf: 14, len: .025 }); k.box('grass', .27, .02, .20, 0, .089, 0, { r: .009, wob: .007, wf: 16, len: .02 }); blades(1300, [0, 1, 0], () => [k.between(-.13, .13), .092, k.between(-.095, .095)]); });
      k.add('bark', curl(.22, .15, 1.6), .13, .0016, .205, { ry: -.25, c: k.tint(.04, .02) }); k.add('bark', curl(.17, .12, 1.2), .15, .0052, .195, { ry: .35, c: k.tint(.06, .02) }); return { r: .27, y: .08 };
    }
    const W = 1.95, S = 1.70, pitch = 27 * Math.PI / 180, y0 = 1.32, back = (y, c) => c * smooth(-.1, S, y);   // x across, y up the slope, z out of the roof
    k.within({ y: y0, z: .62, rx: pitch - Math.PI / 2 }, () => {
      for (let x = -W / 2 + .12; x < W / 2; x += .57) pole(k, 'unit', [[x, -.2, -.085], [x, S + .15, -.085]], .07); for (let x = -W / 2, i = 0; i < 13; i++) k.beam('unit', .148, S + .12, .03, x + (i + .5) * .15, S / 2 - .06, 0, { grain: 'y' });
      for (let r = 0; r < 6; r++) for (let x = -W / 2 + .02 + (r % 2) * .16; x < W / 2 - .3 - back(r * .27, .35); x += .30) k.add('bark', curl(.38, .36, k.between(.05, .35)), x + .19, .15 + r * .27, .0175 + (r % 3) * .003 + k.between(0, .002), { rx: Math.PI / 2, rz: 0, c: k.tint(.08, .03) });
      const layer = (slot, w, y1, z, t, cut, o) => { const h = S - .02 - y1, X = -W / 2 + .004; k.add(slot, bend(rbox(w, h, t, { grain: 'y', ...o }), (x, y, q) => { const Y = y + y1 + h / 2; return [X + (x / w + .5) * (w - back(Y, cut)), Y, q + z + t / 2]; }), 0, 0, 0); };
      layer('soil', W - .28, .115, .026, .125, .55, { r: .02, wob: .010, wf: 6, len: .05 }); layer('grass', W - .32, .10, .135, .035, .62, { r: .015, wob: .010, wf: 7, len: .05 });
      blades(5200, [0, Math.sin(pitch), Math.cos(pitch)], () => { const y = k.between(.11, S - .04); return [mix(-W / 2 + .02, W / 2 - .34 - back(y, .62), k.rand()), y, .160]; });
      pole(k, 'unit', [[-W / 2, .035, .088], [W / 2 - .06, .035, .088]], .07); for (let x = -W / 2 + .2; x < W / 2 - .1; x += .5) k.beam('unit', .05, .035, .19, x, -.055, .10, { grain: 'z' }); k.beam('unit', .03, S + .12, .22, -W / 2 - .015, S / 2 - .06, .095, { grain: 'y' });   // the log that holds the soil, its pegs, and a board along the side
    });
    stub(k, 'white', W - .06, y0 - .02, .36, 0, .22); return { r: 1.35, y: 1.25, up: 1 };
  },

  // A field shelter of crooked poles tied with cord, with a sloping roof of straw laid in courses over sticks, on a beaten mud floor
  chhappar(k, L, mode) {
    const few = DETAIL > .7 ? 1 : .4, cord = (x, y, z, r, n = 4, o = {}) => k.add('tie', lash(r, n, .0035), x, y, z, o), side = { rz: Math.PI / 2 };
    if (mode === 'sample') {
      pole(k, 'pole', [[-.20, .034, -.09], [0, .037, -.085], [.21, .034, -.10]], .034); pole(k, 'pole', [[.10, .084, .015], [.115, .066, -.10], [.13, .018, -.27]], .0155); cord(.1005, .036, -.093, .0385, 4, side); k.within({ x: .112, y: .068, z: -.088, rx: -1.25 }, () => cord(0, 0, 0, .0195, 3));
      k.within({ x: -.19, y: .050, z: .10, rz: -Math.PI / 2, ry: -.16 }, () => { sheaf(k, 'straw', Math.round(170 * Math.sqrt(few)), .046, .38, .0021, .4, 2.2); cord(0, .152, 0, .041, 3); }); return { r: .27, y: .05 };
    }
    const W = 1.9, hb = 1.98, hf = 1.40, zb = -.58, zf = .56, run = zf - zb, pitch = Math.atan2(hb - hf, run), a = -W / 2 + .12, b = W / 2 - .12;
    k.box('floor', W + .16, .06, 1.5, 0, .03, 0, { r: .04, wob: .01, wf: 4, len: .06 });
    for (const [z, h] of [[zb, hb], [zf, hf]]) { for (const x of [a, b]) { const u = k.between(-.03, .03), v = k.between(-.03, .03); pole(k, 'pole', [[x + u, .02, z + v], [x - u, h * .35, z - v * .7], [x + v * .8, h * .7, z + u * .7], [x, h - .035, z]], q => .055 * (1 - .22 * q)); cord(x, h - .11, z, .047, 5); for (const s of [-.055, .055]) cord(x + s, h, z, .044, 3, side); } pole(k, 'pole', [[a - .16, h + .006, z], [a + .5, h - .004, z + .01], [b - .4, h + .004, z - .008], [b + .16, h, z]], .04); }
    k.within({ y: hf + .040 / Math.cos(pitch), z: zf, rx: pitch - Math.PI / 2 }, () => {                  // x across, y up the slope, z out of the roof
      const S0 = -.30, S1 = run / Math.cos(pitch) + .26, w = W + .30, zs = .076; for (let i = 0; i < 6; i++) { const x = mix(a - .05, b + .05, i / 5); pole(k, 'pole', [[x, S0 + .06, .026], [x + .012, .5, .028], [x - .01, S1 - .05, .026]], .026); } for (let y = S0 + .12; y < S1; y += .24) pole(k, 'pole', [[-w / 2 + .05, y, .062], [0, y + .012, .064], [w / 2 - .05, y - .006, .062]], .010, { sides: 7 });
      const N = 4, step = (S1 - S0 - .45) / (N - 1), jag = (x, c) => .035 * noise3(x * 7, c * 3.1, 1) + .018 * noise3(x * 31, c, 2), skin = (x, v, c) => .092 - .058 * v + .015 * fbm3(x * 9 + c * 7, v * 1.7, c) + .006 * noise3(x * 46, v * 3, c), y1 = c => S0 + c * step, len = c => c < N - 1 ? step + .34 : .45;
      for (let c = 0; c < N; c++) {                                                                       // each course lies over the one below, like shingles
        k.add('straw', sheet((p, q) => { const x = (p - .5) * w, v = Math.max(0, (q - .05) / .95), lip = Math.min(1, q / .05) * smooth(0, .03, p) * smooth(1, .97, p); return [x, y1(c) + v * len(c) + jag(x, c) * (1 - v), zs + lip * skin(x, v, c)]; }, DETAIL > .7 ? 110 : 50, DETAIL > .7 ? 22 : 12, (p, q) => [p * w, q * len(c)]), 0, 0, 0, { c: k.tint(.07, .03) });
        k.add('straw', stalks(900 * few | 0, () => { const x = k.between(-.495, .495) * w, y = y1(c) + jag(x, c) + k.between(0, .05), l = k.between(.04, .15), v = k.between(.6, 1.25), z = zs + k.between(c ? .066 : .01, .088); return [[x, y, z], [x + k.between(-.03, .03), y - l, z + (c ? k.between(-.004, .010) : -l * k.between(.15, .75))], .0024, 0, v, v * .9]; }));
        k.add('straw', stalks(700 * few | 0, () => { const x = k.between(-.48, .48) * w, v = k.between(.05, .62), y = y1(c) + v * len(c), l = k.between(.06, .20), s = k.between(.65, 1.35), z = zs + skin(x, v, c); return [[x, y, z - .002], [x + k.between(-.035, .035), y - l, z + .058 * l / len(c) + k.between(.002, .014)], .0022, 0, s * .85, s]; }));
      }
      k.add('straw', sheet((p, q) => [(.5 - p) * w, mix(S0, S1 - .02, q), zs], 14, 14, (p, q) => [p * w, q * 1.8])); for (const y of [S0 + .33, S0 + 1.02]) pole(k, 'pole', [[-w / 2 + .1, y, zs + .098], [0, y + .015, zs + .104], [w / 2 - .1, y, zs + .098]], .009, { sides: 7 });   // two sticks on top hold the straw down in the wind
    });
    return { r: 1.32, y: 1.16, x: 0, el: 13 };
  },

  // A carved wooden window box (jharoka) standing out from a plastered wall on brackets, with lattice panels and a small curved roof
  jharoka(k, L, mode) {
    const tint = (v = .06) => k.tint(v, .03), bracket = (h, d) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, h); s.lineTo(d, h); s.bezierCurveTo(d, h * .55, d * .45, h * .55, d * .3, h * .3); s.bezierCurveTo(d * .2, h * .12, d * .12, 0, 0, 0); return cutout(s, .09, .004, 10); };
    const lattice = (x0, y0, x1, y1, z, rot = 0) => { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, sp = .045, R = Math.hypot(x1 - x0, y1 - y0) / 2 + sp; for (const ang of [Math.PI / 4, -Math.PI / 4]) for (let o = -R; o <= R; o += sp) { const nx = -Math.sin(ang), ny = Math.cos(ang), px = cx + nx * o, py = cy + ny * o, dx = Math.cos(ang), dy = Math.sin(ang); let t0 = -9, t1 = 9; for (const [p, d, lo, hi] of [[px, dx, x0, x1], [py, dy, y0, y1]]) { const a = (lo - p) / d, b = (hi - p) / d; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); } if (t1 - t0 < .02) continue; k.add('lattice', rbox(t1 - t0, .010, .016, { r: .001, grain: 'x' }), px + dx * (t0 + t1) / 2, py + dy * (t0 + t1) / 2, z + (ang > 0 ? .004 : -.004), { rz: ang, c: tint() }); } };
    if (mode === 'sample') { k.add('timber', bracket(.3, .22), -.18, 0, -.05, { ry: Math.PI / 2 * 0, c: tint() }); k.within({ x: .1, y: 0, z: 0 }, () => { k.beam('timber', .3, .03, .04, .0, .015, 0, { grain: 'x' }); k.beam('timber', .3, .03, .04, 0, .30, 0, { grain: 'x' }); for (const x of [-.135, .135]) k.beam('timber', .03, .27, .04, x, .155, 0, { grain: 'y' }); lattice(-.12, .03, .12, .285, 0); }); return { r: .3, y: .16, el: 14 }; }
    const W = 1.9, H = 2.6, T = .3, jw = 1.1, jd = .5, jy = .95, jh = 1.1, zf = jd;
    k.box('white', W, H, T, 0, H / 2, -T / 2, { r: .004, wob: .0015, wf: 3 });
    for (const x of [-jw / 2 + .06, 0, jw / 2 - .06]) k.add('timber', bracket(.42, jd - .02), x - .045, jy - .45, .0, { ry: -Math.PI / 2, c: tint() });
    k.beam('timber', jw + .12, .08, jd + .06, 0, jy - .04, jd / 2, { grain: 'x' }); k.beam('timber', jw + .06, .05, .05, 0, jy - .095, jd + .03, { grain: 'x' });
    const posts = [[-jw / 2, zf], [-jw / 6, zf], [jw / 6, zf], [jw / 2, zf], [-jw / 2, .06], [jw / 2, .06]]; for (const [x, z] of posts) { k.beam('timber', .06, jh, .06, x, jy + jh / 2, z, { grain: 'y' }); k.add('timber', tube([[0, 0, 0], [0, .06, 0]], .04, 10), x, jy + .02, z, {}); }
    for (const y of [jy + .30, jy + jh - .08]) { k.beam('timber', jw, .04, .05, 0, y, zf, { grain: 'x' }); for (const s of [-1, 1]) k.beam('timber', .05, .04, jd - .06, s * jw / 2, y, zf / 2 + .03, { grain: 'z' }); }
    for (let i = 0; i < 3; i++) { const x0 = -jw / 2 + .03 + i * jw / 3, x1 = x0 + jw / 3 - .06; lattice(x0, jy + .03, x1, jy + .28, zf); lattice(x0, jy + .33, x1, jy + jh - .10, zf); }
    for (const s of [-1, 1]) k.within({ x: s * jw / 2, ry: s * Math.PI / 2 }, () => lattice(-zf + .09, jy + .03, -.06 + 0, jy + jh - .10, 0));
    k.within({ y: jy + jh, z: 0 }, () => { const n = 14; for (let i = 0; i < n; i++) { const t = i / n, t1 = (i + 1) / n, f = u => [ (jd + .2) * u, .18 * Math.sin(Math.PI * (1 - u) * .5) ], [a, b] = [f(t), f(t1)]; k.beam('timber', jw + .3, .035, Math.hypot(b[0] - a[0], b[1] - a[1]) + .005, 0, (a[1] + b[1]) / 2 + .02, (a[0] + b[0]) / 2, { rx: Math.atan2(b[1] - a[1], b[0] - a[0]), grain: 'x' }); } });
    return { r: 1.35, y: 1.4, x: 0 };
  },

  // Thin tiles laid flat in two skins over a room, held by an iron tie. Cut open at the front
  vault(k, L, mode) {
    const l = .29, w = .14, t = .016, j = .008; if (mode === 'sample') { const one = (x, y, z, o) => k.add('tile', rbox(l, t, w, { r: .003, wob: .0018, chip: .003, wf: 10, len: .02, grain: 'x', seed: k.rand() * 9 | 0 }), x, y, z, { c: k.tint(.12, .05), ...o }); one(-.10, .008, .11, { ry: .2 }); k.within({ x: .06, y: .002, z: -.08, ry: -.1 }, () => { one(0, .008, 0, {}); k.box('joint', .27, .012, .125, 0, .022, 0, { r: .003, wob: .002, wf: 22, len: .02 }); one(.02, .037, .003, { ry: Math.PI / 4 }); }); one(.20, .008, .12, { ry: -.6 }); return { r: .30, y: .03, el: 30 }; }
    const a = .92, f = .42, R = (a * a + f * f) / 2 / f, y0 = 1.10, half = Math.asin(a / R), S = half * R, zf = .80, zb = -.90, C = y0 + f - R, on = (s, r, z) => [Math.sin(s / R) * r, C + Math.cos(s / R) * r, z];
    const skin = (r0, r1, z1) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, Math.PI / 2 - half, Math.PI / 2 + half, false); s.absarc(0, 0, r0, Math.PI / 2 + half, Math.PI / 2 - half, true); s.closePath(); k.add('joint', cutout(s, z1 - zb, .0008, 48), 0, C, zb, {}); };   // a layer of mortar, r0 to r1 from the centre of the arch
    const tiles = (r0, z1, turn, down) => herring(l, w, j, 1.9, turn, (x, z, ry) => { const c = Math.cos(ry), s = Math.sin(ry), P = clip(cutUp(rect(0, 0, w, l), 2).map(([p, q]) => [x + p * c + q * s, z - p * s + q * c]), -S, S, zb, z1); if (!P || area2(P) < 2e-4) return; const m = centre(P);
      const g = prism(P.map(q => [q[0] - m[0], q[1] - m[1]]), t, { r: .002, bump: .0015, seed: k.rand() * 99 }); k.add('tile', bend(g, (X, Y, Z) => down ? on(m[0] - X, r0 + t - Y, m[1] + Z) : on(m[0] + X, r0 + Y, m[1] + Z)), 0, 0, 0, { c: k.tint(.13, .06) }); });
    skin(R + .003, R + t - .001, zf - .004); tiles(R, zf, Math.PI / 4, 1); skin(R + t - .002, R + t + .009, zf - .16); tiles(R + t + .010, zf - .34, 0, 0); skin(R + t + .008, R + 2 * t + .006, zf - .346); skin(R + 2 * t + .005, R + 2 * t + .018, zf - .75);
    for (const s of [-1, 1]) { k.box('white', .20, y0 + .02, zf - zb - .05, s * (a + .10), (y0 + .02) / 2, (zf + zb) / 2 - .01, { r: .008, wob: .003, wf: 3 }); k.add('white', bend(rbox(.20, .34, zf - zb - .40, { r: .01, wob: .003, wf: 5, len: .05 }), (x, y, z) => { const X = s * (a + .10) + x, q = s * X; return [x, y - (y > 0 ? .10 * smooth(a + .2, a - .05, q) : 0), z]; }), s * (a + .10), y0 + .19, (zf + zb) / 2 - .18, {}); }
    for (const z of [zf - .35, zb + .45]) { k.add('iron', tube([[-a - .22, y0 + .03, z], [a + .22, y0 + .03, z]], .010, 10), 0, 0, 0); for (const s of [-1, 1]) k.box('iron', .012, .14, .14, s * (a + .206), y0 + .03, z, { r: .003, rx: Math.PI / 4 }); } k.box('white', 2 * a + .2, y0 + f + .02, .12, 0, (y0 + f + .02) / 2, zb - .03, { r: .008, wob: .003, wf: 3 });
    return { r: 1.32, y: .98, x: 0, z: 0, lamp: [-.1, 1.05, .85], el: 6 };
  },

  // A wall of cross-laminated timber: boards glued in layers that cross, the cut edges showing end grain, then wood fibre insulation
  // and an outer skin of weathered boards on battens, fixed to a concrete base with steel angles
  clt(k, L, mode) {
    const lt = .02, nL = 5, bw = .14, tint = () => k.tint(.08, .03);
    const panel = (W, H) => { for (let i = 0; i < nL; i++) { const z = -i * lt - lt / 2, vert = i % 2 === 0; if (vert) for (let x = 0; x < W - .001; x += bw) { const w = Math.min(bw, W - x) - .001; k.beam('unit', w, H, lt - .0005, -x - w / 2, H / 2, z, { grain: 'y', r: .0008, c: tint() }); } else for (let y = 0; y < H - .001; y += bw) { const h = Math.min(bw, H - y) - .001; k.beam('unit', W, h, lt - .0005, -W / 2, y + h / 2, z, { grain: 'x', r: .0008, c: tint() }); } } };
    if (mode === 'sample') { k.within({ x: .14, z: .06 }, () => panel(.32, .3)); k.box('fibre', .2, .25, .06, .12, .125, -.18, { r: .002, ry: .3 }); return { r: .3, y: .15 }; }
    const W = 1.9, H = 2.0, base = .2, xf = W * .22, xs = W * .46; k.box('concrete', W + .1, base, .45, -W / 2, base / 2, -.05, { r: .004, wob: .001, wf: 4 });
    k.within({ y: base }, () => {
      panel(W, H); for (let x = xf; x < W - .02; x += .6) { const w = Math.min(.6, W - x); k.box('fibre', w - .0015, H - .02, .06, -x - w / 2, H / 2 + .01, .03, { r: .0015, c: k.tint(.05, .02) }); }
      for (const y of [.10, .68, 1.28, 1.88]) k.beam('skin', W - xs + .05, .045, .028, -(W + xs - .05) / 2, y, .074, { grain: 'x' }); for (let x = xs, i = 0; x < W - .06; x += .115, i++) k.beam('skin', Math.min(.11, W - x), H - .03 - (i % 3) * .002, .019, -x - Math.min(.11, W - x) / 2, H / 2 + .01, .0975, { grain: 'y', c: k.tint(.12, .04) });
      const x = -.2, bolt = (px, py, pz, o) => k.add('steel', tube([[0, 0, 0], [0, 0, .007]], .0065, 6), px, py, pz, o); k.box('steel', .16, .10, .003, x, .05, .0015, { r: .0008 }); k.box('steel', .16, .003, .09, x, .0015, .045, { r: .0008 }); for (const d of [-.055, 0, .055]) for (const y of [.045, .08]) bolt(x + d, y, .003); for (const d of [-.045, .045]) bolt(x + d, .003, .055, { rx: -Math.PI / 2 });
    });
    return { r: 1.25, y: 1.08, x: -.9 };
  },

  // A window in a painted wall behind a concrete sun-breaker: a ledge above and below, and between them upright blades turned away from the low sun
  brise(k, L, mode) {
    const piece = (w, h, d, x, y, z, ry = 0) => k.box('unit', w, h, d, x, y, z, { r: .004, wob: .001, wf: 9, ry, c: k.tint(.04, .02) });
    if (mode === 'sample') { piece(.44, .07, .28, 0, .035, 0); for (const x of [-.12, .10]) piece(.055, .25, .20, x, .195, 0, .35); return { r: .29, y: .15 }; }
    const x0 = .75, y0 = .75, y1 = 2.0, D = .48, Y0 = y0 - .16, Y1 = y1 + .10; openWall(k, 'wall', 1.9, 2.4, .25, -.125, [-x0, x0, y0, y1]);
    for (const y of [y0 + .025, y1 - .025]) k.box('frame', 2 * x0, .05, .07, 0, y, -.12, { r: .002, grain: 'x' }); for (const x of [-x0 + .025, -.25, .25, x0 - .025]) k.box('frame', .05, y1 - y0 - .1, .07, x, (y0 + y1) / 2, -.12, { r: .002 });
    k.box('glass', 2 * x0 - .06, y1 - y0 - .06, .01, 0, (y0 + y1) / 2, -.12, { r: .001, flat: 1 });
    for (const y of [Y0 + .04, Y1 + .04]) piece(1.9, .08, D, 0, y, D / 2 - .002); for (let i = 0; i < 6; i++) piece(.065, Y1 - Y0 - .076, .36, -.8 + i * .32, (Y0 + .08 + Y1) / 2, D / 2 + .01, .35);
    return { r: 1.3, y: 1.22, x: 0, z: .1 };
  },
};
