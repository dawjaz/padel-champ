# Sounds of the big moments of a match (1.1), made only of the game's own recordings. Run from the repo root:
#   python3 tools/make_match_feel.py        (numpy, scipy)
#   hall_murmur_01 : the hall between and during points: many short grains of the crowd's "ooh" recordings, levelled, dull, laid round a
#                    circle, so the 9 s loop has no seam and no beat of its own
#   heartbeat_01   : lub-dub: a ball on the turf slowed to a thump, gently driven so that a phone's small speaker plays it too
#   perfect_01     : the weight under a perfect hit: a flat hit slowed and darkened on the same thump, short and dry (the racket's own crack is played by the shot)
import numpy as np, scipy.io.wavfile as w, scipy.signal as sg
SR = 44100
D = 'public/assets/audio/sfx/'
rng = np.random.default_rng(11)

def load(n):
    sr, x = w.read(D + n + '.wav'); x = x.astype(np.float64) / 32768
    if x.ndim > 1: x = x.mean(axis=1)
    return x if sr == SR else sg.resample_poly(x, SR, sr)

def slow(x, rate): return np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
def band(x, lo=None, hi=None):
    if hi: x = sg.sosfiltfilt(sg.butter(2, hi, 'low', fs=SR, output='sos'), x)
    if lo: x = sg.sosfiltfilt(sg.butter(2, lo, 'high', fs=SR, output='sos'), x)
    return x
def norm(x, peak): return x * peak / (np.abs(x).max() + 1e-9)
def fade(x, a, b):
    n, m = int(a * SR), int(b * SR); x = x.copy()
    if n: x[:n] *= np.linspace(0, 1, n)
    if m: x[-m:] *= np.linspace(1, 0, m) ** 2
    return x
def save(n, x, sr=SR):
    if sr != SR: x = sg.resample_poly(x, sr, SR)
    w.write(D + n + '.wav', sr, (np.clip(x, -1, 1) * 32767).astype(np.int16)); print(n, round(len(x) / sr, 2), 's')

def murmur(secs=9.0):
    src = [slow(load(n), r) for n in ('crowd_ooh_soft_01', 'crowd_ooh_soft_02', 'crowd_ooh_01', 'crowd_ooh_02', 'crowd_game_01') for r in (0.62, 0.8)]
    N = int(secs * SR); out = np.zeros(N); g = int(0.9 * SR); win = np.hanning(g)
    for k in range(150):
        x = src[k % len(src)]
        a = rng.integers(int(0.15 * len(x)), max(int(0.15 * len(x)) + 1, int(0.75 * len(x)) - g))
        s = x[a:a + g]
        if len(s) < g: continue
        s = s / (np.sqrt(np.mean(s ** 2)) + 1e-6)
        at = int((k / 150) * N + rng.integers(0, SR // 10))
        out[(at + np.arange(g)) % N] += s * win * rng.uniform(0.7, 1.0)
    # filtered on a circle too: three turns, the middle one is kept
    out = band(np.tile(out, 3), 110, 1100)[N:2 * N]
    # the last slow swells out: level it with its own smoothed loudness
    env = np.sqrt(sg.fftconvolve(np.tile(out ** 2, 3), np.hanning(SR) / np.hanning(SR).sum(), 'same')[N:2 * N])
    return norm(out / (env + 1e-6), 0.5)

def thump(rate, hi, drive):
    x = load('floor_01'); x = x[np.argmax(np.abs(x) > 0.05 * np.abs(x).max()):]
    x = norm(band(np.pad(slow(x, rate), (200, 4000)), 45, hi), 1)
    return np.tanh(x * drive) / np.tanh(drive)

def heartbeat():
    out = np.zeros(int(0.62 * SR))
    for at, r, v in ((0.0, 0.34, 1.0), (0.19, 0.29, 0.72)):
        t = fade(thump(r, 420, 3.2)[:int(0.3 * SR)], 0.004, 0.16) * v; i = int(at * SR); out[i:i + len(t)] += t[:len(out) - i]
    return norm(out, 0.8)

def perfect():
    # (not from the power smash: that recording has the ball on the glass in it, and one heard a dull pane under every perfect serve)
    x = load('flat_01'); x = x[int(np.argmax(np.abs(x) > 0.1 * np.abs(x).max())):]
    a = fade(band(slow(x, 0.55), 70, 900)[:int(0.16 * SR)], 0.001, 0.13)
    t = fade(thump(0.42, 420, 2.4)[:int(0.26 * SR)], 0.002, 0.2)
    out = norm(t, 0.8); out[:len(a)] += norm(a, 0.6)
    return norm(np.tanh(out * 1.3), 0.9)

if __name__ == '__main__':
    import sys
    only = sys.argv[1:]   # e.g. perfect_01
    for n, make in (('hall_murmur_01', lambda: (murmur(), 22050)), ('heartbeat_01', lambda: (heartbeat(),)), ('perfect_01', lambda: (perfect(),))):
        if not only or n in only: save(n, *make())
