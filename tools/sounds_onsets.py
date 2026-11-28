# Owner's padel recordings -> game sounds (v0.174). Run from a scratch folder:
#   ffmpeg -i tools/sounds_src/owner_a_2026-11-28.aac -ac 1 -ar 44100 a.wav   (same for b)
#   python3 tools/sounds_onsets.py   (writes onsets.json)   then   python3 tools/make_owner_sounds.py   (writes final/*.wav + manifest_part.json)
# Each hit: gated after the peak (drops the talk around it), upsampled 16 -> 44.1 kHz, short echo taps and a small room tail.
import numpy as np, scipy.io.wavfile as w, scipy.signal as sg, json, sys
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
res={}
for k in 'ab':
    sr,x=w.read(f'{k}.wav'); x=x.astype(np.float32)/32768
    hop=256; win=1024
    f,t,Z=sg.stft(x,sr,nperseg=win,noverlap=win-hop); M=np.abs(Z)
    logm=np.log1p(100*M)
    flux=np.maximum(0,np.diff(logm,axis=1)).sum(0); flux=np.r_[0,flux]
    flux=sg.medfilt(flux,1)
    thr=np.median(flux)+2.2*np.std(flux)
    peaks,_=sg.find_peaks(flux,height=thr,distance=int(0.12*sr/hop))
    times=t[peaks]
    env=np.convolve(np.abs(x),np.ones(int(sr*0.005))/int(sr*0.005),'same')
    rms=20*np.log10(np.sqrt(np.mean(x**2))+1e-9)
    print(k, 'dur',len(x)/sr,'rms dB',round(rms,1),'peak',round(float(np.abs(x).max()),3),'onsets',len(times))
    print('  ',[round(float(v),2) for v in times])
    res[k]=[float(v) for v in times]
    fig,ax=plt.subplots(2,1,figsize=(22,7),sharex=True)
    ax[0].plot(np.arange(len(x))/sr,x,lw=.4); [ax[0].axvline(v,color='r',lw=.8) for v in times]
    for i,v in enumerate(times): ax[0].text(v,0.9*np.abs(x).max(),str(i),color='r',fontsize=9)
    ax[1].pcolormesh(t,f,logm,shading='auto',cmap='magma'); ax[1].set_ylim(0,8000)
    ax[1].set_xticks(np.arange(0,len(x)/sr,0.5))
    plt.tight_layout(); plt.savefig(f'{k}_over.png',dpi=70)
json.dump(res,open('onsets.json','w'))
