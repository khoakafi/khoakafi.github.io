# He tuan vs B* ngay. python3 a_tuan.py <data/eps>
import sys, os, math, bisect, datetime as dt, json
import numpy as np
H = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(H, '..', 'pocket-pivot')); import pp_lib as P; E = P.E
bc, sk, gia = E.nap(sys.argv[1])
PHI = 0.4
def ngay(ts): return P.ngay_ts(int(ts))
TR = {k: [] for k in ('T1_XA', 'T1_XB', 'T1_XC', 'T2_XA', 'T2_XB', 'T2_XC', 'E0_dong', 'E0_mo')}
PX = {}   # ma -> (dates, closes) for MTM
def e0(c, ma10, ma20, s, fill):
    big = False
    for j in range(s+1, len(c)):
        h = j - s; p = c[j]/fill - 1
        if p >= 0.25: big = True
        if (h == 3 and p <= 0) or (h >= 3 and p <= -0.07) or (big and c[j] < ma10[j] and c[j-1] < ma10[j-1]) or (not big and h > 3 and c[j] < ma20[j] and c[j-1] < ma20[j-1]):
            return j, c[j]
    return len(c)-1, c[-1]
for tk, b in sorted(bc['d'].items()):
    if tk not in gia or len(gia[tk]['c']) < 400: continue
    oh = gia[tk]; board = 'HN' if b['b'] == 'HN' else 'HO'
    S = P.chuan_bi(oh, E.NHAY.get(tk), board); c, o, v = S['c'], np.array(oh['o'], float), S['v']; n = S['n']
    ds = [ngay(x) for x in S['t']]; PX[tk] = ([d.isoformat() for d in ds], c)
    # tuan
    wk = []; cur = None
    for i, d in enumerate(ds):
        key = d.isocalendar()[:2]
        if key != cur: wk.append([i, i]); cur = key
        else: wk[-1][1] = i
    W = len(wk)
    wc = np.array([c[e] for f, e in wk]); wv = np.array([v[f:e+1].sum() for f, e in wk])
    def ma(a, k, w): return a[k-w+1:k+1].mean() if k >= w-1 else np.nan
    m10 = np.array([ma(wc, k, 10) for k in range(W)]); m30 = np.array([ma(wc, k, 30) for k in range(W)])
    qd = E.quy_tu_dong(b['du']); ks = sorted((k for k in qd if qd[k]['co']), key=lambda k: E.ts_ngay(qd[k]['pub'])); pubs = [E.ts_ngay(qd[k]['pub']) for k in ks]
    def yeu(ts):
        x = bisect.bisect_right(pubs, ts) - 1
        if x < 0: return False
        y = E.npy_lnst(qd, ks[x]); return y is not None and 0 <= y < 25
    def ban_tuan(kv, gia_mua, luat):
        """kv = tuan mua (mua o mo cua tuan kv). Xet dong tuan tu kv tro di; ban mo cua tuan sau."""
        duoi = 0
        for k in range(kv, W):
            p = wc[k]/gia_mua - 1
            stop = p <= -0.10
            if luat == 'XA': cat = wc[k] < m10[k]
            elif luat == 'XB': duoi = duoi + 1 if wc[k] < m10[k] else 0; cat = duoi >= 2
            else: cat = wc[k] < m30[k]
            if stop or cat:
                if k + 1 < W: return wk[k+1][0], o[wk[k+1][0]]
                return wk[k][1], c[wk[k][1]]
        return n-1, c[n-1]
    def them(he, i_mua, g_mua, i_ban, g_ban, manh):
        TR[he].append(dict(t=tk, im=ds[i_mua].isoformat(), ib=ds[i_ban].isoformat(), gm=float(g_mua), gb=float(g_ban), r=(g_ban/g_mua-1)*100 - PHI,
                           nam=ds[i_mua].year, th=ds[i_mua].strftime('%Y-%m'), tuan=(i_ban-i_mua)/5, manh=float(manh)))
    # T1
    den = {L: -1 for L in ('XA', 'XB', 'XC')}
    for k in range(40, W-1):
        e = wk[k][1]
        if ds[e].year < 2014: continue
        if not (wc[k] >= 1.05*wc[k-1] and wc[k] >= wc[k-10:k].max() and wv[k] >= 1.5*wv[k-10:k].mean()): continue
        seg = wc[k-10:k]
        if (seg.max()-seg.min())/seg.min() > 0.20: continue
        if not (wc[k] > m30[k] and m30[k] >= m30[k-4]): continue
        if not (S['val20'][e] >= 15) or yeu(int(S['t'][e])): continue
        f = wk[k+1][0]
        if o[f] <= 0: continue
        for L in den:
            if f <= den[L]: continue
            ib, gb = ban_tuan(k+1, o[f], L); them('T1_' + L, f, o[f], ib, gb, (wc[k]/wc[k-1]-1)*100); den[L] = ib
    # T2 + E0
    qe = E.quy_tu_dong(b['eng'])
    mk, deals = E.engine(oh, board, E.qs_av(qe, lambda kk: E.npy_lnst(qe, kk)))
    wk_of = {}
    for k, (f, e) in enumerate(wk):
        for i in range(f, e+1): wk_of[i] = k
    den = {L: -1 for L in ('XA', 'XB', 'XC')}
    for d in deals:
        if not d['x']: continue
        i = d['i']
        if ds[i].year < 2014 or i + 1 >= n: continue
        manh = (c[i]/c[i-1]-1)*100
        j, g = e0(c, S['ma10'], S['ma20'], i, c[i]); them('E0_dong', i, c[i], j, g, manh)
        j, g = e0(c, S['ma10'], S['ma20'], i+1, o[i+1]); them('E0_mo', i+1, o[i+1], j, g, manh)
        k = wk_of[i]
        if k + 1 >= W: continue
        f = wk[k+1][0]
        for L in den:
            if f <= den[L]: continue
            ib, gb = ban_tuan(k+1, o[f], L); them('T2_' + L, f, o[f], ib, gb, manh); den[L] = ib
def t_thang(rows):
    by = {}
    for r in rows: by.setdefault(r['th'], []).append(r['r'])
    return P.nw_t([np.mean(x) for _, x in sorted(by.items())])
print('===== MOI LENH (lai rong %, da tru phi 0,4%) =====')
for he, R in TR.items():
    out = [he.ljust(8)]
    for nm, lo, hi in (('14-20', 2014, 2020), ('21-', 2021, 2100), ('tat ca', 2014, 2100)):
        x = [r for r in R if lo <= r['nam'] <= hi]
        if not x: out.append(f'{nm}: -'); continue
        m, t = t_thang(x); a = [r['r'] for r in x]
        out.append(f"{nm}: n{len(x)} TB {np.mean(a):+.2f} tv {np.median(a):+.2f} thang {np.mean([y>0 for y in a])*100:.0f}% t {t:+.2f} giu {np.mean([r['tuan'] for r in x]):.1f}t")
    print(' | '.join(out))
# ===== DANH MUC =====
cal = sorted({d for tk in PX for d in PX[tk][0] if d >= '2014-01-01'})
idx = {tk: {d: k for k, d in enumerate(PX[tk][0])} for tk in PX}
def danh_muc(R, tu, slot=5, w=0.2):
    R = [r for r in R if r['im'] >= tu]
    vao = {}
    for r in R: vao.setdefault(r['im'], []).append(r)
    ra = {}
    nav = 1.0; cash = 1.0; pos = {}; curve = []
    for d in [x for x in cal if x >= tu]:
        # ban truoc
        for key in [k for k, p in pos.items() if p['r']['ib'] == d]:
            p = pos.pop(key); cash += p['sl'] * p['r']['gb'] * (1 - 0.003)
        for r in sorted(vao.get(d, []), key=lambda r: -r['manh']):
            if len(pos) >= slot or (r['t'], r['im']) in pos: continue
            if any(k[0] == r['t'] for k in pos): continue
            tien = min(cash, nav * w)
            if tien <= 0: continue
            sl = tien * (1 - 0.001) / r['gm']; cash -= tien; pos[(r['t'], r['im'])] = dict(r=r, sl=sl)
        val = cash
        for (tk, _), p in pos.items():
            k = idx[tk].get(d)
            if k is None:   # khong giao dich ngay do -> gia gan nhat
                k = bisect.bisect_right(PX[tk][0], d) - 1
            val += p['sl'] * PX[tk][1][k]
        nav = val; curve.append((d, nav))
    return curve
def thong_ke(curve):
    v = np.array([x[1] for x in curve]); nam = len(v)/250
    cagr = v[-1]**(1/nam) - 1 if nam > 0 else 0; dd = (v/np.maximum.accumulate(v) - 1).min()
    th = {}
    for d, x in curve: th[d[:7]] = x
    m = np.array(list(th.values())); rm = m[1:]/m[:-1] - 1
    sh = rm.mean()/rm.std()*math.sqrt(12) if rm.std() > 0 else 0
    return f"tong {(v[-1]-1)*100:+7.1f}%  CAGR {cagr*100:+5.1f}%/nam  sut max {dd*100:6.1f}%  Sharpe {sh:4.2f}"
print('\n===== DANH MUC (5 vi the x 20%, khong margin) =====')
for he in ('E0_dong', 'E0_mo', 'T2_XA', 'T2_XB', 'T2_XC', 'T1_XA', 'T1_XB', 'T1_XC'):
    print(f"{he:8s} 2014->: {thong_ke(danh_muc(TR[he], '2014-01-01'))} | 2014-20: {thong_ke([x for x in danh_muc(TR[he], '2014-01-01') if x[0] < '2021-01-01'])} | 2021->: {thong_ke(danh_muc(TR[he], '2021-01-01'))}")
print('\nPhu (hau kiem chinh thuc o dac ta): 3 vi the x 33%:')
for he in ('E0_mo', 'T2_XA', 'T1_XA'):
    print(f"{he:8s} 2021->: {thong_ke(danh_muc(TR[he], '2021-01-01', 3, 1/3))}")
json.dump(TR, open(os.path.join(H, 'lenh.json'), 'w'))
