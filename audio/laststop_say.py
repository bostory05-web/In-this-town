#!/usr/bin/env python3
"""The Last Stop: every line of script/town/laststop/lines.json by voice 01 (Chatterbox, ref narrator), acted by its emotion mark, N takes each -> build/eplaststop/v/<line>_<take>.wav
   laststop_say.py <part> <parts> [takes] [ids...]     (Python with chatterbox-tts; a finished take is kept, so it can be started again)"""
import sys,json,os,torch,soundfile as sf
torch.set_num_threads(2)
from chatterbox.tts import ChatterboxTTS
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(R)
EMO=dict(n=(.6,.35),m=(.6,.35),w=(.45,.3),s=(.95,.35),f=(.85,.4),h=(.95,.4),d=(.42,.27))   # exaggeration, cfg: the settings of the sample the viewer picked
p,q,n=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]) if len(sys.argv)>3 else 3; ids=set(sys.argv[4:])
m=ChatterboxTTS.from_pretrained(device='cpu')
L=json.load(open('script/town/laststop/lines.json'))
for c in range(n):
    for i,l in enumerate(L):
        if i%q!=p or (ids and l['id'] not in ids): continue
        f=f"build/eplaststop/v/{l['id']}_{c}.wav"
        if os.path.exists(f): continue
        ex,cf=EMO[l['emo']]; m.prepare_conditionals('audio/voices/ref/narrator.wav',exaggeration=ex); torch.manual_seed(100*c+i+int(os.environ.get('SEED',0)))
        w=m.generate(l['text'],exaggeration=ex,cfg_weight=cf,temperature=.78); sf.write(f,w.squeeze(0).cpu().numpy(),m.sr); print(l['id'],c,round(w.shape[-1]/m.sr,2),flush=True)
