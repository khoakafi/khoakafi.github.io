// Nghien cuu "ne ma bo cung": P/E theo ngay (VNDirect ratios, tu 12/2017) cua moi ma trong bang -> out/pe.json.gz. Chi doc.
// Luu y: P/E lich su VNDirect truoc giua 2022 dung BCTC truoc ngay cong bo (nhin truoc 1-2 thang) — ghi ro khi dung.
import fs from 'node:fs'; import zlib from 'node:zlib';
const w = {}; new Function('window', fs.readFileSync('dashboard_data.js', 'utf8'))(w); new Function('window', fs.readFileSync('signals_data.js', 'utf8'))(w);
const MA = [...new Set(w.SUMMARY.rows.map(r => r.t).concat(Object.keys(w.SIGS.t)))].sort();
const UA = { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36' };
async function lay(t, rc){ for (let lan = 0; lan < 4; lan++) { try {
    const r = await fetch(`https://api-finfo.vndirect.com.vn/v4/ratios?q=code:${t}~ratioCode:${rc}&sort=reportDate:desc&size=3000`, { headers: UA });
    if (!r.ok) throw new Error('HTTP ' + r.status); const j = await r.json(); return (j.data || []).map(x => [x.reportDate, x.value]);
  } catch (e) { if (lan === 3) throw e; await new Promise(z => setTimeout(z, 800 * (lan + 1))); } } }
const out = { tao: new Date().toISOString(), t: {} }; const loi = []; let xong = 0;
const hang = MA.slice(); await Promise.all(Array.from({ length: 5 }, async () => { for (;;) { const t = hang.shift(); if (!t) return;
  try { const pe = await lay(t, 'PRICE_TO_EARNINGS'), cap = await lay(t, 'MARKETCAP');
    // gon: [ngay (so ngay tu 1970), pe, von hoa ty] — P/E null giu nguyen null (lo hoac thieu)
    const m = new Map(); cap.forEach(([d, v]) => m.set(d, [null, v == null ? null : Math.round(v / 1e9)])); pe.forEach(([d, v]) => { const o = m.get(d) || [null, null]; o[0] = v == null ? null : +(+v).toFixed(2); m.set(d, o); });
    out.t[t] = [...m.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([d, o]) => [Math.round(Date.parse(d + 'T00:00:00Z') / 864e5), o[0], o[1]]);
  } catch (e) { loi.push(t + ':' + e.message); }
  if (++xong % 100 === 0) console.log('xong', xong, '/', MA.length); } }));
console.log('ma:', Object.keys(out.t).length, '/', MA.length, '| loi:', loi.length, loi.slice(0, 20).join(' '));
const dcl = out.t.DCL || []; console.log('DCL:', dcl.length, 'dong | cuoi:', JSON.stringify(dcl.slice(-3)), '| 01/04/2026:', JSON.stringify(dcl.find(x => x[0] === Math.round(Date.UTC(2026, 3, 1) / 864e5))));
fs.mkdirSync('out', { recursive: true }); const gz = zlib.gzipSync(JSON.stringify(out), { level: 9 }); fs.writeFileSync('out/pe.json.gz', gz); console.log('ghi out/pe.json.gz', (gz.length / 1e6).toFixed(1), 'MB');
