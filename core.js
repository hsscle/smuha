// Дороги, пошук маршруту, вибір смуги. Без графіки: працює і в браузері, і в node.
(function(root){
const DEF=[140,100,50,50,50,50,30,20,20], LW=[3.6,3.6,3.4,3.3,3.2,3,2.8,2.6,2.7];
const hyp=Math.hypot, clamp=(v,a,b)=>v<a?a:v>b?b:v, sst=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const norm=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a}, DEG=180/Math.PI;

function World(roads,meta,ctl){
  const [S,nd,rest,sig,FT=[]]=meta,NN=nd.length/2,SIG=nd.reduce((s,v,i)=>s+(i%97+1)*v,0);
  const X=i=>nd[2*i]/10,Z=i=>nd[2*i+1]/10;
  const ways=roads.map(r=>({c:r[0],link:r[1],one:r[2],nf:r[3],nb:r[4],ms:r[5],lv:r[6],rb:r[7],name:S[r[8]],ref:S[r[9]],tf:S[r[10]],tb:S[r[11]],pl:S[r[12]],dest:S[r[13]],dref:S[r[14]],dl:S[r[15]],drl:S[r[16]],n:r.slice(17),m:0,z:0,mh:0,mw:0,bf:'',bb:'',cf:'',cb:''}));
  // знаки й обмеження дороги: маска, зона, висота, вага, чужі смуги (буспас), суцільні лінії
  if(ctl)for(const[i,m,z,mh,mw,bf,bb,cf,cb]of ctl[0])Object.assign(ways[i],{m:m||0,z:z||0,mh:mh||0,mw:mw||0,bf:bf||'',bb:bb||'',cf:cf||'',cb:cb||''});
  // кільця: круглі притягуємо до справжнього кола
  const ringAt=new Map(),rings=[];{const par=new Map(),f=x=>{while(par.get(x)!==x)x=par.get(x);return x};for(const w of ways)if(w.rb){for(const n of w.n)if(!par.has(n))par.set(n,n);for(let i=1;i<w.n.length;i++){const a=f(w.n[i-1]),b=f(w.n[i]);if(a!==b)par.set(a,b)}}
    const G=new Map();for(const n of par.keys()){const r=f(n);(G.get(r)||G.set(r,[]).get(r)).push(n)}
    for(const N of G.values()){let sx=0,sz=0;for(const n of N){sx+=X(n);sz+=Z(n)}sx/=N.length;sz/=N.length;let a=0,b=0,c=0,d=0,e=0;for(const n of N){const x=X(n)-sx,z=Z(n)-sz,q=x*x+z*z;a+=x*x;b+=x*z;c+=z*z;d+=x*q/2;e+=z*q/2}
      const D=a*c-b*b,ux=D?(d*c-e*b)/D:0,uz=D?(e*a-d*b)/D:0,cx=sx+ux,cz=sz+uz;let r=0,mx=0;for(const n of N)r+=hyp(X(n)-cx,Z(n)-cz);r/=N.length;for(const n of N)mx=Math.max(mx,Math.abs(hyp(X(n)-cx,Z(n)-cz)-r));
      const o={cx,cz,r,ok:N.length>3&&mx<Math.max(1.6,r*.16)&&r<90,n:N};rings.push(o);for(const n of N){ringAt.set(n,o);if(o.ok){const x=X(n)-cx,z=Z(n)-cz,d=hyp(x,z)||1;nd[2*n]=(cx+x/d*r)*10;nd[2*n+1]=(cz+z/d*r)*10}}}}
  for(const w of ways)if(w.rb){const o=ringAt.get(w.n[0]);if(o)(o.m=o.m||{})[w.nf]=(o.m[w.nf]||0)+w.n.length}
  for(const o of rings)o.k=+Object.keys(o.m||{1:1}).sort((a,b)=>o.m[b]-o.m[a])[0];
  const use=new Uint8Array(NN);
  for(const w of ways)w.n.forEach((n,i)=>{use[n]=Math.min(9,use[n]+((i===0||i===w.n.length-1)?2:1))});
  const feat=new Map();for(const[n,t,f]of FT)(feat.get(n)||feat.set(n,[]).get(n)).push([t,f]);for(const n of sig)(feat.get(n)||feat.set(n,[]).get(n)).push([9,0]);
  const signals=new Set(sig),links=[],out=Array.from({length:NN},()=>[]),inn=Array.from({length:NN},()=>[]);
  ways.forEach((w,wi)=>{
    let s=0;for(let i=1;i<w.n.length;i++)if(i===w.n.length-1||use[w.n[i]]>=2){
      const p=w.n.slice(s,i+1),pts=[],cum=[0],fs=[];
      for(const q of p){const x=X(q),z=Z(q),m=pts.length;if(m){const d=hyp(x-pts[m-1][0],z-pts[m-1][1]);if(d<.05&&q!==p[p.length-1])continue;cum.push(cum[m-1]+d)}pts.push([x,z]);const g=feat.get(q);if(g)for(const[t,f]of g)fs.push([pts.length-1,t,f])}
      if(pts.length>1&&cum[cum.length-1]>.05){
        const id=links.length,W=LW[w.c],n=w.nf+(w.one?0:w.nb);let L=-n*W/2,m;
        if(m=/^(right_of|left_of|middle_of):(\d+)$/.exec(w.pl)){const k=+m[2];L=-W*(m[1]==='right_of'?k:m[1]==='left_of'?k-1:k-.5)}
        if(w.rb&&ringAt.has(p[0]))L=-ringAt.get(p[0]).k*W/2;
        links.push({id,w,wi,f:fs,a:p[0],b:p[p.length-1],pts,cum,len:cum[cum.length-1],W,n,L,sa:0,sb:0,growL:0,growR:0,shrL:0,shrR:0,last:i===w.n.length-1,first:s===0});
        out[p[0]].push(id*2);inn[p[p.length-1]].push(id*2);
        if(!w.one){out[p[p.length-1]].push(id*2+1);inn[p[0]].push(id*2+1)}
      }
      s=i;
    }});
  const LB=links.length;// далі йдуть тимчасові частини доріг і проїзди біля цілі
  const ox=new Map(),ix=new Map(),NO=[],O=n=>ox.get(n)||out[n]||NO,I=n=>ix.get(n)||inn[n]||NO;
  const lk=e=>links[e>>1],to=e=>e&1?lk(e).a:lk(e).b,from=e=>e&1?lk(e).b:lk(e).a;
  const nl=e=>e&1?lk(e).w.nb:lk(e).w.nf;
  const turnStr=e=>{const l=lk(e);return e&1?(l.first?l.w.tb:''):(l.last?l.w.tf:'')};
  const anyTurn=e=>e&1?lk(e).w.tb:lk(e).w.tf;
  function at(l,s){ // точка і напрямок на лінку
    const c=l.cum;let lo=0,hi=c.length-1;s=clamp(s,0,l.len);while(hi-lo>1){const m=lo+hi>>1;c[m]<=s?lo=m:hi=m}
    const p=l.pts[lo],q=l.pts[hi],d=c[hi]-c[lo]||1,t=(s-c[lo])/d;return[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,(q[0]-p[0])/d,(q[1]-p[1])/d]}
  const atE=(e,s)=>{const l=lk(e);if(e&1){const r=at(l,l.len-s);return[r[0],r[1],-r[2],-r[3]]}return at(l,s)};
  const headOut=(e,d=18)=>{const l=lk(e),p=atE(e,0),q=atE(e,Math.min(d,l.len));return Math.atan2(q[1]-p[1],q[0]-p[0])};
  const headIn=(e,d=18)=>{const l=lk(e),p=atE(e,Math.max(0,l.len-d)),q=atE(e,l.len);return Math.atan2(q[1]-p[1],q[0]-p[0])};
  const ang=(a,b)=>norm(headOut(b)-headIn(a)); // + праворуч
  // ---- стиковка смуг у вузлах
  const only=(t,k)=>{const a=(t||'').split('|');let i=0;while(i<a.length&&k.test(a[i])&&!/through|none/.test(a[i])&&a[i])i++;return i};
  function align(A,B){ // 1 в 1: скільки смуг додалось/зникло зліва
    const a=nl(A),b=nl(B),ta=anyTurn(A),tb=anyTurn(B);
    if(b>a)return Math.min(b-a,Math.max(0,only(tb,/left/)-only(ta,/left/)));
    if(b<a){const f=ta.split('|');return -Math.min(a-b,/merge_to_right/.test(f[0])?1:/merge_to_left/.test(f[f.length-1])?0:only(ta,/left/))}
    return 0}
  const node=new Map(); // вузол -> {type,S,G}
  function smooth(n){
    if(node.has(n))return node.get(n);let r=null;const Ii=I(n),Oo=O(n);
    if(Ii.length&&Oo.length&&Ii.concat(Oo).every(e=>lk(e).w.one&&!lk(e).w.rb)){
      const ok=(a,b)=>Math.abs(ang(a,b))*DEG<42;
      const side=(e,rev)=>{const l=lk(e),d=Math.min(30,l.len),q=rev?atE(e,l.len-d):atE(e,d);return q};
      if(Ii.length===1&&Oo.every(o=>ok(Ii[0],o))){const h=headIn(Ii[0]),x=X(n),z=Z(n),lat=e=>{const q=side(e);return norm(Math.atan2(q[1]-z,q[0]-x)-h)};
        r={t:Oo.length>1?'split':'one',S:Ii[0],G:Oo.slice().sort((a,b)=>lat(a)-lat(b))}}
      else if(Oo.length===1&&Ii.every(i=>ok(i,Oo[0]))){const h=headOut(Oo[0]),x=X(n),z=Z(n),lat=e=>{const q=side(e,1);return -norm(Math.atan2(z-q[1],x-q[0])-h)};
        r={t:'merge',S:Oo[0],G:Ii.slice().sort((a,b)=>lat(a)-lat(b))}}
    }
    node.set(n,r);return r}
  {const raw=links.map(l=>l.pts),deg=n=>new Set(inn[n].concat(out[n]).map(e=>e>>1));
    const next=(l,n)=>{ // сусідня точка на природному продовженні дороги
      const q=smooth(n);let o=null;if(q&&q.t==='one')o=lk(q.S)===l?lk(q.G[0]):lk(q.S);
      else if(q){if(lk(q.S)===l)o=q.G.map(lk).sort((a,b)=>a.w.link-b.w.link||a.w.c-b.w.c||b.n-a.n)[0];else o=lk(q.S)}
      else{const P=raw[l.id],at0=l.a===n,p=P[at0?0:P.length-1],r=P[at0?1:P.length-2],h=Math.atan2(p[1]-r[1],p[0]-r[0]);let b=.6;for(const id of deg(n)){const m=links[id];if(m===l||m.w.one!==l.w.one||m.w.rb!==l.w.rb)continue;const M=raw[id],u=m.a===n?M[1]:M[M.length-2],d=Math.abs(norm(Math.atan2(u[1]-p[1],u[0]-p[0])-h));if(d<b){b=d;o=m}}}
      if(!o||o===l)return null;const M=raw[o.id];return o.a===n?M[1]:M[M.length-2]};
    for(const l of links){const P=raw[l.id],n=P.length,A=next(l,l.a),B=next(l,l.b),T=[];
      const dir=(a,b)=>{const d=hyp(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/d,(b[1]-a[1])/d,d]};
      const tan=(p,c,q)=>{if(!p)return dir(c,q);if(!q)return dir(p,c);const u=dir(p,c),v=dir(c,q),wa=1/Math.max(u[2],4),wb=1/Math.max(v[2],4),x=u[0]*wa+v[0]*wb,z=u[1]*wa+v[1]*wb,m=hyp(x,z)||1;return u[0]*v[0]+u[1]*v[1]<.2?null:[x/m,z/m]};
      for(let i=0;i<n;i++)T.push(tan(i?P[i-1]:A,P[i],i<n-1?P[i+1]:B));
      const N=[P[0]],cu=[0],map=[0];for(let i=1;i<n;i++){const a=P[i-1],b=P[i],d=dir(a,b),L=d[2],ta=T[i-1]||d,tb=T[i]||d,ba=Math.abs(norm(Math.atan2(ta[1],ta[0])-Math.atan2(d[1],d[0])))+Math.abs(norm(Math.atan2(tb[1],tb[0])-Math.atan2(d[1],d[0]))),m=Math.min(L,110),k=ba<.012||L<1.5?1:Math.min(14,Math.max(2,Math.ceil(Math.max(L/9,ba*9))));
        for(let j=1;j<=k;j++){let x=b[0],z=b[1];if(j<k){const t=j/k,t2=t*t,t3=t2*t,h1=2*t3-3*t2+1,h2=t3-2*t2+t,h3=-2*t3+3*t2,h4=t3-t2;x=h1*a[0]+h2*m*ta[0]+h3*b[0]+h4*m*tb[0];z=h1*a[1]+h2*m*ta[1]+h3*b[1]+h4*m*tb[1]}
          const p=N[N.length-1];cu.push(cu[cu.length-1]+hyp(x-p[0],z-p[1]));N.push([x,z])}map.push(N.length-1)}
      const rg=l.w.rb&&ringAt.get(l.a);if(rg&&rg.ok){N.length=1;cu.length=1;map.length=1;N[0]=P[0].slice();for(let i=1;i<n;i++){const A0=Math.atan2(P[i-1][1]-rg.cz,P[i-1][0]-rg.cx),A1=Math.atan2(P[i][1]-rg.cz,P[i][0]-rg.cx),da=((A0-A1)%6.28319+6.28319)%6.28319,k=Math.max(1,Math.ceil(da/.11));for(let j=1;j<=k;j++){const t=A0-da*j/k,x=rg.cx+Math.cos(t)*rg.r,z=rg.cz+Math.sin(t)*rg.r,p=N[N.length-1];cu.push(cu[cu.length-1]+hyp(x-p[0],z-p[1]));N.push([x,z])}map.push(N.length-1)}
        const tg=p=>{const x=p[0]-rg.cx,z=p[1]-rg.cz,d=hyp(x,z)||1;return[z/d,-x/d]};T[0]=tg(P[0]);T[n-1]=tg(P[n-1])}
      l.f=l.f.map(([i,t,f])=>[cu[map[i]],t,f]);l.pts=N;l.cum=cu;l.len=cu[cu.length-1];l.ta=T[0]||null;l.tb=T[n-1]||null}}
  const slot=(q,g)=>{const i=q.G.indexOf(g),nS=nl(q.S),nG=nl(g);return i===0?0:i===q.G.length-1?nS-nG:Math.max(0,(nS-nG)>>1)};
  const SL=.05;
  function push(l,s,fw){let guard=0;while(l&&Math.abs(s)>.01&&guard++<30){const r=Math.sign(s)*Math.max(0,Math.abs(s)-SL*l.len);
      if(fw){l.sa+=s;l.sb+=r}else{l.sb+=s;l.sa+=r}s=r;if(Math.abs(s)<.01)break;const q=smooth(fw?l.b:l.a);if(!q||q.t!=='one')break;l=lk(fw?q.G[0]:q.S)}}
  for(let n=0;n<NN;n++){if(!inn[n].length||!out[n].length)continue;const q=smooth(n);if(!q)continue;const S=lk(q.S);
    if(q.t==='one'){const B=lk(q.G[0]),k=align(q.S,q.G[0]),a=S.n,b=B.n;push(B,S.L-k*S.W-B.L,1);
      if(b>a){B.growL=k;B.growR=b-a-k}else if(b<a){S.shrL=-k;S.shrR=a-b+k}}
    else for(const g of q.G){const G=lk(g);push(G,S.L+slot(q,g)*S.W-G.L,q.t==='split')}}
  // ---- висота: мости підняті, під'їзди плавні
  let H=new Float32Array(NN);const GR=.05,heap=[];
  const adj=n=>out[n].concat(inn[n]);
  for(const l of links)if(l.w.lv>0)for(const n of[l.a,l.b])if(H[n]<l.w.lv*6.2){H[n]=l.w.lv*6.2;heap.push(n)}
  while(heap.length){const n=heap.shift();for(const e of adj(n)){const l=lk(e),m=l.a===n?l.b:l.a,h=H[n]-GR*l.len;if(h>H[m]+.05){H[m]=h;heap.push(m)}}}
  const ease=h=>{const k=Math.floor(h/6.2);return 6.2*(k+sst(h/6.2-k))};
  const hAt=(l,s)=>{if(l.w.lv>0){const a=H[l.a],b=H[l.b],m=l.w.lv*6.2;return ease(Math.max(m,a-GR*s,b-GR*(l.len-s)))}return ease(Math.max(0,H[l.a]-GR*s,H[l.b]-GR*(l.len-s)))};
  const shift=(l,s)=>{const a=l.sa,b=l.sb;if(!a&&!b)return 0;const f=v=>Math.sign(v)*Math.max(0,Math.abs(v)-SL*0);return a+(b-a)*s/l.len};
  function edges(l,s){ // лівий і правий край асфальту зі звуженням, у системі лінка
    const L=l.L+shift(l,s),T=Math.min(45,l.len*.8);let a=L,b=L+l.n*l.W;
    if(l.growL)a+=l.growL*l.W*(1-sst(s/T));if(l.growR)b-=l.growR*l.W*(1-sst(s/T));
    if(l.shrL)a+=l.shrL*l.W*(1-sst((l.len-s)/T));if(l.shrR)b-=l.shrR*l.W*(1-sst((l.len-s)/T));return[a,b,L]}
  function laneOff(e,i,s){const l=lk(e),ls=e&1?l.len-s:s,L=l.L+shift(l,ls);if(l.w.one)return L+(i+.5)*l.W;
    const d=L+l.w.nb*l.W;return e&1?-(d-(i+.5)*l.W):d+(i+.5)*l.W}
  function lanePt(e,i,s){const l=lk(e),p=atE(e,s),o=laneOff(e,i,s);return[p[0]-p[3]*o,p[1]+p[2]*o,hAt(l,e&1?l.len-s:s)]}
  // ---- заборони поворотів
  const ban=new Map();for(const[a,v,b,o]of rest){const k=a+'_'+v;(ban.get(k)||ban.set(k,[]).get(k)).push([b,o])}
  function allowed(e,f){if((e^f)===1)return false;const r=ban.get(lk(e).wi+'_'+to(e));if(!r)return true;const w=lk(f).wi;
    const on=r.filter(q=>q[1]);if(on.length&&!on.some(q=>q[0]===w))return false;return !r.some(q=>!q[1]&&q[0]===w)}
  const lim=w=>w.ms||(w.link&&w.c<2?70:DEF[w.c]);
  const bsum=(B,e)=>{let t=0;for(const b of B)if(!b[3]||b[3]===(e&1)+1)t+=b[1];return t};
  const cost=e=>{const l=lk(e),w=l.w,v=lim(w)*(w.c<2?.85:w.c<5?.72:.5)/3.6;return l.len/v+(signals.has(to(e))?7:0)+(l.bs?bsum(l.bs,e):0)};
  // перепона може діяти лише в один бік: b[3] = 1 за напрямком лінії, 2 назустріч
  // перепони на дорозі: l.bs = [[де, скільки секунд штрафу, вид]…]. Вид: 1 стовпчик, 2 приватні ворота, 3 ворота, 4 шлагбаум, 5 лише до мешканців, 6 перекрито, 7 «тут не проїхати», 8 другій карті ця дорога невідома
  const PEN=[0,3000,1500,300,240,200,2400,9000,900],PSV=[0,3000,1500,90,25,200,2400,9000,900];
  const costFrom=(e,s)=>{const l=lk(e),f=1-s/l.len;if(!l.bs)return cost(e)*f;const q=e&1?l.len-s:s;return(cost(e)-bsum(l.bs,e))*f+bsum(l.bs.filter(b=>e&1?b[0]<q:b[0]>q),e)};
  const mark=(l,s,k,d=0,p=0)=>{(l.bs||(l.bs=[])).push([clamp(s,0,l.len),p||(l.w.c>7?PSV:PEN)[k],k,d])};
  // перепони, що змінюються: перекриття з TomTom, «тут не проїхати», дороги, яких немає в другій карті
  // q = {x,z, h: напрямок, якщо закрито лише в цей бік, r: як далеко шукати дорогу, p: штраф}
  const mv=new Map(),mL=new Map(),along=(l,x,z)=>{let bd=1e9,bs=0;for(let i=1;i<l.pts.length;i++){const p=l.pts[i-1],r=l.pts[i],dx=r[0]-p[0],dz=r[1]-p[1],u=clamp(((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz||1),0,1),d=hyp(p[0]+dx*u-x,p[1]+dz*u-z);if(d<bd){bd=d;bs=l.cum[i-1]+u*(l.cum[i]-l.cum[i-1])}}return bs};
  function setMarks(k,Q){mL.set(k,Q);for(const l of mv.get(k)||[])if(l.bs){l.bs=l.bs.filter(b=>b[2]!==k);if(!l.bs.length)l.bs=null}const T=new Set();mv.set(k,T);let n=0;
    for(const q of Q){const E=edgesNear(q.x,q.z,q.h??null,q.r||14);const e=E.find(e=>{if(q.h==null)return true;const a=atE(e.e,e.s);return Math.abs(norm(Math.atan2(a[3],a[2])-q.h))<.6});if(!e)continue;const put=l=>{const s=along(l,q.x,q.z),d=q.h==null?0:(e.e&1)+1;if(l.bs&&l.bs.some(b=>b[2]===k&&(b[3]||0)===d&&Math.abs(b[0]-s)<30))return;mark(l,s,k,d,q.p);T.add(l);n++};let l=lk(e.e);put(l);while(l.par!=null&&links[l.par]&&links[l.par]!==l){l=links[l.par];put(l)}}return n}
  // відкрилися нові проїзди: позначки «тут не проїхати» ставимо й на них
  const remark=()=>{for(const k of[7,6,8])if(mL.has(k)&&mL.get(k).length)setMarks(k,mL.get(k))};
  // що перегороджує маршрут: місця вздовж нього
  const barsOn=(p,s0=0)=>{const o=[];p.R.forEach((e,i)=>{const l=lk(e);if(l.bs)for(const b of l.bs){if(b[3]&&b[3]!==(e&1)+1)continue;const s=p.eS[i]+(p.endS(i)-p.eS[i])*((e&1?l.len-b[0]:b[0])/(l.len||1));if(s>s0+2)o.push({s,k:b[2],l})}});return o.sort((a,b)=>a.s-b.s)};
  const turnCost=(e,f)=>{const a=ang(e,f)*DEG;return Math.abs(a)<40?0:Math.abs(a)>150?45:a>0?3:6};
  // маршрут не має суперечити стрілкам на смугах: якщо жодна смуга не дозволяє маневр, шукаємо інший шлях
  function clash(R){const n=R.length;for(let i=0;i<n-1;i++){const A=R[i],t=turnStr(A);if(!t||smooth(to(A)))continue;let k=i+1,d=38;while(k<n-1&&d>lk(R[k]).len){d-=lk(R[k]).len;k++}const p=atE(R[k],Math.min(d,lk(R[k]).len)),a=norm(Math.atan2(p[3],p[2])-headIn(A))*DEG;if(Math.abs(a)<50||lk(R[i+1]).w.rb)continue;
      const re=Math.abs(a)>145?/left|reverse/:a>0?/right/:/left/;if(!re.test(t)){let j=i;for(let q=i;q<k;q++)if(Math.abs(ang(R[q],R[q+1]))*DEG>30)j=q;return[R[j],R[j+1]]}}return null}
  let pref=null;function route(starts,goal,bias0){const no=new Set(),bias=pref?(bias0?x=>bias0(x)*pref(x):pref):bias0;let r=null,first=null;for(let i=0;i<7;i++){r=search(starts,goal,bias,no);if(!r)return first;first=first||r;const c=clash(r);if(!c)return r;no.add(c[0]*1e6+c[1])}return first}
  function search(starts,goal,bias,no){ // A* по напрямлених ребрах; starts: [[e,cost]], goal: Set вузлів
    const D=new Map(),P=new Map(),q=[],gx=X([...goal][0]),gz=Z([...goal][0]);
    const h=e=>Math.max(0,hyp(X(to(e))-gx,Z(to(e))-gz)-150)/36*(bias?.35:1);
    const put=(k,e)=>{let i=q.length;q.push([k,e]);while(i){const p=i-1>>1;if(q[p][0]<=q[i][0])break;[q[p],q[i]]=[q[i],q[p]];i=p}};
    const pop=()=>{const r=q[0],x=q.pop();if(q.length){q[0]=x;let i=0;for(;;){let c=2*i+1;if(c>=q.length)break;if(c+1<q.length&&q[c+1][0]<q[c][0])c++;if(q[i][0]<=q[c][0])break;[q[c],q[i]]=[q[i],q[c]];i=c}}return r};
    for(const[e,c]of starts){D.set(e,c);put(c+h(e),e)}const done=new Set();
    while(q.length){const[,e]=pop();if(done.has(e))continue;done.add(e);
      if(goal.has(to(e))){const r=[e];let x=e;while(P.has(x)){x=P.get(x);r.push(x)}return r.reverse()}
      const d=D.get(e);for(const f of O(to(e))){if(done.has(f)||!allowed(e,f)||no.size&&no.has(e*1e6+f))continue;const c=d+cost(f)*(bias?bias(f):1)+turnCost(e,f);if(c<(D.get(f)??1e9)){D.set(f,c);P.set(f,e);put(c+h(f),f)}}}
    return null}
  // найближчі напрямлені ребра до точки; hd = курс у радіанах або null
  // ---- проїзди: парковки, під'їзди, двори. Самі по собі не беруть участі в маршрутах: відкриваються лише біля початку, зупинки і цілі
  let SV=null;const sv=[],RX=new Set(),touched=new Set();let NX=0;
  // sig: проїзди зібрані саме до цих доріг; після оновлення карти в кеші може лежати різне
  function attach([co,W0,sig,B1=[],B2=[],B3=[]]){if(SV)return;if(sig!=null&&sig!==SIG)return;for(let i=0;i<co.length;i++)nd.push(co[i]);NX=nd.length/2;{const h=new Float32Array(NX+6000);h.set(H);H=h;api0.H=H}
    const cnt=new Int32Array(NX+1);for(const w of W0)for(let i=1;i<w.length;i++)cnt[w[i]+1]++;for(let i=0;i<NX;i++)cnt[i+1]+=cnt[i];const li=new Int32Array(cnt[NX]),ps=cnt.slice();W0.forEach((w,k)=>{for(let i=1;i<w.length;i++)li[ps[w[i]]++]=k});
    const G=new Map(),C=100;W0.forEach((w,k)=>{for(let i=2;i<w.length;i++){const ax=X(w[i-1]),az=Z(w[i-1]),bx=X(w[i]),bz=Z(w[i]),n=Math.ceil(hyp(bx-ax,bz-az)/60);for(let j=0;j<=n;j++){const g=gk(Math.floor((ax+(bx-ax)*j/(n||1))/C),Math.floor((az+(bz-az)*j/(n||1))/C));let s=G.get(g);if(!s)G.set(g,s=[]);if(s[s.length-1]!==k)s.push(k)}}});
    SV={W:W0,cnt,li,G,open:new Set(),bar:new Map(B1)};
    for(const[x,z,k]of B2){const E=edgesNear(x/10,z/10,null,4);if(!E.length)continue;const m=E[0].d+.6,c=Math.max(...E.filter(e=>e.d<=m).map(e=>lk(e.e).w.c)),S=new Set();for(const e of E)if(e.d<=m&&lk(e.e).w.c===c&&!S.has(e.e>>1)){S.add(e.e>>1);mark(lk(e.e),e.e&1?lk(e.e).len-e.s:e.s,k)}}
    if(B3.length){const M=new Map(B3);for(let i=0;i<LB;i++){const l=links[i];if(M.has(l.wi))mark(l,l.len/2,M.get(l.wi))}}
    // виїзди просто з кільця теж рахуються, коли кажемо «другий з'їзд»
    W0.forEach(w=>{const a=w[1],b=w[w.length-1];for(const n of new Set([a,b]))if(n<NN&&ringAt.has(n)&&!((w[0]&1)&&n===b&&a!==b)){if(out[n].length)RX.add(n);else{const e=edgesNear(X(n),Z(n),null,9).find(e=>lk(e.e).w.rb);if(e){const l=lk(e.e);(l.rx=l.rx||[]).push(e.e&1?l.len-e.s:e.s)}}}})}
  const ovl=n=>{if(!ox.has(n)){ox.set(n,(out[n]||[]).slice());ix.set(n,(inn[n]||[]).slice())}touched.add(n);node.delete(n)};
  const add=l=>{ovl(l.a);ovl(l.b);ox.get(l.a).push(l.id*2);ix.get(l.b).push(l.id*2);if(!l.w.one){ox.get(l.b).push(l.id*2+1);ix.get(l.a).push(l.id*2+1)}},del=l=>{ovl(l.a);ovl(l.b);for(const n of[l.a,l.b])for(const m of[ox,ix])m.set(n,m.get(n).filter(e=>e>>1!==l.id))};
  const rawH=(l,s)=>l.w.lv>0?l.w.lv*6.2:Math.max(0,H[l.a]-GR*s,H[l.b]-GR*(l.len-s));
  // розрізати дорогу на відстані s: повертає вузол розрізу
  function cutL(l,s,P){const base=l.par!=null?links[l.par]:l;if(P==null){if(s<5)return l.a;if(s>l.len-5)return l.b;P=nd.length/2;const q=at(l,s);nd.push(q[0]*10,q[1]*10);if(P>=H.length)return s<l.len/2?l.a:l.b}
    H[P]=rawH(l,s);const c=l.cum;let k=1;while(k<c.length-1&&c[k]<s)k++;const q=at(l,s),pA=l.pts.slice(0,k).concat([[q[0],q[1]]]),cA=c.slice(0,k).concat(s),pB=[[q[0],q[1]]].concat(l.pts.slice(k)),cB=[0].concat(c.slice(k).map(v=>v-s)),m=shift(l,s);
    const A={...l,id:links.length,b:P,pts:pA,cum:cA,len:s,sb:m,shrL:0,shrR:0,tb:null,last:false,f:l.f.filter(f=>f[0]<s),bs:l.bs&&l.bs.filter(b=>b[0]<s),rx:l.rx&&l.rx.filter(v=>v<s-1),sub:null,par:base===l&&l.id>=LB?l.id:base.id},B={...l,id:links.length+1,a:P,pts:pB,cum:cB,len:l.len-s,sa:m,growL:0,growR:0,ta:null,first:false,f:l.f.filter(f=>f[0]>=s).map(f=>[f[0]-s,f[1],f[2]]),bs:l.bs&&l.bs.filter(b=>b[0]>=s).map(b=>[b[0]-s,b[1],b[2],b[3]]),rx:l.rx&&l.rx.filter(v=>v>s+1).map(v=>v-s),sub:null,par:base===l&&l.id>=LB?l.id:base.id};
    links.push(A,B);del(l);l.live=0;l.cut=[A,B,s];if(l.w.c===8||l.ov){for(const q of[A,B]){q.live=1;q.par=null;q.bx=box(q.pts);sv.push(q)}}else{const S=base.sub||(base.sub=[base]);S.splice(S.indexOf(l),1,A,B)}add(A);add(B);return P}
  const box=p=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const q of p){a=Math.min(a,q[0]);b=Math.min(b,q[1]);c=Math.max(c,q[0]);d=Math.max(d,q[1])}return[a,b,c,d]};
  // м'які кути проїзду
  const soft=p=>{if(p.length<3)return p;const o=[p[0]];for(let i=1;i<p.length-1;i++){const a=p[i-1],b=p[i],c=p[i+1],u=hyp(b[0]-a[0],b[1]-a[1]),v=hyp(c[0]-b[0],c[1]-b[1]),r=Math.min(4,u*.42,v*.42);if(r<.5){o.push(b);continue}const A=[b[0]+(a[0]-b[0])*r/u,b[1]+(a[1]-b[1])*r/u],B=[b[0]+(c[0]-b[0])*r/v,b[1]+(c[1]-b[1])*r/v];o.push(A,[(A[0]+B[0]+2*b[0])/4,(A[1]+B[1]+2*b[1])/4],B)}o.push(p[p.length-1]);return o};
  function openWay(k){if(SV.open.has(k))return;SV.open.add(k);const w=SV.W[k],one=w[0]&1,ww={c:8,link:0,one,nf:1,nb:one?0:1,ms:0,lv:0,rb:0,name:'',ref:'',tf:'',tb:'',pl:'',dest:'',dref:'',dl:'',drl:'',n:[],m:0,z:0,mh:0,mw:0,bf:'',bb:'',cf:'',cb:'',kind:w[0]>>1&3,un:w[0]>>4&1};
    let s=1;for(let i=2;i<w.length;i++)if(i===w.length-1||SV.cnt[w[i]+1]-SV.cnt[w[i]]>1||w[i]<NN){const N=w.slice(s,i+1);s=i;let p=N.map(n=>[X(n),Z(n)]);p=soft(p.filter((q,j)=>!j||hyp(q[0]-p[j-1][0],q[1]-p[j-1][1])>.05));if(p.length<2)continue;const c=[0];for(let j=1;j<p.length;j++)c.push(c[j-1]+hyp(p[j][0]-p[j-1][0],p[j][1]-p[j-1][1]));
      for(const n of[N[0],N[N.length-1]])if(n<NN&&!O(n).length&&!I(n).length){const e=edgesNear(X(n),Z(n),null,14).filter(e=>lk(e.e).w.c<8&&lk(e.e).w.n.includes(n))[0];if(e){const l=lk(e.e);cutL(l,clamp(e.e&1?l.len-e.s:e.s,.6,l.len-.6),n)}}
      const n=one?1:2,l={id:links.length,w:ww,wi:-1,f:[],a:N[0],b:N[N.length-1],pts:p,cum:c,len:c[c.length-1],W:LW[8],n,L:-n*LW[8]/2,sa:0,sb:0,growL:0,growR:0,shrL:0,shrR:0,last:true,first:true,live:1,ov:1,bx:box(p)};if(SV.bar.size)N.forEach((n,j)=>{const k=SV.bar.get(n);if(!k)return;let bd=1e9,bs=0;for(let i=1;i<p.length;i++){const d=hyp(p[i][0]-X(n),p[i][1]-Z(n));if(d<bd){bd=d;bs=c[i]}}if(!j)bs=0;mark(l,bs,k);if(!j||j===N.length-1)l.bs[l.bs.length-1][1]*=.5});links.push(l);sv.push(l);add(l)}}
  // найближчий проїзд до точки
  function svNear(x,z,max=80){if(!SV)return null;let b=null;const r=Math.ceil(max/100),cx=Math.floor(x/100),cz=Math.floor(z/100),seen=new Set();for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)for(const k of SV.G.get(gk(cx+i,cz+j))||[]){if(seen.has(k))continue;seen.add(k);const w=SV.W[k];for(let q=2;q<w.length;q++){const ax=X(w[q-1]),az=Z(w[q-1]),dx=X(w[q])-ax,dz=Z(w[q])-az,u=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1),d=hyp(ax+dx*u-x,az+dz*u-z);if(d<max&&(!b||d<b.d))b={d,k,x:ax+dx*u,z:az+dz*u,n:w[q]}}}return b}
  // відкрити проїзди навколо одного з них: доки не знайдеться виїзд на вулицю, і ще трохи навколо
  function openFrom(k,R=420){const D=new Map(),q=[];for(let i=1;i<SV.W[k].length;i++){D.set(SV.W[k][i],0);q.push([0,SV.W[k][i]])}const ways=new Set([k]);let port=0;while(q.length){let m=0;for(let i=1;i<q.length;i++)if(q[i][0]<q[m][0])m=i;const[d,n]=q.splice(m,1)[0];if(D.get(n)<d)continue;if(d>R&&port>1||d>1800||ways.size>420)break;if(n<NN){port++;continue}
      for(let i=SV.cnt[n];i<SV.cnt[n+1];i++){const w=SV.W[SV.li[i]];ways.add(SV.li[i]);let at0=1;while(w[at0]!==n)at0++;for(const dir of[1,-1]){let c=d;for(let j=at0+dir;j>0&&j<w.length;j+=dir){c+=hyp(X(w[j])-X(w[j-dir]),Z(w[j])-Z(w[j-dir]))+(SV.bar.has(w[j])&&SV.bar.get(w[j])<3?500:0);if(c<(D.get(w[j])??1e9)){D.set(w[j],c);q.push([c,w[j]])}if(w[j]<NN)break}}}}
    for(const w of ways)openWay(w);remark();return port}
  // вузол рівно навпроти точки: на проїзді (якщо він ближчий або так просили) чи на вулиці
  function aim(x,z,o={}){const m=edgesNear(x,z,null,o.far||300).filter(e=>{const l=lk(e.e);return l.w.c>1&&!l.w.link&&!l.w.lv&&l.w.c<8})[0],s=o.main?null:svNear(x,z,o.max||70);
    if(s&&(o.svc||!m||s.d+6<m.d)){openFrom(s.k);const e=edgesNear(s.x,s.z,null,4).filter(e=>lk(e.e).w.c===8)[0];if(e){const l=lk(e.e);return{g:cutL(l,e.e&1?l.len-e.s:e.s),d:s.d,svc:1}}}
    if(!m)return null;const l=lk(m.e);return{g:cutL(l,m.e&1?l.len-m.s:m.s),d:m.d}}
  // та сама точка на дорозі після того, як її розрізали
  const live=(e,s)=>{let l=lk(e),q=e&1?l.len-s:s;while(l.cut){const[A,B,c]=l.cut;if(q<=c)l=A;else{l=B;q-=c}}return[l.id*2+(e&1),e&1?l.len-q:q]};
  // людина стоїть на парковці чи у дворі: відкрити звідти виїзд
  function openAt(x,z){const s=svNear(x,z,45);if(!s)return;const m=edgesNear(x,z,null,140).filter(e=>lk(e.e).w.c<8)[0];if(!m||s.d+5<m.d)openFrom(s.k)}
  // прибрати все тимчасове: перед новим маршрутом
  function reset(){for(const n of touched)node.delete(n);touched.clear();ox.clear();ix.clear();for(const l of links)if(l.sub||l.cut)l.sub=l.cut=null;for(const l of sv)l.live=0;sv.length=0;links.length=LB;if(SV)SV.open.clear()}
  let grid=null;const GC=100,gk=(a,b)=>a*100003+b;
  function edgesNear(x,z,hd,max=45){if(!grid){grid=new Map();for(const l of links)if(l.id<LB)for(let i=1;i<l.pts.length;i++){const a=l.pts[i-1],b=l.pts[i],n=Math.ceil(hyp(b[0]-a[0],b[1]-a[1])/50);for(let k=0;k<=n;k++){const g=gk(Math.floor((a[0]+(b[0]-a[0])*k/n)/GC),Math.floor((a[1]+(b[1]-a[1])*k/n)/GC));let s=grid.get(g);if(!s)grid.set(g,s=new Set());s.add(l.id)}}}
    const S=new Set(),cx=Math.floor(x/GC),cz=Math.floor(z/GC);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)(grid.get(gk(cx+i,cz+j))||[]).forEach(q=>S.add(q));const r=[];
    for(const id of[...S]){const q=links[id];if(q.sub){S.delete(id);for(const m of q.sub)S.add(m.id)}}for(const l of sv)if(l.live&&x>l.bx[0]-max&&x<l.bx[2]+max&&z>l.bx[1]-max&&z<l.bx[3]+max)S.add(l.id);
    for(const id of S){const l=links[id];let b=1e9,bs=0,h=0;for(let i=1;i<l.pts.length;i++){const p=l.pts[i-1],q=l.pts[i],dx=q[0]-p[0],dz=q[1]-p[1],L=dx*dx+dz*dz||1,u=clamp(((x-p[0])*dx+(z-p[1])*dz)/L,0,1),d=hyp(p[0]+dx*u-x,p[1]+dz*u-z);if(d<b){b=d;bs=l.cum[i-1]+u*Math.sqrt(L);h=Math.atan2(dz,dx)}}
      if(b>max)continue;for(const e of l.w.one?[id*2]:[id*2,id*2+1]){const a=hd==null?0:Math.abs(norm((e&1?h+Math.PI:h)-hd));if(a>1.2)continue;r.push({e,d:b,s:e&1?l.len-bs:bs,score:b+a*18+(l.w.c>7?7:l.w.c>6?4:0)})}}
    return r.sort((a,b)=>a.score-b.score)}
  // проєкція точки на траєкторію плану в межах [a,b] метрів
  function project(p,x,z,a=0,b=p.len){let i=idx(p.cum,clamp(a,0,p.len)),best={dist:1e9,s:a,h:0,lat:0};for(;i<p.P.length-1&&p.cum[i]<=b;i++){const A=p.P[i],B=p.P[i+1],dx=B[0]-A[0],dz=B[1]-A[1],L=dx*dx+dz*dz||1,u=clamp(((x-A[0])*dx+(z-A[1])*dz)/L,0,1),ex=x-A[0]-dx*u,ez=z-A[1]-dz*u,d=hyp(ex,ez);if(d<best.dist)best={dist:d,s:p.cum[i]+u*Math.sqrt(L),h:Math.atan2(dz,dx),lat:(-ex*dz+ez*dx)/Math.sqrt(L)}}return best}
  // камери вздовж маршруту: [{k:1 точка|2 відрізок|3 червоне,a,b,lim}]
  function cams(p){const o=[];if(!ctl||!ctl[2])return o;for(const[k,x0,z0,x1,z1,L]of ctl[2]){const same=x0===x1&&z0===z1,B=project(p,x1/10,z1/10);if(B.dist>(k===3?28:32))continue;if(same){o.push({k,a:B.s,b:B.s,lim:L});continue}
      const A=project(p,x0/10,z0/10),h=Math.atan2(z1-z0,x1-x0);if(k===2){if(A.dist<40&&B.s>A.s+80)o.push({k,a:A.s,b:B.s,lim:L});else if(A.dist<40&&Math.abs(norm(A.h-h))<.8&&A.s<B.s)o.push({k,a:A.s,b:B.s,lim:L});else if(Math.abs(norm(B.h-h))<.9&&A.dist>40){let c=null;for(let t=0;t<=20;t++){const q=project(p,(x0+(x1-x0)*t/20)/10,(z0+(z1-z0)*t/20)/10);if(q.dist<90&&q.s<B.s-60&&(!c||q.s<c))c=q.s}if(c!=null)o.push({k,a:c,b:B.s,lim:L,part:1})}else if(A.dist<40&&Math.abs(norm(A.h-h))<.9&&B.dist>=32)o.push({k,a:A.s,b:Math.min(p.len,A.s+300),lim:L,part:1})}
      else if(Math.abs(norm(B.h-h))<.95&&!o.some(q=>q.k===k&&Math.abs(q.b-B.s)<60))o.push({k,a:B.s,b:B.s,lim:L})}
    // відрізок, який їдемо не весь: виїхали раніше
    for(const[k,x0,z0,x1,z1,L]of ctl[2])if(k===2&&!o.some(q=>q.k===2&&q.lim===L)){const A=project(p,x0/10,z0/10),B=project(p,x1/10,z1/10),h=Math.atan2(z1-z0,x1-x0);if(A.dist<32&&Math.abs(norm(A.h-h))<.8&&B.dist>32)o.push({k,a:A.s,b:Math.min(p.len,A.s+250),lim:L,part:1})}
    return o.sort((a,b)=>a.a-b.a)}
  function near(x,z,k=10){const r=[];for(let i=0;i<LB;i++){const l=links[i];if(l.w.link||l.w.c<2||l.w.lv)continue;const d=Math.min(hyp(X(l.a)-x,Z(l.a)-z),hyp(X(l.b)-x,Z(l.b)-z));if(d<900)r.push([d,hyp(X(l.a)-x,Z(l.a)-z)<hyp(X(l.b)-x,Z(l.b)-z)?l.a:l.b])}
    r.sort((a,b)=>a[0]-b[0]);return[...new Set(r.map(q=>q[1]))].slice(0,k)}
  function trip(A,B){for(const b of near(...B))for(const a of near(...A,4)){const r=route(O(a).map(e=>[e,cost(e)]),new Set([b]));if(r&&r.length>2)return r}return null}

  // ---- план: смуги + траєкторія + маневри
  function plan(R,opt={}){
    const st=[],e0=[],n=R.length;let s=0;const sPos=[];
    const start=opt.from||0;
    R.forEach((e,i)=>{e0.push(s);s+=lk(e).len-(i?0:start)});const total=s;
    const local=(i,d)=>d+(i?0:start);
    // чистий кут повороту з урахуванням коротких перемичок
    const ahead=(i,d)=>{let k=i+1;while(k<n-1&&d>lk(R[k]).len){d-=lk(R[k]).len;k++}return k<n?[k,Math.min(d,lk(R[k]).len)]:null};
    const sr=i=>lk(R[i]).w.c>7||i<n-1&&lk(R[i+1]).w.c>7,net=i=>{const q=ahead(i,sr(i)?11:38);if(!q)return 0;const p=atE(R[q[0]],q[1]);return norm(Math.atan2(p[3],p[2])-headIn(R[i]))};
    const isX=v=>{const s=new Set(I(v).concat(O(v)).map(e=>e>>1));return s.size>2&&!smooth(v)};
    // дозволені переходи смуг у вузлі i -> i+1 : map[j]=[k...]
    const maps=[],info=[],wide=[];
    for(let i=0;i<n-1;i++){const A=R[i],B=R[i+1],a=nl(A),b=nl(B),v=to(A),q=smooth(v),m=[];let kind='';
      if(q&&q.t!=='one'){const g=q.t==='split'?B:A,k=slot(q,g);for(let j=0;j<a;j++){const t=q.t==='split'?j-k:j+k;m.push(t>=0&&t<b?[t]:q.t==='merge'?[clamp(t,0,b-1)]:[])}if(q.t==='merge'&&a===1&&b>1&&lk(B).len<30){wide[i]=m[0][0];m[0]=[...Array(b).keys()]}kind=q.t}
      else if(q||!isX(v)||Math.abs(ang(A,B))<.6&&!O(v).some(f=>f!==B&&(f^A)!==1)){const k=align(A,B);for(let j=0;j<a;j++){const t=j+k;m.push(t>=0&&t<b?[t]:[])}kind='one';const rb=lk(B).w.rb;wide[i]=b>a&&!rb?a-1+k:-1;if(b>a&&!rb&&a+k<b&&m[a-1].length)for(let t=a+k;t<b;t++)m[a-1].push(t)}
      else{let al=net(i)*DEG;const here=ang(A,B)*DEG,T=turnStr(A).split('|');let okL=[];
        if(lk(B).w.rb&&!lk(A).w.rb){let k=i+1;while(k<n-1&&lk(R[k]).w.rb)k++;const h=k<n?norm(headOut(R[k],30)-headIn(A,30))*DEG:0;al=h<-40||Math.abs(h)>150?-90:h>45?90:0;if(!turnStr(A)&&!al)okL=[...Array(a).keys()]}
        if(turnStr(A)){const re=al>35?(al<65?/(^|;)(right|slight_right)/:/(^|;)(right|sharp_right)/):al<-35?/(^|;)(left|sharp_left|slight_left)/:/through|none|^$|merge/;T.forEach((t,j)=>re.test(t)&&okL.push(j))}
        if(!okL.length)okL=al>35?[a-1]:al<-35?[0]:[...Array(a).keys()];
        for(let j=0;j<a;j++){if(!okL.includes(j)){m.push([]);continue}
          if(Math.abs(here)>35)m.push([...Array(b).keys()]);else{const t=clamp(b-(okL.length-okL.indexOf(j)),0,b-1);if(okL.length===1&&b>1){wide[i]=t;m.push([...Array(b).keys()])}else m.push([t])}}kind='x'}
      if(!m.some(r=>r.length))m.forEach((r,j)=>r.push(clamp(j,0,b-1)));
      maps.push(m);info.push({kind,net:net(i),here:ang(A,B)})}
    // станції
    const step=10;R.forEach((e,i)=>{const L=lk(e).len-(i?0:start),k=Math.max(1,Math.round(L/step));for(let j=0;j<k;j++)st.push([i,(j+.5)*L/k,L/k])});
    const M=st.length,doom=[],ends=[];{let nx=null,ne=null;for(let t=M-1;t>=0;t--){const[i,,d]=st[t],a=nl(R[i]),r=[],q=[];for(let j=0;j<a;j++){
        if(t===M-1){r.push(1e9);q.push(1e9)}else if(st[t+1][0]===i){r.push(nx[j]+d);q.push(ne[j]+d)}
        else{const k=maps[i][j],soft=info[i].kind==='one'||info[i].kind==='merge';
          if(k.length){r.push(Math.max(...k.map(x=>nx[x]))+d);q.push(Math.max(...k.map(x=>ne[x]))+d)}
          else if(soft){r.push(nx[clamp(j,0,nx.length-1)]+d);q.push(d)}else{r.push(d);q.push(1e9)}}}
      doom[t]=r;ends[t]=q;nx=r;ne=q}}
    const prep=w=>w.c<2?(lim(w)>100?1300:900):lim(w)>=70?650:380;
    const X0=info.map((q,i)=>q.kind==='x'&&nl(R[i])>1?1:0);
    let C=null,bk=[];
    for(let t=0;t<M;t++){const[i,ds,d]=st[t],w=lk(R[i]).w,a=nl(R[i]),D=prep(w),T=(anyTurn(R[i])||'').split('|'),nC=[],nb=[],BL=R[i]&1?w.bb:w.bf,CH=R[i]&1?w.cb:w.cf;
      const left=lk(R[i]).len-(i?0:start)-ds;
      for(let j=0;j<a;j++){let best=1e12,bj=-1;
        if(!t){best=opt.lane==null?0:Math.abs(opt.lane-j)*50}
        else if(st[t-1][0]===i){for(let k=Math.max(0,j-1);k<=Math.min(a-1,j+1);k++){const nearX=i<n-1&&X0[i]&&left<32||i&&X0[i-1]&&ds<14;const c=C[k]+(k===j?0:9+(nearX?14:0)+(k<j&&ends[t][j]<700?60:0)+(CH&&(k<j?CH[k]==='2'||CH[k]==='3':CH[k]==='1'||CH[k]==='3')?22:0));if(c<best){best=c;bj=k}}}
        else maps[i-1].forEach((r,k)=>{const g=r.length?r:[clamp(k,0,a-1)];let x=1e9;g.forEach((q,z)=>{const f=Math.abs(q-j);x=Math.min(x,f*9+(f>1?60:0)+(g.length>1?(g.length-1-z)*.3:0))});const c=C[k]+x+(r.length?0:400);if(c<best){best=c;bj=k}});
        let p=w.rb?0:(a-1-j)*d/60;if(BL[j]==='1')p+=d/2.2;const Ee=w.c<2?150:70;if(ends[t][j]<Ee)p+=d/6;if(doom[t][j]<D)p+=d/9*(1+(D-doom[t][j])/D);
        nC.push(best+p);nb.push(bj)}
      C=nC;bk.push(nb)}
    let j=C.indexOf(Math.min(...C));const lane=new Array(M);for(let t=M-1;t>=0;t--){lane[t]=j;if(t)j=bk[t][j]<0?0:bk[t][j]}
    // перестроювання всередині ребра
    const ch=[];for(let t=1;t<M;t++){const i=st[t][0],w=lk(R[i]).w;let d=0;if(st[t-1][0]===i)d=lane[t]-lane[t-1];else if(!(info[i-1].kind==='x'&&Math.abs(info[i-1].here)>.42)){const r=maps[i-1][lane[t-1]],g=r.length?r:[clamp(lane[t-1],0,nl(R[i])-1)];if(wide[i-1]>=0&&g.length>1&&lane[t]!==wide[i-1]&&g.includes(lane[t]))ch.push({s:e0[i],d:lane[t]-wide[i-1],W:lk(R[i]).W,D:42,q:1});else d=g.map(q=>lane[t]-q).sort((a,b)=>Math.abs(a)-Math.abs(b))[0]}
      if(d)ch.push({s:st[t-1][0]===i?e0[i]+st[t][1]-st[t][2]/2:e0[i],d,W:lk(R[i]).W,D:w.c<2?110:lim(w)>=70?75:42})}
    // траєкторія кожні 2 м
    const cutN=R.map((e,i)=>i<n-1&&info[i].kind==='x'&&Math.abs(info[i].here)>.42?Math.min(9+5*clamp((Math.abs(info[i].here)-.9)/.8,0,1),lk(e).len*.58,lk(R[i+1]).len*.58):0);
    let P=[],t=0;const E=[];
    for(let i=0;i<n;i++){const L=lk(R[i]).len-(i?0:start),a=i?cutN[i-1]:0,b=cutN[i];const k=Math.max(1,Math.round((L-a-b)/2));
      for(let u=0;u<=k;u++){const d=a+(L-a-b)*u/k;if(u===k&&i<n-1&&!b)continue;while(t<M-1&&(st[t][0]<i||(st[t][0]===i&&st[t][1]+st[t][2]/2<d)))t++;
        const ln=lane[st[t][0]===i?t:Math.max(0,t-1)],g=e0[i]+d;let ex=0;for(const c of ch)if(Math.abs(g-c.s)<c.D)ex+=c.d*c.W*(sst((g-c.s)/c.D+.5)-(g>=c.s?1:0));
        const ld=local(i,d),p=lanePt(R[i],ln,ld),q=atE(R[i],ld);P.push([p[0]-q[3]*ex,p[1]+q[2]*ex,p[2],i,ln])}
      if(b){const A=P[P.length-1],B=lanePtN(i+1,b,t),h1=atE(R[i],local(i,L-b)),h2=atE(R[i+1],b);
        const cr=h1[2]*h2[3]-h1[3]*h2[2];let cx=(A[0]+B[0])/2,cz=(A[1]+B[1])/2;if(Math.abs(cr)>.15){const w=((B[0]-A[0])*h2[3]-(B[1]-A[1])*h2[2])/cr;if(w>0&&w<40){cx=A[0]+h1[2]*w;cz=A[1]+h1[3]*w}}
        for(let u=1;u<10;u++){const f=u/10,g=1-f;P.push([g*g*A[0]+2*f*g*cx+f*f*B[0],g*g*A[1]+2*f*g*cz+f*f*B[1],g*A[2]+f*B[2],f<.5?i:i+1,A[4]])}}}
    function lanePtN(i,d,t){let k=t;while(k<M-1&&st[k][0]<i)k++;return lanePt(R[i],lane[k],d)}
    for(let pass=0;pass<3;pass++){const Q=P.map(p=>p.slice());for(let i=2;i<P.length-2;i++)for(let k=0;k<3;k++)Q[i][k]=(P[i-2][k]+2*P[i-1][k]+3*P[i][k]+2*P[i+1][k]+P[i+2][k])/9;P=Q}
    const cum=[0];for(let i=1;i<P.length;i++)cum.push(cum[i-1]+hyp(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
    const eS=new Array(n).fill(null);P.forEach((p,i)=>{if(eS[p[3]]==null)eS[p[3]]=cum[i]});for(let i=n-1;i>=0;i--)if(eS[i]==null)eS[i]=eS[i+1]??cum[cum.length-1];
    const endS=i=>i<n-1?eS[i+1]:cum[cum.length-1];
    const toS=g=>{let i=0;while(i<n-1&&e0[i+1]<=g)i++;const L=lk(R[i]).len-(i?0:start);return eS[i]+(endS(i)-eS[i])*(g-e0[i])/L};
    const changes=ch.filter(c=>!c.q).map(c=>({s:toS(c.s)-c.D/2,mid:toS(c.s),d:c.d}));
    // маневри
    const man=[];let skip=-1;
    const nm=i=>{for(let k=i;k<Math.min(n,i+6);k++){const w=lk(R[k]).w;if(w.ref||w.name)return[w.ref,w.name]}return['','']};
    const dst=i=>{const w=lk(R[i]).w;let d=w.dest,r=w.dref;return[[...new Set(d.split(/[;|]/))].filter(Boolean).slice(0,3),r.split(/[;|]/).filter((x,k,a)=>x&&a.indexOf(x)===k).slice(0,3)]};
    for(let i=0;i<n-1;i++){if(i<=skip)continue;const q=info[i],A=lk(R[i]).w,B=lk(R[i+1]).w,S=endS(i);
      if(B.rb&&!A.rb){let k=i+1,c=0;while(k<n-1&&lk(R[k]).w.rb){const q=lk(R[k]);if(q.rx)c+=q.rx.length;if(O(to(R[k])).some(e=>!lk(e).w.rb)||RX.has(to(R[k])))c++;k++}man.push({s:S,i,t:'round',x:c,...(k<n&&lk(R[k]).w.c>7?{lot:1}:{}),o:endS(k-1),to:nm(k),dst:dst(k)});skip=k-1;continue}
      if(q.kind==='split'){const g=smooth(to(R[i])).G,k=g.indexOf(R[i+1]),others=g.filter(e=>e!==R[i+1]).map(lk);const main=!B.link&&others.every(o=>o.w.link)||(!B.link&&others.every(o=>o.w.c>B.c));
        const same=A.c>=3&&B.c>=3&&!B.dest&&Math.abs(q.here)<.45&&!(B.link&&!A.link);if(!main&&!same)man.push({s:S,i,t:B.link&&!A.link?(k?'exitR':'exitL'):(k?'keepR':'keepL'),to:nm(i+1),dst:dst(i+1)})}
      else if(q.kind==='merge'&&A.link&&!B.link&&B.c<2)man.push({s:S,i,t:'merge',to:nm(i+1),dst:[[],[]]});
      else if(q.kind==='x'){const a=q.net*DEG;if(Math.abs(a)>40){man.push({s:S,i,t:a>150||a<-150?'uturn':a>0?(a<62?'slightR':'right'):(a>-62?'slightL':'left'),to:nm(ahead(i,sr(i)?11:38)[0]),...(B.c>7&&A.c<8?{lot:1}:{}),dst:dst(i+1)});let k=i+1,d=0;while(k<n-1&&d+lk(R[k]).len<(sr(i)?8:40)){d+=lk(R[k]).len;k++}skip=k-1}}}
    man.push({s:cum[cum.length-1],i:n-1,t:'end',to:['',''],dst:[[],[]]});
    const vias=(R.vias||[]).map(v=>({...v,s:endS(v.k)}));if(vias.length){for(const via of vias)man.push({s:via.s,i:via.k,t:'via',to:['',via.name],dst:[[],[]]});man.sort((a,b)=>a.s-b.s||(a.t==='via'?-1:1))}
    const ev=[];R.forEach((e,i)=>{const l=lk(e),L=l.len-(i?0:start);for(const[p,t,f]of l.f){const d=(e&1?l.len-p:p)-(i?0:start);if(d<0)continue;if((t===3||t===4)&&f&&(e&1?-1:1)!==f)continue;const g=eS[i]+(endS(i)-eS[i])*d/L;if(!ev.some(q=>q.t===t&&Math.abs(q.s-g)<(t===1?60:t===9?25:6)))ev.push({s:g,t,f,i})}});ev.sort((a,b)=>a.s-b.s);
    // швидкість
    const V=P.map(p=>{const w=lk(R[p[3]]).w;return Math.min(lim(w),w.c===0?115:lim(w))/3.6});
    for(let i=4;i<P.length-4;i++){const a=P[i-4],b=P[i],c=P[i+4],t=Math.abs(norm(Math.atan2(c[1]-b[1],c[0]-b[0])-Math.atan2(b[1]-a[1],b[0]-a[0]))),r=8/Math.max(t,1e-3);V[i]=Math.min(V[i],Math.max(4.5,Math.sqrt(2.3*r)))}
    V[P.length-1]=0;if(!opt.v)V[0]=2;else V[0]=Math.max(opt.v,2);
    for(let i=P.length-2;i>=0;i--)V[i]=Math.min(V[i],Math.sqrt(V[i+1]**2+2*1.6*(cum[i+1]-cum[i])));
    for(let i=1;i<P.length;i++)V[i]=Math.min(V[i],Math.sqrt(V[i-1]**2+2*1.9*(cum[i]-cum[i-1])));
    const T=[0];for(let i=1;i<P.length;i++)T.push(T[i-1]+(cum[i]-cum[i-1])/Math.max(1.2,(V[i]+V[i-1])/2));
    return{R,vias,P,cum,V,T,man,ev,changes,eS,endS,maps,len:cum[cum.length-1],info,start,laneAt:s=>{const k=idx(cum,s);return[R[P[k][3]],P[k][4],P[k][3]]},ending:s=>{const k=idx(cum,s),i=P[k][3],g=e0[i]+(s-eS[i])/((endS(i)-eS[i])||1)*(lk(R[i]).len-(i?0:start));let t=0;while(t<M-1&&(st[t][0]<i||st[t][0]===i&&e0[i]+st[t][1]+st[t][2]/2<g))t++;return ends[t][Math.min(P[k][4],ends[t].length-1)]}}}
  const idx=(c,s)=>{let lo=0,hi=c.length-1;while(hi-lo>1){const m=lo+hi>>1;c[m]<=s?lo=m:hi=m}return lo};
  // маршрут через зупинки по порядку: via одна або список
  function routeVia(starts,via,goal,b0){const L=[].concat(via),a=route(starts,L[0].g,b0);return a&&legs(a,L,goal,b0)}
  function legs(a,L,goal,b0){const V=[];let r=a;for(let i=0;i<L.length;i++){V.push({...L[i],k:r.length-1});const g=i+1<L.length?L[i+1].g:goal,l=r[r.length-1],nd=to(l);if(g.has(nd))continue;const S=O(nd).filter(e=>e!==(l^1)&&allowed(l,e)).map(e=>[e,cost(e)]),b=(S.length?route(S,g,b0):null)||route(O(nd).map(e=>[e,cost(e)]),g,b0);if(!b)return null;r=r.concat(b)}r.vias=V;return r}
  const cut=(R,i)=>{const q=R.slice(i);if(R.vias)q.vias=R.vias.filter(v=>v.k>=i).map(v=>({...v,k:v.k-i}));return q};
  function pose(p,s){const i=idx(p.cum,clamp(s,0,p.len)),a=p.P[i],b=p.P[i+1],t=clamp((s-p.cum[i])/((p.cum[i+1]-p.cum[i])||1),0,1);return{x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,y:a[2]+(b[2]-a[2])*t,v:p.V[i]+(p.V[i+1]-p.V[i])*t,t:p.T[i]+(p.T[i+1]-p.T[i])*t,i}}
  const locate=(p,s)=>{const i=p.P[idx(p.cum,s)][3],a=p.eS[i],b=p.endS(i),l=lk(p.R[i]).len,o=i?0:p.start;return[i,o+(l-o)*clamp((s-a)/((b-a)||1),0,.98)]};
  // проїхати повз маневр: пряме ребро замість маршрутного + новий маршрут
  function miss(p,k,goal){const m=p.man[k];if(!m||m.t==='end'||m.t==='merge'||m.t==='via')return null;const via=(p.vias||[]).filter(v=>v.k>m.i);const A=p.R[m.i],B=p.R[m.i+1];
    const alt=O(to(A)).filter(e=>e!==B&&allowed(A,e)&&!(lk(e).w.rb)).sort((a,b)=>(lk(a).w.link-lk(b).w.link)||Math.abs(ang(A,a))-Math.abs(ang(A,b)));
    for(const f of alt){if(Math.abs(ang(A,f))*DEG>60)continue;const r=route([[f,cost(f)]],via.length?via[0].g:goal);if(r){const q=p.R.slice(0,m.i+1).concat(r);if(!via.length)return q;const j=legs(q,via,goal);if(j)return j}}return null}
  const api0={attach,costFrom,setMarks,remark,barsOn,aim,reset,live,openAt,svNear,openFrom,O,I,base:LB,get srv(){return SV},setPref(f){pref=f},rings,ringAt,cams,links,ways,laneOff,lk,to,from,nl,out,inn,anyTurn,turnStr,at,atE,edges,hAt,smooth,signals,X,Z,feat,clash,route,routeVia,cut,trip,plan,pose,miss,locate,edgesNear,project,cost,lim,near,ang,idx,H};return api0
}
const xy=(la,lo)=>[(lo-19.015)*111320*Math.cos(50.265*Math.PI/180),-(la-50.265)*111195];
const api={World,xy,clamp,sst,norm};if(typeof module!=='undefined')module.exports=api;else root.Core=api;
})(this);
