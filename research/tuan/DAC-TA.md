# Đặc tả trước khi chạy — Mua theo nến tuần, quản lý vị thế theo tuần (13/12/2026)

Anh Khoa (ý từ bạn anh): "mua khi đóng nến tuần rồi quản lý vị thế theo tuần — luật bán, tỷ trọng thay đổi theo; giải quyết chuyện mua trần,
dễ call khách, tập trung xu hướng lớn". Viết và đẩy TRƯỚC khi có số. Dữ liệu web repo `data/eps/` (700 mã, đến 04/12/2026).

## Nến tuần
Gộp nến ngày theo tuần (thứ Hai–thứ Sáu): mở = mở phiên đầu, đóng = đóng phiên cuối, cao/thấp, KL cộng. MA10w, MA30w trên giá đóng tuần.
Mọi quyết định xét **lúc đóng nến tuần**, thực hiện ở **giá mở cửa phiên đầu tuần sau** (call khách cuối tuần, đặt lệnh ATO thứ Hai). Phí 0,4% khứ hồi.

## Hệ T1 — B★ tuần (điểm nổ trên nến tuần)
Mua khi tuần vừa đóng thỏa cả: (1) tăng ≥ 5% so với tuần trước; (2) đóng cao nhất 10 tuần (theo giá đóng); (3) KL tuần ≥ 1,5 × TB KL 10 tuần trước;
(4) nền 10 tuần trước: biên độ giá đóng ≤ 20%; (5) xu hướng lớn (giai đoạn 2 Weinstein): đóng > MA30w và MA30w ≥ MA30w 4 tuần trước;
(6) GTGD TB20 ngày (giá gốc) ≥ 15 tỷ; (7) lọc W như B★ (LNST quý gần nhất YoY 0–25% → bỏ). Đang giữ mã thì không mua thêm.

## Hệ T2 — B★ ngày, quản lý theo tuần
Tín hiệu = dấu X của engine (mô phỏng `eps_lib.engine`, khớp 130/133). Mua ở **mở cửa đầu tuần sau tuần có tín hiệu** (không mua trần).

## Luật bán (xét lúc đóng tuần, bán ở mở cửa tuần sau)
- **XA (chính)**: đóng tuần < MA10w → bán; hoặc đóng tuần ≤ −10% so với giá mua → bán.
- XB: 2 tuần liền đóng < MA10w; cắt lỗ −10%.
- XC: đóng tuần < MA30w; cắt lỗ −10%.

## So sánh
- B★ hiện tại (E0) theo 2 cách vào: (i) đóng cửa phiên nổ (số trên web, cần mua được trần); (ii) mở cửa phiên sau (thực tế khi trần trắng).
- Mỗi lệnh: lãi TB, trung vị, thắng, số tuần giữ, t theo cụm tháng; 2014–2020 và 2021–nay.
- **Danh mục** (cùng luật vốn cho mọi hệ): tối đa 5 vị thế × 20% NAV, không margin, tiền nhàn rỗi 0%; tín hiệu cùng ngày xếp theo % tăng tuần/ngày nổ giảm dần.
  Báo lợi nhuận/năm (CAGR), sụt tối đa, Sharpe tháng. Phụ: tỷ trọng theo rủi ro (mỗi lệnh rủi ro 2% NAV đến mức cắt lỗ 10% → 20% NAV, tức như trên;
  biến thể 3 vị thế × 33%) — chỉ báo cáo.

## Tiêu chí (chọn trước)
Một hệ tuần "dùng được để call khách" khi: lãi TB/lệnh > 0, t ≥ 2 ở **cả** hai giai đoạn, và danh mục 2021–nay có Sharpe ≥ B★ cách vào (ii) cùng luật vốn.
"Tốt hơn B★" chỉ khi thêm CAGR 2021–nay ≥ B★ (ii) và sụt tối đa không sâu hơn quá 5 điểm. Không chỉnh tham số sau khi thấy số; biến thể thêm ghi hậu kiểm.

## Giới hạn
Mã còn niêm yết; giá điều chỉnh cổ tức; mở cửa thứ Hai có thể gap; không mô phỏng trần/sàn trắng khi bán.
