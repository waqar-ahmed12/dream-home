/* The page round the room: library, filters, facts, comparing, and the "my house" list. */
const $ = id => document.getElementById(id), byId = Object.fromEntries(MATERIALS.map(m => [m.id, m]));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BASIS = { m: 'Measured', e: 'Estimated', a: 'Assumed' }, SCORE = [, 'Poor', 'Fair', 'Good'];
const DOES = { heat: 'Heat', cold: 'Cold', rain: 'Rain', damp: 'Damp', termites: 'Termites', fire: 'Fire', quake: 'Earthquake' }, AGES = { old: 'Traditional', modern: 'Modern', both: 'Old and still made' }, GET = { yes: 'Yes', order: 'By order', substitute: 'Use a substitute' };
const cap = s => s[0].toUpperCase() + s.slice(1);

const store = { get: () => { try { return JSON.parse(localStorage.getItem('dream-house')) || {}; } catch { return {}; } }, set: v => { try { localStorage.setItem('dream-house', JSON.stringify(v)); } catch { /* private window: the list lives until the page closes */ } } };
const saved = store.get(), S = { id: null, mode: 'house', light: 'morning', tab: 'facts', compare: [], house: (saved.house || []).filter(i => byId[i]), low: saved.low ?? (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 700) };
const save = () => store.set({ house: S.house, low: S.low });

/* ---- the room ---- */
let room = null;
try { room = Room($('view'), id => byId[id]); } catch (e) { console.error(e); $('busy').textContent = 'This browser could not start 3D. The facts still work.'; $('busy').hidden = false; }
const LIGHTS = { morning: 'linear-gradient(#6f9fd0 45%, #f4d9b0)', noon: 'linear-gradient(#4b86c4, #fff7df)', sunset: 'linear-gradient(#6d7fae 25%, #f29a58)', rain: 'linear-gradient(#8d979f, #59646b)', lamp: 'radial-gradient(circle at 50% 35%, #ffd79a 18%, #0f1830 62%)' };
$('lights').innerHTML = Object.entries(LIGHTS).map(([k, g]) => `<button type="button" class="chip" data-light="${k}" title="${esc(LIGHT[k].note)}"><i style="background:${g}"></i>${LIGHT[k].name}</button>`).join('');
$('tools').innerHTML = '<button type="button" class="chip" data-do="mode"></button><button type="button" class="chip" data-do="under">Look from below</button><button type="button" class="chip" data-do="low">Low detail</button>';

let first = true, turn = 0;
function draw(fresh) {                                            // put the right pieces on the stage
  const many = S.tab === 'compare' && S.compare.length > 1, ids = many ? S.compare : [S.id], now = ++turn;
  document.querySelectorAll('[data-light]').forEach(b => b.setAttribute('aria-pressed', b.dataset.light === S.light));
  const [mode, under, low] = $('tools').children; mode.textContent = S.mode === 'house' ? 'See one sample' : 'See it in a house'; low.setAttribute('aria-pressed', S.low); under.hidden = S.mode !== 'house' || !ids.some(i => byId[i].parts.some(p => p === 'roof' || p === 'ceiling' || p === 'shade'));
  $('app').classList.toggle('wide', many); $('stage').classList.toggle('many', many);
  if (!room) return;
  const list = ids.map(id => ({ id, mode: S.mode })), ready = list.every(i => room.pieces.has(i.id + '/' + i.mode)); $('busy').hidden = ready; $('busy').textContent = many ? 'Building the samples' : 'Building the sample';
  // two frames of patience, so that the word "Building" is on screen before the work starts
  const go = () => { if (now !== turn) return; room.setLight(S.light); try { room.show(list); } catch (e) { console.error(e); room.items = []; room.touch(); $('busy').textContent = 'The 3D picture of this one is not ready yet. The facts are.'; $('busy').hidden = false; return; } if (fresh) room.home(true); $('busy').hidden = true; };
  ready ? go() : requestAnimationFrame(() => setTimeout(go, 30));
}
if (room) {
  if (S.low) room.quality(true);
  room.onDraw = () => {                                            // a name on every picture
    $('tools').children[1].textContent = (room.goal || room.view).el < 0 ? 'Look from above' : 'Look from below';
    const key = room.items.map(p => p.id).join() + room.boxes.join(); if (key === $('labels').dataset.key) return; $('labels').dataset.key = key;
    $('labels').innerHTML = room.items.map((p, i) => { const [x, y, w] = room.boxes[i], m = byId[p.id]; return `<div class="label" style="left:${x}px;top:${y}px;max-width:${room.items.length > 1 ? w - 20 + 'px' : ''}"><b>${esc(m.name)}</b><span>${esc(PLACES[m.place])}</span></div>`; }).join('');
  };
  for (const ev of ['pointerdown', 'wheel', 'keydown']) $('view').addEventListener(ev, () => $('hint').classList.add('gone'), { passive: true });
}

/* ---- facts ---- */
function factsOf(m) {
  const refs = [], num = s => { let i = refs.indexOf(s); if (i < 0) i = refs.push(s) - 1; return i + 1; };
  const [url, title] = [s => { const [k, w] = s.split(':'); return SOURCES[k][1] + (w || ''); }, s => { const [k, w] = s.split(':'); return SOURCES[k][0] + (w ? ': ' + w : ''); }];
  const mark = (b, src) => src ? [].concat(src).map(s => `<a class="src ${b}" href="${esc(url(s))}" target="_blank" rel="noopener" aria-label="${BASIS[b]}, source ${num(s)}: ${esc(title(s))}" title="${BASIS[b]}. ${esc(title(s))}"><i></i>${num(s)}</a>`).join('') : `<span class="src ${b}" title="${BASIS[b]}" aria-label="${BASIS[b]}"><i></i></span>`;
  const f = q => esc(q[0]) + mark(q[1], q[2]), dl = o => `<dl class="facts">${Object.entries(o).map(([k, q]) => `<dt>${k}</dt><dd>${f(q)}</dd>`).join('')}</dl>`, inTray = S.house.includes(m.id), inCmp = S.compare.includes(m.id);
  const body = `<div class="page"><h2>${esc(m.name)}</h2>
    ${m.local.length ? `<div class="names">${m.local.map(([word, say, lang, src]) => `<span>${/[\u0600-\u06ff]/.test(word) ? `<span class="ur" lang="${lang === 'Punjabi' ? 'pnb' : 'ur'}" dir="rtl">${esc(word)}</span>` : esc(word)}${word && say ? ' ' : ''}${esc(say)} <small>(${esc(lang)})</small>${mark('m', src)}</span>`).join('')}</div>` : ''}
    <p class="tags">${esc(PLACES[m.place])}. ${AGES[m.age]}. ${m.parts.map(p => PARTS[p]).join(', ')}.</p>
    <div class="do"><button type="button" class="btn" data-do="tray" aria-pressed="${inTray}">${inTray ? 'In my house' : 'Add to my house'}</button><button type="button" class="btn" data-do="cmp" aria-pressed="${inCmp}"${!inCmp && S.compare.length > 3 ? ' disabled' : ''}>${inCmp ? 'In compare' : S.compare.length > 3 ? 'Compare is full (4)' : 'Compare'}</button></div>
    <p class="key"><span class="src m"><i></i>measured</span><span class="src e"><i></i>estimated</span><span class="src a"><i></i>assumed</span></p>
    <h3>Where it comes from</h3>${dl({ Where: m.where, When: m.when, Today: m.today })}
    <h3>To the eye and hand</h3>${dl({ Looks: m.looks, Feels: m.feel, Ages: m.ages })}
    <h3>What it does well and badly</h3><ul class="does">${Object.entries(DOES).map(([k, n]) => { const [s, ...q] = m.does[k]; return `<li><div><b>${n}</b><div class="score s${s}">${SCORE[s]}</div></div><div>${f(q)}</div></li>`; }).join('')}</ul>
    <h3>Numbers</h3><table class="nums"><tbody>${m.values.map(([k, v, b, s]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}${mark(b, s)}</td></tr>`).join('')}</tbody></table>
    <h3>Cost</h3><p><span class="level">${cap(m.cost[0])}.</span> ${f(m.cost.slice(1))}</p>
    <h3>In Rawalpindi today</h3><p>${f(m.get.slice(1)).replace(/^Yes\b|^/, yes => `<span class="level">${yes || GET[m.get[0]] + '. '}</span>`)}</p>
    <h3>Goes well with</h3><ul class="two">${m.joins.map(q => `<li>${f(q)}</li>`).join('')}</ul>
    <h3>Do not combine with</h3><ul class="two no">${m.avoid.map(q => `<li>${f(q)}</li>`).join('')}</ul>
    ${m.check ? '<p class="warn"><b>For an engineer.</b> This material can carry weight or fall on people. A licensed engineer or architect must check any real use of it.</p>' : ''}`;
  return body + `<h3>Sources</h3><ol class="sources">${refs.map(s => `<li><a href="${esc(url(s))}" target="_blank" rel="noopener">${esc(title(s))}</a></li>`).join('')}</ol><p class="note">Cost level: against the usual choice for the same job in its own country.</p></div>`;
}

/* ---- comparing ---- */
function comparePage() {
  const L = S.compare.map(i => byId[i]); if (!L.length) return `<div class="page"><h2>Compare</h2><p class="empty">Choose two to four materials. Open one in the library and press Compare.</p></div>`;
  const row = (name, f) => `<tr><th scope="row">${name}</th>${L.map(m => `<td>${f(m)}</td>`).join('')}</tr>`, find = (m, rx) => { const v = m.values.find(q => rx.test(q[0])); return v ? esc(v[1]) : 'not found'; };
  return `<div class="page"><h2>Compare</h2>${L.length < 2 ? '<p class="empty">Add at least one more to see them side by side.</p>' : ''}<div class="sideways"><table class="cmp" style="min-width:${92 + L.length * 118}px"><colgroup><col>${L.map(() => '<col>').join('')}</colgroup><thead><tr><th></th>${L.map(m => `<th scope="col"><button type="button" class="plain" data-open="${m.id}">${esc(m.name)}</button></th>`).join('')}</tr></thead><tbody>
    ${row('Place', m => esc(PLACES[m.place]))}${row('Age', m => AGES[m.age])}${Object.entries(DOES).map(([k, n]) => row(n, m => `<span class="score s${m.does[k][0]}">${SCORE[m.does[k][0]]}</span>`)).join('')}
    ${row('Cost', m => cap(m.cost[0]))}${row('Rawalpindi', m => GET[m.get[0]])}${row('Heat flow', m => find(m, /conductivity|U-value/i))}${row('Strength', m => find(m, /strength/i))}${row('Good in', m => m.suits.map(c => esc(CLIMATES[c].split(' (')[0])).join(', '))}
    ${row('', m => `<button type="button" class="plain" data-uncompare="${m.id}">Remove</button>`)}</tbody></table></div></div>`;
}

/* ---- my house ---- */
function housePage() {
  const L = S.house.map(i => byId[i]), have = new Set(L.flatMap(m => m.parts)), none = Object.entries(PARTS).filter(([k]) => !have.has(k)).map(([, n]) => n.toLowerCase());
  return `<div class="page"><h2>My house</h2>${L.length ? `<ul class="tray">${L.map(m => `<li><button type="button" class="item" data-open="${m.id}">${pic(m)}<span><b>${esc(m.name)}</b><small>${m.parts.map(p => PARTS[p]).join(', ')}</small></span></button><button type="button" class="plain" data-untray="${m.id}">Remove</button></li>`).join('')}</ul>
    <div class="do"><button type="button" class="btn main" data-do="copy">Copy my list</button></div>${none.length ? `<p class="note">Still nothing for: ${none.join(', ')}.</p>` : ''}<p class="note">The list stays in this browser. Copy it and paste it to Claude with the description of your house.</p>` : '<p class="empty">Nothing yet. Open a material you like and press “Add to my house”.</p>'}</div>`;
}

/* ---- library ---- */
const pic = m => `<img src="thumbs/${m.id}.jpg" alt="" width="84" height="63" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">`;
const opt = (id, label, o) => `<select id="${id}" aria-label="${label}"><option value="">${label}</option>${Object.entries(o).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select>`;
$('filters').innerHTML = '<input id="q" type="search" placeholder="Search by name" aria-label="Search by name" autocomplete="off">' + opt('f-place', 'Any place', PLACES) + opt('f-part', 'Any part', PARTS) + opt('f-age', 'Any age', { old: 'Old', modern: 'Modern' }) + opt('f-suits', 'Any climate', CLIMATES) + opt('f-cost', 'Any cost', { low: 'Low cost', medium: 'Medium cost', high: 'High cost' }) + opt('f-get', 'Any shop', { yes: 'Sold in Rawalpindi' });
const val = k => $('f-' + k).value;
function library() {
  const q = $('q').value.trim().toLowerCase(), L = MATERIALS.filter(m => (!val('place') || m.place === val('place')) && (!val('part') || m.parts.includes(val('part'))) && (!val('age') || m.age === 'both' || m.age === val('age')) && (!val('suits') || m.suits.includes(val('suits'))) && (!val('cost') || m.cost[0] === val('cost')) && (!val('get') || m.get[0] === 'yes') && (!q || (m.name + ' ' + m.local.map(l => l[0] + ' ' + l[1]).join(' ')).toLowerCase().includes(q)));
  const any = q || [...$('filters').querySelectorAll('select')].some(s => s.value); $('reset').hidden = !any; $('filters').querySelectorAll('select').forEach(s => s.classList.toggle('set', !!s.value));
  $('count').textContent = L.length === MATERIALS.length ? `${L.length} materials` : `${L.length} of ${MATERIALS.length}`;
  $('list').innerHTML = L.length ? L.map(m => `<li><button type="button" class="item" data-open="${m.id}" aria-current="${m.id === S.id}">${pic(m)}<span><b>${esc(m.name)}</b><small>${esc(PLACES[m.place])}</small></span></button></li>`).join('') : '<li class="empty">No material fits all of these. Clear one filter.</li>';
}

/* ---- everything together ---- */
function panel() {
  $('app').dataset.tab = S.tab; document.querySelectorAll('#tabs button').forEach(b => { b.setAttribute('aria-selected', b.dataset.tab === S.tab); const n = { compare: S.compare.length, house: S.house.length }[b.dataset.tab]; if (n !== undefined) b.textContent = { compare: 'Compare', house: 'My house' }[b.dataset.tab] + (n ? ` (${n})` : ''); });
  $('panel').innerHTML = S.tab === 'compare' ? comparePage() : S.tab === 'house' ? housePage() : factsOf(byId[S.id]);
}
function open(id, stay) { if (!byId[id]) id = MATERIALS[0].id; const fresh = id !== S.id; S.id = id; if (!stay) S.tab = 'facts'; if (decodeURIComponent(location.hash.slice(1)) !== id) history.replaceState(null, '', '#' + id); library(); $('list').querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' }); panel(); $('panel').scrollTop = 0; draw(fresh); }
function tab(t) { const was = S.tab === 'compare'; S.tab = t; if (matchMedia('(min-width: 1000px)').matches && t === 'library') S.tab = 'facts'; panel(); if (was || t === 'compare') draw(true); }
async function copy(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* a page opened over plain http has no clipboard: the old way still works */ }
  const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok;
}
const flip = (list, id) => { const i = list.indexOf(id); i >= 0 ? list.splice(i, 1) : list.push(id); };

document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.open) return open(d.open); if (d.tab) return tab(d.tab); if (d.light) { S.light = d.light; return draw(); }
  if (d.untray) { flip(S.house, d.untray); save(); return panel(); } if (d.uncompare) { flip(S.compare, d.uncompare); panel(); return draw(true); }
  if (d.do === 'tray') { flip(S.house, S.id); save(); panel(); } if (d.do === 'cmp') { flip(S.compare, S.id); panel(); }
  if (d.do === 'mode') { S.mode = S.mode === 'house' ? 'sample' : 'house'; draw(true); } if (d.do === 'under' && room) { room.goal = { ...room.view, el: room.view.el < 0 ? 12 : -26, py: 0 }; room.touch(); }
  if (d.do === 'low' && room) { S.low = !S.low; save(); $('busy').hidden = false; requestAnimationFrame(() => setTimeout(() => { room.quality(S.low); draw(); }, 30)); }
  if (d.do === 'copy') { const t = 'Materials I like for my house:\n' + S.house.map(i => `- ${byId[i].name} (${byId[i].parts.map(p => PARTS[p].toLowerCase()).join(', ')})`).join('\n'); b.textContent = await copy(t) ? 'Copied' : 'Could not copy'; b.focus(); }
  if (b.id === 'reset') { $('filters').reset(); library(); }
});
// a list that is drawn again has new buttons: give the keyboard its place back
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.isConnected) return; const [k, v] = Object.entries(b.dataset)[0], again = document.querySelector(`[data-${k}="${v}"]`); (again?.offsetParent ? again : $('panel')).focus({ preventScroll: true }); });
$('filters').addEventListener('input', library); $('filters').addEventListener('submit', e => e.preventDefault());
addEventListener('hashchange', () => open(decodeURIComponent(location.hash.slice(1))));
open(decodeURIComponent(location.hash.slice(1)) || MATERIALS[0].id);
