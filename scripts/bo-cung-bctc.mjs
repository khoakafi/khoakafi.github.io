// LNST co dong me theo quy (VNDirect financial_statements, itemCode 23000) + ngay VNDirect nhap, cho moi ma trong bang. Chi doc. Phuc vu dung lai B* 2017-2018.
import fs from 'node:fs'; import zlib from 'node:zlib';
const w = {}; new Function('window', fs.readFileSync('dashboard_data.js', 'utf8'))(w); new Function('window', fs.readFileSync('signals_data.js', 'utf8'))(w);
const MA = [...new Set(w.SUMMARY.rows.map(r => r.t).concat(Object.keys(w.SIGS.t)))].sort();
const UA = { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36' };
async function lay(t){ for (let lan = 0; lan < 4; lan++) { try {
    const r = await fetch(`https://api-finfo.vndirect.com.vn/v4/financial_statements?q=code:${t}~reportType:QUARTER~itemCode:23000&sort=fiscalDate:desc&size=200`, { headers: UA });
    if (!r.ok) throw new Error('HTTP ' + r.status); const j = await r.json(); return j.data || [];
  } catch (e) { if (lan === 3) throw e; await new Promise(z => setTimeout(z, 800 * (lan + 1))); } } }
const out = { tao: new Date().toISOString(), t: {} }; const loi = []; let mau = null;
const hang = MA.slice(); await Promise.all(Array.from({ length: 5 }, async () => { for (;;) { const t = hang.shift(); if (!t) return;
  try { const d = await lay(t); if (!mau && d.length) mau = d[0];
    out.t[t] = d.map(x => [x.fiscalDate, x.numericValue, (x.createdDate || '').slice(0, 10), (x.modifiedDate || '').slice(0, 10)]); } catch (e) { loi.push(t + ':' + e.message); } } }));
console.log('ma:', Object.keys(out.t).length, '/', MA.length, '| loi:', loi.length, loi.slice(0, 10).join(' ')); console.log('mau dong:', JSON.stringify(mau));
console.log('FPT:', JSON.stringify((out.t.FPT || []).slice(0, 3)), '...', JSON.stringify((out.t.FPT || []).slice(-3)), '| so quy', (out.t.FPT || []).length);
fs.mkdirSync('out', { recursive: true }); fs.writeFileSync('out/bctc.json.gz', zlib.gzipSync(JSON.stringify(out), { level: 9 }));
