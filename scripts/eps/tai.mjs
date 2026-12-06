// Nghien cuu EPS (06/12/2026): tai BCTC quy (LNST me, von dieu le, as-of createdDate), su kien thuong/co tuc CP, nen ngay dchart.
// Chi DOC. Dau ra data/eps/{bctc,su_kien,gia}.json.gz
import fs from 'node:fs'; import zlib from 'node:zlib'; import vm from 'node:vm';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function jget(u){ for (let k = 0; k < 4; k++){ try { const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0', Accept: '*/*' } }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } catch(e){ if (k === 3) throw e; await sleep(1500*(k+1)); } } }
const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync('dashboard_data.js', 'utf8'), ctx); vm.runInContext(fs.readFileSync('signals_data.js', 'utf8'), ctx);
const san = {}; (ctx.window.SUMMARY.rows || []).forEach(r => san[r.t] = r.b);
const ds = [...new Set([...Object.keys(san), ...Object.keys(ctx.window.SIGS.t || {})])].sort();
console.log('so ma', ds.length);
const FF = 'https://api-finfo.vndirect.com.vn/v4/';
const to = Math.floor(Date.now()/1000), from = to - 86400*5100;
const bctc = {}, sk = {}, gia = {}, loi = [];
let i = 0;
async function mot(t){
  try {
    const [a, b, e, g] = await Promise.all([
      jget(FF + 'financial_statements?q=code:' + t + '~reportType:QUARTER~itemCode:21001,421701,23000,23003&sort=fiscalDate:desc&size=120'),
      jget(FF + 'financial_statements?q=code:' + t + '~reportType:QUARTER~itemCode:23000,23003,14110&sort=fiscalDate:desc&size=600'),
      jget(FF + 'events?q=code:' + t + '~type:STOCKDIV,KINDDIV&sort=effectiveDate:desc&size=200'),
      jget(`https://dchart-api.vndirect.com.vn/dchart/history?symbol=${t}&resolution=D&from=${from}&to=${to}`),
    ]);
    const gon = x => [Math.round(+x.itemCode), String(x.fiscalDate).slice(0,10), x.numericValue, String(x.createdDate || '').slice(0,10)];
    bctc[t] = { eng: (a.data || []).map(gon), du: (b.data || []).map(gon), b: san[t] || null };
    sk[t] = (e.data || []).filter(x => x.locale === 'VN').map(x => [x.type, String(x.effectiveDate).slice(0,10), x.ratio, x.note]);
    if (g && g.t && g.t.length) gia[t] = { t: g.t, c: g.c, v: g.v, h: g.h, l: g.l, o: g.o };
  } catch(err){ loi.push(t + ': ' + err.message); }
  if (++i % 50 === 0) console.log(i, '/', ds.length, 'loi', loi.length);
}
const q = [...ds]; await Promise.all(Array.from({ length: 6 }, async () => { while (q.length) { await mot(q.shift()); await sleep(150); } }));
fs.mkdirSync('data/eps', { recursive: true });
const ghi = (f, o) => fs.writeFileSync('data/eps/' + f, zlib.gzipSync(JSON.stringify(o)));
ghi('bctc.json.gz', { sinh: new Date().toISOString(), loi, d: bctc }); ghi('su_kien.json.gz', sk); ghi('gia.json.gz', gia);
console.log('xong', Object.keys(bctc).length, 'bctc,', Object.keys(gia).length, 'gia, loi', loi.length, loi.slice(0, 10).join(' ; '));
if (Object.keys(gia).length < ds.length*0.9) process.exit(1);
