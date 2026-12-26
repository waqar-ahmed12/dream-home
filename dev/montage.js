// node montage.js out.png mode id1 id2 ...   one view each (the room's home view), 2 per row
const { run } = require('./preview.js'), { PNG } = require('pngjs'), fs = require('fs');
const [out, mode, ...ids] = process.argv.slice(2), cw = 700, ch = 520, cols = Math.min(3, ids.length), rows = Math.ceil(ids.length / cols), big = new PNG({ width: cw * cols, height: ch * rows });
ids.forEach((id, n) => {
  const v = id.split('@'); let az, el; const tmp = `${require('os').tmpdir()}/m_${n}.png`;
  const first = run(v[0], mode, tmp, [[26, 20]], null, cw, ch); az = v[1] ? +v[1] : first.info.az ?? 26; el = v[2] ? +v[2] : first.info.el ?? (mode === 'sample' ? 24 : first.info.up ? 14 : 9);
  const r = run(v[0], mode, tmp, [[az, el]], null, cw, ch); console.log(JSON.stringify({ id: r.id, ms: r.ms, tris: r.tris, warn: r.warn }));
  const p = PNG.sync.read(fs.readFileSync(tmp)), ox = (n % cols) * cw, oy = Math.floor(n / cols) * ch; for (let y = 0; y < ch; y++) p.data.copy(big.data, ((oy + y) * cw * cols + ox) * 4, y * cw * 4, (y + 1) * cw * 4);
});
fs.writeFileSync(out, PNG.sync.write(big));
