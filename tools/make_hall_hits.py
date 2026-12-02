# Owner's three ball-on-racket recordings of 2026-12-02 (odbicie1..3, with a hall echo) -> game hits (v0.193).
# Run from the repo root: python3 tools/make_hall_hits.py   (needs ffmpeg, numpy, scipy)
# Per file: find the hit (the loudest sample), cut 3 ms before it, remove the room noise (spectral subtraction, the noise profile is the
# part before the hit), fade the tail out, set the loudness of the first 60 ms to the level of the game's existing hits (+ an offset
# for the character), soft-clip the peak. The recordings already carry MORE hall echo than the game's older hits (measured: the tail
# 60-300 ms is 3-8 dB under the hit, in the old ones 8-14 dB), so no reverb is added.
#   hall_hard_01 : odbicie1, heavy full hit, a little presence added        -> pool hit_hard (strong flat / volley / bajada / vibora)
#   hall_hard_02 : odbicie2, brighter, harder attack                        -> pool hit_hard
#   hall_mid_01  : odbicie2 as it is                                        -> also in hit_flat, hit_volley, hit_bandeja, hit_bajada
#   hall_mid_02  : odbicie3 as it is (a softer hit, smooth tail)            -> also in hit_dejada, hit_lob, hit_volley
#   hall_soft_01 : odbicie3, darker, shorter, quieter                       -> pool hit_soft (dejada, chiquita, lob, blocks, soft volleys)
#   hall_soft_02 : odbicie2, darker, a little lower, shorter                -> pool hit_soft
import numpy as np, scipy.io.wavfile as w, scipy.signal as sg, subprocess, tempfile, os, glob
SR = 44100
SRC = 'tools/sounds_src/owner_2026-12-02_'
OUT = 'public/assets/audio/sfx/'

def load(name):
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, 'x.wav')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC + name + '.mp3', '-ac', '1', '-ar', str(SR), p], check=True)
        return w.read(p)[1].astype(np.float64) / 32768

def denoise(x, hit, strength=1.8):
    f, t, Z = sg.stft(x, SR, nperseg=1024, noverlap=768)
    M = np.abs(Z); cols = t < (hit / SR - 0.03)
    N = np.mean(M[:, cols], axis=1, keepdims=True) * 1.2
    G = np.clip(1 - strength * N / (M + 1e-9), 0.05, 1.0)
    G = sg.convolve2d(G, np.ones((3, 3)) / 9, mode='same', boundary='symm')
    G[:, ~cols] = np.maximum(G[:, ~cols], 0.0)
    _, y = sg.istft(Z * G, SR, nperseg=1024, noverlap=768)
    return y[:len(x)]

def prepare(name, length):
    x = load(name); hit = int(np.argmax(np.abs(x)))
    y = denoise(x, hit)
    y = y[hit - int(0.003 * SR):hit + int(length * SR)].copy()
    n = int(0.0015 * SR); y[:n] *= np.linspace(0, 1, n)
    n = int(min(0.35, length * 0.6) * SR); y[-n:] *= np.linspace(1, 0, n) ** 2
    return y

def lp(y, f, o=2): b, a = sg.butter(o, f / (SR / 2), 'low'); return sg.lfilter(b, a, y)
def shelf(y, f, gain_db):   # a presence boost: add the high-passed signal
    b, a = sg.butter(2, f / (SR / 2), 'high'); return y + (10 ** (gain_db / 20) - 1) * sg.lfilter(b, a, y)
def shift(y, ratio): return sg.resample(y, int(len(y) / ratio))
def tail(y, seconds, hold):   # keep `seconds`, flat for `hold`, then a squared fade
    y = y[:int(seconds * SR)].copy(); k = int(hold * SR); e = np.ones(len(y)); e[k:] = np.linspace(1, 0, len(y) - k) ** 2; return y * e
def rms60(y): return np.sqrt(np.mean(y[:int(0.06 * SR)] ** 2))

# the loudness of the game's existing hits (first 60 ms): the median
ref = []
for p in glob.glob(OUT + '*_0?.wav'):
    n = os.path.basename(p)
    if n.split('_')[0] in ('flat', 'volley', 'dejada', 'lob', 'bandeja', 'vibora', 'bajada'):
        s, y = w.read(p); y = y.astype(float) / 32768; y = y if y.ndim == 1 else y.mean(1); ref.append(rms60(y[int(np.argmax(np.abs(y))) - 40:]))
REF = float(np.median(ref)); print('reference rms of the old hits', round(20 * np.log10(REF), 1), 'dB')

def save(name, y, offset_db=0.0):
    y = y * (REF * 10 ** (offset_db / 20) / rms60(y))
    y = np.tanh(1.2 * y) / 1.2                       # soft clip, small-signal gain 1 (loudness stays as set)
    if np.abs(y).max() > 0.95: y = y / np.abs(y).max() * 0.95
    w.write(OUT + name + '.wav', SR, (y * 32767).astype(np.int16))
    print(f'{name:14s} {len(y) / SR:.2f}s peak {20 * np.log10(np.abs(y).max()):5.1f} dB  rms60 {20 * np.log10(rms60(y)):6.1f} dB')

a = prepare('odbicie1', 0.55); b = prepare('odbicie2', 0.50); c = prepare('odbicie3', 0.60)
save('hall_hard_01', shelf(a, 2500, 4.0), +1.5)
save('hall_hard_02', np.tanh(1.6 * shelf(b, 3000, 5.0)) , +1.0)
save('hall_mid_01', b, 0.0)
save('hall_mid_02', c, 0.0)
save('hall_soft_01', tail(lp(c, 4200), 0.45, 0.2), -4.0)
save('hall_soft_02', tail(shift(lp(b, 3600), 0.93), 0.40, 0.15), -3.5)
