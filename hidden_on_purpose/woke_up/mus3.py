import mido,subprocess,random,json,numpy as np
R=random.Random(5);E=json.load(open('ev.json'));W=E['W'];F=np.array(E['fwd']);fw=lambda g:float(np.interp(g,F[:,0],F[:,1]))
src=open('mus.py').read();src=src[:src.index('m=mido.MidiFile')]
g={};exec(src,g);PR=g['PR'];EV=[]
g0={};
# the opening, bent onto this take: note starts move, lengths stay
on={}
for t,m in g['EV']:
    if t==0:EV.append((0,m))
ev=[e for e in g['EV'] if e[0]>0];st={}
for t,m in ev:
    k=(m.channel,m.note)
    if m.type=='note_on':st.setdefault(k,[]).append((t,m))
    else:
        t0,m0=st[k].pop(0);a=fw(t0);EV.append((a,m0));EV.append((a+t-t0,m))
CH={k:i for i,k in enumerate(PR)};CH['clar']=7;CH['harp']=8;CH['gtr']=10;CH['pad']=11
for k,p in dict(clar=71,harp=46,gtr=24,pad=89).items():EV+=[(0,mido.Message('program_change',channel=CH[k],program=p)),(0,mido.Message('control_change',channel=CH[k],control=91,value=60))]
def n(i,t,d,p,v):EV.extend([(t,mido.Message('note_on',channel=CH[i],note=int(p),velocity=int(max(1,min(120,v*R.uniform(.92,1.06)))))),(t+d,mido.Message('note_off',channel=CH[i],note=int(p),velocity=0))])
maj=lambda r:(r,r+4,r+7,r+12);mi=lambda r:(r,r+3,r+7,r+12)
def sec(a,b,bpm,P,st):
    q=60/bpm;B=4*q;k=0;t=a
    while t<b-.4:
        c=P[k%len(P)];ph=k%8;E1=min(b,t+B)
        def N(i,x,d,p,v):
            if x<b-.25:n(i,x,min(d,b+.2-x),p,v)
        if st=='walk':       # curious, light
            for j in range(4):
                N('pizz',t+j*q,.25,c[[0,2,1,2][j]],58)
                if ph>1:N('mar',t+j*q+q/2,.15,c[[3,1,2,3][(j+k)%4]]+12,42)
            N('bas',t,.5,c[0]-12,58)
            if ph in(3,7):
                for j,o in enumerate((2,3,1)):N('clar',t+j*q*1.33,q*1.1,c[o]+12,46)
        elif st=='cold':
            for p in c[:3]:N('str',t,B*1.05,p,36)
            for j in range(3):
                if (j+k)%2==0 or ph>3:N('cel',t+j*q*1.33,1.2,c[(j*2+k)%4]+12,42)
        elif st=='sneak':
            for j,o in enumerate((0,None,2,0,None,1,0,None)):
                if o is not None:N('pizz',t+j*q/2,.2,c[o]-12,60)
            N('bas',t,.4,c[0]-24 if c[0]>50 else c[0]-12,58)
            if ph>3:N('str',t,B,c[2]+12,30)
            if ph in(2,6):N('clar',t+q*2,q,c[1],44);N('clar',t+q*3,q*.8,c[1]-1,42)
        elif st=='warm':
            for j in range(8):N('gtr',t+j*q/2,q,c[[0,2,3,1,2,3,1,2][j]],46)
            if ph>1:
                for p in c[:3]:N('str',t,B*1.05,p,34)
            if ph>3:
                for j,(o,x) in enumerate(((3,0),(2,1.5),(1,2.5))):N('flu',t+x*q,q*1.2,c[o]+12,44)
        elif st=='night':
            for p in(c[0]-12,c[2]-12,c[1]):N('str',t,B*1.05,p,34)
            for j in range(4):
                if (j*3+k)%4<2:N('harp',t+j*q,1.4,c[(j+k)%4]+(12 if j%2 else 0),44)
        elif st=='danger':
            for j in(0,1):N('tim',t+j*.28,.5,33,58+4*min(k,5))
            for p in(c[0]-12,c[1]-12,c[2]-12):N('str',t,B*1.05,p,40)
            N('pizz',t+2*q,.2,c[3],54);N('pizz',t+2.5*q,.2,c[3]+1,54)
        elif st=='hope':
            for j in range(8):N('harp',t+j*q/2,1,c[[0,1,2,3,2,1,2,3][j]],46+min(k,8))
            for p in c[:3]:N('str',t,B*1.05,p,38+min(k,8))
            if ph>1:
                for j,(o,x) in enumerate(((2,0),(3,2))):N('flu',t+x*q,q*1.8,c[o]+12,46)
            if k%2==0:N('bas',t,1,c[0]-12,56)
        elif st=='wonder':
            for p in(c[0]-12,c[1],c[2]):N('str',t,B*1.05,p,34)
            for j in range(4):N('cel',t+j*q,1.3,c[[3,2,1,2][j]]+12,44)
        k+=1;t+=B
def hit(t,l=0):
    for p in(36+l,43+l,48+l):n('bas',t,1,p,60)
    n('tim',t,1,36+l,70)
s=lambda i,k=0:W[i][k]
C_,G_,A_,F_,D_,E_=maj(60),maj(55),mi(57),maj(53),mi(62),mi(64)
sec(s('a')-.1,s('g')-.2,104,[C_,F_,A_,G_],'walk')
sec(s('g')-.1,s('h')-.3,70,[A_,F_],'wonder')
sec(s('h'),s('j')-.2,92,[A_,A_,D_,maj(52)],'sneak')
sec(s('j'),s('c1')-.3,104,[C_,F_,G_,C_],'walk');hit(s('c1')-.55)
sec(s('c1'),s('c5')-.2,76,[A_,F_,C_,G_],'cold');sec(s('c5'),s('c9')-.1,96,[A_,D_,A_,maj(52)],'sneak');sec(s('c9'),s('f1')-.3,72,[F_,A_,D_,maj(52)],'cold')
sec(s('f1'),s('f5')-.2,112,[C_,G_,A_,F_],'walk');sec(s('f5'),s('f8')-.2,100,[F_,G_,C_,A_],'hope');sec(s('f8'),s('f9')-.2,70,[A_,F_],'cold');sec(s('f9'),s('h1')-.3,92,[A_,C_,F_,G_],'warm')
sec(s('h1'),s('h6')-.1,120,[C_,A_,F_,G_],'walk');sec(s('h6'),s('h9')-.2,88,[A_,D_,A_,maj(52)],'sneak');sec(s('h9'),s('w1')-.4,110,[C_,F_,G_,C_],'walk')
sec(s('w1'),s('w3')-.1,70,[A_,mi(53)],'cold');hit(s('w3')+.0,-3);sec(s('w3')+1,s('w6')-.1,84,[A_,A_,D_,A_],'danger');sec(s('w6'),s('w10')-.2,92,[A_,F_,C_,G_],'warm');sec(s('w10'),s('W1')-.1,90,[A_,D_],'sneak');sec(s('w11'),s('w13')-.1,68,[F_,A_,D_,G_],'wonder');sec(s('w13')+.3,s('d1')-.5,104,[C_,G_],'walk')
hit(s('d1')-.1,-3);sec(s('d1'),s('d5')-.1,80,[A_,mi(53),A_,mi(52)],'danger');sec(s('d5'),s('d6')-.1,96,[A_,D_],'sneak');sec(s('d6'),s('d8')-.1,72,[F_,C_],'wonder');sec(s('d8'),s('k1')-.3,112,[C_,F_,G_,C_],'walk')
sec(s('k1'),s('k6')-.2,84,[C_,F_,A_,G_],'warm');sec(s('k6'),s('k10')-.2,66,[A_,F_,C_,G_],'wonder');sec(s('k10'),s('k13')-.1,84,[F_,G_,C_,A_],'warm');sec(s('k13'),s('n1')-.4,112,[C_,F_,G_,C_],'walk')
sec(s('n1'),s('n4')-.1,80,[A_,mi(53),D_,A_],'danger');sec(s('n4'),s('n10')-.2,80,[A_,F_,C_,G_],'night');sec(s('n10'),s('m1')-.4,76,[F_,G_,C_,C_],'hope')
sec(s('m1'),s('m4')-.1,84,[A_,A_,D_,maj(52)],'danger');sec(s('m4'),s('m6')-.1,96,[F_,G_,C_,C_],'hope');sec(s('m6'),s('s1')-.3,72,[F_,C_,G_,C_],'night')
sec(s('s1'),s('s5')-.2,88,[C_,G_,A_,F_],'hope');sec(s('s5'),s('z1')-.4,80,[F_,G_,A_,C_],'warm')
sec(s('z1'),s('z4')-.1,92,[C_,F_,A_,G_],'walk');sec(s('z4'),s('z5')-.1,70,[A_,F_],'wonder');sec(s('z5'),s('z6')-.3,66,[A_,mi(53),A_,mi(53)],'cold')
e=W['z6'][-1]+.35
for p in(45,52,57,60,64,69):n('str',e,2.6,p,58)
hit(e,-3)
for j,p in enumerate((81,84,88,93)):n('cel',e+.35+j*.12,1.6,p,56)
m=mido.MidiFile(ticks_per_beat=480);tr=mido.MidiTrack();m.tracks.append(tr);last=0
for t,e_ in sorted(EV,key=lambda q:q[0]):
    k=round(max(0,t)*960);tr.append(e_.copy(time=k-last));last=k
m.save('m3.mid');subprocess.run('fluidsynth -ni -g 0.6 -r 48000 -F m3.wav /usr/share/sounds/sf2/FluidR3_GM.sf2 m3.mid',shell=True,capture_output=True)
