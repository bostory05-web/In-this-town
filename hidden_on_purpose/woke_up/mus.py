import mido,subprocess,random
R=random.Random(3);EV=[];PR=dict(pizz=45,mar=12,bas=32,str=48,cel=8,tim=47,flu=73);CH={k:i for i,k in enumerate(PR)}
for k,c in CH.items():EV+=[(0,mido.Message('program_change',channel=c,program=PR[k])),(0,mido.Message('control_change',channel=c,control=91,value=55))]
def n(i,t,d,p,v):EV.extend([(t,mido.Message('note_on',channel=CH[i],note=p,velocity=int(max(1,min(120,v))))),(t+d,mido.Message('note_off',channel=CH[i],note=p,velocity=0))])
# cold and lonely
for p in(57,64,71):n('str',.1,3.1,p,34)
for t,p in((.7,76),(1.5,74),(2.4,71)):n('cel',t,1,p,48)
b=.28
for k,t0 in enumerate((3.35,4.5,5.58)):
    for i,o in enumerate((0,7,12)):n('pizz',t0+i*b*.5,.2,45+[0,-2,-4][k]+o+12,62-6*i)
    n('bas',t0,.3,45+[0,-2,-4][k],60)
for p in(53,60,65,69):n('str',6.8,2.6,p,44)
for p in(55,62,67,71):n('str',9.3,2.6,p,46)
for t,p in((7.1,77),(7.7,76),(8.3,72),(9.5,74),(10.1,71),(10.8,67)):n('flu',t,.75,p,50)
# years run back: a falling run that gets faster and lower
t=12.15;p=88;sc=[0,2,2,1,2,2,2,1];i=0
while t<13.5:n('mar',t,.12,p,58+i);p-=sc[i%8];t+=.085 if t<12.9 else .07;i+=1
n('tim',13.55,1.2,38,92);n('bas',13.55,1.2,33,80)
for p_ in(45,52,57,61):n('str',13.55,1.1,p_,52)
# something big
for t,p in((15.15,40),(15.55,41),(15.95,40),(16.36,41),(16.75,42),(17.1,43)):n('pizz',t,.25,p,72);n('bas',t,.3,p-12,66)
for p in(63,64,69):n('str',17.35,.7,p,66)
# good news: a light walk
for k,t0 in enumerate((18.5,19.54,20.58,21.5)):
    c=[(48,60,64,67),(53,60,65,69),(55,59,62,67),(48,60,64,72)][k]
    for q in range(4 if k<3 else 2):n('pizz',t0+q*.26,.2,c[[0,2,1,3][q]],60);n('mar',t0+q*.26+.13,.12,c[[3,1,2,2][q]]+12,46)
n('cel',21.0,1,84,66);n('cel',21.08,1,88,60)
# bad news
for p in(45,52,60,64):n('str',22.5,2.9,p,42)
for t,p in((22.7,72),(23.2,71),(23.7,69),(24.3,64),(24.9,69)):n('flu',t,.55,p,42)
for p in(44,50,53):n('str',25.5,2.3,p,46)
for i in range(4):n('pizz',26.35+i*.16,.15,74+i,56)
n('tim',26.75,1.2,33,76);n('bas',26.75,1.1,32,70)
m=mido.MidiFile(ticks_per_beat=480);tr=mido.MidiTrack();m.tracks.append(tr);last=0
for t,e in sorted(EV,key=lambda q:q[0]):
    k=round(t*960);tr.append(e.copy(time=k-last));last=k
m.save('m.mid');subprocess.run('fluidsynth -ni -g 0.7 -r 48000 -F m.wav /usr/share/sounds/sf2/FluidR3_GM.sf2 m.mid',shell=True,capture_output=True)
