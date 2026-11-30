# Owner's coin toss (2026-11-30, "Coin Toss Flip - Sounds Effect", backgroundsoundeffect) -> coin_flip_01.wav (v0.185).
# Run from the repo root: python3 tools/make_coin_hall.py  (needs ffmpeg, numpy, scipy)
# The recording has two identical takes; take 1: the flick "ping" at 5.30 s (rings ~0.3 s), the landing and clatter from 5.61 s.
# The game's coin flies 1.5 s, so the landing is moved to 1.5 s (the ring of the ping fades out in the gap), the clatter is
# shortened to about 0.9 s, and both get a sports-hall reverb (early reflections + a ~1 s tail).
import numpy as np, scipy.io.wavfile as w, scipy.signal as sg, subprocess, tempfile, os
SR = 44100
rng = np.random.default_rng(11)
with tempfile.TemporaryDirectory() as d:
    p = os.path.join(d, 'c.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'tools/sounds_src/owner_2026-11-30_coin_toss.mp3', '-ac', '1', '-ar', str(SR), p], check=True)
    x = w.read(p)[1].astype(np.float64) / 32768
b, a = sg.butter(2, 120 / (SR / 2), 'high'); x = sg.lfilter(b, a, x)

def seg(a, b): return x[int(a * SR):int(b * SR)].copy()
def fade(y, fi, fo):
    y = y.copy(); n = max(1, int(fi * SR)); y[:n] *= np.linspace(0, 1, n)
    n = int(fo * SR); y[-n:] *= np.linspace(1, 0, n) ** 2; return y

flick = fade(seg(5.285, 5.60), 0.002, 0.12)          # the ping and its ring, faded before the landing
land = fade(seg(5.605, 6.45), 0.002, 0.35)           # the landing and clatter, shortened
LAND_AT = 1.5
dry = np.zeros(int((LAND_AT + len(land) / SR + 1.4) * SR))
dry[:len(flick)] += flick
i = int(LAND_AT * SR); dry[i:i + len(land)] += 1.6 * land   # the landing a little louder than the ping

def hall(length, decay, lo=200, hi=7000):
    n = int(length * SR); t = np.arange(n) / SR
    L = rng.standard_normal(n) * np.exp(-t / decay)
    b, a = sg.butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'); L = sg.lfilter(b, a, L); L[:int(0.025 * SR)] = 0
    for dl, g in [(0.029, 0.5), (0.047, 0.42), (0.071, 0.34), (0.103, 0.26), (0.150, 0.18), (0.210, 0.12)]:
        L[int(dl * SR)] += g * np.abs(L).max() * 3
    return L / np.sqrt((L ** 2).sum())
tail = sg.fftconvolve(dry, hall(1.3, 0.32))[:len(dry)]
out = dry * 0.8 + 0.4 * tail / np.abs(tail).max() * np.abs(dry).max()
b, a = sg.butter(2, 9000 / (SR / 2), 'low'); out = sg.lfilter(b, a, out)   # a touch softer at the top: pleasant, not a sharp ping
thr = np.abs(out).max() * 10 ** (-55 / 20); out = out[:np.where(np.abs(out) > thr)[0][-1] + 1]
out = fade(out, 0.001, 0.25)
out = np.tanh(2.0 * out / np.abs(out).max()) / np.tanh(2.0) * 0.9
w.write('public/assets/audio/sfx/coin_flip_01.wav', SR, (out * 32767).astype(np.int16))
print(round(len(out) / SR, 2), 's')
