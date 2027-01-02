import json,soundfile as sf,numpy as np,librosa
from lines import L
C=json.load(open('v/words.json'));r=[]
for i,t,_ in L:
    if i[0]=='W' or i not in C:continue
    y,s=sf.read(f'v/{i}.wav');n=len(t.split())/C[i]['d']*60
    f=librosa.yin(y.astype(np.float32),fmin=60,fmax=350,sr=s,hop_length=480);e=librosa.feature.rms(y=y.astype(np.float32),hop_length=480)[0][:len(f)];f=f[:len(e)][e>e.max()*.3];r.append((i,round(n),round(float(np.median(f)),1),C[i]['miss']))
m=np.median([x[2] for x in r]);print(len(r),'wpm',np.median([x[1] for x in r]),'hz',m)
print([ (x[0],x[1],round(12*np.log2(x[2]/m),1),x[3]) for x in r if not 125<=x[1]<=215 or abs(12*np.log2(x[2]/m))>2.5 or x[3]>2])
