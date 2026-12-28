import subprocess,sys,numpy as np
r=subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-vf','scale=54:96:flags=area','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
a=np.frombuffer(r,np.uint8).reshape(-1,96,54,3).astype(float)
b=np.abs(np.diff(a,axis=0)).mean(3); m=np.median(b.reshape(len(b),-1),1)
print([(round((i+1)/60,3),round(v,1)) for i,v in enumerate(m) if v>3.5])
