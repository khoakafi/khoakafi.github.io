# -*- coding: utf-8 -*-
"""Họ 5 — chênh lệch phái sinh – chỉ số (basis) theo DAC-TA.md. Chỉ đọc dữ liệu, không sửa ps_lib.
Chạy: cd research/phai-sinh && python3 m_basis.py > m_basis.txt   (RAM ~600 MB, ~1–2 phút)

Cách hiểu đặc tả (đặt TRƯỚC khi chạy, không chọn trên tập kiểm):
- basis của nến 5 phút t = giá F1M − VN30 ở CÙNG PHÚT: lấy phút cuối cùng trong nến t mà F1M có khớp (nến 1 phút), trừ giá đóng
  VN30 1 phút ở đúng phút đó (VN30 thiếu phút đó thì lấy phút VN30 gần nhất trước nó trong cùng nến).
  Không có nến 1 phút (F1M 21/03–22/09/2023, hoặc VN30 thiếu cả nến) → dùng giá đóng nến 5 phút của cả hai (dự phòng).
- Chỉ dùng khung 9:15 → 14:20 (VN30 khớp liên tục từ 9:15; 9:00–9:10 chỉ số đứng giá). Phiên VN30 không có dữ liệu → không có basis, không giao dịch.
- z của nến (phiên d, khung k) = (basis_dk − TB) / ĐLC, với TB, ĐLC (ddof=1) của basis ở CÙNG khung k trong 20 phiên có basis LIỀN TRƯỚC
  (không gồm phiên d → không nhìn trước). Cần đủ 20 phiên.
- Tín hiệu ở giá đóng nến t: z ≤ −2 → mua F1M; z ≥ +2 → bán. Vào ở giá MỞ nến t+1. Không stop (đặc tả không có).
  Thoát khi ở giá đóng nến j có |z_j| < 0,5 → thoát ở giá mở nến j+1; hoặc hết giờ (đóng nến 14:20). Nhiều lệnh/ngày, không chồng lệnh.
- Đặc tả không ghi biến thể cho họ 5. Hai biến thể dưới đây là của bản chạy này (đặt trước, ghi vào cảnh báo):
  5b: ngưỡng ±2,5 (như biến thể họ 3).
  5c: cửa sổ 20 phiên chỉ lấy phiên CÙNG HỢP ĐỒNG (từ phiên sau đáo hạn trước đến ngày đáo hạn), cần ≥ 5 phiên — vì basis của hợp đồng mới
      nhảy mức sau đáo hạn, cửa sổ 20 phiên xuyên đáo hạn sẽ cho z cực đoan giả.
- Holm trên 3 phép thử của họ 5 (p = placebo p giai đoạn kiểm, phí 0,5).
"""
import numpy as np
import pandas as pd

import ps_lib as P

V = P.so_vn
PHI = (0.3, 0.5, 0.6, 0.8)
K0 = 3  # khung 9:15

nen, ph = P.nap('VN30F1M', '5m')
pk = ph[ph.index <= P.KIEM[1]]

# ------------------------------------------------ basis cùng phút
f1 = P.nap_tho('VN30F1M', '1m')
v1 = P.nap_tho('VN30', '1m')
f1['b'] = f1.dt.dt.floor('5min')
v1['b'] = v1.dt.dt.floor('5min')
fl = f1.groupby('b').tail(1)[['b', 'dt', 'c']].sort_values('dt')
vv = v1[['b', 'dt', 'c']].sort_values('dt').rename(columns={'c': 'ci', 'b': 'bi', 'dt': 'dti'})
m = pd.merge_asof(fl, vv, left_on='dt', right_on='dti', direction='backward')
m = m[m.bi == m.b]
b1 = pd.Series((m.c - m.ci).values, index=m.b.values)
del f1, v1, fl, vv, m

v5 = P.nap_tho('VN30', '5m').set_index('dt').c
nen_dt = nen.dt.values
basis = pd.Series(b1.reindex(nen_dt).values, index=nen.index)
nguon = np.where(basis.notna(), '1m', '')
b5 = nen.c.values - v5.reindex(nen_dt).values
dung5 = basis.isna().values & np.isfinite(b5)
basis[dung5] = b5[dung5]
nguon[dung5] = '5m'
basis[nen.k.values < K0] = np.nan
nguon[nen.k.values < K0] = ''
nen['basis'] = basis.values

# bảng phiên × khung
tb = nen[nen.k >= K0].pivot(index='ngay', columns='k', values='basis')
tb = tb[tb.notna().sum(axis=1) > 0]   # phiên có VN30


def z_mat(cung_hd=False):
    if not cung_hd:
        mu = tb.rolling(20, min_periods=20).mean().shift(1)
        sd = tb.rolling(20, min_periods=20).std().shift(1)
    else:
        dh = ph.dao_han.reindex(tb.index).fillna(False).values
        hd = np.r_[0, np.cumsum(dh[:-1])]        # ngày đáo hạn thuộc hợp đồng cũ; phiên sau sang hợp đồng mới
        g = tb.groupby(hd)
        mu = g.transform(lambda s: s.rolling(20, min_periods=5).mean().shift(1))
        sd = g.transform(lambda s: s.rolling(20, min_periods=5).std().shift(1))
    z = (tb - mu) / sd.where(sd > 0)
    zl = z.stack().rename('z').reset_index()
    out = nen[['ngay', 'k']].merge(zl, on=['ngay', 'k'], how='left').z.values
    return out


def cat(l):
    return l[l.ngay <= P.KIEM[1]].reset_index(drop=True)


def ho5(z, nguong=2.0, thoat=0.5):
    i = np.where(np.isfinite(z) & (np.abs(z) >= nguong))[0]
    tin = pd.DataFrame({'i': i, 'chieu': -np.sign(z[i]).astype(int)})
    dk = np.isfinite(z) & (np.abs(z) < thoat)
    return cat(P.mo_phong(nen, tin, mot_lenh=True, dk_thoat=dk)), tin


Z = {'a': z_mat(False), 'c': z_mat(True)}

CL = [
    ('5a', 'Basis z 20 phiên cùng khung, ±2 vào, |z|<0,5 thoát (mặc định)', lambda: ho5(Z['a'], 2.0)),
    ('5b', 'Basis z ngưỡng ±2,5 (biến thể)', lambda: ho5(Z['a'], 2.5)),
    ('5c', 'Basis z, cửa sổ chỉ phiên cùng hợp đồng (≥5 phiên) (biến thể)', lambda: ho5(Z['c'], 2.0)),
]

KQ = {}
for ma, ten, f in CL:
    l, tin = f()
    KQ[ma] = (ten, l, {phi: P.danh_gia(l, pk, phi=phi) for phi in PHI}, tin)

ma_ds = [c[0] for c in CL]
p_kiem = np.array([KQ[x][2][0.5].loc['kiem', 'p_placebo'] for x in ma_ds], dtype=float)
p_holm = P.holm(p_kiem)

# ------------------------------------------------ in
co_b = nen[(nen.k >= K0) & nen.basis.notna()]
print('# Họ 5 (chênh lệch F1M − VN30, z-score 20 phiên cùng khung giờ) — kết quả\n')
print('Dữ liệu VN30F1M 5 phút giao dịch, basis từ %s; đánh giá trên lịch phiên F1M %s → %s (học 08/2018–12/2022, kiểm 01/2023–11/2026; '
      'trước 05/2020 không có VN30 nên không có lệnh — số lệnh/năm giai đoạn học tính trên cả 2018–2019 không lệnh). 1 HĐ, điểm. '
      'Holm trên %d phép thử của họ 5 (p = placebo p kiểm, phí 0,5). Cách hiểu đặc tả: xem đầu m_basis.py.\n'
      % (co_b.ngay.min().date(), pk.index[0].date(), pk.index[-1].date(), len(ma_ds)))
ng = pd.Series(nguon[(nen.k.values >= K0)])
print('Nguồn basis (khung 9:15–14:20): khớp phút 1m %d nến, dự phòng 5m %d nến, không có %d nến. Phiên có basis: %d / %d phiên F1M từ 11/05/2020.\n' % (
    (ng == '1m').sum(), (ng == '5m').sum(), (ng == '').sum() - int((nen[(nen.k >= K0)].ngay < pd.Timestamp('2020-05-11')).sum()),
    len(tb), int((ph.index >= pd.Timestamp('2020-05-11')).sum())))
# mô tả basis
bd = co_b.groupby('ngay').basis.median()
print('Basis trung vị theo năm (điểm): %s. ĐLC thay đổi trong phiên (trung vị theo phiên): %s điểm.\n' % (
    ', '.join('%d: %s' % (y, V(s.median(), 2)) for y, s in bd.groupby(bd.index.year)),
    V(co_b.groupby('ngay').basis.std().median(), 2)))
# kiểm khớp 1m vs 5m ở đoạn có cả hai
j = nen[(np.array(nguon) == '1m')]
b5j = b5[j.index]
d = np.abs(j.basis.values - b5j)
d = d[np.isfinite(d)]
print('Đối chiếu basis khớp phút với basis đóng nến 5 phút (cùng nến): lệch trung vị %s, 95%% ≤ %s điểm.\n' % (V(np.median(d), 2), V(np.quantile(d, .95), 2)))

tom = []
for (ma, ten, f), hp in zip(CL, p_holm):
    _, l, B, tin = KQ[ma]
    b05 = B[0.5]
    kl = P.ket_luan(b05, holm_p=hp)
    kl06 = P.ket_luan(B[0.6], holm_p=hp)
    print('## %s — %s\n' % (ma, ten))
    print('Lý do thoát: %s. Chiều: mua %d / bán %d. Giữ lệnh TB %s nến. Lệnh/phiên có lệnh: %s. Phiên có lệnh: %d.\n' % (
        l.ly_do.value_counts().to_dict(), (l.chieu > 0).sum(), (l.chieu < 0).sum(),
        V((l.i_ra - l.i_vao + 1).mean(), 1), V(len(l) / max(l.ngay.nunique(), 1), 2), l.ngay.nunique()))
    print('**Phí 0,5 điểm**\n')
    print(P.in_bang(b05))
    for phi in (0.3, 0.6, 0.8):
        print('**Phí %s điểm (toàn bộ/học/kiểm)**\n' % V(phi, 1))
        print(P.in_bang(B[phi].loc[['toan_bo', 'hoc', 'kiem']]))
    for ch, tn in ((1, 'mua'), (-1, 'bán')):
        x = l[l.chieu == ch]
        print('Chiều %s: %d lệnh, điểm thô TB học %s / kiểm %s.' % (tn, len(x), V(x[x.giai_doan == 'hoc'].diem_tho.mean(), 3),
                                                                     V(x[x.giai_doan == 'kiem'].diem_tho.mean(), 3)))
    dh = l.ngay.isin(ph.index[ph.dao_han])
    sdh = l.ngay.isin(ph.index[ph.sau_dao_han])
    thg = ~dh & ~sdh
    print('Ngày đáo hạn: %d lệnh, điểm thô TB %s; phiên sau đáo hạn: %d lệnh, %s; ngày thường: %d lệnh, %s.' % (
        dh.sum(), V(l[dh].diem_tho.mean(), 2), sdh.sum(), V(l[sdh].diem_tho.mean(), 2), thg.sum(), V(l[thg].diem_tho.mean(), 2)))
    rau = nen.rau_la.values
    dinh = np.array([bool(rau[a:b + 1].any()) for a, b in zip(l.i_vao, l.i_ra)], dtype=bool)
    print('Lệnh giữ qua nến râu lạ (rau_la): %d; bỏ các lệnh đó, điểm thô TB toàn bộ %s (gốc %s).' % (
        dinh.sum(), V(l[~dinh].diem_tho.mean(), 3), V(l.diem_tho.mean(), 3)))
    n5 = np.array(nguon)[tin.i.values] if len(tin) else np.array([])
    l5 = np.isin(l.i_vao.values - 1, tin.i.values[n5 == '5m'])
    print('Lệnh có tín hiệu từ basis dự phòng 5m: %d; điểm thô TB %s.' % (l5.sum(), V(l[l5].diem_tho.mean(), 3)))
    mv = (l.gia_ra - l.gia_vao).values[l.giai_doan.values == 'kiem']
    tk = (l.diem_tho.values[l.giai_doan.values == 'kiem']).sum()
    s = np.random.default_rng(1).choice([-1.0, 1.0], size=(1000, len(mv)))
    p_nguoc = (1 + ((s * mv).sum(axis=1) <= tk + 1e-9).sum()) / 1001
    print('Placebo phía ngược (kiểm, điểm thô): p = %s (nhỏ = tệ hơn chiều ngẫu nhiên → đánh ngược có lợi thế thô).' % V(p_nguoc, 3))
    print('Holm p (phí 0,5) = %s. Quy tắc DAC-TA ở phí 0,5: %s. Ở phí 0,6: đánh được = %s.\n' % (
        V(hp, 3), {k: (bool(v) if not isinstance(v, str) else v) for k, v in kl.items()}, bool(kl06['danh_duoc'])))
    tom.append((ma, ten, b05, hp, kl))

print('## Tóm tắt (phí 0,5)\n')
print('| Mã | Chiến lược | Lệnh/năm (từ 2020) | Học điểm/lệnh | Kiểm điểm/lệnh | Kiểm tổng | Kiểm Sharpe | Kiểm sụt | Hoà vốn học/kiểm | p placebo kiểm | Holm p | Năm dương | Bỏ 5 ngày (toàn bộ) | Đánh được |')
print('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|')
for ma, ten, b05, hp, kl in tom:
    h, k = b05.loc['hoc'], b05.loc['kiem']
    l = KQ[ma][1]
    ln = len(l) / (len(pk[pk.index >= pd.Timestamp('2020-05-11')]) / 250)
    print('| %s | %s | %s | %s | %s | %s | %s | %s | %s / %s | %s | %s | %s | %s | %s |' % (
        ma, ten, V(ln, 0), V(h.diem_lenh, 3), V(k.diem_lenh, 3), V(k.tong, 1), V(k.sharpe, 2), V(k.sut, 1),
        V(h.hoa_von, 3), V(k.hoa_von, 3), V(k.p_placebo, 3), V(hp, 3), kl['nam_duong'], V(b05.loc['toan_bo', 'bo5'], 1),
        'CÓ' if kl['danh_duoc'] else 'KHÔNG'))
print()
print('Theo năm (tổng điểm sau phí 0,5, trong ngoặc số lệnh):\n')
nams = [i for i in KQ['5a'][2][0.5].index if i.isdigit() and int(i) >= 2020]
print('| Mã | ' + ' | '.join(nams) + ' |\n|' + '---|' * (len(nams) + 1))
for ma in ma_ds:
    b = KQ[ma][2][0.5]
    print('| %s | ' % ma + ' | '.join('%s (%d)' % (V(b.loc[y, 'tong'], 0), b.loc[y, 'lenh']) for y in nams) + ' |')
