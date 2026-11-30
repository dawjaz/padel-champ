# Powerful Smash proposals (owner, 30.11: "a bigger banger: rising, approaching, like an earthquake, then the bang").
# Three versions into tools/proposals/power_smash_v*.wav. Built from the same tools as tools/make_ui_jingles.py plus the game's own
# recordings: the owner's power shot, the hard glass, the crowd's "ooh". Run from the repo root: python3 tools/make_power_smash.py
import numpy as np, scipy.signal as sg, scipy.io.wavfile as w, importlib.util, sys, io, contextlib
spec = importlib.util.spec_from_file_location('j', 'tools/make_ui_jingles.py'); j = importlib.util.module_from_spec(spec)
with contextlib.redirect_stdout(io.StringIO()): spec.loader.exec_module(j)       # reuse its helpers (it also rebuilds its own proposals)
SR = j.SR; rng = np.random.default_rng(21)
shot = j.load('power_shot_01.wav'); glass = j.load('glass_hard_01.wav'); ooh = j.load('crowd_ooh_01.wav'); smash = j.load('smash_01.wav')

def rumble(dur, f0, f1, grow=2.0, vol=1.0):
    """An earthquake: a low, uneven roar (filtered noise + a wobbling sub tone) that grows."""
    n = int(dur * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n); b, a = sg.butter(2, 140 / (SR / 2), 'low'); x = sg.lfilter(b, a, x); x /= np.abs(x).max()
    f = f0 * (f1 / f0) ** (t / dur); ph = 2 * np.pi * np.cumsum(f) / SR
    sub = np.sin(ph) * (1 + 0.35 * np.sin(2 * np.pi * 7 * t))                     # a shaking 7 Hz wobble
    e = (t / dur) ** grow
    return vol * (0.7 * x + 0.6 * sub) * e

def boom(f0=70, dur=1.4, vol=1.0):
    """The deep body of the bang: a sine that drops in pitch, with a soft click."""
    n = int(dur * SR); t = np.arange(n) / SR
    f = 30 + (f0 - 30) * np.exp(-t / 0.12); ph = 2 * np.pi * np.cumsum(f) / SR
    return vol * (np.sin(ph) * np.exp(-t / 0.45) + 0.3 * rng.standard_normal(n) * np.exp(-t / 0.01))

def quake_tail(dur, vol=0.6):
    n = int(dur * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n); b, a = sg.butter(2, 220 / (SR / 2), 'low'); x = sg.lfilter(b, a, x); x /= np.abs(x).max()
    return vol * x * np.exp(-t / (dur / 3)) * (1 + 0.5 * np.sin(2 * np.pi * 5 * t))

def impact(at):   # the shared bang at `at` seconds: the owner's power shot, a deep boom, the smash an octave down, the glass
    hit = np.argmax(np.abs(shot)) / SR
    return [(at - hit, shot * 1.0), (at, boom(75, 1.4, 1.1)), (at, j.shift(smash, 0.5) * 0.7), (at + 0.01, glass * 0.6)]

def save(name, parts, total, wet=0.25):
    y = j.mix(total, parts)
    j.finish(name, y, wet=wet, peak=0.95, tail=0.8)

# v1: short and heavy: a quick 0.35 s rush into the bang, the ground keeps shaking after it.
save('power_smash_v1', [
    (0.0, j.swell(0.35, 400, 6000, 0.6)), (0.0, rumble(0.35, 35, 60, 1.5, 0.8)),
    *impact(0.35), (0.4, quake_tail(1.6, 0.7)), (0.55, j.shift(ooh, 1.0)[:int(1.6 * SR)] * np.linspace(0.35, 0, int(1.6 * SR))),
], 2.4)

# v2: it is coming: 0.8 s of a growing earthquake and a rising whoosh, then the bang and a long shudder.
save('power_smash_v2', [
    (0.0, rumble(0.8, 28, 70, 2.2, 1.0)), (0.25, j.swell(0.55, 250, 7000, 0.6)),
    *impact(0.8), (0.85, quake_tail(1.8, 0.8)), (1.0, j.shift(ooh, 1.0)[:int(1.6 * SR)] * np.linspace(0.4, 0, int(1.6 * SR))),
], 3.0)

# v3: the drop: a stuttering build (three heavy thuds getting closer and faster, like steps of a giant), a short silence, then the bang.
thud = lambda v: j.mix(1.2, [(0, j.shift(smash, 0.4) * v), (0, boom(55, 0.5, 0.5 * v))])
save('power_smash_v3', [
    (0.00, thud(0.35)), (0.30, thud(0.5)), (0.52, thud(0.7)), (0.66, j.swell(0.28, 500, 8000, 0.5)),
    (0.0, rumble(0.9, 30, 55, 2.5, 0.7)),
    *impact(0.98), (1.03, quake_tail(1.6, 0.75)), (1.2, j.shift(ooh, 1.0)[:int(1.5 * SR)] * np.linspace(0.4, 0, int(1.5 * SR))),
], 3.0)
