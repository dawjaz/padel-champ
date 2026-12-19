# Sounds of the title ceremonies. The style (docs/SOUNDS.md) is the owner's choice of 4.12: use it for every new animation sound. No square waves, no chiptune:
#  - music: our own short pieces, played by sampled instruments of the FluidR3 GM soundfont (MIT licence, Frank Wen),
#  - fireworks, whooshes, deep hits: our own synthesis (filtered noise, low sweeps, stereo crackle, open-air echoes),
#  - crowd: the game's own applause recording, layered and widened.
# Needs: fluidsynth, fluid-soundfont-gm, ffmpeg, numpy, scipy. Run from the repo root: python3 tools/make_celebration_sounds.py
import os, struct, subprocess, tempfile
import numpy as np, scipy.io.wavfile as wf, scipy.signal as sg

SR = 44100
SF2 = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
OUT = 'public/assets/audio/celebration/'
SFX = 'public/assets/audio/sfx/'
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(11)
ONLY = set(filter(None, os.environ.get('ONLY', '').split(',')))

# ---------- helpers ----------

def n_(s): return int(s * SR)

def filt(x, kind, f, order=2):
    sos = sg.butter(order, np.array(f) / (SR / 2), kind, output='sos')
    return sg.sosfilt(sos, x, axis=0)

def stereo(x, pan=0.0):                                   # pan -1..1, equal power
    a = (pan + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.414

def place(total, parts):
    y = np.zeros((n_(total), 2))
    for at, s, g in parts:
        if s.ndim == 1: s = stereo(s)
        i = n_(at); k = min(len(s), len(y) - i)
        if k > 0: y[i:i + k] += g * s[:k]
    return y

def impulse(length, decay, echoes=(), lo=150, hi=6000):
    n = n_(length); t = np.arange(n) / SR
    h = rng.standard_normal((n, 2)) * np.exp(-t / decay)[:, None]
    h = filt(h, 'band', [lo, hi]); h[:n_(0.015)] = 0
    h /= np.sqrt((h ** 2).sum(0))
    for at, g in echoes:
        for ch in (0, 1):
            h[n_(at * (1 + 0.07 * ch)), ch] += g
    return h

HALL = impulse(2.6, 0.55)
SKY = impulse(3.2, 0.7, echoes=((0.19, 0.30), (0.33, 0.20), (0.58, 0.12)), lo=90, hi=3200)

def reverb(x, ir, wet):
    x = np.r_[x, np.zeros((len(ir), 2))]
    r = np.stack([sg.fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in (0, 1)], 1)
    return x + wet * r

def save(name, y, peak=0.9, fade=0.25):
    if ONLY and name not in ONLY: return
    y = filt(y, 'high', 28)
    y = y / (np.abs(y).max() + 1e-9)
    loud = np.where(np.abs(y).max(1) > 10 ** (-55 / 20))[0]
    y = y[:loud[-1] + 1].copy()
    k = min(len(y), n_(fade)); y[-k:] *= (np.linspace(1, 0, k) ** 2)[:, None]
    y[:n_(0.003)] *= np.linspace(0, 1, n_(0.003))[:, None]
    y = np.tanh(1.15 * y) / np.tanh(1.15) * peak
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        wf.write(t.name, SR, (y * 32767).astype(np.int16))
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', t.name, '-b:a', '160k', OUT + name + '.mp3'], check=True)
    print(f'{name:14s} {len(y) / SR:5.2f} s  rms {20 * np.log10(np.sqrt((y ** 2).mean())):6.1f} dB')

# ---------- sampled instruments (fluidsynth) ----------

STR, SLOW, CHOIR, HORN, BRASS, TRUMPET, TIMP, HARP, CELESTA, BELLS, PIANO, BASS = 48, 49, 52, 60, 61, 56, 47, 46, 8, 14, 0, 43
DRUMS = -1
CRASH, CRASH2, SPLASH, KICK, RIDEBELL = 49, 57, 55, 36, 53

def vlq(v):
    out = [v & 127]
    while v > 127:
        v >>= 7; out.append((v & 127) | 128)
    return bytes(reversed(out))

def play(notes, total):
    """notes: (instrument, start s, length s, midi note or list, velocity). Returns dry stereo audio."""
    insts = sorted({n[0] for n in notes})
    chan = {}
    free = [c for c in range(16) if c != 9]
    for i in insts:
        chan[i] = 9 if i == DRUMS else free.pop(0)
    ev = []
    for i in insts:
        c = chan[i]
        if i != DRUMS:
            ev.append((0, 0, bytes([0xC0 | c, i])))
        pan = {STR: 52, SLOW: 76, CHOIR: 64, HORN: 44, BRASS: 70, TRUMPET: 80, TIMP: 58, HARP: 40, CELESTA: 84, BELLS: 64, PIANO: 56, BASS: 64}.get(i, 64)
        ev.append((0, 0, bytes([0xB0 | c, 10, pan])))
    for inst, at, ln, pitch, vel in notes:
        c = chan[inst]
        for p in (pitch if isinstance(pitch, (list, tuple)) else [pitch]):
            ev.append((int(at * 960), 2, bytes([0x90 | c, p, vel])))
            ev.append((int((at + ln) * 960), 1, bytes([0x80 | c, p, 0])))
    ev.append((int(total * 960), 3, bytes([0xB0, 123, 0])))
    ev.sort(key=lambda e: (e[0], e[1]))
    body, last = b'\x00\xff\x51\x03\x07\xa1\x20', 0          # 120 bpm, 480 ticks per beat -> 960 ticks per second
    for t, _, msg in ev:
        body += vlq(t - last) + msg; last = t
    body += b'\x00\xff\x2f\x00'
    mid = b'MThd' + struct.pack('>IHHH', 6, 0, 1, 480) + b'MTrk' + struct.pack('>I', len(body)) + body
    with tempfile.TemporaryDirectory() as d:
        open(d + '/a.mid', 'wb').write(mid)
        subprocess.run(['fluidsynth', '-ni', '-q', '-g', '0.5', '-R', '0', '-C', '0', '-r', str(SR), '-F', d + '/a.wav', SF2, d + '/a.mid'], check=True, stdout=subprocess.DEVNULL)
        sr, x = wf.read(d + '/a.wav')
    x = x.astype(np.float64) / 32768
    return np.r_[x, np.zeros((max(0, n_(total) - len(x)), 2))][:n_(total + 1.5)]

def roll(at, ln, note=41, v0=35, v1=105):                 # timpani roll, getting louder
    k = int(ln / 0.075)
    return [(TIMP, at + i * 0.075, 0.09, note, int(v0 + (v1 - v0) * (i / k) ** 1.6)) for i in range(k)]

def gliss(at, lo, hi, step=0.035, vel=70, inst=HARP, scale=(0, 2, 4, 7, 9)):
    ps = [p for p in range(lo, hi + 1) if p % 12 in scale]
    return [(inst, at + i * step, 1.2, p, int(vel * (0.7 + 0.3 * i / len(ps)))) for i, p in enumerate(ps)]

def chord(at, ln, parts, vel):
    return [(i, at, ln, ps, vel) for i, ps in parts]

# ---------- synthesis ----------

def noise(s): return rng.standard_normal(n_(s))
def decay(s, tau, att=0.002):
    t = np.arange(n_(s)) / SR; e = np.exp(-t / tau); k = max(1, n_(att)); e[:k] *= np.linspace(0, 1, k); return e

def boom(depth=1.0, s=1.6, f0=82, f1=34):                 # the chest-thump of a shell bursting far above
    t = np.arange(n_(s)) / SR
    f = f1 + (f0 - f1) * np.exp(-t / 0.12)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * decay(s, 0.32, 0.004)
    body = filt(noise(s), 'low', 190, 3); body = body / np.abs(body).max() * decay(s, 0.38, 0.004)
    air = filt(noise(s), 'band', [220, 1300]); air = air / np.abs(air).max() * decay(s, 0.11, 0.002)
    snap = filt(noise(s), 'low', 5200); snap = snap / np.abs(snap).max() * decay(s, 0.012, 0.0006)
    return depth * (0.75 * sub + 0.9 * body) + 0.55 * air + 0.5 * snap

def crackle(s=2.2, count=420, start=0.22, bright=(1800, 8200), spread=0.55):
    y = np.zeros((n_(s), 2))
    for _ in range(count):
        at = start + rng.gamma(2.0, spread / 2)
        if at > s - 0.05: continue
        ln = rng.uniform(0.002, 0.009)
        grain = noise(ln) * decay(ln, ln / 3.5, 0.0002)
        amp = rng.lognormal(-0.9, 0.7) * np.exp(-(at - start) / (spread * 1.7))
        g = stereo(grain, rng.uniform(-0.95, 0.95)) * amp
        i = n_(at); y[i:i + len(g)] += g[:len(y) - i]
    return filt(y, 'band', bright)

def sizzle(s=1.8, start=0.15):
    t = np.arange(n_(s)) / SR
    y = np.stack([filt(noise(s), 'band', [3800, 9000]) for _ in range(2)], 1)
    flutter = np.abs(filt(noise(s), 'low', 38)); flutter /= flutter.max()
    e = np.clip((t - start) / 0.08, 0, 1) * np.exp(-np.clip(t - start, 0, None) / 0.45)
    return y / np.abs(y).max() * (e * (0.35 + 0.65 * flutter))[:, None]

def whoosh(s, f0, f1, shape=2.0):                         # soft moving air
    x = noise(s); n = len(x); y = np.zeros(n); zi = None; blk = 128
    for i in range(0, n, blk):
        fc = f0 * (f1 / f0) ** (i / n)
        sos = sg.butter(1, [fc * 0.7 / (SR / 2), min(fc * 1.45, SR / 2.3) / (SR / 2)], 'band', output='sos')
        if zi is None: zi = np.zeros((sos.shape[0], 2))
        y[i:i + blk], zi = sg.sosfilt(sos, x[i:i + blk], zi=zi)
    u = np.linspace(0, 1, n)
    e = (u ** shape) * np.clip((1 - u) / 0.08, 0, 1)
    return y / np.abs(y).max() * e

def load(name):
    sr, x = wf.read(SFX + name)
    x = x.astype(np.float64) / 32768
    if x.ndim > 1: x = x.mean(1)
    return sg.resample_poly(x, SR, sr) if sr != SR else x

APPLAUSE = load('crowd_game_01.wav')

def crowd(total, curve, big=True):                        # the applause layered at several pitches left and right
    parts = []
    layers = [(0.0, 1.0, -0.7, 1.0), (0.07, 0.95, 0.7, 0.95), (0.9, 1.05, 0.25, 0.8), (1.6, 0.92, -0.35, 0.8), (2.7, 1.0, 0.55, 0.7), (3.9, 0.97, -0.6, 0.7), (5.2, 1.02, 0.1, 0.6)]
    for at, ratio, pan, g in (layers if big else layers[:2]):
        c = sg.resample(APPLAUSE, int(len(APPLAUSE) / ratio))
        if at < total: parts.append((at, stereo(c, pan), g))
    y = place(total, parts)
    t = np.arange(len(y)) / SR
    y *= np.interp(t, [a for a, _ in curve], [g for _, g in curve])[:, None]
    return y / (np.abs(y).max() + 1e-9)

def music(notes, total, wet=0.32):
    x = play(notes, total)
    return reverb(x / np.abs(x).max(), HALL, wet)

def mix(total, layers):                                    # layers: (start, audio, gain); each normalised first
    return place(total, [(at, a / (np.abs(a).max() + 1e-9), g) for at, a, g in layers])

# ---------- fireworks: four different shells ----------

for k, (f0, f1, cr, start, bright, lift) in enumerate([
    (84, 34, 380, 0.24, (1700, 8000), 0.00),
    (70, 30, 150, 0.30, (1200, 5200), 0.05),
    (96, 40, 620, 0.20, (2300, 9500), 0.00),
    (76, 32, 300, 0.42, (1500, 7000), 0.02),
]):
    y = mix(2.6, [
        (0.0, stereo(whoosh(0.16, 500, 1700)), 0.10),
        (0.12 + lift, stereo(boom(1.0, 1.7, f0, f1), (-0.3, 0.3, -0.15, 0.15)[k]), 1.0),
        (0.12, crackle(2.4, cr, start, bright), 0.42),
        (0.12, sizzle(1.9, start), 0.07),
    ])
    save(f'firework_{k + 1}', filt(reverb(y, SKY, 0.55), 'low', 10500), 0.88, 0.5)

# ---------- fanfares (our own melodies) ----------
# D major / B flat colours; every title one step bigger than the one before.

# Rise - Gold: timpani pickup, a bright horn call, one warm chord.
notes = roll(0.0, 0.42, 43, 40, 95) + [
    (HORN, 0.42, 0.20, [55, 59], 96), (HORN, 0.66, 0.20, [59, 62], 100), (HORN, 0.90, 0.22, [62, 67], 106),
    (TRUMPET, 0.42, 0.20, 67, 84), (TRUMPET, 0.66, 0.20, 71, 88), (TRUMPET, 0.90, 0.22, 74, 96),
] + chord(1.18, 2.2, [(BRASS, [55, 62, 67]), (STR, [43, 59, 67, 74, 79]), (HORN, [62, 71])], 100) + [
    (TRUMPET, 1.18, 2.0, 79, 100), (TIMP, 1.18, 1.0, 43, 112), (DRUMS, 1.18, 2.0, [CRASH, KICK], 90)] + gliss(1.2, 67, 91, 0.03, 60)
m = music(notes, 4.2)
save('title_tour', mix(5.2, [(0.0, m, 0.9), (0.35, crowd(4.8, [(0, 0), (0.8, 0.8), (1.2, 1), (3.2, 0.75), (4.8, 0)]), 0.42)]), 0.9, 0.8)

# Premier: longer call, two chords, bells on top.
notes = roll(0.0, 0.5, 45, 40, 100) + [
    (TRUMPET, 0.5, 0.16, 69, 92), (TRUMPET, 0.68, 0.16, 69, 80), (TRUMPET, 0.86, 0.30, 74, 100), (TRUMPET, 1.2, 0.34, 78, 104),
    (HORN, 0.5, 0.62, [57, 62], 90), (HORN, 1.2, 0.36, [62, 66], 96)] + \
    chord(1.58, 0.8, [(BRASS, [55, 59, 62]), (STR, [43, 62, 67, 74])], 98) + [(TRUMPET, 1.58, 0.78, 79, 102), (TIMP, 1.58, 0.7, 43, 105), (DRUMS, 1.58, 1.2, SPLASH, 80)] + \
    roll(2.1, 0.32, 45, 60, 100) + \
    chord(2.45, 2.6, [(BRASS, [57, 62, 66, 69]), (STR, [38, 62, 69, 74, 78, 81]), (CHOIR, [62, 66, 69, 74])], 104) + [
    (TRUMPET, 2.45, 2.5, 81, 108), (TIMP, 2.45, 1.4, 38, 118), (DRUMS, 2.45, 2.5, [CRASH, CRASH2, KICK], 96), (BELLS, 2.45, 2.5, 74, 80)] + gliss(2.5, 69, 93, 0.028, 66)
m = music(notes, 5.8)
save('title_premier', mix(6.6, [(0.0, m, 0.92), (0.4, crowd(6.2, [(0, 0), (1.0, 0.6), (2.1, 1), (4.5, 0.7), (6.2, 0)]), 0.4)]), 0.92, 1.0)

# Grand Slam: choir and low brass climb B flat - C - D.
notes = roll(0.0, 0.6, 46, 35, 108) + \
    chord(0.6, 0.8, [(BRASS, [58, 62, 65]), (CHOIR, [65, 70, 74]), (STR, [46, 58, 70, 74]), (BASS, [34])], 100) + [(TRUMPET, 0.6, 0.55, 74, 100), (TRUMPET, 1.18, 0.2, 77, 96), (DRUMS, 0.6, 1.0, [CRASH, KICK], 92), (TIMP, 0.6, 0.7, 46, 112)] + \
    chord(1.45, 0.8, [(BRASS, [60, 64, 67]), (CHOIR, [67, 72, 76]), (STR, [48, 60, 72, 76]), (BASS, [36])], 106) + [(TRUMPET, 1.45, 0.55, 79, 106), (TRUMPET, 2.03, 0.2, 79, 98), (TIMP, 1.45, 0.7, 48, 114)] + \
    roll(1.95, 0.4, 45, 65, 112) + \
    chord(2.35, 3.4, [(BRASS, [57, 62, 66, 69]), (HORN, [62, 66, 74]), (CHOIR, [66, 69, 74, 78]), (STR, [38, 50, 69, 74, 78, 81]), (BASS, [38])], 112) + [
    (TRUMPET, 2.35, 1.0, 81, 112), (TRUMPET, 3.38, 0.28, 83, 100), (TRUMPET, 3.68, 2.0, 86, 114), (TIMP, 2.35, 1.2, 38, 124), (DRUMS, 2.35, 3.0, [CRASH, CRASH2, KICK], 104),
    (BELLS, 2.35, 3.0, 74, 92), (DRUMS, 3.68, 2.4, CRASH, 90)] + roll(3.2, 0.46, 38, 50, 105) + [(TIMP, 3.68, 1.6, 38, 120)] + gliss(2.4, 62, 93, 0.025, 70) + gliss(3.7, 74, 98, 0.03, 58, CELESTA)
m = music(notes, 6.6, 0.36)
save('title_slam', mix(7.4, [(0.0, m, 0.92), (0.45, crowd(6.9, [(0, 0), (0.7, 0.55), (2.1, 1), (5.0, 0.75), (6.9, 0)]), 0.42)]), 0.93, 1.2)

# Season Finals: an anthem of our own in D, about nine seconds.
def anthem():
    out = roll(0.0, 0.7, 45, 35, 112)
    prog = [  # start, length, brass, choir, strings, bass
        (0.7, 1.3, [57, 62, 66], [66, 69, 74], [50, 62, 74, 78], 38),
        (2.0, 1.3, [55, 59, 62], [67, 71, 74], [43, 62, 71, 79], 31),
        (3.3, 0.7, [59, 62, 66], [66, 71, 74], [47, 62, 74, 78], 35),
        (4.0, 0.9, [57, 61, 64], [69, 73, 76], [45, 64, 73, 81], 33),
        (4.9, 4.2, [57, 62, 66, 69], [66, 69, 74, 78], [38, 50, 69, 74, 78, 86], 38),
    ]
    for at, ln, br, ch, st, bs in prog:
        out.extend(chord(at, ln, [(BRASS, br), (CHOIR, ch), (STR, st), (BASS, [bs])], 108 if at < 4.9 else 116))
        out.append((TIMP, at, 0.8, bs + (12 if bs < 36 else 0), 112))
    for at, ln, p in [(0.7, 0.6, 74), (1.34, 0.22, 76), (1.6, 0.4, 78), (2.0, 0.85, 79), (2.9, 0.4, 78), (3.3, 0.34, 76), (3.66, 0.34, 78), (4.0, 0.45, 81), (4.48, 0.42, 83), (4.9, 3.9, 86)]:
        out.append((TRUMPET, at, ln, p, 112))
        out.append((HORN, at, ln, p - 12, 100))
    out += [(DRUMS, 0.7, 1.8, [CRASH, KICK], 100), (DRUMS, 2.0, 1.5, SPLASH, 80), (DRUMS, 4.9, 4.0, [CRASH, CRASH2, KICK], 115), (BELLS, 0.7, 1.2, 74, 90), (BELLS, 4.9, 4.0, [74, 78], 100)]
    out += roll(4.35, 0.52, 45, 60, 118) + roll(6.9, 0.9, 38, 40, 112) + [(TIMP, 7.85, 1.8, 38, 127), (DRUMS, 7.85, 2.5, [CRASH, KICK], 112)]
    out += gliss(4.95, 62, 98, 0.024, 74) + gliss(7.86, 74, 102, 0.03, 66, CELESTA)
    return out

m = music(anthem(), 10.2, 0.4)
save('title_finals', mix(11.0, [(0.0, m, 0.92), (0.5, crowd(10.5, [(0, 0), (0.8, 0.5), (4.4, 1), (8.2, 0.9), (10.5, 0)]), 0.4),
                                  (4.9, stereo(boom(1.0, 2.2, 70, 30)), 0.35)]), 0.94, 1.8)

# ---------- single moments ----------

# Championship point: the hit lands, the whole hall erupts.
m = music([(DRUMS, 0.0, 1.8, [CRASH, KICK], 105), (TIMP, 0.0, 1.2, 38, 122)] + chord(0.02, 1.3, [(BRASS, [57, 62, 69]), (STR, [50, 62, 74])], 108) + [(TRUMPET, 0.02, 1.2, 81, 108)], 2.6)
save('match_point', mix(3.8, [(0.0, stereo(boom(1.0, 1.4)), 0.7), (0.0, m, 0.65), (0.05, crowd(3.7, [(0, 0), (0.25, 1), (2.4, 0.8), (3.7, 0)]), 0.75)]), 0.92, 0.6)

# The beaten finalist speaks: soft strings and piano, a quiet, respectful applause.
m = music([(SLOW, 0.0, 3.4, [50, 57, 66], 70), (SLOW, 1.7, 1.9, [55, 59, 67], 66), (PIANO, 0.15, 1.0, 74, 62), (PIANO, 0.75, 0.9, 78, 56), (PIANO, 1.35, 1.1, 81, 60), (PIANO, 2.2, 1.4, [71, 79], 54)], 4.2, 0.42)
save('respect', mix(4.8, [(0.0, m, 0.62), (0.1, filt(crowd(4.0, [(0, 0), (0.7, 0.8), (2.4, 0.6), (4.0, 0)], False), 'low', 2800), 0.2)]), 0.7, 0.9)

# A reward appears: a harp sweep into a small glowing chord.
notes = gliss(0.0, 62, 86, 0.032, 68) + [(CELESTA, 0.42, 1.6, [78, 81, 86], 82), (BELLS, 0.42, 1.8, 74, 44), (SLOW, 0.3, 1.5, [62, 66, 69], 58), (CELESTA, 0.68, 1.3, 90, 62)]
save('reward', music(notes, 2.8, 0.45), 0.75, 0.8)

# The newspaper spins in: soft paper-like air, a gentle landing, two piano chords.
m = music([(PIANO, 0.5, 0.35, [55, 62, 67, 71], 74), (PIANO, 0.82, 1.4, [60, 64, 67, 72, 76], 80), (STR, 0.82, 1.3, [48, 64, 72], 56)], 2.4)
save('newspaper', mix(3.0, [(0.0, stereo(whoosh(0.55, 350, 2600, 1.6)), 0.4), (0.5, stereo(boom(0.7, 0.5, 90, 55)), 0.3), (0.0, m, 0.7)]), 0.78, 0.6)

# Finals, the dark court: a low held breath, the spotlight snaps on at 0.9 s.
m = music([(SLOW, 0.0, 3.2, [38, 45], 76), (CHOIR, 0.9, 2.4, [62, 69, 74], 62), (BELLS, 0.9, 2.0, 62, 76), (CELESTA, 1.35, 1.4, [81, 86], 50)] + roll(1.7, 1.2, 38, 25, 70), 3.6, 0.5)
save('spotlight', mix(4.4, [(0.0, stereo(whoosh(0.9, 90, 1400, 3.0)), 0.3), (0.9, stereo(boom(1.0, 2.0, 66, 30)), 0.65), (0.0, m, 0.7)]), 0.85, 0.9)

# Finals, the great cup rises (0.2 - 2.1 s) and the partners meet.
notes = [(SLOW, 0.0, 2.0, [50, 57, 62], 66), (STR, 0.8, 1.2, [62, 66, 69], 70)] + roll(0.4, 1.6, 45, 28, 112) + gliss(1.2, 50, 93, 0.032, 66) + \
    chord(2.05, 1.9, [(BRASS, [57, 62, 66]), (HORN, [62, 69]), (CHOIR, [66, 74, 78]), (STR, [38, 62, 74, 81])], 106) + [(TIMP, 2.05, 1.3, 38, 120), (DRUMS, 2.05, 2.2, [CRASH, KICK], 100), (BELLS, 2.05, 2.0, 74, 86)]
save('cup_rise', mix(4.8, [(0.0, music(notes, 4.2, 0.4), 0.9), (0.2, stereo(whoosh(1.85, 120, 3000, 2.6)), 0.2), (2.0, crowd(2.8, [(0, 0), (0.3, 1), (1.6, 0.7), (2.8, 0)]), 0.3)]), 0.9, 0.8)

# Career numbers: five soft notes climbing, one per counter.
for i, p in enumerate([69, 74, 78, 81, 86]):
    m = music([(CELESTA, 0.0, 1.0, p, 88), (HARP, 0.0, 0.9, p - 12, 62)] + ([(SLOW, 0.0, 1.6, [62, 66, 69, 74], 60), (BELLS, 0.0, 1.6, 74, 52)] if i == 4 else []), 1.4, 0.4)
    save(f'count_{i + 1}', mix(2.2, [(0.0, m, 1.0), (0.0, stereo(whoosh(0.18, 600, 2400, 1.5)), 0.08)]), 0.6 + 0.04 * i, 0.5)

# Hall of Fame: choir under the plaque, the name is struck at 1.35 s.
notes = [(CHOIR, 0.0, 1.4, [55, 62, 67, 71], 66), (SLOW, 0.0, 1.4, [43, 55], 66), (CHOIR, 1.35, 2.6, [57, 62, 66, 74], 92), (STR, 1.35, 2.6, [38, 50, 69, 78], 90),
         (BELLS, 1.35, 2.6, [62, 74], 108), (TIMP, 1.35, 1.6, 38, 118), (HORN, 1.35, 2.4, [57, 66], 86)] + gliss(1.4, 74, 98, 0.04, 52, CELESTA) + roll(0.75, 0.55, 38, 30, 85)
save('hall_of_fame', mix(5.0, [(0.0, music(notes, 4.4, 0.5), 0.9), (1.35, stereo(boom(1.0, 2.0, 64, 30)), 0.55)]), 0.9, 1.2)

# The golden kit: shimmering harp and celesta, the crown lands at 0.5 s.
notes = gliss(0.0, 57, 86, 0.018, 60) + chord(0.5, 2.6, [(SLOW, [50, 62, 66, 69]), (CHOIR, [66, 69, 74])], 72) + [(CELESTA, 0.5, 2.0, [81, 86, 90], 90), (BELLS, 0.5, 2.4, 74, 70), (HORN, 0.5, 2.2, [62, 66], 66)] + gliss(1.3, 74, 98, 0.07, 48, CELESTA)
save('golden', mix(4.4, [(0.0, music(notes, 3.8, 0.5), 0.95), (0.8, crowd(3.4, [(0, 0), (0.8, 0.8), (2.2, 0.5), (3.4, 0)], False), 0.22)]), 0.82, 1.0)

# ---------- Coin toss before a match (owner, 2026-12-07): two short versions, the game picks one at random; the toss only, no landing ----------
# Own synthesis only (no samples, so these two need no soundfont): a struck metal disc as a few inharmonic modes, filtered air, glass bells.
# Own random generator, so the files do not change when the sections above change.
crng = np.random.default_rng(7)

def c_noise(s): return crng.standard_normal(n_(s))
def c_env(s, tau, att=0.002):
    t = np.arange(n_(s)) / SR; e = np.exp(-t / tau); k = max(1, n_(att)); e[:k] *= np.linspace(0, 1, k); return e
def c_impulse(length, dec, lo=200, hi=7000):
    n = n_(length); t = np.arange(n) / SR
    h = crng.standard_normal((n, 2)) * np.exp(-t / dec)[:, None]
    h = filt(h, 'band', [lo, hi]); h[:n_(0.012)] = 0
    return h / np.sqrt((h ** 2).sum(0))
COIN_ROOM = c_impulse(0.8, 0.16)

def c_save(name, y, peak, fade):
    if ONLY and name not in ONLY: return
    y = filt(y, 'high', 30)
    y = y / (np.abs(y).max() + 1e-9)
    loud = np.where(np.abs(y).max(1) > 10 ** (-55 / 20))[0]
    y = y[:loud[-1] + 1].copy()
    k = min(len(y), n_(fade)); y[-k:] *= (np.linspace(1, 0, k) ** 2)[:, None]
    y[:n_(0.002)] *= np.linspace(0, 1, n_(0.002))[:, None]
    y = np.tanh(1.1 * y) / np.tanh(1.1) * peak
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        wf.write(t.name, SR, (y * 32767).astype(np.int16))
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', t.name, '-b:a', '160k', OUT + name + '.mp3'], check=True)
    print(f'{name:14s} {len(y) / SR:5.2f} s  rms {20 * np.log10(np.sqrt((y ** 2).mean())):6.1f} dB')

def disc_ring(f0, s, tau, partials=((1, 1.0, 1.0), (1.59, 0.55, 0.75), (2.76, 0.45, 0.55), (4.07, 0.28, 0.4), (5.43, 0.2, 0.3)), beat=2.2):
    """A struck metal disc: inharmonic modes, each a slightly detuned pair (the slow beating of a real coin)."""
    t = np.arange(n_(s)) / SR; y = np.zeros(len(t))
    for r, a, d in partials:
        for det, ph in ((0.0, 0.0), (beat * r / 2.76, 1.3)):
            y += a * np.sin(2 * np.pi * (f0 * r + det) * t + ph) * np.exp(-t / (tau * d)) * 0.5
    return y

def spin_am(s, turns, dur, depth):
    """Flutter of a spinning coin (loudest face-on, quietest edge-on), following the toss animation's Sine.easeInOut turn."""
    t = np.arange(n_(s)) / SR; u = np.clip(t / dur, 0, 1)
    ang = turns * 2 * np.pi * 0.5 * (1 - np.cos(np.pi * u))
    return 1 - depth + depth * np.abs(np.cos(ang))

def c_whoosh(s, f0, f1, shape=1.6, tail=0.12):
    x = c_noise(s); n = len(x); y = np.zeros(n); zi = None; blk = 128
    for i in range(0, n, blk):
        fc = f0 * (f1 / f0) ** (i / n)
        sos = sg.butter(1, [fc * 0.7 / (SR / 2), min(fc * 1.45, SR / 2.3) / (SR / 2)], 'band', output='sos')
        if zi is None: zi = np.zeros((sos.shape[0], 2))
        y[i:i + blk], zi = sg.sosfilt(sos, x[i:i + blk], zi=zi)
    u = np.linspace(0, 1, n)
    return y / np.abs(y).max() * (u ** shape) * np.clip((1 - u) / tail, 0, 1)

def glass(f, s, tau=0.35, bright=1.0):
    """A soft glass / celesta-like bell: fundamental, octave, a short inharmonic top."""
    t = np.arange(n_(s)) / SR
    y = np.sin(2 * np.pi * f * t) * np.exp(-t / tau) + 0.35 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / (tau * 0.6))
    y += 0.22 * bright * np.sin(2 * np.pi * 4.07 * f * t) * np.exp(-t / (tau * 0.22)) + 0.1 * bright * np.sin(2 * np.pi * 5.43 * f * t) * np.exp(-t / (tau * 0.15))
    k = n_(0.003); y[:k] *= np.linspace(0, 1, k)
    return y

def flick(pan=0.0):
    """The thumb flicking the coin: a tiny nail tick and a soft body thump, no hard click."""
    tick = filt(c_noise(0.02), 'band', [2200, 6500]) * c_env(0.02, 0.0035, 0.0003)
    tick = tick / np.abs(tick).max()
    thump = np.sin(2 * np.pi * np.cumsum(150 * np.exp(-np.arange(n_(0.09)) / SR / 0.02) + 60) / SR) * c_env(0.09, 0.022, 0.001)
    y = np.zeros((len(thump), 2))
    y += stereo(0.5 * thump, pan * 0.5)
    y[:len(tick)] += stereo(0.55 * tick, pan)
    return y

# coin_toss_a: the real thing. A bright thumb flick and a coin ringing as it spins up and away (1.3 s).
T = 1.2
ring = disc_ring(3350, T, 0.3) * spin_am(T, 4, 1.2, 0.55)
ring = np.stack([ring, np.r_[np.zeros(n_(0.006)), ring[:-n_(0.006)]]], 1)
ring = filt(ring, 'high', 900)
air = stereo(c_whoosh(0.9, 500, 2600, 1.4, 0.35), -0.15)
a = place(T + 0.1, [(0.0, flick(), 0.9), (0.004, ring, 0.55), (0.0, air, 0.16)])
x = np.r_[a, np.zeros((len(COIN_ROOM), 2))]
a = x + 0.2 * np.stack([sg.fftconvolve(x[:, c], COIN_ROOM[:, c])[:len(x)] for c in (0, 1)], 1)
c_save('coin_toss_a', a[:n_(1.35)], 0.8, 0.4)

# coin_toss_b: film sparkle. A soft thump, rising air, a glass glitter climbing D major to one bell at the top (1.6 s).
scale = [74, 76, 78, 81, 83, 86, 88, 90, 93]
thump = np.sin(2 * np.pi * np.cumsum(95 * np.exp(-np.arange(n_(0.28)) / SR / 0.05) + 48) / SR) * c_env(0.28, 0.07, 0.002)
parts = [(0.0, stereo(thump, 0), 0.7), (0.0, stereo(filt(c_noise(0.012), 'band', [1500, 5000]) * c_env(0.012, 0.003, 0.0002), 0), 0.12),
         (0.0, stereo(c_whoosh(0.6, 380, 3400, 1.2, 0.3), 0.1), 0.2)]
for i, m in enumerate(scale):
    f = 440 * 2 ** ((m - 69) / 12)
    parts.append((0.07 + i * 0.05, stereo(glass(f, 0.7, 0.14), -0.6 + 1.2 * i / (len(scale) - 1)), 0.2 + 0.05 * i / len(scale)))
f_top = 440 * 2 ** ((86 + 12 - 69) / 12)
parts += [(0.55, stereo(glass(f_top, 0.9, 0.3), 0.0), 0.34), (0.55, stereo(glass(f_top / 2, 0.9, 0.4, 0.5), 0.0), 0.22)]
b = place(1.5, parts)
x = np.r_[b, np.zeros((len(COIN_ROOM), 2))]
b = x + 0.3 * np.stack([sg.fftconvolve(x[:, c], COIN_ROOM[:, c])[:len(x)] for c in (0, 1)], 1)
c_save('coin_toss_b', b[:n_(1.6)], 0.5, 0.45)

# ---------- between games (GAME! and GAME TO THEM), heard several times a match: short, two of each ----------

OOH_SOFT = load('crowd_ooh_soft_01.wav')

def sigh(total, gain_curve, ratio=1.04):                   # the soft "ooh" of the crowd, a touch lower and darker: a sigh
    x = sg.resample(OOH_SOFT, int(len(OOH_SOFT) * ratio))
    y = place(total, [(0.0, stereo(x, -0.35), 1.0), (0.05, stereo(sg.resample(OOH_SOFT, int(len(OOH_SOFT) * ratio * 1.03)), 0.4), 0.85)])
    t = np.arange(len(y)) / SR
    y *= np.interp(t, [a for a, _ in gain_curve], [g for _, g in gain_curve])[:, None]
    return filt(y / (np.abs(y).max() + 1e-9), 'low', 3200)

# Not fanfares (owner, 17.12): short broadcast stingers made of padel itself, so they are recognisable and do not tire.
HIT = load('flat_01.wav')
GLASS_HIT = load('glass_hard_01.wav')

def tape_stop(x, s):                                       # a sound slowing down to a stop over s seconds (a tape stopping)
    n = n_(s)
    speed = np.linspace(1.0, 0.0, n) ** 1.4
    pos = np.cumsum(speed)
    pos = pos[pos < len(x) - 1]
    i0 = pos.astype(int); fr = pos - i0
    y = x[i0] * (1 - fr)[:, None] + x[i0 + 1] * fr[:, None] if x.ndim > 1 else x[i0] * (1 - fr) + x[i0 + 1] * fr
    return y

def clap(seed):                                            # one hand clap: three quick bursts of band-passed noise, then a short tail
    r = np.random.default_rng(seed)
    t = np.arange(n_(0.1)) / SR
    e = np.exp(-t / 0.013)
    for d in (0.0, 0.007, 0.014):
        e += 0.6 * np.exp(-np.maximum(t - d, 0) / 0.0015) * (t >= d)
    return filt(r.standard_normal(len(t)) * e, 'band', [900 + 300 * r.random(), 2600 + 900 * r.random()])

def claps(at_list, people=14, total=2.6):                  # a hall clapping together: many claps per beat, a little apart
    r = np.random.default_rng(5)
    parts = []
    for at in at_list:
        for k in range(people):
            parts.append((max(0.0, at + 0.02 + r.normal(0, 0.012)), stereo(clap(int(r.integers(1e6))), r.uniform(-0.8, 0.8)), r.uniform(0.5, 1.0)))
    return reverb(place(total, parts), HALL, 0.35)

def sparkle(at0, notes, step, total):                      # fast glass pings climbing (the coin toss's glass, quicker)
    parts = []
    for i, m in enumerate(notes):
        f = 440 * 2 ** ((m - 69) / 12)
        parts.append((at0 + i * step, stereo(glass(f, 0.6, 0.12), -0.7 + 1.4 * i / max(1, len(notes) - 1)), 0.5 + 0.5 * i / len(notes)))
    return place(total, parts)

# game_won_a (the fist): rising air, the racket's own crack with a low thump under it, a glass sparkle up, the stands roar.
y = mix(2.6, [
    (0.0, stereo(whoosh(0.36, 260, 4200, 2.6)), 0.34),
    (0.34, stereo(HIT, 0.0), 1.0),
    (0.34, stereo(boom(1.0, 0.9, 74, 36)), 0.85),
    (0.38, sparkle(0.0, [74, 78, 81, 86, 90, 93], 0.035, 1.6), 0.32),
    (0.40, crowd(2.2, [(0, 0), (0.15, 1), (1.1, 0.7), (2.2, 0)], False), 0.62),
])
save('game_won_a', reverb(y, HALL, 0.18)[:n_(2.8)], 0.9, 0.7)

# game_won_b (the high five): the ball cracks into the glass, a bright metallic zing rises, one bell rings out, applause.
m = music([(BELLS, 0.3, 1.6, 74, 92), (CELESTA, 0.3, 1.2, 86, 60)], 2.2, 0.36)
y = mix(2.6, [
    (0.0, stereo(GLASS_HIT, 0.15), 1.0),
    (0.02, stereo(boom(0.8, 0.6, 96, 52)), 0.4),
    (0.08, stereo(whoosh(0.26, 1200, 7000, 1.4), -0.2), 0.22),
    (0.3, m, 0.55),
    (0.3, crowd(2.2, [(0, 0), (0.2, 1), (1.2, 0.7), (2.2, 0)], False), 0.55),
])
save('game_won_b', reverb(y, HALL, 0.15)[:n_(2.8)], 0.9, 0.7)

# game_lost_a (the head shake): a warm chord slows down and sinks like a stopping tape, a heavy thud, the stands sigh.
ch = music(chord(0.0, 1.2, [(STR, [50, 57, 62, 66]), (BRASS, [57, 62])], 86), 1.3, 0.25)
y = mix(2.5, [
    (0.0, tape_stop(ch, 0.95), 0.8),
    (0.62, stereo(boom(0.7, 0.8, 58, 30)), 0.5),
    (0.1, sigh(2.0, [(0, 0), (0.2, 1), (1.1, 0.7), (2.0, 0)]), 0.55),
])
save('game_lost_a', y, 0.68, 0.6)

# game_lost_b (COME ON!): the sigh, two heartbeats, then the hall starts clapping together - clap, clap, clap - getting louder.
hb = stereo(boom(0.6, 0.35, 62, 40))
y = mix(2.7, [
    (0.0, sigh(1.0, [(0, 0), (0.15, 1), (0.7, 0.5), (1.0, 0)]), 0.42),
    (0.78, hb, 0.6), (0.98, hb, 0.45),
    (1.3, claps([0.0, 0.32, 0.64], 16, 1.4), 0.7),
    (1.2, stereo(whoosh(0.5, 200, 1800, 2.0)), 0.12),
])
save('game_lost_b', y, 0.78, 0.5)


# ---------- before the match: the rival's chat, VS, the walk-on ----------

# faceoff: the rival has spoken, the match is coming. A slow rise under the face-off screen (about 7 s, faded when the player taps
# to start): a low drone swelling, the stands murmuring far away and coming closer, a heartbeat, a timpani roll growing, and a
# chord left hanging (an open fifth, no resolution) for the first ball. (The owner did not want sounds on the typed letters.)
notes = [(BASS, 0.0, 7.2, 38, 70), (SLOW, 0.0, 7.2, [50, 57], 58), (SLOW, 2.2, 5.0, [62], 52), (CHOIR, 3.6, 3.6, [57, 62], 46)] + \
    roll(2.6, 3.0, 38, 18, 78) + [(SLOW, 5.6, 1.8, [45, 57, 64], 66), (STR, 5.6, 1.8, [69, 76], 54)]
m = music(notes, 7.4, 0.45)
t = np.arange(len(m)) / SR
m = m * np.interp(t, [0, 1.0, 4.0, 5.6, 6.6, 7.4], [0.25, 0.45, 0.75, 1.0, 0.9, 0.0])[:, None]
murmur = filt(crowd(7.4, [(0, 0), (1.5, 0.3), (4.5, 0.7), (6.2, 1.0), (7.4, 0)]), 'low', 1100)
hb = stereo(boom(0.6, 0.35, 56, 36))
beats = [(at, hb, g) for at, g in ((1.0, 0.25), (1.24, 0.18), (2.4, 0.32), (2.64, 0.24), (3.7, 0.42), (3.94, 0.32), (4.85, 0.5), (5.09, 0.4))]
y = mix(7.6, [(0.0, m, 0.75), (0.0, murmur, 0.32), (3.0, stereo(whoosh(3.0, 120, 1600, 2.8)), 0.08)] + beats)
save('faceoff', y[:n_(7.5)], 0.72, 1.4)

# versus: two rushes of air from left and right meet in a metallic clang over a deep hit; the stands go "ooh".
OOH = load('crowd_ooh_01.wav')
clang = disc_ring(520, 1.6, 0.42)
clang = np.stack([clang, np.r_[np.zeros(n_(0.004)), clang[:-n_(0.004)]]], 1)
y = mix(2.4, [
    (0.0, stereo(whoosh(0.38, 220, 3600, 2.4), -0.85), 0.32),
    (0.0, stereo(whoosh(0.38, 240, 3800, 2.4), 0.85), 0.32),
    (0.36, clang, 0.55),
    (0.36, stereo(boom(1.0, 1.1, 70, 32)), 0.9),
    (0.40, stereo(HIT, 0.0), 0.35),
    (0.5, stereo(OOH, 0.0), 0.35),
])
save('versus', reverb(y, HALL, 0.22)[:n_(2.4)], 0.9, 0.6)

# walk_on: out of the tunnel: two heartbeats, the stands rise to a roar as the players step into the light.
hb = stereo(boom(0.6, 0.35, 60, 38))
y = mix(2.9, [
    (0.05, hb, 0.55), (0.27, hb, 0.4), (0.85, hb, 0.6), (1.07, hb, 0.45),
    (0.0, crowd(2.9, [(0, 0), (0.6, 0.25), (1.5, 0.8), (2.2, 1.0), (2.9, 0)]), 0.7),
    (1.2, stereo(whoosh(0.7, 150, 2400, 2.2)), 0.15),
])
save('walk_on', y, 0.84, 0.6)

# ---------- after the match (the same padel stingers as between games, one size bigger) ----------

# match_won (the jump): rising air, the racket's crack and a deep hit, a long glass sparkle up, a bell, the whole hall roars.
m = music([(BELLS, 0.36, 2.4, [74, 86], 96), (CELESTA, 0.4, 1.8, [90, 93], 60)], 3.0, 0.4)
y = mix(3.6, [
    (0.0, stereo(whoosh(0.4, 240, 4600, 2.6)), 0.36),
    (0.36, stereo(HIT, 0.0), 1.0),
    (0.36, stereo(boom(1.0, 1.4, 70, 32)), 1.0),
    (0.40, sparkle(0.0, [74, 78, 81, 86, 90, 93, 98], 0.04, 2.0), 0.34),
    (0.36, m, 0.42),
    (0.42, crowd(3.2, [(0, 0), (0.2, 1), (2.0, 0.8), (3.2, 0)]), 0.72),
])
save('match_won', reverb(y, HALL, 0.18)[:n_(3.6)], 0.92, 0.9)

# handshake_won / handshake_lost: the players meet at the net; warm applause rising (won: a soft bell on top; lost: quieter, darker).
y = mix(3.0, [(0.1, crowd(2.9, [(0, 0), (0.6, 0.8), (1.8, 1.0), (2.9, 0)], False), 0.8),
              (0.7, music([(BELLS, 0.0, 1.8, 74, 70), (SLOW, 0.0, 2.0, [62, 66, 69], 48)], 2.2, 0.4), 0.4)])
save('handshake_won', y, 0.72, 0.7)
y = mix(3.0, [(0.1, filt(crowd(2.9, [(0, 0), (0.7, 0.7), (1.8, 0.8), (2.9, 0)], False), 'low', 2400), 0.7),
              (0.6, music([(SLOW, 0.0, 2.2, [50, 57, 62], 50), (PIANO, 0.2, 1.4, [62, 69], 40)], 2.4, 0.42), 0.45)])
save('handshake_lost', y, 0.6, 0.7)

# match_lost (the walk-off): a longer, lower sinking chord like a tape stopping, two slow thuds, the stands' sigh dying away.
ch = music(chord(0.0, 2.0, [(STR, [45, 52, 57, 60]), (BRASS, [52, 57]), (BASS, [33])], 82), 2.1, 0.3)
y = mix(3.4, [
    (0.0, tape_stop(ch, 1.6), 0.8),
    (0.9, stereo(boom(0.7, 0.9, 54, 28)), 0.45), (1.5, stereo(boom(0.5, 0.9, 50, 26)), 0.3),
    (0.15, sigh(2.6, [(0, 0), (0.3, 1), (1.6, 0.6), (2.6, 0)], 1.08), 0.5),
])
save('match_lost', reverb(y, HALL, 0.2)[:n_(3.4)], 0.66, 1.0)

# rain_out (out of the tournament, in the rain): soft rain on the court, a low held minor chord, one distant thud.
r = filt(rng.standard_normal((n_(3.4), 2)), 'band', [700, 7000]) * 0.5 + filt(rng.standard_normal((n_(3.4), 2)), 'low', 500) * 0.8
drops = place(3.4, [(rng.uniform(0, 3.2), stereo(filt(noise(0.03), 'band', [1500, 6000]) * decay(0.03, 0.006), rng.uniform(-0.9, 0.9)), rng.uniform(0.2, 0.6)) for _ in range(90)])
t = np.arange(n_(3.4)) / SR
rain = (r / np.abs(r).max() * 0.6 + drops / (np.abs(drops).max() + 1e-9) * 0.4) * np.interp(t, [0, 0.4, 2.6, 3.4], [0, 1, 1, 0])[:, None]
m = music([(SLOW, 0.2, 2.8, [45, 52, 57, 60], 58), (PIANO, 0.5, 2.0, [57, 60, 64], 40), (TIMP, 1.2, 0.8, 33, 50)], 3.2, 0.45)
save('rain_out', mix(3.4, [(0.0, rain, 0.5), (0.0, m, 0.6)]), 0.6, 0.9)
