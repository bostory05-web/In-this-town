import os,sys,torch,soundfile as sf,glob
torch.set_num_threads(int(os.environ.get('THREADS',2)))
from chatterbox.vc import ChatterboxVC
m=ChatterboxVC.from_pretrained('cpu'); m.set_target_voice('/tmp/claude-0/vt/target_kadam.wav')
for f in sys.argv[1:]:
    torch.manual_seed(0); w=m.generate(f'/tmp/claude-0/vt/{f}.wav').squeeze(0).cpu().numpy(); sf.write(f'/tmp/claude-0/vt/vc_{f}.wav',w,m.sr); print(f,round(len(w)/m.sr,1),flush=True)
