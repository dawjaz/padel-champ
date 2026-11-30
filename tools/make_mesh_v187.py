# Owner's fence (mesh) recording of 2026-11-30 ("crate.mp3", very quiet: peak -32 dBFS) -> mesh in three strengths (v0.187).
# Run from the repo root: python3 tools/make_mesh_v187.py  (needs ffmpeg, numpy, scipy)
# Normalised (+~30 dB), compressed so the rattle carries, then: soft = short and darker, medium = 0.8 s, hard = the whole rattle,
# a stronger attack and a little saturation. The game picks the file and the volume from how fast the ball hits the fence.
import numpy as np, scipy.io.wavfile as w, scipy.signal as sg, subprocess, tempfile, os
SR = 44100
with tempfile.TemporaryDirectory() as d:
    p = os.path.join(d, 'm.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'tools/sounds_src/owner_2026-11-30_crate.mp3', '-ac', '1', '-ar', str(SR), p], check=True)
    x = w.read(p)[1].astype(np.float64) / 32768
b, a = sg.butter(2, 90 / (SR / 2), 'high'); x = sg.lfilter(b, a, x)
start = int(np.argmax(np.abs(x) > np.abs(x).max() * 0.05)); x = x[max(0, start - int(0.003 * SR)):]
x = x / np.abs(x).max()
x = np.tanh(2.5 * x) / np.tanh(2.5)                      # compress: the quiet rattle comes up
t = np.arange(len(x)) / SR

def fade(y, fo):
    y = y.copy(); n = int(0.002 * SR); y[:n] *= np.linspace(0, 1, n)
    n = int(fo * SR); y[-n:] *= np.linspace(1, 0, n) ** 2; return y
def lp(y, f):
    b, a = sg.butter(2, f / (SR / 2), 'low'); return sg.lfilter(b, a, y)
def norm(y, pk): return y / np.abs(y).max() * pk

soft = fade(lp(x * np.exp(-t / 0.12), 3500)[:int(0.4 * SR)], 0.12)
mid = fade((x * np.exp(-t / 0.35))[:int(0.8 * SR)], 0.2)
attack = 1 + 1.5 * np.exp(-t / 0.04)                     # a harder first hit of the ball on the wire
hard = fade(np.tanh(1.4 * x * attack * np.exp(-t / 0.45)), 0.3)
for name, y, pk in [('mesh_soft_01', soft, 0.75), ('mesh_01', mid, 0.8), ('mesh_hard_01', hard, 0.95)]:
    w.write(f'public/assets/audio/sfx/{name}.wav', SR, (norm(y, pk) * 32767).astype(np.int16))
    print(name, round(len(y) / SR, 2), 's', round(20 * np.log10(np.sqrt(np.mean(norm(y, pk) ** 2))), 1), 'dB rms')
