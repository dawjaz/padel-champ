# Prototypes of the fence (mesh) hit, 3 characters x 3 strengths (soft, medium, hard), 18.12.2026 (owner: the v0.187 fence, the
# owner's recording boosted +30 dB, "sounds like breaking glass and a crowd's sigh"). Synthesis only (modal ring of the wire panel +
# frame thump + sparse rattle clicks) in the house style: HALL-like reverb, soft saturation, fade-out (docs/SOUNDS.md).
# Run from the repo root: OUT=/some/dir python3 tools/make_mesh_proto.py  (needs ffmpeg, numpy, scipy)
import numpy as np, scipy.io.wavfile as w, scipy.signal as sg, subprocess, os
SR = 44100
OUT = os.environ.get('OUT', '/tmp/mesh_proto')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(1812)

def n_(s): return int(s * SR)
def filt(x, kind, f, order=2):
    b, a = sg.butter(order, np.array(f) / (SR / 2), kind); return sg.lfilter(b, a, x)
def env(n, tau, att=0.0008):
    t = np.arange(n) / SR; e = np.exp(-t / tau); k = max(1, int(att * SR)); e[:k] *= np.linspace(0, 1, k); return e
def impulse(length, decay, lo=150, hi=6000):
    n = n_(length); t = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-t / (length * decay * 0.25)); ir = filt(ir, 'bandpass', [lo, hi]); ir[0] = 0
    return ir / np.sqrt(np.sum(ir ** 2))
HALL = impulse(1.8, 0.55)
def reverb(x, wet):
    y = sg.fftconvolve(x, HALL)[: len(x)] * 0.6
    return x * (1 - wet) + y * wet * 2.2

def ring(freqs, taus, amps, s, bright=1.0):
    n = n_(s); t = np.arange(n) / SR; y = np.zeros(n)
    for f, tau, a in zip(freqs, taus, amps):
        f2 = f * (1 + rng.uniform(-0.012, 0.012))
        y += a * np.sin(2 * np.pi * f2 * t + rng.uniform(0, 6.28)) * np.exp(-t / tau) * (bright if f > 1500 else 1.0)
    k = n_(0.0006); y[:k] *= np.linspace(0, 1, k); return y

def thump(s, f0, f1, tau, noise_lp=700, amt=1.0):
    n = n_(s); t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t / 0.03); ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) * np.exp(-t / tau)
    nb = filt(rng.standard_normal(n), 'low', noise_lp) * np.exp(-t / 0.012)
    return amt * (y + 0.6 * nb)

def rattle(s, density, lo, hi, tau, tail, amp=1.0, delay=0.004):
    # sparse clicks (a ball bouncing wire against wire), each a short ringing burst; density in clicks per second at the start
    n = n_(s); y = np.zeros(n); t = delay
    while t < s:
        rate = density * np.exp(-t / tail) + 6
        t += rng.exponential(1 / rate)
        if t >= s - 0.03: break
        f = rng.uniform(lo, hi); m = n_(rng.uniform(0.004, 0.02)); tt = np.arange(m) / SR
        c = np.sin(2 * np.pi * f * tt + rng.uniform(0, 6.28)) * np.exp(-tt / (m / SR / 3.5))
        i = int(t * SR); a = amp * np.exp(-t / tau) * rng.uniform(0.35, 1.0)
        y[i:i + m] += (c * a)[: max(0, n - i)][: m]
    return y

VARIANTS = {
  # name: modes, taus, amps, thump (f0, f1, tau), rattle (density, lo, hi, tau, tail), wet
  'A_napieta_siatka': dict(modes=([310, 520, 870, 1330, 1900], [0.07, 0.06, 0.05, 0.04, 0.03], [1, 0.8, 0.6, 0.4, 0.25]),
                           th=(170, 85, 0.05, 900, 1.1), rat=(26, 900, 3200, 0.16, 0.12, 0.35), wet=0.22, bright=0.7),
  'B_stalowa_rama': dict(modes=([640, 1180, 1750, 2650, 3900, 5200], [0.22, 0.17, 0.14, 0.1, 0.07, 0.05], [1, 0.75, 0.6, 0.45, 0.3, 0.18]),
                         th=(140, 70, 0.06, 700, 0.9), rat=(18, 1800, 5500, 0.12, 0.1, 0.22), wet=0.3, bright=1.0),
  'C_luzna_krata': dict(modes=([450, 980, 2100, 3300], [0.05, 0.04, 0.03, 0.025], [0.8, 0.7, 0.5, 0.3]),
                        th=(150, 75, 0.045, 800, 0.8), rat=(55, 1500, 7000, 0.45, 0.34, 0.7), wet=0.26, bright=0.9),
}

def hit(v, strength):
    s = {0.45: 0.45, 0.7: 0.8, 0.95: 1.4}[strength]      # length of the event in seconds
    n = n_(s)
    fr, taus, amps = v['modes']
    sc = strength
    y = ring(fr, [t * (0.6 + 0.8 * sc) for t in taus], amps, s, v['bright']) * 0.55
    th = thump(s, *v['th'][:3], noise_lp=v['th'][3], amt=v['th'][4])
    d, lo, hi, tau, tail, amp = v['rat']
    r = rattle(s, d * (0.4 + 1.3 * sc), lo, hi, tau * (0.5 + sc), tail * (0.4 + 1.1 * sc), amp)
    x = np.zeros(n); x[: len(y)] += y; x[: len(th)] += th * 0.9; x[: len(r)] += r * 0.45
    x = filt(x, 'high', 70)
    x = np.tanh(1.2 * x * (0.7 + 0.5 * sc)) / np.tanh(1.2)
    return x / np.abs(x).max() * strength

def sequence(v):
    total = n_(5.2); out = np.zeros(total)
    for at, st in [(0.1, 0.45), (1.5, 0.7), (3.0, 0.95)]:
        h = hit(v, st); i = n_(at); out[i:i + len(h)] += h
    out = reverb(out, v['wet'])
    out = filt(out, 'high', 40)
    k = n_(0.5); out[-k:] *= np.linspace(1, 0, k) ** 2
    return out / np.abs(out).max() * 0.9

def save(name, y):
    p = os.path.join(OUT, name + '.wav'); w.write(p, SR, (y * 32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p, '-b:a', '160k', os.path.join(OUT, name + '.mp3')], check=True)
    os.remove(p)

if __name__ == '__main__':
    for name, v in VARIANTS.items():
        save(name, sequence(v)); print(name)
