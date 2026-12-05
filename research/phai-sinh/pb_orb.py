# -*- coding: utf-8 -*-
"""PHẢN BIỆN ĐỘC LẬP họ 1 (ORB) + họ 6 (lọc xu hướng ngày) — không dùng ps_lib / m_orb.
Tự dựng nến 5 phút từ nến 1 phút thô (đoạn thiếu 1 phút 2023 dùng nến 5 phút gốc), tự viết tín hiệu, khớp lệnh và thống kê.
Thêm bản khớp lệnh trên nến 1 PHÚT (stop kiểm từng phút, nhảy giá qua stop khớp ở giá mở phút) để kiểm giả định khớp trên nến 5 phút.
Chạy: cd research/phai-sinh && python3 pb_orb.py > pb_orb.txt
"""
import gzip, json, os, sys
import numpy as np
import pandas as pd

GOC = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = os.path.join(GOC, 'data', 'phai-sinh')
HOC = (pd.Timestamp('2018-08-01'), pd.Timestamp('2022-12-31'))
KIEM = (pd.Timestamp('2023-01-01'), pd.Timestamp('2026-11-30'))
GIO = [9 * 60 + 5 * k for k in range(30)] + [13 * 60 + 5 * k for k in range(18)]   # nến 5' giao dịch (giờ mở)
rng0 = np.random.default_rng(2026)


def V(x, nd=3):
    if x is None or (isinstance(x, float) and np.isnan(x)):
        return '–'
    return '{:,.{}f}'.format(float(x), nd).replace(',', '§').replace('.', ',').replace('§', '.')


def doc(f):
    d = json.load(gzip.open(os.path.join(D, f)))
    df = pd.DataFrame({k: np.asarray(d[k], float) for k in 'ohlcv'})
    t = pd.to_datetime(np.asarray(d['t'], 'int64'), unit='s') + pd.Timedelta(hours=7)
    df['ngay'] = t.normalize()
    df['p'] = t.hour * 60 + t.minute
    return df


m1 = doc('VN30F1M_1m.json.gz')
m5g = doc('VN30F1M_5m.json.gz')
# giá đóng ngày = ATC 14:45 (1 phút, không có thì nến 5' gốc 14:45, không có nữa thì đóng nến cuối trước 14:30)
atc = pd.concat([m5g[m5g.p == 885].set_index('ngay').c, m1[m1.p == 885].set_index('ngay').c])
atc = atc[~atc.index.duplicated(keep='last')]
# 1 phút trong giờ liên tục: 9:00–11:29, 13:00–14:29
g1 = m1[((m1.p >= 540) & (m1.p < 690)) | ((m1.p >= 780) & (m1.p < 870))].copy()
g1['b'] = g1.p // 5 * 5
a5 = g1.groupby(['ngay', 'b'], sort=True).agg(o=('o', 'first'), h=('h', 'max'), l=('l', 'min'), c=('c', 'last'), v=('v', 'sum')).reset_index()
ngay1 = set(a5.ngay.unique())
goc = m5g[m5g.p.isin(GIO) & ~m5g.ngay.isin(ngay1)].rename(columns={'p': 'b'})[['ngay', 'b', 'o', 'h', 'l', 'c', 'v']]
n5 = pd.concat([a5, goc]).sort_values(['ngay', 'b']).reset_index(drop=True)
n5['goc5'] = n5.ngay.isin(set(goc.ngay))
NG = pd.DatetimeIndex(sorted(n5.ngay.unique()))
NG = NG[NG <= KIEM[1]]
print('Nến 5 phút tự dựng: %d (từ 1 phút %d, gốc 5 phút %d phiên). Phiên đánh giá %s → %s: %d' % (
    len(n5), len(a5), goc.ngay.nunique(), NG[0].date(), NG[-1].date(), len(NG)))

# đóng ngày
last = n5.groupby('ngay').c.last()
dong = atc.reindex(last.index)
bad = dong.isna() | ((dong / last - 1).abs() > 0.02)
dong = dong.where(~bad, last)

# ngày đáo hạn: thứ Năm tuần 3 (lễ → ngày giao dịch liền trước)
def dao_han(ng):
    s = set(ng); out = set()
    for y in range(ng[0].year, ng[-1].year + 1):
        for mth in range(1, 13):
            d = pd.Timestamp(y, mth, 1); d += pd.Timedelta(days=(3 - d.weekday()) % 7 + 14)
            if d < ng[0] or d > ng[-1]: continue
            tr = ng[ng <= d]
            if len(tr): out.add(d if d in s else tr[-1])
    return out
DH = dao_han(pd.DatetimeIndex(sorted(n5.ngay.unique())))

# tổ chức theo ngày
bd = {d: g for d, g in n5.groupby('ngay')}
b1 = {d: g for d, g in g1.groupby('ngay')}


def vung(g, pc):
    r = g[g.b < pc]
    can = (pc - 540) // 5
    if len(r) != can or list(r.b) != list(range(540, pc, 5)):
        return None
    return r.h.max(), r.l.min()


VG15 = {d: vung(bd[d], 555) for d in NG}
VG30 = {d: vung(bd[d], 570) for d in NG}
# trung vị biên độ 20 phiên có vùng trước đó
_s = pd.Series({d: (v[0] - v[1]) if v else np.nan for d, v in VG15.items()}).dropna()
TV20 = _s.shift(1).rolling(20, min_periods=20).median()


def tin(d, pc=555, cho=(True, True), het_tin=14 * 60 + 10):
    """Nến tín hiệu đầu tiên theo chiều cho phép. Trả (vị trí nến tín hiệu trong ngày, chiều, cao, thấp) hoặc None."""
    v = (VG15 if pc == 555 else VG30)[d]
    if v is None: return None
    hi, lo = v
    g = bd[d]
    b, c = g.b.values, g.c.values
    for k in range(len(g)):
        if b[k] < pc: continue
        if b[k] > het_tin: break
        ch = 1 if c[k] > hi else (-1 if c[k] < lo else 0)
        if ch == 1 and cho[0] or ch == -1 and cho[1]:
            return k, ch, hi, lo
    return None


def khop5(d, k, ch, stop_kc=None, hi=None, lo=None, tre=0, trot=0.0, co_stop=True):
    """Khớp trên nến 5': vào ở mở nến k+1+tre; stop trên h/l (nhảy qua → giá mở); hết giờ = đóng nến 14:20."""
    g = bd[d]
    b, o, h, l, c = (g[x].values for x in ('b', 'o', 'h', 'l', 'c'))
    v = k + 1 + tre
    if v >= len(g) or b[v] > 14 * 60 + 20: return None
    gv = o[v]
    st = (lo if ch > 0 else hi) if stop_kc is None else gv - ch * stop_kc
    if not co_stop: st = None
    if st is not None and ch * (gv - st) <= 0:
        return gv, gv, 'stop_ngay', b[v], b[v]
    for j in range(v, len(g)):
        if b[j] > 14 * 60 + 20: break
        if st is not None and ((l[j] <= st) if ch > 0 else (h[j] >= st)):
            px = o[j] if (j > v and ((o[j] < st) if ch > 0 else (o[j] > st))) else st
            return gv, px - ch * trot, 'stop', b[v], b[j]
        last_j = j
    return gv, c[last_j], 'het_gio', b[v], b[last_j]


def khop1(d, k, ch, stop_kc=None, hi=None, lo=None):
    """Khớp trên nến 1': tín hiệu ở đóng nến 5' k → vào ở mở phút đầu tiên ≥ giờ kết thúc nến k; stop từng phút; thoát đóng phút 14:24."""
    g5 = bd[d]
    if d not in b1: return None
    g = b1[d]
    t0 = g5.b.values[k] + 5
    p, o, h, l, c = (g[x].values for x in ('p', 'o', 'h', 'l', 'c'))
    idx = np.where((p >= t0) & (p < 14 * 60 + 25))[0]
    if len(idx) == 0: return None
    v = idx[0]
    if p[v] >= 14 * 60 + 25: return None
    gv = o[v]
    st = (lo if ch > 0 else hi) if stop_kc is None else gv - ch * stop_kc
    if ch * (gv - st) <= 0: return gv, gv, 'stop_ngay'
    for j in idx:
        if (l[j] <= st) if ch > 0 else (h[j] >= st):
            px = o[j] if (j > v and ((o[j] < st) if ch > 0 else (o[j] > st))) else st
            return gv, px, 'stop'
    return gv, c[idx[-1]], 'het_gio'


def gd(d):
    return 'hoc' if HOC[0] <= d <= HOC[1] else ('kiem' if KIEM[0] <= d <= KIEM[1] else '')


def chay(pc=555, hep=False, stop_bd=False, loc=None, che_do='5', tre=0, trot=0.0, co_stop=True, chieu_ngau=None):
    rows = []
    for d in NG:
        cho = (True, True) if loc is None else loc.get(d, (True, True))
        if not (cho[0] or cho[1]): continue
        if hep:
            v = VG15[d]
            if v is None or pd.isna(TV20.get(d, np.nan)) or not (v[0] - v[1] < TV20[d]): continue
        t = tin(d, pc, cho)
        if t is None: continue
        k, ch, hi, lo = t
        kc = (hi - lo) if stop_bd else None
        if chieu_ngau is not None:        # placebo mô phỏng lại: cùng nến, chiều ngẫu nhiên, stop cùng khoảng cách
            gv0 = bd[d].o.values[k + 1] if k + 1 < len(bd[d]) else np.nan
            kc = abs(gv0 - (lo if ch > 0 else hi)) if not stop_bd else kc
            ch = chieu_ngau[len(rows)] if len(rows) < len(chieu_ngau) else 1
        r = khop1(d, k, ch, kc, hi, lo) if che_do == '1' else khop5(d, k, ch, kc, hi, lo, tre, trot, co_stop)
        if r is None: continue
        rows.append(dict(ngay=d, chieu=ch, gv=r[0], gr=r[1], ly=r[2], vao=(r[3] if len(r) > 3 else None), x=ch * (r[1] - r[0])))
    l = pd.DataFrame(rows)
    l['gd'] = [gd(d) for d in l.ngay]
    return l


def tk(l, ngay, phi=0.5, plc=1000):
    if len(l) == 0: return {}
    x = l.x.values - phi
    ng = pd.Series(x, index=l.ngay).groupby(level=0).sum().reindex(ngay, fill_value=0.0)
    cum = ng.cumsum().values
    sut = (cum - np.maximum.accumulate(np.r_[0, cum])[1:]).min()
    top5 = np.sort(ng.values)[::-1][:5].sum()
    r = dict(n=len(x), nam=len(x) / (len(ngay) / 250), tb=x.mean(), tong=x.sum(), sharpe=ng.mean() / ng.std() * np.sqrt(250),
             sut=sut, bo5=x.sum() - top5, hv=l.x.mean(), thang=(x > 0).mean() * 100)
    if plc:
        s = rng0.choice([-1, 1], size=(plc, len(x)))
        pl = (s * l.x.values).sum(1)
        r['p'] = (1 + (pl >= l.x.values.sum()).sum()) / (plc + 1)
    return r


def ngay_gd(g):
    return NG[[gd(d) == g for d in NG]]


NH, NK = ngay_gd('hoc'), ngay_gd('kiem')


def dong_tk(ten, l, phi=0.5, plc=1000):
    h, k = tk(l[l.gd == 'hoc'], NH, phi, plc), tk(l[l.gd == 'kiem'], NK, phi, plc)
    a = tk(l[l.gd != ''], NG, phi, 0)
    nam = l.assign(y=l.ngay.dt.year).groupby('y').x.apply(lambda s: (s - phi).sum())
    print('| %s | %d | %s | %s / %s | %s / %s | %s | %s | %s | %s | %s |' % (
        ten, len(l), V(a['nam'], 0), V(h['tb']), V(k['tb']), V(h['tong'], 1), V(k['tong'], 1), V(k['sharpe'], 2), V(k['sut'], 1),
        V(a['bo5'], 1) + ' / ' + V(k['bo5'], 1), V(k.get('p'), 3) if plc else '–', ' · '.join(V(v, 0) for v in nam.values)))
    return h, k, a, nam


HD = '| Biến thể | Lệnh | Lệnh/năm | Điểm/lệnh học / kiểm | Tổng học / kiểm | Sharpe kiểm | Sụt kiểm | Bỏ 5 ngày toàn bộ / kiểm | p placebo kiểm | Theo năm 2018→2026 |\n|---|---|---|---|---|---|---|---|---|---|'

# ----------------------------------------------- lọc họ 6
ma20 = dong.rolling(20, min_periods=20).mean()
xu = np.sign(dong - ma20).shift(1)
L_MA = {d: (x > 0, x < 0) for d, x in xu.items() if pd.notna(x) and x != 0}
s = open(os.path.join(GOC, 'tongquan_data.js'), encoding='utf-8').read()
j = json.loads(s[s.index('{'):s.rindex('}') + 1])
TQ = pd.Series([x[1] for x in j['tt']['S']], index=pd.to_datetime([x[0] for x in j['tt']['S']]))


def loc_tq(chat):
    out = {}
    for d in NG:
        tr = TQ[TQ.index < d]
        if len(tr) == 0 or (d - tr.index[-1]).days > 7:
            out[d] = (True, True); continue
        st = tr.iloc[-1]
        out[d] = (True, False) if st == 1 else ((False, True) if st == 2 else ((False, False) if chat else (True, True)))
    return out


print('\n## A. Tính lại số chính (khớp trên nến 5 phút, phí 0,5)\n')
print(HD)
KQ = {}
for ma, kw in [('1a', {}), ('1b', dict(pc=570)), ('1c', dict(hep=True)), ('1d', dict(stop_bd=True)),
               ('6a', dict(loc=L_MA)), ('6b', dict(loc=loc_tq(False))), ('6c', dict(loc=loc_tq(True)))]:
    l = chay(**kw)
    KQ[ma] = l
    dong_tk(ma, l)
l1 = KQ['1a']
print('\n1a: lý do thoát %s; thô TB toàn bộ %s.' % (l1.ly.value_counts().to_dict(), V(l1[l1.gd != ''].x.mean())))
for phi in (0.3, 0.6, 0.8, 1.0):
    h, k = tk(l1[l1.gd == 'hoc'], NH, phi, 0), tk(l1[l1.gd == 'kiem'], NK, phi, 0)
    print('- 1a phí %s: học %s / kiểm %s điểm/lệnh; bỏ 5 ngày tốt nhất kiểm %s; Sharpe kiểm %s' % (V(phi, 1), V(h['tb']), V(k['tb']), V(k['bo5'], 1), V(k['sharpe'], 2)))

print('\n## B. Khớp lệnh trên nến 1 phút (stop kiểm từng phút)\n')
print(HD)
for ma, kw in [('1a', {}), ('1b', dict(pc=570)), ('1d', dict(stop_bd=True))]:
    l = chay(che_do='1', **kw)
    dong_tk(ma + ' (1 phút)', l)
    if ma == '1a': L1M = l
mg = l1.merge(L1M, on='ngay', suffixes=('5', '1'))
print('\n1a: %d ngày chung (thiếu ở bản 1 phút = đoạn 2023 chỉ có nến 5 phút). Cùng giá vào: %.1f%%; |lệch điểm thô| TB %s; thô TB 5 phút %s vs 1 phút %s.' % (
    len(mg), (np.abs(mg.gv5 - mg.gv1) < 1e-9).mean() * 100, V(np.abs(mg.x5 - mg.x1).mean()), V(mg.x5.mean()), V(mg.x1.mean())))
print('Ly do 5 phút vs 1 phút: %s' % pd.crosstab(mg.ly5, mg.ly1).to_dict())

print('\n## C. Sức chịu đựng 1a (phí 0,5)\n')
print(HD)
dong_tk('vào trễ 1 nến', chay(tre=1), plc=0)
dong_tk('vào trễ 2 nến', chay(tre=2), plc=0)
dong_tk('trượt 0,5 điểm mỗi lần stop', chay(trot=0.5), plc=0)
dong_tk('trượt 1,0 điểm mỗi lần stop', chay(trot=1.0), plc=0)
dong_tk('không stop', chay(co_stop=False), plc=0)
l = l1.copy(); l['x'] = l.x - 0.2
dong_tk('vào xấu thêm 0,2 điểm', l, plc=0)
l = l1[~l1.ngay.isin(DH)]
dong_tk('bỏ ngày đáo hạn', l, plc=0)
x = l1[l1.ngay.isin(DH)]
print('\nNgày đáo hạn: %d lệnh, thô TB %s (ngày thường %s).' % (len(x), V(x.x.mean()), V(l.x.mean())))
x = l1[l1.vao >= 13 * 60]
print('Lệnh vào buổi chiều (gồm vào 13:00 sau tín hiệu 11:25): %d lệnh, thô TB %s; vào đúng 13:00: %d.' % (len(x), V(x.x.mean()), (l1.vao == 780).sum()))
nn = n5.groupby('ngay').size()
thieu = set(nn[nn < 48].index)
x = l1[l1.ngay.isin(thieu)]
print('Phiên thiếu nến (<48): %d phiên, %d lệnh, thô TB %s.' % (len([d for d in thieu if d in set(NG)]), len(x), V(x.x.mean())))
x = l1[l1.ngay.isin(set(goc.ngay))]
print('Đoạn chỉ nến 5 phút gốc: %d lệnh, thô TB %s.' % (len(x), V(x.x.mean())))
for ch in (1, -1):
    x = l1[l1.chieu == ch]
    print('Chiều %s: học %s / kiểm %s thô TB (%d lệnh)' % ('mua' if ch > 0 else 'bán', V(x[x.gd == 'hoc'].x.mean()), V(x[x.gd == 'kiem'].x.mean()), len(x)))
# phụ thuộc vài ngày: bỏ top 1%/5% lệnh
xs = np.sort(l1[l1.gd == 'kiem'].x.values)[::-1]
for q in (5, 10, 20, 50):
    print('Kiểm bỏ %d lệnh tốt nhất: %s điểm/lệnh sau phí 0,5' % (q, V(xs[q:].mean() - 0.5)))
print('Kiểm trung vị điểm thô %s; tỷ lệ thắng thô %s%%; 10%% lệnh tốt nhất đóng góp %s%% tổng thô' % (
    V(np.median(xs), 2), V((xs > 0).mean() * 100, 1), V(xs[:len(xs) // 10].sum() / xs.sum() * 100, 0)))
# theo quý ở kiểm
q = l1[l1.gd == 'kiem'].assign(q=lambda z: z.ngay.dt.to_period('Q')).groupby('q').x.apply(lambda s: (s - 0.5).sum())
print('Kiểm theo quý (phí 0,5): %d/%d quý dương; %s' % ((q > 0).sum(), len(q), ' · '.join('%s %s' % (k, V(v, 0)) for k, v in q.items())))

print('\n## D. Placebo\n')
# D1: đổi dấu (giữ giờ vào/ra) — đã nằm trong bảng. D2: mô phỏng lại stop với chiều ngẫu nhiên
pls = []
for it in range(200):
    ch = rng0.choice([-1, 1], size=len(NG))
    lp = chay(chieu_ngau=ch)
    pls.append((lp[lp.gd == 'hoc'].x.mean(), lp[lp.gd == 'kiem'].x.mean()))
pls = np.array(pls)
th, tkm = l1[l1.gd == 'hoc'].x.mean(), l1[l1.gd == 'kiem'].x.mean()
print('D2 mô phỏng lại stop (200 lần): placebo thô TB học %s (95%% %s) / kiểm %s (95%% %s); thật %s / %s; p kiểm %s' % (
    V(pls[:, 0].mean()), V(np.quantile(pls[:, 0], .95)), V(pls[:, 1].mean()), V(np.quantile(pls[:, 1], .95)), V(th), V(tkm),
    V((1 + (pls[:, 1] >= tkm).sum()) / 201)))
# D3: giờ vào ngẫu nhiên — cùng phân phối giờ vào, chiều ngẫu nhiên, stop = biên độ vùng 9:00–9:15
gio_vao = l1.vao.dropna().values.astype(int)
pl3 = []
for it in range(100):
    xs_ = []
    for d in NG:
        if gd(d) != 'kiem' or VG15[d] is None: continue
        g = bd[d]
        gv_ = rng0.choice(gio_vao)
        v = np.where(g.b.values == gv_)[0]
        if len(v) == 0: continue
        ch = rng0.choice([-1, 1])
        r = khop5(d, v[0] - 1, ch, VG15[d][0] - VG15[d][1])
        if r: xs_.append(ch * (r[1] - r[0]))
    pl3.append(np.mean(xs_))
print('D3 giờ vào ngẫu nhiên (theo phân phối giờ vào thật), chiều ngẫu nhiên, stop = biên độ vùng (100 lần, kiểm): thô TB %s (95%% %s) so với 1d thật kiểm %s' % (
    V(np.mean(pl3)), V(np.quantile(pl3, .95)), V(KQ['1d'][KQ['1d'].gd == 'kiem'].x.mean())))
# D4: tín hiệu đảo (phá lên thì bán) với stop đối xứng
