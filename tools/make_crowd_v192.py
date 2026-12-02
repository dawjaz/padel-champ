# Crowd "ooh" in three strengths with a soft attack (v0.192). Run from the repo root:
#   python3 tools/make_crowd_v192.py   (writes public/assets/audio/sfx/crowd_ooh*.wav, needs ffmpeg, numpy, scipy)
# Source: the owner's crowd2_surprised.mp3 (30.11): the "ooh" starts at 0.65 s, peaks about 1.1 s, fades away by 4.1 s.
# The old cut started right on the onset, so the sound began loud (cut out of a longer track). Now every file starts from
# silence and swells over 0.3-0.45 s like people taking a breath, and ends with its own fade-out.
#   crowd_ooh_soft_01/02 : a quiet, short murmur (the ball stays in play after a special shot)
#   crowd_ooh_01/02      : the usual "ooh"
#   crowd_ooh_big_01/02  : a bigger, denser crowd (two layers a little apart in pitch and time), for a winning special shot
import numpy as np, scipy.io.wavfile as w, scipy.signal as sg, subprocess, tempfile, os
SR = 44100
SRC = 'tools/sounds_src/owner_2026-11-30_crowd2_surprised.mp3'
OUT = 'public/assets/audio/sfx/'

def load():
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, 'x.wav')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC, '-ac', '1', '-ar', str(SR), p], check=True)
        return w.read(p)[1].astype(np.float64) / 32768

def hp(y, f=60):
    b, a = sg.butter(2, f / (SR / 2), 'high'); return sg.lfilter(b, a, y)

def lp(y, f):
    b, a = sg.butter(2, f / (SR / 2), 'low'); return sg.lfilter(b, a, y)

def cut(x, a, b, attack, release):
    y = x[int(a * SR):int(b * SR)].copy()
    n = int(attack * SR); y[:n] *= np.sin(np.linspace(0, np.pi / 2, n)) ** 2          # S-shaped swell from silence
    n = int(release * SR); y[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2        # smooth fade-out
    return y

def pitch(y, k):
    # plain resampling: higher and faster (k > 1) or lower and slower (k < 1); fine for a crowd
    n = int(len(y) / k)
    return np.interp(np.linspace(0, len(y) - 1, n), np.arange(len(y)), y)

def layer(a, b, offset):
    n = max(len(a), len(b) + int(offset * SR))
    y = np.zeros(n); y[:len(a)] += a; y[int(offset * SR):int(offset * SR) + len(b)] += b
    return y

def norm(y, peak):
    return y / np.abs(y).max() * peak

def save(name, y):
    w.write(OUT + name + '.wav', SR, (np.clip(y, -1, 1) * 32767).astype(np.int16))
    print(name, round(len(y) / SR, 2), 's')

x = hp(load())
# a stray clap at 2.68 s (three times louder than the crowd around it) sounded like a second reaction: dip it smoothly
a, b = int(2.64 * SR), int(2.80 * SR)
dip = 1 - 0.65 * np.sin(np.linspace(0, np.pi, b - a)) ** 2
x[a:b] *= dip
# quiet murmurs: shorter, darker, lower
save('crowd_ooh_soft_01', norm(lp(cut(x, 0.5, 2.7, 0.45, 0.9), 3200), 0.55))
save('crowd_ooh_soft_02', norm(lp(pitch(cut(x, 0.8, 3.2, 0.45, 1.0), 0.95), 2800), 0.5))
# the usual "ooh": the whole recording, and a slightly higher, shorter take
save('crowd_ooh_01', norm(cut(x, 0.5, 4.05, 0.45, 1.0), 0.8))
save('crowd_ooh_02', norm(pitch(cut(x, 0.5, 3.6, 0.4, 0.9), 1.06), 0.8))
# bigger: two copies, a little apart in pitch and time, brighter
big1 = layer(cut(x, 0.5, 4.05, 0.35, 1.0), pitch(cut(x, 0.5, 4.05, 0.4, 1.0), 0.93), 0.07)
big2 = layer(pitch(cut(x, 0.5, 3.8, 0.35, 1.0), 1.08), pitch(cut(x, 0.5, 3.8, 0.4, 1.0), 0.97), 0.09)
save('crowd_ooh_big_01', norm(big1, 0.9))
save('crowd_ooh_big_02', norm(big2, 0.9))
