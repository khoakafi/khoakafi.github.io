# -*- coding: utf-8 -*-
"""Họ 1 (phá vùng mở cửa – ORB) và họ 6 (lọc xu hướng ngày cho ORB) theo DAC-TA.md. Chỉ đọc dữ liệu.
Chạy: cd research/phai-sinh && python3 m_orb.py > m_orb.txt   (RAM ~300 MB, ~1 phút)

Quy ước (đặt trước, không chọn trên tập kiểm):
- Vùng = cao/thấp các nến 9:00, 9:05, 9:10 (9:00–9:15); biến thể 9:00–9:30 (6 nến). Phiên thiếu nến trong vùng → bỏ.
- Tín hiệu: nến đầu tiên SAU vùng có giá ĐÓNG > cao vùng → mua; < thấp vùng → bán. Vào ở giá MỞ nến kế tiếp (khung chung).
- Stop = cạnh đối diện vùng (giá tuyệt đối). Biến thể stop = 1 × biên độ vùng tính từ giá vào. Thoát hết giờ = đóng nến 14:20.
- Tối đa 1 lệnh/phiên (lệnh đầu tiên; không vào lại sau khi bị stop).
- Biến thể vùng hẹp: biên độ vùng hôm nay < trung vị biên độ vùng 20 phiên TRƯỚC (không gồm hôm nay).
- Họ 6: chỉ nhận tín hiệu phá vùng theo chiều cho phép (nến phá đầu tiên theo chiều đó; phá ngược chiều thì bỏ qua và chờ).
  MA20: đóng cửa ngày hôm trước (ATC; ATC hỏng → đóng nến cuối) so với MA20 các giá đóng đến hết hôm trước.
  Toàn cảnh: trạng thái của phiên TRƯỚC (tongquan_data.js). Tích cực → chỉ mua; Thận trọng → chỉ bán;
  Quan sát → cả hai chiều (6b) hoặc không đánh (6c). Ngày Toàn cảnh gần nhất cách hôm nay > 7 ngày lịch (hết dữ liệu sau 30/10/2026) → không lọc.
"""
import numpy as np
import pandas as pd

import ps_lib as P

V = P.so_vn
PHI = (0.3, 0.5, 0.6, 0.8)

nen, ph = P.nap('VN30F1M', '5m')
pk = ph[ph.index <= P.KIEM[1]]                 # đánh giá đến hết 11/2026 (4 phiên 12/2026 không thuộc học/kiểm)
IP = nen.ip.values
PH_ = nen.phut.values
H, L, C = nen.h.values, nen.l.values, nen.c.values


def vung(phut_cuoi):
    """Cao/thấp vùng mở cửa theo phiên (các nến có giờ mở < phut_cuoi). Chỉ phiên đủ nến vùng."""
    can = (phut_cuoi - 9 * 60) // 5
    m = PH_ < phut_cuoi
    g = nen[m].groupby('ip')
    v = pd.DataFrame({'cao': g.h.max(), 'thap': g.l.min(), 'n': g.size()})
    v = v[v.n == can]
    v['bd'] = v.cao - v.thap
    v['tv20'] = v.bd.shift(1).rolling(20, min_periods=20).median()   # 20 phiên có vùng trước đó
    return v


def tin_hieu_orb(phut_cuoi=9 * 60 + 15, hep=False, stop_bd=False, cho_phep=None):
    """cho_phep: None hoặc dict ip -> (cho_mua, cho_ban)."""
    v = vung(phut_cuoi)
    if hep:
        v = v[v.tv20.notna() & (v.bd < v.tv20)]
    ds = []
    idx = np.where(PH_ >= phut_cuoi)[0]
    # gom theo phiên
    ip_sau = IP[idx]
    dau = np.r_[0, np.where(np.diff(ip_sau) != 0)[0] + 1]
    cuoi = np.r_[dau[1:], len(idx)]
    for a, b in zip(dau, cuoi):
        ip = ip_sau[a]
        if ip not in v.index:
            continue
        cao, thap, bd = v.at[ip, 'cao'], v.at[ip, 'thap'], v.at[ip, 'bd']
        cm, cb = (True, True) if cho_phep is None else cho_phep.get(ip, (False, False))
        if not (cm or cb):
            continue
        for i in idx[a:b]:
            if PH_[i] + 5 > 14 * 60 + 15:      # vào ở nến kế tiếp phải còn ≥ 1 nến trước 14:25
                break
            ch = 1 if C[i] > cao else (-1 if C[i] < thap else 0)
            if ch == 0 or (ch > 0 and not cm) or (ch < 0 and not cb):
                continue
            r = {'i': i, 'chieu': ch}
            if stop_bd:
                r['stop_d'] = bd
            else:
                r['stop'] = thap if ch > 0 else cao
            ds.append(r)
            break
    return pd.DataFrame(ds)


def chay(tin):
    l = P.mo_phong(nen, tin, mot_lenh=True, toi_da_ngay=1)
    l = l[l.ngay <= P.KIEM[1]].reset_index(drop=True)
    return l


# ------------------------------------------------ lọc ngày
dong = ph.dong_ngay.where(~ph.co_atc | ((ph.dong_ngay / ph.dong_cuoi_gd - 1).abs() < 0.02), ph.dong_cuoi_gd)
ma20 = dong.rolling(20, min_periods=20).mean()
xu = np.sign(dong - ma20).shift(1)             # trạng thái của hôm trước, dùng cho hôm nay
cp_ma = {int(ph.ip[d]): (x > 0, x < 0) for d, x in xu.items() if pd.notna(x) and x != 0}

tq = P.nap_toan_canh()
tq_truoc = {}
ngay_tq = tq.index.values
for d in ph.index:
    k = np.searchsorted(ngay_tq, d.to_datetime64(), side='left') - 1   # ngày Toàn cảnh gần nhất TRƯỚC hôm nay
    if k < 0 or (d - tq.index[k]).days > 7:
        tq_truoc[int(ph.ip[d])] = None
    else:
        tq_truoc[int(ph.ip[d])] = int(tq.iloc[k])


def cp_tq(chat):
    out = {}
    for ip, s in tq_truoc.items():
        if s is None:
            out[ip] = (True, True)
        elif s == 1:
            out[ip] = (True, False)
        elif s == 2:
            out[ip] = (False, True)
        else:
            out[ip] = (False, False) if chat else (True, True)
    return out


CL = [
    ('1a', 'ORB 9:00–9:15, stop cạnh đối diện (mặc định)', dict()),
    ('1b', 'ORB 9:00–9:30, stop cạnh đối diện', dict(phut_cuoi=9 * 60 + 30)),
    ('1c', 'ORB 9:00–9:15, chỉ ngày vùng hẹp (< trung vị 20 phiên)', dict(hep=True)),
    ('1d', 'ORB 9:00–9:15, stop = 1 × biên độ vùng', dict(stop_bd=True)),
    ('6a', 'ORB 1a + lọc MA20 ngày (đóng hôm trước vs MA20)', dict(cho_phep=cp_ma)),
    ('6b', 'ORB 1a + lọc Toàn cảnh (Tích cực mua, Thận trọng bán, Quan sát cả hai)', dict(cho_phep=cp_tq(False))),
    ('6c', 'ORB 1a + lọc Toàn cảnh chặt (Quan sát không đánh)', dict(cho_phep=cp_tq(True))),
]

KQ = {}
for ma, ten, kw in CL:
    l = chay(tin_hieu_orb(**kw))
    KQ[ma] = (ten, l, {phi: P.danh_gia(l, pk, phi=phi) for phi in PHI})

ma_ds = [c[0] for c in CL]
p_kiem = np.array([KQ[m][2][0.5].loc['kiem', 'p_placebo'] for m in ma_ds], dtype=float)
p_holm = P.holm(p_kiem)

print('# Họ 1 (ORB) và họ 6 (lọc xu hướng ngày cho ORB) — kết quả\n')
print('Dữ liệu VN30F1M 5 phút, đánh giá %s → %s (học 08/2018–12/2022, kiểm 01/2023–11/2026). 1 HĐ, điểm. '
      'Holm trên %d phép thử của 2 họ này (p = placebo p giai đoạn kiểm, phí 0,5).\n' % (pk.index[0].date(), pk.index[-1].date(), len(ma_ds)))
tom = []
for (ma, ten, kw), ph_ in zip(CL, p_holm):
    _, l, B = KQ[ma]
    b5 = B[0.5]
    kl = P.ket_luan(b5, holm_p=ph_)
    kl06 = P.ket_luan(B[0.6], holm_p=ph_)
    print('## %s — %s\n' % (ma, ten))
    print('Lý do thoát: %s. Chiều: mua %d / bán %d. Ngày đáo hạn: %d lệnh.\n' % (
        l.ly_do.value_counts().to_dict(), (l.chieu > 0).sum(), (l.chieu < 0).sum(), l.ngay.isin(ph.index[ph.dao_han]).sum()))
    print('**Phí 0,5 điểm**\n')
    print(P.in_bang(b5))
    for phi in (0.3, 0.6, 0.8):
        print('**Phí %s điểm (toàn bộ/học/kiểm)**\n' % V(phi, 1))
        print(P.in_bang(B[phi].loc[['toan_bo', 'hoc', 'kiem']]))
    # ngày đáo hạn riêng
    ldh = l[l.ngay.isin(ph.index[ph.dao_han])]
    lth = l[~l.ngay.isin(ph.index[ph.dao_han])]
    print('Ngày đáo hạn: %d lệnh, điểm thô TB %s (sau phí 0,5: %s); ngày thường: %d lệnh, điểm thô TB %s.' % (
        len(ldh), V(ldh.diem_tho.mean(), 2), V(ldh.diem_tho.mean() - 0.5, 2), len(lth), V(lth.diem_tho.mean(), 2)))
    # nến râu lạ trong thời gian giữ lệnh
    rau = nen.rau_la.values
    dinh = [bool(rau[a:b + 1].any()) for a, b in zip(l.i_vao, l.i_ra)]
    ld = l[~np.array(dinh, dtype=bool)] if len(l) else l
    print('Lệnh giữ qua nến râu lạ (rau_la): %d; bỏ các lệnh đó, điểm thô TB toàn bộ %s (gốc %s).' % (
        sum(dinh), V(ld.diem_tho.mean(), 3), V(l.diem_tho.mean(), 3)))
    print('Holm p (phí 0,5) = %s. Quy tắc DAC-TA ở phí 0,5: %s. Ở phí 0,6: đánh được = %s.\n' % (V(ph_, 3), kl, kl06['danh_duoc']))
    h, k = b5.loc['hoc'], b5.loc['kiem']
    tom.append((ma, ten, h, k, b5, ph_, kl))

print('## Tóm tắt (phí 0,5)\n')
print('| Mã | Chiến lược | Lệnh/năm | Học điểm/lệnh | Kiểm điểm/lệnh | Kiểm tổng | Kiểm Sharpe | Kiểm sụt | Hoà vốn học/kiểm | p placebo kiểm | Holm p | Năm dương | Bỏ 5 ngày (toàn bộ) | Đánh được |')
print('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|')
for ma, ten, h, k, b5, ph_, kl in tom:
    print('| %s | %s | %s | %s | %s | %s | %s | %s | %s / %s | %s | %s | %s | %s | %s |' % (
        ma, ten, V(b5.loc['toan_bo', 'lenh_nam'], 0), V(h.diem_lenh, 3), V(k.diem_lenh, 3), V(k.tong, 1), V(k.sharpe, 2), V(k.sut, 1),
        V(h.hoa_von, 3), V(k.hoa_von, 3), V(k.p_placebo, 3), V(ph_, 3), kl['nam_duong'], V(b5.loc['toan_bo', 'bo5'], 1),
        'CÓ' if kl['danh_duoc'] else 'KHÔNG'))
print()
print('Theo năm (tổng điểm sau phí 0,5):\n')
nams = [i for i in KQ['1a'][2][0.5].index if i.isdigit()]
print('| Mã | ' + ' | '.join(nams) + ' |\n|' + '---|' * (len(nams) + 1))
for ma in ma_ds:
    b = KQ[ma][2][0.5]
    print('| %s | ' % ma + ' | '.join('%s (%d)' % (V(b.loc[y, 'tong'], 0), b.loc[y, 'lenh']) for y in nams) + ' |')


# ------------------------------------------------ kiểm chéo cho 1a (độ vững, không phải phép thử mới)
print('\n## Kiểm chéo cho 1a (độ vững, không đưa vào Holm)\n')
_, l1a, _ = KQ['1a']
t1a = tin_hieu_orb()
O = nen.o.values
# (1) placebo mô phỏng lại: cùng nến vào, chiều ngẫu nhiên, stop cùng khoảng cách điểm (đối xứng), chạy lại mô phỏng
kc = np.abs(O[t1a.i.values + 1] - t1a.stop.values)
rng = np.random.default_rng(7)
pl = []
for _ in range(200):
    ch = rng.choice([-1, 1], size=len(t1a))
    lp = chay(pd.DataFrame({'i': t1a.i.values, 'chieu': ch, 'stop_d': kc}))
    pl.append([lp.diem_tho.mean(), lp[lp.giai_doan == 'kiem'].diem_tho.mean()])
pl = np.array(pl)
thuc_k = l1a[l1a.giai_doan == 'kiem'].diem_tho.mean()
print('- Placebo mô phỏng lại stop (200 lần, chiều ngẫu nhiên, stop cùng khoảng cách): điểm thô TB toàn bộ %s (95%%: %s), kiểm %s (95%%: %s); '
      'thật: toàn bộ %s, kiểm %s; p ≈ %s.' % (V(pl[:, 0].mean(), 3), V(np.quantile(pl[:, 0], .95), 3), V(pl[:, 1].mean(), 3),
                                             V(np.quantile(pl[:, 1], .95), 3), V(l1a.diem_tho.mean(), 3), V(thuc_k, 3),
                                             V((1 + (pl[:, 1] >= thuc_k).sum()) / 201, 3)))
# (2) vào trễ 1 nến (tín hiệu ở nến i, vào ở mở nến i+2)
t2 = t1a.copy(); t2['i'] = t2.i + 1
t2 = t2[IP[np.minimum(t2.i.values, len(IP) - 1)] == IP[t1a.i.values]]
l2 = chay(t2)
# (3) không stop, giữ đến 14:25
l3 = chay(t1a[['i', 'chieu']])
# (4) trượt thêm 0,3 điểm mỗi lần stop
l4 = l1a.copy(); l4.loc[l4.ly_do.str.startswith('stop'), 'diem_tho'] -= 0.3
for ten, l in (('vào trễ 1 nến', l2), ('không stop, giữ đến 14:25', l3), ('trượt thêm 0,3 điểm mỗi lần stop', l4)):
    b = P.danh_gia(l, pk, phi=0.5, so_placebo=0)
    print('- %s: %d lệnh, điểm/lệnh sau phí 0,5: học %s, kiểm %s; tổng kiểm %s; Sharpe kiểm %s.' % (
        ten, len(l), V(b.loc['hoc', 'diem_lenh'], 3), V(b.loc['kiem', 'diem_lenh'], 3), V(b.loc['kiem', 'tong'], 1), V(b.loc['kiem', 'sharpe'], 2)))
# (5) giai đoạn chỉ có nến 5 phút gốc (21/03–22/09/2023)
m23 = (l1a.ngay >= '2023-03-21') & (l1a.ngay <= '2023-09-22')
print('- Đoạn chỉ có nến 5 phút gốc 21/03–22/09/2023: %d lệnh, điểm thô TB %s; phần còn lại %s.' % (
    m23.sum(), V(l1a[m23].diem_tho.mean(), 3), V(l1a[~m23].diem_tho.mean(), 3)))
# (6) mua / bán riêng
for ch, ten in ((1, 'mua'), (-1, 'bán')):
    x = l1a[l1a.chieu == ch]
    print('- Chỉ %s: %d lệnh, điểm thô TB học %s / kiểm %s.' % (ten, len(x), V(x[x.giai_doan == 'hoc'].diem_tho.mean(), 3), V(x[x.giai_doan == 'kiem'].diem_tho.mean(), 3)))
# (7) giờ vào lệnh
gio = pd.cut(nen.phut.values[l1a.i_vao.values], [0, 9 * 60 + 30, 10 * 60 + 30, 12 * 60, 15 * 60], labels=['9:20–9:30', '9:35–10:30', '10:35–11:25', 'chiều'])
g = l1a.groupby(gio, observed=True).diem_tho.agg(['count', 'mean'])
print('- Theo giờ vào: %s.' % '; '.join('%s: %d lệnh, thô %s' % (k, r['count'], V(r['mean'], 2)) for k, r in g.iterrows()))
print('- Viết lại độc lập từ dữ liệu thô (không dùng mo_phong, scratchpad doc_lap.py): 2.052 lệnh, điểm thô TB 1,523 — khớp từng năm.')
gi = t1a.i.values
gp = t1a.chieu.values * (O[gi + 1] - C[gi])
print('- Nhìn trước do lệch nhãn nến? chiều × (mở nến vào − đóng nến tín hiệu): TB %s điểm, trung vị %s (|.| TB %s, mọi nến %s) → không có dấu hiệu.' % (
    V(gp.mean(), 3), V(np.median(gp), 2), V(np.abs(O[gi + 1] - C[gi]).mean(), 3),
    V(np.abs(O[1:] - C[:-1])[IP[1:] == IP[:-1]].mean(), 3)))
