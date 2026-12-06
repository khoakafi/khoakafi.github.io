# HAU KIEM (sau khi thay so a_pp.txt, khong thuoc dac ta): PP trong nen dang B* (10/30 <= 0,6, nen 5-12%) va ty le no B* sau do.
import sys, os, json, re, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import pp_lib as P; E = P.E
bc, sk, gia = E.nap(sys.argv[1])
sig = json.loads(re.sub(r'^window\.SIGS=|;\s*$', '', open(sys.argv[2]).read().strip()))
R = {'P0': [], 'GA': []}
for tk, b in sorted(bc['d'].items()):
    if tk not in gia or len(gia[tk]['c']) < 300: continue
    S = P.chuan_bi(gia[tk], E.NHAY.get(tk), 'HN' if b['b'] == 'HN' else 'HO'); c = S['c']
    xs = [list(S['t']).index(m[0]) for m in (sig['t'].get(tk, {}).get('m') or []) if m[1] == 'X' and m[0] in set(S['t'])]
    den = {'P0': -1, 'GA': -1}
    for i in range(260, S['n'] - 1):
        d = P.dieu_kien(S, i)
        if not d or not d['nen_xh'] or not (d['tang'] and d['sat']): continue
        g = 'P0' if d['ppkl'] else ('GA' if d['kl_thap'] else None)
        if not g or i <= den[g]: continue
        s10 = c[i-10:i]; s30 = c[i-30:i]; r10 = (s10.max()-s10.min())/s10.min()*100; r30 = (s30.max()-s30.min())/s30.min()*100
        if not (5 <= r30 <= 12 and r10 <= 0.6*r30): continue
        j, p, _ = P.ban(S, i, 'X1'); den[g] = j
        no = any(i < x <= i + 20 for x in xs)
        R[g].append({'nam': P.ngay_ts(int(S['t'][i])).year, 'thang': P.ngay_ts(int(S['t'][i])).strftime('%Y-%m'), 'r': p - P.PHI, 'no': no})
for g in R:
    for nm, lo, hi in (('2014-20', 2014, 2020), ('2021-', 2021, 2100), ('tat ca', 2014, 2100)):
        x = [r for r in R[g] if lo <= r['nam'] <= hi]
        if not x: continue
        m, tt = P.t_cum_thang(x)
        print(f"{g} {nm:8s} n {len(x):4d} TB {np.mean([r['r'] for r in x]):+.2f}% thang {np.mean([r['r']>0 for r in x])*100:.0f}% t {tt:+.2f} | no B* trong 20 phien: {np.mean([r['no'] for r in x])*100:.1f}% | khong no: TB {np.mean([r['r'] for r in x if not r['no']]):+.2f}%")
