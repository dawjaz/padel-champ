# The special cut-in sound: the owner's smash recording (final/smash_01.wav) reverberated and reversed into the dry smash.
import numpy as np, scipy.io.wavfile as w, scipy.signal as sg
SR=44100; rng=np.random.default_rng(11)
def load(k): sr,x=w.read(f'{k}.wav'); return sg.resample_poly(x.astype(np.float64)/32768,441,160)
def hall(length,decay,lo=150,hi=5000):
    n=int(length*SR); t=np.arange(n)/SR
    L=rng.standard_normal(n)*np.exp(-t/decay); b,a=sg.butter(2,[lo/(SR/2),hi/(SR/2)],'band'); L=sg.lfilter(b,a,L)
    L[:int(0.025*SR)]=0
    # early reflections of a sports hall
    for d,g in [(0.031,0.5),(0.047,0.4),(0.071,0.33),(0.093,0.25),(0.13,0.18)]: L[int(d*SR)]+=g*np.abs(L).max()*3
    return L/np.sqrt((L**2).sum())
def wet(y,ir,mix):
    t=sg.fftconvolve(y,ir); o=np.zeros(len(t)); o[:len(y)]=y*(1-mix*0.4); o+=mix*t/np.abs(t).max()*np.abs(y).max(); return o
def fade(y,fi,fo):
    a=int(fi*SR); b=int(fo*SR); y[:a]*=np.linspace(0,1,a); y[-b:]*=np.linspace(1,0,b)**2; return y
def norm(y,p=0.92): return y/np.abs(y).max()*p
def save(n,y): w.write(f'final/{n}.wav',SR,(norm(y)*32767).astype(np.int16)); print(n, round(len(y)/SR,2),'s')
# special cut-in: the smash recording, reverberated and reversed (rising swell), then the dry smash
sm=w.read('final/smash_01.wav')[1].astype(np.float64)/32768
swell=wet(sm,hall(1.6,0.45,300,7000),1.0)[::-1]
swell=swell[-int(0.6*SR):]; swell=fade(swell,0.2,0.001)
hit=wet(sm,hall(0.9,0.2),0.35)
out=np.zeros(len(swell)+len(hit)); out[:len(swell)]+=0.7*norm(swell); out[len(swell)-int(0.01*SR):len(swell)-int(0.01*SR)+len(hit)]+=norm(hit)
out=out[:int(1.5*SR)]; out=fade(out,0.02,0.35)
save('special_01',out)
