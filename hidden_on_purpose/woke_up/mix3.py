import json,numpy as np,soundfile as sf
from scipy.signal import resample_poly
E=json.load(open('ev.json'));WW=E['W'];END=WW['end'];FW=np.array(E['fwd']);fw=lambda g:float(np.interp(g,FW[:,0],FW[:,1]))
src=open('mix.py').read().split("bed(L('wind'")[0].replace('28.1',str(END));exec(src)
w=lambda i,k=0:WW[i][k]
def span(*S):  # level steps (time, level) with 0.4 s slopes
    p=[(0,S[0][1])]
    for a,v in S[1:]:p+=[(max(p[-1][0]+.01,a-.3),p[-1][1]),(max(p[-1][0]+.02,a+.1),v)]
    return I(*p,(END,p[-1][1]))
out=[('o1',1),('o4',.35),('o6',.12),('o7',.3),('a',.8),('c1',1.2),('c7',.2),('c8',1.2),('f1',0),('f2',.8),('f4',.1),('f5',.7),('f8',0),('f9',.8),('f10',0),('f12',.8),('h4',0),('h5',.8),('h6',0),('h8',1.6),('h9',.2),('h10',.8),('w3',.5),('w4',1),('w6',0),('w7',.9),('w8',0),('w10',.9),('d3',0),('d4',1),('d8',.6),('k1',.3),('k3',0),('k4',.3),('k6',0),('k10',.5),('k11',0),('k12',.3),('k14',.1),('n1',.5),('n5',.7),('n6',0),('n8',.5),('n10',0),('n11',.5),('m1',.6),('s1',.7),('s6',.1),('z1',0)]
bed(L('wind',lp=1800),span(*[(w(i) if n else 0,v) for n,(i,v) in enumerate(out)]),-41)
fire=[('o1',0),('f1',.5),('f1',0,5),('k1',.8),('k3',0),('k4',.8),('k6',0),('k12',.8),('k14',0),('n1',.7),('n2',0),('n3',.8),('n5',0),('n8',.7),('n10',0),('n11',.6),('m1',.3),('m3',.1),('m4',.5),('m5',1.3),('m6',.8),('s1',0),('s4',.6),('s5',0)]
bed(tame(L('fire')),span(*[(w(*([x[0]]+([x[2]] if len(x)>2 else []))) if n else 0,x[1]) for n,x in enumerate(fire)]),-35)
bed(L('crickets'),span((0,0),(w('d4',8),.8),(w('d5'),0),(w('n1',6),1),(w('n5'),.3),(w('n6'),0),(w('n8'),1),(w('n10'),0),(w('n11'),1),(w('m5'),.5),(w('s1'),0)),-46)
# the opening
o=lambda g,*a,**k:put(a[0],fw(g),*a[1:],**k)
o(.72,L('gasp',le=.7),-22);o(2.4,L('mattress',le=.5),-22)
for a in(3.95,5.0,6.02):o(a,L('poof',le=.5),-21)
o(8.9,L('moan',lp=900,le=1.6,rate=.8),-27,fi=.1,fo=.5);o(12.1,L('whoosh',le=1.2),-26,fi=.2,fo=.4);o(13.53,L('boomfar',le=1.5),-16,fo=.6)
for k,a in enumerate((15.55,16.36,17.16)):o(a,L('thump',lp=700),[-17,-12,-10][k]);o(a,L('boomfar',lp=300,le=.9),[-22,-16,-14][k],fo=.5)
o(17.5,L('snort1'),-15);o(18.55,L('cork',le=.25),-22);o(19.85,L('squelch',le=.4),-23);o(21.0,L('coin',le=.9),-24);o(24.0,L('chew',le=1.0),-31);o(27.05,L('snort2',lp=1200),-22)
# titles pop, crosses scratch, pictures in circles click: read from the film itself
last=-9
for k,a in sorted(E['log'].items(),key=lambda q:q[1]):
    if k[0]=='X':put(L('scrape2',le=.34,rate=1.3),a,-25);put(L('swish',le=.3),a+.1,-28)
    elif a-last>.3 and 0<a<END-1:put(L('cork2' if k[0]=='T' else 'cork',le=.2,rate=1+.08*(int(a*7)%4)),a,-24);last=a
# small things at words: line, word, delay, sound, dB, length, options
K=[('a',0,.0,'mattress',-28,.4),('b',0,0,'boomfar',-24,1.2),('f',0,0,'coin',-30,.6),('g',2,0,'coinspin',-34,.8),('h',-1,-.2,'creaks',-30,1),('i',0,0,'boomfar',-19,1.4),('j',-1,0,'chew',-28,1),('k',-1,-.1,'snort2',-22,1),
('c2',0,.1,'cracks',-25,1.6),('c2',0,.5,'boomfar',-20,1.4),('c3',6,0,'splash2',-28,1.4),('c6',2,0,'squelch',-20,.4),('c6',-3,0,'drip1',-24,.5),('c6',-1,.3,'drip2',-26,.5),('c7',9,0,'splash',-27,1),('c8',4,.1,'cracks2',-27,.8),('c10',-1,-.1,'boomfar',-16,1.3),('c11',2,0,'ignite',-28,1),
('f1',3,0,'ignite',-26,1),('f2',3,0,'scrape',-28,1.2),('f2',7,0,'scrape2',-27,.8),('f4',5,0,'zip',-32,.3),('f5',8,0,'whoosh2',-30,.8),('f6',-2,0,'whoosh',-29,1),('f7',8,0,'crack1',-20,.5),('f9',8,0,'clash1',-30,.4),('f9',12,0,'clash2',-30,.4),('f9',15,0,'clash1',-30,.4),('f10',1,0,'clash3',-30,.4),('f10',-1,-.2,'ignite',-22,1.4),('f12',0,0,'coin',-32,.7),
('h1',0,.5,'moan',-26,.9),('h1',5,0,'runheavy',-26,1.6),('h1',10,0,'runheavy',-21,1.8),('h2',4,.1,'snort1',-21,.9),('h2',8,0,'runheavy',-20,2),('h3',0,.3,'swish',-28,.5),('h5',2,0,'swish',-30,.4),('h6',6,0,'clash4',-29,.5),('h7',0,.5,'grunt',-32,.6),('h8',0,0,'gale',-32,2),('h9',8,.3,'bonk',-24,.4),('h9',10,.3,'bonk',-23,.4),('h9',13,0,'crack2',-16,.7),('h10',1,0,'squelch',-28,.4),
('w2',-1,-.2,'boomfar',-19,1.3),('w3',0,0,'step1',-22,.5),('w4',5,0,'swish',-26,.6),('w5',1,0,'swish',-22,.8),('w5',5,0,'boots',-27,1.2),('w6',-1,-.2,'grunt',-24,.7),('w9',2,0,'zip',-32,.4),('w11',10,0,'paper',-24,.8),('d2',4,.1,'snort2',-28,.5),('d3',0,0,'paper',-27,.6),('d4',1,0,'boots',-27,1.8),('d4',8,0,'whoosh',-28,1),('d5',6,0,'paper',-26,.5),('d5',8,0,'paper',-26,.5),
('k1',0,0,'olddoor',-40,.6),('k3',5,0,'paper',-24,.8),('k5',2,0,'chew',-26,1),('k5',5,.2,'scrape',-32,.8),('k6',8,0,'rubble',-29,1.2),('k8',7,.1,'clay',-27,.4),('k8',7,.35,'clay2',-27,.4),('k8',7,.6,'clay',-27,.4),('k10',0,0,'boots',-28,3),('k13',4,0,'bonk',-32,.3),('k14',1,.1,'slurp',-25,.8),('k14',4,0,'bell',-30,1.4),
('n1',6,0,'twang',-32,.8),('n2',0,0,'moan',-17,1.6),('n2',2,0,'snort1',-20,.9),('n2',3,0,'grunt',-20,.9),('n3',3,0,'moan',-28,1.5),('n7',13,0,'bell',-30,1.5),('n8',7,0,'strain',-34,.6),('n10',0,.2,'mattress',-28,.5),('n11',9,0,'thud',-25,.5),
('m1',2,0,'gasp',-24,.7),('m2',7,0,'moan',-22,1.6),('m3',-3,0,'ignite',-28,.8),('m4',3,0,'plank1',-24,.5),('m4',7,0,'plank2',-20,.6),('m5',0,0,'ignite',-13,1.8),('m5',0,.1,'whoosh',-20,1.2),('m5',4,0,'run',-22,1.6),('m6',5,0,'swish',-28,.5),
('s3',9,0,'strain',-28,.8),('s4',0,.3,'boots',-29,2.4),('s5',0,0,'boots',-28,2.6),('s6',0,0,'stepcave1',-26,.5),('s6',0,.55,'stepcave2',-26,.5),('s6',0,1.1,'stepcave1',-26,.5),('s6',8,0,'thud2',-27,.4),('s6',14,0,'poof',-23,.7),('s6',14,.6,'poof',-25,.7),
('z1',2,0,'gasp',-23,.7),('z1',4,0,'mattress',-25,.5),('z2',0,.2,'stepcave2',-28,.5),('z2',0,.8,'stepcave1',-28,.5),('z2',0,1.4,'stepcave2',-28,.5),('z2',0,2.0,'stepcave1',-28,.5),('z5',7,0,'whoosh2',-29,1.2),('z6',-1,0,'boomfar',-16,1.6),('z6',-1,.5,'coin',-22,1)]
for i,k,d,n,db,le in K:
    x=L(n,le=le,lp=900 if n=='moan' else None,rate=.75 if n=='moan' else 1);put(x,w(i,k)+d,db+6,fi=.05 if n in('moan','whoosh','whoosh2','gale','creaks') else .005,fo=min(.35,le*.4))
v,r=sf.read('voice.wav');v=resample_poly(v,2,1)[:N];V=np.zeros(N);V[:len(v)]=v;V=sosfilt(butter(2,70,'high',fs=SR,output='sos'),V)
m,r=sf.read('m3.wav');assert r==SR;m=np.pad(m,((0,max(0,N-len(m))),(0,0)))[:N]
g=np.sqrt(np.maximum(0,uniform_filter1d((m**2).mean(1),8*SR)))+1e-4;m=m*np.minimum(10**(-30/20)/g,6)[:,None]   # every part of the music about as loud
e=uniform_filter1d((np.abs(V)>.012).astype(float),int(.5*SR));m*=(1-.35*np.minimum(1,e*1.5))[:,None]
# no effect louder than the people
f=np.sqrt(np.maximum(0,uniform_filter1d(F**2,int(.05*SR))))+1e-9;F*=np.minimum(1,10**(-15/20)/f)
air=sosfilt(butter(1,1200,'low',fs=SR,output='sos'),np.random.default_rng(1).normal(size=N));air*=10**(-60/20)/air.std()
O=(V+F+air)[:,None]+m;fade=I((0,1),(END-.5,1),(END,0));O*=fade[:,None];sf.write('mix3.wav',O*.9,SR)
q=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-9);print('voice',q(V[np.abs(V)>.01]),'fx',q(F),'music',q(m),'peak',np.abs(O).max())
f=np.sqrt(np.maximum(0,uniform_filter1d(F**2,SR//4)))[::SR//4];i=np.argsort(f)[::-1][:12];print('loudest fx',[(round(j/4,1),round(20*np.log10(f[j]))) for j in sorted(i)])
