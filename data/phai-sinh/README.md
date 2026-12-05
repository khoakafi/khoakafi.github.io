# Nến 1 phút phái sinh VN30F (tải 05/12/2026)

Nguồn: Entrade (DNSE) `services.entrade.com.vn/chart-api/v2/ohlcs/{derivative|index}?symbol=…&resolution=1` (vnstock cũng dùng nhóm nguồn này).
Tải bằng workflow `phai-sinh-tai.yml` (`scripts/phai-sinh/tai.mjs`), chỉ chạy trên nhánh nghiên cứu, không đụng web.

| File | Từ | Đến | Nến | Ghi chú |
|---|---|---|---|---|
| VN30F1M_1m.json.gz | 13/08/2018 | 04/12/2026 | 471.455 | ~243 nến/phiên, KL đủ. **Thiếu 1 phút 21/03 → 22/09/2023** (Entrade có nến 5 phút cho đoạn này: 5.967 nến) |
| VN30F2M_1m.json.gz | 13/08/2018 | 04/12/2026 | 294.433 | Thanh khoản mỏng (~3–5 nghìn HĐ/phiên), nhiều phút không có khớp |
| VN30_1m.json.gz | 11/05/2020 | 04/12/2026 | 367.117 | Chỉ số cơ sở, đủ cả 2023 |

Đã dò, không dùng được: VPS histdatafeed (no_data), SSI iboard (rỗng), KBS (chỉ hợp đồng KRX từ 04/2026), dchart VNDirect (1 phút chỉ ~6 tháng),
Vietcap (chặn), mã hợp đồng cũ (VN30F2306…) trên Entrade (invalid symbol). Không có nguồn công khai cho sổ lệnh / từng lệnh khớp / OI lịch sử.
VN30F1M là chuỗi liên tục ghép hợp đồng tháng gần: có bước nhảy ở ngày đáo hạn (thứ Năm tuần 3) — phải xử lý khi backtest.
