# H3: toan thi truong. Vuot TB deu (ma thanh khoan) 60 phien sau ngay as-of. python3 b_toan_tt.py <data/eps>
import sys, bisect, math, statistics as st
from collections import defaultdict
sys.path.insert(0, sys.path[0]); import eps_lib as E
bc, sk, gia = E.nap(sys.argv[1])
H = int(sys.argv[2]) if len(sys.argv) > 2 else 60
# loi nhuan H phien tu moi ngay, theo ngay
fw = defaultdict(dict)   # ts -> {ma: ret}
for t, oh in gia.items():
    c, v, ts = oh['c'], oh['v'], oh['t']
    for i in range(20, len(c) - H):
        val = sum(c[k]*v[k] for k in range(i-19, i+1))/20/1e6
        if val < 1 or c[i] <= 0: continue
        fw[ts[i]][t] = c[i+H]/c[i] - 1
bm = {d: st.mean(m.values()) for d, m in fw.items() if len(m) >= 20}
ev = []
for t, b in bc['d'].items():
    if t not in gia: continue
    qe = E.quy_tu_dong(b['eng']); qd = E.quy_tu_dong(b['du'])
    f, _ = E.pha_loang(qd, E.he_so_thuong(sk.get(t, [])))
    ts = gia[t]['t']
    for k in qd:
        if k[0] < 2014 or not qd[k]['co']: continue
        a = E.npy_lnst(qd, k)
        if a is None or a == 999: continue
        e = E.npy_eps(qd, f, k); r = E.npy_eps(qd, f, k, tho=True)
        i = bisect.bisect_right(ts, E.ts_ngay(qd[k]['pub']))   # phien SAU ngay as-of
        if i >= len(ts) or ts[i] not in fw or t not in fw[ts[i]] or ts[i] not in bm: continue
        ev.append({'t': t, 'k': k, 'ln': a, 'eps': e, 'tho': r, 'x': (fw[ts[i]][t] - bm[ts[i]])*100})
print('su kien', len(ev), '| H =', H)
def nw(x, L=2):
    n = len(x); m = sum(x)/n; d = [y - m for y in x]
    g0 = sum(y*y for y in d)/n; s = g0
    for l in range(1, L+1): s += 2*(1 - l/(L+1))*sum(d[i]*d[i-l] for i in range(l, n))/n
    return m, m/math.sqrt(s/n) if s > 0 else float('nan')
def ky(e): return 'hoc' if e['k'][0] <= 2020 else 'kiem'
for gd in ('hoc', 'kiem'):
    E2 = [e for e in ev if ky(e) == gd]
    print(f'\n===== {gd} ({"2014-2020" if gd=="hoc" else "2021-nay"}), {len(E2)} su kien =====')
    # nhom
    g = lambda c: [e['x'] for e in E2 if c(e)]
    for ten, c in [('LN>=0', lambda e: e['ln'] >= 0), ('EPS>=0', lambda e: e['eps'] >= 0), ('LN<0', lambda e: e['ln'] < 0),
                   ('LN>=0 & EPS<0 (pha loang)', lambda e: e['ln'] >= 0 and e['eps'] < 0),
                   ('LN<0 & EPS>=0', lambda e: e['ln'] < 0 and e['eps'] >= 0)]:
        x = g(c); print(f'  {ten:30s} n={len(x):6d}  vuot TB {st.mean(x) if x else float("nan"):+.2f}%  thang {sum(y>0 for y in x)/max(1,len(x))*100:.0f}%')
    # so sanh cung khoang LN YoY
    print('  -- cung khoang LN YoY: pha loang (EPS<0) vs khong (EPS>=0)')
    for lo, hi in ((0, 10), (10, 25), (25, 50), (50, 1e9)):
        a = [e['x'] for e in E2 if lo <= e['ln'] < hi and e['eps'] < 0]
        b = [e['x'] for e in E2 if lo <= e['ln'] < hi and e['eps'] >= 0]
        if a: print(f'    LN {lo}-{hi if hi<1e9 else "+"}%: pha loang n={len(a)} {st.mean(a):+.2f}% | khong n={len(b)} {st.mean(b):+.2f}%')
    # nhom 5: theo tung quy tai chinh
    for bien in ('ln', 'eps', 'tho'):
        pass
    by = defaultdict(list)
    for e in E2: by[e['k']].append(e)
    sp = {'ln': [], 'eps': [], 'tho': []}; dif = []; dif2 = []
    for k in sorted(by):
        L = by[k]
        if len(L) < 50: continue
        row = {}
        for bien in ('ln', 'eps', 'tho'):
            s = sorted(L, key=lambda e: e[bien]); q = len(s)//5
            row[bien] = st.mean(e['x'] for e in s[-q:]) - st.mean(e['x'] for e in s[:q])
            sp[bien].append(row[bien])
        dif.append(row['eps'] - row['ln']); dif2.append(row['tho'] - row['ln'])
    for bien in ('ln', 'eps', 'tho'):
        m, tt = nw(sp[bien]); print(f'  nhom5 cao-thap theo {bien:4s}: {m:+.2f}%/quy (t {tt:.2f}, {len(sp[bien])} quy)')
    m, tt = nw(dif); print(f'  hieu EPS - LN: {m:+.3f} (t {tt:.2f}) | thang {sum(d>0 for d in dif)}/{len(dif)} quy')
    m, tt = nw(dif2); print(f'  hieu EPS tho - LN: {m:+.3f} (t {tt:.2f})')
