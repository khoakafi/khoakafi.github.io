/* scripts/ex-vin.mjs — VN-Index LOAI NHOM VINGROUP (11/12/2026, anh Khoa: "lam bieu do VN-Index ex-Vin de di sale").
   Nguon: VNDirect finfo `ratios` theo ngay (tu 12/2017): MARKETCAP, PRICE_TO_EARNINGS, PRICE_TO_BOOK cua VNINDEX va cua tung ma Vin;
          gia dieu chinh (adClose) cua ma Vin; VN-Index dong cua (dchart).
   Cach tinh (rule-based, khong uoc luong tay):
     ty trong w_i(t) = von hoa ma i / von hoa VN-Index
     loi suat ex-Vin ngay t = (loi suat VN-Index − Σ w_i(t−1) × loi suat ma i) / (1 − Σ w_i(t−1));  chi so ex-Vin noi day chuyen tu moc = VN-Index ngay dau
     P/E ex-Vin = (von hoa − Σ von hoa Vin) / (loi nhuan − Σ loi nhuan Vin), loi nhuan = von hoa / P/E;  P/B tuong tu voi von chu = von hoa / P/B
   THU=1: chi in do phu du lieu + doi chieu, khong ghi file. Hong / thieu thi KHONG ghi file (giu ban cu). */
import fs from 'node:fs';
const API = 'https://api-finfo.vndirect.com.vn/v4';
const UA = { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36', 'Accept': 'application/json' };
const VIN = (process.env.VIN || 'VIC,VHM,VRE,VPL').split(',');
const THU = process.env.THU === '1';
async function lay(url, thu = 4){ const hd = /dchart/.test(url) ? { 'User-Agent': UA['User-Agent'] } : UA;   // dchart tra 406 neu gui Accept: application/json
  for (let i = 0; i < thu; i++){ try { const r = await fetch(url, { headers: hd }); if (r.ok) return await r.json(); console.warn('HTTP', r.status, url); } catch(e){ console.warn('loi', e.message, url); } await new Promise(r => setTimeout(r, 1500 * (i + 1))); } throw new Error('khong tai duoc ' + url); }
async function chuoi(code, ratio){ const o = {}; for (let p = 1; p < 20; p++){ const j = await lay(`${API}/ratios?q=code:${code}~ratioCode:${ratio}&sort=reportDate:asc&size=3000&page=${p}`); (j.data || []).forEach(x => { if (x.value != null) o[x.reportDate] = +x.value; }); if (p >= (j.totalPages || 1)) break; } return o; }
async function gia(code){ const o = {}; for (let p = 1; p < 20; p++){ const j = await lay(`${API}/stock_prices?sort=date&q=code:${code}~date:gte:2017-06-01&size=3000&page=${p}&fields=date,adClose,close`); (j.data || []).forEach(x => { o[x.date] = +(x.adClose ?? x.close); }); if (p >= (j.totalPages || 1)) break; } return o; }
const R = {}; for (const c of ['VNINDEX', ...VIN]) { R[c] = { cap: await chuoi(c, 'MARKETCAP'), pe: await chuoi(c, 'PRICE_TO_EARNINGS'), pb: await chuoi(c, 'PRICE_TO_BOOK') }; if (c !== 'VNINDEX') R[c].px = await gia(c);
  const k = x => { const d = Object.keys(x).sort(); return d.length + ' (' + d[0] + ' → ' + d[d.length - 1] + ')'; };
  console.log(c.padEnd(8), 'cap', k(R[c].cap), '| pe', k(R[c].pe), '| pb', k(R[c].pb), c !== 'VNINDEX' ? '| gia ' + k(R[c].px) : ''); }
// VN-Index dong cua
const to = Math.floor(Date.now() / 1000) + 86400, dj = await lay(`https://dchart-api.vndirect.com.vn/dchart/history?symbol=VNINDEX&resolution=D&from=1498867200&to=${to}`);
const VNI = {}; dj.t.forEach((t, i) => { VNI[new Date((t + 7 * 3600) * 1000).toISOString().slice(0, 10)] = dj.c[i]; });
console.log('VNINDEX dong cua', Object.keys(VNI).length, Object.keys(VNI).sort()[0], '→', Object.keys(VNI).sort().pop());

/* VNDirect chi co von hoa VN-Index tu 19/07/2019. Truoc do: cong von hoa cac ma dang o san HOSE ngay hom do (stock_prices co cot floor),
   nhan voi he so khop tai ngay dau co so chinh thuc (so cong tay / so VNDirect) de noi lien mach. */
const I = R.VNINDEX;
async function capHose(d){ const hose = new Set(); for (let p = 1; p < 4; p++){ const j = await lay(`${API}/stock_prices?q=date:${d}~floor:HOSE&size=1000&page=${p}&fields=code,type`); (j.data || []).forEach(x => { if (/^[A-Z0-9]{3}$/.test(x.code)) hose.add(x.code); }); if (p >= (j.totalPages || 1)) break; }
  let s = 0; for (let p = 1; p < 4; p++){ const j = await lay(`${API}/ratios?q=ratioCode:MARKETCAP~reportDate:${d}&size=3000&page=${p}`); (j.data || []).forEach(x => { if (hose.has(x.code) && x.value > 0) s += +x.value; }); if (p >= (j.totalPages || 1)) break; }
  return s; }
{ const coPe = Object.keys(VNI).sort().filter(d => I.pe[d] > 0 && I.pb[d] > 0), thieu = coPe.filter(d => !(I.cap[d] > 0)), dau = coPe.find(d => I.cap[d] > 0);
  const kiem = [dau, coPe[coPe.indexOf(dau) + 5], coPe[coPe.length - 1]], hs = [];
  for (const d of kiem) { const c = await capHose(d); hs.push(c / I.cap[d]); console.log('doi chieu von hoa HOSE cong tay / VNDirect', d, (c / 1e15).toFixed(3), '/', (I.cap[d] / 1e15).toFixed(3), '=', (c / I.cap[d]).toFixed(4)); }
  const k = (hs[0] + hs[1]) / 2; if (!(k > 0.9 && k < 1.1)) throw new Error('von hoa cong tay lech qua 10%: ' + k);
  const lam = process.env.THU === '1' ? thieu.filter((_, i) => i % 40 === 0) : thieu;      // chay thu: lay mau
  console.log('ngay thieu von hoa VN-Index:', thieu.length, '→ tinh', lam.length); let xong = 0;
  for (let i = 0; i < lam.length; i += 4) { await Promise.all(lam.slice(i, i + 4).map(async d => { const c = await capHose(d); if (c > 0) { I.cap[d] = c / k; xong++; } })); }
  console.log('da bu von hoa cho', xong, 'ngay (he so khop', k.toFixed(4) + ')'); }
const NG = Object.keys(VNI).sort().filter(d => I.cap[d] > 0 && I.pe[d] > 0 && I.pb[d] > 0);
console.log('ngay du so VN-Index (cap, pe, pb, gia):', NG.length, NG[0], '→', NG[NG.length - 1]);
if (THU) { // ngay VN-Index thieu von hoa nhung co P/E
  const thieu = Object.keys(VNI).sort().filter(d => d >= '2017-12-15' && !(I.cap[d] > 0)); console.log('ngay VN-Index thieu von hoa:', thieu.length, thieu.slice(0, 3).join(' '), '…', thieu.slice(-3).join(' '));
  for (const c of VIN) { const coCap = NG.filter(d => R[c].cap[d] > 0), thPe = coCap.filter(d => R[c].pe[d] == null), amPe = coCap.filter(d => R[c].pe[d] != null && R[c].pe[d] <= 0);
    console.log(c, 'co von hoa', coCap.length, 'ngay | thieu P/E', thPe.length, thPe.slice(0, 2).join(' '), '…', thPe.slice(-2).join(' '), '| P/E am', amPe.length, '| thieu P/B', coCap.filter(d => !(R[c].pb[d] > 0)).length, '| thieu gia', coCap.filter(d => !(R[c].px[d] > 0)).length); }
  // doi chieu: P/E VN-Index co phai = tong von hoa / tong loi nhuan cua cac ma HOSE khong
  const D = NG[NG.length - 1], hose = new Set(); for (let p = 1; p < 6; p++){ const j = await lay(`${API}/stocks?q=type:STOCK~status:LISTED~floor:HOSE&size=1000&page=${p}&fields=code`); (j.data || []).forEach(x => hose.add(x.code)); if (p >= (j.totalPages || 1)) break; }
  const cs = async rc => { const o = {}; for (let p = 1; p < 6; p++){ const j = await lay(`${API}/ratios?q=ratioCode:${rc}~reportDate:${D}&size=3000&page=${p}`); (j.data || []).forEach(x => { o[x.code] = +x.value; }); if (p >= (j.totalPages || 1)) break; } return o; };
  const cap = await cs('MARKETCAP'), pe = await cs('PRICE_TO_EARNINGS'), pb = await cs('PRICE_TO_BOOK');
  let sc = 0, e1 = 0, c1 = 0, e2 = 0, bk = 0, cb = 0, n = 0; for (const c of hose) { if (!(cap[c] > 0)) continue; n++; sc += cap[c]; if (pe[c] != null && pe[c] !== 0) { e2 += cap[c] / pe[c]; if (pe[c] > 0) { e1 += cap[c] / pe[c]; c1 += cap[c]; } } if (pb[c] > 0) { bk += cap[c] / pb[c]; cb += cap[c]; } }
  console.log(`DOI CHIEU ${D}: HOSE ${hose.size} ma, co von hoa ${n} | tong von hoa ${(sc / 1e15).toFixed(3)} vs VNINDEX ${(I.cap[D] / 1e15).toFixed(3)} trieu ty`);
  console.log(`  P/E VNINDEX ${I.pe[D].toFixed(2)} | tong von hoa / tong LN (ca ma lo) ${(sc / e2).toFixed(2)} | chi ma co lai ${(c1 / e1).toFixed(2)} | von hoa tat ca / LN ma co lai ${(sc / e1).toFixed(2)}`);
  console.log(`  P/B VNINDEX ${I.pb[D].toFixed(2)} | tong von hoa / tong von chu ${(cb / bk).toFixed(2)}`);
}
// ---- tinh ----
/* Ma Vin dang LO thi VNDirect khong tra P/E (VIC 31/12/2021 – 31/10/2022) -> phan loi nhuan cua ma do tinh la 0, P/E ex-Vin giai doan do hoi cao hon thuc.
   P/E, P/B lich su cua VNDirect truoc giua 2022 dung BCTC cong bo SAU ngay do -> dinh 2018, 2021–22 thap hon so tinh dung thoi diem. */
const out = { d: [], vni: [], ex: [], pe: [], pb: [], peV: [], pbV: [], w: [] }; let ex = null, truoc = null;
for (const d of NG) {
  let capV = 0, lnV = 0, vcV = 0; const co = [];
  for (const c of VIN) { const cp = R[c].cap[d]; if (!(cp > 0) || !(R[c].px[d] > 0)) continue;   // chi tinh khi ma DANG niem yet (co gia ngay do) — VPL co dong von hoa cuoi quy tu truoc khi len san
    co.push(c); capV += cp; const pe = R[c].pe[d], pb = R[c].pb[d]; if (pe != null && pe !== 0) lnV += cp / pe; if (pb > 0) vcV += cp / pb; }
  const capI = I.cap[d], lnI = capI / I.pe[d], vcI = capI / I.pb[d];
  if (ex == null) ex = VNI[d];
  else { let sw = 0, swr = 0; for (const c of VIN) { const cp0 = R[c].cap[truoc], p0 = R[c].px[truoc], p1 = R[c].px[d]; if (!(cp0 > 0) || !(p0 > 0) || !(p1 > 0)) continue; const w = cp0 / I.cap[truoc]; sw += w; swr += w * (p1 / p0 - 1); }
    ex *= 1 + ((VNI[d] / VNI[truoc] - 1) - swr) / (1 - sw); }
  out.d.push(d); out.vni.push(+VNI[d].toFixed(2)); out.ex.push(+ex.toFixed(2)); out.w.push(+(capV / capI * 100).toFixed(2));
  out.pe.push(lnI - lnV > 0 ? +((capI - capV) / (lnI - lnV)).toFixed(2) : null); out.pb.push(vcI - vcV > 0 ? +((capI - capV) / (vcI - vcV)).toFixed(3) : null);
  out.peV.push(+I.pe[d].toFixed(2)); out.pbV.push(+I.pb[d].toFixed(3)); truoc = d;
}
const n = out.d.length, L = n - 1; if (n < (THU ? 100 : 2000)) throw new Error('qua it phien: ' + n);
console.log(`\nKET QUA ${out.d[0]} → ${out.d[L]} (${n} phien) | loai: ${VIN.join(', ')}`);
console.log(`  hom nay: VN-Index ${out.vni[L]} | ex-Vin ${out.ex[L]} | ty trong Vin ${out.w[L]}% | P/E ${out.peV[L]} → ex-Vin ${out.pe[L]} | P/B ${out.pbV[L]} → ex-Vin ${out.pb[L]}`);
for (const moc of ['2018-04-09', '2020-03-24', '2021-07-02', '2022-04-04', '2022-11-15', '2025-04-09', '2025-09-05', '2026-06-30']) { const k = out.d.findIndex(x => x >= moc); if (k < 0) continue; console.log(`  ${out.d[k]}: VNI ${out.vni[k]} ex ${out.ex[k]} w ${out.w[k]}% | P/E ${out.peV[k]} → ${out.pe[k]} | P/B ${out.pbV[k]} → ${out.pb[k]}`); }
{ const v = out.pe.map((x, k) => [x, out.d[k]]).filter(x => x[0] != null).sort((a, b) => a[0] - b[0]); console.log('  P/E ex-Vin thap nhat:', v.slice(0, 3).map(x => x.join(' ')).join(' | '), '| cao nhat:', v.slice(-3).map(x => x.join(' ')).join(' | '), '| ngay thieu:', out.pe.filter(x => x == null).length); }
if (THU) process.exit(0);
if (out.pe[L] == null || out.pb[L] == null) throw new Error('thieu P/E / P/B phien cuoi');
fs.writeFileSync('exvin_data.js', 'window.EXVIN=' + JSON.stringify({ asof: out.d[L], tao: new Date().toISOString(), loai: VIN, ...out }) + ';\n');
console.log('ghi exvin_data.js', (fs.statSync('exvin_data.js').size / 1024).toFixed(0), 'KB');
