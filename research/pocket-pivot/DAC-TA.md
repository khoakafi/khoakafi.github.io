# Đặc tả trước khi chạy — Mua trong nền kiểu Pocket Pivot (06/12/2026)

Anh Khoa: "nghiên cứu mua nền theo kiểu Pocket Pivot, không phải đua trần". Viết và đẩy TRƯỚC khi có số.
Dữ liệu: web repo `data/eps/` (700 mã còn niêm yết, nến ngày dchart đã điều chỉnh; giá gốc dựng lại bằng hệ số `nhay_gia` để tính GTGD).

## Tín hiệu P0 (Morales–Kacher, chỉnh cho VN)
Mua giá đóng cửa phiên t nếu đủ cả:
1. Phiên tăng: close_t > close_{t-1}, **không phải trần** (tăng < 6,3% HOSE / < 8,8% HNX-UPCoM) và đóng ở nửa trên biên độ ngày.
2. KL_t > KL lớn nhất của mọi phiên giảm trong 10 phiên trước.
3. Không kéo xa: close_t ≤ 1,05 × MA10 và low_t ≤ 1,02 × MA10 (bật từ MA10) — hoặc close_t ≤ 1,03 × MA50 & low ≤ 1,02 × MA50 (bật từ MA50).
4. Xu hướng: close_t > MA50, MA50 hôm nay > MA50 20 phiên trước, close ≥ 75% đỉnh 250 phiên.
5. Trong nền: biên độ đóng cửa 30 phiên trước ≤ 15%, không có phiên trần trong 10 phiên trước.
6. GTGD TB20 (giá gốc) ≥ 10 tỷ.
Không mở lệnh mới khi đang giữ chính mã đó.

## Luật bán (chọn trước, báo cả 3, X1 là chính)
- X1: cắt lỗ −7% từ giá mua (đóng cửa); đóng cửa dưới MA50 hai phiên liền thì bán; lãi ≥ 20% thì đổi sang 2 phiên dưới MA10; tối đa 120 phiên.
- X2: luật E0 của B★ (T+3 lỗ thì bán, −7%, MA20/MA10).
- X3 (chẩn đoán): giữ cố định 20 và 60 phiên.
Sớm nhất bán ở phiên T+2 (T+2,5). Phí + thuế khứ hồi 0,4%.

## Đối chứng (bắt buộc — lợi thế phải đến từ điều kiện KL, không chỉ từ "mã khỏe trong nền")
- Giả dược A: cùng điều kiện 1,3,4,5,6 nhưng KL_t ≤ KL TB 10 phiên (phiên tăng không có KL).
- Giả dược B: mọi phiên đủ 4,5,6 (bất kể tăng hay KL), lấy mẫu 1/5.
- Thị trường: vượt TB đều các mã thanh khoản cùng kỳ giữ.

## Giả thuyết và tiêu chí (Holm trên 4 phép chính)
H1. P0 + X1: lãi ròng TB/lệnh > 0 và > giả dược A, ở **cả** 2014–2020 và 2021–nay; t gộp ≥ 2 (sai số theo cụm tháng).
H2. P0 + lọc EPS (bỏ EPS YoY 0–25%, theo phần 2 của `research/eps`) tốt hơn P0 trong cả hai giai đoạn.
H3. P0 + lọc EPS ≥ 25% tốt hơn P0 trong cả hai giai đoạn.
H4. P0 + Toàn cảnh không Thận trọng — **bỏ** (không có chuỗi trạng thái lịch sử trong kho web), chỉ báo cáo theo VN-Index > MA50.
Phụ (không quyết): (a) bao nhiêu deal B★ có pocket pivot trong 20 phiên trước phiên nổ, giá PP so với giá nổ; (b) danh mục 10 vị thế,
mỗi lệnh 10% vốn, đường vốn + sụt tối đa, so với B★ cùng giai đoạn.
Kết luận "dùng được" chỉ khi H1 đạt. Không chỉnh định nghĩa sau khi thấy số; mọi biến thể thêm sau ghi rõ là hậu kiểm.

## Giới hạn biết trước
Mã còn niêm yết (thiên lệch sống sót — chiến lược giữ lâu nên chịu nhiều hơn B★); KL dchart không điều chỉnh chia tách (so KL trong 10 phiên ít bị ảnh hưởng);
mua đúng giá đóng cửa (ATC) giả định khớp được.
