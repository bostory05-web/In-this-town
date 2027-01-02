# word times of every take (cached) -> w3.js (window.W3) + voice.wav
import json,os,sys,difflib,re,numpy as np,soundfile as sf,librosa
from lines import L
CF='v/words.json';C=json.load(open(CF)) if os.path.exists(CF) else {}
need=[(i,t) for i,t,_ in L if os.path.exists(f'v/{i}.wav') and C.get(i,{}).get('m')!=os.path.getmtime(f'v/{i}.wav')]
if need:
    from faster_whisper import WhisperModel
    a=WhisperModel('small.en',device='cpu',compute_type='int8',cpu_threads=2);n=lambda w:re.sub(r'[^a-z0-9]','',w.lower())
    for i,t in need:
        y,r=sf.read(f'v/{i}.wav');y16=librosa.resample(np.concatenate([np.zeros(int(.25*r)),y,np.zeros(int(.25*r))]).astype(np.float32),orig_sr=r,target_sr=16000)
        H=[(n(w.word),w.start-.25) for s in a.transcribe(y16,beam_size=3,word_timestamps=True,initial_prompt=t)[0] for w in s.words];S=t.split(' ');d=len(y)/r
        T=[None]*len(S)
        for b in difflib.SequenceMatcher(None,[n(w) for w in S],[h[0] for h in H],autojunk=False).get_matching_blocks():
            for k in range(b.size):T[b.a+k]=max(0,H[b.b+k][1])
        T[0]=0;c=np.cumsum([0]+[len(w)+2 for w in S])/sum(len(w)+2 for w in S)*d
        kn=[k for k in range(len(S)) if T[k] is not None];T=[T[k] if T[k] is not None else float(np.interp(c[k],[c[q] for q in kn]+[d],[T[q] for q in kn]+[d])) for k in range(len(S))]
        T=list(np.maximum.accumulate(T));C[i]=dict(m=os.path.getmtime(f'v/{i}.wav'),t=[round(float(x),3) for x in T],d=d,miss=len(S)-len(kn));print(i,len(S)-len(kn),end='  ',flush=True);json.dump(C,open(CF,'w'))
G=dict(start=0,line=.4,para=.68,chap=1.15);SR=24000;t=.3;O={};V=[];Y={}
# a little more air between the sentences inside a take: silence put into the quietest spot, nothing stretched
def air(i,x):
    y,_=sf.read(f'v/{i}.wav');T=list(C[i]['t']);S=x.split(' ');o=0;e=np.sqrt(np.convolve(y**2,np.ones(480)/480,'same'));p=np.sqrt((y[np.abs(y)>.02]**2).mean())
    for k in range(1,len(S)):
        T[k]+=o
        if S[k-1][-1] not in '.?!':continue
        a=int(max(0,T[k]-.4)*SR);b=int((T[k]+.06)*SR);j=a+int(np.argmin(e[a:b]))
        if e[j]>p*.08:print('no gap',i,S[k-1],end='; ');continue
        n=int(.2*SR);f=120;y=y.copy();y[j-f:j]*=np.linspace(1,0,f);y[j:j+f]*=np.linspace(0,1,f);y=np.concatenate([y[:j],np.zeros(n),y[j:]]);e=np.concatenate([e[:j],np.zeros(n),e[j:]]);o+=.2;T[k]+=.2
    return y,T
for i,x,g in L:
    if i not in C:print('\nmissing from',i);break
    t+=G[g]+(.15 if i in('W1','w11','W2','m7') else 0)+(.5 if i=='z6' else 0);t=round(t*24)/24
    Y[i],T_=air(i,x);O[i]=[round(t+q,3) for q in T_];V.append((i,t));t+=len(Y[i])/SR
O['end']=round((t+2.9)*24)/24;open('w3.js','w').write('window.W3='+json.dumps(O)+';')
v=np.zeros(int((O['end']+1)*SR));rm=lambda y:np.sqrt((y[np.abs(y)>.02]**2).mean())
for i,s in V:
    y=Y[i];y=y*(.1 if i[0]!='W' else .085)/rm(y);f=int(.008*SR);y[:f]*=np.linspace(0,1,f);f=int(.03*SR);y[-f:]*=np.linspace(1,0,f);k=int(s*SR);v[k:k+len(y)]+=y
sf.write('voice.wav',v,SR);print('\nend',O['end'],'words/min',round(1476/sum(C[i]['d'] for i,_ in V)*60*len(V)/len(L)) )
