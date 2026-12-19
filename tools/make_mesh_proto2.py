# Fence (mesh) hit, second round of prototypes (18.12.2026; the first synthesis, a bell-like ring, was rejected: "not even close to how a
# fence behaves after a ball hits it"). A real fence is a lot of loose wire: the hit makes a dull thud on the stretched wire, then a
# dense, noisy rattle of thousands of tiny contacts (wire on wire, panel on frame) that decays over half a second to a second, and
# the panel shakes slowly (the rattle swells and dips at 6-12 Hz). So: a thud + GRANULAR rattle (grains of band-passed noise,
# 1-8 ms, dense, decaying) + a slow shake, instead of a few ringing modes. The tilt of the rattle follows the owner's own recordings
# (darker above 2 kHz, most energy below 3 kHz). Run: OUT=/dir python3 tools/make_mesh_proto2.py (needs ffmpeg, numpy, scipy)
import numpy as np, scipy.io.wavfile as w, scipy.signal as sg, subprocess, os
SR = 44100
OUT = os.environ.get('OUT', '/tmp/mesh_proto2')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(18122)
def n_(s): return int(s * SR)
def filt(x, kind, f, order=2):
    b, a = sg.butter(order, np.array(f) / (SR / 2), kind); return sg.lfilter(b, a, x)
def impulse(length, decay, lo=150, hi=6000):
    n = n_(length); t = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-t / (length * decay * 0.25)); ir = filt(ir, 'bandpass', [lo, hi]); ir[0] = 0
    return ir / np.sqrt(np.sum(ir ** 2))
HALL = impulse(1.6, 0.5)
def reverb(x, wet):
    y = sg.fftconvolve(x, HALL)[: len(x)] * 0.6
    return x * (1 - wet) + y * wet * 2.2

def grains(s, rate0, tau, lo, hi, glen=(0.0015, 0.008), tilt=-4.0, q=5.0, start=0.003):
    """Dense granular rattle: Poisson grains of band-passed noise, centres log-uniform in [lo, hi], louder for lower centres (tilt dB/oct)."""
    n = n_(s); y = np.zeros(n); t = start
    while t < s - 0.01:
        rate = rate0 * np.exp(-t / tau) + 15
        t += rng.exponential(1 / rate)
        i = int(t * SR); m = n_(rng.uniform(*glen))
        if i + m >= n: break
        fc = np.exp(rng.uniform(np.log(lo), np.log(hi)))
        g = rng.standard_normal(m) * np.hanning(m) * np.exp(-np.arange(m) / (m / 2.5))
        b, a = sg.butter(2, [fc / (1 + 0.5 / q * 3) / (SR / 2), min(0.99, fc * (1 + 0.5 / q * 3) / (SR / 2))], 'bandpass')
        g = sg.lfilter(b, a, g)
        amp = rng.uniform(0.25, 1.0) ** 1.5 * np.exp(-t / tau) * 10 ** (tilt * np.log2(fc / 1500) / 20)
        y[i:i + m] += g * amp
    return y

def shake(n, f, depth, tau):
    t = np.arange(n) / SR
    return 1 - depth * np.exp(-t / tau) * (0.5 - 0.5 * np.cos(2 * np.pi * f * t + rng.uniform(0, 1.5)))

def thud(s, f0, f1, tau, lp, amt=1.0, noise=0.6):
    n = n_(s); t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t / 0.025); y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / tau)
    nb = filt(rng.standard_normal(n), 'low', lp) * np.exp(-t / 0.014)
    k = n_(0.0005); e = np.ones(n); e[:k] = np.linspace(0, 1, k)
    return amt * (y + noise * nb) * e

def partials(s, modes):
    n = n_(s); t = np.arange(n) / SR; y = np.zeros(n)
    for f, tau, a in modes: y += a * np.sin(2 * np.pi * f * (1 + rng.uniform(-0.01, 0.01)) * t + rng.uniform(0, 6.28)) * np.exp(-t / tau)
    return y

def hit1(sc):   # chain-link fence: soft thud, long dense rattle, slow wobble
    s = 0.5 + 0.9 * sc; n = n_(s)
    r = grains(s, 700 * (0.4 + sc), 0.16 + 0.34 * sc, 700, 6500, tilt=-4.5) * shake(n, 8.5, 0.55, 0.4 + 0.3 * sc)
    th = thud(s, 150, 85, 0.05, 800, 0.9)
    return 0.6 * r + th * (0.7 + 0.5 * sc)

def hit2(sc):   # welded steel panel: a firm "bonk", short bright rattle
    s = 0.35 + 0.55 * sc; n = n_(s)
    r = grains(s, 380 * (0.4 + sc), 0.09 + 0.14 * sc, 900, 7500, tilt=-3.0, q=8) * shake(n, 11, 0.4, 0.25)
    th = thud(s, 190, 105, 0.06, 1200, 0.9, 0.5) + 0.5 * partials(s, [(215, 0.1, 1.0), (430, 0.06, 0.6), (790, 0.04, 0.35), (1350, 0.025, 0.2)])
    return 0.55 * r + th * (0.7 + 0.5 * sc)

def hit3(sc):   # a big loose panel: the hit, then the panel keeps shaking in bursts
    s = 0.6 + 1.1 * sc; n = n_(s)
    r = grains(s, 520 * (0.4 + sc), 0.22 + 0.38 * sc, 500, 5200, tilt=-5.0, glen=(0.002, 0.012)) * shake(n, 6.5, 0.8, 0.6 + 0.4 * sc)
    th = thud(s, 125, 70, 0.07, 650, 1.0, 0.7)
    low = 0.35 * partials(s, [(98, 0.16, 1.0), (203, 0.1, 0.5)])
    return 0.6 * r + (th + low) * (0.7 + 0.5 * sc)

VARIANTS = {'1_plot_siatkowy': hit1, '2_panel_stalowy': hit2, '3_trzesaca_sie_krata': hit3}

def finish(x, peak):
    x = filt(x, 'high', 60)
    x = np.tanh(1.1 * x / np.abs(x).max() * 1.4) / np.tanh(1.1 * 1.4)
    k = n_(0.15); x[-k:] *= np.linspace(1, 0, k) ** 2
    return x / np.abs(x).max() * peak

def sequence(fn):
    out = np.zeros(n_(6.0))
    for at, sc, pk in [(0.1, 0.0, 0.45), (1.7, 0.5, 0.7), (3.5, 1.0, 0.95)]:
        h = finish(fn(sc), pk); i = n_(at); out[i:i + len(h)] += h
    out = reverb(out, 0.14)
    out = filt(out, 'high', 40)
    return out / np.abs(out).max() * 0.9

def save(name, y):
    p = os.path.join(OUT, name + '.wav'); w.write(p, SR, (y * 32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p, '-b:a', '160k', os.path.join(OUT, name + '.mp3')], check=True)
    os.remove(p)

if __name__ == '__main__':
    for name, fn in VARIANTS.items():
        save(name, sequence(fn)); print(name)
