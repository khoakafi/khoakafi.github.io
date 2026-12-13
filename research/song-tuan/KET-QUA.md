# Mô hình mua sóng tuần: dòng tiền + siết cung + BCTC (13/12/2026) — KHÔNG ĐẠT

Đặc tả viết trước: `DAC-TA.md`. Script `a_song.py` → `a_song.txt`. Vũ trụ: GTGD ≥ 10 tỷ, đóng tuần > MA30w đi lên. Mua mở cửa thứ Hai, bán theo ngày.
So với **giả dược** = mua tuần bất kỳ trong cùng vũ trụ, cùng luật bán.

| Tín hiệu (bán XD: −7% / gãy MA20) | Lợi thế so giả dược, gộp 2014– | 2021– |
|---|---|---|
| F1 dòng tiền vào > ra, đang cải thiện | +0,14 điểm/lệnh (t 0,7) | +0,07 |
| F2 siết cung (4 tuần chặt, KL cạn, gần đỉnh) | +0,13 (t 0,4) | +0,20 |
| F3 LNST quý ≥ +25%, quý trước không giảm | +0,83 (t 2,2) — **ảo, xem dưới** | +0,41 |
| C = F1 & F2 | +0,05 (t 0,1) | +1,28 |
| C3 = F1 & F2 & F3 | +2,0 (t 1,5) | +2,40 |
Không phép nào qua Holm. Danh mục tốt nhất (C3, bán gãy MA50) 2021–: +12,2%/năm, sụt −19%, Sharpe 0,84 — dưới tiêu chí (≥ 1,0) và kém B★ mở cửa phiên sau (+20%, −11%, 1,10).
C chỉ có tín hiệu trước 10/136 deal B★ (8 tuần) → không "bắt sớm" được sóng B★.

## Tác tử kiểm tra (hậu kiểm)
- **Lỗi dữ liệu quan trọng**: VNDirect ghi `createdDate` = **01/12/2019** (nhập hàng loạt) cho hầu hết quý 2012–Q3/2019 → trước 12/2019 "quý mới nhất đã công bố"
  bị kẹt ở quý 2010–2012. F3/C3 giai đoạn 2014–20 vì vậy sai (C3 chỉ 14 lệnh là do lỗi này). Sửa (trễ > 120 ngày thì as-of = cuối quý + 45–50 ngày):
  F3 còn +0,04 (2014–20) / +0,26 (2021–), gộp t 0,7–1,0; C3 t 0,5–0,65; danh mục C3 2021– Sharpe 0,64. **Kết luận càng chắc: không đạt.**
- Giả dược lấy mẫu 20% quá nhiễu (đổi hạt giống F3 qua/không qua Holm) → dùng toàn bộ tuần trong vũ trụ làm giả dược.
- ~170 biến thể dòng tiền/siết cung phổ biến (CMF20/50, OBV dốc, OBV lập đỉnh trước giá, đếm tuần gom/xả kiểu IBD, KL cạn 10/50, VCP 3 nhịp co):
  **không biến thể nào** có t ≥ 2 ở cả hai giai đoạn. "OBV lập đỉnh trước giá" còn **âm** chắc (−2,1%/lệnh, t −4,7).
- F3 trên mọi mã thanh khoản (không cần xu hướng): +0,25 điểm/lệnh mỗi giai đoạn (t ~1,6–1,9) — trôi giá sau KQKD yếu, không mạnh hơn trong mã xu hướng tăng.

## Kết luận
Ở VN, dòng tiền "lặng lẽ gom" đo bằng KL nến ngày/tuần không báo trước sóng; tiền lớn lộ ra ở phiên nổ. Giữ B★ ngày.
Dữ liệu còn thiếu cho ý tưởng này: khối ngoại, tự doanh, lệnh chủ động mua/bán theo phút — nếu có nguồn, đó là cách đo "dòng tiền vào > ra" đúng nghĩa hơn.
