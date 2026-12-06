# Pocket Pivot (06/12/2026) - khung mo phong theo DAC-TA.md
import sys, os, math, bisect, datetime as dt
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'eps'))
import eps_lib as E
PHI = 0.4   # % khu hoi

def ngay_ts(ts): return dt.datetime.fromtimestamp(ts, dt.timezone.utc).date()

def chuan_bi(oh, nh, board):
    t = np.array(oh['t']); c = np.array(oh['c'], float); h = np.array(oh['h'], float); l = np.array(oh['l'], float); v = np.array(oh['v'], float)
    n = len(c)
    # he so gia goc: raw = adj * prod(h cua cac dot SAU ngay do)
    F = np.ones(n)
    for d, hs in (nh or []):
        tsd = E.ts_ngay(d)
        F[t < tsd] *= hs
    raw = c * F
    def sma(a, w):
        out = np.full(n, np.nan); cs = np.cumsum(np.insert(a, 0, 0.0))
        out[w-1:] = (cs[w:] - cs[:-w]) / w; return out
    S = dict(t=t, c=c, h=h, l=l, v=v, n=n, raw=raw, thr=8.8 if board == 'HN' else 6.3,
             ma10=sma(c, 10), ma20=sma(c, 20), ma50=sma(c, 50), val20=sma(raw*v/1e6, 20), v10=sma(v, 10))
    hi250 = np.full(n, np.nan)
    for i in range(n): hi250[i] = c[max(0, i-249):i+1].max()
    S['hi250'] = hi250
    chg = np.full(n, np.nan); chg[1:] = (c[1:]/c[:-1] - 1)*100; S['chg'] = chg
    return S

def dieu_kien(S, i):
    """tra (xu_huong_nen_ok, phien_tang_ok, pp_kl, khong_keo_xa)"""
    c, h, l, v = S['c'], S['h'], S['l'], S['v']
    if i < 260: return None
    m50, m10 = S['ma50'][i], S['ma10'][i]
    xh = c[i] > m50 and m50 > S['ma50'][i-20] and c[i] >= 0.75*S['hi250'][i]
    seg = c[i-30:i]; rng = (seg.max()-seg.min())/seg.min()*100
    tran10 = np.nanmax(S['chg'][i-10:i]) >= S['thr']
    nen = rng <= 15 and not tran10
    tk = S['val20'][i] >= 10
    chg = S['chg'][i]
    tang = c[i] > c[i-1] and chg < S['thr'] and (h[i] == l[i] or (c[i]-l[i]) >= 0.5*(h[i]-l[i]))
    giam = [k for k in range(i-10, i) if c[k] < c[k-1]]
    maxgiam = max((v[k] for k in giam), default=0.0)
    ppkl = v[i] > maxgiam and maxgiam > 0
    xa = (c[i] <= 1.05*m10 and l[i] <= 1.02*m10) or (c[i] <= 1.03*m50 and l[i] <= 1.02*m50)
    return dict(nen_xh=bool(xh and nen and tk), tang=bool(tang), ppkl=bool(ppkl), sat=bool(xa), kl_thap=bool(v[i] <= S['v10'][i-1]) if i >= 10 else False, rng=rng)

def ban(S, i, luat):
    """tra (j, loi % gop) — luat 'X1','X2','H20','H60'. Ban som nhat T+2."""
    c = S['c']; n = S['n']; fill = c[i]
    if luat in ('H20', 'H60'):
        j = min(n-1, i + int(luat[1:])); return j, (c[j]/fill-1)*100, j == n-1
    big = False
    for j in range(i+1, n):
        hh = j - i; p = c[j]/fill - 1
        if luat == 'X1':
            if p >= 0.20: big = True
            if hh < 2: continue
            if p <= -0.07: return j, p*100, False
            if big:
                if c[j] < S['ma10'][j] and c[j-1] < S['ma10'][j-1]: return j, p*100, False
            elif c[j] < S['ma50'][j] and c[j-1] < S['ma50'][j-1]: return j, p*100, False
            if hh >= 120: return j, p*100, False
        else:  # E0
            if p >= 0.25: big = True
            if hh == 3 and p <= 0: return j, p*100, False
            if hh >= 3 and p <= -0.07: return j, p*100, False
            if big and c[j] < S['ma10'][j] and c[j-1] < S['ma10'][j-1]: return j, p*100, False
            if not big and hh > 3 and c[j] < S['ma20'][j] and c[j-1] < S['ma20'][j-1]: return j, p*100, False
    return n-1, (c[n-1]/fill-1)*100, True

def nw_t(x, L=3):
    x = np.asarray(x, float); n = len(x)
    if n < 5: return float('nan'), float('nan')
    m = x.mean(); d = x - m; s = (d*d).sum()/n
    for k in range(1, L+1): s += 2*(1-k/(L+1))*(d[k:]*d[:-k]).sum()/n
    return m, m/math.sqrt(s/n) if s > 0 else float('nan')

def t_cum_thang(rows, key='r'):
    """trung binh lenh theo thang vao lenh -> chuoi thang -> NW t"""
    by = {}
    for r in rows: by.setdefault(r['thang'], []).append(r[key])
    ks = sorted(by); x = [np.mean(by[k]) for k in ks]
    return nw_t(x)
