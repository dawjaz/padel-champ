# Owner's close recording of the fence (krata_sound1.ogg, 2026-12-20; a 1.4 s rattle, bright and "crystalline") -> mesh in 3 strengths.
# Writes mesh_soft_01 / mesh_01 / mesh_hard_01 (replacing the v0.187 files of tools/make_mesh_v187.py).
# Run from the repo root: python3 tools/make_mesh_v236.py [outdir]   (needs ffmpeg, numpy, scipy). Default outdir: public/assets/audio/sfx/
# The treatment: rumble out (high-pass 90 Hz), the glassy top taken down (low-pass, stronger on the lighter strengths, plus a high shelf
# cut), then the hall of a full arena: a synthetic room (pre-delay, early reflections, a dark noise tail of about 0.9 s) mixed in, so the
# fence sounds far away in a big hall and not next to the microphone. Strengths differ by length, brightness, attack and level:
#   mesh_1 (light)  a short, dark tick-rattle      mesh_2 (soft-medium) a short rattle
#   mesh_3 (strong) most of the rattle, more body   mesh_4 (hard)       the whole panel shaking, hardest attack, most low end
import numpy as np, scipy.io.wavfile as w, scipy.signal as sg, subprocess, tempfile, os, sys
SR = 44100
SRC = 'tools/sounds_src/owner_2026-12-20_krata_sound1.ogg'
OUT = sys.argv[1] if len(sys.argv) > 1 else 'public/assets/audio/sfx/'
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(236)

with tempfile.TemporaryDirectory() as d:
    p = os.path.join(d, 'm.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC, '-ac', '1', '-ar', str(SR), p], check=True)
    x = w.read(p)[1].astype(np.float64) / 32768

def lp(y, f, o=2): b, a = sg.butter(o, f / (SR / 2), 'low'); return sg.lfilter(b, a, y)
def hp(y, f, o=2): b, a = sg.butter(o, f / (SR / 2), 'high'); return sg.lfilter(b, a, y)
def shelf_cut(y, f, db): return y + (10 ** (db / 20) - 1) * hp(y, f)          # high shelf (negative db = cut)
def low_boost(y, f, db): return y + (10 ** (db / 20) - 1) * lp(y, f)

x = hp(x, 90)

def clean(y):
    """Take the recording's own room and the weak microphone out: (1) spectral subtraction with the noise floor taken as the quiet
    10th percentile of every frequency over time (the rattle never stops, so there is no silent part to learn from), (2) a downward
    expander that follows the short-time peak, so the washy decay between the hits drops and every hit comes out clean, (3) the muddy
    low-mid (200-500 Hz, the "dull echo of the room") dipped and a higher high-pass."""
    f, t, Z = sg.stft(y, SR, nperseg=1024, noverlap=896)
    M = np.abs(Z); N = np.percentile(M, 12, axis=1, keepdims=True)
    G = np.clip(1 - 2.2 * N / (M + 1e-9), 0.08, 1.0)
    G = sg.convolve2d(G, np.ones((3, 3)) / 9, mode='same', boundary='symm')
    _, y = sg.istft(Z * G, SR, nperseg=1024, noverlap=896); y = y[:len(Z[0]) * 0 + len(y)]
    e = np.sqrt(np.convolve(y ** 2, np.ones(int(0.004 * SR)) / int(0.004 * SR), 'same')) + 1e-6
    from scipy.ndimage import maximum_filter1d
    ref = maximum_filter1d(e, int(0.07 * SR)) + 1e-6
    y = y * np.clip(e / ref, 0.03, 1.0) ** 0.9
    y = hp(y, 140)
    b, a = sg.iirpeak(330 / (SR / 2), 0.9); y = y - 0.45 * sg.lfilter(b, a, y) * 0.6
    return y
RAW = x.copy()
CLEAN = False   # the cleaned version (spectral subtraction + expander) was rejected by the owner, 2026-12-20: it sounded worse
if CLEAN: x = clean(x)
start = int(np.argmax(np.abs(x) > np.abs(x).max() * 0.05)); x = x[max(0, start - int(0.003 * SR)):]
x = x / np.abs(x).max()

def hall_ir(rt=0.9, pre=0.012):
    n = int((rt + pre) * SR * 1.2); ir = np.zeros(n)
    for t, g in [(0.0, 1.0), (0.019, 0.5), (0.031, 0.42), (0.047, 0.35), (0.066, 0.28), (0.09, 0.22)]:   # early reflections: walls and stands
        i = int((pre + t) * SR); ir[i] += g * (1 if rng.random() > .5 else -1)
    noise = rng.standard_normal(n); t = np.arange(n) / SR
    tail = noise * np.exp(-6.9 * np.maximum(0, t - pre) / rt) * (t > pre)
    # the tail darkens as it decays: a blend of a bright and a dark version
    dark = lp(tail, 1400); mid = lp(tail, 3200)
    k = np.clip((t - pre) / rt, 0, 1)
    tail = mid * (1 - k) + dark * k
    ir += 0.22 * tail
    return ir / np.abs(ir).sum() * 6

IR = hall_ir()
def hall(y, wet):
    y = np.concatenate([y, np.zeros(int(0.5 * SR))])
    r = sg.fftconvolve(y, IR)[:len(y)]
    return y + wet * r

def env_fade(y, fo):
    y = y.copy(); n = int(0.0015 * SR); y[:n] *= np.linspace(0, 1, n)
    n = int(fo * SR); y[-n:] *= np.linspace(1, 0, n) ** 2; return y
def rms_db(y): return 20 * np.log10(np.sqrt(np.mean(y ** 2)) + 1e-12)
def set_rms(y, db):                      # loudness of the first 0.4 s (where the hit is), then keep the peak below 0.95
    seg = y[:int(0.4 * SR)]; g = 10 ** ((db - rms_db(seg)) / 20); y = y * g
    pk = np.abs(y).max()
    return y if pk < 0.95 else y * 0.95 / pk

t = np.arange(len(x)) / SR
def make(length, decay, cutoff, shelf_db, attack, low_db, wet, level_db, tail):
    y = x[:int(length * SR)] * np.exp(-t[:int(length * SR)] / decay)
    y = y * (1 + attack * np.exp(-t[:len(y)] / 0.03))
    y = lp(lp(y, cutoff), cutoff * 1.3)
    y = shelf_cut(y, 2500, shelf_db)
    y = low_boost(y, 250, low_db) if low_db else y
    y = np.tanh(1.3 * y) / np.tanh(1.3)
    y = hall(y, wet)
    y = lp(y, cutoff * 1.15)             # the hall must not bring the brightness back
    y = env_fade(y[:int((length + 0.45) * SR)], tail)
    return set_rms(y, level_db)

#            length decay cutoff shelf attack low wet  level tail
mesh_2 = make(0.55, 0.20, 3800, -6, 0.5, 0, 0.40, -25, 0.30)
mesh_3 = make(0.95, 0.40, 4500, -5, 1.0, 2, 0.35, -21, 0.40)
mesh_4 = make(1.40, 0.70, 5200, -5, 1.8, 4, 0.30, -17, 0.55)
def band(y, f0):
    f, P = sg.welch(y, SR, nperseg=2048); return round(10 * np.log10(P[f >= f0].sum() / P.sum()), 1)
# the game's three slots: the owner picked these three of the four takes (the lightest was rejected, 2026-12-20)
for name, y in [('mesh_soft_01', mesh_2), ('mesh_01', mesh_3), ('mesh_hard_01', mesh_4)]:
    w.write(os.path.join(OUT, name + '.wav'), SR, (y * 32767).astype(np.int16))
    f, P = sg.welch(y, SR, nperseg=2048); c = np.cumsum(P / P.sum())
    print(name, round(len(y) / SR, 2), 's', 'share>3k', band(y, 3000), 'dB, >6k', band(y, 6000), 'dB |', round(rms_db(y[:int(0.4 * SR)]), 1), 'dB rms(0.4s)', 'peak', round(np.abs(y).max(), 2), '| 90% energy below', int(f[np.searchsorted(c, .9)]), 'Hz')
f, P = sg.welch(x, SR, nperseg=2048); c = np.cumsum(P / P.sum()); print('original: share>3k', band(x, 3000), 'dB, >6k', band(x, 6000), 'dB; 90% energy below', int(f[np.searchsorted(c, .9)]), 'Hz')

def gaps(y):   # how washy: level of the quietest 20% of 5 ms frames against the loudest 20% (dB, closer to 0 = more wash)
    n = int(0.005 * SR); e = np.sqrt(np.mean(y[:len(y) // n * n].reshape(-1, n) ** 2, axis=1)); e = e[: int(1.3 / 0.005)]
    return round(20 * np.log10(np.mean(np.sort(e)[:len(e) // 5]) / np.mean(np.sort(e)[-len(e) // 5:])), 1)
print('wash (quiet vs loud frames): raw', gaps(RAW), 'dB, cleaned', gaps(x))
