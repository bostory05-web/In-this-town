import numpy as np,soundfile as sf,math
from scipy.signal import butter,sosfilt,resample_poly
from scipy.ndimage import maximum_filter1d,uniform_filter1d
A='/home/user/In-this-town/audio/sfx/';SR=48000;N=int(28.1*SR);t=np.arange(N)/SR
def L(n,lp=None,hp=None,st=0,le=None,rate=1):
    x,r=sf.read(A+n+'.flac',always_2d=True);x=x.mean(1);r2=int(SR/rate);g=math.gcd(r2,r);x=resample_poly(x,r2//g,r//g)[int(st*SR):];x=x[:int(le*SR)] if le else x
    for f,k in((lp,'low'),(hp,'high')):
        if f:x=sosfilt(butter(2,f,k,fs=SR,output='sos'),x)
    return x/np.abs(x).max()
def tame(x):
    b=np.percentile(np.abs(x),90);e=uniform_filter1d(maximum_filter1d(np.abs(x),240),240)+1e-9;return x*np.minimum(1,5*b/e)**.85
I=lambda *p:np.interp(t,*zip(*p));F=np.zeros(N)
def put(x,at,db,fi=.006,fo=.08):
    i=int(at*SR);x=x[:N-i].copy();a=min(int(fi*SR),len(x)//2);b=min(int(fo*SR),len(x)//2);x[:a]*=np.linspace(0,1,a);x[-b:]*=np.linspace(1,0,b);F[i:i+len(x)]+=x*10**(db/20)
def bed(x,env,db):
    y=np.zeros(N+2*len(x));f=SR//2;x=x.copy();x[:f]*=np.sqrt(np.linspace(0,1,f));x[-f:]*=np.sqrt(np.linspace(1,0,f));p=0
    while p<N:y[p:p+len(x)]+=x;p+=len(x)-f
    y=y[:N];F[:]+=y/np.sqrt((y**2).mean())*10**(db/20)*env
bed(L('wind',lp=1800),I((0,1),(6.7,.9),(8,1.5),(11.5,1.3),(12.2,.6),(14.9,.8),(18.2,.8),(18.5,.12),(22.4,.12),(22.8,.5),(28,.8)),-40)
bed(tame(L('fire')),I((22.3,0),(22.7,1),(25.3,1),(26.3,.12),(28,.1)),-33)
bed(L('crickets'),I((22.3,0),(23,1),(28,1)),-46)
put(L('gasp',le=.7),.72,-22);put(L('mattress',le=.5),2.4,-22)
for a in(3.95,5.0,6.02):put(L('poof',le=.5),a,-21)
put(L('moan',lp=900,le=1.6,rate=.8),8.9,-27,.1,.5)
put(L('whoosh',le=1.2),12.1,-25,.2,.4);put(L('whoosh2',le=1.0),12.9,-25,.1,.4);put(L('boomfar',le=1.5),13.53,-15,fo=.6)
for k,a in enumerate((15.55,16.36,17.16)):put(L('thump',lp=700),a,[-17,-12,-10][k]);put(L('boomfar',lp=300,le=.9),a,[-22,-16,-14][k],fo=.5)
put(L('snort1'),17.5,-14);put(L('gasp',le=.7),17.42,-18)
put(L('cork',le=.25),18.55,-22);put(L('squelch',le=.4),19.85,-23);put(L('coin',le=.9),21.0,-24)
put(L('chew',le=1.0),24.0,-31)
for i in range(4):put(L('cork2',le=.2,rate=1+.06*i),26.35+i*.16,-23)
put(L('snort2',lp=1200),27.05,-22)
v,_=sf.read('../voice/f_1_George_Premium.wav');v=v*.1/np.sqrt((v[np.abs(v)>.01]**2).mean());V=np.zeros(N);i=int(.35*SR);v=v[:N-i];V[i:i+len(v)]=v
m,r=sf.read('m.wav');assert r==SR;m=np.pad(m,((0,max(0,N-len(m))),(0,0)))[:N];e=uniform_filter1d((np.abs(V)>.012).astype(float),int(.5*SR))
m=m/np.sqrt((m**2).mean())*10**(-31/20)*(1-.35*np.minimum(1,e*1.5))[:,None]
fx=np.stack([F,F],1);O=V[:,None]+fx+m;O*=I((0,1),(27.75,1),(28.1,0))[:,None];sf.write('mix.wav',O*.9,SR)
q=lambda x:[int(20*np.log10(np.sqrt((x[k*SR:(k+1)*SR]**2).mean())+1e-9)) for k in range(28)];print('voice',q(V));print('fx   ',q(F));print('music',q(m.mean(1)));print('peak',np.abs(O).max())
