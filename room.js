/* The room: sun, sky, lamp, rain, camera, and up to four pieces side by side.
   It draws only when something changes, so a still picture costs no battery. */
const PLACE = { lat: 33.6, lon: 73.05, zone: 5 };                  // Rawalpindi

// Where the sun is: height and compass direction in degrees (0 north, 90 east). hour is clock time in Pakistan
function sunAt(month, day, hour) {
  const rad = Math.PI / 180, N = Math.floor(275 * month / 9) - (month > 2 ? 2 : 0) + day - 30, g = 2 * Math.PI / 365 * (N - 1 + (hour - 12) / 24);
  const eot = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g)), dec = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
  const H = ((hour * 60 + eot + 4 * PLACE.lon - 60 * PLACE.zone) / 4 - 180) * rad, f = PLACE.lat * rad, s = Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H), alt = Math.asin(s);
  const az = Math.atan2(-Math.sin(H) * Math.cos(dec), Math.sin(dec) * Math.cos(f) - Math.cos(dec) * Math.sin(f) * Math.cos(H)); return { alt: alt / rad, az: (az / rad + 360) % 360 };
}

/* zen, hor: sky colour overhead and at the horizon; sun: strength and colour; amb: strength of sky light; exp: camera exposure */
const LIGHT = {
  morning: { name: 'Morning', note: '15 November, 9:00', at: [11, 15, 9], sun: 5.2, col: '#ffe0b8', zen: '#3f74b4', hor: '#d9dcd6', gnd: '#8f8268', haze: .55, amb: 1, exp: 1.02 },
  noon: { name: 'Harsh noon', note: '21 June, 12:10', at: [6, 21, 12.17], sun: 9.5, col: '#fff4e2', zen: '#4b86c4', hor: '#dfe1da', gnd: '#b09f80', haze: .75, amb: 1.15, exp: .66 },
  sunset: { name: 'Sunset', note: '21 December, 16:35', at: [12, 21, 16.58], sun: 3.9, col: '#ffb277', zen: '#5c78a6', hor: '#f3bf8d', gnd: '#6f5b47', haze: .8, amb: .7, exp: 1.6 },
  rain: { name: 'Rain', note: 'Monsoon, late July', at: [7, 28, 15], sun: 0, col: '#ffffff', zen: '#8d979f', hor: '#b9bfc2', gnd: '#5f584c', haze: 1, cloud: 1, wet: 1, amb: .95, exp: 1.75 },
  lamp: { name: 'Lamp light', note: 'Night, one warm bulb', at: [1, 10, 21], sun: 0, col: '#ffffff', zen: '#0b1122', hor: '#2a3246', gnd: '#15141a', haze: .7, amb: .8, lamp: 1, exp: 1.25 },
};
const SKY = `
  uniform vec3 uZen,uHor,uGnd,uSunC,uSun,uGC; uniform float uHaze,uCloud,uDisc,uAmb; varying vec3 vD;
  float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float n1(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y); }
  float fb(vec2 p){ return n1(p)*.5+n1(p*2.1+7.)*.27+n1(p*4.3+3.)*.14+n1(p*8.7)*.07; }
  vec3 sky(vec3 d){ float y=max(d.y,0.), mu=max(dot(d,uSun),0.), s=length(uSunC);
    vec3 c=mix(uHor,uZen,pow(1.-exp(-y*3.4),.85)); c+=uSunC*(.030*pow(mu,3.)+.09*uHaze*pow(mu,18.)+.22*pow(mu,180.))*(1.-uCloud); c*=1.+.25*(1.-y)*(1.-uCloud);
    if(uCloud>0.){ vec2 q=d.xz/(d.y+.18); float f=fb(q*1.1+3.); c=mix(c,c*(.62+.75*f),uCloud); } else { vec2 q=d.xz/(d.y+.10)*vec2(.55,1.1); float f=smoothstep(.56,.86,fb(q+5.))*smoothstep(.03,.22,d.y); c=mix(c,mix(uHor*1.25,uSunC*.16+uHor,.5),f*.42*min(1.,length(uHor)*1.2)); }
    float a=atan(d.x,-d.z); vec3 land=mix(uGnd*(.35+.10*s)*vec3(.80,.95,.80),uZen*.9,.5); for(int i=0;i<3;i++){ float k=float(i), H=(.105-.030*k)*(.55+.9*fb(vec2(a*(2.2+k*1.7)+k*9.,k*3.)))*(1.-.45*abs(sin(a*.5+.3))); float e=smoothstep(H+.0022,H-.0022,d.y); c=mix(c,mix(land,uHor,.72-.24*k),e); }
    float tr=.006+.055*pow(fb(vec2(a*15.,2.)),2.)+.012*fb(vec2(a*60.,5.))*step(.45,n1(vec2(a*7.,8.))); c=mix(c,mix(uGnd*(.10+.045*s)*vec3(.55,.80,.42),uHor,.16),smoothstep(tr+.006,tr-.006,d.y)); float g=smoothstep(.0025,-.0045,d.y); vec3 G=uGC*(.96+.08*n1(d.xz/max(-d.y,.01)*2.)); c=mix(c,G,g);
    c+=uSunC*uDisc*8.*smoothstep(.99985,.99994,dot(d,uSun)); return c*uAmb; }`;

// a little more contrast and colour than the neutral film curve gives
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('color = AgXOutsetMatrix * color;', 'color = pow( max( color, 0. ), vec3( 1.16 ) ); { float l = dot( color, vec3( .2126, .7152, .0722 ) ); color = l + 1.22 * ( color - l ); } color = AgXOutsetMatrix * color;');

function Room(canvas, look) {                                      // look(id) -> { look, name } from the data file
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.AgXToneMapping; renderer.autoClear = false;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .02, 400), baker = Baker(renderer), pm = new THREE.PMREMGenerator(renderer), envs = {}, pieces = new Map(), sm = matchMedia('(prefers-reduced-motion: reduce)');
  const self = { renderer, scene, cam, baker, pieces, items: [], light: 'morning', low: false, view: { az: 26, el: 9, zoom: 1, px: 0, py: 0 }, busy: 0 };

  scene.fog = new THREE.Fog(0, 8, 27);                             // only the distances are used; the colour is uFar in textures.js

  /* sky, sun, lamp */
  const skyU = { uZen: { value: new THREE.Vector3() }, uHor: { value: new THREE.Vector3() }, uGnd: { value: new THREE.Vector3() }, uGC: { value: new THREE.Vector3() }, uSunC: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3() }, uHaze: { value: 0 }, uCloud: { value: 0 }, uDisc: { value: 1 }, uAmb: { value: 1 } };
  const skyMat = tone => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: skyU, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }', fragmentShader: `${SKY}\nvoid main(){ gl_FragColor=vec4(sky(normalize(vD)),1.);\n${tone ? '#include <tonemapping_fragment>\n#include <colorspace_fragment>' : ''}\n}` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), skyMat(true)); dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
  const envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 48), skyMat(false)));
  const sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.shadow.bias = -.00005; sun.shadow.normalBias = .001; sun.shadow.radius = 1.6; scene.add(sun, sun.target);
  const bulb = new THREE.SpotLight('#ffcb96', 0, 14, 1.15, .75, 1.6); bulb.castShadow = true; bulb.shadow.bias = -.0001; bulb.shadow.normalBias = .0006; bulb.shadow.radius = 3; bulb.shadow.camera.near = .1; scene.add(bulb, bulb.target);
  const fill = new THREE.PointLight('#ffcb96', 0, 10, 1.8); scene.add(fill);
  const floor = new THREE.HemisphereLight(0, 0, 0); scene.add(floor);   // a ceiling is lit by a pale floor, not by the brown earth outside
  const lampM = new THREE.Group(); { const metal = new THREE.MeshStandardMaterial({ color: '#23313a', roughness: .35, metalness: .3, side: THREE.DoubleSide }), glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 5.2, 2.2) }), shade = new THREE.Mesh(new THREE.LatheGeometry([[.018, .10], [.03, .085], [.045, .06], [.10, .03], [.145, 0], [.147, -.004]].map(q => new THREE.Vector2(...q)), 40), metal), b = new THREE.Mesh(new THREE.SphereGeometry(.028, 20, 14), glow), c = new THREE.Mesh(new THREE.CylinderGeometry(.0028, .0028, 6, 6), metal); c.position.y = 3.09; lampM.add(shade, b, c); lampM.traverse(o => o.castShadow = false); } scene.add(lampM);

  /* rain */
  const rain = (() => { const n = 1500, p = new Float32Array(n * 12), a = new Float32Array(n * 16), ix = [], r = rng(4); for (let i = 0; i < n; i++) { const q = [r(), r(), r(), r()]; for (let j = 0; j < 4; j++) { p.set([(j & 1) - .5, j >> 1, 0], (i * 4 + j) * 3); a.set(q, (i * 4 + j) * 4); } ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(a, 4)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: WEATHER.uTime, uC: { value: new THREE.Vector3() }, uS: { value: 1 } }, vertexShader: `attribute vec4 aR; uniform float uTime,uS; uniform vec3 uC; varying float vA; void main(){ float sp=5.5+2.*aR.w, H=3.2; float y=mod(aR.y*H-uTime*sp,H); vec3 c=uC+vec3((aR.x-.5)*4.6,y-1.1,(aR.z-.5)*4.6)*uS; vec3 r=normalize(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])); vec3 q=c+r*position.x*.0016*uS+vec3(.012,.17+.10*aR.w,0.)*position.y*uS; vec4 v=viewMatrix*vec4(q,1.); vA=smoothstep(.25,.9,-v.z/uS)*(.10+.16*aR.w)*(1.-.4*position.y); gl_Position=projectionMatrix*v; }`, fragmentShader: 'varying float vA; void main(){ gl_FragColor=vec4(.86,.90,.93,vA); }' })); m.frustumCulled = false; m.renderOrder = 5; m.visible = false; scene.add(m); return m; })();

  const V = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  self.setLight = name => {
    const L = LIGHT[self.light = name], s = sunAt(...L.at), a = s.az * Math.PI / 180, e = Math.max(s.alt, 2) * Math.PI / 180, sc = V(L.col).map(v => v * L.sun);
    skyU.uZen.value.set(...V(L.zen)); skyU.uHor.value.set(...V(L.hor)); skyU.uGnd.value.set(...V(L.gnd)); skyU.uSunC.value.set(...sc); skyU.uSun.value.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); { const h = V(L.hor), z = V(L.zen), q = Math.max(0, Math.sin(e)) / Math.PI / L.amb, w = L.wet ? .62 : .95; skyU.uGC.value.set(...V('#a18f73').map((v, i) => w * v * (sc[i] * q + h[i] * .62 + z[i] * .5))); } { const g = skyU.uGC.value, e = V('#a18f73'); floor.groundColor.setRGB(...V('#e9e5dc').map((v, i) => g.getComponent(i) * (v / e[i] - 1))); } skyU.uHaze.value = L.haze; skyU.uCloud.value = L.cloud || 0; skyU.uAmb.value = L.amb;
    if (!envs[name]) { skyU.uDisc.value = 0; envs[name] = pm.fromScene(envScene, 0, .1, 100).texture; skyU.uDisc.value = 1; }
    WEATHER.uFar.value.copy(skyU.uGC.value).multiplyScalar(L.amb); scene.environment = envs[name]; sun.color.set(L.col); sun.intensity = L.sun; sun.visible = L.sun > 0; const on = !!L.lamp, idle = (on ? sun : bulb).shadow; idle.map?.dispose(); idle.map = null; bulb.visible = fill.visible = lampM.visible = on; WEATHER.uWet.value = L.wet || 0; rain.visible = !!L.wet; self.sun = s; self.touch();
  };

  /* pieces: built once, kept while there is room. The ones about to be shown are never thrown away */
  let want = []; self.piece = (id, mode) => {
    const key = id + '/' + mode; let P = pieces.get(key); if (P) { pieces.delete(key); pieces.set(key, P); return P; }
    const t0 = performance.now(), D = look(id), L = D.look, k = Kit(7 + [...id].reduce((s, c) => s * 31 + c.charCodeAt(0) | 0, 0)), px = self.low ? 512 : 1024, main = Object.keys(L.surf || {})[0], info = BUILD[L.build](k, L, mode) || {}, group = new THREE.Group(), used = []; let front = 0; for (const g of Object.values(k.slots)) for (let i = 2; i < g.p.length; i += 3) if (g.p[i] > front) front = g.p[i]; stage(k, mode, info);
    for (const [slot, g] of Object.entries(k.slots)) {
      const spec = surfOf(L, slot); if (!spec) throw Error(id + ': no surface for ' + slot);
      const S = baker.get(spec, slot === 'ground' ? 1024 : px * (spec.px || (slot === main ? 2 : 1))), geo = new THREE.BufferGeometry(), n = g.p.length / 3; used.push(S);
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(g.p), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(g.n), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.u), 2)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.c), 3)); geo.setAttribute('aVis', new THREE.BufferAttribute(new Uint8Array(n * 2).fill(255), 2, true)); geo.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(g.i), 1) : new THREE.BufferAttribute(new Uint16Array(g.i), 1));
      const m = new THREE.Mesh(geo, S.material); m.name = slot; m.castShadow = slot !== 'ground' && !S.material.transparent; m.receiveShadow = true; group.add(m);
    }
    (k.extra || []).forEach(o => { o.traverse?.(q => { q.userData.extra = true; }); group.add(o); });
    P = { key, id, mode, group, info: { r: 1, y: .5, x: 0, z: 0, front, ...info }, used, tris: group.children.reduce((s, m) => s + (m.geometry?.index?.count || 0) / 3, 0) }; shadeOf(group, self.low ? 40 : 128);
    P.ms = Math.round(performance.now() - t0); pieces.set(key, P); const max = self.low ? 5 : 9; for (const [q, old] of pieces) { if (pieces.size <= max) break; if (want.includes(q) || q === key) continue; drop(old); }
    return P;
  };
  const drop = P => { pieces.delete(P.key); scene.remove(P.group); P.group.traverse(o => o.geometry?.dispose()); P.used.forEach(s => s.free()); };
  self.clear = () => { self.items = []; [...pieces.values()].forEach(drop); };

  // the plinth, the ground and the measuring stick that every piece stands on
  function stage(k, mode, info) {
    const y = mode === 'sample' ? -.86 : -.14 - (info.sunk || 0), disc = { p: [], n: [], u: [], i: [] }, nr = DETAIL > .7 ? 46 : 26, na = DETAIL > .7 ? 72 : 40; for (let r = 0; r <= nr; r++) for (let a = 0; a <= na; a++) { const R = .02 + 1.9 * (r / nr) + 58 * (r / nr) ** 7, A = a / na * Math.PI * 2; disc.p.push(Math.cos(A) * R, 0, Math.sin(A) * R); disc.n.push(0, 1, 0); disc.u.push(Math.cos(A) * R, Math.sin(A) * R); }
    for (let r = 0; r < nr; r++) for (let a = 0; a < na; a++) { const q = r * (na + 1) + a; disc.i.push(q, q + 1, q + na + 1, q + 1, q + na + 2, q + na + 1); }
    const cx = info.x || 0; k.add('ground', disc, cx, y, info.z || 0, { flat: 1 }); const ruler = [];
    if (mode === 'sample') { k.box('plinth', 1.15, .07, .86, 0, -.0352, 0, { r: .006, wob: .0008, wf: 6, len: .045 }); k.box('plinth', .86, .80, .62, 0, -.47, 0, { r: .006, wob: .001, wf: 4, len: .09 }); ruler.push(rulerMesh(-.02, .0022, .335)); }
    else { const w = info.w || 3.0, d = info.d || 2.7; if (!info.bare) k.box('plinth', w, .14, d, cx, y + .069, info.z || 0, { r: .01, wob: .001, wf: 3, len: .06 }); const [X, Z] = info.pole || [cx - w / 2 + .10, -.34]; for (let i = 0; i < 10; i++) k.add(i % 2 ? 'poleW' : 'poleR', tube([[0, i * .2, 0], [0, i * .2 + .2, 0]], .0135, 14, i === 9), X, .001, Z, {}); }
    k.extra = [...(k.extra || []), ...ruler];
  }
  let rulerTex; const rulerMesh = (x, y, z) => { rulerTex ??= (() => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1240; c.height = 148; g.fillStyle = '#f2f0e8'; g.fillRect(0, 0, 1240, 148); g.fillStyle = '#1c1b19'; g.font = '600 30px sans-serif'; g.textAlign = 'center'; for (let i = 0; i <= 300; i++) { const X = 20 + i * 4; g.fillRect(X - .9, 0, 1.8, i % 10 ? i % 5 ? 14 : 22 : 32); if (i % 10 === 0 && i) g.fillText(i / 10, X, 60); } for (let i = 0; i <= 94; i++) { const X = 20 + i * 3.175 * 4; g.fillRect(X - .9, 148 - (i % 8 ? 14 : 30), 1.8, 30); if (i % 8 === 0 && i) g.fillText(i / 8, X, 112); } g.font = '24px sans-serif'; g.textAlign = 'left'; g.fillText('cm', 26, 60); g.fillText('inch', 26, 110); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })(); const m = new THREE.Mesh(new THREE.BoxGeometry(.31, .0022, .037), [0, 0, 1, 0, 0, 0].map(v => new THREE.MeshStandardMaterial(v ? { map: rulerTex, roughness: .45 } : { color: '#d9d6cb', roughness: .5 }))); m.position.set(x, y / 2, z); m.castShadow = m.receiveShadow = true; return m; };

  /* Baked shade: how much sky each point can see, and how much rain reaches it. The piece is looked at from many
     directions; the graphics card counts from how many of them each point is visible. */
  const canFloat = !!(renderer.extensions.get('EXT_color_buffer_float') || renderer.extensions.get('EXT_color_buffer_half_float')), dMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), fs = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), fsS = new THREE.Scene(), oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); fs.frustumCulled = false; fsS.add(fs);
  const count = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true, uniforms: { tP: { value: null }, tQ: { value: null }, tD: { value: null }, uM: { value: new THREE.Matrix4() }, uDir: { value: new THREE.Vector3() }, uRain: { value: 0 }, uEps: { value: 0 } }, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `#include <packing>
    uniform sampler2D tP,tQ,tD; uniform mat4 uM; uniform vec3 uDir; uniform float uRain,uEps; void main(){ ivec2 t=ivec2(gl_FragCoord.xy); vec4 P=texelFetch(tP,t,0); vec3 n=texelFetch(tQ,t,0).xyz; float c=dot(n,uDir); if(c<=.02) discard; vec3 s=(uM*vec4(P.xyz+n*.004,1.)).xyz*.5+.5; float v=1.; if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.) v=step(s.z-uEps,unpackRGBAToDepth(texture2D(tD,s.xy))); gl_FragColor=vec4(c*v,c,uRain*c*v,uRain*c); }` });
  const settle = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tC: { value: null } }, vertexShader: count.vertexShader, fragmentShader: 'uniform sampler2D tC; void main(){ vec4 c=texelFetch(tC,ivec2(gl_FragCoord.xy),0); gl_FragColor=vec4(c.x/max(c.y,1e-4),c.w>0.?c.z/c.w:0.,0.,1.); }' });
  function shadeOf(group, dirs) {
    if (!canFloat) return; const ms = group.children.filter(m => m.geometry?.attributes.aVis), n = ms.reduce((s, m) => s + m.geometry.attributes.position.count, 0), W = 1024, Hh = Math.ceil(n / W), P = new Float32Array(W * Hh * 4), Q = new Float32Array(W * Hh * 4), box = new THREE.Box3(), v = new THREE.Vector3(); let o = 0;
    for (const m of ms) { const p = m.geometry.attributes.position.array, q = m.geometry.attributes.normal.array; for (let i = 0; i < p.length; i += 3, o += 4) { P[o] = p[i]; P[o + 1] = p[i + 1]; P[o + 2] = p[i + 2]; Q[o] = q[i]; Q[o + 1] = q[i + 1]; Q[o + 2] = q[i + 2]; } if (m.name !== 'ground') { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); } }
    const tex = a => { const t = new THREE.DataTexture(a, W, Hh, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; }, tp = tex(P), tq = tex(Q), s = box.getBoundingSphere(new THREE.Sphere()), size = self.low ? 384 : 768, depth = new THREE.WebGLRenderTarget(size, size, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter }), acc = new THREE.WebGLRenderTarget(W, Hh, { type: THREE.HalfFloatType, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, depthBuffer: false }), out = new THREE.WebGLRenderTarget(W, Hh, { depthBuffer: false, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter });
    const S = new THREE.Scene(), C = new THREE.OrthographicCamera(-s.radius, s.radius, s.radius, -s.radius, 0, 4 * s.radius), was = renderer.getClearColor(new THREE.Color()), wa = renderer.getClearAlpha(), sh = renderer.shadowMap.enabled; S.overrideMaterial = dMat; S.add(group); renderer.shadowMap.enabled = false; const hide = group.children.filter(m => m.name === 'ground' || m.material?.transparent); hide.forEach(m => { m.visible = false; }); group.updateMatrixWorld(true);
    renderer.setRenderTarget(acc); renderer.setClearColor(0, 0); renderer.clear(); const u = count.uniforms; u.tP.value = tp; u.tQ.value = tq; u.tD.value = depth.texture; u.uEps.value = .003 / (4 * s.radius);
    for (let i = 0; i < dirs; i++) { const y = 1 - 2 * (i + .5) / dirs, a = i * 2.399963, r = Math.sqrt(1 - y * y); v.set(Math.cos(a) * r, y, Math.sin(a) * r); C.position.copy(s.center).addScaledVector(v, 2 * s.radius); C.up.set(Math.abs(y) > .9 ? 1 : 0, Math.abs(y) > .9 ? 0 : 1, 0); C.lookAt(s.center); C.updateMatrixWorld(); renderer.setRenderTarget(depth); renderer.setClearColor(0xffffff, 1); renderer.clear(); renderer.render(S, C); u.uM.value.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse); u.uDir.value.copy(v); u.uRain.value = y > .80 ? 1 : 0; fs.material = count; renderer.setRenderTarget(acc); renderer.render(fsS, oc); }
    settle.uniforms.tC.value = acc.texture; fs.material = settle; renderer.setRenderTarget(out); renderer.render(fsS, oc); const px = new Uint8Array(W * Hh * 4); renderer.readRenderTargetPixels(out, 0, 0, W, Hh, px); renderer.setRenderTarget(null); renderer.setClearColor(was, wa); renderer.shadowMap.enabled = sh; hide.forEach(m => { m.visible = true; }); S.remove(group); [tp, tq, depth, acc, out].forEach(t => t.dispose());
    o = 0; for (const m of ms) { const a = m.geometry.attributes.aVis, A = a.array; for (let i = 0; i < a.count; i++, o += 4) { A[i * 2] = px[o]; A[i * 2 + 1] = px[o + 1]; } a.needsUpdate = true; }
  }

  /* camera: one view shared by all pieces */
  self.show = list => {                                            // [{id, mode}]
    for (const i of self.items) if (i.group) i.group.visible = false;
    want = list.map(i => i.id + '/' + i.mode); self.items = list.map(({ id, mode }) => self.piece(id, mode)); self.items.forEach(P => { scene.add(P.group); P.group.visible = false; }); self.touch();
  };
  const aim = new THREE.Vector3();
  function look1(P, asp) {
    const v = self.view, i = P.info, r = Math.max(...self.items.map(q => q.info.r)), a = v.az * Math.PI / 180, e = v.el * Math.PI / 180, need = r / Math.sin(16 * Math.PI / 180) / Math.min(1, asp * 1.02) * 1.0, d = need / v.zoom; cam.fov = 32; cam.aspect = asp; aim.set((i.x || 0), i.y, i.z || 0);
    const right = [Math.cos(a), 0, -Math.sin(a)]; aim.x += right[0] * v.px * r + 0; aim.z += right[2] * v.px * r; aim.y += v.py * r; const low = P.mode === 'sample' ? -.8 : -.05; cam.position.set(aim.x + Math.sin(a) * Math.cos(e) * d, Math.max(low, aim.y + Math.sin(e) * d), aim.z + Math.cos(a) * Math.cos(e) * d); cam.near = d * .03; cam.far = 300; cam.lookAt(aim); cam.updateProjectionMatrix();
    const L = LIGHT[self.light], dir = skyU.uSun.value, R = i.r * 1.55; sun.position.copy(aim).addScaledVector(dir, 12); sun.target.position.copy(aim); const c = sun.shadow.camera; c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 26; c.updateProjectionMatrix(); const ms = self.low ? 1024 : 4096; if (sun.shadow.mapSize.x !== ms) { sun.shadow.mapSize.set(ms, ms); bulb.shadow.mapSize.set(ms, ms); sun.shadow.map?.dispose(); bulb.shadow.map?.dispose(); sun.shadow.map = bulb.shadow.map = null; }
    floor.intensity = i.el < 0 && !L.lamp ? 3 * L.amb : 0;
    // the lamp hangs in front of the piece, or its light would only graze the front
    if (L.lamp) { const s = P.mode === 'sample', at = i.lamp || (s ? [-.24, .62, .30] : i.up ? [i.x - .45, 2.35, i.front + .35] : [i.x - .10, 1.95, Math.max(.85, i.front + .35)]); bulb.position.set(...at); bulb.position.y -= .01; lampM.position.set(...at); lampM.scale.setScalar(s ? .62 : 1); bulb.target.position.set((i.x || 0) * .9, at[1] - 1, at[2] - (s ? .25 : .55)); bulb.intensity = s ? 5.2 : 26; fill.position.set(at[0], at[1] - .05, at[2]); fill.intensity = s ? .5 : 2.6; }
    rain.material.uniforms.uC.value.set(aim.x, P.mode === 'sample' ? .15 : 1.0, aim.z + .4); rain.material.uniforms.uS.value = P.mode === 'sample' ? .42 : 1;
  }
  self.draw = () => {
    const n = self.items.length, w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; const pr = Math.min(self.low ? 1.25 : 2, devicePixelRatio || 1); if (renderer.getPixelRatio() !== pr || canvas.width !== Math.floor(w * pr) || canvas.height !== Math.floor(h * pr)) { renderer.setPixelRatio(pr); renderer.setSize(w, h, false); }
    renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h); renderer.setClearColor(0xdfe3e2, 1); renderer.clear(); self.boxes = []; if (!n) return; const [cols, rows] = grid(n, w / h); renderer.setScissorTest(true);
    self.items.forEach((P, i) => { const cw = Math.floor(w / cols), ch = Math.floor(h / rows), x = i % cols * cw, y = Math.floor(i / cols) * ch, W = i % cols === cols - 1 ? w - x : cw - 2, Hh = ch - (rows > 1 && y === 0 ? 2 : 0); renderer.setViewport(x, h - y - Hh, W, Hh); renderer.setScissor(x, h - y - Hh, W, Hh); self.boxes.push([x, y, W, Hh]); self.items.forEach(q => { q.group.visible = q === P; }); look1(P, W / Hh); renderer.toneMappingExposure = LIGHT[self.light].exp * (P.info.exp || 1); renderer.render(scene, cam); });   // exp: a camera that looks up under a ceiling opens wider
    renderer.setScissorTest(false); self.stats = { calls: renderer.info.render.calls, tris: self.items.reduce((s, P) => s + P.tris, 0) };
  };
  const grid = (n, a) => n === 1 ? [1, 1] : n === 2 ? (a > .8 ? [2, 1] : [1, 2]) : a > 2.2 ? [n, 1] : [2, 2];

  /* draw when needed */
  let asked = false, t0 = 0; const tick = t => { asked = false; if (document.hidden) return; const dt = Math.min(.05, (t - t0) / 1000 || 0); t0 = t; let more = false; if (LIGHT[self.light].wet && !sm.matches) { WEATHER.uTime.value += dt; more = true; }
      const v = self.view, G = self.goal; if (G) { const f = 1 - Math.exp(-dt * 9); let far = 0; for (const q in G) { const d = G[q] - v[q]; v[q] += d * f; far = Math.max(far, Math.abs(d) / (q === 'az' || q === 'el' ? 60 : 1)); } if (far < .002) { Object.assign(v, G); self.goal = null; } else more = true; }
      self.draw(); self.onDraw?.(); if (more) self.touch(); };
  self.touch = () => { if (!asked) { asked = true; requestAnimationFrame(tick); } };
  self.turn = (az, el) => { const v = self.view, g = self.goal ??= { ...v }; g.az += az; g.el = clamp(g.el + el, -38, 86); self.touch(); };
  self.move = (x, y) => { const g = self.goal ??= { ...self.view }; g.px = clamp(g.px + x, -1.2, 1.2); g.py = clamp(g.py + y, -1, 1); self.touch(); };
  self.zoom = f => { const g = self.goal ??= { ...self.view }; g.zoom = clamp(g.zoom * f, .55, 9); self.touch(); };
  self.home = (now) => { const P = self.items[0], i = P?.info || {}, g = { az: i.az ?? 26, el: i.el ?? (P?.mode === 'sample' ? 24 : i.up ? 14 : 9), zoom: 1, px: 0, py: 0 }; if (now) { Object.assign(self.view, g); self.goal = null; } else { g.az += Math.round((self.view.az - g.az) / 360) * 360; self.goal = g; } self.touch(); };
  self.quality = low => { self.low = low; DETAIL = low ? .45 : 1; const keep = self.items.map(({ id, mode }) => ({ id, mode })); self.clear(); boxes.clear(); if (keep.length) self.show(keep); };

  /* fingers, mouse, keyboard */
  const pts = new Map(); let span = 0; canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); span = 0; });
  canvas.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (pts.size === 1) { if (e.shiftKey || e.buttons & 6) self.move(-dx / 260 / self.view.zoom, dy / 260 / self.view.zoom); else self.turn(-dx * .32, dy * .26); } else { const [a, b] = [...pts.values()], s = Math.hypot(a[0] - b[0], a[1] - b[1]); if (span) self.zoom(s / span); span = s; self.move(-dx / 620 / self.view.zoom, dy / 620 / self.view.zoom); } });
  const up = e => { pts.delete(e.pointerId); span = 0; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('contextmenu', e => e.preventDefault()); canvas.addEventListener('wheel', e => { e.preventDefault(); self.zoom(Math.exp(-e.deltaY * .0013)); }, { passive: false }); canvas.addEventListener('dblclick', () => self.home());
  canvas.addEventListener('keydown', e => { const k = { ArrowLeft: () => self.turn(-12, 0), ArrowRight: () => self.turn(12, 0), ArrowUp: () => self.turn(0, 8), ArrowDown: () => self.turn(0, -8), '+': () => self.zoom(1.2), '=': () => self.zoom(1.2), '-': () => self.zoom(1 / 1.2), 0: () => self.home() }[e.key]; if (k) { k(); e.preventDefault(); } });
  new ResizeObserver(() => self.touch()).observe(canvas); document.addEventListener('visibilitychange', () => self.touch());
  return self;
}
