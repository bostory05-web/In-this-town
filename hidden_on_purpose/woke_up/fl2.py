import cv2,numpy as np,sys,json
cv2.setNumThreads(1);off=int(sys.argv[2]);cut=set(int(np.ceil(x*24-1e-4)) for x in json.load(open('ev.json'))['cuts'])
c=cv2.VideoCapture(sys.argv[1]);a=b=None;n=0;H=[];S=[]
while 1:
    ok,f=c.read()
    if not ok:break
    e=cv2.resize(cv2.cvtColor(f,6),(480,270),interpolation=3).astype(np.int16)
    if a is not None:
        J=(abs(b-a)>40)&(abs(b-e)>40)&(abs(a-e)<12);j=J.mean();g=off+n-1
        if j>.002:
            ys,xs=np.nonzero(J);H.append((g,round(j*100,2),int(np.median(xs))*4,int(np.median(ys))*4))
        d=abs(float(e.mean()-b.mean()))
        if d>4 and off+n not in cut:S.append((off+n,round(d,1)))
    a,b=b,e;n+=1
print(sys.argv[1],n,'one-frame blinks',H[:12],'jumps of light outside cuts',S[:12])
