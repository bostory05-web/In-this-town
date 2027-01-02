# chk.py <file> <first line id> <last line id>: is every word there, how fast, how high
import sys,re,difflib,librosa,numpy as np;sys.path.insert(0,'/tmp/claude-0/s/237941614368/scratchpad/wake')
from lines import L
from faster_whisper import WhisperModel
ids=[x[0] for x in L];T=' '.join(x[1] for x in L[ids.index(sys.argv[2]):ids.index(sys.argv[3])+1] if x[0][0]!='W');W=lambda s:re.findall(r"[a-z0-9']+",s.lower().replace('-',' ').replace(',',''))
m=WhisperModel('small.en',device='cpu',compute_type='int8',cpu_threads=4);a,b=W(T),W(' '.join(s.text for s in m.transcribe(sys.argv[1])[0]))
y,sr=librosa.load(sys.argv[1],sr=16000);f=librosa.yin(y,fmin=60,fmax=350,sr=sr);e=librosa.feature.rms(y=y)[0][:len(f)]
print(len(y)/sr,'s wpm',round(len(a)/(len(y)/sr)*60),'hz',np.median(f[e>e.max()*.2]),[(' '.join(a[i:j]),' '.join(b[k:l])) for o,i,j,k,l in difflib.SequenceMatcher(None,a,b,autojunk=False).get_opcodes() if o!='equal'])
