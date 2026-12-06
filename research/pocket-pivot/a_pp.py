# Pocket Pivot: H1-H3 + doi chung. python3 a_pp.py <data/eps> <signals_data.js>
import sys, os, json, re, random, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import pp_lib as P; E = P.E
bc, sk, gia = E.nap(sys.argv[1])
sig = json.loads(re.sub(r'^window\.SIGS=|;\s*$', '', open(sys.argv[2]).read().strip()))
random.seed(7)
LUAT = ('X1', 'X2', 'H20', 'H60')
nhom = {'P0': [], 'GA': [], 'GB': []}
pp_truoc_sao = []
cache = {}
for tk, b in sorted(bc['d'].items()):
    if tk not in gia or len(gia[tk]['c']) < 300: continue
    S = P.chuan_bi(gia[tk], E.NHAY.get(tk), 'HN' if b['b'] == 'HN' else 'HO'); cache[tk] = S
    qd = E.quy_tu_dong(b['du']); f, _ = E.pha_loang(qd, E.thuong(sk, tk))
    ks = sorted((k for k in qd if qd[k]['co']), key=lambda k: E.ts_ngay(qd[k]['pub'])); pubs = [E.ts_ngay(qd[k]['pub']) for k in ks]
    def eps_at(ts):
        x = P.bisect.bisect_right(pubs, ts) - 1
        return None if x < 0 else E.npy_eps_mix(qd, qd, f, ks[x])
    ban_den = {g: -1 for g in nhom}
    pp_ngay = []
    for i in range(260, S['n'] - 1):
        d = P.dieu_kien(S, i)
        if not d or not d['nen_xh']: continue
        g = None
        if d['tang'] and d['ppkl'] and d['sat']: g = 'P0'; pp_ngay.append(i)
        elif d['tang'] and d['sat'] and d['kl_thap']: g = 'GA'
        cands = [g] if g else []
        if random.random() < 0.2: cands.append('GB')
        for gg in cands:
            if i <= ban_den[gg]: continue
            r = {'t': tk, 'i': i, 'ts': int(S['t'][i]), 'nam': P.ngay_ts(int(S['t'][i])).year, 'thang': P.ngay_ts(int(S['t'][i])).strftime('%Y-%m'), 'eps': eps_at(int(S['t'][i]))}
            for L in LUAT:
                j, p, mo = P.ban(S, i, L); r[L] = p - P.PHI; r[L + 'j'] = j
            ban_den[gg] = r['X1j']
            nhom[gg].append(r)
    # (a) PP trong 20 phien truoc deal B* that
    for m in (sig['t'].get(tk, {}).get('m') or []):
        if m[1] != 'X': continue
        try: ix = list(S['t']).index(m[0])
        except ValueError: continue
        truoc = [k for k in pp_ngay if ix-20 <= k < ix]
        pp_truoc_sao.append((tk, P.ngay_ts(m[0]).isoformat(), len(truoc), (S['c'][ix]/S['c'][truoc[0]]-1)*100 if truoc else None))
# vuot TB deu: loi trung binh cung khoang giu - dung GB lam doi chung thi truong trong nen
def tom(rows, L='X1'):
    x = [r[L] for r in rows]
    if not x: return 'n 0'
    m, tt = P.t_cum_thang([dict(thang=r['thang'], r=r[L]) for r in rows])
    return f"n {len(x):5d}  TB {np.mean(x):+6.2f}%  trung vi {np.median(x):+6.2f}%  thang {np.mean([v>0 for v in x])*100:3.0f}%  t(thang) {tt:+.2f}"
KY = (('2014-20', 2014, 2020), ('2021-', 2021, 2100), ('tat ca', 2014, 2100))
for L in LUAT:
    print(f'\n===== Luat ban {L} =====')
    for nm, lo, hi in KY:
        print(f' [{nm}]')
        for g in ('P0', 'GA', 'GB'):
            print(f'   {g}: ' + tom([r for r in nhom[g] if lo <= r['nam'] <= hi], L))
# hieu P0 - GA theo thang
def hieu(a, b, L='X1'):
    ma = {}; mb = {}
    for r in a: ma.setdefault(r['thang'], []).append(r[L])
    for r in b: mb.setdefault(r['thang'], []).append(r[L])
    ks = sorted(set(ma) & set(mb)); return P.nw_t([np.mean(ma[k]) - np.mean(mb[k]) for k in ks])
print('\n===== H1: P0 - GA (X1), theo thang =====')
for nm, lo, hi in KY:
    m, tt = hieu([r for r in nhom['P0'] if lo <= r['nam'] <= hi], [r for r in nhom['GA'] if lo <= r['nam'] <= hi]); print(f'  {nm}: {m:+.2f} (t {tt:+.2f})')
    m, tt = hieu([r for r in nhom['P0'] if lo <= r['nam'] <= hi], [r for r in nhom['GB'] if lo <= r['nam'] <= hi]); print(f'  {nm}: P0 - GB {m:+.2f} (t {tt:+.2f})')
print('\n===== H2/H3: loc EPS tren P0 (X1) =====')
for nm, lo, hi in KY:
    R = [r for r in nhom['P0'] if lo <= r['nam'] <= hi and r['eps'] is not None]
    print(f' [{nm}] co EPS: ' + tom(R))
    print('   bo EPS 0-25 : ' + tom([r for r in R if not (0 <= r['eps'] < 25)]))
    print('   chi EPS>=25 : ' + tom([r for r in R if r['eps'] >= 25]))
    print('   EPS 0-25    : ' + tom([r for r in R if 0 <= r['eps'] < 25]))
    print('   EPS am      : ' + tom([r for r in R if r['eps'] < 0]))
print('\n===== (a) PP trong 20 phien truoc deal B* =====')
co = [x for x in pp_truoc_sao if x[2] > 0]
print(f'  {len(co)}/{len(pp_truoc_sao)} deal B* co PP truoc; gia no cao hon gia PP dau tien: TB {np.mean([x[3] for x in co]):+.1f}%')
json.dump({g: nhom[g] for g in nhom}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lenh.json'), 'w'))
