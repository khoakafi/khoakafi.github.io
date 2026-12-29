// Nghien cuu "ne ma bo cung" (14/12/2026): keo gia ngay dchart cua moi ma trong bang + VNINDEX tu 2018 -> gia.json.gz (nhanh bo-cung-data).
// Chi doc API, khong dung toi file web. Chay tren runner (dchart goi duoc); khong gui Accept (dchart tra 406).
import fs from 'node:fs'; import zlib from 'node:zlib';
const w = {}; new Function('window', fs.readFileSync('dashboard_data.js', 'utf8'))(w); new Function('window', fs.readFileSync('signals_data.js', 'utf8'))(w);
const MA = [...new Set(w.SUMMARY.rows.map(r => r.t).concat(Object.keys(w.SIGS.t)))].sort();
const SAN = Object.fromEntries(w.SUMMARY.rows.map(r => [r.t, r.b]));
const to = process.env.DEN_NAM ? Date.UTC(+process.env.DEN_NAM, 11, 31) / 1000 + 86400 : Math.floor(Date.now() / 1000) + 86400,   // dchart chi tra ~2.330 nen/lan -> lay khuc cu bang DEN_NAM
  from = Date.UTC(+(process.env.TU_NAM || 2018), 0, 1) / 1000;
const UA = { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36' };
async function oh(t){ for (let lan = 0; lan < 4; lan++) { try {
    const r = await fetch(`https://dchart-api.vndirect.com.vn/dchart/history?symbol=${t}&resolution=D&from=${from}&to=${to}`, { headers: UA });
    if (!r.ok) throw new Error('HTTP ' + r.status); const j = await r.json(); if (j.s !== 'ok' || !j.t || !j.t.length) throw new Error('rong ' + j.s); return j;
  } catch (e) { if (lan === 3) throw e; await new Promise(z => setTimeout(z, 800 * (lan + 1))); } } }
const vni = await oh('VNINDEX');
// dchart chi co VNINDEX tu 24/08/2017 -> lich phien = hop ngay cua VNINDEX va vai ma lau doi (de lay duoc gia truoc 2017)
const ngaySet = new Set(vni.t.map(x => Math.round(x / 86400)));
for (const m of ['VNM', 'FPT', 'SSI', 'HPG', 'VCB', 'REE', 'STB']) { try { (await oh(m)).t.forEach(x => ngaySet.add(Math.round(x / 86400))); } catch (e) {} }
const lich = [...ngaySet].sort((a, b) => a - b); const viTri = new Map(lich.map((d, i) => [d, i]));
const vniMap = new Map(vni.t.map((x, k) => [Math.round(x / 86400), vni.c[k]]));
const out = { tao: new Date().toISOString(), d: lich, vni: lich.map(d => vniMap.has(d) ? vniMap.get(d) : null), san: SAN, t: {} }; let loi = [], xong = 0;
const hang = MA.slice(); await Promise.all(Array.from({ length: 6 }, async () => { for (;;) { const t = hang.shift(); if (!t) return;
  try { const j = await oh(t); const idx = j.t.map(x => viTri.get(Math.round(x / 86400))); const co = idx.filter(i => i != null); if (!co.length) throw new Error('khong khop lich');
    const s = Math.min(...co), e = Math.max(...co), n = e - s + 1, mk = () => new Array(n).fill(0), c = mk(), h = mk(), l = mk(), v = mk(), o = mk();
    idx.forEach((i, k) => { if (i == null) return; c[i - s] = +j.c[k].toFixed(3); o[i - s] = +j.o[k].toFixed(3); h[i - s] = +j.h[k].toFixed(3); l[i - s] = +j.l[k].toFixed(3); v[i - s] = Math.round(j.v[k]); });
    out.t[t] = { s, c, h, l, v, o }; } catch (e) { loi.push(t + ':' + e.message); }
  if (++xong % 100 === 0) console.log('xong', xong, '/', MA.length); } }));
console.log('ma:', Object.keys(out.t).length, '/', MA.length, '| phien:', lich.length, '| loi:', loi.length, loi.slice(0, 30).join(' '));
if (Object.keys(out.t).length < MA.length * (process.env.DEN_NAM ? 0.5 : 0.9)) throw new Error('thieu qua nhieu ma');
fs.mkdirSync('out', { recursive: true }); const gz = zlib.gzipSync(JSON.stringify(out), { level: 9 }); fs.writeFileSync('out/gia.json.gz', gz); console.log('ghi out/gia.json.gz', (gz.length / 1e6).toFixed(1), 'MB');
