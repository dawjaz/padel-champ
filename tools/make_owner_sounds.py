# Owner's padel recordings -> game sounds (v0.174). Run from a scratch folder:
#   ffmpeg -i tools/sounds_src/owner_a_2026-11-28.aac -ac 1 -ar 44100 a.wav   (same for b)
#   python3 tools/sounds_onsets.py   (writes onsets.json)   then   python3 tools/make_owner_sounds.py   (writes final/*.wav + manifest_part.json)
# Each hit: gated after the peak (drops the talk around it), upsampled 16 -> 44.1 kHz, short echo taps and a small room tail.
import numpy as np, scipy.io.wavfile as w, scipy.signal as sg, json, os
on=json.load(open('onsets.json'))
SR=44100
src={k:(lambda r:(r[0],r[1].astype(np.float32)/32768))(w.read(f'{k}.wav')) for k in 'ab'}
rng=np.random.default_rng(7)
def ir(length, decay, bright=0.5):
    n=int(length*SR); t=np.arange(n)/SR
    x=rng.standard_normal(n)*np.exp(-t/decay)
    b,a=sg.butter(2,[200/(SR/2),(2500+4000*bright)/(SR/2)],'band'); x=sg.lfilter(b,a,x)
    x[:int(0.012*SR)]=0   # pre-delay
    return x/np.sqrt((x**2).sum())
def echo(y,taps):
    out=np.zeros(len(y)+int(max(d for d,_ in taps)*SR)+1)
    out[:len(y)]+=y
    for d,g in taps: i=int(d*SR); out[i:i+len(y)]+=g*y
    return out
def make(k,idx,hit_len,tau,rev_len,rev_decay,wet,taps=(),fade=0.04,extend=0.0):
    sr,x=src[k]; t0=on[k][idx]
    a=int((t0-0.012)*sr); b=int((t0+hit_len)*sr)
    y=x[a:b].copy()
    y=sg.resample_poly(y,441,160).astype(np.float64)           # 16 kHz -> 44.1 kHz
    pk=int(np.argmax(np.abs(y)))
    env=np.ones(len(y)); tt=np.arange(len(y)-pk)/SR; env[pk:]=np.exp(-tt/tau)   # gate: keep the hit, drop the room talk under it
    y*=env; y[:int(0.004*SR)]*=np.linspace(0,1,int(0.004*SR))
    b2,a2=sg.butter(2,60/(SR/2),'high'); y=sg.lfilter(b2,a2,y)
    if taps: y=echo(y,taps)
    tail=sg.fftconvolve(y,ir(rev_len,rev_decay))
    out=np.zeros(len(tail)); out[:len(y)]+=y; out+=wet*tail/np.abs(tail).max()*np.abs(y).max()
    if extend: out=np.r_[out,np.zeros(int(extend*SR))]
    # trim to where it falls under -50 dB, then fade out
    thr=np.abs(out).max()*10**(-50/20); last=np.where(np.abs(out)>thr)[0][-1]
    out=out[:last+1]; n=min(len(out)-1,int(fade*SR)); out[-n:]*=np.linspace(1,0,n)**2
    return out/np.abs(out).max()*0.9
def save(name,y): w.write(f'final/{name}.wav',SR,(y*32767).astype(np.int16)); return name+'.wav'
os.makedirs('final',exist_ok=True)
std=dict(rev_len=0.5,rev_decay=0.11,wet=0.32,fade=0.06)
m={}
def put(kind,name,y): m.setdefault(kind,[]).append(save(name,y))
put('hit_flat','flat_01',make('a',0,0.18,0.05,**std))
put('hit_flat','flat_02',make('a',1,0.18,0.05,**std))
put('hit_flat','flat_03',make('a',6,0.18,0.055,**std))
put('hit_vibora','vibora_01',make('b',1,0.18,0.05,**std))
put('hit_vibora','vibora_02',make('a',2,0.18,0.045,**std))
put('hit_bajada','bajada_01',make('a',2,0.18,0.045,**std))
put('hit_dejada','dejada_01',make('a',3,0.16,0.035,rev_len=0.4,rev_decay=0.09,wet=0.28,fade=0.05))
put('hit_smash','smash_01',make('b',6,0.17,0.06,rev_len=0.6,rev_decay=0.14,wet=0.36,fade=0.08))
put('hit_smash','smash_02',make('a',6,0.18,0.06,rev_len=0.6,rev_decay=0.14,wet=0.36,fade=0.08))
put('power_smash','power_smash_02',make('a',8,0.3,0.12,rev_len=0.9,rev_decay=0.22,wet=0.42,taps=[(0.09,0.35),(0.19,0.18)],fade=0.15))
put('hit_bandeja','bandeja_01',make('b',2,0.18,0.045,**std))
put('hit_lob','lob_01',make('b',3,0.16,0.04,**std))
put('hit_volley','volley_01',make('b',4,0.16,0.04,rev_len=0.4,rev_decay=0.09,wet=0.28,fade=0.05))
put('hit_serve','serve_01',make('a',1,0.18,0.05,**std))
put('hit_serve','serve_02',make('b',4,0.16,0.045,**std))
put('mesh','mesh_01',make('a',10,0.12,0.06,rev_len=0.9,rev_decay=0.25,wet=0.3,taps=[(0.06,0.5),(0.12,0.3),(0.18,0.18),(0.24,0.1)],fade=0.35))
put('glass','glass_01',make('b',7,0.2,0.08,rev_len=1.1,rev_decay=0.3,wet=0.5,taps=[(0.07,0.3),(0.15,0.15)],fade=0.25))
def segment(k,t0,t1,wet=0.3):
    sr,x=src[k]; y=x[int(t0*sr):int(t1*sr)].astype(np.float64)
    y=sg.resample_poly(y,441,160)
    n=int(0.01*SR); y[:n]*=np.linspace(0,1,n)
    b2,a2=sg.butter(2,60/(SR/2),'high'); y=sg.lfilter(b2,a2,y)
    tail=sg.fftconvolve(y,ir(0.9,0.22)); out=np.zeros(len(tail)); out[:len(y)]+=y; out+=wet*tail/np.abs(tail).max()*np.abs(y).max()
    thr=np.abs(out).max()*10**(-50/20); last=np.where(np.abs(out)>thr)[0][-1]; out=out[:min(last+1,int(1.85*SR))]
    n=int(0.35*SR); out[-n:]*=np.linspace(1,0,n)**2
    return out/np.abs(out).max()*0.92
m['power_smash'].insert(0, save('power_smash_01', segment('a',8.3,9.5)))
json.dump(m,open('final/manifest_part.json','w'),indent=2)
for f in sorted(os.listdir('final')):
    if f.endswith('.wav'): r,y=w.read('final/'+f); print(f, round(len(y)/r,2),'s')
