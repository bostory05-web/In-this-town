"""How much of the picture changes in the first 3 seconds of every finished film (percent of the picture per quarter second). Run in output/: python3 ../litpath/kit/opening.py"""
import subprocess,numpy as np,glob,sys,os
from concurrent.futures import ThreadPoolExecutor as X
def g(f):
    r=subprocess.run(['ffmpeg','-nostdin','-v','error','-t','3.3','-i',f,'-vf','fps=4,scale=108:192,format=gray','-f','rawvideo','-'],capture_output=True).stdout
    a=np.frombuffer(r,np.uint8).reshape(-1,192,108).astype(float); return (np.abs(np.diff(a,axis=0))>14).mean((1,2))[:12].mean()*100
fs=sorted(f for f in glob.glob('The_Lit_Path_[0-9][0-9]_*.mp4'))
with X(4) as ex:
    for v,f in sorted(zip(ex.map(g,fs),fs),reverse=True): print('%5.1f %s'%(v,f[13:]))
