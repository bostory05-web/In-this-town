// poster in the bold hand-drawn thumbnail style: bed in the ice, mammoth pulls the nightcap
// jagged fur edge along a closed curve
function pFur(P,step,len,tx=0,ty=.5){const Q=curve(P,1),n=Q.length;let ar=0;const S=[0];Q.forEach((p,i)=>{const q=Q[(i+1)%n];ar+=p[0]*q[1]-q[0]*p[1];S.push(S[i]+Math.hypot(q[0]-p[0],q[1]-p[1]))});const s=ar>0?1:-1,T=S[n],m=Math.round(T/(step*1.7)),o=[];
 const g=d=>{d=(d+T)%T;let i=0;while(S[i+1]<d)i++;const a=Q[i],b=Q[(i+1)%n],l=S[i+1]-S[i]||1,k=(d-S[i])/l;return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,(b[1]-a[1])/l*s,-(b[0]-a[0])/l*s]};
 for(let i=0;i<m;i++){const d=(i+RR(-.12,.12))*T/m,a=g(d),b=g(d+T/m*.55),l=len*RR(1,1.6);const c=g(d+T/m),y=b[3]+ty,x=b[2]+tx,q=Math.hypot(x,y)||1,tp=[b[0]+x/q*l,b[1]+y/q*l];
  // a lock of hair: belly on the upper side, hollow below
  const up=a[1]<c[1],bow=(p,r,k)=>{const M=[(p[0]+r[0])/2,(p[1]+r[1])/2];return[M[0]+b[2]*l*k,M[1]+b[3]*l*k]},k1=up?.34:-.1,k2=up?-.1:.34,m1=bow(a,tp,k1),m2=bow(tp,c,k2);
  for(const[P0,P1,P2]of[[a,m1,tp],[tp,m2,c]])for(let j=0;j<6;j++){const u=j/6,v=1-u;o.push([v*v*P0[0]+2*u*v*P1[0]+u*u*P2[0],v*v*P0[1]+2*u*v*P1[1]+u*u*P2[1]])}}
 return o}
function fshape(P,fill,o){const w=o.w;shape(P,fill,Object.assign({},o,{w:0}));const n=P.length;C.beginPath();P.forEach((p,i)=>{if(!i)return C.moveTo(p[0],p[1]);const a=P[i-1],mx=(a[0]+p[0])/2,my=(a[1]+p[1])/2;C.lineTo(p[0],p[1])});C.closePath();C.lineJoin='round';C.lineWidth=w;C.strokeStyle=K;C.stroke()}
function taperT(P,w0,w1){const Q=curve(P),n=Q.length,A=[],B=[];Q.forEach((p,i)=>{const a=Q[Math.max(0,i-2)],b=Q[Math.min(n-1,i+2)],g=Math.hypot(b[0]-a[0],b[1]-a[1])||1,u=i/(n-1),h=(w0+(w1-w0)*u)/2,x=-(b[1]-a[1])/g*h,y=(b[0]-a[0])/g*h;A.push([p[0]+x,p[1]+y]);B.push([p[0]-x,p[1]-y])});return{Q,A,B,P:A.concat(B.reverse())}}
const pHairs=(n,x0,x1,y0,y1,l,c,w=5,lean=.1)=>{for(let i=0;i<n;i++){const x=RR(x0,x1),y=RR(y0,y1),h=l*RR(.6,1.3),d=lean*h+RR(-8,8);line([[x,y],[x+d*.3+6,y+h*.5],[x+d,y+h]],w*RR(.7,1.2),{col:c})}};
// letters made of round strokes
const AB={W:[[[4,4],[28,192]],[[28,192],[56,70]],[[56,70],[84,192]],[[84,192],[108,4]]],K:[[[10,4],[10,192]],[[88,6],[14,106]],[[36,84],[92,192]]],E:[[[10,4],[10,192]],[[10,6],[80,6]],[[10,98],[70,98]],[[10,190],[82,190]]],P:[[[10,192],[10,6]],[[10,8],[60,8],[90,34],[88,80],[56,106],[12,108]]],Y:[[[4,4],[50,100]],[[96,4],[50,100]],[[50,100],[50,192]]],A:[[[6,192],[50,4]],[[50,4],[94,192]],[[24,124],[76,124]]],G:[[[88,36],[56,4],[20,26],[8,98],[20,168],[56,194],[88,164],[90,112]],[[90,110],[56,110]]],2:[[[10,46],[30,10],[64,8],[86,40],[70,94],[10,188]],[[10,190],[90,190]]],0:[[[50,4],[14,38],[8,98],[16,160],[50,194],[86,160],[94,98],[86,38],[50,4],[30,14]]],',':[[[20,186],[8,222]]],'?':[[[8,48],[28,10],[62,6],[86,38],[72,82],[46,106],[44,130]],[[44,186],[44,188]]],9:[[[88,42],[50,8],[10,44],[14,82],[52,98],[86,70],[88,42],[86,120],[62,178],[24,192]]],H:[[[10,4],[10,192]],[[88,4],[88,192]],[[10,98],[88,98]]],O:[[[50,4],[14,38],[8,98],[16,160],[50,194],[86,160],[94,98],[86,38],[50,4],[30,14]]],U:[[[10,4],[10,120],[20,172],[50,194],[80,172],[90,120],[90,4]]],R:[[[10,192],[10,6]],[[10,8],[60,8],[88,34],[84,80],[50,100],[12,102]],[[46,102],[92,192]]],S:[[[86,28],[56,4],[20,16],[10,52],[36,86],[70,110],[90,146],[74,184],[40,196],[8,170]]]};
function lettering(txt,x,y,s,gap,cols,rot){const pass=(w,c,dx=0,dy=0)=>{let X=0;[...txt].forEach((ch,i)=>{if(ch==' '){X+=62;return}C.save();C.translate(X+dx,(i%2?-4:4)+dy);for(const S of AB[ch]){const st=S.length==2;trace(st?S:curve(S));C.lineCap=C.lineJoin='round';C.lineWidth=w;C.strokeStyle=typeof c=='function'?c(i):c;C.stroke()}C.restore();X+=(({W:112,',':28,E:84,Y:100})[ch]||96)+gap})};
 C.save();C.translate(x,y);C.rotate(rot);C.scale(s,s);pass(66,'rgba(20,5,15,.35)',7,10);pass(64,K);pass(37,i=>cols(i));C.globalAlpha=.55;pass(7,i=>'#fffde0',-8,-7);C.restore()}
function pPine(x,y,s){at(x,y,s,()=>{shape(box(-14,-40,28,60),'#6b4630',{w:7});[[120,-20,150],[98,-120,140],[72,-215,130]].forEach(([w,b,h])=>{shape([[0,b-h,1],[w*.5,b-h*.45],[w,b,1],[w*.55,b-14],[w*.2,b+6,1],[-w*.2,b-12],[-w*.5,b+6,1],[-w,b,1],[-w*.5,b-h*.45]],'#3d7f86',{w:8,sh:[18,0]});shape([[0,b-h-4,1],[w*.34,b-h*.56],[w*.5,b-h*.36,1],[w*.16,b-h*.5],[0,b-h*.34,1],[-w*.2,b-h*.52],[-w*.52,b-h*.34,1],[-w*.34,b-h*.56]],'#fff',{w:6})})})}
function pBack(){C.fillStyle=grad(0,0,0,720,[[0,'#e8417e'],[.5,'#ff8a73'],[1,'#ffd98a']]);C.fillRect(0,0,1920,1080);glow(1130,330,560,'#fff0a8',.9);SD(3);
 C.fillStyle='#ffe07a';C.beginPath();C.arc(1120,330,120,0,7);C.fill();ink(ell(1120,330,120,120,0,60),7,{closed:1,col:'#d8762f'});
 for(const[x,y,w]of[[120,300,260],[700,330,200],[1700,90,240]])shape([[x-w,y,1],[x-w*.5,y-22],[x,y-12],[x+w*.5,y-30],[x+w,y,1],[x+w*.3,y+10],[x-w*.4,y+12]],'#ffb59a',{w:0});
 // glacier
 const T=[[-40,420,1],[70,392],[160,416,1],[250,372],[380,400,1],[470,430],[560,410,1],[680,452],[800,436,1],[930,470],[1060,452,1],[1400,480],[1640,430,1],[1760,400],[1960,420,1]];
 shape(T.concat([[1960,760,1],[-40,760,1]]),'#8fd4ef',{w:11,inside(){SD(5);let x=-40;while(x<1960){const w=RR(40,105);C.fillStyle=['#aee3f6','#6dbfe3','#c8eefb','#84cbe9'][Math.floor(RR(0,4))];trace([[x,380],[x+w,380],[x+w+RR(-26,26),780],[x+RR(-20,20),780]],1);C.fill();line([[x,RR(380,440)],[x+RR(-14,14),560],[x+RR(-18,18),RR(640,760)]],6,{col:'#2b6d92'});x+=w}
  for(let i=0;i<26;i++){const a=RR(0,1920),b=RR(470,680);line([[a,b],[a+RR(-30,30),b+RR(20,50)],[a+RR(-20,40),b+RR(50,90)]],4,{col:'#3e86ab'})}
  shape(T.map(p=>[p[0],p[1]-20,p[2]]).concat([[1960,452,1],[1800,440],[1640,478,1],[1400,512],[1060,486,1],[930,510],[800,470,1],[680,494],[560,446,1],[470,470],[380,436,1],[250,414],[160,456,1],[70,428],[-40,460,1]]),'#fff',{w:7})}});
 pPine(70,800,1.15);pPine(1860,790,1.2);
 SD(8);shape([[-40,740,1],[250,716],[620,752],[1000,730],[1500,756],[1960,722,1],[1960,1120,1],[-40,1120,1]],'#f3fbff',{w:10,inside(){for(const[x,y,w]of[[950,850,260],[1750,900,240],[1050,1010,330],[90,900,160]])shape([[x-w,y,1],[x,y-20],[x+w,y,1],[x,y+22]],'#c5e4f4',{w:0})}});
}
function mammo(){SD(20);const F='#8a4f2c',F2='#5f321b',D='#3a1c0f',LT='#b57444';sh(1420,1040,520,60,.3);
 // legs, body
 for(const x of[1215,1640])fshape(pFur([[x-95,760],[x+95,760],[x+104,960],[x+112,1120],[x-112,1120],[x-104,960]],30,18,0,.9),F2,{w:10,raw:1,inside(){pHairs(26,x-90,x+90,780,1060,60,D,5)}});
 const B=pFur([[1040,900],[1030,700],[1080,470],[1210,330],[1420,280],[1640,330],[1790,480],[1830,700],[1810,910],[1640,960],[1420,990],[1200,960]],32,34,0,.9);
 fshape(B,F2,{w:12,raw:1,inside(){pHairs(150,1040,1820,380,930,80,D,6);pHairs(50,1060,1800,420,900,70,'#7d4828',5)}});
 // ears
 for(const q of[-1,1])fshape(pFur([[1420+q*205,330],[1420+q*300,350],[1420+q*330,450],[1420+q*290,570],[1420+q*225,560],[1420+q*195,440]],24,18,0,.7),F2,{w:10,raw:1,inside(){shape(ell(1420+q*262,455,38,74,q*-.2),'#a8644a',{w:0})}});
 // right tusk (behind the head)
 const tusk=q=>{const t=taperT([[1420+q*120,600],[1420+q*190,740],[1420+q*310,845],[1420+q*430,800],[1420+q*462,660],[1420+q*420,540]],84,10);shape(t.P,'#fff3d6',{w:11,raw:1,inside(){C.lineWidth=20;C.strokeStyle='#d9b98a';trace((q<0?t.A:t.B.slice().reverse()).map(p=>[p[0],p[1]-4]));C.stroke();for(let i=0;i<5;i++){const p=t.Q[30+i*12];line([[p[0]-26,p[1]-6],[p[0],p[1]+6],[p[0]+26,p[1]-4]],4,{col:'#a98556'})}}})};tusk(1);tusk(-1);
 // head
 const H=pFur([[1420,86],[1545,130],[1625,270],[1640,420],[1600,560],[1530,660],[1420,700],[1310,660],[1240,560],[1200,420],[1215,270],[1295,130]],28,26,0,.8);
 fshape(H,F,{w:12,raw:1,sh:[40,-4],shc:'rgba(50,15,20,.3)',inside(){pHairs(70,1215,1630,160,640,70,F2,6);pHairs(34,1230,1560,160,600,56,LT,5);C.fillStyle='rgba(45,14,12,.34)';C.beginPath();C.ellipse(1305,412,100,66,.2,0,7);C.ellipse(1535,412,100,66,-.2,0,7);C.fill()}});
 // mop of hair
 SD(31);fshape([[1244,262],[1222,206],[1262,176],[1250,126],[1300,122],[1302,70],[1352,84],[1372,34],[1414,66],[1452,26],[1474,76],[1528,58],[1534,112],[1584,116],[1574,168],[1618,196],[1594,262],[1562,226],[1542,304],[1506,234],[1468,322],[1430,240],[1392,326],[1354,236],[1312,306],[1286,228]],D,{w:12,inside(){for(let i=0;i<9;i++){const x=1270+i*38;line([[1420+(x-1420)*.35,70],[x,150],[x+(x-1420)*.08,232]],6,{col:'#7a4324'})}}});
 // eyes: small, angry, on the sleeper
 for(const q of[-1,1]){const x=1420+q*112,y=418;shape(ell(x,y,54,46),'#fff6d8',{w:10});C.fillStyle=K;C.beginPath();C.arc(x-22,y+12,20,0,7);C.fill();C.fillStyle='#fff';C.beginPath();C.arc(x-29,y+5,7,0,7);C.fill();
  SD(40+q);shape([[x+q*86,y-72,1],[x+q*30,y-58],[x-q*66,y-4,1],[x-q*58,y-42],[x-q*20,y-84],[x+q*50,y-104]],D,{w:9});line([[x-50,y+58],[x,y+68],[x+50,y+56]],7)}
 for(const y of[440,474,508])line([[1372,y-8],[1420,y+8],[1468,y-8]],7,{col:F2});
}
function pTrunk(){SD(50);const F='#8a4f2c',t=taperT([[1420,520],[1412,660],[1340,770],[1210,760],[1120,640],[1040,540],[940,520],[878,566]],196,84);
 shape(t.P,F,{w:0,raw:1,sh:[10,-26],shc:'rgba(50,15,20,.34)',inside(){for(let i=46;i<t.Q.length-6;i+=10){const a=t.A[i],q=t.Q[i],b=t.P[t.P.length-1-i],e=t.Q[i+3];line([a,[q[0]+(e[0]-q[0])*1.3,q[1]+(e[1]-q[1])*1.3],b],6,{col:'#5f321b',taper:0})}}});
 ink(t.A.slice(8),15);ink(t.B.slice().reverse().slice(8).length?t.P.slice(t.A.length).reverse().slice(8):[],15);
 // hide the seam where trunk and face meet
 C.save();C.beginPath();C.ellipse(1420,520,84,74,0,0,7);C.clip();C.fillStyle=F;C.fillRect(1300,420,240,170);SD(51);for(const y of[474,508,542,576])line([[1356,y-8],[1420,y+10],[1484,y-8]],7,{col:'#5f321b'});C.restore();
 // two lips that hold the cap
 shape([[912,548],[866,540],[834,566],[850,590],[890,600],[920,604]],'#c98a72',{w:10});}
function sleeper(){SD(60);const X=500,Y=604,r=205,W='#fffdf8';
 sh(500,1060,520,70,.28);
 // headboard
 shape([[110,1100,1],[104,600],[150,520],[260,490],[500,452],[740,490],[850,520],[896,600],[890,1100,1]],'#c98345',{w:13,sh:[26,0],inside(){SD(61);for(const x of[250,380,510,640,770])line([[x,440],[x+8,760],[x,1100]],6,{col:'#7d4a22',taper:0});for(let i=0;i<22;i++){const a=RR(130,880),b=RR(500,1000);line([[a,b],[a+6,b+40],[a,b+80]],4,{col:'#a5642f'})}}});
 shape([[92,560],[120,500],[260,466],[420,440],[560,436],[740,466],[880,500],[908,560],[850,548],[800,572,1],[740,530],[640,520],[600,548,1],[520,500],[380,512],[320,556,1],[260,524],[180,552]],'#fff',{w:10,sh:[0,-14],shc:'#bfe0f2'});
 // pillow, body
 shape([[190,700],[230,590],[500,560],[780,590],[830,700],[810,860],[500,890],[200,860]],'#eaf4ff',{w:11,sh:[22,-20],shc:'#b9d2ee'});
 shape([[300,1000,1],[330,850],[420,790],[590,790],[680,850],[710,1000,1]],'#e23b2e',{w:12,sh:[20,0]});
 // head
 shape(ell(X,Y,r,r*1.02,0,40),W,{w:14,sh:[26,-10],shc:'#d9dcea'});
 // face
 for(const q of[-1,1]){const x=X+30+q*80,y=Y-4;shape(ell(x,y,q>0?66:60,q>0?80:74),'#fff',{w:10});C.fillStyle=K;C.beginPath();C.ellipse(x+36,y-6,15,18,0,0,7);C.fill();C.fillStyle='#fff';C.beginPath();C.arc(x+31,y-12,5,0,7);C.fill();}
shape([[X-10,Y+92],[X+40,Y+78],[X+84,Y+92],[X+112,Y+140],[X+122,Y+178],[X+84,Y+172],[X+40,Y+180],[X-6,Y+172],[X-50,Y+180],[X-40,Y+134]],'#7c1420',{w:12,inside(){shape([[X-30,Y+76,1],[X+110,Y+76,1],[X+94,Y+108],[X+40,Y+102],[X-14,Y+108]],'#fff',{w:6});shape(ell(X+36,Y+176,50,26),'#ff8a8a',{w:6})}});
 for(const x of[X-112,X+176]){C.fillStyle='rgba(255,120,110,.5)';C.beginPath();C.ellipse(x,Y+86,30,17,0,0,7);C.fill()}
 // nightcap, stretched towards the trunk
 const cap=[[X-212,Y-64],[X-196,Y-190],[X-90,Y-300],[X+50,Y-318],[X+170,Y-250],[X+270,Y-130],[X+352,Y-38],[X+330,Y+8],[X+250,Y-52],[X+206,Y-84,1],[X+80,Y-148],[X-90,Y-136]];
 shape(cap,'#e23b2e',{w:13,sh:[18,-26],shc:'rgba(90,0,30,.34)',hi:[10,14,'rgba(255,170,140,.55)'],inside(){for(const[x,y]of[[X-130,Y-180],[X-30,Y-250],[X+84,Y-236],[X+40,Y-172],[X+178,Y-172],[X+262,Y-90]]){C.fillStyle='#ffd02e';C.beginPath();C.arc(x,y,21,0,7);C.fill()}line([[X+196,Y-208],[X+250,Y-120],[X+320,Y-30]],7,{col:'#9c1f22'});line([[X+150,Y-150],[X+230,Y-90]],6,{col:'#9c1f22'})}});
 SD(63);fshape(pFur([[X-226,Y-36],[X-238,Y-92],[X-190,Y-142],[X-60,Y-196],[X+80,Y-192],[X+200,Y-130],[X+232,Y-84],[X+206,Y-44],[X+80,Y-132],[X-70,Y-134],[X-180,Y-76]],26,7,0,0),'#fff6e2',{w:11,raw:1,sh:[0,-14],shc:'#e6cfae'});
 line([[X-112,Y-82],[X-78,Y-112],[X-30,Y-126]],15);line([[X+92,Y-130],[X+140,Y-118],[X+176,Y-88]],15);
 // sweat
 for(const[x,y,a]of[[X-236,Y-10,.5],[X-262,Y+70,.9]])at(x,y,1,()=>{C.rotate(a);shape([[0,-34,1],[16,0],[0,18],[-16,0]],'#7fd0f5',{w:7})});
 // blanket
 line([[640,900],[830,960],[880,860],[800,800],[710,820]],22,{taper:0});
 SD(65);shape([[60,1120,1],[84,930],[190,850],[330,826],[420,846,1],[500,812],[600,842,1],[700,820],[820,852],[920,930],[950,1120,1]],'#3f7fd6',{w:13,sh:[24,0],inside(){for(const[x,y]of[[180,960],[330,1020],[470,930],[620,1010],[770,950],[250,1090],[540,1080],[860,1040]])for(let i=0;i<3;i++){const a=i*1.047;line([[x-26*Math.cos(a),y-26*Math.sin(a)],[x+26*Math.cos(a),y+26*Math.sin(a)]],6,{col:'#d6ebff',taper:0})}line([[420,850],[410,930],[380,1000]],7);line([[600,846],[620,920],[600,980]],7);
  shape([[60,900,1],[190,826],[330,800],[420,822],[500,790],[600,820],[700,796],[820,826],[960,920,1],[820,892],[700,866],[600,892],[500,862],[420,892],[330,872],[190,900]],'#fffaf0',{w:8})}});
 // arms: thin black limbs, fists on the blanket, the watch
 for(const[x,y]of[[300,838],[706,826]]){shape(ell(x,y,48,40),W,{w:11,sh:[8,-8],shc:'#d9dcea'});for(const d of[-16,2,20])line([[x+d,y+2],[x+d+2,y+34]],6)}
 at(846,812,1,()=>{C.rotate(-.9);shape(box(-22,-58,44,116),'#e23b2e',{w:8});shape(ell(0,0,46,46),'#ffd02e',{w:11,sh:[6,-6],shc:'#d99a12'});shape(ell(0,0,29,29),'#fff',{w:6});line([[0,2],[0,-20]],7,{taper:0});line([[0,0],[15,8]],7,{taper:0})});}
function pFront(){SD(70);for(const[x,y,s]of[[30,1100,2.2],[1010,1110,1.7],[1880,1110,2.3]])tuft(x,y,s,1,'#5fa4b8',7,4);
 for(let i=0;i<70;i++){const x=RR(0,1920),y=RR(0,1080),r=RR(4,10);if(x>270&&x<1640&&y>230&&y<800)continue;C.globalAlpha=.95;C.fillStyle='#fff';C.beginPath();C.arc(x,y,r,0,7);C.fill()}C.globalAlpha=1}
window.fr=(t,w)=>{C=cc;C.setTransform(1,0,0,1,0,0);C.globalAlpha=1;C.lineJoin='round';pBack();C.save();C.translate(960,1112);C.scale(.88,.88);C.translate(-960,-1080);mammo();sleeper();pTrunk();C.restore();pFront();
 if(t<.5)lettering('WOKE UP HERE?',132,34,1.02,47,()=>'#ffee1f',0);else lettering('20,000 YEARS AGO?',80,40,.86,40,i=>i<6?'#ffee1f':'#ffffff',0);
 const d=document.createElement('canvas');d.width=w||1920;d.height=d.width*9/16;const x=d.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(cc.canvas,0,0,d.width,d.height);return d.toDataURL('image/jpeg',.95).split(',')[1]};draw=()=>{};
