# -*- coding: utf-8 -*-
"""Test khung ps_lib: chạy `python3 test_ps.py` (in OK/LỖI từng mục, thoát mã 1 nếu có lỗi)."""
import sys

import numpy as np
import pandas as pd

import ps_lib as P

LOI = []


def kiem(ten, dk, chi_tiet=''):
    print(('OK   ' if dk else 'LỖI ') + ten + ('' if dk else '  -> ' + str(chi_tiet)))
    if not dk:
        LOI.append(ten)


def nen_gia(ngay, gia):
    """Nến giả: ngay = list ngày, gia = dict ngày -> list 48 tuple (o,h,l,c)."""
    rows = []
    for ip, d in enumerate(ngay):
        for k, (o, h, l, c) in enumerate(gia[d]):
            p = P.GIO_GD[k]
            rows.append(dict(dt=pd.Timestamp(d) + pd.Timedelta(minutes=p), ngay=pd.Timestamp(d), phut=p, o=o, h=h, l=l, c=c, v=100.0,
                             k=k, buoi='S' if p < 720 else 'C', ip=ip, dao_han=False))
    return pd.DataFrame(rows)


def phang(gia=1000.0):
    return [(gia, gia + 0.5, gia - 0.5, gia) for _ in range(48)]


# ---------------- 1. ngày đáo hạn
ng = pd.bdate_range('2026-01-01', '2026-03-31')
ng = ng[~ng.isin(pd.date_range('2026-02-16', '2026-02-20'))]  # nghỉ Tết giả định 16–20/02
dh = P.ngay_dao_han(ng)
kiem('đáo hạn 01/2026 = 15/01', pd.Timestamp('2026-01-15') in dh, dh)
kiem('đáo hạn 02/2026 rơi Tết 19/02 -> 13/02 (ngày GD liền trước)', pd.Timestamp('2026-02-13') in dh, dh)
kiem('đáo hạn 03/2026 = 19/03', pd.Timestamp('2026-03-19') in dh, dh)
kiem('đúng 1 ngày/tháng', len(dh) == 3, dh)

# ---------------- 2. mô phỏng: vào ở mở nến sau, thoát 14:25
d0 = '2026-03-02'
g = phang()
g[5] = (1000, 1001, 999, 1001)          # nến 9:25 tín hiệu
g[6] = (1002, 1003, 1001.5, 1002.5)     # nến 9:30: vào ở 1002
g[46] = (1003, 1004, 1002, 1010)        # nến 14:20: đóng 1010 = giá thoát
g[47] = (1010, 1030, 1009, 1030)        # nến 14:25: KHÔNG được dùng
nen = nen_gia([d0], {d0: g})
L = P.mo_phong(nen, [dict(i=5, chieu=1)])
kiem('vào ở giá mở nến t+1', len(L) == 1 and L.gia_vao[0] == 1002 and L.vao[0] == '09:30', L)
kiem('thoát giá đóng nến 14:20 (ra 14:25), không dùng nến 14:25', L.gia_ra[0] == 1010 and L.ra[0] == '14:25' and L.ly_do[0] == 'het_gio', L)
kiem('điểm thô = 8', abs(L.diem_tho[0] - 8) < 1e-9, L.diem_tho[0])
kiem('chi phí trừ đúng', abs(P.them_phi(L, 0.5).diem[0] - 7.5) < 1e-9)

# tín hiệu ở nến 14:15 -> vào 14:20, ra cuối 14:20; tín hiệu 14:20 / 14:25 -> không vào
L = P.mo_phong(nen, [dict(i=45, chieu=-1)])
kiem('tín hiệu 14:15 -> vào 14:20 mở, ra đóng 14:20', len(L) == 1 and L.vao[0] == '14:20' and L.gia_vao[0] == 1003 and L.gia_ra[0] == 1010
     and abs(L.diem_tho[0] + 7) < 1e-9, L)
L = P.mo_phong(nen, [dict(i=46, chieu=1), dict(i=47, chieu=1)])
kiem('tín hiệu 14:20/14:25 -> không vào lệnh', len(L) == 0, L)

# ---------------- 3. stop / mục tiêu
g = phang()
g[0] = (1000, 1000.5, 999.5, 1000)
g[1] = (1000, 1001, 999, 1000)          # vào mua 1000
g[2] = (1000, 1006, 994, 1000)          # cùng nến chạm stop 995 và mục tiêu 1005 -> stop
nen = nen_gia([d0], {d0: g})
L = P.mo_phong(nen, [dict(i=0, chieu=1, stop=995, muc_tieu=1005)])
kiem('cùng nến chạm cả hai -> stop trước', L.ly_do[0] == 'stop' and L.gia_ra[0] == 995, L)
L = P.mo_phong(nen, [dict(i=0, chieu=-1, stop_d=5, muc_tieu_d=5)])
kiem('bán: stop_d/muc_tieu_d tương đối, cùng nến -> stop 1005', L.ly_do[0] == 'stop' and L.gia_ra[0] == 1005 and L.diem_tho[0] == -5, L)
g[2] = (1000, 1006, 999.5, 1004)
nen = nen_gia([d0], {d0: g})
L = P.mo_phong(nen, [dict(i=0, chieu=1, stop=995, muc_tieu=1005)])
kiem('chạm mục tiêu', L.ly_do[0] == 'muc_tieu' and L.gia_ra[0] == 1005, L)
# nhảy giá qua stop ở mở cửa nến sau -> khớp giá mở (xấu hơn)
g = phang()
g[1] = (1000, 1001, 999, 1000)
g[2] = (990, 991, 988, 989)
nen = nen_gia([d0], {d0: g})
L = P.mo_phong(nen, [dict(i=0, chieu=1, stop=995)])
kiem('mở cửa nhảy qua stop -> khớp ở giá mở 990', L.gia_ra[0] == 990 and L.ly_do[0] == 'stop', L)
# giá vào đã vượt stop
L = P.mo_phong(nen, [dict(i=0, chieu=1, stop=1001)])
kiem('giá vào đã dưới stop -> thoát ngay, 0 điểm thô', L.ly_do[0] == 'stop_ngay' and L.diem_tho[0] == 0, L)
# stop kiểm cả nến vào lệnh (sau giá mở)
g = phang()
g[1] = (1000, 1001, 994, 1000)
nen = nen_gia([d0], {d0: g})
L = P.mo_phong(nen, [dict(i=0, chieu=1, stop=995)])
kiem('stop kiểm trong nến vào lệnh', L.ly_do[0] == 'stop' and L.i_ra[0] == 1, L)

# ---------------- 4. điều kiện thoát, một lệnh, tối đa/ngày, qua nghỉ trưa, thoát riêng
g = [(1000 + k, 1000 + k + 0.5, 1000 + k - 0.5, 1000 + k) for k in range(48)]
nen = nen_gia([d0], {d0: g})
dk = np.zeros(48, bool)
dk[10] = True
L = P.mo_phong(nen, [dict(i=3, chieu=1), dict(i=5, chieu=1), dict(i=12, chieu=-1)], dk_thoat=dk)
kiem('điều kiện ở đóng nến 10 -> thoát mở nến 11', L.gia_ra[0] == g[11][0] and L.ly_do[0] == 'dieu_kien', L)
kiem('không mở lệnh chồng (tín hiệu 5 bị bỏ), lệnh sau vẫn vào', len(L) == 2 and L.i_vao[1] == 13, L)
L = P.mo_phong(nen, [dict(i=3, chieu=1), dict(i=12, chieu=-1)], dk_thoat=dk, toi_da_ngay=1)
kiem('tối đa 1 lệnh/ngày', len(L) == 1, L)
L = P.mo_phong(nen, [dict(i=29, chieu=1, thoat=11 * 60 + 25)])
kiem('tín hiệu 11:25 với thoát 11:25 -> không vào', len(L) == 0, L)
L = P.mo_phong(nen, [dict(i=20, chieu=1, thoat=11 * 60 + 25)])
kiem('thoát riêng 11:25 = đóng nến 11:20', len(L) == 1 and L.gia_ra[0] == g[28][3] and L.ra[0] == '11:25', L)
L = P.mo_phong(nen, [dict(i=29, chieu=1)])
kiem('tín hiệu 11:25 -> vào mở 13:00 (qua nghỉ trưa)', len(L) == 1 and L.vao[0] == '13:00', L)
# hàm điều kiện theo chiều
L = P.mo_phong(nen, [dict(i=3, chieu=-1)], dk_thoat=(np.zeros(48, bool), dk))
kiem('dk_thoat tách mua/bán', L.ly_do[0] == 'dieu_kien' and L.i_ra[0] == 11, L)

# ---------------- 5. không giữ qua phiên / phiên thiếu nến
d1 = '2026-03-03'
g1 = phang(1000)
g2 = phang(1100)
nen = nen_gia([d0, d1], {d0: g1, d1: g2})
nen = nen[~((nen.ngay == pd.Timestamp(d0)) & (nen.phut >= 14 * 60 + 10))].reset_index(drop=True)  # phiên 1 thiếu 14:10..14:25
L = P.mo_phong(nen, [dict(i=30, chieu=1)])
kiem('phiên thiếu nến cuối -> thoát ở nến cuối có, không sang phiên sau', L.gia_ra[0] == 1000 and L.ngay[0] == pd.Timestamp(d0), L)
i_cuoi = int(nen.index[nen.ngay == pd.Timestamp(d0)][-1])
L = P.mo_phong(nen, [dict(i=i_cuoi, chieu=1)])
kiem('tín hiệu nến cuối phiên -> không vào', len(L) == 0, L)

# ---------------- 6. đánh giá + placebo
rng = np.random.default_rng(1)
ngay = pd.bdate_range('2019-01-01', '2024-12-31')
ph = pd.DataFrame(index=ngay)
ph['nam'] = ph.index.year
ph['giai_doan'] = P.giai_doan(ph.index)
x = rng.normal(0.0, 5.0, len(ngay))
lenh = pd.DataFrame({'ngay': ngay, 'gia_vao': 1000.0, 'gia_ra': 1000.0 + np.abs(x), 'diem_tho': np.abs(x), 'chieu': 1})
lenh['giai_doan'] = P.giai_doan(lenh.ngay)
b = P.danh_gia(lenh, ph, phi=0.5, so_placebo=1000)
kiem('lợi thế thật -> placebo p nhỏ', b.loc['toan_bo', 'p_placebo'] < 0.01, b.loc['toan_bo'])
kiem('hoà vốn = điểm thô TB', abs(b.loc['toan_bo', 'hoa_von'] - np.abs(x).mean()) < 1e-9)
kiem('lệnh/năm ≈ 250', abs(b.loc['toan_bo', 'lenh_nam'] - 250) < 1)
lenh2 = lenh.copy()
lenh2['gia_ra'] = 1000 + x
lenh2['diem_tho'] = x
b2 = P.danh_gia(lenh2, ph, phi=0.0, so_placebo=1000)
kiem('chiều ngẫu nhiên -> placebo p không nhỏ', b2.loc['toan_bo', 'p_placebo'] > 0.05, b2.loc['toan_bo', 'p_placebo'])
# sụt tối đa
lenh3 = pd.DataFrame({'ngay': ngay[:4], 'gia_vao': 0, 'gia_ra': [10, -30, 5, 40], 'diem_tho': [10.0, -30.0, 5.0, 40.0], 'chieu': 1})
lenh3['giai_doan'] = P.giai_doan(lenh3.ngay)
b3 = P.danh_gia(lenh3, ph, phi=0.0, so_placebo=0)
kiem('sụt tối đa = -30', abs(b3.loc['toan_bo', 'sut'] + 30) < 1e-9, b3.loc['toan_bo', 'sut'])
kiem('bỏ 5 ngày tốt nhất (chỉ có 4 ngày -> bỏ hết) = 0', abs(b3.loc['toan_bo', 'bo5']) < 1e-9, b3.loc['toan_bo', 'bo5'])
lenh4 = pd.DataFrame({'ngay': ngay[:7], 'gia_vao': 0, 'gia_ra': 0, 'diem_tho': [1.0, 2, 3, 4, 5, 6, -10], 'chieu': 1})
lenh4['giai_doan'] = P.giai_doan(lenh4.ngay)
b4 = P.danh_gia(lenh4, ph, phi=0.0, so_placebo=0)
kiem('bỏ 5 ngày tốt nhất = 11 − 20 = −9', abs(b4.loc['toan_bo', 'bo5'] + 9) < 1e-9, b4.loc['toan_bo', 'bo5'])
kiem('payoff = TB thắng / |TB thua| = 18,33/30', abs(b3.loc['toan_bo', 'payoff'] - (55 / 3) / 30) < 1e-9)
ad = P.holm([0.01, 0.04, 0.03, 0.2])
kiem('Holm', np.allclose(ad, [0.04, 0.09, 0.09, 0.2]), ad)

# ---------------- 7. dữ liệu thật
nen, ph = P.nap('VN30F1M')
kiem('chỉ khung 9:00–11:25 và 13:00–14:25', set(nen.phut) == set(P.GIO_GD))
kiem('≥ 99% phiên đủ 48 nến', (ph.so_nen == 48).mean() > 0.99, ph.so_nen.value_counts())
kiem('mỗi tháng đúng 1 ngày đáo hạn', ph[ph.dao_han].groupby(ph[ph.dao_han].index.to_period('M')).size().max() == 1)
dhx = ph[ph.dao_han].index
tn3 = pd.DatetimeIndex([pd.Timestamp(d.year, d.month, 1) + pd.Timedelta(days=(3 - pd.Timestamp(d.year, d.month, 1).day_of_week) % 7 + 14) for d in dhx])
lech = (tn3 - dhx).days
kiem('đáo hạn = thứ Năm tuần 3, hoặc ≤ 7 ngày trước đó khi nghỉ lễ', ((lech >= 0) & (lech <= 7)).all(), list(zip(dhx[lech > 0].strftime('%d/%m/%Y'), lech[lech > 0])))
kiem('07/2020: đáo hạn thật 16/07 nằm trong lỗ dữ liệu -> 15/07 KHÔNG bị gắn nhầm, 21/07 là phiên sau đáo hạn',
     (not ph.dao_han.get(pd.Timestamp('2020-07-15'))) and bool(ph.sau_dao_han.get(pd.Timestamp('2020-07-21'))))
kiem('mọi phiên sau đáo hạn đều có đúng 1 ngày đáo hạn liền trước', ph.sau_dao_han.sum() >= ph.dao_han.sum())
print('     đáo hạn lùi do nghỉ lễ:', ', '.join(d.strftime('%d/%m/%Y') for d in dhx[lech > 0]))
tin = nen.index[nen.phut == 9 * 60 + 10]
L = P.mo_phong(nen, pd.DataFrame({'i': tin, 'chieu': 1}))
kiem('mua 9:15 giữ hết ngày: mọi lệnh ra ≤ 14:25 và cùng ngày',
     (L.ra.str[:5] <= '14:25').all() and (nen.ngay.values[L.i_ra.values] == L.ngay.values).all(), L.ra.value_counts().head())
ref = nen.c.values[L.i_ra.values] - nen.o.values[L.i_vao.values]
kiem('điểm thô = đóng 14:20 − mở 9:15', np.allclose(ref, L.diem_tho.values))
kiem('nến 14:20 là nến thoát', (nen.phut.values[L.i_ra.values] == 14 * 60 + 20).mean() > 0.99)

print('\n%d lỗi' % len(LOI) if LOI else '\nTẤT CẢ OK')
sys.exit(1 if LOI else 0)
