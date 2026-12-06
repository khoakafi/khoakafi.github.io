# H1 + H2: pha loang, tai tao engine bang LNST, doi sang EPS. python3 a_bstar.py <thu muc data/eps> <signals_data.js>
import sys, json, re, random, datetime as dt
from collections import Counter
sys.path.insert(0, sys.path[0]); import eps_lib as E
bc, sk, gia = E.nap(sys.argv[1])
sig = json.loads(re.sub(r'^window\.SIGS=|;\s*$', '', open(sys.argv[2]).read().strip()))
X_that = {(t, m[0]) for t, o in sig['t'].items() for m in o['m'] if m[1] == 'X'}
nhom = lambda y: None if y is None else ('<0' if y < 0 else ('0-25' if y < 25 else '>=25'))
# H1
tk_all = Counter(); doi = Counter(); n = 0; dl = Counter()
ket = {'lnst': [], 'eps': [], 'tho': []}
khop_x = 0; ds_x = set()
for t, b in bc['d'].items():
    if t not in gia: continue
    qe = E.quy_tu_dong(b['eng']); qd = E.quy_tu_dong(b['du'])
    f, tk = E.pha_loang(qd, E.thuong(sk, t)); tk_all.update(tk)
    for k in qe:
        if not qe[k]['co']: continue
        a = E.npy_lnst(qe, k)
        if a is None or a == 999: continue
        # D va LN lay tu du (cung so LN), qs eng de giu dung as-of
        bq = qd.get(k); pv = qd.get((k[0]-1, k[1]))
        e = E.npy_eps(qd, f, k)
        if e is None or e == 999: continue
        if k[0] < 2014: continue
        n += 1; D, thieu = E.d4(f, k)
        dl['D>=1.05' if D >= 1.05 else ('D<=0.95' if D <= 0.95 else 'xap xi 1')] += 1
        if thieu: dl['thieu_cp'] += 1
        if nhom(a) != nhom(e): doi[(nhom(a), nhom(e))] += 1
    oh = gia[t]; board = 'HN' if b['b'] == 'HN' else 'HO'
    for ten, ham in (('lnst', lambda k: E.npy_lnst(qe, k)), ('eps', lambda k: E.npy_eps_mix(qe, qd, f, k)), ('tho', lambda k: E.npy_eps_mix(qe, qd, f, k, tho=True))):
        mk, deals = E.engine(oh, board, E.qs_av(qe, ham))
        for d in deals:
            if d['x']: ket[ten].append((t, d['ts'], d['pnl'], d['ly_do']))
print('H1: quy-ma (2014-, LN YoY tinh duoc, bo lo->lai):', n)
print('  pha loang 4 quy D:', dict(dl))
print('  buoc nhay CP:', dict(tk_all))
print('  doi nhom LN -> EPS:', {f'{a}->{b}': v for (a, b), v in doi.most_common()}, 'tong', sum(doi.values()), f'({sum(doi.values())/n*100:.1f}%)')
L = {(t, ts) for t, ts, *_ in ket['lnst']}
print('\nH2: tai tao LNST: X mo phong', len(L), '| X that', len(X_that), '| khop', len(L & X_that), f'({len(L & X_that)/len(X_that)*100:.1f}% X that)')
print('  thua (mo phong co, that khong):', sorted((t, dt.date.fromtimestamp(s).isoformat()) for t, s in L - X_that)[:20])
print('  thieu (that co, mo phong khong):', sorted((t, dt.date.fromtimestamp(s).isoformat()) for t, s in X_that - L)[:20])
def tom(ds):
    p = [x[2]*100 for x in ds]; return f'{len(p)} deal, tong {sum(p):+.1f}%, TB {sum(p)/max(1,len(p)):+.2f}%, thang {sum(x>0 for x in p)}/{len(p)}'
base = {(t, ts): (p, r) for t, ts, p, r in ket['lnst']}
for ten in ('eps', 'tho'):
    cur = {(t, ts): (p, r) for t, ts, p, r in ket[ten]}
    mat = sorted(set(base) - set(cur)); them = sorted(set(cur) - set(base))
    print(f'\n== {ten.upper()} ({"EPS tru thuong" if ten=="eps" else "EPS tho LN/von dl"}) ==')
    print('  LNST:', tom(ket['lnst'])); print('  ', ten, ':', tom(ket[ten]))
    print('  mat', len(mat), ':', [(t, dt.date.fromtimestamp(s).isoformat(), f'{base[(t,s)][0]*100:+.1f}%') for t, s in mat])
    print('  them', len(them), ':', [(t, dt.date.fromtimestamp(s).isoformat(), f'{cur[(t,s)][0]*100:+.1f}%') for t, s in them])
    pm = [base[k][0]*100 for k in mat]; pt = [cur[k][0]*100 for k in them]
    delta = sum(pt) - sum(pm)
    # bootstrap: so voi rut ngau nhien cung so deal tu tap LNST (deal mat) / gia tri 0
    allp = [x[2]*100 for x in ket['lnst']]; random.seed(1); hon = 0; B = 2000
    for _ in range(B):
        sm = sum(random.sample(allp, len(pm))) if pm else 0
        hon += sm >= sum(pm)  # bo ngau nhien cung so deal ma mat nhieu lai bang/hon
    print(f'  thay doi tong lai: {delta:+.1f} diem % | deal mat TB {sum(pm)/max(1,len(pm)):+.2f}% | deal them TB {sum(pt)/max(1,len(pt)):+.2f}%')
    print(f'  bootstrap: bo ngau nhien {len(pm)} deal mat lai >= nhom EPS bo: {hon/B:.3f} (nho = EPS bo trung deal tot mot cach bat thuong; 1-p nho = EPS bo dung deal xau)')
