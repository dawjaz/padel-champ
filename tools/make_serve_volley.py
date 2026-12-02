# Serve (three strengths) and volley (full padel sound) from the owner's hall recordings (v0.194). Run from the repo root:
#   python3 tools/make_serve_volley.py     (needs ffmpeg, numpy, scipy; it re-runs make_hall_hits.py first, that is harmless)
#   serve_hard_01/02 : heavy, long, with low body       -> Hard glass, At opponent (fast serves)
#   serve_mid_01/02  : full flat serve                   -> Spin glass
#   serve_soft_01/02 : darker, a little lower, shorter   -> T-serve (slow, safe)
#   volley_full_01/02/03 : tighter and higher, short, loud, with presence -> volley / block (no quiet volleys)
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__)))
import make_hall_hits as h
import numpy as np, scipy.signal as sg
SR = h.SR
def body(y, gain_db):   # extra low body (the heavy "thock"): add the low-passed signal
    return y + (10 ** (gain_db / 20) - 1) * h.lp(y, 320)
a = h.prepare('odbicie1', 0.60); b = h.prepare('odbicie2', 0.55); c = h.prepare('odbicie3', 0.60)
h.save('serve_hard_01', body(h.shelf(a, 2500, 3.0), 4.0), +2.5)
h.save('serve_hard_02', np.tanh(1.4 * body(h.shelf(h.shift(b, 0.96), 3000, 4.0), 3.0)), +2.0)
h.save('serve_mid_01', h.shelf(h.shift(a, 1.02), 2500, 2.0), +0.5)
h.save('serve_mid_02', body(h.shelf(c, 2800, 3.0), 2.0), +0.8)
h.save('serve_soft_01', h.tail(h.lp(h.shift(c, 0.95), 5000), 0.5, 0.2), -2.0)
h.save('serve_soft_02', h.tail(h.lp(h.shift(b, 0.92), 4500), 0.45, 0.18), -2.5)
h.save('volley_full_01', h.tail(h.shelf(h.shift(a, 1.06), 2500, 3.0), 0.32, 0.12), +1.2)
h.save('volley_full_02', h.tail(np.tanh(1.3 * h.shelf(h.shift(b, 1.04), 3000, 3.0)), 0.30, 0.12), +1.0)
h.save('volley_full_03', h.tail(body(h.shelf(h.shift(c, 1.08), 2600, 3.0), 2.0), 0.34, 0.14), +1.5)
