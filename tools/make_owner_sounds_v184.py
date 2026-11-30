# Owner's recordings of 30.11.2026 -> game sounds (v0.184). Run from the repo root:
#   python3 tools/make_owner_sounds_v184.py   (writes public/assets/audio/sfx/*.wav, needs ffmpeg, numpy, scipy)
# crowd1 = applause for a game / set / match (the game fades it out shorter for a game), crowd2_surprised = an "ooh" after a
# strong shot, powerful_shot = the hit of a Por Tres / Por Cuatro, glass = the ball on the glass in three strengths.
import numpy as np, scipy.io.wavfile as w, scipy.signal as sg, subprocess, tempfile, os
SR = 44100
SRC = 'tools/sounds_src/owner_2026-11-30_'
OUT = 'public/assets/audio/sfx/'

def load(name):
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, 'x.wav')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC + name + '.mp3', '-ac', '1', '-ar', str(SR), p], check=True)
        return w.read(p)[1].astype(np.float64) / 32768

def cut(x, a, b, fade_in=0.01, fade_out=0.2):
    y = x[int(a * SR):int(b * SR)].copy()
    n = int(fade_in * SR); y[:n] *= np.linspace(0, 1, n)
    n = int(fade_out * SR); y[-n:] *= np.linspace(1, 0, n) ** 2
    return y

def hp(y, f=60):
    b, a = sg.butter(2, f / (SR / 2), 'high'); return sg.lfilter(b, a, y)

def lp(y, f):
    b, a = sg.butter(2, f / (SR / 2), 'low'); return sg.lfilter(b, a, y)

def norm(y, peak=0.9):
    return y / np.abs(y).max() * peak

def save(name, y):
    w.write(OUT + name + '.wav', SR, (np.clip(y, -1, 1) * 32767).astype(np.int16))

# Crowd: the applause runs 0..3.7 s (two stray clicks after it are dropped); the "ooh" starts at 0.65 s, ends before 4.1 s.
save('crowd_game_01', norm(hp(cut(load('crowd1'), 0.03, 3.75, 0.02, 0.9)), 0.8))
save('crowd_ooh_01', norm(hp(cut(load('crowd2_surprised'), 0.6, 4.05, 0.05, 1.0)), 0.8))

# Por Tres / Por Cuatro: a short swish, the hit at 0.23 s; start at 0.14 s so the hit lands 90 ms after the call.
ps = hp(cut(load('powerful_shot'), 0.14, 0.757, 0.005, 0.25))
save('power_shot_01', norm(ps, 0.95))

# Glass: the hit at 0.04 s. Soft = short, darker; medium = as recorded, gated; hard = longer ring, more body, a little saturation.
g = load('glass')[int(0.025 * SR):]
pk = int(np.argmax(np.abs(g[:int(0.1 * SR)])))
t = np.maximum(0, np.arange(len(g)) - pk) / SR
def gate(y, tau): return y * np.exp(-t[:len(y)] / tau)
soft = lp(gate(g, 0.06), 2500)[:int(0.35 * SR)]
mid = gate(g, 0.14)[:int(0.6 * SR)]
body = lp(g, 400) * 1.8
hard = np.tanh(1.8 * gate(g + body, 0.3)) [:len(g)]
for name, y in [('glass_soft_01', soft), ('glass_01', mid), ('glass_hard_01', hard)]:
    n = int(0.05 * SR); y = y.copy(); y[-n:] *= np.linspace(1, 0, n) ** 2
    save(name, norm(hp(y), {'glass_soft_01': 0.7, 'glass_01': 0.85, 'glass_hard_01': 0.95}[name]))
print('ok')
