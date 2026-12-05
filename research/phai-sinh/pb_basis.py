# -*- coding: utf-8 -*-
"""PHẢN BIỆN ĐỘC LẬP họ 5 (basis F1M − VN30). Không dùng ps_lib / m_basis: tự nạp dữ liệu, tự tính z, tự khớp lệnh.
Chạy: cd research/phai-sinh && python3 pb_basis.py > pb_basis.txt

Khác biệt cố ý so với m_basis.py (để thử độ vững, không phải để chọn):
- basis = đóng nến 5 phút F1M − đóng nến 5 phút VN30 (file 5m của cả hai; m_basis dùng khớp phút 1m, đã báo lệch 95% ≤ 0,00).
- cửa sổ z: 20 phiên gần nhất CÓ basis ở đúng khung đó (bỏ NaN theo từng khung), không gồm phiên hiện tại.
Khớp lệnh: tín hiệu ở đóng nến t → vào ở MỞ nến giao dịch kế tiếp cùng phiên (thiếu nến thì nến kế nữa; tín hiệu 11:25 → 13:00).
Thoát: đóng nến j có |z| < 0,5 → mở nến kế tiếp; không thì đóng nến 14:20 (kết thúc 14:25). Không chồng lệnh, nhiều lệnh/ngày.
"""
import gzip
import json
import sys

import numpy as np
import pandas as pd

D = '/home/user/khoakafi.github.io/data/phai-sinh/'
SLOTS = [9 * 60 + 5 * i for i in range(30)] + [13 * 60 + 5 * i for i in range(18)]   # 48 khung
SI = {p: i for i, p in enumerate(SLOTS)}
K0 = 3                       # 9:15
LAST = 46                    # nến 14:20 (đóng lúc 14:25); nến 47 = 14:25 không được giữ/vào
HOC = (pd.Timestamp('2018-08-01'), pd.Timestamp('2022-12-31'))
KIEM = (pd.Timestamp('2023-01-01'), pd.Timestamp('2026-11-30'))


def vn(x, nd=2):
    if x is None or (isinstance(x, float) and not np.isfinite(x)):
        return '–'
    s = ('%.' + str(nd) + 'f') % x
    a, _, b = s.partition('.')
    neg = a.startswith('-')
    a = a.lstrip('-')
    a = '{:,}'.format(int(a)).replace(',', '.')
    return ('−' if neg else '') + a + ((',' + b) if b else '')


def load(n):
    d = json.load(gzip.open(D + n))
    df = pd.DataFrame({k: np.asarray(d[k], float) for k in 'ohlc'})
    dt = pd.to_datetime(np.asarray(d['t'], 'int64'), unit='s') + pd.Timedelta(hours=7)
    df['day'] = dt.normalize()
    df['m'] = dt.hour * 60 + dt.minute
    df = df[df.m.isin(SI)]
    df['k'] = df.m.map(SI).astype(int)
    return df


f = load('VN30F1M_5m.json.gz')
v = load('VN30_5m.json.gz')
days = pd.DatetimeIndex(sorted(f.day.unique()))
nd = len(days)
di = pd.Series(np.arange(nd), index=days)


def mat(df, col):
    M = np.full((nd, 48), np.nan)
    df = df[df.day.isin(days)]
    M[di[df.day].values, df.k.values] = df[col].values
    return M


O, C = mat(f, 'o'), mat(f, 'c')
VC = mat(v, 'c')
B = C - VC
B[:, :K0] = np.nan

# ngày đáo hạn: thứ Năm tuần 3, nghỉ thì ngày giao dịch liền trước (lịch thêm 4 ngày thiếu dữ liệu đã biết)
cal = days.union(pd.DatetimeIndex(['2020-07-16', '2020-07-17', '2020-07-20', '2026-11-24']))
exp = []
for y in range(2018, 2027):
    for mth in range(1, 13):
        d0 = pd.Timestamp(y, mth, 1)
        d3 = d0 + pd.Timedelta(days=(3 - d0.weekday()) % 7 + 14)
        c = cal[cal <= d3]
        if len(c) and d3 >= cal[0] and d3 <= cal[-1]:
            exp.append(c[-1])
exp = pd.DatetimeIndex(sorted(set(exp)))
is_exp = days.isin(exp)
contract = np.r_[0, np.cumsum(is_exp[:-1])]          # ngày đáo hạn thuộc HĐ cũ
after_exp = np.r_[False, is_exp[:-1]]


def zmat(same_contract=False, win=20, minp=20):
    Z = np.full_like(B, np.nan)
    for k in range(K0, 48):
        col = B[:, k]
        ok = np.where(np.isfinite(col))[0]
        for jj, r in enumerate(ok):
            prev = ok[max(0, jj - win):jj]
            if same_contract:
                prev = prev[contract[prev] == contract[r]]
            if len(prev) < minp:
                continue
            x = col[prev]
            s = x.std(ddof=1)
            if s > 0:
                Z[r, k] = (col[r] - x.mean()) / s
    return Z


def run_rest(Z, r, start_k, avail, th, ex, delay, no_lunch_entry, only_long):
    """Quét tín hiệu từ đóng nến start_k (nến lệnh trước vừa thoát ở mở/đóng) trở đi trong phiên r."""
    out = []
    ks = avail[avail >= start_k]
    i = 0
    while i < len(ks):
        k = ks[i]
        z = Z[r, k]
        i += 1
        if not np.isfinite(z) or abs(z) < th:
            continue
        d = -int(np.sign(z))
        if only_long and d < 0:
            continue
        later = avail[avail > k]
        if len(later) <= delay:
            continue
        ent = later[delay]
        if (no_lunch_entry and k <= 29 and ent >= 30) or ent > LAST:
            continue
        pin = O[r, ent]
        done = None
        for k2 in avail[avail >= ent]:
            z2 = Z[r, k2]
            if k2 >= avail[-1] or k2 == LAST:
                done = (r, d, ent, k2, pin, C[r, k2], 'het_gio')
                break
            if np.isfinite(z2) and abs(z2) < ex:
                nxt = avail[avail > k2][0]
                done = (r, d, ent, nxt, pin, O[r, nxt], 'z')
                break
        out.append(done)
        # lệnh thoát ở MỞ nến nxt (why z) → tín hiệu mới từ ĐÓNG nến nxt; hết giờ → hết phiên
        if done[6] == 'het_gio':
            break
        ks = avail[avail >= done[3]]
        i = 0
    return out


def run2(Z, **kw):
    """Bản gọn: mỗi phiên quét từ đầu bằng run_rest (tránh lặp code của run)."""
    out = []
    for r in range(nd):
        avail = np.where(np.isfinite(O[r]) & np.isfinite(C[r]))[0]
        avail = avail[avail <= LAST]
        if len(avail) == 0 or not np.isfinite(Z[r]).any():
            continue
        out += run_rest(Z, r, avail[0], avail, kw.get('th', 2.0), kw.get('ex', 0.5), kw.get('delay', 0),
                        kw.get('no_lunch_entry', False), kw.get('only_long', False))
    L = pd.DataFrame(out, columns=['r', 'dir', 'k_in', 'k_out', 'p_in', 'p_out', 'why'])
    L['day'] = days[L.r.values]
    L['raw'] = L['dir'] * (L.p_out - L.p_in)
    L['per'] = np.where(L.day <= HOC[1], 'hoc', np.where((L.day >= KIEM[0]) & (L.day <= KIEM[1]), 'kiem', 'ngoai'))
    return L


# đường cơ sở "cùng giờ vào/ra, ngày khác cùng năm": TB của (giá ra − giá vào) theo khung, trên mọi phiên cùng năm
yrs = days.year.values


def baseline(L):
    bl = np.zeros(len(L))
    for y in np.unique(yrs):
        rows = np.where(yrs == y)[0]
        sel = np.where(yrs[L.r.values] == y)[0]
        for i in sel:
            a, b, w = L.k_in.values[i], L.k_out.values[i], L.why.values[i]
            ex = C[rows, b] if w == 'het_gio' else O[rows, b]
            bl[i] = np.nanmean(ex - O[rows, a])
    return bl


def stats(L, phi, per, rng, nplac=2000):
    x = L[L.per == per] if per != 'all' else L[L.per != 'ngoai']
    n = len(x)
    if n == 0:
        return {}
    net = x.raw.values - phi
    tot = net.sum()
    dd = x.assign(net=net).groupby('day').net.sum()
    cum = dd.cumsum()
    mdd = (cum - np.maximum.accumulate(np.r_[0, cum.values])[1:]).min()
    # Sharpe trên mọi phiên của giai đoạn (ngày không lệnh = 0)
    if per == 'hoc':
        alld = days[(days >= pd.Timestamp('2020-05-11')) & (days <= HOC[1])]
    elif per == 'kiem':
        alld = days[(days >= KIEM[0]) & (days <= KIEM[1])]
    else:
        alld = days[(days >= pd.Timestamp('2020-05-11')) & (days <= KIEM[1])]
    full = dd.reindex(alld, fill_value=0.0)
    sh = full.mean() / full.std() * np.sqrt(250)
    bo5 = tot - np.sort(dd.values)[::-1][:5].sum()
    mv = x.raw.values
    # placebo A: dấu ngẫu nhiên ±1
    s = rng.choice([-1.0, 1.0], size=(nplac, n))
    pA = (1 + ((s * np.abs(mv)) .sum(1) >= mv.sum() - 1e-9).sum()) / (nplac + 1)
    # placebo B: hoán vị chiều (giữ số lệnh mua/bán) — trung lập phần trôi giá chỉ khi... giữ cấu trúc nghiêng mua
    dirs = x['dir'].values
    mvu = mv * dirs                      # biến động giá theo chiều mua
    perm = np.array([rng.permutation(dirs) for _ in range(nplac)])
    pB = (1 + ((perm * mvu).sum(1) >= mv.sum() - 1e-9).sum()) / (nplac + 1)
    # placebo C: trừ đường cơ sở cùng khung giờ cùng năm (trôi giá trong phiên)
    adj = mv - dirs * x.bl.values
    return dict(n=n, per_trade=net.mean(), raw=mv.mean(), tot=tot, sharpe=sh, mdd=mdd, bo5=bo5, be=mv.mean(),
                pA=pA, pB=pB, adj=adj.mean(), adj_t=adj.mean() / adj.std(ddof=1) * np.sqrt(n),
                win=(net > 0).mean() * 100)


def holm(p):
    p = np.asarray(p, float)
    o = np.argsort(p)
    m = len(p)
    adj = np.empty(m)
    run_ = 0
    for i, j in enumerate(o):
        run_ = max(run_, (m - i) * p[j])
        adj[j] = min(1, run_)
    return adj


def report(name, L, rng):
    L = L.copy()
    L['bl'] = baseline(L)
    print('## %s\n' % name)
    print('Lệnh: %d (học %d, kiểm %d). Thoát: %s. Mua %d / bán %d.\n' % (
        len(L), (L.per == 'hoc').sum(), (L.per == 'kiem').sum(), L.why.value_counts().to_dict(), (L.dir > 0).sum(), (L.dir < 0).sum()))
    print('| Giai đoạn | Phí | Lệnh | Điểm/lệnh | Thắng % | Tổng | Sụt | Sharpe | Hoà vốn | Bỏ 5 ngày | p ±1 | p hoán vị | Thô trừ trôi giá (t) |')
    print('|---|---|---|---|---|---|---|---|---|---|---|---|---|')
    res = {}
    for per in ('hoc', 'kiem'):
        for phi in (0.3, 0.5, 0.6, 0.8):
            s = stats(L, phi, per, rng)
            res[(per, phi)] = s
            print('| %s | %s | %d | %s | %s | %s | %s | %s | %s | %s | %s | %s | %s (%s) |' % (
                per, vn(phi, 1), s['n'], vn(s['per_trade'], 3), vn(s['win'], 1), vn(s['tot'], 1), vn(s['mdd'], 1), vn(s['sharpe'], 2),
                vn(s['be'], 3), vn(s['bo5'], 1), vn(s['pA'], 3), vn(s['pB'], 3), vn(s['adj'], 3), vn(s['adj_t'], 2)))
    print()
    yr = L[L.per != 'ngoai'].assign(net=lambda d: d.raw - 0.5).groupby(L.day.dt.year).agg(tong=('net', 'sum'), n=('net', 'size'))
    print('Theo năm (phí 0,5): ' + ', '.join('%d %s (%d)' % (y, vn(r.tong, 0), r.n) for y, r in yr.iterrows()))
    for d_, t in ((1, 'mua'), (-1, 'bán')):
        x = L[L.dir == d_]
        print('Chiều %s: thô TB học %s / kiểm %s; trừ trôi giá học %s / kiểm %s.' % (
            t, vn(x[x.per == 'hoc'].raw.mean(), 3), vn(x[x.per == 'kiem'].raw.mean(), 3),
            vn((x[x.per == 'hoc'].raw - d_ * x[x.per == 'hoc'].bl).mean(), 3),
            vn((x[x.per == 'kiem'].raw - d_ * x[x.per == 'kiem'].bl).mean(), 3)))
    e, a = is_exp[L.r.values], after_exp[L.r.values]
    print('Ngày đáo hạn %d lệnh thô %s; phiên sau đáo hạn %d lệnh thô %s; thường %d lệnh thô %s.' % (
        e.sum(), vn(L.raw[e].mean(), 2), a.sum(), vn(L.raw[a].mean(), 2), (~e & ~a).sum(), vn(L.raw[~e & ~a].mean(), 2)))
    k = L[L.per == 'kiem']
    ek = is_exp[k.r.values] | after_exp[k.r.values]
    print('Kiểm bỏ ngày đáo hạn + phiên sau: %d lệnh, sau phí 0,5 %s/lệnh, tổng %s.' % ((~ek).sum(), vn((k.raw[~ek] - .5).mean(), 3), vn((k.raw[~ek] - .5).sum(), 1)))
    lunch = (L.k_in >= 30) & (L.k_in == 30)
    print('Lệnh vào đúng 13:00 (tín hiệu 11:25): %d, thô TB %s. Lệnh giữ qua trưa: %d, thô TB %s.' % (
        lunch.sum(), vn(L.raw[lunch].mean(), 2), ((L.k_in < 30) & (L.k_out >= 30)).sum(), vn(L.raw[(L.k_in < 30) & (L.k_out >= 30)].mean(), 2)))
    g23 = (k.day >= '2023-03-21') & (k.day <= '2023-09-22')
    print('Đoạn 21/03–22/09/2023 (nến 5m gốc): %d lệnh thô %s; kiểm bỏ đoạn này: %s/lệnh sau phí.' % (
        g23.sum(), vn(k.raw[g23].mean(), 2), vn((k.raw[~g23] - .5).mean(), 3)))
    kd = k.assign(net=k.raw - .5).groupby('day').net.sum().sort_values(ascending=False)
    print('Kiểm: 5 ngày tốt nhất %s = %s điểm; 10 ngày tốt nhất = %s; tổng kiểm %s.' % (
        ', '.join('%s %s' % (d.strftime('%d/%m/%Y'), vn(x_, 0)) for d, x_ in kd.head(5).items()), vn(kd.head(5).sum(), 1),
        vn(kd.head(10).sum(), 1), vn(kd.sum(), 1)))
    print()
    return res


if __name__ == '__main__':
    rng = np.random.default_rng(7)
    print('# Phản biện họ 5 (basis) — tự viết lại\n')
    print('Phiên F1M: %d (%s → %s). Phiên có basis (khung ≥ 9:15): %d. Ngày đáo hạn: %d.\n' % (
        nd, days[0].date(), days[-1].date(), int(np.isfinite(B).any(1).sum()), int(is_exp.sum())))
    Za = zmat(False)
    Zc = zmat(True, 20, 5)
    # nhìn trước: z hôm nay không dùng basis hôm nay — kiểm bằng cách đổi basis hôm nay, z các phiên TRƯỚC không đổi
    R = {}
    R['5a'] = report('5a: z 20 phiên, ±2', run2(Za, th=2.0), rng)
    R['5b'] = report('5b: z 20 phiên, ±2,5', run2(Za, th=2.5), rng)
    R['5c'] = report('5c: z cùng hợp đồng (≥5), ±2', run2(Zc, th=2.0), rng)
    p = [R[x][('kiem', .5)]['pA'] for x in ('5a', '5b', '5c')]
    print('Holm (3 phép thử, p ±1 kiểm): %s\n' % ', '.join(vn(x, 3) for x in holm(p)))
    print('# Kiểm độ vững\n')
    report('5a vào trễ 1 nến (mở nến t+2)', run2(Za, th=2.0, delay=1), rng)
    report('5c vào trễ 1 nến (mở nến t+2)', run2(Zc, th=2.0, delay=1), rng)
    report('5a không vào lệnh 13:00 từ tín hiệu 11:25', run2(Za, th=2.0, no_lunch_entry=True), rng)
    report('5c không vào lệnh 13:00 từ tín hiệu 11:25', run2(Zc, th=2.0, no_lunch_entry=True), rng)
