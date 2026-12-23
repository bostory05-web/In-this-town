import sys,time,json,torch,soundfile as sf
torch.set_num_threads(4)
from qwen_tts import Qwen3TTSModel
kind,out,jobs=sys.argv[1],sys.argv[2],json.load(open(sys.argv[3]))
t=time.time(); m=Qwen3TTSModel.from_pretrained('/tmp/claude-0/models/Qwen3-TTS-12Hz-1.7B-'+kind,device_map='cpu',dtype=torch.bfloat16 if len(sys.argv)>4 else torch.float32); print('loaded',round(time.time()-t),flush=True)
if kind=='CustomVoice': print(m.get_supported_speakers())
for j in jobs:
    t=time.time(); torch.manual_seed(j.get('seed',1)); f=m.generate_voice_design if kind=='VoiceDesign' else m.generate_custom_voice
    k={'speaker':j['speaker']} if kind=='CustomVoice' else {}
    w,sr=f(text=j['text'],instruct=j['instruct'],language='English',max_new_tokens=int(len(j['text'])/12*12.5*1.9)+40,**k); sf.write(f"{out}/{j['name']}.wav",w[0],sr); print(j['name'],f"{len(w[0])/sr:.1f} s of voice in {time.time()-t:.0f} s",flush=True)
