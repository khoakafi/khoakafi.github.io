# Dong tien that: khoi ngoai + so lenh dat mua/ban. python3 a_dt.py <data/eps> <data/dong-tien>
import sys, os, math, bisect, json, gzip, datetime as dt
import numpy as np
H = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(H, '..', 'pocket-pivot')); import pp_lib as P; E = P.E
bc, sk, gia = E.nap(sys.argv[1])
ld = lambda f: json.load(gzip.open(os.path.join(sys.argv[2], f)))['d']
NN, TK, TD = ld('khoi_ngoai.json.gz'), ld('dat_lenh.json.gz'), ld('tu_doanh.json.gz')
NV = ld('khoi_ngoai_vnd.json.gz')  # CafeF hong 02/2019-07/2021 -> VNDirect cho 2018-08-30..2021-12-31 (khop CafeF 98% phien trung)
PHI = 0.4
NH = ('K1', 'K2a', 'K2b', 'D1', 'D2', 'D3', 'TD', 'GD')
TR = {g: [] for g in NH}; PX = {}; BS = []
def iso(s):
    if '-' in s: return s[:10]
    d, m, y = s.split('/'); return f'{y}-{int(m):02d}-{int(d):02d}'
def ban_ngay(c, ma10, ma20, s, fill):
    big = False
    for j in range(s+1, len(c)):
        p = c[j]/fill - 1
        if p >= 0.25: big = True
        if j - s < 2: continue
        if p <= -0.07: return j, c[j]
        m = ma10 if big else ma20
        if c[j] < m[j] and c[j-1] < m[j-1]: return j, c[j]
    return len(c)-1, c[-1]
try: BSTAR = json.load(open(os.path.join(H, '..', 'tuan', 'lenh.json')))['E0_dong']
except Exception: BSTAR = []
bmap = {}
for b in BSTAR: bmap.setdefault(b['t'], []).append(b)
phu = {'nn': 0, 'tk': 0}
for tk, b in sorted(bc['d'].items()):
    if tk not in gia or len(gia[tk]['c']) < 400: continue
    oh = gia[tk]; S = P.chuan_bi(oh, E.NHAY.get(tk), 'HN' if b['b'] == 'HN' else 'HO')
    c, v, o = S['c'], S['v'], np.array(oh['o'], float); n = S['n']
    ds = [P.ngay_ts(int(x)).isoformat() for x in S['t']]; PX[tk] = (ds, c); di = {d: k for k, d in enumerate(ds)}
    val = S['raw']*1000*v
    nn = np.full(n, np.nan); dm = np.full(n, np.nan); db = np.full(n, np.nan); td = np.full(n, np.nan)
    gom = {}
    for r in NN.get(tk, []):
        if r[3] is None or r[4] is None: continue
        d = iso(r[0])
        if '2018-08-30' <= d <= '2021-12-31': continue
        gom.setdefault(d, set()).add((r[3] or 0) - (r[4] or 0))
    for r in NV.get(tk, []): gom[r[0][:10]] = {(r[3] or 0) - (r[4] or 0)}
    for d, st in gom.items():
        k = di.get(d)
        if k is not None and len(st) == 1: nn[k] = next(iter(st))  # ngay CafeF ghi trung so khac nhau -> bo
    for r in TK.get(tk, []):
        k = di.get(iso(r[0]))
        if k is not None and (r[2] or 0) > 0 and (r[4] or 0) > 0: dm[k], db[k] = r[2], r[4]
    for r in TD.get(tk, []):
        k = di.get(iso(r[0]))
        if k is not None: td[k] = (r[1] or 0) - (r[2] or 0)
    phu['nn'] += int(np.isfinite(nn).sum()); phu['tk'] += int(np.isfinite(dm).sum())
    def k1(e):
        a, b2 = nn[e-19:e+1], nn[e-39:e-19]
        if np.isfinite(a).sum() < 15 or np.isfinite(b2).sum() < 15: return None
        r1 = np.nansum(a)/val[e-19:e+1].sum(); r0 = np.nansum(b2)/val[e-39:e-19].sum(); return r1, r0
    def k2(e):
        a1, b1 = dm[e-19:e+1], db[e-19:e+1]; a0, b0 = dm[e-39:e-19], db[e-39:e-19]
        if np.isfinite(a1).sum() < 15 or np.isfinite(a0).sum() < 15: return None
        return np.nansum(a1)/np.nansum(b1), np.nansum(a0)/np.nansum(b0)
    def k2b(e):
        a, b2 = db[e-19:e+1], db[e-119:e-19]
        if np.isfinite(a).sum() < 15 or np.isfinite(b2).sum() < 60: return False
        return np.nanmean(a) <= 0.8*np.nanmean(b2) and c[e] >= 0.85*c[max(0, e-249):e+1].max()
    def tdf(e):
        a = td[e-19:e+1]
        if np.isfinite(a).sum() < 15: return None
        return np.nansum(a)/val[e-19:e+1].sum()
    # B* overlay
    for bt in bmap.get(tk, []):
        e = di.get(bt['im'])
        if e is None or e < 130: continue
        x1, x2 = k1(e), k2(e)
        BS.append(dict(t=tk, nam=int(bt['im'][:4]), r=bt['r'], K1=(x1 is not None and x1[0] >= 0.03 and x1[0] > x1[1]) if x1 else None,
                       K2a=(x2 is not None and x2[0] >= 1.2 and x2[0] > x2[1]) if x2 else None, nn=x1[0] if x1 else None))
    wk = []; cur = None
    for i, d in enumerate(ds):
        key = dt.date.fromisoformat(d).isocalendar()[:2]
        if key != cur: wk.append([i, i]); cur = key
        else: wk[-1][1] = i
    W = len(wk); wc = np.array([c[e] for f, e in wk])
    m30 = np.array([wc[k-29:k+1].mean() if k >= 29 else np.nan for k in range(W)])
    den = {g: -1 for g in NH}
    for k in range(52, W-1):
        e = wk[k][1]
        if ds[e] < '2014-01-01' or e < 260: continue
        if not (S['val20'][e] >= 10 and wc[k] > m30[k] and m30[k] >= m30[k-4]): continue
        x1, x2, x2b = k1(e), k2(e), k2b(e)
        K1 = bool(x1 and x1[0] >= 0.03 and x1[0] > x1[1]); K2a = bool(x2 and x2[0] >= 1.2 and x2[0] > x2[1]); K2b = bool(x2b)
        t_ = tdf(e)
        fl = {'K1': K1, 'K2a': K2a, 'K2b': K2b, 'D1': K1 and K2a, 'D2': K2a and K2b, 'D3': K1 and K2a and K2b,
              'TD': t_ is not None and t_ >= 0.02, 'GD': True}
        i0 = wk[k+1][0]
        if o[i0] <= 0: continue
        for g, ok in fl.items():
            if not ok or i0 <= den[g]: continue
            j, gb = ban_ngay(c, S['ma10'], S['ma20'], i0, o[i0])
            TR[g].append(dict(t=tk, im=ds[i0], ib=ds[j], gm=float(o[i0]), gb=float(gb), r=(gb/o[i0]-1)*100-PHI, nam=int(ds[i0][:4]),
                              th=ds[i0][:7], ngay=j-i0, manh=float(x2[0]) if x2 else 0.0)); den[g] = j
print('phien co khoi ngoai', phu['nn'], '| phien co dat lenh', phu['tk'])
def hieu(a, b):
    ma, mb = {}, {}
    for r in a: ma.setdefault(r['th'], []).append(r['r'])
    for r in b: mb.setdefault(r['th'], []).append(r['r'])
    kk = sorted(set(ma) & set(mb)); return P.nw_t([np.mean(ma[q]) - np.mean(mb[q]) for q in kk])
def tom(x):
    a = [r['r'] for r in x]
    return f"n{len(a)} TB {np.mean(a):+.2f} thang {np.mean([y>0 for y in a])*100:.0f}%" if a else 'n0'
pv = []
for g in NH:
    line = f'{g:3s}'
    for nm, lo, hi in (('14-20', 2014, 2020), ('21-', 2021, 2100), ('tat ca', 2014, 2100)):
        a = [r for r in TR[g] if lo <= r['nam'] <= hi]; b2 = [r for r in TR['GD'] if lo <= r['nam'] <= hi]
        d, t = hieu(a, b2) if g != 'GD' and a else (0, 0)
        line += f' | {nm}: {tom(a)} hon GD {d:+.2f} (t {t:+.2f})'
        if nm == 'tat ca' and g not in ('GD', 'TD'): pv.append((g, math.erfc(abs(t)/math.sqrt(2)) if t == t else 1, d))
    print(line)
srt = sorted(pv, key=lambda z: z[1]); q = []
for i, (g, p, d) in enumerate(srt):
    if p <= 0.05/(len(srt)-i) and d > 0: q.append(g)
    else: break
print('Holm:', [(g, round(p, 4), round(float(d), 2)) for g, p, d in srt], '-> qua:', q or 'khong')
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
        val_ = cash
        for (tk, _), p in pos.items():
            kk = bisect.bisect_right(PX[tk][0], d) - 1; val_ += p['sl']*PX[tk][1][kk]
        nav = val_; curve.append((d, nav))
    return curve
def tk_(curve):
    if not curve: return '-'
    v = np.array([z[1] for z in curve]); nam = (dt.date.fromisoformat(curve[-1][0]) - dt.date.fromisoformat(curve[0][0])).days/365.25
    th = {}
    for d, z in curve: th[d[:7]] = z
    mm = np.r_[1.0, list(th.values())]; rm = mm[1:]/mm[:-1]-1
    return f"CAGR {(v[-1]**(1/nam)-1)*100:+5.1f}% sut {(v/np.maximum.accumulate(v)-1).min()*100:6.1f}% Sharpe {rm.mean()/rm.std()*math.sqrt(12):4.2f}"
print('\nDANH MUC 5 x 20%:')
for g in ('D1', 'D2', 'D3', 'K1', 'K2a', 'K2b', 'GD'):
    print(f"{g:3s} 2014->: {tk_(danh_muc(TR[g], '2014-01-01'))} | 2021->: {tk_(danh_muc(TR[g], '2021-01-01'))}")
print('TD (tu doanh mua rong >= 2% GTGD 20 phien, 2022-):', tom([r for r in TR['TD'] if r['nam'] >= 2022]), '| GD 2022-:', tom([r for r in TR['GD'] if r['nam'] >= 2022]),
      '| hon GD', '%+.2f (t %+.2f)' % hieu([r for r in TR['TD'] if r['nam'] >= 2022], [r for r in TR['GD'] if r['nam'] >= 2022]))
print('\nPhu (a) deal B* theo dong tien tai phien no:')
for key in ('K1', 'K2a'):
    a = [r['r'] for r in BS if r[key] is True]; b2 = [r['r'] for r in BS if r[key] is False]
    if a and b2: print(f"  {key}: co n{len(a)} TB {np.mean(a):+.2f}% | khong n{len(b2)} TB {np.mean(b2):+.2f}% | thieu so {sum(r[key] is None for r in BS)}")
nnv = [r for r in BS if r['nn'] is not None]
if nnv:
    pos_ = [r['r'] for r in nnv if r['nn'] > 0]; neg = [r['r'] for r in nnv if r['nn'] <= 0]
    print(f"  khoi ngoai mua rong 20 phien truoc no: n{len(pos_)} TB {np.mean(pos_):+.2f}% | ban rong n{len(neg)} TB {np.mean(neg):+.2f}%")
json.dump({g: TR[g] for g in TR if g != 'GD'}, open(os.path.join(H, 'lenh.json'), 'w'))
