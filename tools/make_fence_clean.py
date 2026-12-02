# Owner's fence1.mp3 (2026-12-02: ball on the fence, with voices and a crowd in the background) -> a cleaned rattle.
# Run from the repo root: python3 tools/make_fence_clean.py   (needs ffmpeg, numpy, scipy)  Writes tools/proposals/fence_clean.wav
# Voices and the crowd sit mostly below 2 kHz, the metal rattle is wideband and strongest above 3 kHz. So: (1) a high-pass at 1.2 kHz,
# (2) adaptive spectral subtraction: the noise per frequency bin is the running 30th percentile over +-0.35 s (the crowd gets louder
# after the hit, so one fixed noise profile would not do), (3) a gentle gate on what is left.
import numpy as np, scipy.io.wavfile as w, scipy.signal as sg, subprocess, tempfile, os
SR = 44100
with tempfile.TemporaryDirectory() as d:
    p = os.path.join(d, 'f.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'tools/sounds_src/owner_2026-12-02_fence1.mp3', '-ac', '1', '-ar', str(SR), p], check=True)
    x = w.read(p)[1].astype(np.float64) / 32768
b, a = sg.butter(4, 1200 / (SR / 2), 'high'); x = sg.filtfilt(b, a, x)
f, t, Z = sg.stft(x, SR, nperseg=1024, noverlap=768)
M = np.abs(Z); half = int(0.35 / (t[1] - t[0]))
N = np.zeros_like(M)
for j in range(M.shape[1]):
    N[:, j] = np.percentile(M[:, max(0, j - half):j + half + 1], 30, axis=1)
G = np.clip(1 - 2.2 * N / (M + 1e-9), 0.06, 1.0)
G = sg.convolve2d(G, np.ones((3, 3)) / 9, mode='same', boundary='symm')       # smooth: no "musical noise" warble
_, y = sg.istft(Z * G, SR, nperseg=1024, noverlap=768)
y = y[:len(x)]
START, END = 0.44, len(x) / SR
y = y[int(START * SR):int(END * SR)]
n = int(0.004 * SR); y[:n] *= np.linspace(0, 1, n)
n = int(0.4 * SR); y[-n:] *= np.linspace(1, 0, n) ** 2
y = y / np.abs(y).max() * 0.9
w.write('tools/proposals/fence_clean.wav', SR, (y * 32767).astype(np.int16))
print(round(len(y) / SR, 2), 's')
