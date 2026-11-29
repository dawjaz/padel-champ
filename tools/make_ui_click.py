# Warm, muffled UI click (v0.180) made from the shot recordings: the first ~70 ms of a soft hit, low-passed at 1.1 kHz and
# quickly gated, so it is a soft wooden "puk" instead of the old square-wave beep. Run from the scratch folder used by
# tools/make_paddle_sfx_sounds.py (needs final/dejada_01.wav, final/volley_01.wav): python3 tools/make_ui_click.py
import numpy as np, scipy.io.wavfile as w, scipy.signal as sg
def click(src, out, cutoff=1100, tau=0.022, gain=0.7):
    sr, y = w.read(src); y = y.astype(np.float64) / 32768
    y = y[:int(0.09 * sr)]
    b, a = sg.butter(4, cutoff / (sr / 2), 'low'); y = sg.filtfilt(b, a, y)
    pk = int(np.argmax(np.abs(y))); env = np.ones(len(y)); env[pk:] = np.exp(-np.arange(len(y) - pk) / sr / tau); y *= env
    n = int(0.002 * sr); y[:n] *= np.linspace(0, 1, n); n = int(0.01 * sr); y[-n:] *= np.linspace(1, 0, n)
    w.write(out, sr, (y / np.abs(y).max() * gain * 32767).astype(np.int16)); print(out, f'{len(y) / sr:.3f} s')
click('final/dejada_01.wav', 'final/ui_select_01.wav')
click('final/volley_01.wav', 'final/ui_select_02.wav')
