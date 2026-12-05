# -*- coding: utf-8 -*-
"""In phần số liệu cho KHUNG.md: kiểm dữ liệu, họ 7 (mô tả khung giờ), ví dụ đánh giá. Chạy: python3 chay_khung.py > /tmp/x.md"""
import numpy as np
import pandas as pd

import ps_lib as P

V = P.so_vn


def bang_md(df, cot, nd):
    s = '| Khung | ' + ' | '.join(cot.values()) + ' |\n|' + '---|' * (len(cot) + 1) + '\n'
    for i, r in df.iterrows():
        s += '| %s | ' % i + ' | '.join(V(r[c], nd.get(c, 1)) for c in cot) + ' |\n'
    return s


r, nen, ph = P.kiem_du_lieu('VN30F1M')
ri, neni, phi_ = P.kiem_du_lieu('VN30')
print('## 1. Kiểm dữ liệu\n')
for ten, x, p in (('VN30F1M', r, ph), ('VN30 (chỉ số)', ri, phi_)):
    print('### %s\n' % ten)
    print('- Nến 5 phút thô: %s; phiên: %s (%s → %s); trùng thời gian: %d.' % (V(x['nen_tho'], 0), V(x['so_phien'], 0), *x['tu_den'], x['trung_thoi_gian']))
    print('- Khung ngoài giờ giao dịch (loại): %s; nến ATC 14:45 giữ riêng làm giá đóng ngày.' % x['khung_ngoai_gio'])
    print('- Phiên theo năm: %s.' % ', '.join('%s: %d' % kv for kv in x['phien_theo_nam'].items()))
    print('- Số nến giao dịch/phiên (48 = đủ): %s.' % ', '.join('%s nến: %d phiên' % kv for kv in x['phan_bo_so_nen'].items()))
    print('- Phiên thiếu nến (ngày, số nến thiếu): %s.' % ('; '.join('%s: %d' % t for t in x['phien_thieu'][:40]) + (' …' if len(x['phien_thieu']) > 40 else '')))
    print('- Phiên không có nến ATC: %d.' % len(x['phien_khong_atc']))
    print('- Cao/thấp sai (H < max(O,C) hoặc L > min(O,C)): %d; giá ≤ 0: %d; KL = 0: %d %s; giá lệch bước %s: %d.' % (
        x['hl_sai'], x['gia_khong_duong'], x['kl_bang_0'], x['kl_bang_0_theo_nam'] or '', '0,1' if ten == 'VN30F1M' else '(chỉ số, không áp)', x['gia_le_buoc']))
    print('- Nến biến động > 2%% (đóng/đóng trước, trong phiên): %s.' % '; '.join('%s %s%%' % (a[:16], V(b, 2)) for a, b in x['nen_bien_dong_gt_2pct']))
    print('- Nến biên độ > 3%%: %s.' % '; '.join('%s %s%%' % (a[:16], V(b, 2)) for a, b in x['nen_bien_do_gt_3pct']))
    print('- Khoảng trống qua đêm > 5%% (ngày, %%, sau đáo hạn?): %s.' % '; '.join('%s %s%% %s' % (a, V(b, 2), 'đổi HĐ' if c else '') for a, b, c in x['gap_qua_dem_gt_5pct']))
    k = x['khop_1m_5m']
    print('- **Khớp nến 1 phút gộp lại với nến 5 phút gốc** (%s nến chung, trước 14:30): %% nến lệch / lệch lớn nhất: %s.' % (
        V(k['nen_chung'], 0), '; '.join('%s %s%% / %s' % (kk, V(a, 3), V(b, 1)) for kk, (a, b) in k['lech_%_va_max'].items())))
    if x['khop_lech_c_gt_0.5']:
        print('  Lệch giá đóng > 0,5 điểm: %s.' % '; '.join('%s 5m %s / 1m %s' % (a[:16], V(b, 2), V(c, 2)) for a, b, c in x['khop_lech_c_gt_0.5']))
    c5 = x['chi_co_5m']
    print('- Chỉ có nến 5 phút (không có 1 phút): %s nến, %s phiên, %s → %s; theo tháng: %s.' % (
        V(c5['nen'], 0), c5['phien'], c5['tu'][:10], c5['den'][:10], c5['theo_thang']))
    if ten == 'VN30F1M':
        print('- Nến có râu > 1,5%% giá (cột `rau_la`, giữ nguyên trong mô phỏng): %d — %s.' % (
            nen.rau_la.sum(), ', '.join(nen.dt[nen.rau_la].dt.strftime('%d/%m/%Y %H:%M'))))
    print()

# đáo hạn đối chiếu basis
j = P.kiem_dao_han(ph, phi_)
f = nen.set_index('dt').c
i = neni.set_index('dt').c
b = (f - i).dropna()
b = b[b.index.strftime('%H:%M') == '14:20']
b.index = b.index.normalize()
x = pd.DataFrame({'b': b})
x['dh'] = x.index.isin(ph.index[ph.dao_han])
x['sau'] = x.index.isin(ph.index[ph.sau_dao_han])
x['nhay'] = x.b.diff().abs()
print('### Ngày đáo hạn\n')
print('- Luật: thứ Năm tuần 3; nghỉ lễ → ngày giao dịch liền trước. %d ngày đáo hạn trong dữ liệu; lùi do nghỉ lễ: 17/04/2024, 13/02/2026.' % ph.dao_han.sum())
print('- Ngày giao dịch thật mà nguồn thiếu (cả F1M lẫn VN30): %s → 07/2020 đáo hạn thật 16/07 nằm trong lỗ, 15/07 không bị gắn nhầm.' % ', '.join(P.NGAY_THIEU_DU_LIEU))
print('- Đối chiếu bằng basis (F1M − VN30) lúc 14:20: |basis| trung vị ngày đáo hạn %s điểm vs ngày thường %s (hội tụ về 0 đúng ngày đáo hạn);'
      ' |thay đổi basis| phiên sau đáo hạn trung vị %s vs ngày thường %s (đổi hợp đồng).' % (
          V(x[x.dh].b.abs().median(), 2), V(x[~x.dh].b.abs().median(), 2), V(x[x.sau].nhay.median(), 2), V(x[~x.sau].nhay.median(), 2)))
print('- Giá ATC 14:45 ngày 21/05/2020 = 864,0 trong khi VN30 đóng 805,42 (nến 14:25 còn 807,1) → bản ghi ATC hỏng; không ảnh hưởng vì mọi lệnh đóng trước 14:30, nhưng **đừng dùng `dong_ngay` quanh 21–22/05/2020 cho lợi suất qua đêm**.')
print('- VN30 thiếu phiên mà F1M có: 2020-08-20..25, 2020-09-14/15/18, 2021-01-21..02-04 (11 phiên), 2021-07-14, 2021-07-23, 2025-04-03, 2025-05-08 → họ 5 (basis) mất các phiên này.')
print()

# ---------------- họ 7
print('## 5. Họ 7 — mô tả khung 5 phút (không phải chiến lược)\n')
d = P.mo_ta_phien(nen, ph)
d = d[d.ngay <= P.KIEM[1]]
tat = P.bang_khung(d)
hoc = P.bang_khung(d, d.giai_doan == 'hoc')
kiem = P.bang_khung(d, d.giai_doan == 'kiem')
dh = P.bang_khung(d, d.dao_han)
th = P.bang_khung(d, ~d.dao_han)
T = pd.DataFrame({'n': tat.n, 'tb': tat.tb_bps, 'dlc': tat.dlc_bps, 'tang': tat['tang_%'], 't': tat.t,
                  'tb_h': hoc.tb_bps, 'tb_k': kiem.tb_bps, 'dlc_h': hoc.dlc_bps, 'dlc_k': kiem.dlc_bps,
                  'tb_dh': dh.tb_bps, 'dlc_dh': dh.dlc_bps, 'dlc_th': th.dlc_bps})
print('Lợi suất nến = đóng / đóng nến liền trước cùng phiên (khung 9:00 = đóng/mở 9:00; khung 13:00 = đóng 13:00 / đóng 11:25, gồm nghỉ trưa). '
      'Đơn vị bps (0,01%%; 1 bps ≈ 0,18 điểm ở 1.800). 08/2018–11/2026, %s phiên.\n' % V(d.ngay.nunique(), 0))
print(bang_md(T, {'n': 'n', 'tb': 'TB', 'dlc': 'Độ lệch chuẩn', 'tang': 'Tăng %', 't': 't', 'tb_h': 'TB học', 'tb_k': 'TB kiểm', 'dlc_h': 'ĐLC học',
                  'dlc_k': 'ĐLC kiểm', 'tb_dh': 'TB đáo hạn', 'dlc_dh': 'ĐLC đáo hạn', 'dlc_th': 'ĐLC ngày thường'},
             {'n': 0, 'tb': 2, 'dlc': 1, 'tang': 1, 't': 2, 'tb_h': 2, 'tb_k': 2, 'dlc_h': 1, 'dlc_k': 1, 'tb_dh': 2, 'dlc_dh': 1, 'dlc_th': 1}))
# tóm tắt
sig = T[np.abs(T.t) > 2]
print('\nKhung |t| > 2 (toàn kỳ, chưa chỉnh nhiều phép thử — 48 khung): %s.' % ', '.join('%s (%s bps, t %s; học %s / kiểm %s)' % (
    k, V(r.tb, 2), V(r.t, 2), V(r.tb_h, 2), V(r.tb_k, 2)) for k, r in sig.iterrows()))
cung = sig[np.sign(sig.tb_h) == np.sign(sig.tb_k)]
print('Trong đó cùng dấu học/kiểm: %s.' % (', '.join(cung.index) or 'không có'))
print('Ngưỡng Bonferroni 48 khung: |t| > 3,29 → %s.\n' % (', '.join(T.index[np.abs(T.t) > 3.29]) or 'không khung nào'))

# phiên: qua đêm, sáng, trưa, chiều
pp = ph[ph.index <= P.KIEM[1]].copy()
c1125 = nen[nen.phut == 11 * 60 + 25].set_index('ngay').c
o1300 = nen[nen.phut == 13 * 60].set_index('ngay').o
c1420 = nen[nen.phut == 14 * 60 + 20].set_index('ngay').c
o900 = nen[nen.phut == 9 * 60].set_index('ngay').o
seg = pd.DataFrame({
    'Qua đêm (mở 9:00 / ATC hôm trước, bỏ phiên sau đáo hạn)': (pp.mo / pp.dong_truoc - 1).where(~pp.sau_dao_han),
    'Sáng 9:00 → 11:25': c1125 / o900 - 1,
    'Nghỉ trưa (mở 13:00 / đóng 11:25)': o1300 / c1125 - 1,
    'Chiều 13:00 → 14:25': c1420 / o1300 - 1,
    'Trong phiên 9:00 → 14:25': c1420 / o900 - 1,
}).reindex(pp.index) * 1e4
seg['gd'] = pp.giai_doan
seg['dh'] = pp.dao_han
print('### Theo đoạn phiên (bps/phiên)\n')
print('| Đoạn | TB | ĐLC | Tăng % | t | TB học | TB kiểm | TB đáo hạn | ĐLC đáo hạn | ĐLC thường |\n|---|---|---|---|---|---|---|---|---|---|')
for c in seg.columns[:-2]:
    s = seg[c].dropna()
    sh = seg.loc[seg.gd == 'hoc', c].dropna()
    sk = seg.loc[seg.gd == 'kiem', c].dropna()
    sd = seg.loc[seg.dh, c].dropna()
    st = seg.loc[~seg.dh, c].dropna()
    print('| %s | %s | %s | %s | %s | %s | %s | %s | %s | %s |' % (c, V(s.mean(), 2), V(s.std(), 1), V((s > 0).mean() * 100, 1), V(s.mean() / s.std() * np.sqrt(len(s)), 2),
                                                             V(sh.mean(), 2), V(sk.mean(), 2), V(sd.mean(), 2), V(sd.std(), 1), V(st.std(), 1)))
gp = (o1300 - c1125).reindex(pp.index)
print('\nNghỉ trưa tính bằng điểm: |mở 13:00 − đóng 11:25| trung vị %s điểm, TB %s, 90%% ≤ %s điểm.' % (
    V(gp.abs().median(), 2), V(gp.abs().mean(), 2), V(gp.abs().quantile(0.9), 2)))
# biên độ ngày đáo hạn
rng_ng = (nen.groupby('ngay').h.max() - nen.groupby('ngay').l.min()) / nen.groupby('ngay').c.last() * 100
rng_ng = rng_ng.reindex(pp.index)
print('Biên độ cao–thấp trong phiên (9:00–14:25): ngày đáo hạn TB %s%% (n = %d) vs ngày thường %s%%.' % (
    V(rng_ng[pp.dao_han].mean(), 2), pp.dao_han.sum(), V(rng_ng[~pp.dao_han].mean(), 2)))
dd = d[d.dao_han & (d.phut >= 14 * 60)].groupby('phut').r.std()
dt_ = d[~d.dao_han & (d.phut >= 14 * 60)].groupby('phut').r.std()
print('ĐLC nến 14:00–14:25 ngày đáo hạn / ngày thường: %s.' % ', '.join('%s %s/%s' % (P.hm(k), V(dd[k], 1), V(dt_[k], 1)) for k in dd.index))
kl = nen.groupby('ngay').v.sum().reindex(pp.index)
print('KL 9:00–14:25 ngày đáo hạn TB %s HĐ vs ngày thường %s HĐ.\n' % (V(kl[pp.dao_han].mean(), 0), V(kl[~pp.dao_han].mean(), 0)))

# ví dụ đánh giá: chiến lược ngây thơ "mua 9:00 mở → 14:25"
print('## 3b. Ví dụ chạy khung (đối chứng, không phải chiến lược đề xuất)\n')
tin = nen.index[nen.phut == 9 * 60 + 0]
tin = tin[nen.ngay.values[tin] <= np.datetime64(P.KIEM[1])]
# tín hiệu ở đóng 9:00 -> vào mở 9:05
L = P.mo_phong(nen, pd.DataFrame({'i': tin, 'chieu': 1}))
pk = ph[ph.index <= P.KIEM[1]]
for phi in (0.3, 0.5, 0.8):
    print('**Luôn MUA 9:05 → 14:25, phí %s điểm**\n' % V(phi, 1))
    print(P.in_bang(P.danh_gia(L, pk, phi=phi)))
L2 = P.mo_phong(nen, pd.DataFrame({'i': tin, 'chieu': 1, 'stop_d': 10.0}))
print('**Luôn MUA 9:05, stop 10 điểm, phí 0,5** (lý do thoát: %s)\n' % L2.ly_do.value_counts().to_dict())
print(P.in_bang(P.danh_gia(L2, pk, phi=0.5).loc[['toan_bo', 'hoc', 'kiem']]))
print('Kết luận theo quy tắc DAC-TA (giả sử Holm p = placebo p kiểm, 1 phép thử): %s\n' % P.ket_luan(P.danh_gia(L, pk, phi=0.5), holm_p=None))
