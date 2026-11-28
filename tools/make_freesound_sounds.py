# Coin toss (el_boss, Freesound 677853, CC0) and crowd applause (ElevatorFan2020, Freesound 859009, CC0) -> game sounds.
import numpy as np, scipy.io.wavfile as w, scipy.signal as sg
SR=44100; rng=np.random.default_rng(5)
def load(f): sr,x=w.read(f); x=x.astype(np.float64)/32768; return x if sr==SR else sg.resample_poly(x,SR,sr)
def hall(length,decay,lo=150,hi=6000):
    n=int(length*SR); t=np.arange(n)/SR
    L=rng.standard_normal(n)*np.exp(-t/decay); b,a=sg.butter(2,[lo/(SR/2),hi/(SR/2)],'band'); L=sg.lfilter(b,a,L); L[:int(0.03*SR)]=0
    for d,g in [(0.033,0.5),(0.051,0.42),(0.074,0.33),(0.097,0.26),(0.14,0.18),(0.19,0.12)]: L[int(d*SR)]+=g*np.abs(L).max()*3
    return L/np.sqrt((L**2).sum())
def wet(y,ir,mix):
    t=sg.fftconvolve(y,ir); o=np.zeros(len(t)); o[:len(y)]=y*(1-0.35*mix); o+=mix*t/np.abs(t).max()*np.abs(y).max(); return o
def fades(y,fi,fo):
    a=max(1,int(fi*SR)); b=int(fo*SR); y=y.copy(); y[:a]*=np.linspace(0,1,a); y[-b:]*=np.linspace(1,0,b)**2; return y
def loud(y,k):  # soft limiter: louder without clipping
    y=y/np.abs(y).max(); return np.tanh(k*y)/np.tanh(k)
def save(n,y,p=0.95):
    y=y/np.abs(y).max()*p; w.write(f'final/{n}.wav',SR,(y*32767).astype(np.int16))
    print(n, round(len(y)/SR,2),'s  rms', round(20*np.log10(np.sqrt(np.mean(y**2))),1),'dB')
coin=load('coin.wav'); b,a=sg.butter(2,80/(SR/2),'high'); coin=sg.lfilter(b,a,coin)
save('coin_flip_01', fades(loud(wet(coin,hall(0.6,0.12,300,9000),0.25),7.0),0.002,0.08), 0.98)
ap=load('applause.wav'); b,a=sg.butter(2,90/(SR/2),'high'); ap=sg.lfilter(b,a,ap)
env=np.convolve(np.abs(ap),np.ones(2205)/2205,'same'); start=max(0,int(np.argmax(env>env.max()*0.15))-int(0.05*SR))
ap=ap[start:]
pt=ap[:int(2.8*SR)].copy(); pt=fades(pt,0.03,1.3)
pt=wet(pt,hall(1.6,0.38),0.5); pt=pt[:int(3.6*SR)]; pt=fades(pt,0.01,0.8)
save('crowd_point_01', loud(pt,1.6), 0.9)
L=int(5.4*SR); mixd=np.zeros(L)
for off,ratio,g in [(0,(1,1),1.0),(0.32,(18,17),0.85),(0.7,(17,18),0.8),(1.1,(1,1),0.7)]:
    y=sg.resample_poly(ap,*ratio) if ratio!=(1,1) else ap.copy()
    y=fades(y,0.08,0.6); i=int(off*SR); n=min(len(y),L-i); mixd[i:i+n]+=g*y[:n]/np.abs(y).max()
mixd=wet(mixd,hall(2.2,0.55),0.55); mixd=mixd[:int(6.0*SR)]; mixd=fades(mixd,0.02,1.8)
save('crowd_match_01', loud(mixd,2.2), 0.95)
