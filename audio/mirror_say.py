#!/usr/bin/env python3
"""The Late Mirror: every line of script/town/mirror/lines.json by voice 3 (Chatterbox, ref narrator), N takes each -> build/epmirror/v/<line>_<take>.wav
   mirror_say.py <part> <parts> [takes] [ids...]     (Python with chatterbox-tts)"""
import sys,json,os,torch,soundfile as sf
torch.set_num_threads(2)
from chatterbox.tts import ChatterboxTTS
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(R)
p,q,n=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]) if len(sys.argv)>3 else 4; ids=set(sys.argv[4:])
m=ChatterboxTTS.from_pretrained(device='cpu'); m.prepare_conditionals('audio/voices/ref/narrator.wav',exaggeration=.7)
L=json.load(open('script/town/mirror/lines.json'))
for c in range(n):
    for i,l in enumerate(L):
        if i%q!=p or (ids and l['id'] not in ids): continue
        f=f"build/epmirror/v/{l['id']}_{c}.wav"
        if os.path.exists(f): continue
        torch.manual_seed(100*c+i+int(os.environ.get('SEED',0)))
        w=m.generate(l['text'],exaggeration=.7,cfg_weight=.35,temperature=.75); sf.write(f,w.squeeze(0).cpu().numpy(),m.sr); print(l['id'],c,round(w.shape[-1]/m.sr,2),flush=True)
