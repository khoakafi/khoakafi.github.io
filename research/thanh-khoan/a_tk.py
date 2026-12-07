# Nen chat no o ma thanh khoan thap. python3 a_tk.py <data/eps>
import sys, os, math, bisect, statistics as st, datetime as dt
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'pocket-pivot')); import pp_lib as P; E = P.E
bc, sk, gia = E.nap(sys.argv[1])
def e0(c, ma10, ma20, s, fill):
    big = False; n = len(c)
    for j in range(s+1, n):
        h = j - s; p = c[j]/fill - 1
        if p >= 0.25: big = True
        if (h == 3 and p <= 0) or (h >= 3 and p <= -0.07) or (big and c[j] < ma10[j] and c[j-1] < ma10[j-1]) or (not big and h > 3 and c[j] < ma20[j] and c[j-1] < ma20[j-1]):
            return j, p*100
    return n-1, (c[n-1]/fill-1)*100
rows = []
for tk, b in sorted(bc['d'].items()):
    if tk not in gia or len(gia[tk]['c']) < 80: continue
    oh = gia[tk]; board = 'HN' if b['b'] == 'HN' else 'HO'
    S = P.chuan_bi(oh, E.NHAY.get(tk), board); c, v, o, h = S['c'], S['v'], np.array(oh['o'], float), S['h']; n = S['n']; thr = S['thr']
    qd = E.quy_tu_dong(b['du'])
    ks = sorted((k for k in qd if qd[k]['co']), key=lambda k: E.ts_ngay(qd[k]['pub'])); pubs = [E.ts_ngay(qd[k]['pub']) for k in ks]
    def w(ts):
        x = bisect.bisect_right(pubs, ts) - 1
        if x < 0: return False
        y = E.npy_lnst(qd, ks[x]); return y is not None and 0 <= y < 25
    i = 50; den = -1
    while i < n - 1:
        if i <= den or c[i-1] <= 0: i += 1; continue
        chg = (c[i]/c[i-1]-1)*100; v20 = v[i-19:i+1].mean()
        if chg < thr or v[i] < 2*v20: i += 1; continue
        seg = c[i-30:i]; rng = (seg.max()-seg.min())/seg.min()*100
        if rng > 12 or rng < 5 or np.nanmax(S['chg'][i-30:i]) >= thr: i += 1; continue
        s10 = c[i-10:i]; r10 = (s10.max()-s10.min())/s10.min()*100
        if r10 > 0.6*rng: i += 1; continue
        if w(int(S['t'][i])): i += 1; continue
        tren50 = c[i] > S['ma50'][i]
        val = (S['raw'][i-19:i+1]*v[i-19:i+1]).mean()/1e6   # ty, gia goc, gom phien no
        j1, p1 = e0(c, S['ma10'], S['ma20'], i, c[i])
        j2, p2 = e0(c, S['ma10'], S['ma20'], i+1, o[i+1]) if o[i+1] > 0 else (i+1, 0.0)
        trn = bool(c[i] >= h[i] - 1e-9)   # dong cua = gia cao nhat ngay (proxy trang tran)
        rows.append(dict(t=tk, d=P.ngay_ts(int(S['t'][i])).isoformat(), nam=P.ngay_ts(int(S['t'][i])).year, val=float(val), m50=bool(tren50),
                         v1=float(p1 - P.PHI), v2=float(p2 - P.PHI), gap=float((o[i+1]/c[i]-1)*100), tran=trn))
        den = j1; i += 1
def tt(x): return (np.mean(x)/(np.std(x, ddof=1)/math.sqrt(len(x)))) if len(x) > 2 else float('nan')
NH = (('<3', 0, 3), ('3-7', 3, 7), ('7-15', 7, 15), ('>=15', 15, 1e9))
for m50 in (True, False):
    print(f"\n======== {'> MA50 (dang B*)' if m50 else '<= MA50 (nhu KLB)'} ========")
    for nm, lo, hi in NH:
        R = [r for r in rows if r['m50'] == m50 and lo <= r['val'] < hi and r['nam'] >= 2014]
        if not R: continue
        print(f" GTGD {nm:5s} ty: n {len(R):3d} | dong o gia cao nhat {np.mean([r['tran'] for r in R])*100:3.0f}% | gap mo cua sau {np.mean([r['gap'] for r in R]):+.1f}%")
        for k, ten in (('v1', 'V1 dong cua'), ('v2', 'V2 mo cua sau')):
            x = [r[k] for r in R]; a = [r[k] for r in R if r['nam'] <= 2020]; b2 = [r[k] for r in R if r['nam'] >= 2021]
            print(f"   {ten:14s} TB {np.mean(x):+6.2f}% tv {np.median(x):+6.2f}% thang {np.mean([y>0 for y in x])*100:3.0f}% t {tt(x):+.2f} tong {sum(x):+7.1f} | 14-20 n{len(a)} {np.mean(a) if a else float('nan'):+.2f} | 21- n{len(b2)} {np.mean(b2) if b2 else float('nan'):+.2f}")
import json; json.dump(rows, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'su_kien.json'), 'w'), ensure_ascii=False)
print('\nGan day (tu 2025-06):')
for r in rows:
    if r['d'] >= '2025-06-01' and r['m50'] and r['val'] < 15: print('  ', r['t'], r['d'], f"GTGD {r['val']:.1f} V1 {r['v1']:+.1f}% V2 {r['v2']:+.1f}% tran {r['tran']}")
