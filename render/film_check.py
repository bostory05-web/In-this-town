"""Finished film check: python film_check.py film.mp4 -> black frames, and blocks that go A-B-A over 1 to 3 frames (flashes)."""
import subprocess,sys,numpy as np
f=sys.argv[1]; W,H=64,36; FPS=24
a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-vf',f'scale={W}:{H}:flags=area','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout,np.uint8).reshape(-1,H,W,3).astype(np.float32)
print(len(a),'frames'); m=a.mean((1,2,3)); b=np.where(m<6)[0]; print('black frames',b.tolist()[:40])
hits=[]
for g in (1,2,3):
    for i in range(1,len(a)-g):
        p,q=a[i-1],a[i+g]; mid=a[i:i+g]
        same=np.abs(p-q).max(-1); d=np.abs(mid-(p+q)/2).max(-1).min(0)
        s=((d>28)&(same<8)).sum()
        whole=np.abs(p-q).mean()<5 and np.abs(mid.mean(0)-p).mean()>9
        if s>=12 or whole: hits.append((int(s),i,g,whole))
hits.sort(reverse=True); print(len(hits),'possible flashes')
for s,i,g,w in hits[:int(sys.argv[2]) if len(sys.argv)>2 else 40]: print(f'{i/FPS:8.2f}s frame {i} len {g} blocks {s} {"WHOLE" if w else ""}')
