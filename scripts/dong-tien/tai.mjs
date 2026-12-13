// Tai dong tien (13/12/2026): CafeF khoi ngoai + thong ke dat lenh 2014->nay, VNDirect tu doanh. Chi DOC. Dau ra data/dong-tien/*.json.gz
import fs from 'node:fs'; import zlib from 'node:zlib';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function jget(u){ for (let k = 0; k < 5; k++){ try { const r = await fetch(u, { signal: AbortSignal.timeout(25000), headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36', Accept: 'application/json,*/*', Referer: 'https://cafef.vn/' } }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } catch(e){ if (k === 4) throw e; await sleep(2000*(k+1)); } } }
const ds0 = Object.keys(JSON.parse(zlib.gunzipSync(fs.readFileSync('data/eps/gia.json.gz')))).sort();
const SH = +(process.env.SHARD || 0), NS = +(process.env.NSHARD || 1), HAN = Date.now() + (+(process.env.PHUT || 150)) * 60000;
const ds = ds0.filter((_, k) => k % NS === SH);
const CF = 'https://cafef.vn/du-lieu/Ajax/PageNew/DataHistory/';
const nam0 = 2014, nam1 = new Date().getFullYear();
const NN = {}, TK = {}, TD = {}, loi = [];
async function cafef(file, ma, y){
  const out = []; let p = 1;
  for (;;) {
    const j = await jget(`${CF}${file}?Symbol=${ma}&StartDate=01/01/${y}&EndDate=12/31/${y}&PageIndex=${p}&PageSize=100`);
    const d = j?.Data?.Data; const rows = Array.isArray(d) ? d : (d?.ListDataTudoanh || []);
    out.push(...rows); const tot = j?.Data?.TotalCount || 0;
    if (!rows.length || out.length >= tot || p > 6) break; p++; await sleep(150);
  }
  return out;
}
let i = 0;
async function mot(ma){
  try {
    const nn = [], tk = [];
    for (let y = nam0; y <= nam1; y++) {
      (await cafef('GDKhoiNgoai.ashx', ma, y)).forEach(x => { if (x.Symbol === ma) nn.push([x.Ngay, x.KLMua, x.KLBan, x.GtMua, x.GtBan]); });
      (await cafef('ThongKeDL.ashx', ma, y)).forEach(x => { if (x.Symbol === ma) tk.push([x.Date, x.SoLenhMua, x.KLDatMua, x.SoLenhDatBan, x.KLDatBan]); });
      await sleep(100);
    }
    NN[ma] = nn; TK[ma] = tk;
    const td = await jget(`https://api-finfo.vndirect.com.vn/v4/proprietary_trading?q=code:${ma}&sort=date:asc&size=2000`);
    TD[ma] = (td.data || []).map(x => [x.date, x.buyingVal, x.sellingVal, x.buyingVol, x.sellingVol]);
  } catch(e){ loi.push(ma + ': ' + e.message); }
  if (++i % 25 === 0) console.log(i, '/', ds.length, 'loi', loi.length, new Date().toISOString());
}
const q = [...ds]; await Promise.all(Array.from({ length: 3 }, async () => { while (q.length && Date.now() < HAN) await mot(q.shift()); }));
if (q.length) loi.push('HET GIO, bo ' + q.length + ' ma: ' + q.join(','));
fs.mkdirSync('out', { recursive: true });
const ghi = (f, o) => fs.writeFileSync('out/' + SH + '_' + f, zlib.gzipSync(JSON.stringify(o)));
ghi('khoi_ngoai.json.gz', { sinh: new Date().toISOString(), nguon: 'cafef GDKhoiNgoai [ngay, KLMua, KLBan, GtMua, GtBan]', d: NN });
ghi('dat_lenh.json.gz', { sinh: new Date().toISOString(), nguon: 'cafef ThongKeDL [ngay, SoLenhMua, KLDatMua, SoLenhDatBan, KLDatBan]', d: TK });
ghi('tu_doanh.json.gz', { sinh: new Date().toISOString(), nguon: 'vndirect proprietary_trading [ngay, buyVal, sellVal, buyVol, sellVol]', d: TD });
console.log('xong', Object.keys(NN).length, 'ma, loi', loi.length, loi.slice(0, 10).join(' ; '));
const n1 = Object.values(TK).reduce((s, a) => s + a.length, 0); console.log('dong dat lenh', n1, 'dong khoi ngoai', Object.values(NN).reduce((s, a) => s + a.length, 0));

