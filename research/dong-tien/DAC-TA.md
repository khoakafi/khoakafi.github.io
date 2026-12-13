# Đặc tả trước khi chạy — Dòng tiền thật: khối ngoại + sổ lệnh đặt mua/bán (13/12/2026)

Anh Khoa: "dòng tiền vào > dòng tiền ra", "siết cung không còn để bán" → đo bằng dữ liệu dòng tiền thật thay cho KL nến.
Viết và đẩy TRƯỚC khi có số. Nguồn: `NGUON-DU-LIEU.md` — CafeF khối ngoại (`GDKhoiNgoai`) + thống kê đặt lệnh (`ThongKeDL`) 2014→nay,
VNDirect tự doanh 2022→nay (chỉ báo cáo). Giá/BCTC: `data/eps/`.

## Khung (giữ như `research/song-tuan`, chỉ đổi thước đo)
Vũ trụ mỗi cuối tuần: GTGD TB20 (giá gốc) ≥ 10 tỷ, đóng tuần > MA30w và MA30w ≥ 4 tuần trước; từ 2014. Mua **mở cửa thứ Hai**, bán **theo ngày** XD
(−7% / 2 phiên dưới MA20; lãi ≥ 25% thì MA10; sớm nhất T+2). Phí 0,4%. **Giả dược = mọi tuần trong vũ trụ** (không lấy mẫu ngẫu nhiên).

## Thước đo (dữ liệu đến hết phiên thứ Sáu)
- **K1 Khối ngoại gom**: (mua − bán của khối ngoại, theo giá trị) 20 phiên ÷ tổng GTGD 20 phiên ≥ +3% VÀ lớn hơn cùng chỉ số của 20 phiên trước đó.
- **K2a Cầu áp đảo**: KL đặt mua ÷ KL đặt bán (tổng 20 phiên) ≥ 1,2 VÀ cao hơn tỷ số 20 phiên trước đó.
- **K2b Cung cạn**: KL đặt bán TB 20 phiên ≤ 0,8 × TB 100 phiên trước đó, và giá đóng ≥ 85% đỉnh 250 phiên.
- Tổ hợp: **D1 = K1 & K2a**, **D2 = K2a & K2b**, **D3 = K1 & K2a & K2b**.
Ngày thiếu số liệu đặt lệnh (KLDatMua hoặc KLDatBan = 0) bị bỏ khỏi tổng; cần ≥ 15/20 phiên có số mới tính.

## Phép thử
6 phép chính (Holm 5%): K1, K2a, K2b, D1, D2, D3 — lợi thế = lãi/lệnh − giả dược cùng tháng, t theo cụm tháng, gộp 2014–nay.
**"Dùng được"** khi một tổ hợp D: qua Holm, lợi thế > 0 ở **cả** 2014–2020 và 2021–nay, và danh mục 5 × 20% 2021–nay Sharpe ≥ 1,0, sụt ≤ 20%.
Phụ (chỉ báo cáo, không quyết): (a) trong các deal B★, K1/K2a tại phiên nổ có làm deal tốt hơn; (b) tự doanh mua ròng 20 phiên (2022–) so giả dược.
Không chỉnh ngưỡng sau khi thấy số.

## Giới hạn
CafeF là nguồn không chính thức (ngày thiếu, có thể sửa số); KL đặt lệnh gồm lệnh hủy/không khớp; mã còn niêm yết.
