/* ===== tongquan.js — Tab "Toàn cảnh": dòng tiền dẫn đường + lãi suất =====
   27/09 (2): anh Khoa — đơn giản, dễ hiểu, bắt mắt; bỏ chart rổ vs VN-Index. Dòng tiền ghi bằng % mức bình thường (120% / 80%).
   27/09/2026 anh Khoa: tab riêng, để khách nhìn là thấy "đang chờ gì". Không đưa B★ vào (B★ cũng theo dòng tiền chung).
   Dữ liệu: tongquan_data.js (window.TQ) — kafi-core workflow "Toan canh thi truong" dựng lại mỗi ngày 17:05 (research/phat-tongquan.mjs).
   Chỉ báo dòng tiền = giá trị khớp THẬT bình quân 20 phiên ÷ 250 phiên, toàn thị trường (~700 mã VNDirect).
   Trạng thái: A = tiền vào + giá lên (≥1,2 và rổ top 150 > MA50), B = tiền vào giá giảm, C = ở giữa, D = tiền rút (<0,8). */
(function(){
  const INK = '#14201C', EWC = '#1F6FB2', LEND = '#0F7A3D', DEP = '#1F6FB2', MUT = '#6B7280', GRID = '#EEF0F2',
        XANH = 'rgba(24,163,75,.13)', DO = 'rgba(229,72,77,.10)';
  const TEN = {A:'Tiền vào + giá lên', B:'Tiền vào nhưng giá giảm', C:'Ở giữa', D:'Tiền rút'};
  const vn = (x, d = 1) => x.toLocaleString('vi-VN', {minimumFractionDigits:d, maximumFractionDigits:d});
  const ngay = d => d.slice(8,10) + '/' + d.slice(5,7) + '/' + d.slice(0,4);
  const thang = m => m.slice(5) + '/' + m.slice(0,4);
  // Nguồn lãi suất: nhãn xanh đậm cho thấy số chính thức của NHNN (anh Khoa 24/10: "để họ thấy nguồn NHNN cho chất lượng")
  const BANK = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10 12 4l9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/></svg>';
  // Khối lãi suất (anh Khoa 24/10): 2 ô số (tiết kiệm / cho vay, kiêm chú giải màu của chart) + nhãn nguồn NHNN
  const thg = m => `${+m.slice(5)}/${m.slice(0,4)}`;
  function khoiLs(ls){ if (!ls || !ls.m || !ls.m.length) return '';
    const n = ls.m.length - 1;
    const o = (ten, ngan, a, mau) => { if (!a || a[n] == null) return '';
      const d = n && a[n-1] != null ? Math.round((a[n] - a[n-1])*10)/10 : null;
      const dd = d == null ? '' : `<span class="tqkc" style="background:${mau}14;color:${mau};border:1px solid ${mau}33">${d === 0 ? 'không đổi' : (d > 0 ? '▲ ' : '▼ ') + vn(Math.abs(d)) + ' điểm'}</span>so với tháng ${thg(ls.m[n-1])}`;
      return `<div class="tqk"><div class="tqkl"><i style="background:${mau}"></i><span class="tqkx">${ten}</span><span class="tqkn">${ngan}</span></div><div class="tqkv">${vn(a[n])}%</div><div class="tqkd">${dd}</div></div>`; };
    return `<div class="tqls">${o('Lãi tiết kiệm 6–12 tháng', 'Tiết kiệm 6–12 tháng', ls.dep, DEP)}${o('Lãi cho vay', 'Cho vay', ls.lend, LEND)}
      <div class="tqsrc"><span class="tqngp">${BANK}Nguồn: Ngân hàng Nhà nước Việt Nam</span><span class="tqsrcm">Số liệu tháng ${thg(ls.m[n])}</span></div></div>`; }
  let charts = [], ve = false;

  function css(){
    if (document.getElementById('tqcss')) return;
    const s = document.createElement('style'); s.id = 'tqcss';
    s.textContent = `
#view-tq .tqh{display:flex;align-items:baseline;gap:10px;margin:2px 0 12px}
#view-tq .tqh b{font-size:17px}
#view-tq .tqt{font-size:16px;font-weight:800;color:#111827;margin:0 0 3px}
#view-tq .tqs{font-size:13px;color:${MUT};margin:0 0 12px;line-height:1.5}
#view-tq .tqc{position:relative;height:300px}
.tqls{display:flex;flex-wrap:wrap;align-items:stretch;gap:10px;margin:2px 0 14px}
.tqk{border:1px solid #E5E7EB;border-radius:10px;padding:9px 14px 10px;min-width:180px;background:#fff}
.tqkl{display:flex;align-items:center;gap:7px;font-size:12.5px;color:#4B5563}
.tqkl i{display:inline-block;width:14px;height:3px;border-radius:2px}
.tqkv{font-size:24px;font-weight:800;color:#111827;line-height:1.15;margin:3px 0 4px;font-variant-numeric:tabular-nums}
.tqkd{font-size:12px;color:#6B7280;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.tqkc{background:#F3F4F6;color:#111827;font-weight:700;border-radius:6px;padding:1px 7px}
.tqsrc{margin-left:auto;display:flex;flex-direction:column;align-items:flex-end;justify-content:center;gap:5px}
.tqngp{display:inline-flex;align-items:center;gap:6px;background:#E8F6EE;color:#0F7A3D;border:1px solid #BFE5CC;border-radius:999px;padding:4px 12px;font-size:12.5px;font-weight:700;white-space:nowrap}
.tqsrcm{font-size:12px;color:#6B7280}
.tqkn{display:none}
@media (max-width:640px){.tqkx{display:none}.tqkn{display:inline}.tqkl{font-size:11.5px;white-space:nowrap;gap:6px}.tqkl i{width:10px}.tqls{display:grid;grid-template-columns:1fr 1fr;gap:8px}.tqk{min-width:0;padding:8px 11px}.tqkv{font-size:21px}
  .tqsrc{grid-column:1/-1;margin-left:0;flex-direction:row;align-items:center;justify-content:flex-start;flex-wrap:wrap;gap:6px 10px}}
#view-tq .tqc.sm{height:190px}
#view-tq .tqst{background:#fff;border:1px solid var(--border);border-radius:14px;margin-bottom:16px;box-shadow:0 1px 3px rgba(16,24,40,.05);overflow:hidden}
#view-tq .tqst .tp{display:flex;gap:18px;align-items:center;padding:20px 24px}
#view-tq .tqst .ico{flex:none;width:60px;height:60px;border-radius:50%;display:grid;place-items:center;box-shadow:0 4px 12px rgba(0,0,0,.12)}
#view-tq .tqst .tx{flex:1;min-width:0}
#view-tq .tqst .ey{font-size:11px;font-weight:800;letter-spacing:.8px;color:${MUT};text-transform:uppercase}
#view-tq .tqst .ten{font-size:30px;font-weight:900;letter-spacing:.6px;line-height:1.1;margin:3px 0 10px}
#view-tq .tqst .nd{display:grid;grid-template-columns:auto 1fr;gap:5px 12px;align-items:baseline;font-size:14px;color:#1F2937}
#view-tq .tqst .nd span{font-size:10.5px;font-weight:800;letter-spacing:.6px;color:${MUT};text-transform:uppercase}
#view-tq .tqst .mt{flex:none;align-self:flex-start;display:flex;flex-direction:column;align-items:flex-end;gap:7px}
#view-tq .tqst .cn{font-size:12px;color:${MUT};white-space:nowrap;display:inline-flex;align-items:center;gap:6px}
#view-tq .tqst .cn::before{content:'';width:7px;height:7px;border-radius:50%;background:#18A34B;box-shadow:0 0 0 3px rgba(24,163,75,.18)}
#view-tq .tqst .cn b{color:#111827;font-weight:700}
#view-tq .tqst .tu{font-size:12px;font-weight:700;border-radius:999px;padding:5px 12px;background:#fff;border:1px solid var(--border);color:#374151;white-space:nowrap}
#view-tq .tqst .nh{margin:0 24px 16px;border-radius:10px;padding:10px 14px;font-size:13.5px;color:#374151;display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}
#view-tq .tqst .nh b{font-size:12px;font-weight:800;border-radius:9px;padding:2px 9px;color:#fff;white-space:nowrap}
#view-tq .tqst .tl{display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid var(--border)}
#view-tq .tqst .tl>div{padding:14px 20px 16px;min-width:0}
#view-tq .tqst .tl>div+div{border-left:1px solid var(--border)}
#view-tq .tqst .tl .h{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px}
#view-tq .tqst .tl .h b{font-size:13.5px;color:#111827}
#view-tq .tqst .tl .h i{font-style:normal;font-size:11.5px;font-weight:800;border-radius:999px;padding:2px 9px;white-space:nowrap}
#view-tq .tqst .mt3{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}
#view-tq .tqst .mt3 u{display:block;height:8px;border-radius:4px;background:#EEF0F3;text-decoration:none}
#view-tq .tqst .mt3 em{font-style:normal;font-size:11px;color:#9CA3AF;text-align:center;margin-top:5px}
#view-tq .tqst .mt3 em.on{color:#111827;font-weight:700}
#view-tq .tqst .bar{position:relative;height:8px;border-radius:4px;background:#EEF0F3;margin-top:8px}
#view-tq .tqst .bar u{position:absolute;left:0;top:0;bottom:0;border-radius:4px}
#view-tq .tqst .bar s{position:absolute;top:-4px;bottom:-4px;width:2px;background:#128A3E;border-radius:1px}
#view-tq .tqst .bl{position:relative;height:14px;font-size:11px;color:#9CA3AF;margin-top:5px}
#view-tq .tqst .bl span{position:absolute;top:0}
#view-tq .tqst .gc{font-size:12.5px;color:${MUT};margin-top:9px;line-height:1.45}
#view-tq .tqst .gc b{color:#111827}
@media(max-width:760px){#view-tq .tqst .tl{grid-template-columns:1fr}#view-tq .tqst .tl>div+div{border-left:0;border-top:1px solid var(--border)}#view-tq .tqst .ten{font-size:24px}#view-tq .tqst .ico{width:48px;height:48px}#view-tq .tqst .tp{padding:16px;gap:10px 14px;display:grid;grid-template-columns:auto 1fr;align-items:center}#view-tq .tqst .mt{grid-column:1/-1;flex-direction:row;justify-content:flex-start;align-items:center;flex-wrap:wrap;gap:6px 10px}#view-tq .tqst .cn,#view-tq .tqst .tu{font-size:11.5px}#view-tq .tqst .tu{padding:3px 9px}#view-tq .tqst .nh{margin:0 16px 14px}#view-tq .tqst .tl>div{padding:12px 16px 14px}}
#view-tq .tqhero{background:#fff;border:1px solid var(--border);border-radius:14px;padding:22px 24px 20px;margin-bottom:16px;box-shadow:0 1px 3px rgba(16,24,40,.05)}
#view-tq .tqhero .ey{font-size:11.5px;font-weight:800;letter-spacing:.6px;color:${MUT};text-transform:uppercase}
#view-tq .tqhero h3{font-size:24px;line-height:1.25;margin:6px 0 4px;color:#111827}
#view-tq .tqhero .big{font-size:15px;color:#374151;margin:0 0 18px}
#view-tq .tqhero .big b{font-size:15px}
#view-tq .tqgau{position:relative;margin:46px 0 8px}
#view-tq .tqgau .zn{display:flex;height:14px;border-radius:7px;overflow:hidden;box-shadow:inset 0 1px 2px rgba(0,0,0,.06)}
#view-tq .tqgau .zn i{display:block;height:100%}
#view-tq .tqgau .lb{display:flex;font-size:12px;font-weight:700;margin-top:7px}
#view-tq .tqgau .lb span{text-align:center}
#view-tq .tqgau .mk{position:absolute;top:-36px;transform:translateX(-50%);text-align:center;font-weight:800;font-size:12.5px;color:#fff;background:#111827;border-radius:11px;padding:3px 10px;white-space:nowrap;box-shadow:0 2px 6px rgba(17,24,39,.25)}
#view-tq .tqgau .mk:after{content:'';position:absolute;left:50%;bottom:-6px;transform:translateX(-50%);width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:7px solid #111827}
#view-tq .tqdks{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:18px}
#view-tq .tqdk{border:1px solid var(--border);border-radius:10px;padding:12px 14px;display:flex;gap:11px;align-items:flex-start}
#view-tq .tqdk .ic{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:14px;font-weight:800;color:#fff}
#view-tq .tqdk .ic.x{background:var(--red)} #view-tq .tqdk .ic.v{background:var(--green)}
#view-tq .tqdk b{display:block;font-size:14px;color:#111827;margin-bottom:2px}
#view-tq .tqdk span{font-size:12.5px;color:#4B5563;line-height:1.45}
#view-tq .tqleg{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:#374151;margin:0 0 6px}
#view-tq .tqleg i{display:inline-block;width:14px;height:3px;vertical-align:3px;margin-right:6px;border-radius:2px}
#view-tq .tqleg i.bx{width:12px;height:12px;vertical-align:-2px}
#view-tq .tqleg2{gap:8px 18px;margin:0 0 10px}
#view-tq .tqleg2 span{display:inline-flex;align-items:center;gap:7px}
#view-tq .lgc{width:12px;height:12px;border-radius:50%;background:#18A34B;box-shadow:0 0 0 3px #fff,0 0 0 5px rgba(24,163,75,.3);display:inline-block}
#view-tq .lgp{font-size:11px;font-weight:800;color:#128A3E;background:#fff;border:1px solid #9FD9B4;border-radius:10px;padding:1px 7px}
#view-tq .lgp.lgx{color:#D93D42;border-color:#F4B4B6;background:#FFF5F5}
#view-tq .tqhd{display:flex;align-items:flex-start;gap:12px;justify-content:space-between}
#view-tq .tqzoom,#tqModal .tqx{flex:none;border:1px solid var(--border);background:#fff;border-radius:8px;padding:6px 11px;font:600 12.5px Inter,system-ui,sans-serif;color:#374151;cursor:pointer}
#view-tq .tqzoom:hover,#tqModal .tqx:hover{border-color:var(--green);color:var(--green-dark)}
#view-tq .tqt2{font-size:14px;margin-top:16px}
#view-tq .tqvh{font-size:12px;font-weight:500;color:#6B7280;margin-left:8px;white-space:nowrap}
#view-tq .tqvh i{display:inline-block;width:16px;border-top:2px dashed;vertical-align:4px;margin:0 5px 0 8px}
#view-tq .tqleg2 i.nen,#tqModal .tqleg2 i.nen{width:14px;height:12px;border-radius:3px;border:1px solid #D1D5DB}
#view-tq .tqleg2 .sep,#tqModal .tqleg2 .sep{width:1px;height:14px;background:var(--border)}
#view-tq .tqc,#tqModal .tqc{touch-action:pan-y}
.tqvx{position:absolute;left:0;width:1px;background:rgba(17,24,39,.32);pointer-events:none;opacity:0;will-change:transform}
.tqdot{position:absolute;left:0;top:0;width:12px;height:12px;border-radius:50%;border:2.5px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.25);pointer-events:none;opacity:0;will-change:transform}
.tqbox{position:absolute;left:0;top:6px;width:260px;box-sizing:border-box;background:rgba(17,24,39,.94);color:#E5E7EB;border-radius:10px;padding:9px 11px;font:12px Inter,system-ui,sans-serif;pointer-events:none;opacity:0;will-change:transform;box-shadow:0 6px 18px rgba(17,24,39,.22);z-index:2}
.tqbox .d{font-weight:700;color:#fff;margin-bottom:5px}
.tqbox .r{display:flex;justify-content:space-between;gap:8px;line-height:1.6;white-space:nowrap}
.tqbox .r i,.tqbox .s i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px}
.tqbox .r b{color:#fff;font-weight:700}
.tqbox .s{margin-top:5px;padding-top:5px;border-top:1px solid rgba(255,255,255,.12);font-weight:700}
#tqModal{position:fixed;inset:0;z-index:70;background:rgba(17,24,39,.55);display:none;align-items:center;justify-content:center;padding:18px}
#tqModal .tqmp{background:#fff;border-radius:14px;width:min(1500px,100%);height:min(900px,100%);display:flex;flex-direction:column;padding:16px 18px;box-shadow:0 20px 60px rgba(0,0,0,.3)}
#tqModal .tqmh{display:flex;align-items:center;gap:14px;margin-bottom:10px}
#tqModal .tqmh b{font-size:16px}
#tqModal .tqms{font-size:12.5px;color:#6B7280;margin-top:2px}
#tqModal .tqx{margin-left:auto}
#tqModal .tqkh{display:inline-flex;background:var(--panel2);border-radius:9px;padding:3px;gap:2px}
#tqModal .tqkh button{border:0;background:none;border-radius:7px;padding:5px 11px;font:600 12.5px Inter,system-ui,sans-serif;color:#4B5563;cursor:pointer}
#tqModal .tqkh button.on{background:#fff;color:var(--green-dark);box-shadow:0 1px 3px rgba(0,0,0,.1)}
#tqModal .tqmb{flex:1;min-height:0;display:flex;flex-direction:column}
#tqModal .tqmb .tqc{position:relative}
#tqModal .tqleg2{display:flex;flex-wrap:wrap;gap:8px 16px;font-size:12px;color:#374151;margin:0 0 8px}
#tqModal .tqleg2 span{display:inline-flex;align-items:center;gap:7px}
#tqModal .tqleg2 i{display:inline-block;width:14px;height:3px;border-radius:2px}
#tqModal .lgc{width:12px;height:12px;border-radius:50%;background:#18A34B;box-shadow:0 0 0 3px #fff,0 0 0 5px rgba(24,163,75,.3);display:inline-block}
#tqModal .lgp{font-size:11px;font-weight:800;color:#128A3E;background:#fff;border:1px solid #9FD9B4;border-radius:10px;padding:1px 7px}
#tqModal .lgp.lgx{color:#D93D42;border-color:#F4B4B6;background:#FFF5F5}
@media(max-width:700px){#tqModal{padding:0}#tqModal .tqmp{border-radius:0;height:100%;padding:12px}#tqModal .tqmh{flex-wrap:wrap}}
#view-tq .ft{font-size:11.5px;color:${MUT};line-height:1.6;margin:4px 2px 0}
@media(max-width:900px){#view-tq .tqdks{grid-template-columns:1fr}#view-tq .tqhero h3{font-size:20px}#view-tq .tqc{height:250px}#view-tq .tqhero{padding:18px 16px}}
#view-tq .tqdb{display:grid;grid-template-columns:minmax(380px,5fr) 7fr;background:#fff;border:1px solid var(--border);border-radius:14px;margin-bottom:16px;box-shadow:0 1px 3px rgba(16,24,40,.05);overflow:hidden}
#view-tq .tqL{padding:22px 24px 18px;border-right:1px solid var(--border);display:flex;flex-direction:column;gap:14px;min-width:0}
#view-tq .tqL .q{font-size:12px;font-weight:700;letter-spacing:.4px;text-transform:uppercase;color:${MUT}}
#view-tq .tqL .an{font-size:32px;font-weight:900;letter-spacing:.3px;line-height:1.05;color:var(--m);margin-top:-8px}
#view-tq .tqL .ly{font-size:14px;color:#374151;line-height:1.5}
#view-tq .tqL .ly b{color:#111827}
#view-tq .tq3{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}
#view-tq .tq3 div{text-align:center}
#view-tq .tq3 u{display:block;height:6px;border-radius:3px;background:#EEF0F3;text-decoration:none}
#view-tq .tq3 span{display:block;font-size:11px;font-weight:600;color:#9CA3AF;margin-top:6px;white-space:nowrap}
#view-tq .tq3 .on span{color:#111827;font-weight:800}
#view-tq .tqL .mt{font-size:12px;color:${MUT};margin-top:-6px}
#view-tq .tqL .mt b{color:#374151;font-weight:700}
#view-tq .tqnh{border-radius:9px;padding:8px 12px;font-size:13px;color:#374151;line-height:1.45}
#view-tq .tqnh b{font-size:11.5px;font-weight:800;border-radius:8px;padding:1px 8px;color:#fff;margin-right:6px;white-space:nowrap}
#view-tq .tqL .sh{font-size:11px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:${MUT};border-top:1px solid var(--border);padding-top:14px}
#view-tq .tqg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:-4px}
#view-tq .tqg .o{border:1px solid var(--border);border-radius:10px;padding:10px 11px 9px;min-width:0;display:flex;flex-direction:column}
#view-tq .tqg .l{font-size:12px;font-weight:700;color:#374151;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#view-tq .tqg .v{font-size:22px;font-weight:800;line-height:1.15;margin:4px 0 1px;font-variant-numeric:tabular-nums}
#view-tq .tqg .s{font-size:11px;color:#9CA3AF;line-height:1.3;min-height:14px}
#view-tq .tqg .tr{position:relative;height:6px;border-radius:3px;background:#EEF0F3;margin:9px 0 8px}
#view-tq .tqg .tr u{position:absolute;top:0;bottom:0;border-radius:3px}
#view-tq .tqg .tr s{position:absolute;top:-3px;bottom:-3px;width:2px;background:#111827;border-radius:1px}
#view-tq .tqg .sg{display:grid;grid-template-columns:repeat(3,1fr);gap:3px;margin:9px 0 8px}
#view-tq .tqg .sg u{display:block;height:6px;border-radius:3px;background:#EEF0F3;text-decoration:none}
#view-tq .tqg .f{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:11px;color:#6B7280;margin-top:auto}
#view-tq .tqg .f em{font-style:normal;font-weight:800;white-space:nowrap}
#view-tq .tqftd{margin-top:auto;display:flex;gap:10px;align-items:baseline;font-size:12.5px;color:#4B5563;line-height:1.5;background:#F8FAFB;border-radius:9px;padding:9px 12px}
#view-tq .tqftd>b{flex:none;font-size:11px;font-weight:800;color:#374151;letter-spacing:.3px}
#view-tq .tqftd b.g{color:#128A3E} #view-tq .tqftd b.mu{color:#374151}
#view-tq .tqR{padding:20px 22px 16px;min-width:0;display:flex;flex-direction:column}
#view-tq .tqR .tqc{height:330px}
#view-tq .tqkq{display:flex;flex-wrap:wrap;gap:8px 22px;align-items:baseline;border-top:1px solid var(--border);padding-top:12px;margin-top:10px}
#view-tq .tqkq .o{display:flex;align-items:baseline;gap:8px;font-size:12.5px;color:#4B5563}
#view-tq .tqkq .o b{font-size:20px;font-weight:800;color:#111827;font-variant-numeric:tabular-nums}
#view-tq .tqkq .o.g b{color:#128A3E}
#view-tq .tqkq .o i{font-style:normal;font-size:12px;color:#9CA3AF}
#view-tq .tqkq .ghi{flex-basis:100%;font-size:11px;color:#9CA3AF}
#view-tq .lgf,#tqModal .lgf{display:inline-block;width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-bottom:9px solid #128A3E}
#view-tq .lgf.x,#tqModal .lgf.x{border-bottom-color:#9CA3AF}
@media(max-width:1100px){#view-tq .tqdb{grid-template-columns:1fr}#view-tq .tqL{border-right:0;border-bottom:1px solid var(--border)}}
@media(max-width:600px){#view-tq .tqL{padding:18px 14px 14px}#view-tq .tqR{padding:16px 12px 14px}#view-tq .tqL .an{font-size:27px}#view-tq .tqg{gap:6px}#view-tq .tqg .o{padding:9px 8px 8px}
  #view-tq .tqg .v{font-size:18px}#view-tq .tqg .l{font-size:11px}#view-tq .tqg .f{flex-direction:column;align-items:flex-start;gap:1px}#view-tq .tqR .tqc{height:260px}#view-tq .tqkq .o b{font-size:17px}}
#view-tq .tqexk{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:2px 0 10px}
#view-tq .tqexk .o{border:1px solid var(--border);border-radius:10px;padding:10px 14px;min-width:0}
#view-tq .tqexk .o.g{border-color:#9FD9B4;background:#F3FBF6}
#view-tq .tqexk .o span{display:flex;align-items:center;gap:7px;font-size:12.5px;color:#4B5563}
#view-tq .tqexk .o span i{display:inline-block;width:14px;height:3px;border-radius:2px}
#view-tq .tqexk .o>b{display:block;font-size:24px;font-weight:800;color:#111827;line-height:1.2;margin:3px 0 2px;font-variant-numeric:tabular-nums}
#view-tq .tqexk .o.g>b{color:#128A3E}
#view-tq .tqexk .o em{font-style:normal;font-size:12.5px;color:#6B7280}
#view-tq .tqexk .o em b{color:#111827}
#view-tq .tqexn{font-size:14px;color:#1F2937;line-height:1.5;margin:0 0 12px}
#view-tq .tqexn b{color:#111827}
#view-tq .tqexh{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:4px}
#view-tq .tqexh .tqleg{margin:0}
#view-tq .tqexr{display:flex;align-items:center;gap:8px}
#view-tq .tqvach{display:inline-block;width:16px;height:3px;border-radius:2px;vertical-align:middle;margin-right:7px}
#view-tq .tqpt{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--border);background:#fff;border-radius:9px;padding:6px 11px;font:600 12.5px Inter,system-ui,sans-serif;color:#374151;cursor:pointer}
#view-tq .tqpt:hover{border-color:#9FD9B4;color:var(--green-dark)}
html.tqKhoa{overflow:hidden}
#view-tq #tqEx.to{position:fixed;inset:0;z-index:100000;margin:0;border:0;border-radius:0;max-width:none;width:auto;overflow:auto;background:#fff;padding:14px 22px 12px;box-shadow:none}
#view-tq #tqEx.to .tqs,#view-tq #tqEx.to.thap .tqexn,#view-tq #tqEx.to.thap .ft{display:none}
#view-tq #tqEx.to .tqexk{margin-top:8px}
@media(max-width:760px){#view-tq #tqEx.to{padding:10px 12px}#view-tq #tqEx.to .ft{display:none}}
#view-tq .tqkh2{display:inline-flex;background:var(--panel2);border-radius:9px;padding:3px;gap:2px}
#view-tq .tqkh2 button{border:0;background:none;border-radius:7px;padding:4px 11px;font:600 12.5px Inter,system-ui,sans-serif;color:#4B5563;cursor:pointer}
#view-tq .tqkh2 button.on{background:#fff;color:var(--green-dark);box-shadow:0 1px 3px rgba(0,0,0,.1)}
@media(max-width:760px){#view-tq .tqexk{grid-template-columns:1fr 1fr;gap:8px}#view-tq .tqexk .o{padding:9px 11px}#view-tq .tqexk .o>b{font-size:20px}#view-tq .tqexn{font-size:13.5px}}`;
    document.head.appendChild(s);
  }

  /* ---- số liệu dẫn xuất ---- */
  function tinh(T){
    const N = T.N, kL = N.length - 1, nL = N[kL];
    const ma50 = N.map((r, k) => { if (k < 49) return null; let s = 0; for (let j = k-49; j <= k; j++) s += N[j][1]; return s / 50; });
    const gt = N.map(r => r[4]);
    const gt20 = gt.slice(-20).reduce((a, b) => a + b, 0) / 20;
    const s230 = gt.slice(-230).reduce((a, b) => a + b, 0);
    const can = 1.2 * s230 / (250 - 24);   // TB20 = x và TB250 = (s230 + 20x)/250  ->  x = 1,2·s230/226
    let k0 = kL; while (k0 > 0 && N[k0-1][3] === nL[3]) k0--;
    const eps = []; { let ngoai = 99, cur = null;
      N.forEach((r, k) => { if (r[3] === 'A') { if (ngoai >= 20) { cur = {a:k}; eps.push(cur); } ngoai = 0; cur.b = k; } else ngoai++; }); }
    eps.forEach(e => { const i0 = N[e.a][1]; e.f60 = N[e.a+60] ? (N[e.a+60][1]/i0 - 1) * 100 : null;
      let mx = e.a; for (let k = e.a; k <= Math.min(kL, e.b + 120); k++) if (N[k][1] > N[mx][1]) mx = k;
      e.pk = (N[mx][1]/i0 - 1) * 100; e.pkk = mx; e.len = e.b - e.a + 1; });
    // trạng thái theo phiên (TQ.tt.S: 0 Quan sát, 1 Tích cực, 2 Thận trọng) + các đợt Tích cực
    const mst = {}; ((T.tt && T.tt.S) || []).forEach(r => { mst[r[0]] = r[1]; });
    const st = N.map(r => mst[r[0]] != null ? mst[r[0]] : 0);
    const dot = []; st.forEach((v, k) => { if (v === 1 && (k === 0 || st[k-1] !== 1)) dot.push({a:k, b:k}); else if (v === 1) dot[dot.length-1].b = k; });
    dot.forEach(e => { const i0 = N[e.a][1]; let mx = e.a; for (let k = e.a; k <= e.b; k++) if (N[k][1] > N[mx][1]) mx = k;
      e.pk = (N[mx][1]/i0 - 1) * 100; e.kq = (N[e.b][1]/i0 - 1) * 100; e.dang = e.b === kL; });
    return {N, kL, nL, ma50, gt20, can, k0, eps:dot, st};
  }

  /* ---- 01/12/2026 làm lại (anh Khoa: "đọc không hiểu"): trả lời thẳng "bây giờ mua mới được không?" ----
     Trạng thái do máy phát hành tính (TQ.tt), web chỉ đổi cách nói: Tích cực = MUA ĐƯỢC, Quan sát = CHƯA NÊN MUA MỚI, Thận trọng = ĐỨNG NGOÀI.
     FTD (O'Neil) chỉ để tham khảo — kafi-core research/ftd/KET-QUA.md: ở VN không dự báo được đáy, KHÔNG đổi trạng thái. */
  const TS = [
    { ten: 'CHƯA NÊN MUA MỚI', st: 'Quan sát', mau: '#4B5563', nen: '#F3F4F6', ln: 'Giữ tỷ trọng thấp, chỉ mua thăm dò.',
      ly: 'Thị trường chưa có xu hướng rõ: tiền chưa vào đủ mạnh hoặc giá chưa quay đầu đi lên.' },
    { ten: 'MUA ĐƯỢC', st: 'Tích cực', mau: '#128A3E', nen: '#E8F6ED', ln: 'Giải ngân theo xu hướng, ưu tiên cổ phiếu dẫn dắt.',
      ly: 'Tiền đang vào mạnh và giá đã đi lên — giai đoạn thuận lợi nhất để nắm giữ cổ phiếu.' },
    { ten: 'ĐỨNG NGOÀI', st: 'Thận trọng', mau: '#D93D42', nen: '#FDECEC', ln: 'Hạ tỷ trọng, ưu tiên giữ tiền.',
      ly: 'Áp lực từ lãi suất, USD thế giới lớn — rủi ro điều chỉnh cao.' } ];
  const NH = [null,
    { ten: 'Lực bán cạn dần', mau: '#1F6FB2', nen: '#EAF2FA', mt: 'Bán tháo đã lan rộng, vùng đáy đang hình thành — có thể giải ngân từng phần nhỏ.' },
    { ten: 'Rủi ro đang tăng', mau: '#B45309', nen: '#FEF3E2', mt: 'Xu hướng còn tốt nhưng áp lực bên ngoài lớn dần — không mua đuổi, giữ kỷ luật chốt lời.' } ];
  /* ---- FTD trên VN-Index (cùng luật research/ftd/ftd.mjs, T = 1,25%) — tính trong trình duyệt từ dchart ---- */
  let FTD = null;
  function ftdTinh(D){
    const N = D.length, pct = (a, b) => (b / a - 1) * 100, T = 1.25;
    let st = 'DC', peak = D[0].c, lowI = 0, day = 0, rallyLowI = null, dist = [], ds = [], cur = null;
    for (let i = 1; i < N; i++){
      const x = D[i], p = D[i-1], ch = pct(p.c, x.c), kl = x.v > p.v;
      if (st === 'TANG'){
        peak = Math.max(peak, x.c);
        if (ch <= -0.2 && kl) dist.push(i); dist = dist.filter(k => i - k < 25);
        const thung = rallyLowI != null && x.l < D[rallyLowI].l;
        if (dist.length >= 6 || thung || pct(peak, x.c) <= -12) {
          cur.het = x.d; cur.ly = thung ? 'thung' : 'pp'; cur.hong = thung && i - cur.i <= 20;
          st = 'DC'; lowI = i; day = 0; dist = []; }
      } else {
        if (x.l <= D[lowI].l) { lowI = i; day = 0; }
        else if (day === 0 && x.c > p.c) day = 1;
        else if (day > 0) day++;
        if (day >= 4 && ch >= T && kl) { cur = {d:x.d, i, day, ch}; ds.push(cur); st = 'TANG'; rallyLowI = lowI; peak = x.c; dist = []; }
      }
    }
    return {ds, st, day, cuoi: D[N-1].d, n: N};
  }
  async function taiFtd(){
    const K = 'kn_tq_ftd1';
    try { const c = JSON.parse(sessionStorage.getItem(K) || 'null'); if (c && c.n > 1000) return c; } catch(e){}
    const to = Math.floor(Date.now() / 1000) + 86400, from = 1501545600;   // 01/08/2017 — VNDirect có VN-Index từ đây
    const r = await fetch(`https://dchart-api.vndirect.com.vn/dchart/history?symbol=VNINDEX&resolution=D&from=${from}&to=${to}`).then(x => x.json());
    if (!r || !r.t || r.t.length < 1000) throw new Error('thiếu dữ liệu VN-Index');
    const iso = t => new Date((t + 7*3600) * 1000).toISOString().slice(0, 10);
    let D = r.t.map((t, i) => ({d: iso(t), h: r.h[i], l: r.l[i], c: r.c[i], v: r.v[i]})).filter(x => x.c > 0);
    // phiên đang chạy (trước 15:00 giờ VN) chưa đủ khối lượng -> bỏ
    const vn7 = new Date(Date.now() + 7*3600e3), homNay = vn7.toISOString().slice(0, 10), phut = vn7.getUTCHours() * 60 + vn7.getUTCMinutes();
    if (D.length && D[D.length-1].d === homNay && phut < 15*60) D = D.slice(0, -1);
    const o = ftdTinh(D);
    try { sessionStorage.setItem(K, JSON.stringify(o)); } catch(e){}
    return o;
  }
  function ftdDong(f){
    if (!f) return '<span>Đang tải VN-Index…</span>';
    const L = f.ds[f.ds.length - 1];
    if (f.st === 'TANG' && L) return `<b class="g">Đang có</b> · xác nhận nhịp hồi ngày ${ngay(L.d)} (VN-Index +${vn(L.ch, 2)}%), vẫn giữ.`;
    let s = '';
    if (L && L.het) s = `tín hiệu ${ngay(L.d)} ${L.hong ? 'đã hỏng' : 'hết hiệu lực'} ngày ${ngay(L.het)}${L.ly === 'thung' ? ' (thủng đáy cũ)' : ''} · `;
    s += f.day > 0 ? `đang hồi phiên thứ ${f.day}, chưa có phiên xác nhận.` : 'chưa có nỗ lực hồi mới.';
    return `<b class="mu">Chưa có</b> · ${s}`;
  }

  function trangThai(T, X){
    const tt = T.tt; if (!tt || !tt.ht) return '';
    const {kL, nL, ma50} = X;
    const h = tt.ht, S = TS[h.st] || TS[0], nh = NH[h.nhan], c = h.c || {};
    let phien = 0; for (let k = tt.S.length - 1; k >= 0 && tt.S[k][0] >= h.tu; k--) phien++;
    const pct = Math.round(nL[2] * 100), lech = (nL[1] / ma50[kL] - 1) * 100, giaLen = lech > 0;
    const tienOk = pct >= 120, vm = c.d_vimo ? 2 : c.b_vimo ? 0 : 1;
    const XA = '#18A34B', DO = '#E5484D', XAM = '#9CA3AF';
    // thang 3 nấc: Đứng ngoài — Chưa nên mua mới — Mua được
    const thu = [2, 0, 1], ten3 = ['Đứng ngoài', 'Chưa nên mua mới', 'Mua được'], mau3 = ['#E5484D', '#6B7280', '#18A34B'];
    const thang3 = `<div class="tq3">${thu.map((v, i) => `<div class="${v === h.st ? 'on' : ''}"><u style="${v === h.st ? `background:${mau3[i]}` : ''}"></u><span>${ten3[i]}</span></div>`).join('')}</div>`;
    // ô 1: dòng tiền (thanh 0–200%, vạch 120%)
    const cT = tienOk ? XA : pct < 80 ? DO : '#4B5563';
    const o1 = `<div class="o"><div class="l">Dòng tiền</div><div class="v" style="color:${cT}">${pct}%</div><div class="s">so với mức bình thường</div>
      <div class="tr"><u style="left:0;width:${Math.max(2, Math.min(100, pct / 2))}%;background:${cT}"></u><s style="left:60%"></s></div>
      <div class="f"><span>Cần ≥ 120%</span><em style="color:${tienOk ? XA : DO}">${tienOk ? 'Đạt' : 'Chưa đạt'}</em></div></div>`;
    // ô 2: xu hướng giá (lệch so với TB 50 phiên, thanh 2 phía ±15%)
    const cG = giaLen ? XA : DO, wl = Math.min(50, Math.abs(lech) / 15 * 50);
    const o2 = `<div class="o"><div class="l">Xu hướng giá</div><div class="v" style="color:${cG}">${lech > 0 ? '+' : '−'}${vn(Math.abs(lech), 1)}%</div><div class="s">so với TB 50 phiên</div>
      <div class="tr"><u style="${giaLen ? 'left:50%' : `left:${50 - wl}%`};width:${Math.max(1, wl)}%;background:${cG}"></u><s style="left:50%"></s></div>
      <div class="f"><span>Cần &gt; 0%</span><em style="color:${giaLen ? XA : DO}">${giaLen ? 'Đạt' : 'Chưa đạt'}</em></div></div>`;
    // ô 3: rủi ro bên ngoài (3 nấc)
    const cV = [XA, '#4B5563', DO][vm];
    const o3 = `<div class="o"><div class="l">Rủi ro bên ngoài</div><div class="v" style="color:${cV}">${['Thấp', 'Vừa', 'Cao'][vm]}</div><div class="s">lãi suất, USD thế giới</div>
      <div class="sg">${[0, 1, 2].map(i => `<u style="${i <= vm ? `background:${cV}` : ''}"></u>`).join('')}</div>
      <div class="f"><span>${vm === 2 ? 'Cao + giá yếu → đứng ngoài' : 'Không cản'}</span></div></div>`;
    return `<div class="tqL" style="--m:${S.mau}">
    <div class="q">Bây giờ có nên mua cổ phiếu mới?</div>
    <div class="an">${S.ten}</div>
    <div class="ly">${S.ly} <b>${S.ln}</b></div>
    ${thang3}
    <div class="mt">Trạng thái <b>${S.st}</b> từ ${ngay(h.tu)} · ${phien} phiên · cập nhật ${ngay(nL[0])}</div>
    ${nh ? `<div class="tqnh" style="background:${nh.nen}"><b style="background:${nh.mau}">${nh.ten}</b>${nh.mt}</div>` : ''}
    <div class="sh">${h.st === 1 ? 'Các yếu tố đang giữ trạng thái MUA ĐƯỢC' : 'Để chuyển sang MUA ĐƯỢC cần đạt cả dòng tiền và xu hướng giá'}</div>
    <div class="tqg">${o1}${o2}${o3}</div>
    <div class="tqftd" title="Ở Việt Nam khoảng 1/5 tín hiệu FTD hỏng trong 20 phiên và giá sau FTD không tốt hơn ngày thường — chỉ tham khảo, không đổi trạng thái."><b>FTD O'NEIL</b><span id="tqFtd">${ftdDong(FTD)}</span></div>
  </div>`;
  }

  function html(T, X){
    const ls = T.ls;
    const trai = trangThai(T, X);
    return `
<div class="tqdb">
  ${trai}
  <div class="tqR">
    <div class="tqhd"><div><div class="tqt">Trạng thái thị trường từ 2018</div>
      <div class="tqs">Chỉ số 150 cổ phiếu giao dịch nhiều nhất (01/2018 = 100), nền màu theo trạng thái.</div></div>
      <button class="tqzoom" data-z="gia" aria-label="Phóng to chart">⤢ Phóng to</button></div>
    ${chuGiai()}
    <div class="tqc" id="tqW1"><canvas id="tqC1" aria-label="Chỉ số 150 cổ phiếu giao dịch nhiều nhất, nền màu theo trạng thái thị trường"></canvas></div>
    <div class="tqkq">
      <div class="o g">Chỉ cầm khi MUA ĐƯỢC <b>+10,7%/năm</b><i>sụt tối đa −16,8%</i></div>
      <div class="o">Cầm suốt <b>+6,2%/năm</b><i>sụt tối đa −45,3%</i></div>
      <div class="ghi">VN-Index 01/2018 – 11/2026, không tính cổ tức và phí. Quá khứ không bảo đảm tương lai.</div>
    </div>
  </div>
</div>

<div class="card" id="tqEx">
  <div class="tqhd"><div><div class="tqt">VN-Index và phần còn lại khi bỏ nhóm Vin</div>
    <div class="tqs">Biểu đồ trên là VN-Index đầy đủ, vẫn có nhóm Vin. Biểu đồ dưới là cùng chỉ số đó nếu bỏ nhóm Vin ra. Mỗi biểu đồ ghi P/E, P/B tại các đỉnh, đáy lớn của chu kỳ.</div></div></div>
  <div id="tqExIn"><div class="mini">Đang tải dữ liệu…</div></div>
</div>

<div class="card">
  <div class="tqhd"><div><div class="tqt">Lãi suất tiết kiệm và cho vay</div>
    <div class="tqs">Lãi suất bình quân của các tổ chức tín dụng theo tháng, từ ${thg(ls.m[0])}.</div></div>
    <button class="tqzoom" data-z="ls" aria-label="Phóng to chart lãi suất">⤢ Phóng to</button></div>
  ${khoiLs(ls)}
  <div class="tqc" id="tqW3"><canvas id="tqC3" aria-label="Lãi suất tiết kiệm và cho vay theo tháng"></canvas></div>
</div>

<div class="ft">Dòng tiền = giá trị khớp lệnh bình quân 1 tháng so với bình quân 1 năm, toàn thị trường. Chỉ số 150 mã: mỗi đầu tháng chọn 150 mã có giá trị khớp lệnh bình quân lớn nhất tháng trước; mỗi phiên lấy trung bình % tăng/giảm của 150 mã (giá đã điều chỉnh cổ tức), cộng dồn từ 100 điểm ngày 02/01/2018. Xu hướng giá = chỉ số này so với đường trung bình 50 phiên.
FTD (Follow-Through Day, W. O'Neil): sau khi VN-Index giảm ≥ 8%, phiên thứ 4 trở đi của nhịp hồi tăng ≥ 1,25% với khối lượng lớn hơn phiên trước. Ở Việt Nam khoảng 1/5 FTD hỏng trong 20 phiên và giá sau FTD không tốt hơn ngày thường — chỉ tham khảo, không đổi trạng thái.
Nguồn: VNDirect, NHNN. Quy tắc cố định, không dùng mô hình học máy. Chỉ mang tính tham khảo, không phải khuyến nghị đầu tư.</div>`;
  }

  const NEN = ['rgba(0,0,0,0)', 'rgba(24,163,75,.14)', 'rgba(229,72,77,.12)'], TENST = ['Chưa nên mua mới', 'Mua được', 'Đứng ngoài'], MST = ['#6B7280', '#128A3E', '#D93D42'];
  const DUONG = '#334155';
  function chuGiai(){
    return `<div class="tqleg tqleg2">
      <span><i class="nen" style="background:${NEN[1]};border-color:rgba(24,163,75,.35)"></i>Mua được</span>
      <span><i class="nen" style="background:#fff"></i>Chưa nên mua mới</span>
      <span><i class="nen" style="background:${NEN[2]};border-color:rgba(229,72,77,.35)"></i>Đứng ngoài</span>
</div>`;
  }
  // nền màu theo trạng thái (vẽ trước đường giá)
  const nenTT = (X, i0) => ({id:'tqNen', beforeDatasetsDraw(ch){ const {ctx:g, chartArea:a, scales:{x}} = ch, st = X.st, n = X.N.length - i0; if (!st) return;
    g.save(); let k = 0;
    while (k < n) { const v = st[i0 + k]; let j = k; while (j + 1 < n && st[i0 + j + 1] === v) j++;
      if (v) { const x0 = k ? (x.getPixelForValue(k - 1) + x.getPixelForValue(k)) / 2 : a.left, x1 = j < n - 1 ? (x.getPixelForValue(j) + x.getPixelForValue(j + 1)) / 2 : a.right;
        g.fillStyle = NEN[v]; g.fillRect(x0, a.top, x1 - x0, a.bottom - a.top); }
      k = j + 1; }
    g.restore(); }});
  const FONT = 'Inter, system-ui, sans-serif';
  const pill = (g, text, x, y, bg, fg, bd) => { g.save(); g.font = '700 11.5px ' + FONT; const w = g.measureText(text).width + 14, h = 21;
    x = Math.max(w/2 + 2, Math.min(g.canvas.width / (window.devicePixelRatio || 1) - w/2 - 2, x));
    g.beginPath(); (g.roundRect ? g.roundRect(x - w/2, y - h/2, w, h, 10.5) : g.rect(x - w/2, y - h/2, w, h)); g.fillStyle = bg; g.fill();
    if (bd) { g.strokeStyle = bd; g.lineWidth = 1; g.stroke(); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + .5); g.restore(); };
  const cham = (g, x, y, c) => { g.save(); g.fillStyle = c + '33'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); g.restore(); };
  const trucX = cb => ({grid:{display:false}, border:{display:false}, ticks:{color:'#9CA3AF', maxRotation:0, autoSkip:false, callback:cb, font:{size:11, family:FONT}}});
  const trucY = f => ({position:'right', grid:{color:'#F1F3F5', drawTicks:false}, border:{display:false}, afterFit:s => { s.width = 50; },
    ticks:{color:'#9CA3AF', padding:8, callback:f, font:{size:11, family:FONT}}});
  // nhãn trục x: theo năm; khung ngắn (≤ 300 phiên) thì theo tháng
  function nhanX(lab){
    const ngan = lab.length <= 300;
    return function(v){ const d = lab[v], p = lab[v-1]; if (!d || !p) return '';
      if (ngan) { if (d.slice(0,7) === p.slice(0,7)) return ''; return (this.chart.width < 520 && +d.slice(5,7) % 2) ? '' : d.slice(5,7) + '/' + d.slice(2,4); }
      if (d.slice(0,4) === p.slice(0,4)) return ''; return this.chart.width < 520 ? (+d.slice(0,4) % 2 ? '' : d.slice(0,4)) : d.slice(0,4); };
  }
  const coBan = {responsive:true, maintainAspectRatio:false, animation:false, events:[], plugins:{legend:{display:false}, tooltip:{enabled:false}}};

  // chart giá: nền theo trạng thái + tam giác FTD (xanh giữ được, xám hỏng) + chấm hôm nay
  function veGia(cv, X, i0){
    const {N, kL, nL} = X, R = N.slice(i0), lab = R.map(r => r[0]);
    const nhan = {id:'tqNhan', afterDatasetsDraw(ch){ const {ctx:g, scales:{x, y}} = ch, nho = ch.width < 560;
      const px = x.getPixelForValue(kL - i0), py = y.getPixelForValue(nL[1]); cham(g, px, py, '#111827');
      const tn = nho ? 'Hôm nay' : 'Hôm nay · ' + TENST[X.st[kL]].toLowerCase(); pill(g, tn, px - (nho ? 24 : 70), py - 24, '#111827', '#fff'); }};
    return new Chart(cv, {type:'line', plugins:[nenTT(X, i0), nhan],
      data:{labels:lab, datasets:[{data:R.map(r => r[1]), borderWidth:2, pointRadius:0, tension:.2, borderCapStyle:'round', borderColor:DUONG}]},
      options:{...coBan, layout:{padding:{top:30, right:4, bottom:6}}, scales:{x:trucX(nhanX(lab)), y:trucY(v => vn(v, 0))}}});
  }
  // chart lãi suất theo tháng
  function veLs(cv, T){
    const ls = T.ls, M = ls.m;
    const doc = (top, bot) => (ctx) => { const {chart} = ctx, {ctx:g, chartArea:a} = chart; if (!a) return null;
      const gr = g.createLinearGradient(0, a.top, 0, a.bottom); gr.addColorStop(0, top); gr.addColorStop(1, bot); return gr; };
    const cuoi = {id:'tqCuoi', afterDatasetsDraw(ch){ const g = ch.ctx;
      ch.data.datasets.forEach((d, i) => { const m = ch.getDatasetMeta(i), p = m.data[m.data.length-1]; if (!p) return;
        cham(g, p.x, p.y, d.borderColor); pill(g, vn(d.data[d.data.length-1], 1) + '%', p.x - 30, p.y - 18, d.borderColor, '#fff');
        const p0 = m.data[0]; g.save(); g.font = '600 11px ' + FONT; g.fillStyle = d.borderColor; g.textAlign = 'left';
        g.fillText(vn(d.data[0], 1) + '%', p0.x + 2, p0.y - 9); g.restore(); }); }};
    return new Chart(cv, {type:'line', plugins:[cuoi],
      data:{labels:M, datasets:[
        {label:'Lãi cho vay', data:ls.lend, borderColor:LEND, borderWidth:2.6, pointRadius:0, tension:.35, fill:'start', backgroundColor:doc('rgba(15,122,61,.14)', 'rgba(15,122,61,0)')},
        {label:'Lãi tiết kiệm 6–12 tháng', data:ls.dep, borderColor:DEP, borderWidth:2.6, pointRadius:0, tension:.35, fill:'start', backgroundColor:doc('rgba(31,111,178,.16)', 'rgba(31,111,178,0)')}]},
      options:{...coBan, layout:{padding:{top:22, right:6}},
        scales:{x:trucX(function(v){ const m = M[v]; if (!m) return ''; const nho = this.chart.width < 520;
            return (nho ? (+m.slice(5) % 3 === 0 || v === 0) : true) ? (+m.slice(5)) + '/' + m.slice(2,4) : ''; }),
          y:{...trucY(v => vn(v, 0) + '%'), min:4, max:12}}}});
  }

  /* ---- con trỏ: tự vẽ bằng lớp phủ (không vẽ lại chart) -> mượt; ô thông tin rộng cố định ---- */
  function conTro(ds, noiDung){   // ds = [{chart, wrap, y:(i)=>giá trị, mau:(i)=>màu}]
    const lop = ds.map(d => { const v = document.createElement('div'); v.className = 'tqvx'; const c = document.createElement('div'); c.className = 'tqdot';
      d.wrap.appendChild(v); d.wrap.appendChild(c); return {v, c}; });
    const box = document.createElement('div'); box.className = 'tqbox'; ds[0].wrap.appendChild(box);
    let cho = null, xCuoi = null, wCuoi = null;
    const an = () => { lop.forEach(l => { l.v.style.opacity = 0; l.c.style.opacity = 0; }); box.style.opacity = 0; };
    const ve = () => { cho = null; const d0 = ds[0], ch = d0.chart, sx = ch.scales.x, n = ch.data.labels.length;
      const rect = wCuoi.getBoundingClientRect(), xx = xCuoi - rect.left;
      let i = Math.round(sx.getValueForPixel(xx)); if (!(i >= 0)) i = 0; if (i > n - 1) i = n - 1;
      ds.forEach((d, k) => { const c = d.chart, a = c.chartArea, px = c.scales.x.getPixelForValue(i), py = c.scales.y.getPixelForValue(d.y(i));
        const l = lop[k]; l.v.style.height = (a.bottom - a.top) + 'px'; l.v.style.top = a.top + 'px'; l.v.style.transform = `translateX(${px}px)`; l.v.style.opacity = 1;
        l.c.style.transform = `translate(${px - 6}px, ${py - 6}px)`; l.c.style.background = d.mau(i); l.c.style.opacity = 1; });
      const px = ch.scales.x.getPixelForValue(i), W = d0.wrap.clientWidth, bw = box.offsetWidth || 260;
      box.innerHTML = noiDung(i); box.style.transform = `translateX(${px + bw + 22 > W - 50 ? px - bw - 14 : px + 14}px)`; box.style.opacity = 1; };
    ds.forEach(d => {
      d.wrap.addEventListener('pointermove', e => { xCuoi = e.clientX; wCuoi = d.wrap; if (!cho) cho = requestAnimationFrame(ve); });
      d.wrap.addEventListener('pointerleave', () => { if (cho) { cancelAnimationFrame(cho); cho = null; } an(); });
    });
  }
  function hopGia(X, i0){ const N = X.N;
    return i => { const r = N[i0 + i], st = X.st[i0 + i], f = FTD && FTD.ds.find(o => o.d === r[0]);
      return `<div class="d">${ngay(r[0])}</div>
      <div class="r"><span>Chỉ số 150 mã (2018 = 100)</span><b>${vn(r[1], 1)}</b></div>
      <div class="r"><span>Tiền giao dịch / bình thường</span><b>${Math.round(r[2] * 100)}%</b></div>
      ${f ? `<div class="r"><span>FTD (VN-Index +${vn(f.ch, 2)}%)</span><b>${f.hong ? 'hỏng ' + ngay(f.het) : 'giữ được'}</b></div>` : ''}
      <div class="s" style="color:${st ? MST[st] : '#E5E7EB'}"><i style="background:${MST[st]}"></i>${TENST[st]}</div>`; }; }
  function ganGia(X, i0, c1, w1){ const N = X.N;
    conTro([{chart:c1, wrap:w1, y:i => N[i0 + i][1], mau:i => MST[X.st[i0 + i]]}], hopGia(X, i0)); }
  function ganLs(T, c3, w3){ const ls = T.ls;
    conTro([{chart:c3, wrap:w3, y:i => ls.lend[i], mau:() => LEND}], i => `<div class="d">Tháng ${thang(ls.m[i])}</div>
      <div class="r"><span><i style="background:${LEND}"></i>Lãi cho vay</span><b>${vn(ls.lend[i], 1)}%</b></div>
      <div class="r"><span><i style="background:${DEP}"></i>Lãi tiết kiệm 6–12T</span><b>${vn(ls.dep[i], 1)}%</b></div>`); }

  function veChart(T, X){
    if (typeof Chart === 'undefined') return;
    charts.forEach(c => { try { c.destroy(); } catch(e){} }); charts = [];
    const w1 = document.getElementById('tqW1'), w3 = document.getElementById('tqW3');
    const n = X.N.length, i0 = 0;
    const c1 = veGia(document.getElementById('tqC1'), X, i0), c3 = veLs(document.getElementById('tqC3'), T);
    ganGia(X, i0, c1, w1); ganLs(T, c3, w3);
    charts = [c1, c3];
    document.querySelectorAll('#view-tq .tqzoom').forEach(b => b.onclick = () => phongTo(b.dataset.z, T, X));
  }

  /* ---- phóng to: khung lớn, chọn khoảng thời gian ---- */
  let mcharts = [];
  function phongTo(loai, T, X){
    let m = document.getElementById('tqModal');
    if (!m) { m = document.createElement('div'); m.id = 'tqModal'; document.body.appendChild(m);
      m.addEventListener('click', e => { if (e.target === m) dong(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape') dong(); }); }
    const dong = () => { mcharts.forEach(c => { try { c.destroy(); } catch(e){} }); mcharts = []; m.style.display = 'none'; document.body.style.overflow = ''; };
    const KH = [['6 tháng', 125], ['1 năm', 250], ['3 năm', 750], ['Tất cả', 0]];
    const gia = loai === 'gia';
    m.innerHTML = `<div class="tqmp"><div class="tqmh"><div><b>${gia ? 'Trạng thái thị trường qua các năm' : 'Lãi suất tiết kiệm và cho vay'}</b>${gia ? '' : '<div class="tqms">Lãi suất bình quân của các tổ chức tín dụng theo tháng.</div>'}</div>
      ${gia ? `<div class="tqkh">${KH.map(([t, n]) => `<button data-n="${n}">${t}</button>`).join('')}</div>` : ''}
      <button class="tqx" aria-label="Đóng">✕</button></div>
      ${gia ? chuGiai() : khoiLs(T.ls)}
      <div class="tqmb"><div class="tqc" id="tqMW1" style="height:100%"><canvas id="tqMC1"></canvas></div></div></div>`;
    const tb = document.querySelector('.topbar'), nb = document.getElementById('nameBar');
    const tren = tb && tb.offsetParent ? Math.max(0, tb.getBoundingClientRect().bottom) : 0;
    const duoi = nb && getComputedStyle(nb).display !== 'none' ? nb.getBoundingClientRect().height : 0;
    m.style.top = tren + 'px'; m.style.bottom = duoi + 'px';
    m.style.display = 'flex'; document.body.style.overflow = 'hidden';
    m.querySelector('.tqx').onclick = dong;
    const ve = n => { mcharts.forEach(c => { try { c.destroy(); } catch(e){} }); mcharts = [];
      m.querySelectorAll('.tqvx,.tqdot,.tqbox').forEach(x => x.remove());
      if (gia) { const i0 = n ? Math.max(0, X.N.length - n) : 0;
        const a = veGia(document.getElementById('tqMC1'), X, i0);
        mcharts = [a]; ganGia(X, i0, a, document.getElementById('tqMW1'));
        m.querySelectorAll('.tqkh button').forEach(x => x.classList.toggle('on', +x.dataset.n === n)); }
      else { const a = veLs(document.getElementById('tqMC1'), T); mcharts = [a]; ganLs(T, a, document.getElementById('tqMW1')); } };
    m.querySelectorAll('.tqkh button').forEach(x => x.onclick = () => ve(+x.dataset.n));
    requestAnimationFrame(() => ve(gia ? 750 : 0));
  }
  // FTD: tải sau khi vẽ; hỏng thì ghi một dòng, không ảnh hưởng phần còn lại
  let ftdDangTai = false;
  function napFtd(){
    if (FTD || ftdDangTai) return; ftdDangTai = true;
    taiFtd().then(f => { FTD = f; const e = document.getElementById('tqFtd'); if (e) e.innerHTML = ftdDong(f);
        charts.concat(mcharts).forEach(c => { try { c.update('none'); } catch(err){} }); })
      .catch(() => { const e = document.getElementById('tqFtd'); if (e) e.innerHTML = '<span class="mu">Chưa tải được VN-Index — thử tải lại trang.</span>'; })
      .finally(() => { ftdDangTai = false; });
  }

  /* ===== VN-Index KHONG TINH NHOM VINGROUP (11/12/2026, anh Khoa: "lam bieu do VN-Index ex-Vin, cho len web de di sale") =====
     Du lieu: exvin_data.js (window.EXVIN) do workflow ex-vin.yml dung moi ngay (scripts/ex-vin.mjs) — nap luoi khi mo tab.
     d ngay · vni VN-Index · ex chi so khong Vin (noi tu cung moc 15/12/2017) · pe/pb khong Vin · peV/pbV VN-Index · w ty trong Vin (%). */
  const EXC = '#18A34B', VNC = '#475569';
  let exCharts = [], exKhoang = 0, exDangTai = false, exTo = false, exNghe = false;
  function exDatTo(bat){ const the = document.getElementById('tqEx'); if (!the || exTo === bat) return;
    exTo = bat; the.classList.toggle('to', bat); the.classList.toggle('thap', bat && innerHeight < 820); document.documentElement.classList.toggle('tqKhoa', bat); if (bat) the.scrollTop = 0;
    if (!exNghe) { exNghe = true; let hen = 0;
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && exTo) exDatTo(false); });
      window.addEventListener('hashchange', () => { if (exTo) exDatTo(false); });
      window.addEventListener('resize', () => { if (!exTo) return; clearTimeout(hen); hen = setTimeout(() => { if (!exTo) return; const t = document.getElementById('tqEx'); if (t) t.classList.toggle('thap', innerHeight < 820); exVe(); }, 180); }); }
    exVe(); }
  function exNap(){
    const box = document.getElementById('tqExIn'); if (!box) return;
    if (window.EXVIN && window.EXVIN.d && window.EXVIN.d.length > 500) { exVe(); return; }
    if (exDangTai) return; exDangTai = true;
    const s = document.createElement('script'); s.src = 'exvin_data.js';
    s.onload = () => { exDangTai = false; if (window.EXVIN && window.EXVIN.d && window.EXVIN.d.length > 500) exVe(); else box.innerHTML = '<div class="mini">Chưa có dữ liệu — thử tải lại trang.</div>'; };
    s.onerror = () => { exDangTai = false; box.innerHTML = '<div class="mini">Chưa tải được dữ liệu — thử tải lại trang.</div>'; };
    document.head.appendChild(s);
  }
  // dinh / day lon cua chi so khong Vin (zigzag 20%) -> ghi P/E, P/B tai do
  function exMoc(p, pe){ const n = p.length, o = []; let dir = 0, hi = 0, lo = 0;        // dinh/day lon: dao chieu >= 18%
    for (let i = 1; i < n; i++) { if (p[i] > p[hi]) hi = i; if (p[i] < p[lo]) lo = i;
      if (dir <= 0 && p[i] >= p[lo] * 1.18) { o.push({ k: lo, day: 1 }); dir = 1; hi = i; lo = i; }
      else if (dir >= 0 && p[i] <= p[hi] * 0.82) { o.push({ k: hi, day: 0 }); dir = -1; lo = i; hi = i; } }
    if (dir === 1 && p[n - 1] <= p[hi] * 0.9) o.push({ k: hi, day: 0 });                // dinh gan nhat: da lui >= 10% (chua du 18%)
    if (dir === -1 && p[n - 1] >= p[lo] * 1.1) o.push({ k: lo, day: 1 });
    return o.filter(m => m.k > 0 && pe[m.k] != null); }
  function exVe(){
    const E = window.EXVIN, box = document.getElementById('tqExIn'); if (!E || !box) return;
    const n = E.d.length, L = n - 1, so = (v, d = 1) => v == null ? '—' : vn(v, d), mmyy = d => d.slice(5, 7) + '/' + d.slice(0, 4);
    const moc = exMoc(E.ex, E.pe), mocV = exMoc(E.vni, E.peV), day = moc.filter(m => m.day);
    const coPe = E.pe.filter(v => v != null), reHon = coPe.filter(v => v < E.pe[L]).length;
    let kd = 0; for (let i = 1; i < n; i++) if (E.ex[i] > E.ex[kd]) kd = i;                         // dinh cao nhat cua phan khong Vin
    const tuDinh = (E.ex[L] / E.ex[kd] - 1) * 100, vniTuDinh = (E.vni[L] / E.vni[kd] - 1) * 100, dau = v => (v > 0 ? '+' : v < 0 ? '−' : '') + vn(Math.abs(v), 1) + '%';
    const soDay = day.slice(-2).map(m => `đáy ${mmyy(E.d[m.k])} là <b>${so(E.pe[m.k])}</b>`).join(', ');
    box.innerHTML = `
      <div class="tqexk">
        <div class="o"><span><i style="background:${VNC}"></i>VN-Index (có nhóm Vin)</span><b>${so(E.vni[L], 0)}</b><em>P/E <b>${so(E.peV[L])}</b> · P/B <b>${so(E.pbV[L], 2)}</b></em></div>
        <div class="o g"><span><i style="background:${EXC}"></i>Không tính nhóm Vin</span><b>${so(E.ex[L], 0)}</b><em>P/E <b>${so(E.pe[L])}</b> · P/B <b>${so(E.pb[L], 2)}</b></em></div>
        <div class="o"><span>Nhóm Vin chiếm</span><b>${so(E.w[L])}%</b><em>vốn hóa VN-Index</em></div>
        <div class="o"><span>Không Vin từ đỉnh ${mmyy(E.d[kd])}</span><b>${dau(tuDinh)}</b><em>VN-Index cùng giai đoạn <b>${dau(vniTuDinh)}</b></em></div>
      </div>
      <div class="tqexn">Bỏ ${E.loai.join(', ')} ra, phần còn lại của thị trường đang giao dịch ở P/E <b>${so(E.pe[L])}</b> (VN-Index ${so(E.peV[L])}) — từ ${mmyy(E.d[0])} đến nay chỉ có <b>${vn(reHon, 0)}</b> trong ${vn(coPe.length, 0)} phiên P/E thấp hơn hôm nay${soDay ? `; ${soDay}` : ''}.</div>
      <div class="tqexh"><div class="tqt tqt2" style="margin:0"><i class="tqvach" style="background:${VNC}"></i>VN-Index (có nhóm Vin) <span class="tqvh">ô ghi P/E, P/B tại các đỉnh, đáy lớn của chu kỳ</span></div>
        <div class="tqexr"><div class="tqkh2">${[['3 năm', 750], ['5 năm', 1250], ['Tất cả', 0]].map(([t, k]) => `<button data-n="${k}" class="${k === exKhoang ? 'on' : ''}">${t}</button>`).join('')}</div>
          <button class="tqpt" id="tqExTo" title="${exTo ? 'Thu nhỏ (Esc)' : 'Phóng to toàn màn hình'}"><svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${exTo ? '<path d="M6 2v4H2M10 14v-4h4M10 2v4h4M6 14v-4H2"/>' : '<path d="M2 6V2h4M14 10v4h-4M14 6V2h-4M2 10v4h4"/>'}</svg>${exTo ? 'Thu nhỏ' : 'Phóng to'}</button></div></div>
      <div class="tqc" id="tqExW1" style="height:260px"><canvas id="tqExC1" aria-label="VN-Index, ghi P/E và P/B tại các đỉnh đáy lớn"></canvas></div>
      <div class="tqt tqt2"><i class="tqvach" style="background:${EXC}"></i>VN-Index không tính nhóm Vin <span class="tqvh">bỏ ${E.loai.join(', ')} · ô ghi P/E, P/B của phần còn lại</span></div>
      <div class="tqc" id="tqExW2" style="height:260px"><canvas id="tqExC2" aria-label="VN-Index không tính nhóm Vingroup, ghi P/E và P/B tại các đỉnh đáy lớn"></canvas></div>
      <div class="ft" style="margin-top:8px">Cách tính: chỉ số không Vin = VN-Index trừ phần đóng góp của ${E.loai.join(', ')} theo tỷ trọng vốn hóa từng ngày, nối từ cùng mốc ${ngay(E.d[0])}. P/E, P/B = (vốn hóa − vốn hóa nhóm Vin) ÷ (lợi nhuận, vốn chủ − phần của nhóm Vin).
      Nguồn: VNDirect, cập nhật ${ngay(E.asof)}. P/E trước giữa 2022 theo số VNDirect ghi nhận lại nên có thể thấp hơn số tính đúng thời điểm; giai đoạn VIC lỗ (2022) phần lợi nhuận của VIC tính là 0. Chỉ mang tính tham khảo, không phải khuyến nghị đầu tư.</div>`;
    box.querySelectorAll('.tqkh2 button').forEach(b => { b.onclick = () => { exKhoang = +b.dataset.n; exVe(); }; });
    const nutTo = document.getElementById('tqExTo'); if (nutTo) nutTo.onclick = () => exDatTo(!exTo);
    if (exTo) { const the = document.getElementById('tqEx'), w1 = document.getElementById('tqExW1'), w2 = document.getElementById('tqExW2');   // phong to: hai bieu do chia nhau phan man hinh con lai
      const tr = the.getBoundingClientRect(), nd = box.getBoundingClientRect().bottom - tr.top + the.scrollTop + 14, du = innerHeight - (nd - 520), h1 = Math.max(210, Math.floor(du / 2) - 1), h2 = h1;
      w1.style.height = h1 + 'px'; w2.style.height = h2 + 'px'; }
    exCharts.forEach(c => { try { c.destroy(); } catch(e){} }); exCharts = [];
    if (typeof Chart === 'undefined') return;
    const i0 = exKhoang ? Math.max(0, n - exKhoang) : 0, lab = E.d.slice(i0), cat = a => a.slice(i0);
    const ds = (data, mau, w) => ({ data, borderColor: mau, borderWidth: w, pointRadius: 0, tension: .15, spanGaps: true });
    const nhanMoc = (gt, ms, PE, PB, mau) => ({ id: 'exMoc', afterDatasetsDraw(ch){ const { ctx: g, chartArea: a, scales: { x, y } } = ch, nho = ch.width < 620, dat = [];   // man hinh hep: chi ghi cac day
      const cot = ch.data.datasets.map((d, i) => ch.getDatasetMeta(i).data);
      const bien = (x0, x1, tren) => { let v = tren ? 1e9 : -1e9;                                    // mep tren / mep duoi cua cac duong trong khoang be ngang o chu
        cot.forEach(pts => { for (const p of pts) { if (p.x < x0) continue; if (p.x > x1) break; if (p.skip || !(p.y === p.y)) continue; v = tren ? Math.min(v, p.y) : Math.max(v, p.y); } }); return v; };
      const dsMoc = ms.filter(m => m.k >= i0 && m.k < L && (!nho || m.day)); if (nho) dsMoc.reverse();                 // man hinh hep: uu tien moc gan nhat
      [{ k: L, nay: 1, day: !nho && gt[L] <= gt[Math.max(i0, L - 60)] }].concat(dsMoc).forEach(m => {   // diem hien tai ghi truoc de luon co cho
        const px = x.getPixelForValue(m.k - i0), py = y.getPixelForValue(gt[m.k]);
        const t = (m.nay ? (nho ? 'Nay' : 'Hiện tại ' + vn(gt[m.k], 0)) : (nho ? '' : m.day ? 'Đáy ' : 'Đỉnh ') + mmyy(E.d[m.k])) + (nho ? ' · P/E ' + so(PE[m.k]) : ' · P/E ' + so(PE[m.k]) + ' · P/B ' + so(PB[m.k], 2));
        g.save(); g.font = '700 11.5px ' + FONT; const w = g.measureText(t).width + 16; g.restore();
        const huong = m.day ? 1 : -1, kep = v => Math.max(a.left + w / 2, Math.min(a.right - w / 2, v));
        let tx = 0, ty = 0, tot = null;
        const dung = () => dat.some(v => Math.abs(v.x - tx) < (v.w + w) / 2 + 4 && Math.abs(v.y - ty) < 23);
        const ngoai = () => ty < a.top - 16 || ty > a.bottom - 3;
        for (const cx of [kep(px), kep(px - w / 2 + 18), kep(px + w / 2 - 18)]) {                      // o chu: giua, lech trai, lech phai — chon cho gan diem nhat
          const tren = bien(cx - w / 2 - 3, cx + w / 2 + 3, true) - 16, duoi = bien(cx - w / 2 - 3, cx + w / 2 + 3, false) + 16;   // nam ngoai duong, khong de len
          const gan = m.day ? duoi : tren, xa = m.day ? tren : duoi; tx = cx;
          for (const c of (nho ? [gan, gan + huong * 24] : [gan, gan + huong * 24, gan + huong * 48, xa])) { ty = c; if (dung() || ngoai()) continue;
            const xaDiem = Math.abs(ty - py) + (c === xa ? 90 : 0); if (!tot || xaDiem < tot.d - 8) tot = { x: tx, y: ty, d: xaDiem }; break; } }
        if (!tot) return; tx = tot.x; ty = tot.y;
        dat.push({ x: tx, y: ty, w });
        g.save(); g.strokeStyle = 'rgba(71,85,105,.55)'; g.lineWidth = 1; g.setLineDash([2, 2]); g.beginPath(); g.moveTo(px, py); g.lineTo(px, ty + (ty > py ? -10 : 10)); g.stroke(); g.restore();
        if (m.nay) { cham(g, px, py, mau); pill(g, t, tx, ty, mau, '#fff'); return; }
        cham(g, px, py, m.day ? '#128A3E' : '#475569'); pill(g, t, tx, ty, '#fff', m.day ? '#128A3E' : '#374151', m.day ? '#9FD9B4' : '#D1D5DB'); }); } });
    const bd = (id, gt, mau, ms, PE, PB) => new Chart(document.getElementById(id), { type: 'line', plugins: [nhanMoc(gt, ms, PE, PB, mau)],
      data: { labels: lab, datasets: [ds(cat(gt), mau, 2)] },
      options: { ...coBan, layout: { padding: { top: 26, right: 4, bottom: 4 } }, scales: { x: trucX(nhanX(lab)), y: { ...trucY(v => vn(v, 0)), grace: '16%' } } } });
    const c1 = bd('tqExC1', E.vni, VNC, mocV, E.peV, E.pbV), c2 = bd('tqExC2', E.ex, EXC, moc, E.pe, E.pb);   // hai bieu do rieng: co Vin / khong Vin
    exCharts = [c1, c2];
    box.querySelectorAll('.tqvx,.tqdot,.tqbox').forEach(x => x.remove());
    conTro([{ chart: c1, wrap: document.getElementById('tqExW1'), y: i => E.vni[i0 + i], mau: () => VNC }, { chart: c2, wrap: document.getElementById('tqExW2'), y: i => E.ex[i0 + i], mau: () => EXC }],
      i => { const k = i0 + i; return `<div class="d">${ngay(E.d[k])}</div>
        <div class="r"><span><i style="background:${VNC}"></i>VN-Index (có Vin)</span><b>${so(E.vni[k], 0)}</b></div>
        <div class="r"><span>P/E · P/B</span><b>${so(E.peV[k])} · ${so(E.pbV[k], 2)}</b></div>
        <div class="r"><span><i style="background:${EXC}"></i>Không tính nhóm Vin</span><b>${so(E.ex[k], 0)}</b></div>
        <div class="r"><span>P/E · P/B</span><b>${so(E.pe[k])} · ${so(E.pb[k], 2)}</b></div>
        <div class="r"><span>Nhóm Vin / vốn hóa VN-Index</span><b>${so(E.w[k])}%</b></div>`; });
    if (location.hash === '#ex-vin' && !exVe.daCuon) { exVe.daCuon = 1; setTimeout(() => { const c = document.getElementById('tqEx'); if (c) c.scrollIntoView({ block: 'start' }); }, 80); }
  }

  function render(){
    const el = document.getElementById('view-tq'); if (!el) return;
    const T = window.TQ;
    if (!T || !T.N || T.N.length < 300) { el.innerHTML = '<div class="card"><b>Toàn cảnh thị trường</b><div class="mini" style="margin-top:6px">Chưa tải được dữ liệu — thử tải lại trang.</div></div>'; return; }
    css();
    const X = tinh(T);
    if (!ve) { el.innerHTML = html(T, X); veChart(T, X); ve = true; napFtd(); exNap(); }
    else { charts.concat(exCharts).forEach(c => { try { c.resize(); } catch(e){} }); }
  }
  function hien(){
    document.querySelectorAll('[id^="view-"]').forEach(x => { x.style.display = 'none'; });
    const e = document.getElementById('view-tq'); if (e) e.style.display = '';
    document.querySelectorAll('.nav-link').forEach(x => x.classList.toggle('active', x.dataset.view === 'tq'));
    const fd = document.getElementById('footDisc'); if (fd) fd.style.display = 'none';
    try { gtag('event', 'view_tab', {tab_name: 'tq'}); } catch(err){}
    render();
  }
  (function(){ const _sv = window.showView; if (!_sv || window.__svTQ) return; window.__svTQ = 1;
    window.showView = function(v){ if (v === 'tq') { hien(); return; }
      const e = document.getElementById('view-tq'); if (e) e.style.display = 'none';
      return _sv.apply(this, arguments); };
  })();
  function them(){
    const nav = document.querySelector('nav'); if (!nav || document.getElementById('view-tq')) return;
    const b = document.createElement('button'); b.className = 'nav-link'; b.dataset.view = 'tq'; b.textContent = 'Toàn cảnh';
    b.onclick = function(){ hien(); try { history.replaceState(null, '', '#toan-canh'); } catch(e){} };
    const first = nav.querySelector('button'); nav.insertBefore(b, first ? first.nextSibling : null);
    // nút tab gốc chuyển view nội bộ (không qua window.showView) -> tự ẩn view-tq
    nav.addEventListener('click', function(e){ const t = e.target.closest('button'); if (!t || !t.dataset.view || t.dataset.view === 'tq') return;
      const v = document.getElementById('view-tq'); if (v) v.style.display = 'none';
      if (location.hash === '#toan-canh') try { history.replaceState(null, '', location.pathname + location.search); } catch(err){} }, true);
    setInterval(function(){ const v = document.getElementById('view-tq'); if (!v || v.style.display === 'none') return;
      const khac = [].slice.call(document.querySelectorAll('[id^="view-"]')).filter(x => x !== v && x.style.display !== 'none' && x.offsetParent !== null);
      if (khac.length) v.style.display = 'none'; }, 700);
    const wrap = document.getElementById('view-market').parentElement;
    const d = document.createElement('div'); d.id = 'view-tq'; d.style.display = 'none';
    const foot = wrap.querySelector('footer'); wrap.insertBefore(d, foot || null);
    if (location.hash === '#toan-canh' || location.hash === '#ex-vin') setTimeout(hien, 300);   // link chia sẻ cho khách (#ex-vin: cuộn tới thẻ VN-Index không Vin)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', them); else them();
})();
