# Phái sinh VN30F trong phiên — kết quả (05/12/2026)

Nghiên cứu, chỉ đọc dữ liệu, không lên web, chưa commit. Làm theo `DAC-TA.md` (viết trước). Khung: `KHUNG.md`, `ps_lib.py`.
Mỗi nhóm có một bản phản biện viết lại độc lập (`pb_*.py` / `pb_*.txt`), không dùng `ps_lib`.

## 1. Dữ liệu và chi phí thật

- VN30F1M nến 5 phút, 2.072 phiên (13/08/2018 → 04/12/2026), 2.057 phiên đủ 48 nến; 15 phiên thiếu nến, 11 phiên không có ATC.
  Đoạn 22/03–22/09/2023 chỉ có nến 5 phút gốc (126 phiên). Nguồn thiếu 16, 17, 20/07/2020 và 24/11/2026. ATC 21/05/2020 hỏng.
- VN30 (chỉ số) từ 05/2020, đủ từ 9:15; thiếu 22 phiên F1M có (họ 5 mất các phiên này).
- Học 08/2018–12/2022, kiểm 01/2023–11/2026. Lệnh luôn thoát ở giá đóng nến 14:20 (= 14:25), không dính ATC.
- **Chi phí khứ hồi thật ≈ 0,6 điểm/HĐ** ở giá 1.800 (đọc từ đoạn trích tìm kiếm, chưa đối chiếu văn bản gốc):

| Khoản | Điểm khứ hồi |
|---|---|
| Phí HNX 2.700 đ/HĐ/lượt (1 nguồn) | 0,054 |
| Thuế TNCN 0,1% × giá × 17% ký quỹ, mỗi chiều (TT 87/2026, từ 01/07/2026) | 0,29–0,32 |
| Phí CTCK 2.000–4.000 đ/lượt | 0,04–0,08 |
| Trượt giá 0,1 điểm/chiều | 0,20 |
| Phí vị thế VSDC (chỉ vị thế qua đêm) | 0 |
| **Tổng** (lệnh thị trường) / lệnh giới hạn không trượt / CTCK phí cao | **0,60–0,64** / 0,40–0,44 / ~0,96 |

Mức 0,3 điểm trong đặc tả không đạt được (riêng thuế đã ~0,3). Vì vậy dưới đây đòi thêm: vẫn dương ở 0,6.

## 2. Tất cả chiến lược và biến thể (phí 0,5)

Điểm/lệnh sau phí. Hoà vốn = điểm thô TB/lệnh (học / kiểm). p = placebo giai đoạn kiểm (đổi chiều, 1.000 lần; 0,001 là mức nhỏ nhất có thể).
**Holm tính lại trên toàn bộ 18 phép thử chính** (không phải từng họ như báo cáo nhóm).

| Mã | Chiến lược | Lệnh/năm | Học | Kiểm | Kiểm phí 0,6 / 0,8 | Hoà vốn | p | Holm 18 | Năm dương (6 gần nhất) | Bỏ 5 ngày (toàn bộ) | Đạt |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1a | ORB 9:00–9:15, stop cạnh đối diện | 248 | +1,052 | +0,990 | +0,890 / +0,690 | 1,55 / 1,49 | 0,001 | 0,018 | 6/6 (9/9) | +1.757 | **CÓ** |
| 1b | ORB 9:00–9:30 | 246 | +1,170 | +0,601 | +0,501 / +0,301 | 1,67 / 1,10 | 0,003 | 0,042 | 6/6 | +1.539 | CÓ |
| 1c | ORB 9:15, chỉ ngày vùng hẹp | 125 | +1,293 | +0,986 | +0,886 / +0,686 | 1,79 / 1,49 | 0,002 | 0,030 | 6/6 | +892 | CÓ |
| 1d | ORB 9:15, stop = 1× biên độ vùng | 248 | +0,777 | +0,895 | +0,795 / +0,595 | 1,28 / 1,40 | 0,001 | 0,018 | 6/6 | +1.375 | CÓ |
| 6a | 1a + lọc MA20 ngày | 182 | +0,719 | +0,556 | +0,456 / +0,256 | 1,22 / 1,06 | 0,003 | 0,042 | 4/6 | +684 | CÓ (sát ngưỡng) |
| 6b | 1a + lọc Toàn cảnh (Quan sát đánh cả 2 chiều) | 219 | +0,943 | +0,879 | +0,779 / +0,579 | 1,44 / 1,38 | 0,001 | 0,018 | 6/6 | +1.348 | CÓ |
| 6c | 1a + lọc Toàn cảnh chặt (Quan sát không đánh) | 88 | +1,033 | +0,993 | +0,893 / +0,693 | 1,53 / 1,49 | 0,010 | **0,120** | 5/6 | +463 | **KHÔNG** (trượt Holm) |
| G0 | Đà: đóng hôm trước→9:30 dự báo 14:00–14:25 | 234 | −0,620 | −0,132 | −0,232 / −0,432 | −0,12 / 0,37 | 0,072 | 0,648 | 1/6 | −940 | KHÔNG |
| V1 | Đà: sáng 9:00–11:30 dự báo chiều | 247 | +0,277 | −0,370 | −0,470 / −0,670 | 0,78 / 0,13 | 0,358 | 1 | 3/6 | −351 | KHÔNG |
| 3a | Quay về VWAP 2σ | 424 | −0,897 | −0,964 | âm | −0,40 / −0,46 | 1,000 | 1 | 0/6 | −3.387 | KHÔNG |
| 3b | VWAP 2,5σ | 318 | −1,068 | −1,284 | âm | −0,57 / −0,78 | 1,000 | 1 | 0/6 | −3.195 | KHÔNG |
| 3c | VWAP 2σ, σ xuyên phiên | 464 | −0,893 | −0,999 | âm | −0,39 / −0,50 | 1,000 | 1 | 0/6 | −3.772 | KHÔNG |
| 3d | VWAP 2σ, thoát khi đóng cắt VWAP | 396 | −0,867 | −0,946 | âm | −0,37 / −0,45 | 0,996 | 1 | 0/6 | −3.104 | KHÔNG |
| 4a | Khoảng trống mở cửa ≥0,5%, đánh ngược | 46 | −2,335 | −0,808 | âm | −1,84 / −0,31 | 0,611 | 1 | 2/6 | −772 | KHÔNG |
| 4b | Khoảng trống, đánh cùng chiều | 47 | +0,414 | −1,165 | âm | 0,91 / −0,67 | 0,709 | 1 | 4/6 | −258 | KHÔNG |
| 5a | Basis z ±2 (từ 05/2020) | 122 | +1,218 | +0,201 | +0,101 / −0,099 | 1,72 / 0,70 | 0,051 | 0,510 | 5/6 | +185 (kiểm −58) | KHÔNG |
| 5b | Basis z ±2,5 | 65 | +1,564 | +0,273 | +0,173 / −0,027 | 2,06 / 0,77 | 0,119 | 0,952 | 4/6 | +103 (kiểm −67) | KHÔNG |
| 5c | Basis z, cửa sổ cùng hợp đồng | 138 | +1,306 | +0,252 | +0,152 / −0,048 | 1,81 / 0,75 | 0,029 | 0,319 | 5/6 | +258 (kiểm −108) | KHÔNG |

Họ 3 và họ 4 trượt cả ở phí 0,3. 1a theo năm (2018→2026, điểm sau phí 0,5): 83 · 121 · 63 · 509 · 371 · 153 · 78 · 428 · 294.

## 3. Điều chỉnh theo phản biện

Không nhóm nào bị bác; bản viết lại độc lập khớp gần như từng lệnh (1a: 2.054 so với 2.052 lệnh, kiểm 0,986 so với 0,990). Số phải sửa hoặc nói thêm:

- **Holm toàn cục:** 6c từ "đạt" (Holm trong họ 0,010) thành **không đạt** (0,120). 1b, 6a chỉ qua sát ngưỡng (0,042).
- **ORB 1a phụ thuộc đuôi phải:** thắng 38%, trung vị mỗi lệnh −2,3 điểm thô; 10% lệnh tốt nhất = 180% tổng điểm thô.
  Bỏ 5 / 10 / 20 / 50 lệnh tốt nhất ở kiểm: còn +0,68 / +0,46 / +0,09 / −0,81 điểm/lệnh. Bỏ ngày nào cũng có thể mất ngày lãi lớn.
- **Một phần lợi thế ORB không do tín hiệu:** chiều ngẫu nhiên + "stop gần, giữ đến cuối phiên" đã dương ~0,3 điểm thô (quán tính trong phiên).
  Phần của tín hiệu phá vùng ~1,1–1,2 điểm thô, vẫn trên phí 0,6. Placebo chạy lại stop: p = 0,005.
- **Khớp lệnh ORB:** tính lại trên nến 1 phút cho cùng kết quả (1,555 so với 1,558 điểm thô); trượt thêm 1 điểm mỗi lần dính stop vẫn +0,46 ở kiểm;
  phí 1,0 vẫn +0,49; vào trễ 1–2 nến +0,87 / +0,92. Chưa có sổ lệnh thật để đo trượt lệnh dừng lúc biến động mạnh.
- **Họ 5:** "lãi kiểm chỉ từ lệnh mua là trôi giá" — sai một phần: trừ trôi giá cùng giờ thì lệnh mua vẫn +1,38 (5a). Số học 5a nhạy cách xử lý ô thiếu
  (1,218 → 0,807); Holm tính lại 0,076 / 0,166 / 0,076 (trong họ), vẫn trượt. Một ngày 05/08/2025 đóng góp +104 / 135 điểm kiểm của 5c.
- **Họ 2:** phiên hỏng 26/02/2021 (file 5 phút mất 14:05–14:25 và ATC) làm V1 2021 166,8 thay vì 189,9; không đổi kết luận.
  Dữ liệu: 6 phiên 5 phút thiếu nến so với file 1 phút — nên dựng lại từ 1 phút.
- **Họ 3, 4:** khớp từng số; nghi ngờ về quy ước "stop trước", cách đặt stop, ngưỡng 1% đều không đổi kết luận.

## 4. Mô tả phiên (họ 7) — cho người đánh tay

- Biến động hình chữ U: khung 9:00 ĐLC 19,6 bps, giữa buổi sáng 11–13, mở 13:00 29 (gồm nghỉ trưa), 14:15–14:25 ~22–25 (1 bps ≈ 0,18 điểm).
- Không khung 5 phút nào có lợi suất TB có ý nghĩa (|t| < 3,29); khung "đẹp nhất" chỉ ~1 bps ≈ 0,15–0,25 điểm, thấp hơn nhiều so với phí 0,6 → không đánh được một khung đơn lẻ.
- Sáng, chiều, cả phiên: TB gần 0 (cả phiên −0,25 bps/phiên). Nghỉ trưa: khoảng trống trung vị 0,2 điểm, 90% ≤ 1 điểm.
  Qua đêm +4,9 bps (t 3,6) là đoạn duy nhất có ý nghĩa — ngoài phạm vi (cấm giữ qua đêm).
- Ngày đáo hạn: biến động thấp hơn (biên độ 1,21% so với 1,51%), KL thấp hơn (149.637 so với 196.056 HĐ), 14:20–14:25 biến động chỉ ~một nửa.
- "Luôn mua 9:05 → 14:25": −0,16 điểm thô/lệnh; ở phí 0,5 đốt ~125 điểm/năm/HĐ.
- Thị trường có **quán tính trong phiên**, không quay về trung bình: giá lệch xa VWAP thường đi tiếp (họ 3 thua cả trước phí), phá vùng mở cửa thì thắng.

## 5. Kết luận

**Có một chiến lược đánh được sau chi phí: ORB 1a** (vùng 9:00–9:15, nến 5 phút đóng ngoài vùng → vào mở nến sau, stop cạnh đối diện, thoát 14:25, 1 lệnh/ngày).
Đạt đủ 5 điều kiện ở phí 0,5, vẫn dương ở 0,6 / 0,8 / 1,0 (kiểm +0,89 / +0,69 / +0,49 điểm/lệnh), 9/9 năm dương, qua Holm 18 phép thử,
qua phản biện độc lập. Các biến thể ORB (1b, 1c, 1d) cũng đạt; lọc xu hướng ngày (họ 6) không cải thiện. Mọi họ khác (đà G0/V1, VWAP, khoảng trống, basis) **không đánh được**.

Ước tính quy mô (tính từ số trên, không phải số đo riêng): ~248 lệnh/năm × ~0,9 điểm (phí 0,6) ≈ 220 điểm/năm/HĐ ≈ 22 triệu đ/HĐ/năm;
chi phí đốt ~150 điểm/năm/HĐ. Sụt tối đa ở kiểm −112 điểm. Thắng chỉ 38%: phải đánh đều mọi ngày, chịu chuỗi thua dài.

Chi phí hoà vốn (điểm khứ hồi, kiểm): ORB 1a 1,49 · 1c 1,49 · 1d 1,40 · 1b 1,10 · basis 0,70–0,77 · V1-sáng→chiều 0,13 · G0 0,37 · VWAP, khoảng trống âm.
Basis chỉ có lãi khi chi phí ≤ ~0,4 (lệnh giới hạn không trượt) và vẫn phải qua placebo/Holm; đà và VWAP không có mức chi phí nào cứu được (điểm thô ≤ 0,4 hoặc âm).

**Hướng tiếp theo (đặt trước, chỉ kiểm trên dữ liệu mới từ 12/2026 — giai đoạn 2023–11/2026 đã bị nhìn):**
1. Theo dõi tiến ORB 1a nguyên luật, không chỉnh tham số; đo trượt giá thật của lệnh dừng bằng lệnh thật/sổ lệnh.
2. Đà "9:00 (hoặc 13:00) → 13:55 dự báo 14:00–14:25" (phản biện họ 2 thấy hậu kiểm: kiểm +0,27 sau phí, hoà vốn ~0,75) — cần đặc tả trước.
3. Đánh theo đà sau khi giá lệch > 2σ khỏi VWAP (hậu kiểm: kiểm +0,55, 8/9 năm dương) — phải Holm chung với ORB vì trùng tín hiệu đà.
4. Ngày đáo hạn (điểm thô +1 đến +2/lệnh ở nhiều chiến lược, ~100 lệnh) — chưa kiểm định riêng.
Mục 2–4 là ý từ hậu kiểm, **không** được coi là kết quả. Cần anh Khoa quyết có làm tiếp không.

## Hạn chế

Biểu phí chưa đối chiếu văn bản gốc (máy task không vào được trang VN). Chưa có giới hạn ký quỹ/quy mô vị thế. Năm 2026 chưa đủ năm.
Luật Toàn cảnh (họ 6) được xây trên toàn bộ lịch sử từ 2018 nên giai đoạn học của 6b/6c không hoàn toàn ngoài mẫu.
