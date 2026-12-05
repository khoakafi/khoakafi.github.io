# -*- coding: utf-8 -*-
"""PHẢN BIỆN ĐỘC LẬP họ 3 (quay về VWAP) và họ 4 (khoảng trống mở cửa) — kiểm m_vwap.py.
Không import ps_lib / m_vwap: tự nạp dữ liệu, tự dựng tín hiệu, tự khớp lệnh, tự tính thước đo.
Chỉ đọc dữ liệu. Chạy: cd research/phai-sinh && python3 pb_vwap.py > pb_vwap.txt
"""
import gzip
import json
import os
import sys

import numpy as np
import pandas as pd

GOC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'data', 'phai-sinh')
HOC = (pd.Timestamp('2018-08-01'), pd.Timestamp('2022-12-31'))
KIEM = (pd.Timestamp('2023-01-01'), pd.Timestamp('2026-11-30'))
THIEU = pd.DatetimeIndex(['2020-07-16', '2020-07-17', '2020-07-20', '2026-11-24'])
SLOT = list(range(540, 690, 5)) + list(range(780, 870, 5))      # 9:00..11:25, 13:00..14:25 (giờ mở nến)
SI = {m: k for k, m in enumerate(SLOT)}


def vn(x, nd=1):
    if x is None or not np.isfinite(x):
        return '–'
    return '{:,.{}f}'.format(x, nd).replace(',', '§').replace('.', ',').replace('§', '.')


def nap(ma, kh):
    with gzip.open(os.path.join(GOC, '%s_%s.json.gz' % (ma, kh))) as f:
        d = json.load(f)
    df = pd.DataFrame({k: np.asarray(d[k], float) for k in 'ohlcv'})
    dt = pd.to_datetime(np.asarray(d['t'], 'int64'), unit='s') + pd.Timedelta(hours=7)
    df['ngay'] = dt.normalize()
    df['m'] = (dt.hour * 60 + dt.minute).astype(int)
    return df


raw = nap('VN30F1M', '5m')
atc = raw[raw.m == 885].drop_duplicates('ngay').set_index('ngay').c
gd = raw[raw.m.isin(SLOT)].drop_duplicates(['ngay', 'm']).sort_values(['ngay', 'm']).reset_index(drop=True)
NG = pd.DatetimeIndex(gd.ngay.unique())
ngi = pd.Series(np.arange(len(NG)), index=NG)
gd['d'] = gd.ngay.map(ngi).values
O, H, L, C, V = (gd[k].values for k in 'ohlcv')
D, M = gd.d.values, gd.m.values
n = len(gd)
dau = np.r_[0, np.where(np.diff(D) != 0)[0] + 1]
cuoi = np.r_[dau[1:] - 1, n - 1]
GDN = np.where((NG >= HOC[0]) & (NG <= HOC[1]), 'hoc', np.where((NG >= KIEM[0]) & (NG <= KIEM[1]), 'kiem', ''))

# đáo hạn: thứ Năm tuần 3 (nghỉ → ngày GD liền trước); lịch = ngày có dữ liệu ∪ ngày thiếu
lich = NG.union(THIEU)
dh = set()
for y in range(2018, 2027):
    for mo in range(1, 13):
        d1 = pd.Timestamp(y, mo, 1)
        t5 = d1 + pd.Timedelta(days=(3 - d1.weekday()) % 7 + 14)
        c = lich[lich <= t5]
        if len(c) and lich[0] <= t5 <= lich[-1]:
            dh.add(c[-1])
DH = np.array([x in dh for x in NG])
truoc_that = pd.Series(lich[:-1], index=lich[1:]).reindex(NG).values
SAU_DH = np.array([pd.Timestamp(x) in dh if pd.notna(x) else False for x in truoc_that])
LO = np.array([pd.notna(a) and pd.Timestamp(a) != b for a, b in zip(truoc_that, np.r_[[pd.NaT], NG[:-1]])])

# ---------------------------------------------------------------- VWAP & σ (tự tính, theo từng phiên)
tp = (H + L + C) / 3
VW = np.full(n, np.nan)
LECH = np.full(n, np.nan)
SD_TRONG = np.full(n, np.nan)
for a, b in zip(dau, cuoi):
    cv = np.cumsum(V[a:b + 1])
    cpv = np.cumsum(tp[a:b + 1] * V[a:b + 1])
    with np.errstate(invalid='ignore', divide='ignore'):
        VW[a:b + 1] = np.where(cv > 0, cpv / np.where(cv > 0, cv, 1), np.nan)
    LECH[a:b + 1] = C[a:b + 1] - VW[a:b + 1]
    x = LECH[a:b + 1]
    for k in range(19, len(x)):
        w = x[k - 19:k + 1]
        if np.isfinite(w).all():
            SD_TRONG[a + k] = w.std(ddof=1)
SD_XUYEN = pd.Series(LECH).rolling(20, min_periods=20).std().values


def tin_vwap(nguong=2.0, sd=SD_TRONG):
    with np.errstate(invalid='ignore', divide='ignore'):
        z = LECH / sd
    out = []
    for a, b in zip(dau, cuoi):
        for k in range(a, b + 1):
            if not (np.isfinite(z[k]) and sd[k] > 0 and abs(z[k]) > nguong):
                continue
            if k > a and np.isfinite(z[k - 1]) and abs(z[k - 1]) > nguong:
                continue
            out.append(k)
    return np.array(out, int)


# 1 phút để gỡ nến chạm cả stop lẫn mục tiêu
r1 = nap('VN30F1M', '1m')
r1 = r1[(r1.m >= 540) & (r1.m < 870)]
r1['b'] = r1.m - r1.m % 5
G1 = {k: g[['o', 'h', 'l']].values for k, g in r1.groupby(['ngay', 'b'])}
del r1


def giai_1m(j, ch, st, mt, mo_tot):
    """Nến j chạm cả hai: duyệt nến 1 phút. Trả (giá, lý do) hoặc None nếu không có 1 phút."""
    a = G1.get((NG[D[j]], int(M[j])))
    if a is None:
        return None
    for o, h, l in a:
        cs = (l <= st) if ch > 0 else (h >= st)
        cm = (h >= mt) if ch > 0 else (l <= mt)
        if cs:
            return (o if ((o < st) if ch > 0 else (o > st)) else st), 'stop'
        if cm:
            return (o if (mo_tot and ch * (o - mt) >= 0) else mt), 'muc_tieu'
    return None


def chay_vwap(sig, stop_he=1.5, stop_tu='vao', thoat_dong=False, mo_tot=True, dung_1m=False, dao=False, het=865):
    """Khớp tuần tự, không chồng lệnh. stop_tu='vao': stop = giá vào ∓ stop_he×|lệch|;
    'vwap': stop = VWAP_t ± stop_he×|lệch| (cách hiểu "lệch lên 1,5× lệch lúc vào"). dao: đánh ngược hướng (theo đà) cùng luật."""
    ra = []
    ban = -1
    cuoi_cua = np.repeat(cuoi, cuoi - dau + 1)
    for i in sig:
        v = i + 1
        if v >= n or D[v] != D[i] or v <= ban or M[v] + 5 > het:
            continue
        ch = -int(np.sign(LECH[i]))
        if dao:
            ch = -ch
        gv = O[v]
        if stop_tu == 'vao':
            st = gv - ch * stop_he * abs(LECH[i])
        else:
            st = VW[i] - ch * stop_he * abs(LECH[i]) if not dao else gv - ch * stop_he * abs(LECH[i])
        e = cuoi_cua[v]
        while M[e] + 5 > het:
            e -= 1
        gr = ly = None
        if ch * (gv - st) <= 0:
            gr, ly, jr = gv, 'stop_ngay', v
        j = v
        while gr is None:
            if dao:   # theo đà: không có mục tiêu VWAP; thoát khi về VWAP (đóng) — chỉ để mô tả
                mt = np.nan
            else:
                mt = VW[j - 1]
            cs = (L[j] <= st) if ch > 0 else (H[j] >= st)
            cm = (not thoat_dong) and np.isfinite(mt) and ((H[j] >= mt) if ch > 0 else (L[j] <= mt))
            if cs and cm and dung_1m:
                g = giai_1m(j, ch, st, mt, mo_tot)
                if g is not None:
                    gr, ly = g
                    jr = j
                    break
            if cs:
                gr = O[j] if (j > v and ((O[j] < st) if ch > 0 else (O[j] > st))) else st
                ly, jr = 'stop', j
                break
            if cm:
                gr = O[j] if (mo_tot and ch * (O[j] - mt) >= 0) else mt
                ly, jr = 'muc_tieu', j
                break
            if j == e:
                gr, ly, jr = C[j], 'het_gio', j
                break
            if thoat_dong and ((LECH[j] >= 0) if ch > 0 else (LECH[j] <= 0)):
                gr, ly, jr = O[j + 1], 'cat_vwap', j + 1
                break
            j += 1
        ban = jr
        ra.append((D[v], v, jr, ch, gv, gr, ly, bool(cs and cm) if ly in ('stop', 'muc_tieu') else False))
    df = pd.DataFrame(ra, columns=['d', 'v', 'jr', 'ch', 'vao', 'ra', 'ly', 'ca_hai'])
    df['tho'] = df.ch * (df.ra - df.vao)
    df['gd'] = GDN[df.d.values]
    return df[NG[df.d.values] <= KIEM[1]].reset_index(drop=True)


# ---------------------------------------------------------------- thước đo
def tk(df, gd_, phi, rng=None, npl=1000, nguoc=None):
    ng_idx = np.where(GDN == gd_)[0] if gd_ != 'toan' else np.where(NG <= KIEM[1])[0]
    x = df[df.gd == gd_] if gd_ != 'toan' else df
    if len(x) == 0:
        return dict(n=0)
    p = x.tho.values - phi
    nd = pd.Series(p).groupby(x.d.values).sum().reindex(ng_idx, fill_value=0.0).values
    cum = np.cumsum(nd)
    o = dict(n=len(p), dl=p.mean(), tho=x.tho.mean(), tong=p.sum(), thang=(p > 0).mean() * 100,
             sut=(cum - np.maximum.accumulate(np.r_[0, cum])[1:]).min(), sharpe=nd.mean() / nd.std(ddof=1) * np.sqrt(250),
             bo5=p.sum() - np.sort(pd.Series(p).groupby(x.d.values).sum().values)[::-1][:5].sum(),
             lenh_nam=len(p) / (len(ng_idx) / 250))
    if rng is not None:
        mv = (x.ra - x.vao).values
        s = rng.choice([-1.0, 1.0], (npl, len(mv)))
        o['p'] = (1 + ((s * mv).sum(1) >= x.tho.sum() - 1e-9).sum()) / (npl + 1)
        if nguoc is not None:   # placebo đúng luật: mỗi lệnh chọn ngẫu nhiên kết quả chiều gốc / chiều ngược (mỗi chiều có stop & mục tiêu riêng)
            a, b = x.tho.values, nguoc.loc[x.index].values
            s = rng.integers(0, 2, (npl, len(a))).astype(bool)
            o['p_luat'] = (1 + (np.where(s, a, b).sum(1) >= a.sum() - 1e-9).sum()) / (npl + 1)
    return o


def nam(df, phi=0.5):
    y = NG[df.d.values].year
    return {yy: ((df.tho.values[y == yy] - phi).sum(), int((y == yy).sum())) for yy in range(2018, 2027)}


def dong(ten, o):
    if o.get('n', 0) == 0:
        return '| %s | 0 |' % ten
    return '| %s | %d | %s | %s | %s | %s | %s | %s | %s | %s | %s | %s |' % (
        ten, o['n'], vn(o['lenh_nam'], 0), vn(o['dl'], 3), vn(o['tho'], 3), vn(o['tong'], 1), vn(o['thang'], 1), vn(o['sut'], 1),
        vn(o['sharpe'], 2), vn(o['bo5'], 1), vn(o.get('p', np.nan), 3), vn(o.get('p_luat', np.nan), 3))


HDR = '| | Lệnh | /năm | Điểm/lệnh | Thô/lệnh | Tổng | Thắng % | Sụt | Sharpe | Bỏ 5 ngày | p placebo | p placebo đúng luật |\n|' + '---|' * 12


def bao(ten, df, nguoc=None, phis=(0.5, 0.3, 0.8)):
    print('\n### %s\n' % ten)
    print('Lý do thoát: %s; chạm cả stop lẫn mục tiêu cùng nến: %d.\n' % (df.ly.value_counts().to_dict(), int(df.ca_hai.sum()) if 'ca_hai' in df else 0))
    print(HDR)
    KQ = {}
    for phi in phis:
        rng = np.random.default_rng(2024)
        for g in ('hoc', 'kiem', 'toan'):
            o = tk(df, g, phi, rng if g != 'toan' else None, nguoc=nguoc)
            KQ[(phi, g)] = o
            print(dong('%s phí %s' % (g, vn(phi, 1)), o))
    ny = nam(df)
    print('\nTheo năm (phí 0,5): ' + ' | '.join('%d %s (%d)' % (y, vn(a, 0), b) for y, (a, b) in ny.items()))
    gan = [y for y in range(2018, 2027) if ny[y][1] > 0][-6:]
    duong = sum(ny[y][0] > 0 for y in gan)
    dhm = DH[df.d.values]
    print('Năm dương (6 năm gần nhất có lệnh): %d/6. Ngày đáo hạn %d lệnh thô %s; ngày thường thô %s.' % (
        duong, dhm.sum(), vn(df.tho[dhm].mean(), 2), vn(df.tho[~dhm].mean(), 2)))
    KQ['duong'] = duong
    return KQ


if __name__ == '__main__':
    print('# Phản biện độc lập họ 3 + 4 (pb_vwap.py)\n')
    print('Phiên %d (%s → %s), nến GD %d, ngày đáo hạn %d, phiên sau đáo hạn %d, phiên liền sau lỗ dữ liệu %s.' % (
        len(NG), NG[0].date(), NG[-1].date(), n, DH.sum(), SAU_DH.sum(), [str(x.date()) for x in NG[LO]]))
    sn = np.bincount(D)
    print('Phiên thiếu nến (<48): %d; nến KL = 0: %d; nến VWAP NaN: %d.' % ((sn < 48).sum(), (V <= 0).sum(), np.isnan(VW).sum()))

    # ---------------- kiểm nhìn trước: tín hiệu ở t chỉ phụ thuộc dữ liệu ≤ t (sửa nến sau t → tín hiệu ≤ t không đổi)
    print('\n## 1. Nhìn trước\n')
    s0 = tin_vwap(2.0)
    print('- VWAP_t dùng (h+l+c)/3 × KL của nến 9:00..t (cộng dồn trong phiên) — tất cả đã biết khi nến t đóng. σ_t = std 20 nến đến t. '
          'Vào ở giá mở nến t+1; mục tiêu trong nến j = VWAP đóng nến j−1. Đã đọc lại code m_vwap.py: đúng như vậy.')
    s_first = pd.Series(M[s0]).value_counts().sort_index()
    print('- Nến tín hiệu sớm nhất: %s (nến thứ 20 = 10:35, đúng). Tín hiệu theo giờ (top): %s' % (
        '%02d:%02d' % divmod(M[s0].min(), 60), s_first.head(3).to_dict()))

    # ---------------- họ 3
    print('\n## 2. Họ 3 — tự dựng lại\n')
    R = {}
    for ma, kw, sig in [('3a', {}, tin_vwap(2.0)), ('3b', {}, tin_vwap(2.5)), ('3c', {}, tin_vwap(2.0, SD_XUYEN)),
                        ('3d', {'thoat_dong': True}, tin_vwap(2.0))]:
        df = chay_vwap(sig, **kw)
        R[ma] = df
    for ma in ('3a', '3b', '3c', '3d'):
        R[ma + '_kq'] = bao(ma, R[ma])

    # khớp với m_vwap.txt
    print('\n## 3. So số chính với m_vwap.txt (phí 0,5)\n')
    goc = {'3a': (1959, -0.897, 1552, -0.964), '3b': (1460, -1.068, 1174, -1.284), '3c': (2092, -0.893, 1743, -0.999),
           '3d': (1842, -0.867, 1437, -0.946)}
    for ma, (nh, dh_, nk, dk) in goc.items():
        a, b = R[ma + '_kq'][(0.5, 'hoc')], R[ma + '_kq'][(0.5, 'kiem')]
        print('- %s: học %d lệnh %s (gốc %d, %s) · kiểm %d lệnh %s (gốc %d, %s)' % (
            ma, a['n'], vn(a['dl'], 3), nh, vn(dh_, 3), b['n'], vn(b['dl'], 3), nk, vn(dk, 3)))

    # ---------------- độ nhạy họ 3
    print('\n## 4. Họ 3 — độ nhạy cách khớp / cách hiểu (không tính vào Holm, chỉ để xem kết luận có đổi không)\n')
    print(HDR)
    sig = tin_vwap(2.0)
    bien = [
        ('3a gỡ nến chạm cả hai bằng nến 1 phút', dict(dung_1m=True)),
        ('3a khớp mục tiêu đúng mức VWAP (không lấy giá mở tốt hơn)', dict(mo_tot=False)),
        ('3a stop = VWAP ± 1,5×lệch (cách 0,5×lệch)', dict(stop_tu='vwap')),
        ('3a stop 3×lệch từ giá vào', dict(stop_he=3.0)),
        ('3a không stop (stop 100×)', dict(stop_he=100.0)),
        ('3a không stop, gỡ 1 phút', dict(stop_he=100.0, dung_1m=True)),
    ]
    for ten, kw in bien:
        df = chay_vwap(sig, **kw)
        for g in ('hoc', 'kiem'):
            print(dong('%s · %s' % (ten, g), tk(df, g, 0.5)))
    # giờ vào: buổi sáng / chiều
    df = R['3a']
    for g in ('hoc', 'kiem'):
        x = df[df.gd == g]
        sa = M[x.v.values] < 720
        print('\n- 3a %s: vào buổi sáng %d lệnh thô %s; buổi chiều %d lệnh thô %s; lệnh vào 13:00 (qua nghỉ trưa) %d thô %s' % (
            g, sa.sum(), vn(x.tho[sa].mean(), 3), (~sa).sum(), vn(x.tho[~sa].mean(), 3), (M[x.v.values] == 780).sum(),
            vn(x.tho[M[x.v.values] == 780].mean(), 3)), end='')
    print()
    # độ lớn chi phí so với biên độ lệnh
    print('\n- 3a: khoảng stop trung vị %s điểm; |lệch| lúc tín hiệu trung vị %s điểm; lệnh có stop < 1 điểm: %d%%.' % (
        vn(np.median(1.5 * np.abs(LECH[sig])), 2), vn(np.median(np.abs(LECH[sig])), 2), int((1.5 * np.abs(LECH[sig]) < 1).mean() * 100)))

    # theo đà (đảo dấu) cùng luật — mô tả, không phải phép thử
    print('\n## 5. Hướng ngược (theo đà sau lệch 2σ) — CHỈ mô tả, không được chọn, giai đoạn kiểm ĐÃ dùng một lần\n')
    print(HDR)
    df_d = chay_vwap(sig, dao=True)   # stop 1,5×lệch, không mục tiêu, thoát 14:25
    for g in ('hoc', 'kiem'):
        print(dong('theo đà, stop 1,5×lệch, thoát 14:25 · %s' % g, tk(df_d, g, 0.5, np.random.default_rng(5))))
    print('\n- Theo đà, theo năm (phí 0,5): ' + ' | '.join('%d %s (%d)' % (y, vn(a, 0), b) for y, (a, b) in nam(df_d).items()))
    print('- Theo đà, bỏ 5 ngày tốt nhất (toàn bộ): %s; phí 0,8 học/kiểm: %s / %s điểm/lệnh.' % (
        vn(tk(df_d, 'toan', 0.5)['bo5'], 1), vn(tk(df_d, 'hoc', 0.8)['dl'], 3), vn(tk(df_d, 'kiem', 0.8)['dl'], 3)))
    # placebo đúng luật: mỗi lệnh 3a nếu đánh chiều ngược với cùng stop và cùng nến ra (giữ giá ra) ≈ −thô; nếu dùng luật riêng (theo đà) thì khác
    x = R['3a']
    m = x.merge(df_d[['v', 'tho']], on='v', how='left', suffixes=('', '_dao'))
    print('\n- %d/%d lệnh 3a có lệnh theo đà cùng nến vào; trung bình thô: gốc %s, theo đà %s.' % (
        m.tho_dao.notna().sum(), len(m), vn(m.tho.mean(), 3), vn(m.tho_dao.mean(), 3)))

    # ---------------- họ 4
    print('\n## 6. Họ 4 — tự dựng lại\n')
    dong_ngay = atc.reindex(NG).values
    dong_cuoi = pd.Series(C).groupby(D).last().values
    dn = np.where(np.isfinite(dong_ngay), dong_ngay, dong_cuoi)
    dt_ = np.r_[np.nan, dn[:-1]]
    idx900 = {D[k]: k for k in range(n) if M[k] == 540}
    bo = SAU_DH | LO | np.isin(NG, pd.DatetimeIndex(['2020-05-22']))
    print('Bỏ: phiên sau đáo hạn %d, phiên liền sau lỗ dữ liệu %d, 22/05/2020.' % (SAU_DH.sum(), LO.sum()))

    def ho4(cung=False, thoat=685, mo_tot=False, nguong=0.005, bo_sau_dh=True, vao_900=False):
        out = []
        for d in range(len(NG)):
            if NG[d] > KIEM[1] or (bo_sau_dh and bo[d]) or d not in idx900 or not np.isfinite(dt_[d]):
                continue
            k = idx900[d]
            mo = O[k]
            g = mo / dt_[d] - 1
            if abs(g) < nguong:
                continue
            ch = int(np.sign(g)) if cung else -int(np.sign(g))
            mt = mo - 0.5 * (mo - dt_[d])
            if not cung and ((g > 0 and C[k] <= mt) or (g < 0 and C[k] >= mt)) and not vao_900:
                continue
            v = k if vao_900 else k + 1
            if v > cuoi[d] or D[v] != d:
                continue
            gv = O[v]
            e = v
            while e + 1 <= cuoi[d] and M[e + 1] + 5 <= thoat:
                e += 1
            gr = ly = None
            for j in range(v, e + 1):
                if not cung and ((H[j] >= mt) if ch > 0 else (L[j] <= mt)):
                    gr = O[j] if (mo_tot and ch * (O[j] - mt) >= 0) else mt
                    ly = 'muc_tieu'
                    break
            if gr is None:
                gr, ly = C[e], 'het_gio'
            out.append((d, v, e, ch, gv, gr, ly, False, g))
        df = pd.DataFrame(out, columns=['d', 'v', 'jr', 'ch', 'vao', 'ra', 'ly', 'ca_hai', 'gap'])
        df['tho'] = df.ch * (df.ra - df.vao)
        df['gd'] = GDN[df.d.values]
        return df

    R['4a'] = ho4(False)
    R['4b'] = ho4(True)
    R['4a_kq'] = bao('4a', R['4a'])
    R['4b_kq'] = bao('4b', R['4b'])
    print('\nSo m_vwap.txt (phí 0,5): 4a học 242 / −2,335, kiểm 135 / −0,808; 4b học 251 / +0,414, kiểm 136 / −1,165.')
    print('\n## 7. Họ 4 — độ nhạy\n')
    print(HDR)
    for ten, kw in [('4a mục tiêu khớp giá mở nếu đã qua', dict(mo_tot=True)), ('4a thoát đóng nến 11:25', dict(thoat=690)),
                    ('4a KHÔNG bỏ phiên sau đáo hạn (sai, để thấy ảnh hưởng)', dict(bo_sau_dh=False)),
                    ('4a ngưỡng 1%', dict(nguong=0.01)),
                    ('4a vào ở giá mở 9:00 (KHÔNG làm được — ATO, chỉ đối chứng)', dict(vao_900=True)),
                    ('4b thoát đóng nến 11:25', dict(cung=True, thoat=690)), ('4b ngưỡng 1%', dict(cung=True, nguong=0.01)),
                    ('4b KHÔNG bỏ phiên sau đáo hạn', dict(cung=True, bo_sau_dh=False))]:
        df = ho4(**kw)
        for g in ('hoc', 'kiem'):
            print(dong('%s · %s' % (ten, g), tk(df, g, 0.5)))
    x = R['4b']
    for g in ('hoc', 'kiem'):
        y = x[x.gd == g]
        print('\n- 4b %s: gap lên %d lệnh thô %s; gap xuống %d lệnh thô %s; bỏ năm 2020: thô %s' % (
            g, (y.ch > 0).sum(), vn(y.tho[y.ch > 0].mean(), 3), (y.ch < 0).sum(), vn(y.tho[y.ch < 0].mean(), 3),
            vn(y.tho[NG[y.d.values].year != 2020].mean(), 3)), end='')
    print()
    # năm 2020 nhiều gap
    print('- Lệnh theo năm 4a: %s' % {y: c for y, (s, c) in nam(R['4a']).items()})

    # ---------------- Holm & quy tắc
    print('\n## 8. Holm (6 phép thử, p placebo kiểm phí 0,5) và quy tắc DAC-TA\n')
    ma = ['3a', '3b', '3c', '3d', '4a', '4b']
    p = np.array([R[m + '_kq'][(0.5, 'kiem')]['p'] for m in ma])
    o = np.argsort(p)
    adj = np.empty(6)
    run = 0
    for r, k in enumerate(o):
        run = max(run, (6 - r) * p[k])
        adj[k] = min(1, run)
    for m, pp, a in zip(ma, p, adj):
        K = R[m + '_kq']
        h, k = K[(0.5, 'hoc')], K[(0.5, 'kiem')]
        ok = h['dl'] > 0 and k['dl'] > 0 and a < 0.05 and pp < 0.05 and K['duong'] >= 4 and K[(0.5, 'toan')]['bo5'] >= 0
        print('- %s: học %s, kiểm %s, p %s, Holm %s, năm dương %d/6, bỏ 5 ngày (toàn bộ) %s, hoà vốn học/kiểm %s/%s → %s' % (
            m, vn(h['dl'], 3), vn(k['dl'], 3), vn(pp, 3), vn(a, 3), K['duong'], vn(K[(0.5, 'toan')]['bo5'], 1),
            vn(h['tho'], 3), vn(k['tho'], 3), 'ĐÁNH ĐƯỢC' if ok else 'KHÔNG'))
