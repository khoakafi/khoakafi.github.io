# VAP tu nen ngay. python3 a_vap.py <data/eps>
import sys, os, math, statistics as st, datetime as dt
import numpy as np
H = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(H, '..', 'pocket-pivot')); import pp_lib as P; E = P.E
bc, sk, gia = E.nap(sys.argv[1])
STEP = math.log(1.01); W = 120
def bins_of(l, h):
    return int(math.floor(math.log(l)/STEP)), int(math.floor(math.log(h)/STEP))
def profiles(l, h, v, win):
    """yield (i, prof, off) voi prof = KL theo o cua cac phien i-win..i-1"""
    n = len(l); b0 = int(math.floor(math.log(np.nanmin(l[l > 0]))/STEP)) - 2; b1 = int(math.floor(math.log(np.nanmax(h))/STEP)) + 2
    prof = np.zeros(b1 - b0 + 1)
    def add(k, s):
        if l[k] <= 0 or h[k] <= 0 or v[k] <= 0: return
        a, b = bins_of(l[k], h[k]); prof[a-b0:b-b0+1] += s*v[k]/(b-a+1)
    for i in range(n):
        if i >= win: yield i, prof, b0
        add(i, 1)
        if i - win >= 0: add(i - win, -1)
def loai(prof, b0, lo_b, hi_b, b):
    seg = prof[lo_b-b0:hi_b-b0+1]; seg = seg[seg > 0]
    if len(seg) < 10: return None
    x = prof[b-b0]; p80, p20 = np.percentile(seg, 80), np.percentile(seg, 20)
    return 'day' if x >= p80 else ('mong' if x <= p20 else 'giua')
EV = []
for tk in sorted(gia):
    oh = gia[tk]; b = bc['d'].get(tk, {}).get('b', 'HO')
    S = P.chuan_bi(oh, E.NHAY.get(tk), 'HN' if b == 'HN' else 'HO')
    c, h, l, v = S['c'], S['h'], S['l'], S['v']; n = S['n']
    if n < W + 40: continue
    last = {'do': -99, 'chan': -99}
    lowb = np.array([math.floor(math.log(x)/STEP) if x > 0 else 0 for x in l]); hib = np.array([math.floor(math.log(x)/STEP) if x > 0 else 0 for x in h])
    for i, prof, b0 in profiles(l, h, v, W):
        if i >= n - 11 or S['val20'][i] < 5 or l[i] <= 0: continue
        nam = P.ngay_ts(int(S['t'][i])).year
        if nam < 2014: continue
        lo_b, hi_b = int(lowb[i-W:i].min()), int(hib[i-W:i].max())
        th = P.ngay_ts(int(S['t'][i])).strftime('%Y-%m')
        # do gia: low_t vao o ma low_{t-1} con tren mep tren o
        if i - last['do'] >= 10 and c[i] <= 0.97*h[i-20:i].max():
            bb = lowb[i]
            if l[i-1] >= math.exp((bb+1)*STEP) and lo_b <= bb <= hi_b:
                k = loai(prof, b0, lo_b, hi_b, bb)
                if k:
                    mep = math.exp(bb*STEP); EV.append(dict(kieu='do', o=k, nam=nam, th=th, r=(c[i+10]/c[i]-1)*100, ok=bool(l[i+1:i+11].min() >= mep*0.98), t=tk)); last['do'] = i
        if i - last['chan'] >= 10 and c[i] >= 1.03*l[i-20:i].min():
            bb = hib[i]
            if h[i-1] < math.exp(bb*STEP) and lo_b <= bb <= hi_b:
                k = loai(prof, b0, lo_b, hi_b, bb)
                if k:
                    mep = math.exp(bb*STEP); EV.append(dict(kieu='chan', o=k, nam=nam, th=th, r=(c[i+10]/c[i]-1)*100, ok=bool(c[i+10] < mep), t=tk)); last['chan'] = i
def tthang(rows):
    by = {}
    for r in rows: by.setdefault(r['th'], []).append(r['r'])
    return P.nw_t([np.mean(x) for _, x in sorted(by.items())])
def hieu(a, b):
    ma, mb = {}, {}
    for r in a: ma.setdefault(r['th'], []).append(r['r'])
    for r in b: mb.setdefault(r['th'], []).append(r['r'])
    ks = sorted(set(ma) & set(mb)); return P.nw_t([np.mean(ma[k]) - np.mean(mb[k]) for k in ks])
pvals = []
for kieu, ten, nhan in (('do', 'DO GIA (giam ve vung)', 'giu duoc'), ('chan', 'CHAN GIA (tang len vung)', 'bi chan')):
    print(f'\n===== {ten} =====')
    for nm, lo, hi in (('2014-20', 2014, 2020), ('2021-', 2021, 2100), ('tat ca', 2014, 2100)):
        R = [r for r in EV if r['kieu'] == kieu and lo <= r['nam'] <= hi]
        line = []
        for o in ('day', 'giua', 'mong'):
            x = [r for r in R if r['o'] == o]
            line.append(f"{o}: n {len(x)} lai10 {np.mean([r['r'] for r in x]):+.2f}% {nhan} {np.mean([r['ok'] for r in x])*100:.1f}%")
        m, t = hieu([r for r in R if r['o'] == 'day'], [r for r in R if r['o'] == 'mong'])
        okd = np.mean([r['ok'] for r in R if r['o'] == 'day']) - np.mean([r['ok'] for r in R if r['o'] == 'mong'])
        print(f' [{nm}] ' + ' | '.join(line) + f'\n        day - mong: lai {m:+.2f} (t {t:+.2f}), ty le {nhan} {okd*100:+.1f} diem')
        if nm == 'tat ca': pvals.append((f'{kieu} lai', math.erfc(abs(t)/math.sqrt(2))))
# ty le giu/chan: kiem dinh ty le hai mau (cum theo thang la xap xi)
for kieu in ('do', 'chan'):
    a = [r['ok'] for r in EV if r['kieu'] == kieu and r['o'] == 'day']; b = [r['ok'] for r in EV if r['kieu'] == kieu and r['o'] == 'mong']
    pa, pb = np.mean(a), np.mean(b); pp = (sum(a)+sum(b))/(len(a)+len(b)); z = (pa-pb)/math.sqrt(pp*(1-pp)*(1/len(a)+1/len(b)))
    pvals.append((f'{kieu} ty le', math.erfc(abs(z)/math.sqrt(2)))); print(f'{kieu}: ty le day {pa*100:.1f}% vs mong {pb*100:.1f}% z {z:+.2f}')
# ===== Phep thu 2: hang phia tren diem no B* =====
D = []
for tk, b in bc['d'].items():
    if tk not in gia: continue
    oh = gia[tk]; qe = E.quy_tu_dong(b['eng'])
    mk, deals = E.engine(oh, 'HN' if b['b'] == 'HN' else 'HO', E.qs_av(qe, lambda k: E.npy_lnst(qe, k)))
    xs = [d for d in deals if d['x']]
    if not xs: continue
    l = np.array(oh['l'], float); h = np.array(oh['h'], float); v = np.array(oh['v'], float); c = oh['c']
    idx = {d['i']: d for d in xs}
    for i, prof, b0 in profiles(l, h, v, 250):
        if i in idx:
            bb = int(math.floor(math.log(c[i])/STEP)); tot = prof.sum()
            if tot > 0: D.append(dict(t=tk, nam=P.ngay_ts(idx[i]['ts']).year, p=idx[i]['pnl']*100, tren=prof[bb-b0+1:].sum()/tot*100))
D.sort(key=lambda r: r['tren']); k3 = len(D)//3
it, nh = D[:k3], D[-k3:]
def w(a, b):
    ma, mb = st.mean(a), st.mean(b); tt = (ma-mb)/math.sqrt(st.variance(a)/len(a)+st.variance(b)/len(b)); return ma, mb, tt, math.erfc(abs(tt)/math.sqrt(2))
ma, mb, tt, p = w([r['p'] for r in nh], [r['p'] for r in it]); pvals.append(('B* hang tren', p))
print(f"\n===== HANG KEP PHIA TREN DIEM NO B* ({len(D)} deal) =====")
print(f"  1/3 nhieu hang (>= {nh[0]['tren']:.1f}% KL 250 phien o tren): TB {ma:+.2f}% thang {np.mean([r['p']>0 for r in nh])*100:.0f}% | 1/3 it hang (<= {it[-1]['tren']:.1f}%): TB {mb:+.2f}% thang {np.mean([r['p']>0 for r in it])*100:.0f}% | t {tt:+.2f} p {p:.3f}")
for lo, hi in ((2014, 2020), (2021, 2100)):
    a = [r['p'] for r in nh if lo <= r['nam'] <= hi]; b2 = [r['p'] for r in it if lo <= r['nam'] <= hi]
    print(f"  {lo}-{min(hi,2026)}: nhieu n{len(a)} {np.mean(a) if a else float('nan'):+.2f} | it n{len(b2)} {np.mean(b2) if b2 else float('nan'):+.2f}")
print(f"  giua: {st.mean([r['p'] for r in D[k3:-k3]]):+.2f}%  | trung vi % hang tren: {st.median([r['tren'] for r in D]):.1f}%")
srt = sorted(pvals, key=lambda x: x[1]); q = []
for k, (nm, pv) in enumerate(srt):
    if pv <= 0.05/(len(srt)-k): q.append(nm)
    else: break
print('\np-value:', [(nm, round(pv, 4)) for nm, pv in srt], '\nqua Holm:', q or 'khong')
