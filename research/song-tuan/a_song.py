# Mo hinh song tuan: dong tien + siet cung + BCTC. python3 a_song.py <data/eps>
import sys, os, math, bisect, random, json, datetime as dt
import numpy as np
H = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(H, '..', 'pocket-pivot')); import pp_lib as P; E = P.E
bc, sk, gia = E.nap(sys.argv[1])
random.seed(11); PHI = 0.4
NH = ('F1', 'F2', 'F3', 'C', 'C3', 'GD')
TR = {(g, m, x): [] for g in NH for m in ('mon', 'fri') for x in ('XD', 'XD50')}
PX = {}
def ban_ngay(c, ma10, ma20, ma50, s, fill, luat):
    big = False; dem = 0
    for j in range(s+1, len(c)):
        p = c[j]/fill - 1
        if p >= 0.25: big = True
        if j - s < 2: continue
        if luat == 'XD':
            if p <= -0.07: return j, c[j]
            m = ma10 if big else ma20
            if c[j] < m[j] and c[j-1] < m[j-1]: return j, c[j]
        else:
            if p <= -0.10: return j, c[j]
            if c[j] < ma50[j] and c[j-1] < ma50[j-1]: return j, c[j]
    return len(c)-1, c[-1]
for tk, b in sorted(bc['d'].items()):
    if tk not in gia or len(gia[tk]['c']) < 400: continue
    oh = gia[tk]; S = P.chuan_bi(oh, E.NHAY.get(tk), 'HN' if b['b'] == 'HN' else 'HO')
    c, v, o = S['c'], S['v'], np.array(oh['o'], float); n = S['n']
    ds = [P.ngay_ts(int(x)) for x in S['t']]; PX[tk] = ([d.isoformat() for d in ds], c)
    wk = []; cur = None
    for i, d in enumerate(ds):
        key = d.isocalendar()[:2]
        if key != cur: wk.append([i, i]); cur = key
        else: wk[-1][1] = i
    W = len(wk); wc = np.array([c[e] for f, e in wk])
    m30 = np.array([wc[k-29:k+1].mean() if k >= 29 else np.nan for k in range(W)])
    up = np.where(np.r_[False, c[1:] > c[:-1]], v, 0.0); dn = np.where(np.r_[False, c[1:] < c[:-1]], v, 0.0)
    cu, cd = np.cumsum(np.r_[0, up]), np.cumsum(np.r_[0, dn]); cv = np.cumsum(np.r_[0, v])
    def ud(e): 
        a, b2 = cu[e+1]-cu[e-49], cd[e+1]-cd[e-49]; return a/b2 if b2 > 0 else 9.9
    qd = E.quy_tu_dong(b['du']); ks = sorted((k for k in qd if qd[k]['co']), key=lambda k: E.ts_ngay(qd[k]['pub'])); pubs = [E.ts_ngay(qd[k]['pub']) for k in ks]
    def f3(ts):
        x = bisect.bisect_right(pubs, ts) - 1
        if x < 1: return False
        k = ks[x]; kp = (k[0], k[1]-1) if k[1] > 1 else (k[0]-1, 4)
        y0 = E.npy_lnst(qd, k); y1 = E.npy_lnst(qd, kp) if kp in qd else None
        return y0 is not None and y0 >= 25 and y1 is not None and y1 >= 0
    den = {key: -1 for key in TR}
    for k in range(52, W-1):
        e = wk[k][1]
        if ds[e].year < 2014 or e < 260: continue
        if not (S['val20'][e] >= 10 and wc[k] > m30[k] and m30[k] >= m30[k-4]): continue
        u = ud(e)
        F1 = u >= 1.3 and u > ud(e-25)
        s4 = wc[k-3:k+1]
        F2 = (s4.max()-s4.min())/s4.min() <= 0.08 and (cv[e+1]-cv[e-19])/20 <= 0.75*(cv[e-19]-cv[e-119])/100 and c[e] >= 0.85*c[max(0, e-249):e+1].max()
        F3 = f3(int(S['t'][e]))
        flags = {'F1': F1, 'F2': F2, 'F3': F3, 'C': F1 and F2, 'C3': F1 and F2 and F3, 'GD': random.random() < 0.2}
        for g, ok in flags.items():
            if not ok: continue
            for m in ('mon', 'fri'):
                i0 = wk[k+1][0] if m == 'mon' else e
                g0 = o[i0] if m == 'mon' else c[e]
                if g0 <= 0: continue
                for x in ('XD', 'XD50'):
                    key = (g, m, x)
                    if i0 <= den[key]: continue
                    j, gb = ban_ngay(c, S['ma10'], S['ma20'], S['ma50'], i0, g0, x)
                    TR[key].append(dict(t=tk, im=ds[i0].isoformat(), ib=ds[j].isoformat(), gm=float(g0), gb=float(gb), r=(gb/g0-1)*100-PHI,
                                        nam=ds[i0].year, th=ds[i0].strftime('%Y-%m'), ngay=j-i0, manh=float(u)))
                    den[key] = j
def hieu(a, b):
    ma, mb = {}, {}
    for r in a: ma.setdefault(r['th'], []).append(r['r'])
    for r in b: mb.setdefault(r['th'], []).append(r['r'])
    kk = sorted(set(ma) & set(mb)); return P.nw_t([np.mean(ma[q]) - np.mean(mb[q]) for q in kk])
def tom(x):
    a = [r['r'] for r in x]
    if not a: return 'n0'
    return f"n{len(a)} TB {np.mean(a):+.2f} tv {np.median(a):+.2f} thang {np.mean([y>0 for y in a])*100:.0f}% giu {np.mean([r['ngay'] for r in x]):.0f}p"
pv = []
for m in ('mon', 'fri'):
    for x in ('XD', 'XD50'):
        print(f'\n===== mua {"mo cua thu Hai" if m=="mon" else "dong cua thu Sau"}, ban {x} =====')
        gd = TR[('GD', m, x)]
        for g in NH:
            R = TR[(g, m, x)]; line = f'{g:3s}'
            for nm, lo, hi in (('14-20', 2014, 2020), ('21-', 2021, 2100), ('tat ca', 2014, 2100)):
                a = [r for r in R if lo <= r['nam'] <= hi]; b2 = [r for r in gd if lo <= r['nam'] <= hi]
                d, t = hieu(a, b2) if g != 'GD' else (0, 0)
                line += f' | {nm}: {tom(a)} | hon GD {d:+.2f} (t {t:+.2f})'
                if m == 'mon' and x == 'XD' and nm == 'tat ca' and g != 'GD': pv.append((g, math.erfc(abs(t)/math.sqrt(2)), d))
            print(line)
srt = sorted(pv, key=lambda z: z[1]); q = []
for i, (g, p, d) in enumerate(srt):
    if p <= 0.05/(len(srt)-i) and d > 0: q.append(g)
    else: break
print('\nHolm (mon, XD):', [(g, round(p, 4), round(d, 2)) for g, p, d in srt], '-> qua:', q or 'khong')
# danh muc
cal = sorted({d for tk in PX for d in PX[tk][0] if d >= '2014-01-01'})
def danh_muc(R, tu, slot=5, w=0.2):
    vao = {}
    for r in R:
        if r['im'] >= tu: vao.setdefault(r['im'], []).append(r)
    nav = 1.0; cash = 1.0; pos = {}; curve = []
    for d in [z for z in cal if z >= tu]:
        for kk in [kk for kk, p in pos.items() if p['r']['ib'] == d]:
            p = pos.pop(kk); cash += p['sl']*p['r']['gb']*(1-0.003)
        for r in sorted(vao.get(d, []), key=lambda r: -r['manh']):
            if len(pos) >= slot or any(kk[0] == r['t'] for kk in pos): continue
            tien = min(cash, nav*w)
            if tien <= 0: continue
            pos[(r['t'], r['im'])] = dict(r=r, sl=tien*(1-0.001)/r['gm']); cash -= tien
        val = cash
        for (tk, _), p in pos.items():
            kk = bisect.bisect_right(PX[tk][0], d) - 1; val += p['sl']*PX[tk][1][kk]
        nav = val; curve.append((d, nav))
    return curve
def tk_(curve):
    v = np.array([z[1] for z in curve]); y0, y1 = curve[0][0], curve[-1][0]
    nam = (dt.date.fromisoformat(y1) - dt.date.fromisoformat(y0)).days/365.25
    cagr = v[-1]**(1/nam)-1; dd = (v/np.maximum.accumulate(v)-1).min()
    th = {}
    for d, z in curve: th[d[:7]] = z
    mm = np.r_[1.0, list(th.values())]; rm = mm[1:]/mm[:-1]-1
    return f"tong {(v[-1]-1)*100:+7.1f}% CAGR {cagr*100:+5.1f}% sut {dd*100:6.1f}% Sharpe {rm.mean()/rm.std()*math.sqrt(12):4.2f}"
print('\n===== DANH MUC 5 x 20% =====')
for g in ('C', 'C3', 'F1', 'F2', 'F3', 'GD'):
    for m in ('mon',):
        for x in ('XD', 'XD50'):
            R = TR[(g, m, x)]
            print(f"{g:3s} {m} {x:5s} 2014->: {tk_(danh_muc(R, '2014-01-01'))} | 2021->: {tk_(danh_muc(R, '2021-01-01'))}")
try:
    B = json.load(open(os.path.join(H, '..', 'tuan', 'lenh.json')))
    print(f"B* E0 mo cua sau 2021->: {tk_(danh_muc(B['E0_mo'], '2021-01-01'))}")
    # bat som deal B*?
    for g in ('C', 'C3'):
        R = TR[(g, 'mon', 'XD')]; by = {}
        for r in R: by.setdefault(r['t'], []).append(r['im'])
        hit = 0
        for b in B['E0_dong']:
            d = dt.date.fromisoformat(b['im'])
            if any(0 < (d - dt.date.fromisoformat(z)).days <= 56 for z in by.get(b['t'], [])): hit += 1
        print(f"{g}: co tin hieu trong 8 tuan truoc {hit}/{len(B['E0_dong'])} deal B*")
except Exception as ex: print('khong co lenh B*:', ex)
