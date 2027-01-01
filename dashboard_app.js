/* Dashboard Cổ Phiếu VN — HOSE + HNX — dữ liệu sống từ VNDirect + Vietcap IQ */
(function(){
'use strict';
// ================= DỮ LIỆU & TIỆN ÍCH =================
let SUM = window.SUMMARY;
try { const ls = localStorage.getItem('summary_v1'); if (ls) { const p = JSON.parse(ls); if (p && p.rows && p.rows.length > 500 && (p.updated||'') > ((window.SUMMARY&&window.SUMMARY.updated)||'')) { if (!p.tpn && window.SUMMARY.tpn) p.tpn = window.SUMMARY.tpn; if (!p.rows.some(r=>r.watch) && window.SUMMARY.rows.some(r=>r.watch)) { const wm={}; window.SUMMARY.rows.forEach(r=>{ if(r.watch) wm[r.t]=r; }); p.rows.forEach(r=>{ const w=wm[r.t]; if(w){ r.watch=1; r.wrng=w.wrng; r.wdb=w.wdb; r.wgrade=w.wgrade; } }); } SUM = p; } } } catch(e){}
const BO_CUNG = new Set(['DCL','VC3','SSB','KHG','VPI']);
// 24/09/2026 anh Khoa chot: chi con B* — bo B thuong, B!, Weak khoi watchlist (ban phat hanh cu van gui ca nhom do)
SUM.rows.forEach(r=>{ if(BO_CUNG.has(r.t) || (r.watch && !(r.wstar===1 && r.wgrade!=='weak' && !(r.wrng < 5)))) r.watch=0; });   // nen < 5% -> engine ra B!, khong thanh B*
if(SUM.tpn&&SUM.tpn.recent) SUM.tpn.recent=SUM.tpn.recent.filter(x=>!BO_CUNG.has(x.t));
const ROWS = () => SUM.rows;
const byT = {}; SUM.rows.forEach(r => { byT[r.t] = r; r.__pPub = r.p; });
/* Chia/thuong co phieu (GMD 07/10/2026, 3:2): ngay GDKHQ gia tham chieu = gia dong cua da cong bo x k (k ~ 0,67).
   Ban phat hanh truoc khi VNDirect dieu chinh van giu nguong cu (GMD 'dong cua >= 83.00' trong khi tham chieu 52).
   Phat hien bang tham chieu hom nay / gia cong bo -> quy doi nguong gia (x k), nguong KL (/ k), va chu tren man hinh. */
window.__knDC = window.__knDC || {};
function knBuocGia(p, b){ return b === 'HN' || b === 'UP' ? 0.1 : (p < 10 ? 0.01 : (p < 50 ? 0.05 : 0.1)); }
function knChiaTach(code, k){
  if (window.__knDC[code]) return; window.__knDC[code] = k;
  const row = byT[code]; const b = row && row.b;
  const len = x => { const sb = knBuocGia(x, b); return +(Math.ceil(x/sb - 1e-9)*sb).toFixed(2); };
  const g = window.SIGS && window.SIGS.trig && window.SIGS.trig[code];
  if (g) { [0, 2, 5].forEach(i => { if (+g[i] > 0) g[i] = len(g[i]*k); }); [1, 3, 4].forEach(i => { if (+g[i] > 0) g[i] = Math.round(g[i]/k); }); }
  if (row) { if (row.p > 0) row.p = row.p*k; ['hi52', 'lo52'].forEach(f => { if (row[f] > 0) row[f] = row[f]*k; }); if (row.v20 > 0) row.v20 = row.v20/k; }
}
/* Quy doi so tren chu (gia x k, "x triệu cp" / k) cho ma vua chia tach hom nay */
function knQuyDoi(tx, code){
  const k = window.__knDC[code]; if (!k || !tx) return tx;
  const g = window.SIGS && window.SIGS.trig && window.SIGS.trig[code];   // nguong da quy doi + lam tron buoc gia (knChiaTach)
  let t = String(tx);
  if (g && +g[0] > 0 && +g[1] > 0) t = t.replace(/≥ \d+(?:\.\d+)? · KL ≥ \d+(?:\.\d+)? triệu cp/g, '≥ \u0000' + (+g[0]).toFixed(2) + ' · KL ≥ \u0000' + (g[1]/1e6).toFixed(2) + ' triệu cp');
  t = t.replace(/(^|[^\u0000\d.])(\d+(?:\.\d+)?) triệu cp/g, (m, a, x) => a + '\u0000' + (x/k).toFixed(2) + ' triệu cp');
  t = t.replace(/(^|[^\d\u0000.])(\d+\.\d{2})(?![\d%])/g, (m, a, x) => a + (x*k).toFixed(2)).replace(/\u0000/g, '');
  return t + ' (đã quy đổi theo chia cổ phiếu hôm nay)';
}
// ==== Ma chi xem chart (KHONG vao ro tin hieu, khong sinh deal) ====
const XTRA = {};
[['VNINDEX','Chỉ số VN-Index'],['VN30','Chỉ số VN30'],['VN100','Chỉ số VN100'],['HNX','Chỉ số HNX-Index'],['HNX30','Chỉ số HNX30'],['UPCOM','Chỉ số UPCoM-Index'],['VNXALL','Chỉ số VNX Allshare']].forEach(x => { XTRA[x[0]] = {t:x[0], b:'IX', n:x[1]}; });
const XALL = () => ROWS().concat(Object.keys(XTRA).map(k => XTRA[k]));
const XROW = k => byT[k] || XTRA[k] || null;
const BRD = b => b === 'IX' ? 'CHỈ SỐ' : (b === 'UP' ? 'UPCOM' : (b === 'HN' ? 'HNX' : 'HOSE'));
const SEC_MAP={"DMX":"Bán lẻ","VBB":"Ngân hàng","BVB":"Ngân hàng","LPS":"Dịch vụ tài chính","GDA":"Kim loại công nghiệp","BMJ":"Khai thác mỏ","HIO":"Điện lực","ECO":"Hóa chất","DSH":"","DVV":"","AMY":"","KOS":"Dịch vụ Đầu tư Bất Động Sản","PIC":"Điện lực","SZC":"Dịch vụ Đầu tư Bất Động Sản","MKV":"Dược phẩm & công nghệ sinh học","VDS":"Dịch vụ tài chính","SBV":"Xây dựng & Vật liệu","GDW":"Ga, nước & dịch vụ công cộng gia dụng","GSP":"Ga, nước & dịch vụ công cộng gia dụng","SD9":"Xây dựng & Vật liệu","TET":"Hàng hóa cá nhân","IDJ":"Dịch vụ Đầu tư Bất Động Sản","CII":"Dịch vụ Đầu tư Bất Động Sản","DMC":"Dụng cụ & dịch vụ y tế","S99":"Xây dựng & Vật liệu","VPH":"Dịch vụ Đầu tư Bất Động Sản","HCM":"Dịch vụ tài chính","MHC":"Giao thông công nghiệp","HHC":"Sản xuất thực phẩm","VTC":"Viễn thông cố định","MIG":"Bảo hiểm phi nhân thọ","HUT":"Xây dựng & Vật liệu","NKG":"Kim loại công nghiệp","SVN":"Xây dựng & Vật liệu","SED":"Bán lẻ","HDA":"Xây dựng & Vật liệu","NTH":"Điện lực","PHC":"Xây dựng & Vật liệu","VVS":"Ôtô & phụ tùng ôtô","TBC":"Điện lực","SFN":"Công nghiệp tổng hợp","RCL":"Dịch vụ Đầu tư Bất Động Sản","HAT":"Đồ uống","SMN":"Bán lẻ","PMS":"Công nghiệp cơ khí ","FIR":"Dịch vụ Đầu tư Bất Động Sản","PHN":"Dụng cụ điện & Điện tử","ILB":"Giao thông công nghiệp","ANV":"Sản xuất thực phẩm","HID":"Xây dựng & Vật liệu","WSS":"Dịch vụ tài chính","MCF":"Sản xuất thực phẩm","VMC":"Xây dựng & Vật liệu","SGD":"Truyền thông","CRE":"Dịch vụ Đầu tư Bất Động Sản","VBC":"Công nghiệp tổng hợp","PMC":"Dược phẩm & công nghệ sinh học","HTV":"Giao thông công nghiệp","VID":"Sản xuất giấy & Trồng rừng","MSB":"Ngân hàng","MEL":"Kim loại công nghiệp","GAS":"Ga, nước & dịch vụ công cộng gia dụng","HPX":"Dịch vụ Đầu tư Bất Động Sản","MSN":"Sản xuất thực phẩm","DHA":"Xây dựng & Vật liệu","VTZ":"Hàng hóa cá nhân","SAF":"Sản xuất thực phẩm","DRH":"Dịch vụ Đầu tư Bất Động Sản","VE4":"Xây dựng & Vật liệu","VTB":"Hàng hóa giải trí","MWG":"Bán lẻ","VNS":"Du lịch & Giải trí","L14":"Xây dựng & Vật liệu","CKV":"Dụng cụ & công nghệ phần cứng","TV4":"Xây dựng & Vật liệu","L40":"Xây dựng & Vật liệu","DAT":"Công nghiệp tổng hợp","PAC":"Dụng cụ điện & Điện tử","SHI":"Hàng gia dụng","SSI":"Dịch vụ tài chính","ABS":"Hóa chất","VCM":"Dịch vụ hỗ trợ","THS":"Ga, nước & dịch vụ công cộng gia dụng","GKM":"Xây dựng & Vật liệu","TNI":"Kim loại công nghiệp","HKT":"Sản xuất thực phẩm","ACL":"Sản xuất thực phẩm","HHP":"Sản xuất giấy & Trồng rừng","SPC":"Hóa chất","AMC":"Khai thác mỏ","TPP":"Công nghiệp tổng hợp","CVT":"Xây dựng & Vật liệu","PGC":"Ga, nước & dịch vụ công cộng gia dụng","BKG":"Sản xuất giấy & Trồng rừng","PTD":"Xây dựng & Vật liệu","TNH":"Dụng cụ & dịch vụ y tế","PVD":"Dụng cụ, dịch vụ & Phân phối Dầu","HLC":"Khai thác mỏ","DST":"Bán lẻ","HAH":"Giao thông công nghiệp","PVS":"Dụng cụ, dịch vụ & Phân phối Dầu","CIG":"Dịch vụ Đầu tư Bất Động Sản","AAN":"","KBC":"Dịch vụ Đầu tư Bất Động Sản","VNM":"Sản xuất thực phẩm","CAN":"Sản xuất thực phẩm","VE1":"Xây dựng & Vật liệu","PIT":"Sản xuất thực phẩm","PPE":"Dịch vụ hỗ trợ","VC6":"Xây dựng & Vật liệu","ASP":"Ga, nước & dịch vụ công cộng gia dụng","HDC":"Dịch vụ Đầu tư Bất Động Sản","QNP":"Giao thông công nghiệp","FTS":"Dịch vụ tài chính","VFS":"Dịch vụ tài chính","HUB":"Xây dựng & Vật liệu","LCD":"Dụng cụ điện & Điện tử","ANT":"Sản xuất thực phẩm","CST":"Khai thác mỏ","ACB":"Ngân hàng","LHC":"Xây dựng & Vật liệu","FID":"Bán lẻ","CTP":"Sản xuất thực phẩm","VCG":"Dịch vụ Đầu tư Bất Động Sản","HTN":"Xây dựng & Vật liệu","VGP":"Giao thông công nghiệp","SRF":"Công nghiệp cơ khí ","KST":"Dụng cụ & công nghệ phần cứng","BAX":"Dịch vụ Đầu tư Bất Động Sản","BIC":"Bảo hiểm phi nhân thọ","KHG":"Dịch vụ Đầu tư Bất Động Sản","BHN":"Đồ uống","LM8":"Công nghiệp cơ khí ","PSD":"Dụng cụ & công nghệ phần cứng","SDC":"Xây dựng & Vật liệu","TVD":"Khai thác mỏ","SKG":"Giao thông công nghiệp","GMD":"Giao thông công nghiệp","HAD":"Đồ uống","C32":"Xây dựng & Vật liệu","PTS":"Giao thông công nghiệp","VIX":"Dịch vụ tài chính","DBD":"Dược phẩm & công nghệ sinh học","ORS":"Dịch vụ tài chính","SC5":"Xây dựng & Vật liệu","NAB":"Ngân hàng","DXS":"Dịch vụ Đầu tư Bất Động Sản","PMG":"Ga, nước & dịch vụ công cộng gia dụng","HLD":"Xây dựng & Vật liệu","PVB":"Dụng cụ, dịch vụ & Phân phối Dầu","VC9":"Xây dựng & Vật liệu","BMI":"Bảo hiểm phi nhân thọ","VCS":"Xây dựng & Vật liệu","BED":"Bán lẻ","DIH":"Dịch vụ Đầu tư Bất Động Sản","HMR":"Xây dựng & Vật liệu","CTT":"Công nghiệp cơ khí ","PJT":"Giao thông công nghiệp","TCR":"Xây dựng & Vật liệu","HEV":"Truyền thông","VTV":"Xây dựng & Vật liệu","UIC":"Xây dựng & Vật liệu","PGT":"Giao thông công nghiệp","TFC":"Sản xuất thực phẩm","GDT":"Hàng gia dụng","TLD":"Xây dựng & Vật liệu","SIP":"Dịch vụ Đầu tư Bất Động Sản","TCL":"Giao thông công nghiệp","HDB":"Ngân hàng","TN1":"Dịch vụ Đầu tư Bất Động Sản","GVR":"Hóa chất","SGR":"Dịch vụ Đầu tư Bất Động Sản","BMP":"Xây dựng & Vật liệu","DSN":"Du lịch & Giải trí","BBS":"Công nghiệp tổng hợp","MCO":"Xây dựng & Vật liệu","LDP":"Dược phẩm & công nghệ sinh học","DVP":"Giao thông công nghiệp","BAF":"Sản xuất thực phẩm","VTP":"Giao thông công nghiệp","BTT":"Bán lẻ","DPR":"Hóa chất","PRE":"Bảo hiểm phi nhân thọ","NHT":"Hàng hóa giải trí","ACC":"Xây dựng & Vật liệu","FRT":"Bán lẻ","NFC":"Hóa chất","LSS":"Sản xuất thực phẩm","BWE":"Ga, nước & dịch vụ công cộng gia dụng","AMV":"Dụng cụ & dịch vụ y tế","PCT":"Giao thông công nghiệp","PPS":"Dụng cụ điện & Điện tử","CLL":"Giao thông công nghiệp","GEL":"","NBC":"Khai thác mỏ","DGC":"Hóa chất","AGR":"Dịch vụ tài chính","VPB":"Ngân hàng","REE":"Ga, nước & dịch vụ công cộng gia dụng","SD5":"Xây dựng & Vật liệu","CTD":"Xây dựng & Vật liệu","DTT":"Hóa chất","SJD":"Điện lực","NO1":"Xây dựng & Vật liệu","VIF":"Sản xuất giấy & Trồng rừng","PSC":"Giao thông công nghiệp","HMH":"Giao thông công nghiệp","PLP":"Khai thác mỏ","TIG":"Dịch vụ Đầu tư Bất Động Sản","CAR":"Dịch vụ hỗ trợ","V12":"Xây dựng & Vật liệu","TDC":"Xây dựng & Vật liệu","DNC":"Xây dựng & Vật liệu","KMR":"Hàng hóa cá nhân","TVB":"Dịch vụ tài chính","KSF":"Xây dựng & Vật liệu","CCR":"Giao thông công nghiệp","RYG":"Xây dựng & Vật liệu","SSC":"Sản xuất thực phẩm","PGI":"Bảo hiểm phi nhân thọ","CTR":"Viễn thông cố định","VLA":"Phần mềm & Dịch vụ máy tính","KSV":"Khai thác mỏ","EVG":"Xây dựng & Vật liệu","PET":"Bán lẻ","TV3":"Xây dựng & Vật liệu","TA9":"Xây dựng & Vật liệu","SJS":"Dịch vụ Đầu tư Bất Động Sản","SGC":"Sản xuất thực phẩm","SJE":"Xây dựng & Vật liệu","KHS":"Sản xuất thực phẩm","MDC":"Khai thác mỏ","TCO":"Giao thông công nghiệp","PCE":"Hóa chất","SZL":"Dịch vụ Đầu tư Bất Động Sản","VMD":"Bán lẻ thực phẩm & thuốc","SMT":"Dụng cụ & công nghệ phần cứng","DCL":"Dược phẩm & công nghệ sinh học","SHP":"Điện lực","LIX":"Hàng gia dụng","KMT":"Kim loại công nghiệp","VSM":"Giao thông công nghiệp","NSH":"Kim loại công nghiệp","DTG":"Dược phẩm & công nghệ sinh học","EID":"Truyền thông","MVB":"Khai thác mỏ","PC1":"Xây dựng & Vật liệu","HVT":"Hóa chất","CKG":"Dịch vụ Đầu tư Bất Động Sản","NCT":"Giao thông công nghiệp","TD6":"Khai thác mỏ","HTL":"Công nghiệp cơ khí ","BSI":"Dịch vụ tài chính","DL1":"Giao thông công nghiệp","PDB":"Xây dựng & Vật liệu","YEG":"Truyền thông","ASG":"Giao thông công nghiệp","HSL":"Sản xuất thực phẩm","PIA":"Phần mềm & Dịch vụ máy tính","HHS":"Ôtô & phụ tùng ôtô","HNA":"Điện lực","DQC":"Dụng cụ điện & Điện tử","VPX":"Dịch vụ tài chính","HHV":"Giao thông công nghiệp","GEX":"Dụng cụ điện & Điện tử","PSE":"Hóa chất","ATS":"Du lịch & Giải trí","TVC":"Dịch vụ tài chính","ADS":"Hóa chất","CCL":"Dịch vụ Đầu tư Bất Động Sản","CTG":"Ngân hàng","GIC":"Giao thông công nghiệp","VOS":"Giao thông công nghiệp","SVC":"Bán lẻ","SGT":"Phần mềm & Dịch vụ máy tính","VPI":"Dịch vụ Đầu tư Bất Động Sản","BVH":"Bảo hiểm phi nhân thọ","IMP":"Dược phẩm & công nghệ sinh học","LBE":"Truyền thông","CMV":"Bán lẻ","NT2":"Điện lực","MBG":"Xây dựng & Vật liệu","PPT":"Ga, nước & dịch vụ công cộng gia dụng","CEO":"Dịch vụ Đầu tư Bất Động Sản","SSB":"Ngân hàng","IDI":"Sản xuất thực phẩm","KLB":"Ngân hàng","EBS":"Bán lẻ","DC2":"Xây dựng & Vật liệu","ACG":"Hàng gia dụng","TRC":"Hóa chất","SVT":"Truyền thông","LCG":"Xây dựng & Vật liệu","LDG":"Dịch vụ Đầu tư Bất Động Sản","LHG":"Dịch vụ Đầu tư Bất Động Sản","PV2":"Dịch vụ tài chính","HVH":"Hàng hóa giải trí","BCC":"Xây dựng & Vật liệu","PSI":"Dịch vụ tài chính","SMB":"Đồ uống","FCN":"Xây dựng & Vật liệu","CLC":"Thuốc lá","HAR":"Dịch vụ Đầu tư Bất Động Sản","TPB":"Ngân hàng","NTL":"Dịch vụ Đầu tư Bất Động Sản","VCB":"Ngân hàng","ECI":"Truyền thông","KTS":"Sản xuất thực phẩm","TTA":"Điện lực","C69":"Xây dựng & Vật liệu","HMC":"Kim loại công nghiệp","HPA":"","BNA":"Bán lẻ thực phẩm & thuốc","YBM":"Hóa chất","TCB":"Ngân hàng","DSE":"Dịch vụ tài chính","VDL":"Đồ uống","ALT":"Truyền thông","PSW":"Hóa chất","SBT":"Sản xuất thực phẩm","PGD":"Ga, nước & dịch vụ công cộng gia dụng","MSH":"Hàng hóa cá nhân","JVC":"Dụng cụ & dịch vụ y tế","LAF":"Sản xuất thực phẩm","GLT":"Dụng cụ điện & Điện tử","LIG":"Xây dựng & Vật liệu","UNI":"Dịch vụ Đầu tư Bất Động Sản","ST8":"Dụng cụ & công nghệ phần cứng","TIX":"Dịch vụ Đầu tư Bất Động Sản","BRC":"Hóa chất","PVT":"Giao thông công nghiệp","S4A":"Điện lực","SBG":"Công nghiệp tổng hợp","INN":"Truyền thông","OGC":"Dịch vụ Đầu tư Bất Động Sản","HU1":"Xây dựng & Vật liệu","VPD":"Điện lực","TDM":"Ga, nước & dịch vụ công cộng gia dụng","LBM":"Xây dựng & Vật liệu","VAB":"Ngân hàng","NBB":"Dịch vụ Đầu tư Bất Động Sản","NDX":"Xây dựng & Vật liệu","SZB":"Dịch vụ Đầu tư Bất Động Sản","HDG":"Dịch vụ Đầu tư Bất Động Sản","BTW":"Ga, nước & dịch vụ công cộng gia dụng","ITQ":"Kim loại công nghiệp","SFI":"Giao thông công nghiệp","VSC":"Giao thông công nghiệp","SHB":"Ngân hàng","VTH":"Dụng cụ & công nghệ phần cứng","DTD":"Xây dựng & Vật liệu","DAE":"Truyền thông","NHA":"Xây dựng & Vật liệu","MDG":"Xây dựng & Vật liệu","VCA":"Kim loại công nghiệp","SEB":"Điện lực","DHM":"Khai thác mỏ","TJC":"Giao thông công nghiệp","IPA":"Dịch vụ tài chính","CX8":"Xây dựng & Vật liệu","VMS":"Giao thông công nghiệp","PDN":"Giao thông công nghiệp","QHD":"Xây dựng & Vật liệu","VIC":"Dịch vụ Đầu tư Bất Động Sản","AAA":"Công nghiệp tổng hợp","SAM":"Dụng cụ & công nghệ phần cứng","TDH":"Dịch vụ Đầu tư Bất Động Sản","DRC":"Ôtô & phụ tùng ôtô","ADC":"Truyền thông","SMA":"Công nghiệp tổng hợp","HQC":"Dịch vụ Đầu tư Bất Động Sản","PEN":"Xây dựng & Vật liệu","NBP":"Điện lực","DCM":"Hóa chất","VFG":"Hóa chất","ICG":"Xây dựng & Vật liệu","NVL":"Dịch vụ Đầu tư Bất Động Sản","SAB":"Đồ uống","CLH":"Xây dựng & Vật liệu","AAM":"Sản xuất thực phẩm","RAL":"Dụng cụ điện & Điện tử","IDV":"Dịch vụ Đầu tư Bất Động Sản","SJ1":"Sản xuất thực phẩm","WCS":"Du lịch & Giải trí","EIB":"Ngân hàng","BFC":"Hóa chất","VC2":"Xây dựng & Vật liệu","AFX":"Sản xuất thực phẩm","SDG":"Công nghiệp tổng hợp","THT":"Khai thác mỏ","PTI":"Bảo hiểm phi nhân thọ","MCC":"Xây dựng & Vật liệu","TSC":"Sản xuất thực phẩm","POW":"Điện lực","TDG":"Sản xuất dầu khí","TCT":"Du lịch & Giải trí","CTS":"Dịch vụ tài chính","TTH":"Bán lẻ","S55":"Xây dựng & Vật liệu","NNC":"Xây dựng & Vật liệu","TLG":"Hàng gia dụng","TTT":"Du lịch & Giải trí","VNC":"Dịch vụ hỗ trợ","ELC":"Phần mềm & Dịch vụ máy tính","DBT":"Dược phẩm & công nghệ sinh học","CNG":"Ga, nước & dịch vụ công cộng gia dụng","SGN":"Giao thông công nghiệp","ADG":"Truyền thông","VPG":"Khai thác mỏ","HTC":"Bán lẻ","CMX":"Sản xuất thực phẩm","CSV":"Hóa chất","ITC":"Dịch vụ Đầu tư Bất Động Sản","SCR":"Dịch vụ Đầu tư Bất Động Sản","DIG":"Dịch vụ Đầu tư Bất Động Sản","SRC":"Ôtô & phụ tùng ôtô","VHM":"Dịch vụ Đầu tư Bất Động Sản","CTI":"Xây dựng & Vật liệu","PGN":"Hóa chất","VJC":"Du lịch & Giải trí","OCB":"Ngân hàng","NAV":"Xây dựng & Vật liệu","KDH":"Dịch vụ Đầu tư Bất Động Sản","CET":"Hóa chất","MST":"Xây dựng & Vật liệu","FIT":"Dịch vụ Đầu tư Bất Động Sản","MIC":"Khai thác mỏ","NVB":"Ngân hàng","HPG":"Kim loại công nghiệp","DP3":"Dược phẩm & công nghệ sinh học","DHP":"Dụng cụ điện & Điện tử","VGC":"Dịch vụ Đầu tư Bất Động Sản","PVP":"Giao thông công nghiệp","TSA":"Xây dựng & Vật liệu","TRA":"Dược phẩm & công nghệ sinh học","CMS":"Dịch vụ hỗ trợ","CCI":"Bán lẻ","SRA":"Phần mềm & Dịch vụ máy tính","HT1":"Xây dựng & Vật liệu","HCD":"Xây dựng & Vật liệu","CIA":"Giao thông công nghiệp","VNT":"Giao thông công nghiệp","HSG":"Kim loại công nghiệp","FPT":"Phần mềm & Dịch vụ máy tính","CMC":"Xây dựng & Vật liệu","VND":"Dịch vụ tài chính","SMC":"Kim loại công nghiệp","GMA":"Xây dựng & Vật liệu","DTA":"Dịch vụ Đầu tư Bất Động Sản","SLS":"Sản xuất thực phẩm","TIP":"Quỹ đầu tư Bất Động Sản","THG":"Xây dựng & Vật liệu","TTF":"Hàng gia dụng","FDC":"Dịch vụ Đầu tư Bất Động Sản","OCH":"Dịch vụ Đầu tư Bất Động Sản","L18":"Xây dựng & Vật liệu","CAP":"Sản xuất giấy & Trồng rừng","TYA":"Dụng cụ & công nghệ phần cứng","DTK":"Điện lực","PVG":"Ga, nước & dịch vụ công cộng gia dụng","EVS":"Dịch vụ tài chính","DGW":"Bán lẻ","GEE":"Dụng cụ điện & Điện tử","DTL":"Kim loại công nghiệp","VIG":"Dịch vụ tài chính","PVI":"Bảo hiểm phi nhân thọ","TTE":"Điện lực","QST":"Bán lẻ","TNT":"Dịch vụ Đầu tư Bất Động Sản","VPS":"Hóa chất","DC4":"Xây dựng & Vật liệu","CTB":"Công nghiệp cơ khí ","TNG":"Hàng hóa cá nhân","VHC":"Sản xuất thực phẩm","PLX":"Sản xuất dầu khí","BSR":"Sản xuất dầu khí","X20":"Hàng hóa cá nhân","CSM":"Ôtô & phụ tùng ôtô","VNR":"Bảo hiểm phi nhân thọ","ABT":"Sản xuất thực phẩm","KDM":"Xây dựng & Vật liệu","SHN":"Xây dựng & Vật liệu","ARM":"Dịch vụ hỗ trợ","GMH":"Xây dựng & Vật liệu","MBS":"Dịch vụ tài chính","NAF":"Đồ uống","TLH":"Kim loại công nghiệp","VTO":"Giao thông công nghiệp","OPC":"Dược phẩm & công nghệ sinh học","NTP":"Xây dựng & Vật liệu","TMX":"Xây dựng & Vật liệu","TV2":"Dịch vụ hỗ trợ","VC1":"Xây dựng & Vật liệu","GIL":"Hàng hóa cá nhân","IJC":"Xây dựng & Vật liệu","TCI":"Dịch vụ tài chính","VHL":"Xây dựng & Vật liệu","BXH":"Công nghiệp tổng hợp","VTJ":"Thuốc lá","HRC":"Hóa chất","HCT":"Giao thông công nghiệp","LGL":"Dịch vụ Đầu tư Bất Động Sản","DSC":"Dịch vụ tài chính","MAC":"Công nghiệp cơ khí ","PTL":"Xây dựng & Vật liệu","VCF":"Đồ uống","AAT":"Hàng hóa cá nhân","VNF":"Giao thông công nghiệp","VRE":"Dịch vụ Đầu tư Bất Động Sản","TPC":"Công nghiệp tổng hợp","DVM":"Dược phẩm & công nghệ sinh học","ITD":"Phần mềm & Dịch vụ máy tính","VCI":"Dịch vụ tài chính","PMB":"Hóa chất","CLM":"Dịch vụ hỗ trợ","HTG":"Hàng hóa cá nhân","THB":"Đồ uống","NET":"Hàng gia dụng","PPC":"Điện lực","PGS":"Ga, nước & dịch vụ công cộng gia dụng","TCM":"Hàng hóa cá nhân","SCS":"Giao thông công nghiệp","BCM":"Dịch vụ Đầu tư Bất Động Sản","DS3":"Giao thông công nghiệp","MCP":"Công nghiệp tổng hợp","D2D":"Dịch vụ Đầu tư Bất Động Sản","PLC":"Hóa chất","KSB":"Khai thác mỏ","VRC":"Dịch vụ Đầu tư Bất Động Sản","VNL":"Giao thông công nghiệp","PTC":"Xây dựng & Vật liệu","SFG":"Hóa chất","TVS":"Dịch vụ tài chính","SDN":"Xây dựng & Vật liệu","C47":"Xây dựng & Vật liệu","CDN":"Giao thông công nghiệp","CRV":"","STB":"Ngân hàng","NTC":"Dịch vụ Đầu tư Bất Động Sản","CDC":"Xây dựng & Vật liệu","VCK":"Dịch vụ tài chính","V21":"Xây dựng & Vật liệu","AME":"Dụng cụ điện & Điện tử","CMG":"Phần mềm & Dịch vụ máy tính","BTP":"Điện lực","TMS":"Giao thông công nghiệp","PGV":"Điện lực","TDP":"Hóa chất","HCC":"Xây dựng & Vật liệu","DHT":"Dược phẩm & công nghệ sinh học","DAD":"Bán lẻ","NHH":"Hóa chất","VPL":"","NAG":"Hàng hóa giải trí","CSC":"Dịch vụ Đầu tư Bất Động Sản","PRC":"Giao thông công nghiệp","MCH":"Sản xuất thực phẩm","VE3":"Xây dựng & Vật liệu","CLW":"Ga, nước & dịch vụ công cộng gia dụng","TTL":"Xây dựng & Vật liệu","TDW":"Ga, nước & dịch vụ công cộng gia dụng","BTS":"Xây dựng & Vật liệu","TMB":"Khai thác mỏ","NDN":"Dịch vụ Đầu tư Bất Động Sản","SHA":"Hàng gia dụng","PTX":"Sản xuất dầu khí","HAS":"Xây dựng & Vật liệu","APS":"Dịch vụ tài chính","CCC":"Hàng gia dụng","SSM":"Xây dựng & Vật liệu","TCX":"Dịch vụ tài chính","PNJ":"Bán lẻ","BPC":"Công nghiệp tổng hợp","PMP":"Công nghiệp tổng hợp","GEG":"Điện lực","DNP":"Xây dựng & Vật liệu","HAG":"Sản xuất thực phẩm","BCF":"Sản xuất thực phẩm","HBS":"Dịch vụ tài chính","TMP":"Điện lực","HOM":"Xây dựng & Vật liệu","PDV":"Giao thông công nghiệp","LGC":"Xây dựng & Vật liệu","TDT":"Hàng hóa cá nhân","KDC":"Sản xuất thực phẩm","DRL":"Điện lực","PNC":"Bán lẻ","TVT":"Hàng hóa cá nhân","PBP":"Công nghiệp tổng hợp","SCG":"Xây dựng & Vật liệu","NAP":"Giao thông công nghiệp","VNG":"Du lịch & Giải trí","ABR":"Ga, nước & dịch vụ công cộng gia dụng","VC7":"Xây dựng & Vật liệu","STP":"Công nghiệp tổng hợp","CJC":"Công nghiệp cơ khí ","AGG":"Dịch vụ Đầu tư Bất Động Sản","BKC":"Khai thác mỏ","HVN":"Du lịch & Giải trí","ADP":"Xây dựng & Vật liệu","STC":"Truyền thông","HII":"Khai thác mỏ","API":"Dịch vụ tài chính","CAG":"Giao thông công nghiệp","IVS":"Dịch vụ tài chính","CRC":"Bán lẻ","APH":"Hóa chất","LAS":"Hóa chất","GHC":"Xây dựng & Vật liệu","GMX":"Xây dựng & Vật liệu","VSA":"Giao thông công nghiệp","VCC":"Xây dựng & Vật liệu","GTA":"Hàng gia dụng","AST":"Bán lẻ","POT":"Dụng cụ & công nghệ phần cứng","DLG":"Hàng gia dụng","DXV":"Xây dựng & Vật liệu","SHE":"Dụng cụ điện & Điện tử","PDR":"Dịch vụ Đầu tư Bất Động Sản","VIP":"Giao thông công nghiệp","DAH":"Du lịch & Giải trí","BVS":"Dịch vụ tài chính","TCD":"Xây dựng & Vật liệu","EVE":"Hàng gia dụng","QTC":"Xây dựng & Vật liệu","FMC":"Sản xuất thực phẩm","BCE":"Xây dựng & Vật liệu","ASM":"Dịch vụ Đầu tư Bất Động Sản","DPM":"Hóa chất","L10":"Xây dựng & Vật liệu","THD":"Xây dựng & Vật liệu","MBB":"Ngân hàng","HAP":"Sản xuất giấy & Trồng rừng","STG":"Giao thông công nghiệp","VIB":"Ngân hàng","VDP":"Dược phẩm & công nghệ sinh học","VSI":"Xây dựng & Vật liệu","NSC":"Sản xuất thực phẩm","MZG":"Sản xuất giấy & Trồng rừng","SHS":"Dịch vụ tài chính","SGH":"Du lịch & Giải trí","TTC":"Xây dựng & Vật liệu","PVC":"Dụng cụ, dịch vụ & Phân phối Dầu","KSD":"Hàng hóa cá nhân","BMC":"Khai thác mỏ","STK":"Hàng hóa cá nhân","VIT":"Xây dựng & Vật liệu","NHC":"Xây dựng & Vật liệu","D11":"Dịch vụ Đầu tư Bất Động Sản","CPC":"Hóa chất","TOT":"Giao thông công nghiệp","INC":"Dịch vụ hỗ trợ","SFC":"Bán lẻ","FCM":"Khai thác mỏ","PAN":"Sản xuất thực phẩm","TMT":"Ôtô & phụ tùng ôtô","DPG":"Xây dựng & Vật liệu","VC3":"Xây dựng & Vật liệu","TNC":"Hóa chất","TCH":"Dịch vụ Đầu tư Bất Động Sản","TKU":"Kim loại công nghiệp","SCI":"Xây dựng & Vật liệu","BAB":"Ngân hàng","NLG":"Dịch vụ Đầu tư Bất Động Sản","HGM":"Khai thác mỏ","QCG":"Dịch vụ Đầu tư Bất Động Sản","SVD":"Hàng hóa cá nhân","TSB":"Dụng cụ điện & Điện tử","COM":"Bán lẻ","SPM":"Dược phẩm & công nghệ sinh học","LPB":"Ngân hàng","DHG":"Dược phẩm & công nghệ sinh học","MED":"Dược phẩm & công nghệ sinh học","ONE":"Dụng cụ & công nghệ phần cứng","ICT":"Dụng cụ & công nghệ phần cứng","PPP":"Dược phẩm & công nghệ sinh học","KKC":"Kim loại công nghiệp","MCM":"Sản xuất thực phẩm","DXG":"Dịch vụ Đầu tư Bất Động Sản","TEG":"Sản xuất giấy & Trồng rừng","MAS":"Giao thông công nghiệp","BCG":"Dịch vụ hỗ trợ","DBC":"Sản xuất thực phẩm","CTF":"Bán lẻ","EVF":"Dịch vụ tài chính","PCH":"Xây dựng & Vật liệu","KHP":"Điện lực","SBA":"Điện lực","TXM":"Xây dựng & Vật liệu","NVT":"Dịch vụ Đầu tư Bất Động Sản","BID":"Ngân hàng","PHR":"Hóa chất","VHE":"Bán lẻ thực phẩm & thuốc","NST":"Thuốc lá","APG":"Dịch vụ tài chính","PTB":"Xây dựng & Vật liệu","NRC":"Dịch vụ Đầu tư Bất Động Sản","HAX":"Bán lẻ","HTI":"Xây dựng & Vật liệu","HJS":"Điện lực","CHP":"Điện lực","NBW":"Ga, nước & dịch vụ công cộng gia dụng","DXP":"Giao thông công nghiệp","TMC":"Bán lẻ","TAL":"Dịch vụ Đầu tư Bất Động Sản","IDC":"Dịch vụ Đầu tư Bất Động Sản","SAV":"Hàng gia dụng","VSH":"Điện lực","VGS":"Kim loại công nghiệp","SDU":"Dịch vụ Đầu tư Bất Động Sản","PJC":"Giao thông công nghiệp","DHC":"Sản xuất giấy & Trồng rừng","PPY":"Dụng cụ, dịch vụ & Phân phối Dầu"};
const YTD0={"KOS":38.6,"PIC":16.4,"SZC":29.1,"MKV":15.3,"VDS":16.6,"SBV":7.78,"GDW":34.93,"GSP":10.5,"SD9":10.71,"TET":33.19,"IDJ":4.9,"CII":21.0,"DMC":59.7,"S99":9.1,"VPH":3.94,"HCM":21.39,"MHC":11.9,"HHC":149.7,"VTC":11.54,"MIG":17.45,"HUT":15.5,"NKG":13.23,"SVN":2.8,"SED":18.28,"HDA":5.55,"NTH":55.04,"PHC":4.93,"VVS":38.75,"TBC":33.94,"SFN":20.92,"RCL":12.18,"HAT":31.0,"SMN":10.04,"PMS":31.38,"FIR":7.24,"PHN":59.03,"ILB":22.5,"ANV":25.35,"HID":5.85,"WSS":6.6,"MCF":6.84,"VMC":5.8,"SGD":19.6,"CRE":8.45,"VBC":19.2,"PMC":168.18,"HTV":12.2,"VID":4.83,"MSB":12.3,"MEL":6.3,"GAS":77.4,"HPX":4.83,"MSN":76.8,"DHA":68.1,"VTZ":19.4,"SAF":49.58,"DRH":2.21,"VE4":260.0,"VTB":20.1,"MWG":87.4,"VNS":9.25,"L14":28.6,"CKV":15.4,"TV4":15.0,"L40":40.49,"DAT":11.25,"PAC":19.86,"SHI":14.0,"SSI":29.15,"ABS":3.11,"VCM":9.4,"THS":11.49,"GKM":1.7,"TNI":4.95,"HKT":9.91,"ACL":13.7,"HHP":11.2,"SPC":7.8,"AMC":12.12,"TPP":10.6,"CVT":29.0,"PGC":12.33,"BKG":2.83,"PTD":7.4,"TNH":11.6,"PVD":29.1,"HLC":13.2,"DST":9.1,"HAH":57.8,"PVS":35.5,"CIG":8.3,"AAN":12.77,"KBC":34.7,"VNM":58.39,"CAN":31.0,"VE1":3.4,"PIT":6.51,"PPE":12.8,"VC6":17.88,"ASP":4.83,"HDC":19.35,"QNP":27.91,"FTS":28.36,"VFS":13.83,"HUB":15.3,"LCD":19.6,"ANT":35.42,"CST":11.94,"ACB":20.68,"LHC":57.86,"FID":1.8,"CTP":7.0,"VCG":22.15,"HTN":8.55,"VGP":27.5,"SRF":8.3,"KST":13.2,"BAX":32.98,"BIC":22.4,"KHG":6.85,"BHN":31.95,"LM8":16.0,"PSD":15.7,"SDC":5.51,"TVD":9.3,"SKG":9.45,"GMD":58.89,"HAD":14.5,"C32":10.5,"PTS":9.71,"VIX":17.73,"DBD":48.65,"ORS":13.0,"SC5":15.1,"NAB":11.83,"DXS":8.94,"PMG":7.35,"HLD":24.8,"PVB":36.8,"VC9":3.7,"BMI":17.3,"VCS":40.2,"BED":23.88,"DIH":9.8,"HMR":11.6,"CTT":27.81,"PJT":9.5,"TCR":2.83,"HEV":8.0,"VTV":14.6,"UIC":57.0,"PGT":7.5,"TFC":51.5,"GDT":18.3,"TLD":8.28,"SIP":48.47,"TCL":31.57,"HDB":28.95,"TN1":13.9,"GVR":25.75,"SGR":18.15,"BMP":165.06,"DSN":41.21,"BBS":12.9,"MCO":6.7,"LDP":11.1,"DVP":62.77,"BAF":30.75,"VTP":70.98,"BTT":36.35,"DPR":36.75,"PRE":21.3,"NHT":8.96,"ACC":13.8,"FRT":145.81,"NFC":56.33,"LSS":8.53,"BWE":44.8,"AMV":2.0,"PCT":8.5,"PPS":10.2,"CLL":30.4,"GEL":34.55,"NBC":8.8,"DGC":65.5,"AGR":15.35,"VPB":27.41,"REE":52.03,"SD5":8.11,"CTD":71.05,"DTT":15.31,"SJD":13.95,"NO1":6.42,"VIF":16.0,"PSC":9.79,"HMH":15.18,"PLP":6.08,"TIG":8.5,"CAR":16.5,"V12":10.8,"TDC":10.84,"DNC":48.82,"KMR":2.94,"TVB":8.08,"KSF":67.0,"CCR":11.81,"RYG":10.3,"SSC":30.16,"PGI":18.7,"CTR":83.3,"VLA":8.5,"KSV":108.6,"EVG":7.76,"PET":33.99,"TV3":17.5,"TA9":12.4,"SJS":60.0,"SGC":76.2,"SJE":18.0,"KHS":14.7,"MDC":10.0,"TCO":8.91,"PCE":19.6,"SZL":48.0,"VMD":16.5,"SMT":11.6,"DCL":42.9,"SHP":31.62,"LIX":31.96,"KMT":9.0,"VSM":14.1,"NSH":4.9,"DTG":15.5,"EID":21.72,"MVB":16.2,"PC1":22.9,"HVT":28.5,"CKG":9.72,"NCT":90.5,"TD6":7.1,"HTL":23.0,"BSI":34.32,"DL1":5.1,"PDB":25.45,"YEG":11.17,"ASG":16.9,"HSL":7.02,"PIA":26.5,"HHS":11.8,"HNA":21.5,"DQC":10.4,"VPX":28.3,"HHV":12.5,"GEX":28.28,"PSE":10.6,"ATS":26.8,"TVC":8.6,"ADS":7.07,"CCL":5.54,"CTG":35.5,"GIC":10.78,"VOS":12.5,"SVC":22.0,"SGT":16.2,"VPI":57.5,"BVH":57.3,"IMP":52.1,"LBE":20.83,"CMV":8.39,"NT2":24.35,"MBG":3.1,"PPT":15.3,"CEO":19.94,"SSB":14.27,"IDI":6.81,"KLB":13.05,"EBS":10.83,"DC2":6.32,"ACG":35.45,"TRC":76.7,"SVT":10.85,"LCG":9.34,"LDG":4.25,"LHG":28.7,"PV2":2.6,"HVH":12.0,"BCC":7.6,"PSI":7.7,"SMB":38.83,"FCN":14.25,"CLC":52.23,"HAR":3.93,"TPB":16.6,"NTL":19.3,"VCB":57.1,"ECI":9.5,"KTS":35.7,"TTA":10.65,"C69":12.7,"HMC":10.88,"HPA":40.65,"BNA":7.2,"YBM":10.35,"TCB":34.23,"DSE":21.92,"VDL":9.1,"ALT":13.0,"PSW":7.6,"SBT":23.49,"PGD":24.0,"MSH":31.07,"JVC":5.83,"LAF":16.72,"GLT":19.39,"LIG":4.0,"UNI":8.9,"ST8":4.71,"TIX":39.33,"BRC":12.0,"PVT":17.09,"S4A":31.06,"SBG":12.5,"INN":39.6,"OGC":3.75,"HU1":6.7,"VPD":23.41,"TDM":56.7,"LBM":34.6,"VAB":10.35,"NBB":18.8,"NDX":6.0,"SZB":37.3,"HDG":23.3,"BTW":57.81,"ITQ":2.8,"SFI":24.07,"VSC":19.6,"SHB":15.87,"VTH":8.4,"DTD":13.84,"DAE":12.92,"NHA":15.4,"MDG":26.54,"VCA":8.19,"SEB":45.0,"DHM":5.79,"TJC":8.58,"IPA":17.8,"CX8":9.5,"VMS":27.49,"PDN":111.06,"QHD":47.3,"VIC":173.1,"AAA":7.7,"SAM":7.27,"TDH":4.34,"DRC":14.12,"ADC":17.17,"SMA":8.5,"HQC":2.96,"PEN":8.3,"NBP":7.9,"DCM":33.35,"VFG":48.92,"ICG":16.37,"NVL":12.42,"SAB":46.13,"CLH":18.97,"AAM":6.88,"RAL":90.31,"IDV":23.24,"SJ1":12.45,"WCS":283.3,"EIB":20.95,"BFC":42.8,"VC2":6.1,"AFX":11.95,"SDG":9.3,"THT":7.2,"PTI":31.0,"MCC":13.2,"TSC":3.05,"POW":12.65,"TDG":3.0,"TCT":19.4,"CTS":24.1,"TTH":2.3,"S55":54.44,"NNC":66.0,"TLG":49.07,"TTT":35.1,"VNC":35.3,"ELC":24.35,"DBT":11.3,"CNG":24.45,"SGN":58.9,"ADG":9.0,"VPG":4.96,"HTC":33.08,"CMX":6.25,"CSV":26.8,"ITC":13.75,"SCR":7.39,"DIG":17.3,"SRC":39.48,"VHM":127.69,"CTI":22.1,"PGN":6.2,"VJC":159.61,"OCB":10.22,"NAV":16.48,"KDH":31.9,"CET":9.7,"MST":6.3,"FIT":4.68,"MIC":12.6,"NVB":13.4,"HPG":23.17,"DP3":49.64,"DHP":10.99,"VGC":41.5,"PVP":13.95,"TSA":15.3,"TRA":75.0,"CMS":7.5,"CCI":22.92,"SRA":2.7,"HT1":15.5,"HCD":6.06,"CIA":9.1,"VNT":27.1,"HSG":11.88,"FPT":93.71,"CMC":9.3,"VND":18.18,"SMC":14.0,"GMA":57.0,"DTA":3.98,"SLS":161.9,"TIP":17.7,"THG":39.34,"TTF":3.06,"FDC":16.3,"OCH":6.1,"L18":21.81,"CAP":36.65,"TYA":15.98,"DTK":11.39,"PVG":6.3,"EVS":5.9,"DGW":40.71,"GEE":128.21,"DTL":13.25,"VIG":5.7,"PVI":95.0,"TTE":39.1,"QST":26.56,"TNT":9.24,"VPS":9.27,"DC4":9.36,"CTB":17.0,"TNG":16.96,"VHC":55.5,"PLX":36.3,"BSR":16.25,"X20":13.0,"CSM":13.15,"VNR":20.3,"ABT":66.81,"KDM":23.5,"SHN":4.8,"ARM":24.76,"GMH":7.32,"MBS":20.18,"NAF":38.15,"TLH":4.75,"VTO":10.33,"OPC":22.6,"NTP":50.76,"TMX":8.7,"TV2":33.3,"VC1":12.9,"GIL":13.6,"IJC":10.09,"TCI":9.42,"VHL":11.0,"BXH":18.0,"VTJ":4.0,"HRC":30.05,"HCT":10.8,"LGL":6.17,"DSC":14.5,"MAC":11.53,"PTL":2.8,"VCF":288.0,"AAT":3.29,"VNF":13.09,"VRE":34.38,"TPC":13.25,"DVM":5.7,"ITD":15.06,"VCI":24.61,"PMB":9.9,"CLM":62.62,"HTG":43.3,"THB":9.2,"NET":67.8,"PPC":9.84,"PGS":49.61,"TCM":24.32,"SCS":51.4,"BCM":60.06,"DS3":6.8,"MCP":28.35,"D2D":35.0,"PLC":24.2,"KSB":17.2,"VRC":14.75,"VNL":20.0,"PTC":6.7,"SFG":10.4,"TVS":14.7,"SDN":26.0,"C47":9.7,"CDN":32.28,"CRV":30.0,"STB":57.9,"NTC":155.5,"CDC":16.91,"VCK":30.41,"V21":6.5,"AME":7.4,"CMG":31.68,"BTP":8.99,"TMS":40.0,"PGV":19.45,"TDP":27.8,"HCC":30.4,"DHT":68.1,"DAD":16.76,"NHH":11.55,"VPL":100.0,"NAG":8.2,"CSC":15.85,"PRC":12.2,"MCH":179.99,"VE3":8.6,"CLW":41.26,"TTL":8.7,"TDW":47.4,"BTS":5.4,"TMB":52.18,"NDN":11.2,"SHA":3.96,"PTX":22.29,"HAS":8.2,"APS":7.3,"CCC":11.4,"SSM":5.5,"TCX":37.78,"PNJ":65.04,"BPC":12.3,"PMP":12.5,"GEG":14.14,"DNP":20.2,"HAG":16.85,"BCF":41.4,"HBS":4.4,"TMP":59.8,"HOM":4.9,"PDV":9.69,"LGC":55.5,"TDT":6.35,"KDC":50.78,"DRL":46.4,"PNC":18.65,"TVT":16.5,"PBP":12.8,"SCG":63.9,"NAP":9.96,"VNG":7.54,"ABR":11.9,"VC7":9.21,"STP":7.37,"CJC":21.6,"AGG":14.15,"BKC":20.8,"HVN":24.9,"ADP":21.84,"STC":14.72,"HII":5.55,"API":6.7,"CAG":7.0,"IVS":9.1,"CRC":9.28,"APH":6.34,"LAS":15.5,"GHC":29.1,"GMX":13.79,"VSA":19.5,"VCC":9.1,"GTA":9.59,"AST":61.63,"POT":21.4,"DLG":2.62,"DXV":3.8,"SHE":6.6,"PDR":18.7,"VIP":11.09,"DAH":3.69,"BVS":28.3,"TCD":1.89,"EVE":9.02,"QTC":29.0,"FMC":33.95,"BCE":9.08,"ASM":6.4,"DPM":22.5,"L10":23.66,"THD":30.3,"MBB":25.35,"HAP":7.36,"STG":38.9,"VIB":16.78,"VDP":58.0,"VSI":25.0,"NSC":74.93,"MZG":11.7,"SHS":19.4,"SGH":27.0,"TTC":8.1,"PVC":11.6,"KSD":4.4,"BMC":14.9,"STK":15.45,"VIT":20.68,"NHC":22.0,"D11":11.0,"CPC":16.15,"TOT":13.43,"INC":14.4,"SFC":17.15,"FCM":3.43,"PAN":20.37,"TMT":13.3,"DPG":36.89,"VC3":27.2,"TNC":32.6,"TCH":17.9,"TKU":13.5,"SCI":9.4,"BAB":10.9,"NLG":30.46,"HGM":221.37,"QCG":14.4,"SVD":4.49,"TSB":25.3,"COM":28.98,"SPM":9.5,"LPB":38.27,"DHG":96.99,"MED":25.0,"ONE":7.3,"ICT":18.05,"PPP":19.0,"KKC":6.7,"MCM":25.53,"DXG":14.91,"TEG":6.52,"MAS":38.0,"BCG":2.53,"DBC":23.34,"CTF":18.95,"EVF":10.75,"PCH":18.6,"KHP":11.69,"SBA":27.03,"TXM":4.5,"NVT":7.94,"BID":38.45,"PHR":56.8,"VHE":3.7,"NST":11.7,"APG":10.4,"PTB":37.27,"NRC":5.9,"HAX":10.4,"HTI":21.39,"HJS":26.15,"CHP":28.29,"NBW":31.9,"DXP":10.7,"TMC":7.03,"TAL":35.31,"IDC":36.0,"SAV":11.94,"VSH":43.0,"VGS":24.42,"SDU":17.1,"PJC":25.77,"DHC":30.1,"PPY":9.5};
SUM.rows.forEach(r => {
  r._p0 = r.p;
  r._eps = (r.pe && r.p) ? r.p / r.pe : null;
  r._sh  = (r.cap && r.p) ? r.cap / r.p : null;
  r._bv  = (r.pb && r.p) ? r.p / r.pb : null;
  r.sec  = SEC_MAP[r.t] || '';
  /* REV_FIX (so co dinh chep tay) da bo 25/09/2026: engine co doanh thu ngan hang (isb38) — khong dien so khong co nguon. */
});
function scDerive(r){
  r._peR = r._eps ? r.p / r._eps : r.pe;
  r._pbR = r._bv  ? r.p / r._bv  : r.pb;
  r._capR= r._sh  ? r.p * r._sh  : r.cap;
  const y0=YTD0[r.t]; r._ytd = (y0 && r.p) ? (r.p/y0-1)*100 : null;
}

document.getElementById('bgeData').textContent = 'Dữ liệu screener: ' + SUM.updated;

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const fmt = (x,d=1) => x==null||isNaN(x) ? '—' : Number(x).toLocaleString('vi-VN',{maximumFractionDigits:d,minimumFractionDigits:0});
const pct = (x,d=1) => x==null||isNaN(x) ? '—' : (x>0?'+':'')+Number(x).toFixed(d)+'%';
const cls = x => x==null ? 'mut' : x>0 ? 'up' : x<0 ? 'down' : 'mut';
const toast = m => { const t = $('#toast'); t.textContent = m; t.style.display='block'; setTimeout(()=>t.style.display='none', 3500); };
const NOW = () => Math.floor(Date.now()/1000);
/* Gio VN (UTC+7) bat ke may khach dat mui gio nao. ATO 9:00-9:15 va ATC 14:30-14:45: bang gia chi co GIA DU KHOP,
   chua co khoi luong khop that -> KHONG coi la gia that: khong bao, khong ve mui ten, khong doi gia/% tren bang. */
function knGioVN(){ const d = new Date(Date.now() + 7*3600e3); return { h: d.getUTCHours() + d.getUTCMinutes()/60, w: d.getUTCDay(), ngay: d.toISOString().slice(0,10) }; }
function knDuKhop(){ const g = knGioVN(); if (g.w < 1 || g.w > 5) return null; if (g.h >= 9 && g.h < 9.25) return 'ATO'; if (g.h >= 14.5 && g.h < 14.75) return 'ATC'; return null; }
/* Bang gia (liveQuote) da la phien HOM NAY chua — truoc lan khop dau tien nguon tra phien hom qua, %thay doi la cua hom qua. */
function knGiaHomNay(){ return !!window.LIVE_DATE && String(window.LIVE_DATE).slice(0,10) === knGioVN().ngay; }
window.knDuKhop = knDuKhop;
/* Luat tin hieu: gia * TB KL 20 phien (GOM phien no) >= 15 ty. v20 cua bang = TB 20 phien den hom qua -> 19 phien cu ~ 19*v20. */
function knDuTK(r, px, vol){ if (!r || !(px > 0) || !(vol >= 0)) return false;
  const g = window.SIGS && window.SIGS.trig && window.SIGS.trig[r.t]; const S19 = (g && g[4] > 0) ? +g[4] : 19*(r.v20 || 0);   // engine >= 25/09 cong bo dung tong KL 19 phien
  return S19 > 0 && px*(S19 + vol)/20/1e6 >= 15; }

const REV = ['isa3','isb27','isi64','nos689','nos693'], NPAT = ['isa22','isa20'];
const pick = (row, codes) => { for (const c of codes) if (row[c]!=null) return row[c]; return null; };
const pickRev = (row, codes) => { for (const c of codes){ const v=row[c]; if (v!=null && v!==0) return v; } return null; };

const pickTop = (row) => { if (row && row.isb38) return row.isb38; return pickRev(row, REV); };
function __fRN(){ return window.__FIN_BANK ? 'TOI' : 'Doanh thu'; }
function __fRS(){ return window.__FIN_BANK ? 'TOI' : 'DT'; }
function __fTxtB(x){ return window.__FIN_BANK ? String(x).replace(/Doanh thu/g,'TOI').replace(/doanh thu/g,'TOI') : x; }

/* Vietcap chan request kem Referer (400). Trinh duyet luon tu gan Referer cua
   trang -> phai tat di, NHUNG CHI cho vietcap. VNDirect (dchart, finfo) chay
   tot voi Referer suot may thang; bo Referer o do lam B* mat gia (15 loi goi
   dchart cung luc, mot so bi tu choi -> deal ra "..."). Khong dung
   <meta name="referrer"> cho ca site vi se mat Referer o link KAFI va GA. */
/* Han cho (14/10/2026): truoc day khong co -> nguon nao treo la tab Chi tiet ma quay vong mai.
   Vietcap 5 s (hong thi roi sang VNDirect), con lai 25 s (bang gia toan san co luc mat > 10 s). */
async function jget(u){
  const vc = /iq\.vietcap\.com\.vn/.test(u);
  const ac = typeof AbortController === 'function' ? new AbortController() : null;
  const hen = ac ? setTimeout(() => { try { ac.abort(); } catch(e){} }, vc ? 5000 : 25000) : null;
  try {
    const opt = {}; if (vc) opt.referrerPolicy = 'no-referrer'; if (ac) opt.signal = ac.signal;
    const r = await fetch(u, opt);
    if(!r.ok) throw new Error(r.status); return await r.json();
  } finally { if (hen) clearTimeout(hen); } }
const api = {
  ohlc: async (sym, days) => {
    try { const H = window.HH; const b = H && H.bars ? H.bars[sym] : null;
      if (b && b.length) return { s:'ok',
        t: b.map(r=>r[0]), o: b.map(r=>r[1]!=null?r[1]:r[4]), h: b.map(r=>r[2]!=null?r[2]:r[4]),
        l: b.map(r=>r[3]!=null?r[3]:r[4]), c: b.map(r=>r[4]), v: b.map(()=>0) };
    } catch(e){}
    const to = NOW()+86400; return jget(`https://dchart-api.vndirect.com.vn/dchart/history?symbol=${sym}&resolution=D&from=${to-86400*days}&to=${to}`); },
  /* BCTC + chi so: vietcap truoc (nguon goc), hong thi rot sang VNDirect finfo (cung hinh dang du lieu). */
  kqkd: async t => {
    if (!knVcHong) { try { const q = (await jget(`https://iq.vietcap.com.vn/api/iq-insight-service/v1/company/${t}/financial-statement?section=INCOME_STATEMENT`))?.data?.quarters || [];
      if (q.length) return q; } catch(e){} knVcDanhDau(); }
    return knFfQuy(t);
  },
  ratios: async t => {
    if (!knVcHong) { try { const r = ((await jget(`https://iq.vietcap.com.vn/api/iq-insight-service/v1/company/${t}/statistics-financial`))?.data||[]).filter(x=>x.ratioType==='RATIO_TTM'&&x.quarter>=1&&x.quarter<=4);
      if (r.length) return r; } catch(e){} knVcDanhDau(); }
    return knFfChiSo(t);
  }
};

/* ===== VNDirect finfo — nguon du phong cho BCTC + chi so =====
   22/09/2026: iq.vietcap.com.vn chan MOI request cross-origin (400/403 du header nao, da do tren runner
   GitHub bang 6 bo header) -> tab Chi tiet ma mat sach P/E, P/B, ROE, von hoa va 4 chart tai chinh.
   Cach lam: giu vietcap la lua chon dau; hong 1 lan trong phien thi ghi co (sessionStorage) va di thang VNDirect.
   Ham duoi tra ve DUNG hinh dang vietcap (yearReport/lengthReport/publicDate/isa3/isb38/isa22 va
   yearReport/quarter/pe/pb/roe/marketCap) de drawFund, qsAv, rtsAv, So sanh khong phai doi mot dong.
   Ma chi tieu (financial_models): 21001 doanh thu thuan (moi mo hinh KQKD: DN thuong, CTCK 90, bao hiem 412),
   421701 tong thu nhap hoat dong ngan hang (TOI), 23000 LNST cong ty me, 23003 LNST, 23001 EPS quy, 14100 von chu. */
const KN_FF = 'https://api-finfo.vndirect.com.vn/v4/';
let knVcHong = false; try { knVcHong = sessionStorage.getItem('kn_vc_hong') === '1'; } catch(e){}
function knVcDanhDau(){ knVcHong = true; try { sessionStorage.setItem('kn_vc_hong', '1'); } catch(e){} }
function knFfSo(v){ const n = +v; return isFinite(n) ? n : null; }
/* Danh sach ngay cuoi quy da ket thuc, moi nhat truoc: [{y, q, d:'YYYY-MM-DD'}] */
function knFfQuyDaXong(n){
  const out = []; const now = new Date();
  let y = now.getFullYear(), q = Math.ceil((now.getMonth()+1)/3) - 1;   // quy hien tai chua xong -> lui 1
  if (q < 1) { q = 4; y--; }
  for (let i = 0; i < n; i++) {
    const m = q*3; const d = new Date(Date.UTC(y, m, 0));           // ngay 0 thang sau = ngay cuoi quy
    out.push({ y, q, d: d.toISOString().slice(0,10) });
    q--; if (q < 1) { q = 4; y--; }
  }
  return out;
}
async function knFfQuy(t){
  const u = KN_FF + 'financial_statements?q=code:' + t + '~reportType:QUARTER~itemCode:21001,421701,23000,23003,23001,14100&sort=fiscalDate:desc&size=150';
  const r = await jget(u);
  const byQ = {};
  (r.data || []).forEach(x => {
    const d = String(x.fiscalDate || '').slice(0,10); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
    const y = +d.slice(0,4), q = Math.ceil(+d.slice(5,7)/3), k = y + 'Q' + q;
    const o = byQ[k] || (byQ[k] = { yearReport: y, lengthReport: q, publicDate: null, _np2: null });
    const ic = Math.round(+x.itemCode), v = knFfSo(x.numericValue);
    if (ic === 21001) { if (v != null && v !== 0) o.isa3 = v; }
    else if (ic === 421701) o.isb38 = v;
    else if (ic === 23000) o.isa22 = v;
    else if (ic === 23003) o._np2 = v;
    else if (ic === 23001) o._eps = v;
    else if (ic === 14100) o._eq = v;
    const cd = String(x.createdDate || '').slice(0,10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(cd) && (!o.publicDate || cd < o.publicDate)) o.publicDate = cd;
  });
  const qs = Object.values(byQ).map(o => {
    if (o.isa22 == null && o._np2 != null) o.isa22 = o._np2;
    if (!o.publicDate) { const e = new Date(Date.UTC(o.yearReport, o.lengthReport*3, 0)); e.setUTCDate(e.getUTCDate() + 30); o.publicDate = e.toISOString().slice(0,10); }
    return o;
  }).filter(o => o.isa22 != null || o.isa3 != null || o.isb38 != null);
  qs.sort((a,b) => a.yearReport - b.yearReport || a.lengthReport - b.lengthReport);
  return qs;
}
async function knFfChiSo(t){
  const MA = 'PRICE_TO_EARNINGS,PRICE_TO_BOOK,MARKETCAP,ROAE_TR_AVG4Q';
  const quy = knFfQuyDaXong(17);
  // 4 ngay cuoi moi quy: cuoi quy roi vao cuoi tuan thi P/E, P/B nam o phien truoc do; ROAE ghi dung ngay cuoi quy
  const ngay = [];
  quy.forEach(x => { for (let k = 0; k < 4; k++) { const d = new Date(x.d + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - k); ngay.push(d.toISOString().slice(0,10)); } });
  const [ls, moi] = await Promise.all([
    jget(KN_FF + 'ratios?q=code:' + t + '~ratioCode:' + MA + '~reportDate:' + ngay.join(',') + '&size=400').catch(() => ({})),
    jget(KN_FF + 'ratios/latest?order=reportDate&filter=ratioCode:' + MA + '&where=code:' + t + '&size=20').catch(() => ({}))
  ]);
  const byQ = {};
  (ls.data || []).forEach(x => {
    const d = String(x.reportDate || '').slice(0,10); const v = knFfSo(x.value); if (v == null) return;
    const qq = quy.find(z => d <= z.d && d >= z.d.slice(0,8) + '01' && +d.slice(5,7) === +z.d.slice(5,7)); if (!qq) return;
    const k = qq.y + 'Q' + qq.q; const o = byQ[k] || (byQ[k] = { yearReport: qq.y, quarter: qq.q, _d: {} });
    const c = x.ratioCode; if (o._d[c] && o._d[c] > d) return; o._d[c] = d;
    if (c === 'PRICE_TO_EARNINGS') o.pe = v; else if (c === 'PRICE_TO_BOOK') o.pb = v; else if (c === 'MARKETCAP') o.marketCap = v; else if (c === 'ROAE_TR_AVG4Q') o.roe = v;
  });
  const rts = Object.values(byQ).sort((a,b) => a.yearReport - b.yearReport || a.quarter - b.quarter);
  // Gia tri hien tai (P/E, P/B, von hoa theo gia hom nay; ROAE theo BCTC moi nhat) -> dong cuoi, av = bay gio
  const now = {}; (moi.data || []).forEach(x => { const v = knFfSo(x.value); if (v == null) return;
    if (x.ratioCode === 'PRICE_TO_EARNINGS') now.pe = v; else if (x.ratioCode === 'PRICE_TO_BOOK') now.pb = v;
    else if (x.ratioCode === 'MARKETCAP') now.marketCap = v; else if (x.ratioCode === 'ROAE_TR_AVG4Q') now.roe = v; });
  if (now.pe != null || now.pb != null || now.marketCap != null) {
    const d = new Date(); rts.push(Object.assign({ yearReport: d.getFullYear(), quarter: Math.ceil((d.getMonth()+1)/3), _av: Math.floor(Date.now()/1000) }, now));
    // Bang gia (dashboard_data.js) thieu co ban -> dien cho ma nay de "Tong quan" va cac o P/E, P/B, ROE co so
    try { const r = byT[t]; if (r) { if (r.pe == null && now.pe != null) r.pe = +now.pe.toFixed(2); if (r.pb == null && now.pb != null) r.pb = +now.pb.toFixed(2);
      if (r.roe == null && now.roe != null) r.roe = +(now.roe*100).toFixed(1); if (r.cap == null && now.marketCap != null) r.cap = Math.round(now.marketCap/1e9); } } catch(e){}
  }
  return rts;
}

const ga = (n,p) => { try { window.gtag && gtag('event', n, p||{}); } catch(e){} };

/* ===== Khoa phien giao dich =====
   Nhieu khoi du lieu chi thay doi theo PHIEN chu khong theo tung phut.
   Ham nay tra ve mot "khoa" dang 2026-09-12#1 — chi doi khi qua moc gio moi.
   T7/CN: lay khoa cua thu 6 (khong co giao dich nen so lieu khong lech). */
function knNgayStr(d){
  return d.getFullYear() + '-' + ('0'+(d.getMonth()+1)).slice(-2) + '-' + ('0'+d.getDate()).slice(-2);
}
function knPhienTruoc(d){                     // d = ngay theo gio VN (doc bang getUTC*)
  const x = new Date(d);
  do { x.setUTCDate(x.getUTCDate() - 1); } while (x.getUTCDay() === 0 || x.getUTCDay() === 6);
  return x;
}
function knKhoaPhien(moc){                    // moc: mang phut-trong-ngay (gio VN), tang dan
  const now = new Date(Date.now() + 7*3600e3); // 12/11/2026: theo GIO VN, khong theo may khach
  let d = now, i = -1;
  if (now.getUTCDay() === 0 || now.getUTCDay() === 6) {    // T7/CN -> dung cua thu 6
    d = knPhienTruoc(now); i = moc.length - 1;
  } else {
    const p = now.getUTCHours() * 60 + now.getUTCMinutes();
    for (let k = 0; k < moc.length; k++) if (p >= moc[k]) i = k;
    if (i < 0) { d = knPhienTruoc(now); i = moc.length - 1; }   // chua toi moc dau -> phien truoc
  }
  return d.toISOString().slice(0,10) + '#' + i;
}
function knDocCache(ten, khoa){
  try { const s = localStorage.getItem(ten); if (!s) return null;
        const o = JSON.parse(s); return (o && o.k === khoa) ? o.v : null; } catch(e){ return null; }
}
function knGhiCache(ten, khoa, v){
  try { localStorage.setItem(ten, JSON.stringify({ k: khoa, v: v })); } catch(e){}
}
const KN_MOC_LB  = [11*60+35, 15*60+5];   // Leader Board: 11h35 (het phien sang) va sau phien, gio VN
const KN_MOC_SEC = [15*60+5];             // Dinh gia theo dong: 1 lan sau phien
const _ntf = {};
function beepSound(){ try { const a = new (window.AudioContext||window.webkitAudioContext)(); const o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.value = 0.12; o.start(); o.stop(a.currentTime + 0.3); } catch(e){} }
/* ============ THONG BAO v2 — chong spam ============
   1) Moi khoa (ma x bac canh bao) chi bao DUNG 1 LAN MOI PHIEN —
      luu localStorage nen tai lai trang / mo lai app cung khong bao lai.
   2) Nhieu canh bao don trong cung dot quet -> GOM thanh 1 thong bao.
   3) Gian toi thieu 45 giay giua 2 thong bao lien tiep.
   4) Khong requireInteraction -> thong bao tu troi, khong gam man hinh. */
const NTF_LS = 'kn_ntf_day';
function ntfSeen(key){
  try {
    const day = new Date().toISOString().slice(0,10);
    let m; try { m = JSON.parse(localStorage.getItem(NTF_LS) || '{}'); } catch(e){ m = {}; }
    if (m.__day !== day) m = {__day: day};          // sang phien moi -> xoa dau cu
    if (m[key]) return true;
    m[key] = 1;
    localStorage.setItem(NTF_LS, JSON.stringify(m));
    return false;
  } catch(e){
    const now = Date.now();
    if (_ntf[key] && now - _ntf[key] < 8.64e7) return true;
    _ntf[key] = now; return false;
  }
}
let _ntfQ = [], _ntfLast = 0, _ntfTimer = null;
const NTF_GAP = 45000;      // gian toi thieu giua 2 thong bao
const NTF_BATCH = 4000;     // gom cac canh bao phat sinh trong 4s
function ntfFlush(){
  _ntfTimer = null;
  if (!_ntfQ.length) return;
  const wait = NTF_GAP - (Date.now() - _ntfLast);
  if (wait > 0){ _ntfTimer = setTimeout(ntfFlush, wait); return; }
  const q = _ntfQ; _ntfQ = [];
  _ntfLast = Date.now();
  let title, body, tag;
  if (q.length === 1){ title = q[0].title; body = q[0].body; tag = q[0].key; }
  else {
    title = q.length + ' mã theo dõi đang chuyển động';
    body = q.map(x => x.short || x.title).join('  ·  ');
    tag = 'kn-multi';
  }
  toast(title + ' — ' + body);
  beepSound();
  ntfShow(title, body, tag);
}
/* iOS (Safari/PWA) KHONG ho tro `new Notification()` — bat buoc phai di qua
   service worker: registration.showNotification(). Android/desktop thi ca hai
   deu chay. Nen uu tien service worker, chi fallback sang constructor khi
   khong co SW. */
function ntfShow(title, body, tag){
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const opt = {
    body, tag, renotify: tag === 'kn-multi',   // tin gop dung chung tag -> phai reo lai
    icon: '/icon-192.png', badge: '/icon-192.png',
    data: { url: '/' }
  };
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready
      .then(reg => reg.showNotification(title, opt))
      .catch(() => ntfShowLegacy(title, opt));
    return;
  }
  ntfShowLegacy(title, opt);
}
window.ntfShow = ntfShow;   // de goi duoc tu console khi can chan doan

/* ============ WEB PUSH — bao duoc ca khi app dong ============
   iOS treo app ngay khi roi man hinh, nen thong bao tu app chi chay luc
   dang mo. Muon bao that thi phai co server day xuong: may chu quet gia
   (GitHub Actions) -> dich vu push cua Apple -> service worker -> iPhone. */
const VAPID_PUBLIC = 'BKSyDtgqAcMauvWxnLVxG1E0zY4iowS3GtwvXbXRnc7twGPjUPBbXkv5DDTjyGFvYHBpnbZxt8c0iG8iaKpOm_w';
function b64ToU8(base64){
  const pad = '='.repeat((4 - base64.length % 4) % 4);
  const b64 = (base64 + pad).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(b64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
async function dangKyPush(){
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null;
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: b64ToU8(VAPID_PUBLIC)
    });
  }
  return sub;
}
/* Lay "ma thiet bi" de dan vao GitHub Secret PUSH_SUBS */
/* ---- Khach dang ky nhan tin hieu: nhap ma moi -> gui thang len Google Sheet ---- */
var SHEET_API = 'https://script.google.com/macros/s/AKfycbyFFvGLSBfkdNNtQCvQBhgYSnJuxfIupJ52qi8oGDaPjXAK7h86ounrDsZcYDgiu4QX/exec';
window.knDaDangKy = function(){
  try { return !!localStorage.getItem('kn_push_dangky'); } catch(e){ return false; }
};
window.knHuyDangKyCucBo = function(){
  try { localStorage.removeItem('kn_push_dangky'); } catch(e){}
};
window.knDangKyNhanTinHieu = function(){
  /* iPhone chua them vao Man hinh chinh thi khong co Notification API */
  if (!('Notification' in window)) {
    alert(laIOS() && !daCaiHomeScreen()
      ? ('Trên iPhone cần thêm app vào Màn hình chính trước.' + NL + NL +
         'Safari → nút Chia sẻ → "Thêm vào MH chính" → mở app từ biểu tượng đó rồi bấm lại.')
      : 'Trình duyệt này không hỗ trợ thông báo.');
    return;
  }

  /* Da tung bam "Không cho phép" -> iOS khong hoi lai nua, phai vao Cai dat */
  if (Notification.permission === 'denied') {
    alert('Máy đang chặn thông báo của app nên không bật được.' + NL + NL +
      (laIOS()
        ? ('Mở Cài đặt → Thông báo → tìm "Khoa Nguyen" → bật "Cho phép Thông báo", rồi quay lại bấm chuông.' + NL + NL +
           'Nếu không thấy trong danh sách: xoá biểu tượng app ở Màn hình chính rồi thêm lại từ Safari.')
        : 'Mở Cài đặt trình duyệt → Thông báo → cho phép cho khoanguyeninvest.vn, rồi quay lại bấm chuông.'));
    return;
  }

  /* ===== Bang nhap ma moi (tu ve, KHONG dung prompt) =====
     prompt()/alert() cua he thong lam MAT "cu cham" cua nguoi dung; sau do
     Notification.requestPermission() tren iOS bi tu choi thang ma khong them
     hien hop xin quyen. Do la ly do khach nhap ma xong lai bao "Cần cho phép
     thông báo". Vi vay phai dung o nhap tu ve, va goi xin quyen NGAY trong
     cu cham vao nut, truoc moi lenh cho (await). */
  var cu = document.getElementById('knDkLop');
  if (cu) cu.remove();

  var lop = document.createElement('div');
  lop.id = 'knDkLop';
  lop.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,20,25,.55);' +
    'display:flex;align-items:center;justify-content:center;padding:22px;' +
    '-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px);';
  lop.innerHTML =
    '<div style="background:#fff;border-radius:18px;max-width:340px;width:100%;padding:22px 20px 18px;' +
      'box-shadow:0 18px 50px rgba(0,0,0,.25);font-family:Inter,system-ui,-apple-system,sans-serif;">' +
      '<div style="font-size:17px;font-weight:800;color:#1F2937;">Nhận tín hiệu qua thông báo</div>' +
      '<div style="font-size:13px;color:#6B7280;margin-top:6px;line-height:1.5;">' +
        'Nhập mã mời được cấp. Sau khi bấm nút, máy sẽ hỏi cho phép thông báo — chọn <b>Cho phép</b>.</div>' +
      '<input id="knDkMa" type="text" inputmode="text" autocapitalize="characters" autocorrect="off" ' +
        'spellcheck="false" placeholder="MÃ MỜI" ' +
        'style="width:100%;box-sizing:border-box;margin-top:14px;padding:12px;border:1.5px solid #E5E7EB;' +
        'border-radius:10px;font:inherit;font-size:16px;font-weight:700;text-align:center;' +
        'letter-spacing:.12em;text-transform:uppercase;color:#1F2937;">' +
      '<div id="knDkMsg" style="font-size:12.5px;margin-top:9px;min-height:17px;line-height:1.4;"></div>' +
      '<button id="knDkOk" style="width:100%;margin-top:8px;padding:13px;border:0;border-radius:11px;' +
        'background:#18A34B;color:#fff;font:inherit;font-size:15px;font-weight:800;cursor:pointer;">' +
        'Bật thông báo</button>' +
      '<button id="knDkHuy" style="width:100%;margin-top:8px;padding:9px;border:0;background:none;' +
        'color:#8A919E;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer;">Để sau</button>' +
    '</div>';
  document.body.appendChild(lop);

  var oMa  = lop.querySelector('#knDkMa');
  var oMsg = lop.querySelector('#knDkMsg');
  var nOk  = lop.querySelector('#knDkOk');
  try { oMa.focus(); } catch(e){}

  function baoLoi(t){ oMsg.style.color = '#DC2626'; oMsg.textContent = t; }
  function baoOk(t){  oMsg.style.color = '#0D6E31'; oMsg.textContent = t; }
  function dong(){ lop.remove(); }
  function khoa(b){
    nOk.disabled = b;
    nOk.style.opacity = b ? '.6' : '1';
    nOk.textContent = b ? 'Đang xử lý…' : 'Bật thông báo';
  }

  lop.querySelector('#knDkHuy').onclick = dong;
  lop.addEventListener('click', function(e){ if (e.target === lop) dong(); });
  oMa.addEventListener('keydown', function(e){ if (e.key === 'Enter') nOk.click(); });

  nOk.onclick = function(){
    var ma = String(oMa.value || '').trim().toUpperCase();
    if (!ma) { baoLoi('Bạn chưa nhập mã mời.'); oMa.focus(); return; }

    /* QUAN TRONG: goi xin quyen NGAY tai day, khong await bat cu thu gi truoc do,
       nếu không iOS coi như mất cú chạm và từ chối thẳng. */
    var xinQuyen = (Notification.permission === 'granted')
      ? Promise.resolve('granted')
      : Notification.requestPermission();

    khoa(true);
    baoOk('Đang chờ bạn cho phép thông báo…');
    tiepTuc(ma, xinQuyen);
  };

  /* Dong chan doan nho: khach chup man hinh gui lai la biet ngay hong o dau */
  function themChanDoan(quyen){
    var cu = lop.querySelector('#knDkCd'); if (cu) cu.remove();
    var d = document.createElement('div');
    d.id = 'knDkCd';
    d.style.cssText = 'font-size:11px;color:#9CA3AF;margin-top:8px;line-height:1.45;';
    d.textContent = 'Mã lỗi: quyền=' + quyen +
      ' · trạng thái=' + (('Notification' in window) ? Notification.permission : 'không có') +
      ' · màn hình chính=' + (daCaiHomeScreen() ? 'có' : 'chưa') +
      ' · iOS=' + (laIOS() ? 'có' : 'không');
    nOk.parentNode.insertBefore(d, nOk);
  }

  function tiepTuc(ma, xinQuyen){
    Promise.resolve(xinQuyen).then(function(quyen){
      if (quyen !== 'granted') {
        khoa(false);
        /* Neu may KHONG he hien hop xin quyen (quyen van la 'default') thi la
           truong hop mat "cu cham" — bam lai lan nua thuong la duoc. */
        baoLoi(quyen === 'denied'
          ? 'Máy đã chặn thông báo. Vào Cài đặt → Thông báo → "Khoa Nguyen" → bật Cho phép, rồi thử lại.'
          : 'Máy chưa hiện hộp xin quyền. Bấm "Bật thông báo" thêm lần nữa giúp tôi.');
        themChanDoan(quyen);
        return null;
      }
      baoOk('Đang kết nối máy chủ…');
      return dangKyPush();
    }).then(function(sub){
      if (!sub) return null;
      var may = laIOS() ? 'iPhone/iPad'
              : (/Android/i.test(navigator.userAgent) ? 'Android' : 'Máy tính');
      return fetch(SHEET_API, {
        method: 'POST', redirect: 'follow',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ action: 'subscribe', code: ma, may: may,
                               sub: JSON.parse(JSON.stringify(sub)) })
      }).then(function(x){ return x.json(); });
    }).then(function(r){
      if (r === null) return;
      if (r && r.ok) {
        try { localStorage.setItem('kn_push_dangky', String(Date.now())); } catch(e){}
        try { ntfShow('Khoa Nguyen Signal',
          'Đăng ký thành công. Có tín hiệu mới sẽ báo về máy này, kể cả khi app đóng.',
          'kn-welcome'); } catch(e){}
        dong();
        alert('Đăng ký thành công.' + NL + NL +
              'Từ giờ có tín hiệu là máy bạn sẽ nhận được thông báo, kể cả lúc không mở app.');
      } else {
        khoa(false);
        baoLoi((r && r.loi) || 'Không đăng ký được, thử lại giúp tôi.');
        oMa.focus(); oMa.select();
      }
    }).catch(function(e){
      khoa(false);
      baoLoi('Lỗi: ' + (e && e.message ? e.message : e));
    });
  }
};

window.knLayMaThietBi = async function(){
  try {
    if (!('Notification' in window)) {
      alert(laIOS() && !daCaiHomeScreen()
        ? ('Trên iPhone phải thêm app vào Màn hình chính trước.' + NL + NL +
           'Safari → Chia sẻ → "Thêm vào MH chính" → mở từ biểu tượng đó.')
        : 'Trình duyệt này không hỗ trợ thông báo.');
      return;
    }
    if (Notification.permission !== 'granted') {
      const p = await Notification.requestPermission();
      if (p !== 'granted') { alert('Cần cấp quyền thông báo trước đã.'); return; }
    }
    const sub = await dangKyPush();
    if (!sub) { alert('Máy này không hỗ trợ Web Push.'); return; }
    const ma = JSON.stringify(sub);
    let daChep = false;
    try { await navigator.clipboard.writeText(ma); daChep = true; } catch(e){}
    if (daChep) {
      alert('Đã sao chép mã thiết bị vào bộ nhớ tạm.' + NL + NL +
            'Dán mã này vào GitHub Secret tên PUSH_SUBS (dạng mảng, ví dụ [ mã_vừa_chép ]).');
    } else {
      prompt('Sao chép đoạn dưới rồi dán vào GitHub Secret PUSH_SUBS:', ma);
    }
    console.log('Mã thiết bị:', ma);
    return ma;
  } catch(e){ alert('Không đăng ký được: ' + e.message); }
};
/* Gui thu mot thong bao — gan vao chuong tren thanh tren de tu kiem tra
   ngay tren dien thoai, khong can cam vao Mac. */
window.knTestNotify = function(){
  if (!('Notification' in window)) {
    alert(laIOS() && !daCaiHomeScreen()
      ? ('Trên iPhone, thông báo chỉ chạy khi app được thêm vào Màn hình chính.' + NL + NL +
         'Safari → nút Chia sẻ → "Thêm vào MH chính" → mở app từ biểu tượng đó.')
      : 'Trình duyệt này không hỗ trợ thông báo.');
    return;
  }
  if (Notification.permission !== 'granted') {
    const b = document.getElementById('notifBtn');
    if (b) b.click(); else Notification.requestPermission();
    return;
  }
  const gio = new Date().toLocaleTimeString('vi-VN');
  /* 1) Ban ngay — kiem tra duong thong bao co thong khong */
  ntfShow('Khoa Nguyen Signal — thử ngay',
          'Thông báo đang hoạt động. Gửi lúc ' + gio + '.',
          'kn-test-' + Date.now());
  /* 2) Hen mot cai nua sau 45 giay — de nguoi dung KHOA MAY roi cho.
     Day moi la phep thu that: neu iOS treo app khi chay nen thi cai nay
     se KHONG len, va do chinh la gioi han cua PWA khong co Web Push. */
  clearTimeout(window.__knDelayed);
  window.__knDelayed = setTimeout(function(){
    ntfShow('Khoa Nguyen Signal — thử sau 45 giây',
            'Nếu bạn thấy dòng này lúc máy đang khoá thì thông báo chạy nền được.',
            'kn-test-delay-' + Date.now());
  }, 45000);
  toast('Đã gửi 1 thông báo ngay. Cái thứ 2 sẽ bắn sau 45 giây — khoá máy lại rồi chờ xem có lên không.');
};
function ntfShowLegacy(title, opt){
  try {
    const n = new Notification(title, opt);
    n.onclick = () => { window.focus(); n.close(); };
  } catch(e){ console.warn('Notification khong hien duoc:', e && e.message); }
}
/* Chan doan nhanh: go knNotifyTest() trong console de thu ban 1 thong bao */
window.knNotifyTest = async function(){
  const out = {
    daCaiHomeScreen: (window.navigator.standalone === true) ||
      (window.matchMedia && matchMedia('(display-mode: standalone)').matches),
    coNotificationAPI: 'Notification' in window,
    quyen: ('Notification' in window) ? Notification.permission : 'khong co API',
    coServiceWorker: 'serviceWorker' in navigator,
    swSanSang: false
  };
  if (out.coServiceWorker) { try { await navigator.serviceWorker.ready; out.swSanSang = true; } catch(e){} }
  console.table(out);
  if (out.quyen === 'granted') ntfShow('Khoa Nguyen Signal', 'Thong bao dang hoat dong binh thuong.', 'kn-test');
  else console.warn('Chua duoc cap quyen thong bao — bam chuong tren thanh tren de cap.');
  return out;
};
function notifyPush(key, title, body, repeatMs, short){
  if (ntfSeen(key)) return;
  _ntfQ.push({key, title, body, short});
  if (!_ntfTimer) _ntfTimer = setTimeout(ntfFlush, NTF_BATCH);
}
document.addEventListener('click', () => { try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch(e){} }, {once:true});
// ============ CHỈ BÁO KỸ THUẬT ============
function smaS(a,n){ const o=[]; let s=0; for(let i=0;i<a.length;i++){ s+=a[i]; if(i>=n) s-=a[i-n]; o.push(i>=n-1 ? s/n : null);} return o; }
function emaS(a,n){ const o=[]; const k=2/(n+1); let e=null; for(let i=0;i<a.length;i++){ e = e==null ? a[i] : a[i]*k + e*(1-k); o.push(i>=n-1?e:null);} return o; }
function rsiS(c,n=14){ const o=[null]; let g=0,l=0; for(let i=1;i<c.length;i++){ const d=c[i]-c[i-1]; const up=Math.max(d,0), dn=Math.max(-d,0); if(i<=n){ g+=up; l+=dn; o.push(i===n ? 100-100/(1+(g/n)/((l/n)||1e-9)) : null); if(i===n){g/=n;l/=n;} } else { g=(g*(n-1)+up)/n; l=(l*(n-1)+dn)/n; o.push(100-100/(1+g/(l||1e-9))); } } return o; }
function macdS(c){ const e12=emaS(c,12), e26=emaS(c,26); const m=c.map((_,i)=>e12[i]!=null&&e26[i]!=null?e12[i]-e26[i]:null); const valid=m.map(x=>x==null?0:x); const sig=emaS(valid,9).map((x,i)=>m[i]==null?null:x); return {m, sig, hist:m.map((x,i)=>x!=null&&sig[i]!=null?x-sig[i]:null)}; }
function bollS(c,n=20,k=2){ const ma=smaS(c,n); return c.map((_,i)=>{ if(ma[i]==null) return [null,null]; let s=0; for(let j=i-n+1;j<=i;j++) s+=Math.pow(c[j]-ma[i],2); const sd=Math.sqrt(s/n); return [ma[i]+k*sd, ma[i]-k*sd]; }); }

// ================= ĐIỀU HƯỚNG =================
const views = ['market','screener','watch','detail','compare','leader'];
$$('.nav-link').forEach(b => b.onclick = () => showView(b.dataset.view));
function showView(v, skip){ ga('view_tab', {tab_name: v}); views.forEach(x => { $('#view-'+x).style.display = x===v?'':'none'; }); $$('.nav-link').forEach(b=>b.classList.toggle('active', b.dataset.view===v)); const fd=document.getElementById('footDisc'); if(fd) fd.style.display=(v==='screener'||v==='news'||v==='compare'||v==='leader'||v==='fund')?'none':''; if(!skip) inits[v] && inits[v](); }
window.showView = showView;

const inits = {};
// ================= WATCHLIST — DANH MUC THEO DOI (dai tren tab Chi tiet ma) =================
function buildWatchStrip(){
try{
const vd=document.getElementById('view-detail');
if(!vd||document.getElementById('watchStrip'))return;
window.__wsCmp=function(a,b){
  const sa=a.wstar?0:1,sb=b.wstar?0:1; if(sa!==sb) return sa-sb;
  const ca=(a._lv!=null?a._lv:a.chg), cb=(b._lv!=null?b._lv:b.chg);
  const va=(ca==null?-9999:+ca), vb=(cb==null?-9999:+cb);
  if(vb!==va) return vb-va;
  return (a.wrng||99)-(b.wrng||99);
};
const ws=ROWS().filter(r=>r.watch&&r.wgrade!=='weak').sort(window.__wsCmp);
if(!ws.length)return;
let lab='';
const up=(SUM.updated||'').slice(0,10);
if(up){const dt=new Date(up+'T12:00:00');const wd=dt.getDay();dt.setDate(dt.getDate()+(wd===5?3:(wd===6?2:1)));lab=('0'+dt.getDate()).slice(-2)+'/'+('0'+(dt.getMonth()+1)).slice(-2);}
const chip=r=>{const ch=(r._lv!=null?r._lv:r.chg);
const txt=ch!=null?((ch>0?'+':'')+(+ch).toFixed(1)+'%'):'\u2014';
const col=ch==null?'#7A828E':(ch>0?'#18A34B':(ch<0?'#E5484D':'#7A828E'));
return '<span class="wchip" data-t="'+r.t+'" style="display:inline-flex;align-items:center;gap:3px;padding:1px 7px;border:1px solid #E8EAEF;border-radius:999px;cursor:pointer;background:#fff;font-weight:700;font-size:11.5px;color:#1F2937;white-space:nowrap">'+(r.wstar?'<span style="color:#B45309;font-size:10px">\u2605</span>':'')+r.t+(r.wstar&&r.wbuy?'<span title="Nếu nổ: Buy '+r.wbuy+'% tài khoản" style="font-size:9px;font-weight:800;color:#127A3B;background:#E9F7EF;border-radius:3px;padding:0 3px">'+r.wbuy+'%</span>':'')+(r.wmong?'<span title="Thanh khoản mỏng" style="font-size:9px;font-weight:700;color:#B45309;background:#FFF4E5;border-radius:3px;padding:0 3px">mỏng</span>':'')+'<span id="wlv_'+r.t+'" style="color:'+col+';font-weight:600;font-size:10.5px">'+txt+'</span></span>';};
const el=document.createElement('div');el.id='watchStrip';
el.style.cssText='display:flex;align-items:center;gap:6px;background:#FFFFFF;border:1px solid #E8EAEF;border-radius:9px;padding:5px 10px;margin-bottom:8px;overflow-x:auto;scrollbar-width:none';
el.innerHTML='<span style="font-weight:700;font-size:11.5px;color:#7A828E;white-space:nowrap;flex:0 0 auto">Watchlist '+lab+'</span>'+ws.map(chip).join('');
el.addEventListener('click',e=>{const c2=e.target.closest('.wchip');if(c2&&window.openDetail)window.openDetail(c2.dataset.t);});
/* Cham xuong la bat dau tai luon, khong doi nha tay -> tiet kiem ~150-300ms moi lan bam */
el.addEventListener('pointerdown',e=>{const c2=e.target.closest('.wchip');if(c2)knDtNap(c2.dataset.t);},{passive:true});
/* Re chuot qua chip (may tinh) la nap truoc -> bam vao hien ngay nhu FireAnt/AmiBroker */
el.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;const c2=e.target.closest('.wchip');if(c2)knDtNap(c2.dataset.t);},{passive:true});
vd.insertBefore(el,vd.firstChild);
}catch(e){}
}
buildWatchStrip();
/* ===== Watchlist DOC ben trai chart (06/12/2026, anh Khoa: "move watchlist xuong duoi do, de phan dung thay vi phan ngang"; phim ↑ ↓ chuyen ma).
   May tinh (> 1000px): cot #dWl thay cho dai ngang #watchStrip (dai ngang van nam trong DOM, an bang CSS — con dung cho dien thoai va knDtNapKeBen).
   Thu tu = thu tu cua dai ngang (wstar truoc, roi % tang giam). ===== */
function knWlDs(){ try { const a = [].slice.call(document.querySelectorAll('#watchStrip .wchip')).map(function(x){ return x.dataset.t; }); return a; } catch(e){ return []; } }
function knVeWl(){
  try {
    const box = document.getElementById('dWl'); if (!box) return;
    if (!document.getElementById('knWlCss')) { const st = document.createElement('style'); st.id = 'knWlCss';
      st.textContent = '#dWl{display:none}'
        + '@media(min-width:1001px){#view-detail #watchStrip{display:none!important}'
        + '#dWl{display:block;order:-1;flex:none;width:138px;align-self:stretch;position:relative;min-height:320px}'
        + '#dWl .wlIn{position:absolute;inset:0;display:flex;flex-direction:column;border:1px solid #E6EAEE;border-radius:9px;background:#fff;overflow:hidden}'
        + '#dWl .wlH{display:flex;justify-content:space-between;align-items:baseline;padding:7px 9px 6px;border-bottom:1px solid #EEF1F4;font-size:11.5px;color:#6B7280}#dWl .wlH b{color:#1F2937}#dWl .wlH span{font-size:10px;color:#9CA3AF;letter-spacing:1px}'
        + '#dWl .wlL{flex:1;overflow-y:auto;scrollbar-width:thin;padding:3px 0}'
        + '.wlR{display:grid;grid-template-columns:9px minmax(0,1fr) auto 44px;gap:4px;align-items:center;padding:4px 8px 4px 6px;font-size:12px;line-height:1.25;cursor:pointer;border-left:3px solid transparent;font-variant-numeric:tabular-nums}'
        + '.wlR:hover{background:#F3F4F6}.wlR.on{background:#E8F6ED;border-left-color:#18A34B}'
        + '.wlR u{text-decoration:none;color:#B45309;font-size:9px}.wlR b{font-weight:700;color:#1F2937}.wlR i{font-style:normal;font-size:9px;font-weight:800;color:#127A3B;background:#E9F7EF;border-radius:3px;padding:0 3px}'
        + '.wlR i.m{color:#B45309;background:#FEF3E2}.wlR em{font-style:normal;text-align:right;font-weight:600;font-size:11.5px}}'
        /* 06/12/2026 anh Khoa: "mo chart rong ra, cai ben phai nho lai — trong tam la chart". May tinh: bang phai 360 -> 292px, chu gon;
           thanh #dPanTog giua chart va bang: bam de AN HAN bang (chart chiem het), bam lai de hien. Nho bang localStorage kn_pan. */
        + '#dPanTog{display:none}'
        + '@media(min-width:1001px){'
        + '#dPanel{width:292px!important;padding:11px 13px 12px!important}#dFlex.anPan #dPanel{display:none}'
        + '#dPanel .dtab{font-size:12px;margin-right:10px;padding:6px 1px}#dPanel .dtab:last-child{margin-right:0}'
        + '#dPx{flex-wrap:wrap;gap:3px 8px!important}#dPxL{font-size:23px!important}#dPxR{font-size:12.5px!important}#dLogo{width:38px!important;height:38px!important}'
        + '#dPanTog{display:flex;align-items:flex-start;justify-content:center;flex:none;align-self:stretch;width:13px;margin:0 -4px;padding:14px 0 0;border:0;border-radius:7px;background:#F1F3F6;color:#8A93A0;cursor:pointer;font:700 12px/1 Inter,sans-serif}'
        + '#dPanTog:hover{background:#DDF1E4;color:#127A3B}#dPanTog::before{content:"\\203A"}#dFlex.anPan #dPanTog::before{content:"\\2039"}}';
      document.head.appendChild(st); }
    let L = box.querySelector('.wlL');
    if (!L) { box.innerHTML = '<div class="wlIn"><div class="wlH"><b></b><span title="Phím mũi tên lên / xuống để chuyển mã">↑ ↓</span></div><div class="wlL"></div></div>'; L = box.querySelector('.wlL');
      L.addEventListener('click', function(e){ const r = e.target.closest('.wlR'); if (r && window.openDetail) window.openDetail(r.dataset.t); });
      L.addEventListener('pointerdown', function(e){ const r = e.target.closest('.wlR'); if (r) knDtNap(r.dataset.t); }, {passive:true});
      L.addEventListener('pointerover', function(e){ if (e.pointerType !== 'mouse') return; const r = e.target.closest('.wlR'); if (r) knDtNap(r.dataset.t); }, {passive:true}); }
    const st0 = document.querySelector('#watchStrip>span'); box.querySelector('.wlH b').textContent = st0 ? st0.textContent : 'Watchlist';
    const ds = knWlDs(); if (!ds.length) { L.innerHTML = '<div class="mini" style="padding:8px 9px">Chưa có mã.</div>'; return; }
    const top = L.scrollTop;
    L.innerHTML = ds.map(function(t){ const r = byT[t] || {t:t}; const ch = (r._lv != null ? r._lv : r.chg);
      const txt = ch != null ? ((ch > 0 ? '+' : '') + (+ch).toFixed(1) + '%') : '\u2014', col = ch == null ? '#7A828E' : (ch > 0 ? '#18A34B' : (ch < 0 ? '#E5484D' : '#7A828E'));
      return '<div class="wlR' + (t === curT ? ' on' : '') + '" data-t="' + t + '"><u>' + (r.wstar ? '\u2605' : '') + '</u><b' + (knNong(r) ? ' style="color:#B42318" title="' + knNong(r).tit + '"' : '') + '>' + t + '</b>'
        + (r.wstar && r.wbuy ? '<i' + (r.wmong ? ' class="m" title="Thanh khoản mỏng: cần TB20 gồm phiên nổ ≥ 15 tỷ"' : ' title="Nếu nổ: Buy ' + r.wbuy + '% tài khoản"') + '>' + r.wbuy + '%</i>' : '<span></span>')
        + '<em style="color:' + col + '">' + txt + '</em></div>'; }).join('');
    L.scrollTop = top;
    const on = L.querySelector('.wlR.on');      // giu ma dang xem trong khung nhin cua cot
    if (on) { const a = on.offsetTop - L.offsetTop, b = a + on.offsetHeight; if (a < L.scrollTop) L.scrollTop = a - 4; else if (b > L.scrollTop + L.clientHeight) L.scrollTop = b - L.clientHeight + 4; }
  } catch(e){}
}
/* Phim ↑ ↓ : sang ma truoc / sau trong watchlist (chi khi dang o tab Chi tiet ma, khong go trong o nhap) */
document.addEventListener('keydown', function(e){
  try {
    /* Ctrl/Cmd + "+" / "−" (va phim + − tran) = phong to / thu nho CHART nhu AmiBroker, khong de trinh duyet phong ca trang (07/12/2026, anh Khoa).
       Chi chan khi dang o tab Chi tiet ma va khong go trong o nhap; Ctrl/Cmd + 0 van la dua trang ve 100% cua trinh duyet. */
    { const k = e.key, to = (k === '+' || k === '=' || e.code === 'NumpadAdd') ? 1 : (k === '-' || k === '_' || e.code === 'NumpadSubtract') ? -1 : 0;
      if (to && !e.altKey) { const tg0 = (e.target && e.target.tagName) || '', v0 = document.getElementById('view-detail');
        if (!/INPUT|TEXTAREA|SELECT/.test(tg0) && v0 && v0.style.display !== 'none' && proChart && curOhlc) {
          e.preventDefault(); e.stopPropagation();
          const ts = proChart.timeScale(), r = ts.getVisibleLogicalRange();
          if (r) { const b = r.to - r.from, moi = Math.max(20, Math.min(4000, to > 0 ? b * 0.8 : b * 1.25)); ts.setVisibleLogicalRange({ from: r.to - moi, to: r.to }); }
          return; } } }
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const tf = { d: 'D', w: 'W', m: 'M' }[String(e.key || '').toLowerCase()];
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && !tf) return;
    const tg = (e.target && e.target.tagName) || ''; if (/INPUT|TEXTAREA|SELECT/.test(tg)) return;
    const v = document.getElementById('view-detail'); if (!v || v.style.display === 'none' || !curT) return;
    if (tf) { if (curOhlc) { e.preventDefault(); knDoiTF(tf); } return; }       // phim D / W / M = khung ngay / tuan / thang
    const ds = knWlDs(); if (!ds.length) return;
    e.preventDefault();
    const i = ds.indexOf(curT), j = i < 0 ? 0 : Math.max(0, Math.min(ds.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));
    if (ds[j] === curT) return;
    [ds[j + 1], ds[j - 1], ds[j + 2], ds[j - 2]].forEach(knDtNap);     // nap truoc may ma ke tiep -> giu phim van muot
    window.openDetail(ds[j]);
  } catch(x){}
});
setInterval(function(){
if(!document.getElementById('watchStrip')){buildWatchStrip();return;}
try{ROWS().forEach(function(r){if(!r.watch)return;const s=document.getElementById('wlv_'+r.t);if(!s)return;const ch=(r._lv!=null?r._lv:r.chg);if(ch==null)return;s.textContent=(ch>0?'+':'')+(+ch).toFixed(1)+'%';s.style.color=ch>0?'#18A34B':(ch<0?'#E5484D':'#7A828E');});}catch(e){}
try{var _el=document.getElementById('watchStrip');
  if(_el&&window.__wsCmp){
    var _ws=ROWS().filter(function(r){return r.watch&&r.wgrade!=='weak';}).sort(window.__wsCmp);
    var _cur=[].slice.call(_el.querySelectorAll('.wchip')).map(function(c){return c.dataset.t;}).join(',');
    var _new=_ws.map(function(r){return r.t;}).join(',');
    if(_cur!==_new) _ws.forEach(function(r){var c=_el.querySelector('.wchip[data-t="'+r.t+'"]'); if(c) _el.appendChild(c);});
  }}catch(e){}
try{var _vd=document.getElementById('view-detail'); if(_vd&&_vd.style.display!=='none') knVeWl();}catch(e){}
},5000);


// ================= LEADER BOARD =================
(function addLeaderTab(){
  const nav = document.querySelector('nav');
  if (nav && !nav.querySelector('[data-view="leader"]')) {
    const b = document.createElement('button');
    b.className = 'nav-link'; b.dataset.view = 'leader'; b.textContent = 'Leader Board';
    b.onclick = () => showView('leader');
    nav.appendChild(b);
  }
  if (nav) ['market','detail','leader','compare','screener','watch'].forEach(v => {
    const b = nav.querySelector('[data-view="'+v+'"]'); if (b) nav.appendChild(b);
  });
  if (!document.getElementById('lbCss')) {
    const st = document.createElement('style'); st.id = 'lbCss';
    st.textContent = '.wrap,.topbar-in{max-width:min(1920px,99vw)!important}'
      + '@media(min-width:1001px){#dFlex>div:first-child{margin-right:-14px}#dPanel{position:relative;z-index:2}}'
      + '#lbGrid{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,1.12fr) repeat(9,minmax(0,1fr));gap:8px 6px;align-items:start;padding:8px 0 8px}'
      + '#lbGrid .lbCol{background:var(--panel);border:1px solid var(--border);border-radius:8px;padding:5px 4px;min-width:0}'
      + '#lbGrid .lbHd{display:flex;gap:5px;align-items:center;padding-bottom:4px;margin-bottom:5px;border-bottom:2px solid var(--green);color:var(--text)}'
      + '#lbGrid .lbHd>u{flex:none;text-decoration:none;width:16px;height:16px;border-radius:50%;background:var(--green);color:#fff;font-size:9.5px;font-weight:700;display:grid;place-items:center}'
      + '#lbGrid .lbHd>div{flex:1;min-width:0}#lbGrid .lbHd span{display:block;font-weight:700;font-size:10px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '#lbGrid .lbHd small{display:block;font-size:9.5px;line-height:1.25;color:#6B7280;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}#lbGrid .lbHd small b{color:var(--text);font-size:10.5px}#lbGrid .lbHd small em{font-style:normal;font-weight:700}'
      + '#lbGrid .lbR{display:flex;justify-content:space-between;align-items:baseline;gap:3px;padding:2px 6px;margin-bottom:1.5px;border-radius:3px;cursor:pointer;font-size:11.5px;line-height:1.45;white-space:nowrap;overflow:hidden}'
      + '#lbGrid .lbR b{font-weight:700}#lbGrid .lbR span{font-variant-numeric:tabular-nums}'
      + '#lbGrid .lbR b u{display:inline-block;width:15px;text-decoration:none;font-size:9px;font-weight:600;opacity:.7}'
      + '#lbGrid .lbR i{font-style:normal;font-size:8px;margin-left:auto;color:inherit;opacity:.85}#lbGrid .lbR i+span{margin-left:0}'
      + '#lbGrid .lbR em{font-style:normal;font-size:10px;font-weight:700;margin-left:auto;font-variant-numeric:tabular-nums;opacity:.9}#lbGrid .lbR em+span{margin-left:0;min-width:24px;text-align:right}'
      + '.lbLen{color:#128A3E}.lbXuong{color:#D93D42}'
      + '#lbGrid .lbThem{font-size:10px;color:var(--muted,#6B7280);text-align:center;padding:2px 0 0;cursor:pointer;user-select:none}#lbGrid .lbThem:hover{color:var(--green-dark)}'
      + '#lbGrid .lbTopC{grid-column:1;grid-row:1;border-color:var(--green);box-shadow:inset 0 0 0 1px var(--green)}'
      + '#lbGrid .lbDb.h1{grid-column:1;grid-row:2}#lbGrid .lbDb.h2{grid-column:2;grid-row:1}#lbGrid .lbTopC .lbHd span,#lbGrid .lbDb .lbHd span{color:var(--green-dark)}#lbGrid .lbDb{background:#F6FBF8}'
      + '#lbGrid .lbTrong{font-size:10.5px;color:#9CA3AF;padding:4px 4px}'
      + '@media(max-width:1150px){#lbGrid .lbTopC,#lbGrid .lbDb{grid-column:auto;grid-row:auto}#lbGrid{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:minmax(124px,1fr);overflow-x:auto}}';
    document.head.appendChild(st);
  }
  if (!document.getElementById('view-leader')) {
    const d = document.createElement('div');
    d.id = 'view-leader'; d.style.display = 'none';
    const a = document.getElementById('view-compare');
    if (a && a.parentNode) a.parentNode.insertBefore(d, a.nextSibling);
    else { const w = document.querySelector('.wrap'); if (w) w.appendChild(d); }
  }
})();

(function brandLogo(){
  const m = document.querySelector('.logo-mark');
  if (!m || m.dataset.img) return;
  m.dataset.img = '1';
  m.textContent = '';
  m.style.cssText = 'display:inline-flex;width:36px;height:36px;border-radius:9px;background:none;box-shadow:none;align-items:center;justify-content:center;overflow:hidden;flex:none';
  const img = document.createElement('img');
  img.src = 'logo.png';
  img.alt = 'Khoa Nguyen Invest';
  img.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block';
  m.appendChild(img);
})();

(function brandFooter(){
  const f = document.querySelector('footer');
  if (!f || f.dataset.branded) return;
  f.dataset.branded = '1';
  f.innerHTML =
    '<div style="font-style:normal;font-weight:700;font-size:13.5px;color:var(--text)">'
    + '<span class="nbName">Nguyễn Ngọc Anh Khoa</span>'
    + '<span class="nbSep" style="color:var(--border);font-weight:400;margin:0 8px">|</span>'
    + '<a href="tel:0339136452" style="color:var(--green-dark);text-decoration:none">0339 136 452</a>'
    + '<span class="nbSep" style="color:var(--border);font-weight:400;margin:0 8px">|</span>'
    + '<span class="nbTitle">Giám đốc Tư vấn Đầu tư — Chứng khoán KAFI</span>'
    + '</div>'
    + '<div id="footDisc" style="margin-top:7px;font-size:11px;font-style:italic">Số liệu hiệu suất từ mô phỏng lịch sử (backtest) đã gồm phí giao dịch; kết quả quá khứ không đảm bảo tương lai — thông tin chỉ mang tính tham khảo, không phải khuyến nghị đầu tư.</div>';
})();

/* Leader Board — sap xep lai 03/12/2026 (anh Khoa: "loai bot ma, thieu nhieu ma, phan loai nganh lai").
   Luat chon ma: HOSE/HNX co GTGD TB20 >= 4 ty (thi truong dang o ~57% thanh khoan binh thuong) va du 200 phien; UPCoM chi lay ma
   giao dich deu tren ~5 ty/phien (MSR, ACV, VGI, OIL, VEA, PHP, QNS, ABB, DDV, VGT, TVN, HNG, F88). Ma moi len san (DMX, LPS) de san,
   du 200 phien tu hien. Bo nhom "MID" (gom tap) -> chia theo nganh; VN30 = ro hien hanh (VPS getlistckindex, 03/12/2026) — doi ky 01 va 07 hang nam.
   Da loai (thanh khoan < 4 ty): ITC DTD ASM TDC L14 AGR VOS DXP VIP PLC PVC PVB LAS GIL SCS DRC VCS VPG. */
const LB_GOC = {
  "NGÂN HÀNG": ["VCB","BID","CTG","TCB","VPB","MBB","ACB","HDB","STB","SHB","LPB","TPB","MSB","VIB","SSB","EIB","OCB","NAB","NVB","KLB","BVB","VAB","ABB"],
  "CHỨNG KHOÁN": ["SSI","VIX","VND","VCI","HCM","SHS","TCX","VCK","VPX","MBS","CTS","ORS","BSI","FTS","BVS","DSE","VFS","LPS"],
  "BĐS": ["VIC","VHM","VRE","SJS","KDH","NVL","TCH","DXG","VPI","CEO","DIG","PDR","NLG","HDC","KHG","VC3","KOS","TIG","TAL","DXS","NTL","KSF"],
  "BĐS KCN": ["KBC","IDC","BCM","VGC","GVR","SZC","SIP","IJC","PHR","DPR","GEL"],
  "XÂY DỰNG": ["CTD","VCG","CII","HUT","HHV","DPG","FCN","CTI","LCG","MST","CDC","HT1","KSB","BMP","NTP"],
  "THÉP": ["HPG","HSG","NKG","VGS","TVN","MSR"],
  "DẦU KHÍ": ["GAS","BSR","PLX","PVD","PVS","PVT","OIL","PVP"],
  "HÓA CHẤT": ["DGC","DCM","DPM","CSV","BFC","DDV","AAA"],
  "ĐIỆN": ["POW","REE","GEX","GEE","PC1","HDG","NT2","TV2","BWE","PPC"],
  "BÁN LẺ": ["MWG","FRT","PNJ","DGW","PET","DMX"],
  "THỰC PHẨM": ["VNM","MSN","MCH","SAB","QNS","SBT","KDC","DBC","BAF","HAG","HNG","PAN","VHC","ANV","NAF"],
  "VẬN TẢI": ["GMD","VSC","HAH","PHP","VTP"],
  "HÀNG KHÔNG": ["VJC","HVN","ACV","VPL","SCS"],
  "CÔNG NGHỆ": ["FPT","CMG","ELC","CTR","VGI"],
  "DỆT MAY": ["TCM","TNG","MSH","VGT"],
  "BẢO HIỂM": ["BVH","EVF","F88"],
  "KHÁC": ["VEA","DHC","IMP","PTB","MZG","HHP","TDP","VTZ","DCL","TLG","HHS","VVS","CTF"]
};
const LB_VN30 = ["ACB","BID","BSR","CTG","FPT","GAS","GVR","HDB","HPG","LPB","MBB","MCH","MSN","MWG","SAB","SHB","SSB","SSI","STB","TCB","TCX","VCB","VHM","VIB","VIC","VJC","VNM","VPB","VPL","VRE"];
/* 03/12/2026 (2) anh Khoa: "moi ngay chay tu dong, dung nhieu qua, nganh tot nhat len truoc, tap trung ma dang cai thien — mot man hinh".
   Ma trong LB_GOC rot duoi nguong thanh khoan thi tu an, len lai thi tu hien (doc bang gia dashboard_data.js moi ngay). UPCoM khong co trong bang gia -> giu theo danh sach tay.
   03/12/2026 (4) anh Khoa: "VC3, CTF... ban chat la ma bo cung, khong can — chi tap trung ma thi truong danh cho an toan".
   -> KHONG tu them ma la chi vi thanh khoan cao (ma bo cung van co GTGD lon, loc bang so khong ra; VN100 / HNX30 cung lot KOS, VPI, VC3).
      Ma moi muon vao bang phai them tay vao LB_GOC. LB_LOAI = ma bo cung / co dong co dac, khong hien du thanh khoan co cao
      (5 ma dau = BO_CUNG cua he thong B*; con lai em xep theo nhan dinh, anh Khoa sua thi sua o day). */
const LB_UPCOM = ['MSR','ACV','VGI','OIL','VEA','PHP','QNS','ABB','DDV','VGT','TVN'];
const LB_LOAI = new Set(['DCL','VC3','SSB','KHG','VPI', 'CTF','KOS','TAL','KSF','VTZ','MZG','HHP','MST','CDC','VVS','TDP','NAF','TIG','VFS','KLB','HNG','F88']);
const LB_NGUONG = 4000;      // GTGD TB20 toi thieu (trieu dong)
/* So dong moi nganh: toi thieu 6, tu tang cho bang DAY CHIEU CAO man hinh (anh Khoa 04/12: "nhin cut cut, sao khong de dai full trang").
   lbSoDong() do tren DOM that sau khi ve: chieu cao con lai chia cho 2 hang nganh. Dien thoai (<= 1150px, vuot ngang) giu 6. */
let LB_TOP = 6;
function lbSoDong(grid){
  try {
    if ((window.innerWidth || 0) <= 1150) return 6;
    const r = grid.querySelector('.lbCol:not(.lbTopC) .lbR'), hd = grid.querySelector('.lbCol:not(.lbTopC) .lbHd'); if (!r || !hd) return LB_TOP;
    const nb = document.getElementById('nameBar'), duoi = nb && getComputedStyle(nb).display !== 'none' ? nb.offsetHeight : 0;
    const tren = grid.getBoundingClientRect().top + (window.scrollY || 0);
    const con = (window.innerHeight || 800) - tren - duoi - 34;          // 34 = le duoi cua the + khoang tho
    const dong = r.offsetHeight + 1.5, coDinh = hd.offsetHeight + 5 + 18 + 12;   // dau cot + "+n ma" + le o
    return Math.max(6, Math.min(16, Math.floor((con - 8 - 2 * coDinh) / (2 * dong))));
  } catch(e){ return LB_TOP; }
}
const LB_SECTORS = {};       // nhom dang dung (app-shell.js doc cung doi tuong nay)
function lbNhom(){
  const up = new Set(LB_UPCOM), o = {};
  Object.keys(LB_GOC).forEach(n => { o[n] = LB_GOC[n].filter(t => { if (LB_LOAI.has(t)) return false; const r = byT[t]; return up.has(t) || !!(r && r.val20 >= LB_NGUONG); }); });
  o['VN30'] = LB_VN30.filter(t => !LB_LOAI.has(t));
  Object.keys(LB_SECTORS).forEach(k => { delete LB_SECTORS[k]; }); Object.assign(LB_SECTORS, o);
  return o;
}
const lbSyms = () => [...new Set(Object.values(lbNhom()).flat())];
try { lbNhom(); } catch(e){}
const LB_BANDS = [
  {max:400,  label:'Yếu',       rng:'&lt;400',    bg:'#BFE6F7', fg:'#0F3D56'},
  {max:500,  label:'Trung Bình',rng:'400-500',    bg:'#FFFFFF', fg:'#1F2937'},
  {max:550,  label:'Khá',       rng:'500-550',    bg:'#D9EFD9', fg:'#14532D'},
  {max:600,  label:'Khỏe',      rng:'550-600',    bg:'#00A550', fg:'#FFFFFF'},
  {max:1e9,  label:'Rất Khỏe',  rng:'&gt;600',    bg:'#C77DD6', fg:'#FFFFFF'}
];
const lbBand = v => LB_BANDS.find(b => v < b.max) || LB_BANDS[LB_BANDS.length-1];

function lbRangePos(c, L, p){
  if (L-p+1 < 0) return null;
  const s = c.slice(L-p+1, L+1);
  let hi=-Infinity, lo=Infinity;
  for (const x of s){ if(x.h>hi) hi=x.h; if(x.l<lo) lo=x.l; }
  return hi===lo ? 0 : 100*(c[L].c-lo)/(hi-lo);
}
function lbMoneyFlow(c, L, p){
  if (L-p+1 < 0) return null;
  const s = c.slice(L-p+1, L+1);
  let pos=0, neg=0;
  for (let i=1;i<s.length;i++){
    const a=(s[i].h+s[i].l+s[i].c)/3, b=(s[i-1].h+s[i-1].l+s[i-1].c)/3;
    const f=a*s[i].v;
    if (a>b) pos+=f; else if (a<b) neg+=f;
  }
  if (neg===0) return 100;
  return 100-(100/(1+pos/neg));
}
function lbScore(c, L){
  const P=[20,50,100,200];
  let t=0;
  for (const p of P){
    const k=lbRangePos(c,L,p), m=lbMoneyFlow(c,L,p);
    if (k===null||m===null) return null;
    t += k+m;
  }
  return t;
}

// diem tung khung 20/50/100/200 phien (moi khung 0–200 = vi tri gia + dong tien)
function lbPhan(c, L){ const o = []; for (const p of [20,50,100,200]){ const k=lbRangePos(c,L,p), m=lbMoneyFlow(c,L,p); if (k===null||m===null) return null; o.push(Math.round(k+m)); } return o; }
let lbRaw = null, lbLoading = false, lbTimer = null, lbStamp = '', lbScores = null, lbKhoa = '', lbX = {}, lbSoMa = 0; const lbMo = {};
const lbInSession = () => { const d=new Date(), w=d.getDay(), m=d.getHours()*60+d.getMinutes();
  return w>=1 && w<=5 && m>=9*60 && m<=15*60; };

async function lbFetchAll(onProg){
  const now = Math.floor(Date.now()/1000);
  /* Diem so chi nhin lai toi da 200 phien -> 360 ngay lich (~245 phien) la du xa,
     van con bien an toan cho nghi le. Truoc lay 500 ngay, nang hon ~30% khong can thiet. */
  const from = now - 86400*360, to = now + 86400;
  const out = {}; let idx = 0, done = 0; const LB_SYMS = lbSyms(); lbSoMa = LB_SYMS.length;
  await Promise.all(Array.from({length:8}, async () => {
    while (idx < LB_SYMS.length){
      const sy = LB_SYMS[idx++];
      try {
        const r = await fetch(`https://dchart-api.vndirect.com.vn/dchart/history?symbol=${sy}&resolution=D&from=${from}&to=${to}`).then(x=>x.json());
        if (r && r.t && r.t.length >= 200) out[sy] = r.t.map((tt,i)=>({t:tt, h:r.h[i], l:r.l[i], c:r.c[i], v:r.v[i]}));
      } catch(e){}
      done++; onProg && onProg(done, LB_SYMS.length);
    }
  }));
  return out;
}

/* Ve tu BANG DIEM (nho, vai KB) chu khong tu 2,3MB du lieu gia thoi -> luu
   duoc vao localStorage, mo lai tab la hien ngay khong phai tai lai.
   x[ma] = [diem doi so voi 5 phien truoc, KL TB 5 phien / TB 20 phien truoc do, % gia 5 phien, diem khung 20, 50, 100, 200, diem doi so voi PHIEN TRUOC]. Phien dang chay (sang) thi bo nen cuoi khi tinh KL. */
function lbTinhDiem(sang){
  const d = {}, x = {};
  Object.keys(lbRaw || {}).forEach(sy => {
    const c = lbRaw[sy]; if (!c || !c.length) return;
    const L = c.length - 1, v = lbScore(c, L); if (v === null) return;
    d[sy] = Math.round(v);
    const v5 = lbScore(c, L - 5), K = sang ? L - 1 : L;
    let a = 0, b = 0; for (let i = K - 4; i <= K; i++) a += c[i].v; for (let i = K - 24; i <= K - 5; i++) b += c[i].v;
    x[sy] = [v5 === null ? null : Math.round(v - v5), b > 0 ? +((a / 5) / (b / 20)).toFixed(2) : null, c[L - 5].c > 0 ? +((c[L].c / c[L - 5].c - 1) * 100).toFixed(1) : null].concat(lbPhan(c, L) || [null, null, null, null]).concat([(() => { const v1 = lbScore(c, L - 1); return v1 === null ? null : Math.round(v - v1); })()]);
  });
  return { d, x };
}
function lbRender(daDo){
  const grid = document.getElementById('lbGrid');
  if (!grid || !lbScores) return;
  const NH = lbNhom();
  const nhom = Object.entries(NH).map(([name, syms]) => {
    const rows = syms.map(sy => lbScores[sy] == null ? null : { t: sy, sm: lbScores[sy], d1: (lbX[sy] || [])[7] }).filter(Boolean).sort((a, b) => b.sm - a.sm);
    const co = rows.filter(r => r.d1 != null);
    return { name, rows, avg: rows.length ? rows.reduce((s, r) => s + r.sm, 0) / rows.length : 0, d1: co.length ? co.reduce((s, r) => s + r.d1, 0) / co.length : null,
             xep: !/^(KHÁC|VN30)$/.test(name) && rows.length >= 4 };
  }).filter(g => g.rows.length);
  // nganh manh nhat len truoc; nhom qua it ma, "KHAC" va VN30 xep cuoi, khong danh so
  const thu = g => g.name === 'VN30' ? 3 : g.name === 'KHÁC' ? 2 : g.xep ? 0 : 1;
  nhom.sort((a, b) => thu(a) - thu(b) || b.avg - a.avg);
  /* 07/12/2026: dau ▲▼ so voi PHIEN TRUOC (truoc: so voi 5 phien truoc -> HCM giam gia hom nay van hien ▲, anh Khoa: "kho hieu that").
     Nguong 15 diem — mot phien diem thuong chi doi ~20. Cot "Moi rat khoe" van tinh theo 5 phien. */
  const mui = d => d == null || Math.abs(d) < 15 ? '' : `<i class="${d > 0 ? 'lbLen' : 'lbXuong'}" title="${d > 0 ? '+' : ''}${d} điểm so với phiên trước">${d > 0 ? '▲' : '▼'}</i>`;
  /* Ba cot dac biet ben trai, cung kieu o mau voi cot nganh (anh Khoa 03/12: "them cot Top"; roi "2 dong tieu diem nhin ki" -> dua thanh cot):
     TOP MANH NHAT (15 ma, cao 2 hang) | BUT LEN (hang 1) / TIEN VAO (hang 2). Chi tinh ma dang co trong bang (khong lay ma da loai con sot trong cache). */
  const o = r => { const b = lbBand(r.sm); return `background:${b.bg};color:${b.fg}${b.bg === '#FFFFFF' ? ';box-shadow:inset 0 0 0 1px var(--border)' : ''}`; };
  const tat = [...new Set(Object.values(NH).flat())].filter(t => lbScores[t] != null).map(t => { const x = lbX[t] || []; return { t, sm: lbScores[t], d5: x[0], kl: x[1], r5: x[2], d1: x[7] }; });
  const top = tat.slice().sort((a, b) => b.sm - a.sm).slice(0, 10);   // anh Khoa 04/12: "Top manh nhat de top 10 thoi"
  // 03/12 toi: "But len" (diem >= 400, +30) khong co loi the, mua duoi con am (kafi-core research/tplus-lb). Anh Khoa: "phai dat 1 muc nao do — mua suc manh"
  // -> chi lay ma VUA LEN nhom Rat khoe: hom nay >= 600 va 5 phien truoc < 600 (kiem dinh: tu muc 600–650 moi co loi the, o T+10 / T+20).
  const len = tat.filter(r => r.d5 != null && r.sm >= 600 && r.sm - r.d5 < 600).sort((a, b) => b.sm - a.sm).slice(0, LB_TOP);
  const tien = tat.filter(r => r.kl != null && r.kl >= 1.3 && r.r5 != null && r.r5 > 0).sort((a, b) => b.kl - a.kl).slice(0, LB_TOP);
  const dau = (ten, phu, so) => `<div class="lbHd">${so ? `<u>${so}</u>` : ''}<div><span>${ten}</span><small>${phu}</small></div></div>`;
  const trong = '<div class="lbTrong">Chưa có mã nào đạt.</div>';
  const cotTop = `<div class="lbCol lbTopC">${dau('TOP MẠNH NHẤT', top.length + ' mã điểm cao nhất')}` + top.map((r, i) =>
    `<div class="lbR" onclick="openDetail('${r.t}')" style="${o(r)}"><b><u>${i + 1}</u>${r.t}</b>${mui(r.d1)}<span>${r.sm}</span></div>`).join('') + `</div>`;
  const cotLen = `<div class="lbCol lbDb h1" title="Mã vừa lên nhóm Rất khỏe: hôm nay từ 600 điểm, 5 phiên trước còn dưới 600. Số ở giữa = điểm tăng trong 5 phiên">${dau('MỚI RẤT KHỎE', 'vượt 600 trong 5 phiên')}` + (len.map(r =>
    `<div class="lbR" onclick="openDetail('${r.t}')" style="${o(r)}"><b>${r.t}</b><em>+${r.d5}</em><span>${r.sm}</span></div>`).join('') || trong) + `</div>`;
  const cotTien = `<div class="lbCol lbDb h2" title="Khối lượng bình quân 5 phiên gần nhất so với 20 phiên trước đó; chỉ lấy mã từ 1,3 lần và giá 5 phiên tăng">${dau('TIỀN VÀO', 'KL 5 phiên / 20 phiên')}` + (tien.map(r =>
    `<div class="lbR" onclick="openDetail('${r.t}')" style="${o(r)}"><b>${r.t}</b><em>×${r.kl.toFixed(1).replace('.', ',')}</em><span>${r.sm}</span></div>`).join('') || trong) + `</div>`;
  let rk = 0;
  grid.innerHTML = cotTop + cotLen + cotTien + nhom.map(g => {
    const mo = !!lbMo[g.name], hien = mo ? g.rows : g.rows.slice(0, LB_TOP), con = g.rows.length - LB_TOP;
    const body = hien.map(r => `<div class="lbR" onclick="openDetail('${r.t}')" style="${o(r)}"><b>${r.t}</b>${mui(r.d1)}<span>${r.sm}</span></div>`).join('');
    const dl = g.d1 == null || Math.abs(g.d1) < 3 ? '' : ` <em class="${g.d1 > 0 ? 'lbLen' : 'lbXuong'}" title="Điểm trung bình ngành so với phiên trước">${g.d1 > 0 ? '▲' : '▼'}${Math.abs(Math.round(g.d1))}</em>`;
    return `<div class="lbCol">${dau(g.name, `TB <b>${Math.round(g.avg)}</b>${dl}`, g.xep ? ++rk : 0)}${body}`
      + (con > 0 ? `<div class="lbThem" data-n="${g.name}">${mo ? 'Thu gọn' : '+' + con + ' mã'}</div>` : '') + `</div>`;
  }).join('');
  grid.querySelectorAll('.lbThem').forEach(e => { e.onclick = () => { lbMo[e.dataset.n] = !lbMo[e.dataset.n]; lbRender(true); }; });
  // do chieu cao man hinh -> so dong moi nganh; doi thi ve lai dung 1 lan
  if (!daDo) { const n = lbSoDong(grid); if (n !== LB_TOP) { LB_TOP = n; lbRender(true); return; } }
  if (!window.__lbResize) { window.__lbResize = 1; let cho = null;
    window.addEventListener('resize', () => { clearTimeout(cho); cho = setTimeout(() => { const v = document.getElementById('view-leader'); if (v && v.style.display !== 'none' && lbScores) lbRender(); }, 200); }); }
  const st = document.getElementById('lbStatus');
  if (st) st.textContent = lbStamp.replace(/\d+ mã$/, tat.length + ' mã');
}

async function lbLoad(){
  if (lbLoading) return;
  lbLoading = true;
  const st = document.getElementById('lbStatus');
  if (st && !lbRaw) st.innerHTML = '<span class="spin"></span> Đang tải dữ liệu…';
  try {
    lbRaw = await lbFetchAll((d,n)=>{ if (st && !lbRaw && d%25===0) st.innerHTML = '<span class="spin"></span> Đang xử lý ' + d + '/' + n + ' mã…'; });
    /* Tai hong mot phan (mang, API) -> KHONG tinh diem, KHONG ghi cache — ghi la ca phien "0 ma" / bang lech ma khong bao gi
       (cung ho loi voi So sanh truoc day). Bao ro va cho bam tai lai. */
    const soCo = Object.keys(lbRaw).length;
    if (soCo < lbSoMa * 0.8) {
      lbRaw = null;
      if (st) st.innerHTML = 'Chỉ tải được ' + soCo + '/' + lbSoMa + ' mã — chưa tính điểm. <a href="#" onclick="lbLoad();return false">Thử lại</a>';
      lbLoading = false; return;
    }
    let ngay = '';
    const any = Object.values(lbRaw)[0];
    let sang = false;
    if (any) { const d = new Date(any[any.length-1].t*1000 + 7*3600e3); ngay = ('0'+d.getUTCDate()).slice(-2)+'/'+('0'+(d.getUTCMonth()+1)).slice(-2);
      const g = knGioVN(); sang = d.toISOString().slice(0,10) === g.ngay && g.h < 15 + 5/60; }   // nen hom nay ma chua het phien chieu -> so phien sang
    const gioVN = new Date(Date.now() + 7*3600e3).toISOString().slice(11,16);
    lbStamp = (sang ? 'Phiên sáng ' : 'Kết phiên ') + ngay + ' · cập nhật ' + gioVN
            + ' · ' + Object.keys(lbRaw).length + ' mã';
    { const kq = lbTinhDiem(sang); lbScores = kq.d; lbX = kq.x; }
    lbKhoa = knKhoaPhien(KN_MOC_LB);
    knGhiCache('kn_lb5', lbKhoa, { d: lbScores, x: lbX, s: lbStamp });
    lbRaw = null;                       // 2,3MB gia thoi: da tinh xong diem thi tha ra
    lbRender();
  } catch(e){
    if (st) st.textContent = 'Lỗi tải dữ liệu: ' + e.message;
  }
  lbLoading = false;
}

inits.leader = function(){
  const el = $('#view-leader');
  if (!el.dataset.built) {
    el.dataset.built = '1';
    el.innerHTML = `<div class="card" style="padding:14px 14px 12px">
      <div style="display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;margin-bottom:4px">
        <h2 style="margin:0">Leader Board <span class="hint">sức mạnh dòng tiền theo ngành</span></h2>
        <div class="mini" id="lbStatus" style="margin-left:auto"></div>
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;border-bottom:1px solid var(--border);padding-bottom:9px;margin-bottom:2px">
        <span class="mini" style="font-weight:600">Thang điểm:</span>
        ${LB_BANDS.map(b=>{
          const brd = b.bg==='#FFFFFF' ? ';box-shadow:inset 0 0 0 1px var(--border)' : '';
          return `<span style="border-radius:4px;padding:2px 8px;font-size:10.5px;font-weight:700;background:${b.bg};color:${b.fg}${brd}">${b.rng} ${b.label}</span>`;
        }).join('')}
        <span class="mini" style="margin-left:auto;font-style:italic">Ngành mạnh nhất xếp trước · ▲▼ điểm đổi từ 15 so với phiên trước · bấm mã để xem chi tiết</span>
      </div>
      <div id="lbGrid"></div>
    </div>`;
  }
  /* Diem so chi doi theo PHIEN (11h35 het phien sang va 15h05 sau phien, gio VN), T7/CN khong doi.
     Co ban dung phien roi thi ve ngay, khong tai lai 2,3MB va khong quay vong tron. */
  const khoa = knKhoaPhien(KN_MOC_LB);
  if (lbKhoa !== khoa) {
    const luu = knDocCache('kn_lb5', khoa);
    if (luu && luu.d) { lbScores = luu.d; lbX = luu.x || {}; lbStamp = luu.s || ''; lbKhoa = khoa; }
  }
  if (lbScores && lbKhoa === khoa) lbRender();
  else if (!lbLoading) lbLoad();
  /* Moi phut kiem tra xem da qua moc gio moi chua; chua qua thi khong lam gi ca. */
  if (!lbTimer) lbTimer = setInterval(() => {
    const v = document.getElementById('view-leader');
    if (document.visibilityState !== 'visible') return;
    if (!v || v.style.display === 'none' || lbLoading) return;
    if (knKhoaPhien(KN_MOC_LB) !== lbKhoa) lbLoad();
  }, 60000);
};

// ===== Tim kiem tren navbar =====
(function(){
  const q = $('#navQ'), box = $('#navSugg');
  if (!q) return;
  q.addEventListener('input', () => {
    const s = q.value.toUpperCase();
    if (!s) { box.style.display='none'; return; }
    const hits = XALL().filter(r=>r.t.startsWith(s) || (r.n||'').toUpperCase().includes(s)).slice(0,10);
    box.innerHTML = hits.map(r=>`<div onclick="openDetail('${r.t}');document.getElementById('navQ').value='';document.getElementById('navSugg').style.display='none'"><b>${r.t}</b> <span class="mini">${r.n||''} · ${BRD(r.b)}</span></div>`).join('');
    box.style.display = hits.length?'block':'none';
  });
  q.addEventListener('keydown', e => { if (e.key==='Enter') { const t = q.value.toUpperCase().trim(); if (XROW(t)) { window.openDetail(t); q.value=''; box.style.display='none'; } } });
  document.addEventListener('click', e => { if (!e.target.closest('.searchbox')) box.style.display='none'; });
})();

// ================= 1. THỊ TRƯỜNG =================
let mktDone = false, M_STATUS = null, perfChart = null, perfRange = 'all';
function rrect(ctx,x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
const endBadge = { id:'endBadge', afterDatasetsDraw(chart){
  const ctx = chart.ctx;
  chart.data.datasets.forEach((ds,di)=>{
    const meta = chart.getDatasetMeta(di); const pt = meta.data[meta.data.length-1]; if (!pt) return;
    const val = ds.data[ds.data.length-1];
    const txt = (val>=0?'+':'')+val.toFixed(1)+'%';
    ctx.save(); ctx.font = '700 12px Inter, sans-serif';
    const w = ctx.measureText(txt).width + 16;
    ctx.fillStyle = ds.borderColor; rrect(ctx, pt.x+7, pt.y-12, w, 24, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(txt, pt.x+15, pt.y+1); ctx.restore();
  });
}};
window.__perf = { draw: () => { try { drawPerf(); } catch(e){} }, setRange: (r) => { perfRange = r; try { drawPerf(); } catch(e){} }, range: () => perfRange };
function drawPerf(){
  const tpn = SUM.tpn; if (!tpn || !tpn.curve || !tpn.curve.length) return;
  let cv = (typeof bstarCurve === 'function' && bstarCurve()) || tpn.curve;
  if (/^20\d\d$/.test(perfRange)) { const i0 = cv.findIndex(x=>x[0].startsWith(perfRange)); const i1 = cv.findIndex(x=>x[0] > perfRange+'-12-31'); if (i0 < 0) return; cv = cv.slice(Math.max(0, i0-1), i1 < 0 ? cv.length : i1); }  // mốc = điểm cuối năm trước, khớp bảng tháng
  else if (perfRange !== 'all') cv = cv.slice(perfRange==='1y' ? -52 : -26);
  const b0 = cv[0];
  const labels = cv.map(x => x[0].slice(5,7)+'/'+x[0].slice(2,4));
  const dsT = cv.map(x => +(((1+x[1]/100)/(1+b0[1]/100)-1)*100).toFixed(1));
  const dsV = cv.map(x => +(((1+x[2]/100)/(1+b0[2]/100)-1)*100).toFixed(1));
  /* Trong phiên điểm cuối nhúc nhích mỗi 15 giây -> chỉ thay số chứ không dựng
     lại biểu đồ (dựng lại liên tục vừa tốn vừa nháy mắt). */
  if (perfChart && perfChart.__knKey === perfRange && perfChart.data.labels.length === labels.length) {
    try {
      perfChart.data.labels = labels;
      perfChart.data.datasets[0].data = dsT;
      perfChart.data.datasets[1].data = dsV;
      perfChart.update('none');
      return;
    } catch(e){}
  }
  if (perfChart) perfChart.destroy();
  perfChart = new Chart(document.getElementById('cvPerf'), { type:'line',
    data:{ labels, datasets:[
      {label:'Khoa Nguyen Signal', data:dsT, borderColor:'#128A3E', backgroundColor:'#128A3E', pointRadius:0, borderWidth:2.5, tension:.35},
      {label:'VN-Index', data:dsV, borderColor:'#E5484D', backgroundColor:'#E5484D', pointRadius:0, borderWidth:2, tension:.35}]},
    options:{ responsive:true, maintainAspectRatio:false, layout:{padding:{right:70}}, interaction:{mode:'index',intersect:false},
      plugins:{ legend:{labels:{color:'#1F2937', usePointStyle:true, pointStyle:'circle', boxWidth:7, boxHeight:7, font:{weight:600, size:12, family:'Inter'}}},
        tooltip:{callbacks:{label:c=>c.dataset.label+': '+(c.parsed.y>=0?'+':'')+c.parsed.y+'%'}} },
      scales:{ x:{ticks:{color:'#7A828E', maxTicksLimit:10, font:{size:11}}, grid:{display:false}},
               y:{ticks:{color:'#7A828E', callback:v=>v+'%', font:{size:11}}, grid:{color:'#F1F3F6'}} } },
    plugins:[endBadge] });
  perfChart.__knKey = perfRange;
}
async function liveQuote(){
  try {
    let data = null;
    for (let k = 0; k < 7; k++) {
      const day = new Date(Date.now()-k*86400000).toISOString().slice(0,10);
      const r = await jget(`https://api-finfo.vndirect.com.vn/v4/stock_prices?sort=code&q=date:gte:${day}~date:lte:${day}&size=3000`);
      if (r.data && r.data.length > 300) { data = r.data; break; }   // ngay giao dich gan nhat
    }
    if (!data) return false;
    try { window.LIVE_DATE = (data[0]&&data[0].date)||null; } catch(e){}
    let n = 0;
    data.forEach(d=>{ const row = byT[d.code];
      if (!row) { try { const _c = (d.pctChange!=null) ? +(+d.pctChange).toFixed(2) : null; const _x = XTRA[d.code];
        if (_x && _x.b === 'UP') { _x.p = d.close; _x.chg = _c; }
        else if (!_x && (d.floor === 'UPCOM' || d.floor === 'OTC') && d.type === 'STOCK') XTRA[d.code] = {t:d.code, b:'UP', n:'', p:d.close, chg:_c}; } catch(e){} return; }
      try { if (d.date === knGioVN().ngay && +d.basicPrice > 0 && row.__pPub > 0 && String(SUM.asof || '') < d.date) {
        const _k = +d.basicPrice / row.__pPub; if (Math.abs(_k - 1) > 0.015) knChiaTach(d.code, _k); } } catch(e){}
      const _dk = knDuKhop();
      if (_dk === 'ATC' && row.__pNay === d.date) { n++; return; }            // ATC: giu gia khop lien tuc truoc 14:30
      if (d.date === knGioVN().ngay && !(+d.nmVolume > 0)) {                    // chua khop lenh nao hom nay -> gia tham chieu, 0%
        if (+d.basicPrice > 0) { row.p = +d.basicPrice; row.chg = 0; row.vx = 0; } n++; return; }
      if (!_dk) row.__pNay = d.date;
      if (d.close!=null) { const _op=row.p; row.p = d.close; if (_op>0 && d.close>0) { const _k=d.close/_op; ['cap','pe','pb'].forEach(_f=>{ if (typeof row[_f]==='number' && isFinite(row[_f]) && row[_f]!==0) row[_f]=row[_f]*_k; }); } }
      if (d.pctChange!=null) row.chg = +(+d.pctChange).toFixed(2);
      if (row.v20 && d.nmVolume!=null) row.vx = +(d.nmVolume/row.v20).toFixed(6);
      n++; });
    if (n) { const el = document.getElementById('bgeData'); if (el) el.textContent = 'Giá cập nhật lúc ' + new Date().toTimeString().slice(0,5) + ' (phiên ' + data[0].date.slice(8,10)+'/'+data[0].date.slice(5,7) + ') · FA/screener: ' + (SUM.updated||''); }
    if (n) { try { if (typeof dtData!=='undefined' && dtData && dtData.oh && dtData.oh.c && dtData.oh.c.length) updateKpis(dtData.oh.c.length-1); } catch(e){} }
    return n > 0;
  } catch(e){ return false; }
}
function renderTops(){
  const el = document.getElementById('topCs'); if (!el) return;
  const mini2 = (rows, cols) => `<table><tr><th>Mã</th>${cols.map(c=>`<th>${c[0]}</th>`).join('')}</tr>` +
    rows.map(r=>`<tr class="row" onclick="openDetail('${r.t}')"><td><b>${r.t}</b> <span class="mini">${(r.n||'').slice(0,22)}</span></td>${cols.map(c=>`<td class="${c[2]?c[2](r):''}">${c[1](r)}</td>`).join('')}</tr>`).join('') + '</table>';
  const gCols = [['Giá',r=>fmt(r.p,2)],['+/- %',r=>pct(r.chg,2),r=>cls(r.chg)],['KL (tr)',r=>r.vx&&r.v20?fmt(r.vx*r.v20/1e6,2):'—'],['KL xTB20',r=>r.vx?fmt(r.vx,1)+'x':'—',r=>(r.vx||0)>=1.5?'up':'mut'],['GTGD TB20 (tỷ)',r=>fmt((r.val20||0)/1000,0)]];
  const lq = r => (r.val20||0) >= 20000 && r.chg != null;
  el.innerHTML = mini2([...ROWS()].filter(lq).sort((a,b)=>(b.chg||-99)-(a.chg||-99)).slice(0,10), gCols);
  const el2 = document.getElementById('topRs');
  if (el2) el2.innerHTML = mini2([...ROWS()].filter(lq).sort((a,b)=>((b.vx||0)*(b.v20||0))-((a.vx||0)*(a.v20||0))).slice(0,10), gCols);
}
/* ================= B★ — sổ theo năm & top tín hiệu B★ =================
   Nguồn sự thật: window.SIGS.t[mã].m (dấu X = B★, S = bán). Giá: dchart nến ngày (tải khi mở tab).
   Các năm đã khép: window.BSTAR_BOOKS (bstar_books.js). Năm hiện tại: tính sống ở đây, cùng quy ước. */
const BSTAR = { deals:null, px:{}, vni:null, ready:false, thieu:null, loi:{} };   // thieu=null: chua tai xong lan dau
window.__bstar = { S:BSTAR, deals:()=>bstarDeals(), live:(y)=>bstarBookLive(y), curve:()=>bstarCurve(), stats:(cv)=>bstarStats(cv), recent:()=>bstarRecent() };
/* 01/01/2027: so B* (bstar_books.js) moi chot den het 2025. Sang 2027 code hieu "nam nay" = 2027 nen chi tai gia cho deal tu ~giua 6/2026,
   cac deal dau 2026 bi bo -> hero 640% tut con 520%, 131 deal con 120, khong co dong 2026 trong bang thang.
   "Nam song" = nam dau tien CHUA chot trong so (nam sau BSTAR_CURVE.end), khong phai nam tren dong ho. Moi cho tinh song deu dung moc nay. */
function bstarNamSong(){ const C = window.BSTAR_CURVE, yNay = new Date().getFullYear(); const yEnd = (C && C.end) ? +String(C.end).slice(0,4) : yNay - 1; return Math.min(yNay, yEnd + 1); }
function bstarY0(){ return bstarNamSong() + '-01-01'; }
function bstarDeals(){
  if (BSTAR.deals) return BSTAR.deals;
  const out = []; const T = (window.SIGS && window.SIGS.t) || {};
  const iso = ts => new Date((ts+7*3600)*1000).toISOString().slice(0,10);
  Object.keys(T).forEach(t => {
    if (BO_CUNG.has(t)) return;   // mã cấm: không tính vào B★ (danh sách lẫn sổ năm)
    const m = T[t].m || [];
    m.forEach((mk, i) => {
      if (mk[1] !== 'X') return;
      let sell = null;
      for (let k = i+1; k < m.length; k++) { const q = m[k][1]; if (q === 'S') { sell = m[k]; break; } if ('XBTW'.indexOf(q) >= 0) break; }
      out.push({ t, bdate: iso(mk[0]), sdate: sell ? iso(sell[0]) : null });
    });
  });
  out.sort((a,b) => a.bdate < b.bdate ? 1 : -1);
  BSTAR.deals = out; return out;
}
/* Ty trong B* (engine 29/09/2026): dau X mang m[2] = 35 | 25 | 15 (% tai khoan, co tran thanh khoan TK 10 ty -> co the 5-30). Tra null neu ban phat hanh cu chua co. */
let __knBuyMap = null;
function knBuyOf(t, bdate){
  if (!__knBuyMap) { __knBuyMap = {}; const T = (window.SIGS && window.SIGS.t) || {};
    const iso = ts => new Date((ts+7*3600)*1000).toISOString().slice(0,10);
    Object.keys(T).forEach(k => (T[k].m || []).forEach(mk => { if (mk[1] === 'X' && mk[2] > 0) __knBuyMap[k + '|' + iso(mk[0])] = +mk[2]; })); }
  return __knBuyMap[t + '|' + bdate] || null;
}
function knBuyTag(w){ return w ? ' <span title="Tỷ trọng gợi ý: ' + w + '% tài khoản (vốn cuối năm trước)" style="font-size:10px;font-weight:800;padding:0 5px;border-radius:4px;background:#E9F7EF;color:#127A3B;white-space:nowrap">Buy ' + w + '%</span>' : ''; }
/* ===== Nap gia cho B* =====
   Truoc: 15 ma goi CUNG LUC, ma nao hong thi lang le thieu -> bstarCurve bo deal do
   khoi phep tinh -> con so thap hon that ma khong ai biet (486.9 / 592.9 / 600+ tuy
   mang). Nhip 2 phut chi tai lai deal dang mo nen deal da chot ma hong thi ca phien
   khong bao gio duoc tai lai. App dien thoai mang kem nen hong nhieu hon Chrome.
   Gio: toi da 4 lo song song, ma hong thu lai 2 lan, nho gia theo phien trong
   localStorage (chi nho ma tai THANH CONG), nhip 2 phut tai lai ca ma con thieu,
   va bao ro so ma con thieu (BSTAR.thieu) de man hinh khong dua so thap ra nhu that. */
const KN_BS_KHO = 'kn_bstar_px';
function bstarKhoa(){ return knKhoaPhien(KN_MOC_SEC); }
async function bstarTaiMot(sym, from, to){
  const r = await jget(`https://dchart-api.vndirect.com.vn/dchart/history?symbol=${sym}&resolution=D&from=${from}&to=${to}`);
  if (!r || !r.t || !r.t.length) return null;
  const mp = {}; const ds = []; r.t.forEach((ts,i) => { const d = new Date((ts+7*3600)*1000).toISOString().slice(0,10); mp[d] = r.c[i]; ds.push(d); });
  return { mp, ds, last: r.c[r.c.length-1], lastd: ds[ds.length-1] };
}
/* Tai mot danh sach ma: toi da `song` cai cung luc, hong thi thu lai. Tra ve { sym: du_lieu } cua ma thanh cong. */
async function bstarTaiNhom(syms, from, to, song){
  const ra = {}; let hang = syms.slice();
  const cho = ms => new Promise(r => setTimeout(r, ms));
  for (let lan = 0; lan < 3 && hang.length; lan++) {
    if (lan) await cho(lan === 1 ? 700 : 1800);
    const hong = [];
    for (let i = 0; i < hang.length; i += song) {
      await Promise.all(hang.slice(i, i+song).map(async s => {
        try { const r = await bstarTaiMot(s, from, to); if (r) { ra[s] = r; delete BSTAR.loi[s]; } else { hong.push(s); BSTAR.loi[s] = 'rong'; } }
        catch(e){ hong.push(s); BSTAR.loi[s] = String((e && e.message) || 'loi'); }
      }));
    }
    hang = hong;
  }
  return ra;
}
async function bstarLoadPrices(onlyOpen){
  const y = bstarNamSong();
  const moc = new Date(Date.now()-200*86400000).toISOString().slice(0,10);
  const deals = bstarDeals().filter(d => d.bdate >= (y+'-01-01') || d.bdate >= moc);
  const need = new Set(deals.map(d => d.t));
  ((window.BSTAR_CURVE && window.BSTAR_CURVE.carry) || []).forEach(c => need.add(c.t));
  const mo = new Set(deals.filter(d => !d.sdate).map(d => d.t));
  /* 1) Lay tu kho (giu QUA NGAY, khong theo phien): lich su den phien truoc khong doi, con gia
        hom nay bstarGia lay tu bang gia (byT) roi. Ma nao lich su ket thuc truoc phien truoc -> tai lai. */
  const khoa = 'v3';
  const phienTruoc = knPhienTruoc(new Date(Date.now() + 7*3600*1000)).toISOString().slice(0,10);
  const kho = knDocCache(KN_BS_KHO, khoa) || {};
  // Du lich su = bat dau tu thang 12 nam truoc (may phat hanh giu tu 01/12). Truoc: 'ds.length > 100' -> thang 1 den ~cuoi thang 4 moi nam
  // bstar_live.js luon bi bo qua, trang dau hien 'dang tinh'.
  const conTot = r => r && r.lastd && r.lastd >= phienTruoc && r.mp && r.ds && r.ds.length > 15 && r.ds[0] <= (y-1)+'-12-15';
  /* 0) Gia nuong san tu may phat hanh (bstar_live.js, scripts/bstar-live.js): co va con moi thi
        dung ngay -> 602% hien tuc thi ke ca tab an danh, khong phai "dang tinh". */
  try { const L = window.BSTAR_LIVE && window.BSTAR_LIVE.px;
    if (L) { for (const s of need) if (!BSTAR.px[s] && conTot(L[s])) BSTAR.px[s] = L[s];
             if (!BSTAR.vni && conTot(L.VNINDEX)) BSTAR.vni = L.VNINDEX; } } catch(e){}
  if (!BSTAR.vni && conTot(kho.VNINDEX)) BSTAR.vni = kho.VNINDEX;
  /* 1b) Da du tu gia nuong san / kho -> bao san sang va VE NGAY, phan tai moi ben duoi chay ngam.
        Khong thi mo tab an danh voi bstar_live.js van phai doi VN-Index tai lai (co the vai giay). */
  const duSan = !![...need].every(s => BSTAR.px[s]) && !!BSTAR.vni;
  if (duSan && !BSTAR.ready) {
    BSTAR.ready = true; BSTAR.thieu = [];
    try { if (!window.__knLite) { knHeroVe(); renderRecentStar(); } knHieuSuatTuoi(); } catch(e){}
  }
  /* 2) Can tai: lan dau = ma chua co; nhip 2 phut = deal dang mo + moi ma con thieu */
  const can = [...need].filter(s => !BSTAR.px[s] || (onlyOpen && mo.has(s)));
  /* 02/12/2026: truoc chi lay 330 ngay -> sang thang 12 mat gia 01/12 nam truoc..dau nam: deal mua dau nam + vi the chuyen tu nam truoc bi bo,
     hero tu 6xx% rot con 490%. Lay toi thieu tu 15/11 nam truoc. */
  const to = NOW()+86400, from = Math.min(to - 86400*330, Date.UTC(bstarNamSong()-1, 10, 15)/1000);
  const [ra, vni] = await Promise.all([
    bstarTaiNhom(can, from, to, 8),
    bstarTaiNhom(['VNINDEX'], from, to, 1)     // VN-Index luon nap lai: khong thi duong so sanh dung im ca phien
  ]);
  Object.assign(BSTAR.px, ra);
  if (vni.VNINDEX) BSTAR.vni = vni.VNINDEX;
  /* 3) Ghi kho: chi ma thanh cong, ma hong khong ghi de lan sau con tai lai */
  try { const moi = Object.assign({}, kho); for (const s in ra) moi[s] = ra[s]; if (vni.VNINDEX) moi.VNINDEX = vni.VNINDEX; knGhiCache(KN_BS_KHO, khoa, moi); } catch(e){}
  BSTAR.thieu = [...need].filter(s => !BSTAR.px[s]);
  BSTAR.ready = !!BSTAR.vni;
}
function bstarRecent(){
  const y0 = bstarY0();
  const fmt = d => d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(2,4);
  const rows = [];
  // năm hiện tại: tính sống từ dấu X + giá dchart
  bstarDeals().filter(d => d.bdate >= y0).forEach(d => {
    const p = BSTAR.px[d.t]; if (!p) return;
    const bp = p.mp[d.bdate]; if (!(bp > 0)) return;
    const open = !d.sdate; const sp = open ? p.last : p.mp[d.sdate]; if (!(sp > 0)) return;
    const gross = (sp/bp - 1)*100;
    rows.push({ t:d.t, bd:fmt(d.bdate), bdate:d.bdate, bp:+bp.toFixed(2), sp:+sp.toFixed(2), sd: open ? '—' : fmt(d.sdate), ret:+(open ? gross : gross-0.4).toFixed(1), open, buy:knBuyOf(d.t, d.bdate) });
  });
  // tín hiệu ★ mới trong phiên (đã qua scanNewSignals) — chỉ nhận nếu nền siết (a10/a30 < 0.6 tính trên 30 phiên trước hôm nay)
  const tpn = SUM.tpn; const today = knGioVN().ngay;
  ((tpn && tpn.recent) || []).filter(x => x.open && x.today && x.bdate === today).forEach(x => {
    if (!(byT[x.t] && byT[x.t].watch)) return;   // watch da loc: B* (nen chat, MA50, co ban dat, nen >= 5%)
    if (rows.some(r => r.t === x.t && r.open)) return;
    rows.unshift({ t:x.t, bd:x.bd, bdate:x.bdate, bp:x.bp, sp:x.bp*(1+x.ret/100), sd:'—', ret:x.ret, open:true, today:true, buy:(byT[x.t] && byT[x.t].wbuy) || null });
  });
  // các năm đã khép: lấy từ bstar_books.js (giá đã chốt)
  (window.BSTAR_DEALS || []).filter(d => d.b < y0 && !BO_CUNG.has(d.t)).forEach(d => {
    rows.push({ t:d.t, bd:fmt(d.b), bdate:d.b, bp:d.bp, sp:d.sp, sd:fmt(d.s), ret:+(((d.sp/d.bp-1)*100)-0.4).toFixed(1), open:false, buy:knBuyOf(d.t, d.b) });
  });
  rows.sort((a,b) => a.bdate < b.bdate ? 1 : (a.bdate > b.bdate ? -1 : 0));
  return rows;
}
function bstarBookLive(nam){
  const y = nam || new Date().getFullYear(); const ys = String(y);
  const ds = bstarDeals().filter(d => d.bdate.slice(0,4) === ys).map(d => ({...d}));
  if (!BSTAR.vni) return null;
  const cal = BSTAR.vni.ds.filter(d => d >= ys+'-01-01' && d <= ys+'-12-31');   // chi trong nam do: nam da qua (2026 khi dang o 2027) khong lan sang nam sau
  if (!ds.length || !cal.length) return { m:{}, spill:0, year:0, vni: cal.length ? (BSTAR.vni.mp[cal[cal.length-1]]/BSTAR.vni.mp[cal[0]]-1)*100 : 0, n:0, win:0, maxpos:0, maxexp:0, live:true };
  const by = {}; ds.forEach(d => (by[d.bdate] = by[d.bdate] || []).push(d));
  let nav = 100, opn = [], wins = 0, maxpos = 0, maxexp = 0; const mend = {}; let last = 100;
  const FEE = 0.004, MR = 0.13/250;
  for (const d of cal) {
    const still = [];
    for (const p of opn) { const px = bstarGia(p.t, d); if (px > 0) p.cur = p.cost*px/p.px;
      if (p.sdate === d) { nav += p.cur - p.cost - p.cost*FEE; if (p.cur > p.cost) wins++; } else still.push(p); }
    opn = still;
    (by[d] || []).forEach(tr => { const px = bstarGia(tr.t, d); if (!(px > 0)) return;
      const cost = 25; opn.push({ t:tr.t, px, cost, cur:cost, sdate:tr.sdate }); });   // 25% NAV đầu năm, cố định cả năm
    const inv = opn.reduce((a,p) => a+p.cost, 0); maxexp = Math.max(maxexp, inv); maxpos = Math.max(maxpos, opn.length);
    if (inv > nav) nav -= (inv-nav)*MR;
    last = nav + opn.reduce((a,p) => a+p.cur-p.cost, 0); mend[+d.slice(5,7)] = last;
  }
  const m = {}; let prev = 100;
  for (let k = 1; k <= 12; k++) { if (k in mend) { m[k] = (mend[k]/prev-1)*100; prev = mend[k]; } else m[k] = null; }
  const v0 = BSTAR.vni.mp[cal[0]], v1 = BSTAR.vni.mp[cal[cal.length-1]];
  return { m, spill:0, year:last-100, vni:(v1/v0-1)*100, n:ds.length, win:wins, maxpos, maxexp:Math.round(maxexp), live:true };
}
/* Giá dùng cho đường hiệu suất. Riêng NGÀY HÔM NAY lấy giá sống từ bảng giá
   (làm mới 15 giây/lần) -> trong phiên đường hiệu suất chạy theo thị trường chứ
   không phải hết phiên mới nhúc nhích. Ngày cũ vẫn lấy nến ngày đã chốt. */
function bstarNgayVN(){ return new Date(Date.now() + 7*3600*1000).toISOString().slice(0,10); }
/* Giá mới về -> làm tươi trang Hiệu suất ngay trong phiên (trước đây phải hết phiên,
   chờ sổ B★ được xuất bản lại thì đường mới nhúc nhích).
   Bản web vẽ bằng Chart.js; bản app (knLite) có khung riêng nên gọi hook của app-shell. */
function knHieuSuatTuoi(){
  try { if (!window.BSTAR || !BSTAR.ready) return; } catch(e){ return; }
  if (!window.__knLite) {
    try { drawPerf(); } catch(e){}
    try { renderStatsStar(); } catch(e){}
    try { renderMonthlyStar(); } catch(e){}
  }
  try { if (typeof window.__knVePerf === 'function') window.__knVePerf(); } catch(e){}
}
function bstarGia(t, d){
  if (d === bstarNgayVN()) { const r = byT[t]; if (r && r.p > 0) return r.p; }
  const p = BSTAR.px[t]; return p && p.mp[d];
}
function bstarCurve(){
  const C = window.BSTAR_CURVE; if (!C || !C.pts) return null;
  const pts = C.pts.slice();
  if (!BSTAR.ready || !BSTAR.vni) return pts;
  const y0 = String(new Date().getFullYear())+'-01-01';
  if (C.end >= y0) return pts;
  const cal = BSTAR.vni.ds.filter(d => d > C.end);
  if (!cal.length) return pts;
  const ds = bstarDeals().filter(d => d.bdate > C.end);
  const by = {}; ds.forEach(d => (by[d.bdate] = by[d.bdate] || []).push(d));
  let nav = C.nav; const unit = 0.25*C.eq0;   // 25% NAV đầu năm (= NAV cuối năm trước), cố định cả năm
  let opn = (C.carry || []).map(c => ({ t:c.t, px:c.px, cost:c.cost, cur:c.cost, sdate:c.s }));
  const FEE = 0.004, MR = 0.13/250; const wk = d => { const x = new Date(d+'T00:00:00Z'); const day = (x.getUTCDay()+6)%7; x.setUTCDate(x.getUTCDate()-day+3); return x.toISOString().slice(0,10); };
  const live = []; const closed = [];
  for (let i = 0; i < cal.length; i++) { const d = cal[i];
    const still = [];
    for (const p of opn) { const px = bstarGia(p.t, d); if (px > 0) p.cur = p.cost*px/p.px;
      if (p.sdate === d) { const pnl = p.cur - p.cost - p.cost*FEE; nav += pnl; closed.push(pnl/p.cost*100); } else still.push(p); }
    opn = still;
    (by[d] || []).forEach(tr => { const px = bstarGia(tr.t, d); if (!(px > 0)) return; const cost = unit; opn.push({ t:tr.t, px, cost, cur:cost, sdate:tr.sdate }); });
    const inv = opn.reduce((a,p) => a+p.cost, 0); if (inv > nav) nav -= (inv-nav)*MR;
    const eq = nav + opn.reduce((a,p) => a+p.cur-p.cost, 0);
    const last = i === cal.length-1 || wk(cal[i+1]) !== wk(d);
    if (last) live.push([d, +(eq-100).toFixed(2), +((BSTAR.vni.mp[d]/C.vni0-1)*100).toFixed(2)]);
  }
  BSTAR.liveClosed = closed;
  return pts.concat(live);
}
function bstarStats(cv){
  const C = window.BSTAR_CURVE; if (!cv || cv.length < 2) return null;
  const L = cv[cv.length-1]; const at = k => cv[Math.max(0, cv.length-1-k)];
  const rel = (a,b) => ((1+a/100)/(1+b/100)-1)*100;
  let peak = -1e9, mdd = 0; cv.forEach(x => { const e = 1+x[1]/100; peak = Math.max(peak, e); mdd = Math.min(mdd, e/peak-1); });
  const lc = BSTAR.liveClosed || []; const lw = lc.filter(x => x > 0), ll = lc.filter(x => x <= 0);
  const nw = C.wins + lw.length, nl = C.losses + ll.length;
  const aw = nw ? (C.avgw*C.wins + lw.reduce((a,b)=>a+b,0))/nw : 0, al = nl ? (C.avgl*C.losses + ll.reduce((a,b)=>a+b,0))/nl : 0;
  return { all:rel(L[1], cv[0][1]), y1:rel(L[1], at(52)[1]), y3:rel(L[1], at(156)[1]), vall:rel(L[2], cv[0][2]), vy1:rel(L[2], at(52)[2]), vy3:rel(L[2], at(156)[2]),
           maxdd:mdd*100, winrate: nw+nl ? nw/(nw+nl)*100 : 0, rr: al ? Math.abs(aw/al) : 0, ndeal: nw+nl, aw: aw, al: al };
}
function renderStatsStar(){
  try {
    const cv = bstarCurve(); const st = bstarStats(cv); if (!st) return false;
    try { const h0 = document.querySelector('#view-market .hero .card h2'); if (h0 && h0.textContent.indexOf('B★') < 0) h0.textContent = 'Hiệu suất Khoa Nguyen Signal — B★'; } catch(e){}
    const cards = document.querySelectorAll('#view-market .stats4 .card'); if (cards.length < 4) return false;   // 4 the nay da bo, so lieu len hero
    const f = (v, plus) => (v >= 0 ? (plus ? '+' : '') : '−') + Math.abs(v).toFixed(1) + '%';
    const set = (ci, ri, txt, cls) => { const el = cards[ci].querySelectorAll('.perf-row .v')[ri]; if (!el) return; el.textContent = txt; if (cls) el.className = 'v ' + cls; };
    set(0,0,f(st.y1,true), st.y1>=0?'up':'down'); set(0,1,f(st.y3,true), st.y3>=0?'up':'down'); set(0,2,f(st.all,true), st.all>=0?'up':'down');
    set(1,0,f(st.vy1,true)); set(1,1,f(st.vy3,true)); set(1,2,f(st.vall,true));
    set(2,0,st.rr.toFixed(1)); set(2,1,Math.round(st.winrate)+'%'); set(2,2,String(st.ndeal));
    set(3,0,f(st.maxdd,false));
    const h = document.querySelector('#view-market .hero .card h2'); if (h && h.textContent.indexOf('B★') < 0) h.textContent = 'Hiệu suất Khoa Nguyen Signal — B★';
    return true;
  } catch(e){ return false; }
}
function renderMonthlyStar(){
  const el = document.getElementById('moTable'); if (!el || !window.BSTAR_BOOKS) return false;
  const B = Object.assign({}, window.BSTAR_BOOKS);
  for (let yy = bstarNamSong(); yy <= new Date().getFullYear(); yy++) {   // moi nam chua chot trong so deu tinh song (2026 va 2027 khi so moi chot het 2025)
    const live = BSTAR.ready ? bstarBookLive(yy) : null;
    if (live) B[String(yy)] = live;
    else if (!B[String(yy)]) B[String(yy)] = { m:{}, spill:0, year:0, vni:0, n:'…', win:'…', live:true, pending:true };
  }
  const years = Object.keys(B).sort();
  const G = ['#EAF7EF','#D0EFDC','#AEE4C4','#86D7A8','#5CC98C'], R = ['#FDEEEE','#FBD9DA','#F8C2C3','#F3A6A8','#EE8A8D'];
  let nAct = 0, nPos = 0, best = null, worst = null;
  years.forEach(y => { for (let k = 1; k <= 12; k++) { const v = B[y].m[k]; if (v == null || Math.abs(v) < 0.05) continue; nAct++; if (v > 0) nPos++; if (best==null || v > best) best = v; if (worst==null || v < worst) worst = v; } });
  const sum = document.getElementById('moSum');
  if (sum && nAct) sum.innerHTML = `Tỷ lệ tháng có lãi: <b class="up">${Math.round(nPos/nAct*100)}%</b> &nbsp;·&nbsp; Tháng lãi cao nhất: <b class="up">+${best.toFixed(1)}%</b> &nbsp;·&nbsp; Tháng lỗ sâu nhất: <b class="down">−${Math.abs(worst).toFixed(1)}%</b> &nbsp;·&nbsp; Năm có lãi: <b class="up">${years.filter(y => !B[y].pending && B[y].year > 0).length}/${years.filter(y => !B[y].pending).length}</b>`;
  const cell = v => {
    if (v==null || Math.abs(v) < 0.05) return '<td style="border-top:none;text-align:center;padding:6px 0;border-radius:4px;background:#FAFBFC;color:#C6CBD1;font-weight:400">·</td>';
    const i = Math.min(4, Math.floor(Math.abs(v)/15*5));
    const bg = v>0 ? G[i] : R[i], tc = v>0 ? '#0d6e31' : '#B03A3E';
    return `<td style="border-top:none;text-align:center;padding:6px 0;border-radius:4px;background:${bg};color:${tc};font-weight:600">${v>0?'+':'−'}${Math.abs(v).toFixed(1)}</td>`;
  };
  const thS = 'border-bottom:none;text-align:center;padding:4px 0;font-size:11px';
  const head = `<tr><th style="${thS};text-align:left;padding-left:4px">Năm</th>` + Array.from({length:12},(_,i)=>`<th style="${thS}">T${i+1}</th>`).join('') + `<th style="${thS}">Sau 31/12</th><th style="${thS}">Cả năm</th><th style="${thS}">VN-Index</th><th style="${thS}">Deal ★</th></tr>`;
  const rows = years.slice().reverse().map(y => { const b = B[y];
    return `<tr><td style="border-top:none;text-align:left;padding:6px 4px"><b>${y}</b>${b.live?'<span class="hint" style="margin-left:4px">' + (String(y) === String(new Date().getFullYear()) ? 'đang chạy' : 'tạm tính') + '</span>':''}</td>` + Array.from({length:12},(_,i)=>cell(b.m[i+1])).join('')
      + cell(b.spill)
      + `<td style="border-top:none;text-align:center;padding:6px 0;border-radius:4px;background:${b.pending?'#9CA3AF':(Math.abs(b.year)<0.05?'#9CA3AF':(b.year>0?'#128A3E':'#E5484D'))};color:#fff;font-weight:700">${b.pending?'…':(Math.abs(b.year)<0.05?'0.0':(b.year>0?'+':'−')+Math.abs(b.year).toFixed(1))}</td>`
      + `<td style="border-top:none;text-align:center;padding:6px 0;color:#6B7280;font-weight:600">${b.pending?'…':(Math.abs(b.vni)<0.05?'0.0':(b.vni>0?'+':'−')+Math.abs(b.vni).toFixed(1))}</td>`
      + `<td style="border-top:none;text-align:center;padding:6px 0;color:#6B7280;font-weight:500;font-size:11.5px">${b.n} · thắng ${b.win}</td></tr>`; });
  el.innerHTML = `<table style="border-collapse:separate;border-spacing:2px;table-layout:fixed;font-size:12px">` + head + rows.join('') + '</table>'
    + `<div class="hint" style="margin-top:8px">Chỉ deal B★. Mỗi năm một sổ riêng khởi đầu 100, gồm deal mua trong năm, giả định vào hết, mỗi deal đúng 25% NAV đầu năm (cố định cả năm, cuối năm mới cộng lãi), phí 0,4%, vay 13%/năm phần vượt vốn. "Sau 31/12" = lãi/lỗ phát sinh sau 31/12 của deal mua cuối năm bán sang năm sau (thuộc sổ năm mua).</div>`;
  return true;
}
function renderRecentStar(){
  const el = document.getElementById('recentWrap'); if (!el || !window.BSTAR_DEALS) return false;
  let rows;
  if (BSTAR.ready) rows = bstarRecent();
  else {
    // chưa có giá: vẽ ngay khung B★ (deal năm nay chờ giá, các năm cũ đã chốt) để không giật khi giá về
    const y0 = bstarY0(); const fmt = d => d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(2,4);
    rows = bstarDeals().filter(d => d.bdate >= y0).map(d => ({ t:d.t, bd:fmt(d.bdate), bdate:d.bdate, bp:'…', sp:'…', sd:d.sdate ? fmt(d.sdate) : '—', ret:null, open:!d.sdate, buy:knBuyOf(d.t, d.bdate) }))
      .concat((window.BSTAR_DEALS || []).filter(d => d.b < y0 && !BO_CUNG.has(d.t)).map(d => ({ t:d.t, bd:fmt(d.b), bdate:d.b, bp:d.bp, sp:d.sp, sd:fmt(d.s), ret:+(((d.sp/d.bp-1)*100)-0.4).toFixed(1), open:false, buy:knBuyOf(d.t, d.b) })));
  }
  if (!rows.length) return false;
  let yNow = String(new Date().getFullYear());
  let nNow = rows.filter(r => r.bdate.slice(0,4) === yNow).length;
  if (!nNow) { yNow = rows.reduce((m, r) => r.bdate > m ? r.bdate : m, '').slice(0,4); nNow = rows.filter(r => r.bdate.slice(0,4) === yNow).length; }   // dau nam chua co deal: ghi nam gan nhat co deal
  try { const cd = el.closest ? el.closest('.card') : el.parentElement; const h = cd && cd.querySelector('h2'); if (h) h.innerHTML = 'TÍN HIỆU B★ ' + yNow + ' <span class="hint">' + nNow + ' deal · kéo xuống xem từ ' + rows[rows.length-1].bdate.slice(0,4) + '</span>'; } catch(e){}
  const thS = 'position:sticky;top:0;background:#fff;z-index:1';
  let lastY = null; const body = [];
  rows.forEach(d => {
    const y = d.bdate.slice(0,4);
    if (y !== lastY && y !== yNow) body.push(`<tr><td colspan="4" style="padding:10px 4px 4px;font-size:11px;letter-spacing:.06em;color:#6B7280;font-weight:700;border-bottom:1px solid #E5E7EB">NĂM ${y}</td></tr>`);
    lastY = y;
    body.push(`<tr class="row" onclick="openDetail('${d.t}')">
      <td><div class="l1">${d.t} <span class="chip g" style="padding:0 5px">★</span></div><div class="l2">${d.bd}${knBuyTag(d.buy)}</div></td>
      <td><div class="l1" style="font-size:13px">${d.bp}</div></td>
      <td><div class="l1" style="font-size:13px">${typeof d.sp==='number'?(d.sp>=100?d.sp.toFixed(1):d.sp.toFixed(2)):d.sp}</div><div class="l2">${d.open?'<b style="color:'+(d.today?'#128a3e':'#B45309')+';font-weight:700">'+(d.today?'mua hôm nay':'đang mở')+'</b>':d.sd}</div></td>
      <td><span class="${d.ret==null?'mut':(d.ret>=0?'up':'down')}" style="font-size:14px">${d.ret==null?'…':(d.ret>=0?'+':'')+d.ret+'%'}</span></td></tr>`);
  });
  el.innerHTML = `<table class="sigtb"><tr><th style="${thS}">Mã</th><th style="${thS}">Giá mua</th><th style="${thS}">Giá bán</th><th style="${thS}">Lợi suất</th></tr>` + body.join('') + '</table>'
    + `<div class="hint" style="padding:8px 4px 0">Chỉ tín hiệu B★ (nền siết) · mua/bán giá đóng cửa · lợi suất đã trừ phí 0,4% với deal đã bán · các năm cũ lấy từ giá đã điều chỉnh cổ tức.</div>`;
  /* Chieu cao khung cuon do CSS lo: the phai keo bang the chart (align-self:stretch),
     ben trong la khung tuyet doi (position:absolute) nen tu co gian khi doi cua so /
     zoom. Truoc day khoa bang pixel ngay luc ve -> zoom xong con mang trang o duoi
     the chart cho toi nhip 2 phut sau moi ve lai. */
  try { el.style.maxHeight = ''; } catch(e){}
  return true;
}
/* Bang chan doan: mo trang voi ?debug=1 -> hop chu xanh o goc trai duoi, ghi JS ban nao,
   B* nap duoc bao nhieu ma, thieu ma nao, ma loi HTTP cua tung ma hong. Chup mot anh la biet. */
function knDebug(){
  try {
    if (!/[?&]debug=1/.test(location.search)) return;
    let b = document.getElementById('knDbg');
    if (!b) { b = document.createElement('pre'); b.id = 'knDbg';
      b.style.cssText = 'position:fixed;left:8px;bottom:64px;z-index:99999;background:#111;color:#7CFC9A;font:11.5px/1.45 ui-monospace,Menlo,monospace;padding:9px 11px;border-radius:8px;max-width:92vw;white-space:pre-wrap;opacity:.94;margin:0';
      document.body.appendChild(b); }
    const sc = Array.prototype.map.call(document.scripts, x => x.src).find(u => /dashboard_app\.js/.test(u)) || '';
    const cv = (typeof bstarCurve === 'function' && bstarCurve()) || [];
    const kho = localStorage.getItem('kn_bstar_px');
    b.textContent = [
      'JS v=' + (sc.split('?v=')[1] || '?') + ' | SW ' + (navigator.serviceWorker && navigator.serviceWorker.controller ? 'dang dieu khien' : 'khong') + ' | ' + new Date().toLocaleTimeString('vi-VN'),
      'BSTAR ready=' + BSTAR.ready + ' | VN-Index=' + (BSTAR.vni ? 'co (' + BSTAR.vni.lastd + ')' : 'KHONG') + ' | da nap gia=' + Object.keys(BSTAR.px).length + ' ma',
      'thieu: ' + ((BSTAR.thieu || []).join(', ') || '(khong)'),
      'loi:   ' + (Object.keys(BSTAR.loi || {}).length ? JSON.stringify(BSTAR.loi) : '(khong)'),
      'diem cuoi duong: ' + JSON.stringify(cv[cv.length-1] || null) + ' | so diem=' + cv.length,
      'bstar_books: end=' + (window.BSTAR_CURVE ? window.BSTAR_CURVE.end : '?') + ' | SIGS=' + !!(window.SIGS && window.SIGS.t) + ' | kho phien=' + (kho ? Math.round(kho.length/1024) + 'KB' : 'trong')
    ].join('\n');
  } catch(e){}
}
async function bstarInit(){
  knDebug();
  try { if (!window.__knLite) renderMonthlyStar(); await bstarLoadPrices(); if (!window.__knLite) { renderMonthlyStar(); renderRecentStar(); drawPerf(); renderStatsStar(); knHeroVe(); } } catch(e){ try { BSTAR.loi.__init = String((e && e.message) || e); } catch(_){} }
  knDebug();
  /* Nhịp 2 phút: nạp lại nến ngày của các vị thế đang mở + VN-Index rồi vẽ lại
     trang Hiệu suất. Trong phiên, giữa hai nhịp này đường vẫn chạy nhờ giá sống
     (bstarGia lấy giá hôm nay từ bảng giá, làm mới 15 giây/lần). */
  if (!window._bsTimer) window._bsTimer = setInterval(async () => {
    try {
      await bstarLoadPrices(true);
      if (!window.__knLite) { renderRecentStar(); renderMonthlyStar(); knHeroVe(); }
      knHieuSuatTuoi(); knDebug();
    } catch(e){}
  }, 120000);
}
function renderMonthly(){
  if (renderMonthlyStar()) return;
  const el = document.getElementById('moTable'); if (!el) return;
  const tpn = SUM.tpn; if (!tpn || !tpn.curve || !tpn.curve.length) return;
  const ends = {}, order = [];
  tpn.curve.forEach(x => { const k = x[0].slice(0,7); if (!(k in ends)) order.push(k); ends[k] = x; });
  const mret = {}, yend = {}, yorder = [];
  let prev = null;
  order.forEach(k => {
    const y = k.slice(0,4), m = +k.slice(5,7), cur = ends[k];
    const pt = prev ? prev[1] : 0;
    (mret[y] = mret[y] || {})[m] = ((1+cur[1]/100)/(1+pt/100)-1)*100;
    if (!yend[y]) yorder.push(y);
    yend[y] = cur; prev = cur;
  });
  const G = ['#EAF7EF','#D0EFDC','#AEE4C4','#86D7A8','#5CC98C'], R = ['#FDEEEE','#FBD9DA','#F8C2C3','#F3A6A8','#EE8A8D'];
  let nAct = 0, nPos = 0, best = null, worst = null;
  yorder.forEach(y => { for (const m in mret[y]) { const v = mret[y][m]; if (Math.abs(v) < 0.05) continue; nAct++; if (v > 0) nPos++; if (best==null || v > best) best = v; if (worst==null || v < worst) worst = v; } });
  const sum = document.getElementById('moSum');
  if (sum && nAct) sum.innerHTML = `Tỷ lệ tháng có lãi: <b class="up">${Math.round(nPos/nAct*100)}%</b> &nbsp;·&nbsp; Tháng lãi cao nhất: <b class="up">+${best.toFixed(1)}%</b> &nbsp;·&nbsp; Tháng lỗ sâu nhất: <b class="down">−${Math.abs(worst).toFixed(1)}%</b>`;
  const cell = v => {
    if (v==null || Math.abs(v) < 0.05) return '<td style="border-top:none;text-align:center;padding:6px 0;border-radius:4px;background:#FAFBFC;color:#C6CBD1;font-weight:400">·</td>';
    const i = Math.min(4, Math.floor(Math.abs(v)/15*5));
    const bg = v>0 ? G[i] : R[i], tc = v>0 ? '#0d6e31' : '#B03A3E';
    return `<td style="border-top:none;text-align:center;padding:6px 0;border-radius:4px;background:${bg};color:${tc};font-weight:600">${v>0?'+':'−'}${Math.abs(v).toFixed(1)}</td>`;
  };
  const thS = 'border-bottom:none;text-align:center;padding:4px 0;font-size:11px';
  const head = `<tr><th style="${thS};text-align:left;padding-left:4px">Năm</th>` + Array.from({length:12},(_,i)=>`<th style="${thS}">T${i+1}</th>`).join('') + `<th style="${thS}">Cả năm</th><th style="${thS}">VN-Index</th></tr>`;
  let prevY = null; const rows = [];
  yorder.forEach(y => {
    const e = yend[y], pt = prevY ? prevY[1] : 0, pv = prevY ? prevY[2] : 0;
    const yr = ((1+e[1]/100)/(1+pt/100)-1)*100, vr = ((1+e[2]/100)/(1+pv/100)-1)*100;
    rows.push(`<tr><td style="border-top:none;text-align:left;padding:6px 4px"><b>${y}</b></td>` + Array.from({length:12},(_,i)=>cell(mret[y]&&mret[y][i+1]!=null?mret[y][i+1]:null)).join('') + `<td style="border-top:none;text-align:center;padding:6px 0;border-radius:4px;background:${yr>=0?'#128A3E':'#E5484D'};color:#fff;font-weight:700">${yr>0?'+':'−'}${Math.abs(yr).toFixed(1)}</td><td style="border-top:none;text-align:center;padding:6px 0;color:#7A828E">${vr>0?'+':'−'}${Math.abs(vr).toFixed(1)}</td></tr>`);
    prevY = e;
  });
  el.innerHTML = `<table style="border-collapse:separate;border-spacing:2px;table-layout:fixed;font-size:12px">` + head + rows.reverse().join('') + '</table>';
}
function renderRecent(){
  const el = document.getElementById('recentWrap'); if (!el) return;
  if (renderRecentStar()) return;
  // Chua co so B★ (bstar_books.js chua nap): hien 'dang tai' + tu nap lai — KHONG roi ve bang cu (khac bo loc → khach thay so khac)
  el.innerHTML = '<div class="hint" style="padding:28px 8px;text-align:center">Đang tải danh sách tín hiệu B★…</div>';
  if (!window.BSTAR_DEALS && !window.__napBstar) { window.__napBstar = 1; const sc = document.createElement('script'); sc.src = 'bstar_books.js?cb=' + Date.now(); sc.onload = () => { try { bstarInit(); renderRecent(); } catch(e){} }; document.head.appendChild(sc); }
  return;
  const tpn = SUM.tpn; if (!tpn || !tpn.recent) return;
  el.innerHTML = `<table class="sigtb"><tr><th>Mã</th><th>Giá mua</th><th>Giá bán / TT</th><th>Lợi suất</th></tr>` +
    tpn.recent.map(d=>{ const sp = d.bp*(1+(d.ret+(d.open?0.15:0.4))/100); return `<tr class="row" onclick="openDetail('${d.t}')">
      <td><div class="l1">${d.t} ${d.open?(d.today?'<span class="chip g">Mua hôm nay</span>':'<span class="chip a">Đang mở</span>'):''}</div><div class="l2">${d.bd}</div></td>
      <td><div class="l1" style="font-size:13px">${d.bp}</div></td>
      <td><div class="l1" style="font-size:13px">${sp>=100?sp.toFixed(1):sp.toFixed(2)}</div><div class="l2">${d.open?'giá TT':'bán '+d.sd}</div></td>
      <td><span class="${d.ret>=0?'up':'down'}" style="font-size:14px">${d.ret>=0?'+':''}${d.ret}%</span></td></tr>`;}).join('') + '</table>';
}
function loadLiveDeals(){ try { return JSON.parse(localStorage.getItem('kafi_live_deals')) || []; } catch(e){ return []; } }
function saveLiveDeals(a){ try { localStorage.setItem('kafi_live_deals', JSON.stringify(a.slice(-20))); } catch(e){} }
/* Ngay du lieu cua bep (SUM.updated). Deal 'trong phien' chi la tam — bep chay sau gio dong cua moi la phan quyet chinh thuc;
   deal tam co ngay <= ngay bep da chay thi bo (khong xac nhan = khong co lenh), tranh moi trinh duyet giu mot su that rieng. */
function __ngayBep(){ try { return ((SUM.updated||'').match(/\d{4}-\d{2}-\d{2}/)||[])[0] || ''; } catch(e){ return ''; } }
function mergeLiveDeals(){
  const tpn = SUM.tpn; if (!tpn || !tpn.recent) return;
  const cut = Date.now() - 185*86400000; const dd = __ngayBep();
  const store = loadLiveDeals().filter(x => new Date(x.bdate).getTime() > cut && (!dd || x.bdate > dd));
  store.forEach(x => {
    if (BO_CUNG.has(x.t)) return;
    if (tpn.recent.some(y => y.t === x.t && y.bdate === x.bdate)) return;
    tpn.recent.unshift({t:x.t, bd:x.bd, bdate:x.bdate, bp:x.bp, sd:'—', ret:-0.15, open:true, today: x.bdate === knGioVN().ngay ? 1 : 0});
  });
  saveLiveDeals(store);
}
function ensureFreshBanner(){
  try {
    const meta = document.getElementById('bgeData');
    if (!meta || document.getElementById('staleBtn')) return;
    const m = (SUM.updated||'').match(/(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return;
    const age = (Date.now() - new Date(m[1]+'-'+m[2]+'-'+m[3]).getTime()) / 86400000;
    if (age < 5) return;
    const b = document.createElement('button');
    b.id = 'staleBtn'; b.className = 'btn';
    b.style.cssText = 'margin-left:10px;padding:4px 12px;font-size:12px;background:#fdecec;border:1px solid #f0a8ab;color:#c0353a;font-weight:700;border-radius:8px;cursor:pointer';
    b.textContent = 'Dữ liệu cơ bản đã cũ ' + Math.floor(age) + ' ngày — bấm cập nhật (~2 phút)';
    b.onclick = () => { b.remove(); location.reload(); };
    meta.parentNode.appendChild(b);
  } catch(e){}
}
const NL = String.fromCharCode(10);
function laIOS(){
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
         (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}
function daCaiHomeScreen(){
  try { return (window.navigator.standalone === true) ||
    (window.matchMedia && matchMedia('(display-mode: standalone)').matches); } catch(e){ return false; }
}
/* 09/12/2026 (anh Khoa: "sao tren web khong thay thong bao, chi thay tren dien thoai"):
   - Thong bao TRONG TRANG chi ban khi tab dang MO VA DANG NHIN (tab an thi ngung hoi gia de do ton mang).
   - Thong bao MAY CHU day (push-scan, ca khi dong tab) chi toi thiet bi da DANG KY — truoc day nut dang ky chi co trong app dien thoai (cai chuong),
     web may tinh khong co cho nao de dang ky -> may tinh khong bao gio nhan duoc.
   Nay nut nay luon co tren web, 3 trang thai: chua dang ky -> mo bang nhap ma moi (dang ky may nay nhu dien thoai);
   da dang ky nhung trinh duyet chua cap quyen -> xin quyen; da du -> bam de gui thu. */
function knNutTbTrangThai(){
  const b = document.getElementById('notifBtn'); if (!b) return;
  const coApi = 'Notification' in window, dk = (typeof window.knDaDangKy === 'function') && window.knDaDangKy(), quyen = coApi && Notification.permission === 'granted';
  const tt = !dk ? 0 : !quyen ? 1 : 2;
  if (b.dataset.tt === String(tt)) return; b.dataset.tt = String(tt);
  b.textContent = ['🔔 Nhận thông báo trên máy này', '🔔 Bật thông báo realtime', '🔔 Thông báo đã bật'][tt];
  b.title = ['Đăng ký máy này để nhận tín hiệu kể cả khi không mở trang (cần mã mời)', 'Trình duyệt chưa cho phép thông báo — bấm để cấp quyền', 'Máy này đã đăng ký nhận tín hiệu. Bấm để gửi thử một thông báo.'][tt];
  b.style.background = tt === 2 ? '#fff' : '#e8f7ee'; b.style.borderColor = tt === 2 ? '#DDE1E6' : '#7fd2a1'; b.style.color = tt === 2 ? '#6B7280' : '#0d6e31'; b.style.fontWeight = tt === 2 ? '600' : '700';
}
function ensureNotifBanner(){
  const meta = document.getElementById('bgeData');
  if (!meta || document.getElementById('notifBtn')) return;
  const b = document.createElement('button');
  b.id = 'notifBtn'; b.className = 'btn';
  b.style.cssText = 'margin-left:10px;padding:5px 14px;font-size:12px;background:#e8f7ee;border:1px solid #7fd2a1;color:#0d6e31;font-weight:700;border-radius:999px;cursor:pointer';
  setTimeout(knNutTbTrangThai, 0); setInterval(knNutTbTrangThai, 2000);
  b.onclick = async () => {
    if (('Notification' in window) && !((typeof window.knDaDangKy === 'function') && window.knDaDangKy()) && typeof window.knDangKyNhanTinHieu === 'function') { window.knDangKyNhanTinHieu(); return; }
    if (('Notification' in window) && Notification.permission === 'granted' && typeof window.knTestNotify === 'function') { window.knTestNotify(); return; }
    /* Tren iPhone/iPad, Notification API chi ton tai khi web da duoc THEM VAO
       MAN HINH CHINH. Mo bang tab Safari thi khong co API -> phai huong dan. */
    if (!('Notification' in window)) {
      if (laIOS() && !daCaiHomeScreen()) {
        alert('Trên iPhone, thông báo chỉ chạy khi app được thêm vào Màn hình chính.' + NL + NL +
              'Cách làm: mở trang này trong Safari → bấm nút Chia sẻ (ô vuông có mũi tên) →' + NL +
              'chọn "Thêm vào MH chính" → mở app từ biểu tượng vừa tạo → bấm lại chuông này.');
      } else {
        alert('Trình duyệt này không hỗ trợ thông báo.');
      }
      return;
    }
    if (Notification.permission === 'denied') {
      alert(laIOS()
        ? ('Thông báo đang bị chặn.' + NL + NL +
           'Cách mở: vào Cài đặt của iPhone → Thông báo → tìm "Khoa Nguyen Invest" →' + NL +
           'bật "Cho phép Thông báo", rồi mở lại app.')
        : ('Thông báo của trang đang bị CHẶN.' + NL + NL +
           'Cách mở: bấm biểu tượng Ổ KHÓA cạnh thanh địa chỉ, chọn Thông báo: Cho phép, rồi tải lại trang.'));
      return;
    }
    const p = await Notification.requestPermission();
    if (p === 'granted') {
      ntfShow('Khoa Nguyen Signal', 'Đã bật thông báo — có tín hiệu mới sẽ báo ngay tại đây khi app đang mở.', 'kn-welcome');
      knNutTbTrangThai();
    }
  };
  meta.parentNode.appendChild(b);
}
async function verifySignalAt(t, ds){ return null; }
async function retroScanSignals(){
  try {
    const R = (window.SIGS && window.SIGS.recent10) || []; if (!R.length) return;
    const tpn = SUM.tpn; if (!tpn || !tpn.recent) return;
    let store = loadLiveDeals(); let changed = false;
    for (const sg of R) {
      if (BO_CUNG.has(sg.t)) continue;
      if (store.some(x => x.t === sg.t && x.bdate === sg.bdate)) continue;
      if (tpn.recent.some(x => x.t === sg.t && (x.bdate === sg.bdate || x.open))) continue;
      tpn.recent.unshift({t: sg.t, bd: sg.bd, bdate: sg.bdate, bp: sg.bp, sd:'—', ret:0, open:true});
      store.push({t: sg.t, bd: sg.bd, bdate: sg.bdate, bp: sg.bp});
      changed = true;
    }
    if (changed) { saveLiveDeals(store); if (tpn.recent.length > 12) tpn.recent = tpn.recent.slice(0,12); refreshOpenDeals(); }
  } catch(e){}
}
/* Ma dang co vi the mo (marker cuoi la B/X/T hoac A chua co S) -> khong ve mui ten trong phien lan nua.
   23/09/2026: PET B* hom 22/09, sang 23/09 gia vuot nguong kich hoat (tinh tu gia dong cua hom truoc) -> ve them "B" thu hai. */
function knDangGiu(t){
  try {
    const m = (window.SIGS && window.SIGS.t && window.SIGS.t[t] && window.SIGS.t[t].m) || [];
    for (let i = m.length - 1; i >= 0; i--) { const k = m[i][1]; if (k === 'S') return false; if (k === 'B' || k === 'X' || k === 'T' || k === 'A') return true; }
  } catch(e){}
  return false;
}
window.knDangGiu = knDangGiu;
function __nenOk(t){
  try {
    const o = window.SIGS && window.SIGS.t && window.SIGS.t[t];
    const st = o && o.st;
    if (!st || !st.c || !st.c[0]) return false;
    if (String(st.c[0]).toUpperCase().indexOf('YẾU') >= 0) return false;
    return true;
  } catch(e) { return false; }
}
function scanNewSignals(){
  const tpn = SUM.tpn; if (!tpn || !tpn.recent) return;
  // ATO/ATC chi co gia du khop; bang gia chua phai phien hom nay (truoc khop lenh dau, ngay nghi) -> khong xet
  if (knDuKhop() || !knGiaHomNay()) return;
  const biso = knGioVN().ngay;
  const dstr = biso.slice(8,10)+'/'+biso.slice(5,7)+'/'+biso.slice(2,4);
  const qualify = t => { if (BO_CUNG.has(t)) return false; const r = byT[t]; if (!r || !r.watch) return false;   // watch = da loc chi con B*
    const g = (window.SIGS && window.SIGS.trig && window.SIGS.trig[t]) || null; if (!g) return false;
    if (!__nenOk(t)) return false;
    return r.p != null && r.p >= g[0] && r.vx != null && r.v20 && (r.vx * r.v20) >= g[1] && knDuTK(r, r.p, r.vx * r.v20); };
  // tin hieu trong phien rot chuan -> tu rut khoi bang + so
  tpn.recent = tpn.recent.filter(x => !(x.today && x.bdate === biso && !qualify(x.t)));
  const ddB = __ngayBep(); let store = loadLiveDeals().filter(x => !(x.bdate === biso && !qualify(x.t)) && (!ddB || x.bdate > ddB));
  ROWS().forEach(r=>{
    if (!r.watch || r.wgrade === 'weak') return;
    if (!qualify(r.t)) return;
    if (tpn.recent.some(x => x.t === r.t && (x.open || x.bdate === biso))) return;
    const nd = {t:r.t, bd:dstr, bdate:biso, bp:+(+r.p).toFixed(2), sd:'—', ret:-0.15, open:true, today:1};
    tpn.recent.unshift(nd);
    notifyPush('SIG'+r.t, r.t+' — TÍN HIỆU MUA KÍCH HOẠT', 'Cây bùng nổ đạt chuẩn kèm dòng tiền tại giá '+nd.bp+'. Mở dashboard xem chi tiết.', 0, r.t+' KÍCH HOẠT MUA');
    if (!store.some(x => x.t === r.t && x.bdate === biso)) store.push({t:r.t, bd:dstr, bdate:biso, bp:nd.bp});
  });
  saveLiveDeals(store);
  if (tpn.recent.length > 12) tpn.recent = tpn.recent.slice(0,12);
}
function checkWatchAlerts(){
  /* Bac canh bao (moi bac 1 lan/phien/ma — notifyPush tu chan trung):
       W2  : tang >= 2%  — khoi dong
       W4  : tang >= 4%  — nong may (W2 da bao van bao them W4 vi la nguong moi)
       NEAR: gia cham 98.5% diem kich hoat nhung chua vuot — sat diem mua */
  try {
    if (!liveWatch.inSession() || knDuKhop() || !knGiaHomNay()) return;   // ATO/ATC gia du khop, hoac bang gia con la phien truoc
    ROWS().forEach(r=>{
      if (!r.watch || r.wgrade === 'weak' || r.chg == null) return;
      if (knDangGiu(r.t)) return;                    // da mua roi -> khong bao "sat diem mua" lan nua
      const g = (window.SIGS && window.SIGS.trig && window.SIGS.trig[r.t]) || null;
      if (g && r.p != null && r.p >= g[0]) return;  // da co thong bao TIN HIEU MUA lo
      if (g && r.p != null && r.p >= g[0]*0.985)
        notifyPush('NEAR'+r.t, r.t+' — sát điểm mua', 'Giá '+(+r.p).toFixed(2)+', còn cách điểm kích hoạt '+(+g[0]).toFixed(2)+' chưa tới 1.5%. Chuẩn bị sẵn.', 0, r.t+' sát điểm mua');
      if (r.chg >= 4) notifyPush('W4'+r.t, r.t+' +'+(+r.chg).toFixed(1)+'% — NÓNG MÁY', 'Mã trong vùng theo dõi đang tăng tốc mạnh. Canh chặt tới cuối phiên.', 0, r.t+' +'+(+r.chg).toFixed(1)+'%');
      else if (r.chg >= 2) notifyPush('W2'+r.t, r.t+' +'+(+r.chg).toFixed(1)+'% — khởi động', 'Mã trong vùng theo dõi bắt đầu chạy. Để mắt.', 0, r.t+' +'+(+r.chg).toFixed(1)+'%');
    });
  } catch(e){}
}
async function refreshOpenDeals(){
  // dong/mo deal do may phat hanh cap nhat moi phien — o day chi lam moi lai/lo theo gia song
  const tpn = SUM.tpn; if (!tpn || !tpn.recent) return;
  const opens = tpn.recent.filter(d => d.open && d.bdate);
  if (!opens.length) { renderRecent(); return; }
  const now = NOW();
  await Promise.all(opens.map(async d => { try {
    const r = await jget(`https://dchart-api.vndirect.com.vn/dchart/history?symbol=${d.t}&resolution=D&from=${now-30*86400}&to=${now}`);
    const c = r.c; if (!c || !c.length || !(d.bp > 0)) return;
    d.ret = +(((c[c.length-1]/d.bp - 1)*100) - 0.4).toFixed(1);
  } catch(e){} }));
  renderRecent();
}
/* Sut giam sau nhat cua VN-Index, tinh thang tu duong cong thay vi viet cung so —
   truoc day ghi chet -40.3% nen cang chay lau cang sai. curve = [ngay, %he, %vni]. */
function ddVNI(curve){
  if (!curve || !curve.length) return '—';
  let dinh = -Infinity, sau = 0;
  for (const x of curve){
    const v = 1 + (x[2] || 0) / 100;
    if (v > dinh) dinh = v;
    if (dinh > 0){ const d = v / dinh - 1; if (d < sau) sau = d; }
  }
  return '−' + Math.abs(sau * 100).toFixed(1) + '%';
}
/* ===== TRANG DAU (tab He thong) =====
   Mot khung trang duy nhat: gioi thieu + mockup + 6 chi so song + quy trinh 6 buoc.
   Mockup: khung ve bang CSS, ben trong la anh chup that (mock-web.webp / mock-app.webp).
   Che do app bo qua. */
const KN_BUOC = [   /* 12/11/2026: theo brief landing page — mỗi bước một câu */
  ['Thu thập','Data','Giá, thanh khoản và diễn biến thị trường.'],
  ['Bối cảnh','Market','Đánh giá thị trường trước khi tìm cơ hội.'],
  ['Xếp hạng','Score','Lọc và xếp hạng cổ phiếu theo tiêu chí định lượng.'],
  ['Điểm vào/ra','Signal','Mua, bán hoặc đứng ngoài.'],
  ['Tỷ trọng & cắt lỗ','Risk','Vào bao nhiêu, sai thì thoát ở đâu.'],
  ['Rà soát','Review','Theo dõi kết quả, cập nhật dữ liệu, rà hệ thống.']
];
function knHeroHtml(){
  /* Dau Zalo kieu icon app tren dien thoai: o vuong bo goc xanh, chu Zalo trang o giua */
  const zalo = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">'
    + '<rect width="24" height="24" rx="5.4" fill="#0068FF"/>'
    + '<text x="12" y="15.7" text-anchor="middle" font-size="9.8" font-weight="800" letter-spacing="-.4"'
    +   ' font-family="Be Vietnam Pro,Inter,system-ui,sans-serif" fill="#fff">Zalo</text></svg>';
  return `<section id="knHero">
    <div class="kh-in">
      <div class="kh-txt">
        <span class="kh-tag"><i></i>Khoa Nguyen Signal · Hệ thống giao dịch định lượng</span>
        <h1>Đầu tư có quy tắc. <em>Giao dịch có kỷ luật.</em></h1>
        <p class="kh-lead">Hệ thống phân tích dữ liệu thị trường, đánh giá cổ phiếu và xác định điểm mua bán theo bộ quy tắc định lượng.</p>
        <p class="kh-khong">Không dự đoán thị trường. Không chạy theo cảm xúc.</p>
        <div class="kh-num" id="khNum"></div>
      </div>
      <div class="kh-dev">
        <div class="kh-mac">
          <div class="kh-lid"><span class="kh-cam"></span>
            <div class="kh-scr">
              <img src="mock-web.webp?v=5" width="2000" height="1139" alt="GVR — tín hiệu B★, Add và điểm bán trên khoanguyeninvest.vn" decoding="async" fetchpriority="high">
            </div>
          </div>
          <div class="kh-base"></div>
        </div>
        <div class="kh-iph"><div class="kh-ipscr"><span class="kh-island"></span>
          <img src="mock-app.webp?v=3" srcset="mock-app.webp?v=3 2x, mock-app-3x.webp?v=3 3x" width="216" height="484" alt="App Khoa Nguyen Invest — hiệu suất và các deal B★ 2026" decoding="async">
        </div></div>
      </div>
    </div>
    <div class="kh-bot">
      <div class="kh-cta">
        <a class="kh-b1" href="https://zalo.me/g/ykbtyp974" target="_blank" rel="noopener" onclick="try{gtag('event','cta_zalo',{from:'hero'})}catch(e){}">${zalo}Room Zalo trải nghiệm</a>
        <button class="kh-b3" type="button" onclick="knHeroCuon()">Xem số liệu hiệu suất ↓</button>
      </div>
      <p class="kh-root">Nền tảng: <b>Livermore</b> · <b>Wyckoff</b> · <b>CANSLIM</b> · <b>Minervini</b> — phần tự hiệu chỉnh là <b>ngưỡng</b> ở từng bước.</p>
    </div>
    <div class="kh-flow">
      <div class="kf-hd"><h2>Quy trình 6 bước</h2><p>chạy lại toàn sàn sau mỗi phiên</p></div>
      <div class="kf2">${[['Dữ liệu','Giá, thanh khoản, xu hướng thị trường'],['Tín hiệu','Xếp hạng cổ phiếu, điểm mua bán'],['Quản trị','Kiểm soát rủi ro, theo dõi hiệu suất']].map((g,gi)=>`<div class="kf2-c">
        <div class="kf2-h"><i>0${gi+1}</i><div><b>${g[0]}</b><span>${g[1]}</span></div></div>
        <div class="kf2-s">${KN_BUOC.slice(gi*2,gi*2+2).map((b,k)=>`<div><span class="kf2-n">${gi*2+k+1}</span><h3>${b[0]}<em>${b[1]}</em></h3><p>${b[2]}</p></div>`).join('')}</div>
      </div>`).join('')}</div>
    </div>
  </section>`;
}
/* Khung trang dau cao dung mot man hinh: tu dinh (duoi thanh menu) den sat thanh ten ghim.
   Man hinh thap qua (noi dung khong vua) thi de tu nhien, cuon binh thuong. */
function __heroTranMan(){
  try{
    const h = document.getElementById('knHero'); if (!h || innerWidth <= 1000) return;
    const top = h.getBoundingClientRect().top + window.scrollY;
    const ft = document.getElementById('nameBar');
    const botH = ft ? Math.max(0, Math.round(innerHeight - ft.getBoundingClientRect().top)) : 0;
    const want = Math.round(innerHeight - top - botH - 16);
    h.style.minHeight = want > 520 ? want + 'px' : '';
  }catch(e){}
}
addEventListener('resize', __heroTranMan);
window.knHeroCuon = function(){
  try { const c = document.querySelector('#view-market .hero'); if (!c) return;
    window.scrollTo({ top: c.getBoundingClientRect().top + window.scrollY - 64, behavior:'smooth' }); } catch(e){}
};
/* Day so song vao hero. Goi lai moi khi gia ve. */
function knHeroVe(){
  try{
    const num = document.getElementById('khNum'); if (!num) return;
    const cv = bstarCurve(); const st = cv ? bstarStats(cv) : null;
    if (!st) return;
    const f = v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1) + '%';
    const o = (l, v, cls, phu) => `<div><div class="l">${l}</div><div class="v ${cls||''}">${v}</div>${phu ? `<div class="khPhu" style="font-size:11.5px;color:#6B7280;margin-top:2px;white-space:nowrap">${phu}</div>` : ''}</div>`;
    const nam = new Date().getFullYear();
    const dangTinh = BSTAR.thieu == null && window.BSTAR_CURVE && window.BSTAR_CURVE.end < nam + '-01-01';
    const thieu = (BSTAR.thieu || []).length;
    const nhan = 'Hệ thống từ 2019' + (dangTinh ? ' <i style="font-style:normal;color:#D97706">· đang tính ' + nam + '…</i>'
      : thieu ? ' <i style="font-style:normal;color:#D97706" title="' + BSTAR.thieu.join(', ') + '">· đang tải ' + thieu + ' mã</i>' : '');
    const vn = x => x.replace('.', ',');
    num.innerHTML = '<div class="kh-n1">' + o(nhan.replace('Hệ thống từ 2019', 'Lợi nhuận hệ thống từ 2019'), vn(f(st.all)), 'up')
      + o('VN-Index cùng kỳ', vn(f(st.vall)), 'mut') + '</div><div class="kh-n2">'
      + o('Tỷ lệ thắng', Math.round(st.winrate) + '%') + o('Số giao dịch', String(st.ndeal))
      + o('Risk/Reward', vn(st.rr.toFixed(1)), '', (st.aw > 0 && st.al < 0) ? 'Lãi TB ' + vn(f(st.aw)) + ' · Lỗ TB ' + vn(f(st.al)) : '') +   /* 29/12/2026 anh Khoa: "lo trung binh la bao nhieu, no chi co R:R" -> ghi ro lai TB deal thang / lo TB deal thua (tren von tung deal, da tru phi) */
      o('Drawdown tối đa', '−' + vn(Math.abs(st.maxdd).toFixed(1)) + '%', 'down') + '</div>'
      + '<p class="kh-ghi">Sổ mô phỏng theo tín hiệu B★ từ 2019: mỗi deal 25% vốn đầu năm, giá đóng cửa, đã trừ phí 0,4%/deal và lãi vay 13%/năm phần vượt vốn, chưa tính trượt giá. Kết quả quá khứ, không phải cam kết lợi nhuận.</p>';
  }catch(e){}
}
inits.market = async function(){
  if (mktDone) return; mktDone = true;
  const el = $('#view-market');
  const tpn = SUM.tpn || {stats:{}, recent:[], curve:[]};
  const st = tpn.stats || {};
  const dau = window.__knLite ? '' : knHeroHtml();
  el.innerHTML = dau + `
  <div class="hero">
    <div class="card" style="margin-bottom:0">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:8px">
        <h2 style="margin:0">Hiệu suất Khoa Nguyen Signal</h2>
        <div class="seg" id="perfSeg"><button data-r="all" class="on">Tất cả</button><button data-r="1y">1 năm</button><button data-r="6m">6 tháng</button><button data-r="2025">2025</button><button data-r="2026">2026</button></div>
      </div>
      <div style="height:565px"><canvas id="cvPerf"></canvas></div>
    </div>
    <div class="card" style="margin-bottom:0;display:flex;flex-direction:column">
      <h2 style="text-align:center;letter-spacing:.02em">TOP TÍN HIỆU 6 THÁNG QUA</h2>
      <div style="flex:1;min-height:300px;position:relative"><div id="recentWrap" style="position:absolute;top:0;left:0;right:0;bottom:0;overflow:auto"></div></div>
    </div>
  </div>
  <div style="height:16px"></div>
  <div class="card"><h2>Lợi suất theo tháng <span class="hint">% · màu đậm = biên độ lớn · chấm mờ = đứng ngoài thị trường</span></h2><div class="mini" id="moSum" style="margin-bottom:10px"></div><div id="moTable" style="overflow-x:auto"></div></div>`;
  /* App (vỏ app-shell đặt window.__knLite): tab này nằm ẩn, bỏ qua chart + bảng tháng + top cho nhẹ */
  if (!window.__knLite) { drawPerf(); knHeroVe(); setTimeout(__heroTranMan, 0); setTimeout(__heroTranMan, 400); }
  renderRecent();
  if (!window.__knLite) { renderMonthly(); }
  refreshOpenDeals();
  bstarInit();
  if (!window._odTimer) window._odTimer = setInterval(refreshOpenDeals, 120000);
  $('#perfSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    $$('#perfSeg button').forEach(x=>x.classList.remove('on')); b.classList.add('on'); perfRange = b.dataset.r; drawPerf(); });
  const mini = (rows, cols) => `<table><tr><th>Mã</th>${cols.map(c=>`<th>${c[0]}</th>`).join('')}</tr>` +
    rows.map(r=>`<tr class="row" onclick="openDetail('${r.t}')"><td><b>${r.t}</b> <span class="mini">${(r.n||'').slice(0,22)}</span></td>${cols.map(c=>`<td class="${c[2]?c[2](r):''}">${c[1](r)}</td>`).join('')}</tr>`).join('') + '</table>';
  if (!window.__knLite) renderTops();
};

function chartOpts(){ return {layout:{background:{color:'transparent'},textColor:'#6b7280'},grid:{vertLines:{color:'#eef1f4'},horzLines:{color:'#eef1f4'}},timeScale:{borderColor:'#e4e8ec'},rightPriceScale:{borderColor:'#e4e8ec'},autoSize:true}; }
function candleOpts(){ return {upColor:'#18a34b',downColor:'#e5484d',borderUpColor:'#18a34b',borderDownColor:'#e5484d',wickUpColor:'#18a34b',wickDownColor:'#e5484d'}; }
function addLine(ch, times, vals, color, title){ const s = ch.addLineSeries({color, lineWidth:1.5, title, priceLineVisible:false, lastValueVisible:false}); s.setData(times.map((t,i)=>vals[i]!=null?{time:t,value:vals[i]}:null).filter(Boolean)); return s; }

// ================= 2. SCREENER =================
let scInit = false, sortKey = '_capR', sortDir = 1;
const COLS = [
  ['t','Mã'],['sec','Ngành'],['p','Giá'],['_ytd','YTD%'],['npatYoY','LNST YoY%'],['revYoY','DT / TOI YoY%'],
  ['roe','ROE%'],['_peR','P/E'],['_pbR','P/B'],['dy','Cổ tức%'],['_capR','Vốn hóa (tỷ)'],['val20','GTGD TB20 (tỷ)']
];
const PRESETS = {
  watch: {label:'Watchlist hôm nay', f: r => !!r.watch && r.wgrade!=='weak'},
  star:  {label:'Chỉ B★', f: r => !!r.watch && r.wgrade!=='weak' && r.wstar===1},
  growth: {label:'Tăng trưởng cao', f: r => (r.npatYoY||0)>=30 && (r.revYoY||0)>=15},
  value: {label:'Định giá rẻ', f: r => r._peR!=null && r._peR>0 && r._peR<10 && r._pbR!=null && r._pbR<1.5 && (r.roe||0)>=12},
  divi: {label:'Cổ tức cao', f: r => (r.dy||0)>=5},
  ytd: {label:'Dẫn đầu YTD', f: r => (r._ytd||-999)>=20},
  quality: {label:'ROE cao', f: r => (r.roe||0)>=20}
};
const SECTORS = [...new Set(Object.values(SEC_MAP).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi'));
inits.screener = function(){
  if (scInit) return; scInit = true;
  const el = $('#view-screener');
  el.innerHTML = `<div class="card" style="margin-bottom:4px;padding-bottom:8px">
    <div class="filters">
      <div><label>Tìm mã / tên</label><input id="fQ" style="width:140px" placeholder="VD: FPT, thép..."></div>
      <div><label>Ngành</label><select id="fSec" style="max-width:190px"><option value="">Tất cả ngành</option>${SECTORS.map(x=>`<option value="${x}">${x}</option>`).join('')}</select></div>
      <div><label>Sàn</label><select id="fSan"><option value="">Cả hai</option><option value="HO">HOSE</option><option value="HN">HNX</option></select></div>
      <div><label>P/E ≤</label><input id="fPe" type="number"></div>
      <div><label>P/B ≤</label><input id="fPb" type="number"></div>
      <div><label>ROE ≥ %</label><input id="fRoe" type="number"></div>
      <div><label>LNST YoY ≥ %</label><input id="fNp" type="number"></div>
      <div><label>DT / TOI YoY ≥ %</label><input id="fRev" type="number"></div>
      <div><label>Cổ tức ≥ %</label><input id="fDy" type="number"></div>
      <div><label>Vốn hóa ≥ tỷ</label><input id="fCap" type="number"></div>
      <div><label>YTD ≥ %</label><input id="fYtd" type="number"></div>
      <div><label>GTGD ≥ tỷ</label><input id="fVal" type="number"></div>
      <button class="btn" id="fClear">Xóa lọc</button>
    </div>
    <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">${Object.entries(PRESETS).map(([k,p])=>`<span class="pill" data-p="${k}">${p.label}</span>`).join('')}</div>
    <div style="max-height:calc(100vh - 258px);min-height:260px;overflow:auto;margin-top:14px;border-top:1px solid var(--border);padding-top:12px"><table id="scTable"></table></div>
  </div>`;
  ['fQ','fSec','fSan','fPe','fPb','fRoe','fNp','fRev','fDy','fCap','fYtd','fVal'].forEach(id => $('#'+id).addEventListener('input', renderSc));
  $('#fClear').onclick = () => { ['fQ','fPe','fPb','fRoe','fNp','fRev','fDy','fCap','fYtd','fVal'].forEach(id=>$('#'+id).value=''); $('#fSan').value=''; $('#fSec').value=''; activePreset=null; $$('.pill').forEach(p=>p.classList.remove('on')); renderSc(); };
  $$('.pill').forEach(p => p.onclick = () => { activePreset = activePreset===p.dataset.p ? null : p.dataset.p; $$('.pill').forEach(x=>x.classList.toggle('on', x.dataset.p===activePreset)); renderSc(); });
  renderSc();
};
let activePreset = null;
/* nhan "mong": thanh khoan TB20 10-15 ty (engine dat wmong=1). Van vao watchlist, van ve mui ten, nhung ghi ro de tu can nhac. */
function __wmong(r){
  return (r && r.wmong) ? ' <span title="Thanh khoản mỏng: GTGD TB20 dưới 15 tỷ — tín hiệu chỉ hợp lệ nếu phiên nổ kéo TB20 lên ≥ 15 tỷ" style="font-size:9.5px;font-weight:700;padding:0 5px;border-radius:4px;background:#FFF4E5;color:#B45309;vertical-align:1px">mỏng</span>' : '';
}
/* Canh bao "tang nong, loi nhuan chua do" (14/12/2026, anh Khoa: "phuong phap phai ne duoc may thang nhu DCL" -> "chi gan canh bao").
   = gia +80% tro len trong 12 thang VA (loi nhuan 4 quy gan nhat <= 0 HOAC P/E > 40). Nghien cuu scripts/bo-cung (30.261 diem, 2019-2026):
   nhom nay 60 phien sau co luc kem VN-Index >= 40% o 5,7% (2019-21) / 9,1% (2023-26) so diem, phan con lai 0,7-0,8%. Tang nong ma CO loi nhuan thi binh thuong.
   CHI CANH BAO, khong chan tin hieu, khong doi so B*. Thieu so (khong co r12 / P/E / quy) thi khong gan. */
function knNong(r){
  if (!r || !(+r.r12 >= 80)) return null;
  const q = (r.q || []).slice(-4), lo = q.length === 4 && q.reduce(function(s, x){ return s + (+x[3] || 0); }, 0) <= 0;
  if (!lo && !(+r.pe > 40)) return null;
  const vi = lo ? 'lợi nhuận 4 quý gần nhất âm' : 'P/E ' + Math.round(+r.pe) + ' lần';
  return { run: Math.round(+r.r12), lo: lo, pe: r.pe, vi: vi, tit: 'Tăng nóng, lợi nhuận chưa đỡ: giá +' + Math.round(+r.r12) + '% trong 12 tháng, ' + vi + '. Lịch sử: nhóm này có xác suất giảm sâu cao gấp khoảng 10 lần mã thường.' };
}
window.knNong = knNong;
function __wnong(r){ const x = knNong(r);
  return x ? ' <span title="' + x.tit + '" style="font-size:9.5px;font-weight:700;padding:0 5px;border-radius:4px;background:#FDECEC;color:#B42318;vertical-align:1px">nóng</span>' : ''; }
/* nhan trang thai watchlist: B★ (nen siet, tren MA50) hoac B thuong */
function __wchip(r){
  if (!r || !r.watch || r.wgrade==='weak') return '';
  const sao = r.wstar===1;
  return ' <span style="font-size:10px;font-weight:800;padding:1px 6px;border-radius:5px;vertical-align:1px;'
    + (sao ? 'background:#E9F7EF;color:#127A3B' : 'background:#EEF2F6;color:#5B6470') + '">'
    + (sao ? (r.wbuy ? 'Buy ' + r.wbuy + '%' : 'B★') : 'B') + '</span>' + __wmong(r) + __wnong(r);
}
function renderSc(){
  ROWS().forEach(scDerive);
  const q = ($('#fQ').value||'').toUpperCase();
  const num = id => { const v = $('#'+id).value; return v===''?null:+v; };
  const [pe,pb,roe,np,rev,dy,cap,ytd,gtgd] = ['fPe','fPb','fRoe','fNp','fRev','fDy','fCap','fYtd','fVal'].map(num);
  const san = $('#fSan').value, sec = $('#fSec').value;
  let rows = ROWS().filter(r =>
    (!q || r.t.includes(q) || (r.n||'').toUpperCase().includes(q)) &&
    (!san || r.b===san) &&
    (!sec || r.sec===sec) &&
    (pe==null || (r._peR!=null && r._peR>0 && r._peR<=pe)) &&
    (pb==null || (r._pbR!=null && r._pbR<=pb)) &&
    (roe==null || (r.roe||-99)>=roe) &&
    (np==null || (r.npatYoY!=null && r.npatYoY>=np)) &&
    (rev==null || (r.revYoY!=null && r.revYoY>=rev)) &&
    (dy==null || (r.dy||0)>=dy) &&
    (cap==null || (r._capR||0)>=cap) &&
    (ytd==null || (r._ytd!=null && r._ytd>=ytd)) &&
    (gtgd==null || (r.val20||0)/1000>=gtgd)
  );
  if (activePreset) rows = rows.filter(PRESETS[activePreset].f);
  rows.sort((a,b)=>{ const x=a[sortKey], y=b[sortKey]; if(x==null) return 1; if(y==null) return -1; return (x<y?-1:x>y?1:0)*sortDir*-1; });
  const head = '<tr>' + COLS.map(c=>`<th data-k="${c[0]}" class="${sortKey===c[0]?'on':''}"${(c[0]==='t'||c[0]==='sec')?' style="text-align:left"':''}>${c[1]}${sortKey===c[0]?(sortDir>0?' ↓':' ↑'):''}</th>`).join('') + '</tr>';
  const body = rows.slice(0,400).map(r => `<tr class="row" onclick="openDetail('${r.t}')">
    <td><b>${r.t}</b> <span class="mini">${BRD(r.b)}</span>${__wchip(r)}<br><span class="mini">${(r.n||'').slice(0,24)}</span></td>
    <td style="text-align:left"><span class="mini">${r.sec||'—'}</span></td>
    <td>${fmt(r.p,2)}</td>
    <td class="${cls(r._ytd)}">${pct(r._ytd)}</td>
    <td class="${cls(r.npatYoY)}">${pct(r.npatYoY)}</td>
    <td class="${cls(r.revYoY)}">${pct(r.revYoY)}</td>
    <td>${fmt(r.roe,1)}</td>
    <td>${fmt(r._peR,1)}</td>
    <td>${fmt(r._pbR,2)}</td>
    <td>${r.dy?fmt(r.dy,1):'—'}</td>
    <td>${fmt(r._capR,0)}</td>
    <td>${fmt((r.val20||0)/1000,0)}</td></tr>`).join('');
  $('#scTable').innerHTML = head + body;
  $$('#scTable th').forEach(th => th.onclick = () => { const k = th.dataset.k; if (sortKey===k) sortDir*=-1; else { sortKey=k; sortDir=1; } renderSc(); });
}

// ================= 3. CHI TIẾT MÃ =================
let dtInit = false, dtCharts = [], kqChart = null, rtChart = null, curT = null, curOhlc = null;
/* curOhlcFor = ma ma curOhlc dang chua. Doi ma thi curT doi NGAY, con curOhlc phai cho
   tai xong (1-2 giay). Trong khe do, neu lay gia cua ma MOI ap vao nen cua ma CU se ve ra
   "nen ao" dai thoong roi moi tu sua. Moi cho cap nhat gia trong phien phai hoi nenKhopMa(). */
let curOhlcFor = null;
function nenKhopMa(){ return !!(curT && curOhlc && curOhlc.t && curOhlc.t.length && curOhlcFor === curT); }
let dtData = null;
function updateKpis(i){
  if (!dtData) return;
  const oh = dtData.oh, c = oh.c, v = oh.v, t = oh.t, n = c.length;
  if (i == null || i < 0 || i >= n) i = n-1;
  const isNow = i === n-1;
  let sVal = 0, cnt = 0;
  for (let k = Math.max(0, i-19); k <= i; k++){
    let vk = v[k]||0;
    if (k === n-1) { const _lv = liveVolOf(curT, t[k]); if (_lv != null) vk = _lv; }   // cay nen cuoi: dung KL song
    sVal += c[k]*vk; cnt++;
  }
  const gtgd20 = sVal/cnt/1e6;
  const ts = t[i];
  const rt = dtData.rtsAv.filter(x=>x.av<=ts).slice(-1)[0] || {};
  const qq = dtData.qsAv.filter(x=>x.pub<=ts).slice(-1)[0] || {};
  const r = byT[curT] || {};
  const peV = isNow && r.pe != null ? r.pe : rt.pe;
  const pbV = isNow && r.pb != null ? r.pb : rt.pb;
  let capT = null;
  if (rt.cap != null && rt.av != null) {
    const qe = rt.av - 45*86400;  // moc do von hoa = ngay chot quy (av = qe + 45 ngay BCTC)
    let j0 = i; while (j0 > 0 && t[j0] > qe) j0--;
    const p0 = c[j0];
    capT = (p0 > 0 && c[i] > 0) ? (rt.cap/1e12)*(c[i]/p0) : rt.cap/1e12;  // von hoa chay theo gia dong nen
  } else if (isNow && r.cap != null) capT = r.cap/1000;
  const roeV = isNow && r.roe != null ? r.roe : (rt.roe != null ? rt.roe*100 : null);
  const rows = [
    ['Vốn hóa', capT != null ? fmt(capT,1)+' nghìn tỷ' : '—'],
    ['TB GTGD 20 phiên', fmt(gtgd20,0)+' tỷ'],
    ['P/E', fmt(peV,1)],
    ['P/B', fmt(pbV,2)],
    ['ROE', roeV != null ? fmt(roeV,1)+'%' : '—'],
    ['RS', r.rs != null ? r.rs+'/99' : '—'],
    ['+/- DT quý gần nhất', `<span class="${cls(qq.revY)}">${pct(qq.revY,1)}</span>`],
    ['+/- LN quý gần nhất', `<span class="${cls(qq.npY)}">${pct(qq.npY,1)}</span>`]
  ];
  const el = document.getElementById('dSide');
  if (!el) return;
  if (el.dataset.built !== '1') {
    el.innerHTML = `<div style="font-weight:700;font-size:14.5px;margin:4px 0 2px">Chỉ số cơ bản</div>
      ${rows.map(k=>`<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:9.5px 0;border-bottom:1px solid var(--border);font-size:13.5px">
        <span style="color:var(--muted)">${k[0]}</span><span class="kpiV" style="font-weight:700">${k[1]}</span></div>`).join('')}`;
    el.dataset.built = '1';
    return;
  }
  const vals = el.getElementsByClassName('kpiV');
  for (let ix = 0; ix < rows.length && ix < vals.length; ix++) {
    const html = String(rows[ix][1]);
    if (vals[ix].innerHTML !== html) vals[ix].innerHTML = html;   // chi ghi khi that su doi
  }
}
// KL "song" cua 1 cay nen: chi tra ve khi cay nen do DUNG la phien ma feed song dang bao.
// Lech ngay -> tra null -> moi thu quay ve dung so cua chart. KHONG bao gio ghi vao curOhlc.
function liveVolOf(tk, barTs){
  try {
    const r = byT[tk];
    if (!r || r.vx == null || !r.v20 || !window.LIVE_DATE) return null;
    const d = new Date(barTs*1000);
    const ds = d.getUTCFullYear()+'-'+('0'+(d.getUTCMonth()+1)).slice(-2)+'-'+('0'+d.getUTCDate()).slice(-2);
    return ds === window.LIVE_DATE ? r.vx*r.v20 : null;
  } catch(e){ return null; }
}
function updateDPx(i){
  const el = document.getElementById('dPx'); if (!el || !curOhlc) return;
  const r = byT[curT] || {};
  const c = curOhlc.c, v = curOhlc.v, n = c.length;
  const idx = (i == null || i < 0 || i >= n) ? n-1 : i;
  const isNow = idx === n-1;
  const p = isNow && r.p != null ? r.p : c[idx];
  const chg = isNow && r.chg != null ? r.chg : (idx > 0 ? (c[idx]/c[idx-1]-1)*100 : 0);
  const col = chg > 0 ? '#18A34B' : (chg < 0 ? '#F23645' : '#787B86');
  let vol = (v[idx]||0)/1e6;
  let vx = null;
  const lv = isNow ? liveVolOf(curT, curOhlc.t[idx]) : null;
  if (lv != null && r.vx != null) { vx = Math.round(r.vx*100); vol = lv/1e6; }
  else { let sm=0, cnt=0; for (let k=Math.max(0,idx-19); k<=idx; k++){ sm+=(v[k]||0); cnt++; }
         const tb = cnt ? sm/cnt : 0; if (tb>0) vx = Math.round((v[idx]||0)/tb*100); }
  const d = new Date(curOhlc.t[idx]*1000);
  const ngay = ' <span class="mini" style="font-weight:600;display:block;line-height:1.35;min-height:16px">' + ('0'+d.getUTCDate()).slice(-2)+'/'+('0'+(d.getUTCMonth()+1)).slice(-2)+'/'+String(d.getUTCFullYear()).slice(2) + '</span>';
  const htmlL = `${fmt(p,2)} <span style="font-size:15px;font-weight:700">(${chg>0?'+':''}${fmt(chg,1)}%)</span>${ngay}`;
  const htmlR = `KL ${Math.round(vol*1e6).toLocaleString("en-US")}${vx!=null?` <span style="font-weight:700;color:${vx>=150?'#B45309':'var(--muted)'}">(${vx}%)</span>`:''}`;
  if (el.dataset.built !== '1') {
    el.innerHTML = `<div id="dPxL" style="font-size:27px;font-weight:800;line-height:1;white-space:nowrap"></div><div id="dPxR" style="font-size:14px;font-weight:800;white-space:nowrap"></div>`;
    el.dataset.built = '1';
  }
  const L = document.getElementById('dPxL'), R = document.getElementById('dPxR');
  if (L) { if (L.style.color !== col) L.style.color = col; if (L.innerHTML !== htmlL) L.innerHTML = htmlL; }
  if (R && R.innerHTML !== htmlR) R.innerHTML = htmlR;
}
function renderDHead(){
  const el = document.getElementById('dHead'); if (!el || !curOhlc) return;
  const r = XROW(curT) || {};
  const c = curOhlc.c, n = c.length;
  const p = r.p != null ? r.p : c[n-1];
  const chg = r.chg != null ? r.chg : (n>1 ? (c[n-1]/c[n-2]-1)*100 : 0);
  const col = chg > 0 ? '#18A34B' : (chg < 0 ? '#F23645' : '#787B86');
  const vol = ((curOhlc.v[n-1]||0)/1e6);
  const vx = r.vx != null ? Math.round(r.vx*100) : null;
  el.innerHTML = `<div style="display:flex;align-items:center;gap:10px">
    <div id="dLogo" style="width:44px;height:44px;flex:none;border-radius:50%;overflow:hidden;border:1px solid var(--border);background:var(--green-soft);display:flex;align-items:center;justify-content:center">
      <span style="color:var(--green-dark);font-weight:800;font-size:${curT.length>3?10:12}px">${curT}</span>
    </div>
    <div style="flex:1;min-width:0">
      <div style="font-size:19px;font-weight:800;line-height:1.15">${curT} <span class="mini" style="font-weight:600">${BRD(r.b)}</span></div>
      <div class="mini" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${r.n||''}</div>
    </div>
  </div>
  <div id="dPx" style="margin:10px 0 2px;display:flex;justify-content:space-between;align-items:baseline;gap:8px"></div>`;
  updateDPx(null);
  const img = new Image();
  img.onload = () => { const d = document.getElementById('dLogo'); if (d) { d.innerHTML = ''; img.style.cssText = 'width:100%;height:100%;object-fit:contain;background:#fff'; d.appendChild(img); } };
  img.src = 'https://cdn.simplize.vn/simplizevn/logo/' + curT + '.jpeg';
}
function renderSigTab(){
  const box = document.getElementById('tab-sig'); if (!box) return;
  const src = document.getElementById('dTpn');
  let html = (src && src.innerHTML) || '';
  const tix = {}; if (curOhlc) curOhlc.t.forEach((tt,ii)=>{ tix[tt]=ii; });
  const deals = []; let od = null;
  (curMarkers||[]).forEach(m => {
    const ii = tix[m.time];
    const d = new Date(m.time*1000);
    const ds = ('0'+d.getUTCDate()).slice(-2)+'/'+('0'+(d.getUTCMonth()+1)).slice(-2)+'/'+String(d.getUTCFullYear()).slice(2);
    if (m.position === 'belowBar') {
      // BUY / BUY-sao / THIN deu la lenh THAT (computeTPN deu set inPos=true). Chi WEAK la khong vao lenh.
      if (m.text === 'BUY' || m.text === 'BUY\u2605' || m.text === 'THIN')
        od = { bd: ds, bp: (ii!=null&&curOhlc)?curOhlc.c[ii]:null, add: false, loai: m.text };
      else if (m.text === 'ADD' && od) od.add = true;
    } else if (od) { od.sd = ds; od.ret = m.text; deals.push(od); od = null; }
  });
  if (od) { od.sd = '—'; od.ret = 'đang mở'; deals.push(od); }
  if (deals.length) {
    html += `<div style="font-weight:700;font-size:14.5px;margin:16px 0 4px">Lịch sử tín hiệu mã này <span class="hint">${deals.length} deal</span></div>
    <table style="font-size:12.5px"><tr><th style="text-align:left">Mua · giá</th><th>Bán</th><th>Kết quả</th></tr>` +
      deals.slice().reverse().map(x => `<tr><td style="text-align:left"><b>${x.bd}</b> @${x.bp!=null?fmt(x.bp,2):'—'}${x.loai==='BUY\u2605'?' <span class="chip g" style="font-size:10.5px">★</span>':(x.loai==='THIN'?' <span class="chip" style="font-size:10.5px;background:#fef6e7;color:#b45309">Nền mỏng</span>':'')}${x.add?' <span class="chip g" style="font-size:10.5px">+Bồi</span>':''}</td>
      <td>${x.sd}</td><td class="${x.ret==='đang mở'?'mut':((''+x.ret).indexOf('-')===0?'down':'up')}" style="font-weight:700">${x.ret}</td></tr>`).join('') + '</table>';
  } else {
    html += '<div class="mini" style="margin-top:14px">Hệ thống chưa từng có tín hiệu mua với mã này trong dữ liệu hiện có.</div>';
  }
  box.innerHTML = html;
}
// ===== TAB KHOP LENH + NHIP 1 GIAY (nguon VPS) =====
window.__vpsOk = 0; window.__vpsQ = null; window.__vpsTape = []; window.__vpsProf = {}; window.__mthOpen = false; window.__mthFor = null;
function mthNum(n){ try { return (Math.round(n)).toLocaleString('vi-VN'); } catch(e){ return String(n); } }
function mthPx(p){ return (Math.round(p*100)/100).toFixed(1).replace('.', ','); }
function mthTy(v){ const x = v/1e6; if (Math.abs(x) > 0 && Math.abs(x) < 0.1) return (Math.round(v/100)/10).toString().replace('.', ',') + ' tr'; return (Math.abs(x) >= 100 ? Math.round(x) : (Math.round(x*10)/10)).toString().replace('.', ',') + ' tỷ'; }
function mthG(s){ const a = String(s||'').split('|'); const p = +a[0]||0, v = (+a[1]||0)*10; return [p, v]; }
function mthSide(p, prev){
  try {
    const pa = mthG(prev.g4)[0], pb = mthG(prev.g1)[0];
    if (pa > 0 && p >= pa) return 'M';
    if (pb > 0 && p <= pb) return 'B';
    const lp = +prev.lastPrice || 0;
    if (p > lp) return 'M';
    if (p < lp) return 'B';
  } catch(e){}
  return null;
}
function mthPush(p, kl, side){
  const d = new Date();
  const hm = ('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2)+':'+('0'+d.getSeconds()).slice(-2);
  window.__vpsTape.push([hm, p, kl, side]);
  if (window.__vpsTape.length > 500) window.__vpsTape.splice(0, 150);
  const k = (Math.round(p*100)/100).toFixed(2);
  const a = window.__vpsProf[k] || (window.__vpsProf[k] = [0,0]);
  a[side === 'M' ? 0 : 1] += kl;
}
async function loadMatch(){
  window.__mthOpen = true;
  const box = document.getElementById('tab-mth'); if (!box || !curT) return;
  if (window.__mthFor === curT) { renderMatch(); return; }
  window.__mthFor = curT; window.__vpsTape = []; window.__vpsProf = {}; window.__vpsQ = null;
  box.innerHTML = '<div class="mini">Đang tải khớp lệnh…</div>';
  try {
    const to = Math.floor(Date.now()/1000);
    const r = await (await fetch('https://dchart-api.vndirect.com.vn/dchart/history?symbol=' + curT + '&resolution=1&from=' + (to - 86400*4) + '&to=' + to, {cache:'no-store'})).json();
    const n = ((r && r.t) || []).length;
    if (n) {
      const dk = ts => Math.floor((ts + 7*3600) / 86400);
      const last = dk(r.t[n-1]);
      let prevC = null;
      for (let i = 0; i < n; i++) {
        if (dk(r.t[i]) !== last) continue;
        const c = r.c[i], v = r.v[i] || 0;
        if (!(v > 0)) { prevC = c; continue; }
        const side = prevC === null ? 'M' : (c > prevC ? 'M' : (c < prevC ? 'B' : (window.__vpsTape.length ? window.__vpsTape[window.__vpsTape.length-1][3] : 'M')));
        prevC = c;
        const d = new Date((r.t[i] + 7*3600) * 1000);
        const hm = ('0'+d.getUTCHours()).slice(-2)+':'+('0'+d.getUTCMinutes()).slice(-2);
        window.__vpsTape.push([hm, c, v, side]);
        const k = (Math.round(c*100)/100).toFixed(2);
        const a = window.__vpsProf[k] || (window.__vpsProf[k] = [0,0]);
        a[side === 'M' ? 0 : 1] += v;
      }
    }
  } catch(e){}
  try { const j = await (await fetch('https://bgapidatafeed.vps.com.vn/getliststockdata/' + curT, {cache:'no-store'})).json(); if (j && j[0]) window.__vpsQ = j[0]; } catch(e){}

  try {
    const q0 = window.__vpsQ;
    if (!q0 || !(+q0.lot > 0)) {
      const dd = new Date(Date.now() - 30*86400000).toISOString().slice(0,10);
      const sp = await (await fetch('https://api-finfo.vndirect.com.vn/v4/stock_prices?q=code:' + curT + '~date:gte:' + dd + '&size=40', {cache:'no-store'})).json();
      let d0 = null; ((sp && sp.data) || []).forEach(x => { if ((+x.nmVolume || 0) > 0 && (!d0 || x.date > d0.date)) d0 = x; });
      if (d0) {
        let f0 = {};
        try { const fg = await (await fetch('https://api-finfo.vndirect.com.vn/v4/foreigns?q=code:' + curT + '&sort=tradingDate&size=12', {cache:'no-store'})).json();
          ((fg && fg.data) || []).forEach(x => { if (x.tradingDate === d0.date) f0 = x; }); } catch(e){}
        window.__vpsQ = { sym: curT, __eod: d0.date,
          c: d0.ceilingPrice, f: d0.floorPrice, r: d0.basicPrice,
          openPrice: d0.open, highPrice: d0.high, lowPrice: d0.low, avePrice: d0.average,
          lastPrice: d0.close, lot: (d0.nmVolume || 0) / 10,
          fBVol: (f0.buyVol || 0) / 10, fSVolume: (f0.sellVol || 0) / 10,
          fBValue: (f0.buyVal || 0) / 1000, fSValue: (f0.sellVal || 0) / 1000,
          fRoom: (f0.currentRoom || 0) / 10 };
      }
    }
  } catch(e){}

  renderMatch();
}
function renderMatch(){
  const box = document.getElementById('tab-mth'); if (!box) return;
  const q = window.__vpsQ, tp = window.__vpsTape || [], pf = window.__vpsProf || {};
  const row = byT[curT] || {};
  const UPC = '#18A34B', DNC = '#F23645', REFC = '#E0A82E', MUT = '#7A828E', LN = '#E8EAEF';
  const ref = q ? (+q.r || 0) : 0;
  const col = p => ref > 0 ? (p > ref ? UPC : (p < ref ? DNC : REFC)) : '#1F2937';
  let h = '';
  if (q && q.__eod) { const dp = q.__eod.split('-'); h += '<div style="font-size:11.5px;color:#7A828E;background:#F4F6F8;border-radius:8px;padding:7px 11px;margin-bottom:13px">Số liệu phiên <b style="color:#1F2937;font-weight:700">' + dp[2] + '/' + dp[1] + '</b> · phiên mới chưa mở</div>'; }

  if (q) {
    const st = [
      ['Trần', +q.c, '#B44BD8'], ['TC', ref, REFC], ['Sàn', +q.f, '#00B7C3'],
      ['Mở', +q.openPrice, col(+q.openPrice)], ['Cao', +q.highPrice, col(+q.highPrice)], ['Thấp', +q.lowPrice, col(+q.lowPrice)]
    ].filter(x => x[1] > 0).map(x => x[0] + ' <b style="font-weight:800;color:' + x[2] + '">' + mthPx(x[1]) + '</b>').join('<span style="margin:0 3px;color:#C8CED6">·</span>');
    const av = +q.avePrice || 0;
    h += '<div style="font-size:12.5px;color:' + MUT + ';line-height:2.05;margin-bottom:15px;font-variant-numeric:tabular-nums">' + st
      + (av > 0 ? '<span style="margin:0 3px;color:#C8CED6">·</span><span style="background:#FFF4D6;border-radius:6px;padding:3px 8px;white-space:nowrap">TB <b style="font-weight:800;font-size:13.5px;color:' + col(av) + '">' + mthPx(av) + '</b></span>' : '')
      + '</div>';
  }

  let vm = 0, vb = 0;
  for (const k in pf) { vm += pf[k][0] * (+k); vb += pf[k][1] * (+k); }
  if (vm + vb > 0) {
    const pM = vm / (vm + vb) * 100, net = vm - vb;
    h += '<div style="font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:' + MUT + ';margin:0 0 8px;display:flex;justify-content:space-between;align-items:center">'
      + '<span>Dòng tiền trong ngày</span><span style="font-weight:700;letter-spacing:0;text-transform:none;font-size:11px;color:' + (net >= 0 ? UPC : DNC) + '">' + (net >= 0 ? 'mua ròng ' : 'bán ròng ') + mthTy(Math.abs(net)) + '</span></div>'
      + '<div style="margin-bottom:16px"><div style="display:flex;height:10px;border-radius:99px;overflow:hidden;background:#F4F6F8">'
      + '<i style="display:block;height:100%;width:' + pM.toFixed(1) + '%;background:' + UPC + '"></i>'
      + '<i style="display:block;height:100%;width:' + (100-pM).toFixed(1) + '%;background:' + DNC + '"></i></div>'
      + '<div style="display:flex;justify-content:space-between;font-size:11.5px;color:' + MUT + ';margin-top:6px">'
      + '<span>mua chủ động <b style="font-weight:800;color:' + UPC + '">' + mthTy(vm) + '</b></span>'
      + '<span><b style="font-weight:800;color:' + DNC + '">' + mthTy(vb) + '</b> bán chủ động</span></div></div>';
  }

  if (q && (+q.fBVol || +q.fSVolume)) {
    const fb = (+q.fBVol || 0) * 10, fs = (+q.fSVolume || 0) * 10;
    const fbv = +q.fBValue || 0, fsv = +q.fSValue || 0, nv = fbv - fsv, nq = fb - fs;
    const cell = (k, v, v2, c, first) => '<div style="padding:9px 10px;text-align:center;border-left:' + (first ? '0' : '1px solid ' + LN) + '">'
      + '<div style="font-size:9.5px;text-transform:uppercase;letter-spacing:.04em;color:' + MUT + ';font-weight:700">' + k + '</div>'
      + '<div style="font-size:15px;font-weight:800;font-variant-numeric:tabular-nums;margin-top:2px;color:' + c + '">' + v + '</div>'
      + '<div style="font-size:11px;color:' + MUT + ';font-weight:600">' + v2 + '</div></div>';
    h += '<div style="font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:' + MUT + ';margin:0 0 8px;display:flex;justify-content:space-between;align-items:center">'
      + '<span>Khối ngoại</span><span style="font-weight:700;letter-spacing:0;text-transform:none;font-size:11px;color:' + (nv >= 0 ? UPC : DNC) + '">' + (nv >= 0 ? 'mua ròng ' : 'bán ròng ') + mthTy(Math.abs(nv)) + '</span></div>'
      + '<div style="border:1px solid ' + LN + ';border-radius:10px;overflow:hidden;margin-bottom:16px">'
      + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr">'
      + cell('Mua', mthNum(fb), mthTy(fbv), UPC, true)
      + cell('Bán', mthNum(fs), mthTy(fsv), DNC)
      + cell('Ròng', (nq >= 0 ? '+' : '−') + mthNum(Math.abs(nq)), (nv >= 0 ? '+' : '−') + mthTy(Math.abs(nv)), nq >= 0 ? UPC : DNC)
      + '</div>'
      + (+q.fRoom > 0 ? '<div style="border-top:1px solid ' + LN + ';padding:7px 11px;font-size:11.5px;color:' + MUT + ';display:flex;justify-content:space-between"><span>Room còn lại</span><b style="color:#1F2937;font-weight:700">' + (function(){ var rm = +q.fRoom*10; return rm >= 1e9 ? (Math.round(rm/1e8)/10).toString().replace('.', ',') + ' tỷ cp' : (Math.round(rm/1e5)/10).toString().replace('.', ',') + ' tr cp'; })() + '</b></div>' : '')
      + '</div>';
  }

  if (tp.length) {
    const rows = tp.slice(-120).reverse().map((r, i) => {
      const p = +r[1], c = col(p);
      const d = ref > 0 ? (p - ref) / ref * 100 : 0;
      const pc = (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d).toFixed(1).replace('.', ',') + '%';
      const bt = ';border-top:1px solid #F4F6F8';
      return '<tr' + (i === 0 ? ' style="background:#F1FAF4"' : '') + '>'
        + '<td style="padding:5.5px 0 5.5px 11px;font-size:11.5px;color:' + MUT + bt + '">' + r[0] + '</td>'
        + '<td style="padding:5.5px 0;font-size:12.5px;text-align:right;font-weight:800;color:' + c + bt + '">' + mthPx(p) + '</td>'
        + '<td style="padding:5.5px 0;font-size:12.5px;text-align:right;font-weight:600' + bt + '">' + mthNum(r[2]) + '</td>'
        + '<td style="padding:5.5px 0;font-size:11.5px;text-align:right;font-weight:700;color:' + c + bt + '">' + pc + '</td>'
        + '<td style="padding:5.5px 11px 5.5px 0;font-size:11px;text-align:right;font-weight:800;color:' + (r[3] === 'M' ? UPC : DNC) + bt + '">' + r[3] + '</td></tr>';
    }).join('');
    const th = (t, w, al) => '<th style="position:sticky;top:0;z-index:2;background:#F4F6F8;font-size:9.5px;text-transform:uppercase;letter-spacing:.05em;color:' + MUT + ';font-weight:700;padding:7px 0;text-align:' + al + ';width:' + w + ';box-shadow:inset 0 -1px 0 ' + LN + '">' + t + '</th>';
    h += '<div style="font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:' + MUT + ';margin:0 0 8px;display:flex;justify-content:space-between;align-items:center">'
      + '<span>Khớp lệnh</span><span style="font-weight:600;letter-spacing:0;text-transform:none;font-size:11px;color:' + MUT + '">' + tp.length + ' lệnh</span></div>'
      + '<div style="border:1px solid ' + LN + ';border-radius:10px;overflow:hidden;margin-bottom:16px">'
      + '<div style="max-height:280px;overflow-y:auto;scrollbar-gutter:stable">'
      + '<table style="width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;table-layout:fixed"><thead><tr>'
      + '<th style="position:sticky;top:0;z-index:2;background:#F4F6F8;font-size:9.5px;text-transform:uppercase;letter-spacing:.05em;color:' + MUT + ';font-weight:700;padding:7px 0 7px 11px;text-align:left;width:80px;box-shadow:inset 0 -1px 0 ' + LN + '">Giờ</th>'
      + th('Giá', '58px', 'right') + th('KL', '86px', 'right') + th('%', '60px', 'right')
      + '<th style="position:sticky;top:0;z-index:2;background:#F4F6F8;font-size:9.5px;text-transform:uppercase;letter-spacing:.05em;color:' + MUT + ';font-weight:700;padding:7px 11px 7px 0;text-align:right;box-shadow:inset 0 -1px 0 ' + LN + '">+/−</th>'
      + '</tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  const ks = Object.keys(pf).sort((a, b) => b - a);
  if (ks.length) {
    let mx = 0; ks.forEach(k => { const s = pf[k][0] + pf[k][1]; if (s > mx) mx = s; });
    let poc = ks[0]; ks.forEach(k => { if (pf[k][0] + pf[k][1] > pf[poc][0] + pf[poc][1]) poc = k; });
    h += '<div style="font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:' + MUT + ';margin:0 0 8px;display:flex;justify-content:space-between;align-items:center">'
      + '<span>Khối lượng theo bước giá</span><span style="font-weight:600;letter-spacing:0;text-transform:none;font-size:11px;color:' + MUT + '">cả phiên</span></div>'
      + '<div style="border:1px solid ' + LN + ';border-radius:10px;padding:10px 12px 12px">'
      + ks.map(k => {
          const a = pf[k], t2 = a[0] + a[1];
          return '<div style="display:grid;grid-template-columns:46px 1fr 72px;align-items:center;gap:9px;margin-bottom:4px;font-size:11.5px;font-variant-numeric:tabular-nums'
            + (k === poc ? ';background:#FFFBEB;border-radius:4px;margin-left:-5px;margin-right:-5px;padding:0 5px' : '') + '">'
            + '<span style="font-weight:800;text-align:right;color:' + col(+k) + '">' + mthPx(+k) + '</span>'
            + '<span style="display:flex;height:13px;border-radius:3px;overflow:hidden;background:#F4F6F8">'
            + '<i style="display:block;height:100%;width:' + (a[0]/mx*100).toFixed(2) + '%;background:' + UPC + '"></i>'
            + '<i style="display:block;height:100%;width:' + (a[1]/mx*100).toFixed(2) + '%;background:' + DNC + '"></i></span>'
            + '<span style="text-align:right;color:' + MUT + ';font-weight:600">' + mthNum(t2) + '</span></div>';
        }).join('')
      + '<div style="display:flex;gap:14px;font-size:10.5px;color:' + MUT + ';margin-top:8px;padding-top:8px;border-top:1px solid ' + LN + '">'
      + '<span><i style="display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px;background:' + UPC + '"></i>mua chủ động</span>'
      + '<span><i style="display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px;background:' + DNC + '"></i>bán chủ động</span>'
      + '<span style="margin-left:auto">nền vàng = giá khớp nhiều nhất</span></div></div>';
  }

  if (!h) h = '<div class="mini">Chưa có dữ liệu khớp lệnh cho ' + curT + '.</div>';
  box.innerHTML = h;
}
(function nhipVPS(){
  setTimeout(async () => {
    try {
      if (document.visibilityState === 'visible' && liveWatch.inSession() && nenKhopMa() && curOhlc.t.length >= 2) {
        const maLuc0 = curT;
        const j = await (await fetch('https://bgapidatafeed.vps.com.vn/getliststockdata/' + curT, {cache:'no-store'})).json();
        if (maLuc0 !== curT || !nenKhopMa()) { nhipVPS(); return; }   // doi ma giua chung -> bo ket qua cu
        const q = (j && j[0]) || null;
        if (q && +q.lastPrice > 0 && String(q.sym) === String(curT)) {
          window.__vpsOk = Date.now();
          const prev = window.__vpsQ; window.__vpsQ = q;
          const kl = (+q.lot || 0) * 10, ref = +q.r || 0, p = +q.lastPrice;
          const row = byT[curT], nb = curOhlc.t.length;
          if (row && row.v20 && !knDuKhop() && kl > 0 && liveVolOf(curT, curOhlc.t[nb-1]) !== null) {
            const base = ref > 0 ? ref : curOhlc.c[nb-2];
            row.p = p;
            if (base > 0) row.chg = +((p / base - 1) * 100).toFixed(2);
            if (kl > 0) row.vx = +(kl / row.v20).toFixed(6);
            syncLiveBar();
            try { if (!window.__dHov) updateDPx(null); } catch(e){}
          }
          if (prev && !prev.__eod && String(prev.sym) === String(q.sym) && window.__mthFor === curT) {
            const dk2 = kl - (+prev.lot || 0) * 10;
            if (dk2 > 0) { const sd = mthSide(p, prev); if (sd) mthPush(p, dk2, sd); }
          }
          const bx = document.getElementById('tab-mth');
          if (window.__mthOpen && bx && bx.style.display !== 'none') renderMatch();
        }
      }
    } catch(e){}
    nhipVPS();
  }, 1000);
})();

/* ===== Tin tuc theo ma =====
   Nguon: VNDirect finfo (dung nha cung cap ma app da dung cho gia/BCTC).
   Loc theo truong tagCodes -> ra tin bao, cong bo thong tin, bao cao phan tich
   cua dung ma do. API FireAnt tra 401 (phai co token) -> tin FireAnt di qua widget nhung chinh thuc (chip "FireAnt", mac dinh);
   TCBS / SSI / DNSE deu chan CORS nen trinh duyet khong goi duoc. */
const TT_NHOM = {
  company_news:      ['Doanh nghiệp', '#0E7A35', '#E7F6EC'],
  stock_news:        ['Cổ phiếu',     '#2563EB', '#EFF4FF'],
  macro_news:        ['Vĩ mô',        '#6D28D9', '#F3EDFE'],
  analytic_report:   ['Phân tích',    '#B45309', '#FCF2E3'],
  disclosure:        ['Công bố TT',   '#475569', '#F1F5F9'],
  rights_disclosure: ['Quyền cổ đông','#0E7A35', '#E7F6EC']
};
const TT_LOC = [
  ['all',  'Tất cả',      null],
  ['bai',  'Tin bài',     ['company_news','stock_news','macro_news']],
  ['cbtt', 'Công bố TT',  ['disclosure','rights_disclosure']],
  ['bc',   'Phân tích',   ['analytic_report']]
];
let TT_DATA = [], TT_MA = '', TT_LOCHIEN = 'fa', TT_LOI = false, TT_DANG = false;
/* FireAnt: widget chinh thuc "Tin tuc theo ma" (fireant.vn/widgets/builder -> /embed?widget=symbol-news).
   Khong dung API cua ho (restv2 can token). Widget gui postMessage
   {source:'fireant-widget', type:'ready'|'resize', id, height} -> tu gian chieu cao khung. */
const TT_FA_ID = 'kn_fa_tin';
const ttFaUrl = ma => 'https://fireant.vn/embed?widget=symbol-news&symbol=' + encodeURIComponent(ma)
  + '&count=30&_id=' + TT_FA_ID;
let ttFaSan = false, ttFaHen = 0;
window.addEventListener('message', e => {
  if (e.origin !== 'https://fireant.vn') return;
  const d = e.data; if (!d || d.source !== 'fireant-widget') return;
  const f = document.getElementById(d.id === TT_FA_ID ? 'ttFaKhung' : d.id === 'kn_fa_cd' ? 'ttFaCd' : ''); if (!f) return;
  if (d.id === 'kn_fa_cd') { if (d.type === 'resize' && d.height > 0) f.style.height = Math.min(Math.max(d.height, 120), 1200) + 'px'; return; }
  if (d.type === 'ready') { ttFaSan = true; clearTimeout(ttFaHen); const c = document.getElementById('ttFaCho'); if (c) c.remove(); }
  if (d.type === 'resize' && d.height > 0) f.style.height = Math.min(Math.max(d.height, 160), 6000) + 'px';
});
const ttEsc = t => String(t == null ? '' : t)
  .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

async function loadTinTuc(){
  /* 03/11 anh Khoa: chi lay tin FireAnt (bo tin VNDirect) */
  const box = document.getElementById('tab-news'); if (!box || !curT) return;
  if (TT_MA === curT && document.getElementById('ttFaKhung')) return;
  TT_MA = curT; TT_LOCHIEN = 'fa'; veTinTuc();
}

function ttDem(k){ const g = (TT_LOC.find(x => x[0] === k) || [])[2];
  return g ? TT_DATA.filter(d => g.indexOf(d.newsGroup) >= 0).length : TT_DATA.length; }
function ttChips(){
  const nut = (k, ten) => '<button class="pill' + (TT_LOCHIEN === k ? ' on' : '') + '" style="font-size:11.5px;padding:4px 11px"'
    + ' onclick="__ttLoc(\'' + k + '\')">' + ten + '</button>';
  return nut('fa', 'FireAnt')
    + TT_LOC.filter(x => x[0] === 'all' || ttDem(x[0]) > 0)
        .map(([k, ten]) => nut(k, ten + (TT_DATA.length ? ' ' + ttDem(k) : ''))).join('');
}

function veTinTuc(){
  const box = document.getElementById('tab-news'); if (!box) return;
  const dau = '';
  const ma = TT_MA || curT || '';

  if (TT_LOCHIEN === 'fa') {
    ttFaSan = false; clearTimeout(ttFaHen);
    box.innerHTML = dau
      /* Cong dong FireAnt: widget chinh thuc "Sentiment theo ma" (ty le bai tich cuc/tieu cuc + 3 bai moi nhat) */
      + '<div><iframe id="ttFaCd" src="https://fireant.vn/embed?widget=symbol-sentiment&symbol=' + encodeURIComponent(ma) + '&_id=kn_fa_cd"'
      + ' title="Cộng đồng FireAnt — ' + ttEsc(ma) + '" referrerpolicy="strict-origin-when-cross-origin"'
      + ' style="display:block;width:100%;height:300px;border:0;background:transparent"></iframe></div>'
      + '<div style="margin-top:10px">'
      + '<div id="ttFaCho" class="mini" style="padding:6px 0">Đang tải tin từ FireAnt…</div>'
      + '<iframe id="ttFaKhung" src="' + ttEsc(ttFaUrl(ma)) + '" title="Tin tức ' + ttEsc(ma) + ' — FireAnt"'
      + ' referrerpolicy="strict-origin-when-cross-origin"'
      + ' style="display:block;width:100%;height:620px;border:0;background:transparent"></iframe>'
      + '<div class="mini" style="margin-top:8px;font-style:italic">Nguồn tin: widget FireAnt · '
      + '<a href="https://fireant.vn/ma-chung-khoan/' + encodeURIComponent(ma) + '/tin-tuc" target="_blank" rel="noopener"'
      + ' style="color:var(--green-dark);font-weight:700">Mở trên FireAnt ↗</a></div></div>';
    /* 12 s khong thay widget bao 'ready' -> bao cho nguoi xem, goi y chuyen sang VNDirect */
    ttFaHen = setTimeout(() => {
      if (ttFaSan) return; const c = document.getElementById('ttFaCho'); if (!c) return;
      c.innerHTML = 'FireAnt tải chậm hoặc bị chặn — bấm "Mở trên FireAnt" bên dưới.';
    }, 12000);
    return;
  }

  const nhomLoc = (TT_LOC.find(x => x[0] === TT_LOCHIEN) || [])[2];
  const ds = nhomLoc ? TT_DATA.filter(d => nhomLoc.indexOf(d.newsGroup) >= 0) : TT_DATA;

  if (!TT_DATA.length) {
    box.innerHTML = dau + (TT_LOI
      ? '<div class="mini">Không tải được tin VNDirect. <a href="javascript:void 0" style="color:var(--green-dark);font-weight:700" onclick="__ttTaiLai()">Thử lại</a></div>'
      : TT_DANG ? '<div class="mini">Đang tải tin…</div>'
      : '<div class="mini">Chưa có tin VNDirect cho mã này.</div>');
    return;
  }
  const ngay = d => d ? (d.slice(8,10) + '/' + d.slice(5,7)) : '';
  const html = ds.map(d => {
    const g = TT_NHOM[d.newsGroup] || ['Tin', '#6B7280', '#F3F5F7'];
    const link = d.newsUrl || d.dstockUrl || '';
    const tt = (d.newsAbstract || '').trim();
    const anh = d.thumbnailUrl || '';
    return '<a href="' + ttEsc(link) + '" target="_blank" rel="noopener noreferrer"'
      + ' style="display:flex;gap:10px;padding:11px 2px;border-top:1px solid #F1F3F6;'
      + 'text-decoration:none;color:inherit">'
      + '<div style="flex:1;min-width:0">'
      +   '<div style="display:flex;align-items:center;gap:7px;margin-bottom:3px">'
      +     '<span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:5px;'
      +       'background:' + g[2] + ';color:' + g[1] + '">' + g[0] + '</span>'
      +     '<span class="mini" style="font-size:11px">' + ngay(d.newsDate)
      +       (d.newsSource ? ' · ' + ttEsc(d.newsSource) : '') + '</span></div>'
      +   '<div style="font-size:13.5px;font-weight:700;line-height:1.4">' + ttEsc(d.newsTitle) + '</div>'
      +   (tt ? '<div class="mini" style="margin-top:3px;line-height:1.5;display:-webkit-box;'
      +         '-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">' + ttEsc(tt) + '</div>' : '')
      + '</div>'
      + (anh ? '<img src="' + ttEsc(anh) + '" alt="" loading="lazy" decoding="async" '
             + 'style="flex:none;width:52px;height:52px;border-radius:8px;object-fit:cover;background:#EEF0F3">' : '')
      + '</a>';
  }).join('');
  box.innerHTML = dau
    + (ds.length ? html : '<div class="mini" style="padding:10px 0">Không có tin trong mục này.</div>')
    + '<div class="mini" style="margin-top:10px;font-style:italic">Nguồn tin: VNDirect · bấm để mở bài gốc.</div>';
}
/* onclick trong HTML chay o pham vi toan cuc; TT_LOCHIEN/TT_MA khai bao bang
   let o cap script nen KHONG nam tren window -> phai doi qua ham nay, neu khong
   lenh gan chi tao ra mot bien toan cuc khac va bo loc khong an gi. */
window.__ttLoc = function(k){ TT_LOCHIEN = k; veTinTuc(); };
window.__ttTaiLai = function(){ const k = TT_LOCHIEN; TT_MA = ''; loadTinTuc(k); };
window.loadTinTuc = loadTinTuc; window.veTinTuc = veTinTuc;

async function loadRecs(){
  const box = document.getElementById('tab-rec'); if (!box || !curT) return;
  if (window._recFor === curT) return;
  box.innerHTML = '<div class="mini">Đang tải khuyến nghị…</div>';
  const NORM = s => {
    const u = (s||'').toUpperCase();
    if (/MUA|KHẢ QUAN|KHA QUAN|TĂNG TỶ TRỌNG|TANG TY TRONG|OUTPERFORM|BUY|OVERWEIGHT/.test(u)) return 1;
    if (/BÁN|BAN|KÉM KHẢ QUAN|KEM KHA QUAN|GIẢM TỶ TRỌNG|GIAM TY TRONG|SELL|UNDERPERFORM|UNDERWEIGHT/.test(u)) return -1;
    return 0;
  };
  const E = s => String(s==null?'':s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const PDATE = s => { const p = (s||'').split('/'); return p.length === 3 ? new Date(+p[2], +p[1]-1, +p[0]).getTime() : 0; };
  try {
    const j = await jget('https://api2.simplize.vn/api/company/analysis-report/list?ticker=' + curT + '&page=0&size=40&isWl=false');
    const all = (j && j.data) || [];
    const cut = Date.now() - 365*86400000;
    const d = all.filter(x => x && +x.targetPrice > 0 && PDATE(x.issueDate) >= cut)
                 .sort((a,b) => PDATE(b.issueDate) - PDATE(a.issueDate));
    window._recFor = curT;
    if (!d.length) { box.innerHTML = '<div class="mini" style="padding:8px 0">Chưa có báo cáo phân tích nào của CTCK trong 12 tháng gần đây.</div>'; return; }
    const rr = byT[curT] || {};
    const cur = rr.p != null ? rr.p : (curOhlc ? curOhlc.c[curOhlc.c.length-1] : null);
    const TP = x => +x.targetPrice / 1000;
    let nB = 0, nH = 0, nS = 0;
    d.forEach(x => { const k = NORM(x.recommend); if (k > 0) nB++; else if (k < 0) nS++; else nH++; });
    const rec = d.slice(0, 5);
    const avg = rec.reduce((s,x) => s + TP(x), 0) / rec.length;
    const upA = (cur ? (avg/cur - 1)*100 : null);
    const tot = d.length, pB = Math.round(nB/tot*100), pS = Math.round(nS/tot*100), pH = 100 - pB - pS;
    const chip = r => { const k = NORM(r); const t = E(r || '—');
      return k > 0 ? '<span class="chip g">' + t + '</span>' : (k < 0 ? '<span class="chip r">' + t + '</span>' : '<span class="chip a">' + t + '</span>'); };
    let h = '<div style="border:1px solid var(--line,#E8EAEF);border-radius:10px;background:linear-gradient(180deg,#F6FBF7,#fff);padding:11px 12px;margin:0 0 12px">'
      + '<div style="font-size:22px;font-weight:800;letter-spacing:-.4px;line-height:1.15">Giá mục tiêu <span style="color:#18A34B">' + fmt(avg,1) + '</span>'
      + (upA == null ? '' : ' <span style="font-size:15px;color:' + (upA >= 0 ? '#18A34B' : '#E5484D') + '">' + (upA>=0?'+':'') + upA.toFixed(0) + '%</span>') + '</div>'
      + '<div style="font-size:11.5px;color:#7A828E;margin-top:3px;line-height:1.5">Trung bình ' + rec.length + ' báo cáo gần nhất'
      + (cur != null ? ' · giá hiện tại ' + fmt(cur,2) : '') + '</div>'
      + '<div style="display:flex;height:7px;border-radius:99px;overflow:hidden;margin:9px 0 5px;background:#EDF0F3">'
      + '<i style="display:block;height:100%;width:' + pB + '%;background:#18A34B"></i>'
      + '<i style="display:block;height:100%;width:' + pH + '%;background:#E0A82E"></i>'
      + '<i style="display:block;height:100%;width:' + pS + '%;background:#E5484D"></i></div>'
      + '<div style="display:flex;gap:12px;font-size:10.5px;color:#7A828E;flex-wrap:wrap">'
      + '<span><b style="color:#1F2937">' + nB + '</b> mua</span><span><b style="color:#1F2937">' + nH + '</b> trung lập</span>'
      + '<span><b style="color:#1F2937">' + nS + '</b> bán</span><span>· ' + tot + ' báo cáo / 12 tháng</span></div></div>';
    h += '<table style="font-size:12.5px"><tr><th style="text-align:left">CTCK · Ngày</th><th>Khuyến nghị</th><th>Giá MT</th><th>Upside</th></tr>'
      + d.slice(0, 6).map(x => { const tp = TP(x), up = cur ? (tp/cur - 1)*100 : null;
        const lk = x.attachedLink ? ' <a href="' + E(x.attachedLink) + '" target="_blank" rel="noopener" style="color:#7A828E;text-decoration:none;font-size:11px" title="Mở báo cáo gốc">↗</a>' : '';
        return '<tr><td style="text-align:left"><b>' + E(x.source || '—') + '</b>' + lk
          + '<div class="mini">' + E(x.issueDate || '') + '</div></td>'
          + '<td>' + chip(x.recommend) + '</td><td><b>' + fmt(tp,1) + '</b></td>'
          + '<td class="' + (up != null ? cls(up) : 'mut') + '">' + (up != null ? pct(up,0) : '—') + '</td></tr>'; }).join('')
      + '</table><div class="mini" style="margin-top:8px">Upside so với giá hiện tại · bấm ↗ để mở báo cáo gốc · nguồn Simplize</div>';
    box.innerHTML = h;
  } catch(e){ box.innerHTML = '<div class="mini">Không tải được dữ liệu khuyến nghị.</div>'; }
}
let proLoadedFor = null, proChart = null, proVolChart = null, proCandle = null, proVol = null, proSm = null, proMa = null, useLog = false;
/* 29/10/2026 (anh Khoa: "thêm MA50 - MA200, cái đo % kéo từ giá này đến giá kia, RSI"): công cụ chart Chi tiết mã.
   Bật/tắt nhớ theo người xem (localStorage kn_ind). RSI là khung riêng dưới khối lượng (lightweight-charts 4 không có pane). */
let proRsiChart = null, proRsi = null, proMa50 = null, proMa200 = null;
/* 04/11/2026 (anh Khoa: "thêm P/B vs P/E chạy dưới chart"): 2 khung riêng như RSI, số ngày của VNDirect (ratios, từ 12/2017),
   phiên chưa có số thì nội suy theo giá (P/E hôm nay = P/E phiên gần nhất × giá nay / giá phiên đó). */
let proPeChart = null, proPe = null, proPbChart = null, proPb = null;
const KN_DG = {};   // { MA: { pe: {ngay: v}, pb: {ngay: v} } } — chi luu khi tai thanh cong
const KN_IND = (function(){ let o = { ma20: 1, ma50: 0, ma200: 0, rsi: 0, pe: 0, pb: 0 };
  try { const j = JSON.parse(localStorage.getItem('kn_ind') || 'null'); if (j && typeof j === 'object') o = Object.assign(o, j); } catch(e){}
  return o; })();
window.__knPaneH = function(){ return (window.innerWidth || 999) < 620 ? 84 : 110; };
/* tong chieu cao cac khung chi bao duoi khoi luong (RSI, P/E, P/B) */
window.__knRsiH = function(){ return ((KN_IND.rsi ? 1 : 0) + (KN_IND.pe ? 1 : 0) + (KN_IND.pb ? 1 : 0)) * window.__knPaneH(); };
window.__knDo = { on: false, a: null, b: null, xong: false };
/* 28/11/2026 anh Khoa: cong cu ke duong xu huong (trend line). Bam diem dau, bam diem cuoi; luu theo ma (localStorage kn_tl_<MA>).
   Moi diem luu {t: thoi gian nen, o: so phien vuot nen cuoi (ke ra tuong lai), p: gia}. Chi ve doan A-B (29/11 anh Khoa bo net dut keo dai). */
window.__knTl = { on: false, a: null, b: null, sel: null, h: false };   // h = dang cho bam de dat DUONG NGANG (phim H / Ctrl+H)
function knBatNgang(tat){ const T = window.__knTl; T.h = tat ? false : !T.h; T.on = false; T.a = T.b = null; if (T.h) { const D = window.__knDo; D.on = false; D.a = D.b = null; D.xong = false; }
  knVeTools(); if (window.__knVeDo) window.__knVeDo(); knVeTl(); }
function knTlDoc(t){ try { return JSON.parse(localStorage.getItem('kn_tl_' + t) || '[]') || []; } catch(e){ return []; } }
function knTlGhi(t, ds){ try { if (ds.length) localStorage.setItem('kn_tl_' + t, JSON.stringify(ds)); else localStorage.removeItem('kn_tl_' + t); } catch(e){} }
function knVeTools(){
  /* 29/11/2026 anh Khoa: thanh doc nho ben trai chart kieu AmiBroker (khong chinh inh). Chi bao: chu ngan + gach mau; cong cu: icon. */
  const box = document.getElementById('dTools'); if (!box) return;
  const DS = [['ma20', '20', '#2962FF', 'MA20'], ['ma50', '50', '#FF9800', 'MA50'], ['ma200', '200', '#9C27B0', 'MA200'], ['rsi', 'RSI', '#7E57C2', 'RSI 14'], ['pe', 'P/E', '#475569', 'P/E theo ngày'], ['pb', 'P/B', '#18A34B', 'P/B theo ngày']];
  const ico = {
    tl: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 19 19 5"/><circle cx="5" cy="19" r="2.2" fill="currentColor"/><circle cx="19" cy="5" r="2.2" fill="currentColor"/></svg>',
    hl: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12h18"/><circle cx="12" cy="12" r="2.4" fill="currentColor"/></svg>',
    do: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 17 17 3l4 4L7 21z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/></svg>'};
  box.innerHTML = [['D', 'Nến ngày (phím D)'], ['W', 'Nến tuần (phím W)'], ['M', 'Nến tháng (phím M)']].map(d => `<button type="button" data-k="tf${d[0]}" class="knTool knTf${KN_TF === d[0] ? ' act' : ''}" title="${d[1]}">${d[0]}</button>`).join('')
    + '<span class="knSep"></span>'
    + DS.map(d => `<button type="button" data-k="${d[0]}" class="knTool${KN_IND[d[0]] ? ' on' : ''}" style="--m:${d[2]}" title="${d[3]}">${d[1]}<i></i></button>`).join('')
    + '<span class="knSep"></span>'
    + `<button type="button" data-k="tl" class="knTool knIco${window.__knTl.on ? ' act' : ''}" title="Kẻ đường xu hướng: giữ chuột kéo từ điểm A tới điểm B. Bấm vào đường để chọn, Delete để xoá.">${ico.tl}</button>`
    + `<button type="button" data-k="hl" class="knTool knIco${window.__knTl.h ? ' act' : ''}" title="Đường ngang (phím H hoặc Ctrl+H): bấm vào mức giá cần kẻ. Kéo để dời, Delete để xoá.">${ico.hl}</button>`
    + `<button type="button" data-k="do" class="knTool knIco${window.__knDo.on ? ' act' : ''}" title="Đo %: bấm điểm đầu rồi điểm cuối (Esc để xoá)">${ico.do}</button>`;
  if (!document.getElementById('knToolCss')) { const st = document.createElement('style'); st.id = 'knToolCss';
    st.textContent = '#dTools{display:flex;flex-direction:column;gap:3px;width:34px;flex:none;padding:4px 3px;border:1px solid #E6EAEE;border-radius:9px;background:#FAFBFC;margin-top:2px}'
      + '.knTool{position:relative;display:flex;align-items:center;justify-content:center;width:26px;height:24px;padding:0;border:0;border-radius:6px;background:none;color:#8A93A0;font:700 9.5px/1 Inter,sans-serif;letter-spacing:-.2px;cursor:pointer}'
      + '.knTool i{position:absolute;left:6px;right:6px;bottom:2px;height:2px;border-radius:2px;background:transparent}.knTool.on{color:#1F2937;background:#EEF1F5}.knTool.on i{background:var(--m)}'
      + '.knTool:hover{background:#EEF1F5;color:#1F2937}.knTool.knIco.act{background:#18A34B;color:#fff}'
      + '.knSep{height:1px;background:#E1E6EB;margin:3px 2px}.knTool.knTf{font-size:11px}.knTool.knTf.act{background:#1F2937;color:#fff}'
      + '#proK.coRsi{height:auto!important}'
      + '#knTlDel{position:absolute;z-index:8;width:22px;height:22px;border-radius:50%;border:1px solid #E5484D;background:#fff;color:#E5484D;font:700 13px/20px Inter,sans-serif;text-align:center;cursor:pointer;padding:0;box-shadow:0 2px 6px rgba(0,0,0,.15)}'
      + '#knTlDel:hover{background:#E5484D;color:#fff}'
      + '@media(max-width:700px){#dTools{width:30px}.knTool{width:23px;font-size:8.5px}}';
    document.head.appendChild(st); }
  box.onclick = function(e){ const b = e.target.closest('.knTool'); if (!b) return; const k = b.dataset.k;
    if (/^tf[DWM]$/.test(k)) { knDoiTF(k.slice(2)); return; }
    if (k === 'hl') { knBatNgang(); return; }
    if (k === 'do') { const D = window.__knDo; D.on = !D.on; D.a = D.b = null; D.xong = false; if (D.on) { window.__knTl.on = false; window.__knTl.h = false; } knVeTools(); if (window.__knVeDo) window.__knVeDo(); knVeTl(); return; }
    if (k === 'tl') { const T = window.__knTl; T.on = !T.on; T.h = false; T.a = T.b = null; if (T.on) { const D = window.__knDo; D.on = false; D.a = D.b = null; D.xong = false; } knVeTools(); if (window.__knVeDo) window.__knVeDo(); knVeTl(); return; }
    KN_IND[k] = KN_IND[k] ? 0 : 1; b.classList.toggle('on', !!KN_IND[k]);
    try { localStorage.setItem('kn_ind', JSON.stringify(KN_IND)); } catch(x){}
    if (k === 'rsi' || k === 'pe' || k === 'pb') { proLoadedFor = null; loadProChart(); if (window.__knTranMan) setTimeout(window.__knTranMan, 30); return; }
    const sr = k === 'ma20' ? proMa : k === 'ma50' ? proMa50 : proMa200;
    try { if (sr) sr.applyOptions({ visible: !!KN_IND[k] }); } catch(x){}
    if (window.__proLegend) window.__proLegend(null);
  };
}
/* ==== Duong xu huong kieu AmiBroker: keo A -> B; bam vao duong de chon (to dam + 2 tay nam + nut x), keo tay nam / keo ca duong,
   Delete / Backspace / nut x de xoa. Su kien bat o pha capture tren #proPx -> chart khong bi keo theo khi dang ve. ==== */
function knTlIdx(d){ const ts = knOhC().t; let lo = 0, hi = ts.length - 1; if (d.t <= ts[0]) return 0; if (d.t >= ts[hi]) return hi + (d.o || 0);
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (ts[m] <= d.t) lo = m; else hi = m - 1; } return ts[lo] < d.t ? lo + 1 : lo; }   // khung tuan/thang: moc ngay nam giua ky -> nen CHUA no
function knTlTu(l, p){ const T = knOhC().t, n = T.length - 1, i = Math.round(l), c = Math.max(0, Math.min(n, i)); return { t: T[c], o: i > n ? i - n : 0, p: +(+p).toFixed(2) }; }
function knTlXY(d){ try { const x = proChart.timeScale().logicalToCoordinate(knTlIdx(d)), y = proCandle.priceToCoordinate(d.p); return (x == null || y == null) ? null : [x, y]; } catch(e){ return null; } }
/* Vung duoc ve = phan nen cua chart, KHONG gom truc gia ben phai / truc thoi gian (06/12/2026: duong xu huong co dau mut nam ngoai khung
   nhin -> net ve de len truc gia, "bung ra khoi man hinh"). */
function knVungVe(w, h){ let wp = w - 60, hp = h; try { const ts = proChart.timeScale(); const a = ts.width(); if (a > 0 && a <= w) wp = a; const b = ts.height(); if (b > 0 && b < h) hp = h - b; } catch(e){} return [wp, hp]; }
function knVeTl(){
  try {
    const px = document.getElementById('proPx'); if (!px || !proChart || !curOhlc) return;
    let cv = document.getElementById('proTlCv');
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'proTlCv'; cv.style.cssText = 'position:absolute;left:0;top:0;z-index:4;pointer-events:none'; px.appendChild(cv); }
    const w = px.clientWidth, h = px.clientHeight, dpr = window.devicePixelRatio || 1;
    if (cv.width !== Math.round(w*dpr) || cv.height !== Math.round(h*dpr)) { cv.width = Math.round(w*dpr); cv.height = Math.round(h*dpr); cv.style.width = w+'px'; cv.style.height = h+'px'; }
    const g = cv.getContext('2d'); g.setTransform(dpr,0,0,dpr,0,0); g.clearRect(0,0,w,h);
    const T = window.__knTl; px.style.cursor = (T.on || T.h || window.__knDo.on) ? 'crosshair' : '';
    const ds = knTlDoc(curT); if (T.on && T.a && T.b) ds.push({a: T.a, b: T.b});
    const [wP, hP] = knVungVe(w, h); let del = document.getElementById('knTlDel');
    g.save(); g.beginPath(); g.rect(0, 0, wP, hP); g.clip();
    try { ds.forEach((L, i) => {
      if (L.h != null) {   // duong ngang: chay het be ngang phan nen, ghi gia o mep phai
        const y = proCandle.priceToCoordinate(L.h); if (y == null) return; const sel = i === T.sel, nh = String(+(+L.h).toFixed(2));
        g.strokeStyle = '#1F4FD8'; g.lineWidth = sel ? 2.4 : 1.4; g.setLineDash([]); g.beginPath(); g.moveTo(0, Math.round(y) + .5); g.lineTo(wP, Math.round(y) + .5); g.stroke();
        g.font = '700 11px Inter, sans-serif'; const tw = g.measureText(nh).width + 10; g.fillStyle = '#1F4FD8'; g.fillRect(wP - tw - 2, y - 8, tw, 16);
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nh, wP - tw / 2 - 2, y + .5);
        if (sel) { g.fillStyle = '#fff'; g.strokeStyle = '#1F4FD8'; g.lineWidth = 1.6; g.beginPath(); g.rect(wP * .5 - 4, y - 4, 8, 8); g.fill(); g.stroke(); }
        return; }
      const A = knTlXY(L.a), B = knTlXY(L.b); if (!A || !B) return; const sel = i === T.sel;
      g.strokeStyle = '#1F4FD8'; g.lineWidth = sel ? 2.6 : 1.6; g.setLineDash([]);
      g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke();
      if (sel) { g.fillStyle = '#fff'; g.strokeStyle = '#1F4FD8'; g.lineWidth = 1.6; [A, B].forEach(P => { g.beginPath(); g.rect(P[0] - 4, P[1] - 4, 8, 8); g.fill(); g.stroke(); }); }
    }); } finally { g.restore(); }
    const L = T.sel != null ? knTlDoc(curT)[T.sel] : null, yH = L && L.h != null ? proCandle.priceToCoordinate(L.h) : null;
    const A = L && (L.h != null ? (yH == null ? null : [wP * .5 - 60, yH]) : knTlXY(L.a)), B = L && (L.h != null ? (yH == null ? null : [wP * .5 + 60, yH]) : knTlXY(L.b));
    if (A && B) { if (!del) { del = document.createElement('button'); del.id = 'knTlDel'; del.type = 'button'; del.title = 'Xoá đường này (Delete)'; del.textContent = '×';
        del.onmousedown = e => e.stopPropagation(); del.onclick = e => { e.stopPropagation(); knTlXoa(); }; }
      if (del.parentNode !== px) px.appendChild(del);
      // nut x dat o giua DOAN DANG THAY (cat theo vung ve), khong chay ra truc gia
      const kep = (P, Q) => { let t0 = 0, t1 = 1; const dx = Q[0] - P[0], dy = Q[1] - P[1];
        [[-dx, P[0]], [dx, wP - P[0]], [-dy, P[1]], [dy, hP - P[1]]].forEach(([p, q]) => { if (p === 0) { if (q < 0) t0 = 2; return; } const r = q / p; if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r); });
        return t0 > t1 ? null : [P[0] + (t0 + t1) / 2 * dx, P[1] + (t0 + t1) / 2 * dy]; };
      const M = kep(A, B) || [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      del.style.left = Math.max(2, Math.min(wP - 26, M[0] + 10)) + 'px'; del.style.top = Math.max(2, Math.min(hP - 26, M[1] - 28)) + 'px'; del.style.display = '';
    } else if (del) del.style.display = 'none';
  } catch(e){}
}
window.__knVeTl = knVeTl;
function knTlXoa(){ const T = window.__knTl; if (T.sel == null) return; const ds = knTlDoc(curT); ds.splice(T.sel, 1); knTlGhi(curT, ds); T.sel = null; knVeTl(); }
function knTlNoi(px){
  if (px.__knTl) return; px.__knTl = 1;
  const pt = e => { const r = px.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r.width]; };
  const tu = (x, y) => { const l = proChart.timeScale().coordinateToLogical(x), p = proCandle.coordinateToPrice(y); return (l == null || p == null) ? null : knTlTu(l, p); };
  const dS = (P, A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx*dx + dy*dy; let t = L2 ? ((P[0]-A[0])*dx + (P[1]-A[1])*dy) / L2 : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(P[0] - A[0] - t*dx, P[1] - A[1] - t*dy); };
  px.addEventListener('mousedown', e => {
    if (e.button !== 0 || !proChart || !curOhlc || (e.target && e.target.id === 'knTlDel')) return; const [x, y, w] = pt(e); if (x > w - 58) return;
    const T = window.__knTl; let keo = null;
    if (T.h) { const p = proCandle.coordinateToPrice(y); if (p == null) return;      // dat duong ngang tai muc gia vua bam
      const ds = knTlDoc(curT); ds.push({h: +(+p).toFixed(2)}); knTlGhi(curT, ds); T.sel = ds.length - 1; T.h = false; knVeTools();
      keo = {kieu: 'h', i: ds.length - 1}; }
    else if (T.on) { const a = tu(x, y); if (!a) return; T.a = a; T.b = a; keo = {kieu: 'moi', x0: x, y0: y}; }
    else {
      const ds = knTlDoc(curT); let hit = null;
      ds.forEach((L, i) => { if (hit) return;
        if (L.h != null) { const yy = proCandle.priceToCoordinate(L.h); if (yy != null && Math.abs(y - yy) < 6) hit = {i, kieu: 'h'}; return; }
        const A = knTlXY(L.a), B = knTlXY(L.b); if (!A || !B) return;
        if (Math.hypot(x - A[0], y - A[1]) < 8) hit = {i, kieu: 'a'}; else if (Math.hypot(x - B[0], y - B[1]) < 8) hit = {i, kieu: 'b'}; else if (dS([x, y], A, B) < 6) hit = {i, kieu: 'ca'}; });
      if (!hit) { if (T.sel != null) { T.sel = null; knVeTl(); } return; }       // bam ra ngoai -> bo chon, chart keo binh thuong
      T.sel = hit.i; const L = ds[hit.i];
      keo = hit.kieu === 'h' ? {kieu: 'h', i: hit.i} : {kieu: hit.kieu, i: hit.i, x0: x, y0: y, l0: proChart.timeScale().coordinateToLogical(x), p0: proCandle.coordinateToPrice(y),
        a: {l: knTlIdx(L.a), p: L.a.p}, b: {l: knTlIdx(L.b), p: L.b.p}};
    }
    e.preventDefault(); e.stopPropagation(); knVeTl();
    const mv = ev => { const [x2, y2] = pt(ev); ev.preventDefault(); ev.stopPropagation();
      if (keo.kieu === 'moi') { const b = tu(x2, y2); if (b) T.b = b; knVeTl(); return; }
      const ds = knTlDoc(curT), L = ds[keo.i]; if (!L) return;
      if (keo.kieu === 'h') { const p = proCandle.coordinateToPrice(y2); if (p == null) return; L.h = +(+p).toFixed(2); knTlGhi(curT, ds); knVeTl(); return; }
      if (keo.kieu === 'a' || keo.kieu === 'b') { const q = tu(x2, y2); if (q) L[keo.kieu] = q; }
      else { const l = proChart.timeScale().coordinateToLogical(x2), p = proCandle.coordinateToPrice(y2); if (l == null || p == null) return;
        const dl = Math.round(l - keo.l0), dp = p - keo.p0; L.a = knTlTu(keo.a.l + dl, keo.a.p + dp); L.b = knTlTu(keo.b.l + dl, keo.b.p + dp); }
      knTlGhi(curT, ds); knVeTl(); };
    const up = ev => { window.removeEventListener('mousemove', mv, true); window.removeEventListener('mouseup', up, true); ev.stopPropagation();
      if (keo.kieu === 'moi') { const [x2, y2] = pt(ev);
        if (Math.hypot(x2 - keo.x0, y2 - keo.y0) > 6 && T.b) { const ds = knTlDoc(curT); ds.push({a: T.a, b: T.b}); knTlGhi(curT, ds); T.sel = ds.length - 1; }
        T.on = false; T.a = T.b = null; knVeTools(); }
      knVeTl(); };
    window.addEventListener('mousemove', mv, true); window.addEventListener('mouseup', up, true);
  }, true);
  if (!window.__knTlKey) { window.__knTlKey = 1; document.addEventListener('keydown', e => {
    const tg = (e.target && e.target.tagName) || ''; if (/INPUT|TEXTAREA|SELECT/.test(tg)) return;
    const T = window.__knTl;
    if ((e.key === 'Delete' || e.key === 'Backspace') && T.sel != null) { e.preventDefault(); knTlXoa(); }
    if (e.key === 'Escape') { if (T.on || T.h) { T.on = false; T.h = false; T.a = T.b = null; knVeTools(); } T.sel = null; knVeTl(); }
    /* H hoac Ctrl+H = duong ngang (Horizontal). Khong dung Cmd+H (macOS: an cua so). Chi khi dang xem chart. */
    if ((e.key === 'h' || e.key === 'H') && !e.metaKey && !e.altKey) { const v = document.getElementById('view-detail');
      if (v && v.style.display !== 'none' && proChart && curOhlc) { e.preventDefault(); knBatNgang(); } } }); }
}
// Dung lai toan bo mui tren chart = tin hieu DA CHOT + tin hieu DANG DAT TRONG PHIEN.
// Trong phien: gia >= nguong gia va volume >= nguong volume (bep da phat hanh trong SIGS.trig)
// -> ve mui tren; neu gia tut xuong duoi nguong thi mui tu bien mat o lan ve ke tiep.
window.__rebuildBadges = function(){
  if (!curOhlc || !curOhlc.t) { window._kafiBadges = []; return; }
  const OH = knOhC(), ngay = KN_TF === 'D';
  const tix = {}; OH.t.forEach((tt,i)=>{ tix[tt]=i; });
  // khung tuan/thang: dau cua mot ngay roi vao nen chua ngay do (nen dau tien co thoi diem >= ngay)
  const chua = tm => { const T = OH.t; let lo = 0, hi = T.length - 1; if (tm > T[hi]) return null; while (lo < hi) { const m = (lo + hi) >> 1; if (T[m] >= tm) hi = m; else lo = m + 1; }
    return (lo === 0 && tm < T[0] - (KN_TF === 'M' ? 31 : 7) * 86400) ? null : lo; };   // dau cu hon du lieu -> bo
  const out = (curMarkers||[]).map(m => {
    const i = ngay ? tix[m.time] : chua(m.time); if (i == null) return null;
    const isBuy = m.position === 'belowBar';
    const lbl = isBuy ? (m.text === 'ADD' ? '\u25B2 Add' : (m.text === 'WEAK' ? '\u25B2 Weak' : (m.text === 'THIN' ? '\u25B2 B!' : (m.text === 'BUY\u2605' ? (m.buy ? '\u25B2 Buy ' + m.buy + '%' : '\u25B2 B\u2605') : '\u25B2 B')))) : '\u25BC S ' + m.text;
    return { i: i, below: isBuy, text: lbl, color: m.color, value: isBuy ? OH.l[i] : OH.h[i] };
  }).filter(Boolean);
  if (ngay) try {      // mui ten trong phien chi ve o khung ngay
    const n = curOhlc.t.length;
    const ts = curOhlc.t[n-1];
    const g = (window.SIGS && window.SIGS.trig && window.SIGS.trig[curT]) || null;
    const lv = liveVolOf(curT, ts);                 // chi khac null khi cay nen cuoi la phien hom nay
    const r  = byT[curT] || {};
    const px = (r.p != null && isFinite(r.p) && r.p > 0) ? r.p : null;
    const daCoTinHieu = out.some(b => b.i === n-1 && b.below);
    // Mui ten trong phien: cung cua voi cuoi phien (nen/co ban phai dat) va phan biet B\u2605 / B theo co wstar cua bep
    // Ma "mong" (TB20 10-15 ty): luat tin hieu can TB20 gom ca phien nay >= 15 ty -> uoc tinh (19 phien cu + phien nay) truoc khi ve
    const duTK = knDuTK(r, px, lv);   // cung cong thuc voi thong bao (scanNewSignals)
    const laSao = (r.wstar === 1) && r.watch;
    if (g && lv != null && px != null && laSao && !daCoTinHieu && !knDangGiu(curT) && nenKhopMa() && duTK
        && liveWatch.inSession() && !knDuKhop() && knGiaHomNay() && px >= g[0] && lv >= g[1]
        && (typeof __nenOk !== 'function' || __nenOk(curT))) {
      const sao = (r.wstar === 1) || (((window.SUMMARY||{}).rows||[]).some(x => x && x.t === curT && x.wstar === 1));
      out.push({ i: n-1, below: true, text: (sao ? (r.wbuy ? '\u25B2 Buy ' + r.wbuy + '%' : '\u25B2 B\u2605') : '\u25B2 B') + (r.wmong ? ' mỏng' : ''), color: '#18a34b',
                 value: Math.min(curOhlc.l[n-1], px) });
    }
  } catch(e){}
  window._kafiBadges = out;
};
function addProBadges(){
  if (!proCandle || !curOhlc) return;
  window.__rebuildBadges();
  if (window.__paintBadges) window.__paintBadges();
  window._dbg = { get chart(){ return proChart; }, get markers(){ return curMarkers; }, get oh(){ return curOhlc; }, get badges(){ return window._kafiBadges; } };
}
// Moi lan feed song lam moi -> cap nhat CAY NEN CUOI + ve lai mui ten + legend.
function syncLiveBar(){
  try {
    if (!proCandle || !nenKhopMa()) return;   // nen cua ma khac -> khong duoc ve
    if (KN_TF !== 'D') {       // khung tuan/thang: gop lai nen cuoi tu nen ngay + gia song
      if (liveVolOf(curT, curOhlc.t[curOhlc.t.length - 1]) == null) return;
      const g = knGop(knOhSong(curOhlc), KN_TF), m = g.t.length - 1; if (!proOh || g.t.length !== proOh.t.length) return;
      proCandle.update({ time: g.t[m], open: g.o[m], high: g.h[m], low: g.l[m], close: g.c[m] });
      if (proVol && window.__smCalc) { try { const d2 = window.__smCalc({cl: g.c[m], lv: g.v[m]}); const mm = d2.volD.length - 1; proVol.update(d2.volD[mm]); if (proSm) proSm.update(d2.smD[mm]); } catch(e){} }
      return; }
    const n = curOhlc.t.length; if (!n) return;
    const ts = curOhlc.t[n-1];
    const lv = liveVolOf(curT, ts);
    if (lv == null) return;
    const r = byT[curT] || {};
    const cl = (r.p != null && isFinite(r.p) && r.p > 0) ? r.p : curOhlc.c[n-1];
    proCandle.update({ time: ts, open: curOhlc.o[n-1], high: Math.max(curOhlc.h[n-1], cl), low: Math.min(curOhlc.l[n-1], cl), close: cl });
    if (proVol && window.__smCalc) { try { const d2 = window.__smCalc({cl: cl, lv: lv}); const mm = d2.volD.length - 1;
      proVol.update(d2.volD[mm]); if (proSm) proSm.update(d2.smD[mm]); } catch(e){} }
    addProBadges();
    if (window.__proLegend && !window.__dHov) window.__proLegend(null);
  } catch(e){}
}
// ===== TU KIEM: bat cac cap so hien thi khong the cung dung ve mat so hoc =====
window.kafiSelfCheck = function(){
  const out = [];
  const add = (muc, ok, chiTiet) => out.push({ muc, ket_qua: ok ? 'OK' : 'LOI', chi_tiet: chiTiet });
  const info = (muc, chiTiet) => out.push({ muc, ket_qua: 'thong tin', chi_tiet: chiTiet });
  try {
    // 1) Khung KL: so trieu co khop voi %TB20 khong
    const txt = (document.getElementById('dPxR')||{}).textContent || '';
    const m = txt.replace(/\./g,'').match(/KL\s+([\d,]+)\s*tr\s*\((\d+)%\)/);
    const rr = byT[curT] || {};
    if (m && rr.v20) {
      const kl = parseFloat(m[1].replace(',', '.'))*1e6, pctHien = +m[2];
      const pctThat = kl/rr.v20*100;
      const lech = Math.abs(pctThat - pctHien);
      add('Khung KL vs %TB20', lech <= 4, `hien ${pctHien}% · tinh ra ${pctThat.toFixed(0)}% · lech ${lech.toFixed(0)} diem`);
    } else add('Khung KL vs %TB20', true, 'khong doc duoc (bo qua)');
    // 2) Gia trong khung vs close cay nen cuoi cua chart
    if (curOhlc && curOhlc.c && curOhlc.c.length) {
      const n = curOhlc.c.length, lv = liveVolOf(curT, curOhlc.t[n-1]);
      const giaKhung = rr.p, giaNen = curOhlc.c[n-1];
      if (lv != null && giaKhung != null) {
        const l = Math.abs(giaKhung/giaNen - 1)*100;
        info('Gia khung vs nen goc', `khung ${giaKhung} · mang goc ${giaNen} · lech ${l.toFixed(2)}% — CO CHU DICH: mang goc giu nguyen cho may tin hieu, nen ve tren chart da dong bo`);
      }
      // 3) Ngay cay nen cuoi vs ngay phien feed song
      const d = new Date(curOhlc.t[n-1]*1000);
      const ds = d.getUTCFullYear()+'-'+('0'+(d.getUTCMonth()+1)).slice(-2)+'-'+('0'+d.getUTCDate()).slice(-2);
      info('Ngay nen vs ngay feed', `nen ${ds} · feed ${window.LIVE_DATE||'—'}` + (ds===window.LIVE_DATE?' — trung phien, dang dong bo':' — LECH phien, moi so tu dong quay ve nguon chart (an toan)'));
    }
    // 4) Do tuoi cua feed song
    const bg = (document.getElementById('bgeData')||{}).textContent || '';
    add('Nhan cap nhat', /Gia cap nhat luc|Giá cập nhật lúc/.test(bg), bg.slice(0,80) || 'chua co nhan');
    // 5) %KL cua ca ro: co dong nao KL va vx choi nhau khong
    let xau = 0, tong = 0;
    ROWS().forEach(r => { if (r.vx == null || !r.v20) return; tong++; if (!(r.vx >= 0 && r.vx < 60)) xau++; });
    add('vx toan ro trong khoang hop ly', xau === 0, `${tong} ma co vx · ${xau} ma bat thuong`);
  } catch(e){ add('Tu kiem', false, 'loi: ' + e.message); }
  try { console.table(out); } catch(e){ console.log(out); }
  return out;
};
/* ===== Khung thoi gian NGAY / TUAN / THANG (06/12/2026, anh Khoa: "chart D/W/M, them phim tat") =====
   `curOhlc` (toan cuc) LUON la nen ngay — tin hieu, KPI, nhip gia song deu dung no. Chart ve bang `proOh`:
   khung D thi proOh === curOhlc; khung W/M thi proOh = nen ngay gop lai (thoi diem cua nen = phien CUOI cua tuan/thang).
   loadProChart() goi loadProChart0(proOh): tham so ten `curOhlc` CHE bien toan cuc ben trong ham ve -> moi doan ve khong phai sua.
   Ham nam NGOAI loadProChart0 ma dung chi so nen cua chart (duong ke, mui ten) phai dung proOh. */
let KN_TF = 'D', proOh = null;
const knOhC = () => (KN_TF === 'D' || !proOh) ? curOhlc : proOh;   // nen dang hien tren chart
function knOhSong(oh){   // nen ngay + gia/KL song cua phien hom nay (neu dang trong phien)
  try { const n = oh.t.length - 1, lv = liveVolOf(curT, oh.t[n]); if (lv == null) return oh;
    const r = byT[curT] || {}, cl = (r.p != null && isFinite(r.p) && r.p > 0) ? r.p : oh.c[n];
    const o = { t: oh.t, o: oh.o, h: oh.h.slice(), l: oh.l.slice(), c: oh.c.slice(), v: oh.v.slice() };
    o.h[n] = Math.max(o.h[n], cl); o.l[n] = Math.min(o.l[n], cl); o.c[n] = cl; o.v[n] = lv; return o; } catch(e){ return oh; } }
function knGop(oh, tf){
  if (tf === 'D') return oh;
  const g = { t: [], o: [], h: [], l: [], c: [], v: [] }; let kc = null;
  for (let i = 0; i < oh.t.length; i++) { const d = new Date((Number(oh.t[i]) + 7 * 3600) * 1000);
    const k = tf === 'M' ? d.getUTCFullYear() * 12 + d.getUTCMonth() : Math.floor((Math.floor(d.getTime() / 864e5) + 3) / 7);   // tuan bat dau thu Hai
    if (k !== kc) { kc = k; g.t.push(oh.t[i]); g.o.push(oh.o[i]); g.h.push(oh.h[i]); g.l.push(oh.l[i]); g.c.push(oh.c[i]); g.v.push(oh.v[i] || 0); }
    else { const m = g.t.length - 1; g.t[m] = oh.t[i]; if (oh.h[i] > g.h[m]) g.h[m] = oh.h[i]; if (oh.l[i] < g.l[m]) g.l[m] = oh.l[i]; g.c[m] = oh.c[i]; g.v[m] += oh.v[i] || 0; } }
  return g; }
function knDoiTF(tf){ if (tf === KN_TF || !/^[DWM]$/.test(tf)) return; KN_TF = tf; proLoadedFor = null;
  try { loadProChart(); } catch(e){} knVeTools(); if (window.__knTranMan) setTimeout(window.__knTranMan, 30); }
function loadProChart(){ if (!curT || !curOhlc) return; return loadProChart0(KN_TF === 'D' ? curOhlc : knGop(knOhSong(curOhlc), KN_TF)); }
function loadProChart0(curOhlc){
  if (!curT || !curOhlc) return;
  if (proLoadedFor === curT) {
    let oK = false;
    try {
      const el = document.getElementById('proPx');
      const cv = el && el.querySelector('canvas');
      oK = !!(el && cv && el.clientWidth > 0 && cv.width >= el.clientWidth * 0.5);
    } catch(e){}
    if (oK) return;
    proLoadedFor = null;
  }
  if (!window.LightweightCharts) { toast('Không tải được thư viện chart'); return; }
  proLoadedFor = curT; proOh = curOhlc;
  const wrap = document.getElementById('chartProWrap');
  /* Doi ma: GIU NGUYEN khung (chieu cao da canh theo man hinh), chi thay chart ben trong.
     Truoc day dung lai innerHTML moi lan -> khung ve 360px roi nhay lai ~479px: giat khi bam sang ma khac. */
  const _k0 = document.getElementById('proK');
  const giuKhung = !!(_k0 && wrap.contains(_k0) && document.getElementById('proPx') && document.getElementById('proVolPane') && document.getElementById('proRsiPane') && document.getElementById('proPbPane'));
  if (!giuKhung) wrap.innerHTML = '<div id="proK" style="position:relative">'
    + '<div id="proPx" style="height:360px;position:relative"><canvas id="proBadgeCv" style="position:absolute;left:0;top:0;z-index:3;pointer-events:none"></canvas><canvas id="proDoCv" style="position:absolute;left:0;top:0;z-index:4;pointer-events:none"></canvas></div>'
    + '<div id="proVolPane" style="height:145px;border-top:1px solid #F0F3FA"></div>'
    + '<div id="proRsiPane" style="height:0;display:none;border-top:1px solid #F0F3FA;position:relative"><div id="proRsiLegend" style="position:absolute;top:4px;left:8px;z-index:5;font:12.5px/1.6 Inter,sans-serif;color:#7E57C2;pointer-events:none;background:rgba(255,255,255,.85);padding:0 6px;border-radius:4px"></div></div>'
    + '<div id="proPePane" style="height:0;display:none;border-top:1px solid #F0F3FA;position:relative"><div id="proPeLegend" style="position:absolute;top:4px;left:8px;z-index:5;font:12.5px/1.6 Inter,sans-serif;color:#475569;pointer-events:none;background:rgba(255,255,255,.85);padding:0 6px;border-radius:4px"></div></div>'
    + '<div id="proPbPane" style="height:0;display:none;border-top:1px solid #F0F3FA;position:relative"><div id="proPbLegend" style="position:absolute;top:4px;left:8px;z-index:5;font:12.5px/1.6 Inter,sans-serif;color:#128A3E;pointer-events:none;background:rgba(255,255,255,.85);padding:0 6px;border-radius:4px"></div></div>'
    + '<div id="proLegend" style="position:absolute;top:6px;left:8px;z-index:5;font:12.5px/1.6 Inter,sans-serif;color:#128A3E;background:rgba(255,255,255,.82);padding:3px 9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:calc(100% - 48px);border-radius:4px;pointer-events:none"></div>'
    + '<div id="proVolLegend" style="position:absolute;top:366px;left:8px;z-index:5;font:12.5px/1.6 Inter,sans-serif;color:#128A3E;background:none;padding:3px 9px;text-shadow:0 1px 0 #fff,0 -1px 0 #fff,1px 0 0 #fff,-1px 0 0 #fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:calc(100% - 48px);border-radius:4px;pointer-events:none"></div>'
    + '<button id="proFsBtn" title="Phóng to toàn màn hình" style="position:absolute;top:6px;right:8px;z-index:6;width:30px;height:30px;border:1px solid #DDE1E6;border-radius:6px;background:rgba(255,255,255,.92);cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;color:#787B86"></button>'
    + '</div>';
  try { if (proChart && proChart.remove) proChart.remove(); } catch(e){}
  try { if (proVolChart && proVolChart.remove) proVolChart.remove(); } catch(e){}
  try { if (proRsiChart && proRsiChart.remove) proRsiChart.remove(); } catch(e){}
  try { if (proPeChart && proPeChart.remove) proPeChart.remove(); } catch(e){}
  try { if (proPbChart && proPbChart.remove) proPbChart.remove(); } catch(e){}
  proRsiChart = proRsi = proPeChart = proPe = proPbChart = proPb = null;
  knVeTools();
  { const pk = document.getElementById('proK'), rh = window.__knRsiH(), ph = window.__knPaneH();
    [['proRsiPane', 'rsi'], ['proPePane', 'pe'], ['proPbPane', 'pb']].forEach(([id, k]) => { const rp = document.getElementById(id);
      if (rp) { rp.style.display = KN_IND[k] ? '' : 'none'; rp.style.height = (KN_IND[k] ? ph : 0) + 'px'; } });
    if (pk) pk.classList.toggle('coRsi', !!rh);
    const px0 = document.getElementById('proPx');
    if (px0 && !window.__proFS && !px0.dataset.knTm) px0.style.height = (360 - rh) + 'px'; }
  const UP = '#18A34B', DOWN = '#F23645';
  const baseOpts = {
    autoSize: true,
    layout: { background: { color: '#ffffff' }, textColor: '#787B86', fontSize: 12 },
    grid: { horzLines: { color: '#F0F3FA' }, vertLines: { color: '#F0F3FA' } },
    rightPriceScale: { borderColor: '#DDE1E6', ticksVisible: false, minimumWidth: 72 },   // co dinh be rong truc gia -> doi ma khong xo lech chart
    timeScale: { borderColor: '#DDE1E6', rightOffset: 2, barSpacing: 9, timeVisible: false },
    crosshair: { mode: 0,
      horzLine: { color: '#9598A1', labelBackgroundColor: '#131722' },
      vertLine: { color: '#9598A1', labelBackgroundColor: '#131722' } },
    localization: { locale: 'vi-VN', priceFormatter: function(p){ var n = +p; if (!isFinite(n)) return String(p); return String(+n.toFixed(2)); } }
  };
  const o1 = JSON.parse(JSON.stringify(baseOpts));
  o1.timeScale.visible = false;
  o1.rightPriceScale.scaleMargins = { top: 0.07, bottom: 0.06 };
  proChart = LightweightCharts.createChart(document.getElementById('proPx'), o1);
  const o2 = JSON.parse(JSON.stringify(baseOpts));
  o2.rightPriceScale.scaleMargins = { top: 0.26, bottom: 0 };
  o2.layout.attributionLogo = false;
  proVolChart = LightweightCharts.createChart(document.getElementById('proVolPane'), o2);
  // ==== Lan chuot = keo chart ve qua khu (nhu ami); giu Ctrl roi lan = phong to/thu nho ====
  const __wmOpt = { handleScale: { mouseWheel: true, pinch: true, axisPressedMouseMove: true }, handleScroll: { mouseWheel: false, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false } };
  proChart.applyOptions(__wmOpt); proVolChart.applyOptions(__wmOpt);
  const __wheelPan = function(e){
    if (e.ctrlKey || e.metaKey) return; // giu Ctrl -> de thu vien tu zoom
    e.preventDefault(); e.stopPropagation();
    try {
      const ts = proChart.timeScale();
      const r = ts.getVisibleLogicalRange(); if (!r) return;
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 16; else if (e.deltaMode === 2) dy *= 400;
      const span = r.to - r.from;
      let bars = (dy / 100) * span * (window.__wSpeed || 0.08);
      const cap = Math.max(1, span * 0.15);
      if (bars > cap) bars = cap; else if (bars < -cap) bars = -cap;
      window.__wAcc = (window.__wAcc || 0) + bars;
      const d = window.__wAcc > 0 ? Math.floor(window.__wAcc) : Math.ceil(window.__wAcc);
      if (!d) return;
      window.__wAcc -= d;
      ts.setVisibleLogicalRange({ from: r.from + d, to: r.to + d });
    } catch(x){}
  };
  try { window.__knWheelPan = __wheelPan;   // khung giu qua cac ma -> chi gan su kien 1 lan, goi ham cua chart hien tai
    ['proPx','proVolPane'].forEach(function(id){ const el = document.getElementById(id); if (el && !el.__knWheel) { el.__knWheel = 1;
      el.addEventListener('wheel', function(e){ if (window.__knWheelPan) window.__knWheelPan(e); }, { capture: true, passive: false }); } });
  } catch(e){}
  proCandle = proChart.addCandlestickSeries({ upColor: UP, downColor: DOWN, borderUpColor: UP, borderDownColor: DOWN, wickUpColor: UP, wickDownColor: DOWN });
  const n0 = curOhlc.t.length - 1;
  const liveLast = (function(){
    if (KN_TF !== 'D') return null;          // khung tuan/thang: gia song da gop san trong knOhSong
    const lv = liveVolOf(curT, curOhlc.t[n0]);
    if (lv == null) return null;
    const _r = byT[curT] || {};
    const cl = (_r.p != null && isFinite(_r.p) && _r.p > 0) ? _r.p : curOhlc.c[n0];
    return { cl: cl, lv: lv };
  })();
  const candData = curOhlc.t.map((tt,i)=>{
    if (i === n0 && liveLast) return { time: tt, open: curOhlc.o[i], high: Math.max(curOhlc.h[i], liveLast.cl), low: Math.min(curOhlc.l[i], liveLast.cl), close: liveLast.cl };
    return { time: tt, open: curOhlc.o[i], high: curOhlc.h[i], low: curOhlc.l[i], close: curOhlc.c[i] };
  });
  proCandle.setData(candData);
  proVol = proVolChart.addCandlestickSeries({ priceFormat: { type: 'volume' }, priceLineVisible: false, lastValueVisible: false, wickVisible: false });
  const volAt = i => (i === n0 && liveLast) ? liveLast.lv : curOhlc.v[i];
  // ==== Smart Money volume (PA2 da chot): cau truc ami, tong mau web. Hai lop cot cung be rong (cung kieu ve) ====
  //  KL thuong = xam nhat; KL > 1.2x TB = trang rong; ap luc thuong = trang vien xanh/do mo; bung no = xanh ngoc/do dac
  window.__smCalc = function(ovr){
    const N = 10, X = 1.2, kE = 2/(N+1), m = curOhlc.t.length;
    const va = [], bva = [], sva = [], volD = [], smD = [];
    let pb = 0;
    for (let i = 0; i < m; i++){
      let v = volAt(i)||0, c = candData[i].close, h = candData[i].high, l = candData[i].low;
      if (ovr && i === m-1){ v = ovr.lv; c = ovr.cl; h = Math.max(h, ovr.cl); l = Math.min(l, ovr.cl); }
      const bv = v*(c-l), sv = v*(h-c);
      va.push(i ? v*kE + va[i-1]*(1-kE) : v);
      bva.push(i ? bv*kE + bva[i-1]*(1-kE) : bv);
      sva.push(i ? sv*kE + sva[i-1]*(1-kE) : sv);
      const bsp = Math.abs(bva[i]-sva[i])*v;
      const buy = bva[i] > sva[i];
      const spike = i > 0 && pb > 0 && bsp > X*pb && v > va[i];
      pb = bsp;
      const big = v > X*va[i];
      volD.push({ time: curOhlc.t[i], open: 0, high: v, low: 0, close: v,
        color: big ? '#FFFFFF' : '#E8EAEE', borderColor: '#6A7280', wickColor: '#6A7280' });
      smD.push({ time: curOhlc.t[i], open: 0, high: bsp, low: 0, close: bsp,
        color: spike ? (buy ? '#16BF5B' : '#FF3B30') : '#FFFFFF',
        borderColor: spike ? (buy ? '#0E8F44' : '#D2281E') : (buy ? '#9FDCB5' : '#FFB3AE'),
        wickColor: spike ? (buy ? '#0E8F44' : '#D2281E') : (buy ? '#9FDCB5' : '#FFB3AE') });
    }
    return { volD: volD, smD: smD };
  };
  const smd0 = window.__smCalc(null);
  proVol.setData(smd0.volD);
  proSm = proVolChart.addCandlestickSeries({ priceScaleId: 'sm', priceLineVisible: false, lastValueVisible: false, wickVisible: false });
  try { proVolChart.priceScale('sm').applyOptions({ scaleMargins: { top: 0.26, bottom: 0 }, visible: false }); } catch(e){}
  proSm.setData(smd0.smD);
  const ma = []; let s = 0;
  for (let i = 0; i < curOhlc.c.length; i++){ s += curOhlc.c[i]; if (i >= 20) s -= curOhlc.c[i-20]; if (i >= 19) ma.push({ time: curOhlc.t[i], value: +(s/20).toFixed(2) }); }
  proMa = proChart.addLineSeries({ color: '#2962FF', lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
  proMa.setData(ma);
  if (!KN_IND.ma20) proMa.applyOptions({ visible: false });
  const smaN = (n) => { const o = []; let t = 0; for (let i = 0; i < candData.length; i++){ t += candData[i].close; if (i >= n) t -= candData[i-n].close; o.push(i >= n-1 ? +(t/n).toFixed(2) : null); } return o; };
  const ma50a = smaN(50), ma200a = smaN(200);
  const toS = a => a.map((v,i) => v == null ? null : { time: curOhlc.t[i], value: v }).filter(Boolean);
  proMa50 = proChart.addLineSeries({ color: '#FF9800', lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false, visible: !!KN_IND.ma50 });
  proMa50.setData(toS(ma50a));
  proMa200 = proChart.addLineSeries({ color: '#9C27B0', lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false, visible: !!KN_IND.ma200 });
  proMa200.setData(toS(ma200a));
  // RSI(14) kieu Wilder tren gia dong cua (nen cuoi gom gia trong phien)
  const rsiA = (function(){ const N = 14, o = new Array(candData.length).fill(null); let g = 0, l = 0;
    for (let i = 1; i < candData.length; i++){ const d = candData[i].close - candData[i-1].close, up = Math.max(d, 0), dn = Math.max(-d, 0);
      if (i <= N) { g += up; l += dn; if (i === N) { g /= N; l /= N; o[i] = l === 0 ? 100 : 100 - 100/(1 + g/l); } }
      else { g = (g*(N-1) + up)/N; l = (l*(N-1) + dn)/N; o[i] = l === 0 ? 100 : 100 - 100/(1 + g/l); } }
    return o; })();
  window.__knRsiA = rsiA;
  if (KN_IND.rsi) {
    const o3 = JSON.parse(JSON.stringify(baseOpts));
    o3.timeScale.visible = !(KN_IND.pe || KN_IND.pb); o3.layout.attributionLogo = false;
    try { proVolChart.applyOptions({ timeScale: { visible: false } }); } catch(e){}   // truc thoi gian chuyen xuong khung duoi cung (nhu TradingView)
    o3.rightPriceScale.scaleMargins = { top: 0.12, bottom: 0.08 };
    o3.handleScale = { mouseWheel: true, pinch: true, axisPressedMouseMove: false };
    proRsiChart = LightweightCharts.createChart(document.getElementById('proRsiPane'), o3);
    proRsi = proRsiChart.addLineSeries({ color: '#7E57C2', lineWidth: 1.5, priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: false,
      autoscaleInfoProvider: () => ({ priceRange: { minValue: 0, maxValue: 100 } }) });
    // giu cho trong (whitespace) cho phien chua co so -> thu tu nen trung chart gia, dong bo theo logical range khong lech
    proRsi.setData(rsiA.map((v,i) => v == null ? { time: curOhlc.t[i] } : { time: curOhlc.t[i], value: +v.toFixed(2) }));
    [70, 30].forEach(v => proRsi.createPriceLine({ price: v, color: '#B0B7C3', lineWidth: 1, lineStyle: 2, axisLabelVisible: false }));
    proRsi.createPriceLine({ price: 50, color: '#E3E6EA', lineWidth: 1, lineStyle: 1, axisLabelVisible: false });
  }
  // P/E, P/B: chuoi theo ngay khop voi nen; tai xong moi ve (khung hien ngay, so den sau)
  const ngayNen = curOhlc.t.map(tt => { if (typeof tt === 'number' || /^\d+$/.test(String(tt))) return new Date(Number(tt) * 1000).toISOString().slice(0,10); return String(tt).slice(0,10); });
  const dgA = { pe: new Array(candData.length).fill(null), pb: new Array(candData.length).fill(null) };
  window.__knDgA = dgA;
  const dgTao = (k, mau) => {
    const o4 = JSON.parse(JSON.stringify(baseOpts));
    o4.timeScale.visible = (k === 'pb' || !KN_IND.pb); o4.layout.attributionLogo = false;
    try { proVolChart.applyOptions({ timeScale: { visible: false } }); } catch(e){}
    o4.rightPriceScale.scaleMargins = { top: 0.14, bottom: 0.1 };
    o4.handleScale = { mouseWheel: true, pinch: true, axisPressedMouseMove: false };
    const ch = LightweightCharts.createChart(document.getElementById(k === 'pe' ? 'proPePane' : 'proPbPane'), o4);
    const sr = ch.addLineSeries({ color: mau, lineWidth: 1.5, priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: false });
    return [ch, sr];
  };
  if (KN_IND.pe) [proPeChart, proPe] = dgTao('pe', '#475569');
  if (KN_IND.pb) [proPbChart, proPb] = dgTao('pb', '#18A34B');
  window.__knCh = { gia: proChart, pe: proPeChart, pb: proPbChart, rsi: proRsiChart };   // de kiem dong bo truc thoi gian
  if (KN_IND.pe || KN_IND.pb) {
    const maDg = curT;
    const veDg = (dl) => {
      if (maDg !== curT || !dl) return;
      ['pe', 'pb'].forEach(k => {
        const src = dl[k] || {}, a = dgA[k]; let iCuoi = -1;
        for (let i = 0; i < ngayNen.length; i++) { const v = src[ngayNen[i]]; if (v != null && v > 0) { a[i] = v; iCuoi = i; } }
        // phien sau ngay VNDirect cap nhat (hom nay): quy theo gia
        if (iCuoi >= 0) for (let i = iCuoi + 1; i < ngayNen.length; i++) { const c0 = candData[iCuoi].close, c1 = candData[i].close; if (c0 > 0 && c1 > 0) a[i] = a[iCuoi] * c1 / c0; }
        const sr = k === 'pe' ? proPe : proPb; if (!sr) return;
        sr.setData(a.map((v,i) => v == null ? { time: curOhlc.t[i] } : { time: curOhlc.t[i], value: +v.toFixed(2) }));
        const ds = a.map((v,i) => v == null ? null : { value: +v.toFixed(2) }).filter(Boolean);
        // so ve sau khi chart da keo/zoom -> dat lai cung khung nhin voi chart gia
        try { const ch = k === 'pe' ? proPeChart : proPbChart, r = proChart.timeScale().getVisibleLogicalRange(); if (ch && r) ch.timeScale().setVisibleLogicalRange(r); } catch(e){}
        // duong trung binh 5 nam (tham chieu, khong phai tin hieu)
        const gan = ds.slice(-1250).map(x => x.value).filter(v => v > 0 && v < (k === 'pe' ? 200 : 50));
        if (gan.length > 60) { const tb = gan.reduce((x,y) => x + y, 0) / gan.length;
          const nam = Math.max(1, Math.round(gan.length / 250)); dgA.nam = nam;
          sr.createPriceLine({ price: +tb.toFixed(2), color: '#A9B4C2', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: 'TB ' + nam + 'N' }); dgA[k + 'Tb'] = tb; }
      });
      if (window.__proLegend) window.__proLegend(null);
    };
    if (KN_DG[maDg]) veDg(KN_DG[maDg]);
    else {
      const lay = rc => jget(KN_FF + 'ratios?q=code:' + maDg + '~ratioCode:' + rc + '&sort=reportDate:desc&size=3000')
        .then(r => { const o = {}; (r && r.data || []).forEach(x => { const v = knFfSo(x.value); if (v != null) o[String(x.reportDate).slice(0,10)] = v; }); return o; });
      Promise.all([lay('PRICE_TO_EARNINGS'), lay('PRICE_TO_BOOK')]).then(([pe, pb]) => {
        const dl = { pe: pe, pb: pb };
        if (Object.keys(pe).length + Object.keys(pb).length > 20) KN_DG[maDg] = dl;   // khong luu khi tai hong / rong
        veDg(dl);
      }).catch(() => { ['proPeLegend', 'proPbLegend'].forEach(id => { const e = document.getElementById(id); if (e) e.textContent = 'Không tải được P/E, P/B'; }); });
    }
  }
  // dong bo truc thoi gian 2 khung
  const syncTS = (a,b) => a.timeScale().subscribeVisibleLogicalRangeChange(r => { if (r) try { b.timeScale().setVisibleLogicalRange(r); } catch(e){} });
  syncTS(proChart, proVolChart); syncTS(proVolChart, proChart);
  [proRsiChart, proPeChart, proPbChart].forEach(c => { if (c) { syncTS(proChart, c); syncTS(c, proChart); } });
  // ep do rong truc gia 2 khung bang nhau -> nen va cot volume thang hang
  const alignScales = () => { try {
    const phu = [proRsiChart, proPeChart, proPbChart].filter(Boolean);
    const w = Math.max(proChart.priceScale('right').width(), proVolChart.priceScale('right').width(), ...phu.map(c => c.priceScale('right').width()));
    if (w > 0) [proChart, proVolChart, ...phu].forEach(c => c.applyOptions({ rightPriceScale: { minimumWidth: w } }));
  } catch(e){} };
  setTimeout(alignScales, 80); setTimeout(alignScales, 400); setTimeout(alignScales, 1000);
  // ==== mui ten + nhan mau (ve tay nhu ban cu) ====
  const paintBadges = () => {
    try {
      const cvs = document.getElementById('proBadgeCv'); const px = document.getElementById('proPx');
      if (!cvs || !px || !proChart || !proCandle || !curOhlc) return;
      const w = px.clientWidth, h = px.clientHeight;
      const dpr = window.devicePixelRatio || 1;
      if (cvs.width !== Math.round(w*dpr) || cvs.height !== Math.round(h*dpr)) { cvs.width = Math.round(w*dpr); cvs.height = Math.round(h*dpr); cvs.style.width = w+'px'; cvs.style.height = h+'px'; }
      const ctx = cvs.getContext('2d');
      ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,w,h);
      ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const tsc = proChart.timeScale();
      (window._kafiBadges || []).forEach(b => {
        const x = tsc.timeToCoordinate(curOhlc.t[b.i]); if (x == null) return;
        const y = proCandle.priceToCoordinate(b.value); if (y == null) return;
        const dir = b.below ? 1 : -1, gap = 3, ah = 7, aw = 5;
        const tipY = y + dir*gap, baseY = tipY + dir*ah;
        ctx.fillStyle = b.color;
        ctx.beginPath(); ctx.moveTo(x, tipY); ctx.lineTo(x-aw, baseY); ctx.lineTo(x+aw, baseY); ctx.closePath(); ctx.fill();
        const lbl = b.text.replace(/^[▲▼]\s*/, '');
        const hh = 16, r = 3, ww = ctx.measureText(lbl).width + 10;
        const top = b.below ? baseY + 1 : baseY - 1 - hh;
        ctx.beginPath();
        ctx.moveTo(x-ww/2+r, top); ctx.arcTo(x+ww/2, top, x+ww/2, top+hh, r); ctx.arcTo(x+ww/2, top+hh, x-ww/2, top+hh, r); ctx.arcTo(x-ww/2, top+hh, x-ww/2, top, r); ctx.arcTo(x-ww/2, top, x+ww/2, top, r); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillText(lbl, x, top + hh/2 + 0.5);
      });
    } catch(e){}
  };
  window.__paintBadges = paintBadges;
  proChart.timeScale().subscribeVisibleLogicalRangeChange(() => requestAnimationFrame(paintBadges));
  // ==== Thuoc do %: bam diem dau -> re chuot -> bam diem cuoi (Esc / bam lan nua de do lai) ====
  const veDo = () => {
    try {
      const cv = document.getElementById('proDoCv'), px = document.getElementById('proPx'); if (!cv || !px || !proChart) return;
      const w = px.clientWidth, h = px.clientHeight, dpr = window.devicePixelRatio || 1;
      if (cv.width !== Math.round(w*dpr) || cv.height !== Math.round(h*dpr)) { cv.width = Math.round(w*dpr); cv.height = Math.round(h*dpr); cv.style.width = w+'px'; cv.style.height = h+'px'; }
      const g = cv.getContext('2d'); g.setTransform(dpr,0,0,dpr,0,0); g.clearRect(0,0,w,h);
      const D = window.__knDo; px.style.cursor = (D.on || window.__knTl.on) ? 'crosshair' : '';
      if (!D.on || !D.a || !D.b) return;
      const ts = proChart.timeScale();
      const x1 = ts.logicalToCoordinate(D.a.l), x2 = ts.logicalToCoordinate(D.b.l), y1 = proCandle.priceToCoordinate(D.a.p), y2 = proCandle.priceToCoordinate(D.b.p);
      if (x1 == null || x2 == null || y1 == null || y2 == null) return;
      const pct = (D.b.p / D.a.p - 1) * 100, len = pct >= 0, mau = len ? '#18A34B' : '#F23645';
      const [wP, hP] = knVungVe(w, h); g.save(); g.beginPath(); g.rect(0, 0, wP, hP); g.clip();
      try {
      g.fillStyle = len ? 'rgba(24,163,75,.12)' : 'rgba(242,54,69,.12)';
      g.fillRect(Math.min(x1,x2), Math.min(y1,y2), Math.abs(x2-x1), Math.abs(y2-y1));
      g.strokeStyle = mau; g.lineWidth = 1.5; g.setLineDash([]);
      const xm = (x1 + x2) / 2, ym = (y1 + y2) / 2;
      g.beginPath(); g.moveTo(xm, y1); g.lineTo(xm, y2); g.moveTo(x1, ym); g.lineTo(x2, ym); g.stroke();
      const mui = (x, y, dx, dy) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5*dx - 4*dy, y - 5*dy - 4*dx); g.lineTo(x - 5*dx + 4*dy, y - 5*dy + 4*dx); g.closePath(); g.fillStyle = mau; g.fill(); };
      if (Math.abs(y2 - y1) > 10) mui(xm, y2, 0, y2 > y1 ? 1 : -1);
      if (Math.abs(x2 - x1) > 10) mui(x2, ym, x2 > x1 ? 1 : -1, 0);
      const n = Math.round(D.b.l - D.a.l), dp = D.b.p - D.a.p;
      const t1 = (pct >= 0 ? '+' : '') + pct.toFixed(2) + '%  (' + (dp >= 0 ? '+' : '') + dp.toFixed(2) + ')';
      const t2 = Math.abs(n) + ' phiên · ' + D.a.p.toFixed(2) + ' → ' + D.b.p.toFixed(2);
      g.font = '600 12.5px Inter, sans-serif'; const bw = Math.max(g.measureText(t1).width, g.measureText(t2).width) + 18, bh = 40;
      let bx = xm - bw/2, by = len ? Math.min(y1,y2) - bh - 6 : Math.max(y1,y2) + 6;
      bx = Math.max(4, Math.min(wP - bw - 4, bx)); by = Math.max(4, Math.min(hP - bh - 4, by));
      g.fillStyle = mau; g.beginPath(); if (g.roundRect) g.roundRect(bx, by, bw, bh, 6); else g.rect(bx, by, bw, bh); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(t1, bx + bw/2, by + 13); g.font = '500 11.5px Inter, sans-serif'; g.fillText(t2, bx + bw/2, by + 28);
      } finally { g.restore(); }
    } catch(e){}
  };
  window.__knVeDo = veDo;
  proChart.timeScale().subscribeVisibleLogicalRangeChange(() => requestAnimationFrame(veDo));
  const diemDo = p => { if (!p || !p.point || p.logical == null) return null; const pr = proCandle.coordinateToPrice(p.point.y); return pr == null ? null : { l: p.logical, p: +pr }; };
  proChart.subscribeClick(p => { const D = window.__knDo; if (!D.on) return; const d = diemDo(p); if (!d) return;
    if (!D.a || D.xong) { D.a = d; D.b = null; D.xong = false; } else { D.b = d; D.xong = true; } veDo(); });
  proChart.subscribeCrosshairMove(p => { const D = window.__knDo; if (!D.on || !D.a || D.xong) return; const d = diemDo(p); if (d) { D.b = d; veDo(); } });
  if (!window.__knDoEsc) { window.__knDoEsc = 1; document.addEventListener('keydown', e => { if (e.key === 'Escape' && window.__knDo.a) { window.__knDo.a = window.__knDo.b = null; window.__knDo.xong = false; if (window.__knVeDo) window.__knVeDo(); } }); }
  veDo();
  /* duong xu huong: ve lai khi cuon/zoom, noi su kien keo tren #proPx (mot lan cho moi phan tu) */
  proChart.timeScale().subscribeVisibleLogicalRangeChange(() => requestAnimationFrame(knVeTl));
  try { knTlNoi(document.getElementById('proPx')); } catch(e){}
  window.__knTl.sel = null; knVeTl(); knVeTools();
  window.__knAlign = alignScales;
  try { const _pe = document.getElementById('proPx'); if (!_pe.__knRO) { _pe.__knRO = 1;
    new ResizeObserver(() => { if (window.__paintBadges) requestAnimationFrame(window.__paintBadges); if (window.__knVeDo) requestAnimationFrame(window.__knVeDo); requestAnimationFrame(knVeTl); if (window.__knAlign) window.__knAlign(); }).observe(_pe); } } catch(e){}
  addProBadges();
  /* 06/12/2026 anh Khoa: doi ma GIU NGUYEN do phong (so nen dang xem), neo ve nen moi nhat — nhu AmiBroker. Truoc: luon ve lai 130 nen.
     Luu so nen vao localStorage 'kn_zoom'; chi ghi sau khi chart da dat xong khung (tranh ghi so mac dinh luc vua tao). */
  const __soNen = () => { let b = 130; try { const v = +localStorage.getItem('kn_zoom'); if (v >= 20 && v <= 4000) b = Math.round(v); } catch(e){} return b; };
  const __setRange = () => { try { const n = curOhlc.t.length; proChart.timeScale().setVisibleLogicalRange({ from: Math.max(-3, n - __soNen()), to: n + 5 }); } catch(e){} };
  window.__knZoomTu = Date.now() + 900;
  __setRange(); setTimeout(__setRange, 150); setTimeout(__setRange, 600);
  proChart.timeScale().subscribeVisibleLogicalRangeChange(r => { if (!r || Date.now() < window.__knZoomTu) return;
    clearTimeout(window.__knZoomCho); window.__knZoomCho = setTimeout(() => { try { const b = Math.round(r.to - r.from - 5); if (b >= 20 && b <= 4000) localStorage.setItem('kn_zoom', b); } catch(e){} }, 300); });
  const _fsEx = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M16 3h3a2 2 0 0 1 2 2v3"/><path d="M8 21H5a2 2 0 0 1-2-2v-3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>';
  const _fsCo = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/></svg>';
  function setProFS(on){
    window.__proFS = !!on;
    const w2 = document.getElementById('chartProWrap');
    const px2 = document.getElementById('proPx');
    const vp2 = document.getElementById('proVolPane');
    const vl2 = document.getElementById('proVolLegend');
    const pk2 = document.getElementById('proK');
    const b2 = document.getElementById('proFsBtn');
    if (!w2 || !px2 || !vp2) return;
    if (on) {
      try { window.scrollTo(0,0); } catch(ex){}
      const hd2 = document.querySelector('.topbar');
      const ft2 = document.getElementById('nameBar');
      const topY = hd2 ? Math.round(hd2.getBoundingClientRect().bottom) : 0;
      const botH = ft2 ? Math.max(0, Math.round(window.innerHeight - ft2.getBoundingClientRect().top)) : 0;
      /* 28/11/2026: phong to van giu thanh ten ma + cong cu (MA, RSI, Do %, Ke). Doi #dTitle/#dTools vao mot dai co dinh tren chart, thu nho thi tra ve cho cu. */
      let fh = document.getElementById('proFsHead');
      let fs = document.getElementById('proFsSide');
      if (!fh) { fh = document.createElement('div'); fh.id = 'proFsHead'; document.body.appendChild(fh); fs = document.createElement('div'); fs.id = 'proFsSide'; document.body.appendChild(fs);
        [['dTitle', fh], ['dTools', fs]].forEach(([id, dich]) => { const e = document.getElementById(id); if (!e) return; const m = document.createComment('fs-' + id); e.parentNode.insertBefore(m, e); dich.appendChild(e); }); }
      fh.style.cssText = 'position:fixed;left:0;right:0;top:' + topY + 'px;z-index:71;background:#fff;padding:8px 14px 6px;display:flex;align-items:center;gap:14px;flex-wrap:wrap;border-bottom:1px solid #EEF1F4';
      const fhH = fh.offsetHeight;
      fs.style.cssText = 'position:fixed;left:0;width:46px;top:' + (topY + fhH) + 'px;bottom:' + botH + 'px;z-index:71;background:#fff;padding:8px 0 0 6px;box-sizing:border-box';
      w2.style.cssText = 'position:fixed;left:46px;right:0;top:' + (topY + fhH) + 'px;bottom:' + botH + 'px;z-index:70;background:#fff;padding:8px 12px;overflow:hidden';
      if (pk2) pk2.style.setProperty('height','auto','important');
      const vh2 = window.innerHeight - topY - fhH - botH - 16;
      const volH = Math.max(110, Math.round(vh2 * 0.20)), rsH = window.__knRsiH();
      const pxH = Math.max(200, vh2 - volH - rsH);
      px2.style.height = pxH + 'px';
      vp2.style.height = volH + 'px';
      if (vl2) vl2.style.top = (pxH + 6) + 'px';
      document.body.style.overflow = 'hidden';
    } else {
      const fh = document.getElementById('proFsHead');
      if (fh) { ['dTitle', 'dTools'].forEach(id => { const e = document.getElementById(id); if (!e) return;
          const it = document.createNodeIterator(document.body, NodeFilter.SHOW_COMMENT); let c; while ((c = it.nextNode())) if (c.nodeValue === 'fs-' + id) { c.parentNode.insertBefore(e, c); c.remove(); break; } });
        fh.remove(); const fs = document.getElementById('proFsSide'); if (fs) fs.remove(); }
      w2.style.cssText = '';
      if (pk2) pk2.style.removeProperty('height');
      px2.style.height = (360 - window.__knRsiH()) + 'px'; delete px2.dataset.knTm;
      vp2.style.height = '145px';
      if (vl2) vl2.style.top = '366px';
      document.body.style.overflow = '';
    }
    if (b2) { b2.innerHTML = on ? _fsCo : _fsEx; b2.title = on ? 'Thu nhỏ (Esc)' : 'Phóng to toàn màn hình'; }
    setTimeout(alignScales, 60); setTimeout(alignScales, 300);
  }
  window.__setProFS = setProFS;
  const _fsB = document.getElementById('proFsBtn');
  if (_fsB) { _fsB.innerHTML = window.__proFS ? _fsCo : _fsEx; _fsB.onclick = function(){ setProFS(!window.__proFS); }; }
  if (!window.__proFSWired) { window.__proFSWired = true;
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && window.__proFS && window.__setProFS) window.__setProFS(false); });
    window.addEventListener('resize', function(){ if (window.__proFS && window.__setProFS) window.__setProFS(true); });
  }
  if (window.__proFS) setProFS(true);
  // legend
  const v20arr = []; let sv = 0;
  for (let i = 0; i < curOhlc.v.length; i++){ sv += curOhlc.v[i]; if (i >= 20) sv -= curOhlc.v[i-20]; v20arr.push(i >= 19 ? sv/20 : null); }
  const gt20arr = []; let sg = 0;
  for (let i = 0; i < curOhlc.v.length; i++){ sg += curOhlc.v[i] * curOhlc.c[i]; if (i >= 20) sg -= curOhlc.v[i-20] * curOhlc.c[i-20]; gt20arr.push(i >= 19 ? sg/20 : null); }
  const leg = document.getElementById('proLegend');
  const vleg = document.getElementById('proVolLegend');
  const fmtVol = v => v == null ? '—' : (v >= 1e6 ? (v/1e6).toFixed(2) + 'tr' : Math.round(v/1e3) + 'k');
  const showLeg = (i) => {
    const ii = (i == null || i < 0 || i > n0) ? n0 : i;
    let d = candData[ii], vv = volAt(ii);
    if (ii === n0 && KN_TF === 'D') { try { const rr = byT[curT] || {}; const lv = liveVolOf(curT, curOhlc.t[n0]);
      if (lv != null) { const c2 = (rr.p != null && isFinite(rr.p) && rr.p > 0) ? rr.p : d.close;
        d = { open: curOhlc.o[n0], high: Math.max(curOhlc.h[n0], c2), low: Math.min(curOhlc.l[n0], c2), close: c2 }; vv = lv; } } catch(e){} }
    const chg = ii > 0 ? (d.close/curOhlc.c[ii-1]-1)*100 : 0;
    const cl = d.close >= d.open ? UP : DOWN;
    const av = v20arr[ii]; const pct = av ? Math.round(vv/av*100) : null;
    const maV = ii >= 19 && ma[ii-19] ? ma[ii-19].value : null;
    const NAR = (window.innerWidth || 999) < 620;
    const SP = NAR ? '<span style="display:inline-block;width:10px"></span>' : '<span style="display:inline-block;width:22px"></span>';
    const L = NAR ? {o:'O ', h:'H ', l:'L ', c:'C ', m:'MA20 ', v:'KL ', g:'GT ', t:'TB20 '}
                  : {o:'Open = ', h:'High = ', l:'Low = ', c:'Close = ', m:'MA20 = ', v:'VOL = ', g:'GTGD = ', t:'GTGD 20' + KN_TF + ' = '};
    let dstr = '';
    try { const tv = curOhlc.t[ii]; if (typeof tv === 'number' || /^\d+$/.test(String(tv))) { const dd = new Date(Number(tv) * 1000); const z = n => (n < 10 ? '0' : '') + n; dstr = z(dd.getUTCDate()) + '/' + z(dd.getUTCMonth() + 1) + '/' + dd.getUTCFullYear(); } else { const ps = String(tv).split('-'); dstr = ps.length === 3 ? ps[2] + '/' + ps[1] + '/' + ps[0] : String(tv); } } catch(ex){}
    const gtd = (vv != null && d.close) ? (d.close * vv) / 1e6 : null;
    const gt20 = gt20arr[ii] != null ? gt20arr[ii] / 1e6 : null;
    const dsh = NAR ? dstr.slice(0,5) : dstr;
    const head = '';
    const maX = (on, ten, arr, mau) => on ? SP + '<span style="color:' + mau + '">' + ten + (NAR ? ' ' : ' = ') + (arr[ii] == null ? '—' : arr[ii]) + '</span>' : '';
    if (leg) leg.innerHTML = head + (NAR ? '' : dsh + SP) + L.o + d.open + SP + L.h + d.high + SP + L.l + d.low + SP + L.c + '<span style="color:' + (chg < 0 ? '#F23645' : '#18A34B') + '">' + d.close + ' (' + (chg >= 0 ? '+' : '') + chg.toFixed(NAR ? 1 : 2) + '%)</span>'
      + (KN_IND.ma20 ? SP + '<span style="color:#2962FF">' + L.m + (maV == null ? '—' : maV) + '</span>' : '') + maX(KN_IND.ma50, 'MA50', ma50a, '#FF9800') + maX(KN_IND.ma200, 'MA200', ma200a, '#9C27B0');
    const rleg = document.getElementById('proRsiLegend');
    if (rleg) { const rv = rsiA[ii]; rleg.innerHTML = 'RSI(14) = ' + (rv == null ? '—' : rv.toFixed(1)) + (rv != null && rv >= 70 ? ' · quá mua' : rv != null && rv <= 30 ? ' · quá bán' : ''); }
    [['pe', 'P/E', 'proPeLegend'], ['pb', 'P/B', 'proPbLegend']].forEach(([k, ten, id]) => { const e = document.getElementById(id); if (!e || !KN_IND[k]) return;
      const v = dgA[k][ii], tb = dgA[k + 'Tb'];
      e.innerHTML = ten + ' = ' + (v == null ? '—' : v.toFixed(2)) + (tb ? '<span style="color:#7C8BA1"> · TB ' + (dgA.nam || 5) + ' năm ' + tb.toFixed(2) + (v != null ? ' (' + (v >= tb ? '+' : '') + ((v/tb - 1)*100).toFixed(0) + '%)' : '') + '</span>' : ''); });
    const _isIx = ((XROW(curT)||{}).b === 'IX');
    const fV = x => x == null ? '—' : (NAR ? (x >= 1e6 ? (x/1e6).toFixed(2) + 'tr' : Math.round(x/1e3) + 'k') : Math.round(x).toLocaleString('en-US'));
    if (vleg && _isIx) vleg.innerHTML = dsh + SP + L.v + fV(vv) + (pct == null ? '' : SP + pct + '%');
    else if (vleg) vleg.innerHTML = dsh + SP + L.v + fV(vv) + SP + L.g + (gtd == null ? '—' : gtd.toFixed(NAR ? 1 : 2) + ' tỷ') + SP + L.t + (gt20 == null ? '—' : gt20.toFixed(NAR ? 1 : 2) + ' tỷ') + (pct == null ? '' : SP + pct + '%');
  };
  window.__proLegend = showLeg;
  showLeg(null);
  const tpos = {}; curOhlc.t.forEach((tt,i)=>{ tpos[tt] = i; });
  let lastCi = -999;
  const onCross = p => {
    const ci = (p && p.time != null && tpos[p.time] != null) ? tpos[p.time] : null;
    const key = ci == null ? -1 : ci;
    if (key === lastCi) return;
    lastCi = key;
    showLeg(ci);
    if (window.__dHov && KN_TF === 'D') { updateKpis(ci); updateDPx(ci); }   // bang ben phai tinh theo nen NGAY
  };
  proChart.subscribeCrosshairMove(onCross);
  proVolChart.subscribeCrosshairMove(onCross);
  /* Dong bo con tro giua MOI khung (gia, KL, RSI, P/E, P/B) bang MOT co chung: truoc day moi cap co co rieng ->
     khung P/E co the bi khung khac xoa ngay sau khi vua dat (04/11, KDH "con chuot ko theo"). Chi khung co chuot that dieu khien. */
  const khung = [[proChart, proCandle, ci => candData[ci] ? candData[ci].close : null], [proVolChart, proVol, ci => volAt(ci)]];
  if (proRsiChart) khung.push([proRsiChart, proRsi, ci => rsiA[ci]]);
  if (proPeChart) khung.push([proPeChart, proPe, ci => dgA.pe[ci] == null ? null : +dgA.pe[ci].toFixed(2)]);
  if (proPbChart) khung.push([proPbChart, proPb, ci => dgA.pb[ci] == null ? null : +dgA.pb[ci].toFixed(2)]);
  let dongBo = false;
  khung.forEach(([ch]) => { if (ch !== proChart && ch !== proVolChart) ch.subscribeCrosshairMove(onCross);
    ch.subscribeCrosshairMove(p => { if (dongBo) return; dongBo = true; try {
      const ci = (p && p.time != null && tpos[p.time] != null) ? tpos[p.time] : null;
      khung.forEach(([c2, s2, gt]) => { if (c2 === ch) return; try {
        const v = ci == null ? null : gt(ci);
        if (ci == null) c2.clearCrosshairPosition();
        else if (v == null || !isFinite(v)) c2.setCrosshairPosition(NaN, curOhlc.t[ci], s2);
        else c2.setCrosshairPosition(v, curOhlc.t[ci], s2);
      } catch(e){ try { c2.clearCrosshairPosition(); } catch(_){} } });
    } catch(e){} dongBo = false; }); });
  /* Khung #proK duoc GIU khi doi ma -> listener chi gan 1 lan. Truoc day no nho showLeg cua MA DAU TIEN:
     roi chuot khoi chart (vd sang bang ben phai) la ghi de gia/GTGD cua ma cu len legend. Nay goi qua window.__proRoi (ma hien tai). */
  window.__proRoi = () => { lastCi = -999; showLeg(null); updateKpis(null); updateDPx(null); };
  const kEl = document.getElementById('proK');
  if (kEl && !kEl.dataset.hovfix2) { kEl.dataset.hovfix2 = '1';
    kEl.addEventListener('pointerenter', () => { window.__dHov = 1; });
    kEl.addEventListener('pointerleave', () => { window.__dHov = 0; if (window.__proRoi) window.__proRoi(); });
  }
}
window.openDetail = t => { ga('view_ticker', {ticker: t}); showView('detail', true); $$('.nav-link').forEach(b=>b.classList.toggle('active', b.dataset.view==='detail')); inits.detail(t); };
inits.detail = function(t){
  const el = $('#view-detail');
  if (!dtInit) { dtInit = true;
    el.innerHTML = `<div id="dBody" style="display:none">
      <div class="card" style="padding:13px 16px 14px">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:9px">
          <div class="search-wrap"><input id="dQ" placeholder="Nhập mã hoặc tên công ty…" style="width:206px;padding:6px 11px"><div id="sugg"></div></div>
          <div id="dTitle" style="font-size:15.5px;font-weight:700"></div>
          <div id="dTk"></div>
          <div id="dRanges" style="display:none"></div>
          <div id="dTpn" style="margin-left:auto"></div>
        </div>
        <div style="display:flex;gap:10px;align-items:flex-start" id="dFlex">
          <div id="dTools"></div>
          <div id="dWl"></div>
          <div style="flex:1;min-width:0">
            <div id="chartSigWrap" style="display:none">
              <div style="flex:1;min-width:0;position:relative">
                <div id="ohlcLegend" style="position:absolute;top:6px;left:8px;z-index:20;font-size:12.5px;color:#374151;background:rgba(255,255,255,.85);padding:3px 10px;border-radius:6px;border:1px solid #e4e8ec"></div>
                <div style="position:absolute;top:6px;right:76px;z-index:20;display:flex;gap:6px">
                  <button class="btn" id="btnLog" style="padding:2px 10px;font-size:11px">Log</button>
                  <button class="btn" id="btnFull" style="padding:2px 10px;font-size:11px">\u26f6 Toàn màn hình</button>
                </div>
                <div id="chartMain"></div><div id="chartVol"></div>
              </div>
            </div>
            <div id="chartProWrap"></div>
          </div>
          <button type="button" id="dPanTog" title="Ẩn / hiện bảng thông tin bên phải (chart rộng ra)" aria-label="Ẩn hoặc hiện bảng thông tin"></button>
          <div style="width:360px;flex:none;border:1px solid var(--border);border-radius:12px;padding:14px 16px;background:#fff" id="dPanel">
            <div id="dHead" style="margin-bottom:10px"></div>
            <div id="dTabs" style="display:flex;border-bottom:1px solid var(--border);margin-bottom:10px">
              <button class="dtab active" data-t="ov">Tổng quan</button>
              <button class="dtab" data-t="sig">Tín hiệu</button>
              <button class="dtab" data-t="rec">CTCK KN</button>
              <button class="dtab" data-t="news">Tin tức</button>
            </div>
            <div id="tab-ov"><div id="dSide"></div></div>
            <div id="tab-sig" style="display:none"></div>
            <div id="tab-rec" style="display:none"></div>
            <div id="tab-news" style="display:none"></div>
          </div>
        </div>
        <div id="finFull" style="margin-top:14px;border:1px solid var(--border);border-radius:12px;padding:14px 16px;background:#fff">
          <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px">
            <b style="font-size:15px">Tài chính — 12 quý gần nhất</b>
            <div class="mini" id="dFundCur" style="font-size:12.5px"></div>
          </div>          <style>
#finCharts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-bottom:8px}
@media (max-width:900px){#finCharts{grid-template-columns:1fr}}
#finCharts .fcard{border:1px solid var(--border);border-radius:12px;padding:12px 14px 14px;background:var(--panel);min-width:0}
#finCharts .fhead{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:6px}
#finCharts .ftit{font-size:13px;font-weight:700;color:var(--text);line-height:1.3}
#finCharts .fhero{font-size:16px;font-weight:800;color:var(--text);white-space:nowrap;letter-spacing:-.2px}
#finCharts .fhero .fq{font-size:10.5px;font-weight:600;color:var(--muted);margin-right:6px;letter-spacing:0}
#finCharts .fhero .fd{display:inline-block;font-size:11px;font-weight:700;margin-left:6px;padding:2px 7px;border-radius:999px;letter-spacing:0;vertical-align:1px}
#finCharts .fd.up{color:var(--green);background:var(--green-soft)}
#finCharts .fd.dn{color:var(--red);background:var(--red-soft)}
#finCharts .fd.fl{color:var(--muted);background:var(--panel2)}
#finCharts .fbox{height:215px;position:relative}
#finCharts .fins{font-size:12.5px;line-height:1.6;color:var(--muted);margin-top:10px;padding:9px 12px;background:var(--panel2);border-radius:8px;border-left:3px solid var(--green)}
#finCharts .fins b{color:var(--text);font-weight:700}
          </style>
          <div id="finCharts">
            <div class="fcard"><div class="fhead"><div class="ftit">Tăng trưởng YoY — Doanh thu &amp; Lợi nhuận</div><div class="fhero" id="fhYoy"></div></div><div class="fbox"><canvas id="fcYoy"></canvas></div><div class="fins" id="fiYoy"></div></div>
            <div class="fcard"><div class="fhead"><div class="ftit">Quy mô — Doanh thu &amp; LNST (tỷ đồng)</div><div class="fhero" id="fhScale"></div></div><div class="fbox"><canvas id="fcScale"></canvas></div><div class="fins" id="fiScale"></div></div>
            <div class="fcard"><div class="fhead"><div class="ftit">ROE theo quý (%)</div><div class="fhero" id="fhRoe"></div></div><div class="fbox"><canvas id="fcRoe"></canvas></div><div class="fins" id="fiRoe"></div></div>
            <div class="fcard"><div class="fhead"><div class="ftit">Định giá — P/E &amp; P/B (lần)</div><div class="fhero" id="fhVal"></div></div><div class="fbox"><canvas id="fcVal"></canvas></div><div class="fins" id="fiVal"></div></div>
          </div>
          <div class="mini" style="margin:0 0 12px;font-style:italic">Số ghi trên chart là đỉnh, đáy và quý mới nhất; đường ngang mảnh là mức trung bình của chính mã. Nhận định được tính tự động từ quý mới nhất so với chuỗi 12 quý của chính mã — không so với ngành.</div>

          <div style="overflow-x:auto"><table id="tbFund" style="width:100%"></table></div>
          <div class="mini" style="margin-top:8px;font-style:italic">Ô "--" là quý nguồn chưa công bố.</div>
        </div>
      </div>
    </div>
  `;
    /* innerHTML vua xoa dai watchlist chen luc nap trang -> dung lai NGAY (truoc day doi nhip 5 giay moi hien,
       chart phai co lai sau khi dai chen vao) va dua khoi tai chinh / chip tin hieu ve dung cho truoc khi ve chart. */
    try { buildWatchStrip(); } catch(e){}
    try { if (window.__knFbxMove) window.__knFbxMove(); } catch(e){}
      // eslint-disable-next-line
  const dq = $('#dQ');
    dq.addEventListener('input', () => {
      const q = dq.value.toUpperCase(); const box = $('#sugg');
      if (!q) { box.style.display='none'; return; }
      const hits = XALL().filter(r=>r.t.startsWith(q) || (r.n||'').toUpperCase().includes(q)).slice(0,12);
      box.innerHTML = hits.map(r=>`<div onclick="openDetail('${r.t}')"><b>${r.t}</b> <span class="mini">${r.n||''} · ${BRD(r.b)}</span></div>`).join('');
      box.style.display = hits.length?'block':'none';
    });
    dq.addEventListener('keydown', e => { if (e.key==='Enter') { const q = dq.value.toUpperCase().trim(); if (XROW(q)) openDetail(q); } });
    document.addEventListener('click', e => { if (!e.target.closest('.search-wrap')) $('#sugg').style.display='none'; });
    $('#dRanges').addEventListener('click', e => { const b = e.target.closest('button.rng'); if (!b) return; $$('#dRanges .btn.rng').forEach(x=>x.classList.remove('active')); b.classList.add('active'); drawPrice(+b.dataset.y); });
    $('#dTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
      $$('#dTabs button').forEach(x=>x.classList.toggle('active', x===b));
      ['ov','sig','rec','news'].forEach(k => { const d = document.getElementById('tab-'+k); if (d) d.style.display = (b.dataset.t===k?'':'none'); });
      window.__mthOpen = false;
      if (b.dataset.t==='sig') renderSigTab();
      if (b.dataset.t==='rec') loadRecs();
      if (b.dataset.t==='news') loadTinTuc();
    });
    $('#btnLog').onclick = function(){ useLog = !useLog; this.classList.toggle('active', useLog); const b = $('#dRanges .btn.rng.active'); drawPrice(b?+b.dataset.y:14); };
    $('#btnFull').onclick = () => { const el = $('#chartSigWrap'); if (document.fullscreenElement) document.exitFullscreen(); else { el.style.background='#fff'; el.requestFullscreen(); } };
  }
  if (typeof t === 'string') loadDetail(t);
  else if (!curT) loadDetail('FPT');
};
function renderND(t){
  // Nhan dinh ngan han 10-20 phien: doc tu nhan_dinh.js (tinh san moi phien), chi hien thi
  const D = window.NHAN_DINH || null; const ov = document.getElementById('tab-ov'); if (!ov) return;
  let el = document.getElementById('dND');
  if (!el) {
    el = document.createElement('div'); el.id = 'dND';
    const side = document.getElementById('dSide'); ov.insertBefore(el, side || null);
    if (!document.getElementById('ndCss')) { const st = document.createElement('style'); st.id = 'ndCss'; st.textContent =
      '#dND{border:1px solid var(--border);border-radius:12px;padding:12px 14px;margin:0 0 14px;background:#fafbfc}'
      + '#dND .ndh{display:flex;justify-content:space-between;align-items:center;font-size:11px;letter-spacing:.04em;color:#6b7280;text-transform:uppercase;font-weight:600}'
      + '#dND .ndl{display:inline-block;margin-top:8px;font-weight:700;font-size:13px;padding:4px 10px;border-radius:999px}'
      + '#dND .ndc{color:#6b7280;font-size:12px;margin:8px 0 6px}#dND .ndc b{color:#374151;font-weight:600}'
      + '#dND .nds{font-size:13px;line-height:1.45;margin:0 0 8px}'
      + '#dND .nda{font-size:13px;font-weight:700;padding-top:8px;border-top:1px dashed var(--border)}'
      + '#dND.red .ndl{background:#fdecec;color:#c0392b}#dND.red .nda{color:#c0392b}'
      + '#dND.amber .ndl{background:#fff4e0;color:#b45309}#dND.amber .nda{color:#b45309}'
      + '#dND.grey .ndl{background:#eef0f3;color:#4b5563}#dND.grey .nda{color:#4b5563}'
      + '#dND.blue .ndl{background:#e8f0fd;color:#2f6fdc}#dND.blue .nda{color:#2f6fdc}'
      + '#dND.green .ndl{background:#ecf8f0;color:#1a9e55}#dND.green .nda{color:#1a9e55}';
      document.head.appendChild(st); }
  }
  const r = D && D.t ? D.t[t] : null;
  /* 24/09/2026: PET co B* 22/09, dang nam giu T+2 +8.4%, ma khung nay van in "MẤT MA20 → Đứng ngoài" cua ban 11/09.
     - Dang co vi the mo (knDangGiu) -> khung "ĐANG NẮM GIỮ" o tren moi la luat dang chay, an nhan dinh de khong noi nguoc.
     - Ban nhan dinh qua 5 phien giao dich chua tinh lai -> cung an (nhan_dinh.js hien la file tinh tay, chua co may chay moi phien). */
  let cu = false;
  try {
    if (D && D.d) {
      const a = new Date(D.d + 'T15:00:00+07:00'), b = new Date(); let n = 0; const d = new Date(a);
      while (true) { d.setDate(d.getDate() + 1); if (d > b) break; const w = d.getDay(); if (w >= 1 && w <= 5) n++; }
      cu = n > 5;
    }
  } catch(e){}
  if (!r || cu || knDangGiu(t)) { el.innerHTML = ''; el.style.display = 'none'; return; }
  el.style.display = '';
  const dd = D.d ? D.d.slice(8,10) + '/' + D.d.slice(5,7) : '';
  const ctx = String(r.c||'').split('·').map((x,k) => k === 0 ? '<b>' + x.trim() + '</b>' : x.trim()).join(' · ');
  el.className = 'nd ' + (r.t || 'grey');
  el.innerHTML = '<div class="ndh"><span>Nhận định ngắn hạn · 10–20 phiên</span><span>' + dd + '</span></div>'
    + '<span class="ndl">' + r.l + '</span><div class="ndc">' + ctx + '</div><div class="nds">' + r.s + '</div><div class="nda">→ ' + r.a + '</div>';
}
/* ===== Doi ma cho muot =====
   Truoc: moi lan bam sang ma khac deu goi lai ca 3 API (gia 14 nam, BCTC, chi so)
   -> lan nao cung cho, bam qua bam lai cung cho. Gio giu lai trong bo nho:
   - BCTC va chi so: doi theo quy, giu nguyen ca phien, khong bao gio goi lai.
   - Gia: giu 2 phut. Qua han thi VAN ve ngay bang ban cu roi tai lai ngam,
     de lan sau da co san (khong ve lai de tranh nhay hinh).
   Giu toi da 10 ma gan nhat cho khoi ton bo nho may dien thoai. */
const KN_DT_TTL = 120000, KN_DT_MAX = 10;
const knDtKho = new Map();
function knDtLay(t){
  const v = knDtKho.get(t);
  if (v) { knDtKho.delete(t); knDtKho.set(t, v); }   // dung gan day nhat -> de cuoi hang
  return v;
}
function knDtGhi(t, v){
  knDtKho.set(t, v);
  while (knDtKho.size > KN_DT_MAX) knDtKho.delete(knDtKho.keys().next().value);
}
function knDtConTuoi(t){
  const v = knDtLay(t);
  return !!(v && Date.now() - v.ohTs < KN_DT_TTL);
}
/* Giu toi da 30 ma BCTC tren may; day bo nho thi xoa het kho nay (khong dung den du lieu khac). */
function knCbLuu(t, khoa, qs, rts){
  try {
    let ds = []; try { ds = JSON.parse(localStorage.getItem('kn_cb__ds') || '[]'); } catch(e){}
    ds = ds.filter(x => x !== t); ds.push(t);
    while (ds.length > 30) { try { localStorage.removeItem('kn_cb_' + ds.shift()); } catch(e){} }
    try { localStorage.setItem('kn_cb_' + t, JSON.stringify({ k: khoa, v: { qs, rts } })); }
    catch(e){ ds.forEach(x => { try { localStorage.removeItem('kn_cb_' + x); } catch(e2){} }); ds = []; }
    localStorage.setItem('kn_cb__ds', JSON.stringify(ds));
  } catch(e){}
}
const knDtCho = new Map();   // ma -> lan tai dang chay do, de khong tai hai lan
async function knDtTai(t, isX){
  const cu = knDtLay(t);
  if (cu && Date.now() - cu.ohTs < KN_DT_TTL) return cu;
  /* Dang tai roi thi dung chung, dung goi them. Nho cho nay ma viec nap truoc
     luc cham tay moi co tac dung: nha tay ra la dung luon lan tai da chay. */
  const dangCho = knDtCho.get(t);
  if (dangCho) return dangCho;
  /* BCTC + chi so chi doi sau phien -> luu tren may theo phien (14/10/2026): mo lai trang chi con cho gia.
     Chi luu khi co du lieu (khong bao gio luu ket qua rong). */
  const khoaCb = knKhoaPhien(KN_MOC_SEC), luuCb = (cu && cu.qs && cu.rts) ? null : knDocCache('kn_cb_' + t, khoaCb);
  const viec = (async function(){
    const [oh, qs, rts] = await Promise.all([
      api.ohlc(t, 5100),
      isX ? Promise.resolve([]) : (cu && cu.qs  ? Promise.resolve(cu.qs)  : luuCb ? Promise.resolve(luuCb.qs)  : api.kqkd(t).catch(()=>[])),
      isX ? Promise.resolve([]) : (cu && cu.rts ? Promise.resolve(cu.rts) : luuCb ? Promise.resolve(luuCb.rts) : api.ratios(t).catch(()=>[]))
    ]);
    if (!isX && !luuCb && qs && qs.length && rts && rts.length) knCbLuu(t, khoaCb, qs, rts);
    const v = { oh, qs, rts, ohTs: Date.now() };
    knDtGhi(t, v);
    return v;
  })();
  knDtCho.set(t, viec);
  return viec.finally(function(){ knDtCho.delete(t); });
}
/* Nap truoc, khong cho ket qua. Dung khi nguoi dung vua cham vao chip. */
function knDtNap(t){
  try { if (!t || knDtConTuoi(t)) return; knDtTai(t, !byT[t]).catch(function(){}); } catch(e){}
}
/* Nap truoc hai ma ke ben trong dai watchlist -> bam tiep la co san. */
function knDtNapKeBen(t){
  try {
    const ds = [].slice.call(document.querySelectorAll('#watchStrip .wchip')).map(function(x){ return x.dataset.t; });
    const i = ds.indexOf(t); if (i < 0) return;
    [ds[i+1], ds[i-1]].forEach(knDtNap);
  } catch(e){}
}
/* ===== MOT DONG "thanh khoan hom nay co dot bien khong" (10/12/2026, anh Khoa: "khong them chart, toi gian, mot dong") =====
   Nguon: dchart VNDirect nen 15 phut cua ma (mot lan goi ~20KB, lui duoc > 40 ngay; 16 nen/phien, nen 14:45 = ATC).
   So KL LUY KE hom nay toi gio hien tai voi TB 20 phien truoc TOI CUNG GIO (nen dang chay cua cac phien cu tinh theo ty le phut da troi).
   Ty le do cung la "uoc ca phien / TB20 ca phien". Con so "KL (53%)" cu so voi TB ca ngay nen buoi sang luc nao cung thap.
   Muc (em chon, anh Khoa chua duyet so): >= 150% Dot bien · 110–150% Cao hon thuong · 70–110% Binh thuong · < 70% Thap.
   Khong luu ket qua hong; lam moi 60 giay trong phien khi dang xem tab. */
const KN_TK = { ma: null, ts: 0, j: null, cho: null };
function knTkTinh(j, bayGio){        // bayGio = { ngay:'YYYY-MM-DD', phut: so phut trong ngay (gio VN), trongPhien: bool }
  const D = {}; (j.t || []).forEach((t, i) => { const d = new Date((Number(t) + 7 * 3600) * 1000), ng = d.toISOString().slice(0, 10); (D[ng] = D[ng] || []).push([d.getUTCHours() * 60 + d.getUTCMinutes(), j.v[i] || 0]); });
  const ns = Object.keys(D).sort(); if (ns.length < 6) return null;
  const hn = ns[ns.length - 1], cu = ns.slice(0, -1).slice(-20);
  const dangChay = bayGio.trongPhien && hn === bayGio.ngay, phut = dangChay ? bayGio.phut : 9999;
  const tong = n => D[n].reduce((a, x) => a + x[1], 0);
  // luy ke toi `phut` cua mot phien cu: nen 14:45 (ATC) tinh du khi da toi gio; nen thuong tinh theo ty le phut da troi
  const luy = n => D[n].reduce((a, x) => { if (x[0] >= 14 * 60 + 45) return a + (phut >= x[0] ? x[1] : 0); const k = Math.max(0, Math.min(1, (phut - x[0]) / 15)); return a + x[1] * k; }, 0);
  const nay = tong(hn), tbCung = cu.reduce((a, n) => a + luy(n), 0) / cu.length, tbCa = cu.reduce((a, n) => a + tong(n), 0) / cu.length;
  if (!(tbCung > 0) || !(tbCa > 0)) return null;
  const tyLe = nay / tbCung;
  return { ngay: hn, dangChay, phut, nay, tyLe, uoc: tyLe * tbCa, tbCa, soPhien: cu.length, som: dangChay && phut < 9 * 60 + 30 };
}
function knTkVe(t){
  const el = document.getElementById('dTk'); if (!el) return;
  if (!document.getElementById('knTkCss')) { const st = document.createElement('style'); st.id = 'knTkCss';
    st.textContent = '#dTk{margin-left:auto;font-size:12.5px;color:#4B5563;white-space:nowrap;display:flex;align-items:center;gap:7px;min-width:0}#dTk:empty{display:none}'
      + '#dTk b{color:#111827;font-variant-numeric:tabular-nums}#dTk .tkN{font-weight:800;border-radius:999px;padding:2px 10px;font-size:12px}'
      + '#dTk .tk3{color:#0D6E31;background:#DDF3E5;border:1px solid #9FD9B4}#dTk .tk2{color:#127A3B;background:#F1FAF4;border:1px solid #CDE9D8}#dTk .tk1{color:#4B5563;background:#F3F4F6;border:1px solid #E5E7EB}#dTk .tk0{color:#6B7280;background:#fff;border:1px solid #E5E7EB}'
      + '.kn-app #dTk{display:none}@media(max-width:1000px){#dTk{margin-left:0;white-space:normal;flex-wrap:wrap;gap:4px 7px}}';
    document.head.appendChild(st); }
  if (t !== curT) return;
  const j = KN_TK.ma === t ? KN_TK.j : null; if (!j) { el.innerHTML = ''; return; }
  const g = knGioVN(), k = knTkTinh(j, { ngay: g.ngay, phut: Math.floor(g.h * 60 + 1e-6), trongPhien: liveWatch.inSession() || (g.w >= 1 && g.w <= 5 && g.h >= 11.5 && g.h < 13) });
  if (!k) { el.innerHTML = ''; return; }
  const tr = v => (v / 1e6 >= 10 ? (v / 1e6).toFixed(1) : (v / 1e6).toFixed(2)).replace('.', ',') + ' tr', pc = Math.round(k.tyLe * 100);
  const muc = k.tyLe >= 1.5 ? 3 : k.tyLe >= 1.1 ? 2 : k.tyLe >= 0.7 ? 1 : 0, ten = ['Thấp', 'Bình thường', 'Cao hơn thường', 'Đột biến'][muc];
  const gio = String(Math.floor(k.phut / 60)).padStart(2, '0') + ':' + String(k.phut % 60).padStart(2, '0'), ng = k.ngay.slice(8, 10) + '/' + k.ngay.slice(5, 7);
  const tip = 'Khối lượng lũy kế so với trung bình ' + k.soPhien + ' phiên trước tính tới cùng giờ. Từ 150% là đột biến.';
  if (k.som) { el.innerHTML = '<span title="' + tip + '">Thanh khoản: đầu phiên, chưa đủ để so</span>'; return; }
  el.innerHTML = k.dangChay
    ? '<span title="' + tip + '">Thanh khoản đến ' + gio + ': <b>' + pc + '%</b> so với cùng giờ · ước cả phiên <b>' + tr(k.uoc) + '</b> (TB ' + tr(k.tbCa) + ')</span><span class="tkN tk' + muc + '">' + ten + '</span>'
    : '<span title="' + tip + '">Thanh khoản phiên ' + ng + ': <b>' + tr(k.nay) + '</b> = <b>' + pc + '%</b> TB ' + k.soPhien + ' phiên</span><span class="tkN tk' + muc + '">' + ten + '</span>';
}
async function knTkNap(t){
  try {
    if (!t || (window.HH && window.HH.meta && window.HH.meta[t])) { const e = document.getElementById('dTk'); if (e) e.innerHTML = ''; return; }
    const han = liveWatch.inSession() ? 55000 : 600000;
    if (KN_TK.ma === t && KN_TK.j && Date.now() - KN_TK.ts < han) { knTkVe(t); return; }
    if (KN_TK.ma !== t) { const e = document.getElementById('dTk'); if (e) e.innerHTML = ''; }
    const to = Math.floor(Date.now() / 1000) + 3600, r = await jget('https://dchart-api.vndirect.com.vn/dchart/history?symbol=' + t + '&resolution=15&from=' + (to - 86400 * 45) + '&to=' + to);
    if (!r || !r.t || r.t.length < 60) return;            // tai hong / thieu -> khong luu, khong ve
    KN_TK.ma = t; KN_TK.j = r; KN_TK.ts = Date.now();
    knTkVe(t);
  } catch(e){}
}
setInterval(function(){ try { const v = document.getElementById('view-detail'); if (!curT || !v || v.style.display === 'none' || document.visibilityState !== 'visible') return;
  if (liveWatch.inSession()) knTkNap(curT); else knTkVe(curT); } catch(e){} }, 60000);
/* Logo doanh nghiep canh ten ma o dong tieu de (07/12/2026, anh Khoa). Anh dat SAU chu trong DOM roi day len truoc bang `order:-1`
   — __finSym() doc ma tu nut con DAU TIEN cua #dTitle, chen anh len dau la hong. Khong co logo thi tu an. */
function knLogoTit(t){
  if (!document.getElementById('knLogoCss')) { const st = document.createElement('style'); st.id = 'knLogoCss';
    st.textContent = '#dTitle{display:flex;align-items:center;gap:6px;min-width:0}#dTitle .mini{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}'
      + '#dTitle .knLg{order:-1;flex:none;width:26px;height:26px;border-radius:50%;object-fit:contain;background:#fff;border:1px solid var(--border);margin-right:2px}';
    document.head.appendChild(st); }
  return '<img class="knLg" alt="" loading="eager" src="https://cdn.simplize.vn/simplizevn/logo/' + encodeURIComponent(t) + '.jpeg" onerror="this.remove()">';
}
async function loadDetail(t){
  curT = t;
  try { knVeWl(); } catch(e){}
  try { knTkNap(t); } catch(e){}
  try { const tg = document.getElementById('dPanTog'), fx = document.getElementById('dFlex');
    if (tg && fx && !tg.__kn) { tg.__kn = 1; let an = false; try { an = localStorage.getItem('kn_pan') === '0'; } catch(e){}
      fx.classList.toggle('anPan', an);
      tg.onclick = function(){ const a = !fx.classList.contains('anPan'); fx.classList.toggle('anPan', a); try { localStorage.setItem('kn_pan', a ? '0' : '1'); } catch(e){} }; } } catch(e){}
  const veNgay = knDtConTuoi(t);      // co san du lieu con tuoi -> doi ma gan nhu tuc thi
  /* Nen cua ma cu khong con dung cho ma moi -> cat ngay, khong de nhip gia ve len no.
     Chart cu lam mo trong luc cho, tai xong thi sang lai. */
  curOhlc = null; curOhlcFor = null;
  try {
    const _w = veNgay ? null : document.getElementById('chartProWrap');
    if (_w) {
      clearTimeout(window.__knMoCho);   // chi lam mo khi tai lau (> 250ms); tai nhanh thi doi thang, khong nhap nhay
      window.__knMoCho = setTimeout(function(){ if (!curOhlc) { _w.style.transition = 'opacity .15s'; _w.style.opacity = '.45'; } }, 250);
      /* Chốt chặn: mạng hỏng / tab bị treo giữa chừng cũng không để chart mờ mãi */
      clearTimeout(window.__knMoTimer);
      window.__knMoTimer = setTimeout(function(){ try { _w.style.opacity = ''; } catch(e){} }, 8000);
    }
  } catch(e){}
  try { renderND(t); } catch(e){}
  try { window.__mthSwitch = 1;
    if (window.__mthFor && window.__mthFor !== t) { window.__mthFor = null; window.__vpsQ = null; window.__vpsTape = []; window.__vpsProf = {}; }
    const _mb = document.getElementById('tab-mth'), _rb = document.getElementById('tab-rec'), _sb = document.getElementById('tab-sig');
    if (_mb && _mb.style.display !== 'none') { _mb.innerHTML = '<div class="mini">Đang tải khớp lệnh…</div>'; setTimeout(function(){ try { loadMatch(); } catch(e){} }, 60); }
    if (_rb && _rb.style.display !== 'none' && window._recFor !== t) { setTimeout(function(){ try { loadRecs(); } catch(e){} }, 60); }
    if (_sb && _sb.style.display !== 'none') { setTimeout(function(){ try { renderSigTab(); } catch(e){} }, 400); }
  } catch(e){} const r = XROW(t) || {t}; const isX = !byT[t];
  $('#sugg').style.display='none'; $('#dQ').value='';
  const _hhm = (window.HH && window.HH.meta) ? window.HH.meta[t] : null;
  const _sp = veNgay ? '' : ' <span class="spin"></span>';
  $('#dTitle').innerHTML = _hhm
    ? `${_hhm.n} <span class="mini">— ${_hhm.u}</span>${_sp}`
    : `${t} <span class="mini">— ${r.n||''} (${BRD(r.b)})</span>${_sp}${knLogoTit(t)}`;
  $('#dBody').style.display='';
  try {
    const _kho = await knDtTai(t, isX);
    const oh = _kho.oh, qs = _kho.qs, rts = _kho.rts;
    if (curT !== t) return;                     // nguoi dung da bam sang ma khac trong luc cho
    curOhlc = oh; curOhlcFor = t;
    /* Ban cu qua han: ve bang ban cu cho muot, dong thoi tai lai ngam cho lan sau. */
    if (Date.now() - _kho.ohTs >= KN_DT_TTL) { _kho.ohTs = 0; knDtTai(t, isX).catch(function(){}); }
    setTimeout(function(){ knDtNapKeBen(t); }, 1200);
    try { clearTimeout(window.__knMoTimer); clearTimeout(window.__knMoCho); const _w = document.getElementById('chartProWrap'); if (_w) _w.style.opacity = ''; } catch(e){}
    // du lieu quy as-of (theo ngay cong bo) — dung cho ca bang KPI va engine tin hieu
    const qsAv = [];
    qs.forEach(q => {
      if (!q.publicDate) return;
      const pv = qs.find(x=>x.yearReport===q.yearReport-1 && x.lengthReport===q.lengthReport);
      let revY = null, npY = null;
      if (pv) {
        const r1 = pickTop(q), r0 = pickTop(pv), n1 = pick(q,NPAT), n0 = pick(pv,NPAT);
        if (r1!=null && r0) revY = (r1/Math.abs(r0)-1)*100;
        if (n1!=null && n0) npY = (n1/Math.abs(n0)-1)*100;
      }
      qsAv.push({pub: Date.parse(q.publicDate.slice(0,10))/1000, revY, npY});
    });
    qsAv.sort((a,b)=>a.pub-b.pub);
    const tpn = computeTPN(oh, r.b || 'HO', qsAv); starTPN(tpn.markers, oh);
    curMarkers = tpn.markers;
    renderTPN(tpn.state);
    if (proLoadedFor && proLoadedFor !== t) { proLoadedFor = null; if (document.getElementById('chartProWrap').style.display !== 'none') loadProChart(); }
    $('#dTitle').innerHTML = _hhm
      ? `${_hhm.n} <span class="mini">— ${_hhm.u}</span>`
      : `${t} <span class="mini">— ${r.n||''} (${BRD(r.b)})</span>${knLogoTit(t)}`;
    // KPI
    const rtsAv = rts.map(x => ({
      av: x._av != null ? x._av : Date.UTC(x.yearReport, x.quarter*3, 1)/1000 + 45*86400,  // sau khi het quy ~45 ngay (BCTC ra); dong "hien tai" cua VNDirect co av rieng
      pe: x.pe, pb: x.pb, cap: x.marketCap, roe: x.roe
    })).sort((a,b)=>a.av-b.av);
    dtData = {oh, qsAv, rtsAv};
    updateKpis(null);
    drawPrice(14);
    if (document.getElementById('chartProWrap').style.display !== 'none') loadProChart();
    try { drawFund(r, qs, rts); } catch(ex){}
    renderDHead();
    window._recFor = null;
    const _at = document.querySelector('#dTabs button.active');
    if (_at && _at.dataset.t==='rec') loadRecs();
    if (_at && _at.dataset.t==='sig') renderSigTab();
  } catch(e){
    try { clearTimeout(window.__knMoTimer); const _w = document.getElementById('chartProWrap'); if (_w) _w.style.opacity = ''; } catch(_){}
    toast('Lỗi tải dữ liệu '+t+': '+e.message);
  }
}
/* phantich.js (khoi "Phan tich co ban chuyen sau", file rieng ngoai IIFE nay) doc trang thai tab Chi tiet ma qua day. Chi doc. */
window.__knCt = { ma: () => curT, jget, KN_FF, byT, sum: () => SUM, SEC_MAP, kho: () => knDtKho, knKhoaPhien, knDocCache, KN_MOC_SEC, fmt, cls };
// ===== B★: nang cap hien thi diem mua dat chuan nen co hep + thi truong thuan (display-only) =====
let __ixSD=null, __ixSI=null;
(async()=>{ try{ const to2=NOW()+86400; __ixSD=await jget(`https://dchart-api.vndirect.com.vn/dchart/history?symbol=VNINDEX&resolution=D&from=${to2-86400*5100}&to=${to2}`); __ixSI={}; __ixSD.t.forEach((ts,k2)=>__ixSI[ts]=k2); }catch(e){} })();
function __ixMA50S(ts){ if(!__ixSD||!__ixSI) return null; const j2=__ixSI[ts]; if(j2==null||j2<49) return null; let s2=0; for(let k2=j2-49;k2<=j2;k2++) s2+=__ixSD.c[k2]; return {c:__ixSD.c[j2], ma:s2/50}; }
function starTPN(mk, oh){ /* da tinh san tren may phat hanh */ }
// ===== Khoa Nguyen Signal engine v2 =====
/* 24/09/2026: chi hien B*. Giu dau X va A/S cua chinh vi the X; bo B, B! (T), Weak (W) va A/S cua vi the B/B!.
   Engine khong doi (B/B! chua tung chan mot B* nao — research vong 2) nen tap B* va con so hieu suat giu nguyen. */
function knChiSao(m){
  const out = []; let moSao = null;
  (m || []).forEach(x => { const k = x[1];
    if (k === 'X') { moSao = true; out.push(x); }
    else if (k === 'B' || k === 'T') moSao = false;
    else if (k === 'A') { if (moSao) out.push(x); }
    else if (k === 'S') { if (moSao) out.push(x); moSao = null; } });
  return out;
}
function knStSao(S){
  const st = S && S.st; if (!st || !st.c) return null;
  const c0 = String(st.c[0]).toUpperCase();
  if (c0.indexOf('YẾU') >= 0 || c0.indexOf('WEAK') >= 0) return null;
  if (c0.indexOf('TÍN HIỆU MUA') >= 0 || c0.indexOf('ĐANG NẮM GIỮ') >= 0) {   // vi the dang mo phai la B*
    let k = null; const m = S.m || []; for (let i = m.length - 1; i >= 0; i--) { const q = m[i][1]; if (q === 'X' || q === 'B' || q === 'T') { k = q; break; } }
    return k === 'X' ? st : null; }
  if (c0.indexOf('CHỜ ĐIỂM MUA') >= 0) { const r = byT[curT] || {}; if (!(r.watch && r.wstar === 1)) return null;
    if (!r.wbuy) return st; const them = ' Nếu nổ: Buy ' + r.wbuy + '% tài khoản.';
    return Object.assign({}, st, { c: [st.c[0] + ' · BUY ' + r.wbuy + '%', st.c[1], st.c[2]], dL: (st.dL || '') + them, dA: (st.dA || '') + them }); }
  return st;
}
function computeTPN(oh, boardCode, qsAv){
  // Tin hieu tinh san tren may phat hanh, cong bo qua signals_data.js — trinh duyet chi hien thi
  const S = (window.SIGS && window.SIGS.t && window.SIGS.t[curT]) || null;
  const markers = [];
  if (S && S.m && !BO_CUNG.has(curT)) knChiSao(S.m).forEach(x => {   // ma cam: khong ve B*
    const ts = x[0], k = x[1], tx = x[2];
    if (k === 'S') markers.push({time: ts, position:'aboveBar', color:'#e5484d', shape:'arrowDown', text: tx || ''});
    else { const MP = {B:['#18a34b','BUY'], X:['#18a34b','BUY\u2605'], T:['#b45309','THIN'], A:['#67c98b','ADD'], W:['#b45309','WEAK']};
      const mm = MP[k] || MP.B;
      markers.push({time: ts, position:'belowBar', color: mm[0], shape:'arrowUp', text: mm[1], buy: (k === 'X' && tx > 0) ? +tx : null}); }
  });
  let _st = BO_CUNG.has(curT) ? null : knStSao(S);
  // Ma nam trong vung theo doi nhung bep chua kem trang thai -> dung ngay nguong da cong bo
  if (!_st) { try {
    const _r = byT[curT] || {};
    const _g = (window.SIGS && window.SIGS.trig && window.SIGS.trig[curT]) || null;
    if (_r.watch && _r.wstar === 1 && _r.wgrade !== 'weak' && _g && +_g[0] > 0 && +_g[1] > 0) {
      const _px = (+_g[0]).toFixed(2), _kl = (+_g[1]/1e6).toFixed(1);
      const _yeu = (_r.wgrade === 'weak');
      const _mong = _r.wmong ? ' · thanh khoản mỏng (TB20 ' + ((_r.val20||0)/1000).toFixed(1) + ' tỷ, tín hiệu cần ≥ 15 tỷ tính cả phiên nổ)' : '';
      const _duoi = (_yeu ? ' triệu cp — cơ bản quý không đạt, chỉ quan sát' : ' triệu cp') + _mong + '.';
      let _ts = null;
      try { const _tt = window.SIGS.t || {}; for (const _k2 in _tt) { if (_tt[_k2] && _tt[_k2].st && _tt[_k2].st.ts) { _ts = _tt[_k2].st.ts; break; } } } catch(e){}
      _st = { c: _yeu ? ['CHỜ ĐIỂM MUA — HẠNG YẾU', '#f3f5f7', '#6b7280'] : ['CHỜ ĐIỂM MUA', '#fef9e7', '#b45309'],
        dL: 'Đóng cửa hôm nay ≥ ' + _px + ' · KL ≥ ' + _kl + _duoi,
        dA: 'Đóng cửa phiên tới ≥ ' + _px + ' · KL ≥ ' + _kl + _duoi, ts: _ts };
    }
  } catch(e){} }
  if (_st && window.__knDC[curT]) _st = Object.assign({}, _st, { dL: knQuyDoi(_st.dL, curT), dA: knQuyDoi(_st.dA, curT) });
  return {markers, state: _st};
}
let curMarkers = [];
/* "TÍN HIỆU MUA HÔM NAY" la chu engine viet luc phat hanh; sang phien sau file chua doi thi van in "hom nay" (PET 23/09).
   Trinh duyet tu doi thanh "ĐANG NẮM GIỮ — T+n" theo dung luat engine (T+3 dong cua <= gia von la ban; sau T+3 dung cat lo 7%). */
/* So phien (thu 2-6) sau ngay du lieu `ts` den hom nay theo gio VN; hom nay chi tinh tu 9:00. (Chua tru ngay le.) */
setInterval(function(){ try { if (curT && window.__tpnSt && document.visibilityState === 'visible' && !window.__dHov) renderTPN(window.__tpnSt); } catch(e){} }, 15000);
function knDemPhien(ts){
  const g = knGioVN(); let n = 0; const d = new Date(ts*1000 + 7*3600e3);
  for (let k = 0; k < 40; k++) { d.setUTCDate(d.getUTCDate() + 1); const x = d.toISOString().slice(0,10);
    if (x > g.ngay || (x === g.ngay && g.h < 9)) break; const w = d.getUTCDay(); if (w >= 1 && w <= 5) n++; }
  return n;
}
/* Khung trang thai lay tu may phat hanh (chot sau phien). Trong ngay hom sau no dung yen ("T+2, +8.4%" ca ngay 25/09).
   Trinh duyet tu dem lai T+n va tinh lai lai/lo theo GIA SONG, theo dung luat engine:
   T+3 dong cua <= gia von la ban; tu T+4 cat lo 7%. Muc MA10/MA20 may phat hanh tinh lai sau phien. */
function knTpnCapNhat(s){
  try {
    if (!s || !s.c || !s.ts) return s;
    const c0 = String(s.c[0]);
    const laMua = c0.indexOf('TÍN HIỆU MUA HÔM NAY') >= 0, mGiu = c0.match(/ĐANG NẮM GIỮ — T\+(\d+)/);
    if (!laMua && !mGiu) return s;
    const them = knDemPhien(s.ts), n = (laMua ? 0 : +mGiu[1]) + them;
    if (laMua && them <= 0) return s;
    // gia von = so dau tien trong dL ("Vào lệnh ngay trong phiên tại 41.50..." / "Giá vốn 41.50. ...")
    const fill = +(((String(s.dL || s.dA || '').match(/(\d+(?:[.,]\d+)?)/) || [])[1] || '').replace(',', '.'));
    const r = byT[curT] || {}; const px = (r.p != null && isFinite(r.p) && r.p > 0) ? r.p : null;
    const pnl = (fill && px) ? (px / fill - 1) * 100 : null;
    const chip = ['ĐANG NẮM GIỮ — T+' + n + (pnl != null ? ', ' + (pnl > 0 ? '+' : '') + pnl.toFixed(1) + '%' : ''),
                  pnl != null && pnl < 0 ? '#fdecec' : '#e7f6ec', pnl != null && pnl < 0 ? '#e5484d' : '#128a3e'];
    if (!laMua && them <= 0) return { c: chip, dL: s.dL, dA: s.dA, ts: s.ts };   // cung ngay du lieu: giu loi dan cua may, chi cap nhat %
    // Tu T+4: giu loi dan cua may (moc MA10/MA20 + cat lo, engine 01/10/2026) — truoc day ghi de bang moc -7% nen PET lai 28% van hien 'BAN duoi 38.59'.
    if (!laMua && n > 3 && /MA(10|20)|Giữ, bán khi|Bán nếu hôm nay đóng cửa dưới/.test(String(s.dL || ''))) return { c: chip, dL: s.dL, dA: s.dA, ts: s.ts };
    const f2 = x => x >= 100 ? x.toFixed(1) : x.toFixed(2);
    const tx = fill ? ('Giá vốn ' + f2(fill) + '. ' + (n < 3 ? 'Chờ hàng về — T+3: đóng cửa ≤ ' + f2(fill) + ' là BÁN toàn bộ.'
                                                     : n === 3 ? 'Hôm nay T+3: đóng cửa ≤ ' + f2(fill) + ' là BÁN toàn bộ; trên giá vốn thì giữ, từ T+4 cắt lỗ dưới ' + f2(fill*0.93) + '.'
                                                     : 'Bán nếu đóng cửa dưới ' + f2(fill*0.93) + ' (mốc giữ cập nhật sau phiên).'))
                    : 'Đã vào lệnh phiên trước. Bản cập nhật sau phiên sẽ tính lại mốc giữ/bán.';
    const bm = String(s.dL || s.dA || '').match(/Buy (\d+(?:\.\d+)?)%/);
    const tx2 = bm ? tx + ' Buy ' + bm[1] + '%.' : tx;
    return { c: chip, dL: tx2, dA: tx2, ts: s.ts };
  } catch(e) { return s; }
}
function renderTPN(s){
  const el = document.getElementById('dTpn');
  if (!el) return;
  window.__tpnSt = s;   // giu ban goc de nhip gia song ve lai (knTpnCapNhat tinh T+n, lai/lo theo gia moi)
  let chip, desc;
  s = knTpnCapNhat(s);
  if (s && s.c) {
    chip = s.c; desc = s.dA || '';
    try {
      if (s.dL != null && s.ts) {
        const nv = new Date(), lb = new Date(s.ts*1000);
        const dow = nv.getDay();
        const phienMoi = dow >= 1 && dow <= 5 && lb.toDateString() !== nv.toDateString() && (nv.getHours() + nv.getMinutes()/60) < 15;
        if (phienMoi) desc = s.dL;
      }
    } catch(e){}
  } else { chip = ['CHƯA CÓ TÍN HIỆU', '#f3f5f7', '#6b7280']; desc = ''; }
  el.innerHTML = `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:flex-end">
    <span class="tag" style="background:${chip[1]};color:${chip[2]};font-size:12.5px;padding:5px 12px;white-space:nowrap">${chip[0]}</span>
    <span class="mini" style="max-width:540px">${desc}</span></div>` + knNongDong();
}
function knNongDong(){ let x = null; try { x = knNong(byT[curT]); } catch(e){} if (!x) return '';
  return `<div class="knNongD" style="margin-top:7px;line-height:1.45">
    <span style="display:inline-block;font-size:10.5px;font-weight:800;letter-spacing:.3px;padding:1px 7px;border-radius:5px;background:#FDECEC;color:#B42318;margin-right:5px">CẢNH BÁO</span><span class="mini" style="color:#7A271A"><b>Tăng nóng, lợi nhuận chưa đỡ.</b> Giá +${x.run}% trong 12 tháng, ${x.vi}. Lịch sử: nhóm này có xác suất giảm sâu cao gấp khoảng 10 lần mã thường.</span></div>`; }

function drawPrice(years){
  if (!curOhlc) return;
  dtCharts.forEach(c=>c.remove()); dtCharts = [];
  ['chartMain','chartVol'].forEach(id=>$('#'+id).innerHTML='');
  const oh = curOhlc; const n = oh.t.length;
  const from = years>=14 ? 0 : Math.max(0, n - Math.round(250*years));
  const T = oh.t.slice(from), O = oh.o.slice(from), H = oh.h.slice(from), Lo = oh.l.slice(from), C = oh.c.slice(from), V = oh.v.slice(from);
  const opts = chartOpts();
  opts.rightPriceScale.mode = useLog ? 1 : 0;
  const ch = LightweightCharts.createChart($('#chartMain'), opts); dtCharts.push(ch);
  const cs = ch.addCandlestickSeries(candleOpts());
  cs.setData(T.map((t,i)=>({time:t,open:O[i],high:H[i],low:Lo[i],close:C[i]})));
  if (curMarkers.length) cs.setMarkers(curMarkers.filter(m=>m.time>=T[0]));
  // OHLC legend theo con tro (kieu TradingView)
  const leg = document.getElementById('ohlcLegend');
  const fmtL = (i) => { const chgP = i>0 ? (C[i]/C[i-1]-1)*100 : 0; const cl = C[i]>=O[i] ? '#128a3e' : '#e5484d';
    return `<b>${curT}</b> &nbsp;O <span style="color:${cl}">${O[i]}</span> &nbsp;H <span style="color:${cl}">${H[i]}</span> &nbsp;L <span style="color:${cl}">${Lo[i]}</span> &nbsp;C <span style="color:${cl}">${C[i]}</span> &nbsp;<span style="color:${chgP>=0?'#128a3e':'#e5484d'}">${chgP>=0?'+':''}${chgP.toFixed(2)}%</span> &nbsp;<span class="mini">KL ${(V[i]/1e6).toFixed(2)}tr</span>`; };
  if (leg && T.length) { leg.innerHTML = fmtL(T.length-1);
    ch.subscribeCrosshairMove(p => {
      if (!p || !p.time) { leg.innerHTML = fmtL(T.length-1); updateKpis(null); return; }
      const ix = T.indexOf(p.time);
      if (ix>=0) { leg.innerHTML = fmtL(ix); updateKpis(from + ix); }   // bang so lieu chay theo con tro
    }); }

  const cAll = oh.c;
  const cut = a => a.slice(from);
  addLine(ch, T, cut(smaS(cAll,20)), '#2563eb', 'MA20');
  addLine(ch, T, cut(smaS(cAll,50)), '#d97706', 'MA50');
  if (cAll.length>=200) addLine(ch, T, cut(smaS(cAll,200)), '#8b5cf6', 'MA200');
  if (false) { const bb = bollS(cAll); addLine(ch, T, cut(bb.map(x=>x[0])), 'rgba(107,114,128,.55)', 'BB+'); addLine(ch, T, cut(bb.map(x=>x[1])), 'rgba(107,114,128,.55)', 'BB-'); }
  // Volume — khung rieng tach khoi chart gia
  const chV = LightweightCharts.createChart($('#chartVol'), chartOpts()); dtCharts.push(chV);
  const vs = chV.addHistogramSeries({priceFormat:{type:'volume'}});
  vs.setData(T.map((t,i)=>({time:t,value:V[i],color: C[i]>=O[i] ? 'rgba(24,163,75,.55)':'rgba(229,72,77,.55)'})));
  // đồng bộ trục thời gian
  const sync = (a,b) => a.timeScale().subscribeVisibleLogicalRangeChange(r => r && b.timeScale().setVisibleLogicalRange(r));
  sync(ch,chV); sync(chV,ch);
  const SHOW = Math.min(T.length, 130);
  ch.timeScale().setVisibleLogicalRange({from: T.length - SHOW, to: T.length + 3});
}
function drawFund(r, qs, rts){
  const cur = [];
  if (r.pe!=null) cur.push(`P/E hiện tại: <b>${fmt(r.pe,2)}</b>`);
  if (r.pb!=null) cur.push(`P/B hiện tại: <b>${fmt(r.pb,2)}</b>`);
  if (r.roe!=null) cur.push(`ROE hiện tại (TTM): <b>${fmt(r.roe,1)}%</b>`);
  $('#dFundCur').innerHTML = cur.join(' &nbsp;·&nbsp; ');
  window.__FIN_BANK = !!(qs && qs.some(function(x){ return x && x.isb38; }));
  const last12 = qs.slice(-12);
  const rtByQ = {}; rts.forEach(x=>{ rtByQ[x.yearReport+'Q'+x.quarter] = x; });
  const cols = last12.map(q => {
    const key = q.yearReport+'Q'+q.lengthReport;
    const pv = qs.find(x=>x.yearReport===q.yearReport-1 && x.lengthReport===q.lengthReport);
    const rev = pickTop(q), np = pick(q,NPAT);
    const rev0 = pv?pickTop(pv):null, np0 = pv?pick(pv,NPAT):null;
    const rt = rtByQ[key] || {};
    return { lb: 'Q'+q.lengthReport+'/'+q.yearReport,
      rev: rev!=null?rev/1e9:null, np: np!=null?np/1e9:null,
      ydt: (rev!=null&&rev0)?(rev/Math.abs(rev0)-1)*100:null,
      yln: (np!=null&&np0)?(np/Math.abs(np0)-1)*100:null,
      roe: rt.roe!=null?rt.roe*100:null, pe: rt.pe, pb: rt.pb };
  });
  const cell = (v,d,suf='',color=false) => v==null ? '<td class="mut">--</td>' : `<td class="${color?cls(v):''}">${(color&&v>0?'+':'')+fmt(v,d)+suf}</td>`;
  const trend = cols.map((c,i)=>{ if (i===0 || c.yln==null || cols[i-1].yln==null) return '<td class="mut">--</td>';
    return c.yln>=cols[i-1].yln ? '<td><span class="chip g">Tăng tốc ▲</span></td>' : '<td><span class="chip r">Giảm tốc ▼</span></td>'; });
  $('#tbFund').innerHTML =
    '<tr><th style="text-align:left">Quý</th>'+cols.map(c=>`<th>${c.lb}</th>`).join('')+'</tr>'
    +'<tr><td style="text-align:left"><b>'+__fRN()+' (tỷ)</b></td>'+cols.map(c=>cell(c.rev,1)).join('')+'</tr>'
    +'<tr><td style="text-align:left"><b>LNST (tỷ)</b></td>'+cols.map(c=>cell(c.np,1)).join('')+'</tr>'
    +'<tr><td style="text-align:left">%YoY '+__fRS()+'</td>'+cols.map(c=>cell(c.ydt,1,'%',true)).join('')+'</tr>'
    +'<tr><td style="text-align:left">%YoY LN</td>'+cols.map(c=>cell(c.yln,1,'%',true)).join('')+'</tr>'
    +'<tr><td style="text-align:left">ROE (%)</td>'+cols.map(c=>cell(c.roe,1,'%',true)).join('')+'</tr>'
    +'<tr><td style="text-align:left">Xu hướng LN</td>'+trend.join('')+'</tr>'
    +'<tr><td style="text-align:left">P/E</td>'+cols.map(c=>cell(c.pe,2)).join('')+'</tr>'
    +'<tr><td style="text-align:left">P/B</td>'+cols.map(c=>cell(c.pb,2)).join('')+'</tr>';
  drawFundCharts(cols);
}

function __fnn(a){ return a.filter(function(v){ return v!=null && !isNaN(v); }); }
function __favg(a){ var x=__fnn(a); if(!x.length) return null; return x.reduce(function(s,v){return s+v;},0)/x.length; }
function __fmed(a){ var x=__fnn(a).slice().sort(function(p,q){return p-q;}); if(!x.length) return null; var m=x.length>>1; return x.length%2 ? x[m] : (x[m-1]+x[m])/2; }
function __fmax(a){ var x=__fnn(a); return x.length?Math.max.apply(null,x):null; }
function __fmin(a){ var x=__fnn(a); return x.length?Math.min.apply(null,x):null; }
function __fidx(a,v){ for(var i=0;i<a.length;i++){ if(a[i]===v) return i; } return -1; }
function __fqOf(cols,key,v){ for(var i=0;i<cols.length;i++){ if(cols[i][key]===v) return cols[i].lb; } return ''; }
function __fsign(v,d){ if(v==null||isNaN(v)) return '--'; return (v>0?'+':'')+fmt(v,d); }
function __fpos(v,a){ var x=__fnn(a); if(!x.length||v==null) return '';
  var tot=x.length, lower=x.filter(function(z){return z<v;}).length, rh=tot-lower;
  if(rh===1) return 'cao nhất '+tot+' quý'; if(rh===2) return 'cao thứ 2 trong '+tot+' quý'; if(rh===3) return 'cao thứ 3 trong '+tot+' quý';
  if(lower===0) return 'thấp nhất '+tot+' quý'; if(lower===1) return 'thấp thứ 2 trong '+tot+' quý'; if(lower===2) return 'thấp thứ 3 trong '+tot+' quý';
  return 'nằm vùng giữa chuỗi '+tot+' quý'; }
function __fstreak(a){ var dir=0,n=0; for(var i=a.length-1;i>0;i--){ if(a[i]==null||a[i-1]==null) break; var d=Math.sign(a[i]-a[i-1]); if(d===0) break; if(dir===0){dir=d;n=1;} else if(d===dir){n++;} else break; } return {n:n,dir:dir}; }
function __fwrap(lead,det){ return '<b>'+lead+'</b> '+det; }

function fundInsight(kind, cols){
 try{
  if(!cols||!cols.length) return '';
  var L=cols[cols.length-1], q=L.lb;
  var A=function(k){ return cols.map(function(c){ return c[k]; }); };

  if(kind==='yoy'){
    var yl=A('yln'), yd=A('ydt'), v=L.yln, d=L.ydt;
    if(v==null) return '';
    var st=__fstreak(yl), lead;
    if(d!=null && d<0 && v>0) lead='Tăng trưởng đang đến từ biên lợi nhuận, không phải từ quy mô.';
    else if(v<0) lead='Lợi nhuận đã tăng trưởng âm so với cùng kỳ.';
    else if(st.dir<0 && st.n>=2) lead='Vẫn tăng trưởng nhưng đà đang chậm lại rõ.';
    else if(st.dir>0 && st.n>=2) lead='Đà tăng trưởng lợi nhuận đang mạnh dần lên.';
    else lead='Tăng trưởng lợi nhuận quanh mặt bằng của chính nó.';
    var det=q+': LNST '+__fsign(v,1)+'% YoY — '+__fpos(v,yl);
    if(st.n>=2) det+=', '+(st.dir<0?'giảm tốc ':'tăng tốc ')+st.n+' quý liên tiếp';
    det+='. Doanh thu '+(d==null?'--':__fsign(d,1)+'%')+'.';
    return __fwrap(lead,det);
  }

  if(kind==='scale'){
    var rv=A('rev'), r=L.rev;
    if(r==null) return '';
    var mxr=__fmax(rv), qi=__fidx(rv,mxr), gap=(mxr?((mxr-r)/mxr*100):0);
    var mgs=cols.map(function(c){ return (c.rev&&c.np!=null)?(c.np/c.rev*100):null; });
    var mg=mgs[mgs.length-1], amg=__favg(mgs), lead;
    if(gap<1) lead='Doanh thu vừa lập đỉnh của chuỗi 12 quý.';
    else if(mg!=null&&amg!=null&&mg>amg&&gap>=8) lead='Quy mô co lại nhưng mỗi đồng doanh thu sinh lời nhiều hơn trước.';
    else if(mg!=null&&amg!=null&&mg<amg&&gap>=8) lead='Cả quy mô lẫn biên lợi nhuận đều dưới mặt bằng của chính nó.';
    else lead='Quy mô doanh thu quanh mặt bằng chuỗi 12 quý.';
    var det=q+': doanh thu '+fmt(r,0)+' tỷ';
    if(gap>=1) det+=', thấp hơn đỉnh '+(cols[qi]?cols[qi].lb:'')+' ('+fmt(mxr,0)+' tỷ) '+fmt(gap,1)+'%';
    if(mg!=null) det+='. Biên LNST '+fmt(mg,1)+'% — '+__fpos(mg,mgs)+', trung bình chuỗi '+fmt(amg,1)+'%';
    det+='.';
    return __fwrap(lead,det);
  }

  if(kind==='roe'){
    var ro=A('roe'), rv2=L.roe;
    if(rv2==null) return '';
    var av=__favg(ro), hi=__fmax(ro), lo=__fmin(ro), band=(hi!=null&&lo!=null)?(hi-lo):null;
    var st2=__fstreak(ro), tot=__fnn(ro).length, n15=__fnn(ro).filter(function(z){return z>=15;}).length, lead;
    var tight = (band!==null && band<=5 && n15===tot && tot>=8);
    if(tight && rv2===lo) lead = 'Nền sinh lời trên vốn vẫn cao và rất ổn định.';
    else if(tight && rv2===hi) lead = 'Vừa lập đỉnh 12 quý trên một nền sinh lời vốn đã rất ổn định.';
    else if(rv2===hi) lead = 'ROE đang ở đỉnh của chuỗi 12 quý.';
    else if(rv2===lo) lead = 'ROE đang ở đáy của chuỗi 12 quý.';
    else if(tight) lead = 'Sinh lời trên vốn cao và rất ổn định — không phải hiện tượng một quý.';
    else if(st2.dir<0 && st2.n>=2) lead = 'Hiệu quả sinh lời trên vốn đang xói mòn dần.';
    else if(st2.dir>0 && st2.n>=2) lead = 'Hiệu quả sinh lời trên vốn đang cải thiện.';
    else lead = 'ROE dao động quanh mặt bằng của chính nó.';
    var det=q+': ROE '+fmt(rv2,1)+'% — '+__fpos(rv2,ro)+', '+(rv2>=av?'trên':'dưới')+' trung bình chuỗi ('+fmt(av,1)+'%)';
    if(st2.n>=2) det+=', '+(st2.dir<0?'giảm ':'tăng ')+st2.n+' quý liên tiếp';
    det+='. '+n15+'/'+tot+' quý trên 15%, cả chuỗi chỉ dao động '+fmt(band,1)+' điểm %.';
    return __fwrap(lead,det);
  }

  if(kind==='val'){
    var pe=A('pe'), pb=A('pb'), ro2=A('roe'), v2=L.pe, b=L.pb, r2=L.roe;
    if(v2==null&&b==null) return '';
    var mpe=__fmed(pe), aro=__favg(ro2);
    var cheap=(v2!=null&&mpe!=null&&v2<mpe*0.85), rich=(v2!=null&&mpe!=null&&v2>mpe*1.15);
    var roeOk=(r2!=null&&aro!=null&&r2>=aro*0.95), lead;
    if(cheap&&roeOk) lead='Thị trường đang trả giá thấp hơn hẳn cho cùng một mức sinh lời so với chính nó 3 năm qua.';
    else if(cheap&&!roeOk) lead='Định giá rẻ đi cùng lúc sinh lời cũng yếu đi — rẻ có lý do của nó.';
    else if(rich&&roeOk) lead='Định giá đang cao hơn mặt bằng 3 năm trong khi sinh lời không đổi.';
    else if(rich&&!roeOk) lead='Giá đang đắt hơn mặt bằng mà sinh lời không theo kịp.';
    else lead='Định giá đang quanh mặt bằng của chính nó.';
    var det=q+': P/E '+fmt(v2,2)+' — '+__fpos(v2,pe)+', trung vị chuỗi '+fmt(mpe,2);
    if(b!=null){ var mxb=__fmax(pb); det+='. P/B '+fmt(b,2)+' — '+__fpos(b,pb)+((mxb!=null&&mxb>b)?', từ '+fmt(mxb,2)+' ('+__fqOf(cols,'pb',mxb)+') về đây':''); }
    if(r2!=null&&aro!=null) det+='. ROE hiện '+fmt(r2,1)+'% so với trung bình chuỗi '+fmt(aro,1)+'%';
    det+='.';
    return __fwrap(lead,det);
  }
  return '';
 }catch(e){ return ''; }
}

var __fundCharts = {}; var __fundCfg = {};
var __FUI = { ink:'#1F2937', mut:'#7A828E', grid:'#E8EAEF', panel:'#FFFFFF',
  ff:'system-ui,-apple-system,Segoe UI,Roboto,sans-serif' };
var __finPlug = {
  id:'finPlug',
  afterDraw: function(chart, a, o){
    var ctx=chart.ctx, ca=chart.chartArea; if(!ca) return;
    var fs=Math.max(13, Math.min(27, (ca.right-ca.left)/25));
    ctx.save();
    ctx.font='700 '+fs.toFixed(1)+'px '+__FUI.ff;
    ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillStyle='rgba(122,130,142,.12)';
    try{ ctx.letterSpacing=(fs/7).toFixed(1)+'px'; }catch(e){}
    ctx.fillText('Khoa Nguyen Invest', (ca.left+ca.right)/2, (ca.top+ca.bottom)/2);
    ctx.restore();
  },
  beforeDatasetsDraw: function(chart, a, o){
    if(!o || !o.ref || o.ref.v==null) return;
    var ctx=chart.ctx, ca=chart.chartArea, sc=chart.scales.y; if(!sc) return;
    var y=sc.getPixelForValue(o.ref.v); if(!isFinite(y)||y<ca.top||y>ca.bottom) return;
    ctx.save();
    ctx.strokeStyle='rgba(122,130,142,.5)'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(ca.left, Math.round(y)+0.5); ctx.lineTo(ca.right, Math.round(y)+0.5); ctx.stroke();
    ctx.font='600 10px '+__FUI.ff; ctx.textAlign='right'; ctx.textBaseline='bottom';
    ctx.lineWidth=4; ctx.strokeStyle=__FUI.panel; ctx.strokeText(o.ref.label, ca.right-2, y-3);
    ctx.fillStyle=__FUI.mut; ctx.fillText(o.ref.label, ca.right-2, y-3);
    ctx.restore();
  },
  afterDatasetsDraw: function(chart, a, o){
    if(!o || !o.marks || !o.marks.length) return;
    var ctx=chart.ctx, ca=chart.chartArea;
    ctx.save();
    var placed = [];
    o.marks.forEach(function(m){
      var meta=chart.getDatasetMeta(m.ds); if(!meta||!meta.data) return;
      var el=meta.data[m.i]; if(!el) return;
      var x=el.x, y=el.y;
      if(m.dot){ ctx.beginPath(); ctx.arc(x,y,4,0,6.2832); ctx.fillStyle=m.color||__FUI.ink; ctx.fill();
                 ctx.lineWidth=2; ctx.strokeStyle=__FUI.panel; ctx.stroke(); }
      ctx.font=(m.strong?'700 11.5px ':'600 10.5px ')+__FUI.ff;
      var w = ctx.measureText(m.text).width;
      var tx = Math.min(Math.max(x, ca.left+w/2+1), ca.right-w/2-1);
      var ty = m.below ? y+(m.dot?9:7) : y-(m.dot?9:7);
      ctx.textAlign = 'center'; ctx.textBaseline = m.below ? 'top':'bottom';
      if(!m.below) ty = Math.max(ty, ca.top+11); else ty = Math.min(ty, ca.bottom-1);
      var hh = m.strong ? 12 : 11, stepd = m.below ? 1 : -1, guard = 0;
      var rc = function(t){ return { l: tx-w/2-3, r: tx+w/2+3, t: m.below ? t : t-hh, b: m.below ? t+hh : t }; };
      var hit = function(r){ for(var k=0;k<placed.length;k++){ var q=placed[k]; if(r.l<q.r && r.r>q.l && r.t<q.b && r.b>q.t) return true; } return false; };
      while(hit(rc(ty)) && guard < 6){ ty += stepd*(hh+3); guard++; }
      if(!m.below) ty = Math.max(ty, ca.top+11); else ty = Math.min(ty, ca.bottom-1);
      placed.push(rc(ty));
      ctx.lineWidth = 4; ctx.strokeStyle = __FUI.panel; ctx.strokeText(m.text,tx,ty);
      ctx.fillStyle = m.strong ? __FUI.ink:__FUI.mut; ctx.fillText(m.text,tx,ty);
    });
    ctx.restore();
  }
};

function drawFundCharts(cols){
  try{
    if(typeof Chart === 'undefined' || !cols || !cols.length) return;
    var C = { dt:'#475569', ln:'#18A34B', roe:'#18A34B', pe:'#475569', pb:'#18A34B' };   // tone trang: xanh + xam dam (20/10)
    var INK=__FUI.ink, MUT=__FUI.mut, GRID=__FUI.grid;
    var L = cols.map(function(c){ return c.lb; }), last = cols.length-1;
    var V = function(k){ return cols.map(function(c){ return c[k]; }); };
    var nn = function(a){ return a.filter(function(v){ return v!=null && !isNaN(v); }); };
    var mx = function(a){ var x=nn(a); return x.length?Math.max.apply(null,x):null; };
    var mn = function(a){ var x=nn(a); return x.length?Math.min.apply(null,x):null; };
    var av = function(a){ var x=nn(a); return x.length?x.reduce(function(s,v){return s+v;},0)/x.length:null; };
    var md = function(a){ var x=nn(a).slice().sort(function(p,q){return p-q;}); if(!x.length) return null; var i=x.length>>1; return x.length%2?x[i]:(x[i-1]+x[i])/2; };
    var ix = function(a,v){ for(var i=0;i<a.length;i++){ if(a[i]===v) return i; } return -1; };
    var dd = function(ms){ var s={}, out=[]; ms.forEach(function(m){ if(!m||m.i<0||m.text==null) return; var k=m.ds+'_'+m.i; if(s[k]) return; s[k]=1; out.push(m); }); return out; };
    var sg = function(v,d){ if(v==null||isNaN(v)) return '--'; return (v>0?'+':'')+fmt(v,d); };

    var opt = function(fv, legend, marks, ref){ return {
      responsive:true, maintainAspectRatio:false, animation:false,
      interaction:{ mode:'index', intersect:false },
      layout:{ padding:{ top:16, right:6, left:0, bottom:0 } },
      plugins:{
        legend:{ display:!!legend, position:'top', align:'start',
          labels:{ boxWidth:8, boxHeight:8, usePointStyle:true, pointStyle:'rectRounded', color:INK, font:{size:11.5}, padding:14 } },
        tooltip:{ backgroundColor:'rgba(31,41,55,.95)', padding:9, cornerRadius:6, usePointStyle:true, boxWidth:8, boxHeight:8,
          titleFont:{size:11.5}, bodyFont:{size:11.5},
          callbacks:{ label:function(x){ return ' '+x.dataset.label+': '+(x.parsed.y==null?'--':fv(x.parsed.y)); } } },
        finPlug:{ marks:marks||[], ref:ref||null }
      },
      scales:{
        x:{ grid:{ display:false }, border:{ color:GRID },
            ticks:{ color:MUT, font:{size:10}, maxRotation:0, autoSkip:true, maxTicksLimit:6 } },
        y:{ grid:{ color:GRID, drawTicks:false }, border:{ display:false },
            ticks:{ color:MUT, font:{size:10}, maxTicksLimit:5, callback:function(v){ return fv(v); } } }
      }
    }; };
    var bar = function(label,key,color){ return { label:label, data:V(key),
      backgroundColor:cols.map(function(c,i){ return i===last?color:color+'80'; }),
      borderRadius:4, borderSkipped:'start', categoryPercentage:.72, barPercentage:.86 }; };
    var line = function(label,key,color){ return { label:label, data:V(key),
      borderColor:color, backgroundColor:color, borderWidth:2, pointRadius:0, pointHoverRadius:5,
      pointHoverBorderColor:__FUI.panel, pointHoverBorderWidth:2, tension:.25, spanGaps:true }; };
    var mk = function(id,fn){ var el=document.getElementById(id); if(!el) return;
      var ex=__fundCharts[id]||(Chart.getChart?Chart.getChart(el):null); if(ex){ try{ ex.destroy(); }catch(e){} }
      var c2=el.getContext('2d'); var __cfg = fn(c2); __fundCfg[id] = __cfg; __fundCharts[id] = new Chart(c2, __cfg); };
    var pctv=function(v){ return fmt(v,1)+'%'; }, tyv=function(v){ return fmt(v,0); }, lanv=function(v){ return fmt(v,1); };
    var chip=function(d,unit,dec,neutral){ if(d==null||!isFinite(d)) return '';
      var cls=neutral?'fl':(d>0?'up':(d<0?'dn':'fl')), ar=(d>0?'▲':(d<0?'▼':'■'));
      return '<span class="fd '+cls+'">'+ar+' '+fmt(Math.abs(d),dec)+unit+'</span>'; };
    var hero=function(id,val,d,unit,dec,neutral){ var e=document.getElementById(id); if(!e) return;
      e.innerHTML='<span class="fq">'+cols[last].lb+'</span>'+val+chip(d,unit,dec,neutral); };

    var yl=V('yln'), yd=V('ydt'), rv=V('rev'), np=V('np'), ro=V('roe'), pe=V('pe'), pb=V('pb');

    var m1=dd([
      {ds:1,i:last,text:sg(yl[last],1)+'%',strong:true,below:(yl[last]<0)},
      {ds:0,i:last,text:sg(yd[last],1)+'%',strong:true,below:(yd[last]<0)},
      {ds:1,i:ix(yl,mx(yl)),text:'Đỉnh '+sg(mx(yl),1)+'%',color:C.ln},
      {ds:1,i:ix(yl,mn(yl)),text:'Đáy '+sg(mn(yl),1)+'%',below:(mn(yl)<0),color:C.ln}
    ]);
    mk('fcYoy', function(){ return { type:'bar', plugins:[__finPlug],
      data:{ labels:L, datasets:[ bar('%YoY '+__fRN(),'ydt',C.dt), bar('%YoY Lợi nhuận','yln',C.ln) ] },
      options:opt(pctv,true,m1,null) }; });
    hero('fhYoy', sg(yl[last],1)+'%', (yl[last]!=null&&yl[last-1]!=null)?(yl[last]-yl[last-1]):null, ' đ%',1,false);

    var m2=dd([
      {ds:0,i:last,text:fmt(rv[last],0),strong:true},
      {ds:1,i:last,text:fmt(np[last],0),strong:true},
      {ds:0,i:ix(rv,mx(rv)),text:'Đỉnh '+fmt(mx(rv),0),color:C.dt}
    ]);
    mk('fcScale', function(){ return { type:'bar', plugins:[__finPlug],
      data:{ labels:L, datasets:[ bar(__fRN()+' (tỷ)','rev',C.dt), bar('LNST (tỷ)','np',C.ln) ] },
      options:opt(tyv,true,m2,null) }; });
    hero('fhScale', fmt(rv[last],0)+' tỷ', (rv[last]&&rv[last-1])?((rv[last]/rv[last-1]-1)*100):null, '%',1,false);

    var m3=dd([
      {ds:0,i:last,text:fmt(ro[last],1)+'%',strong:true,dot:true,color:C.roe},
      {ds:0,i:ix(ro,mx(ro)),text:'Đỉnh '+fmt(mx(ro),1)+'%',dot:true,color:C.roe},
      {ds:0,i:ix(ro,mn(ro)),text:'Đáy '+fmt(mn(ro),1)+'%',below:true,dot:true,color:C.roe}
    ]);
    var avRoe=av(ro);
    mk('fcRoe', function(c2){ var ds=line('ROE (%)','roe',C.roe);
      var g=c2.createLinearGradient(0,0,0,215); g.addColorStop(0,C.roe+'2B'); g.addColorStop(1,C.roe+'00');
      ds.fill=true; ds.backgroundColor=g;
      return { type:'line', plugins:[__finPlug], data:{ labels:L, datasets:[ds] },
        options:opt(pctv,false,m3,avRoe==null?null:{v:avRoe,label:'TB '+fmt(avRoe,1)+'%'}) }; });
    hero('fhRoe', fmt(ro[last],1)+'%', (ro[last]!=null&&ro[last-1]!=null)?(ro[last]-ro[last-1]):null, ' đ%',1,false);

    var m4=dd([
      {ds:0,i:last,text:fmt(pe[last],2),strong:true,dot:true,color:C.pe},
      {ds:1,i:last,text:fmt(pb[last],2),strong:true,dot:true,color:C.pb,below:true},
      {ds:0,i:ix(pe,mx(pe)),text:'Đỉnh '+fmt(mx(pe),2),dot:true,color:C.pe},
      {ds:0,i:ix(pe,mn(pe)),text:'Đáy '+fmt(mn(pe),2),below:true,dot:true,color:C.pe}
    ]);
    var mdPe=md(pe);
    mk('fcVal', function(){ return { type:'line', plugins:[__finPlug],
      data:{ labels:L, datasets:[ line('P/E','pe',C.pe), line('P/B','pb',C.pb) ] },
      options:opt(lanv,true,m4,mdPe==null?null:{v:mdPe,label:'Trung vị P/E '+fmt(mdPe,2)}) }; });
    hero('fhVal', 'P/E '+fmt(pe[last],2), (pe[last]&&pe[last-1])?((pe[last]/pe[last-1]-1)*100):null, '%',1,true);

    var set=function(id,html){ var e=document.getElementById(id); if(e) e.innerHTML=html; };
    set('fiYoy',   __fTxtB(fundInsight('yoy',cols)));
    set('fiScale', __fTxtB(fundInsight('scale',cols)));
    set('fiRoe',   fundInsight('roe',cols));
    set('fiVal',   fundInsight('val',cols));
    try{ var _t1=document.getElementById('fcYoy'), _t2=document.getElementById('fcScale'), _c1=_t1&&_t1.closest('.fcard'), _c2=_t2&&_t2.closest('.fcard'); if(_c1&&_c1.querySelector('.ftit')) _c1.querySelector('.ftit').textContent='Tăng trưởng YoY — '+__fRN()+' & Lợi nhuận'; if(_c2&&_c2.querySelector('.ftit')) _c2.querySelector('.ftit').textContent='Quy mô — '+__fRN()+' & LNST (tỷ đồng)'; }catch(e){}
__finDecorate();
  }catch(e){ console.warn('drawFundCharts', e); }
}


var __finBack = null, __finCurId = null;
function __finCss(){
  if(document.getElementById('finXtraCss')) return;
  var st = document.createElement('style'); st.id = 'finXtraCss';
  st.textContent = [
   '#finCharts .fhead{gap:8px}',
   '#finCharts .ftit{flex:1 1 auto;min-width:0}',
   '#finCharts .fsym,#finModalHead .fsym{display:inline-block;font-size:11px;font-weight:800;letter-spacing:.4px;color:var(--text);background:var(--panel2);border:1px solid var(--border);border-radius:6px;padding:1px 7px;margin-right:8px;vertical-align:1px}',
   '#finModalHead .fsym{font-size:12.5px;padding:2px 9px}',
   '#finCharts .fexp{flex:0 0 auto;align-self:center;width:27px;height:25px;display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--border);background:var(--panel);color:var(--muted);border-radius:7px;cursor:pointer;padding:0}',
   '#finCharts .fexp:hover{background:var(--panel2);color:var(--text)}',
   '#finModal{position:fixed;inset:0;z-index:100000;display:none;align-items:center;justify-content:center;background:rgba(31,41,55,.55);padding:20px}',
   '#finModalCard{position:relative;background:var(--panel);border:1px solid var(--border);border-radius:14px;padding:18px 20px 16px;width:min(1120px,96vw);max-height:92vh;overflow:auto}',
   '#finModalX{position:absolute;top:10px;right:12px;width:30px;height:30px;border:1px solid var(--border);background:var(--panel);color:var(--muted);border-radius:8px;font-size:19px;line-height:1;cursor:pointer;padding:0}',
   '#finModalX:hover{background:var(--panel2);color:var(--text)}',
   '#finModalHead{display:flex;align-items:baseline;justify-content:space-between;gap:14px;padding-right:38px;margin-bottom:10px}',
   '#finModalHead .mtit{font-size:16px;font-weight:700;color:var(--text)}',
   '#finModalHead .fhero{font-size:20px;font-weight:800;color:var(--text);white-space:nowrap;letter-spacing:-.2px}',
   '#finModalHead .fq{font-size:12px;font-weight:600;color:var(--muted);margin-right:7px;letter-spacing:0}',
   '#finModalHead .fd{display:inline-block;font-size:12.5px;font-weight:700;margin-left:7px;padding:2px 9px;border-radius:999px;letter-spacing:0;vertical-align:2px}',
   '#finModalHead .fd.up{color:var(--green);background:var(--green-soft)}',
   '#finModalHead .fd.dn{color:var(--red);background:var(--red-soft)}',
   '#finModalHead .fd.fl{color:var(--muted);background:var(--panel2)}',
   '#finModal .fbox{height:min(56vh,470px);position:relative}',
   '#finModalIns{font-size:14px;line-height:1.65;color:var(--muted);margin-top:12px;padding:11px 14px;background:var(--panel2);border-radius:9px;border-left:3px solid var(--green)}',
   '#finModalIns b{color:var(--text);font-weight:700}',
   '#finModalFoot{margin-top:11px;font-size:11.5px;color:var(--muted);text-align:right;letter-spacing:.2px}'
  ].join('');
  document.head.appendChild(st);
}
function __finSym(){
  var e = document.getElementById('dTitle');
  if(e && e.firstChild && e.firstChild.textContent){
    var t = e.firstChild.textContent.trim();
    if(/^[A-Z0-9]{2,5}$/.test(t)) return t;
  }
  return '';
}
function __finClose(){
  var m = document.getElementById('finModal'); if(!m) return;
  if(__finBack && __finBack.box && __finBack.parent){
    __finBack.parent.insertBefore(__finBack.box, __finBack.next);
    var ch = __fundCharts[__finCurId];
    if(ch){ try{ ch.resize(); }catch(e){} }
  }
  __finBack = null; __finCurId = null;
  m.style.display = 'none';
}
function __finOpen(cid){
  try{
    __finCss();
    var cv = document.getElementById(cid); if(!cv) return;
    var card = cv.closest('.fcard'); if(!card) return;
    var box = cv.closest('.fbox'); if(!box) return;
    var m = document.getElementById('finModal');
    if(!m){
      m = document.createElement('div'); m.id = 'finModal';
      m.innerHTML = '<div id="finModalCard">'
        + '<button id="finModalX" type="button" aria-label="Đóng">&times;</button>'
        + '<div id="finModalHead"></div>'
        + '<div id="finModalSlot"></div>'
        + '<div id="finModalIns"></div>'
        + '<div id="finModalFoot"></div>'
        + '</div>';
      document.body.appendChild(m);
      m.addEventListener('click', function(ev){ if(ev.target === m) __finClose(); });
      document.getElementById('finModalX').onclick = __finClose;
      document.addEventListener('keydown', function(ev){
        if(ev.key === 'Escape'){ var mm = document.getElementById('finModal'); if(mm && mm.style.display === 'flex') __finClose(); }
      });
    }
    if(__finCurId) __finClose();
    var tit = card.querySelector('.ftit'), hero = card.querySelector('.fhero'), ins = card.querySelector('.fins');
    document.getElementById('finModalHead').innerHTML =
      '<div class="mtit">' + (tit ? tit.innerHTML : '') + '</div>'
      + '<div class="fhero">' + (hero ? hero.innerHTML : '') + '</div>';
    document.getElementById('finModalIns').innerHTML = ins ? ins.innerHTML : '';
    document.getElementById('finModalFoot').textContent = 'Khoa Nguyen Invest \u00b7 khoanguyeninvest.vn';
    __finBack = { box: box, parent: box.parentNode, next: box.nextSibling };
    __finCurId = cid;
    document.getElementById('finModalSlot').appendChild(box);
    m.style.display = 'flex';
    var ch = __fundCharts[cid];
    if(ch){ setTimeout(function(){ try{ ch.resize(); }catch(e){} }, 30); }
  }catch(e){ console.warn('finOpen', e); }
}
function __finDecorate(){
  try{
    __finCss();
    var sym = __finSym();
    var ids = ['fcYoy','fcScale','fcRoe','fcVal'];
    var svg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';
    ids.forEach(function(cid){
      var cv = document.getElementById(cid); if(!cv) return;
      var card = cv.closest('.fcard'); if(!card) return;
      var tit = card.querySelector('.ftit');
      if(tit){
        var b = tit.querySelector('.fsym');
        if(!b){ b = document.createElement('span'); b.className = 'fsym'; tit.insertBefore(b, tit.firstChild); }
        b.textContent = sym || '--';
        b.style.display = sym ? 'inline-block' : 'none';
      }
      var head = card.querySelector('.fhead');
      if(head && !head.querySelector('.fexp')){
        var btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'fexp'; btn.title = 'Phóng to';
        btn.setAttribute('aria-label', 'Phóng to biểu đồ');
        btn.innerHTML = svg;
        btn.addEventListener('click', function(){ __finOpen(cid); });
        head.appendChild(btn);
      }
    });
  }catch(e){ console.warn('finDecorate', e); }
}

function drawCanslim(r, qs){
  const np = qs.map(x=>pick(x,NPAT));
  const items = [
    ['C', r.cs?.C, `LNST quý gần nhất ${pct(r.npatYoY)} so với cùng kỳ (chuẩn: ≥ +25%)`],
    ['A', r.cs?.A, `Tăng trưởng LNST (TTM) 3 năm: ${pct(r.cagr3)}/năm (chuẩn: ≥ +20%)`],
    ['N', r.cs?.N, `Giá cách đỉnh 52 tuần ${pct(r.dHi)} (chuẩn: trong vòng 15%)`],
    ['S', r.cs?.S, `Volume phiên cuối gấp ${fmt(r.vx,2)} lần TB 20 phiên (chuẩn: ≥ 1.2x)`],
    ['L', r.cs?.L, `Sức mạnh giá RS = ${r.rs??'—'}/99 so với toàn thị trường (chuẩn: ≥ 70)`],
    ['I', r.cs?.I, `GTGD trung bình ${fmt((r.val20||0)/1000,1)} tỷ/phiên — thanh khoản đủ hút tổ chức (chuẩn: ≥ 5 tỷ)`],
    ['M', M_STATUS, M_STATUS==null ? 'Mở tab Thị trường để tính xu hướng VN-Index' : (M_STATUS?'VN-Index đang trên MA50 — thị trường thuận lợi':'VN-Index dưới MA50 — thị trường bất lợi')]
  ];
  $('#dCs').innerHTML = items.map(x=>`<div style="display:flex;align-items:center;margin:6px 0"><span class="cs-letter ${x[1]?'cs-on':'cs-off'}">${x[0]}</span><span class="mini" style="font-size:13px">${x[2]}</span></div>`).join('')
    + `<div style="margin-top:8px"><b>Tổng: ${(r.csTong||0)+(M_STATUS?1:0)}/7</b> <span class="mini">— chấm tự động từ dữ liệu, chỉ tham khảo</span></div>`;
}
function drawKq(qs){
  const last12 = qs.slice(-12);
  const labels = last12.map(x=>x.yearReport+'Q'+x.lengthReport);
  const rev = last12.map(x=>{ const v = pick(x,REV); return v!=null?v/1e9:null; });
  const np = last12.map(x=>{ const v = pick(x,NPAT); return v!=null?v/1e9:null; });
  if (kqChart) kqChart.destroy();
  kqChart = new Chart($('#cvKq'), { data: { labels, datasets: [
    {type:'bar', label:'Doanh thu', data:rev, backgroundColor:'rgba(24,163,75,.45)', yAxisID:'y'},
    {type:'line', label:'LNST', data:np, borderColor:'#475569', backgroundColor:'#475569', yAxisID:'y2', tension:.25}
  ]}, options: chartJsOpts(2) });
  // bảng 12 quý
  const yoy = (arr,i) => { const j = last12.length-12+i; const q = last12[i]; const prevIdx = qs.findIndex(x=>x.yearReport===q.yearReport-1 && x.lengthReport===q.lengthReport); const cur = pick(q,NPAT); const prev = prevIdx>=0?pick(qs[prevIdx],NPAT):null; return (cur!=null&&prev!=null&&prev!==0)?(cur/Math.abs(prev)-1)*100:null; };
  $('#tbKq').innerHTML = '<tr><th>Quý</th><th>Doanh thu (tỷ)</th><th>LNST (tỷ)</th><th>LNST YoY</th><th>Ngày công bố</th></tr>' +
    last12.slice().reverse().map((q,ri)=>{ const i = last12.length-1-ri; const g = yoy(last12,i);
      return `<tr><td><b>${labels[i]}</b></td><td>${fmt(rev[i],0)}</td><td class="${cls(np[i])}">${fmt(np[i],0)}</td><td class="${cls(g)}">${pct(g)}</td><td class="mini">${(q.publicDate||'').slice(0,10)}</td></tr>`; }).join('');
}
function drawRt(rts){
  const labels = rts.map(x=>x.yearReport+'Q'+x.quarter);
  if (rtChart) rtChart.destroy();
  rtChart = new Chart($('#cvRt'), { data: { labels, datasets: [
    {type:'line', label:'P/E', data:rts.map(x=>x.pe), borderColor:'#475569', yAxisID:'y', tension:.25},
    {type:'line', label:'P/B', data:rts.map(x=>x.pb), borderColor:'#94A3B8', yAxisID:'y2', tension:.25},
    {type:'line', label:'ROE %', data:rts.map(x=>x.roe!=null?x.roe*100:null), borderColor:'#18a34b', yAxisID:'y2', tension:.25}
  ]}, options: chartJsOpts(2) });
}
function chartJsOpts(axes){ const o = {responsive:true, plugins:{legend:{labels:{color:'#374151'}}}, scales:{x:{ticks:{color:'#6b7280'},grid:{color:'#eef1f4'}}, y:{ticks:{color:'#6b7280'},grid:{color:'#eef1f4'}}}}; if (axes===2) o.scales.y2 = {position:'right', ticks:{color:'#6b7280'}, grid:{drawOnChartArea:false}}; return o; }

// ================= 4. SO SÁNH =================
let cmpList = [], cmpInit = false, cmpChart = null;
window.addCmp = t => { if (!cmpList.includes(t)) { if (cmpList.length>=4) return toast('Tối đa 4 mã'); cmpList.push(t); } showView('compare'); };
inits.compare = function(){
  const el = $('#view-compare');
  if (!cmpInit) { cmpInit = true;
    el.innerHTML = `<div class="card"><h2>Định giá theo dòng <span class="hint">P/B lịch sử 6 năm + ROE — cập nhật theo phiên</span></h2>
      <div style="display:flex;gap:10px;margin-bottom:10px;flex-wrap:wrap">
        <div class="seg" id="secGrp"><button data-g="bank" class="on">Ngân hàng</button><button data-g="sec">Chứng khoán</button></div>
        <span class="mini" style="align-self:center"><span style="display:inline-block;width:10px;height:10px;background:#128A3E;border-radius:3px;vertical-align:-1px"></span> khoảng P/B &nbsp; <span style="display:inline-block;width:10px;height:10px;background:#67D98B;border-radius:3px;vertical-align:-1px"></span> P/B hiện tại &nbsp; <span style="display:inline-block;width:10px;height:10px;background:#D97706;border-radius:50%;vertical-align:-1px"></span> ROE hiện tại</span>
        <span class="mini" id="secSt" style="align-self:center"></span>
      </div>
      <div style="position:relative;height:calc(100vh - 285px);min-height:420px"><canvas id="cvSec"></canvas>
        <div id="secMsg" style="display:none;position:absolute;inset:0;place-items:center;text-align:center;padding:24px"></div></div></div>`;
    $('#secGrp').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('#secGrp button').forEach(x=>x.classList.remove('on')); b.classList.add('on'); secGrp = b.dataset.g; drawSec(); });
  }
  drawSec();
};
// ===== DINH GIA THEO DONG (khoang P/B & ROE lich su, hien tai theo phien) =====
const SEC_GROUPS = { bank:['VCB','BID','CTG','TCB','MBB','ACB','STB','SHB','VPB','TPB','VIB','MSB','OCB'], sec:['SSI','VND','VCI','HCM','MBS','VDS','BSI','SHS','VIX','FTS','ORS','TCX','VPX','VCK','KAI'] };
/* Ma moi len san: khoang P/B chi tinh tu ngay niem yet -> ghi chu de nguoi xem khong hieu nham la '6 nam'. */
const SEC_MOI = { KAI: '09/09/2026' };
let secCache = {}, secChart = null, secGrp = 'bank', secLoi = null;
/* Dem so ma thuc su ve duoc khoang P/B. Dung de biet mot lan tai la that bai hay thanh cong. */
function secDemMuc(D, codes){
  if (!D) return 0;
  return codes.filter(c => D[c] && D[c].pbLo != null && isFinite(D[c].pbLo)).length;
}
window.secTaiLai = function(){
  try { localStorage.removeItem('kn_sec_' + secGrp); } catch(e){}
  secCache[secGrp] = null; return drawSec();
};
async function drawSec(){
  const st = $('#secSt'); const codes = SEC_GROUPS[secGrp];
  /* Du lieu nay chi doi sau khi ket phien -> chi tinh lai 1 lan/ngay.
     Co san trong localStorage thi ve thang, khong quay vong tron nua. */
  const khoa = knKhoaPhien(KN_MOC_SEC);
  let cch = secCache[secGrp];
  if (!cch || cch._k !== khoa) {
    const luu = knDocCache('kn_sec_' + secGrp, khoa);
    if (luu) { luu._k = khoa; secCache[secGrp] = cch = luu; }
  }
  /* Cache rong = lan tai truoc that bai. Bo di de tai lai, dung de ca phien chart trong. */
  /* Cache cua danh sach ma cu (vd. truoc khi them KAI 13/10/2026) -> tai lai de co du ma. */
  if (cch && cch._codes !== codes.join(',')) cch = null;
  if (cch && !secDemMuc(cch, codes)) {
    secCache[secGrp] = cch = null;
    try { localStorage.removeItem('kn_sec_' + secGrp); } catch(e){}
  }
  if (!cch || cch._k !== khoa) {
    if (st) st.innerHTML = '<span class="spin"></span> đang tải…';
    secLoi = null;
    const out = {};
    try { const f = await jget('https://api-finfo.vndirect.com.vn/v4/ratios/latest?order=reportDate&filter=ratioCode:PRICE_TO_BOOK&where=code:'+codes.join(',')+'&size=50');
      (f.data||[]).forEach(x=>{ out[x.code] = {curPb: x.value, pbDate: (x.reportDate||'').slice(0,10) || null}; }); } catch(e){}
    for (let i=0;i<codes.length;i+=6) await Promise.all(codes.slice(i,i+6).map(async t => { try {
      const rts = await api.ratios(t); const h = rts.slice(-24);
      const pbs = h.map(x=>x.pb).filter(v=>v!=null&&isFinite(v)), roes = h.map(x=>x.roe!=null?x.roe*100:null).filter(v=>v!=null&&isFinite(v));
      const mn = a => a.length ? Math.min(...a) : null, mx = a => a.length ? Math.max(...a) : null;
      out[t] = Object.assign(out[t]||{}, { pbLo:mn(pbs), pbHi:mx(pbs), roeLo:mn(roes), roeHi:mx(roes),
        curRoe: rts.length && rts[rts.length-1].roe!=null ? rts[rts.length-1].roe*100 : null });
      try { const oh = await api.ohlc(t, 220);
        if (oh && oh.c && oh.c.length > 1) {
          const pNow = oh.c[oh.c.length-1];
          const closeAt = lim => { for (let k = oh.t.length-1; k >= 0; k--) {
            const ds = new Date(oh.t[k]*1000).toISOString().slice(0,10);
            if (ds <= lim) return oh.c[k]; } return null; };
          if (out[t].curPb != null && out[t].pbDate) {
            const pRef = closeAt(out[t].pbDate);
            if (pRef > 0 && pNow > 0) out[t].curPb = +(out[t].curPb * pNow / pRef).toFixed(3);
          } else {
            const L = rts.length ? rts[rts.length-1] : null;
            if (L && L.pb != null && L.pb > 0) {
              const qEnd = new Date(Date.UTC(L.yearReport, L.quarter*3, 0)).toISOString().slice(0,10);
              const pQ = closeAt(qEnd);
              if (pQ > 0 && pNow > 0) out[t].curPb = +(L.pb * pNow / pQ).toFixed(3);
            }
          }
          if (out[t].curPb > 0 && pNow > 0) out[t].bvps = +(pNow / out[t].curPb).toFixed(2);
        }
        if (out[t].curPb == null && rts.length) out[t].curPb = rts[rts.length-1].pb;
      } catch(e){ if (out[t].curPb == null && rts.length) out[t].curPb = rts[rts.length-1].pb; }
    } catch(e){ if (!secLoi) secLoi = 'mã ' + t + ': ' + ((e && e.message) || 'không gọi được'); } }));
    out._ts = Date.now(); out._k = khoa; out._codes = codes.join(',');
    secCache[secGrp] = out;
    /* Chi ghi cache khi ve du ma. Tai hong ma van ghi thi ca phien sau do chart trong. */
    const nOk = secDemMuc(out, codes);
    if (nOk >= Math.ceil(codes.length / 2)) {
      knGhiCache('kn_sec_' + secGrp, khoa, out);     // lan sau mo tab la co ngay
      if (st) st.textContent = 'P/B hiện tại đã quy theo giá phiên mới nhất';
    } else if (nOk) {
      if (st) st.innerHTML = 'Mới lấy được ' + nOk + '/' + codes.length + ' mã — mở lại tab để lấy tiếp';
    } else if (st) st.textContent = '';
  }
  const D = secCache[secGrp];
  const items = codes.filter(c => D[c] && D[c].pbLo!=null && isFinite(D[c].pbLo))
    .sort((a,b)=>((D[b].curRoe??-99)-(D[a].curRoe??-99)));   // xep theo ROE cao -> thap cho de doc
  if (secChart) { secChart.destroy(); secChart = null; }
  const cv = $('#cvSec'), msg = $('#secMsg');
  if (!items.length) {
    if (cv) cv.style.display = 'none';
    if (msg) { msg.style.display = 'grid';
      msg.innerHTML = '<div><div style="font-weight:700;font-size:15px;margin-bottom:6px">Chưa lấy được dữ liệu định giá</div>'
        + '<div class="mini" style="margin-bottom:14px">Nguồn P/B lịch sử đang không phản hồi. Dữ liệu không bị mất — mở lại tab hoặc bấm nút dưới là lấy lại.'
        + (secLoi ? '<br>Chi tiết: ' + String(secLoi).replace(/[<>]/g, '') : '') + '</div>'
        + '<button class="btn-cta" type="button" onclick="secTaiLai()">Thử lại</button></div>'; }
    return;
  }
  if (cv) cv.style.display = '';
  if (msg) msg.style.display = 'none';
  { const moi = items.filter(c => SEC_MOI[c]); const st2 = $('#secSt');
    if (st2 && moi.length && !/mới niêm yết/.test(st2.textContent)) st2.textContent += (st2.textContent ? ' · ' : '') + moi.map(c => c + ' mới niêm yết ' + SEC_MOI[c] + ' (khoảng P/B tính từ ngày lên sàn)').join(', '); }
  const secLbl = { id:'secLbl', afterDatasetsDraw(chart){ const ctx = chart.ctx; const meta = chart.getDatasetMeta(0);
    meta.data.forEach((bar,i)=>{ const d = D[items[i]];
      ctx.save(); ctx.font = '700 11px Inter, sans-serif'; ctx.fillStyle = '#1F2937'; ctx.textAlign = 'center';
      if (d.curPb!=null && isFinite(d.curPb)) { const yPix = chart.scales.y.getPixelForValue(d.curPb);
        ctx.strokeStyle = '#67D98B'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(bar.x-bar.width/2, yPix); ctx.lineTo(bar.x+bar.width/2, yPix); ctx.stroke();
        ctx.fillStyle = '#128A3E'; ctx.textAlign = 'left'; ctx.fillText((+d.curPb).toFixed(1), bar.x+bar.width/2+4, yPix+4); }
      ctx.restore(); }); }};
  secChart = new Chart($('#cvSec'), {
    data:{ labels: items, datasets:[
      { type:'bar', data: items.map(c=>[D[c].pbLo, D[c].pbHi]), backgroundColor:'#128A3E', borderRadius:5, barPercentage:.42, yAxisID:'y', order:2 },
      { type:'line', showLine:false, data: items.map(c=>D[c].curRoe), pointBackgroundColor:'#D97706', pointBorderColor:'#fff', pointBorderWidth:1.5, pointRadius:5.5, yAxisID:'y2', order:1 }
    ]},
    options:{ responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{display:false}, tooltip:{callbacks:{ label: c => { const d = D[items[c.dataIndex]];
        return c.datasetIndex===1 ? 'ROE hiện tại: '+(d.curRoe!=null?d.curRoe.toFixed(1)+'%':'--')
          : ['P/B cao nhất: '+d.pbHi.toFixed(2), 'P/B thấp nhất: '+d.pbLo.toFixed(2), 'P/B hiện tại: '+(d.curPb!=null?(+d.curPb).toFixed(2):'--'),
             'Sổ sách/cp: '+(d.bvps!=null?(+d.bvps).toFixed(2)+' (VNDirect)':'--')].concat(SEC_MOI[items[c.dataIndex]] ? ['Niêm yết '+SEC_MOI[items[c.dataIndex]]+' — khoảng P/B chưa đủ 6 năm'] : []); } }} },
      scales:{ x:{grid:{display:false}, ticks:{color:'#1F2937', font:{weight:600, size:12, family:'Inter'}}},
               y:{beginAtZero:true, grid:{color:'#F1F3F6'}, ticks:{color:'#7A828E', font:{size:11}}, title:{display:true, text:'P/B', color:'#7A828E', font:{size:11}}},
               y2:{position:'right', beginAtZero:true, grid:{drawOnChartArea:false}, ticks:{color:'#D97706', font:{size:11}, callback:v=>v+'%'}, title:{display:true, text:'ROE', color:'#D97706', font:{size:11}}} } },
    plugins:[secLbl] });
}

async function renderCmp(){
  $('#cChips').innerHTML = cmpList.map(t=>`<span class="cmp-chip">${t}<span onclick="rmCmp('${t}')">✕</span></span>`).join('');
  window.rmCmp = t => { cmpList = cmpList.filter(x=>x!==t); renderCmp(); };
  if (!cmpList.length) { $('#tbCmp').innerHTML=''; return; }
  const metrics = [['Giá','p',2],['P/E','pe',1],['P/B','pb',2],['ROE %','roe',1],['LNST YoY %','npatYoY',1],['DT / TOI YoY %','revYoY',1],['LN 3 năm %/n','cagr3',1],['RS','rs',0],['CANSLIM','csTong',0],['Vốn hóa (tỷ)','cap',0],['Cổ tức %','dy',1],['Cách đỉnh 52T %','dHi',1]];
  $('#tbCmp').innerHTML = '<tr><th>Chỉ số</th>' + cmpList.map(t=>`<th>${t}</th>`).join('') + '</tr>' +
    metrics.map(m=>`<tr><td><b>${m[0]}</b></td>${cmpList.map(t=>{ const v = (byT[t]||{})[m[1]]; return `<td>${fmt(v,m[2])}</td>`; }).join('')}</tr>`).join('');
}

// ================= CẬP NHẬT DỮ LIỆU (client-side) =================
// ================= TAB THEO DÕI (quét cuối phiên — canh phiên bùng nổ) =================
let wSortK='chg', wSortD=-1;   // mặc định: %giá giảm dần (mã chạy mạnh nhất lên đầu)
window.sortWatch = k => { if (wSortK===k) wSortD=-wSortD; else { wSortK=k; wSortD=(k==='t')?1:-1; } inits.watch(); };
inits.watch = function(){
  const el = $('#view-watch');
  const all = ROWS().filter(r=>r.watch);
  const enrich = r=>{
    r._kl  = (r.v20!=null && r.vx!=null) ? Math.round(r.v20*r.vx) : (r.v20!=null?r.v20:null);
    r._pkl = (r.vx!=null) ? r.vx*100 : null;
    const q = (r.q && r.q.length) ? r.q[r.q.length-1] : null;
    r._dtq = (r.revYoY!=null) ? r.revYoY : null;   // +/- DT/TOI quy gan nhat so cung ky (%)
    r._lnq = (r.npatYoY!=null) ? r.npatYoY : null;   // +/- LN quy gan nhat so cung ky (%)
    r._q = q;
  };
  all.forEach(enrich);
  const sorter = (a,b)=>{
    if ((wSortK==='chg'||wSortK==='val20') && wSortD===-1){ const sa=a.wstar?0:1, sb=b.wstar?0:1; if(sa!==sb) return sa-sb; }  // sao len truoc
    let x=a[wSortK], y=b[wSortK];
    if (typeof x==='string'||typeof y==='string'){ return wSortD*String(x||'').localeCompare(String(y||'')); }
    x=(x==null?-1e18:x); y=(y==null?-1e18:y); return wSortD*(x-y);
  };
  const strong = all.filter(r=>r.wgrade!=='weak').sort(sorter);   // FA dat -> danh sach mua
  const weak   = all.filter(r=>r.wgrade==='weak').sort(sorter);    // FA chua dat -> de rieng
  const H =(k,lb,left)=>`<th ${left?'style="text-align:left"':''}class="${wSortK===k?'on':''}" onclick="event.stopPropagation();sortWatch('${k}')">${lb}${wSortK===k?(wSortD>0?' ▲':' ▼'):''}</th>`;
  const HP=(lb,left)=>`<th ${left?'style="text-align:left"':''}>${lb}</th>`;
  let lab=''; const up=(SUM.updated||'').slice(0,10);
  if(up){const dt=new Date(up+'T12:00:00');const wd=dt.getDay();dt.setDate(dt.getDate()+(wd===5?3:(wd===6?2:1)));lab=('0'+dt.getDate()).slice(-2)+'/'+('0'+(dt.getMonth()+1)).slice(-2);}
  const tyd = v => (v==null) ? '—' : (v===0 ? '—' : fmt(v/1e9, Math.abs(v)>=1e10?0:1));   // ve ty dong
  const rowHtml = r=>{
    const qlab=r._q?('Q'+r._q[1]+'/'+r._q[0]):'';
    return `<tr class="row" data-t="${r.t}" onclick="openDetail('${r.t}')">
      <td style="text-align:left"><b>${r.t}</b>${r.wstar?' <span style="color:#B45309" title="Nền thắt chặt">★</span>':''}${r.wstar?knBuyTag(r.wbuy):''}${__wmong(r)}${__wnong(r)}</td>
      <td>${fmt(r.p,2)}</td>
      <td id="lv_${r.t}" class="${cls(r.chg)}">${pct(r.chg)}</td>
      <td>${fmt(r._kl,0)}</td>
      <td class="${r._pkl!=null&&r._pkl>=100?'up':'mut'}">${r._pkl==null?'—':fmt(r._pkl,0)+'%'}</td>
      <td>${fmt((r.val20||0)/1000,1)}</td>
      <td class="${cls(r._lnq)}" title="${qlab}">${r._lnq==null?'—':pct(r._lnq,1)}</td>
      <td class="${cls(r._dtq)}" title="${qlab}">${r._dtq==null?'—':pct(r._dtq,1)}</td></tr>`;
  };
  const headRow = sortable => sortable
    ? `<tr>${H('t','Mã',1)}${H('p','Giá')}${H('chg','% giá')}${H('_kl','Khối lượng')}${H('_pkl','% KL')}${H('val20','GTGD TB20 (tỷ)')}${H('_lnq','+/- LN quý')}${H('_dtq','+/- DT/TOI quý')}</tr>`
    : `<tr>${HP('Mã',1)}${HP('Giá')}${HP('% giá')}${HP('Khối lượng')}${HP('% KL')}${HP('GTGD TB20 (tỷ)')}${HP('+/- LN quý')}${HP('+/- DT/TOI quý')}</tr>`;
  const tableHtml = (list, sortable)=>`<div style="overflow:auto"><table>${headRow(sortable)}${list.map(rowHtml).join('')}</table></div>`;
  el.innerHTML = `<div class="card">
    <h2 style="margin-bottom:3px">Watchlist ${lab}</h2>
    <div class="mini" style="margin-bottom:10px">Chỉ còn mã B★ (nền thắt chặt, cơ bản đạt). <b>Buy 35% / 25% / 15%</b> = tỷ trọng nếu nổ phiên tới (% vốn cuối năm trước; mã thanh khoản thấp tự giảm để lệnh ≤ 20% GTGD, tính cho tài khoản 10 tỷ). Nhãn <span style="font-size:9.5px;font-weight:700;padding:0 5px;border-radius:4px;background:#FFF4E5;color:#B45309">mỏng</span> = GTGD TB20 10–15 tỷ: vẫn canh được, nhưng tín hiệu chỉ hợp lệ khi phiên nổ kéo TB20 lên ≥ 15 tỷ.</div>
    ${strong.length?tableHtml(strong,true):'<div class="mini" style="padding:8px 0">Chưa có mã đạt chuẩn cơ bản — cập nhật cuối phiên để quét lại.</div>'}
    <div class="mini" style="margin-top:9px;color:#7A828E">+/- LN, DT/TOI quý = tăng trưởng quý gần nhất so với cùng kỳ (cùng số với mục Chỉ số cơ bản trong Chi tiết mã; ngân hàng dùng TOI thay doanh thu). Khối lượng &amp; % KL ước tính theo trung bình 20 phiên.</div>
  </div>
  ${weak.length?`<div class="card" style="border-top:3px solid #F0B429">
    <h2 style="margin-bottom:3px;color:#B45309">Chưa đạt về cơ bản (FA) <span class="hint" style="color:#B45309">· ${weak.length} mã · để riêng, không vào danh sách mua</span></h2>
    <div class="mini" style="margin-bottom:10px">Đã đạt nền kỹ thuật nhưng FA chưa đạt yêu cầu — để riêng theo dõi, chưa phải mã mua.</div>
    ${tableHtml(weak,false)}
  </div>`:''}`;
};

// ===== TRỰC CHIẾN TRONG PHIÊN: poll giá realtime các mã vùng theo dõi, báo khi bùng nổ =====
const liveWatch = {
  timer: null, list: [],
  inSession(){ const g = knGioVN(), h = g.h, d = g.w; return d>=1 && d<=5 && ((h>=9 && h<11.5) || (h>=13 && h<14.83)); },
  paint(){ const b = document.getElementById('btnLive'), st = document.getElementById('liveSt'); if(!b) return;
    b.classList.toggle('active', !!this.timer);
    b.textContent = this.timer ? 'Đang trực chiến — bấm để tắt' : 'Bật trực chiến trong phiên';
    if (st && !this.timer) st.textContent = 'Quét mỗi 90 giây trong giờ giao dịch, báo ngay khi có mã bùng nổ. Giữ tab này mở.'; },
  async toggle(ws){
    if (this.timer) { clearInterval(this.timer); this.timer = null; document.querySelectorAll('#view-watch tr.row').forEach(tr=>tr.style.display=''); const em=document.getElementById('liveEmpty'); if(em) em.textContent=''; this.paint(); return; }
    ga('live_watch_on');
    if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission();
    if (!('Notification' in window)) {
      toast('Thiết bị này không hỗ trợ thông báo đẩy (iPhone/Safari) — hãy giữ tab này mở, bảng lọc vẫn tự cập nhật.');
    } else if (Notification.permission === 'granted') {
      try { new Notification('Khoa Nguyen Signal', {body: 'Trực chiến đã bật — thông báo hoạt động tốt. Có mã bùng nổ sẽ báo ngay tại đây.'}); } catch(e){}
    } else if (Notification.permission === 'denied') {
      toast('THÔNG BÁO ĐANG BỊ CHẶN — bấm ổ khóa cạnh thanh địa chỉ, mở Thông báo: Cho phép, rồi bật lại trực chiến.');
      alert('Thông báo của trang đang bị CHẶN nên cảnh báo sẽ không nổi lên.' + String.fromCharCode(10,10) + 'Cách mở: bấm biểu tượng Ổ KHÓA cạnh thanh địa chỉ, chọn Thông báo: Cho phép, tải lại trang và bật lại Trực chiến.');
    } else {
      toast('Bạn chưa cho phép thông báo — trực chiến vẫn chạy nhưng chỉ hiện trên bảng, không có cảnh báo nổi.');
    }
    this.list = ws.map(r=>({t:r.t, b:r.b, v20:r.v20||0}));
    this.timer = setInterval(()=>this.tick(), 90000);
    this.paint(); this.tick();
  },
  applyFilter(){
    if (!this.timer) return 0;
    let shown = 0;
    document.querySelectorAll('#view-watch tr.row').forEach(tr=>{
      const t = (tr.dataset && tr.dataset.t) ? tr.dataset.t : (tr.cells[0] ? tr.cells[0].textContent.trim() : '');
      const r = byT[t]; const on = r && r._lv != null && r._lv >= 2;
      tr.style.display = on ? '' : 'none'; if (on) shown++;
    });
    let em = document.getElementById('liveEmpty');
    const tb = document.querySelector('#view-watch table');
    if (!em && tb) { em = document.createElement('div'); em.id='liveEmpty'; em.className='mini'; em.style.padding='16px 4px'; tb.parentNode.appendChild(em); }
    if (em) em.textContent = shown ? '' : 'Chưa mã nào trong vùng theo dõi tăng ≥2% — bảng sẽ tự hiện ngay khi có hàng nóng máy. Máy quét vẫn chạy mỗi 90 giây.';
    return shown;
  },
  notify(key, title, body, repeatMs){ notifyPush(key, title, body, repeatMs); },
  async tick(){
    const st = document.getElementById('liveSt');
    if (!this.inSession()) { if (st) st.textContent = 'Ngoài giờ giao dịch — chờ phiên sau (quét tự động 9:00-11:30, 13:00-14:50).'; return; }
    const dk = knDuKhop();
    if (dk) { if (st) st.textContent = dk + ' — bảng giá chỉ có giá dự khớp, chưa khớp thật. Tạm dừng báo, quét lại sau ' + (dk === 'ATO' ? '9:15.' : '14:45.'); return; }
    const now = NOW(); let hot = 0;
    const h = knGioVN().h;
    const elapsed = Math.max(0.08, Math.min(1, (h<11.5 ? (h-9) : (h<13 ? 2.5 : 2.5+(h-13))) / 4.33));
    const one = async m => { try {
      const d = await jget(`https://dchart-api.vndirect.com.vn/dchart/history?symbol=${m.t}&resolution=D&from=${now-86400*7}&to=${now}`);
      const c = d.c||[], v = d.v||[]; if (c.length < 2) return;
      if (new Date((d.t[d.t.length-1] + 7*3600)*1000).toISOString().slice(0,10) !== knGioVN().ngay) return;   // chua co nen hom nay -> c cuoi la hom qua
      const px = c[c.length-1], chg = (px/c[c.length-2]-1)*100;
      const volR = m.v20 ? (v[v.length-1]/elapsed)/m.v20 : 0;
      const rw = byT[m.t]; if (rw) { rw._lv = chg; rw._lvv = volR; }
      const cell = document.getElementById('lv_'+m.t);
      if (cell) { cell.textContent = (chg>=0?'+':'')+chg.toFixed(1)+'%' + (volR>=1.5?' · KL x'+volR.toFixed(1):''); cell.className = chg>=3?'up':(chg<=-2?'down':'mut'); }
      const g = (window.SIGS && window.SIGS.trig && window.SIGS.trig[m.t]) || null;
      if (g && !knDangGiu(m.t) && px >= g[2] && m.v20 && (v[v.length-1]/elapsed) >= g[3]) { hot++; this.notify('L2'+m.t, m.t+' '+(chg>=0?'+':'')+chg.toFixed(1)+'% kèm dòng tiền mạnh', 'Tín hiệu MUA có thể kích hoạt cuối phiên — mở dashboard kiểm tra ngay.', 5*60000); }
      else if (chg >= 4) { hot++; this.notify('W4'+m.t, m.t+' +'+chg.toFixed(1)+'% — NÓNG MÁY', 'Mã trong vùng theo dõi đang tăng tốc mạnh. Canh chặt tới cuối phiên.', 10*60000); }
      else if (chg >= 2) { hot++; this.notify('W2'+m.t, m.t+' +'+chg.toFixed(1)+'% — khởi động', 'Mã trong vùng theo dõi bắt đầu chạy. Để mắt.', 15*60000); }
    } catch(e){} };
    for (let i=0;i<this.list.length;i+=6) await Promise.all(this.list.slice(i,i+6).map(one));
    const shown = this.applyFilter();
    if (st) st.textContent = 'Quét lúc ' + new Date().toTimeString().slice(0,5) + ' — đang lọc trực chiến: ' + shown + ' mã tăng ≥2% / ' + this.list.length + ' mã nền' + (hot ? ' · ' + hot + ' mã nóng' : '');
  }
};
async function pushDataToGitHub(){ /* da chuyen sang may phat hanh rieng */ }
async function maybeAutoPublish(){ /* da chuyen sang may phat hanh rieng */ }
try { const _b = document.getElementById('btnRefresh'); if (_b) _b.style.display = 'none'; } catch(e){}

// ================= KHỞI ĐỘNG =================
(async () => { try { await liveQuote(); mergeLiveDeals(); scanNewSignals(); checkWatchAlerts(); } catch(e){} inits.market(); ensureNotifBanner(); ensureFreshBanner(); retroScanSignals();
  maybeAutoPublish();
})();
// Nhip lam moi gia: 15 giay trong gio giao dich, 120 giay ngoai gio.
// Co TU LUI: hong 3 lan lien tiep -> gian nhip (15->30->60->120s); goi lai duoc -> tu ve 15s.
window.__nhipPhat = 0;      // 0 = dung nhip chuan
window.__loiLienTiep = 0;
(function nhipGia(){
  let trongPhien = false;
  try { trongPhien = liveWatch.inSession(); } catch(e){}
  const chuKyChuan = trongPhien ? 15000 : 120000;
  const chuKy = Math.max(chuKyChuan, window.__nhipPhat || 0);
  setTimeout(async () => {
    /* App chay nen (khoa may, chuyen app khac) -> KHONG hoi gia.
       Bang gia toan thi truong nang ~590KB/lan, hoi khi khong ai xem la dot 4G cua khach.
       Quay lai app thi handler visibilitychange ben duoi cap nhat NGAY, khong phai cho nhip. */
    if (document.visibilityState !== 'visible') { nhipGia(); return; }
    try {
      const oK = await liveQuote();
      if (oK) {
        window.__loiLienTiep = 0; window.__nhipPhat = 0;
        renderTops(); scanNewSignals(); checkWatchAlerts(); renderRecent(); syncLiveBar();
        knHieuSuatTuoi();
        try { if (!window.__dHov) updateDPx(null); } catch(e){}
      } else {
        window.__loiLienTiep++;
        if (window.__loiLienTiep >= 3) window.__nhipPhat = Math.min(120000, (window.__nhipPhat || 15000) * 2);
      }
      maybeAutoPublish();
    } catch(e){}
    nhipGia();
  }, chuKy);
})();
// Ong nuoc nhanh: ma dang mo chi tiet keo nen 1 phut dchart moi 10s (nguon ~realtime)
(function nhipNhanh(){
  setTimeout(async () => {
    try {
      if (Date.now() - (window.__vpsOk||0) < 20000) { nhipNhanh(); return; }
      if (document.visibilityState === 'visible' && liveWatch.inSession() && nenKhopMa() && document.getElementById('proK')) {
        const to = Math.floor(Date.now()/1000);
        const maLuc0 = curT;
        const r = await (await fetch('https://dchart-api.vndirect.com.vn/dchart/history?symbol=' + curT + '&resolution=1&from=' + (to - 8*3600) + '&to=' + to)).json();
        const n = ((r && r.t) || []).length;
        if (n && maLuc0 === curT && nenKhopMa()) {   // doi ma giua chung -> bo ket qua cu
          const row = byT[curT];
          const nb = curOhlc.t.length;
          if (row && row.v20 && nb >= 2 && liveVolOf(curT, curOhlc.t[nb-1]) != null) {
            const p = r.c[n-1];
            let kl = 0; for (let i = 0; i < n; i++) kl += (r.v[i] || 0);
            if (p > 0) { row.p = p; row.chg = +((p / curOhlc.c[nb-2] - 1) * 100).toFixed(2); }
            if (kl > 0) row.vx = +(kl / row.v20).toFixed(6);
            syncLiveBar();
            try { if (!window.__dHov) updateDPx(null); } catch(e){}
          }
        }
      }
    } catch(e){}
    nhipNhanh();
  }, 10000);
})();
// Quay lai tab la cap nhat gia NGAY, khong cho nhip (Chrome dong bang tab nen)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  (async () => {
    try {
      if (await liveQuote()) {
        renderTops(); scanNewSignals(); checkWatchAlerts(); renderRecent(); syncLiveBar();
        knHieuSuatTuoi();
        try { if (!window.__dHov) updateDPx(null); } catch(e){}
      }
    } catch(e){}
  })();
});

// ================= 9. BAI VIET (tab tin & phan tich — doc ngay trong trang) =================
(function addNewsTab(){
  try{
    const nav = document.querySelector('nav');
    if (!nav || document.getElementById('view-news')) return;
    views.push('news');
    const b = document.createElement('button');
    b.className = 'nav-link'; b.dataset.view = 'news'; b.textContent = 'B\u00e0i vi\u1ebft';
    b.onclick = () => showView('news');
    const first = nav.querySelector('button');
    nav.insertBefore(b, first ? first.nextSibling : null);
    const wrap = document.getElementById('view-market').parentElement;
    const d = document.createElement('div');
    d.id = 'view-news'; d.style.display = 'none';
    const css = '<style>'
      +'#newsBody{font-size:16.5px;line-height:1.66;max-width:820px;margin:0 auto}'
      +'#newsBody h1{font-size:25px;line-height:1.32;margin:6px 0 14px}'
      +'#newsBody h2{font-size:19.5px;margin:30px 0 10px}'
      +'#newsBody .meta{font-size:13px;color:var(--muted);margin:8px 0 10px}'
      +'#newsBody .meta .chip{background:#18a34b;color:#fff;font-weight:700;padding:2px 9px;border-radius:99px;font-size:11.5px;margin-right:8px}'
      +'#newsBody .s60{border:1px solid var(--border);border-left:4px solid #18a34b;background:#fff;border-radius:10px;padding:14px 18px;margin:18px 0}'
      +'#newsBody .s60 .t{font-weight:800;font-size:13px;color:#18a34b;margin-bottom:8px}'
      +'#newsBody .s60 ul{margin:0;padding-left:19px}#newsBody .s60 li{margin:6px 0}'
      +'#newsBody figure{margin:18px 0;border:1px solid var(--border);border-radius:10px;overflow:hidden;background:#fff}'
      +'#newsBody figure svg{width:100%;height:auto;display:block}'
      +'#newsBody figcaption{font-size:12.5px;color:var(--muted);padding:8px 14px;border-top:1px solid var(--border)}'
      +'#newsBody table{width:100%;border-collapse:collapse;background:#fff;font-size:15px;margin:14px 0}'
      +'#newsBody th{background:#18a34b;color:#fff;padding:9px 12px;text-align:left;font-size:13.5px}'
      +'#newsBody td{padding:9px 12px;border-bottom:1px solid var(--border)}'
      +'#newsBody tr.hl td{background:#fef2f2;font-weight:700;border-left:3px solid #dc2626}'
      +'#newsBody .g{color:#18a34b;font-weight:700}#newsBody .r{color:#dc2626;font-weight:700}'
      +'#newsBody .pull{border-left:4px solid #18a34b;background:#f0fdf4;border-radius:0 10px 10px 0;padding:12px 18px;margin:18px 0;font-size:17px;font-weight:600}'
      +'#newsBody .note{font-size:13px;color:var(--muted);font-style:italic}'
      +'#newsBody .cta{display:flex;gap:12px;flex-wrap:wrap;margin:24px 0 8px}'
      +'#newsBody .cta a{text-decoration:none;font-weight:700;font-size:15px;padding:11px 20px;border-radius:10px}'
      +'#newsBody .cta .p{background:#18a34b;color:#fff}#newsBody .cta .s{border:1.5px solid #18a34b;color:#128A3E}'
      +'#newsBody .disc{display:none}#newsBody .cta a[href="https://khoakafi.github.io/"],#newsBody .cta a[href="https://khoanguyeninvest.vn/"]{display:none}'
      +'</style>';
    d.innerHTML = css
      + '<div class="card" style="padding:18px 20px" id="newsListCard">'
      + '<div style="font-size:19px;font-weight:800;margin-bottom:4px">B\u00e0i vi\u1ebft & Ph\u00e2n t\u00edch</div>'
      + '<div class="mini" style="margin-bottom:14px">M\u1ed7i ng\u00e0y m\u1ed9t b\u00e0i m\u1ed5 x\u1ebb t\u1eeb d\u1eef li\u1ec7u h\u1ec7 th\u1ed1ng \u2014 T\u1ed5ng h\u1ee3p phi\u00ean \u00b7 H\u1ecdc trend-following \u00b7 Ph\u00e2n t\u00edch s\u1ef1 ki\u1ec7n</div>'
      + '<div id="newsGrid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:16px"></div>'
      + '<div id="newsEmpty" class="mini" style="padding:14px 2px;display:none">Ch\u01b0a c\u00f3 b\u00e0i vi\u1ebft n\u00e0o.</div>'
      + '<div style="margin-top:18px;padding:12px 16px;background:#eef9f1;border:1px solid #bbe6c8;border-radius:10px;font-size:14.5px">\ud83d\udcacvào room Zalo c\u1ee7a Khoa \u0111\u1ec3 nh\u1eadn b\u00e0i s\u1edbm nh\u1ea5t m\u1ed7i ng\u00e0y \u2014 <a href="https://zalo.me/g/ykbtyp974" target="_blank" rel="noopener" style="font-weight:800;color:#128A3E" onclick="try{gtag(String.fromCharCode(101,118,101,110,116),String.fromCharCode(99,116,97,95,122,97,108,111))}catch(e){}">b\u1ea5m v\u00e0o \u0111\u00e2y \u2192</a></div>'
      + '</div>'
      + '<div id="newsReader" style="display:none"><div class="card" style="padding:8px 22px 22px">'
      + '<div style="padding:10px 0 2px"><a href="#" id="newsBack" style="font-size:14px;font-weight:700;color:#128A3E;text-decoration:none" onclick="window.__closeArt();return false">\u2190 T\u1ea5t c\u1ea3 b\u00e0i vi\u1ebft</a></div>'
      + '<div id="newsBody"></div>'
      + '</div></div>';
    const ft = wrap.querySelector('footer');
    wrap.insertBefore(d, ft || null);
    window.__closeArt = function(skipHist){
      document.getElementById('newsReader').style.display = 'none';
      document.getElementById('newsListCard').style.display = '';
      window.scrollTo({top:0});
      if (!skipHist) try{ if (location.pathname.indexOf('/bai-viet/') >= 0) history.replaceState({}, '', '/'); }catch(e){}
    };
    window.addEventListener('popstate', function(){
      const r = document.getElementById('newsReader');
      if (r && r.style.display !== 'none' && location.pathname.indexOf('/bai-viet/') < 0){ window.__closeArt(true); }
    });
    window.__openArt = async function(url, slug){
      try{ url = new URL(url, location.origin + '/').href; }catch(e){}
      try{ ga('view_article', {slug: slug}); }catch(e){}
      const el = document.getElementById('newsBody');
      el.innerHTML = '<div class="mini" style="padding:30px 0">\u0110ang t\u1ea3i b\u00e0i\u2026</div>';
      document.getElementById('newsListCard').style.display = 'none';
      document.getElementById('newsReader').style.display = '';
      window.scrollTo({top:0});
      try{ history.pushState({art:slug}, '', url); }catch(e){}
      try{
        const t = await fetch(url, {cache:'no-store'}).then(r => r.text());
        const doc = new DOMParser().parseFromString(t, 'text/html');
        const m = doc.querySelector('main');
        el.innerHTML = m ? m.innerHTML : 'Kh\u00f4ng t\u1ea3i \u0111\u01b0\u1ee3c b\u00e0i.';
      }catch(e){ el.innerHTML = 'Kh\u00f4ng t\u1ea3i \u0111\u01b0\u1ee3c b\u00e0i \u2014 <a href="'+url+'" target="_blank" rel="noopener">m\u1edf trang b\u00e0i</a>.'; }
    };
    const CATN = {eod:'T\u1ed5ng h\u1ee3p phi\u00ean', hoc:'H\u1ecdc trend-following', nong:'Ph\u00e2n t\u00edch s\u1ef1 ki\u1ec7n'};
    const CATC = {eod:'#2563eb', hoc:'#18a34b', nong:'#18a34b'};
    let loaded = false;
    inits['news'] = async function(){
      if (loaded) return;
      try{
        const idx = await fetch('bai-viet/index.json?_=' + Date.now()).then(r => r.json());
        loaded = true;
        const g = document.getElementById('newsGrid');
        if (!idx.length){ document.getElementById('newsEmpty').style.display = ''; return; }
        g.innerHTML = idx.map(a =>
          '<a href="' + a.url + '" onclick="window.__openArt(' + String.fromCharCode(38,35,51,57,59) + a.url + String.fromCharCode(38,35,51,57,59) + ',' + String.fromCharCode(38,35,51,57,59) + a.slug + String.fromCharCode(38,35,51,57,59) + ');return false" style="text-decoration:none;color:inherit;border:1px solid var(--border);border-radius:12px;overflow:hidden;display:block;background:#fff">'
          + '<img src="' + a.thumb + '" alt="" decoding="async" style="width:100%;aspect-ratio:1200/630;object-fit:cover;display:block;background:#132a44">'
          + '<div style="padding:12px 14px 14px">'
          + '<div style="display:flex;gap:8px;align-items:center;margin-bottom:7px"><span style="font-size:11px;font-weight:700;color:#fff;background:' + (CATC[a.cat] || '#64748b') + ';padding:2px 8px;border-radius:99px">' + (CATN[a.cat] || 'B\u00e0i vi\u1ebft') + '</span><span class="mini">' + a.date + '</span></div>'
          + '<div style="font-weight:800;font-size:15.5px;line-height:1.35;margin-bottom:6px">' + a.title + '</div>'
          + '<div class="mini" style="line-height:1.5">' + a.summary + '</div>'
          + '</div></a>').join('');
      }catch(e){ const ne = document.getElementById('newsEmpty'); if (ne) ne.style.display = ''; }
    };
  }catch(e){}
})();

/* ===== Fund Insight — ma duoc cac quy nam giu nhieu nhat ===== */
(function addFundTab(){
  try{
    const nav = document.querySelector('nav');
    if (!nav || document.getElementById('view-fund')) return;
    views.push('fund');
    const b = document.createElement('button');
    b.className = 'nav-link'; b.dataset.view = 'fund'; b.textContent = 'Fund Insight';
    b.style.display = 'none';   // 25/09/2026 anh Khoa: tam an tab Fund Insight (chua on). Bo dong nay la hien lai.
    b.onclick = () => showView('fund');
    const nb = nav.querySelector('[data-view="detail"]');
    nb ? nav.insertBefore(b, nb) : nav.appendChild(b);
    const host = document.querySelector('.wrap') || document.body;
    const d = document.createElement('div');
    d.id = 'view-fund'; d.style.display = 'none';
    d.innerHTML =
      '<style>#view-fund{--fg:#128A3E;--fr:#E5484D;--fb:#2A78D6;--fi:#1F2937;--fm:#7A828E;--fl:#E8EAEF}'
      + '#view-fund .fiC{border:1px solid var(--fl);border-radius:12px;background:#fff;padding:15px 17px 17px;margin:0 0 12px}'
      + '#view-fund .fiC h3{margin:0 0 3px;font-size:15px;font-weight:800;color:var(--fi)}'
      + '#view-fund .fiS{font-size:12px;color:var(--fm);line-height:1.55;margin:0 0 12px}'
      + '#fiHero{border:1px solid var(--fl);border-radius:12px;background:linear-gradient(180deg,#F6FBF7,#fff);padding:14px 16px 15px;margin:0 0 12px}'
      + '#fiHero .ttl{font-size:19px;font-weight:800;color:var(--fi);letter-spacing:-.3px;line-height:1.25}'
      + '#fiHero .ttl em{font-style:normal;color:var(--fg)}'
      + '#fiHero .sub{font-size:12.5px;color:var(--fm);margin:4px 0 12px;line-height:1.6}'
      + '#fiTop{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:14px;align-items:start}'
      + '@media(max-width:980px){#fiTop{grid-template-columns:1fr}}'
      + '#fiPick{border:1px solid var(--fl);border-radius:10px;background:#fff;overflow:hidden}'
      + '#view-fund .fiPh,#view-fund .fiPr{display:grid;grid-template-columns:minmax(0,1fr) 44px 50px minmax(62px,.85fr) 56px;align-items:center;gap:9px;padding:7px 11px}'
      + '#view-fund .fiPh{font-size:10px;text-transform:uppercase;letter-spacing:.05em;color:var(--fm);font-weight:700;background:#FAFBFC;border-bottom:1px solid var(--fl)}'
      + '#view-fund .fiPr{border-bottom:1px solid #F4F6F8;cursor:pointer;font-size:12.5px}'
      + '#view-fund .fiPr:last-child{border-bottom:0}'
      + '#view-fund .fiPr:hover{background:#F6FBF7}'
      + '#view-fund .fiPn{display:flex;align-items:center;gap:8px;min-width:0}'
      + '#view-fund .fiPn img{width:24px;height:24px;border-radius:5px;object-fit:contain;background:#fff;border:1px solid var(--fl);flex:0 0 auto}'
      + '#view-fund .fiPn b{font-size:13.5px;font-weight:800;color:var(--fi);display:block;line-height:1.25}'
      + '#view-fund .fiPn i{font-style:normal;font-size:10.5px;color:var(--fm);display:block;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
      + '#view-fund .fiPq{text-align:right;font-variant-numeric:tabular-nums;font-weight:700;color:var(--fi)}'
      + '#view-fund .fiPw{text-align:right;font-variant-numeric:tabular-nums;color:var(--fm);font-size:11.5px}'
      + '#view-fund .fiPb{display:flex;align-items:center;gap:7px;min-width:0}'
      + '#view-fund .fiPb .bar{flex:1;height:7px;background:#EDF0F3;border-radius:99px;overflow:hidden;min-width:22px}'
      + '#view-fund .fiPb .bar i{display:block;height:100%;background:var(--fg);border-radius:99px}'
      + '#view-fund .fiPb u{text-decoration:none;font-size:11.5px;font-weight:700;color:var(--fg);font-variant-numeric:tabular-nums;flex:0 0 auto}'
      + '#view-fund .fiPd{text-align:right;font-size:11.5px;font-weight:700;color:var(--fm);font-variant-numeric:tabular-nums}'
      + '@media(max-width:620px){#view-fund .fiPh,#view-fund .fiPr{grid-template-columns:minmax(0,1fr) 36px minmax(50px,.7fr) 52px;gap:7px;padding:7px 9px}#view-fund .fiPh span:nth-child(3),#view-fund .fiPr .fiPw{display:none}#view-fund .fiPn img{width:22px;height:22px}#view-fund .fiPn i{font-size:10px}}'
      + '#fiOdd{display:flex;flex-direction:column;gap:8px}'
      + '#view-fund .fiOd{border:1px solid var(--fl);border-radius:10px;background:#fff;padding:9px 11px}'
      + '#view-fund .fiOd .k{font-size:10px;text-transform:uppercase;letter-spacing:.05em;font-weight:700;color:var(--fm)}'
      + '#view-fund .fiOd .v{font-size:15px;font-weight:800;color:var(--fi);margin:2px 0 3px;line-height:1.25}'
      + '#view-fund .fiOd .d{font-size:11.5px;color:var(--fm);line-height:1.55}'
      + '#view-fund .fiOd.hot{border-color:#F0DBB0;background:#FFFCF5}'
      + '#fiNote{font-size:11.5px;color:var(--fi);line-height:1.55;background:#F3F8F4;border-left:3px solid var(--fg);border-radius:0 7px 7px 0;padding:8px 10px}'
      + '#fiSplit{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:12px}'
      + '@media(max-width:980px){#fiSplit{grid-template-columns:1fr}}'
      + '#view-fund .fiR{display:grid;grid-template-columns:48px 1fr 48px 62px 54px;align-items:center;gap:8px;margin:0 0 6px;font-size:12.5px}'
      + '#view-fund .fiD{text-align:right;font-size:11px;font-weight:700;font-variant-numeric:tabular-nums}'
      + '#view-fund .fiR b{font-weight:700;color:var(--fi)}'
      + '#view-fund .fiK2{height:16px;background:#F1F3F6;border-radius:4px;overflow:hidden}'
      + '#view-fund .fiF{height:100%;border-radius:4px}'
      + '#view-fund .fiV{text-align:right;font-variant-numeric:tabular-nums;font-weight:700;color:var(--fi)}'
      + '#view-fund .fiN{text-align:right;font-size:11px;color:var(--fm)}'
      + '#view-fund .fiK{font-size:12.5px;line-height:1.6;color:var(--fi);background:#F3F8F4;border-left:3px solid var(--fg);border-radius:0 7px 7px 0;padding:8px 11px;margin:12px 0 0}'
      + '#view-fund table{width:100%;border-collapse:collapse;font-size:12.5px}'
      + '#view-fund th{font-size:10.5px;text-transform:uppercase;letter-spacing:.04em;color:var(--fm);font-weight:700;padding:7px 6px;border-bottom:1.5px solid var(--fl);text-align:right;white-space:nowrap}'
      + '#view-fund td{padding:8px 6px;border-bottom:1px solid #F4F6F8;text-align:right;font-variant-numeric:tabular-nums}'
      + '#view-fund tr.sel td{background:#F3F8F4}'
      + '#view-fund th.fiSort{cursor:pointer;-webkit-user-select:none;user-select:none;white-space:nowrap}'
      + '#view-fund th.fiSort:active{color:var(--fi)}'
      + '#view-fund th.fiSort.on{color:var(--fg)}'
      + '#view-fund th.fiSort .fiArr{opacity:.4;font-weight:400}'
      + '#view-fund tr.bm td{background:#FAFBFC}'
      + '#fiPer{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}'
      + '#fiPer button{border:1px solid var(--fl);background:#fff;border-radius:99px;padding:5px 13px;font:600 12px Inter,sans-serif;color:var(--fm);cursor:pointer}'
      + '#fiPer button.on{background:var(--fi);border-color:var(--fi);color:#fff}'
      + '#fiLeg,#view-fund #fiLeg2{display:flex;gap:12px;flex-wrap:wrap;font-size:11.5px;color:var(--fm);margin:9px 0 0}'
      + '#fiLeg span,#view-fund #fiLeg2 span{display:flex;align-items:center;gap:5px}#fiLeg i,#view-fund #fiLeg2 i{width:14px;height:3px;border-radius:2px;display:inline-block}'
      + '</style>'
      + '<div class="card" style="padding:0;border:0;background:none;box-shadow:none">'
      + '<h2 style="margin:0 0 10px">Fund Insight <span class="hint" id="fiMeta">Đang tải…</span></h2>'      + '<div id="fiHero"><div class="ttl" id="fiTtl">—</div><div class="sub" id="fiSubT"></div>'
      + '<div id="fiTop"><div id="fiPick"></div><div id="fiOdd"></div></div></div>'
      + '<div id="fiSplit"><div class="fiC" id="fiRank"></div><div class="fiC" id="fiDetail"></div></div>'
      + '</div>';
    const ftEl = host.querySelector(':scope > footer') || host.querySelector('footer');
    if (ftEl && ftEl.parentElement === host) host.insertBefore(d, ftEl); else host.appendChild(d);

    const PAL = ['#2A78D6','#128A3E','#E5484D','#B45309','#7C3AED','#0E7490'];
    const BM = '#1F2937';
    let loaded = false, F = [], BIG = [], CNT = {}, NAVH = {}, IXH = null, PICK = null, PER = 'navTo36Months', CHART = null;
    let HIST = [], CURKEY = null;

    const jp = async (u, b) => { let er = null;
      for (let a = 0; a < 4; a++) {
        try { const r = await fetch(u, b ? {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(b)} : {});
          if (r.ok) return await r.json(); er = new Error('HTTP ' + r.status); }
        catch(e) { er = e; }
        await new Promise(z => setTimeout(z, 500 * (a + 1)));
      }
      throw er || new Error('fetch fail'); };
    const pool = async (items, n, fn) => { const out = new Array(items.length); let i = 0;
      await Promise.all(Array.from({length:Math.min(n, items.length)}, async () => {
        while (i < items.length) { const k = i++; try { out[k] = await fn(items[k], k); } catch(e) { out[k] = null; } } }));
      return out; };

    const esc = s => String(s==null?'':s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    const nv = v => v == null ? '—' : (v/1e9).toFixed(0);
    const sg = (v, dg) => v == null ? '—' : (v>=0?'+':'') + v.toFixed(dg==null?1:dg) + '%';
    const pc = v => v == null ? '<span style="color:var(--fm)">—</span>' : '<span style="color:' + (v>=0?'var(--fg)':'var(--fr)') + '">' + sg(v) + '</span>';

    inits.fund = async function(){
      if (loaded) return;
      loaded = true;
      const meta = document.getElementById('fiMeta');
      try {
        meta.textContent = 'Đang tải danh sách quỹ…';
        const rows = (await jp('https://api.fmarket.vn/res/products/filter', { types:['NEW_FUND','TRADING_FUND'], issuerIds:[], sortOrder:'DESC', sortField:'annualizedReturn36Months', page:1, pageSize:100, isIpo:false, fundAssetTypes:[], bondRemainPeriods:[], searchField:'', isBuyByReward:false, thirdAppIds:[] })).data.rows;

        meta.textContent = 'Đang tải danh mục ' + rows.length + ' quỹ…';
        const dets = await pool(rows, 3, async f => ({ f, d: (await jp('https://api.fmarket.vn/res/products/' + f.id)).data }));

        let newest = 0;
        F = [];
        dets.forEach(x => {
          if (!x || !x.d) return;
          const hs = (x.d.productTopHoldingList||[]).filter(h => h.type === 'STOCK' && h.stockCode);
          if (!hs.length) return;
          const sv = hs.reduce((s,h)=>s+(h.assetValue||0),0), sp = hs.reduce((s,h)=>s+(h.netAssetPercent||0),0);
          if (!(sp > 0)) return;
          let up = 0; hs.forEach(h => { if (h.updateAt > up) up = h.updateAt; }); if (up > newest) newest = up;
          const c = x.d.productNavChange || {};
          F.push({ id:x.f.id, m:x.f.shortName, ten:(x.f.name||'').replace(/^QU[ỸY]\s+/i,''),
            loai:((x.f.dataFundAssetType||{}).name||'').replace(/^Quỹ\s+/,''),
            asOf: up ? new Date(up).toISOString().slice(0,10) : null,
            nav: sv/sp*100, top: sp,
            r12:c.navTo12Months, r36:c.navTo36Months, r60:c.navTo60Months, r3:c.navTo3Months,
            hold: hs.slice().sort((a,b)=>(b.netAssetPercent||0)-(a.netAssetPercent||0)) });
        });

        CNT = {};
        F.forEach(f => f.hold.forEach(h => { CNT[h.stockCode] = (CNT[h.stockCode]||0)+1; }));

        BIG = F.filter(f => f.nav >= 500e9).sort((a,b)=>(b.r12==null?-999:b.r12)-(a.r12==null?-999:a.r12));
        if (BIG.length < 6) BIG = F.slice().sort((a,b)=>b.nav-a.nav).slice(0,12);

        meta.textContent = 'Đang lấy mốc VN-Index…';
        const to2 = Math.floor(Date.now()/1000) + 86400;
        try { IXH = await (await fetch('https://dchart-api.vndirect.com.vn/dchart/history?symbol=VNINDEX&resolution=D&from=' + (to2-86400*2000) + '&to=' + to2)).json(); } catch(e){ IXH = null; }
        /* Da bo bieu do NAV -> khong prefetch lich su NAV tung quy nua (tiet kiem ~12 request) */

        const z2 = n => (n<10?'0':'')+n;
        const dstr = newest ? (function(){ const t=new Date(newest); return z2(t.getDate())+'/'+z2(t.getMonth()+1)+'/'+t.getFullYear(); })() : '—';
        meta.innerHTML = 'insight từ ' + F.length + ' quỹ mở · nguồn Fmarket';

        CURKEY = newest ? new Date(newest).toISOString().slice(0,7) : null;
        try { HIST = (((await (await fetch('/fund_history.json?cb=' + Date.now(), {cache:'no-store'})).json())||{}).snaps) || []; } catch(e) { HIST = []; }
        try { await luuMoc(); } catch(e){}
        renderHero(); renderPeriods(); renderRank(); pick(BIG[0]);
      } catch(e) {
        /* Mo khoa de lan sau vao tab lai thu lai — truoc day hong 1 lan la hong luon,
           phai tat han app moi vao lai duoc. */
        loaded = false;
        meta.innerHTML = 'Không tải được dữ liệu quỹ · '
          + '<a href="javascript:void 0" onclick="knTaiLaiQuy()" style="color:var(--fg);font-weight:700;text-decoration:underline">Thử lại</a>';
      }
    };
    /* Ca file nam trong IIFE nen onclick ngoai HTML khong thay duoc inits -> phai bac cau qua window */
    window.knTaiLaiQuy = function(){ inits.fund(); };

    function prevSnap(){
      if (!HIST.length || !CURKEY) return null;
      const cu = HIST.filter(s => s && s.key && s.key < CURKEY).sort((a,b) => a.key < b.key ? 1 : -1);
      return cu[0] || null;
    }
    async function luuMoc(){
      const tk = localStorage.getItem('kafi_gh_token');
      if (!tk || !CURKEY || !F.length) return;
      if (HIST.some(s => s && s.key === CURKEY)) return;
      const flag = 'kafi_snap_' + CURKEY;
      if (localStorage.getItem(flag)) return;
      if (window.__kafiSnapTried) return;
      window.__kafiSnapTried = 1;
      const fu = {};
      F.forEach(f => { fu[f.id] = { m: f.m, asOf: f.asOf || null, nav: Math.round(f.nav),
        h: f.hold.map(h => [h.stockCode, +(h.netAssetPercent||0).toFixed(2), Math.round(h.volume||0)]) }; });
      const snap = { key: CURKEY, taken: new Date().toISOString().slice(0,10), n: Object.keys(fu).length, funds: fu };
      const HH = {}; HH['Authoriz' + 'ation'] = 'to' + 'ken ' + tk; HH.Accept = 'application/vnd.github+json';
      const g = await fetch('https://api.github.com/repos/khoakafi/khoakafi.github.io/contents/fund_history.json?ref=main', {headers:HH});
      if (!g.ok) return;
      const gj = await g.json();
      const cur = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(gj.content.replace(/\n/g,'')), c => c.charCodeAt(0))));
      if ((cur.snaps||[]).some(s => s && s.key === CURKEY)) { HIST = cur.snaps; try { localStorage.setItem(flag, '1'); } catch(e){} return; }
      cur.snaps = (cur.snaps||[]).concat([snap]);
      const st = JSON.stringify(cur);
      const u8 = new TextEncoder().encode(st); let bin = '';
      for (let j = 0; j < u8.length; j++) bin += String.fromCharCode(u8[j]);
      const w = await fetch('https://api.github.com/repos/khoakafi/khoakafi.github.io/contents/fund_history.json', {method:'PUT', headers:HH,
        body: JSON.stringify({ message: 'Kho danh muc quy: them moc ' + CURKEY, content: btoa(bin), sha: gj.sha, branch: 'main' })});
      if (w.ok) { HIST = cur.snaps; try { localStorage.setItem(flag, '1'); } catch(e){} }
    }
    function ixRet(days){ if (!IXH || !IXH.c || IXH.c.length < days+2) return null; const c = IXH.c, n = c.length-1; return (c[n]/c[n-days]-1)*100; }

    function renderHero(){
      const bt = byT;
      const SW = {}, SC = {};
      F.forEach(function(f){ f.hold.forEach(function(h){ const k = h.stockCode; if (!k) return;
        SW[k] = (SW[k]||0) + (+h.netAssetPercent||0); SC[k] = (SC[k]||0) + 1; }); });
      const codes = Object.keys(CNT);
      const inW = codes.map(function(k){ return bt[k]; }).filter(function(r){ return r && r.watch; });
      let pk = inW.filter(function(r){ return r.wgrade === 'strong'; });
      if (pk.length < 3) pk = inW.filter(function(r){ return r.wgrade === 'strong'; });
      if (pk.length < 3) pk = inW.slice();
      pk = pk.sort(function(a,b){ return (+b.rs||0) - (+a.rs||0); }).slice(0, 6);

      const mkey = CURKEY || new Date().toISOString().slice(0,7);
      const mth = +mkey.slice(5,7);
      const i12 = ixRet(250);
      const beat = BIG.filter(function(f){ return f.r12 != null && i12 != null && f.r12 > i12; });

      document.getElementById('fiTtl').innerHTML = 'Top pick tháng ' + mth + ' — <em>nơi tiền lớn và tín hiệu gặp nhau</em>';
      document.getElementById('fiSubT').innerHTML = '<b>' + F.length + ' quỹ</b> đang cầm <b>' + codes.length
        + ' mã</b>. Hệ chấm <b>' + inW.length + ' mã</b> trong số đó đang ở vùng chờ mua — đây là những mã khỏe nhất trong nhóm giao nhau.';

      const pel = document.getElementById('fiPick');
      pel.innerHTML = '<div class="fiPh"><span>Mã</span><span style="text-align:right">Quỹ cầm</span>'
        + '<span style="text-align:right">Tỷ trọng</span><span>Sức mạnh giá</span><span style="text-align:right">Cách đỉnh</span></div>'
        + (pk.length ? pk.map(function(r){
            const k = r.t, nq = CNT[k]||0, w = SC[k] ? SW[k]/SC[k] : 0, rs = Math.round(+r.rs||0);
            const dh = (r.dHi == null) ? null : +r.dHi;
            const near = (dh != null && Math.abs(dh) <= 10);
            const gp = (r.p == null) ? '' : (+r.p).toFixed(2);
            const gc = (r.chg == null) ? null : +r.chg;
            const gcs = (gc == null) ? '' : '<span style="color:' + (gc >= 0 ? 'var(--fg)' : 'var(--fr)') + '">'
              + (gc >= 0 ? '+' : '') + gc.toFixed(2) + '%</span>';
            return '<div class="fiPr" data-t="' + esc(k) + '">'
              + '<span class="fiPn"><img src="https://cdn.simplize.vn/simplizevn/logo/' + esc(k) + '.jpeg" onerror="this.style.visibility=\'hidden\'" alt="">'
              + '<span style="min-width:0"><b>' + esc(k) + '</b><i>' + gp + (gcs ? ' · ' + gcs : '') + '</i></span></span>'
              + '<span class="fiPq">' + nq + '</span>'
              + '<span class="fiPw">' + w.toFixed(1) + '%</span>'
              + '<span class="fiPb"><span class="bar"><i style="width:' + Math.max(3, Math.min(100, rs)) + '%"></i></span><u>' + rs + '</u></span>'
              + '<span class="fiPd"' + (near ? ' style="color:var(--fg)"' : '') + '>' + (dh == null ? '—' : dh.toFixed(1) + '%') + '</span></div>';
          }).join('')
          : '<div style="padding:16px 12px;font-size:12.5px;color:var(--fm)">Chưa có mã nào vừa được quỹ cầm vừa ở vùng chờ mua.</div>');
      pel.onclick = function(e){ const r = e.target.closest('.fiPr'); if (r && window.openDetail) window.openDetail(r.dataset.t); };

      const kt = codes.slice().sort(function(a,b){ return (CNT[b]||0)-(CNT[a]||0); }).slice(0,10)
        .map(function(k){ return bt[k]; }).filter(Boolean)
        .sort(function(a,b){ return (+a.rs||0)-(+b.rs||0); })[0];
      const kh = codes.map(function(k){ return bt[k]; }).filter(Boolean)
        .sort(function(a,b){ return (+b.rs||0)-(+a.rs||0); })[0];
      const t3 = codes.slice().sort(function(a,b){ return (CNT[b]||0)-(CNT[a]||0); }).slice(0,3);

      const cards = [];
      if (kt) cards.push(['hot','Đám đông đang kẹt', esc(kt.t) + ' · ' + (CNT[kt.t]||0) + ' quỹ',
        'Nằm trong nhóm mã được quỹ cầm nhiều nhất, nhưng sức mạnh giá chỉ ' + Math.round(+kt.rs||0)
        + '/99 và còn cách đỉnh ' + (kt.dHi == null ? '—' : Math.abs(+kt.dHi).toFixed(1) + '%')
        + '. Tiền lớn vào sớm chưa chắc là đúng thời điểm.']);
      if (kh) cards.push(['','Khỏe nhất trong rổ quỹ', esc(kh.t) + ' · ' + Math.round(+kh.rs||0) + '/99',
        (CNT[kh.t]||0) + ' quỹ đang cầm' + (kh.watch ? ', và hệ đã đưa vào vùng theo dõi.' : ', nhưng hệ chưa đưa vào vùng theo dõi.')]);
      cards.push(['','Được quỹ cầm nhiều nhất', t3.map(function(k){ return esc(k) + ' · ' + (CNT[k]||0); }).join(' &nbsp; '),
        'Số quỹ đang nắm trong ' + F.length + ' quỹ — nơi tiền tổ chức đứng đông nhất thị trường.']);

      document.getElementById('fiOdd').innerHTML = cards.map(function(c){
          return '<div class="fiOd' + (c[0] ? ' ' + c[0] : '') + '"><div class="k">' + c[1] + '</div><div class="v">'
            + c[2] + '</div><div class="d">' + c[3] + '</div></div>'; }).join('')
        + '<div id="fiNote">' + (i12 == null ? '' : '<b>' + beat.length + '/' + BIG.length
          + ' quỹ lớn</b> vượt được VN-Index 12 tháng (chỉ số ' + sg(i12) + '). ')
        + 'Bảng xếp hạng và danh mục từng quỹ ở ngay bên dưới.</div>';
    }

    function renderPeriods(){
      const P = [['navTo12Months','1 năm',365],['navTo36Months','3 năm',1095],['navTo60Months','5 năm',1825],['navToBeginning','Tất cả',99999]];
      if (!document.getElementById('fiPer')) return;   // da bo bieu do NAV
      document.getElementById('fiPer').innerHTML = P.map(p => '<button data-p="' + p[0] + '" data-d="' + p[2] + '"' + (p[0]===PER?' class="on"':'') + '>' + p[1] + '</button>').join('');
      document.getElementById('fiPer').onclick = e => { const bt = e.target.closest('button'); if (!bt) return; PER = bt.dataset.p; renderPeriods(); drawChart(); };
    }

    function seriesOf(f, days){
      const a = NAVH[f.id] || []; if (!a.length) return null;
      const lim = days >= 99999 ? 0 : Date.now() - days * 86400000;
      const cut = a.filter(x => Date.parse(x.navDate + 'T00:00:00Z') >= lim);
      if (cut.length < 3) return null;
      const b0 = cut[0].nav; if (!b0) return null;
      return cut.map(x => ({ x: Date.parse(x.navDate + 'T00:00:00Z'), y: +((x.nav/b0-1)*100).toFixed(2) }));
    }

    function drawChart(){
      const el = document.getElementById('fiCanvas'); if (!el || !window.Chart) return;   // da bo bieu do NAV
      const days = +(document.querySelector('#fiPer button.on')||{dataset:{d:750}}).dataset.d;
      const sel = [];
      if (PICK) sel.push(PICK);
      BIG.forEach(f => { if (sel.length < 5 && !sel.some(x=>x.id===f.id)) sel.push(f); });
      const ds = [];
      sel.forEach((f, i) => { const s = seriesOf(f, days); if (s) ds.push({ label: f.m, data: s, borderColor: PAL[i % PAL.length], backgroundColor: PAL[i % PAL.length], borderWidth: (PICK && f.id===PICK.id) ? 2.6 : 1.7, pointRadius: 0, tension: .18, order: 2 }); });
      if (IXH && IXH.c && IXH.t) {
        const lim2 = days >= 99999 ? 0 : Math.floor((Date.now() - days * 86400000) / 1000);
        let st = 0; while (st < IXH.t.length - 2 && IXH.t[st] < lim2) st++;
        const b0 = IXH.c[st];
        if (b0) ds.push({ label: 'VN-Index', borderColor: BM, backgroundColor: BM, borderWidth: 2.2, borderDash: [5,4], pointRadius: 0, tension: .18, order: 1,
          data: IXH.c.slice(st).map((v,k) => ({ x: IXH.t[st+k]*1000, y: +((v/b0-1)*100).toFixed(2) })) });
      }
      try { if (CHART) CHART.destroy(); } catch(e){}
      CHART = new Chart(el.getContext('2d'), {
        type: 'line',
        data: { datasets: ds },
        options: { responsive: true, maintainAspectRatio: false, animation: false,
          interaction: { mode: 'index', intersect: false },
          plugins: { legend: { display: false },
            tooltip: { callbacks: { title: it => { if (!it || !it.length) return ''; const dd = new Date(it[0].parsed.x); const z = n => (n<10?'0':'')+n; return z(dd.getUTCDate())+'/'+z(dd.getUTCMonth()+1)+'/'+dd.getUTCFullYear(); }, label: c => c.dataset.label + ': ' + (c.parsed.y>=0?'+':'') + c.parsed.y.toFixed(1) + '%' } } },
          scales: { x: { type: 'linear', bounds: 'data', ticks: { color:'#7A828E', maxTicksLimit: 8, autoSkip: true, font:{size:10.5}, callback: v => { const dd = new Date(v); const z = n => (n<10?'0':'')+n; return z(dd.getUTCMonth()+1)+'/'+dd.getUTCFullYear(); } }, grid: { display:false } },
                   y: { ticks: { color:'#7A828E', font:{size:10.5}, callback: v => (v>=0?'+':'')+v+'%' }, grid: { color:'#F1F3F6' } } } }
      });
      document.getElementById('fiLeg').innerHTML = ds.map(x => '<span><i style="background:' + x.borderColor + (x.borderDash?';height:0;border-top:3px dashed '+BM:'') + '"></i>' + esc(x.label) + '</span>').join('');
      const nm = ds.length - (IXH?1:0);
      document.getElementById('fiChartS').textContent = 'Cùng xuất phát từ 0% — đường nào lên cao hơn là quỹ đó lãi nhiều hơn. Nét đứt đậm là VN-Index. Đang vẽ ' + nm + ' quỹ.';
    }

    /* Sap xep bang xep hang quy: bam tieu de cot NAV / 12 thang / 3 nam / 5 nam */
    let RK = { k: 'r12', d: -1 };
    window.fiSortRank = k => { if (RK.k === k) RK.d = -RK.d; else RK = { k, d: (k === 'm' ? 1 : -1) }; renderRank(); };

    function renderRank(){
      const i12 = ixRet(250), i3 = ixRet(63);
      const LOW = -1e9;
      const sorted = BIG.slice().sort((a, b) => {
        if (RK.k === 'm') return RK.d * String(a.m || '').localeCompare(String(b.m || ''), 'vi');
        const x = a[RK.k] == null ? LOW : a[RK.k];
        const y = b[RK.k] == null ? LOW : b[RK.k];
        return RK.d * (x - y);
      });
      const SORTABLE = [['m', 'Quỹ', 1], ['nav', 'NAV (tỷ)', 0], ['r12', '12 tháng', 0], ['r36', '3 năm', 0], ['r60', '5 năm', 0]];
      const th = SORTABLE.map(c => '<th' + (c[2] ? ' style="text-align:left"' : '') + ' class="fiSort' + (RK.k === c[0] ? ' on' : '')
        + '" onclick="event.stopPropagation();fiSortRank(\'' + c[0] + '\')">' + c[1]
        + (RK.k === c[0] ? (RK.d > 0 ? ' ▲' : ' ▼') : ' <span class="fiArr">⇅</span>') + '</th>').join('');
      const row = (f, i) => '<tr class="row' + (PICK && f.id===PICK.id ? ' sel' : '') + '" data-id="' + f.id + '" style="cursor:pointer">'
        + '<td style="text-align:left;color:var(--fm)">' + (i+1) + '</td>'
        + '<td style="text-align:left"><b>' + esc(f.m) + '</b><br><span class="mini">' + esc(f.loai) + '</span></td>'
        + '<td>' + nv(f.nav) + '</td><td>' + pc(f.r12) + '</td><td>' + pc(f.r36) + '</td><td>' + pc(f.r60) + '</td></tr>';
      const bmRow = '<tr class="bm"><td style="text-align:left;color:var(--fm)">—</td><td style="text-align:left"><b>VN-Index</b><br><span class="mini">mốc thị trường</span></td><td class="mini">—</td><td><b>' + pc(i12) + '</b></td><td class="mini">—</td><td class="mini">—</td></tr>';
      /* Chi chen VN-Index dung vi tri khi dang xep theo 12 thang giam dan;
         cac kieu sap xep khac thi ghim len dau lam moc doi chieu. */
      const inline = (RK.k === 'r12' && RK.d === -1);
      let out = '<h3>Bảng xếp hạng quỹ lớn</h3><p class="fiS">Bấm tiêu đề cột để sắp xếp · bấm một quỹ để soi danh mục.</p>'
        + '<div style="overflow:auto"><table><tbody><tr><th style="text-align:left">#</th>' + th + '</tr>';
      if (!inline && i12 != null) out += bmRow;
      let done = false;
      sorted.forEach((f, i) => {
        if (inline && !done && i12 != null && (f.r12 == null || f.r12 < i12)) { done = true; out += bmRow; }
        out += row(f, i);
      });
      if (inline && !done && i12 != null) out += bmRow;
      out += '</tbody></table></div>';
      const el = document.getElementById('fiRank');
      el.innerHTML = out;
      el.onclick = e => { const tr = e.target.closest('tr[data-id]'); if (!tr) return; const f = BIG.find(x => String(x.id) === tr.dataset.id); if (f) pick(f); };
    }

    async function pick(f){
      if (!f) return;
      PICK = f;
      renderRank(); drawChart();
      if (document.getElementById('fiCanvas') && !(NAVH[f.id] || []).length) { try { NAVH[f.id] = (await jp('https://api.fmarket.vn/res/product/get-nav-history', {isAllData:0, productId:f.id, navPeriod:'navToBeginning'})).data || []; drawChart(); } catch(e){} }
      const H = f.hold.slice(0, 10);
      const hmax = H[0] ? (H[0].netAssetPercent||1) : 1;
      const rare = H.filter(h => (CNT[h.stockCode]||0) <= 4);
      const inSys = H.filter(h => byT[h.stockCode]);
      const onWatch = H.filter(h => (byT[h.stockCode]||{}).watch).map(h => h.stockCode);
      const avgCrowd = H.length ? H.reduce((s,h)=>s+(CNT[h.stockCode]||0),0)/H.length : 0;
      const ps = prevSnap();
      const pf = (ps && ps.funds) ? ps.funds[f.id] : null;
      const pm = {}; if (pf) (pf.h||[]).forEach(x => { pm[x[0]] = { p: x[1], v: x[2] }; });
      const rows = H.map(h => {
        const n = CNT[h.stockCode]||0, w = (h.netAssetPercent||0)/hmax*100;
        const col = n <= 4 ? 'var(--fb)' : 'var(--fg)';
        let dt = '', dc = 'var(--fm)';
        if (pf) { const pr = pm[h.stockCode];
          if (!pr) { dt = 'mới'; dc = 'var(--fb)'; }
          else if (pr.v > 0 && h.volume) { const ch = (h.volume/pr.v - 1) * 100;
            if (ch >= 3) { dt = '▲' + ch.toFixed(0) + '%'; dc = 'var(--fg)'; }
            else if (ch <= -3) { dt = '▼' + Math.abs(ch).toFixed(0) + '%'; dc = 'var(--fr)'; }
            else { dt = 'giữ'; } } }
        return '<div class="fiR"><b>' + esc(h.stockCode) + '</b>'
          + '<div class="fiK2"><div class="fiF" style="width:' + w.toFixed(1) + '%;background:' + col + '"></div></div>'
          + '<span class="fiV">' + (h.netAssetPercent||0).toFixed(1) + '%</span>'
          + '<span class="fiD" style="color:' + dc + '">' + dt + '</span>'
          + '<span class="fiN">' + n + ' quỹ</span></div>'; }).join('');
      const moi = pf ? H.filter(h => !pm[h.stockCode]).map(h => h.stockCode) : [];
      const banSach = pf ? (pf.h||[]).map(x => x[0]).filter(c => !H.some(h => h.stockCode === c)) : [];
      document.getElementById('fiDetail').innerHTML =
        '<h3>' + esc(f.m) + ' <span style="font-weight:600;color:var(--fm);font-size:12px">' + esc(f.ten.slice(0,42)) + '</span></h3>'
        + '<p class="fiS">Quy mô <b>' + nv(f.nav) + ' tỷ</b> · 12 tháng ' + sg(f.r12) + ' · 10 mã nặng nhất chiếm <b>' + f.top.toFixed(0) + '%</b> tài sản</p>'
        + rows
        + '<div id="fiLeg2" style="margin:10px 0 0"><span><i style="background:var(--fb)"></i>đặt cược riêng — từ 4 quỹ trở xuống cùng cầm</span><span><i style="background:var(--fg)"></i>đồng thuận đám đông</span></div>'
        + '<div class="fiK">' + (rare.length
            ? '<b>' + esc(f.m) + ' dám khác đám đông ở ' + rare.length + ' mã:</b> ' + esc(rare.map(h=>h.stockCode + ' (' + (CNT[h.stockCode]||0) + ' quỹ)').join(', ')) + '. Trung bình mỗi mã họ cầm có ' + avgCrowd.toFixed(0) + ' quỹ khác cùng nắm.'
            : 'Danh mục bám sát đồng thuận thị trường — trung bình mỗi mã có ' + avgCrowd.toFixed(0) + ' quỹ khác cùng nắm, không có vị thế đi riêng.')
          + ' ' + inSys.length + '/' + H.length + ' mã nằm trong rổ theo dõi của hệ'
          + (onWatch.length ? ', trong đó <b>' + esc(onWatch.join(', ')) + '</b> đang ở vùng chờ mua.' : '.') + '</div>'
        + '<div class="fiK" style="background:#F5F7FA;border-left-color:#7A828E">' + (pf
            ? 'So với kỳ công bố ' + esc(ps.key) + ': '
              + (moi.length ? '<b>mới mua ' + esc(moi.join(', ')) + '</b>. ' : '')
              + (banSach.length ? '<b>đã bán hết ' + esc(banSach.join(', ')) + '</b>. ' : '')
              + (!moi.length && !banSach.length ? 'không đổi danh sách mã. ' : '')
              + 'Mũi tên bên phải là mức tăng giảm số lượng cổ phiếu nắm giữ.'
            : 'Kho lịch sử danh mục bắt đầu ghi từ kỳ ' + esc(CURKEY || '') + '. Sang kỳ công bố sau, chỗ này sẽ hiện quỹ mua thêm hay bán bớt mã nào.') + '</div>';
    }
  }catch(e){}
})();

/* ===== KN: cầu nối cho vỏ app (app-shell.js) — CHỈ ĐỌC, không đổi logic web.
   Các biến let/const ở đầu file không nằm trên window, nên vỏ app không với tới
   được; gom lại đây một chỗ. Getter để luôn đọc giá trị mới nhất. ===== */
window.KN = {
  ROWS, byT, XROW, api, jget, fmt, pct, cls, BRD,
  get SUM(){ return SUM; },
  LB_SECTORS, LB_BANDS, lbBand, lbLoad,
  get lbScores(){ return lbScores; }, get lbKhoa(){ return lbKhoa; }, get lbLoading(){ return lbLoading; }, get lbStamp(){ return lbStamp; },
  SEC_GROUPS, drawSec, get secCache(){ return secCache; }, get secGrp(){ return secGrp; }, set secGrp(v){ secGrp = v; },
  BSTAR, bstarDeals, bstarRecent, bstarCurve, bstarGia, bstarNgayVN, bstarY0, knHieuSuatTuoi, knBuyOf,
  knKhoaPhien, KN_MOC_LB, KN_MOC_SEC, knDocCache, knGhiCache,
  get curT(){ return curT; }, get curOhlc(){ return curOhlc; }, get proOh(){ return proOh; }, get curMarkers(){ return curMarkers; },
  get proChart(){ return proChart; }, get proVolChart(){ return proVolChart; }, get proLoadedFor(){ return proLoadedFor; },
  inits, showView, loadDetail, renderSigTab, loadRecs, loadTinTuc, computeTPN
};
})();


/* [UI] 20260729c — ghim name tag + nut Zalo o day man hinh */
function pinNameBar(){
  var f=document.querySelector('footer'); if(!f) return false;
  var rows=[].slice.call(f.querySelectorAll('div')).filter(function(d){
    return d.textContent.indexOf('Gi\u00e1m \u0111\u1ed1c')>-1 && d.textContent.indexOf('KAFI')>-1 && d.children.length<8;});
  var row=rows[rows.length-1]; if(!row) return false;
  var bar=document.getElementById('nameBar');
  if(!bar){bar=document.createElement('div'); bar.id='nameBar'; document.body.appendChild(bar);}
  if(row.parentElement!==bar){ bar.innerHTML=''; bar.appendChild(row); }
  if(!bar.querySelector('a.nbz')){
    var z=document.createElement('a');
    z.className='nbz'; z.target='_blank'; z.rel='noopener';
    z.href='https://zalo.me/g/ykbtyp974';
    z.textContent='T\u01b0 v\u1ea5n qua Zalo \u2192';
    z.addEventListener('click',function(){try{gtag('event','cta_zalo',{from:'namebar'})}catch(e){}});
    bar.appendChild(z);
  }
  return true;
}
(function(){
  function tick(){ var n=0; var t=setInterval(function(){ if(pinNameBar()||++n>80) clearInterval(t); },250); }
  function watch(){ try{ var f=document.querySelector('footer'); if(f) new MutationObserver(function(){ pinNameBar(); }).observe(f,{childList:true,subtree:true}); }catch(e){} }
  if(document.readyState==='loading'){ document.addEventListener('DOMContentLoaded',function(){ tick(); watch(); }); }
  else { tick(); watch(); }
})();

/* [UI] 20260729d — deep link ?art= : link chia se mo trong dashboard */
(function(){
 var m=location.search.match(/[?&]art=([^&]+)/); if(!m) return;
 var slug=decodeURIComponent(m[1]);
 function goNews(){
  var els=[].slice.call(document.querySelectorAll('a,button,div,span'));
  for(var i=0;i<els.length;i++){ if(els[i].children.length===0 && els[i].textContent.trim()==='B\u00e0i vi\u1ebft'){ els[i].click(); return true; } }
  return false;
 }
 function run(){
  var n=0;
  var t=setInterval(function(){
   n++;
   if(typeof window.__openArt!=='function'){ if(n>160) clearInterval(t); return; }
   clearInterval(t); goNews();
   fetch('bai-viet/index.json?cb='+Date.now(),{cache:'no-store'}).then(function(r){return r.json();}).then(function(j){
    var arr=Array.isArray(j)?j:(j.items||j.articles||[]); var it=null;
    for(var i=0;i<arr.length;i++){ if(arr[i].slug===slug){ it=arr[i]; break; } }
    if(!it) return;
    setTimeout(function(){ try{ window.__openArt(it.url); }catch(e){} },450);
   }).catch(function(){});
  },250);
 }
 if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',run); else run();
})();


/* ===== __FBX: khung chi tiet ma tran man hinh + tab Tai chinh (31/08/2026) ===== */
(function(){
  try{
    var st = document.createElement('style'); st.id = 'knFbx';
    st.textContent =
      /* KHONG con ep trang Chi tiet thanh khung cao co dinh overflow:hidden.
         Khoi Tai chinh gio nam trong the (ngay duoi chart) nhu ban cu; neu van
         ep khung thi no tranh cho voi chart -> chart bi bop, chu de len nhau.
         Chart dung chieu cao inline (360 + 145) va trang cuon binh thuong. */
      '#proK{position:relative}'
    + '#dPanel{overflow-y:auto}'
    + '#dTpn{margin-left:0 !important;margin-bottom:10px}'
    + '#dTpn > div{justify-content:flex-start !important}'
    + '#dTpn .tag{background:#F5FBF7 !important;color:#18A34B !important;border:1px solid #CDE9D8}'
    + '#dTpn .mini{max-width:100% !important}'
    + '#finFull{margin-top:14px !important}';
    document.head.appendChild(st);
  }catch(e){}
  function __fbxFit(){
    try{
      /* Go bo chieu cao co dinh ban cu tung dat vao (neu con sot lai) */
      var vd = document.getElementById('view-detail');
      if (vd && vd.style.height) vd.style.height = '';
      __chartTranMan();
      __perfTranMan();
    }catch(e){}
  }

  /* Chart gia + khoi luong phu het chieu cao man hinh (chi tren WEB may tinh).
     App dien thoai co chieu cao rieng dat bang !important trong app-shell.js
     nen ham nay khong dung toi app. */
  function __chartTranMan(){
    try{
      if (document.documentElement.classList.contains('kn-app')) return;
      var px = document.getElementById('proPx'), vol = document.getElementById('proVolPane');
      var k  = document.getElementById('proK');
      if (!px || !vol || !k || px.offsetParent === null) return;
      var dinh = k.getBoundingClientRect().top + window.scrollY;   // vi tri chart trong trang
      var CHAN = 66;                                               // chua dai lien he ghim duoi
      var tong = Math.max(430, Math.round(window.innerHeight - dinh - CHAN));
      var rsH = window.__knRsiH ? window.__knRsiH() : 0;
      var hPx  = Math.round(tong * 0.74) - rsH, hVol = tong - hPx - rsH;
      px.dataset.knTm = '1';
      /* Do lai moi nhip va chi sua khi lech >6px: lan dau chart duoc dung truoc
         khi dai watchlist ve xong nen vi tri con xe dich; cach nay tu chinh lai. */
      if (Math.abs(parseFloat(px.style.height || 0) - hPx) > 6){
        px.style.height = hPx + 'px';
        vol.style.height = hVol + 'px';
        var lg = document.getElementById('proVolLegend');
        if (lg) lg.style.top = (hPx + 6) + 'px';
        var pn = document.getElementById('dPanel');
        if (pn) pn.style.maxHeight = (tong + 46) + 'px';
        try { window.dispatchEvent(new Event('resize')); } catch(e){}
        /* doi chieu cao xong thi vi tri chart co the xe dich -> do lai ngay
           khung hinh ke tiep, khong cho toi nhip 1,2 giay (tranh giat 1 nhip) */
        if (!__tmLai){ __tmLai = 1; requestAnimationFrame(function(){ __tmLai = 0; __chartTranMan(); }); }
      }
    }catch(e){}
  }
  var __tmLai = 0;
  window.__knTranMan = __chartTranMan;
  /* Mo mot ma -> chart duoc dung lai tu dau, canh lai ngay thay vi doi nhip */
  try {
    var __od = window.openDetail;
    if (typeof __od === 'function') window.openDetail = function(){
      var r = __od.apply(this, arguments);
      for (var i = 1; i <= 8; i++) setTimeout(__chartTranMan, i * 220);
      return r;
    };
  } catch(e){}
  /* Tab Hieu suat: chart hieu suat cung phu het chieu cao man hinh, nho do the
     ben phai (danh sach deal) duoc keo dai theo -> khong con mang trong o duoi. */
  function __perfTranMan(){
    try{
      if (document.documentElement.classList.contains('kn-app')) return;
      var vm = document.getElementById('view-market');
      if (!vm || vm.style.display === 'none' || vm.offsetParent === null) return;
      var cv = document.getElementById('cvPerf'); if (!cv) return;
      var box = cv.parentElement; if (!box) return;
      var dinh = box.getBoundingClientRect().top + window.scrollY;
      var CHAN = 66;
      /* Chart nam ngay man hinh dau -> keo cho het man hinh. Tu khi co phan gioi
         thieu o tren, no nam duoi nep gap: luc do do bang mot man hinh tru thanh
         dieu huong + tieu de the, khach cuon toi la vua khung hinh. */
      var h = (dinh < window.innerHeight * 0.55)
        ? Math.round(window.innerHeight - dinh - CHAN)
        : Math.round(window.innerHeight - 196);
      h = Math.max(430, h);
      if (Math.abs(parseFloat(box.style.height || 0) - h) > 6){
        box.style.height = h + 'px';
        try { if (typeof perfChart !== 'undefined' && perfChart) perfChart.resize(); } catch(e){}
        try { window.dispatchEvent(new Event('resize')); } catch(e){}
      }
    }catch(e){}
  }
  /* Tab So sanh: bieu do P/B keo xuong sat thanh ten ghim o day man hinh.
     Truoc day chieu cao la calc(100vh - 285px), cong them dem duoi the + footer
     rong + padding cho thanh ghim -> con mot mang trang ~60px ngay tren dong
     "Nguyen Ngoc Anh Khoa - Giam doc Tu van Dau tu". Khi vua man hinh thi bat
     class knFit de bo cac khoang dem do, khong vua thi tra lai nhu cu. */
  function __cmpTranMan(){
    try{
      var body = document.body;
      var tat = function(){ if (body) body.classList.remove('knFit'); };
      if (document.documentElement.classList.contains('kn-app')) return tat();
      var vc = document.getElementById('view-compare');
      if (!vc || vc.style.display === 'none' || vc.offsetParent === null) return tat();
      var cv = document.getElementById('cvSec'); if (!cv) return tat();
      var box = cv.parentElement; if (!box) return tat();
      var nb = document.getElementById('nameBar');
      if (!nb || getComputedStyle(nb).position !== 'fixed') return tat();   // che do app: thanh ten nam trong luong
      var caoTen = Math.round(nb.getBoundingClientRect().height);
      var dinh = box.getBoundingClientRect().top + window.scrollY;
      var h = Math.round(window.innerHeight - dinh - caoTen - 28);  // 10 khe ho + 18 dem duoi the
      if (h < 420) { tat(); h = 420; } else body.classList.add('knFit');
      var cu = parseFloat(box.style.height);
      if (!(Math.abs(cu - h) <= 4)){
        box.style.height = h + 'px';
        try { var ch = (window.Chart && Chart.getChart) ? Chart.getChart(cv) : null; if (ch) ch.resize(); } catch(e){}
      }
    }catch(e){}
  }
  window.__knCmpFit = __cmpTranMan;
  addEventListener('resize', function(){ __chartTranMan(); __perfTranMan(); __cmpTranMan(); });
  window.__knFbxMove = function(){ __fbxMove(); };
  function __fbxMove(){
    try{
      /* Tai chinh tro lai thanh mot khoi RONG NGANG nam duoi chart (nhu ban cu).
         Nhet no vao thanh ben phai 360px lam so lieu nho qua, doc khong ra. */
      var ff = document.getElementById('finFull'), fl = document.getElementById('dFlex');
      if (ff && fl && fl.parentElement && ff.previousElementSibling !== fl)
        fl.parentElement.insertBefore(ff, fl.nextSibling);
      var tp = document.getElementById('dTpn'), ov = document.getElementById('tab-ov');
      if (tp && ov && tp.parentElement !== ov) ov.insertBefore(tp, ov.firstChild);
    }catch(e){}
  }
  window.__finTab = function(){        /* giu lai cho ma cu goi, khong con tab Tai chinh */
    __fbxMove();
    try{ window.dispatchEvent(new Event('resize')); }catch(e){}
    // Chart.js ve khi tab con an -> canvas 0px; mo tab thi ve lai
    setTimeout(function(){
      try{
        var bx = document.getElementById('tab-fin'); if (!bx) return;
        var cs = bx.querySelectorAll('canvas');
        for (var i = 0; i < cs.length; i++){
          try{ var ch = window.Chart && window.Chart.getChart ? window.Chart.getChart(cs[i]) : null; if (ch) ch.resize(); }catch(e2){}
        }
      }catch(e){}
    }, 220);
  };
  window.addEventListener('resize', __fbxFit);
  setTimeout(function(){ __fbxMove(); __fbxFit(); __cmpTranMan(); }, 600);
  setInterval(function(){ __fbxMove(); __fbxFit(); __cmpTranMan(); }, 1200);
})();

/* ===== __HH: tab Hang hoa (thay tab Bai viet) + chart hang hoa mo thang trong Chi tiet ma ===== */
(function(){
  function meta(t){ try{ return (window.HH && window.HH.meta && window.HH.meta[t]) || null; }catch(e){ return null; } }
  const ORD_HH=['CL','BZ','CRACK','COAL','IRON','HRC','FRGT','RUBB','UREA'];
  const ORD_CS=['VNI','DJI','NI225','GOLD','DXY','USDVND','US10Y','VN10Y','FED'];
  const LIVE={VNI:1,DJI:1,NI225:1,DXY:1,USDVND:1,US10Y:1,VN10Y:1,FED:1};
  let Q={};
  const nf=(v,d)=>v==null?'—':(+v).toLocaleString('vi-VN',{minimumFractionDigits:d,maximumFractionDigits:d});
  function dc(v){ v=Math.abs(v||0); return v>=10000?0:(v>=1000?2:(v>=1?2:4)); }
  function perf(k){ const H=window.HH, b=(H&&H.bars)?H.bars[k]:null; if(!b||b.length<2) return {};
    const c=b[b.length-1][4], at=n=>{const i=b.length-1-n; return i>=0?b[i][4]:null;};
    const yr=new Date(b[b.length-1][0]*1000).getUTCFullYear(); let f=null;
    for(const r of b){ if(new Date(r[0]*1000).getUTCFullYear()===yr){ f=r[4]; break; } }
    const p=a=>a?((c/a-1)*100):null;
    return { c:c, prev:at(1), d:p(at(1)), w:p(at(5)), m:p(at(21)), y:p(f) }; }
  function cell(v,pct){ if(v==null) return '<td class="mini">—</td>';
    const col=v>0?'#18A34B':(v<0?'#F23645':'#7A828E'), s=v>0?'+':(v<0?'−':'');
    return '<td style="color:'+col+';font-weight:600">'+s+(pct?Math.abs(v).toFixed(2)+'%':nf(Math.abs(v),Math.abs(v)>=100?0:2))+'</td>'; }
  function rows(list){ return list.map(function(k){ const m=meta(k); if(!m) return '';
      const q=Q[m.tv]||null, P=perf(k);
      const px=q?q[0]:P.c, ab=q?q[2]:((P.c!=null&&P.prev!=null)?P.c-P.prev:null), d1=q?q[1]:P.d;
      return '<tr class="hhr" data-k="'+k+'" style="cursor:pointer">'
        +'<td style="text-align:left"><span style="display:inline-block;width:6px;height:6px;border-radius:50%;margin-right:7px;background:'+(LIVE[k]?'#18A34B':'#D8B14A')+'"></span>'
        +'<b>'+m.n+'</b><div class="mini">'+m.u+'</div></td>'
        +'<td><b>'+nf(px, m.u==='VND'?0:dc(px))+'</b></td>'
        +cell(ab,false)+cell(d1,true)+cell(P.w,true)+cell(P.m,true)+cell(P.y,true)+'</tr>'; }).join(''); }
  function render(){ const el=document.getElementById('view-hh'); if(!el) return;
    const h='<tr><th style="text-align:left">Tên</th><th>Giá</th><th>+/−</th><th>Ngày</th><th>Tuần</th><th>Tháng</th><th>YTD</th></tr>';
    const a=el.querySelector('#hhT1'), b=el.querySelector('#hhT2');
    if(a) a.innerHTML=h+rows(ORD_HH); if(b) b.innerHTML=h+rows(ORD_CS);
    el.querySelectorAll('.hhr').forEach(function(tr){ tr.onclick=function(){
      const k=tr.dataset.k;
      try{ showView('detail'); }catch(e){}
      setTimeout(function(){ try{ window.openDetail(k); }catch(e){} }, 400); }; }); }
  /* VN-Index: hanghoa_data.js không có nến (y/tv = null) -> lấy nến ngày từ dchart để dòng VN-Index không trống */
  async function vniBars(){ try{ const H=window.HH; if(!H||!H.bars||(H.bars.VNI&&H.bars.VNI.length)) return;
      const to=Math.floor(Date.now()/1000)+86400;
      const r=await (await fetch('https://dchart-api.vndirect.com.vn/dchart/history?symbol=VNINDEX&resolution=D&from='+(to-86400*400)+'&to='+to,{cache:'no-store'})).json();
      if(r&&r.t&&r.t.length) H.bars.VNI=r.t.map(function(t,i){ return [t,r.o[i],r.h[i],r.l[i],r.c[i]]; }); }catch(e){} }
  async function nhip(){ try{ const H=window.HH; if(!H) return; await vniBars();
      const tv=Object.keys(H.meta).map(k=>H.meta[k].tv).filter(Boolean);
      const r=await fetch('https://scanner.tradingview.com/global/scan',{method:'POST',headers:{'Content-Type':'text/plain'},
        body:JSON.stringify({symbols:{tickers:tv,query:{types:[]}},columns:['close','change','change_abs']})});
      const j=await r.json(); (j.data||[]).forEach(function(x){ Q[x.s]=x.d; });
      const lb=document.getElementById('hhTime'); if(lb) lb.textContent='giá lúc '+new Date().toLocaleTimeString('vi-VN').slice(0,5);
      render(); }catch(e){} }
  /* dieu huong: 'hh' khong nam trong danh sach view goc nen tu lo phan hien/an */
  function hienHH(){
    document.querySelectorAll('[id^="view-"]').forEach(function(x){ x.style.display='none'; });
    const e=document.getElementById('view-hh'); if(e) e.style.display='';
    document.querySelectorAll('.nav-link').forEach(function(x){ x.classList.toggle('active', x.dataset.view==='hh'); });
    const fd=document.getElementById('footDisc'); if(fd) fd.style.display='none';
  }
  (function(){ const _sv=window.showView; if(!_sv||window.__svHH) return; window.__svHH=1;
    window.showView=function(vv){ if(vv==='hh'){ hienHH(); return; }
      const e=document.getElementById('view-hh'); if(e) e.style.display='none';
      return _sv.apply(this, arguments); };
  })();
  function add(){ const nav=document.querySelector('nav'); if(!nav||document.getElementById('view-hh')) return;
    const b=document.createElement('button'); b.className='nav-link'; b.dataset.view='hh'; b.textContent='Hàng hoá';
    b.onclick=function(){ hienHH(); render(); nhip(); };
    const first=nav.querySelector('button'); nav.insertBefore(b, first?first.nextSibling:null);
    nav.querySelectorAll('button').forEach(function(x){ if(x.dataset.view==='news') x.style.display='none'; });
    // cac nut tab goc goi ham chuyen view noi bo (khong qua window.showView) -> tu an view-hh khi bam tab khac
    nav.addEventListener('click', function(e){ const t=e.target.closest('button'); if(!t || !t.dataset.view || t.dataset.view==='hh') return;
      const vh=document.getElementById('view-hh'); if(vh) vh.style.display='none'; }, true);
    // bao hiem: neu view-hh dang hien ma co view khac cung hien -> an view-hh
    setInterval(function(){ const vh=document.getElementById('view-hh'); if(!vh || vh.style.display==='none') return;
      const others=[].slice.call(document.querySelectorAll('[id^="view-"]')).filter(function(x){ return x!==vh && x.style.display!=='none' && x.offsetParent!==null; });
      if(others.length){ vh.style.display='none'; } }, 700);
    const wrap=document.getElementById('view-market').parentElement;
    const d=document.createElement('div'); d.id='view-hh'; d.style.display='none';
    d.innerHTML='<div style="display:flex;align-items:baseline;gap:10px;margin:2px 0 14px">'
          +'<b style="font-size:17px">Hàng hoá &amp; chỉ số chính</b>'
          +'<span class="mini" id="hhTime">đang tải…</span>'
          +'<span class="mini" style="margin-left:auto">bấm một dòng để mở biểu đồ ở Chi tiết mã</span></div>'
          +'<div id="hhGrid" style="display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:start">'
          +'<div class="card" style="padding:0;overflow:hidden">'
            +'<div style="padding:11px 14px;border-bottom:1px solid var(--border);font-weight:800;font-size:12.5px;letter-spacing:.5px">HÀNG HOÁ</div>'
            +'<table class="hhtb" id="hhT1"></table>'
            +'<div class="mini" style="padding:10px 14px;border-top:1px solid var(--border);line-height:1.55">Crack spread 3-2-1 ghép từ giá xăng, dầu diesel và dầu thô cùng phiên.</div>'
          +'</div>'
          +'<div class="card" style="padding:0;overflow:hidden">'
            +'<div style="padding:11px 14px;border-bottom:1px solid var(--border);font-weight:800;font-size:12.5px;letter-spacing:.5px">CHỈ SỐ · TIỀN TỆ · LÃI SUẤT</div>'
            +'<table class="hhtb" id="hhT2"></table>'
            +'<div class="mini" style="padding:10px 14px;border-top:1px solid var(--border);line-height:1.55">Chấm xanh: giá trực tiếp · chấm vàng: nguồn phát chậm 10–15 phút.</div>'
          +'</div>'
          +'</div>';
        wrap.appendChild(d);
    const st=document.createElement('style');
    st.textContent='.hhtb{width:100%;border-collapse:collapse}'
      +'.hhtb th{font-size:10.5px;color:#7A828E;font-weight:700;text-transform:uppercase;letter-spacing:.3px;padding:6px 9px;border-bottom:1px solid var(--border);text-align:right;background:#FCFDFD;white-space:nowrap}'
      +'.hhtb td{padding:7px 9px;border-bottom:1px solid #F4F6F8;text-align:right;font-variant-numeric:tabular-nums;font-size:13px;white-space:nowrap}'
      +'.hhtb tr.hhr:hover td{background:#FAFBFC}'
      +'.hhtb tr.hhr:hover b{color:#18A34B}'
      +'.hhtb tr.hhr td{transition:background .12s}'
      +'.hhtb tr.hhr:focus,.hhtb tr.hhr:active{outline:none}'
      +'@media(max-width:900px){#hhGrid{grid-template-columns:1fr !important}}';
    document.head.appendChild(st);
    render(); nhip();
    setInterval(function(){ const v=document.getElementById('view-hh'); if(v && v.style.display!=='none') nhip(); }, 60000);
  }
  /* trong Chi tiet ma: ma hang hoa thi khong co bang ben phai */
  setInterval(function(){ try{
    const t=document.getElementById('dTitle'); if(!t) return;
    const nm=(t.textContent||'').split('—')[0].trim();
    let isHH=false; const H=window.HH;
    if(H && H.meta){ for(const k in H.meta){ if(H.meta[k].n===nm){ isHH=true; break; } } }
    const p=document.getElementById('dPanel'); if(p) p.style.display = isHH?'none':'';
    const vp=document.getElementById('proVolPane'); if(vp) vp.style.display = isHH?'none':'';
    const vl=document.getElementById('proVolLegend'); if(vl) vl.style.display = isHH?'none':'';
  }catch(e){} }, 800);
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', add); else add();
})();

/* ===== __PB: tu kiem phien ban — tab mo lau / cache cu se tu tai lai khi ranh, de moi nguoi cung thay mot ban ===== */
(function(){
  try {
    const sc = document.querySelector('script[src*="dashboard_app.js"]'); if (!sc) return;
    const vCur = (sc.getAttribute('src').match(/v=(\w+)/)||[])[1]; if (!vCur) return;
    let idle = Date.now();
    ['mousemove','keydown','touchstart','scroll','click'].forEach(ev => addEventListener(ev, () => { idle = Date.now(); }, {passive:true}));
    async function kiem(){ try {
      const t = await fetch(location.pathname + '?vchk=' + Date.now(), {cache:'no-store'}).then(r => r.ok ? r.text() : '');
      const v = (t.match(/dashboard_app\.js\?v=(\w+)/)||[])[1];
      if (v && v !== vCur) { window.__coBanMoi = v; thuTaiLai(); }
    } catch(e){} }
    function napLai(){ const v = window.__coBanMoi; if (!v) return; try { if (sessionStorage.getItem('kn_pb') === v) return; sessionStorage.setItem('kn_pb', v); } catch(e){} const u = new URL(location.href); u.searchParams.set('v', v); location.replace(u.toString()); }
    function thuTaiLai(){ if (!window.__coBanMoi) return; if (document.hidden || Date.now() - idle > 90000) napLai(); else setTimeout(thuTaiLai, 30000); }
    setInterval(kiem, 10*60000); setTimeout(kiem, 60000);
    document.addEventListener('visibilitychange', () => { if (document.hidden && window.__coBanMoi) napLai(); });
  } catch(e){}
})();

/* ===== [20260915] Bấm vào thông báo đẩy -> mở đúng thứ khách cần xem =====
   Trước đây payload nào cũng url:'/' và service worker chỉ focus cửa sổ cũ,
   nên khách bấm vào thông báo thì "không ra gì". Giờ:
     · Tin 1 mã            -> mở thẳng tab Chi tiết của mã đó
     · Tin nhiều mã / tổng kết -> mở Watchlist
   Hai đường vào:
     1. App đang đóng  -> service worker mở /?ma=XXX, đọc ở đây lúc khởi động
     2. App đang mở nền -> service worker gửi message, mở ngay không tải lại trang */
(function(){
  function moTab(tab){
    tab = String(tab || 'watch');
    try { if (typeof window.knGoTab === 'function') { window.knGoTab(tab); return true; } } catch(e){}
    try { if (typeof window.showView === 'function') { window.showView(tab); return true; } } catch(e){}
    return false;
  }
  function coDuLieu(ma){
    try { var K = window.KN; if (K && typeof K.XROW === 'function') return !!K.XROW(ma); } catch(e){}
    return true;
  }
  function moMa(ma, lan){
    ma = String(ma || '').toUpperCase().trim(); if (!ma) return;
    lan = lan || 0;
    if (typeof window.openDetail === 'function' && (coDuLieu(ma) || lan >= 20)) {
      try { window.openDetail(ma); } catch(e){}
      return;
    }
    if (lan < 24) setTimeout(function(){ moMa(ma, lan + 1); }, 300);   // chờ bảng giá nạp xong
  }
  window.knMoTuThongBao = function(d){
    d = d || {};
    if (d.ma) { moMa(d.ma); return; }
    var m = String(d.url || '').match(/[?&]tab=([a-z]+)/);
    moTab(m ? m[1] : 'watch');
  };
  /* 1. Khởi động từ thông báo: /?ma=SSB hoặc /?tab=watch */
  try {
    var q = new URLSearchParams(location.search);
    var ma = q.get('ma'), tab = q.get('tab');
    if (ma) setTimeout(function(){ moMa(ma); }, 500);
    else if (tab) setTimeout(function(){ moTab(tab); }, 500);
    if ((ma || tab) && history.replaceState) {           // dọn lại URL cho sạch
      q.delete('ma'); q.delete('tab'); q.delete('src');
      var s = q.toString();
      history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash);
    }
  } catch(e){}
  /* 2. App đang mở sẵn: nhận tin từ service worker rồi báo lại đã xử lý */
  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', function(e){
        var d = e.data || {};
        if (!d || d.kn !== 'mo') return;
        try { if (e.ports && e.ports[0]) e.ports[0].postMessage({ ok: 1 }); } catch(_){}
        window.knMoTuThongBao(d);
      });
    }
  } catch(e){}
})();
