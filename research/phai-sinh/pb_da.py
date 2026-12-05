# -*- coding: utf-8 -*-
"""PHẢN BIỆN ĐỘC LẬP Họ 2 — Đà trong ngày (m_da.py). Không import ps_lib: tự nạp dữ liệu, tự dựng tín hiệu, tự khớp lệnh,
tự tính placebo / Holm / theo năm / bỏ 5 ngày. Chỉ đọc dữ liệu. Chạy: python3 pb_da.py > pb_da.txt
"""
import gzip
import json
import os

import numpy as np
import pandas as pd

GOC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'data', 'phai-sinh')
HOC = (pd.Timestamp('2018-08-01'), pd.Timestamp('2022-12-31'))
KIEM = (pd.Timestamp('2023-01-01'), pd.Timestamp('2026-11-30'))
THIEU = pd.DatetimeIndex(['2020-07-16', '2020-07-17', '2020-07-20', '2026-11-24'])  # ngày GD thật không có nến (README/khung)


def nap(ma, kh):
    with gzip.open(os.path.join(GOC, '%s_%s.json.gz' % (ma, kh))) as f:
        d = json.load(f)
    df = pd.DataFrame({k: np.asarray(d[k], float) for k in 'ohlcv'})
    dt = pd.to_datetime(np.asarray(d['t'], 'int64'), unit='s') + pd.Timedelta(hours=7)
    df['ngay'] = dt.normalize()
    df['m'] = dt.hour * 60 + dt.minute
    return df


def bang(df, m, k):
    return df[df.m == m].drop_duplicates('ngay').set_index('ngay')[k]


f5 = nap('VN30F1M', '5m')
NG = pd.DatetimeIndex(sorted(f5[(f5.m >= 540) & (f5.m < 870)].ngay.unique()))
T = pd.DataFrame(index=NG)
for m, k, ten in [(540, 'o', 'o900'), (565, 'c', 'c925'), (685, 'c', 'c1125'), (780, 'o', 'o1300'), (835, 'c', 'c1355'),
                  (840, 'o', 'o1400'), (860, 'c', 'c1420'), (865, 'c', 'c1425'), (885, 'c', 'atc')]:
    T[ten] = bang(f5, m, k).reindex(NG)
T['so_nen'] = f5[f5.m.isin(list(range(540, 690, 5)) + list(range(780, 870, 5)))].groupby('ngay').size().reindex(NG)

# đáo hạn: thứ Năm tuần 3, nghỉ thì lùi về ngày GD liền trước (lịch = ngày có dữ liệu ∪ THIEU)
lich = NG.union(THIEU)
dh = []
for y in range(2018, 2027):
    for mo in range(1, 13):
        d1 = pd.Timestamp(y, mo, 1)
        th5 = d1 + pd.Timedelta(days=(3 - d1.weekday()) % 7 + 14)
        c = lich[lich <= th5]
        if len(c) and th5 >= lich[0] and th5 <= lich[-1]:
            dh.append(c[-1])
DH = pd.DatetimeIndex(sorted(set(dh)))
T['dh'] = T.index.isin(DH)
# phiên trước trong lịch thật (kể cả ngày thiếu dữ liệu)
truoc_that = pd.Series(lich[:-1], index=lich[1:]).reindex(NG)
truoc_dl = pd.Series(NG[:-1], index=NG[1:]).reindex(NG)
T['sau_dh'] = truoc_that.isin(DH).values  # phiên trước là ngày đáo hạn → hôm nay hợp đồng mới
T['lo'] = (truoc_that != truoc_dl).values
T['dong_truoc'] = T.atc.fillna(T.c1425).shift(1)  # ATC hôm trước, thiếu thì đóng nến 14:25
T['dong_truoc_1425'] = T.c1420.shift(1)
T['gd'] = np.where((T.index >= HOC[0]) & (T.index <= HOC[1]), 'hoc', np.where((T.index >= KIEM[0]) & (T.index <= KIEM[1]), 'kiem', ''))


def lenh(r, vao, ra):
    ok = r.notna() & (r != 0) & vao.notna() & ra.notna()
    L = pd.DataFrame({'ch': np.sign(r[ok]), 'vao': vao[ok], 'ra': ra[ok]})
    L['tho'] = L.ch * (L.ra - L.vao)
    return L


def tk(L, ngay, phi, rng=None, npl=1000):
    if len(L) == 0:
        return {}
    x = L.tho.values - phi
    ngd = pd.Series(x, index=L.index).reindex(ngay, fill_value=0.0)
    cum = ngd.cumsum().values
    sd = ngd.std(ddof=1)
    o = dict(n=len(x), dl=x.mean(), tong=x.sum(), sut=(cum - np.maximum.accumulate(np.r_[0, cum])[1:]).min(),
             sharpe=ngd.mean() / sd * np.sqrt(250), tho=L.tho.mean(), bo5=x.sum() - np.sort(x)[::-1][:5].sum(),
             thang=(x > 0).mean() * 100)
    if rng is not None:
        mv = (L.ra - L.vao).values
        s = rng.choice([-1.0, 1.0], size=(npl, len(mv)))
        pl = (s * mv).sum(1)
        o['p'] = (1 + (pl >= L.tho.sum() - 1e-9).sum()) / (npl + 1)
    return o


def fm(o):
    s = 'n %d · điểm/lệnh %+.3f · tổng %+.1f · thô %+.3f · thắng %.1f%% · sụt %.1f · Sharpe %.2f · bỏ5 %+.1f' % (
        o['n'], o['dl'], o['tong'], o['tho'], o['thang'], o['sut'], o['sharpe'], o['bo5'])
    if 'p' in o:
        s += ' · p %.3f' % o['p']
    return s


def bao(ten, L, phis=(0.3, 0.5, 0.8)):
    print('\n## %s\n' % ten)
    print('Lệnh %d (mua %d, bán %d)' % (len(L), (L.ch > 0).sum(), (L.ch < 0).sum()))
    for phi in phis:
        rng = np.random.default_rng(7)
        print('\n### phí %.1f' % phi)
        for g in ('toan', 'hoc', 'kiem'):
            Lg = L if g == 'toan' else L[T.gd.reindex(L.index).values == g]
            ng = NG if g == 'toan' else NG[T.gd.values == g]
            print('- %s: %s' % (g, fm(tk(Lg, ng, phi, rng))))
        if phi == 0.5:
            yy = []
            for y in range(2018, 2027):
                Ly = L[L.index.year == y]
                yy.append('%d %+.1f' % (y, (Ly.tho - phi).sum()))
            print('- theo năm: ' + '; '.join(yy))
    d = L[T.dh.reindex(L.index).values]
    print('- ngày đáo hạn: %d lệnh, thô %+.3f; còn lại %+.3f' % (len(d), d.tho.mean(), L[~T.dh.reindex(L.index).values].tho.mean()))
    for g in ('hoc', 'kiem'):
        Lg = L[T.gd.reindex(L.index).values == g]
        print('- %s: mua thô %+.3f (n %d), bán thô %+.3f (n %d); bỏ 10 lệnh thô tốt nhất: %+.3f/lệnh' % (
            g, Lg[Lg.ch > 0].tho.mean(), (Lg.ch > 0).sum(), Lg[Lg.ch < 0].tho.mean(), (Lg.ch < 0).sum(),
            np.sort(Lg.tho.values)[:-10].mean()))
    return L


print('# Phản biện độc lập Họ 2 (pb_da.py)\n')
print('Phiên có dữ liệu: %d (%s → %s). Ngày đáo hạn: %d. Phiên sau đáo hạn: %d. Phiên liền sau lỗ dữ liệu: %d (%s).' % (
    len(NG), NG[0].date(), NG[-1].date(), T.dh.sum(), T.sau_dh.sum(), T.lo.sum(), [str(d.date()) for d in NG[T.lo.values]]))
print('Phiên thiếu nến (< 48): %d; thiếu nến 13:55/14:00/14:20: %d/%d/%d; thiếu 11:25/13:00: %d/%d; không có ATC: %d.' % (
    (T.so_nen < 48).sum(), T.c1355.isna().sum(), T.o1400.isna().sum(), T.c1420.isna().sum(), T.c1125.isna().sum(),
    T.o1300.isna().sum(), T.atc.isna().sum()))

# ---- G0 gốc
bo = T.sau_dh | T.lo | T.dong_truoc.isna() | (T.index == pd.Timestamp('2020-05-22'))
r0 = T.c925 / T.dong_truoc - 1
r0[bo] = np.nan
# chỉ vào khi nến 13:55 có (tín hiệu "ở đóng nến 13:55" như khung) — kiểm số khác biệt nếu bỏ điều kiện này
L0 = bao('G0 (tự viết): ATC hôm trước→đóng 9:25, vào mở 14:00, ra đóng 14:20', lenh(r0[T.c1355.notna()], T.o1400, T.c1420))
L0b = lenh(r0, T.o1400, T.c1420)
print('- không đòi nến 13:55: %d lệnh (khác %d)' % (len(L0b), len(L0b) - len(L0)))

# ---- V1
r1 = T.c1125 / T.o900 - 1
L1 = bao('V1 (tự viết): mở 9:00→đóng 11:25, vào mở 13:00, ra đóng 14:20', lenh(r1, T.o1300, T.c1420))

# ---- Độ nhạy cách hiểu đặc tả
print('\n# Độ nhạy cách hiểu (không chọn luật; chỉ xem kết luận có vững)')
r0x = T.c925 / T.dong_truoc_1425 - 1
r0x[bo] = np.nan
bao('G0-a: đóng hôm trước = đóng nến 14:20 (không ATC)', lenh(r0x, T.o1400, T.c1420), phis=(0.5,))
r0y = T.c925 / T.dong_truoc - 1
r0y[T.lo | T.dong_truoc.isna()] = np.nan
L0y = lenh(r0y, T.o1400, T.c1420)
bao('G0-b: GIỮ phiên sau đáo hạn (sai: basis nhảy) — chỉ để thấy ảnh hưởng', L0y, phis=(0.5,))
# G0-c: dùng chỉ số VN30 cho lợi suất qua đêm (không dính đổi hợp đồng), từ 05/2020
i5 = nap('VN30', '5m')
ic925 = bang(i5, 565, 'c').reindex(NG)
idong = bang(i5, 885, 'c').reindex(NG)
idong = idong.fillna(bang(i5, 865, 'c').reindex(NG))
r0z = ic925 / idong.shift(1) - 1
r0z[T.lo | (T.index == pd.Timestamp('2020-05-22'))] = np.nan
bao('G0-c: lợi suất VN30 chỉ số (ATC hôm trước→9:30), giữ cả phiên sau đáo hạn, từ 05/2020', lenh(r0z, T.o1400, T.c1420), phis=(0.5,))
# G0-d: tín hiệu 9:00→9:25 trong phiên (không qua đêm)
r0d = T.c925 / T.o900 - 1
bao('G0-d: lợi suất mở 9:00→đóng 9:25 (bỏ qua đêm)', lenh(r0d, T.o1400, T.c1420), phis=(0.5,))
# V1-a: vào ngay mở 11:30? (nến 11:30 lẻ, bỏ) ; V1-b: tín hiệu tính đến 13:55 → vào 14:00 (tương tự GHLZ hơn)
r1b = T.c1355 / T.o900 - 1
bao('V1-b: lợi suất mở 9:00→đóng 13:55, vào mở 14:00', lenh(r1b, T.o1400, T.c1420), phis=(0.5,))

# ---- Kiểm nhìn trước / khớp sai giờ: so giá vào/ra với nến 1 phút
f1 = nap('VN30F1M', '1m')
o1400_1 = bang(f1, 840, 'o').reindex(NG)
c1424_1 = bang(f1, 864, 'c').reindex(NG)
o1300_1 = bang(f1, 780, 'o').reindex(NG)
c1124_1 = bang(f1, 689, 'c').reindex(NG)  # đóng nến 5p 11:25 = đóng nến 1p 11:29
c929_1 = bang(f1, 569, 'c').reindex(NG)
print('\n# Đối chiếu 5 phút ↔ 1 phút (nhãn nến = giờ mở)')
for a, b, t in [(T.o1400, o1400_1, 'mở 14:00'), (T.c1420, c1424_1, 'đóng 14:20 (5p) vs đóng 14:24 (1p)'),
                (T.o1300, o1300_1, 'mở 13:00'), (T.c1125, c1124_1, 'đóng 11:25 vs 11:29'), (T.c925, c929_1, 'đóng 9:25 vs 9:29')]:
    m = a.notna() & b.notna()
    print('- %s: %d phiên so được, lệch > 0,05 điểm: %d, lệch TB tuyệt đối %.3f' % (t, m.sum(), ((a - b).abs()[m] > 0.05).sum(), (a - b).abs()[m].mean()))
# Lệnh bằng giá 1 phút (ngoài đoạn thiếu 2023)
L0m = lenh(r0[T.c1355.notna()], o1400_1, c1424_1)
L1m = lenh(r1, o1300_1, c1424_1)
for ten, L in (('G0 giá 1 phút', L0m), ('V1 giá 1 phút', L1m)):
    for g in ('hoc', 'kiem'):
        Lg = L[T.gd.reindex(L.index).values == g]
        print('- %s %s: n %d, thô %+.3f, sau phí 0,5 %+.3f' % (ten, g, len(Lg), Lg.tho.mean(), Lg.tho.mean() - 0.5))

# ---- Dịch chuyển giờ vào lệnh (vào ở nến tín hiệu thay vì nến sau = nhìn trước) — để thấy độ nhạy
print('\n# Độ nhạy giờ vào (G0): vào mở 13:55 / 14:05; V1: vào mở 13:05')
for ten, r, vao, ra in [('G0 vào mở 13:55', r0, bang(f5, 835, 'o').reindex(NG), T.c1420),
                        ('G0 vào mở 14:05', r0, bang(f5, 845, 'o').reindex(NG), T.c1420),
                        ('V1 vào mở 13:05', r1, bang(f5, 785, 'o').reindex(NG), T.c1420)]:
    L = lenh(r, vao, ra)
    print('- %s: học thô %+.3f, kiểm thô %+.3f' % (ten, L[T.gd.reindex(L.index).values == 'hoc'].tho.mean(),
                                                L[T.gd.reindex(L.index).values == 'kiem'].tho.mean()))

# ---- Holm toàn họ, p kiểm phí 0,5
print('\n# Holm (2 phép thử, p placebo kiểm, phí 0,5)')
ps = []
for L in (L0, L1):
    Lk = L[T.gd.reindex(L.index).values == 'kiem']
    ps.append(tk(Lk, NG[T.gd.values == 'kiem'], 0.5, np.random.default_rng(99), 2000)['p'])
o = np.argsort(ps)
adj = np.empty(2)
run = 0
for r, k in enumerate(o):
    run = max(run, (2 - r) * ps[k]); adj[k] = min(1, run)
print('- p thô G0 %.3f, V1 %.3f → Holm %.3f, %.3f' % (ps[0], ps[1], adj[0], adj[1]))

# ---- placebo lấy cả phí: p của "thô > 0" (giống khung) — kiểm thêm bootstrap ngày cho giai đoạn kiểm
print('\n# Bootstrap khối 20 ngày, kiểm, điểm thô TB (khoảng 95%)')
rng = np.random.default_rng(3)
for ten, L in (('G0', L0), ('V1', L1)):
    x = L[T.gd.reindex(L.index).values == 'kiem'].tho.values
    nb = len(x) // 20
    bs = []
    for _ in range(2000):
        st = rng.integers(0, len(x) - 20, nb)
        bs.append(np.concatenate([x[s:s + 20] for s in st]).mean())
    print('- %s: TB %+.3f, 95%% [%+.3f, %+.3f]' % (ten, x.mean(), *np.percentile(bs, [2.5, 97.5])))

# ---- Hậu kiểm (CHỌN SAU KHI THẤY SỐ — không được dùng để kết luận "đánh được", chỉ để đánh giá độ vững của kết luận họ)
print('\n# Họ hàng của V1-b (hậu kiểm, chọn sau khi thấy số)')
o_ = lambda m: bang(f5, m, 'o').reindex(NG)
c_ = lambda m: bang(f5, m, 'c').reindex(NG)
for ten, r, vao in [('V1-b trễ 1 nến (vào mở 14:05)', c_(835) / T.o900 - 1, o_(845)),
                    ('mở 9:00→đóng 13:25, vào 13:30', c_(805) / T.o900 - 1, o_(810)),
                    ('mở 13:00→đóng 13:55, vào 14:00', c_(835) / T.o1300 - 1, o_(840)),
                    ('mở 13:30→đóng 13:55, vào 14:00 (nửa giờ áp chót kiểu GHLZ)', c_(835) / o_(810) - 1, o_(840)),
                    ('V1-b giá 1 phút', c_(835) / T.o900 - 1, o1400_1)]:
    L = lenh(r, vao, c1424_1 if '1 phút' in ten else T.c1420)
    s_ = []
    for g in ('hoc', 'kiem'):
        Lg = L[T.gd.reindex(L.index).values == g]
        s_.append('%s n %d thô %+.3f' % (g, len(Lg), Lg.tho.mean()))
    print('- %s: %s' % (ten, '; '.join(s_)))
L = lenh(c_(835) / T.o900 - 1, o_(840), T.c1420)
L = L[~T.dh.reindex(L.index).values]
print('- V1-b bỏ ngày đáo hạn: học thô %+.3f, kiểm thô %+.3f' % (L[T.gd.reindex(L.index).values == 'hoc'].tho.mean(), L[T.gd.reindex(L.index).values == 'kiem'].tho.mean()))
print('- Dữ liệu: 5 phút thiếu nến so với 1 phút ở 2020-07-28, 2021-02-26 (mất 14:05–14:25, không ATC), 2023-12-08, 2024-09-19, 2024-12-23, 2025-08-25.')
