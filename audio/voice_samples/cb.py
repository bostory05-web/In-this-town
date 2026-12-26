import sys,torch,soundfile as sf
torch.set_num_threads(2)
from chatterbox.tts import ChatterboxTTS
m=ChatterboxTTS.from_pretrained(device='cpu'); T=open('text.txt').read().strip()
for v in sys.argv[1:]:
    torch.manual_seed(7); w=m.generate(T,audio_prompt_path=f'/home/user/In-this-town/audio/voices/ref/{v}.wav',exaggeration=0.7,cfg_weight=0.35,temperature=0.75)
    sf.write(f'raw_cb_{v}.wav',w.squeeze(0).cpu().numpy(),m.sr); print(v,w.shape[-1]/m.sr,flush=True)
