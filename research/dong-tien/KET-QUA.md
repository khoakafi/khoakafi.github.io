# Dòng tiền thật (khối ngoại, sổ lệnh, tự doanh) → mua sóng tuần — KẾT QUẢ (13/12/2026)

Đặc tả viết trước: `DAC-TA.md`. Script: `a_dt.py` (`python3 research/dong-tien/a_dt.py data/eps data/dong-tien`), số in ở `a_dt.txt`.
Kết luận: **KHÔNG DÙNG**. Chưa có điều kiện dòng tiền nào qua Holm, và danh mục 2021– không đạt chuẩn "dùng được" (Sharpe ≥ 1).

## Dữ liệu (`data/dong-tien/`, workflow `dong-tien-tai.yml` 12 mảnh ~35 phút, `dong-tien-nn-vnd.yml`)
- `dat_lenh.json.gz`: CafeF ThongKeDL 2014→12/2026, 700 mã (số lệnh, KL đặt mua/bán). **CafeF chỉ trả 30 dòng/trang**: bản đầu cắt 7 trang nên mất tháng 1–2 mỗi năm, đã sửa.
  CafeF chỉ có lịch sử ở **sàn hiện tại** của mã: thiếu giai đoạn trước khi chuyển sàn (ACB, SHB, VCG, LPB, BSR, HVN, VIB, POW…) và thời gian ở UPCoM. Phủ 2018–20 ~88%, 2022– 96–98%.
- `khoi_ngoai.json.gz`: CafeF GDKhoiNgoai, **hỏng 02/2019–07/2021** (tháng trống, ngày ghi trùng số khác nhau) → thay bằng `khoi_ngoai_vnd.json.gz`
  (VNDirect `foreigns` 30/08/2018–2021; khớp CafeF 98% phiên trùng). Ngày CafeF trùng số khác nhau thì bỏ.
- `tu_doanh.json.gz`: VNDirect `proprietary_trading` từ 17/05/2022.
- Đối chiếu: KL đặt ≥ KL khớp ~100% ngày; tương quan với KL file giá đỉnh ở trễ 0 → không lệch ngày.

## Kết quả (lãi/lệnh hơn mua tuần bất kỳ cùng vũ trụ, t theo cụm tháng)
| Nhóm | 2014–20 | 2021– | Tất cả | p |
|---|---|---|---|---|
| K1 khối ngoại mua ròng ≥ 3% GTGD 20 phiên, tăng | −0,34 (t −1,2) | +0,20 | −0,09 | 0,66 |
| K2a đặt mua/đặt bán ≥ 1,2, tăng | +1,74 (t 1,8) | −0,22 | +0,80 | 0,20 |
| K2b cung cạn (KL đặt bán ≤ 0,8× 100 phiên) + gần đỉnh | +0,48 | +0,44 | +0,46 | 0,038 |
| D1 = K1 + K2a | −0,53 | +4,05 (t 1,75) | +1,89 | 0,20 |
| **D2 = K2a + K2b** | +8,92 (t 2,27) | +2,20 (t 1,32) | +5,29 | 0,013 |
| D3 = cả ba | n 10 | | −1,32 | 0,31 |
| Tự doanh mua ròng ≥ 2% (2022–) | | −0,47 | | — |
Holm (6 phép thử): ngưỡng đầu 0,0083 → **không cái nào qua**.

Danh mục 5 × 20%: D2 2014– +9,5%/năm sụt −9,9%; **2021– +5,0%/năm, Sharpe 0,55** (B★ mua mở cửa phiên sau +19,9%/năm).

## Kiểm lại (2 tác tử, không tìm thấy lỗi đổi kết luận)
- D2 dựa vào vài lệnh lớn: TCM +224%, KBC +138% (11/2020) chiếm 1/3 tổng; lệnh trung vị −0,4%; bỏ 3 lệnh tốt nhất → p 0,067, bỏ 10 → −0,31.
  2026: 0/10 lệnh thắng. Ngưỡng 1,2/0,8 gần ô tốt nhất của lưới (K2a 1,1 → 2021– ≈ 0), không phải vùng ổn định.
- K2b từ KL đặt bán tương quan 0,92 với KL khớp thường → sổ lệnh gần như không thêm gì (p 0,035 vs 0,47).
- K2a đo phần lớn **phiên trần** (lệnh mua dư không khớp): tuần K2a có TB 2,3 phiên trần trong 20 phiên trước (giả dược 0,9).
- Khối ngoại mua ròng trước phiên nổ B★: +6,8%/deal vs bán ròng +7,5% → không lọc được B★.
- Hậu kiểm (không dùng): luật không cần sổ lệnh (KL phiên tăng/giảm ≥ 1,2 + KL cạn) +1,27/lệnh p 0,025, đều hơn 2 giai đoạn nhưng nhỏ.

## Bài học
Dòng tiền "thật" (khối ngoại, sổ lệnh, tự doanh) không cho thêm lợi thế mua sóng tuần so với giá/KL. Muốn thử lại: phải là ý tưởng khác hẳn,
và ghi giả thuyết trước — giai đoạn 2014–26 đã dùng cho dữ liệu này.
