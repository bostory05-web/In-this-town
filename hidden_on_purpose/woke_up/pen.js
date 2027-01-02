const K='#15110f';let C,seed=1;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647},RR=(a,b)=>a+(b-a)*R();
const mixc=(a,b,k)=>{const p=s=>[1,3,5].map(i=>parseInt(s.substr(i,2),16)),x=p(a),y=p(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*k).toString(16).padStart(2,'0')).join('')};
// smooth curve through points; a point [x,y,1] is a corner
function curve(P,closed){const n=P.length,o=[];const g=i=>closed?P[(i+n)%n]:P[Math.max(0,Math.min(n-1,i))];
 for(let i=0;i<(closed?n:n-1);i++){const a=g(i),b=g(i+1),z=g(i-1),c=g(i+2),d=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(3,Math.ceil(d/5));
  const t1=a[2]?[(b[0]-a[0])/3,(b[1]-a[1])/3]:[(b[0]-z[0])/6,(b[1]-z[1])/6],t2=b[2]?[(b[0]-a[0])/3,(b[1]-a[1])/3]:[(c[0]-a[0])/6,(c[1]-a[1])/6];
  for(let k=0;k<m;k++){const t=k/m,u=1-t,q=j=>u*u*u*a[j]+3*u*u*t*(a[j]+t1[j])+3*u*t*t*(b[j]-t2[j])+t*t*t*b[j];o.push([q(0),q(1)])}}
 if(!closed)o.push(P[n-1].slice(0,2));return o}
function trace(Q,closed){C.beginPath();Q.forEach((p,i)=>i?C.lineTo(p[0],p[1]):C.moveTo(p[0],p[1]));if(closed)C.closePath()}
// pen line: swells on the lower right, thin at open ends, a very small hand wobble
function ink(Q,w=6,{closed,col=K,taper=1}={}){const n=Q.length;if(n<2)return;const A=[],B=[],ph=R()*9,ph2=R()*9;let L=0;const S=[0];for(let i=1;i<n;i++){L+=Math.hypot(Q[i][0]-Q[i-1][0],Q[i][1]-Q[i-1][1]);S.push(L)}
 for(let i=0;i<n;i++){const a=Q[closed?(i-1+n)%n:Math.max(0,i-1)],b=Q[closed?(i+1)%n:Math.min(n-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;
  let h=w/2*(1+.22*Math.sin(S[i]/70+ph)+.12*Math.sin(S[i]/23+ph2)+(closed?.28*(dx*-.3-dy*-.0+(-dy*.0))+.25*Math.max(0,dy*.5-dx*.7):0));
  if(!closed&&taper){const e=Math.min(S[i],L-S[i])/Math.min(L*.35,40+w*3);h*=.25+.75*Math.min(1,Math.sqrt(Math.max(0,e)))}
  const j=w*.05*Math.sin(S[i]/31+ph2*2);A.push([Q[i][0]-dy*(h+j),Q[i][1]+dx*(h+j)]);B.push([Q[i][0]+dy*(h-j),Q[i][1]-dx*(h-j)])}
 C.fillStyle=col;
 if(closed){C.beginPath();A.forEach((p,i)=>i?C.lineTo(...p):C.moveTo(...p));C.closePath();B.forEach((p,i)=>i?C.lineTo(...p):C.moveTo(...p));C.closePath();C.fill('evenodd')}
 else{trace(A.concat(B.reverse()),1);C.fill()}}
const line=(P,w=5,o={})=>ink(curve(P),w,o);
// a shape: colour, soft-edged flat shade on one side, small light, outline; inside(): more drawing clipped to it
function shape(P,fill,{w=6,sh,shc,hi,inside,col,raw,poly}={}){const Q=raw?P:curve(poly?P.map(p=>[p[0],p[1],1]):P,1);trace(Q,1);C.fillStyle=fill;C.fill();
 C.save();trace(Q,1);C.clip();
 const off=(dx,dy,c)=>{C.beginPath();C.rect(-4000,-4000,9000,9000);Q.forEach((p,i)=>i?C.lineTo(p[0]+dx,p[1]+dy):C.moveTo(p[0]+dx,p[1]+dy));C.closePath();C.fillStyle=c;C.fill('evenodd')};
 if(sh)off(-sh[0],-sh[1],shc||'rgba(40,10,60,.22)');if(hi)off(hi[0],hi[1],hi[2]||'rgba(255,255,255,.35)');if(inside)inside();C.restore();
 if(w)ink(Q,w,{closed:1,col});return Q}
const ell=(x,y,a,b,r=0,n=26)=>Array.from({length:n},(_,i)=>{const t=i/n*6.28318,u=a*Math.cos(t),v=b*Math.sin(t);return[x+u*Math.cos(r)-v*Math.sin(r),y+u*Math.sin(r)+v*Math.cos(r)]});
const box=(x,y,w,h)=>[[x,y,1],[x+w,y,1],[x+w,y+h,1],[x,y+h,1]];
// fingers, arms: thick lines that melt into each other with one outline
function caps(L,fill,o=5){for(const pass of[1,0])for(const[P,w]of L){const Q=curve(P);trace(Q);C.lineCap=C.lineJoin='round';C.lineWidth=w+(pass?2*o:0);C.strokeStyle=pass?K:fill;C.stroke()}}
const glow=(x,y,r,c,a)=>{const g=C.createRadialGradient(x,y,0,x,y,r);const h=c.substr(0,7);a=Math.max(0,Math.min(1,a));g.addColorStop(0,h+Math.round(a*255).toString(16).padStart(2,'0'));g.addColorStop(.45,h+Math.round(a*95).toString(16).padStart(2,'0'));g.addColorStop(1,h+'00');C.fillStyle=g;C.fillRect(x-r,y-r,2*r,2*r)};
const grad=(x0,y0,x1,y1,S)=>{const g=C.createLinearGradient(x0,y0,x1,y1);S.forEach(([k,c])=>g.addColorStop(k,c));return g};
function at(x,y,s,f,r=0){C.save();C.translate(x,y);C.rotate(r);C.scale(s,Math.abs(s));f();C.restore()}
function words(t,x,y,px,col,rot=0,al='left',lw=.2){C.save();C.translate(x,y);C.rotate(rot);C.font=px+'px Lil';C.textAlign=al;C.lineJoin='round';C.lineWidth=px*lw;C.strokeStyle=K;C.fillStyle=K;C.strokeText(t,0,px*.045);C.strokeText(t,0,0);C.fillStyle=col;C.fillText(t,0,0);C.restore()}
