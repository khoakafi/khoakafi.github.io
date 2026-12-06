# Dac ta 2: tang truong EPS va deal pha nen. python3 c_nen.py <data/eps>
import sys, math, bisect, statistics as st, datetime as dt
sys.path.insert(0, sys.path[0]); import eps_lib as E
bc, sk, gia = E.nap(sys.argv[1])
def su_kien(oh, board):
    c, v, t = oh['c'], oh['v'], oh['t']; n = len(c); thr = 8.8 if board == 'HN' else 6.3
    sma = lambda i, w: sum(c[i-w+1:i+1])/w if i >= w-1 else None
    out = []; i = 31
    while i < n:
        if c[i-1] <= 0: i += 1; continue
        chg = (c[i]/c[i-1]-1)*100
        v20 = sum(v[i-19:i+1])/20
        ok = chg >= thr and v20 and v[i] >= 2*v20 and c[i]*v20/1e6 >= 15
        if ok:
            seg = c[i-30:i]; rng = (max(seg)-min(seg))/min(seg)*100
            hc = any((c[k]/c[k-1]-1)*100 >= thr for k in range(i-30, i) if k > 0)
            ok = not hc and rng <= 12
        if not ok: i += 1; continue
        h1, l1 = max(c[i-10:i]), min(c[i-10:i]); r10 = (h1-l1)/l1*100
        m50 = sma(i, 50)
        sao = i > 40 and rng > 0 and r10 <= 0.6*rng and (m50 is None or c[i] > m50) and rng >= 5
        fill = c[i]; big = False; j = i + 1; pnl = None
        while j < n:
            h = j - i; p = c[j]/fill - 1
            if p >= 0.25: big = True
            m10, m10p, m20, m20p = sma(j, 10), sma(j-1, 10), sma(j, 20), sma(j-1, 20)
            if (h == 3 and p <= 0) or (h >= 3 and p <= -0.07) or (big and c[j] < m10 and c[j-1] < m10p) or (not big and h > 3 and c[j] < m20 and c[j-1] < m20p):
                pnl = p; break
            j += 1
        if pnl is None: pnl = c[n-1]/fill - 1; j = n - 1
        out.append((t[i], sao, pnl*100)); i = j + 1
    return out
rows = []
for tk, b in bc['d'].items():
    if tk not in gia: continue
    qd = E.quy_tu_dong(b['du']); qe = qd; f, _ = E.pha_loang(qd, E.thuong(sk, tk))   # bo day du (bo engine chi ~30 quy); f, _ = E.pha_loang(qd, E.thuong(sk, tk))
    ks = sorted(k for k in qe if qe[k]['co']); pubs = [E.ts_ngay(qe[k]['pub']) for k in ks]
    order = sorted(range(len(ks)), key=lambda x: pubs[x]); ks = [ks[x] for x in order]; pubs = [pubs[x] for x in order]
    for ts, sao, p in su_kien(gia[tk], 'HN' if b['b'] == 'HN' else 'HO'):
        x = bisect.bisect_right(pubs, ts) - 1
        if x < 0: continue
        k = ks[x]; kp = (k[0], k[1]-1) if k[1] > 1 else (k[0]-1, 4)
        e0 = E.npy_eps_mix(qe, qd, f, k); e1 = E.npy_eps_mix(qe, qd, f, kp) if kp in qe else None
        rows.append({'t': tk, 'ts': ts, 'nam': dt.datetime.utcfromtimestamp(ts).year, 'sao': sao, 'p': p, 'e': e0, 'ep': e1, 'ln': E.npy_lnst(qe, k)})
def welch(a, b):
    ma, mb = st.mean(a), st.mean(b); va, vb = st.variance(a), st.variance(b)
    tt = (ma-mb)/math.sqrt(va/len(a)+vb/len(b)); p = math.erfc(abs(tt)/math.sqrt(2)); return ma, mb, tt, p
A = [r for r in rows if r['sao'] and r['nam'] >= 2014 and r['e'] is not None]
B = [r for r in rows if r['nam'] >= 2014 and r['e'] is not None]
print('tap A (dang B*):', len(A), 'deal | tap B (moi nen):', len(B))
TEST = [('EPS>=25%', lambda r: r['e'] >= 25), ('EPS>=50%', lambda r: r['e'] >= 50),
        ('2 quy EPS>=25%', lambda r: r['e'] >= 25 and r['ep'] is not None and r['ep'] >= 25),
        ('EPS tang toc +10d', lambda r: r['ep'] is not None and r['e'] != 999 and r['ep'] != 999 and r['e'] > r['ep'] + 10),
        ('EPS am', lambda r: r['e'] < 0), ('lo->lai', lambda r: r['e'] == 999)]
def bang(D, ten):
    print(f'\n== {ten} ==')
    res = []
    for nm, c in TEST:
        a = [r['p'] for r in D if c(r)]; b = [r['p'] for r in D if not c(r)]
        if len(a) < 2 or len(b) < 2: continue
        ma, mb, tt, p = welch(a, b)
        ky = []
        for lo, hi in ((2014, 2020), (2021, 2100)):
            a2 = [r['p'] for r in D if c(r) and lo <= r['nam'] <= hi]; b2 = [r['p'] for r in D if not c(r) and lo <= r['nam'] <= hi]
            ky.append(f"{st.mean(a2) if a2 else float('nan'):+.2f}/{st.mean(b2) if b2 else float('nan'):+.2f} (n {len(a2)})")
        res.append((nm, p))
        print(f'  {nm:18s} n {len(a):4d} vs {len(b):4d}: {ma:+.2f}% vs {mb:+.2f}%  t {tt:+.2f} p {p:.3f} | 14-20: {ky[0]} | 21-: {ky[1]}')
    # Holm
    srt = sorted(res, key=lambda x: x[1]); m = len(srt); qua = []
    for i, (nm, p) in enumerate(srt):
        if p <= 0.05/(m-i): qua.append(nm)
        else: break
    print('  qua Holm:', qua or 'khong')
bang(A, 'Tap A: dang B* (bo qua loc W)'); bang(B, 'Tap B: moi nen')
# nhom theo muc EPS / LN tren tap A
print('\n== Tap A theo muc tang truong (lai TB/deal, thang) ==')
for bien in ('e', 'ln'):
    print(' ', 'EPS' if bien == 'e' else 'LN ', end=': ')
    for nm, c in (('am', lambda x: x < 0), ('0-25', lambda x: 0 <= x < 25), ('25-50', lambda x: 25 <= x < 50), ('50-100', lambda x: 50 <= x < 100), ('>=100', lambda x: 100 <= x < 999), ('lo->lai', lambda x: x == 999)):
        a = [r['p'] for r in A if r[bien] is not None and c(r[bien])]
        if a: print(f'{nm} n{len(a)} {st.mean(a):+.2f}% ({sum(x>0 for x in a)/len(a)*100:.0f}%)', end=' | ')
    print()
print('\n== Thay luat W tren tap A (tong lai %, so deal) ==')
for nm, c in (('khong loc', lambda r: True), ('luat hien tai: bo LN 0-25', lambda r: not (r['ln'] is not None and 0 <= r['ln'] < 25)),
              ('chi EPS>=25 (gom lo->lai)', lambda r: r['e'] >= 25), ('bo EPS 0-25', lambda r: not (0 <= r['e'] < 25)),
              ('bo EPS <25 tru lo->lai', lambda r: r['e'] >= 25)):
    for lo, hi in ((2014, 2020), (2021, 2100), (2014, 2100)):
        a = [r['p'] for r in A if c(r) and lo <= r['nam'] <= hi]
        print(f'  {nm:28s} {lo}-{min(hi,2026)}: {len(a):4d} deal, tong {sum(a):+8.1f}%, TB {st.mean(a) if a else 0:+.2f}%')
