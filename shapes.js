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
  const { r = .004, bump = 0, bf = 20, seed = 0, side = true } = o, n = poly.length, s = { p: [], u: [], i: [] }; let ax = 0, az = 0; for (const q of poly) { ax += q[0] / n; az += q[1] / n; }
  let area = 0; poly.forEach((q, i) => { const t = poly[(i + 1) % n]; area += q[0] * t[1] - t[0] * q[1]; }); if (area > 0) poly = [...poly].reverse();   // so that the top looks up
  const size = Math.min(...poly.map(q => Math.hypot(q[0] - ax, q[1] - az))) || .001, ring = (inset, y, top) => { const b = s.p.length / 3, f = 1 - Math.min(.98, inset / size); let L = 0; poly.forEach((q, i) => { const x = ax + (q[0] - ax) * f, z = az + (q[1] - az) * f; s.p.push(x, y + (top && bump ? bump * fbm3(x * bf + seed, seed * 3.3, z * bf) : 0), z); if (top) s.u.push(x, z); else { s.u.push(L, y); const t = poly[(i + 1) % n]; L += Math.hypot(t[0] - q[0], t[1] - q[1]); } }); return b; };
  const join = (a, b) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; s.i.push(a + i, a + j, b + i, a + j, b + j, b + i); } };
  if (side) join(ring(0, 0), ring(0, h - r));
  let last = ring(0, h - r, 1); const steps = DETAIL > .7 ? [[.3, .55], [.65, .88], [1, 1]] : [[1, 1]]; for (const [a, b] of steps) { const q = ring(r * a * a, h - r + r * b, 1); join(last, q); last = q; }
  for (const f of bump && size > .03 ? [.35, .7] : [.55]) { const q = ring(size * f, h, 1); join(last, q); last = q; }
  const c = s.p.length / 3; s.p.push(ax, h + (bump ? bump * fbm3(ax * bf + seed, seed * 3.3, az * bf) : 0), az); s.u.push(ax, az); for (let i = 0; i < n; i++) s.i.push(last + i, last + (i + 1) % n, c); return normals(s);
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
    // a slightly different colour for every piece: v = lighter or darker, h = warmer or cooler
    tint: (v = .1, h = .03) => { const a = 1 + (rand() * 2 - 1) * v, b = (rand() * 2 - 1) * h; return [a * (1 + b), a, a * (1 - b)]; },
    add(slot, s, x = 0, y = 0, z = 0, o = {}) {                    // o: rx ry rz, c colour, uv offset (default random), flat = no random offset
      const g = slots[slot] ??= { p: [], n: [], u: [], c: [], i: [] }, b = g.p.length / 3, c = o.c || [1, 1, 1], uo = o.uv ? o.uv[0] : o.flat ? 0 : rand() * 7, vo = o.uv ? o.uv[1] : o.flat ? 0 : rand() * 7;
      M.multiplyMatrices(stack[stack.length - 1], m4.compose(P0.set(x, y, z), q.setFromEuler(e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), S0)); const t = M.elements, n = s.p.length;
      for (let i = 0; i < n; i += 3) { const X = s.p[i], Y = s.p[i + 1], Z = s.p[i + 2], A = s.n[i], B = s.n[i + 1], C = s.n[i + 2]; g.p.push(t[0] * X + t[4] * Y + t[8] * Z + t[12], t[1] * X + t[5] * Y + t[9] * Z + t[13], t[2] * X + t[6] * Y + t[10] * Z + t[14]); g.n.push(t[0] * A + t[4] * B + t[8] * C, t[1] * A + t[5] * B + t[9] * C, t[2] * A + t[6] * B + t[10] * C); g.c.push(c[0], c[1], c[2]); }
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
    if (lead && bond === 'english') { for (s = 0; s < lim; s += L + j) { lay(main, c, s, L, 0, W); if (s > 0) lay(main, c, s, L, W + j, L - W - j); } return; }
    if (!lead) { lay(main, c, W + j, q, 0, L); s = W + q + 2 * j; }
    if (bond === 'english') for (; s < lim; s += W + j) lay(main, c, s, W, 0, L);
    else for (let i = lead ? 0 : 1; s < lim; i++) { if (i % 2 === 0 || (!lead && i % 2 === 0)) { lay(main, c, s, L, 0, W); if (s > 0) lay(main, c, s, L, W + j, L - W - j); s += L + j; } else { lay(main, c, s, W, 0, L); s += W + j; } }   // flemish: long, short, long, short
  };
  for (let c = 0; c < n; c++) for (const main of [true, false]) { row(main, c); bed(main, c); }
}
// A coat of plaster round the same corner. top(a) = height of its torn edge; a < 0 on the long side, a > 0 on the short side
function coat(k, slot, o) {
  const { t, len, ret = .55, top, base = 0, off = 0, wave = .002, wf = 3, step = DETAIL > .7 ? .012 : .025, rows = DETAIL > .7 ? 34 : 14, c } = o, seed = k.rand() * 50, R = Math.min(o.R || .03, (t + off) * (t + off < .006 ? 1.3 : 2.2)), arc = R * Math.PI / 2, a0 = -len, a1 = ret + arc, na = Math.ceil((a1 - a0) / step);
  const pt = (a, d) => { if (a <= 0) return [a - R, d + R - R, 0, 1]; if (a < arc) { const A = a / arc * Math.PI / 2, q = R + d + .002 * Math.sin(2 * A); return [-R + Math.sin(A) * q, -R + Math.cos(A) * q, Math.sin(A), Math.cos(A)]; } return [d, -R - (a - arc), 1, 0]; };
  const f = (u, v) => { const a = mix(a0, a1, u), T = Math.max(0, top(a > arc ? a - arc + R : a > 0 ? 0 : a - R)), body = Math.min(1, v / .94), y = T * body, th = off + (v > .94 ? t * (1 - (v - .94) / .06 * 1.02) : t + wave * fbm3(a * wf + seed, y * wf, 3)); const q = pt(a, th); return [q[0], base + y + (v > .94 ? (noise3(a * 60, seed, v * 9)) * .002 : 0), q[1]]; };
  k.add(slot, sheet(f, na, rows, (u, v) => [mix(a0, a1, u), top(mix(a0, a1, u)) * Math.min(1, v / .94) + Math.max(0, v - .94) * .2]), 0, 0, 0, { c });
}
const torn = (hi, lo, at, soft, seed, rough = .05) => a => { const x = a < 0 ? -a : a * .8, t = mix(hi, lo, smooth(at, at + soft, x)); return Math.max(0, t + rough * fbm3(a * 6 + seed, seed, 0) + rough * .45 * noise3(a * 34, seed, 1) + rough * .2 * noise3(a * 110, seed, 2)); };

// Rounded, slightly random outline of a stone, from a cell of points
const chaikin = (p, n = 1) => { for (; n--;) p = p.flatMap((q, i) => { const t = p[(i + 1) % p.length]; return [[q[0] * .75 + t[0] * .25, q[1] * .75 + t[1] * .25], [q[0] * .25 + t[0] * .75, q[1] * .25 + t[1] * .75]]; }); return p; };
// Split a rectangle w x h into cells round the points, with a gap between them
function cells(w, h, pts, gap, even = 1, stretch = 1) {
  const near = (relax) => pts.map((s, i) => { let P = [[0, 0], [w, 0], [w, h], [0, h]]; for (let j = 0; j < pts.length; j++) { if (j === i) continue; const t = pts[j], nx = (t[0] - s[0]) / stretch / stretch, ny = t[1] - s[1], L = Math.hypot(nx, ny); if (L > (relax ? 9 : 9)) continue; const m = ((t[0] + s[0]) / 2) * nx + ((t[1] + s[1]) / 2) * ny - (relax ? 0 : gap / 2 * L), o = []; for (let a = 0; a < P.length; a++) { const A = P[a], B = P[(a + 1) % P.length], da = A[0] * nx + A[1] * ny - m, db = B[0] * nx + B[1] * ny - m; if (da <= 0) o.push(A); if (da * db < 0) { const q = da / (da - db); o.push([mix(A[0], B[0], q), mix(A[1], B[1], q)]); } } P = o; if (!P.length) break; } return P; });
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
// The outline of a unit, its long sides waved (interlocking pavers): n waves of depth d
const waved = (l, w, n, d) => { const p = [], m = DETAIL > .7 ? 8 : 4; for (let i = 0; i <= n * m; i++) { const t = i / (n * m); p.push([-l / 2 + l * t, -w / 2 + d * Math.sin(t * n * Math.PI * 2)]); } for (let i = 0; i <= n * m; i++) { const t = 1 - i / (n * m); p.push([-l / 2 + l * t, w / 2 + d * Math.sin(t * n * Math.PI * 2)]); } return p; };

// Cut an outline by a convex outline (both [[x, z]...])
function clipTo(poly, conv) {
  let sgn = 0; conv.forEach((q, i) => { const t = conv[(i + 1) % conv.length]; sgn += q[0] * t[1] - t[0] * q[1]; }); sgn = Math.sign(sgn) || 1;
  for (let e = 0; e < conv.length && poly.length > 2; e++) { const A = conv[e], B = conv[(e + 1) % conv.length], side = q => sgn * ((B[0] - A[0]) * (q[1] - A[1]) - (B[1] - A[1]) * (q[0] - A[0])), o = [];
    for (let i = 0; i < poly.length; i++) { const P = poly[i], Q = poly[(i + 1) % poly.length], a = side(P), b = side(Q); if (a >= 0) o.push(P); if (a * b < 0) { const t = a / (a - b); o.push([mix(P[0], Q[0], t), mix(P[1], Q[1], t)]); } } poly = o; }
  return poly.length > 2 ? poly : null;
}
// Move every edge of a convex outline inwards by d
const shrink = (poly, d) => { const c = centre(poly); return poly.map(q => { const l = Math.hypot(q[0] - c[0], q[1] - c[1]) || 1; return [q[0] - (q[0] - c[0]) / l * d * 1.4, q[1] - (q[1] - c[1]) / l * d * 1.4]; }); };

// The lower wall that carries a roof piece: brick core with a smooth coat
const stub = (k, slot, w, h, d, x, z) => k.box(slot, w, h, d, x, h / 2, z, { r: .012, wob: .003, wf: 3, len: .12 });

/* ---- surfaces shared by many pieces ---- */
const COMMON = {
  ground: { s: 'earth', film: .3, macro: .1 }, plinth: { s: 'concrete', c: ['#b7b4ad', '#a19e97', '#c9c6bf'], k: { hole: .25, stain: .25 }, tile: 1.2 },
  joint: { s: 'mortar' }, white: { s: 'plaster', c: ['#efece4', '#dcd6c9', '#b3a998'], k: { trowel: .7, stain: .3 } }, paint: { s: 'plain', c: ['#e9e8e3'], k: { rough: .55, soak: .05, grain: .6 } },
  timber: { s: 'wood', c: ['#a87b50', '#7d5333', '#c79c6c'] }, timberEnd: { s: 'endgrain' }, board: { s: 'wood', c: ['#c2a073', '#9c7649', '#d8bd93'], k: { knot: .7, saw: .4 } }, boardEnd: { s: 'endgrain' },
  steel: { s: 'metal', c: ['#8f9496'], k: { rust: .25, dull: .8 } }, paper: { s: 'plain', c: ['#33332f'], k: { rough: .85 } }, concrete: { s: 'concrete' }, screed: { s: 'concrete', c: ['#9b978e', '#827e75', '#b3afa5'], k: { hole: .3, grit: .35 } },
  poleR: { s: 'plain', c: ['#b3241d'], k: { rough: .5, soak: .05 } }, poleW: { s: 'plain', c: ['#eceae4'], k: { rough: .5, soak: .05 } }, brick: { s: 'brick' }, mud: { s: 'mud' }, lampMetal: { s: 'metal', c: ['#2f3336'], k: { dull: .7 } },
};

/* ---- builders ---- */
const BUILD = {
  // Any wall of bricks or blocks, bare or with coats of plaster that are torn back to show what is underneath
  brickwall(k, L, mode) {
    const [l, w, h] = L.unit.map(v => v / 1000), j = L.joint / 1000, u = { r: .004, wob: .0022, chip: .003, wf: 13, len: .035, ...L.worn };
    if (mode === 'sample') {
      const y = h / 2, one = (x, yy, z, ry, o) => k.add('unit', rbox(l, h, w, { ...u, seed: k.rand() * 9 | 0, len: .02 }), x, yy, z, { ry, c: k.tint(L.v ?? .1, .04), ...o });
      if (L.hollow) { k.add('unit', hollow(l, h, w, L.hollow), .02, 0, -.04, { ry: .30, c: k.tint(.05, .02) }); return { r: .33, y: .09, el: 30 }; }
      one(-.02, y, .10, .32); one(-l * .62, y, -.12, .02); one(l * .42, y, -.12, -.03); if (L.frog) { const [a, b, d] = L.frog.map(v => v / 1000), s = rbox(l, h, w, { ...u, seed: 4, len: .009 }); k.add('unit', bend(s, (x, Y, z) => [x, Y > h * .4 ? Y - d * smooth(a / 2 + .006, a / 2 - .008, Math.abs(x)) * smooth(b / 2 + .006, b / 2 - .006, Math.abs(z)) : Y, z]), -l * .1, h * 1.5 + .001, -.125, { ry: .05, c: k.tint(.08, .04) }); } else one(-l * .1, h * 1.5 + .001, -.125, .05); if (L.coats) { const c = L.coats[0], a = .26; k.box('coat0', a, .02, a * .8, .30, .01, .11, { r: .006, wob: .003, wf: 9, len: .02, ry: -.2 }); }
      return { r: .30, y: .07 };
    }
    const H = L.h ?? 2.02, len = L.len ?? 1.95, ret = L.ret ?? .8, T = L.bond === 'stretcher' ? w : l, wall = { j, bond: L.bond, len, ret, h: H, tilt: L.tilt ?? .006, dirt: .25 };
    const bar = (x, y, z) => { if (y < H * .72 && k.rand() < .5) return; for (const [s, r] of [[.0975, .34], [-.0975, 0]]) if (r) { k.box('grout', .13, .03, .115, x + s, y - .022, z, { r: .006, wob: .003, wf: 30, len: .03 }); k.add('bar', tube([[0, -.1, 0], [.004, .2, .002], [0, r + k.between(-.03, .03), 0]], .0065, 8), x + s, y, z); } };
    brickwork(k, { ...wall, L: l, W: w, H: h, unit: { ...u, len: .10 }, rake: Math.max(2.5, L.rake ?? 4) / 1000, end: L.end ?? (L.back ? .72 : L.coats ? .22 : .5), v: L.v ?? .12, hue: L.hue ?? .05, T, hollow: L.hollow, onTop: L.bars && ((x, y, z, main) => { if (main) bar(x, y, z); }) });
    if (L.back) { const [bl, bw, bh] = L.back.unit.map(v => v / 1000), g = w + .012; k.within({ x: -g, z: -g }, () => brickwork(k, { ...wall, L: bl, W: bw, H: bh, j: .012, bond: 'stretcher', len: len - .1, ret: ret - .06, unit: { r: .003, wob: .0012, chip: .002, wf: 11, len: .1 }, rake: .003, end: .2, v: .08, hue: .02, T: bw, slot: 'back', joint: L.surf.backJoint ? 'backJoint' : 'joint' })); }
    if (L.vigas) for (const x of [-.40, -.88, -1.36]) { const y = H - .30 + k.between(-.01, .01), r = k.between(.050, .060); pole(k, 'pole', [[x, y + .02, -.3], [x + .004, y + .008, 0], [x - .003, y, .20], [x + .002, y - .010, .36 + k.between(-.03, .03)]], q => r * (1 + .05 * noise3(q * 5, x * 9, 1))); }
    (L.coats || []).forEach((c, i) => coat(k, 'coat' + i, { t: c.t / 1000, off: L.coats.slice(0, i).reduce((s, q) => s + q.t / 1000, 0), len, ret, R: (c.R || 20) / 1000, wave: (c.wave || 1) / 1000, wf: c.wf || 3, top: torn(H * (c.hi ?? .97 - i * .04), H * (c.lo ?? .05), c.at ?? .75 - i * .22, c.soft ?? .75, 3 + i * 7, c.rough ?? .06) }));
    return { r: L.h ? 1.12 : 1.35, y: L.h ? .74 : .95, x: -.55, el: L.bars ? 20 : undefined };
  },

  // Wooden shingles on boards, with a painted corner post
  shingles(k, L, mode) {
    const lenS = L.length / 1000, exp = L.exposure / 1000, butt = L.butt / 1000, tip = L.tip / 1000, one = (w, seed) => { const b = rbox(w, lenS, butt, { r: .0012, wob: .0007, wf: 30, len: .045, seed, grain: 'y' }), cup = k.between(-.004, .010) * (w / .15) ** 2; return bend(b, (x, y, z) => { const t = clamp(.5 - y / lenS, 0, 1), th = mix(tip, butt, t) / butt; return [x + .0008 * noise3(y * 30, seed, x * 4), y, (z + butt / 2) * th + cup * (4 * x * x / w / w) * t]; }); };
    const lay = (w, i, x, y, z, o) => k.add(L.surf.old && o.old ? 'old' : 'unit', one(w, i), x, y, z, { c: k.tint(.15, .05), ...o });
    if (mode === 'sample') {
      lay(.125, 1, -.235, .001, .055, { rx: -Math.PI / 2, ry: .10, old: 1 }); lay(.15, 2, .02, .001, .075, { rx: -Math.PI / 2, ry: -.05 });
      k.within({ x: .05, y: .0, z: -.17, rx: -.30 }, () => { for (let r = 0; r < 2; r++) for (let x = -.26, i = 0; x < .22; i++) { const w = k.between(.09, .16); lay(w, i + r * 5 + 3, x + w / 2, lenS / 2 + r * exp, .004 + r * .012, { rx: -.02, old: x < -.02 }); x += w + .004; } }); k.beam('timber', .44, .05, .09, .05, .24, -.285, { rx: -.30 }); k.beam('timber', .05, .32, .05, .05, .13, -.35, { rx: .2 });
      return { r: .37, y: .16, z: -.05 };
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
    k.box('white', W + .115, 1.05, .115, -.0575, .525, z0 - .0575, { r: .004, wob: .0015, wf: 3 }); k.box('white', .115, .8, D, a - .0575, .40, 0, { r: .004, wob: .0015, wf: 3 }); k.box('band', W, .11, .013, 0, .055, z0 + .0066, { r: .004 }); k.box('band', .013, .11, D - .013, a + .0066, .055, .0066, { r: .004 });
    return { r: 1.12, y: .12, x: 0, el: 30, sunk: .2 };
  },

  // Glazed tiles set as a framed panel in a brick wall
  tilepanel(k, L, mode) {
    const U = L.unit || [L.tile, L.tile, 10], s = U[0] / 1000, th = U[2] / 1000, j = L.joint / 1000,   // a look with only tile (mm) is square; its 10 mm thickness is for the drawing only
    one = (slot, x, y, z, w, h, o) => { const f = { r: .0016, wob: .0012, wf: 9, len: .05, seed: k.rand() * 9 | 0 }; k.add(slot, rbox(w, h, th, { ...f, faces: 'Z' }), x, y, z, { uv: [s / 2 - 5 * .173 % s, s / 2 - 5 * .091 % s], c: k.tint(.045, .02), ...o }); k.add('body', rbox(w, h, th, { ...f, faces: 'xXyYz' }), x, y, z, o); };
    if (mode === 'sample') { one('glaze', -.05, th / 2, .085, s, s, { rx: -Math.PI / 2, ry: .18 }); k.within({ x: .02, y: 0, z: -.12, rx: -.30, ry: -.10 }, () => { one('glaze', -.12, s / 2, .0, s, s, {}); one('glaze', .11, s / 2, 0, s, s, {}); }); k.box('timber', .34, .08, .04, .02, .04, -.198, { grain: 'x', ry: -.1 }); one('glaze', .25, th / 2, .10, s, s, { rx: Math.PI / 2, ry: 0, rz: .3 }); return { r: .32, y: .09 }; }
    const nx = 4, ny = L.rows || 6, p = s + j, w = nx * p, h = ny * p, cx = -.80, y0 = .52, B = .075, [bl, bw, bh] = [.226, .11, .07];
    brickwork(k, { L: bl, W: bw, H: bh, j: .010, bond: 'english', len: 1.95, ret: .62, h: 2.06, unit: { r: .004, wob: .002, chip: .003, wf: 13, len: .10 }, end: .22, slot: 'brick', dirt: .3 });
    const z = .006; k.box('joint', w + 2 * B + .024, h + 2 * B + .024, .02, cx, y0 + h / 2, z - .008, { r: .002, wob: .001 });
    for (let i = 0; i < nx; i++) for (let q = 0; q < ny; q++) one('glaze', cx - w / 2 + (i + .5) * p, y0 + (q + .5) * p, z + th / 2 + .002 + k.between(0, .0014), s, s, { rx: k.between(-.006, .006), ry: k.between(-.006, .006), rz: k.between(-.004, .004) });
    const edge = (x, y, len, rz) => { const o = { rz, rx: k.between(-.006, .006), ry: k.between(-.006, .006), c: k.tint(.045, .02) }, f = { r: .0016, wob: .0010, wf: 9, len: .05, seed: k.rand() * 9 | 0 }, q = rbox(len, B - .004, th, { ...f, faces: 'Z' }), u = q.u.map((v, i) => i % 2 ? (v - 5 * .091) / (B - .004) * s + s / 2 : v - 5 * .173 + s / 2); k.add('border', { ...q, u }, x, y, z + th / 2 + .004, { ...o, uv: [0, 0] }); k.add('body', rbox(len, B - .004, th, { ...f, faces: 'xXyYz' }), x, y, z + th / 2 + .004, o); };
    for (const y of [y0 - B / 2 - .003, y0 + h + B / 2 + .003]) for (let i = 0; i < nx; i++) edge(cx - w / 2 + (i + .5) * p, y, s, 0); for (const x of [cx - w / 2 - B / 2 - .003, cx + w / 2 + B / 2 + .003]) { for (let q = 0; q < ny; q++) edge(x, y0 + (q + .5) * p, s, Math.PI / 2); for (const y of [y0 - B / 2 - .003, y0 + h + B / 2 + .003]) one('border', x, y, z + th / 2 + .004, B - .004, B - .004, { uv: [.025 - 5 * .173 % s, .10 - 5 * .091 % s] }); }
    return { r: 1.3, y: 1.0, x: -.62 };
  },

  // A floor laid unit by unit: grid, running bond, strips, herringbone, flags, interlocking pavers, small cubes or one coat of mud.
  // One corner is lifted to show the bed and the base under it. Indoors a wall with skirting stands behind, outdoors an edging
  floor(k, L, mode) {
    const [l, w, t] = L.unit.map(v => v / 1000), j = L.joint / 1000, P = L.pattern, out = !!L.outdoor, S = L.surf.unit.s, wood = S === 'wood', st = L.surf.unit;
    const shape = S === 'brick' ? { r: .004, wob: .0014, chip: .0022, wf: 13, len: .04 } : wood ? { r: .0009, len: .06 } : S === 'concrete' ? { r: .003, wob: .0006, wf: 20, len: .04 } : S === 'glaze' ? { r: .0014, len: .04 } : st.k?.gloss ? { r: .0012, len: .06 } : { r: .003, wob: .0008, wf: 18, len: .05 };
    const tint = () => k.tint(S === 'brick' ? .12 : wood ? .11 : S === 'stone' ? .07 : .05, S === 'brick' || wood ? .05 : .02), rough = S === 'stone' && !st.k?.gloss ? { bump: P === 'calcada' ? .003 : .0022, bf: P === 'calcada' ? 34 : 9 } : {};
    const unit = (slot, poly, x, z, a, o = {}) => {                                                 // poly in the unit's own frame (centred), turned by a
      const c = o.c || tint(), y = -t + (o.dy || 0), isRect = o.l && !o.cut;
      if (isRect) return k.add(slot, rbox(o.l, t, o.w, { ...shape, seed: k.rand() * 9 | 0, grain: wood ? (o.l >= o.w ? 'x' : 'z') : 'y' }), x, y + t / 2, z, { ry: -a, c, rx: o.rx || 0, rz: o.rz || 0 });
      k.add(slot, prism(poly, t, { r: shape.r, seed: k.rand() * 50, ...rough, ...o.pr }), x, y, z, { ry: -a, c, ...(o.uv ? { uv: o.uv } : {}) });
    };
    if (mode === 'sample') {
      const cutL = Math.min(l, P === 'strip' ? .42 : .30), cutW = Math.min(w, .30), one = (slot, x, z, a, o = {}) => unit(slot, P === 'uni' ? waved(l, w, 2, .009) : rect(0, 0, cutL, cutW), x, z, a, { l: P === 'uni' ? 0 : cutL, w: cutW, ...o });
      if (P === 'mud') { k.box('bed', .30, .05, .24, -.02, .025, .0, { r: .02, wob: .006, wf: 8, len: .03 }); const pts = []; for (let i = 0; i < 9; i++) { const A = i / 9 * Math.PI * 2, R = k.between(.10, .14); pts.push([Math.cos(A) * R * 1.2, Math.sin(A) * R]); } k.add('unit', prism(pts, t, { r: .006, bump: .002, bf: 8 }), .02, .05, .02, { ry: .4 }); return { r: .30, y: .06 }; }
      if (P === 'calcada') { k.within({ y: t }, () => { for (let i = 0; i < 12; i++) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [u * l / 2 + k.between(-.006, .006), v * l / 2 + k.between(-.006, .006)]); unit(i % 4 ? 'unit' : 'unitB', q, (i % 4 - 1.5) * .085 + k.between(-.01, .01), (Math.floor(i / 4) - 1) * .085 + k.between(-.01, .01), k.between(-.4, .4), { pr: { r: .006 } }); } }); return { r: .26, y: .05 }; }
      const gx = (P === 'uni' ? l : cutL) / 2 + .02; k.within({ y: t }, () => { one('unit', -gx, .10, .12); one(L.surf.unitB ? 'unitB' : 'unit', gx, .12, -.10); });
      k.within({ x: .0, y: 0, z: -.16 }, () => one(L.surf.border ? 'border' : L.surf.edge ? 'edge' : 'unit', 0, 0, .06, { rx: -1.2, dy: cutW / 2 * Math.sin(1.2) + t * Math.cos(1.2) / 2 + t / 2 + .002 }));
      return { r: .33, y: .08 };
    }
    // ---- the floor ----
    const W = 1.9, D = 1.75, a = -W / 2, b = W / 2, z0 = -D / 2, z1 = D / 2, X1 = b - .48, Z1 = z1 - .42, inner = !out;
    const bedT = P === 'mud' ? .05 : wood ? (P === 'strip' ? .003 : .004) : out ? .03 : .025, baseT = P === 'mud' ? .12 : wood && P === 'strip' ? .018 : out ? .12 : .07, d = t + bedT + baseT;
    const lifted = (x, z, slack = 0) => x > X1 - slack + .05 * noise3(z * 9, 1, 0) && z > Z1 - slack + .05 * noise3(x * 9, 2, 0);
    const layer = (slot, y0, y1, gap, o = {}) => { const xa = X1 + gap, za = Z1 + gap; k.box(slot, xa - a, y1 - y0, D, (a + xa) / 2, (y0 + y1) / 2, 0, { r: .002, len: .1, ...o }); k.box(slot, b - xa, y1 - y0, za - z0, (xa + b) / 2, (y0 + y1) / 2, (z0 + za) / 2, { r: .002, len: .1, ...o }); };
    layer('base', -d, -t - bedT, .22, P === 'mud' || out ? { wob: .006, wf: 8, r: .01 } : {}); layer('bed', -t - bedT, -t + .0004, .10, { wob: .0012, wf: 14 });
    const B = (L.border || 0) / 1000, edge = L.surf.edge ? .07 : 0, fx0 = a + B + edge, fx1 = b - B - edge, fz0 = z0 + B + edge, fz1 = z1 - B - edge;
    if (P !== 'mud') layer('joint', -t, -(out ? .007 : Math.min(.0025, t * .12)), 0);
    const put = (slot, x, z, ll, ww, ang, X0, X9, Z0, Z9, o = {}) => {                         // one unit, cut to the field
      const local = o.poly || rect(0, 0, ll, ww), world = local.map(([u, v]) => [x + u * Math.cos(ang) - v * Math.sin(ang), z + u * Math.sin(ang) + v * Math.cos(ang)]), [cx, cz] = centre(world); if (lifted(cx, cz)) return;
      const inside = world.every(q => q[0] >= X0 - 1e-6 && q[0] <= X9 + 1e-6 && q[1] >= Z0 - 1e-6 && q[1] <= Z9 + 1e-6);
      if (inside) return unit(slot, local, x, z, ang, { l: o.poly ? 0 : ll, w: ww, ...o });
      const c = clip(world, X0, X9, Z0, Z9); if (!c || area2(c) < ll * ww * .06) return; const m = centre(c);
      unit(slot, c.map(q => [(q[0] - m[0]) * Math.cos(ang) + (q[1] - m[1]) * Math.sin(ang), -(q[0] - m[0]) * Math.sin(ang) + (q[1] - m[1]) * Math.cos(ang)]), m[0], m[1], ang, { cut: 1, ...o });
    };
    const F = [fx0, fx1, fz0, fz1];
    if (P === 'grid' || P === 'flag') { const p = l + j, nx = Math.ceil((fx1 - fx0) / p), nz = Math.ceil((fz1 - fz0) / p), sx = fx0 + ((fx1 - fx0) - (nx * p - j)) / 2, sz = fz0 + ((fz1 - fz0) - (nz * p - j)) / 2;
      for (let i = 0; i < nx; i++) for (let q = 0; q < nz; q++) { const x = sx + i * p + l / 2, z = sz + q * p + l / 2, jit = P === 'flag' ? .004 : 0, o = P === 'flag' ? { dy: k.between(-.002, .002), poly: [[-l / 2, -l / 2], [l / 2, -l / 2], [l / 2, l / 2], [-l / 2, l / 2]].map(([u, v]) => [u + k.between(-.005, .005), v + k.between(-.005, .005)]) } : L.patUv ? { poly: rect(0, 0, l, l), uv: [l / 2, l / 2] } : {};
        put('unit', x + k.between(-jit, jit), z + k.between(-jit, jit), l, l, P === 'flag' ? k.between(-.01, .01) : L.patUv ? (i + q) % 2 * 0 : 0, ...F, o); } }
    if (P === 'bond' || P === 'uni') { const pz = w + j, px = l + j, nz = Math.ceil((fz1 - fz0) / pz) + 1;
      for (let q = 0; q < nz; q++) for (let x = fx0 - (q % 2 ? px / 2 : 0); x < fx1; x += px) { const red = L.surf.unitB && (q < 2 || q >= nz - 3); put(red ? 'unitB' : 'unit', x + l / 2, fz0 + q * pz + w / 2, l, w, 0, ...F, P === 'uni' ? { poly: waved(l, w, 2, .009) } : {}); } }
    if (P === 'strip') { const pz = w + j; for (let z = fz0 + w / 2; z < fz1 + w / 2; z += pz) { let x = fx0 - k.between(0, l * .8); while (x < fx1) { const ll = k.pick([l, l, l * .55, l * .75, l * .4]); put('unit', x + ll / 2, z, ll - j, w, 0, ...F); x += ll; } } }
    if (P === 'herring') { const c = Math.SQRT1_2, A = Math.PI / 4, lw = l + j, ww = w + j, cx = (fx0 + fx1) / 2, cz = (fz0 + fz1) / 2, n = Math.ceil(Math.hypot(W, D) / Math.min(ww, lw)) + 4;
      for (let i = -n; i <= n; i++) for (let m = -Math.ceil(n * ww / lw) - 2; m <= Math.ceil(n * ww / lw) + 2; m++) { const ox = i * ww + m * lw, oz = i * ww - m * lw;
        for (const [u, v, ll, wd] of [[ox + lw / 2, oz + ww / 2, l, w], [ox + ww / 2, oz + ww + lw / 2, w, l]]) { const X = cx + (u * c - v * c) * 1, Z = cz + (u * c + v * c) * 1; if (Math.abs(X - cx) > W && Math.abs(Z - cz) > D) continue; if (X < fx0 - lw || X > fx1 + lw || Z < fz0 - lw || Z > fz1 + lw) continue; put('unit', X, Z, ll, wd, A, ...F); } } }
    if (P === 'calcada') { const p = l + j; for (let z = fz0 + l / 2; z < fz1 + l / 2; z += p) for (let x = fx0 + l / 2 + (Math.round(z / p) % 2) * p / 2; x < fx1 + l / 2; x += p * k.between(.96, 1.04)) { const wv = z - .16 * Math.sin((x - a) * Math.PI * 2 / .95), band = ((wv % .52) + .52) % .52 < .17, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [u * l / 2 + k.between(-.007, .005), v * l / 2 + k.between(-.007, .005)]);
      put(band ? 'unitB' : 'unit', x + k.between(-.004, .004), z + k.between(-.004, .004), l, l, k.between(-.25, .25), ...F, { poly: q, dy: k.between(-.0025, .0015) }); } }
    if (P === 'mud') { const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40; if (u < .25) pts.push([mix(a, b, u * 4), z0]); else if (u < .45) pts.push([b, mix(z0, Z1 - .05, (u - .25) / .2)]); else if (u < .7) { const s = (u - .45) / .25; pts.push([mix(b, X1 - .05, s) + .03 * noise3(s * 9, 4, 0), mix(Z1 - .05, z1, s) + .03 * noise3(s * 9, 5, 0)]); } else if (u < .85) pts.push([mix(X1 - .05, a, (u - .7) / .15), z1]); else pts.push([a, mix(z1, z0, (u - .85) / .15)]); }
      k.add('unit', prism(pts, t, { r: .012, bump: .004, bf: 3, seed: 5 }), 0, -t, 0, { c: [1, 1, 1] }); k.box('wall', W + .1, .55, .32, 0, .275 - .01, z0 - .16, { r: .05, wob: .012, wf: 4, len: .05 }); }
    if (B && L.surf.border) { const pieces = []; for (let x = a; x < b - 1e-3; x += (P === 'grid' ? l : .6) + j) pieces.push(['x', x]); const bl = L.patUv ? l : Math.min(.6, l * 2 || .6), p = bl + j;   // the border: a strip round the field, of the border stone or tiles
      for (const [Z, ZZ] of [[z0, z0 + B], [z1 - B, z1]]) for (let x = a; x < b; x += p) put('border', x + bl / 2, (Z + ZZ) / 2, bl, B - j, 0, a, b, Z, ZZ, L.patUv ? { poly: rect(0, 0, bl, B - j), uv: [bl / 2, (B - j) / 2] } : {});
      for (const [X, XX] of [[a, a + B], [b - B, b]]) for (let z = z0 + B + j; z < z1 - B; z += p) put('border', (X + XX) / 2, z + bl / 2, bl, B - j, Math.PI / 2, X, XX, z0 + B, z1 - B, L.patUv ? { poly: rect(0, 0, bl, B - j), uv: [bl / 2, (B - j) / 2] } : {}); }
    if (edge) { const [el, ew, eh] = [w, t, l]; for (const [x0, x9, z, along] of [[a, b, z0 + edge / 2, 'x'], [a, b, z1 - edge / 2, 'x']]) for (let x = x0 + .005; x < x9; x += ew + j) { if (lifted(x, z)) continue; k.add('edge', rbox(ew, eh, el, { ...shape, seed: k.rand() * 9 | 0 }), x + ew / 2, -eh / 2 + .001, z, { c: tint() }); }
      for (const x of [a + edge / 2, b - edge / 2]) for (let z = z0 + edge + .005; z < z1 - edge; z += ew + j) { if (lifted(x, z)) continue; k.add('edge', rbox(el, eh, ew, { ...shape, seed: k.rand() * 9 | 0 }), x, -eh / 2 + .001, z + ew / 2, { c: tint() }); } }
    if (inner) {                                                                                       // the room: a wall on two sides, with a skirting
      k.box('white', W + .115, 1.05, .115, -.0575, .525, z0 - .0575, { r: .004, wob: .0015, wf: 3 }); k.box('white', .115, .8, D, a - .0575, .40, 0, { r: .004, wob: .0015, wf: 3 });
      const sh = (L.skirting || 0) / 1000; if (sh) { const sl = L.skirtWood ? 'skirt' : L.surf.border ? 'border' : 'unit', th = L.skirtWood ? .016 : Math.min(.012, t); k.box(sl, W, sh, th, 0, sh / 2, z0 + th / 2, { r: .0015, grain: 'x', c: tint() }); k.box(sl, th, sh, D - th, a + th / 2, sh / 2, th / 2, { r: .0015, grain: 'z', c: tint() }); }
    }
    return { r: 1.12, y: .12, x: 0, el: 30, sunk: Math.max(0, d - .14) + .06 };
  },

  // A timber stud wall built up layer by layer and cut back in steps, so every layer shows: studs, sheathing, wrap and the outer skin
  // (painted boards, fibre cement planks, board and batten, three-coat stucco) or, seen from the room, insulation and drywall
  framewall(k, L, mode) {
    const sample = mode === 'sample', W = sample ? .44 : 1.9, H = sample ? .34 : 2.02, ret = sample ? 0 : .75, sk = L.skin, inside = sk === 'drywall' || sk === 'batt', cs = .406, sd = .089, st = .038, sh = .012;
    const tint = (v = .1) => k.tint(v, .04), side = (f) => { f(W, 1); if (ret) k.within({ ry: Math.PI / 2 }, () => f(ret, -1)); };   // f(length, dir): build one face running from the corner along -x (main) or, turned, along the return
    // the frame: studs at 406 mm, a bottom plate and a double top plate. Studs stand behind the face z = -sh
    side((len, dir) => { const X = v => -dir * v, zc = -sh - sd / 2, xs = []; for (let x = dir > 0 ? st / 2 : sd + sh + st / 2; x < len - st / 2 + .001; x += cs) xs.push(x); if (dir > 0 && len - xs[xs.length - 1] > .1) xs.push(len - st / 2);
      for (const x of xs) k.beam('stud', st, H - 3 * st, sd, X(x), st + (H - 3 * st) / 2, zc, { grain: 'y', c: tint() }); k.beam('stud', len, st, sd, X(len / 2), st / 2, zc, { grain: 'x', c: tint() }); for (const y of [H - 1.5 * st, H - .5 * st]) k.beam('stud', len, st, sd, X(len / 2), y, zc, { grain: 'x', c: tint() }); });
    const reach = f => sample ? W * f : W * f, cut = (len, f, dir) => dir < 0 ? len : len * f;                   // outer layers stop shorter on the main face, so the ones under them show
    const sheet = (slot, f, z, t, o = {}) => side((len, dir) => { const l = cut(len, f, dir); k.box(slot, l, H - (o.drop || 0), t, -dir * l / 2, (H + (o.drop || 0)) / 2, z + t / 2, { r: .0008, len: .2, grain: o.grain || 'y', c: o.c || tint(.04), ...o.box }); });
    if (inside) {                                                                                  // seen from the room: insulation between the studs, then drywall, tape and paint
      side((len, dir) => { for (let x = dir > 0 ? st : sd + sh + st; x < len - st - .05; x += cs) { const w = Math.min(cs - st, len - st - x), batt = bend(rbox(w + .004, H - 4 * st, sd - .006, { r: .02, wob: .004, wf: 7, len: .04, seed: x * 9 | 0 }), (X, Y, Z) => [X, Y, Z + (Z > 0 ? .002 * Math.cos(X / w * Math.PI) : 0)]); k.add('batt', batt, -dir * (x + w / 2), st + (H - 4 * st) / 2 + .002, -sh - sd / 2 - .002, { c: tint(.06) }); } });
      if (L.surf.sheath) side((len, dir) => k.box('sheath', len, H, sh, -dir * len / 2, H / 2, -sh - sd - sh / 2, { r: .001, grain: 'y', c: tint(.04) }));
      const dw = .0127, f = sk === 'drywall' ? .62 : .45; side((len, dir) => { const l = cut(len, f, dir); if (dir < 0) return; const seams = [], pw = 1.22; for (let x = 0; x < l; x += pw) { const w = Math.min(pw, l - x); k.box('unit', w - .002, H - .012, dw, -(x + w / 2), H / 2 + .006, -sh + dw / 2 + .0002, { r: .0012, c: tint(.025) }); if (x > 0) seams.push(x); }
        if (L.surf.screw) for (let x = st / 2; x < l; x += cs) for (let y = .15; y < H - .1; y += .30) k.add('screw', tube([[0, 0, 0], [0, 0, .0008]], .0045, 10), -x, y, -sh + dw + .0002, {});
        if (L.surf.tape) for (const x of seams) k.box('tape', .055, H - .03, .0012, -x, H / 2 + .006, -sh + dw + .0008, { r: .0005, wob: .0004, wf: 9, c: tint(.02) });
        if (L.surf.coat0) k.box('coat0', l * .55, H - .02, .0015, -l * .55 / 2, H / 2 + .006, -sh + dw + .0016, { r: .0006, wob: .0003, wf: 5 }); });
      return sample ? { r: .30, y: .17, x: -.2, el: 20 } : { r: 1.32, y: 1.0, x: -.6 };
    }
    sheet('sheath', sk === 'bare' ? .5 : .94, -sh, sh, { box: { r: .0008 } }); if (L.surf.paper) sheet('paper', .84, 0, .0008, { c: [1, 1, 1] });
    const z0 = .0012;
    if (sk === 'stucco') {                                                                         // metal lath, then scratch, brown and finish coats, each torn back further
      side((len, dir) => { const l = cut(len, .78, dir); k.add('lath', bend(rbox(l, H - .04, .0012, { r: .0003, len: .05 }), (x, y, z) => [x, y, z + .0008 * Math.sin(x * 260) * Math.sin(y * 140)]), -dir * l / 2, H / 2 - .01, z0 + .0006, {}); });
      if (!sample) [[.010, .9, .66], [.010, .84, .45], [.004, .8, .25]].forEach(([t, hi, at], i) => coat(k, 'coat' + i, { t, off: z0 + .0014 + [0, .010, .020][i], len: W * (1 - i * .12), ret, R: .006, wave: .0015, wf: 4, top: torn(H * hi, H * (hi - .5), at, .5, 3 + i * 7, .05) }));
      else [.010, .010, .004].forEach((t, i) => k.box('coat' + i, W * (.8 - i * .22), H * (.9 - i * .2), t, -W * (.8 - i * .22) / 2, H * (.9 - i * .2) / 2, z0 + .0014 + [0, .010, .020][i] + t / 2, { r: .002, wob: .0015, wf: 9 }));
      return sample ? { r: .30, y: .17, x: -.2, el: 20 } : { r: 1.32, y: 1.0, x: -.6 };
    }
    if (sk === 'clapboard' || sk === 'fibre') {                                                    // lapped boards, thin at the top and thick at the butt, each over the one below
      const bw = sk === 'fibre' ? .21 : .15, ex = sk === 'fibre' ? .178 : .115, tt = sk === 'fibre' ? .008 : .005, tb = sk === 'fibre' ? .008 : .016;
      const board = (l, seed) => bend(rbox(l, bw, tb, { r: .0012, len: .1, seed, grain: 'x', wob: sk === 'fibre' ? 0 : .0004, wf: 14 }), (x, y, z) => { const t = clamp(.5 - y / bw, 0, 1), th = mix(tt, tb, t) / tb; return [x, y, (z + tb / 2) * th]; });
      side((len, dir) => { const l0 = cut(len, .66, dir); for (let r = 0, y = .03; y + bw < H + .02; r++, y += ex) { const lim = dir < 0 ? len + .03 : l0 * (1 - .4 * smooth(.2, 1, r * ex / H)) + (r % 2) * .06; let x = dir < 0 ? -.03 : .03 * 0; while (x < lim) { const l = Math.min(lim - x, k.between(1.2, 2.4)); k.add('unit', board(l - .002, k.rand() * 9 | 0), -dir * (x + l / 2), y + bw / 2, z0 + .0006 + (bw - ex) / bw * 0, { rx: -Math.atan((tb - tt) / bw) * .9, c: tint(.03) }); x += l; } } });
    }
    if (sk === 'falu') {                                                                            // boards up the wall with battens over the gaps, rough sawn and painted
      const bw = .195, bt = .022, gap = .012, aw = .05, at = .019; side((len, dir) => { const l = cut(len, .68, dir); for (let x = dir < 0 ? -.02 : .02, i = 0; x < l; x += bw + gap, i++) { const top = dir < 0 ? H : H - .35 * smooth(l * .5, l, x) * k.rand(); k.add('unit', rbox(bw, top - .02, bt, { r: .0015, len: .1, seed: i % 9, grain: 'y', wob: .0006, wf: 9 }), -dir * (x + bw / 2), top / 2 + .01, z0 + bt / 2, { c: tint(.05) });
        if (x + bw + gap / 2 < l - .02) k.add('unit', rbox(aw, top - .02, at, { r: .0015, len: .1, seed: (i + 4) % 9, grain: 'y', wob: .0006, wf: 9 }), -dir * (x + bw + gap / 2), top / 2 + .01, z0 + bt + at / 2, { c: tint(.05) }); } });
    }
    if (sk === 'bare') { side((len, dir) => { const l = cut(len, .6, dir); for (let y = .25; y < H; y += .30) for (let x = st / 2; x < l; x += cs) k.add('steel', tube([[0, 0, 0], [0, 0, .001]], .0028, 8), -dir * x, y, .0002, {}); }); }
    if (L.surf.trim && !sample) { const tz = sk === 'falu' ? .045 : .03; k.beam('trim', .10, H, .022, -.05 + tz * 0 - .0, H / 2, tz + .011, { grain: 'y' }); k.beam('trim', .022, H, .10, tz + .011, H / 2, -.05 + .022, { grain: 'y' }); }
    return sample ? { r: .30, y: .17, x: -.2, el: 20 } : { r: 1.32, y: 1.0, x: -.6 };
  },

  // A sloping roof on rafters over a white wall: corrugated iron on purlins, asphalt shingles or standing-seam metal on boards and felt,
  // or slates hung on battens. The covering is cut back towards the ridge so the layers under it show
  pitched(k, L, mode) {
    const K = L.kind, tint = (v = .08, h = .03) => k.tint(v, h);
    const corr = (w, l, seed) => { const wv = L.wave / 1000, dp = L.depth / 1000, th = .0011, n = Math.max(12, Math.round(w / wv * (DETAIL > .7 ? 10 : 6))), f = d => (a, b) => [(a - .5) * w, (b - .5) * l + .0015 * noise3(a * 3, b * 3, seed), dp / 2 * Math.cos((a - .5) * w / wv * Math.PI * 2) + d]; return [sheet(f(0), n, 3, (a, b) => [a * w, b * l]), sheet((a, b) => f(-th)(1 - a, b), n, 3, (a, b) => [a * w, b * l])]; };
    const panel = (l, seed) => { const w = L.width / 1000, rib = L.rib / 1000, s = rbox(w - .03, l, .0007, { r: .0003, len: .05, grain: 'y', seed }); return bend(s, (x, y, z) => [x, y, z + .0015 * Math.max(0, 1 - Math.abs(x) / (w / 2 - .03)) * noise3(y * 4, seed, 1) + (Math.abs(x) > w / 2 - .06 ? .002 : 0)]); };
    const rib = l => tube([[0, -l / 2, 0], [0, l / 2, 0]], .011, 10, true), slate = (w, l, seed) => { const s = rbox(w, l, L.unit[2] / 1000, { r: .0015, wob: .0012, chip: .0025, wf: 22, len: .03, seed }); return s; };
    if (mode === 'sample') {
      if (K === 'corrugated') { const [a, b] = corr(.42, .30, 1); k.add('unit', a, 0, .012, 0, { rx: -Math.PI / 2, ry: .25 }); k.add('raw', b, 0, .012, 0, { rx: -Math.PI / 2, ry: .25 }); const [c, d] = corr(.30, .22, 2); k.within({ y: .05, z: -.14, rx: -1.0, ry: -.2 }, () => { k.add('unit', c, 0, .1, 0, {}); k.add('raw', d, 0, .1, 0, {}); }); return { r: .33, y: .08 }; }
      if (K === 'seam') { k.within({ y: .02, rx: -Math.PI / 2 + .25 }, () => { const w = L.width / 1000; for (const x of [-w / 2, w / 2]) { k.add('unit', panel(.34, x > 0 ? 2 : 1), x, 0, 0, { c: tint(.02) }); } k.add('unit', rib(.34), 0, 0, .014, {}); k.box('deck', w * 2 + .04, .36, .018, 0, 0, -.01, { grain: 'x' }); }); return { r: .36, y: .10 }; }
      const [w, l] = L.unit.map(v => v / 1000), one = (x, z, ry, o = {}) => k.add('unit', K === 'slate' ? slate(w, l, k.rand() * 9 | 0) : rbox(Math.min(w * 3, 1.0) * (K === 'asphalt' ? .34 : 1), l, .004, { r: .0008, len: .05 }), x, (o.y || 0) + .003, z, { rx: -Math.PI / 2, ry, c: tint() });
      one(-.12, .04, .2); one(.12, .06, -.15, { y: .006 }); one(.0, -.08, .05, { y: .012 }); if (K === 'asphalt') { const strip = rbox(.92, l, .0035, { r: .0006, len: .05 }); k.add('unit', strip, 0, .02, -.18, { rx: -Math.PI / 2 + .9, c: tint() }); }
      return { r: .34, y: .08 };
    }
    const W = 1.95, S = 1.75, pitch = L.pitch * Math.PI / 180, y0 = 1.32, lim = (x, f) => S * (1 - f * smooth(-.1, W / 2, x));   // how far up the slope a layer reaches, less towards the east
    k.within({ x: 0, y: y0, z: .62, rx: pitch - Math.PI / 2 }, () => {                                 // inside: x across, y up the slope, z out of the roof
      for (let x = -W / 2 + .12; x < W / 2; x += .57) k.beam('timber', .05, S + .42, .15, x, S / 2 - .10, -.075, { grain: 'y', r: .004 });
      if (K === 'corrugated') {                                                                            // purlins across the rafters, sheets screwed to them
        for (let y = .05; y < S; y += .58) k.beam('timber', W + .1, .075, .05, 0, y, .025, { grain: 'x' });
        const sw = .84, sl = 1.25, wv = L.wave / 1000, n = Math.ceil(W / (sw - wv)) + 1; for (let r = 0; r < 2; r++) for (let c = 0; c < n; c++) { const x = -W / 2 + c * (sw - wv) + sw / 2 - .05, y = r ? sl - .15 + sl / 2 : sl / 2 - .06; if (r && x > -.35) continue; if (x - sw / 2 > W / 2 - .05) continue; const [a, b] = corr(sw, sl, c + r * 7), z = .05 + L.depth / 2000 + .001 + r * .007 + c * .0016; k.add('unit', a, x, y, z, { rx: r ? .004 : 0 }); k.add('raw', b, x, y, z, {}); }
      } else {
        for (let y = .02; y < S + .1; y += .147) { const reach = W * (1 - .35 * smooth(.6, 1, y / S)); k.beam('deck', W + .02, .143, .018, 0, y + .07, -.009, { grain: 'x', c: tint(.12, .04) }); }
        for (const [x0, x1, top] of [[-W / 2, .25, S * .97], [.25, W / 2, S * .70]]) k.box('felt', x1 - x0, top, .0012, (x0 + x1) / 2, top / 2, .0006, { r: .0003 });
        if (K === 'seam') { const w = L.width / 1000, n = Math.ceil(W / w); for (let c = 0; c < n; c++) { const x = -W / 2 + c * w + w / 2; if (x + w / 2 > W / 2 + .01) break; const l = lim(x, .45); k.add('unit', panel(l, c), x, l / 2, .0018, { c: tint(.02) }); k.add('unit', rib(l), x - w / 2, l / 2, .012, {}); } }
        if (K === 'asphalt') { const [tw, tl, tt] = L.unit.map(v => v / 1000), g = L.gauge / 1000; for (let r = 0, y = 0; y < S - tl * .4; r++, y += g) for (let x = -W / 2 - (r % 2) * tw / 2; x < W / 2; x += tw) { const xc = x + tw / 2; if (y + tl > lim(xc, .5) + .02) continue; const w = Math.min(tw - .006, W / 2 - x, x + tw > -W / 2 ? tw : 0); if (w < .03) continue; k.add('unit', rbox(w, tl, tt, { r: .0006, len: .05, seed: r % 9 }), Math.max(x, -W / 2) + w / 2, y + tl / 2, .0012 + tt / 2 + r * .0001, { rx: -.012, c: tint(.06, .02) }); } }
        if (K === 'slate') { const [sw, sl, stt] = L.unit.map(v => v / 1000), g = L.gauge / 1000;
          for (let y = .03; y < S; y += g) { if (y > lim(-W / 2, .6)) break; const reach = W; k.beam('batten', W, .05, .025, 0, y, .0012 + .0125, { grain: 'x' }); }
          for (let r = 0, y = 0; y < S - sl * .3; r++, y += g) for (let x = -W / 2 - (r % 2) * sw / 2; x < W / 2; x += sw + .004) { const w = Math.min(sw, W / 2 - x), xc = x + sw / 2; if (y + sl > lim(xc, .62) || w < .05) continue; k.add('unit', slate(Math.min(sw, w), sl, k.rand() * 9 | 0), x + Math.min(sw, w) / 2, y + sl / 2, .027 + stt / 2 + r * .0002, { rx: -.03, rz: k.between(-.006, .006), c: tint(.07, .02) }); } }
      }
    });
    stub(k, 'white', W - .06, y0 - .02, .36, 0, .22); return { r: 1.35, y: 1.3, up: 1 };
  },

  // A window set in a plastered wall: aluminium sliders behind a painted grille, a wooden lattice (pinjra), a sliding sash,
  // a casement with louvred shutters, or a triple-glazed timber and aluminium window. In the sample it stands alone, small
  window(k, L, mode) {
    const K = L.kind, sample = mode === 'sample', ow = sample ? .44 : 1.0, oh = sample ? .40 : 1.25, sill = sample ? 0 : .62, tint = (v = .05) => k.tint(v, .02);
    const bar = (slot, x0, y0, x1, y1, d, z, o = {}) => k.box(slot, Math.abs(x1 - x0), Math.abs(y1 - y0), d, (x0 + x1) / 2, sill + (y0 + y1) / 2, z, { r: .0012, len: .06, grain: Math.abs(x1 - x0) > Math.abs(y1 - y0) ? 'x' : 'y', c: o.c || tint(), ...o });
    const frame = (slot, x0, y0, x1, y1, w, d, z, o) => { bar(slot, x0, y0, x1, y0 + w, d, z, o); bar(slot, x0, y1 - w, x1, y1, d, z, o); bar(slot, x0, y0 + w, x0 + w, y1 - w, d, z, o); bar(slot, x1 - w, y0 + w, x1, y1 - w, d, z, o); };
    const glass = (x0, y0, x1, y1, z, t = .005) => k.box('glass', x1 - x0, y1 - y0, t, (x0 + x1) / 2, sill + (y0 + y1) / 2, z, { r: .0005, len: .3, flat: 1 });
    const A = -ow / 2, B = ow / 2;
    if (K === 'grille') {
      frame('frame', A, 0, B, oh, .045, .07, 0); for (const [i, z] of [[0, -.014], [1, .014]]) { const x0 = i ? -.02 : A + .04, x1 = i ? B - .04 : .02; frame('frame', x0, .04, x1, oh - .04, .035, .022, z); glass(x0 + .03, .07, x1 - .03, oh - .07, z); }
      const gz = .085; frame('grille', A + .01, .01, B - .01, oh - .01, .025, .006, gz); for (let x = A + .12; x < B - .06; x += .11) bar('grille', x - .006, .03, x + .006, oh - .03, .006, gz); for (const y of [oh * .33, oh * .66]) bar('grille', A + .03, y - .012, B - .03, y + .012, .006, gz + .004);
      for (let x = A + .12; x < B - .06; x += .22) { const pts = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; pts.push([x + .055 + Math.cos(a) * .055, oh * .66 + .012 + Math.sin(a) * .055 + .002, gz + .004]); } k.add('grille', tube(pts, .004, 6), 0, sill, 0, {}); }
    }
    if (K === 'pinjra') {                                                                                // strips crossing at 60 degrees make a lattice of triangles and stars
      const fw = .07; frame('timber', A, 0, B, oh, fw, .07, 0); bar('timber', A + fw, oh / 2 - .025, B - fw, oh / 2 + .025, .06, 0);
      for (const [y0, y1] of [[fw, oh / 2 - .025], [oh / 2 + .025, oh - fw]]) { const x0 = A + fw, x1 = B - fw, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, sp = .055, R = Math.hypot(x1 - x0, y1 - y0) / 2 + sp;
        [0, Math.PI / 3, -Math.PI / 3].forEach((ang, f) => { for (let o = -R; o <= R; o += sp) { const nx = -Math.sin(ang), ny = Math.cos(ang), px = cx + nx * o, py = cy + ny * o, dx = Math.cos(ang), dy = Math.sin(ang); let t0 = -9, t1 = 9;
          for (const [p, d, lo, hi] of [[px, dx, x0, x1], [py, dy, y0, y1]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) t0 = 9; continue; } const a = (lo - p) / d, b = (hi - p) / d; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); }
          if (t1 - t0 < .02) continue; const len = t1 - t0, mx = px + dx * (t0 + t1) / 2, my = py + dy * (t0 + t1) / 2; k.add('strip', rbox(len, .011, .018 - f * .002, { r: .0012, len: .05, grain: 'x' }), mx, sill + my, (f - 1) * .006, { rz: ang, c: tint(.06) }); } }); }
    }
    if (K === 'sash') {                                                                                  // a box frame and two sashes, the lower one pushed up, six panes each
      frame('timber', A, 0, B, oh, .065, .12, 0); const mid = oh / 2, lift = .14;
      [[mid - .02, oh - .065, -.022], [.065 + lift, mid + .02 + lift, .022]].forEach(([y0, y1, z]) => { const x0 = A + .062, x1 = B - .062; frame('timber', x0, y0, x1, y1, .05, .045, z); glass(x0 + .04, y0 + .04, x1 - .04, y1 - .04, z, .004);
        for (const f of [1 / 3, 2 / 3]) bar('timber', mix(x0, x1, f) - .011, y0 + .05, mix(x0, x1, f) + .011, y1 - .05, .028, z); bar('timber', x0 + .05, (y0 + y1) / 2 - .011, x1 - .05, (y0 + y1) / 2 + .011, .028, z); });
      k.box('brass', .06, .012, .03, 0, sill + mid + .02 + lift + .01, .03, { r: .004 }); k.box('timber', ow + .12, .045, .16, 0, sill - .02, .03, { r: .004, grain: 'x' });
    }
    if (K === 'shutter' || K === 'triple') {                                                             // casement in the opening
      const tri = K === 'triple', fd = tri ? .092 : .07, fw = tri ? .078 : .06; frame('timber', A, 0, B, oh, fw, fd, 0);
      if (tri) frame('frame', A - .004, -.004, B + .004, oh + .004, fw * .6, .004, fd / 2 + .002, { c: [1, 1, 1] });
      const sx0 = A + fw - .01, sx1 = B - fw + .01, sw = .07;
      k.within({ x: sx0, z: fd / 2, ry: tri ? .55 : 0 }, () => { const w = sx1 - sx0; frame('timber', 0, fw - .01, w, oh - fw + .01, sw, fd * .85, -fd * .42);
        if (tri) { for (const z of [-.012, -.036, -.060]) glass(sw - .01, fw + sw - .02, w - sw + .01, oh - fw - sw + .02, z, .004); for (const z of [-.024, -.048]) frame('spacer', sw - .012, fw + sw - .022, w - sw + .012, oh - fw - sw + .022, .008, .011, z, { c: [1, 1, 1] }); }
        else { glass(sw - .01, fw + sw - .02, w - sw + .01, oh - fw - sw + .02, -.03); bar('timber', w / 2 - .012, fw + sw, w / 2 + .012, oh - fw - sw, .03, -.03); } });
      if (!tri) [[A, -1, 1.75], [B, 1, .5]].forEach(([x, s, open]) => { const w = ow / 2, h = oh; k.within({ x: x - s * .005, z: .12, ry: s * open }, () => { const o = -s, x0 = o < 0 ? -w : 0, x1 = o < 0 ? 0 : w; frame('shutter', x0, 0, x1, h, .05, .03, .015);
        for (let y = .07; y < h - .06; y += .045) k.add('shutter', rbox(w - .1, .05, .006, { r: .001, grain: 'x' }), (x0 + x1) / 2, sill + y, .015, { rx: -.7, c: tint() }); for (const y of [.15, h - .15]) k.box('iron', .18, .025, .004, (x0 + x1) / 2 - o * (w / 2 - .09), sill + y, .033, { r: .001 }); }); });
    }
    if (sample) return { r: .32, y: .22, el: 14 };
    const W = 1.9, H = 2.05, T = .23, wz = -.03; k.box('white', W, sill, T, 0, sill / 2, wz, { r: .004, wob: .0015, wf: 3 }); k.box('white', W, H - sill - oh, T, 0, sill + oh + (H - sill - oh) / 2, wz, { r: .004, wob: .0015, wf: 3 });
    for (const s of [-1, 1]) k.box('white', (W - ow) / 2, oh, T, s * (ow / 2 + (W - ow) / 4), sill + oh / 2, wz, { r: .004, wob: .0015, wf: 3 });
    return { r: 1.25, y: 1.05, x: 0 };
  },

  // A heavy double door of panels in a frame, iron studs and a ring, one leaf open, in a plastered wall
  door(k, L, mode) {
    const sample = mode === 'sample', tint = (v = .06) => k.tint(v, .03);
    const leaf = (w, h, d) => {                                                                            // built with its hinge edge at x = 0, running to x = w
      const st = .11, rl = .12, mid = h * .42, b = (slot, x0, y0, x1, y1, dd, z = 0) => k.beam(slot, x1 - x0, y1 - y0, dd, (x0 + x1) / 2, (y0 + y1) / 2, z, { grain: x1 - x0 > y1 - y0 ? 'x' : 'y', r: .003 });
      b('timber', 0, 0, st, h, d); b('timber', w - st, 0, w, h, d); for (const y of [0, mid - rl / 2, h - rl]) b('timber', st, y, w - st, y + rl, d); b('timber', st, h * .75, w - st, h * .75 + rl * .7, d);
      for (const [y0, y1] of [[rl, mid - rl / 2], [mid + rl / 2, h * .75], [h * .75 + rl * .7, h - rl]]) { const pw = w - 2 * st, ph = y1 - y0, pn = bend(rbox(pw + .01, ph + .01, d * .55, { r: .004, len: .03, grain: 'y' }), (x, y, z) => [x, y, z + (z > 0 ? .008 * smooth(.0, .035, Math.min(pw / 2 - Math.abs(x), ph / 2 - Math.abs(y))) : 0)]); k.add('timber', pn, w / 2, (y0 + y1) / 2, 0, { c: tint() });
        const R = Math.min(pw, ph) * .28, ros = bend(sheet((a, t) => [Math.cos(a * Math.PI * 2) * R * t, Math.sin(a * Math.PI * 2) * R * t, 0], 48, 8, (a, t) => [a * R * 3, t * R]), (x, y) => { const r = Math.hypot(x, y) / R, ang = Math.atan2(y, x); return [x, y, .006 * (1 - r) * (.6 + .4 * Math.cos(ang * 8)) + .002 * Math.cos(r * 9)]; }); if (ph > .2) k.add('timber', ros, w / 2, (y0 + y1) / 2, d * .275 + .008, { c: tint() }); }
      for (let y = .1; y < h; y += .19) for (const x of [st / 2, w - st / 2]) k.add('iron', bend(sheet((a, t) => [Math.cos(a * 6.283) * .011 * t, Math.sin(a * 6.283) * .011 * t, 0], 12, 3, (a, t) => [a * .03, t * .01]), (x2, y2) => [x2, y2, .007 * Math.sqrt(Math.max(0, 1 - (Math.hypot(x2, y2) / .011) ** 2))]), x, y, d / 2 + .0005, {});
    };
    if (sample) { k.within({ x: -.17, y: .0, z: .0, rx: -1.25 }, () => { k.within({ x: 0, y: 0, z: 0 }, () => { const w = .34, h = .40, st = .11; k.beam('timber', st, h, .065, st / 2, h / 2, 0, { grain: 'y' }); k.beam('timber', w - st, .12, .065, st + (w - st) / 2, .06, 0, { grain: 'x' }); k.beam('timber', w - st, .12, .065, st + (w - st) / 2, h - .06, 0, { grain: 'x' }); k.add('timber', rbox(w - st + .01, h - .24 + .01, .036, { r: .004 }), st + (w - st) / 2, h / 2, 0, {}); for (let y = .06; y < h; y += .19) k.add('iron', tube([[0, 0, 0], [0, 0, .006]], .011, 12), st / 2, y, .0325, {}); }); }); return { r: .33, y: .10 }; }
    const W = 1.9, H = 2.45, T = .30, dw = 1.15, dh = 2.15, d = .065;
    for (const s of [-1, 1]) k.box('white', (W - dw) / 2, H, T, s * (dw / 2 + (W - dw) / 4), H / 2, -.05, { r: .004, wob: .0015, wf: 3 }); k.box('white', dw, H - dh, T, 0, dh + (H - dh) / 2, -.05, { r: .004, wob: .0015, wf: 3 });
    for (const s of [-1, 1]) k.beam('timber', .11, dh, .16, s * (dw / 2 - .055), dh / 2, .02, { grain: 'y' }); k.beam('timber', dw, .13, .16, 0, dh - .065, .02, { grain: 'x' }); k.beam('timber', dw, .05, .18, 0, .025, .02, { grain: 'x' });
    const lw = (dw - .22) / 2, lh = dh - .18; k.within({ x: -dw / 2 + .11, y: .05, z: .03, ry: 0 }, () => leaf(lw, lh, d)); k.within({ x: dw / 2 - .11, y: .05, z: .03, ry: Math.PI + 1.05 }, () => leaf(lw, lh, d));
    k.add('iron', tube(Array.from({ length: 25 }, (_, i) => { const a = i / 24 * Math.PI * 2; return [Math.cos(a) * .055, Math.sin(a) * .055, 0]; }), .007, 8, false), -dw / 2 + .11 + lw - .14, .05 + lh * .45, .03 + d / 2 + .012, {});
    return { r: 1.35, y: 1.2, x: 0 };
  },

  // A blind of thin split reeds tied with thread and edged with cloth, half rolled up, hung in a verandah opening
  blind(k, L, mode) {
    const sample = mode === 'sample', rw = .0042, gap = .0012;
    const mat = (w, h, roll) => {                                                                          // top at y = 0 hanging down; roll = how much is rolled up at the bottom
      const n = Math.floor(h / (rw + gap)), hang = Math.floor(n * (1 - roll)); for (let i = 0; i < hang; i++) k.add('reed', tube([[-w / 2, 0, 0], [w / 2, 0, 0]], rw / 2 * k.between(.85, 1.1), 5, false), 0, -i * (rw + gap), .002 * noise3(i * .3, 1, 2), { c: k.tint(.12, .05) });
      const yb = -hang * (rw + gap), R = Math.max(.014, Math.sqrt((n - hang) * (rw + gap) * rw / Math.PI) + .006); if (roll > 0) k.add('reed', tube([[-w / 2, 0, 0], [w / 2, 0, 0]], R, 18, true), 0, yb - R, R * .4, { c: k.tint(.08, .04) });
      for (const x of [-w / 2 + .012, w / 2 - .012]) k.box('cloth', .025, -yb + .02, .006, x, yb / 2, 0, { r: .002, grain: 'y' }); k.box('cloth', w, .04, .007, 0, -.01, 0, { r: .002, grain: 'x' });
      for (let x = -w / 2 + .12; x < w / 2 - .08; x += w / 6) { k.box('tie', .002, -yb, .0055, x, yb / 2, 0, { r: .0006 }); if (roll > 0) { k.add('tie', tube([[0, 0, .004], [0, yb - 2 * R - .01, R * .8 + .004]], .0016, 5), x, 0, 0, {}); } }
      if (roll > 0) for (const x of [-w / 3, w / 3]) k.add('tie', tube(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * Math.PI * 2; return [0, Math.cos(a) * (R + .002), Math.sin(a) * (R + .002)]; }), .0018, 5, false), x, yb - R, R * .4, {});
    };
    if (sample) { k.within({ y: .32, z: -.02 }, () => mat(.46, .30, .45)); k.box('timber', .52, .03, .03, 0, .335, -.02, { grain: 'x' }); for (const x of [-.24, .24]) k.box('timber', .03, .34, .03, x, .17, -.04, { grain: 'y' }); return { r: .32, y: .17, el: 14 }; }
    const W = 1.9, H = 2.4, T = .35, ow = 1.3, oh = 2.0; for (const s of [-1, 1]) k.box('white', (W - ow) / 2, H, T, s * (ow / 2 + (W - ow) / 4), H / 2, -.05, { r: .006, wob: .002, wf: 3 }); k.box('white', ow, H - oh, T, 0, oh + (H - oh) / 2, -.05, { r: .006, wob: .002, wf: 3 });
    k.box('timber', ow + .02, .05, .05, 0, oh - .04, .16, { grain: 'x' }); k.within({ y: oh - .07, z: .16 }, () => mat(ow - .04, oh - .10, .42));
    return { r: 1.3, y: 1.15, x: 0 };
  },

  // Rough stones laid in rough courses round a corner, with mortar (or, laid dry, earth) between them, and coping stones on edge
  // size = usual stone height (mm), joint (mm), courses 0..1 = how level the courses run
  rubble(k, L, mode) {
    const sz = L.size / 1000, j = L.joint / 1000, dry = !!L.dry, stone = (w, h, d) => rbox(w, h, d, { r: Math.min(.02, h * .15), wob: sz * .06, chip: sz * .05, wf: 5 / sz * .23, len: .04, seed: k.rand() * 30 | 0 });
    const tint = () => k.tint(.13, .05);
    if (mode === 'sample') { [[-.13, .07, .2], [.13, .09, -.3], [0, -.12, .9]].forEach(([x, z, ry], i) => { const h = sz * k.between(.5, .75), w = sz * k.between(.9, 1.3), d = sz * k.between(.6, .9); k.add('unit', stone(w, h, d), x, h / 2, z, { ry, c: tint() }); }); return { r: .32, y: .07 }; }
    const len = 1.95, ret = .7, H = dry ? 1.35 : 1.75, T = dry ? .55 : .45, reg = L.courses;
    const top = (s, main) => H * (1 - .45 * smooth(main ? .35 : .5, 1, s / (main ? len : ret)));
    let y = 0, c = 0; const tops = new Float32Array(60); while (y < H - .05) {
      const ch = sz * mix(k.between(.55, 1.25), 1, reg) * (c === 0 ? 1.2 : 1);
      for (const main of [true, false]) { let s = main ? (c % 2 ? 0 : sz * .6) : (c % 2 ? T : T * .5); const lim = main ? len : ret; while (s < lim) { const w = Math.min(lim - s, sz * k.between(.9, 2.1)), hh = ch - j * k.between(.6, 1.4); if (y + hh > top(s + w / 2, main)) { s += w + j; continue; }
        const d = T / 2 + k.between(-.03, .05), mid = s + w / 2, sb = k.between(-.006, .012); if (main) { for (let q = Math.floor(s / .05); q < Math.min(60, Math.ceil((s + w) / .05)); q++) tops[q] = Math.max(tops[q], y + hh); } if (main) k.add('unit', stone(w, hh, d), -mid, y + hh / 2, -d / 2 + sb * 0 - .0, { rx: k.between(-.03, .03), ry: k.between(-.04, .04), c: tint() }); else k.add('unit', stone(d, hh, w), -d / 2, y + hh / 2, -mid, { rz: k.between(-.03, .03), ry: k.between(-.04, .04), c: tint() });
        s += w + j * k.between(.6, 1.6); } }
      y += ch; c++; }
    const back = dry ? .06 : j + .016, sl = .12;                                                      // the filling behind the faces: mortar, or for a dry wall dark earth set further back. It follows the broken top
    for (let s = 0; s < len - .01; s += sl) { const h = top(s + sl / 2, true) - sz * (dry ? 1.1 : .5); if (h > .05) k.box('joint', sl, h, T - 2 * back, -s - sl / 2, h / 2, -T / 2, { r: .01, wob: .006, wf: 4, len: .05 }); }
    for (let s = T; s < ret - .01; s += sl) { const h = top(s + sl / 2, false) - sz * (dry ? 1.1 : .5), l = Math.min(sl, ret - s); if (h > .05) k.box('joint', T - 2 * back, h, l, -T / 2, h / 2, -s - l / 2, { r: .01, wob: .006, wf: 4, len: .05 }); }
    if (L.cope) for (let s = .02; s < len * .55; s += sz * k.between(.32, .45)) { const h = sz * k.between(1, 1.4), w = sz * k.between(.25, .38); const base = tops[Math.min(59, Math.floor((s + w / 2) / .05))] - .01; if (base < H * .6) continue; k.add('unit', stone(w, h, T * k.between(.9, 1.05)), -s - w / 2, base + h / 2, -T / 2, { rz: k.between(-.12, .12), c: tint() }); }
    return { r: 1.25, y: .85, x: -.55 };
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
    const K = L.kind, tint = (v = .1) => k.tint(v, .04), tee = (len, h = .1, f = .075, tk = .008) => { const s = { p: [], n: [], u: [], i: [] }; for (const [w, hh, y] of [[f, tk, tk / 2], [tk, h - tk, tk + (h - tk) / 2]]) { const b = rbox(len, hh, w, { r: .001, grain: 'x' }), o = s.p.length / 3; for (let i = 0; i < b.p.length; i += 3) { s.p.push(b.p[i], b.p[i + 1] + y, b.p[i + 2]); } s.n.push(...b.n); s.u.push(...b.u); s.i.push(...b.i.map(v => v + o)); } return s; };
    const ibeam = (len, h = .15, f = .075, tk = .009) => { const s = tee(len, h - tk, f, tk), b = rbox(len, tk, f, { r: .001, grain: 'x' }), o = s.p.length / 3; for (let i = 0; i < b.p.length; i += 3) s.p.push(b.p[i], b.p[i + 1] + h - tk / 2, b.p[i + 2]); s.n.push(...b.n); s.u.push(...b.u); s.i.push(...b.i.map(v => v + o)); return s; };
    if (mode === 'sample') {
      if (K === 'reed') { pole(k, 'pole', [[-.18, .05, 0], [.18, .05, .01]], .045); for (let i = 0; i < 26; i++) k.add('reed', tube([[-.0, .0, -.15], [0, .003, .15]], .0045, 6), -.15 + i * .011, .102, .09, { c: tint(.14) }); k.box('mud', .2, .05, .16, .05, .13, -.12, { r: .02, wob: .008, wf: 9 }); return { r: .3, y: .08 }; }
      if (K === 'tiron') { k.add('iron', tee(.36), 0, 0, .1, { rz: 0, rx: Math.PI, ry: 0 }); const [l, w, h] = L.tile.map(v => v / 1000); k.add('tile', rbox(l, h, w, { r: .004, wob: .0012, chip: .002, wf: 13, len: .04 }), -.05, h / 2, -.06, { ry: .3, c: tint() }); k.add('tile', rbox(l, h, w, { r: .004, wob: .0012, chip: .002, wf: 13, len: .04 }), .1, h / 2, -.12, { ry: -.2, c: tint() }); k.within({ y: .1 }, () => {}); return { r: .3, y: .06 }; }
      k.add('iron', ibeam(.36), 0, 0, .12, {}); for (let i = 0; i < 3; i++) k.add('tile', rbox(.225, .07, .11, { r: .004, wob: .0012, chip: .002, wf: 13, len: .04 }), -.12 + i * .12, .035, -.08, { ry: .1 * i, c: tint() }); return { r: .3, y: .07 };
    }
    const W = 1.9, D = 1.7, y0 = 1.25, wt = .23, sx = W / 2 - wt, z0 = -D / 2, z1 = D / 2;              // walls east and west; the roof spans between them along x
    for (const s of [-1, 1]) k.box('white', wt, y0, D, s * (W / 2 - wt / 2), y0 / 2, 0, { r: .004, wob: .0015, wf: 3 });
    const step = (z, f) => z < z1 - f;                                                                    // layers stop short towards the south
    if (K === 'tiron') {
      const [l, w, h] = L.tile.map(v => v / 1000), sp = l + .012, tt = .1; for (let z = z0 + .05; z < z1; z += sp) k.add('iron', tee(W - .06, tt), 0, y0 + tt, z, { rx: Math.PI });
      for (let z = z0 + .05 + .006; z + l < z1 + .01; z += sp) for (let x = -sx; x < sx - w / 2; x += w + .006) k.add('tile', rbox(w, h, l - .012, { r: .004, wob: .0012, chip: .002, wf: 13, len: .04 }), x + w / 2, y0 + .008 + h / 2, z + l / 2, { c: tint() });
      const ym = y0 + .008 + h; k.box('mud', 2 * sx, .075, D - .5, 0, ym + .0375, z0 + (D - .5) / 2, { r: .01, wob: .006, wf: 5 }); const yt = ym + .075;
      for (let z = z0; z < z1 - .95; z += .152 + .008) for (let x = -sx - (Math.round(z / .16) % 2) * .15; x < sx; x += .305 + .008) { const xa = Math.max(x, -sx), xb = Math.min(x + .305, sx); if (xb - xa < .05) continue; k.add('top', rbox(xb - xa, .038, .152, { r: .004, wob: .0012, chip: .002, wf: 13, len: .04 }), (xa + xb) / 2, yt + .019, z + .076, { c: tint() }); }
    }
    if (K === 'jack') {
      const sp = .95, ah = .14, bh = .15; const zs = []; for (let z = z0 + .1; z < z1; z += sp) zs.push(z); for (const z of zs) k.add('iron', ibeam(W - .06, bh), 0, y0, z, {});
      for (let i = 0; i < zs.length - 1 || i < 1; i++) { const za = zs[i], zb = zs[i + 1] ?? z1 + .1, span = zb - za, n = Math.ceil(span / .075);   // bricks on edge along the arch, courses across
        for (let q = 0; q < n; q++) { const t0 = q / n, t1 = (q + 1) / n, f = t => [za + .04 + (span - .08) * t, y0 + .02 + ah * 4 * t * (1 - t)], [A, B] = [f(t0), f(t1)], ang = Math.atan2(B[1] - A[1], B[0] - A[0]); if ((A[0] + B[0]) / 2 > z1) continue;
          for (let x = -sx + (q % 2) * .11; x < sx - .05; x += .23) { const xa = Math.max(x, -sx), xb = Math.min(x + .225, sx); k.add('tile', rbox(xb - xa, .11, Math.hypot(B[0] - A[0], B[1] - A[1]) - .008, { r: .003, wob: .001, chip: .002, wf: 13, len: .04 }), (xa + xb) / 2, (A[1] + B[1]) / 2 + .055, (A[0] + B[0]) / 2, { rx: -ang, c: tint() }); } } }
      k.box('fill', 2 * sx, .10, D - .55, 0, y0 + bh + .03, z0 + (D - .55) / 2, { r: .005, wob: .003, wf: 6 });
    }
    if (K === 'reed') {
      for (let z = z0 + .1; z < z1; z += .34) pole(k, 'pole', [[-W / 2 + .03, y0 + .05, z], [0, y0 + .045 + .01 * k.rand(), z + k.between(-.02, .02)], [W / 2 - .03, y0 + .05, z + k.between(-.03, .03)]], q => k.between(.055, .06) * (1 - .15 * q));
      const ry = y0 + .105; for (let x = -sx; x < sx; x += .0095) k.add('reed', tube([[0, 0, z0], [0, .003 * Math.sin(x * 40), (z0 + z1) / 2], [0, 0, z1 - .02]], .0045, 5, false), x, ry, 0, { c: tint(.15) });
      for (let z = z0 + .25; z < z1; z += .34) k.add('tie', tube([[-sx, 0, 0], [sx, 0, 0]], .003, 5), 0, ry + .004, z, {}); k.box('mud', 2 * sx, .09, D - .55, 0, ry + .05, z0 + (D - .55) / 2, { r: .03, wob: .012, wf: 4, len: .05 }); k.box('mud', 2 * sx - .3, .05, D - 1.0, -.15, ry + .12, z0 + (D - 1.0) / 2, { r: .02, wob: .008, wf: 5, len: .05 });
    }
    return { r: 1.3, y: 1.1, x: 0, el: 22 };
  },

  // Layers of a flat roof stacked on a slab and cut back in steps towards one corner, so each shows its thickness
  topping(k, L, mode) {
    const Ls = L.layers.map(q => ({ ...q, t: q.t / 1000 })), tint = (v = .06) => k.tint(v, .03);
    const lay = (q, x0, x1, z0, z1, y) => {
      if (q.unit) { const [l, w] = q.unit.map(v => v / 1000), j = q.joint / 1000; for (let z = z0, r = 0; z < z1 - .02; z += w + j, r++) for (let x = x0 - (r % 2) * l / 2; x < x1 - .02; x += l + j) { const xa = Math.max(x, x0), xb = Math.min(x + l, x1), zb = Math.min(z + w, z1); if (xb - xa < .03) continue; k.add(q.slot, rbox(xb - xa, q.t, zb - z, q.slot === 'tile' ? { r: .004, wob: .0012, chip: .002, wf: 13, len: .04 } : { r: .001, len: .1 }), (xa + xb) / 2, y + q.t / 2, (z + zb) / 2, { c: tint(q.slot === 'tile' ? .11 : .03) }); } if (q.slot === 'tile') k.box('bed', x1 - x0, q.t * .7, z1 - z0, (x0 + x1) / 2, y + q.t * .35, (z0 + z1) / 2, { r: .001 }); return; }
      if (q.pour) { const p = q.pour[0] / 1000; for (let z = z0; z < z1 - .02; z += p) for (let x = x0; x < x1 - .02; x += p) { const xb = Math.min(x + p - .008, x1), zb = Math.min(z + p - .008, z1); k.box(q.slot, xb - x, q.t, zb - z, (x + xb) / 2, y + q.t / 2, (z + zb) / 2, { r: .003, wob: .001, wf: 9 }); } return; }
      k.box(q.slot, x1 - x0, q.t, z1 - z0, (x0 + x1) / 2, y + q.t / 2, (z0 + z1) / 2, q.rough ? { r: .012, wob: .006, wf: 5, len: .05 } : { r: .0015, len: .1 });
    };
    if (mode === 'sample') { let y = 0; Ls.forEach((q, i) => { const s = .32 - i * .045; lay(q, -.16, -.16 + s, -.13, -.13 + s * .82, y); y += q.t; }); return { r: .32, y: .10 }; }
    const W = 1.9, D = 1.7, a = -W / 2, b = W / 2, z0 = -D / 2, z1 = D / 2, y0 = .55; k.box('white', W - .3, y0, .23, -.15, y0 / 2, z0 + .3, { r: .004, wob: .0015, wf: 3 }); k.box('white', .23, y0, D - .4, a + .3, y0 / 2, -.2 + .0, { r: .004, wob: .0015, wf: 3 });
    let y = y0; Ls.forEach((q, i) => { const c = i * .16; lay(q, a, b - c, z0, z1 - c * .9, y); y += q.t; });
    return { r: 1.25, y: .7, x: 0, el: 24 };
  },

  // A screen wall of pierced blocks (petals in cast cement, fish scales in fired clay) set in mortar on a brick base
  jaliwall(k, L, mode) {
    const [w, h, d] = L.unit.map(v => v / 1000), j = L.joint / 1000, curve = DETAIL > .7 ? 10 : 5;
    const block = (() => { const s = new THREE.Shape(); s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.closePath(); const m = DETAIL > .7 ? 14 : 8, hole = pts => s.holes.push(new THREE.Path(pts.map(q => new THREE.Vector2(...q))));
      if (L.motif === 'petal') { const r0 = w * .07, r1 = w * .44, pw = w * .17; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), sn = Math.sin(a), p = []; for (let q = 0; q <= m; q++) { const t = q / m, x = mix(r0, r1, t), y = pw / 2 * Math.sin(Math.PI * t) ** .8; p.push([x * c - y * sn, x * sn + y * c]); } for (let q = m - 1; q > 0; q--) { const t = q / m, x = mix(r0, r1, t), y = -pw / 2 * Math.sin(Math.PI * t) ** .8; p.push([x * c - y * sn, x * sn + y * c]); } hole(p); }
        const p = []; for (let q = 0; q < 16; q++) { const a = q / 16 * Math.PI * 2; p.push([Math.cos(a) * w * .035, Math.sin(a) * w * .035]); } hole(p); }
      else { for (const [cx, cy] of [[-w / 4, -h / 4], [w / 4, -h / 4], [0, h / 4]]) { const r = w * .19, p = []; for (let q = 0; q <= m; q++) { const a = Math.PI * q / m; p.push([cx + Math.cos(a) * r, cy - r * .55 + Math.sin(a) * r * 1.25]); } p.push([cx - r * .15, cy - r * .55], [cx, cy - r * .9], [cx + r * .15, cy - r * .55]); hole(p.reverse().reverse()); } }
      return cutout(s, d, Math.min(.004, d * .05), curve); })();
    if (mode === 'sample') { k.add('unit', block, -.12, h / 2, -.02, { ry: .35, c: k.tint(.05, .02) }); k.add('unit', block, .14, 0, .02, { rx: -Math.PI / 2, ry: -.3, c: k.tint(.05, .02) }); return { r: .34, y: .12 }; }
    const nx = Math.floor(1.8 / (w + j)), ny = Math.floor(1.55 / (h + j)), W = nx * (w + j) + j, H = ny * (h + j) + j, y0 = .30;
    k.box('brick', W + .23, y0, d + .12, 0, y0 / 2, d / 2, { r: .006, wob: .002, wf: 9 }); k.box('brick', W + .23, .09, d + .1, 0, y0 + H + .045, d / 2, { r: .006, wob: .002, wf: 9 }); for (const s of [-1, 1]) k.box('brick', .115, H, d + .06, s * (W / 2 + .0575), y0 + H / 2, d / 2, { r: .006, wob: .002, wf: 9 });
    for (let i = 0; i < nx; i++) for (let q = 0; q < ny; q++) k.add('unit', block, -W / 2 + j + i * (w + j) + w / 2, y0 + j + q * (h + j) + h / 2, k.between(-.001, .001), { c: k.tint(.06, .02) });
    for (let q = 0; q <= ny; q++) k.box('joint', W, j, d - .006, 0, y0 + q * (h + j) + j / 2, d / 2, { r: .001 }); for (let i = 0; i <= nx; i++) k.box('joint', j, H, d - .006, -W / 2 + i * (w + j) + j / 2, y0 + H / 2, d / 2, { r: .001 });
    return { r: 1.2, y: 1.0, x: 0 };
  },

  // A ceiling seen from below: a suspended grid of gypsum tiles, painted boards between timber beams, or pressed tin on furring strips.
  // One panel is left out to show what holds it up
  ceiling(k, L, mode) {
    const K = L.kind, tint = (v = .04) => k.tint(v, .02);
    const tin = (s, seed) => { const n = DETAIL > .7 ? 60 : 30; return sheet((a, b) => { const x = (a - .5) * s, z = (b - .5) * s, m = Math.max(Math.abs(x), Math.abs(z)) / (s / 2), r = Math.hypot(x, z) / (s / 2); const e = .004 * smooth(.92, .86, m) * smooth(.70, .76, m) + .003 * smooth(.52, .46, m) * smooth(.30, .36, m) + .005 * smooth(.26, .18, r) * (.6 + .4 * Math.cos(Math.atan2(z, x) * 8)); return [x, -e, z]; }, n, n, (a, b) => [a * s, b * s]); };
    if (mode === 'sample') {
      if (K === 'gypsum') { k.box('panel', .3, .012, .3, -.1, .006, .05, { r: .001, ry: .2 }); k.box('grid', .4, .024, .024, .1, .012, -.14, { r: .0006, grain: 'x' }); k.box('grid', .4, .003, .024, .1, .025, -.14, { r: .0006 }); }
      else if (K === 'tin') { k.add('panel', tin(.3, 1), 0, .006, 0, { rx: Math.PI, ry: .3 }); k.box('timber', .4, .019, .064, 0, .0095, -.2, { grain: 'x' }); }
      else { k.box('panel', .34, .02, .22, -.03, .01, .04, { r: .002, ry: .15 }); k.beam('timber', .40, .07, .07, .03, .035, -.16, { grain: 'x' }); }
      return { r: .3, y: .06 };
    }
    const W = 1.9, D = 1.7, a = -W / 2, z0 = -D / 2, Y = 2.25;
    k.box('white', W, Y + .1, .115, 0, (Y + .1) / 2, z0 - .0575, { r: .004, wob: .0015, wf: 3 }); k.box('white', .115, Y + .1, D, a - .0575, (Y + .1) / 2, 0, { r: .004, wob: .0015, wf: 3 });
    if (K === 'gypsum') { const p = .6, t = .024; for (let x = a; x <= W / 2 + .01; x += p) k.box('grid', t, .032, D, x, Y + .016, 0, { r: .0008, grain: 'z' }); for (let z = z0; z <= D / 2 + .01; z += p) k.box('grid', W, .032, t, 0, Y + .016, z, { r: .0008, grain: 'x' }); for (const z of [z0, D / 2]) for (let x = a + p / 2; x < W / 2; x += 1.2) k.add('grid', tube([[0, 0, 0], [0, .5, 0]], .0012, 4), x, Y + .03, z + .3, {});
      for (let x = a; x < W / 2 - .05; x += p) for (let z = z0; z < D / 2 - .05; z += p) { const w = Math.min(p, W / 2 - x) - t, d = Math.min(p, D / 2 - z) - t, gone = x > 0 && x < .5 && z > -.3 && z < .2; if (gone) { k.box('panel', w, .012, d, x + p / 2 + .05, Y + .1, z + p / 2 - .1, { r: .001, rz: .5 }); continue; } k.box('panel', w, .012, d, x + t / 2 + w / 2, Y + .012, z + t / 2 + d / 2, { r: .001, c: tint(.015) }); }
      k.box('white', W, .3, D, 0, Y + .65, 0, { r: .01 }); }
    if (K === 'naqqashi') { const sp = .45; for (let x = a + .1; x < W / 2; x += sp) k.beam('timber', .09, .14, D, x, Y - .07, 0, { grain: 'z', r: .006 }); for (let x = a + .1; x < W / 2 - .1; x += sp) { const w = Math.min(sp - .09, W / 2 - x - .045); for (let z = z0; z < D / 2 - .05; z += .5) { const d = Math.min(.48, D / 2 - z); k.box('panel', w, .02, d, x + .045 + w / 2, Y + .01, z + d / 2, { r: .001, flat: 1 }); for (const e of [0, 1]) k.box('line', w, .004, .012, x + .045 + w / 2, Y - .001, z + (e ? d - .02 : .02), { r: .0005 }); } }
      k.box('white', W, .25, D, 0, Y + .15, 0, { r: .01 }); }
    if (K === 'tin') { const s = .61; for (let z = z0 + .02; z < D / 2; z += .305) k.beam('timber', W, .019, .064, 0, Y + .0095, z, { grain: 'x' }); k.box('white', W, .2, D, 0, Y + .12, 0, { r: .01 });
      for (let x = a; x < W / 2 - .05; x += s) for (let z = z0; z < D / 2 - .05; z += s) { if (x > 0 && x < .6 && z > -.2 && z < .4) { k.add('raw', tin(s, 2), x + s / 2 + .1, Y - .25, z + s / 2, { rx: Math.PI + .9, c: [1, 1, 1] }); continue; } k.add('panel', tin(s, 1), x + s / 2, Y - .0005, z + s / 2, { c: tint(.01) }); } }
    return { r: 1.15, y: 1.85, x: -.1, z: -.1, el: -32, lamp: [0, 1.2, .5] };
  },

  // A wall's foot cut open: a trench of soil, lean concrete, a brick footing that steps out wider, a damp-proof course at plinth
  // level, then the wall with plaster. Salt variant: the bricks just above ground are eaten by salt and the plaster has fallen
  footing(k, L, mode) {
    const bl = .225, bw = .1125, bh = .075, j = .01, tint = () => k.tint(.12, .05), brick = (slot, l, h, d, x, y, z, eaten) => k.add(slot, rbox(l, h, d, { r: .004, wob: eaten ? .004 : .0015, chip: eaten ? .012 : .0025, wf: 13, len: .1, seed: k.rand() * 9 | 0 }), x, y, z, { c: tint() });
    if (mode === 'sample') { brick('unit', bl, bh, bw, -.08, bh / 2, .05, 0); brick(L.salt ? 'eaten' : 'unit', bl, bh, bw, .12, bh / 2, -.06, 1); k.box('dpc', .26, .04, .2, -.05, .02, -.13, { r: .003, ry: .3 }); k.box('bitumen', .26, .003, .2, -.05, .0415, -.13, { r: .001, ry: .3 }); return { r: .3, y: .05 }; }
    const len = 1.9, x0 = -len, deep = .9, gl = 0, T = .34, steps = [[.9, 2], [.79, 2], [.68, 2], [.56, 2], [.45, 2]], lean = .10;
    k.box('lean', 1.05, lean, len, x0 / 2 + 0, -deep + lean / 2, 0, { r: .006, wob: .004, wf: 6, len: .06, rx: 0, ry: Math.PI / 2 }); let y = -deep + lean;
    const course = (wid, yy, slot = 'unit', eaten = false) => {                                       // bricks where they can be seen (both faces, the cut end); mortar fills the middle
      const n = Math.max(2, Math.round(wid / (bw + j))), dz = wid / n; for (let i = 0; i < n; i++) { const zc = -wid / 2 + (i + .5) * dz, edge = (i === 0 && yy > -.02) || i === n - 1; for (let x = 0, c = 0; x > x0 + .01; c++) { const l = Math.min(c === 0 && (Math.round((yy + 2) / (bh + j)) + i) % 2 ? bl / 2 : bl, x - x0), end = x > -.3; if (edge || end) brick(slot, l, bh, dz - j, x - l / 2 - ((i + Math.round(yy / (bh + j))) % 2 && c === 0 ? 0 : 0), yy + bh / 2, zc, eaten); x -= l + j; } }
      if (n > 2) k.box('joint', len - .3, bh, wid - 2 * dz + .002, x0 / 2 - .15, yy + bh / 2, 0, { r: .001 }); k.box('joint', len - .01, j, wid - .01, x0 / 2, yy - j / 2, 0, { r: .001 }); };
    for (const [wid, n] of steps) for (let c = 0; c < n; c++) { course(wid, y + j); y += bh + j; }
    while (y < gl + .12) { course(T, y + j); y += bh + j; }
    k.box('dpc', len, .04, T + .01, x0 / 2, y + .02 + j, 0, { r: .003 }); k.box('bitumen', len, .003, T + .02, x0 / 2, y + j + .0415, 0, { r: .001 }); y += .045 + j;
    let c = 0; while (y < .95) { course(T, y + j, L.salt && c < 4 ? 'eaten' : 'unit', L.salt && c < 4); y += bh + j; c++; }
    k.box('soil', len, deep, .55, x0 / 2, -deep / 2, -.45 - .275, { r: .01, wob: .01, wf: 4, len: .06 }); k.box('soil', len, .25, .5, x0 / 2, -.125, -T / 2 - .25 + .0, { r: .01, wob: .01, wf: 4, len: .06 });
    k.within({ z: T / 2 }, () => coat(k, 'coat0', { t: .014, len: len, ret: 0.0001, R: .006, base: L.salt ? .55 : .2, top: torn(L.salt ? .4 : .7, .2, .7, .6, 5, .06) }));
    return { r: 1.3, y: .0, x: -.6, az: 58, el: 16, sunk: deep };
  },

  // A ground floor slab cut open at its edge: soil, gravel, plastic film, rigid insulation (at the edge, or under the whole slab),
  // the slab with its steel mesh, and the wall over it with render down over the insulation
  slabedge(k, L, mode) {
    const f = L.foam / 1000, under = !!L.under, t = .10, grav = .15, film = .0015;
    if (mode === 'sample') { k.box('foam', .30, f, .24, -.04, f / 2, .02, { r: .002, ry: .2 }); k.box('slab', .2, t * .6, .14, .12, t * .3, -.15, { r: .004, wob: .002, wf: 9, ry: -.3 }); return { r: .3, y: .06 }; }
    const len = 1.9, x0 = -len, D = 1.5, zE = .45, W = .30;                                              // the slab edge runs along x at z = zE (south), outside is south
    k.box('soil', len * .5, .75, .6, x0 * .75, -.375, zE + .3 + f, { r: .01, wob: .01, wf: 4, len: .06 }); k.box('soil', len, .45, D, x0 / 2, -grav - (under ? f : 0) - .225, zE - D / 2, { r: .01, wob: .01, wf: 4, len: .06 });
    k.box('gravel', len, grav, D, x0 / 2, -grav / 2 - (under ? f : 0) - .2 + .2 - .0, zE - D / 2, { r: .006, wob: .006, wf: 8, len: .05 });
    const yb = (under ? f : 0); if (under) k.box('foam', len * .92, f, D, x0 * .46, -f / 2 + .0, zE - D / 2, { r: .001, len: .1 });
    k.box('film', len * .82, film, D, x0 * .41, film / 2 + .0005, zE - D / 2, { r: .0003 }); const ys = .0025;
    k.box('foam', len, .6, f, x0 / 2, ys + t - .3, zE + f / 2, { r: .001, len: .1 }); if (!under) k.box('foam', len * .9, f, .6, x0 * .45, -f / 2, zE - .3, { r: .001, len: .1 });
    k.box('slab', len * .7, t, D, x0 * .35 - len * .3 + len * .3, ys + t / 2 + (under ? 0 : 0), zE - D / 2, { r: .004, wob: .002, wf: 6, len: .06 });
    for (let z = zE - .05; z > zE - D; z -= .2) k.add('bar', tube([[x0 * .7 - .05, 0, z], [-.02, 0, z]], .004, 6), 0, ys + .05, 0, {}); for (let x = -.05; x > x0; x -= .2) k.add('bar', tube([[x, 0, zE - .05], [x, 0, zE - D + .05]], .004, 6), 0, ys + .058, 0, {});
    k.box('white', len, 1.0, W, x0 / 2, ys + t + .5, zE - W / 2, { r: .004, wob: .0015, wf: 3 });
    k.box('coat0', len * .8, .45, .012, x0 * .4, ys + t - .2 + .225, zE + f + .006, { r: .003, wob: .002, wf: 6 });
    return { r: 1.25, y: .2, x: -.6, az: 58, el: 16, sunk: .6 };
  },

  // A timber frame filled between its members: braced Kashmiri dhajji filled with stones in mud, or a European half-timbered wall
  // with wattle and daub, brick nogging and lime plaster. Part of the filling is left bare so the inside shows
  timberframe(k, L, mode) {
    const dh = L.kind === 'dhajji', bw = dh ? .09 : .16, T = dh ? .12 : .18, tint = (v = .1) => k.tint(v, .04), sample = mode === 'sample';
    const W = sample ? .5 : 1.9, H = sample ? .42 : 2.1, y0 = sample ? 0 : dh ? .30 : .35, members = [], panels = [];
    const mem = (x0, y, x1, y1, w = bw) => members.push([x0, y, x1, y1, w]);
    if (dh) { const cols = sample ? [0, .5] : [0, .62, 1.26, 1.9], rows = sample ? [0, .42] : [0, .7, 1.4, 2.1]; for (const x of cols) mem(-x, 0, -x, H); for (const y of rows) mem(0, y, -W, y);
      for (let i = 0; i < cols.length - 1; i++) for (let q = 0; q < rows.length - 1; q++) { const a = -cols[i], b = -cols[i + 1], c = rows[q], d = rows[q + 1], up = (i + q) % 2; if (up) { mem(a, c, b, d, bw * .8); panels.push([[a, c], [b, c], [b, d]], [[a, c], [b, d], [a, d]]); } else { mem(a, d, b, c, bw * .8); panels.push([[a, c], [b, c], [a, d]], [[b, c], [b, d], [a, d]]); } } }
    else { const cols = sample ? [0, .5] : [0, .5, 1.0, 1.45, 1.9], rows = sample ? [0, .42] : [0, .9, 2.1]; for (const x of cols) mem(-x, 0, -x, H, bw); for (const y of rows) mem(0, y, -W, y, bw);
      for (let i = 0; i < cols.length - 1; i++) for (let q = 0; q < rows.length - 1; q++) { const a = -cols[i], b = -cols[i + 1], c = rows[q], d = rows[q + 1]; if (!sample && q === 0 && (i === 0 || i === 3)) { const up = i === 0; mem(up ? a : b, c, up ? b : a, d, bw * .85); panels.push(up ? [[a, c], [b, c], [b, d]] : [[a, c], [b, c], [a, d]], up ? [[a, c], [b, d], [a, d]] : [[b, c], [b, d], [a, d]]); } else panels.push([[a, c], [b, c], [b, d], [a, d]]); } }
    k.within({ y: y0 }, () => {
      for (const [x0, y, x1, y1, w] of members) { const l = Math.hypot(x1 - x0, y1 - y0 * 0 + y1 - y1 + (y1 - y)), ang = Math.atan2(y1 - y, x1 - x0); k.beam('timber', Math.hypot(x1 - x0, y1 - y) + (ang % (Math.PI / 2) ? 0 : w), w, T, (x0 + x1) / 2, (y + y1) / 2, -T / 2, { rz: ang, grain: 'x', r: .006, wob: .003, wf: 5, c: tint() }); }
      panels.forEach((P, n) => { const p = shrink(P, bw * .5), kind = dh ? 'stone' : n % 4 === 1 ? 'brick' : n % 4 === 3 ? 'wattle' : 'daub', coated = sample ? n === 0 : (dh ? centre(p)[0] > -1.1 : kind === 'daub');
        if (kind === 'stone') { const [cx, cy] = centre(p), xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), y1 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y1, pts = []; for (let i = 0; i < Math.max(4, w * h / .012); i++) pts.push([k.rand() * w, k.rand() * h]);
          k.add('joint', prism(p.map(q => [q[0], -q[1]]), T * .7, { r: .01 }), 0, 0, -T * .85, { rx: Math.PI / 2 }); for (const c of cells(w, h, pts, .014, 1)) { const q = clipTo(c.map(v => [v[0] + x0, v[1] + y1]), p); if (!q || area2(q) < .0008) continue; const m = centre(q); k.add('unit', prism(chaikin(q.map(v => [v[0] - m[0], -(v[1] - m[1])]), 1), T * .8, { r: .012, bump: .012, bf: 14, seed: k.rand() * 50 }), m[0], m[1], -T * .9, { rx: Math.PI / 2, c: k.tint(.14, .05) }); } }
        if (kind === 'brick') { k.add('joint', prism(p.map(q => [q[0], -q[1]]), T * .8, { r: .006 }), 0, 0, -T * .9, { rx: Math.PI / 2 }); const bl = .21, bh = .065; for (let y = Math.min(...p.map(q => q[1])) - .3; y < Math.max(...p.map(q => q[1])) + .3; y += bh + .01) for (let x = Math.min(...p.map(q => q[0])) - .3; x < Math.max(...p.map(q => q[0])) + .3; x += bl + .01) { const r = rect(x, y, bl, bh, ((Math.round(y / (bh + .01))) % 2 ? 1 : -1) * Math.PI / 4), q = clipTo(r, shrink(p, .008)); if (!q || area2(q) < .002) continue; const m = centre(q); k.add('unit', prism(q.map(v => [v[0] - m[0], -(v[1] - m[1])]), T * .84, { r: .004, seed: k.rand() * 9 }), m[0], m[1], -T * .9, { rx: Math.PI / 2, c: k.tint(.12, .05) }); } }
        if (kind === 'wattle' || kind === 'daub') { const xs = p.map(q => q[0]), ys = p.map(q => q[1]); for (let x = Math.min(...xs) + .05; x < Math.max(...xs) - .03; x += .09) k.add('wattle', tube([[x, Math.min(...ys), -T / 2], [x, Math.max(...ys), -T / 2]], .012, 6), 0, 0, 0, { c: tint() }); for (let y = Math.min(...ys) + .04, r = 0; y < Math.max(...ys); y += .045, r++) { const pts = []; for (let x = Math.min(...xs); x <= Math.max(...xs) + .001; x += .045) pts.push([x, y, -T / 2 + .016 * Math.sin((x / .09 + r) * Math.PI)]); k.add('wattle', tube(pts, .008, 5), 0, 0, 0, { c: tint() }); }
          if (kind === 'daub') k.add('joint', prism(p.map(q => [q[0], -q[1]]), T * .86, { r: .01, bump: .006, bf: 6 }), 0, 0, -T * .93, { rx: Math.PI / 2 }); }
        if (coated) k.add('coat0', prism(shrink(p, .004).map(q => [q[0], -q[1]]), .012, { r: .004, bump: .002, bf: 8 }), 0, 0, -T * .06 + .0, { rx: Math.PI / 2 }); });
    });
    if (sample) return { r: .32, y: .2, x: -.25, el: 18 };
    if (dh) k.box('unit', W + .1, y0, T + .12, -W / 2, y0 / 2, -T / 2, { r: .02, wob: .015, wf: 5, len: .05 }); else k.box('foot', W + .1, y0, T + .1, -W / 2, y0 / 2, -T / 2, { r: .02, wob: .012, wf: 5, len: .05 });
    return { r: 1.3, y: 1.15, x: -.95 };
  },

  // Brick walls laced with timber: every few courses a pair of timbers runs along both faces, tied across, to hold the wall in an earthquake
  laced(k, L, mode) {
    const [l, w, h] = L.unit.map(v => v / 1000), j = L.joint / 1000, u = { r: .004, wob: .002, chip: .003, wf: 13, len: .04 };
    if (mode === 'sample') { k.add('unit', rbox(l, h, w, u), -.1, h / 2, .06, { ry: .2, c: k.tint(.1, .04) }); k.add('unit', rbox(l, h, w, u), .12, h / 2, .05, { ry: -.1, c: k.tint(.1, .04) }); k.beam('timber', .4, .075, .1, 0, .0375, -.12, { grain: 'x' }); return { r: .3, y: .06 }; }
    const T = l, band = .075, seg = 7, H = 2.0; let y = 0, i = 0;
    while (y < H - .1) { const n = Math.min(seg, Math.floor((H - y) / (h + j))), hh = n * (h + j), len = 1.95 - i * .16, ret = .62 - i * .05;
      brickwork(k, { L: l, W: w, H: h, j, bond: 'english', len, ret, h: hh, y0: y, end: .0, unit: u, rake: .004, v: .12, hue: .05, T, tilt: .006, dirt: i ? 0 : .3 }); y += hh;
      if (y > H - .1) break; const bl = len - .05, br = ret - .03;                                     // the band: two timbers on the long side, two on the return, cross ties between
      for (const z of [-band / 2 - .002, -T + band / 2 + .002]) k.beam('timber', bl, band, band, -bl / 2, y + band / 2, z, { grain: 'x', c: k.tint(.12, .05) }); for (const x of [-band / 2 - .002, -T + band / 2 + .002]) k.beam('timber', band, band, br - T, x, y + band / 2, -T - (br - T) / 2, { grain: 'z', c: k.tint(.12, .05) });
      for (let x = .3; x < bl - .1; x += .6) k.beam('timber', .06, band * .9, T - .02, -x, y + band / 2, -T / 2, { grain: 'z', c: k.tint(.12, .05) }); k.box('joint', bl - .02, band - .01, T - 2 * band - .01, -bl / 2, y + band / 2, -T / 2, { r: .004 }); y += band; i++; }
    return { r: 1.3, y: .95, x: -.55 };
  },

  // A rammed earth wall in lifts on a brick plinth, capped with a brick course. Each lift shows its layers; the west end steps down
  rammed(k, L, mode) {
    if (mode === 'sample') { k.box('unit', .32, .22, .2, -.04, .11, 0, { r: .012, wob: .004, wf: 8, ry: .2 }); k.add('foot', rbox(.225, .075, .112, { r: .004, wob: .002, chip: .003, wf: 13 }), .17, .0375, .1, { ry: -.3 }); return { r: .3, y: .1 }; }
    const T = .45, ph = .45, len = 1.95, ret = .7, lift = .5, H = 2.05;
    brickwork(k, { L: .225, W: .1125, H: .075, j: .01, bond: 'english', len, ret, h: ph, end: 0, unit: { r: .004, wob: .002, chip: .003, wf: 13, len: .04 }, slot: 'foot', joint: 'joint', T, tilt: .004, dirt: .5 });
    let y = ph + .01, i = 0; const lifts = []; while (y < H - .1) { const lh = Math.min(lift, H - y), l = len - Math.max(0, i - 1) * .32, r = ret; k.box('unit', l, lh - .006, T, -l / 2, y + lh / 2, -T / 2, { r: .006, wob: .004, wf: 4, len: .06, c: k.tint(.03, .02) }); k.box('unit', T, lh - .006, r - T, -T / 2, y + lh / 2, -T - (r - T) / 2, { r: .006, wob: .004, wf: 4, len: .06, c: k.tint(.03, .02) });
      for (let x = .35; x < l - .2; x += .7) k.box('joint', .04, .04, .02, -x, y + .06, .002, { r: .006 }); lifts.push([y + lh, l]); y += lh; i++; }
    const [top, l] = lifts[lifts.length - 1]; for (let x = 0; x < l - .05; x += .118) k.add('cap', rbox(.112, .075, T + .04, { r: .004, wob: .002, chip: .003, wf: 13, len: .04, seed: k.rand() * 9 | 0 }), -x - .056, top + .0375 + .005, -T / 2, { c: k.tint(.1, .04) });
    return { r: 1.3, y: .95, x: -.55 };
  },

  // A fired brick wall with cut and moulded brick ornament: a projecting cornice on dentils, moulded bands round a panel, and blue glazed tiles set in
  cutbrick(k, L, mode) {
    const u = { r: .004, wob: .0015, chip: .002, wf: 13, len: .04 }, tint = () => k.tint(.1, .04), mould = (l, h, d, seed) => bend(rbox(l, h, d, { ...u, seed }), (x, y, z) => [x, y, z > 0 ? z - .012 * (1 - Math.cos(Math.PI * clamp(y / h + .5, 0, 1))) / 2 * 0 + (Math.abs(y) < h * .25 ? .004 : -.004 * Math.abs(y) / h) : z]);
    if (mode === 'sample') { k.add('unit', mould(.225, .075, .11, 1), -.12, .0375, .05, { ry: .2, c: tint() }); k.add('unit', rbox(.06, .075, .11, u), .06, .0375, .1, { ry: -.2, c: tint() }); k.add('tile', rbox(.15, .015, .15, { r: .002 }), .16, .0075, -.08, { ry: .3, uv: [.075, .075] }); return { r: .3, y: .06 }; }
    const H = 2.1, len = 1.95, ret = .7; brickwork(k, { L: .225, W: .1125, H: .065, j: .01, bond: 'flemish', len, ret, h: H - .3, end: .25, unit: { ...u, len: .1 }, rake: .004, v: .1, hue: .04, T: .225, tilt: .004, dirt: .2 });
    const yc = H - .3, x0 = .03, xl = len * .7;                                                     // cornice: a course of small blocks (dentils), then two courses that step out
    for (let x = x0; x < xl; x += .075) k.add('unit', rbox(.05, .065, .06, u), -x - .025, yc + .0325, .02, { c: tint() }); k.box('joint', xl, .065, .2, -xl / 2 - x0, yc + .0325, -.09, { r: .002 });
    for (const [i, out] of [[1, .045], [2, .075]]) for (let x = x0 - .02; x < xl; x += .235) k.add('unit', mould(.225, .065, .11 + out, i * 7 + x * 9 | 0), -x - .1125, yc + i * .075 + .0325, -.055 + out / 2 + .0, { c: tint() });
    const px0 = .35, px1 = 1.35, py0 = .55, py1 = 1.35, bz = .012; for (const [a, b, y] of [[px0, px1, py0], [px0, px1, py1]]) for (let x = a; x < b - .01; x += .2325) k.add('unit', mould(Math.min(.2225, b - x), .06, .03, x * 9 | 0), -x - Math.min(.2225, b - x) / 2, y, bz, { c: tint() });
    for (const x of [px0, px1]) for (let y = py0 + .04; y < py1 - .05; y += .2325) k.add('unit', mould(Math.min(.2225, py1 - .04 - y), .06, .03, y * 9 | 0), -x, y + Math.min(.2225, py1 - .04 - y) / 2, bz, { rz: Math.PI / 2, c: tint() });
    for (let x = px0 + .06; x < px1 - .1; x += .155) for (let y = py0 + .06; y < py1 - .1; y += .155) k.add('tile', rbox(.15, .15, .012, { r: .0015, len: .05, faces: 'xXyYzZ' }), -x - .075, y + .075, .005, { uv: [.075 - 5 * .173 % .15, .075 - 5 * .091 % .15] });
    return { r: 1.32, y: 1.05, x: -.55 };
  },

  // Front steps of brown sandstone up to a landing against a stone front, with an iron railing
  steps(k, L, mode) {
    const R = .18, Tr = .30, n = 5, w = 1.25, nose = .03, stone = (l, h, d, seed) => rbox(l, h, d, { r: .008, wob: .002, chip: .006, wf: 8, len: .04, seed });
    if (mode === 'sample') { k.add('unit', stone(.36, R, Tr * .8, 1), -.05, R / 2, .04, { ry: .2, c: k.tint(.06, .02) }); k.add('rail', tube([[0, 0, 0], [0, .3, 0]], .008, 8), .2, 0, -.12, {}); k.add('rail', tube([[-.05, .3, 0], [.25, .3, 0]], .012, 8), .2, 0, -.12, {}); return { r: .3, y: .12 }; }
    const zf = .9, x0 = .35;                                                                           // steps rise towards the north, the front wall is at z = zf - n * Tr - landing
    for (let i = 0; i < n; i++) { const z = zf - i * Tr; k.add('unit', stone(w, R * (i + 1), Tr + nose, i), x0 - w / 2, R * (i + 1) / 2, z - Tr / 2 + nose / 2, { c: k.tint(.06, .02) }); }
    const zl = zf - n * Tr, land = .9; k.add('unit', stone(w, R * n, land, 9), x0 - w / 2, R * n / 2, zl - land / 2 + nose / 2, { c: k.tint(.06, .02) }); const zw = zl - land;
    for (let y = 0, r = 0; y < 2.3; y += .32, r++) for (let x = -1.2 - (r % 2) * .3; x < .6; x += .6) { const xa = Math.max(x, -1.2), xb = Math.min(x + .6, .6); if (xb - xa < .1) continue; if (y < R * n + .02 && xa > x0 - w - .02 && xb < x0 + .02) continue; k.add('wall', stone(xb - xa - .006, .314, .2, r), (xa + xb) / 2, y + .157, zw - .1, { c: k.tint(.05, .02) }); }
    k.box('timber', .9, 1.0, .06, x0 - w / 2, R * n + .5, zw - .03, { r: .004, grain: 'y' }); k.box('unit', w + .2, .18, .25, x0 - w / 2, R * n + 1.1, zw + .05, { r: .006, wob: .002, chip: .004, wf: 8 });
    for (const sx of [x0 - w + .06, x0 - .06]) { const pts = []; for (let i = 0; i <= n; i++) pts.push([sx, R * (i + .5) + .86, zf - i * Tr + .1]); pts.push([sx, R * n + .86, zw + .1]); k.add('rail', tube(pts, .02, 8), 0, 0, 0, {});
      for (let i = 0; i < n; i++) k.add('rail', tube([[sx, R * (i + 1), zf - i * Tr], [sx, R * (i + 1) + .86 - R * .5, zf - i * Tr]], .009, 6), 0, 0, 0, {}); k.add('rail', tube([[sx, R, zf + .1], [sx, R + .95, zf + .1]], .028, 10), 0, 0, 0, {}); }
    return { r: 1.3, y: .9, x: -.2, az: 40 };
  },

  // A porch with painted posts, a painted board floor and insect screens between the posts, against a painted board wall
  porch(k, L, mode) {
    const tint = (v = .04) => k.tint(v, .02);
    if (mode === 'sample') { k.beam('post', .09, .40, .09, -.12, .20, 0, { grain: 'y' }); k.box('mesh', .26, .30, .002, .06, .18, 0, { r: .0003 }); k.beam('post', .03, .30, .04, .2, .18, 0, { grain: 'y' }); k.beam('deck', .5, .025, .09, 0, .0125, .14, { grain: 'x' }); return { r: .3, y: .17 }; }
    const W = 1.9, D = 1.5, H = 2.25, z0 = -D / 2, z1 = D / 2, a = -W / 2, b = W / 2, yd = .35;
    for (let z = z0; z < z1; z += .1) k.beam('deck', W, .025, .092, 0, yd - .0125, z + .046, { grain: 'x', c: tint(.06) }); for (const x of [a + .05, 0, b - .05]) k.beam('post', .045, yd - .03, D, x, (yd - .03) / 2, 0, { grain: 'z' });
    for (let y = .06; y < H + .1; y += .11) k.beam('siding', W, .14, .018, 0, yd + y, z0 - .01, { grain: 'x', rx: -.08, c: tint() }); k.beam('siding', .018, H, D * .99, a - .01, yd + H / 2, 0, { grain: 'y', c: tint() });
    const posts = [[a + .05, z1 - .05], [-.2, z1 - .05], [b - .05, z1 - .05], [b - .05, 0], [b - .05, z0 + .05]]; for (const [x, z] of posts) k.beam('post', .1, H, .1, x, yd + H / 2, z, { grain: 'y' });
    k.beam('post', W, .14, .1, 0, yd + H - .07, z1 - .05, { grain: 'x' }); k.beam('post', .1, .14, D, b - .05, yd + H - .07, 0, { grain: 'z' }); k.box('siding', W + .1, .02, D + .1, 0, yd + H + .01, 0, { r: .002, grain: 'x' });
    const screen = (x0, z0_, x1, z1_) => { const l = Math.hypot(x1 - x0, z1_ - z0_), ang = Math.atan2(z1_ - z0_, x1 - x0); k.within({ x: (x0 + x1) / 2, z: (z0_ + z1_) / 2, ry: -ang }, () => { k.box('mesh', l - .1, H - .7, .002, 0, yd + .55 + (H - .7) / 2, 0, { r: .0002, flat: 1 }); k.beam('post', l - .1, .14, .04, 0, yd + .5, 0, { grain: 'x' }); k.beam('post', l - .1, .07, .04, 0, yd + .07, 0, { grain: 'x' }); k.beam('post', .03, .42, .025, 0, yd + .28, 0, { grain: 'y' }); }); };
    for (let i = 0; i < posts.length - 1; i++) { const [x0, z0_] = posts[i], [x1, z1_] = posts[i + 1]; if (i === 0) continue; screen(x0, z0_, x1, z1_); }
    return { r: 1.35, y: 1.3, x: 0 };
  },

  // A fence of cedar boards nailed to rails between posts, the far end without boards so the rails and bolts show
  fence(k, L, mode) {
    const bw = .14, bt = .019, BH = 1.8, dog = (seed, bh = BH) => bend(rbox(bw, bh, bt, { r: .002, wob: .0008, wf: 9, len: .06, seed, grain: 'y' }), (x, y, z) => [x, y - (y > bh / 2 - .04 ? Math.max(0, Math.abs(x) - bw / 2 + .04) : 0), z]);
    if (mode === 'sample') { k.add('unit', dog(1, .42), -.08, .01, .02, { rx: -Math.PI / 2, ry: 1.3, c: k.tint(.1, .04) }); k.add('unit', dog(2, .42), .06, .03, .05, { rx: -Math.PI / 2, ry: 1.2, c: k.tint(.1, .04) }); k.beam('post', .089, .25, .089, .2, .125, -.15, { grain: 'y' }); k.add('bolt', tube([[0, 0, 0], [0, 0, .012]], .008, 10), .2, .18, -.105, {}); return { r: .3, y: .08 }; }
    const W = 1.9, ph = 2.0; for (const x of [0, -1.85]) { k.beam('post', .089, ph + .3, .089, x - .045, (ph - .3) / 2, -.07, { grain: 'y' }); for (const y of [.35, 1.0, 1.65]) k.add('bolt', tube([[0, 0, 0], [0, 0, .012]], .008, 10), x - .045, y, -.025, {}); }
    for (const y of [.30, .95, 1.6]) k.beam('post', 1.85, .089, .038, -.925, y, -.0055 - .019, { grain: 'x' });
    for (let x = .0, i = 0; x < W * .72; x += bw + .003, i++) k.add('unit', dog(i % 9), -x - bw / 2, BH / 2 + .05 + k.between(-.005, .005), .006, { c: k.tint(.12, .05) });
    return { r: 1.25, y: 1.0, x: -.9 };
  },

  // A thatched roof of water reed on battens: a thick coat laid butt ends out, a ridge rolled over the top and held with hazel rods.
  // Cut back at one end to show the bundles and the battens they are tied to
  thatch(k, L, mode) {
    const bundle = (len, r, seed) => tube([[0, 0, 0], [0, len * .5, .002], [0, len, 0]], q => r * (1 - .35 * q), 8, true);
    if (mode === 'sample') { for (let i = 0; i < 3; i++) k.add('straw', bundle(.55, .05, i), -.1 + i * .1, .05, .2, { rx: -Math.PI / 2, ry: .1 * i, c: k.tint(.08, .04) }); k.add('rod', tube([[-.2, 0, 0], [.2, .002, 0]], .008, 6), 0, .02, -.18, {}); return { r: .33, y: .06 }; }
    const W = 1.95, S = 1.8, pitch = 50 * Math.PI / 180, y0 = 1.32, th = .30;
    k.within({ x: 0, y: y0, z: .55, rx: pitch - Math.PI / 2 }, () => {
      for (let x = -W / 2 + .12; x < W / 2; x += .57) k.beam('timber', .05, S + .4, .12, x, S / 2 - .05, -.06, { grain: 'y' }); for (let y = .1; y < S; y += .25) k.beam('batten', W, .05, .025, 0, y, .0125, { grain: 'x' });
      const cut = W / 2 - .45; k.add('cut', rbox(cut + W / 2, S, th, { r: .05, wob: .012, wf: 4, len: .06, faces: 'Z' }), (cut - W / 2) / 2, S / 2 - .1, .025 + th / 2, {}); k.add('straw', rbox(cut + W / 2, S, th, { r: .05, wob: .012, wf: 4, len: .06, faces: 'xXyYz' }), (cut - W / 2) / 2, S / 2 - .1, .025 + th / 2, {});
      for (let x = cut + .03; x < W / 2 - .05; x += .1) for (let y = 0, r = 0; y < S * .7; y += .3, r++) if (x < cut + .25 - y * .1) k.add('straw', bundle(.9, .045, r), x + (r % 2) * .03, y - .1, .06 + (r % 3) * .03, { rx: -.15, c: k.tint(.08, .04) });
      for (let x = cut + .05; x < W / 2; x += .5) k.add('rod', tube([[x, .1, .02], [x + .1, .1, .07]], .003, 4), 0, 0, 0, {});
    });
    const top = [0, y0 + Math.cos(pitch) * 0 + S * Math.sin(pitch) * .97, .55 - S * Math.cos(pitch) * .97];
    k.add('ridge', tube([[-W / 2, 0, 0], [(W / 2 - .45), 0, 0]], .2, 16, true), 0, top[1] + .1, top[2] - .02, {}); for (let x = -W / 2 + .1; x < W / 2 - .5; x += .25) for (const sgn of [-1, 1]) k.add('rod', tube([[x, 0, -.15], [x + sgn * .12, .2, 0], [x + sgn * .24, 0, .15]].map(([a, b, c]) => [a, b + top[1] + .1, c + top[2] - .02 + (b > .1 ? 0 : 0)]), .007, 5), 0, 0, 0, {});
    k.add('rod', tube([[-W / 2, top[1] + .19, top[2] - .2 + .06], [W / 2 - .5, top[1] + .19, top[2] - .2 + .06]], .008, 5), 0, 0, 0, {});
    stub(k, 'white', W - .06, y0 - .02, .36, 0, .22); return { r: 1.6, y: 1.5, up: 1 };
  },

  // A turf roof: boards on rafters, layers of birch bark (or a membrane), soil and grass, held at the eaves by a log.
  // Each layer stops shorter so the one under it shows
  turf(k, L, mode) {
    if (mode === 'sample') { k.box('soil', .30, .10, .24, -.03, .05, .02, { r: .02, wob: .01, wf: 9 }); k.box('grass', .30, .02, .24, -.03, .105, .02, { r: .01, wob: .008, wf: 14 }); k.box('bark', .26, .004, .18, .14, .002, -.14, { r: .002, ry: .4, wob: .003, wf: 9 }); return { r: .3, y: .07 }; }
    const W = 1.95, S = 1.75, pitch = 27 * Math.PI / 180, y0 = 1.32, lim = (x, f) => S * (1 - f * smooth(-.2, W / 2, x));
    k.within({ x: 0, y: y0, z: .62, rx: pitch - Math.PI / 2 }, () => {
      for (let x = -W / 2 + .12; x < W / 2; x += .6) pole(k, 'unit', [[x, -.15, -.09], [x, S + .2, -.09]], .07);
      for (let x = -W / 2; x < W / 2 - .01; x += .16) k.beam('unit', .155, S + .1, .03, x + .08, S / 2, .0, { grain: 'y' });
      const layer = (slot, f, z, t, o = {}) => { for (let x = -W / 2; x < W / 2 - .01; x += .3) { const l = lim(x + .15, f); k.box(slot, Math.min(.34, W / 2 - x + .02), l, t * k.between(.92, 1.08), x + .15, l / 2 + .02, z + t / 2, { r: .003, ...o }); } };
      layer('bark', .25, .016, .004, { wob: .003, wf: 6 }); layer('soil', .45, .021, .11, { r: .03, wob: .015, wf: 4 }); layer('grass', .55, .131, .035, { r: .015, wob: .012, wf: 5 });
      pole(k, 'unit', [[-W / 2, .07, .09], [W / 2, .07, .09]], .07); for (let x = -W / 2 + .25; x < W / 2; x += .5) k.beam('unit', .05, .25, .04, x, .05, .03, { grain: 'y' });
    });
    stub(k, 'white', W - .06, y0 - .02, .36, 0, .22); return { r: 1.35, y: 1.25, up: 1 };
  },

  // A field shelter of round poles tied together, with a thick roof of straw over cross poles, on a beaten mud floor
  chhappar(k, L, mode) {
    const straw = (len, r) => tube([[0, 0, 0], [0, len * .5, .003], [0, len, 0]], q => r * (1 - .3 * q), 7, true);
    if (mode === 'sample') { pole(k, 'pole', [[-.18, .04, .05], [.18, .045, .06]], .04); for (let i = 0; i < 5; i++) k.add('straw', straw(.42, .03), -.15 + i * .03, .03, -.12, { rz: -Math.PI / 2, ry: .1 * i - .2, c: k.tint(.1, .04) }); k.add('tie', tube([[-.02, .09, .06], [-.02, .0, .06]], .004, 5), 0, 0, 0, {}); return { r: .3, y: .06 }; }
    const W = 1.9, D = 1.5, H = 2.0, a = -W / 2 + .08, b = W / 2 - .08, z0 = -D / 2 + .08, z1 = D / 2 - .08;
    k.box('floor', W + .3, .06, D + .3, 0, .03, 0, { r: .04, wob: .01, wf: 4, len: .06 });
    const crook = (x, z, h) => pole(k, 'pole', [[x, .03, z], [x + k.between(-.03, .03), h * .5, z + k.between(-.03, .03)], [x + k.between(-.04, .04), h, z]], q => .06 * (1 - .25 * q)); for (const [x, z, hh] of [[a, z0, H + .15], [b, z0, H + .15], [a, z1, H - .1], [b, z1, H - .1]]) crook(x, z, hh);
    for (const [z, hh] of [[z0, H + .1], [z1, H - .15]]) pole(k, 'pole', [[a - .15, hh, z], [0, hh + .02, z + .01], [b + .15, hh, z]], .05);
    for (let x = a; x <= b + .01; x += .3) pole(k, 'pole', [[x, H + .17, z0 - .2], [x, H + .04, 0], [x + .01, H - .1, z1 + .2]], .03);
    for (const [x, z, hh] of [[a, z0, H + .1], [b, z0, H + .1], [a, z1, H - .15], [b, z1, H - .15]]) for (let i = 0; i < 4; i++) k.add('tie', tube([[x - .07, hh - .04 + i * .02, z - .07], [x + .07, hh + i * .02, z + .07]], .005, 5), 0, 0, 0, {});
    const tilt = Math.atan2(.25, D + .4); k.within({ y: H + .26, z: 0, rx: tilt }, () => { k.box('straw', W + .4, .16, D + .5, 0, 0, 0, { r: .06, wob: .03, wf: 3, len: .06 }); for (let x = -W / 2 - .15; x < W / 2 + .2; x += .045) for (const zz of [D / 2 + .22, -D / 2 - .22]) k.add('straw', straw(.30, .022), x, -.04, zz, { rx: zz > 0 ? 1.45 : -1.45, c: k.tint(.1, .04) }); });
    return { r: 1.35, y: 1.15, x: 0 };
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

  // A Catalan vault: thin tiles laid flat in two or three layers with fast-setting mortar between, springing from two walls
  // and tied across with an iron rod. The layers are stepped back and the underside is partly plastered
  vault(k, L, mode) {
    const tl = .28, tw = .14, tt = .015, tint = () => k.tint(.1, .04);
    if (mode === 'sample') { for (let i = 0; i < 3; i++) k.add('tile', rbox(tl, tt, tw, { r: .002, wob: .0008, wf: 13 }), -.02 + i * .01, tt / 2 + i * (tt + .006), .02 + i * .02, { ry: i % 2 ? .6 : -.1, c: tint() }); return { r: .3, y: .05 }; }
    const span = 1.5, rise = .30, y0 = 1.55, D = 1.6, z0 = -D / 2, Wt = .25, R = (span * span / 4 + rise * rise) / (2 * rise), ang = Math.asin(span / 2 / R);
    for (const s of [-1, 1]) k.box('white', Wt, y0, D, s * (span / 2 + Wt / 2), y0 / 2, 0, { r: .004, wob: .0015, wf: 3 });
    const arcAt = (t, off) => { const a = mix(-ang, ang, t), r = R + off; return [Math.sin(a) * r, y0 - (R - rise) + Math.cos(a) * r - R + R, a]; };
    for (let layer = 0; layer < 3; layer++) { const off = layer * (tt + .007), zEnd = D / 2 - layer * .35, along = layer % 2, n = Math.ceil(2 * ang * (R + off) / ((along ? tw : tl) + .006));
      if (layer) { const s = sheet((u, v) => { const [x, y] = arcAt(u, off - .0035); return [x, y, mix(z0, zEnd, v)]; }, 30, 2, (u, v) => [u * 2, v * D]); k.add('joint', s, 0, 0, 0, {}); }
      for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, [xa, ya] = arcAt(t0, off + tt / 2), [xb, yb] = arcAt(t1, off + tt / 2), a = Math.atan2(yb - ya, xb - xa), seg = Math.hypot(xb - xa, yb - ya) - .006, len = along ? tl : tw;
        for (let z = z0 + (i % 2) * len / 2 - len / 2; z < zEnd - .02; z += len + .006) { const za = Math.max(z, z0), zb = Math.min(z + len, zEnd); if (zb - za < .03) continue; k.add('tile', rbox(seg, tt, zb - za, { r: .0015, wob: .0006, wf: 13, len: .05, seed: (i + layer) % 9 }), (xa + xb) / 2, (ya + yb) / 2, (za + zb) / 2, { rz: a, c: tint() }); } } }
    k.add('white', sheet((u, v) => { const [x, y] = arcAt(u, -.012); return [x, y, mix(z0, z0 + .7, v)]; }, 30, 2, (u, v) => [u * 2, v * .7]), 0, 0, 0, {}); k.add('white', sheet((u, v) => { const [x, y] = arcAt(1 - u, -.0025); return [x, y, mix(z0, z0 + .7, v)]; }, 30, 2, (u, v) => [u * 2, v * .7]), 0, 0, 0, {});
    for (const z of [z0 + .3, D / 2 - .3]) { k.add('iron', tube([[-span / 2 - Wt, y0 - .06, z], [span / 2 + Wt, y0 - .06, z]], .009, 8), 0, 0, 0, {}); for (const s of [-1, 1]) k.box('iron', .012, .14, .14, s * (span / 2 + Wt + .006), y0 - .06, z, { r: .002 }); }
    return { r: 1.3, y: 1.35, x: 0, el: 4 };
  },

  // A wall of cross-laminated timber: boards glued in layers that cross, the cut edges showing end grain, then wood fibre insulation
  // and an outer skin of weathered boards, fixed to a concrete base with steel angles
  clt(k, L, mode) {
    const lt = .02, nL = 5, bw = .14, tint = () => k.tint(.08, .03);
    const panel = (W, H, z0) => { for (let i = 0; i < nL; i++) { const z = z0 - i * lt - lt / 2, vert = i % 2 === 0; if (vert) for (let x = 0; x < W - .001; x += bw) { const w = Math.min(bw, W - x) - .001; k.beam('unit', w, H, lt - .0005, -x - w / 2, H / 2, z, { grain: 'y', r: .0008, c: tint() }); } else for (let y = 0; y < H - .001; y += bw) { const h = Math.min(bw, H - y) - .001; k.beam('unit', W, h, lt - .0005, -W / 2, y + h / 2, z, { grain: 'x', r: .0008, c: tint() }); } } };
    if (mode === 'sample') { k.within({ x: .16, y: 0, z: .06 }, () => panel(.32, .3, 0)); k.box('fibre', .2, .25, .06, .12, .125, -.18, { r: .002, ry: .3 }); return { r: .3, y: .15 }; }
    const W = 1.9, H = 2.2, base = .2; k.box('concrete', W + .1, base, .45, -W / 2, base / 2, -.05, { r: .004, wob: .001, wf: 4 });
    k.within({ y: base }, () => { panel(W, H - base, 0); const fz = .0;
      k.box('fibre', W * .78, H - base - .05, .06, -W * .78 / 2 - W * .22, (H - base) / 2, fz + .03, { r: .002 }); for (let x = W * .22; x < W - .1; x += .6) k.box('fibre', .002, H - base - .05, .061, -x, (H - base) / 2, fz + .03, {});
      for (let x = W * .45; x < W; x += .6) k.beam('skin', .045, H - base, .028, -x, (H - base) / 2, .074, { grain: 'y' }); for (let x = W * .45 + .02, i = 0; x < W - .05; x += .118, i++) k.beam('skin', .11, H - base - .02 - (i % 3) * .002, .019, -x - .055, (H - base) / 2, .0975, { grain: 'y', c: k.tint(.12, .04) });
      for (let x = .25; x < W; x += .55) { k.box('steel', .1, .002, .09, -x, .001 + 0, -.05 - .045 + .05, {}); k.box('steel', .1, .09, .002, -x, .045, .001, {}); for (const dx of [-.03, .03]) k.add('steel', tube([[0, 0, 0], [0, 0, .006]], .005, 8), -x + dx, .05, .002, {}); } });
    return { r: 1.3, y: 1.1, x: -.85 };
  },

  // Fixed concrete fins standing out from a plastered wall to shade its windows from the low sun, with a shelf fin over them
  brise(k, L, mode) {
    const tint = () => k.tint(.04, .02);
    if (mode === 'sample') { k.box('unit', .08, .36, .26, -.12, .18, 0, { r: .004, wob: .001, wf: 9, ry: .3, c: tint() }); k.box('unit', .08, .36, .26, .08, .18, -.05, { r: .004, wob: .001, wf: 9, ry: .3, c: tint() }); return { r: .3, y: .17 }; }
    const W = 1.9, H = 2.4, wy0 = .75, wy1 = 2.0, wx0 = -W / 2 + .2, wx1 = W / 2 - .2, T = .25;
    k.box('wall', W, wy0, T, 0, wy0 / 2, -T / 2, { r: .004, wob: .0015, wf: 3 }); k.box('wall', W, H - wy1, T, 0, wy1 + (H - wy1) / 2, -T / 2, { r: .004, wob: .0015, wf: 3 }); for (const s of [-1, 1]) k.box('wall', .2, wy1 - wy0, T, s * (W / 2 - .1), (wy0 + wy1) / 2, -T / 2, { r: .004, wob: .0015, wf: 3 });
    for (let x = wx0; x <= wx1 + .01; x += (wx1 - wx0) / 3) k.box('frame', .05, wy1 - wy0, .07, x, (wy0 + wy1) / 2, -.12, { r: .002 }); for (const y of [wy0, wy1]) k.box('frame', wx1 - wx0, .05, .07, 0, y, -.12, { r: .002 }); k.box('glass', wx1 - wx0, wy1 - wy0, .01, 0, (wy0 + wy1) / 2, -.12, { r: .001, flat: 1 });
    const fd = .45, ft = .07; for (let x = -W / 2 + .1; x < W / 2; x += .3) k.box('unit', ft, H - .1, fd, x, (H - .1) / 2 + .05, fd / 2, { r: .004, wob: .001, wf: 9, ry: .35, c: tint() });
    k.box('unit', W + .1, .09, fd + .15, 0, wy1 + .2, (fd + .15) / 2, { r: .004, wob: .001, wf: 9 });
    return { r: 1.35, y: 1.25, x: 0 };
  },
};
