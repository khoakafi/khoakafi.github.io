# Do doc MA50 tai diem mua B*. python3 a_ma50.py <data/eps>
import sys, os, math, statistics as st, datetime as dt
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'eps')); import eps_lib as E
bc, sk, gia = E.nap(sys.argv[1])
D = []
for t, b in bc['d'].items():
    if t not in gia: continue
    qe = E.quy_tu_dong(b['eng']); oh = gia[t]; c = oh['c']
    mk, deals = E.engine(oh, 'HN' if b['b'] == 'HN' else 'HO', E.qs_av(qe, lambda k: E.npy_lnst(qe, k)))
    ma = lambda i, w: sum(c[i-w+1:i+1])/w if i >= w-1 else None
    for d in deals:
        if not d['x']: continue
        i = d['i']; m50, m50_20, m50_10, m200 = ma(i, 50), ma(i-20, 50), ma(i-10, 50), ma(i, 200)
        D.append(dict(t=t, d=dt.date.fromtimestamp(d['ts']).isoformat(), nam=dt.date.fromtimestamp(d['ts']).year, p=d['pnl']*100, ly=d['ly_do'],
                      d20=(m50/m50_20-1)*100 if m50_20 else None, d10=(m50/m50_10-1)*100 if m50_10 else None,
                      m50m200=(m50 < m200) if m200 else None, gm200=(c[i] < m200) if m200 else None))
print('deal B*:', len(D))
def welch(a, b):
    ma_, mb = st.mean(a), st.mean(b); se = math.sqrt(st.variance(a)/len(a) + st.variance(b)/len(b)); tt = (ma_-mb)/se
    return ma_, mb, tt, math.erfc(abs(tt)/math.sqrt(2))
TEST = [('MA50 cam xuong (D20<0)', lambda r: r['d20'] is not None and r['d20'] < 0), ('D10<0', lambda r: r['d10'] is not None and r['d10'] < 0),
        ('MA50 < MA200', lambda r: r['m50m200'] is True), ('gia < MA200', lambda r: r['gm200'] is True)]
res = []
for nm, f in TEST:
    a = [r['p'] for r in D if f(r)]; b = [r['p'] for r in D if not f(r)]
    ma_, mb, tt, p = welch(a, b); res.append((nm, p))
    ky = []
    for lo, hi in ((2014, 2020), (2021, 2100)):
        a2 = [r['p'] for r in D if f(r) and lo <= r['nam'] <= hi]; b2 = [r['p'] for r in D if not f(r) and lo <= r['nam'] <= hi]
        ky.append(f"{st.mean(a2) if a2 else float('nan'):+.2f} (n{len(a2)}) vs {st.mean(b2) if b2 else float('nan'):+.2f}")
    print(f"{nm:24s} n {len(a):3d} vs {len(b):3d}: {ma_:+.2f}% vs {mb:+.2f}%  thang {sum(x>0 for x in a)}/{len(a)} vs {sum(x>0 for x in b)}/{len(b)}  t {tt:+.2f} p {p:.3f} | <=2020 {ky[0]} | 2021- {ky[1]} | bo nhom: tong {sum(b):+.0f} vs {sum(a)+sum(b):+.0f}")
srt = sorted(res, key=lambda x: x[1]); q = []
for k, (nm, p) in enumerate(srt):
    if p <= 0.05/(len(srt)-k): q.append(nm)
    else: break
print('qua Holm:', q or 'khong')
print('\nTheo muc doc D20:')
for lo, hi in ((-99, -3), (-3, -1), (-1, 0), (0, 1), (1, 3), (3, 6), (6, 99)):
    x = [r['p'] for r in D if r['d20'] is not None and lo <= r['d20'] < hi]
    if x: print(f"  D20 {lo:+}..{hi:+}%: n {len(x):3d} TB {st.mean(x):+6.2f}% tv {st.median(x):+6.2f}% thang {sum(v>0 for v in x)}/{len(x)}")
print('\nCa anh Khoa hoi + nhom MA50 cam xuong:')
for r in sorted(D, key=lambda r: r['d']):
    if r['t'] in ('VCK', 'VCG') or (r['d20'] is not None and r['d20'] < 0):
        print(f"  {r['t']:4s} {r['d']} D20 {r['d20']:+.2f}% D10 {r['d10']:+.2f}% MA50<MA200 {r['m50m200']} -> {r['p']:+.1f}% ({r['ly']})")
