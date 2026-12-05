# -*- coding: utf-8 -*-
"""Khung backtest TRONG PHIÊN dùng chung cho nghiên cứu phái sinh VN30F (05/12/2026).

Chỉ đọc dữ liệu `data/phai-sinh/`. Quy ước theo `research/phai-sinh/DAC-TA.md`:
- Nến 5 phút, nhãn thời gian = GIỜ MỞ của nến (giây UTC + 7h = giờ VN).
- Nến giao dịch được: 09:00..11:25 (30 nến sáng) và 13:00..14:25 (18 nến chiều) = 48 nến/phiên.
  Nến 11:30, 12:55, 14:30 là "nến đuôi" (vài chục HĐ khớp đúng giây chốt) -> loại; 14:45 = ATC -> loại khỏi giao dịch,
  giữ lại làm giá đóng cửa ngày (`dong_ngay`).
- Tín hiệu ở giá ĐÓNG nến t -> vào ở giá MỞ nến t+1 (nến giao dịch kế tiếp cùng phiên).
- Stop / mục tiêu kiểm trên cao/thấp nến 5 phút; cùng nến chạm cả hai -> tính stop trước.
- Thoát cuối: giá đóng của nến 14:20 (kết thúc 14:25). Không bao giờ giữ qua 14:30.
- Chi phí khứ hồi tính bằng điểm (1 điểm = 100.000 đ/HĐ).
"""
import gzip
import json
import os
import re

import numpy as np
import pandas as pd

GOC = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DU_LIEU = os.path.join(GOC, 'data', 'phai-sinh')
HE_SO = 100_000  # đồng / điểm
BUOC_GIA = 0.1

SANG = [9 * 60 + 5 * k for k in range(30)]        # 09:00 .. 11:25
CHIEU = [13 * 60 + 5 * k for k in range(18)]      # 13:00 .. 14:25
GIO_GD = SANG + CHIEU
SO_NEN = len(GIO_GD)                              # 48
THOAT_CUOI = 14 * 60 + 25                         # giờ KẾT THÚC nến thoát cuối (nến 14:20)
HOC = ('2018-08-01', '2022-12-31')
KIEM = ('2023-01-01', '2026-11-30')
# Ngày giao dịch thật (không phải nghỉ lễ) mà nguồn Entrade không có nến — cả VN30F1M lẫn VN30 (kiểm 05/12/2026).
NGAY_THIEU_DU_LIEU = ['2020-07-16', '2020-07-17', '2020-07-20', '2026-11-24']


def hm(phut):
    return '%02d:%02d' % (phut // 60, phut % 60)


def phut(s):
    h, m = s.split(':')
    return int(h) * 60 + int(m)


# ---------------------------------------------------------------- nạp dữ liệu
def nap_tho(ma='VN30F1M', kh='5m'):
    """DataFrame thô: dt (giờ VN), ngay, phut (giờ mở nến tính bằng phút), o h l c v."""
    with gzip.open(os.path.join(DU_LIEU, '%s_%s.json.gz' % (ma, kh))) as f:
        d = json.load(f)
    df = pd.DataFrame({k: np.asarray(d[k], dtype='float64') for k in 'ohlc'})
    df['v'] = np.asarray(d['v'], dtype='float64')
    df['dt'] = pd.to_datetime(np.asarray(d['t'], dtype='int64'), unit='s') + pd.Timedelta(hours=7)
    df['ngay'] = df['dt'].dt.normalize()
    df['phut'] = df['dt'].dt.hour * 60 + df['dt'].dt.minute
    return df


def ngay_dao_han(ngay_phien):
    """Thứ Năm tuần thứ 3 mỗi tháng; nếu không phải ngày giao dịch (nghỉ lễ) thì ngày giao dịch liền trước."""
    ngay_phien = pd.DatetimeIndex(sorted(set(pd.DatetimeIndex(ngay_phien).normalize())))
    tap = set(ngay_phien)
    ra = []
    for y in range(ngay_phien[0].year, ngay_phien[-1].year + 1):
        for m in range(1, 13):
            d = pd.Timestamp(y, m, 1)
            d = d + pd.Timedelta(days=(3 - d.weekday()) % 7 + 14)  # thứ Năm đầu tiên + 2 tuần
            if d < ngay_phien[0] or d > ngay_phien[-1]:
                continue
            truoc = ngay_phien[ngay_phien <= d]
            if len(truoc):
                ra.append(truoc[-1] if d not in tap else d)
    return pd.DatetimeIndex(sorted(set(ra)))


def nap(ma='VN30F1M', kh='5m'):
    """Trả (nen, phien).
    nen: chỉ nến giao dịch được (48 khung/phiên), sắp theo thời gian, cột thêm: k (thứ tự khung 0..47), buoi ('S'/'C'),
         ip (chỉ số phiên), cuoi_phien_idx (vị trí nến cuối được phép giữ lệnh trong phiên).
    phien: mỗi ngày giao dịch một dòng: so_nen, thieu, dao_han, sau_dao_han, mo (giá mở 9:00), dong_ngay (giá ATC 14:45 nếu có,
           không có thì đóng nến cuối), dong_1425 (đóng nến 14:20), nghi_trua_gap (mở 13:00 − đóng 11:25), nam, giai_doan.
    """
    th = nap_tho(ma, kh)
    gd = th[th.phut.isin(GIO_GD)].copy()
    atc = th[th.phut == 14 * 60 + 45].set_index('ngay')['c']
    gd = gd.sort_values('dt').reset_index(drop=True)
    gd['k'] = gd.phut.map({p: i for i, p in enumerate(GIO_GD)}).astype(int)
    gd['buoi'] = np.where(gd.phut < 12 * 60, 'S', 'C')
    ng = pd.DatetimeIndex(gd.ngay.unique())
    ph = pd.DataFrame(index=ng)
    ph.index.name = 'ngay'
    g = gd.groupby('ngay')
    ph['so_nen'] = g.size()
    ph['thieu'] = SO_NEN - ph.so_nen
    ph['mo'] = g.o.first()
    ph['dong_cuoi_gd'] = g.c.last()
    ph['dong_ngay'] = atc.reindex(ng).fillna(ph.dong_cuoi_gd)
    ph['co_atc'] = atc.reindex(ng).notna()
    c1420 = gd[gd.phut == 14 * 60 + 20].set_index('ngay').c
    ph['dong_1425'] = c1420.reindex(ng)
    c1125 = gd[gd.phut == 11 * 60 + 25].set_index('ngay').c
    o1300 = gd[gd.phut == 13 * 60].set_index('ngay').o
    ph['nghi_trua_gap'] = o1300.reindex(ng) - c1125.reindex(ng)
    # lịch giao dịch = ngày có dữ liệu ∪ ngày giao dịch thật mà nguồn thiếu (để không đặt nhầm đáo hạn 07/2020)
    dh = ngay_dao_han(ng.union(pd.DatetimeIndex(NGAY_THIEU_DU_LIEU)))
    ph['dao_han'] = ph.index.isin(dh)
    # phiên đầu tiên sau một ngày đáo hạn (đổi hợp đồng: khoảng trống qua đêm không dùng được)
    truoc = np.r_[np.datetime64('1970-01-01'), ng.values[:-1]].astype('datetime64[ns]')
    dhv = dh.values
    ph['sau_dao_han'] = np.searchsorted(dhv, ng.values, side='left') > np.searchsorted(dhv, truoc, side='left')
    ph.iloc[0, ph.columns.get_loc('sau_dao_han')] = False
    ph['dong_truoc'] = ph.dong_ngay.shift(1)
    ph['nam'] = ph.index.year
    ph['giai_doan'] = giai_doan(ph.index)
    ph['ip'] = np.arange(len(ph))
    gd['ip'] = gd.ngay.map(ph.ip).astype(int)
    gd['dao_han'] = gd.ngay.map(ph.dao_han).astype(bool)
    # râu bất thường: bóng nến > 1,5% giá (lệnh "gõ nhầm"/thanh khoản mỏng). Giữ nguyên trong mô phỏng (lệnh dừng thật sẽ khớp ở đó),
    # chỉ đánh dấu để phản biện xem kết quả có phụ thuộc mấy nến này không.
    rau = np.maximum(gd.h - np.maximum(gd.o, gd.c), np.minimum(gd.o, gd.c) - gd.l) / gd.c
    gd['rau_la'] = rau > 0.015
    return gd, ph


def giai_doan(ngay):
    ngay = pd.DatetimeIndex(ngay)
    out = np.full(len(ngay), '', dtype=object)
    out[(ngay >= HOC[0]) & (ngay <= HOC[1])] = 'hoc'
    out[(ngay >= KIEM[0]) & (ngay <= KIEM[1])] = 'kiem'
    return out


def nap_toan_canh(path=None):
    """Trạng thái Toàn cảnh: Series ngay -> 0 Quan sát / 1 Tích cực / 2 Thận trọng (giá trị của ngày đó, dùng ngày TRƯỚC để tránh nhìn trước)."""
    path = path or os.path.join(GOC, 'tongquan_data.js')
    s = open(path, encoding='utf-8').read()
    j = json.loads(s[s.index('{'):s.rindex('}') + 1])
    S = j['tt']['S']
    return pd.Series([x[1] for x in S], index=pd.to_datetime([x[0] for x in S]), name='tt')


# ---------------------------------------------------------------- kiểm dữ liệu
def kiem_du_lieu(ma='VN30F1M'):
    """Trả dict các bảng/số kiểm tra (để in vào KHUNG.md)."""
    th = nap_tho(ma, '5m')
    nen, ph = nap(ma, '5m')
    r = {}
    r['nen_tho'] = len(th)
    r['trung_thoi_gian'] = int(th.dt.duplicated().sum())
    r['khung_ngoai_gio'] = th.loc[~th.phut.isin(GIO_GD + [14 * 60 + 45]), 'dt'].dt.strftime('%H:%M').value_counts().to_dict()
    r['so_phien'] = len(ph)
    r['tu_den'] = (str(ph.index[0].date()), str(ph.index[-1].date()))
    r['phien_theo_nam'] = ph.groupby('nam').size().to_dict()
    r['phan_bo_so_nen'] = ph.so_nen.value_counts().sort_index().to_dict()
    thieu = ph[ph.thieu > 0]
    r['phien_thieu'] = [(str(d.date()), int(x)) for d, x in thieu.thieu.items()]
    r['phien_khong_atc'] = [str(d.date()) for d in ph.index[~ph.co_atc]]
    # nến bất thường
    o, h, l, c, v = (nen[k].values for k in 'ohlcv')
    r['hl_sai'] = int(((h < np.maximum(o, c) - 1e-9) | (l > np.minimum(o, c) + 1e-9) | (h < l)).sum())
    r['gia_khong_duong'] = int(((o <= 0) | (h <= 0) | (l <= 0) | (c <= 0)).sum())
    r['kl_bang_0'] = int((v <= 0).sum())
    r['kl_bang_0_theo_nam'] = nen[nen.v <= 0].dt.dt.year.value_counts().sort_index().to_dict()
    # lệch bước giá 0,1
    lech = np.abs(np.round(c * 10) - c * 10) > 1e-6
    r['gia_le_buoc'] = int(lech.sum())
    # biến động 1 nến lớn bất thường (trong phiên, không tính khung đầu)
    cp = nen.groupby('ip').c.shift(1)
    ret = (nen.c / cp - 1)
    r['nen_bien_dong_gt_2pct'] = [(str(nen.dt[i]), round(float(ret[i]) * 100, 2)) for i in np.where(np.abs(ret) > 0.02)[0]]
    rng = (nen.h - nen.l) / nen.c
    r['nen_bien_do_gt_3pct'] = [(str(nen.dt[i]), round(float(rng[i]) * 100, 2)) for i in np.where(rng > 0.03)[0]]
    # khoảng trống qua đêm (không tính ngày sau đáo hạn do đổi hợp đồng)
    gap = ph.mo / ph.dong_truoc - 1
    r['gap_qua_dem_gt_5pct'] = [(str(d.date()), round(float(x) * 100, 2), bool(ph.sau_dao_han[d])) for d, x in gap.items() if abs(x) > 0.05]
    # khớp nến 1 phút gộp với nến 5 phút gốc
    p1 = nap_tho(ma, '1m')
    p1['b'] = p1.dt.dt.floor('5min')
    g = p1.groupby('b').agg(o=('o', 'first'), h=('h', 'max'), l=('l', 'min'), c=('c', 'last'), v=('v', 'sum'))
    j = th.set_index('dt')[list('ohlcv')].join(g, how='inner', rsuffix='_1m')
    j = j[j.index.to_series().dt.hour * 60 + j.index.to_series().dt.minute < 14 * 60 + 30]
    kh = {}
    for k in 'ohlc':
        dlt = np.abs(j[k] - j[k + '_1m'])
        kh[k] = (round(float((dlt > 1e-6).mean()) * 100, 3), round(float(dlt.max()), 2))
    dv = np.abs(j.v - j.v_1m)
    kh['v'] = (round(float((dv > 0).mean()) * 100, 3), int(dv.max()))
    r['khop_1m_5m'] = {'nen_chung': len(j), 'lech_%_va_max': kh}
    tt = j[np.abs(j.c - j.c_1m) > 0.5]
    r['khop_lech_c_gt_0.5'] = [(str(i), float(a), float(b)) for i, a, b in zip(tt.index, tt.c, tt.c_1m)][:20]
    chi5 = th[(~th.dt.isin(g.index)) & th.phut.isin(GIO_GD)]
    r['chi_co_5m'] = {'nen': len(chi5), 'phien': int(chi5.ngay.nunique()),
                      'tu': str(chi5.dt.min()), 'den': str(chi5.dt.max()),
                      'theo_thang': chi5.groupby(chi5.dt.dt.strftime('%Y-%m')).ngay.nunique().to_dict()}
    return r, nen, ph


def kiem_dao_han(ph_f, ph_i):
    """Đối chiếu ngày đáo hạn bằng basis: ngày đáo hạn F1M đóng ATC ≈ VN30 đóng cửa; hôm sau basis đổi (sang hợp đồng mới)."""
    j = ph_f[['dong_ngay', 'mo', 'dao_han']].join(ph_i[['dong_ngay', 'mo']], rsuffix='_i', how='inner')
    j['basis'] = j.dong_ngay - j.dong_ngay_i
    j['d_basis'] = j.basis.diff().abs()
    return j


# ---------------------------------------------------------------- mô phỏng lệnh
def mo_phong(nen, tin_hieu, thoat_cuoi=THOAT_CUOI, mot_lenh=True, toi_da_ngay=None, dk_thoat=None):
    """Mô phỏng lệnh 1 hợp đồng.

    nen: DataFrame từ nap() (index 0..n-1 liên tục).
    tin_hieu: DataFrame/list dict, mỗi dòng:
        i      chỉ số nến tín hiệu (quyết định ở giá đóng nến i)
        chieu  +1 mua / -1 bán
        stop, muc_tieu          giá tuyệt đối (tuỳ chọn, NaN = không có)
        stop_d, muc_tieu_d      khoảng cách điểm tính từ giá vào (tuỳ chọn)
        thoat  giờ kết thúc nến thoát cuối riêng của lệnh (phút; tuỳ chọn, ≤ thoat_cuoi)
    dk_thoat: hàm (j, chieu, lenh_dict) -> True nếu ở giá ĐÓNG nến j phải thoát (thoát ở giá MỞ nến j+1),
              hoặc mảng bool n (cho cả hai chiều), hoặc tuple (mảng_mua, mảng_bán).
    mot_lenh: không mở lệnh mới khi đang có lệnh. toi_da_ngay: số lệnh tối đa mỗi phiên.
    Trả DataFrame lệnh: ngay, vao (giờ), ra (giờ), chieu, gia_vao, gia_ra, diem_tho, ly_do, i_vao, i_ra, giai_doan.
    """
    if isinstance(tin_hieu, list):
        tin_hieu = pd.DataFrame(tin_hieu)
    if len(tin_hieu) == 0:
        return _rong()
    tin_hieu = tin_hieu.sort_values('i', kind='stable').reset_index(drop=True)
    O, H, L, C = (nen[k].values for k in 'ohlc')
    IP = nen.ip.values
    PH = nen.phut.values
    n = len(nen)
    # cuối phiên: vị trí nến cuối của mỗi phiên
    cuoi = np.r_[np.where(np.diff(IP) != 0)[0], n - 1]
    cuoi_cua = np.empty(n, dtype=int)
    dau = 0
    for e in cuoi:
        cuoi_cua[dau:e + 1] = e
        dau = e + 1
    if isinstance(dk_thoat, tuple):
        dm, db = dk_thoat
        dk = lambda j, ch, ld: bool(dm[j] if ch > 0 else db[j])
    elif isinstance(dk_thoat, np.ndarray):
        dk = lambda j, ch, ld: bool(dk_thoat[j])
    else:
        dk = dk_thoat
    cot = set(tin_hieu.columns)
    lenh = []
    ban_den = -1          # lệnh trước thoát ở nến này (không mở lệnh mới trước khi đóng xong)
    dem_ngay = {}
    for r in tin_hieu.itertuples(index=False):
        i = int(r.i)
        ch = int(r.chieu)
        if ch == 0:
            continue
        v = i + 1
        if v >= n or IP[v] != IP[i]:
            continue  # không có nến kế tiếp trong cùng phiên
        tgt = min(thoat_cuoi, int(r.thoat)) if 'thoat' in cot and pd.notna(getattr(r, 'thoat')) else thoat_cuoi
        if PH[v] + 5 > tgt:
            continue  # nến vào đã sau giờ thoát cuối
        if mot_lenh and v <= ban_den:
            continue
        if toi_da_ngay is not None and dem_ngay.get(IP[v], 0) >= toi_da_ngay:
            continue
        gv = O[v]
        st = getattr(r, 'stop') if 'stop' in cot else np.nan
        mt = getattr(r, 'muc_tieu') if 'muc_tieu' in cot else np.nan
        if 'stop_d' in cot and pd.notna(getattr(r, 'stop_d')):
            st = gv - ch * float(getattr(r, 'stop_d'))
        if 'muc_tieu_d' in cot and pd.notna(getattr(r, 'muc_tieu_d')):
            mt = gv + ch * float(getattr(r, 'muc_tieu_d'))
        st = float(st) if st is not None and pd.notna(st) else np.nan
        mt = float(mt) if mt is not None and pd.notna(mt) else np.nan
        ld_info = {'gia_vao': gv, 'chieu': ch, 'stop': st, 'muc_tieu': mt, 'i_vao': v}
        # nến cuối được giữ: nến cùng phiên có phut+5 <= tgt
        j_end = v
        e = cuoi_cua[v]
        while j_end + 1 <= e and PH[j_end + 1] + 5 <= tgt:
            j_end += 1
        gr, ly, jr = None, None, None
        if not np.isnan(st) and (ch * (gv - st) <= 0):
            gr, ly, jr = gv, 'stop_ngay', v  # mở cửa đã vượt stop
        j = v
        while gr is None:
            hi, lo, op = H[j], L[j], O[j]
            cham_st = (not np.isnan(st)) and ((lo <= st) if ch > 0 else (hi >= st))
            cham_mt = (not np.isnan(mt)) and ((hi >= mt) if ch > 0 else (lo <= mt))
            if cham_st:
                # nhảy giá qua stop ở mở cửa nến (j > v) -> khớp ở giá mở (xấu hơn)
                if j > v and ((op < st) if ch > 0 else (op > st)):
                    gr = op
                else:
                    gr = st
                ly, jr = 'stop', j
                break
            if cham_mt:
                gr, ly, jr = mt, 'muc_tieu', j
                break
            if j == j_end:
                gr, ly, jr = C[j], 'het_gio', j
                break
            if dk is not None and dk(j, ch, ld_info):
                gr, ly, jr = O[j + 1], 'dieu_kien', j + 1
                # thoát ở mở cửa nến j+1 (j+1 <= j_end vì j < j_end)
                break
            j += 1
        ban_den = jr
        dem_ngay[IP[v]] = dem_ngay.get(IP[v], 0) + 1
        # giờ ra: hết giờ = cuối nến; điều kiện / stop ngay = mở nến; stop, mục tiêu = trong nến (ghi giờ mở nến + '~')
        ra = hm(PH[jr] + 5) if ly == 'het_gio' else (hm(PH[jr]) + '~' if ly in ('stop', 'muc_tieu') else hm(PH[jr]))
        lenh.append((nen.ngay.values[v], hm(PH[v]), ra,
                     ch, gv, gr, ch * (gr - gv), ly, v, jr))
    df = pd.DataFrame(lenh, columns=['ngay', 'vao', 'ra', 'chieu', 'gia_vao', 'gia_ra', 'diem_tho', 'ly_do', 'i_vao', 'i_ra'])
    df['ngay'] = pd.to_datetime(df.ngay)
    df['giai_doan'] = giai_doan(df.ngay)
    return df


def _rong():
    return pd.DataFrame(columns=['ngay', 'vao', 'ra', 'chieu', 'gia_vao', 'gia_ra', 'diem_tho', 'ly_do', 'i_vao', 'i_ra', 'giai_doan'])


def them_phi(lenh, phi=0.5):
    out = lenh.copy()
    out['diem'] = out.diem_tho - phi
    return out


# ---------------------------------------------------------------- đánh giá
def _thong_ke(lenh, ngay_phien, phi, rng=None, so_placebo=1000):
    d = dict(lenh=len(lenh))
    nam = max(len(ngay_phien) / 250.0, 1e-9)
    if len(lenh) == 0:
        d.update(diem_lenh=np.nan, lenh_nam=0.0, thang=np.nan, payoff=np.nan, tong=0.0, sut=0.0, sharpe=np.nan,
                 t=np.nan, hoa_von=np.nan, bo5=0.0, p_placebo=np.nan)
        return d
    x = lenh.diem_tho.values.astype(float) - phi
    d['diem_lenh'] = x.mean()
    d['lenh_nam'] = len(x) / nam
    d['thang'] = (x > 0).mean() * 100
    w, ls = x[x > 0], x[x <= 0]
    d['payoff'] = (w.mean() / -ls.mean()) if len(w) and len(ls) and ls.mean() < 0 else np.nan
    d['tong'] = x.sum()
    ng = pd.Series(x, index=pd.DatetimeIndex(lenh.ngay)).groupby(level=0).sum()
    ngay_day = ng.reindex(pd.DatetimeIndex(ngay_phien), fill_value=0.0)
    cum = ngay_day.cumsum().values
    d['sut'] = float((cum - np.maximum.accumulate(np.r_[0.0, cum])[1:]).min()) if len(cum) else 0.0
    sd = ngay_day.std(ddof=1)
    d['sharpe'] = ngay_day.mean() / sd * np.sqrt(250) if sd > 0 else np.nan
    d['t'] = ngay_day.mean() / sd * np.sqrt(len(ngay_day)) if sd > 0 else np.nan
    d['hoa_von'] = lenh.diem_tho.mean()   # chi phí khứ hồi làm điểm/lệnh = 0
    d['bo5'] = d['tong'] - np.sort(ng.values)[::-1][:5].sum()
    # placebo: cùng giờ vào/ra, chiều ngẫu nhiên
    if so_placebo:
        rng = rng if rng is not None else np.random.default_rng(12345)
        mv = lenh.gia_ra.values.astype(float) - lenh.gia_vao.values.astype(float)
        s = rng.choice([-1.0, 1.0], size=(so_placebo, len(mv)))
        pl = (s * mv).sum(axis=1) - phi * len(mv)
        d['p_placebo'] = (1 + (pl >= d['tong'] - 1e-9).sum()) / (so_placebo + 1)
    return d


def danh_gia(lenh, ph, phi=0.5, so_placebo=1000, seed=12345):
    """Bảng đánh giá: toàn bộ / học / kiểm / theo năm.  ph = bảng phiên từ nap()."""
    rng = np.random.default_rng(seed)
    lenh = lenh.copy()
    lenh['ngay'] = pd.to_datetime(lenh.ngay)
    rows = {}
    rows['toan_bo'] = _thong_ke(lenh, ph.index, phi, rng, so_placebo)
    for gd in ('hoc', 'kiem'):
        rows[gd] = _thong_ke(lenh[lenh.giai_doan == gd], ph.index[ph.giai_doan == gd], phi, rng, so_placebo)
    for y in sorted(ph.nam.unique()):
        rows[str(y)] = _thong_ke(lenh[lenh.ngay.dt.year == y], ph.index[ph.nam == y], phi, rng, 0)
    return pd.DataFrame(rows).T


def holm(p):
    """Điều chỉnh Holm–Bonferroni; trả p đã chỉnh cùng thứ tự."""
    p = np.asarray(p, dtype=float)
    m = len(p)
    o = np.argsort(p)
    adj = np.empty(m)
    run = 0.0
    for r, k in enumerate(o):
        run = max(run, (m - r) * p[k])
        adj[k] = min(1.0, run)
    return adj


def ket_luan(bang, holm_p=None, so_nam=6):
    """Áp quy tắc kết luận của DAC-TA (ở mức phí của `bang`)."""
    h, k = bang.loc['hoc'], bang.loc['kiem']
    nam = [i for i in bang.index if i.isdigit()]
    gan = [i for i in nam if bang.loc[i, 'lenh'] > 0][-so_nam:]
    duong = sum(bang.loc[i, 'tong'] > 0 for i in gan)
    dk = {
        'kiem_duong_cung_dau_hoc': bool(k.diem_lenh > 0 and h.diem_lenh > 0),
        'holm': (holm_p is not None and holm_p < 0.05),
        'placebo': bool(k.p_placebo < 0.05) if pd.notna(k.p_placebo) else False,
        'nam_duong': '%d/%d' % (duong, len(gan)),
        'nam_duong_ok': duong >= 4,
        'bo5_ok': bool(bang.loc['toan_bo', 'bo5'] >= 0),
    }
    dk['danh_duoc'] = all([dk['kiem_duong_cung_dau_hoc'], dk['holm'], dk['placebo'], dk['nam_duong_ok'], dk['bo5_ok']])
    return dk


def in_bang(bang, cot=('lenh', 'lenh_nam', 'diem_lenh', 'thang', 'payoff', 'tong', 'sut', 'sharpe', 'hoa_von', 'bo5', 'p_placebo')):
    """Bảng Markdown, số kiểu VN (dấu phẩy thập phân)."""
    ten = {'lenh': 'Lệnh', 'lenh_nam': 'Lệnh/năm', 'diem_lenh': 'Điểm/lệnh', 'thang': 'Thắng %', 'payoff': 'Payoff',
           'tong': 'Tổng điểm', 'sut': 'Sụt tối đa', 'sharpe': 'Sharpe', 'hoa_von': 'Hoà vốn (điểm)', 'bo5': 'Bỏ 5 ngày tốt',
           'p_placebo': 'p placebo', 't': 't'}
    ds = [c for c in cot if c in bang.columns]
    s = '| | ' + ' | '.join(ten[c] for c in ds) + ' |\n|' + '---|' * (len(ds) + 1) + '\n'
    for i, r in bang.iterrows():
        s += '| %s | ' % i + ' | '.join(so_vn(r[c], 0 if c == 'lenh' else (3 if c in ('p_placebo', 'diem_lenh', 'hoa_von') else 2 if c in ('sharpe', 'payoff') else 1)) for c in ds) + ' |\n'
    return s


def so_vn(x, nd=1):
    if x is None or (isinstance(x, float) and np.isnan(x)):
        return '–'
    try:
        x = float(x)
    except (TypeError, ValueError):
        return str(x)
    if np.isnan(x):
        return '–'
    s = '{:,.{}f}'.format(x, nd)
    return s.replace(',', '§').replace('.', ',').replace('§', '.')


# ---------------------------------------------------------------- họ 7: mô tả khung giờ
def mo_ta_phien(nen, ph):
    """Lợi suất nến (đóng/đóng nến trước cùng phiên; khung 9:00 = đóng/mở 9:00; khung 13:00 = đóng 13:00 / đóng 11:25 gồm nghỉ trưa).
    Trả DataFrame dài: phut, giai_doan, dao_han, r (bps)."""
    df = nen[['ip', 'ngay', 'phut', 'o', 'c', 'dao_han']].copy()
    cp = df.groupby('ip').c.shift(1)
    # chỉ dùng nến trước nếu đúng khung liền trước (tránh lỗ hổng phiên thiếu)
    kp = df.groupby('ip').phut.shift(1)
    lien = (df.phut - kp == 5) | ((df.phut == 13 * 60) & (kp == 11 * 60 + 25))
    r = np.where(df.phut == 9 * 60, df.c / df.o - 1, np.where(lien, df.c / cp - 1, np.nan))
    df['r'] = r * 1e4
    df['giai_doan'] = giai_doan(df.ngay)
    return df


def bang_khung(df, loc=None):
    x = df if loc is None else df[loc]
    g = x.groupby('phut').r
    b = pd.DataFrame({'n': g.count(), 'tb_bps': g.mean(), 'dlc_bps': g.std(), 'tang_%': g.apply(lambda s: (s > 0).mean() * 100),
                      'giam_%': g.apply(lambda s: (s < 0).mean() * 100)})
    b['t'] = b.tb_bps / (b.dlc_bps / np.sqrt(b.n))
    b.index = [hm(p) for p in b.index]
    return b
