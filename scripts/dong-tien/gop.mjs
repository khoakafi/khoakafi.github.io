// Gop cac manh tai.mjs (out/*/<shard>_<file>) -> data/dong-tien/<file>
import fs from 'node:fs'; import zlib from 'node:zlib'; import path from 'node:path';
const tim = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? tim(path.join(d, e.name)) : [path.join(d, e.name)]);
const tep = tim('out'); fs.mkdirSync('data/dong-tien', { recursive: true });
for (const f of ['khoi_ngoai.json.gz', 'dat_lenh.json.gz', 'tu_doanh.json.gz']) {
  let o = null;
  for (const t of tep.filter(t => t.endsWith('_' + f))) { const x = JSON.parse(zlib.gunzipSync(fs.readFileSync(t))); if (!o) o = { ...x, d: {} }; Object.assign(o.d, x.d); }
  fs.writeFileSync('data/dong-tien/' + f, zlib.gzipSync(JSON.stringify(o)));
  console.log(f, Object.keys(o.d).length, 'ma', Object.values(o.d).reduce((s, a) => s + a.length, 0), 'dong');
}
