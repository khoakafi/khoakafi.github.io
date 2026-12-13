# Mua theo nến tuần, quản lý vị thế theo tuần (13/12/2026) — KHÔNG ĐẠT, giữ B★ ngày

Đặc tả viết trước: `DAC-TA.md`. Script `a_tuan.py` → `a_tuan.txt`. Mua/bán ở mở cửa đầu tuần sau khi đóng nến tuần. Danh mục 5 vị thế × 20%, không margin, phí 0,4%.

| Danh mục 2021–nay | Lợi nhuận/năm | Sụt tối đa | Sharpe |
|---|---|---|---|
| B★ hiện tại, mua giá đóng cửa phiên nổ | +26,1% | −9,9% | 1,52 |
| B★, mua mở cửa phiên sau (lỡ trần) | +19,9% | −11,3% | 1,13 |
| T2: tín hiệu B★ ngày, mua thứ Hai + bán theo tuần (đóng tuần < MA10w / −10%) | +14,3% | −30,4% | 0,78 |
| T1: B★ tuần (nổ trên nến tuần, giai đoạn 2 Weinstein) | +4,4% | −39,8% | 0,37 |

- Mỗi lệnh 2021–: T1 +3,8% (t 0,7) — không lợi thế; T2 +5,9% (t 2,2) — mỗi lệnh không kém B★ nhưng danh mục kém. Tiêu chí đặt trước không đạt.
- T1 tốt 2014–2020 (danh mục +12,8%/năm) nhưng 2021– mất lợi thế ở mọi biến thể (t ≤ 1).
- **Vì sao quản lý theo tuần thua** (T2, 2021–):
  1. Trả lại lãi: đỉnh lãi trung bình khi giữ +21%, chốt còn +5,9% (trả 15 điểm; B★ ngày trả 7 điểm). 2026: PLX đỉnh +58% → chốt +8,7%, GVR +42% → +2,7%, PVT +48% → +4,4%.
  2. Cắt lỗ theo đóng tuần, bán thứ Hai → 21% lệnh lỗ quá 10% (B★ ngày 2,5%); tệ nhất DCL −26,6%.
  3. Giữ lâu gấp 3 (7,9 tuần) → gánh cả nhịp giảm thị trường; 5 lệnh lãi nhất chiếm 87% lợi nhuận.
  4. Chờ thứ Hai mất ~1 điểm/lệnh so với mua mở cửa phiên sau.
- Hậu kiểm (không thuộc đặc tả): đổi cắt lỗ −7%/−15%, 3–10 vị thế, lai luật (E0 trước rồi tuần sau) — không biến thể nào bằng B★ ngày về Sharpe/sụt.
  2021–2025 riêng: T2 ≈ B★ mở cửa về lợi nhuận (21,3% vs 21,6%) nhưng sụt sâu hơn; khoảng cách lớn đến từ 2026.
- **Điều dùng được cho khách** (hậu kiểm, cần theo dõi tiến): lỡ trần phiên nổ thì mua ở **đóng cửa thứ Sáu cùng tuần** và giữ luật bán E0
  cho kết quả ngang mua mở cửa phiên sau (chênh +0,02 điểm/lệnh) — tức không cần vội mua sáng hôm sau, nhưng **luật bán phải giữ theo ngày**.
- Lưu ý so sánh: 2014–20 T1 có 249 lệnh còn B★/T2 chỉ 15 (thanh khoản B★ tính trên giá điều chỉnh) — không so được giai đoạn đó.
