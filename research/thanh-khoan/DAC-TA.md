# Đặc tả trước khi chạy — Nền chặt nổ ở mã thanh khoản thấp (07/12/2026)

Anh Khoa: "phải nghiên cứu liên tục học thêm — deal KLB tăng mạnh ghê, còn TLG hôm nay nữa". Viết và đẩy TRƯỚC khi có số.

## Hai ca kích hoạt (số đo bằng nến dchart lấy 07/12 21:39)
- **KLB 25/11/2026**: +6,9%, KL 5,9×, nền 30 phiên 11,3%, nền 10/30 = 0,17 (siêu chặt), LNST Q3 −12,8% (qua W) — **trượt vì GTGD TB20 2,8 tỷ < 15 và giá < MA50**.
  Sau đó 8 phiên: 10,90 → 16,50 (+51%), có 5 phiên trần.
- **TLG 07/12/2026**: +6,8%, KL 8,8×, nền 7,5%, 10/30 = 0,28, > MA50, LNST Q3 +41% — **trượt chỉ vì GTGD TB20 (gồm phiên nổ) 10,6 tỷ < 15**.
  Trước phiên nổ TB20 ~6 tỷ → cũng không vào watchlist (ngưỡng 10 tỷ).

## Câu hỏi
Nền dáng B★ (đủ mọi luật B★ trừ thanh khoản) ở mã GTGD thấp có lãi không, và có mua được thật không?

## Cách đo
- Sự kiện: luật engine (tăng ≥ 6,3% HOSE / 8,8% HN, KL ≥ 2×TB20, nền 30 phiên ≤ 12% không trần, 10/30 ≤ 0,6, nền ≥ 5%, > MA50, lọc W LNST 0–25%),
  không chồng vị thế; luật bán E0. Dữ liệu web repo `data/eps/` (700 mã, đến 04/12/2026).
- GTGD TB20 gồm phiên nổ, tính bằng **giá gốc** (dựng lại từ hệ số `nhay_gia`) — tránh lỗi giá điều chỉnh cổ tức của engine.
- Nhóm: < 3 tỷ · 3–7 · 7–15 · ≥ 15 (≈ B★ hiện tại).
- Hai cách vào: (V1) giá đóng cửa phiên nổ; (V2) **giá mở cửa phiên sau** (thực tế khi trần trắng bên bán — mã kém thanh khoản thường không mua được trần).
  Ghi % phiên nổ đóng ở giá cao nhất ≥ trần (proxy "trần").
- Đo: lãi TB/deal, trung vị, thắng, tổng; 2014–2020 vs 2021–nay; t theo deal; phí 0,4% khứ hồi.

## Tiêu chí (chọn trước)
Đề xuất hạ ngưỡng 15 tỷ xuống nhóm X chỉ khi nhóm X với cách vào V2: ≥ 30 deal, TB > 0 ở **cả** hai giai đoạn, t gộp ≥ 2,
và không tệ hơn nhóm ≥ 15 tỷ quá 3 điểm %/deal. Đạt thì tỷ trọng vẫn theo trần thanh khoản (≤ 20% TB20 → 2×TB20 %, tối thiểu 5%).
Phụ (chỉ báo cáo): điều kiện > MA50 trong nhóm ≥ 15 tỷ (dáng B★ nhưng ≤ MA50 như KLB) — lãi so với > MA50.

## Giới hạn
Mã còn niêm yết; danh sách 700 mã của web (mã quá kém thanh khoản không có); KL dchart không chỉnh chia tách; không mô phỏng được hàng chờ trần.
