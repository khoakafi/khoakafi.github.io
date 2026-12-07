# Độ dốc MA50 tại điểm mua B★ (07/12/2026) — chưa đủ bằng chứng để thêm luật

Đặc tả viết trước: `DAC-TA.md`. Script `a_ma50.py` → `a_ma50.txt`. 137 deal B★ mô phỏng (khớp engine), lãi % mỗi deal theo E0.

| Nhóm | Deal | Lãi TB/deal | Trung vị | Thắng |
|---|---|---|---|---|
| MA50 cắm xuống (MA50 thấp hơn 20 phiên trước) | 51 | +4,6% | −1,1% | 21/51 |
| MA50 đi lên | 86 | +9,2% | −0,2% | 39/86 |

- Chênh −4,6 điểm, **không có ý nghĩa** (t −1,4, hoán vị p 0,24); không qua Holm (4 phép). Bỏ 3 deal lớn nhất mỗi bên: +1,5% vs +5,9% — chênh vẫn ~4 điểm.
- Không ổn định theo năm: cắm xuống **thua** 2021, 2022, 2025 (+2,6 vs +13,9), 2026; nhưng **thắng** 2023 (+18,4 vs +10,9), 2024 (+9,5 vs +5,0), và ≤ 2020.
- Bỏ nhóm cắm xuống: tổng lãi 1.021% → 789% (mất VTP +80%, GVR +42%, VPG +37%, DBC +25%, POW +20%) → **trượt tiêu chí**, không thêm luật lọc.
- MA50 < MA200, giá < MA200: không khác biệt (p 0,85 / 0,79).
- VCK 04/11/2026: MA50 −3,6%/20 phiên, MA50 < MA200 → −2,9% (cắt T+3). VCG 29/06/2026: −4,1%, MA50 < MA200 → −5,4%. Cảm giác "đần" đúng ở 2025–26
  (2026 bỏ GVR: nhóm cắm xuống −2,2%/deal), nhưng lịch sử dài chưa xác nhận.

## Theo dõi tiến (ghi trước, không sửa)
Giả thuyết H-MA50: deal B★ có MA50 cắm xuống (D20 < 0) kém deal MA50 đi lên ≥ 3 điểm %/deal. Kiểm lại khi có thêm **≥ 25 deal mới** từ 08/12/2026
(chỉ deal mới, không gộp lịch sử). Nếu đạt (chênh ≥ 3 điểm và cùng chiều) → thử **hạ tỷ trọng** nhóm này (vd 15%) trên sổ, không lọc bỏ — vì lọc bỏ làm mất deal lớn.
