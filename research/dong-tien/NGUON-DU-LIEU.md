# Nguồn dữ liệu dòng tiền (dò 13/12/2026 trên runner GitHub — máy task không gọi được web VN)

| Dữ liệu | Nguồn (gọi được từ runner) | Lịch sử | Trường chính |
|---|---|---|---|
| **Khối ngoại** theo mã/ngày | VNDirect `api-finfo.vndirect.com.vn/v4/foreigns?q=code:HPG&sort=tradingDate:asc&size=…` | 30/08/2018 → nay (~2.070 phiên), HOSE + HNX | buyVol/sellVol/buyVal/sellVal/netVal, room |
| Khối ngoại (dài hơn) | CafeF `cafef.vn/du-lieu/Ajax/PageNew/DataHistory/GDKhoiNgoai.ashx?Symbol=HPG&StartDate=MM/DD/YYYY&EndDate=MM/DD/YYYY&PageIndex=1&PageSize=…` | ≥ 2010 | KLMua/KLBan/GtMua/GtBan, ròng, room, % sở hữu |
| **Tự doanh** theo mã/ngày | VNDirect `…/v4/proprietary_trading?q=code:HPG&sort=date:asc` | 17/05/2022 → nay (HOSE; HNX từ 23/05/2022) | buying/sellingVol, Val, % so tổng GD, ròng |
| Tự doanh (CafeF) | `…/GDTuDoanh.ashx?Symbol=…` | chỉ ~1 năm gần nhất (2016 trống) | KLcpMua/KlcpBan/GtMua/GtBan |
| **Thống kê đặt lệnh (cung–cầu)** | CafeF `…/ThongKeDL.ashx?Symbol=HPG&StartDate=MM/DD/YYYY&EndDate=MM/DD/YYYY…` | ≥ 2010 | Số lệnh mua/bán, KL đặt mua/bán, KL TB 1 lệnh, chênh lệch đặt mua − bán |
| **Lệnh khớp có chiều mua/bán chủ động** | KBS `kbbuddywts.kbsec.com.vn/iis-server/investment/trade/history/HPG?page=1&limit=…` (trường `LC` = B/S) | **chỉ phiên gần nhất** — không có lịch sử | giờ, giá, KL từng lệnh, chiều chủ động |

Ghi chú:
- CafeF: phải dùng host `cafef.vn/du-lieu/…` (host `s.cafef.vn` báo "symbol is null"); ngày dạng **MM/DD/YYYY** (sai dạng thì trả 1 năm gần nhất);
  mỗi trang ~20 dòng → tải theo năm. Một số ngày `SoLenhMua = 0` (thiếu số lệnh) — phải lọc.
- Lệnh chủ động mua/bán không có lịch sử → muốn nghiên cứu phải **tự ghi hằng ngày** (workflow sau 15:00 lưu tổng KL mua/bán chủ động theo mã), cần ~1 năm mới đủ mẫu.
- Không thử: SSI iboard, Vietcap `trading.vietcap.com.vn` (LEData POST, chỉ phiên hiện tại), TCBS (Cloudflare chặn runner), FireAnt (401).
