# Saves the frames of a render part that was killed before its mp4 index was written: salvage.py <build dir/> <finished part> <out dir> <killed part>...
import sys,struct,subprocess
B,G,S=sys.argv[1:4]
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',B+G+'.mp4','-c','copy','-bsf:v','h264_mp4toannexb','-frames:v','1',S+'/h.h264'],check=True)
h=open(S+'/h.h264','rb').read()
# keep SPS + PPS only
nal=[n for n in h.replace(b'\0\0\0\1',b'\0\0\1').split(b'\0\0\1') if n]
hd=b''.join(b'\0\0\0\1'+n for n in nal if n[0]&31 in(7,8))
for p in sys.argv[4:]:
    d=open(B+p+'.mp4','rb').read(); i=d.index(b'mdat')+4
    # 64-bit placeholder is a 'free' atom before mdat, so data starts right here
    out=[hd]; n=0; key=[]
    while i+4<len(d):
        L=struct.unpack('>I',d[i:i+4])[0]
        if L==0 or i+4+L>len(d): print('stop at',i,'of',len(d),L); break
        t=d[i+4]&31
        if t in(1,5):
            if t==5: key.append(n)
            n+=1
        elif t not in(6,7,8,9): print('odd nal',t,i); break
        out.append(b'\0\0\0\1'+d[i+4:i+4+L]); i+=4+L
    open(S+'/'+p+'.h264','wb').write(b''.join(out)); print(p,'slices',n,'keys',key)
