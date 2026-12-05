# Phái sinh VN30F — chiến lược trong phiên: đặc tả viết trước khi chạy (05/12/2026)

Anh Khoa: "nến 5 phút đủ rồi, vào lệnh theo khung 5 hay 15; phái sinh giao dịch trong ngày nên đốt chi phí ghê lắm".
Nghiên cứu, chỉ đọc dữ liệu, không lên web. Dữ liệu: `data/phai-sinh/` (Entrade/DNSE, xem README).

## Dữ liệu và quy ước
- Chuỗi chính: VN30F1M nến 5 phút, 08/2018 → 04/12/2026 (gộp từ nến 1 phút; riêng 21/03–22/09/2023 lấy nến 5 phút gốc). VN30 (chỉ số) 1/5 phút từ 05/2020.
- Giờ: phiên liên tục 9:00–11:30, 13:00–14:30; ATC 14:30–14:45.
  **Mọi lệnh đóng trước 14:30** (không giữ qua đêm, không dính ATC), nên bước nhảy giá ở ngày đáo hạn không ảnh hưởng.
  Ngày đáo hạn (thứ Năm tuần 3) vẫn giao dịch; báo riêng kết quả ngày đáo hạn.
- **Thực thi:** tín hiệu tính ở giá đóng cửa nến 5 phút t → vào lệnh ở **giá mở cửa nến t+1**. Không dùng thông tin trong chính nến vào lệnh.
  Stop kiểm trên giá cao/thấp nến 5 phút; nếu cùng nến chạm cả stop lẫn mục tiêu thì tính stop trước (xấu).
- **Chi phí khứ hồi mỗi hợp đồng (đặt trước):** phí + thuế + trượt giá.
  - Chính: **0,5 điểm** (≈ 50.000đ).
  - Thấp: 0,3 điểm.
  - Cao (kiểm sức chịu): 0,8 điểm.
  - Hệ số 100.000đ/điểm. Một agent đối chiếu biểu phí thật (sở, VSDC, thuế, công ty chứng khoán) và báo nếu 0,5 điểm là sai.
- **Giai đoạn:** học 08/2018–12/2022, kiểm 01/2023–11/2026. Tham số chỉ chọn trên học; mọi biến thể đã thử đều báo.
- **Thước đo:**
  - Điểm/lệnh sau phí, số lệnh/năm, tỷ lệ thắng, payoff.
  - Tổng điểm 1 hợp đồng, sụt tối đa (điểm), Sharpe theo ngày.
  - Theo năm; bỏ 5 ngày tốt nhất.
  - Placebo: cùng giờ vào/ra nhưng chiều ngẫu nhiên, 1.000 lần.
  - Holm trên toàn bộ phép thử chính.
  - Mức hoà vốn: chi phí khứ hồi lớn nhất mà chiến lược vẫn ≥ 0.
- **Quy tắc kết luận:** một chiến lược chỉ được coi là "đánh được" nếu ở chi phí 0,5 điểm:
  - giai đoạn kiểm > 0 **và** cùng dấu với giai đoạn học;
  - qua Holm;
  - placebo p < 0,05;
  - ≥ 4/6 năm kiểm/học gần nhất dương;
  - bỏ 5 ngày tốt nhất vẫn ≥ 0.

## Họ chiến lược (tham số mặc định đặt trước; biến thể ≤ 3/họ, chỉ chọn trên học)
1. **Phá vùng mở cửa (ORB).**
   - Vùng = cao/thấp 9:00–9:15 (biến thể 9:00–9:30).
   - Nến 5 phút đóng trên vùng → mua; dưới → bán. Stop ở cạnh đối diện vùng. Thoát 14:25. Tối đa 1 lệnh/ngày.
   - Biến thể: chỉ ngày vùng hẹp (biên độ vùng < trung vị 20 ngày); stop = 1×biên độ vùng.
2. **Đà trong ngày** (Gao–Han–Li–Zhou 2018: nửa giờ đầu dự báo nửa giờ cuối).
   - Lợi suất đóng cửa hôm trước → 9:30 dự báo 14:00–14:30: vào 14:00 theo chiều đó, thoát 14:25.
   - Biến thể: lợi suất 9:00–11:30 → buổi chiều 13:00–14:25.
3. **Quay về VWAP (đảo chiều).**
   - Lệch giá đóng nến so với VWAP phiên vượt 2×độ lệch chuẩn của (giá − VWAP) 20 nến → đánh ngược.
   - Thoát khi chạm VWAP hoặc 14:25; stop 1,5× khoảng lệch lúc vào. Biến thể: ngưỡng 2,5×.
4. **Khoảng trống mở cửa.**
   - |mở cửa / đóng cửa hôm trước − 1| ≥ 0,5%: đánh ngược khoảng trống, mục tiêu lấp 50%, thoát 11:25. Đánh cùng chiều là biến thể.
5. **Chênh lệch phái sinh – chỉ số (basis, từ 05/2020).**
   - basis = F1M − VN30 (cùng phút). z-score so với 20 ngày (cùng khung giờ).
   - z ≤ −2 → mua F1M; z ≥ +2 → bán; thoát khi |z| < 0,5 hoặc 14:25.
6. **Lọc xu hướng ngày cho ORB.**
   - Chỉ mua khi VN30F1M đóng cửa hôm trước > MA20 ngày; chỉ bán khi < MA20.
   - Biến thể: dùng trạng thái Toàn cảnh (`tongquan_data.js`, có từ 2018).
7. **Mô tả theo khung giờ** (không phải chiến lược): lợi suất TB và biến động từng nến 5 phút trong phiên; ngày đáo hạn so với ngày thường.
   Chỉ để hiểu cấu trúc phiên; không chọn luật từ đây.

## Phản biện
Mỗi họ có một phản biện độc lập tự viết lại tín hiệu và khớp lệnh, kiểm:
- nhìn trước (vào ở mở cửa nến sau);
- chọn trên tập kiểm;
- chi phí;
- phụ thuộc vài ngày;
- lỗi dữ liệu (lỗ hổng 2023, phiên thiếu nến, giờ nghỉ trưa, đáo hạn).
