# Tăng trưởng EPS thay cho tăng trưởng LNST — kết quả (06/12/2026)

Đặc tả viết trước: `DAC-TA.md`. Dữ liệu: `data/eps/` (workflow `eps-tai.yml`, `eps-tai2.yml`; 700 mã, chỉ mã còn niêm yết).
EPS = LNST mẹ ÷ số CP, **đã trừ thưởng/cổ tức CP** (không pha loãng thật). Pha loãng thật = phát hành, chào bán quyền mua, ESOP, hoán đổi nợ.
Thưởng nhận từ sự kiện VNDirect (chỉ có từ 2022) + bước nhảy hệ số điều chỉnh giá ≥ 4% (trước 2022).

## H1 — Pha loãng đổi phân loại bao nhiêu?
22.393 quý-mã từ 2014: 10% có pha loãng 4 quý ≥ 5%, nhưng chỉ **2,6% đổi nhóm** (<0 / 0–25 / ≥25) khi dùng EPS.
EPS "thô" (LN ÷ vốn điều lệ, không trừ thưởng — kiểu nhiều trang dữ liệu VN) sai vì coi thưởng là pha loãng.

## H2 — Lọc W của B★ bằng EPS
Mô phỏng engine bằng LNST khớp 130/133 dấu X thật (97,7%; lệch = REE/IJC/CSV/DCM/PVS 2025 và các ca ngày BCTC đã biết).
| | Deal | Tổng % | TB/deal | Thắng |
|---|---|---|---|---|
| LNST (luật hiện tại) | 137 | +1.021,1% | +7,45% | 60 |
| EPS trừ thưởng | 139 | +1.036,8% | +7,46% | 62 |
| EPS thô | 136 | +851,9% | +6,26% | 58 |

EPS chỉ đổi **4 deal**: mất PNJ 07/07/2021 (−4,1%; LN +25,6% → EPS +24,3% vì ESOP 1%); thêm HAG 12/11/2024 (+7,1%), HHV 25/12/2024 (+8,6%),
SZC 06/11/2024 (−4,1%) — ba deal thêm đều do LN +3–8% bị pha loãng thành EPS **âm**, mà luật W cho YoY âm đi qua (mục còn mở cũ).
Nhóm đổi 4 < 8 deal → theo đặc tả: **không đủ mẫu, giữ LNST.**
Bản đầu báo "EPS làm mất VIX 02/07/2025 +145%" là **sai** — lỗi gộp 2 sự kiện cùng ngày (KINDDIV 10% + STOCKDIV 10%) và bỏ phần thưởng
trong đợt chào bán quyền mua; tác tử kiểm tra phát hiện, đã sửa (`he_so_thuong`). EPS thô vẫn bỏ VIX (coi thưởng là pha loãng).

## H3 — Toàn thị trường (GTGD TB20 ≥ 1 tỷ, vượt TB đều từ phiên sau ngày as-of)
| 60 phiên | Học 2014–20 | Kiểm 2021– |
|---|---|---|
| Nhóm 5 cao−thấp theo LN YoY | +1,69%/quý (t 1,3) | +0,77% (t 0,5) |
| Nhóm 5 cao−thấp theo EPS YoY | +1,30% (t 1,2) | +1,15% (t 0,8) |
| Hiệu EPS − LN | −0,39 (t −0,6) | +0,37 (t 1,2) |
| LN ≥ 0 nhưng EPS < 0 (pha loãng) | n 119, +0,74% | n 156, −1,39% |

120 phiên: hiệu EPS − LN +0,65 (t 0,9) / +0,35 (t 0,7). Đặc tả yêu cầu EPS tốt hơn ở cả hai giai đoạn và t ≥ 2 ở giai đoạn học → **không đạt**.
Nhóm "LN tăng nhưng EPS giảm" nhỏ (~1,5% sự kiện), dấu đổi giữa hai giai đoạn → không dùng được làm bộ lọc.
Bản thân tăng trưởng lợi nhuận quý (cả LN lẫn EPS) chỉ báo trước giá rất yếu ở VN (t < 1,5) — khớp kết luận cũ: tăng trưởng một mình chưa đủ.

## Kết luận
Về nguyên tắc EPS đúng hơn (cổ đông hưởng trên mỗi cổ phiếu), nhưng ở VN pha loãng thật hiếm đủ lớn để đổi nhóm, và số liệu không cho thấy
EPS dự báo tốt hơn. **Giữ LNST trong engine và mô hình 3 mức.** Nếu muốn đổi vì đúng chuẩn thì kết quả B★ gần như không đổi (+15,7 điểm %,
4 deal), nhưng phải dùng EPS **trừ thưởng** — EPS thô làm hỏng (−169 điểm %).
Phát hiện phụ đáng giá hơn: luật W cho LN YoY **âm** đi qua (HAG/HHV/SZC vào được nhờ EPS âm) — đã nằm trong mục "còn mở" (ORS −35%).

## Giới hạn
- Giai đoạn học (trước 2022) chỉ nhận thưởng qua bước nhảy giá; vốn điều lệ trễ 1–2 quý sau thưởng còn bị tính nhầm thành pha loãng
  (SSI 2021, ADS, C47 — tác tử kiểm tra ước tối đa ~800/1.175 bước có nguy cơ) — làm EPS ồn hơn, nhưng t học −0,6 khó lên ≥ 2.
- Chỉ mã còn niêm yết; giá dchart tải 06/12/2026.

## Phần 2 — EPS tăng mạnh có giúp chọn nền tốt hơn? (đặc tả `DAC-TA-2.md`, script `c_nen.py`, số `c_nen.txt`)
Mọi phiên nổ dáng B★, **bỏ lọc W**, luật bán E0: 161 deal (chỉ 12 trước 2021 — GTGD tính trên giá đã điều chỉnh, engine cũng thưa như vậy).
| EPS YoY quý gần nhất | Deal | Lãi TB/deal | Thắng |
|---|---|---|---|
| Âm | 67 | +5,3% (trung vị −0,7%) | 45% |
| 0–25% | 27 | **−1,75%** (không deal nào > +7%) | 22% |
| 25–50% | 21 | +11,3% | 48% |
| 50–100% | 12 | +8,8% | 33% |
| ≥ 100% | 29 | +8,6% | 52% |
| Lỗ → lãi | 5 | +21,9% | 60% |
- EPS ≥ 25% vs còn lại: +10,5% vs +3,3%/deal (p 0,038) — **không qua Holm** (6 phép); bỏ 3 deal lãi nhất (VIX, FRT, VTP) còn p 0,2.
  2014–20 (tính lại thanh khoản bằng giá gốc, 24 deal): không có lợi thế (+1,5% vs +1,8%).
- Nhóm xấu thật là **tăng 0–25%** (đúng dải luật W đang chặn; hoán vị p 0,0007, thua phần còn lại mọi năm có số). Nhóm EPS âm sống nhờ vài deal lớn
  (VTP 2024, SBT 2025, ORS 2025) — bỏ 3 deal còn +2,7%.
- Lọc kiểu CAN SLIM "chỉ mua EPS ≥ 25%": lãi TB/deal +10,5% (luật hiện tại +7,9%) nhưng còn 67/132 deal, **tổng +701% vs +1.043%** (giá gốc: 760% vs 1.095%).
- Không đổi luật. Giữ ý: khi phải chọn giữa nhiều B★ cùng lúc / vốn hạn chế, ưu tiên mã EPS ≥ 25% — **chưa kiểm định** (hậu kiểm, p 0,17 trong tập đã qua W).
- Lỗi nhỏ đã biết: bảng nhóm "≥ 100%" trong `c_nen.txt` bỏ sót 5 deal có tăng trưởng > 999% (trùng mã 999 = lỗ→lãi); bảng trên đã sửa.
