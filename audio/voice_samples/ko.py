from kokoro_onnx import Kokoro; import soundfile as sf
k=Kokoro('kokoro-v1.0.onnx','voices-v1.0.bin'); T=open('text.txt').read().strip()
for v in ['am_fenrir','am_puck','bm_george','am_onyx','am_michael']:
    a,r=k.create(T,voice=v,speed=0.95,lang='en-gb' if v[0]=='b' else 'en-us'); sf.write(f'raw_ko_{v}.wav',a,r); print(v,len(a)/r)
