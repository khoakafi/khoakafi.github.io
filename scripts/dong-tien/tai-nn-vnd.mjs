// Bu khoi ngoai tu VNDirect foreigns (CafeF hong 02/2019-07/2021). Chi DOC. -> data/dong-tien/khoi_ngoai_vnd.json.gz
import fs from 'node:fs'; import zlib from 'node:zlib';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function jget(u){ for (let k = 0; k < 5; k++){ try { const r = await fetch(u, { signal: AbortSignal.timeout(30000), headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' } }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } catch(e){ if (k === 4) throw e; await sleep(2000*(k+1)); } } }
const ds = Object.keys(JSON.parse(zlib.gunzipSync(fs.readFileSync('data/eps/gia.json.gz')))).sort();
const D = {}, loi = []; let i = 0, mau = null;
async function mot(ma){
  try {
    const j = await jget(`https://api-finfo.vndirect.com.vn/v4/foreigns?q=code:${ma}~tradingDate:gte:2018-01-01~tradingDate:lte:2021-12-31&sort=tradingDate:asc&size=3000`);
    const a = j.data || []; if (!mau && a.length) { mau = a[0]; console.log('MAU', JSON.stringify(mau)); }
    D[ma] = a.map(x => [x.tradingDate, x.buyVol, x.sellVol, x.buyVal, x.sellVal]);
  } catch(e){ loi.push(ma + ': ' + e.message); }
  if (++i % 50 === 0) console.log(i, 'loi', loi.length);
}
const q = [...ds]; await Promise.all(Array.from({ length: 6 }, async () => { while (q.length) await mot(q.shift()); }));
fs.mkdirSync('data/dong-tien', { recursive: true });
fs.writeFileSync('data/dong-tien/khoi_ngoai_vnd.json.gz', zlib.gzipSync(JSON.stringify({ sinh: new Date().toISOString(), nguon: 'vndirect foreigns [ngay, buyVol, sellVol, buyVal, sellVal]', d: D })));
console.log('xong', Object.keys(D).length, 'dong', Object.values(D).reduce((s, a) => s + a.length, 0), 'loi', loi.length, loi.slice(0, 5).join(';'));
