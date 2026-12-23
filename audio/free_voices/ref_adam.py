# a longer, livelier sample of Kokoro's own am_adam (Apache 2.0) as the target sound
import torch,soundfile as sf,numpy as np
torch.set_num_threads(1)
from kokoro import KModel,KPipeline
K='/tmp/claude-0/models/kokoro/'; m=KModel(repo_id='hexgrad/Kokoro-82M',config=K+'config.json',model=K+'kokoro-v1_0.pth').eval(); p=KPipeline('a',repo_id='hexgrad/Kokoro-82M',model=m)
t="You won't believe what happened next! He opened the old door, and there it was. A tiny, golden key. Why would anyone hide it here? I ran home as fast as I could, and I never told a single soul. Until tonight."
a=np.concatenate([r.audio.numpy() for r in p(t,voice=K+'voices/am_adam.pt',speed=.95)]); sf.write('/tmp/claude-0/vt/target_kadam.wav',a,24000); print(len(a)/24000)
