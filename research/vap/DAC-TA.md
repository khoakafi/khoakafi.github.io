# Đặc tả trước khi chạy — Volume at Price (VAP) có tạo phản ứng giá không? (12/12/2026)

Anh Khoa: "vol at price có ý nghĩa nhiều không — lên xuống vùng đó thì có xảy ra phản ứng không". Viết và đẩy TRƯỚC khi có số.

## Dữ liệu và cách dựng VAP
Web repo `data/eps/` (700 mã, nến ngày dchart đã điều chỉnh, 2013 → 04/12/2026). Không có nến phút cho toàn thị trường → VAP dựng từ nến ngày:
KL mỗi phiên rải đều trên đoạn [thấp, cao] của phiên, theo ô giá rộng 1% (thang log). Hồ sơ = 120 phiên **trước** phiên xét (không gồm phiên xét).
Ô "dày" (HVN) = KL ≥ phân vị 80% các ô trong khoảng giá của hồ sơ; ô "mỏng" (LVN) = ≤ phân vị 20%; còn lại = giữa.
Chỉ mã GTGD TB20 ≥ 5 tỷ (giá gốc dựng lại bằng `nhay_gia`). Mỗi mã cách nhau ≥ 10 phiên giữa hai sự kiện cùng loại.

## Phép thử 1 — phản ứng tại vùng
- **Đỡ giá (giảm về vùng)**: giá đã cách đỉnh 20 phiên ≥ 3%, low_t đi vào một ô mà low_{t−1} còn trên mép trên ô đó (lần chạm đầu từ trên xuống).
  Kết quả: lãi close_t → close_{t+10}; "giữ được" = thấp nhất t+1..t+10 không thủng mép dưới ô quá 2%.
- **Chặn giá (tăng lên vùng)**: giá cách đáy 20 phiên ≥ 3%, high_t đi vào ô mà high_{t−1} còn dưới mép dưới ô.
  Kết quả: lãi 10 phiên; "bị chặn" = close_{t+10} dưới mép dưới ô.
- So **ô dày vs ô mỏng** (cùng thời kỳ). VAP "có ý nghĩa" nếu: ô dày đỡ tốt hơn (lãi 10 phiên cao hơn VÀ giữ được nhiều hơn) và chặn mạnh hơn
  (lãi thấp hơn VÀ bị chặn nhiều hơn), chênh lệch lãi có t (theo cụm tháng) ≥ 2 sau Holm, cùng chiều ở 2014–2020 và 2021–nay.

## Phép thử 2 — hàng kẹp phía trên điểm nổ B★
Deal B★ mô phỏng (engine port, 137 deal). "Hàng phía trên" = % KL của hồ sơ **250** phiên trước nằm ở giá > giá đóng cửa phiên nổ.
So 1/3 nhiều hàng nhất vs 1/3 ít nhất (lãi E0/deal). Có ý nghĩa nếu p < 0,05 (Welch) và cùng chiều ở hai giai đoạn. Báo thêm trên mọi phiên phá nền (bỏ lọc W, không cần dáng ★).
Holm chung cho các phép chính (4 chênh lệch phép thử 1 + 1 phép thử 2).

## Giới hạn biết trước
VAP từ nến ngày là xấp xỉ (không biết KL khớp ở giá nào trong phiên); giá đã điều chỉnh cổ tức; mã còn niêm yết.
