# Đặc tả trước khi chạy — Tăng trưởng EPS thay cho tăng trưởng LNST (06/12/2026)

Anh Khoa: "người ta đo độ tăng trưởng của EPS chứ không phải của lợi nhuận". Viết và đẩy lên TRƯỚC khi có số.

## Định nghĩa
- LNST mẹ quý: VNDirect finfo 23000 (thiếu thì 23003), as-of = createdDate sớm nhất của quý (như engine `ffQuy`).
- Số cổ phiếu cuối quý S_q = vốn điều lệ 14110 / 10.000.
- Thưởng/cổ tức cổ phiếu: VNDirect `events` STOCKDIV + KINDDIV (tỷ lệ 100:x, ngày GDKHQ).
- Bước nhảy cổ phiếu mỗi quý j_q = S_q / S_{q-1}. Nếu có đợt thưởng hệ số f với GDKHQ trong (cuối q-1 − 60 ngày, cuối q] và
  |j/f − 1| < 3% thì đó là thưởng, phần pha loãng thật = j/f; không khớp thì j coi là pha loãng thật (phát hành, ESOP, hoán đổi).
- Pha loãng 4 quý D_t = tích phần pha loãng thật của 4 quý t-3..t. EPS YoY = (LN_t / LN_{t-4}) / D_t − 1 (tính trên |LN_{t-4}| như engine;
  lỗ → lãi = 999 như engine). Thiếu vốn điều lệ ở một quý → D = 1 và ghi lại số ca.
- Biến thể phụ "EPS thô" = LN/S không trừ thưởng (kiểu nhiều trang dữ liệu VN) — chỉ báo cáo, không dùng để quyết.

## Câu hỏi và phép thử (ghi trước)
H1. Pha loãng có đủ lớn để đổi phân loại không? Đếm số quý-mã có D ≥ 1,05 và số quý đổi nhóm (<0 / 0–25 / ≥25).
H2. Luật lọc W của B★ (LN YoY 0–25% → W) dùng EPS YoY thay LN YoY:
   - Tái tạo engine bằng LN trước; phải khớp ≥ 95% dấu X đang có trong `signals_data.js`, không khớp thì dừng, không kết luận.
   - Đổi sang EPS: liệt kê deal mất (X→W) và deal thêm (W→X), lãi/lỗ từng deal theo luật bán E0 của engine.
   - Kết luận "đổi sang EPS" chỉ khi: tổng lãi % (mỗi deal 1 đơn vị) tăng VÀ nhóm deal bị đổi khác 0 có ý nghĩa
     (bootstrap 2.000 lần, p < 0,05). Nhóm đổi < 8 deal → "không đủ mẫu, giữ LN".
H3. Toàn thị trường (mã thanh khoản, GTGD TB20 ≥ 1 tỷ lúc công bố): lợi nhuận vượt TB đều 60 phiên sau ngày as-of.
   - So nhóm "LN tăng nhưng EPS giảm vì pha loãng" (LN YoY ≥ 0, EPS YoY < 0) với nhóm "cả hai tăng, LN YoY cùng khoảng".
   - So sức dự báo: chênh lệch nhóm 5 (cao nhất − thấp nhất) theo LN YoY vs theo EPS YoY, cùng giai đoạn.
   - Học 2014–2020, kiểm tra 2021–nay. EPS "tốt hơn" chỉ khi tốt hơn ở CẢ hai giai đoạn, t Newey-West của hiệu số ≥ 2 ở giai đoạn học.
   - Áp dụng cho điều kiện "LNST quý ≥ cùng kỳ" của mô hình 3 mức: so nhóm LN ≥ cùng kỳ vs EPS ≥ cùng kỳ (chỉ báo cáo, không đổi web).

## Giới hạn biết trước
- Chỉ mã còn niêm yết (danh sách web ∪ tín hiệu) → thiên lệch sống sót.
- Vốn điều lệ VNDirect trễ sau đợt thưởng (CLAUDE.md: HPG Q2/2026) → khớp sự kiện ±60 ngày giảm nhưng không hết lỗi.
- Giá dchart tải hôm nay (đã điều chỉnh cổ tức đến nay) → dấu X lịch sử có thể lệch vài chỗ so với lúc phát hành.
