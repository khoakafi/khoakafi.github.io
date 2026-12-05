# -*- coding: utf-8 -*-
"""Họ 3 (quay về VWAP) và họ 4 (khoảng trống mở cửa) theo DAC-TA.md. Chỉ đọc dữ liệu, không sửa ps_lib.
Chạy: cd research/phai-sinh && python3 m_vwap.py > m_vwap.txt   (RAM ~300 MB, ~1–2 phút)
Tự kiểm bộ khớp lệnh riêng của họ 3: python3 m_vwap.py --test

Cách hiểu đặc tả (đặt TRƯỚC khi chạy, không chọn trên tập kiểm):
Họ 3
- VWAP phiên = Σ(giá điển hình (h+l+c)/3 × KL) / ΣKL, cộng dồn từ nến 9:00 trong phiên (qua nghỉ trưa vẫn cộng dồn), tính ở giá ĐÓNG nến t.
- lệch_t = đóng_t − VWAP_t. σ_t = độ lệch chuẩn (ddof=1) của lệch trong 20 nến gần nhất GỒM nến t, CHỈ trong phiên
  (nến thứ 20 của phiên = 10:35 là nến tín hiệu sớm nhất). Biến thể 3c: 20 nến liên tục xuyên phiên (để thấy cách hiểu này có quan trọng không).
- Tín hiệu khi |lệch_t| / σ_t VỪA vượt ngưỡng (nến trước còn ≤ ngưỡng): lệch > 0 → bán, lệch < 0 → mua. Vào ở giá MỞ nến t+1.
  Đòi "vừa vượt" để sau khi bị stop không vào lại ngay trên cùng một nhịp lệch. Nhiều lệnh/ngày, không chồng lệnh.
- Stop = 1,5 × |lệch_t| tính từ giá vào. Mục tiêu = chạm VWAP: trong nến j dùng VWAP ở đóng nến j−1 (đã biết, không nhìn trước);
  chạm nếu thấp ≤ VWAP (lệnh bán) / cao ≥ VWAP (lệnh mua), khớp ở mức VWAP (lệnh giới hạn) hoặc giá mở nếu mở đã vượt qua VWAP.
  Cùng nến chạm cả stop lẫn VWAP → stop. Hết giờ: đóng nến 14:20.
  ps_lib.mo_phong chỉ nhận mục tiêu CỐ ĐỊNH, nên họ 3 dùng bộ khớp riêng `mo_phong_vwap` (chép quy tắc của ps_lib; có test đối chiếu).
  Biến thể 3d: thoát khi giá ĐÓNG nến cắt qua VWAP → thoát ở giá mở nến sau (dk_thoat của ps_lib, khớp kém thuận lợi hơn).
Họ 4
- khoảng trống = mở 9:00 / đóng cửa hôm trước (ATC) − 1; |khoảng trống| ≥ 0,5%.
  Bỏ phiên sau đáo hạn (đổi hợp đồng → khoảng trống giả), 22/05/2020 (ATC 21/05 hỏng), 21/07/2020 và 25/11/2026 (hôm trước là ngày nguồn thiếu dữ liệu).
- Giá mở 9:00 là giá khớp ATO, không đánh được ở đó → tín hiệu ở đóng nến 9:00, vào ở giá MỞ nến 9:05 (đúng khung chung).
- 4a (mặc định): đánh ngược khoảng trống, mục tiêu lấp 50% = mở 9:00 − 0,5 × (mở 9:00 − đóng hôm trước), không stop, thoát 11:25
  (= đóng nến 11:20, cùng quy ước "14:25" của khung). Nếu đóng nến 9:00 đã qua mức lấp 50% → không vào (đã lấp trước khi vào được).
- 4b (biến thể): đánh cùng chiều khoảng trống, không mục tiêu, không stop, thoát 11:25.
Holm trên 6 phép thử của 2 họ (p = placebo p giai đoạn kiểm, phí 0,5).
"""
import sys

import numpy as np
import pandas as pd

import ps_lib as P

V = P.so_vn
PHI = (0.3, 0.5, 0.6, 0.8)


# ======================================================== bộ khớp riêng họ 3 (mục tiêu thay đổi theo nến)
def mo_phong_vwap(nen, tin, muc, thoat_cuoi=P.THOAT_CUOI, mo_tot=True):
    """tin: DataFrame i, chieu, stop_d. muc: mảng n — mục tiêu dùng TRONG nến j là muc[j-1] (vd VWAP đóng nến j−1).
    mo_tot=True: nếu giá mở nến j (j > nến vào) đã qua mục tiêu theo chiều có lợi → khớp ở giá mở. Ở nến vào (j = v),
    nếu giá vào đã qua mục tiêu → thoát ngay ở giá vào (0 điểm thô, vẫn mất phí).
    mo_tot=False: khớp luôn ở mức mục tiêu (giống ps_lib) — chỉ dùng để test đối chiếu."""
    O, H, L, C = (nen[k].values for k in 'ohlc')
    IP, PH = nen.ip.values, nen.phut.values
    n = len(nen)
    cuoi = np.r_[np.where(np.diff(IP) != 0)[0], n - 1]
    cuoi_cua = np.repeat(cuoi, np.diff(np.r_[-1, cuoi]))
    ban_den = -1
    out = []
    for r in tin.sort_values('i', kind='stable').itertuples(index=False):
        i, ch = int(r.i), int(r.chieu)
        v = i + 1
        if v >= n or IP[v] != IP[i] or PH[v] + 5 > thoat_cuoi or v <= ban_den:
            continue
        gv = O[v]
        st = gv - ch * float(r.stop_d)
        j_end = v
        e = cuoi_cua[v]
        while j_end + 1 <= e and PH[j_end + 1] + 5 <= thoat_cuoi:
            j_end += 1
        gr = ly = jr = None
        if ch * (gv - st) <= 0:
            gr, ly, jr = gv, 'stop_ngay', v
        j = v
        while gr is None:
            mt = muc[j - 1]
            cham_st = (L[j] <= st) if ch > 0 else (H[j] >= st)
            cham_mt = (H[j] >= mt) if ch > 0 else (L[j] <= mt)
            if cham_st:
                gr = O[j] if (j > v and ((O[j] < st) if ch > 0 else (O[j] > st))) else st
                ly, jr = 'stop', j
                break
            if cham_mt:
                if mo_tot and ch * (O[j] - mt) >= 0:
                    gr = O[j]
                else:
                    gr = mt
                ly, jr = 'muc_tieu', j
                break
            if j == j_end:
                gr, ly, jr = C[j], 'het_gio', j
                break
            j += 1
        ban_den = jr
        out.append((nen.ngay.values[v], P.hm(PH[v]), P.hm(PH[jr]), ch, gv, gr, ch * (gr - gv), ly, v, jr))
    df = pd.DataFrame(out, columns=['ngay', 'vao', 'ra', 'chieu', 'gia_vao', 'gia_ra', 'diem_tho', 'ly_do', 'i_vao', 'i_ra'])
    df['ngay'] = pd.to_datetime(df.ngay)
    df['giai_doan'] = P.giai_doan(df.ngay)
    return df


def vwap_phien(nen):
    tp = (nen.h + nen.l + nen.c) / 3.0
    g = nen.ip
    return ((tp * nen.v).groupby(g).cumsum() / nen.v.groupby(g).cumsum()).values


def tin_hieu_vwap(nen, vw, nguong=2.0, xuyen_phien=False, so=20):
    lech = pd.Series(nen.c.values - vw)
    if xuyen_phien:
        sd = lech.rolling(so, min_periods=so).std()
    else:
        sd = lech.groupby(nen.ip.values).transform(lambda s: s.rolling(so, min_periods=so).std())
    z = (lech / sd).values
    zt = np.r_[np.nan, z[:-1]]
    cung = np.r_[False, nen.ip.values[1:] == nen.ip.values[:-1]]
    # nến trước (cùng phiên) còn ≤ ngưỡng; nến đầu có z trong phiên (không có nến trước có z) cũng tính là "vừa vượt"
    truoc_ok = ~(cung & (np.abs(zt) > nguong))
    ok = np.isfinite(z) & (np.abs(z) > nguong) & truoc_ok & (sd.values > 0)
    i = np.where(ok)[0]
    return pd.DataFrame({'i': i, 'chieu': -np.sign(lech.values[i]).astype(int), 'stop_d': 1.5 * np.abs(lech.values[i])})


# ======================================================== test bộ khớp riêng
def tu_kiem():
    rng = np.random.default_rng(7)
    nen, ph = P.nap('VN30F1M', '5m')
    nen = nen[nen.ip < 300].reset_index(drop=True)
    n = len(nen)
    loi = 0
    for lan in range(3):
        i = np.sort(rng.choice(n - 1, 400, replace=False))
        ch = rng.choice([-1, 1], 400)
        sd = rng.uniform(1, 8, 400)
        mtd = rng.uniform(1, 8, 400)
        tin = pd.DataFrame({'i': i, 'chieu': ch, 'stop_d': sd, 'muc_tieu_d': mtd})
        a = P.mo_phong(nen, tin, mot_lenh=True)
        # mục tiêu cố định cho từng lệnh: dựng mảng muc theo từng lệnh bằng cách chạy từng lệnh riêng
        rows = []
        for r in a.itertuples():
            k = np.where(i + 1 == r.i_vao)[0][0]
            muc = np.full(n, nen.o.values[r.i_vao] + ch[k] * mtd[k])
            b = mo_phong_vwap(nen, tin.iloc[[k]][['i', 'chieu', 'stop_d']], muc, mo_tot=False)
            rows.append(b.iloc[0])
        b = pd.DataFrame(rows)
        dg = np.abs(a.gia_ra.values - b.gia_ra.values).max()
        ly = (a.ly_do.values == b.ly_do.values).mean()
        ok = dg < 1e-9 and ly == 1.0 and (a.i_ra.values == b.i_ra.values).all()
        print(('OK   ' if ok else 'LỖI ') + 'khớp riêng = ps_lib.mo_phong khi mục tiêu cố định (lần %d, %d lệnh, lệch giá ra max %g)' % (lan, len(a), dg))
        loi += not ok
    # mục tiêu động: dùng mức của nến TRƯỚC
    g = [(1000.0, 1001.0, 999.0, 1000.0)] * 48
    df = []
    for k, (o, h, l, c) in enumerate(g):
        p = P.GIO_GD[k]
        df.append(dict(dt=pd.Timestamp('2026-01-05') + pd.Timedelta(minutes=p), ngay=pd.Timestamp('2026-01-05'), phut=p,
                       o=o, h=h, l=l, c=c, v=1.0, ip=0))
    df = pd.DataFrame(df)
    df.loc[5, ['o', 'h', 'l', 'c']] = (1000, 1003, 999.5, 1002.5)   # nến 5 chạm 1003
    muc = np.full(48, 1010.0)
    muc[4] = 1003.0          # mục tiêu dùng trong nến 5 = muc[4]
    t = pd.DataFrame({'i': [2], 'chieu': [1], 'stop_d': [5.0]})
    r = mo_phong_vwap(df, t, muc)
    ok = len(r) == 1 and r.i_ra[0] == 5 and r.gia_ra[0] == 1003 and r.ly_do[0] == 'muc_tieu'
    print(('OK   ' if ok else 'LỖI ') + 'mục tiêu trong nến j = muc[j−1]')
    loi += not ok
    muc[4] = 999.0           # giá mở nến 5 (1000) đã qua mục tiêu 999 → khớp ở giá mở 1000
    r = mo_phong_vwap(df, t, muc)
    ok = r.gia_ra[0] == 1000 and r.i_ra[0] == 5 and r.ly_do[0] == 'muc_tieu'
    print(('OK   ' if ok else 'LỖI ') + 'giá mở đã qua mục tiêu → khớp giá mở (lệnh giới hạn)')
    loi += not ok
    # tín hiệu VWAP không nhìn trước: đổi nến t+1 không đổi tín hiệu ở t
    nen2 = nen.copy()
    vw = vwap_phien(nen2)
    s1 = tin_hieu_vwap(nen2, vw)
    k = int(s1.i.iloc[10])
    nen2.loc[k + 1:, ['o', 'h', 'l', 'c']] *= 1.05
    s2 = tin_hieu_vwap(nen2, vwap_phien(nen2))
    ok = set(s1.i[s1.i <= k]) == set(s2.i[s2.i <= k])
    print(('OK   ' if ok else 'LỖI ') + 'tín hiệu VWAP đến nến t không đổi khi sửa giá sau t')
    loi += not ok
    sys.exit(1 if loi else 0)


if __name__ == '__main__' and '--test' in sys.argv:
    tu_kiem()

# ======================================================== chạy
nen, ph = P.nap('VN30F1M', '5m')
pk = ph[ph.index <= P.KIEM[1]]
vw = vwap_phien(nen)


def cat(l):
    return l[l.ngay <= P.KIEM[1]].reset_index(drop=True)


def ho3(nguong=2.0, xuyen=False, thoat_dong=False):
    tin = tin_hieu_vwap(nen, vw, nguong, xuyen)
    if not thoat_dong:
        return cat(mo_phong_vwap(nen, tin, vw))
    lech = nen.c.values - vw
    # thoát khi ĐÓNG nến đã về phía VWAP: mua → đóng ≥ VWAP; bán → đóng ≤ VWAP
    return cat(P.mo_phong(nen, tin, mot_lenh=True, dk_thoat=(lech >= 0, lech <= 0)))


# ---- họ 4
gap = ph.mo / ph.dong_truoc - 1
bo = ph.sau_dao_han.copy()
for d in ('2020-05-22', '2020-07-21', '2026-11-25'):
    if pd.Timestamp(d) in bo.index:
        bo[pd.Timestamp(d)] = True
i900 = nen.index[nen.phut == 9 * 60]
n900 = nen.loc[i900, ['ngay', 'c']].set_index('ngay')


def ho4(cung=False):
    ds = []
    for d in ph.index:
        g = gap[d]
        if not np.isfinite(g) or abs(g) < 0.005 or bo[d] or d not in n900.index:
            continue
        i = int(i900[n900.index.get_loc(d)])
        mo, dt_ = ph.mo[d], ph.dong_truoc[d]
        if cung:
            ds.append({'i': i, 'chieu': int(np.sign(g)), 'muc_tieu': np.nan, 'thoat': 11 * 60 + 25})
        else:
            mt = mo - 0.5 * (mo - dt_)
            c900 = nen.c.values[i]
            if (g > 0 and c900 <= mt) or (g < 0 and c900 >= mt):
                continue
            ds.append({'i': i, 'chieu': -int(np.sign(g)), 'muc_tieu': mt, 'thoat': 11 * 60 + 25})
    return cat(P.mo_phong(nen, pd.DataFrame(ds), mot_lenh=True, toi_da_ngay=1))


so_gap = int(((gap.abs() >= 0.005) & ~bo & (ph.index <= P.KIEM[1])).sum())
so_gap_da_lap = None

CL = [
    ('3a', 'VWAP 2× σ20 trong phiên, stop 1,5× lệch, thoát chạm VWAP (mặc định)', lambda: ho3(2.0)),
    ('3b', 'VWAP ngưỡng 2,5× (biến thể đặc tả)', lambda: ho3(2.5)),
    ('3c', 'VWAP 2×, σ 20 nến liên tục xuyên phiên (cách hiểu khác)', lambda: ho3(2.0, xuyen=True)),
    ('3d', 'VWAP 2×, thoát khi ĐÓNG nến qua VWAP → mở nến sau', lambda: ho3(2.0, thoat_dong=True)),
    ('4a', 'Khoảng trống ≥ 0,5%: đánh ngược, mục tiêu lấp 50%, thoát 11:25 (mặc định)', lambda: ho4(False)),
    ('4b', 'Khoảng trống ≥ 0,5%: đánh cùng chiều, thoát 11:25 (biến thể)', lambda: ho4(True)),
]

KQ = {}
for ma, ten, f in CL:
    l = f()
    KQ[ma] = (ten, l, {phi: P.danh_gia(l, pk, phi=phi) for phi in PHI})

ma_ds = [c[0] for c in CL]
p_kiem = np.array([KQ[m][2][0.5].loc['kiem', 'p_placebo'] for m in ma_ds], dtype=float)
p_holm = P.holm(p_kiem)

# placebo một phía: p nhỏ = tốt. Với chiến lược âm, báo thêm p "phía ngược" để thấy có phải lợi thế ĐẢO không.
print('# Họ 3 (quay về VWAP) và họ 4 (khoảng trống mở cửa) — kết quả\n')
print('Dữ liệu VN30F1M 5 phút, đánh giá %s → %s (học 08/2018–12/2022, kiểm 01/2023–11/2026). 1 HĐ, điểm. '
      'Holm trên %d phép thử của 2 họ này (p = placebo p giai đoạn kiểm, phí 0,5). Cách hiểu đặc tả: xem đầu m_vwap.py.\n'
      % (pk.index[0].date(), pk.index[-1].date(), len(ma_ds)))
print('Họ 4: %d phiên có |khoảng trống| ≥ 0,5%% (đã bỏ phiên sau đáo hạn và ngày dữ liệu hỏng).\n' % so_gap)
tom = []
for (ma, ten, f), hp in zip(CL, p_holm):
    _, l, B = KQ[ma]
    b5 = B[0.5]
    kl = P.ket_luan(b5, holm_p=hp)
    kl06 = P.ket_luan(B[0.6], holm_p=hp)
    print('## %s — %s\n' % (ma, ten))
    print('Lý do thoát: %s. Chiều: mua %d / bán %d. Giữ lệnh TB %s nến. Lệnh/phiên có lệnh: %s.\n' % (
        l.ly_do.value_counts().to_dict(), (l.chieu > 0).sum(), (l.chieu < 0).sum(),
        V((l.i_ra - l.i_vao + 1).mean(), 1), V(len(l) / max(l.ngay.nunique(), 1), 2)))
    print('**Phí 0,5 điểm**\n')
    print(P.in_bang(b5))
    for phi in (0.3, 0.6, 0.8):
        print('**Phí %s điểm (toàn bộ/học/kiểm)**\n' % V(phi, 1))
        print(P.in_bang(B[phi].loc[['toan_bo', 'hoc', 'kiem']]))
    dh = l.ngay.isin(ph.index[ph.dao_han])
    print('Ngày đáo hạn: %d lệnh, điểm thô TB %s (sau phí 0,5: %s); ngày thường: %d lệnh, điểm thô TB %s.' % (
        dh.sum(), V(l[dh].diem_tho.mean(), 2), V(l[dh].diem_tho.mean() - 0.5, 2), (~dh).sum(), V(l[~dh].diem_tho.mean(), 2)))
    rau = nen.rau_la.values
    dinh = np.array([bool(rau[a:b + 1].any()) for a, b in zip(l.i_vao, l.i_ra)], dtype=bool)
    print('Lệnh giữ qua nến râu lạ (rau_la): %d; bỏ các lệnh đó, điểm thô TB toàn bộ %s (gốc %s).' % (
        dinh.sum(), V(l[~dinh].diem_tho.mean(), 3), V(l.diem_tho.mean(), 3)))
    # placebo phía ngược (chiến lược đảo chiều có lợi thế không?) — chỉ để mô tả
    mv = (l.gia_ra - l.gia_vao).values[l.giai_doan.values == 'kiem']
    tk = (l.diem_tho.values[l.giai_doan.values == 'kiem']).sum()
    s = np.random.default_rng(1).choice([-1.0, 1.0], size=(1000, len(mv)))
    p_nguoc = (1 + ((s * mv).sum(axis=1) <= tk + 1e-9).sum()) / 1001
    print('Placebo phía ngược (kiểm, điểm thô): p = %s (nhỏ = chiến lược tệ hơn chiều ngẫu nhiên → đảo chiều có lợi thế thô).' % V(p_nguoc, 3))
    print('Holm p (phí 0,5) = %s. Quy tắc DAC-TA ở phí 0,5: %s. Ở phí 0,6: đánh được = %s.\n' % (
        V(hp, 3), {k: (bool(v) if not isinstance(v, str) else v) for k, v in kl.items()}, bool(kl06['danh_duoc'])))
    tom.append((ma, ten, b5, hp, kl))

print('## Tóm tắt (phí 0,5)\n')
print('| Mã | Chiến lược | Lệnh/năm | Học điểm/lệnh | Kiểm điểm/lệnh | Kiểm tổng | Kiểm Sharpe | Kiểm sụt | Hoà vốn học/kiểm | p placebo kiểm | Holm p | Năm dương | Bỏ 5 ngày (toàn bộ) | Đánh được |')
print('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|')
for ma, ten, b5, hp, kl in tom:
    h, k = b5.loc['hoc'], b5.loc['kiem']
    print('| %s | %s | %s | %s | %s | %s | %s | %s | %s / %s | %s | %s | %s | %s | %s |' % (
        ma, ten, V(b5.loc['toan_bo', 'lenh_nam'], 0), V(h.diem_lenh, 3), V(k.diem_lenh, 3), V(k.tong, 1), V(k.sharpe, 2), V(k.sut, 1),
        V(h.hoa_von, 3), V(k.hoa_von, 3), V(k.p_placebo, 3), V(hp, 3), kl['nam_duong'], V(b5.loc['toan_bo', 'bo5'], 1),
        'CÓ' if kl['danh_duoc'] else 'KHÔNG'))
print()
print('Theo năm (tổng điểm sau phí 0,5, trong ngoặc số lệnh):\n')
nams = [i for i in KQ['3a'][2][0.5].index if i.isdigit()]
print('| Mã | ' + ' | '.join(nams) + ' |\n|' + '---|' * (len(nams) + 1))
for ma in ma_ds:
    b = KQ[ma][2][0.5]
    print('| %s | ' % ma + ' | '.join('%s (%d)' % (V(b.loc[y, 'tong'], 0), b.loc[y, 'lenh']) for y in nams) + ' |')
