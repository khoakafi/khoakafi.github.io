# Thu vien nghien cuu EPS (06/12/2026). Port dung engine.js (kafi-core) phan tin hieu + luat ban E0.
import gzip, json, math, datetime as dt
from collections import defaultdict

NHAY = {}
def nap(thu_muc):
    r = lambda f: json.load(gzip.open(f'{thu_muc}/{f}'))
    import os
    if os.path.exists(f'{thu_muc}/nhay_gia.json.gz'): NHAY.update({k: v['nh'] for k, v in r('nhay_gia.json.gz')['d'].items()})
    else: print('!! chua co nhay_gia.json.gz -> chi dung su kien tu 2022')
    return r('bctc.json.gz'), r('su_kien.json.gz'), r('gia.json.gz')
def thuong(sk, t): return he_so_thuong(sk.get(t, []), NHAY.get(t))

def ngay(s): return dt.date.fromisoformat(s)
def ts_ngay(s): return int(dt.datetime(*map(int, s.split('-')), tzinfo=dt.timezone.utc).timestamp())
def cuoi_quy(y, q): return dt.date(y, 3*q, [31,30,30,31][q-1])

def quy_tu_dong(rows, codes_np=(23000, 23003)):
    """rows [itemCode, fiscalDate, value, createdDate] -> {(y,q): {'np':, 'pub': 'YYYY-MM-DD', 'cp': von_dl/1e4}}"""
    out = {}
    for ic, fd, v, cd in rows:
        if len(fd) != 10: continue
        y, q = int(fd[:4]), (int(fd[5:7]) + 2)//3
        o = out.setdefault((y, q), {'np': None, 'np2': None, 'pub': None, 'cp': None, 'co': False})
        if ic == 23000: o['np'] = v
        elif ic == 23003: o['np2'] = v
        elif ic == 14110: o['cp'] = v/1e4 if v else None
        if ic in (21001, 421701, 23000, 23003): o['co'] = True
        if len(cd) == 10 and (o['pub'] is None or cd < o['pub']): o['pub'] = cd
    for k, o in out.items():
        if o['np'] is None: o['np'] = o['np2']
        if o['pub'] is None:
            o['pub'] = (cuoi_quy(*k) + dt.timedelta(days=30)).isoformat()
    return out

def he_so_thuong(sk, nh=None, h_min=1.04):
    """[(ngay GDKHQ, he so)]: su kien STOCKDIV/KINDDIV (ty le 100:x, VNDirect chi co tu 2022)
    + buoc nhay he so dieu chinh gia close/adClose >= h_min (thuong CP; co tuc tien thuong < 4%) cho giai doan truoc."""
    by = {}
    for typ, d, ratio, note in sk:
        if ratio and ratio > 0 and len(d) == 10: by[ngay(d)] = by.get(ngay(d), 0) + ratio/100   # cung ngay: cong ty le
    out = [(d, 1 + r) for d, r in by.items()]
    for d, h in (nh or []):
        if h < h_min: continue
        near = [i for i, (x, _) in enumerate(out) if abs((ngay(d) - x).days) <= 5]
        if not near: out.append((ngay(d), h)); continue
        ev = math.prod(out[i][1] for i in near)
        if h > ev * 1.02: out.append((ngay(d), h / ev))
    return sorted(out)

def pha_loang(qs, thuong, nguong=0.03):
    """Moi quy: phan pha loang that = buoc nhay CP / he so thuong khop. Tra {(y,q): f} va thong ke."""
    keys = sorted(k for k in qs if qs[k]['cp'])
    f = {}; tk = defaultdict(int)
    for a, b in zip(keys, keys[1:]):
        ya, qa = a; yb, qb = b
        if (yb*4 + qb) - (ya*4 + qa) != 1: continue
        j = qs[b]['cp'] / qs[a]['cp']
        lo, hi = cuoi_quy(*a) - dt.timedelta(days=60), cuoi_quy(*b)
        ung = [h for d, h in thuong if lo < d <= hi]
        r = j
        if abs(j - 1) > 0.005:
            # thu tung dot va tich cac dot
            cand = ung + ([math.prod(ung)] if len(ung) > 1 else [])
            best = None
            for h in cand:
                if abs(j/h - 1) < nguong and (best is None or abs(j/h - 1) < abs(j/best - 1)): best = h
            # thuong + phat hanh cung luc: so CP tang hon he so thuong -> phan du la pha loang
            if best is None and ung:
                h = math.prod(ung)
                if j > h * (1 + nguong): best = h; tk['thuong_cong_phat_hanh'] += 1
            if best is not None: r = j/best; tk['thuong_khop'] += 1
            elif j > 1: tk['pha_loang_that'] += 1
            else: tk['giam_cp'] += 1
        f[b] = r
    return f, tk

def npy_lnst(qs, k):
    y, q = k; pv = qs.get((y-1, q)); cur = qs.get(k)
    if not pv or not cur: return None
    n1, n0 = cur['np'], pv['np']
    if n1 is None or not n0: return None
    return 999 if (n0 < 0 and n1 > 0) else (n1/abs(n0) - 1)*100

def d4(f, k):
    y, q = k; out = 1.0; thieu = False
    for s in range(4):
        qq = (y, q - s) if q - s >= 1 else (y - 1, q - s + 4)
        if qq in f: out *= f[qq]
        else: thieu = True
    return out, thieu

def npy_eps(qs, f, k, tho=False):
    y, q = k; pv = qs.get((y-1, q)); cur = qs.get(k)
    if not pv or not cur: return None
    n1, n0 = cur['np'], pv['np']
    if n1 is None or not n0: return None
    if n0 < 0 and n1 > 0: return 999
    if tho:
        if not cur['cp'] or not pv['cp']: D = 1.0
        else: D = cur['cp']/pv['cp']
    else:
        D, _ = d4(f, k)
    # EPS1/|EPS0| - 1 = (n1/D)/|n0| - 1
    return ((n1/D)/abs(n0) - 1)*100

def qs_av(qs, ham):
    out = []
    for k in sorted(qs):
        o = qs[k]
        if not o['co']: continue
        out.append((ts_ngay(o['pub']), ham(k)))
    out.sort(key=lambda x: x[0])
    return out

def engine(oh, board, qsav):
    c, v, t = oh['c'], oh['v'], oh['t']; n = len(c)
    pubs = [p for p, _ in qsav]
    import bisect
    def npy_at(ts):
        i = bisect.bisect_right(pubs, ts) - 1
        return qsav[i][1] if i >= 0 else None
    def grade(ts):
        y = npy_at(ts); return 0 if (y is not None and 0 <= y < 25) else 1
    thr = 8.8 if board == 'HN' else 6.3
    def sma(i, w, a):
        return sum(a[i-w+1:i+1])/w if i >= w-1 else None
    ma20 = [sma(i, 20, c) for i in range(n)]; v20 = [sma(i, 20, v) for i in range(n)]
    ma10 = [sma(i, 10, c) for i in range(n)]; hi10 = [max(c[i-9:i+1]) if i >= 9 else None for i in range(n)]
    ma50 = [sma(i, 50, c) for i in range(n)]
    def base(i):
        seg = c[i-30:i]; hc = any(k > 0 and (c[k]/c[k-1]-1)*100 >= thr for k in range(i-30, i))
        return (max(seg)-min(seg))/min(seg)*100, hc
    mk = []; deals = []
    inpos = False; fill = ei = 0; big = added = False
    for i in range(31, n):
        if not inpos:
            if c[i-1] <= 0: continue
            chg = (c[i]/c[i-1]-1)*100
            if chg < thr: continue
            if not v20[i] or v[i] < 2.0*v20[i]: continue
            if c[i]*v20[i]/1e6 < 15: continue
            rng, hc = base(i)
            if hc or rng > 12: continue
            if not grade(t[i]): mk.append([t[i], 'W', i]); continue
            inpos = True; fill = c[i]; ei = i; big = added = False
            mk.append([t[i], 'T' if rng < 5 else 'B', i])
        else:
            h = i - ei; pnl = c[i]/fill - 1
            if pnl >= 0.25: big = True
            if not added and 3 < h <= 7 and 0.10 <= pnl < 0.20 and hi10[i] and c[i] >= hi10[i]*0.999: added = True
            rs = None
            if h == 3 and pnl <= 0: rs = 'T+3'
            elif h >= 3 and pnl <= -0.07: rs = 'CL7'
            elif big and ma10[i] and c[i] < ma10[i] and c[i-1] < ma10[i-1]: rs = 'MA10'
            elif not big and h > 3 and ma20[i] and c[i] < ma20[i] and c[i-1] < ma20[i-1]: rs = 'MA20'
            if rs:
                deals.append({'i': ei, 'ts': t[ei], 'j': i, 'pnl': pnl, 'ly_do': rs}); inpos = False
    if inpos: deals.append({'i': ei, 'ts': t[ei], 'j': n-1, 'pnl': c[n-1]/fill-1, 'ly_do': 'mo'})
    # B -> X
    sao = set()
    for m in mk:
        if m[1] != 'B': continue
        i2 = m[2]
        if i2 <= 40: continue
        h1, l1 = max(c[i2-10:i2]), min(c[i2-10:i2]); h3, l3 = max(c[i2-30:i2]), min(c[i2-30:i2])
        r10, r30 = (h1-l1)/l1*100, (h3-l3)/l3*100
        if not (r30 > 0 and r10 <= 0.6*r30): continue
        if ma50[i2] is not None and not (c[i2] > ma50[i2]): continue
        m[1] = 'X'; sao.add(m[0])
    for d in deals: d['x'] = d['ts'] in sao
    # W co phai la ung vien sao khong (de biet W chan deal sao nao)
    for m in mk:
        if m[1] != 'W': continue
        i2 = m[2]
        if i2 <= 40: m.append(False); continue
        h1, l1 = max(c[i2-10:i2]), min(c[i2-10:i2]); h3, l3 = max(c[i2-30:i2]), min(c[i2-30:i2])
        r10, r30 = (h1-l1)/l1*100, (h3-l3)/l3*100
        ok = r30 > 0 and r10 <= 0.6*r30 and (ma50[i2] is None or c[i2] > ma50[i2]) and r30 >= 5
        m.append(ok)
    return mk, deals

def npy_eps_mix(qe, qd, f, k, tho=False):
    """Giu dung LN + as-of cua bo engine (qe), lay so CP/pha loang tu bo day du (qd)."""
    a = npy_lnst(qe, k)
    if a is None or a == 999: return a
    y, q = k
    if tho:
        c1 = (qd.get(k) or {}).get('cp'); c0 = (qd.get((y-1, q)) or {}).get('cp')
        D = c1/c0 if c1 and c0 else 1.0
    else:
        D, _ = d4(f, k)
    n1, n0 = qe[k]['np'], qe[(y-1, q)]['np']
    return ((n1/D)/abs(n0) - 1)*100
