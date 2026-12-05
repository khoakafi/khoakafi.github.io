# -*- coding: utf-8 -*-
"""Họ 2 — Đà trong ngày (Gao–Han–Li–Zhou 2018: nửa giờ đầu dự báo nửa giờ cuối). Đúng mục 2 của DAC-TA.md.

Gốc (G0): lợi suất = đóng nến 9:25 (tức 9:30) / đóng cửa hôm trước (giá ATC, `dong_truoc`) − 1.
          Tín hiệu ở giá đóng nến 13:55 → vào giá MỞ nến 14:00 theo dấu lợi suất đó, thoát giá đóng nến 14:20 (= 14:25).
          Bỏ phiên ngay sau đáo hạn (đóng cửa hôm trước là hợp đồng cũ), phiên mà phiên liền trước nằm trong lỗ dữ liệu,
          và 22/05/2020 (ATC 21/05/2020 hỏng).
Biến thể (V1): lợi suất 9:00→11:30 = đóng nến 11:25 / mở nến 9:00 − 1 → tín hiệu ở đóng nến 11:25, vào giá mở nến 13:00, thoát 14:25.
Lợi suất = 0 → không vào lệnh. Thiếu nến cần dùng → bỏ phiên.
Chỉ đọc dữ liệu; dùng ps_lib, không sửa thư viện. Chạy: python3 m_da.py > m_da.txt
"""
import numpy as np
import pandas as pd

import ps_lib as P

V = P.so_vn
PHI = (0.3, 0.5, 0.6, 0.8)

nen, ph = P.nap('VN30F1M', '5m')
nen = nen.reset_index(drop=True)
nen['idx'] = np.arange(len(nen))
by = nen.set_index(['ngay', 'phut'])


def cot(phut, k):
    s = nen[nen.phut == phut].set_index('ngay')
    return s[k].reindex(ph.index), s['idx'].reindex(ph.index)


c925, _ = cot(9 * 60 + 25, 'c')
o900, _ = cot(9 * 60, 'o')
c1125, i1125 = cot(11 * 60 + 25, 'c')
_, i1355 = cot(13 * 60 + 55, 'c')
o1400, i1400 = cot(14 * 60, 'o')
o1300, i1300 = cot(13 * 60, 'o')
c1420, i1420 = cot(14 * 60 + 20, 'c')

# phiên liền trước bị lỗ dữ liệu (ngày giao dịch thật nằm giữa) → đóng cửa hôm trước không phải của hôm trước
thieu = pd.DatetimeIndex(P.NGAY_THIEU_DU_LIEU)
truoc = pd.Series(ph.index, index=ph.index).shift(1)
lo = pd.Series([bool(((thieu > a) & (thieu < b)).any()) if pd.notna(a) else True for a, b in zip(truoc, ph.index)], index=ph.index)
bo_g0 = ph.sau_dao_han | lo | ph.dong_truoc.isna() | (ph.index == pd.Timestamp('2020-05-22'))

r_g0 = c925 / ph.dong_truoc - 1
r_g0[bo_g0] = np.nan
r_v1 = c1125 / o900 - 1
# lợi suất mục tiêu (để đo tương quan, không dùng trong lệnh)
y_g0 = c1420 / o1400 - 1
y_v1 = c1420 / o1300 - 1


def tin_hieu(r, i_sig, i_vao):
    ok = r.notna() & (r != 0) & i_sig.notna() & i_vao.notna() & (i_vao == i_sig + 1)
    return pd.DataFrame({'i': i_sig[ok].astype(int).values, 'chieu': np.sign(r[ok]).astype(int).values}), ok


CL = {
    'G0 đóng hôm trước→9:30 dự báo 14:00→14:25': (r_g0, i1355, i1400, y_g0),
    'V1 9:00→11:30 dự báo 13:00→14:25': (r_v1, i1125, i1300, y_v1),
}

print('# Họ 2 — Đà trong ngày (Gao–Han–Li–Zhou): kết quả\n')
print('Dữ liệu VN30F1M nến 5 phút, %d phiên (%s → %s). Học 08/2018–12/2022, kiểm 01/2023–11/2026. Phí chính 0,5 điểm khứ hồi.\n' % (
    len(ph), ph.index[0].date(), ph.index[-1].date()))
print('Phiên bị loại ở G0: %d (sau đáo hạn %d, liền sau lỗ dữ liệu %d, 22/05/2020 ATC hỏng).\n' % (
    bo_g0.sum(), ph.sau_dao_han.sum(), lo.sum()))

ket = {}
for ten, (r, isig, ivao, y) in CL.items():
    th, ok = tin_hieu(r, isig, ivao)
    lenh = P.mo_phong(nen, th)
    ket[ten] = lenh
    print('## %s\n' % ten)
    print('- Tín hiệu: %d phiên; lệnh: %d (mua %d, bán %d); lý do thoát: %s.' % (
        ok.sum(), len(lenh), (lenh.chieu > 0).sum(), (lenh.chieu < 0).sum(), lenh.ly_do.value_counts().to_dict()))
    for gd in ('hoc', 'kiem'):
        m = (ph.giai_doan == gd) & r.notna() & y.notna()
        cc = np.corrcoef(r[m], y[m])[0, 1]
        print('- Tương quan lợi suất tín hiệu ↔ lợi suất mục tiêu, %s: %s (n = %d).' % (gd, V(cc, 3), m.sum()))
    for phi in PHI:
        b = P.danh_gia(lenh, ph, phi=phi)
        ket[(ten, phi)] = b
        print('\n### Phí %s điểm\n' % V(phi, 1))
        print(P.in_bang(b, cot=('lenh', 'lenh_nam', 'diem_lenh', 'thang', 'payoff', 'tong', 'sut', 'sharpe', 't', 'hoa_von', 'bo5', 'p_placebo')))
    # ngày đáo hạn riêng
    dh = lenh[lenh.ngay.isin(ph.index[ph.dao_han])]
    kh = lenh[~lenh.ngay.isin(ph.index[ph.dao_han])]
    print('- Ngày đáo hạn: %d lệnh, điểm thô TB %s; ngày thường: %d lệnh, điểm thô TB %s.' % (
        len(dh), V(dh.diem_tho.mean(), 3), len(kh), V(kh.diem_tho.mean(), 3)))
    # theo chiều
    for ch, tn in ((1, 'mua'), (-1, 'bán')):
        x = lenh[lenh.chieu == ch]
        print('- Lệnh %s: %d, điểm thô TB %s (học %s, kiểm %s).' % (tn, len(x), V(x.diem_tho.mean(), 3),
              V(x[x.giai_doan == 'hoc'].diem_tho.mean(), 3), V(x[x.giai_doan == 'kiem'].diem_tho.mean(), 3)))
    print()

# Holm trên các phép thử chính của họ (p placebo giai đoạn kiểm, phí 0,5)
ten_ds = list(CL)
pk = [ket[(t, 0.5)].loc['kiem', 'p_placebo'] for t in ten_ds]
ph_holm = P.holm(pk)
print('## Quy tắc kết luận (phí 0,5)\n')
print('Holm tính trên 2 phép thử chính của họ này (p placebo giai đoạn kiểm); Holm toàn bộ các họ phải gộp p thô ở đây.\n')
for t, p0, ph_ in zip(ten_ds, pk, ph_holm):
    dk = P.ket_luan(ket[(t, 0.5)], ph_)
    d6 = P.ket_luan(ket[(t, 0.6)], ph_)
    dk = {a: (bool(b) if not isinstance(b, str) else b) for a, b in dk.items()}
    print('- %s: p thô %s, Holm %s → %s; ở phí 0,6: đánh được = %s.' % (t, V(p0, 3), V(ph_, 3), dk, bool(d6['danh_duoc'])))
