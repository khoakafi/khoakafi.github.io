// Nghien cuu EPS: su kien VNDirect chi co tu 2022 -> lay he so dieu chinh gia (close/adClose) tu finfo stock_prices.
// Moi buoc nhay he so > 0,5% = mot dot (co tuc tien hoac thuong CP). Dau ra data/eps/nhay_gia.json.gz {ma: [[ngay, he so]]}
import fs from 'node:fs'; import zlib from 'node:zlib';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function jget(u){ for (let k = 0; k < 4; k++){ try { const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' } }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } catch(e){ if (k === 3) throw e; await sleep(1500*(k+1)); } } }
const ds = Object.keys(JSON.parse(zlib.gunzipSync(fs.readFileSync('data/eps/gia.json.gz'))));
const out = {}, loi = []; let i = 0;
async function mot(t){
  try {
    const j = await jget(`https://api-finfo.vndirect.com.vn/v4/stock_prices?sort=date&q=code:${t}~date:gte:2010-01-01&size=5000&fields=date,close,adClose`);
    const r = (j.data || []).filter(x => x.close > 0 && x.adClose > 0).sort((a, b) => a.date < b.date ? -1 : 1);
    const nh = [];
    for (let k = 1; k < r.length; k++) { const f0 = r[k-1].close/r[k-1].adClose, f1 = r[k].close/r[k].adClose, h = f0/f1; if (Math.abs(h - 1) > 0.005) nh.push([r[k].date, +h.toFixed(5)]); }
    out[t] = { n: r.length, tu: r.length ? r[0].date : null, nh };
  } catch(e){ loi.push(t + ': ' + e.message); }
  if (++i % 100 === 0) console.log(i, loi.length);
}
const q = [...ds]; await Promise.all(Array.from({ length: 6 }, async () => { while (q.length) { await mot(q.shift()); await sleep(100); } }));
fs.writeFileSync('data/eps/nhay_gia.json.gz', zlib.gzipSync(JSON.stringify({ sinh: new Date().toISOString(), loi, d: out })));
console.log('xong', Object.keys(out).length, 'loi', loi.length, loi.slice(0, 5));
