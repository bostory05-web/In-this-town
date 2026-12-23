# true flicker: 12 frames 1/600 s apart (motion under a pixel): a pixel that goes A-B-A is aliasing or z-fighting, never motion
import subprocess,numpy as np,sys
from PIL import Image
for f in sys.argv[1:]:
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-f','rawvideo','-pix_fmt','gray','-'],stdout=subprocess.PIPE).stdout
    q=np.frombuffer(b,np.uint8).reshape(-1,1920,1080).astype(int); m=np.zeros((1920,1080),int)
    for i in range(1,len(q)-1): m+=(abs(q[i]-q[i-1])>16)&(abs(q[i]-q[i+1])>16)&(np.sign(q[i]-q[i-1])==np.sign(q[i]-q[i+1]))
    print(f, 'flicker per frame (1e-4 of picture):', round(m.sum()/(len(q)-2)/(1920*1080)*1e4,2)); o=(q[5]*0.5).astype('uint8'); o=np.stack([o]*3,2); o[m>0]=[255,0,255]; Image.fromarray(o).save(f[:-4]+'_m.png')
