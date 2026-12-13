# Đặc tả trước khi chạy — Mô hình mua sóng tuần: dòng tiền + siết cung + triển vọng BCTC (13/12/2026)

Anh Khoa: "tư duy khác — mua theo sóng tuần, dự đoán kiểu dòng tiền vào > ra, cải thiện chỉ số dòng tiền, triển vọng BCTC, siết cung không còn
hàng để bán (xem cả quá trình vận động) rồi mới action buy; bán vẫn ưu tiên theo ngày nếu gãy; đừng đi theo B★ vì nó đu theo ngày".
Viết và đẩy TRƯỚC khi có số. Dữ liệu web repo `data/eps/` (700 mã, nến ngày, BCTC quý point-in-time, đến 04/12/2026).

## Vũ trụ (mỗi cuối tuần)
GTGD TB20 (giá gốc) ≥ 10 tỷ; xu hướng lớn: đóng tuần > MA30 tuần và MA30w ≥ MA30w 4 tuần trước; từ 2014.

## Ba nhóm điều kiện (tính bằng dữ liệu đến hết phiên cuối tuần)
- **F1 Dòng tiền vào > ra, đang cải thiện**: UD50 = tổng KL các phiên tăng / tổng KL các phiên giảm trong 50 phiên gần nhất ≥ 1,3
  VÀ UD50 hiện tại > UD50 của 25 phiên trước.
- **F2 Siết cung**: 4 đóng tuần gần nhất dao động ≤ 8%; KL TB 20 phiên gần nhất ≤ 0,75 × KL TB 100 phiên trước đó (KL cạn);
  giá đóng ≥ 85% đỉnh 250 phiên (nằm gần đỉnh, không phải dao rơi).
- **F3 Triển vọng BCTC**: LNST mẹ quý gần nhất YoY ≥ 25% (hoặc lỗ → lãi) VÀ quý trước đó YoY ≥ 0.
Tín hiệu chính **C = F1 & F2**; **C3 = F1 & F2 & F3**. Không giữ trùng mã.

## Mua / bán
- Mua **mở cửa thứ Hai** sau tuần đủ điều kiện (call khách cuối tuần). Báo thêm mua đóng cửa thứ Sáu.
- Bán **theo ngày** (XD, chính): đóng cửa ≤ −7% giá mua → bán; đã có lúc lãi ≥ 25% → 2 phiên đóng dưới MA10 thì bán; còn lại 2 phiên đóng dưới MA20 thì bán.
  Sớm nhất phiên T+2. Biến thể XD50: 2 phiên đóng dưới MA50 hoặc −10% (giữ sóng dài hơn) — chỉ báo cáo. Phí 0,4% khứ hồi.

## Đối chứng và tiêu chí
- **Giả dược**: tuần bất kỳ trong vũ trụ (lấy mẫu 20%), cùng cách mua/bán. Lợi thế = lãi/lệnh của tín hiệu − giả dược cùng tháng (t theo cụm tháng).
- 5 phép chính (Holm): F1, F2, F3, C, C3 so giả dược, gộp 2014–nay.
- **"Dùng được"** khi C hoặc C3: qua Holm, lợi thế > 0 ở **cả** 2014–2020 và 2021–nay, và danh mục (5 vị thế × 20%, không margin, xếp theo UD50)
  2021–nay có Sharpe ≥ 1,0 và sụt tối đa ≤ 20%. Báo thêm: so với B★ (E0) cùng luật vốn, và có bắt sớm được deal B★ không (tín hiệu trong 8 tuần trước phiên nổ B★).
- Không chỉnh ngưỡng sau khi thấy số; biến thể thêm ghi rõ hậu kiểm.

## Giới hạn
Không có dữ liệu khối ngoại / tự doanh / lệnh chủ động mua-bán trong kho web → "dòng tiền" đo bằng KL phiên tăng/giảm (xấp xỉ). Mã còn niêm yết.
