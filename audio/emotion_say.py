import sys,os,torch,soundfile as sf
torch.set_num_threads(2)
S='/tmp/claude-0/s/608296234739/scratchpad/emo/'
kind=sys.argv[1]; voices=sys.argv[2].split(',')
T=[('a','[narration] In this town, nobody is allowed to look behind them.',.6,.35),
('b','[whispering] But last night, I heard footsteps behind me.',.45,.3),
('c','[gasp] [fear] And then they stopped. Right behind me!',1.0,.35),
('d','[laugh] It was my dog. And he was wearing my pants!',.9,.4),
('e','[happy] I was so happy, I ran all the way home!',1.0,.4),
('f','[sigh] [crying] But when I got home, nobody was waiting for me.',.4,.25)]
import re
if kind=='turbo':
    from chatterbox.tts_turbo import ChatterboxTurboTTS as M
else:
    from chatterbox.tts import ChatterboxTTS as M
m=M.from_pretrained(device='cpu')
for v in voices:
    if kind=='turbo': m.prepare_conditionals(f'audio/voices/ref/{v}.wav')
    for i,(k,t,ex,cf) in enumerate(T):
        for c in range(2 if kind=='turbo' else 1):
            f=f'{S}{kind}_{v}_{k}{c}.wav'
            if os.path.exists(f): continue
            torch.manual_seed(11+i+50*c)
            if kind=='turbo': w=m.generate(t,temperature=.8)
            else:
                m.prepare_conditionals(f'audio/voices/ref/{v}.wav',exaggeration=ex); w=m.generate(re.sub(r'\[.*?\] ','',t),exaggeration=ex,cfg_weight=cf,temperature=.8)
            sf.write(f,w.squeeze(0).cpu().numpy(),m.sr); print(f[-24:],round(w.shape[-1]/m.sr,2),flush=True)
