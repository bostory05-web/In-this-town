# is every word still there in the finished sound?
import sys,re,json,difflib,soundfile as sf,numpy as np
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
from lines import L
k=int(sys.argv[1]);W=json.load(open('ev.json'))['W'];ids=[x for x in L if x[0][0]!='W'];q=len(ids)//3+1;p=ids[k*q:(k+1)*q];A=W[p[0][0]][0]-.2;B=W[p[-1][0]][-1]+1.2
x,r=sf.read('mix3.wav',start=int(A*48000),stop=int(B*48000));x=resample_poly(x.mean(1),1,3).astype(np.float32)
m=WhisperModel('small.en',device='cpu',compute_type='int8',cpu_threads=1);h=' '.join(s.text for s in m.transcribe(x,beam_size=1)[0]);n=lambda s:re.findall(r"[a-z0-9']+",s.lower().replace('-',' ').replace(',',''));a=n(' '.join(t for _,t,_ in p));b=n(h)
print(k,len(a),[(' '.join(a[i:j]),' '.join(b[u:v])) for o,i,j,u,v in difflib.SequenceMatcher(None,a,b,autojunk=False).get_opcodes() if o!='equal'])
