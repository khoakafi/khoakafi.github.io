# Volume at Price (VAP) — không có phản ứng giá đáng tin (12/12/2026) — KHÔNG DÙNG

Đặc tả viết trước: `DAC-TA.md`. Script `a_vap.py` → `a_vap.txt`. VAP dựng từ nến ngày (KL rải đều [thấp, cao], ô 1%, 120 phiên trước), 700 mã, GTGD ≥ 5 tỷ, 2014–.

## Số thô (đúng như a_vap.txt)
| | Vùng hàng dày (HVN) | Vùng hàng mỏng (LVN) | Dày − mỏng, lãi 10 phiên |
|---|---|---|---|
| Giảm về vùng ("đỡ giá") | +0,12%, giữ được 43,9% | +0,37%, giữ được 40,9% | −0,52 (t −2,2) |
| Tăng lên vùng ("chặn giá") | +0,28%, bị chặn 55,4% | +1,47%, bị chặn 52,5% | −0,72 (t −2,9) |

Bản báo sơ bộ ("vùng dày có chặn giá thật, ~0,7%/10 phiên") là **SAI** — tác tử kiểm tra chỉ ra:
- **Nhiễu vị trí**: 57% lần "tăng vào vùng mỏng" nằm ở 10% trên cùng biên độ 120 phiên, sát đỉnh cũ (vùng dày: 8%) → thực chất là "tiến sát đỉnh có đà".
  Kiểm soát vị trí trong biên độ + biến động phiên + đà 20 phiên: chênh −0,31 (t −1,0); chỉ xét vùng giữa biên độ: +0,16 đến +0,30 (dấu ngược). **Hết hiệu ứng.**
- **Tỷ lệ giữ/chặn +3 điểm** chỉ qua Holm vì kiểm định đếm từng lần độc lập; tính theo cụm tháng: t 1,7; so trong cùng tháng: ~0. **Không qua.**
- **"Đỡ giá" ngược lý thuyết**: sau kiểm soát, giảm về vùng dày còn **kém** vùng mỏng 1,1–1,7 điểm/10 phiên (t −3 đến −5,6). Vùng dày chỉ làm biến động sau đó nhỏ hơn.
- Mẫu chung: sau khi chạm vùng mỏng giá biến động mạnh hơn ở **cả hai chiều** — do chọn trúng mã/ngày biến động mạnh, không phải hỗ trợ/kháng cự.
- **Hàng kẹp phía trên điểm nổ B★** (% KL 250 phiên ở giá cao hơn): 1/3 nhiều hàng +7,2%/deal vs 1/3 ít +11,3% (p 0,44), nhóm giữa +3,1%; đổi ô 2%/cửa sổ 60–500 phiên
  → p 0,67–0,99, dấu không ổn định. **Không có tác dụng.**

## Kết luận
VAP dựng từ nến ngày không cho phản ứng giá dùng được ở VN; không đưa vào B★ hay watchlist.
Giới hạn: VAP thật cần KL khớp theo giá trong phiên (nến phút/khớp lệnh) — chỉ có cho phiên nổ B★ (kafi-core `phut_sukien`), chưa có toàn thị trường.
