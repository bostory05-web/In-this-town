const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=(t,a,b)=>{const k=cl((t-a)/(b-a));return k*k*(3-2*k)},mix=(a,b,k)=>a+(b-a)*k;
const nz=(t,p=0)=>(Math.sin(t*1.0+p)+Math.sin(t*2.17+p*1.7+1)*.6+Math.sin(t*3.73+p*2.3+2)*.35)/1.95;
const SD=n=>{seed=n*7919+13};
const limb=(a,b,bend,w)=>{const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,d=Math.hypot(b[0]-a[0],b[1]-a[1])||1;line([a,[mx-(b[1]-a[1])/d*bend,my+(b[0]-a[0])/d*bend],b],w,{taper:0})};
function eyeW(x,y,a,b,dx,dy,lid,w=3.2){SD(90);shape(ell(x,y,a,b),'#fffdf8',{w});eye(x+dx*a*.55,y+dy*b*.45,a*.42,b*.48);if(lid>.02){C.save();trace(ell(x,y,a+w,b+w),1);C.clip();C.fillStyle=SK;C.fillRect(x-a*2,y-b-w-2,a*4,(2*b+w)*lid+2);C.restore();const yy=y-b+2*b*lid;line([[x-a*1.05,yy-2],[x,yy+3],[x+a*1.05,yy-2]],w)}}
const blink=(t,p)=>{const u=(t+p)%3.1;return Math.max(0,1-Math.abs(u-1.5)/.1)};
function rig(px,py,rot,f,sx=1,sy=1){C.save();C.translate(px,py);C.rotate(rot);C.scale(sx,sy);C.translate(-px,-py);f();C.restore()}
function flames(x,y,s,t,ph=0){const lay=[['#e2652a',1,1,7],['#f8a63a',.66,.72,8.3],['#ffe79a',.36,.44,9.7]];at(x,y,s,()=>{lay.forEach(([c,wx,hy,sp],li)=>{const T=[[-.92,.50],[-.45,.84],[.02,1.06],[.48,.80],[.95,.52]],P=[];P.push([-30*wx,2]);P.push([-50*wx,-26*hy]);T.forEach(([u,h],i)=>{const a=ph+i*2.1+li*1.3,sw=nz(t*sp*.55,a),hh=h*(1+.22*nz(t*sp*.8,a+4));P.push([(u*40+sw*13*h)*wx,-118*hh*hy,1]);if(i<4)P.push([((u+.24)*42+sw*4)*wx,-118*hy*(.42+.07*nz(t*sp*.7,a+7))])});P.push([50*wx,-26*hy]);P.push([30*wx,2]);P.push([0,9]);SD(95+li);shape(P,c,{w:li?0:3.4/s**.5,col:'#8a2f12'})});
 for(let i=0;i<5;i++){const p=(t*1.5+i/5+ph)%1,q=Math.sin(Math.PI*p)*(1-p*.4),fx=18*Math.sin(i*2.7+t*4)+RR(-1,1)*0,fy=-96-p*90;if(q>.05)shape([[fx,fy-20*q,1],[fx+8*q,fy],[fx,fy+9*q],[fx-8*q,fy]],i%2?'#f8a63a':'#e9772f',{w:0})}})}
