# khoanguyeninvest.vn — ghi chú cho phiên làm việc sau

Chủ dự án: Nguyễn Ngọc Anh Khoa — Giám đốc Tư vấn Đầu tư, Chứng khoán KAFI.
Web công khai + app iPhone (PWA), host bằng GitHub Pages từ nhánh `main`.

File chính: `index.html` (layout + CSS + version cache), `dashboard_app.js` (web),
`app-shell.js` (giao diện app iPhone), `sw.js` (service worker),
`dashboard_data.js` / `signals_data.js` (dữ liệu, máy quét tự ghi).

## Quy tắc bắt buộc

1. **Tuyệt đối không chỉnh dữ liệu trong Google Sheet "Leverage".** Mọi thay đổi đi qua code.
   Cần đọc để debug thì chỉ xem, không gõ/xoá/dán vào ô nào.
2. Không nhận token GitHub dán trong chat. Push bằng quyền repo gắn với task.
3. Không bấm qua màn hình OAuth/consent của anh Khoa, không gõ mật khẩu, không thao tác app ngân hàng.
4. **Không bịa số liệu.** Hệ thống là rule-based — không được ghi "machine learning / deep learning"
   trừ khi anh Khoa xác nhận có mô hình thật.

## Kỹ thuật cần nhớ

- Service worker cache theo `?v=`. **Mỗi lần sửa JS phải tăng version trong `index.html`**
  (`dashboard_app.js?v=20260921b`). Chỉ tăng version của file thực sự có sửa.
- Push xong đợi GitHub Pages build (~1 phút) rồi mới kiểm tra site.
  Kiểm bằng `git fetch origin main` + so SHA file, đừng đoán.
- `sw.js` chỉ can thiệp request **cùng domain** + CDN (`sw.js:61`). API bên ngoài nó không đụng tới,
  nên đừng nghi service worker khi lỗi nằm ở API.
- Cache theo phiên (`knGhiCache` / `knDocCache`): **không bao giờ ghi cache khi tải hỏng**.
  Ghi kết quả rỗng là cả phiên hôm đó chart trống mà không báo gì — đã dính đúng lỗi này một lần.

- **Service worker (sửa 29/09):** mạng trước có hạn chờ (trang 1,2 s, dữ liệu 4 s) — quá hạn trả cache nhưng **bản tải về muộn vẫn phải được lưu**.
  Bản cũ bỏ kết quả về muộn → iPhone 5G kẹt ở `dashboard_data.js` 23/09 suốt 6 ngày ("Watchlist 24/09", "cũ 6 ngày", PET "T+1").
  Dữ liệu tải với `cache:'no-cache'`. Test mạng chậm: scratchpad `tq/swt.js` (máy chủ trễ 6 s).

## Tên miền mất DNS (29/09/2026)

`khoanguyeninvest.vn` ủy quyền cho `ns1.matbao.vn` (13.250.228.99) + `ns2.matbao.vn` (103.138.89.11) — **Mắt Bão**. 29/09 cả hai không trả lời
→ Google DNS SERVFAIL, runner GitHub `EAI_AGAIN` → `phat-hanh.yml` hỏng. Web vẫn "mở được" trên máy đã có cache (service worker trả bản cũ)
nên trông như "không cập nhật". Kiểm: kafi-core workflow `dns-check.yml`. Engine/`run.mjs` nay đọc file web qua `webText()`
(tên miền trước, lỗi thì raw GitHub); `breadth.mjs` đọc thẳng raw. Sửa DNS phải làm trong tài khoản Mắt Bão của anh Khoa (không tự thao tác).

## Cách dò lỗi "server sống mà web không chạy"

Máy chạy task thường bị chặn gọi ra ngoài. Đừng nhờ anh Khoa chụp màn hình để thay cho việc tự kiểm.

1. **Gọi thẳng API trên runner GitHub cho nhanh** (`.github/workflows/do-api.yml`, bấm Run workflow).
   Quan trọng: **phải ép request giống trình duyệt và thử từng header một**.
   curl mặc định *không* gửi `Referer` — nếu chỉ curl trơn rồi thấy 200 là kết luận sai ngay.
2. **Chốt bằng Chromium thật.** Máy task có sẵn Chromium tại `/opt/pw-browsers/chromium`
   (dùng `playwright-core` với `executablePath`). Dựng server HTTP nhỏ ngay trong máy,
   cho trang gọi vào đó rồi đọc header trình duyệt gửi ra. Mọi thứ thuộc hành vi trình duyệt
   (CORS, Referer, service worker, cache) bắt buộc phải xác nhận ở bước này.
3. Sửa xong thì viết test chạy thẳng code thật với API giả trước khi push.

### Đã dính (2026-09-21)

`iq.vietcap.com.vn` bật luật chặn theo `Referer`: trình duyệt luôn gắn
`Referer: https://khoanguyeninvest.vn/` → trả **400**; không có Referer → **200**.
Server vẫn sống, CORS vẫn đúng domain, nên nhìn từ curl tưởng API còn tốt.

Đã sửa: `jget` bỏ Referer **chỉ khi gọi vietcap** (`/iq\.vietcap\.com\.vn/.test(u)`).
**Bài học đắt (2026-09-21):** lần đầu em bỏ Referer cho *toàn bộ* `jget` → VNDirect từ chối một phần
trong 15 lời gọi dchart cùng lúc của B★ → deal ra "…", đường hiệu suất rơi về bản không-B★ (+486.9%).
Đổi header thì **khoanh đúng host cần đổi**, không đụng host đang chạy tốt.
**Đừng** dùng `<meta name="referrer">` cho cả site — sẽ mất Referer ở link mở tài khoản KAFI
và Google Analytics. Các API VNDirect (dchart, stock_prices, foreigns, ratios, news)
chạy được cả hai chiều, nên bỏ Referer không ảnh hưởng.

### Đã dính (2026-09-22): vietcap chặn hẳn

`iq.vietcap.com.vn` chặn **mọi** request cross-origin (400/403 với cả 6 bộ header trên runner, cả không Referer).
Chrome của anh Khoa mở *trang* vietcap vẫn thấy dữ liệu vì đó là cùng domain + cookie của họ — không phải bằng chứng API còn mở.
Hậu quả: engine (kafi-core) phát hành `dashboard_data.js` **mất 12 trường cơ bản** (q, npatYoY, revYoY, cagr3, pe, pb, roe, roa,
cap, dte, gm, dy) mà autorun vẫn PUT vì chỉ kiểm độ dài file; tab Chi tiết mã mất P/E, P/B, ROE, vốn hóa + 4 chart tài chính.

Đã sửa (nguồn dự phòng = **VNDirect finfo**, CORS `*`, runner GitHub gọi được — khác dchart):
- `dashboard_app.js`: `api.kqkd` / `api.ratios` thử vietcap trước, hỏng 1 lần trong phiên (`sessionStorage.kn_vc_hong`) thì đi thẳng
  `knFfQuy` / `knFfChiSo`, trả **đúng hình dạng vietcap** nên phần vẽ không đổi.
- `coban_vnd.js` (`knBoSungCoBan`): điền 12 trường vào `SUMMARY.rows` cho mã thiếu, 40 mã/lô. Dùng ở `autorun.js` (trước khi PUT,
  chỉ khi ≥20% mã thiếu) và `scripts/bo-sung-co-ban.js` (workflow `bo-sung-co-ban.yml`, bấm tay). Ghi nguồn ở `SUMMARY.coBan`.
- Mã chỉ tiêu VNDirect: `financial_statements` itemCode 21001 doanh thu thuần (mọi mô hình KQKD), 421701 TOI ngân hàng, 23000 LNST mẹ,
  23001 EPS quý, 14100 vốn chủ; `ratios` PRICE_TO_EARNINGS, PRICE_TO_BOOK, MARKETCAP (VND), ROAE_TR_AVG4Q, ROAA_TR_AVG4Q,
  GROSS_MARGIN_TR, DEBT_TO_EQUITY_AQ, NET_SALES_QR_GRYOY, NET_PROFIT_QR_GRYOY, DIVIDEND_YIELD (tỉ lệ, ×100 = %).
  `reportDate:a,b,c` và `code:A,B,C` nhận danh sách; `ratios/latest` cần `filter=` + `where=`.
- Dò API: `.github/workflows/do-api2.yml` (nhiều URL một lượt, có `jq`). TCBS bị Cloudflare chặn runner — không dùng được.
- **Engine (`kafi-core/engine.js`) đã sửa 22/09** (commit `752e250`): `layCoBan()` vietcap trước, hỏng thì VNDirect (`ffQuy`/`ffChiSo`,
  trả đúng hình dạng vietcap); **thiếu BCTC >15% mã thì ném lỗi, không phát hành**. Lý do bắt buộc: `gradeAt()` (lọc "cơ bản quý
  không đạt", LNST YoY 0–25% → W) đọc `qsAv`; rỗng là mọi mã "đạt" → bộ tín hiệu 21/09 lệch (X 131→163, thêm BCM/ORS/HHP 2026,
  hiệu suất 602%→579%). Test: `node scratchpad/engine-test.mjs` (fetch giả, 650 mã) — mã yếu phải ra W, VNDirect hỏng phải ném lỗi.
  Phát hành lại 22/09 15:09 (run 20): MSB về "HẠNG YẾU", HHP/BCM/ORS biến mất, hero +602.2% / 126 deal hiện ngay (bstar_live as_of 22/09).
  **Lệch nguồn đã biết:** ngày "as-of" BCTC lấy `createdDate` của VNDirect (ngày họ nhập), không phải ngày công bố như vietcap →
  11 marker cũ (2021–2026) đổi W↔B/X quanh ngày ra BCTC (REE, EIB, PVP, VHM, KHG, IJC, CSV, DCM, PVS, CTI). Không đụng deal B★ 2026
  và số hero; chỉ lịch sử tín hiệu từng mã lệch vài chỗ.
  **Đã xác minh 24/09 (console Chrome anh Khoa trên trading.vietcap.com.vn):** `publicDate` của vietcap là ngày ra bản
  **kiểm toán năm / soát xét bán niên** (Q4 → 11–24/03, Q2 → 05–22/08), còn VNDirect ghi ngày ra **BCTC quý đầu tiên**
  (Q4 → 23–24/01, Q2 → 22–30/07). Số quý đã công khai từ ngày VNDirect → **VNDirect đúng hơn**; lịch sử kiểu vietcap dùng
  số trễ 1–2 tháng. 5 deal 2025 (REE 19/02, IJC 10/03, CSV 23/07, DCM 06/08, PVS 08/08) nổ giữa hai mốc → vietcap ra W, VNDirect ra X.

### Hai máy phát hành (sửa lại ghi chú cũ)

Ngoài Chrome của anh Khoa (`autorun.js`), kho `kafi-core` còn workflow **`phat-hanh.yml`** (`run.mjs`, lịch 08:50 UTC = 15:50 VN,
hay chạy trễ nhiều giờ — 21/09 chạy 22:21) PUT `dashboard_data.js` + `signals_data.js` bằng secret `WEB_TOKEN`. Các commit
`[AUTO]` buổi tối là của nó. **dchart VNDirect gọi được từ runner GitHub** (run 19 kéo đủ 693 mã) — ghi chú "VNDirect chặn IP
runner" trước đây sai với `run.mjs`. Từ 22/09 `run.mjs` cũng nướng `bstar_live.js` (bước 4, hỏng không ảnh hưởng tín hiệu). Hai máy chạy cùng engine nên sửa
`engine.js` là sửa cả hai; muốn phát hành lại tay: Actions → `Phat hanh tin hieu` → Run workflow (chỉ chạy **sau 14:45**, engine
lấy cả nến hôm nay).

### Watchlist 10 tỷ, tín hiệu 15 tỷ (23/09/2026, anh Khoa chốt)

Luật B★ cần GTGD TB20 ≥ 15 tỷ **tính cả phiên nổ**. 14/134 deal lịch sử (PET 22/09/2026, DPR, HVN, HDC, PPC, TNH…) có TB20 phiên
trước chỉ 10–15 tỷ, đủ 15 nhờ chính phiên nổ → trước đây không vào watchlist, tín hiệu chỉ hiện sau 15:09. Nhóm này: 5/13 thắng,
TB +5,6%/deal (chung: 58/133, +7,7%). **Luật tín hiệu không đổi** (giữ số 602%). Chỉ đổi hiển thị: engine cho vào watchlist từ
`val20 ≥ 10000`, gắn `wmong=1` khi < 15000, chip "CHỜ ĐIỂM MUA · TK MỎNG" kèm điều kiện; web/app vẽ nhãn "mỏng" (`__wmong`, `.knMong`),
mũi tên trong phiên chỉ vẽ khi ước tính TB20 gồm phiên nay ≥ 15 tỷ (`duTK`). Kiểm lại lịch sử: workflow `kiem-bstar.yml`
(`scripts/kiem-bstar-thanh-khoan.mjs`, chỉ đọc, chạy trên runner vì cần dchart).

### Tỷ trọng B★: Buy 35% / 25% / 15% + trần thanh khoản, Add chỉ khi lãi < 20% (29/09/2026, anh Khoa chốt — thay bản 24/09 bên dưới)

Anh Khoa: 50% NAV "rén tay". kafi-core `research/add_sizing.mjs` (workflow `add-sizing.yml`): 35/25/15 → 833% / sụt −9,9%
(50/25/12.5: 1.333% / −11,1%; đều 25%: 643% / −9,05%). Nhóm "thường" +3,8%/deal, 17/37 thắng — 12.5→15 thêm lãi, sụt lớn nhất không đổi.
**Trần thanh khoản:** tài khoản mặc định **10 tỷ**, lệnh ≤ 20% GTGD TB20 trước phiên nổ → trần = 2×TB20 (%), làm tròn xuống bội 5, tối thiểu 5
(`buyPct`, `BUY_NAV`, engine.js). 30 deal B★★: trung vị TB20 32 tỷ; DPR 12,9 tỷ → 25%. **Add:** chỉ khi lãi 10% đến **dưới 20%**
(`ADD_TRAN`); lịch sử chỉ 1 lần Add ở lãi ≥20% (HDC 2023, −5%) + PET 28/09/2026. Chữ BỒI ghi khoảng giá. App: lọc/KPI "Buy 35%" = `buy >= 35`.
Test: `sh test/chay.sh` (engine-test3: 35/25/15, T015 trần thanh khoản, T016/T017 Add).

### (Cũ) Tỷ trọng B★: Buy 50% / 25% / 12.5% (24/09/2026)

Engine gắn `m[2]` vào dấu X: nền siêu chặt (biên độ 10 phiên ≤ 0,5 × 30 phiên, tính **trước** phiên nổ) + KL cạn
(TB KL 10 phiên < 0,8 × TB 50 phiên) → 50; chỉ siêu chặt → 25; còn lại → 12.5 (% vốn cuối năm trước, như đường B★).
Watchlist có `wbuy` (nếu nổ phiên tới). Web/app: `knBuyOf(t, bdate)`, `knBuyTag`, `.knBuy`. Số nghiên cứu: kafi-core
`research/sizing_exact.mjs` (sổ cũ: 614,5% → 1.311%, sụt −9,05% → −11,1%). **Đường B★ và con số hero vẫn tính mỗi deal 25%.**
**Chỉ còn B★ (24/09, anh Khoa chốt):** web/app bỏ B, B!, Weak — `knChiSao(m)` lọc dấu (giữ X và A/S của chính vị thế X),
`knStSao` bỏ chip Weak/Hạng yếu/vị thế B, watchlist chỉ giữ `wstar===1 && wgrade!=='weak'` (lọc ngay lúc nạp `SUM.rows`),
mũi tên trong phiên chỉ vẽ cho mã B★. **Engine vẫn tính B/B!/W như cũ** (B/B! chưa từng chặn B★ nào → tập B★ không đổi).
Engine `wstar` thêm điều kiện giá nổ > MA50 (như luật X).

### Rà soát toàn hệ thống 24–25/09/2026 (lỗi kiểu "PET": luật một đằng, watchlist/thông báo một nẻo)

Đã sửa (có test — kafi-core `sh test/chay.sh`, web: Chromium đồng hồ giả + API giả):
- **Giá dự khớp ATO (9:00–9:15) / ATC (14:30–14:45)** và **bảng giá còn là phiên trước** (trước khớp lệnh đầu, ngày nghỉ):
  không báo, không vẽ mũi tên (`knDuKhop`, `knGiaHomNay`; push-scan `duKhop`, `duLieuMoi`). Giờ phiên theo **giờ VN**, không theo máy khách.
- **Thông báo "TÍN HIỆU MUA" bỏ qua luật 15 tỷ gồm phiên nổ** (mã mỏng) → `knDuTK` / push-scan `duTK`, dùng `trig[4]` = tổng KL 19 phiên.
- **push-scan gửi cả mã không phải B★** (MSN, ACB, VCB…) → `laSao()` lọc như web. Dry-run không ghi state. Tổng kết 14:48 quét lại giá đóng cửa (nổ ở ATC).
- **Ngưỡng trig lệch luật**: giá làm tròn xuống (79/680 mã), KL 2× thay vì S19/9 (~2,11×), MA50 chỉ thử ở giá tối thiểu (bỏ sót VCG 29/06/2026),
  nền < 5% vẫn gắn ★ (engine ra B!). Engine nay công bố `trig = [giá B★, KL, giá sắp tới, KL sắp tới, S19, giá nổ thường]`, test ngẫu nhiên 0 lỗi.
- **Danh sách mã tự co lại** (mã lỗi tải bị xoá, không bao giờ quay lại: CMG, BTP, CDC, AME, V21, APH, VSA từ 07/09) → giữ bản cũ khi lỗi,
  danh sách = bản trước ∪ `SEC_MAP`, sàn lấy từ bảng giá VNDirect. **BCTC lỗi không còn = "đạt"**. Ngân hàng có doanh thu (`isb38`).
  Chặn phát hành khi dấu X lịch sử tụt > max(4, 3%). `SIGS.asof`/`SUMMARY.asof` = ngày nến thật.
- Tab Chi tiết mã: watchlist + khung hiện ngay (trước 2,4 s). `bstar_live.js` dùng được cả tháng 1–4.

**Chia/thưởng cổ phiếu (07/10/2026, GMD 3:2):** dchart điều chỉnh **giá** lịch sử nhưng **không điều chỉnh khối lượng** → ngưỡng KL theo
cổ phiếu cũ (dễ đạt hơn thật), GTGD hụt. Engine: `CHIA` = finfo `close/adClose > 1,05` trong 90 ngày → KL × hệ số (test `test/chia-test.mjs`).
Web: bản phát hành trước khi VNDirect điều chỉnh (GMD 17:48 ghi "≥ 83.00", tham chiếu 52) → `knChiaTach` (tham chiếu hôm nay / `__pPub` lệch > 1,5%)
quy đổi `SIGS.trig` + `knQuyDoi` đổi số trên chữ. Lịch sử > 90 ngày vẫn dính lỗi cũ (mục (1) dưới).

**Còn mở (đổi lịch sử tín hiệu → cần anh Khoa quyết):** (1) lọc GTGD dùng giá đã điều chỉnh cổ tức → deal cũ tự biến mất (DGC, PTB);
(2) `npYAt` để quý mới nhất có npY null đè giá trị cũ → coi là "đạt"; (3) lỗ → lãi (n0<0, n1>0) có thể rơi vào dải 0–25% → W;
(4) ghi sổ tín hiệu kiểu append-only để giá điều chỉnh không xoá được dấu cũ.

## Tab "Toàn cảnh" (27/09/2026, anh Khoa duyệt)

`tongquan.js` (tab thêm vào nav cạnh "Hệ thống", kiểu tab Hàng hoá; link chia sẻ `#toan-canh`) + `tongquan_data.js` (`window.TQ`, không `?v=`,
sw.js xếp vào nhóm dữ liệu). Dữ liệu do kafi-core workflow **`tong-quan.yml`** (4 mốc 16:37/17:13/18:41/20:19 VN, T2–T6 — GitHub xếp hàng lịch :05 trễ hàng giờ; mốc sau tự bỏ qua nếu web đã có `cap` = hôm nay) dựng: `research/breadth.mjs` → `research/phat-tongquan.mjs`
→ PUT bằng `WEB_TOKEN`; thiếu/hỏng (N<2000 phiên, phiên cuối cũ >10 ngày, NaN, lỗi tải >70 mã) thì **không ghi**.
Chỉ báo dòng tiền = giá trị khớp THẬT TB20 ÷ TB250 toàn thị trường; A = ≥1,2 và rổ top 150 (EW, chọn theo thanh khoản tháng trước) > MA50; D = <0,8.
**Không đưa B★ vào tab này** (anh Khoa: B★ cũng theo dòng tiền chung). Lãi suất: nền = cận trên NHNN (theo chart VnExpress), đè bằng `sbv-thang.json` (nhánh `lai-suat-data`).

### Trạng thái thị trường trên tab Toàn cảnh (28/09/2026, anh Khoa chốt)
3 trạng thái: **TÍCH CỰC** (tiền ≥1,2 & rổ > MA50, giữ đến khi tiền <1,2 VÀ < MA50) · **THẬN TRỌNG** (Rủi ro đỉnh ≥2/4 có vĩ mô) ·
**QUAN SÁT** ("Chưa rõ xu hướng"). Nhãn phụ: "Lực bán cạn dần" (Cơ hội đáy ≥3/5), "Rủi ro đang tăng" (Tích cực + rủi ro). Giữ thêm 5 phiên
chống nhảy. Tính ở kafi-core `research/trang-thai.mjs` (khớp 100% bản nghiên cứu từ 10/2018), `breadth.mjs` kiểm độ mới (phiên = VN-Index,
US10Y trễ ≤4 ngày, USD H.10 đúng tuần) → sai thì không phát hành. **Không hiện điều kiện/ngưỡng lên web** (anh Khoa: khách chỉ thấy tầng nổi).
Chạy thử: `tong-quan.yml` tick `thu` → file ở nhánh `tongquan-thu` của kafi-core.
**Làm lại giao diện 01/12/2026** (anh Khoa: "đọc không hiểu"; bản 2 cùng ngày: "gom trên một mặt phẳng", bỏ dấu ✗ → một khung 2 cột `.tqdb`: trái câu trả lời + thang 3 nấc + 3 ô số Dòng tiền / Xu hướng giá / Rủi ro bên ngoài + dòng FTD, phải chart): đầu tab trả lời thẳng "Bây giờ có nên mua cổ phiếu mới?" — Tích cực = **MUA ĐƯỢC**,
Quan sát = **CHƯA NÊN MUA MỚI**, Thận trọng = **ĐỨNG NGOÀI** (logic trạng thái không đổi, chỉ đổi cách nói); 2 điều kiện ✓/✗ (tiền ≥ 120%, rổ > MA50) + một dòng rủi ro
bên ngoài; dòng **FTD O'Neil** chỉ tham khảo (tính trong trình duyệt từ dchart VNINDEX, cùng luật kafi-core `research/ftd/ftd.mjs` T = 1,25%, bỏ phiên đang chạy
trước 15:00, cache `kn_tq_ftd1`); một chart rổ 150 mã nền màu (02/12 bỏ tam giác FTD trên chart — anh Khoa: "nhiều mũi tên càng loạn"; FTD chỉ còn dòng chữ); ô kết quả "chỉ cầm khi MUA ĐƯỢC" +10,7%/năm,
sụt −16,8% vs cầm suốt +6,2% / −45,3% (VN-Index 01/2018–11/2026, log `ftd.yml` 01/12). Bỏ chart dòng tiền thứ hai và ô "+x%". Test: scratchpad `tq.js`.
**29/10/2026: FRED từ chối runner GitHub** (curl 92 / node `fetch failed`) → `tong-quan.yml` hỏng cả 28/10. `trang-thai.mjs` `taiFred` nay thử FRED trước, hỏng thì
  DGS10 ← Bộ Tài chính Mỹ (CSV lợi suất theo năm, cột `10 Yr`), DTWEXBGS ← Fed H.10 (Nominal Broad, `JRXWTFB_N.B`); chạy thử khớp 2.198/2.198 phiên.
28/09: `WEB_TOKEN` cũ bị 401 → anh Khoa tạo token mới (fine-grained, chỉ repo web, Contents RW, không hết hạn); đã thử ghi thật OK (`[AUTO] toan canh` 5b77ec8).

## Lãi suất NHNN theo tháng (27/09/2026)

Nguồn gốc số chart VnExpress = PDF "Diễn biến lãi suất của TCTD đối với khách hàng tháng M/YYYY" của NHNN (đăng ~17–18 tháng sau;
số trên chart = **cận trên** của khoảng). Workflow `lai-suat-thang.yml` chạy 09:23 VN mỗi ngày: đọc link mới nhất trên trang chủ NHNN,
tải PDF, `scripts/lai-suat-thang.mjs` đọc số → `sbv-thang.json` trên nhánh **`lai-suat-data`** (không đụng web). Chạy thử: Run workflow, tick `thu`.
NHNN chặn ~5 lượt/IP (403) → mỗi lần chạy chỉ 3 lượt.
**Link bài không đều (22/10/2026):** nhiều tháng bản tiếng Việt 404 dù đúng mẫu (`tháng-M` lẫn `tháng-0M`) → script thử thêm **bản tiếng Anh**
`/en/w/developments-of-interest-rates-applied-by-credit-institutions-<month>-<year>-` (có tháng không có `-` cuối, vd july-2026); PDF bản EN là
tiếng Anh → `docPdfEn`. Chạy bù: Run workflow, ô `thang` = `2026-01` (**mỗi lượt 1 tháng** — nhiều tháng một lượt dính 403). Quá hạn (từ ngày 25
tháng M+2) mà không thấy tháng M thì tự thử tháng sau, khỏi kẹt. Đã lấy từ PDF: 10/2025, 1, 3, 5, 6/2026 (khớp VnExpress). Không có trên NHNN:
6/2025, 8/2025 (404 cả hai bản), 11/2025 (bản EN không kèm PDF) → vẫn dùng số VnExpress. Trang NHNN mới chỉ còn bài từ ~giữa 2025; 2012–2024 không có (IMF, World Bank,
web.archive không có số tháng VN). Năm 2019–2023 chỉ có World Bank bình quân năm (khác định nghĩa). Chưa có số tháng 2024 – 5/2025.

**NHNN chặn robot (phát hiện 26/12/2026):** `sbv.gov.vn` bật F5 TSPD — curl nhận HTTP 200 kèm trang thử thách JS (~5 KB, có `bobcmn`, `/TSPD/`) cho MỌI URL; Chromium/WebKit trên runner nhận "Request Rejected".
Script cũ coi đó là "bài chưa có (VN + EN đều 404)" nên im lặng từ sau 23/11 → **không biết tháng 11/2026 đã đăng hay chưa**. Đã sửa `tai()`: gặp trang thử thách thì ném lỗi (workflow đỏ).
Không tìm cách lách lớp chặn. Lấy số tháng mới: anh Khoa mở bài trên Chrome của anh, gửi PDF / 6 con số → ghi tay vào `sbv-thang.json` (nhánh `lai-suat-data`). Tìm trên báo (WebSearch 26/12) chưa thấy số bình quân tháng 11.
Kèm theo: `tongquan_data.js` đứng từ 08/12/2026 (kafi-core `tong-quan.yml` không ghi nữa, phiên Claude không vào được kafi-core) → có số mới cũng chưa lên biểu đồ cho tới khi phần đó chạy lại.

## Nghiên cứu đỉnh/đáy lớn (27/09/2026, CHƯA lên web)

kafi-core `research/dinh-day/` (`KET-QUA.md`, script Python, `bao-cao.html`). Rổ 150 mã, zigzag 15% (12 đỉnh, 12 đáy).
Số đã sửa 28/09 (vĩ mô theo lịch công bố — **USD FRED DTWEXBGS công bố hàng tuần, trễ 4–8 ngày; DGS10 dùng số phiên trước**):
Cơ hội đáy ≥3/5 → 94,5% ngày, 5/6 đợt tăng ≥10%, còn giảm thêm 4–18%. Rủi ro đỉnh ≥2/4 có vĩ mô → 49,4% ngày, gần đỉnh 6/9 đợt đúng,
báo kịp rõ 3 đỉnh. Mô phỏng +319% / −18,4%. Vòng 2 (lợi nhuận, P/E–P/B, khối ngoại, ngành; `research/dinh-day/vong2/`): 46 quy tắc,
không cái nào qua kiểm chéo → luật giữ nguyên. **P/E, P/B lịch sử của VNDirect dùng BCTC trước ngày công bố đến giữa 2022** — muốn
kiểm định lịch sử phải tự tính. Muốn đưa checklist Cơ hội đáy / Rủi ro đỉnh vào tab Toàn cảnh thì **hỏi anh Khoa trước**.

## Mô hình T+ ngắn hạn (10/10/2026) — KHÔNG ĐẠT, không lên web

kafi-core `research/tplus.mjs` + `research/tplus-KET-QUA.md` (workflow `tplus.yml`). 3 tầng: Toàn cảnh → mã xu hướng tăng + RS ≥ 80
→ điểm vào chỉnh MA20 / nền ngắn vượt đỉnh. Kiểm tra 2023–26: −1,02%/lệnh, cả 30 cách thoát đều âm, thua mua bừa; danh mục −62% khi VNI +66%.
Điểm vào còn tệ hơn chỉ lọc xu hướng ngay ở giai đoạn học. Muốn thử lại phải đổi hẳn ý tưởng — giai đoạn 2023–26 đã "dùng" một lần.

## B★ thực tế: vốn, đóng trần, vào sớm (11/10/2026, CHƯA đổi luật/web)

kafi-core `research/breakout-thuc-te-KET-QUA.md`. 125 deal B★ từ 2019: TB20 trung vị 38 tỷ → 10 tỷ/deal chỉ vừa 37% deal (≤20% TB20).
79% deal đóng trần: mua được trần +5,0%/deal, lỡ trần mua mở cửa hôm sau +1,8%. Vào sớm khi chạm ngưỡng: 1/3 xịt nhưng xịt chỉ −0,78%/lệnh.

## Ngưỡng nền chặt B★ 0,6 — giữ nguyên (22/10/2026)

ORS 21/10 trượt B★ vì biên độ 10/30 phiên = 0,63. kafi-core `research/nen-chat-KET-QUA.md`: deal sát ngưỡng 0,60–0,65 thắng 3/11, TB −0,6%/deal
(B★ +7,9%); 0,65–0,80 cũng âm; nới ngưỡng chỉ tăng sụt. Đừng nới. (ORS Q3/2026 LNST −35% YoY — luật hiện cho qua YoY âm, mục còn mở.)
**Sổ deal hụt** (29/10, anh Khoa: "lưu ý để back-test ngày càng thông minh"): kafi-core `research/deal-hut.md` — mỗi mã nổ đẹp mà không ra B★
ghi luật chặn + số đo + kết quả 10/20 phiên; giả thuyết ghi trước (H1 phiên bật lẻ, H2 LNST quý âm), chỉ kiểm khi đủ ≥ 20 ca. VSC 21/10: nền 0,77.

## Phân tích cơ bản chuyên sâu (15/10/2026)

`phantich.js` (file riêng, `?v=`): khối dưới "Tài chính — 12 quý" ở tab Chi tiết mã (web + app). dashboard_app.js bọc trong IIFE nên
xuất trạng thái qua `window.__knCt` (ngay sau `loadDetail`). Nguồn: VNDirect finfo `financial_statements` ANNUAL (size 350) + QUARTER (size 400),
37 mã chỉ tiêu ghi đầu file (dò bằng `do-api2` trên FPT/VCB/SSI/HPG). Chấm 5 trụ theo **ngưỡng cố định** (rule-based), Piotroski F-score
(chỉ DN thường), cờ đỏ/điểm mạnh, so trung vị ngành (`SEC_MAP`, không gồm chính mã, cần ≥ 3 mã có số — ROE trong bảng giá gần như trống nên
không so ROE ngành). Ngân hàng = có 421701; CTCK/bảo hiểm phân theo ngành (`Dịch vụ tài chính|Bảo hiểm`), không chấm sức khỏe/dòng tiền.
LCTT quý ghi lũy kế → cột "4 quý gần nhất" không có dòng tiền; cộng 4 quý chỉ khi đủ cả 4 (EPS quý 0 = thiếu). Cache theo phiên (nay `kn_pt3_<mã>`),
chỉ ghi khi có ≥ 2 năm. Test: scratchpad `pt-test.js` (Chromium + API giả từ số thật của runner).

**Soi BCTC (bản 2, 15/10 tối — anh Khoa: "phải soi kỹ BCTC, ra insight nhiều khía cạnh, vd VND thị phần giảm, môi giới giảm").**
Khung "Soi BCTC Qx" đầu khối: câu insight tự sinh (rule-based) + **cầu lợi nhuận** (LNTT kỳ này − cùng kỳ = tổng thay đổi từng mảng,
khớp tới từng tỷ với VCB/HPG/VND) + thị phần trong nhóm niêm yết cùng ngành + bảng 8 quý theo ngành. Quý: ~62 mã chỉ tiêu, lọc
`fiscalDate:<10 cuối quý>` (API nhận danh sách). Nhóm so sánh: 1 lời gọi `code:A,B,C…` (top 30 vốn hóa cùng ngành; CTCK 45 vì nhiều mã
"Dịch vụ tài chính" không phải CTCK). Quý "đủ" = ≥ 80% mã đã báo cáo (đầu mùa BCTC không tính thị phần quý mới).
Mã CTCK (mô hình 89/90/91): 621110 DT môi giới, 700056 CP môi giới, 700044 lãi cho vay & phải thu, 700039/700046 lãi/lỗ FVTPL,
700043 lãi HTM, 700053 dự phòng (âm = hoàn nhập), 700001 dư nợ cho vay (margin), 700073 LNTT chưa thực hiện, 22509 lãi vay.
Ngân hàng (101–103): 421900 NII, 423200 phí, 423300 FX, 423400/423500 CK, 421600 khác, 422900 dự phòng, 411400/412300 liên NH/CK đầu tư,
413100 nợ CP & NHNN. **Nợ xấu, CASA, NIM chính thức: VNDirect có tên chỉ tiêu (mô hình 104/1610) nhưng không trả số** → NIM là ước tính.
Thị phần môi giới = thị phần **doanh thu** môi giới trong CTCK niêm yết (không phải thị phần giá trị giao dịch HOSE).
Số thật cho test Soi BCTC: scratchpad `fake/store.json` (gom bằng `gom-log.py` từ log do-api2).

**Khuyến nghị 3 mức TIÊU CỰC / KHẢ QUAN / TÍCH CỰC (16/10/2026 chiều, anh Khoa đổi từ CÓ/KHÔNG; "key tăng trưởng").** `phanLoai` trả
`tc` | `dat` | `sap` | `thap` | `kq` → `muc3`: TÍCH CỰC = quy tắc CÓ bên dưới; TIÊU CỰC = đắt thật (`dat`) hoặc LNST quý gần nhất sụt ≥ 30% / lỗ
(`sap`, `h0 = -1`); KHẢ QUAN = còn lại (`thap` = P/E cao vì LN thấp). kafi-core `research/co-ban/ba-muc.mjs` (4 ứng viên ghi trước, chọn C — xem
KET-QUA.md mục 4b): 6 tháng TÍCH CỰC +5,7% > KHẢ QUAN +0,9% (t 2,8) > TIÊU CỰC −3,3% (t −5,3), thứ tự đúng cả 2014–20 và 2021–; TIÊU CỰC âm 12/12 năm.
**Tăng trưởng một mình chưa đủ:** LN không giảm 2 quý liền chỉ +1,1% (2021– ≈ 0); lợi thế khi tăng trưởng đi cùng giá hợp lý. Web khớp backtest
250/250 mã tháng 10/2026 (35 / 147 / 68). Ngoài vũ trụ thanh khoản: không bao giờ TÍCH CỰC.
**Điểm sáng / điểm tối 2 quý gần nhất + kết luận tăng trưởng (16/10 tối).** `tangTruong(sv)` (sv = `ptSoi`) → `raw.__tt`, tính **trước** khi vẽ
`#ptDgO` để dòng "Tăng trưởng 2 quý gần nhất" nằm dưới khuyến nghị. Nhãn theo LNST mẹ 2 quý so cùng kỳ (`h0`/`h1` như backtest): LỢI NHUẬN SỤT MẠNH
(= `laSap`) · SUY GIẢM · TĂNG TRƯỞNG MẠNH (cả 2 quý ≥ +20% & doanh thu không giảm) · ĐANG TĂNG TRƯỞNG · CHỮNG LẠI · CHƯA ĐỦ SỐ; nhịp tăng tốc/chậm lại ±10 điểm %.
"Soi BCTC" mở đầu bằng bảng 2 quý (`bang2Quy`), hai cột Điểm sáng / Điểm tối (từ `s.ds` + `tt.them`) và khung Nhận định (`tt.nd`: chất lượng tăng
trưởng, nguồn ngoài cốt lõi lớn nhất, gợi ý hợp nhất/thoái vốn, dự phòng NH, tự doanh CTCK). LN cốt lõi (`loiQuy`): DN = LN gộp − CPBH − QLDN; NH = 88888;
CTCK = môi giới ròng + margin + HTM − lãi vay − QL. Nhãn tăng trưởng chỉ **mô tả**, không đổi khuyến nghị.
**Giao diện dạng số liệu (16/10 tối, anh Khoa: "nhìn toàn chữ", thích kiểu thẻ trắng + pill + bảng như phần Chấm điểm 5 năm).** Khối khuyến nghị:
thang 3 mức (`thang3`, số lịch sử 6 tháng mỗi mức), 2 ô "Tăng trưởng 2 quý" / "12 tháng qua" (`diemNhan` trả số), 5 ô điều kiện có thanh đo (`thanhDo`, `oDieuKien`),
thang giá (`thangGia`: vùng TÍCH CỰC + mức thành "đắt thật" = max(P/E 25 hoặc 20 & PEG 2,5, P/E chuẩn hóa 25) — LN quý sụt thì không vẽ), ô số kiểm định
(`KD3`, `KD3P`, Toàn cảnh `TT3` — cùng số với bản chữ cũ), cột lịch sử trên chính mã (cao = Tích cực; màu đỏ/xanh không phân biệt được với người mù màu nên
chiều cao + chữ là kênh chính). Màu KHẢ QUAN = xám trung tính #64748B. Ảnh test: `dg-test.js` (`FULL=1` chụp cả khối, ẩn thanh menu/footer khi chụp).
Soi BCTC: 4 ô KPI quý gần nhất kèm cột 8 quý (`oQuy`, `cotNho`: xanh đậm 2 quý đang soi, xám đậm cùng kỳ) thay bảng 2 quý; mỗi mục điểm sáng/tối là
`{s, w, so, ten, ct}` (`add(s, w, so, ten, ct)` trong `ptSoi`, số chính ở cột trái, tên có chữ tăng/giảm, vượt/kém ngành để không phải đoán qua màu; khi
xếp theo thị phần thì số chính là thị phần). Nhận định `tt.nd` = `{ic, ten, ct}` (ic: ok/no/canh/len/xuong). Mỗi cột hiện 6 mục, còn lại trong "Xem thêm".
**Khung quyết định một màn hình (16/10 tối, anh Khoa xem trên web thật: "hơi nhiều thông tin, phức tạp", "đọc trên 1 mặt trang là hiểu", "tối ưu diện tích").**
`ketLuanDL` tính một lần → `tomTatHtml` (khung trên cùng: khối kết luận màu + việc nên làm `HANH`, 5 điều kiện dạng nhãn, chỉ giải thích điều kiện chưa đạt,
một dòng "Theo giá", ô tăng trưởng + cột LNST 8 quý, 3 điểm sáng / 3 điểm tối từ `raw.__sv` (không đếm khi lưu cache), tối đa 3 lưu ý: Toàn cảnh `TT_NGAN`
cho mức TÍCH CỰC, bằng chứng điều kiện chưa đạt, nhận định BCTC đáng chú ý) + `chiTietKlHtml` (bản đầy đủ cũ). Mọi chi tiết nằm trong 3 mục gập
`mucGap`: `ctkn` Chi tiết khuyến nghị (+ thẻ P/E 5 năm `peTheHtml`), `ctsoi` Soi BCTC chi tiết, `ct5n` Chấm điểm 5 năm (nhãn trụ hiện ngay ở dòng tiêu đề).
Mở/đóng được nhớ theo người xem (`localStorage.kn_pt_mo`). Test đối chiếu 250 mã phải dùng **giá chốt của backtest** (`e.close`), không dùng bảng giá web
(sang phiên sau giá đổi → lệch nhãn giả).

**Kết luận MUA: CÓ / KHÔNG theo giá hôm nay (16/10/2026, mô hình ĐÃ KIỂM ĐỊNH — anh Khoa: "Yes/No, không nước đôi", "backtest mô hình"; nay = mức TÍCH CỰC).**
Thay quy tắc 5 điều kiện cũ (`ptKetLuan`: LN cốt lõi, nền tảng, thị phần, định giá, ≥ 2 báo cáo CTCK dư địa ≥ 15%) — backtest cho thấy
nó **thất bại** (giai đoạn kiểm tra 2021–: −0,6%/6 tháng so với thị trường, t −0,3). Nghiên cứu: kafi-core `research/co-ban/` (`KET-QUA.md`,
`GIA-THUYET.md` đăng ký trước, `chot.mjs`, `kiem-chot.mjs`); dữ liệu nhánh `co-ban-data` (workflow `co-ban-data.yml`, mặc định chỉ tải bổ sung mã thiếu; `tai_lai=1` tải lại ~60 phút): 1.628 mã gồm mã
đã hủy niêm yết, BCTC quý point-in-time theo `createdDate` VNDirect, giá gốc + điều chỉnh cuối tháng 2012–nay, báo cáo CTCK Simplize (từ 2022).
- **CÓ** = P/E < 15 & PEG ≤ 1 & LNST mẹ quý gần nhất ≥ cùng kỳ & giá ≥ 80% đỉnh 12 tháng (giá cuối tháng, điều chỉnh) & không "chu kỳ ở đỉnh"
  (từng giảm LN 4 quý ≥ 50% từ đỉnh hoặc ngành chu kỳ; LN 4 quý ≥ 85% đỉnh; giảm tốc ≥ 25 điểm % hoặc biên gộp ≥ 85% lịch sử)
  & thanh khoản top 250 GTGD TB20 và ≥ 1 tỷ/phiên (vũ trụ kiểm định — ngoài vũ trụ không bao giờ CÓ).
- **KHÔNG (đắt)** = P/E ≥ 25 hoặc (P/E ≥ 20 & PEG ≥ 2,5); ngân hàng không xếp "đắt" (nhóm đó không kém thị trường). Còn lại: KHÔNG (chưa đủ điều kiện).
- Số (vượt TB đều top 250 cùng tháng, t Newey-West): CÓ +3,6%/3T, +5,7%/6T, +8,5%/12T (3.467 lần, 341 mã, dương 11/12 năm, thắng ~52%);
  học 2014–20 f6 +7,3% (t 4,5), kiểm tra 2021– +3,7% (t 1,6 — chưa có ý nghĩa riêng; f3 t 2,5). Danh mục CÓ giữ 3T sau phí +21,3%/năm vs +6,6%;
  2021– +17,4% vs VN-Index +8,6%. ĐẮT thật (không NH, P/E chuẩn hóa ≥ 25) −8,7%/6T, −15,6%/12T, âm 11/12 năm; "P/E cao vì LN thấp"
  (P/E chuẩn hóa < 25, nhãn `thap`) −5,4% học / ~0 kiểm tra. Dao rơi (rẻ + tăng nhưng < 80% đỉnh) −2,4%/3T.
- **Lần tải đầu thiếu 46 mã** (SSI, KBC, VPL, BMI…: mã chuyển sàn có bản ghi DELISTED ở sàn cũ trước 2013 bị ghi đè trạng thái) — đã sửa
  `tai.mjs` (DELISTED trước, LISTED sau; mã web bỏ bản ghi hủy), số trên là sau khi bổ sung (gần như không đổi).
- **Web khớp backtest 250/250 mã tháng 10/2026** (35 CÓ, 32 ĐẮT, 9 THẤP, 174 KHÔNG) (`nmTinh` tính y hệt `dac-trung.mjs`; bỏ điều kiện giá hàng hóa vì trình duyệt không gọi được
  FRED — chỉ đổi 0,8% số lần, tháng 10/2026 không đổi mã nào). Test: scratchpad `dg/dg-test.js` (Chromium, API giả từ dữ liệu thật `co-ban-data`;
  `dg/xuat.mjs` xuất nhãn backtest; `BO_DOI=1` bỏ đối chiếu, `SONG=<giá>` thử vẽ lại theo giá, `LOWVAL=<mã>` thử ngoài vũ trụ).
- Giao diện (đầu khối, nằm trong `#ptDgO` nên **vẽ lại mỗi khi giá đổi**, giữ `<details>` đang mở): 5 điều kiện ✓/✗ có số; **vùng giá CÓ**
  (P/E, PEG tỉ lệ thuận giá; đỉnh 12 tháng cố định trong tháng); tháng điều kiện đỉnh tự đạt nếu giá đứng yên; bằng chứng lịch sử;
  "Mô hình trên chính mã" (kết luận cuối mỗi quý 5 năm + giá 6 tháng sau); báo cáo CTCK chỉ để tham khảo (kiểm định: dư địa CTCK không thêm giá trị).
- BCTC quý tải **đủ lịch sử** (`nmTai`, `size=1000`, ~870 dòng/mã) — cắt 700 làm lệch phân vị biên gộp (DHC đổi nhãn). Cache `kn_pt3_`
  (lsQ dạng mảng gọn, tối đa 15 mã; `kn_pt2_`/`kn_pt_` tự xoá).
- **Thông tin ngoài — trạng thái Toàn cảnh** (`window.TQ.tt.S`, 0 Quan sát / 1 Tích cực / 2 Thận trọng): chỉ kèm kết luận CÓ, một dòng
  (kafi-core `theo-trang-thai.mjs`, 2018–): nhóm CÓ hơn thị trường ở cả 3 trạng thái, nhưng mua lúc **Thận trọng** thì tuyệt đối −5,1%/6T
  (38% có lãi); danh mục CÓ không mua mới khi Thận trọng: sụt −29% thay vì −40%, lợi nhuận/năm không giảm. **Chưa** đổi CÓ thành KHÔNG
  khi Thận trọng (mẫu chỉ 15 tháng) — nếu anh Khoa muốn đồng bộ với tab Toàn cảnh thì sửa ở `phanLoai`/`ketLuanHtml`.
- "Điểm nhấn" đầu thẻ (`diemNhan`): LN 4 quý vs giá 12 tháng → P/E co/nở; chuỗi kỷ lục. LN quý giảm/lỗ thì không ghi "giá chưa theo kịp".
- **Không** kết luận bằng "đắt/rẻ so với chính nó": phân vị P/E so với 5 năm của chính mã không dự báo được giá (kiểm định ~0).
  Thẻ "Định giá theo giá hôm nay" chỉ mô tả, có ghi chú điều này. Muốn đổi ngưỡng → chạy lại kafi-core `chot.mjs`, không chỉnh tay trên web.

## Hồ sơ phân tích từng mã (17/10/2026, làm thử MWG — chờ anh Khoa duyệt khung rồi mới nhân ra ~100 mã)

Anh Khoa: "phân tích detail từng business như một analysis thật, P/E – PEG chỉ là một phần; mỗi mã đọc 3–5 báo cáo CTCK + bài báo
(kế hoạch lợi nhuận, mục tiêu, tin); top-down; đánh giá risk/reward; ~100 mã top thanh khoản được CTCK theo dõi; mã không phân tích =
không đáng quan tâm" + "trải ra, không bấm mở; chart như số cửa hàng, doanh thu/cửa hàng".
- **Tải tài liệu** (máy task không gọi được web VN → luôn qua runner): kafi-core `research/ho-so/tai.py`, workflow `ho-so-tai.yml` tự chạy khi đẩy
  `research/ho-so/**` lên `claude/co-ban-research`. `ma.txt` = danh sách mã; Simplize → ≤ 5 báo cáo mới nhất (≤ 240 ngày, mỗi CTCK 1 bản) PDF → chữ;
  `them.txt` (MA⇥URL⇥ghi chú) = bài báo, ĐHĐCĐ, báo cáo trên web CTCK. Kết quả ở nhánh riêng `ho-so-data` (`out/<MA>/bc_*.txt`, `web_*.txt`, `ds_bao_cao.json`).
- **Viết hồ sơ**: `hoso/<MA>.json` + `hoso/index.json` ({MA: ngày cập nhật}, client chỉ tải mã có trong index). Tự viết lại, không chép văn bản CTCK
  (bản gốc chỉ nằm ở kho riêng); mỗi ý có `ng` (nguồn ngắn), đối chiếu từng con số với văn bản gốc trước khi đẩy. Số phụ thuộc giá tính ở client:
  `{pe26}` trong `dong_mo`, ma trận `kich_ban` (LN 2027 dự phóng × P/E → giá), tiềm năng so với giá mục tiêu.
- **Giá mục tiêu & cổ tức:** Simplize ghi giá MT đã trừ cổ tức tiền mặt chi sau ngày báo cáo (KAFI 94.400 → 93.400); bản PDF thì không.
  Hồ sơ ghi giá trong báo cáo, so với giá hôm nay thì trừ `co_tuc` (ngày GDKHQ sau ngày báo cáo). MWG: cổ tức 2025 2 × 1.000 đ, GDKHQ 29/07 và 07/10/2026.
- **Bẫy số đã gặp:** MBS ghi tiền 44.670 / nợ 22.404 tỷ (30/6) trong bảng DCF là của **riêng DMX**, không phải MWG hợp nhất; ACBS tự vênh trong báo cáo
  (LN 2026F 11.122 ở thân bài/mô hình, 11.160 ở bảng tóm tắt) — dùng số thân bài.
- **Vẽ**: `hoso.js` (`?v=`, nạp trước phantich.js): `phanA` đầu trang + cán cân (vẽ lại khi giá đổi, `#hsA`), `phanB` top-down / từng mảng / biểu đồ KPI /
  kế hoạch & tiến độ, `phanC` CTCK + giá mục tiêu 16 tháng từ `raw.bc` + `raw.gia` (vẽ lại khi giá đổi, `#hsC`), `phanD` rủi ro / sự kiện / nguồn.
  phantich.js `ptVe` xếp: hồ sơ A → khung mô hình (`#ptDgO`) → hồ sơ B → **3 thẻ BCTC trải ra** (`theQuy`, `theBien`, `theNo`, mọi mã) → hồ sơ C, D →
  mục gập cũ. Mã chưa có hồ sơ: một dòng "Chưa có hồ sơ phân tích". Biểu đồ dùng chung `window.__knBd` (cột, cột chồng, đường có trục, thanh ngang).
  Lớp CSS tránh `.up`/`.dn` cho khối lớn (trang có `.up{color:xanh}` toàn cục → cả khối chữ xanh).
- Test: scratchpad `dg/dg-test.js` (`BO_DOI=1 MA=MWG FULL=1`, `W=390`, `APP=1`); Simplize giả lấy thêm `hs/out/<MA>/ds_bao_cao.json`.
- **Bản 2 (17/10 chiều, anh Khoa: "CTCK chỉ tham khảo, phải tự dựng model để đánh giá insight; viết kiểu Catalyst / Risk bằng ngôn ngữ analyst,
  không 'vì sao tăng/giảm'; cập nhật theo quý, luôn có giá"; "làm xong bản máy tính trước, điện thoại để sau").** Mô hình riêng từng mã: kafi-core
  `research/ho-so/mo-hinh/<MA>.mjs` (số thực tế + giả định 3 kịch bản → LN theo mảng, giá trị tổng các phần, độ nhạy) → kafi-core `research/ho-so/mo-hinh/dung-hoso-MWG.py` dựng
  `hoso/<MA>.json` (bản 2: `luan_diem`, `mo_hinh`, `cau_ln`, `gia_dinh`, `kich_ban`, `nhay`, `sotp`, `theo_doi`, `tham_dinh`, `catalyst`, `rui_ro`).
  Trang: kết luận (giá trị mô hình cơ sở, xấu/tốt, cán cân lên/xuống, tín hiệu định lượng) → luận điểm đầu tư + "thị trường đang trả bao nhiêu cho từng
  phần" (vốn hóa mẹ − % công ty con niêm yết theo giá **sống** dchart, MWG: 85,96% DMX, 1.267,7 triệu cp) → mô hình dự phóng + giả định + độ nhạy +
  theo dõi theo quý (thực tế tự điền từ BCTC VNDirect `raw.quy` khi có) → động lực vận hành → vĩ mô → kế hoạch → 3 thẻ BCTC → Catalyst / Rủi ro →
  **Thẩm định quan điểm CTCK** (đồng ý / một phần / không dùng / tham khảo + bằng chứng + trong mô hình) → Tham khảo CTCK (có cột "Mô hình trang") → Nguồn.
  Mỗi quý: cập nhật số thực tế trong script, chạy lại, dựng lại JSON, tăng ngày trong `hoso/index.json`.
  Dựng JSON: `node MWG.mjs > m.json` → `python3 pe-lich-su.py <thư mục gia.json.gz + bctc.json.gz của co-ban-data> MWG > pe.json` →
  `python3 dung-hoso-MWG.py m.json hoso/MWG.json pe.json` (tự kiểm tổng các phần = giá từng kịch bản).
- **Kịch bản xấu đã sai (17/10 tối, anh Khoa: "48.1 tính kiểu gì ghê vậy").** Bản đầu lấy P/E DMX xấu = 9 = P/E dự phóng của **chính MWG**
  (giá MWG đã gồm chiết khấu công ty mẹ) rồi trừ thêm 10% chiết khấu → đếm trùng; cộng LN xấu thành 8,4 lần LN 2027 — thấp hơn mọi tháng
  từ 2015 trừ COVID (6,8). Sửa: P/E xấu = mức thấp 10% P/E 4 quý của chính mã (`research/ho-so/mo-hinh/pe-lich-su.py`, MWG 11,3; hiện 10,9)
  → 55,2. Nguyên tắc cho các mã sau: không dùng P/E của công ty mẹ cho phần con rồi lại trừ chiết khấu; P/E kịch bản neo vào lịch sử chính mã
  + P/E cùng ngành khu vực trong bảng CTCK (ghi rõ năm F; P/E năm hiện tại × LN năm sau = giá trị 12 tháng).
- **Bản 3 — chart hóa (17/10 tối, anh Khoa: "chú ý design, màu; cái nào chart được thì chart, table okay, chữ gọn").** Luận điểm mở bằng con số
  (`so`/`nhan`/`tieu`); thang kịch bản gọn (dải xấu→tốt, vạch cơ sở, chấm giá, giá mục tiêu CTCK ở làn dưới); `peKv`: P/E 2027E thị trường đang
  trả cho DMX và phần còn lại so với từng doanh nghiệp cùng ngành khu vực (chấm xám, vạch trung vị — `sotp.*.kv`); `cauLn` thác nước;
  `theoDoi` khoảng xấu–tốt + cùng kỳ + thực tế; `kichBan3` thanh chồng giá trị từng phần/cp + vạch giá hiện tại; `bangDinhGia` bảng cách tính
  (LN × P/E × sở hữu → tổng → trừ chiết khấu → ÷ cp); `peLichSu`; rủi ro có chip tác động (`tac`); thẩm định có thanh đếm. Màu: c1 xanh dương,
  c2 cam, c3 xanh lá đạt kiểm bảng màu (dataviz); **màu thứ 4 = xám** cho "khác"/bối cảnh — tím cũ gần trùng xanh dương (ΔE 10 mắt thường).
- **Bản 4 — báo cáo 2 trang (17/10 tối, anh Khoa: "bỏ đồng tình/không đồng tình với CTCK — tự kiểm bằng model rồi đẩy ý hợp lý lên; gộp Catalyst
  với Rủi ro; chung quy 2 trang: 1 tổng quan, 1 chi tiết; gửi ai cũng phải thấy như analyst thực thụ; nhớ tone màu của mình; chú ý headline").**
  Mã có hồ sơ: `#hsT1` = **Trang 1 Tổng quan** (`trang1`: dải xanh đầu trang, headline `tieu_de`, tiêu đề phụ `dong_mo`, luận điểm mở bằng con số,
  hộp khuyến nghị = mức của mô hình định lượng + giá trị hợp lý hồ sơ, thông tin cổ phiếu, tóm tắt dự phóng `tom_tat`, thang định giá, thị trường
  đang trả, LN theo mảng `ln_mang`, bảng **Catalyst & rủi ro** gộp `su_kien` theo thời gian, cột tác động `tac = [số, giải thích]`).
  **Trang 2 Chi tiết** đánh số: 1 mô hình dự phóng, 2 định giá, 3 vận hành, 4 vĩ mô → DN, 5 kế hoạch (`#hsB` = `trang2`), 6 sức khỏe tài chính
  (3 thẻ BCTC), 7 tín hiệu định lượng (`#ptDgO`) — 6 và 7 do `ptVe` chèn bằng `hs.muc()`; 8 tham khảo CTCK + nguồn (`#hsD` = `phanD`).
  Mục gập (Soi BCTC, Chấm điểm 5 năm) xuống "Phụ lục". Mã chưa có hồ sơ giữ bố cục cũ. Câu phụ thuộc giá có `dk: 'conlai_re'` (P/E phần ngoài
  công ty con < 90% trung vị khu vực) — sai thì hiện bản `khac`, để headline/luận điểm không nói ngược số khi giá chạy. Thẩm định CTCK đã bỏ;
  ý CTCK đúng (chất lượng LN, cầu kéo về sớm, biên dù iPhone, BHX ra Bắc) nằm trong luận điểm/sự kiện của trang.
- **Bản 5 — đúng 2 trang (17/10 tối, anh Khoa xem trên web: "sao mô hình dự phóng từ 1 đến 8 luôn vậy, tui kêu tóm gọn trong 2 trang thui").**
  Bỏ mục đánh số. `#hsT1` trang 1 như bản 4 (+ hộp khuyến nghị có 5 chip điều kiện và trạng thái Toàn cảnh khi TÍCH CỰC). `#hsT2` = `trang2`
  **gọn một trang**: dự phóng theo mảng | định giá tổng các phần (thanh 3 kịch bản + bảng cách tính) · giả định chính · cầu LN | độ nhạy | theo dõi quý
  · 4 biểu đồ vận hành (chế độ `gon`, ý của từng biểu đồ ở tooltip) · P/E lịch sử | kế hoạch & tiến độ · dòng nguồn. Mọi thứ khác gom vào **một**
  mục gập "Phụ lục" (`mucGap('ctpl')`): khung tín hiệu định lượng `#ptDgO`, 3 thẻ BCTC, `#hsD` = `phanD` (vận hành từng mảng, vĩ mô → DN,
  báo cáo CTCK, nguồn đầy đủ), Soi BCTC, Chấm điểm 5 năm. Trang web ~3.950 px cho cả 2 trang (bản 4: ~7.500 px).

- **Làm hàng loạt top 30 (17/10 tối, anh Khoa: "làm top 30 mã trước").** Mỗi mã một file Python kafi-core `research/ho-so/mo-hinh/<MA>.py`
  (`from chung import *`: `quy`, `cong_nam`, `so_cp(ma, True)`, `boi_so_lich_su(ma, 'P/E'|'P/B', cp_nay=)`, `dinh_gia`, `nhay_mot`, `pb_tu_roe`, `ghi`) →
  `hoso/<MA>.json`; `ghi()` tự chạy `research/ho-so/kiem.py` (lỗi thì không ghi). Quy tắc + khóa JSON: `research/ho-so/HUONG-DAN.md`; gói số liệu khởi đầu
  `research/ho-so/goi-so.py <MA>`. Mẫu theo loại: ngân hàng VCB (P/B × vốn chủ, kiểm chéo ROE), CTCK SSI, chu kỳ HPG, BĐS VHM, có liên kết niêm yết FPT,
  bán lẻ MWG. Mỗi mã do một tác tử riêng làm (đọc 2–5 báo cáo CTCK ở nhánh `ho-so-data`), ~35 phút; xong thì thêm mã vào `hoso/index.json`.
  Đợt thử 5 mã (FPT, VCB, SSI, VHM, HPG) xong 17/10. Bỏ VIC, VIX, VND, VCI, NVL, GEX (không có báo cáo CTCK trong 240 ngày).
  **Số cổ phiếu:** vốn điều lệ quý (`14110`) trễ sau thưởng/chia tách, có khi VNDirect chưa cập nhật cả quý sau (HPG Q2/2026 thiếu 10% thưởng) →
  `so_cp(ma, True)` chỉ **cảnh báo** (giá gốc/giá điều chỉnh, vốn hóa/giá bảng giá lệch), không tự quy đổi (vốn hóa/giá lệch ngày giá vài %: VHM chia 1:1
  ra ×1,93); số đúng lấy từ công bố. Khung định lượng (`phantich.js`/backtest) dùng ngưỡng 1,08 nên vẫn lệch với thưởng có ngày GDKHQ trước ngày kết
  thúc quý mà vốn điều lệ chưa đổi (HPG P/E 6,9 thay vì 7,55) — giữ nguyên để khớp backtest. `hoso.js`: `p.chia` [[ngày GDKHQ, hệ số]] tự quy đổi số trên
  1 cổ phiếu (đợt sau `cap_nhat`) và giá mục tiêu CTCK (đợt sau ngày báo cáo); `sotp.con` nhận danh sách (nhiều công ty con/liên kết niêm yết, giá sống);
  `ln_mang.tong_ten` cho cơ cấu thu nhập ngân hàng; `dk: 'up_duoi:x'` cho câu "đã vào giá". `23000` VNDirect có quý sai (SSI) — đối chiếu tài liệu.

- **Đủ top 30 trên web (18/10/2026 tối).** MWG, FPT, VCB, HPG, SSI, VHM, ACB, MBB, BSR, VNM, PLX, CTG, TCB, VPB, BID, PNJ, MSN, VJC, HDB, MSB,
  SHB, STB, TPB, FRT, PVT, PVS, DCM, DXG, VSC, GVR (giá 16/10: 16 TÍCH CỰC · 8 KHẢ QUAN · 6 TIÊU CỰC). Làm lại mỗi quý sau BCTC (chạy lại
  `mo-hinh/<MA>.py`, tăng ngày trong `hoso/index.json`); PNJ phải làm lại sau ĐHĐCĐ bất thường 21/10 (dự phòng kim cương 7.071 tỷ, chào bán 550 triệu cp).
  **Anh Khoa 18/10: mã có hồ sơ bỏ hẳn khung cũ** (chip định lượng, Soi BCTC, Chấm điểm 5 năm, thẻ BCTC tự sinh) — hộp khuyến nghị = mức theo giá trị cơ
  sở của chính báo cáo (`mucHs`: tiềm năng ≥ +15% TÍCH CỰC, < −5% TIÊU CỰC, còn lại KHẢ QUAN, tính lại theo giá; ngưỡng là em chọn, anh Khoa chưa duyệt
  số); Phụ lục chỉ còn `phanD`. P/E 4 quý, P/B trên trang tính theo số cp của báo cáo (`pe4q`, `pbSong`). Nội dung không nhắc "mô hình định lượng".
  `dinh_gia.no_rong` (nợ vay ròng công ty mẹ cố định, MSN, VSC), `sotp.con[]` nhiều công ty con (vượt vốn hóa thì vẽ vạch), `dong_mo` có điều kiện,
  `pe_ls.ref` (mốc tham chiếu riêng). Bộ chụp thử + bản giao việc lưu ở kafi-core `research/ho-so/test/` và `GIAO-VIEC.md` (thư mục tạm mất khi hết phiên).
  **Giới hạn sử dụng:** 12–14 tác tử chạy song song chạm giới hạn phiên sau ~3,5 giờ (2 lần); tác tử dừng giữa chừng tiếp tục bằng SendMessage sau giờ mở lại.
  Tin nhạy cảm (PNJ: vụ P-Lab) đối chiếu bản gốc bài báo qua runner (`them.txt` → nhánh `ho-so-data`) trước khi đưa lên.

- **Giao diện 20/10/2026 (anh Khoa: "tone màu của mình — xanh, xám đậm, xám lợt"; "định giá 12 tháng lên trên cùng"; "thanh headline đóng băng như Excel").**
  Bảng màu biểu đồ hồ sơ: c1 `#18A34B` xanh (mảng chính / kỳ này), c2 `#475569` xám đậm, c3 `#7C8BA1` xám vừa, c4 `#C3CCD8` xám nhạt (khác / kỳ trước;
  đường/chấm c4 đậm hơn một bậc `#A9B4C2`) — đã chạy bộ kiểm màu dataviz (mù màu đạt; xám nhạt < 3:1 nên luôn có nhãn/chú giải). Biểu đồ Tài chính 12 quý
  (`dashboard_app.js`, mọi mã): doanh thu, P/E xám đậm thay xanh dương. Trang 1: `hsTop` = hộp khuyến nghị gọn (`oKn`) + thang định giá 12 tháng ở đầu;
  cột phải chỉ còn Thông tin cổ phiếu + Tóm tắt dự phóng. Thanh dính `#hsBar` (`hoso.thanh`: mã, tên, "Phân tích chuyên sâu · cập nhật", giá, giá trị cơ sở,
  mức) thay dòng tiêu đề cũ, `top: var(--hs-top)` = chiều cao `.topbar` (tính lại khi đổi cỡ). Trên điện thoại `.card{overflow-x:auto}` làm sticky
  chết → khi có hồ sơ `.card:has(> #ptcs .hsBar){overflow-x:clip}`. Lớp `.tt` trùng CSS toàn trang (điểm thực tế ở bảng theo dõi quý thành khối xanh to) → `.thuc`.

- **Mở rộng 150 mã (20/10/2026, anh Khoa: "mục tiêu là 150 mã thanh khoản; mã chưa có CTCK viết thì tự rà soát báo cáo của nó + các mã trong ngành").**
  Top 150 GTGD TB20 ngày 20/10 (120 mã mới; danh sách + loại + mẫu trong `kafi-core research/ho-so/ma.txt`). Runner tải thêm tối đa 2 báo cáo cũ (≤ 730 ngày)
  khi mã không có bản nào trong 240 ngày. Gói số liệu có bảng **cùng ngành** (`goi-so.py`), tài liệu đọc bản gọn (`gon.py`, ~45% ký tự).
  HUONG-DAN mục "Mã ít hoặc không có báo cáo CTCK": BCTC + công bố (ĐHĐCĐ 2026, Q3/2026) + hồ sơ/báo cáo của mã cùng ngành; định giá neo lịch sử chính mã
  + trung vị cùng ngành; `ctck: []` thì chân trang tự ghi "chưa có báo cáo CTCK trong 8 tháng — mô hình tự dựng".
  **Đồng bộ mẹ–con (21/10):** `mo-hinh/<mẹ>.py` đọc thẳng `hoso/<con>.json` (LN 2026E/2027E từng kịch bản, P/E = giá trị vốn ÷ LN 2027E, số cp):
  FPT←FRT, VSC←HAH (21,9% sau ESOP), VIC←VRE, VPL←VIC (giá trị cơ sở), MSN←MCH; GEL←VGC, GEX←GEE+GEL (24/10).
  **Đất KCN** định giá theo LN/ha thì phải cộng giá vốn đất đã chi (nằm ở tồn kho/XDCB, thu về khi bán) — VGC.py, IDC.py (24/10: IDC 38,3 → 45,8).
  Làm con trước, mẹ sau; làm lại con thì chạy lại mẹ. Kiểm chéo: so `sotp.con[].ln26/ln27/cp_trieu` với `kich_ban` của hồ sơ con.
  Mã mới niêm yết chỉ 1 năm BCTC (GEL) vẫn vẽ hồ sơ (phantich.js `ptMo`, không ghi cache). Bộ chụp scratchpad `dg/`: `ky.json` thêm mã thiếu từ
  `/tmp/cbd` (co-ban-data), `dg-test.js` có `SEL=<css>` (chụp phần tử) và `EVAL=<biểu thức>`. Quy trình giao việc: `research/ho-so/GIAO-VIEC.md`
  (mục "Bài học"), tác tử dừng vì giới hạn phiên thì `SendMessage` cho chạy tiếp sau giờ mở lại.

- **Cập nhật sau BCTC Q3/2026 (24/10, anh Khoa: "tuần này ra KQKD quý 3 — xem kĩ, update hết").** Quy trình: kafi-core (nhánh `claude/co-ban-research`)
  `research/ho-so/GIAO-VIEC-Q3.md` — một agent/mã: Q3 thực tế vào `A`, 2026E = 9T + Q4 ước, xem lại giả định 2027, sửa lời văn, `ky`/`cap_nhat`/`lan_sau`;
  index.json ngày `2026-10-24a`. Dữ liệu: `co-ban-data.yml` input **`lai=web`** (tải lại giá + BCTC mọi mã, lỗi thì giữ số cũ). VNDirect nhập BCTC trễ vài ngày
  → mã đã công bố mà chưa có trên VNDirect thì dùng số công bố (≥ 2 nguồn, ghi `ky` "KQKD Q3/2026 công bố"). Đợt 24/10: 18 mã có BCTC VNDirect + FPT, PNJ
  (PNJ viết lại sau ĐHĐCĐ bất thường: dự phòng kim cương 7.071 tỷ là tổng cả năm gồm ~822 tỷ đã ghi 6T; P/B theo ROE 2029E). Mẹ sau con (MSN sau MCH + TCB,
  VSC chạy lại sau HAH). SSI, VGC chờ BCTC hợp nhất. `ho-so-tai.yml` cần `apt-get update` trước khi cài poppler (mirror 404).

- **Đợt Q3 xong 03/11/2026: 105/106 hồ sơ** (HUT chờ BCTC). Mã chưa có BCTC trên VNDirect thì chờ — số báo chí hay chỉ có LNTT/LNST tổng;
  ngân hàng có thể làm theo LNTT công bố (LNST ước theo thuế 6T, ghi rõ) rồi làm lại khi VNDirect nhập. `co-ban-data.yml` `lai=<danh sách>` ~1 giờ.
  **Bài học 31/10:** trong worktree `/home/user/cbr` có tác tử đang sửa file → TUYỆT ĐỐI không `git stash` / `pull --rebase` (đã cuốn mất bản sửa
  của 7 tác tử, phải khôi phục từ stash). Đẩy bằng `git pull --no-rebase` rồi push (scratchpad `day.sh`). Một phiên Claude khác cũng đẩy lên nhánh này.

## KQKD công bố trước VNDirect — `bctc_cong_bo.json` (29/10/2026)

Anh Khoa: "KQKD Q3 ra rồi — cập nhật số cho kĩ, không bị mất deal". VNDirect nhập BCTC trễ (FPT công bố 21/10, 29/10 vẫn chưa có;
29/10 chỉ 367/700 mã có Q3) → `gradeAt` chấm theo quý cũ: mã Q2 tăng 0–25% bị W (ẩn khỏi watchlist) dù Q3 có thể tăng mạnh, và ngược lại.
Engine (`boSungCongBo`, test `cong-bo-test.mjs`) đọc file web `bctc_cong_bo.json`: chỉ THÊM quý VNDirect chưa có, VNDirect nhập rồi thì số
VNDirect thắng (as-of lùi về ngày công bố nếu số khớp ±10%). Dựng file: kafi-core `research/cong-bo/dung.py <thư mục kq*.json + ds.json> bctc_cong_bo.json`
— chỉ nhận số ≥ 2 nguồn, LNST cổ đông mẹ hợp nhất, cùng kỳ khớp VNDirect ±5%. **Không ước tính** (số ước ĐHĐCĐ, LNTT, BCTC riêng → bỏ).
Nguồn tự động: đã dò KBS, 24hmoney (cũng chỉ đến Q2 khi FPT đã công bố), Simplize, CafeF, Vietstock, FireAnt (401), TCBS — chưa có nguồn
nào nhanh hơn VNDirect; hiện gom tay bằng tác tử WebSearch (máy task không mở được báo VN, chỉ đọc đoạn trích; hạn ~200 lượt/tác tử).

## Tin tức FireAnt (03/11/2026, anh Khoa: "nhúng tin tức của fireant")

Tab Tin tức (Chi tiết mã) mặc định chip **FireAnt** = iframe widget chính thức `https://fireant.vn/embed?widget=symbol-news&symbol=<MA>&count=30&_id=kn_fa_tin` (số tin là `count`, tối đa 30; `limit` bị bỏ qua → 8 tin)
(tìm từ `fireant.vn/widgets/builder`; danh sách widget ở chunk `224-*.js`). Widget gửi `postMessage {source:'fireant-widget', type:'ready'|'resize', id, height}`
→ khung tự giãn. Trên đầu: widget **`symbol-sentiment`** (cộng đồng: tỷ lệ tích cực/tiêu cực + 3 bài mới, `_id=kn_fa_cd`) — FireAnt không có widget luồng cộng đồng theo mã. **Chỉ còn tin FireAnt** (03/11 anh Khoa bỏ tin VNDirect; code VNDirect cũ còn trong file nhưng không gọi).
Ảnh: widget chỉ vẽ thumbnail 80×56 khi bài có ảnh riêng (FPT 03/11: 6/30 bài), không có tóm tắt — giao diện bên trong iframe là của FireAnt, không chỉnh được.
Muốn đúng kiểu trang FireAnt (ảnh lớn + tóm tắt) phải có dữ liệu bài — API cần token, không dùng. Kiểm Safari: `do-trang.yml` ô `trinh` = webkit (runner ubuntu-24.04).
**Không gọi API FireAnt** (`restv2.fireant.vn` cần token, 401). Dò trang bằng Chromium trên runner: workflow `do-trang.yml` (`scripts/do-trang.mjs`, ô `eval` chạy JS trong trang).

## P/E, P/B dưới chart (04/11/2026, anh Khoa: "thêm P/B vs P/E chạy dưới chart")

Nút **P/E**, **P/B** trên thanh công cụ chart (cạnh MA/RSI, nhớ theo `kn_ind`) → khung riêng như RSI (`proPePane`, `proPbPane`; `__knRsiH` = tổng chiều cao
các khung phụ, khung dưới cùng mang trục thời gian). Số: VNDirect `ratios?q=code:X~ratioCode:PRICE_TO_EARNINGS|PRICE_TO_BOOK&sort=reportDate:desc&size=3000`
(theo ngày, từ 12/2017; P/E cũ trước giữa 2022 dùng BCTC trước ngày công bố — chỉ để xem). Phiên VNDirect chưa có số (hôm nay) → quy theo giá.
Vạch đứt "TB nN" = trung bình ≤ 5 năm (tham chiếu, không phải tín hiệu). Cache `KN_DG` trong bộ nhớ, chỉ lưu khi tải được. Test: scratchpad `pepb-test.js`. **Chuỗi phải đủ mọi nến** (phiên chưa có số = `{time}` trống), vì các khung đồng bộ theo logical range (thứ tự nến) — lọc bỏ null làm lệch mấy năm (04/11, HDG).

## Nét vẽ trên chart (đường xu hướng, thước đo) — 06/12/2026

Lớp vẽ `#proTlCv` / `#proDoCv` phủ cả `#proPx` (gồm trục giá bên phải). Đường có đầu mút nằm ngoài khung nhìn (sau nến cuối, trước dữ liệu) trước đây vẽ đè lên trục giá
("bung ra khỏi màn hình"). Nay mọi nét cắt theo `knVungVe(w, h)` = phần nền (`timeScale().width()` × chiều cao trừ trục thời gian); nút × đặt giữa **đoạn đang thấy**.
Test: scratchpad `tl3.js` (đường có đầu B lệch 120 nến về tương lai → 0 điểm ảnh trong vùng trục giá).

## Chart kiểu AmiBroker — watchlist dọc, phím tắt, D/W/M, đường ngang (06/12/2026)

Anh Khoa: "move watchlist xuống, để dọc thay vì ngang; ↑↓ chuyển mã; giữ độ phóng khi đổi mã; D/W/M có phím tắt; đường ngang Ctrl+H; làm sao cho mượt".
- **Watchlist dọc `#dWl`** (máy tính > 1000px, bên trái thanh công cụ, `order:-1` — KHÔNG đặt làm con đầu của `#dFlex` vì CSS cũ nhắm `#dFlex>div:first-child` = `#dTools`).
  Dải ngang `#watchStrip` vẫn ở DOM (ẩn bằng CSS trên máy tính, điện thoại vẫn dùng); thứ tự cột dọc = thứ tự dải ngang (`knWlDs`). `knVeWl()` vẽ lại mỗi 5 giây + khi đổi mã.
- **Phím** (chỉ ở tab Chi tiết mã, không gõ trong ô nhập): ↑ ↓ mã trước/sau trong watchlist (nạp trước 2 mã mỗi phía); **D / W / M** khung ngày/tuần/tháng; **H hoặc Ctrl+H** đường ngang
  (không dùng Cmd+H — macOS ẩn cửa sổ); Delete xoá nét đang chọn; Esc bỏ. **Chưa làm "gõ mã là nhảy mã"** — nếu làm thì D/W/M phải đổi phím (trùng chữ cái đầu mã).
- **Ctrl/Cmd + “+” / “−”** (và phím + − trần, bàn phím số) = phóng to / thu nhỏ CHART 20% mỗi lần, neo mép phải (07/12, anh Khoa: "bấm Ctrl + như Ami thì nó zoom cả web"): `preventDefault` ở tab Chi tiết mã
  khi không gõ trong ô nhập; tab khác và Ctrl/Cmd+0 vẫn là zoom trang của trình duyệt. Test: scratchpad `zm.js`.
- **Giữ độ phóng:** `localStorage.kn_zoom` = số nến đang xem, ghi 300 ms sau khi người dùng đổi (bỏ qua 900 ms đầu lúc dựng chart); đổi mã neo về nến mới nhất với đúng số nến đó.
- **D/W/M:** `curOhlc` toàn cục LUÔN là nến ngày (tín hiệu, KPI, nhịp giá sống). Chart vẽ bằng `proOh`: `loadProChart()` → `loadProChart0(curOhlc)` — tham số **che** biến toàn cục nên phần vẽ
  không phải sửa. `knGop(oh, tf)` gộp tuần (bắt đầu thứ Hai) / tháng, thời điểm nến = phiên CUỐI của kỳ (nên tra P/E, P/B theo ngày vẫn trúng). Hàm NGOÀI `loadProChart0` mà dùng chỉ số nến
  (`knTlIdx`, `knTlTu`, `__rebuildBadges`, `syncLiveBar`) phải dùng `knOhC()`. W/M: giá sống gộp bằng `knOhSong`; mũi tên trong phiên và bảng KPI bên phải chỉ chạy ở khung ngày;
  dấu tín hiệu rơi vào nến chứa ngày đó. Khung không lưu qua lần tải trang (mở lại là D). App đọc `K.proOh`.
- **Đường ngang:** lưu chung `kn_tl_<MA>` dạng `{h: giá}` (đường xu hướng là `{a, b}`); kéo để dời, nhãn giá ở mép phải phần nền.
- Test: scratchpad `ct.js` (Chromium, dchart giả): ↑↓, kn_zoom, W/M, H + kéo + Delete, Ctrl+H.
- **Chart là trọng tâm (06/12 tối, anh Khoa: "mở chart rộng ra, cái bên phải nhỏ lại"):** máy tính `#dPanel` 360 → 292px (CSS `!important` đè style inline; tab 12px, giá 23px, logo 38px);
  thanh `#dPanTog` giữa chart và bảng — bấm để ẩn hẳn bảng (`#dFlex.anPan`, nhớ bằng `localStorage.kn_pan`), chart 1440px: 790 → 885 → 1187px khi ẩn. Watchlist giữ 138px (130px là cắt mất chữ mã).
  Test: scratchpad `pan.js` (đo bề rộng + tràn ngang ở cả 4 tab của bảng).

## Thông báo: web máy tính vs điện thoại (09/12/2026)

Anh Khoa: "sao trên web giờ không thấy thông báo, chỉ thấy trong điện thoại". Hai đường khác nhau:
- **Trong trang** (`scanNewSignals` / `checkWatchAlerts` → `notifyPush` → `ntfShow`): chỉ chạy khi tab **đang mở và đang nhìn** — `nhipGia` bỏ qua khi `visibilityState !== 'visible'` (đỡ tốn mạng của khách).
- **Máy chủ đẩy** (workflow push-scan, cả khi đóng tab): chỉ tới thiết bị đã đăng ký vào Google Sheet bằng mã mời (`knDangKyNhanTinHieu`). 09/12: 11 thiết bị (9 Apple, 2 FCM), đẩy đều không lỗi.
  Trước 09/12 nút đăng ký **chỉ có trong app điện thoại** (cái chuông `#knBell` của app-shell) → Chrome máy tính không có chỗ đăng ký.
Nay nút `#notifBtn` luôn có trên web (`knNutTbTrangThai`, 3 trạng thái): chưa đăng ký → "Nhận thông báo trên máy này" (mở bảng mã mời); đã đăng ký mà chưa cấp quyền → xin quyền;
đủ cả → "Thông báo đã bật", bấm để gửi thử. App vẫn giấu nút này và dùng chuông riêng. Máy test (Chromium headless) luôn báo quyền `denied` → test phải giả `Notification.permission` (scratchpad `tb.js`).
Lưu ý: script quét đẩy trong thư mục scripts có chứa email (VAPID) nên lệnh nào gọi tên file đó sẽ bị plugin riêng tư chặn — xem log run qua `gh api .../jobs/<id>/logs`.

## Một dòng "thanh khoản hôm nay có đột biến không" (10/12/2026)

Anh Khoa: xem biểu đồ thanh khoản theo khung giờ của MBS, muốn có cho từng mã nhưng "không thêm chart, tối giản, một dòng". `#dTk` ở cuối dòng tiêu đề tab Chi tiết mã (app điện thoại đang ẩn).
Nguồn: dchart VNDirect **nến 15 phút** (`resolution=15`, một lần gọi ~20KB, lùi được > 40 ngày; cũng có 1/5/30/60 phút; 16 nến/phiên, nến 14:45 = ATC, thời điểm nến = đầu khoảng).
`knTkTinh`: KL lũy kế hôm nay ÷ TB 20 phiên trước tính tới **cùng giờ** (nến đang chạy của phiên cũ tính theo tỷ lệ phút đã trôi) — cũng chính là "ước cả phiên ÷ TB20 cả phiên".
Trong phiên: "Thanh khoản đến 14:00: 91% so với cùng giờ · ước cả phiên 13,4 tr (TB 14,7 tr)" + nhãn; ngoài phiên: số cả phiên. Trước 09:30 ghi "đầu phiên, chưa đủ để so".
Nhãn (em chọn, anh chưa duyệt số): ≥ 150% Đột biến · 110–150% Cao hơn thường · 70–110% Bình thường · < 70% Thấp. Làm mới 60 giây trong phiên; tải hỏng thì không lưu, không vẽ.
Con số "KL (53%)" ở bảng phải vẫn là so với TB **cả ngày** (buổi sáng luôn thấp) — chưa đổi. Test: scratchpad `tk.js` (số thật HPG 10/12 trong `hpg15.json`).

## Số hiệu suất B★ tính ở đâu

`bstar_books.js` chỉ nướng sẵn đường đến hết năm trước (`BSTAR_CURVE.end`). Phần năm nay `bstarCurve()`
tính lại trên trình duyệt từ giá dchart của ~15 mã (`bstarLoadPrices`). Deal nào thiếu giá thì bị **bỏ khỏi
phép tính** → con số thấp hơn thật mà trông vẫn hợp lý. Đã sửa: tải 4 lô song song, hỏng thử lại 2 lần, nhớ
giá theo phiên (`kn_bstar_px`, chỉ ghi mã tải thành công), nhịp 2 phút tải lại cả mã còn thiếu, và
`BSTAR.thieu` để màn hình ghi "đang tải N mã" thay vì im lặng. Web và app dùng **cùng** `bstarCurve()`.
Kho giá `kn_bstar_px` giữ **qua ngày** (khoá `v2`, không theo phiên): lịch sử đến phiên trước không đổi, giá hôm nay
`bstarGia` lấy từ bảng giá; mã nào `lastd` < phiên trước mới tải lại. `thieu == null` = chưa tải xong lần đầu →
trang đầu ghi "· đang tính 2026…" (mở tab ẩn danh mất vài giây, lần sau ~0.3s). Số đúng là số khi `thieu` rỗng.

**Nướng lại 24/09/2026** (`kafi-core/research/nuong_bstar.mjs`, giá từ workflow `gia-bstar.yml` → nhánh `gia-bstar`):
chế độ `kiem` tái tạo sổ cũ khớp từng số (486,93 vs 486,94); chế độ `sua` = sổ cũ + **chỉ** sửa phần do ngày BCTC VNDirect:
thêm PVS/REE/DCM/CSV/IJC 2025, bỏ REE 18/08/2021 + PVP 30/07/2024 (nay là W). Kết quả: hết 2025 486,94 → 484,04%;
đến 24/09/2026 614,54 → **611,04%**, maxdd −9,05% giữ nguyên. (Con số 577% nói trước đó là SAI — lấy từ bản mô phỏng gần đúng.)
**Lỗi dữ liệu đã biết, chưa sửa:** engine lọc GTGD bằng giá dchart **đã điều chỉnh cổ tức** × KL → mỗi lần mã chia cổ tức,
GTGD quá khứ tụt, deal cũ có thể biến mất khỏi tín hiệu (DGC 29/12/2020, DGC 04/05/2021 +24,4%, PTB 17/09/2021 mất từ 05/09→24/09).
Vì vậy **đừng nướng sổ bằng chế độ `moi`** (lấy nguyên tín hiệu hiện tại) — nó dính luôn lỗi này. CMG không còn trong danh sách mã.

## bstar_live.js — giá năm nay nướng sẵn (602% hiện ngay, không "đang tính")

**"Máy phát hành" = Chrome của anh Khoa.** `autorun.js` chạy trên site khi máy có token (`settoken.html` →
`localStorage.kafi_gh_token`): sau 14:45 nó tải engine từ kho riêng `khoakafi/kafi-core`, tính, rồi PUT
`dashboard_data.js` + `signals_data.js` lên GitHub qua API (= các commit `[AUTO]`). Bước `phatHanhBstarLive`
chạy ngay sau đó trong cùng trình duyệt (gọi được VNDirect): giá dchart từ 01/12 năm trước của các mã B★ năm nay
+ carry + VNINDEX → PUT `bstar_live.js` (`[AUTO] gia B* <ngày>`). Có khoá riêng `kafi_lastlive`; `runLive()` chạy
bù nếu tín hiệu đã phát hành mà file chưa có / hỏng. Kiểm tra tay trong console: `__knBstarLive(localStorage.kafi_gh_token)`.
Client: `bstarLoadPrices` ưu tiên `window.BSTAR_LIVE.px` nếu `lastd` ≥ phiên trước → `ready` + vẽ ngay. File cũ
bị bỏ qua, trang tự tải như trước. `sw.js` xếp `bstar_live.js` vào nhóm dữ liệu; thẻ script không có `?v=`.
Cả hai máy phát hành đều nướng `bstar_live.js` (Chrome: `autorun.js`; runner: `run.mjs` bước 4) và **không bao giờ commit file sinh từ dữ liệu giả**.
**Lỗi 02/12/2026 (hero 490% thay vì 618%):** web (`bstarLoadPrices`), `autorun.js` và `run.mjs` chỉ tải dchart 330 ngày → từ cuối tháng 11
mất giá cuối năm trước + đầu năm: deal mua đầu năm (PLX, GVR 06/01) và vị thế chuyển năm bị bỏ, số tụt mà không báo "đang tải". Nay `from` = min(330 ngày,
15/11 năm trước). Kiểm: scratchpad `hero4.js` (giá ghép từ các bản `bstar_live.js` cũ) → 618,3%.

## Cách anh Khoa thích làm việc

Làm từng phần nhỏ, đẩy lên ngay, báo ngắn gọn. Ghét chờ lâu và ghét dừng giữa chừng để hỏi.
Sai thì nói thẳng là sai, đừng vòng vo.

## Leader Board — sắp xếp lại 03/12/2026 (anh Khoa: "loại bớt mã, thiếu nhiều mã, phân loại ngành lại")

`LB_SECTORS` (dashboard_app.js): 17 nhóm ngành + VN30, 170 mã (trước 12 nhóm, 133 mã, có nhóm "MID" gom tạp và VN30 chỉ 23 mã). **Luật chọn mã:** HOSE/HNX có
GTGD TB20 ≥ 4 tỷ (lúc thị trường ở ~57% thanh khoản bình thường) và đủ 200 phiên; UPCoM chỉ lấy mã đều trên ~5 tỷ/phiên (MSR, ACV, VGI, OIL, VEA, PHP, QNS, ABB,
DDV, VGT, TVN, HNG, F88 — dò bằng `do-api2` `stock_prices?q=floor:UPCOM~date:D&sort=nmValue:desc`). Mã mới lên sàn (DMX, LPS) để sẵn, đủ 200 phiên tự hiện.
VN30 lấy từ VPS `bgapidatafeed.vps.com.vn/getlistckindex/VN30` (đổi kỳ tháng 1 và tháng 7 — phải cập nhật tay). Rà lại: scratchpad `lb2.js` (in mã ≥ 4 tỷ theo ngành ICB
kèm nhóm hiện tại). Lưới 9 cột × 2 hàng; cache đổi tên `kn_lb2` (đổi danh sách mã thì đổi tên cache, không là bảng thiếu mã mới đến hết phiên). App: `app-shell.js` đọc cùng danh sách.
**Bản 2 cùng ngày (anh Khoa: "tự động mỗi ngày, đừng nhiều quá, ngành tốt nhất lên trước, tập trung mã đang cải thiện, một màn hình"):**
`LB_GOC` = phân loại tay (tên nhóm rút gọn: VẬN TẢI, HÀNG KHÔNG, THÉP, HÓA CHẤT, ĐIỆN…), `lbNhom()` dựng `LB_SECTORS` **mỗi lần vẽ** từ bảng giá: mã trong `LB_GOC`
rớt dưới `LB_NGUONG` (4 tỷ) tự ẩn, mã mới đạt ngưỡng chưa phân loại tay tự vào nhóm theo ICB (`LB_ICB`, không khớp → KHÁC); UPCoM (`LB_UPCOM`) giữ theo danh sách tay.
Cột xếp theo điểm TB ngành giảm dần, có số thứ hạng (nhóm < 4 mã, KHÁC, VN30 xếp cuối không đánh số); mỗi cột `LB_TOP` = 6 mã mạnh nhất, "+n mã" mở cả cột.
`lbTinhDiem` trả thêm `x[mã] = [điểm đổi 5 phiên, KL TB5 ÷ TB20 trước đó, % giá 5 phiên]` → hai dòng tiêu điểm `#lbFocus`: "Sức mạnh cải thiện nhanh nhất"
(điểm ≥ 400, tăng ≥ 30, top 8) và "Tiền vào tăng mạnh nhất" (KL ≥ 1,3 lần, giá 5 phiên tăng, top 8); ▲▼ trong ô = đổi từ 30 điểm. Cache `kn_lb3` ({d, x, s}). Test: scratchpad `lb.js`.
**Bản 3 cùng ngày (anh Khoa: "tập trung tìm ra các mã ấn tượng nhất, gọn, đúng insight"):** bỏ lưới cột theo ngành → 3 khung `#lbGrid`: **Mạnh nhất thị trường**
(10 mã điểm cao nhất), **Đang bứt lên** (điểm ≥ 400, tăng ≥ 30 trong 5 phiên, top 10), **Ngành xếp theo sức mạnh** (mỗi ngành một dòng: hạng, điểm TB, đổi 5 phiên,
số mã ≥ 500 / tổng, 4 mã mạnh nhất; bấm dòng mở cả ngành). Mỗi mã có 4 ô màu = điểm từng khung 20/50/100/200 phiên (`lbPhan`, ×4 rồi tô theo `LB_BANDS`): trái xanh phải nhạt
= mới bứt lên. Dòng `#lbFocus`: số mã ≥ 500 và điểm TB so với 5 phiên trước. `x[mã]` thêm 4 điểm khung; cache `kn_lb4`. Điểm = Σ 4 khung (vị trí giá trong vùng cao–thấp 0–100 + MFI 0–100), tối đa 800.
**Bản 3 bị anh Khoa bác ("nhìn sao sao, không đẹp bằng cái cũ") → quay về lưới cột của bản 2** và thêm cột đầu **TOP MẠNH NHẤT** (`.lbTopC`, 15 mã điểm cao nhất,
cao 2 hàng, viền xanh; lưới 1 + 9 cột). `lbPhan` và 4 điểm khung trong `x` vẫn tính nhưng chưa hiển thị. Đừng đổi sang kiểu bảng danh sách nữa — anh thích ô màu theo cột ngành.
**Bỏ mã bo cung (03/12 tối, anh Khoa: "VC3, CTF… bản chất là mã bo cung — chỉ tập trung mã thị trường đánh cho an toàn"):** `LB_LOAI` (22 mã: 5 mã `BO_CUNG` của B★
+ CTF KOS TAL KSF VTZ MZG HHP MST CDC VVS TDP NAF TIG VFS KLB HNG F88 — anh Khoa duyệt cả 22 mã 03/12: "loại ra thì chuẩn rồi"; BAF, SBT, GEE, HHS, NVB, VAB, BVB, DXS, TVN anh xác nhận KHÔNG phải bo cung, giữ) không bao giờ hiện, kể cả trong cột VN30 (SSB).
**Bỏ luôn việc tự thêm mã lạ theo ICB** (`LB_ICB` đã xoá): mã bo cung vẫn có GTGD lớn, lọc bằng thanh khoản không ra; VN100/HNX30 cũng lọt KOS, VPI, VC3. Mã mới muốn vào bảng phải
thêm tay vào `LB_GOC`; tự động chỉ còn ẩn/hiện theo ngưỡng thanh khoản. **Không thêm vào `BO_CUNG`** — tập đó còn loại deal khỏi sổ B★, đổi là đổi số hero. Còn 148 mã.
**Chữ đè nhau trên Mac của anh Khoa (03/12 23h):** font Inter thật rộng hơn font dự phòng trên máy test → tên ngành đè lên điểm ở đầu cột. Nay đầu cột 2 dòng
(`dau(ten, phu, so)`: tên một dòng có cắt "…", dòng dưới "TB 364 ▲55"). **Test bố cục phải thử thêm font rộng**: `W=1440 RONG=1 node lb.js` (ép DejaVu Sans).
Hai dòng chip tiêu điểm (`#lbFocus`) bỏ → thành 2 ô cùng kiểu ở cột thứ hai: **BỨT LÊN** (hàng 1) và **TIỀN VÀO** (hàng 2), mỗi ô 6 mã (`.lbDb`); lưới 2 + 9 cột.
Ba cột đặc biệt chỉ tính mã đang có trong bảng (trước đó chip lấy cả mã đã loại còn sót trong cache: KLB, CTF, NAF). Số "N mã" ở góc phải tính lại lúc vẽ.
**Dấu ▲▼ so với PHIÊN TRƯỚC (07/12, anh Khoa: "HCM giảm giá mà điểm lại tăng, khó hiểu"):** trước đó ▲▼ so với 5 phiên trước nên mã giảm hôm nay vẫn có ▲ (HCM 07/12: 321 → 303
nhưng 5 phiên trước 270). Nay `x[mã][7]` = điểm đổi so với phiên trước, ▲▼ trong ô khi ≥ 15 điểm, đầu cột ngành khi TB đổi ≥ 3. "Mới rất khỏe" vẫn theo 5 phiên. Cache `kn_lb5`.
Điểm vẫn có thể tăng khi giá đứng yên: cửa sổ 20/50/100/200 phiên trượt, đỉnh cũ rơi ra thì vị trí giá cao lên (HCM 04/12: giá bằng 03/12, điểm +19).
**Bảng tự dài theo màn hình (04/12, anh Khoa: "nhìn cụt cụt, sao không để dài full trang"):** `LB_TOP` không còn cố định 6 — `lbSoDong(grid)` đo DOM sau khi vẽ
(chiều cao còn lại ÷ 2 hàng ngành, 6–16 dòng), đổi thì vẽ lại một lần; vẽ lại khi đổi cỡ cửa sổ. **Cột Top cố định 10 mã** (anh Khoa 04/12: "để top 10 thôi") → cột 1 = Top (hàng 1) + Mới rất khỏe (hàng 2), Tiền vào ở cột 2 hàng 1, ngành tự lấp phần còn lại. Điện thoại giữ 6. Test: `W=1440 HH=820 RONG=1 node lb.js`.

**Hai cột "Bứt lên" / "Tiền vào" KHÔNG phải tín hiệu mua T+ (03/12/2026, kafi-core `research/tplus-lb/KET-QUA.md`):** mua mở cửa phiên sau, bán T+2: Bứt lên −0,18% so với
mặt bằng (t −3,5, âm cả 2018–21 lẫn 2022–), Tiền vào ≈ 0, Top ≥ 550 ≈ 0, chưa trừ phí. Trạng thái Toàn cảnh quan trọng hơn chọn mã: mọi mã T+5 +0,91% khi Tích cực, −0,07% khi không.
Đừng ghi hai cột này là "điểm mua"; chỉ là danh sách theo dõi.
**"Mua sức mạnh" phải đạt mức điểm (anh Khoa, cùng ngày; KET-QUA phần 2):** vượt mức X lần đầu, mua mở cửa hôm sau — dưới 600 không có gì; 600: T+20 +0,71% (t 2,8);
650: T+10 +0,76% (t 3,1), T+20 +1,22%; 700: T+2 +1,32% nhưng chỉ 160 lần / 9 năm. Lợi thế ở T+10–T+20, không phải T+2, và **yếu đi từ 2022** (650: T+10 +0,26%, t 0,8).
→ cột "Bứt lên" đổi thành **"MỚI RẤT KHỎE"** = điểm ≥ 600 hôm nay và < 600 năm phiên trước (thị trường yếu thì cột trống — đúng ý "chưa có sức mạnh để mua").

## Tab Khối ngoại (12/11/2026, anh Khoa: "như FireAnt nhưng nhìn ra insight, đa chiều, sang")

`khoingoai.js` (`?v=`, tab cạnh Toàn cảnh, link `#khoi-ngoai`) + `khoingoai_data.js` (`window.KNG`, nạp lười khi mở tab, sw.js nhóm dữ liệu).
Dữ liệu cuối phiên: workflow **`khoi-ngoai.yml`** (repo web, 15:23 / 17:47 / 20:17 VN T2–T6 + bấm tay) → `scripts/khoi-ngoai.mjs`: 60 phiên VNDirect
`foreigns?q=tradingDate:D&size=4000` (mọi mã + VNINDEX/VN30/HNX/UPCOM + `FU_HNX` phái sinh) + `stock_prices?q=date:D` (adClose); hỏng/thiếu → không ghi.
Mã: GTGD TB20 ≥ 0,5 tỷ và có giao dịch ngoại (~270). **Số VNDirect gồm cả thoả thuận** (MCH −9.594 tỷ 09/10/2026) — chart thị trường cắt cột đột biến ở trần trục + ghi tên.
Trong phiên: VPS `getliststockdata/<mã,...>` (`fBVol`×10 = CP, `fBValue`×1000 = VND — khớp VNDirect) cho ~260 mã + VNDirect chỉ số hôm nay; mỗi phút.
% sở hữu theo ngày = (1 − currentRoom/totalRoom) × trần %; trần % = totalRoom phiên cuối ÷ số CP (vốn hóa ÷ giá). Khớp CafeF (ACB 21,8% vs 21,98%).
Không chia room cho số CP từng ngày (FPT nhảy 2 điểm khi đổi số CP). CafeF GDKhoiNgoai bỏ qua PageSize (chỉ 20 dòng) — không dùng.

## VN-Index không tính nhóm Vin — "ex-Vin" (11/12/2026, anh Khoa: "để đi sale cho dễ")

Thẻ `#tqEx` trong tab Toàn cảnh (`tongquan.js`: `exNap` nạp lười `exvin_data.js`, `exVe`), link chia sẻ `#ex-vin`.
**Bố cục (anh Khoa chốt 11/12: "đừng làm 2 chart so sánh — tách riêng có Vin và ex-Vin, ghi P/E, P/B ở các đỉnh đáy lớn của chu kỳ", "có nút phóng to"):**
hai biểu đồ RIÊNG, mỗi cái một đường — trên VN-Index có Vin (xám, P/E·P/B của VN-Index), dưới không Vin (xanh, P/E·P/B phần còn lại). **Không vẽ chồng hai đường, không vẽ lại chart P/E.**
`exMoc(p, pe)` = zigzag **18%** trên từng chuỗi (20% làm VN-Index mất đáy 04/2025 vì chỉ giảm 18,4%) + đỉnh/đáy tạm khi đã lùi/hồi ≥ 10%; `nhanMoc` đặt ô chữ ngoài đường giá
(giữa / lệch trái / lệch phải, chọn chỗ gần điểm nhất), có ô "Hiện tại". Màn hình hẹp chỉ ghi đáy + "Nay", ưu tiên mốc gần. Nút **Phóng to** (`exDatTo`, `#tqEx.to` phủ toàn màn hình,
Esc / đổi tab thì thu lại, hai biểu đồ chia đôi chiều cao còn lại; màn thấp < 820px ẩn câu tóm tắt + chân thẻ).
Dữ liệu `window.EXVIN` do workflow **`ex-vin.yml`** (repo web, 16:41 / 20:11 VN + bấm tay; ô `thu`=1 chỉ in kiểm, ô `vin` đổi danh sách mã) chạy `scripts/ex-vin.mjs`,
commit `[AUTO] ex-vin <ngày>`; sw.js xếp vào nhóm dữ liệu. Mặc định loại **VIC, VHM, VRE, VPL** (ảnh AmiBroker anh Khoa gửi chỉ loại VIC, VHM).
- Cách tính: tỷ trọng w = vốn hóa mã ÷ vốn hóa VN-Index (VNDirect `ratios` MARKETCAP theo ngày); lợi suất ngày không Vin = (r chỉ số − Σw(t−1)·r mã) ÷ (1 − Σw(t−1)),
  nối từ 15/12/2017 cùng mốc VN-Index. P/E = (vốn hóa − vốn hóa Vin) ÷ (vốn hóa/PE − Σ vốn hóa mã/PE mã); P/B tương tự.
- Vốn hóa VN-Index trên VNDirect chỉ có từ 19/07/2019 → trước đó = tổng vốn hóa mã sàn HOSE × 0,9979 (hệ số khớp ngày đầu có số; 10/12/2026 khớp 0,9960).
  Mã Vin chỉ tính khi có giá ngày đó (VPL có dòng vốn hóa cuối quý trước khi niêm yết). VIC lỗ (31/12/2021–31/10/2022, P/E null) → lợi nhuận VIC tính 0.
- dchart VNDirect trả **406** nếu gửi `Accept: application/json` — chỉ gửi User-Agent.
- Lệch với ảnh AmiBroker (9,17 hiện tại; 20,68 tháng 4/2018): P/E lịch sử VNDirect trước giữa 2022 là số ghi nhận lại, và ta loại 4 mã thay vì 2.
  P/B VN-Index của VNDirect nhảy 1,82 → 1,49 trong một phiên 31/03/2020 (số nguồn, không sửa) → nhãn "Đáy 03/2020" ghi P/B 1,30.
- Số 10/12/2026: VN-Index 1.672 / không Vin 1.289; Vin 32,1% vốn hóa; P/E 10,5 → 8,9 (chỉ 4/2.233 phiên thấp hơn); P/B 1,79 → 1,39; không Vin −24,1% từ đỉnh 04/09/2025.
- **Lời văn (anh Khoa 11/12: "gọn, đơn giản, chuyên nghiệp như analyst, đừng máy móc"):** gọi là "VN-Index loại trừ Vingroup"; tiêu đề ngắn, chú thích một dòng, số kèm "lần";
  không giải thích kiểu "biểu đồ trên là… biểu đồ dưới là…", không đếm "4 trong 2.233 phiên". Câu tóm tắt tự so P/E hôm nay với 2 đáy gần nhất (`cauDay`).
- Test: scratchpad `ex.js` (`W=390`, `TO=1` phóng to, `MOB=1`, `KHM=750`) và `hv.js` (rê chuột khi phóng to, đổi cỡ, đổi tab).

## Né mã kiểu DCL — nghiên cứu 14/12/2026 (CHƯA đổi luật, chờ anh Khoa quyết)

Anh Khoa: "phương pháp mình phải làm sao né được mấy thèn như DCL". DCL: 27 → 60 (10/2025–04/2026) khi công ty gần như không có lãi (P/E 210), ra B★ 01/04/2026 (−12%),
rồi 18 phiên sàn liên tiếp đến 14/12/2026 (44 → 12,1, GTGD còn ~3 tỷ). KOS −93%, TIG, HHP cũng sập. Danh sách cấm tay `BO_CUNG` chỉ biết sau khi có chuyện.
Dữ liệu: workflow `bo-cung.yml` (repo web) → nhánh **`bo-cung-data`** (`gia.json.gz` giá ngày 711 mã từ 2018, `pe.json.gz` P/E + vốn hóa theo ngày VNDirect). Script: `scripts/bo-cung/`
(`GIA-THUYET.md` ghi trước; chép 2 file .gz vào thư mục rồi `node ft.js`, `node pe.js`, `node bs.js`). kafi-core phiên này không vào được (403) nên làm ở repo web.
Kết cục đo: trong 60 phiên tới giá có lúc kém VN-Index ≥ 40% ("sập riêng"). Mẫu 30.261 điểm (mã GTGD ≥ 5 tỷ, mỗi 10 phiên, 2019–2026); chỉ mã còn niêm yết.
- **R1 "tăng nóng không có lợi nhuận đỡ"** = giá +80% trong 250 phiên VÀ (lỗ hoặc P/E > 40): sập 5,7% (2019–21), 9,1% (2023–26) so với 0,7–0,8% phần còn lại; cả 9 ô lưới ngưỡng
  (50/80/100% × P/E 30/40/60) đều 4,8–15,6%. Tăng nóng mà CÓ lợi nhuận (P/E 0–40): 1,3–1,8% — gần mức thường → không được chặn chỉ vì tăng mạnh (FRT 10/2021 +84%, VTP +69%).
- **R2 "giá đi một mình"** = tương quan lợi suất ngày với VN-Index 120 phiên < 0,25: sập 4,8% (2019–21), 2,7% (2023–26) so với ~0,6%. Bắt được 16/20 mã anh Khoa gọi là bo cung
  (KOS, VVS, TDP, NAF, CTF, CDC, MZG… gần 100% thời gian) nhưng dính cả mã phòng thủ thật (VNM, BMP, NTP, BWE, MCH, SBT) → **chỉ nên làm nhãn cảnh báo, không chặn**.
  Không bắt được VC3, KHG, VTZ, VPI → danh sách tay vẫn cần.
- Trên 127 điểm mua B★ lịch sử: R1 loại 5 deal (KDC 01/2021 −6%, GEX 03/2024 −6%, FRT 08/2024 −3%, HVN 10/2024 +19%, DCL 04/2026 −12%), 1/5 thắng; R1 bật ở DCL từ 13/01/2026.
  Bỏ 4 deal không phải DCL gần như không đổi tổng lãi (+4 điểm % cộng dồn) — giá trị là né đuôi, không phải tăng lãi. **Chưa nướng lại sổ, chưa biết số hero chính xác.**
- Quan sát phụ (không đăng ký trước, cần kiểm lại bằng BCTC as-of của engine): 22 deal có P/E > 40 hoặc lỗ chỉ +0,5%/deal, 5/22 thắng (chung +7,5%/deal).
- Lưu ý: P/E VNDirect trước giữa 2022 nhìn trước BCTC 1–2 tháng; số 2023–26 sạch. Hai loại bo cung: "bơm thổi" (DCL — R1 bắt) và "giữ giá" (KOS đứng 39 nhiều năm rồi sập — chỉ R2 bắt).
- **Anh Khoa chốt 14/12: "chỉ gắn cảnh báo"** (không chặn tín hiệu, không đổi sổ B★). Web/app: `knNong(r)` (dashboard_app.js, cạnh `__wmong`) tính từ `SUMMARY.rows`:
  `r12 ≥ 80` và (tổng LNST 4 quý cuối trong `q` ≤ 0 hoặc `pe > 40`); thiếu số thì không gắn. Hiện: dòng "CẢNH BÁO · Tăng nóng, lợi nhuận chưa đỡ" dưới chip trạng thái (`knNongDong` trong `renderTPN`, web + app),
  nhãn đỏ "nóng" ở bộ lọc / chip watchlist (`__wnong`) và hàng watchlist trong app, tên mã tô đỏ ở cột watchlist dọc. Dùng `r12` của engine thay cho 250 phiên trong nghiên cứu (gần như nhau).
  14/12/2026 chỉ có HEV, CAR dính (thanh khoản thấp). Chưa làm: cảnh báo trong thông báo đẩy; nhãn R2 "giá đi một mình" (cần chuỗi giá từng mã → phải tính ở engine). Test: scratchpad `ng.js` (`GIA=HCM,HUT` giả số, `W=390`, `APP=1`).
- Muốn áp dụng: thêm R1 vào `engine.js` (cần P/E hoặc LN 4 quý as-of + giá 250 phiên), chạy lại `nuong_bstar` chế độ `sua`. Đổi lịch sử tín hiệu → anh Khoa quyết.

## Lọc "top 5 cổ phiếu" sau phiên (23/12/2026, anh Khoa: "thị trường nát quá, nghiên cứu top 5 sau khi đóng cửa")

Cách làm lại: chạy workflow `bo-cung.yml` (kéo giá ngày đến hôm nay → nhánh `bo-cung-data`), chép `gia.json.gz` vào `scripts/bo-cung/`, `node scripts/bo-cung/top5.js` → `rows.json`
(giá, GTGD, P/E quy theo giá mới, LN 4 quý, cách đỉnh 12 tháng, so VN-Index từ đỉnh, điểm Leader, giá trị cơ sở hồ sơ, khối ngoại 20 phiên) + độ rộng, dòng tiền xấp xỉ (711 mã, TB20/TB250).
Quy tắc đã dùng (ghi trước khi xếp): GTGD ≥ 30 tỷ, không thuộc danh sách bo cung; P/E < 15, PEG ≤ 1 (P/E ÷ tăng LN 4 quý), LN quý ≥ cùng kỳ; có hồ sơ và tiềm năng ≥ +15% so với giá trị cơ sở;
LN 2027E cơ sở không giảm quá 10% so với 2026E (bỏ mã lãi đang ở đỉnh: POW, BSR, VHM, DCM, PVT, PLX); xếp theo gần đỉnh 12 tháng nhất (điều kiện "≥ 80% đỉnh" của mô hình đã kiểm định), tối đa 2 mã/ngành.
23/12/2026 (VN-Index 1.605,6; 9% mã thanh khoản trên MA50; dòng tiền ~0,55): HDB, VNM, GMD (đạt đủ ≥ 80% đỉnh), TCB, MSN (sát ngưỡng); dự bị MWG, VPB/MBB, FPT. Đây là xấp xỉ mô hình TÍCH CỰC bằng số trong
`dashboard_data.js`, không phải bản `nmTinh` đầy đủ; mô hình từng cho thấy mua lúc thị trường xấu thì tuyệt đối vẫn âm → danh sách để canh, không phải lệnh mua.

## Sổ B★ 2017–2018 theo bảng Prime (29/12/2026, anh Khoa — CHƯA làm được, chờ vào kafi-core)

Anh Khoa hỏi vì sao tab Hệ thống không có 2017–2018. Sổ (`bstar_books.js`) dựng từ 01/2019; tín hiệu engine trước đó có nhưng rất thưa (B★: 2014–16 mỗi năm 1, 2017: 6 — VCG +19%, còn lại 0 đến −10%; 2018: 0)
vì luật 15 tỷ: 2018–2019 chỉ ~26–35 mã đạt (từ 2021: 115–138). Anh chốt: **"không cần để 15 tỷ, kiểm tra hồi đó theo danh sách bảng Prime"** = giai đoạn trước 2019 thay điều kiện GTGD ≥ 15 tỷ bằng
"mã thuộc HOSE Prime Board" (153 mã, hiệu lực 28/12/2026; lưu ở `scripts/prime-board.json`, nguồn VPS `getlistckindex/VNPRIME`). Từ 2019 giữ nguyên 15 tỷ.
Việc cần làm ở kafi-core: sửa lọc thanh khoản trong `engine.js` cho phiên < 01/01/2019, chạy lại tín hiệu, `nuong_bstar` dựng sổ từ 2017, đổi chữ "Hệ thống từ 2019" trên web. Phải ghi rõ với khách: danh sách Prime là của
cuối 2026 (chọn theo tiêu chí hôm nay → thiên lệch nhìn lại), giá lịch sử đã điều chỉnh cổ tức, và nên in GTGD từng deal 2017–2018 để biết deal nào thực tế mua được.

## SuperTrend(10, 2) đánh ngắn hạn — test 29/12/2026: KHÔNG có lợi thế từ 2022, không lên web

Anh Khoa: "test thử supertrend 10-2 xem đánh ngắn hạn thế nào". `scripts/supertrend/` (`GIA-THUYET.md` ghi trước, `st.js` thống kê lệnh, `dm.js` danh mục); dữ liệu: workflow `bo-cung.yml`
ô `tu_nam`=2015, `pe`=false → nhánh `bo-cung-data` `gia.json.gz` (nay có cả giá mở cửa; dchart chỉ trả VNINDEX từ 24/08/2017 nên lịch bắt đầu từ đó). Chép `gia.json.gz` vào thư mục rồi `node st.js`, `node dm.js`.
Luật test: ATR Wilder 10, dải ±2×ATR; đảo sang tăng → mua giá mở cửa phiên sau (bỏ nếu mở trần), đảo sang giảm → bán mở cửa phiên sau nhưng không sớm hơn T+3, nằm sàn cứng thì dời; GTGD TB20 ≥ 15 tỷ; phí 0,4%/lệnh.
- 4.586 lệnh (09/2017–12/2026): TB +0,96%/lệnh, trung vị −2,95%, thắng 37%, lãi TB +13,8% / lỗ TB −6,4%, giữ trung vị 16 phiên (TB 21) — không hẳn "ngắn hạn". Mua bừa cùng tập, giữ 16 phiên: +0,04%.
- **2017–2021: +3,48%/lệnh; 2022–2026: −0,16%/lệnh (thắng 34%)**. Năm dương: 2020, 2021, 2023, 2025; âm: 2018, 2019, 2022, 2024, 2026 (−3,4%/lệnh, thắng 21%). 5% lệnh tốt nhất tạo ra hơn toàn bộ lợi nhuận.
- Danh mục 10 mã × 10%: +5,7%/năm, sụt −50% (VN-Index +7,5%/năm, −45%); chỉ mã Prime: +8,2%/năm, −48%; chỉ mua khi Toàn cảnh Tích cực: +5,3%/năm, sụt −30%, dùng 34% vốn; ST(10,3): +1,5%/năm. Gần hết lãi đến từ 2020–2021.
- Tín hiệu lúc Toàn cảnh Tích cực +2,15%/lệnh, lúc khác +0,10%. Lọc giá > MA50 không giúp (+0,85%). Chỉ mã còn niêm yết → số thật còn kém hơn.

**Ước tính 2017–2018 bằng bản dựng lại luật (29/12/2026, anh Khoa: "gởi hiệu suất trước đã") — CHƯA phải số engine, không đưa lên web.**
Không vào được kafi-core nên dựng lại luật B★ từ chính tín hiệu engine đã công bố (`signals_data.js`: marker X/B/W/T/S) + giá dchart + LNST quý VNDirect. Độ khớp 2019–2026: bắt 127/133 điểm mua B★ (95%),
chính xác 89% (143 điểm, 16 điểm engine không có), 127/127 deal trùng cho kết quả lệch ≤ 1 điểm %, luật bán khớp 138/138. **Script dựng lại KHÔNG commit vào repo này (repo công khai, công thức để ở kho riêng)** —
nằm ở scratchpad phiên 29/12 (mất khi hết phiên); khi vào được kafi-core thì dùng engine thật. Dữ liệu: workflow `bstar-cu.yml` → nhánh `bstar-cu-gia` (`gia-cu.json.gz`, giá 2015–2019; lịch phiên phải lấy hợp ngày với
mã lâu đời vì dchart chỉ có VNINDEX từ 24/08/2017) và `bstar-cu-data` (`bctc.json.gz`, LNST quý + ngày VNDirect nhập; quý trước 2019 ngày nhập đều là 2019-12-01 → as-of phải giả định cuối quý + 30 ngày, trễ thật trung vị 27 ngày).
Kết quả (sổ đơn giản 25% vốn/deal, trừ phí 0,4%, không lãi kép/lãi vay):
- Bảng Prime thay cho 15 tỷ: **2017: 30 deal, 12 thắng, ≈ +76%** (VN-Index +48%); **2018: 23 deal, 6 thắng, ≈ +1,7%** (VN-Index −9,3%). Cùng lúc tối đa 6 mã.
- Nhưng thanh khoản: GTGD TB20 trung vị ~1 tỷ; 23/30 deal 2017 và 21/23 deal 2018 dưới 5 tỷ/phiên; 3 deal lớn nhất 2017 (VOS +99% ở 0,1 tỷ/phiên, SHS +87% ở 1,5 tỷ, AGR +59% ở 1 tỷ) tạo 61/76 điểm %.
- Prime + tối thiểu 5 tỷ: 2017 7 deal −1,3%; 2018 2 deal −2,4%. Luật 15 tỷ (bản dựng lại): 2017 3 deal −2,8%; 2018 0 deal.
- Danh sách Prime là của 12/2026 (nhìn lại); 128/153 mã có giá trong 2015–2019.
- **Sửa lại phần thanh khoản (29/12 chiều):** GTGD tính bằng giá dchart đã điều chỉnh × KL thấp hơn thật 2–5 lần (SHS 1,5 tỷ → thật 8,0 tỷ). Số thật lấy từ VNDirect `stock_prices` (`nmValue`, `close`, `ceilingPrice`
  theo `code` + khoảng `date`, có từ 2017). Với TB20 thật: 14/30 deal 2017 ≥ 5 tỷ → sổ ≈ +21% (5 thắng), gần hết nhờ SHS +87% (TB20 8 tỷ, phiên mua 31 tỷ); bỏ SHS ≈ −0,7%. ≥ 15 tỷ thật: 7 deal ≈ −1,4%.
  VOS +99% (giá 1.110 đ, TB20 0,07 tỷ), AGR +59% (1,3 tỷ), PAN +34% (0,7 tỷ), HDG +14% (0,5 tỷ), EIB +14% (0,5 tỷ) không mua được cỡ lệnh. **22/30 phiên mua đóng cửa đúng giá trần** → mua giá đóng cửa nhiều khi không khớp.
  Con số "Prime + sàn 5 tỷ: −1,3%" ghi ở trên là theo GTGD điều chỉnh, KHÔNG dùng.

**Hero: Risk/Reward có thêm dòng "Lãi TB · Lỗ TB" (29/12/2026, anh Khoa: "lỗ trung bình là bao nhiêu, nó chỉ có R:R").** R:R = lãi TB deal thắng ÷ |lỗ TB deal thua|, tính trên vốn từng deal, đã trừ phí 0,4%
(`bstarStats` trả thêm `aw`, `al`; sổ đến hết năm trước lấy `BSTAR_CURVE.avgw/avgl`, năm nay cộng `BSTAR.liveClosed`). 29/12/2026: 60 thắng +21,6% / 70 thua −3,9% → 5,6; lỗ trung vị −3,2%, nặng nhất −12%.

**Kiểm deal B★ bán đúng giá sàn (29/12/2026, anh Khoa: "check kĩ có deal nào phải cắt khi giá sàn không").** 135 deal từ 2019 (133 trong sổ + DCL, KHG bị cấm), đối chiếu phiên bán với VNDirect `stock_prices`
(`close`, `floorPrice`, `high`, `low`, `nmVolume`): 5 phiên bán đóng cửa đúng giá sàn — VIX 08/09/2025 (+145,4%), PC1 25/08/2025 (+5,9%), NLG 18/08/2023 (+3,3%), CTD 07/05/2026 (−7,0%) và DCL 06/04/2026 (−11,9%, ngoài sổ).
4 deal trong sổ đều là phiên có khớp lệnh lớn, rơi dần về sàn (không nằm sàn cả phiên); nếu không bán được ở giá sàn mà bán mở cửa hôm sau: VIX +138,8%, PC1 +5,5%, NLG +2,5%, CTD −7,7% (tổng lệch ~8,5 điểm % deal ≈ 2 điểm % vốn).
DCL nằm sàn một giá 2 phiên liền (06–07/04/2026), thực tế chỉ thoát được từ 08/04 ở khoảng −23% thay vì −11,9%. Thêm 6 phiên bán có chạm sàn trong phiên nhưng đóng cửa trên sàn (MSN 21/10/2025, ORS 10/03/2026, LDG, DCM, VGC, PNJ 2021).

## Sang năm mới mà sổ B★ chưa chốt năm cũ (01/01/2027: hero tụt 640% → 520%, 131 → 120 deal)

`bstar_books.js` mới chốt đến hết 2025 (`BSTAR_CURVE.end`). Code tính "năm nay" bằng `new Date().getFullYear()` → sang 2027 chỉ tải giá cho deal từ ~giữa 6/2026 (mốc 200 ngày), deal đầu 2026 bị bỏ khỏi đường hiệu suất,
bảng tháng không có dòng 2026, danh sách deal mất 2026. Đã sửa (`dashboard_app.js`, `app-shell.js`, `autorun.js` v=20270101a): `bstarNamSong()` = năm đầu tiên CHƯA chốt trong sổ (năm sau `BSTAR_CURVE.end`), `bstarY0()`;
`bstarLoadPrices`, `bstarRecent`, khung deal chờ giá, `phatHanhBstarLive` đều dùng mốc này; `bstarBookLive(năm)` tính sống cho từng năm chưa chốt (2026 ghi "tạm tính", năm hiện tại "đang chạy"). Kho giá đổi khoá `v3`.
**Đã chốt 2026 vào `bstar_books.js` ngay 01/01/2027 (anh Khoa: "tính luôn 2026 đi, chốt sổ rồi mà")** bằng chính phép tính sống của trang: `scripts/chot-so/chot.js` (Chromium mở trang, dchart lấy từ
`gia.json.gz` của nhánh `bo-cung-data` — chạy `bo-cung.yml` ô `tu_nam` = năm trước, `pe` = false; cần thư viện chart.js + lightweight-charts cài ở `npmc/` cạnh script và `python3 -m http.server 8766` tại thư mục web)
→ `chot-kq.json` → `ghi-so.js <thư mục web>` ghi `BSTAR_BOOKS[năm]`, thêm deal vào `BSTAR_DEALS`, nối điểm tuần + `nav`/`eq0`/`end`/`carry`/`wins`/`losses`/`avgw`/`avgl` vào `BSTAR_CURVE`. Script tự dừng nếu thiếu giá,
đường tính lại không khớp trang, hoặc còn vị thế mở cuối năm (chưa xử lý phần "spill"). Kết quả: hết 2026 **+640,65%** (nav 740,6476), 131 deal, 61 thắng / 70 thua, lãi TB +21,41% / lỗ TB −3,85%, sụt tối đa −9,05%;
riêng 2026 **+26,62%** (VN-Index −11,66%), 16 deal, 7 thắng, tối đa 5 mã cùng lúc; không còn vị thế mở 31/12/2026. Nhớ tăng `bstar_books.js?v=`. Chưa đối chiếu với `nuong_bstar` của kafi-core.
**Việc còn nợ ở kafi-core:** đối chiếu sổ 2026 bằng `nuong_bstar` chế độ `kiem`, và sửa `run.mjs` bước nướng `bstar_live.js` theo cùng mốc (bản run.mjs hiện sẽ chỉ giữ giá từ 01/12/2026 → client bỏ file đó, tự tải dchart từ 15/11/2025, chậm vài giây nhưng đúng).
Mỗi lần sang năm mới: kiểm hero ngay ngày 01–02/01.
