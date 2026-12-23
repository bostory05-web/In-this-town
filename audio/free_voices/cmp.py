import sys,os,glob,json,tempfile,numpy as np,soundfile as sf,librosa
sys.path.insert(0,'/home/user/In-this-town/audio'); import voicebank as V, torch, jiwer; torch.set_num_threads(2)
from faster_whisper import WhisperModel
O='/tmp/claude-0/vt'; R='/home/user/In-this-town'; T="In this town, if your mom knocks at night, you never open the door. The knocking got louder. Please, baby. It's so cold. She cried all night. Then, nothing."
A=np.mean([V.embed(f'{R}/build/epshadow/voice_adam/{i}.wav') for i in ('h3','h5','m1','t1','m3','h2','e2')],0); A/=np.linalg.norm(A)
asr=WhisperModel('small.en',device='cpu',compute_type='int8',cpu_threads=2); n=lambda s:' '.join(''.join(c if c.isalnum() or c==' ' else ' ' for c in s.lower().replace("'",'')).split())
def join(fs,gap=.45):
    o=[]
    for f in fs:
        y,sr=sf.read(f); y=y if y.ndim==1 else y.mean(1); y=librosa.resample(y,orig_sr=sr,target_sr=48000) if sr!=48000 else y; y,_=librosa.effects.trim(y,top_db=42); o+=[y,np.zeros(int(gap*48000))]
    return np.concatenate(o[:-1])
def stats(name,y,quiet=False):
    p=f'{O}/raw_{name}.wav'; sf.write(p,y,48000); h=' '.join(s.text for s in asr.transcribe(p,language='en')[0]); y8=librosa.resample(y,orig_sr=48000,target_sr=16000)
    f,v,_=librosa.pyin(y8,fmin=60,fmax=380,sr=16000); f=f[v]; r=librosa.feature.rms(y=y8,hop_length=160)[0]; r=r[r>r.max()*.03]
    s=dict(wer=round(jiwer.wer(n(T),n(h)),2),like_adam=round(float(V.embed(p)@A),2),pitch=round(float(np.median(f))),pitch_1_25=round(float(np.median(f))*1.25),spread_st=round(float(np.std(12*np.log2(f/110))),1),loud_range_db=round(float(20*np.log10(np.percentile(r,95)/np.percentile(r,15))),1),sec=round(len(y)/48000/1.25,1))
    print(f'{name:14s}',s,'' if s['wer']<.02 else 'HEARD: '+h.strip(),flush=True); return s
def fast(y): z=librosa.resample(y,orig_sr=60000,target_sr=48000,res_type='soxr_vhq'); r=np.sqrt(np.mean(z[np.abs(z)>.02*np.abs(z).max()]**2)); return z*.12/r
if __name__=='__main__':
    for a in sys.argv[1:]:
        name,fs=a.split('='); y=join([f'{O}/{f}.wav' for f in fs.split(',')]); stats(name,y)
