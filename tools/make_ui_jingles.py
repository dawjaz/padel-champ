# Modern, soft UI jingles (no chiptune): mallet / bell tones built from inharmonic partials, warm pads, filtered-noise swells, the
# game's own recordings for impacts and the crowd, all in a sports-hall reverb. Writes tools/proposals/*.wav (owner listens first).
# Run from the repo root: python3 tools/make_ui_jingles.py
import numpy as np, scipy.io.wavfile as w, scipy.signal as sg
SR = 44100
rng = np.random.default_rng(3)
OUT = 'tools/proposals/'
SFX = 'public/assets/audio/sfx/'

def note(n): return 440 * 2 ** ((n - 69) / 12)          # MIDI note -> Hz
def env(n, a, d):                                         # attack, exponential decay
    t = np.arange(n) / SR; e = np.exp(-t / d); k = max(1, int(a * SR)); e[:k] *= np.linspace(0, 1, k); return e

def marimba(f, dur=1.0, vel=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    y = np.sin(2 * np.pi * f * t) * env(n, 0.002, 0.45)
    y += 0.35 * np.sin(2 * np.pi * f * 3.93 * t) * env(n, 0.001, 0.08)
    y += 0.12 * np.sin(2 * np.pi * f * 9.2 * t) * env(n, 0.001, 0.025)
    y += 0.05 * rng.standard_normal(n) * env(n, 0.0005, 0.006)          # the mallet tick
    return vel * y

def bell(f, dur=2.0, vel=1.0):                            # a soft glass/celesta bell
    n = int(dur * SR); t = np.arange(n) / SR
    y = 0
    for r, g, d in [(1, 1, 1.1), (2.0, 0.4, 0.6), (3.01, 0.22, 0.35), (4.2, 0.12, 0.2), (5.43, 0.06, 0.12)]:
        y = y + g * np.sin(2 * np.pi * f * r * t + rng.uniform(0, 6)) * env(n, 0.003, d)
    return vel * y

def pad(freqs, dur, a=0.25, rel=0.6, bright=1800):        # warm detuned pad
    n = int(dur * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for f in freqs:
        for det in (-0.004, 0, 0.005):
            ph = rng.uniform(0, 1)
            y += sg.sawtooth(2 * np.pi * f * (1 + det) * t + ph * 6.28)
    b, aa = sg.butter(2, bright / (SR / 2), 'low'); y = sg.lfilter(b, aa, y)
    e = np.ones(n); k = int(a * SR); e[:k] = np.linspace(0, 1, k) ** 2; r = int(rel * SR); e[-r:] *= np.linspace(1, 0, r) ** 2
    return y * e / len(freqs) / 3

def swell(dur, f0, f1, vol=1.0):                          # rising filtered-noise whoosh
    n = int(dur * SR); x = rng.standard_normal(n); y = np.zeros(n); blk = 256
    for i in range(0, n, blk):
        fc = f0 * (f1 / f0) ** (i / n)
        b, a = sg.butter(2, [max(60, fc * 0.6) / (SR / 2), min(SR / 2.2, fc * 1.6) / (SR / 2)], 'band')
        y[i:i + blk] = sg.lfilter(b, a, x[max(0, i - 2048):i + blk])[-len(y[i:i + blk]):]
    e = np.linspace(0, 1, n) ** 2.2
    return vol * y * e / np.abs(y).max()

def load(name):
    sr, x = w.read(SFX + name); x = x.astype(np.float64) / 32768
    return x if x.ndim == 1 else x.mean(1)

def shift(x, ratio):                                      # play a recording slower/faster (lower/higher)
    return sg.resample(x, int(len(x) / ratio))

def hall(length=1.6, decay=0.45):
    n = int(length * SR); t = np.arange(n) / SR
    L = rng.standard_normal(n) * np.exp(-t / decay)
    b, a = sg.butter(2, [180 / (SR / 2), 6500 / (SR / 2)], 'band'); L = sg.lfilter(b, a, L); L[:int(0.02 * SR)] = 0
    for dl, g in [(0.031, 0.5), (0.049, 0.4), (0.077, 0.3), (0.11, 0.22), (0.16, 0.15)]: L[int(dl * SR)] += g * np.abs(L).max() * 3
    return L / np.sqrt((L ** 2).sum())

def mix(total, parts):
    y = np.zeros(int(total * SR))
    for at, s in parts:
        i = int(at * SR); n = min(len(s), len(y) - i); y[i:i + n] += s[:n]
    return y

def finish(name, y, wet=0.28, peak=0.85, tail=1.4):
    y = np.r_[y, np.zeros(int(tail * SR))]
    r = sg.fftconvolve(y, hall())[:len(y)]
    o = y + wet * r / (np.abs(r).max() + 1e-9) * np.abs(y).max()
    b, a = sg.butter(1, 40 / (SR / 2), 'high'); o = sg.lfilter(b, a, o)
    thr = np.abs(o).max() * 10 ** (-58 / 20); o = o[:np.where(np.abs(o) > thr)[0][-1] + 1]
    n = int(0.15 * SR); o[-n:] *= np.linspace(1, 0, n) ** 2
    o = np.tanh(1.3 * o / np.abs(o).max()) / np.tanh(1.3) * peak
    w.write(OUT + name + '.wav', SR, (o * 32767).astype(np.int16))
    print(name, round(len(o) / SR, 2), 's')

C5, D5, E5, G5, A5, C6, E6, G6 = 72, 74, 76, 79, 81, 84, 88, 91
crowd = load('crowd_game_01.wav')
ooh = load('crowd_ooh_01.wav')

def shaped(x, total, points):                             # a recording under a volume curve [(time, gain), ...]
    n = int(total * SR); x = np.r_[x, np.zeros(max(0, n - len(x)))][:n]
    t = np.arange(n) / SR; return x * np.interp(t, [a for a, _ in points], [g for _, g in points])

def lowpass(x, f):
    b, a = sg.butter(2, f / (SR / 2), 'low'); return sg.lfilter(b, a, x)

def layered(total, offsets):                              # a bigger crowd: the applause several times, shifted and re-pitched
    y = np.zeros(int(total * SR))
    for at, ratio, g in offsets:
        c = shift(crowd, ratio) if ratio != 1 else crowd
        i = int(at * SR); n = min(len(c), len(y) - i); y[i:i + n] += g * c[:n]
    return y

# Polite applause (lose, retire): the same recording, softer at the top and quieter, rising gently and fading: respect, not joy.
polite = lowpass(shaped(crowd, 2.6, [(0, 0), (0.35, 0.5), (1.7, 0.5), (2.6, 0)]), 2600)

# 1) Win (end of a won match / camp): a rising mallet arpeggio into a bright bell chord over a warm pad, light applause under it.
win = mix(3.4, [
    (0.00, marimba(note(C5), 0.9, 0.7)), (0.09, marimba(note(E5), 0.9, 0.75)), (0.18, marimba(note(G5), 0.9, 0.8)),
    (0.30, marimba(note(C6), 1.2, 0.9)), (0.30, bell(note(E6), 2.0, 0.35)), (0.30, bell(note(G6), 2.0, 0.25)),
    (0.26, pad([note(48), note(55), note(64), note(67)], 1.9, 0.12, 1.2, 2200) * 0.9),
    (0.20, shaped(layered(3.2, [(0, 1, 1), (0.15, 0.97, 0.7), (0.3, 1.03, 0.6)]), 3.2, [(0, 0), (0.25, 0.9), (2.0, 0.8), (3.2, 0)])),
    (0.25, shaped(ooh, 1.6, [(0, 0.25), (0.8, 0.2), (1.6, 0)])),
])
finish('proposal_win', win)

# 2) Lose: two soft, falling mallet notes and a muted low chord: kind, not a comic "wah-wah".
lose = mix(3.0, [
    (0.00, marimba(note(G5), 1.0, 0.6)), (0.16, marimba(note(E5), 1.0, 0.55)), (0.34, marimba(note(C5), 1.4, 0.6)),
    (0.30, pad([note(45), note(52), note(60)], 1.5, 0.15, 0.9, 900) * 0.8),
    (0.35, polite),
])
finish('proposal_lose', lose, wet=0.32)

# 3) Point (the soft signal for a point / camp score): two warm mallet notes, a fifth apart.
pt = mix(0.6, [(0.0, marimba(note(C6), 0.5, 0.7)), (0.075, marimba(note(G6), 0.6, 0.8))])
finish('proposal_point', pt, wet=0.22, tail=0.8)

# 4) Special shot cut-in: a rising whoosh into a deep hit (the smash recording, a fifth lower) with a shimmer chord on top.
smash = load('smash_01.wav')
boom = shift(smash, 0.66) * 1.0
special = mix(1.6, [
    (0.00, swell(0.42, 300, 5000, 0.55)),
    (0.42, boom), (0.42, shift(smash, 1.0) * 0.5),
    (0.44, bell(note(C6), 1.2, 0.25)), (0.44, bell(note(G6), 1.2, 0.18)), (0.44, bell(note(E6) * 2, 1.0, 0.08)),
])
finish('proposal_special', special, wet=0.3)

# 5) Tournament intro: only the crowd: applause and cheering that swell up to greet the tournament, then settle.
intro = mix(3.6, [
    (0.0, shaped(layered(3.6, [(0, 1, 1), (0.25, 0.96, 0.8), (0.5, 1.04, 0.7), (0.8, 0.98, 0.6)]), 3.6,
                 [(0, 0), (0.4, 0.15), (1.6, 0.85), (2.6, 0.75), (3.6, 0)])),
    (0.9, shaped(ooh, 2.0, [(0, 0), (0.5, 0.35), (1.2, 0.3), (2.0, 0)])),
])
finish('proposal_tournament_intro', intro, wet=0.2, tail=0.6)

# 6) Retire: a muffled racket set down (a soft hit, low) and two quiet falling notes. Calm, final, not dramatic.
soft_hit = shift(load('dejada_01.wav'), 0.7)
b, a = sg.butter(2, 1200 / (SR / 2), 'low'); soft_hit = sg.lfilter(b, a, soft_hit)
retire = mix(3.0, [
    (0.00, soft_hit * 0.8),
    (0.12, marimba(note(E5) / 2, 1.0, 0.55)), (0.32, marimba(note(C5) / 2, 1.3, 0.55)),
    (0.30, pad([note(41), note(48), note(56)], 1.1, 0.1, 0.8, 700) * 0.6),
    (0.30, polite * 0.9),
])
finish('proposal_retire', retire, wet=0.3)
