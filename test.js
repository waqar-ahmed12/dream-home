/* Checks the material data and the sun. Run: node test.js   (add "links" to open every source link too: node test.js links) */
const assert = require('assert'), fs = require('fs'), { PLACES, PARTS, CLIMATES, SOURCES, MATERIALS: M } = require('./materials.js'), read = f => fs.readFileSync(__dirname + '/' + f, 'utf8'), wrong = [], used = new Set();
const say = (m, text) => wrong.push(m.id + ': ' + text), cite = (m, s) => { for (const k of [].concat(s || [])) { const key = k.split(':')[0]; used.add(key); if (!SOURCES[key]) say(m, 'unknown source ' + k); } };
const fact = (m, name, f, at = 0) => {                              // [text, basis, source]
  if (!Array.isArray(f) || typeof f[at] !== 'string' || !['m', 'e', 'a'].includes(f[at + 1]) || f.length > at + 3) return say(m, name + ' is not [text, basis, source]');
  cite(m, f[at + 2]); if (f[at + 1] === 'a' && f[at + 2]) say(m, name + ' is assumed but names a source'); if (f[at + 1] === 'm' && !f[at + 2]) say(m, name + ' is measured but has no source');
  if (f[at + 1] === 'e' && !f[at + 2] && !/my .*calculation/i.test(f[at])) say(m, name + ' is estimated but has no source');
};

for (const m of M) {
  if (!PLACES[m.place]) say(m, 'place'); if (!['old', 'modern', 'both'].includes(m.age)) say(m, 'age'); for (const p of m.parts) if (!PARTS[p]) say(m, 'part ' + p); for (const c of m.suits) if (!CLIMATES[c]) say(m, 'climate ' + c);
  for (const l of m.local) { if (!l[0] && !l[1] || !l[2]) say(m, 'local name'); cite(m, l[3]); if (!l[3]) say(m, 'local name without a source'); }
  for (const n of ['where', 'when', 'today', 'looks', 'feel', 'ages']) fact(m, n, m[n]);
  for (const n of ['heat', 'cold', 'rain', 'damp', 'termites', 'fire', 'quake']) { if (![1, 2, 3].includes(m.does[n]?.[0])) say(m, n + ' has no score'); else fact(m, n, m.does[n], 1); }
  m.values.forEach(v => fact(m, v[0], v, 1)); for (const n of [/strength/i, /conductivity|U-value/i]) if (!m.values.some(v => n.test(v[0]))) say(m, 'no row for ' + n);
  if (!['low', 'medium', 'high'].includes(m.cost[0])) say(m, 'cost'); fact(m, 'cost', m.cost, 1); if (!['yes', 'order', 'substitute'].includes(m.get[0])) say(m, 'get'); fact(m, 'get', m.get, 1);
  for (const n of ['joins', 'avoid']) { if (!m[n].length) say(m, 'no ' + n); m[n].forEach(f => fact(m, n, f)); }
}
assert.deepStrictEqual(wrong, []); assert(new Set(M.map(m => m.id)).size === M.length, 'two entries share an id'); assert(M.length >= 60 && M.length <= 80, M.length + ' entries');
for (const p in PLACES) assert(M.filter(m => m.place === p).length >= 15, p + ' has too few'); for (const p in PARTS) assert(M.some(m => m.parts.includes(p)), 'nothing for ' + p);
assert.deepStrictEqual(Object.keys(SOURCES).filter(k => !used.has(k)), [], 'sources nobody uses');

// STAGE1.md: right counts, only materials that can be had in Rawalpindi, quotes and numbers that stand in the facts
const stage = read('STAGE1.md'), facts = read('materials.js'), has = (t, s) => assert(t.includes(s), 'STAGE1.md: ' + s);
has(stage, `${M.length} materials, ${Object.keys(SOURCES).length} sources`); for (const [p, name] of Object.entries({ rawalpindi: 'Rawalpindi and Potohar', multan: 'South Punjab', usa: 'the United States', europe: 'Europe' })) has(stage, `${M.filter(m => m.place === p).length} from ${name}`); has(stage, `all ${Object.keys(PARTS).length} parts`);
for (const [, id] of stage.matchAll(/`([\w-]+)`/g)) assert(M.find(m => m.id === id)?.get[0] === 'yes', `STAGE1.md: ${id} is not in the list or cannot be had in Rawalpindi`);
for (const [, q] of stage.matchAll(/“([^”]+)”/g)) has(facts, q); for (const [n] of stage.matchAll(/Rs \d[\d.,]*\d|\d[\d.,]* (?:°C|mm|kg)/g)) has(facts, n);

// TEST-GUIDE.html repeats the twelve questions, two counts, some prices and search words: they must stay the same
const guide = read('TEST-GUIDE.html'), plain = guide.replace(/<[^>]+>/g, ''), asks = [...stage.matchAll(/^\d+\. (\*\*.+)$/gm)].map(x => x[1].replace(/\*\*/g, '')), same = (ok, s) => assert(ok, 'TEST-GUIDE.html: ' + s);
same(asks.length === 12, 'not twelve questions'); for (const s of [...asks, `a list of ${M.length} materials`, `“${M.filter(m => m.place === 'multan').length} of ${M.length}”, then “${M.length} materials”`]) same(plain.includes(s), s);
for (const [n] of plain.matchAll(/Rs \d[\d,]*/g)) same(facts.includes(n), n); for (const [, w] of guide.matchAll(/class="find">([^<]+)/g)) same(M.some(m => m.name.toLowerCase().includes(w)), w);

// the room must open without internet: only its own scripts
for (const [, src] of read('index.html').matchAll(/<script src="([^"]+)"/g)) assert(fs.existsSync(`${__dirname}/${src}`), 'index.html: no file ' + src);

// everything the 3D room needs is there
const names = (file, start) => { const t = read(file), a = t.indexOf(start); return new Set([...t.slice(a, t.indexOf('\n};', a)).matchAll(/^  (\w+)(?:\(|:)/gm)].map(x => x[1])); };
const builds = names('shapes.js', 'const BUILD'), surfs = names('textures.js', 'const SURF'), pats = names('textures.js', 'const PATTERN'), todo = { builder: new Set(), surface: new Set(), pattern: new Set(), thumb: new Set() };
for (const m of M) { if (!builds.has(m.look.build)) todo.builder.add(m.look.build); for (const s of Object.values(m.look.surf)) { if (!surfs.has(s.s)) todo.surface.add(s.s); if (s.pat && !pats.has(s.pat)) todo.pattern.add(s.pat); } if (!fs.existsSync(`${__dirname}/thumbs/${m.id}.jpg`)) todo.thumb.add(m.id); }

// the sun over Rawalpindi: overhead height at noon on 21 June is 90 - 33.6 + 23.4, on 21 December 90 - 33.6 - 23.4
const sunAt = new Function(read('room.js').split('/* zen, hor')[0] + 'return sunAt;')(), top = (m, d) => Math.max(...Array.from({ length: 200 }, (_, i) => sunAt(m, d, 11 + i / 100).alt));
assert(Math.abs(top(6, 21) - 79.8) < .3 && Math.abs(top(12, 21) - 33) < .3, 'sun height'); assert(sunAt(6, 21, 8).az < 180 && sunAt(6, 21, 17).az > 180, 'sun direction');

console.log(`${M.length} materials, ${Object.keys(SOURCES).length} sources: data is fine`);
for (const [k, v] of Object.entries(todo)) if (v.size) console.log(`still to make, ${k}: ${[...v].join(', ')}`);
if (Object.values(todo).some(v => v.size)) process.exitCode = 1;

if (process.argv[2] === 'links') (async () => {
  const urls = [...new Set(Object.entries(SOURCES).map(([k, s]) => k === 'rekhta' ? s[1] + 'chhappar' : s[1]))]; let bad = 0;
  const one = async u => { try { const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(40000) }); r.body?.cancel(); return r.ok || r.status; } catch (e) { return e.cause?.code || e.name; } };
  const slow = []; for (let i = 0; i < urls.length; i += 8) slow.push(...(await Promise.all(urls.slice(i, i + 8).map(async u => await one(u) === true ? null : u))).filter(Boolean)); for (const u of slow) { const e = await one(u); if (e !== true) { bad++; console.log(e, u); } }   // a second, slower try for those that did not answer
  console.log(`${urls.length} links tried, ${bad} did not answer normally (403 means the site refuses scripts; open those by hand)`);
})();
