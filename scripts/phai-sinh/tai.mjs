// Nghien cuu phai sinh (05/12/2026): tai nen 1 PHUT VN30F1M (hop dong lien tuc) va chi so VN30 tu Entrade (DNSE), 2018 -> nay.
// Chi DOC. Dau ra: data/phai-sinh/<ma>_1m.json.gz {sinh, nguon, t[], o[], h[], l[], c[], v[]} (t = giay UTC). Tai theo tung quy de tranh qua tai.
import fs from 'node:fs'; import zlib from 'node:zlib';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function jget(u){ for (let k = 0; k < 4; k++){ try { const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + (await r.text()).slice(0, 120)); return await r.json(); } catch(e){ if (k === 3) throw e; await sleep(1500*(k+1)); } } }
const NGUON = [
  ['VN30F1M', 'derivative', 1], ['VN30F2M', 'derivative', 1], ['VN30', 'index', 1],
  ['VN30F1M', 'derivative', 5], ['VN30', 'index', 5], ['VN30F1M', 'derivative', 'D'], ['VN30', 'index', 'D'],
];
const to = Math.floor(Date.now()/1000), from0 = Math.floor(Date.parse('2017-08-01')/1000), buoc = 90*86400;
fs.mkdirSync('data/phai-sinh', { recursive: true });
for (const [ma, loai, res] of NGUON) {
  const m = new Map(); const loi = [];
  for (let f = from0; f < to; f += buoc) {
    const u = `https://services.entrade.com.vn/chart-api/v2/ohlcs/${loai}?from=${f}&to=${Math.min(to, f + buoc)}&symbol=${ma}&resolution=${res}`;
    try { const j = await jget(u); (j.t || []).forEach((t, k) => m.set(t, [j.o[k], j.h[k], j.l[k], j.c[k], j.v ? j.v[k] : 0])); }
    catch(e){ loi.push(new Date(f*1000).toISOString().slice(0,10) + ': ' + e.message); }
    await sleep(300);
  }
  const ts = [...m.keys()].sort((a, b) => a - b);
  const out = { sinh: new Date().toISOString(), nguon: 'services.entrade.com.vn chart-api v2 ' + loai, ma, loi, t: ts, o: [], h: [], l: [], c: [], v: [] };
  ts.forEach(t => { const x = m.get(t); out.o.push(x[0]); out.h.push(x[1]); out.l.push(x[2]); out.c.push(x[3]); out.v.push(x[4]); });
  console.log(ma, res, 'nen:', ts.length, '| tu', ts.length ? new Date(ts[0]*1000).toISOString() : '-', 'den', ts.length ? new Date(ts[ts.length-1]*1000).toISOString() : '-', '| loi', loi.length, loi.slice(0, 5).join(' ; '));
  if (ts.length > 500) fs.writeFileSync(`data/phai-sinh/${ma}_${res === 1 ? '1m' : res === 5 ? '5m' : 'D'}.json.gz`, zlib.gzipSync(JSON.stringify(out)));
}
