# Đặc tả trước khi chạy — Độ dốc MA50 tại điểm mua B★ (07/12/2026)

Anh Khoa: "rà soát điểm mua VCK – VCG, thấy dây MA50 mà cắm xuống thì hơi đần đần — có kiểm đếm chỗ đó chưa". Luật B★ hiện chỉ cần giá nổ > MA50,
**không** xét MA50 đang lên hay xuống. Viết và đẩy TRƯỚC khi có số.

## Tập deal
Mô phỏng engine (`research/eps/eps_lib.engine`, khớp 130/133 dấu X thật), dữ liệu `data/eps/` đến 04/12/2026, luật bán E0, lãi % mỗi deal (không phí — như sổ B★).

## Đo
- D20 = MA50 phiên nổ / MA50 20 phiên trước − 1 (độ dốc chính). D10 = như trên với 10 phiên.
- Phụ: MA50 < MA200 tại phiên nổ; giá < MA200.

## Phép thử (Holm trên 4)
1. D20 < 0 (MA50 cắm xuống) vs D20 ≥ 0.   2. D10 < 0 vs ≥ 0.   3. MA50 < MA200 vs còn lại.   4. Giá nổ < MA200 vs còn lại.
Welch t, p hai phía. **Đề xuất thêm luật lọc** chỉ khi: qua Holm, nhóm bị lọc ≥ 15 deal, TB nhóm bị lọc < nhóm giữ ở **cả** 2014–2020 (hoặc 2019–2020 nếu ít) và 2021–nay,
và bỏ nhóm đó làm **tổng lãi** (cộng % các deal) không giảm. Không đạt → ghi vào sổ theo dõi, không đổi luật.
Báo riêng VCK 04/11/2026 và VCG 29/06/2026 (số đo + kết quả).
