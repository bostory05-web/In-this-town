# pick the take whose words are right, 1.25x with the pitch rising, level each line, join -> one mp3 per voice
import re,glob,sys,subprocess,difflib,numpy as np,soundfile as sf
from faster_whisper import WhisperModel
S='/tmp/claude-0/s/608296234739/scratchpad/emo/'
T=dict(a='In this town, nobody is allowed to look behind them.',b='But last night, I heard footsteps behind me.',c='And then they stopped. Right behind me!',d='It was my dog. And he was wearing my pants!',e='I was so happy, I ran all the way home!',f='But when I got home, nobody was waiting for me.')
n=lambda s:re.sub(r'[^a-z ]','',s.lower()).split()
m=WhisperModel('small.en',device='cpu',compute_type='int8',cpu_threads=2)
for o,(k,v) in enumerate([x.split(':') for x in sys.argv[1:]],1):
    out=[];rep=[]
    for l in 'abcdef':
        best=None
        for f in sorted(glob.glob(f'{S}{k}_{v}_{l}*.wav')):
            x,r=sf.read(f,dtype='float32'); y=np.interp(np.arange(0,len(x)/r,1/16000),np.arange(len(x))/r,x).astype('float32')
            h=' '.join(s.text for s in m.transcribe(y,beam_size=2)[0]); q=difflib.SequenceMatcher(None,n(T[l]),n(h)).ratio()
            if best is None or q>best[0]+.02: best=(q,x,r,h,f)
        q,x,r,h,f=best; rep.append(f'{l}{q:.2f}' + ('' if q>.95 else f'[{h}]'))
        a=np.abs(x)>.012; i=np.flatnonzero(a); x=x[max(0,i[0]-600):i[-1]+2400]; x[-480:]*=np.linspace(1,0,480)
        e=np.sqrt(np.mean(x[np.abs(x)>.02]**2)); x=x*(.10/e)*(.8 if l=='b' else 1); out+=[x,np.zeros(int(r*.5))]
    z=np.concatenate(out); z=np.tanh(z*1.1)/1.1; w=f'{S}{k}_{v}.join.wav'; sf.write(w,z,r)
    F=f'output/samples/Emotion_Voice_{o:02d}.mp3'
    subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-af',f'asetrate={int(r*1.25)},aresample=48000,loudnorm=I=-16:TP=-1.5','-ar','48000','-b:a','192k',F],check=True)
    print(o,k,v,round(len(z)/r/1.25,1),'s',*rep,flush=True)
