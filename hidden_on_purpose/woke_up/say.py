# say.py <job k of n>: every line as a take, checked word by word, up to 4 tries, the best kept
import sys,os,re,copy,json,difflib,glob,numpy as np,soundfile as sf,librosa,torch,warnings;warnings.filterwarnings('ignore')
import tqdm;tqdm.tqdm.__init__.__defaults__
os.chdir('/tmp/claude-0/s/237941614368/scratchpad/wake');sys.path.insert(0,'.');from lines import L
k,n,EX,CFG=int(sys.argv[1]),int(sys.argv[2]),float(sys.argv[3]),float(sys.argv[4]);torch.set_num_threads(2)
from chatterbox.tts import ChatterboxTTS
from faster_whisper import WhisperModel
m=ChatterboxTTS.from_pretrained(device='cpu');a=WhisperModel('small.en',device='cpu',compute_type='int8',cpu_threads=2)
NW={'20000':'twenty thousand','10000':'ten thousand','25':'twenty five','33':'thirty three','10':'ten','20':'twenty','18':'eighteen','8':'eight','9':'nine','3':'three','2':'two','4':'four','100':'hundred','11':'eleven','7':'seven','1':'one','pajamas':'pyjamas','kilometers':'kilometres','meters':'metres'}
def W(s):
    s=s.lower().replace('’',"'").replace(',','') if re.search(r'\d,\d',s) else s.lower().replace('’',"'");s=s.replace('-',' ');return ' '.join(NW.get(w,w) for w in re.findall(r"[a-z0-9']+",s)).split()
C={}
for who,r in(('N','../voice/ref_7127.wav'),('W','../voice/ref_121.wav')):
    with torch.inference_mode():m.prepare_conditionals(r,exaggeration=EX if who=='N' else .6)
    C[who]=copy.copy(m.conds)
for j,(i,t,_) in enumerate(L):
    if j%n!=k or os.path.exists(f'v/{i}.wav'):continue
    best=None
    for tk in range(4):
        who='W' if i[0]=='W' else 'N';m.conds=copy.copy(C[who]);torch.manual_seed(1000*tk+j*7+3)
        with torch.inference_mode():w=m.generate(t,exaggeration=EX if who=='N' else .6,cfg_weight=CFG,temperature=.7).squeeze(0).cpu().numpy()
        y,_=librosa.effects.trim(w,top_db=38)
        if who=='W':best=(0,y,'-');break
        y16=librosa.resample(np.concatenate([np.zeros(4000),y,np.zeros(4000)]).astype(np.float32),orig_sr=m.sr,target_sr=16000)
        x=' '.join(s.text for s in a.transcribe(y16,beam_size=3)[0]);A,B=W(t),W(x);bad=sum(max(i2-i1,j2-j1) for o,i1,i2,j1,j2 in difflib.SequenceMatcher(None,A,B).get_opcodes() if o!='equal')
        wpm=len(A)/(len(y)/m.sr)*60;pen=bad+(1.5 if wpm<95 or wpm>225 else 0)
        if best is None or pen<best[0]:best=(pen,y,x)
        if pen==0:break
    sf.write(f'v/{i}.wav',best[1],m.sr);print(i,tk+1,'tries',best[0],round(len(best[1])/m.sr,2),'s','' if best[0]==0 else best[2],flush=True)
