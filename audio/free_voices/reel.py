import numpy as np,soundfile as sf,librosa,subprocess
O='/tmp/claude-0/vt/'; R='/home/user/In-this-town/'; SR=48000
def ld(f): y,sr=sf.read(O+f+'.wav'); y=y if y.ndim==1 else y.mean(1); y=librosa.resample(y,orig_sr=sr,target_sr=SR) if sr!=SR else y; return librosa.effects.trim(y,top_db=42)[0]
def fast(y): z=librosa.resample(y,orig_sr=60000,target_sr=SR,res_type='soxr_vhq'); r=np.sqrt(np.mean(z[np.abs(z)>.02*np.abs(z).max()]**2)); z=z*.11/r; return z*min(1,.97/np.abs(z).max())
g=np.zeros(int(.45*SR)); V=[('THE REAL ADAM','ElevenLabs',['adam_1','adam_2','adam_3']),('VOICE 1','Mix, Adam sound + emotion',['vc_design1_s1']),('VOICE 2','Kokoro am_adam',['am_adam_1','am_adam_2','am_adam_3']),('VOICE 3','Qwen designed voice',['design1_s1'])]
t=0;X=[];C=[]
for k,(n,s,f) in enumerate(V):
    y=fast(np.concatenate([a for q in f for a in (ld(q),g)][:-1])); sf.write(f'{O}final_{k}.wav',y,SR); d=.7+len(y)/SR+.8; X.append(np.concatenate([np.zeros(int(.7*SR)),y,np.zeros(int(.8*SR))])); C.append((n,s,t,t+d)); t+=d; print(n,round(len(y)/SR,1),'s peak',round(float(np.abs(y).max()),2))
sf.write(O+'reel.wav',np.concatenate(X),SR)
F=R+'film/fonts/'; import glob; font=[f for f in glob.glob(F+'*') if 'nton' in f][0]
dt=lambda x,size,col,y,a,b:f"drawtext=fontfile={font}:text='{x}':fontsize={size}:fontcolor={col}:x=(w-tw)/2:y={y}:enable='between(t,{a:.2f},{b-.01:.2f})'"
vf=','.join(q for n,s,a,b in C for q in (dt(n,110,'0xFFD400',520,a,b),dt(s.replace(',','\\,'),44,'white',680,a,b)))
subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i',f'color=c=0x17324d:s=720x1280:r=25:d={t:.2f}','-i',O+'reel.wav','-vf',vf,'-c:v','libx264','-preset','veryfast','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',R+'output/voice_tests/Free_voices_vs_Adam.mp4'],check=True)
for k,nm in enumerate(('0_Real_Adam','1_Mix','2_Kokoro_am_adam','3_Qwen_designed')): subprocess.run(['ffmpeg','-v','error','-y','-i',f'{O}final_{k}.wav','-b:a','192k',R+f'output/voice_tests/{nm}.mp3'],check=True)
print(round(t,1))
