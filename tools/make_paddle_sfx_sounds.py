# "Paddle SFX. Indoors reverb" (YouTube m0jBiL0jfMA) -> game shot sounds (v0.179). Licence per the owner: free to use in
# commercial projects (see docs/ASSETS.md). Run from a scratch folder:
#   ffmpeg -i tools/sounds_src/yt_m0jBiL0jfMA_paddle-sfx-indoors-reverb.mp3 -ac 1 -ar 44100 src.wav
#   python3 tools/make_paddle_sfx_sounds.py   (writes final/*.wav + manifest_part.json)
# The recording already has the hall reverb. Each cut runs from just before the peak until the next event (or max_len) and is
# gated after the peak (exponential, `tau`): that keeps the hit and the start of its own reverb but drops the steady hall noise
# and the stray sounds under the tail. High-passed at 60 Hz, peak-normalised. Shots sorted by loudness, brightness, tail.
import numpy as np, scipy.io.wavfile as w, scipy.signal as sg, json, os
sr, x = w.read('src.wav'); x = x.astype(np.float64) / 32768
# every event in the file (peak times, s): racket hits and the quieter bounces between them
EVENTS = [0.593, 1.152, 1.760, 3.275, 3.780, 4.642, 5.366, 6.893, 7.524, 8.925, 9.500, 10.873, 11.327, 12.146, 12.775, 14.870,
          16.293, 17.699, 19.015, 19.301, 20.690, 21.201, 22.498, 23.182, 24.247, 24.798, 25.684, 26.638, 26.942, 27.515, 29.236]
def cut(t, max_len=0.6, tau=0.12, pre=0.008):
    i = EVENTS.index(t); nxt = EVENTS[i + 1] if i + 1 < len(EVENTS) else t + 2
    a = int((t - pre) * sr); b = int(min(t + max_len, nxt - 0.015) * sr)
    y = x[a:b].copy()
    n = int(0.003 * sr); y[:n] *= np.linspace(0, 1, n)
    bb, aa = sg.butter(2, 60 / (sr / 2), 'high'); y = sg.lfilter(bb, aa, y)
    pk = int(np.argmax(np.abs(y))); env = np.ones(len(y)); env[pk:] = np.exp(-np.arange(len(y) - pk) / sr / tau); y *= env
    thr = np.abs(y).max() * 10 ** (-50 / 20); y = y[:np.where(np.abs(y) > thr)[0][-1] + 1]   # trim under -50 dB
    n = min(len(y) - 1, int(0.03 * sr)); y[-n:] *= np.linspace(1, 0, n) ** 2
    return y / np.abs(y).max() * 0.9
SHOTS = {
    'hit_smash':   [('smash_01', 23.182), ('smash_02', 24.798)],                      # the two loudest, fullest
    'hit_flat':    [('flat_01', 27.515), ('flat_02', 22.498), ('flat_03', 16.293), ('flat_04', 21.201)],  # strong, clean pop
    'hit_serve':   [('serve_01', 11.327), ('serve_02', 0.593)],                       # strong, isolated
    'hit_vibora':  [('vibora_01', 12.775), ('vibora_02', 3.780)],                     # strong and brightest (cutting)
    'hit_bandeja': [('bandeja_01', 14.870)],                                          # bright, medium power
    'hit_bajada':  [('bajada_01', 1.760)],
    'hit_lob':     [('lob_01', 9.500)],                                               # medium, rounder (smooth tail)
    'hit_volley':  [('volley_01', 5.366), ('volley_02', 17.699)],                     # medium-soft, short
    'hit_dejada':  [('dejada_01', 7.524), ('dejada_02', 19.301)],                     # softest racket hits
    'floor':       [('floor_01', 1.152), ('floor_02', 4.642), ('floor_03', 12.146), ('floor_04', 10.873)],  # low thuds (~300 Hz)
}
TAU = {'hit_smash': 0.17, 'hit_flat': 0.12, 'hit_serve': 0.12, 'hit_lob': 0.11, 'hit_volley': 0.08, 'hit_dejada': 0.08, 'floor': 0.035}
os.makedirs('final', exist_ok=True)
m = {}
for kind, items in SHOTS.items():
    for name, t in items:
        y = cut(t, max_len=0.35 if kind == 'floor' else 0.7, tau=TAU.get(kind, 0.11))
        w.write(f'final/{name}.wav', sr, (y * 32767).astype(np.int16))
        m.setdefault(kind, []).append(name + '.wav')
        print(f'{name}.wav {len(y) / sr:.2f} s')
json.dump(m, open('final/manifest_part.json', 'w'), indent=2)
