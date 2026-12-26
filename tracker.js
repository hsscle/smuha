// Де машина насправді: GPS -> місце на маршруті, роздвоєння, пропущені повороти
(function(root){
const C=root.Core||require('./core.js'),{clamp,norm}=C,hyp=Math.hypot;
function Tracker(W,on={}){
  const say=on.say||(()=>{}),changed=on.route||(()=>{});
  const T={map:null,car:null,s:0,sm:0,v:0,off:[0,0],pend:null,snap:true,weak:false,lost:false,done:false,last:null,via:[],pin:null};
  const EV=2.1;let goal=null,bias=null,err=0,errM=0,bad=0,alt=null,tFix=0,tRe=-99,clock=0;
  const disp=()=>{const p=W.pose(T.car,T.s);return[p.x+T.off[0],p.z+T.off[1]]};
  function blend(old){const p=W.pose(T.car,T.s),d=[old[0]-p.x,old[1]-p.z];if(hyp(...d)<70)T.off=d;else{T.off=[0,0];T.snap=true}}
  // де ми насправді: кілька припущень одразу. До кожного мусить існувати шлях по дорогах від попереднього місця,
  // тому GPS, що стрибнув на сусідню вулицю, нас туди не переносить
  let nJ=0,lG=0,H=[],hN=0,hT=0,hF=0;const reach=(e,s,m)=>{const D=new Map([[e,-s]]),q=[[W.lk(e).len-s,e]];while(q.length){let k=0;for(let i=1;i<q.length;i++)if(q[i][0]<q[k][0])k=i;const[d,a]=q.splice(k,1)[0];if(d>m)continue;for(const b of W.O(W.to(a))){if((a^b)===1)continue;if(!D.has(b)||D.get(b)>d+.01){D.set(b,d);q.push([d+W.lk(b).len,b])}}}return D};
  function match(f,v){const dt=clamp(clock-hT,.2,8);hT=clock;const L=W.edgesNear(f.x,f.z,null,clamp(f.acc*2.4,45,100)),near=L.length?L[0].d:1e9;hF=near>28+f.acc*.4?hF+1:0;if(hF===5)W.openAt(f.x,f.z);if(!L.length)return;const C=L.slice(0,18),sg=Math.max(5.5,f.acc*.65),m=v*dt,mv=v>2.5&&f.hd!=null,w=v<1?.08:.4,DD=H.map(h=>reach(h.e,h.s,m*1.7+45));
    const N=C.map(q=>{let t=H.length?12:0;H.forEach((h,i)=>{let d,x=0;if(h.e===q.e)d=q.s-h.s;else if((h.e^1)===q.e){if(v>7)return;d=Math.abs(W.lk(h.e).len-q.s-h.s);x=4}else{const z=DD[i].get(q.e);if(z==null)return;d=z+q.s}t=Math.min(t,h.c+x+Math.min(6,Math.abs(d-m)/(7+m*.35))*(v<1?.3:1))});
      const a=W.atE(q.e,q.s);let c=Math.min(6,(q.d/sg)**2/2);if(mv)c+=Math.min(6,(norm(Math.atan2(a[3],a[2])-f.hd)/.42)**2/2);if(W.lk(q.e).w.c>7)c+=.5;return{e:q.e,s:q.s,c:t+c*w}}).sort((a,b)=>a.c-b.c);
    const b0=N[0].c;H=N.filter(n=>n.c-b0<16).slice(0,12);for(const h of H)h.c-=b0}
  function find(f,b,E0){if(!E0)W.openAt(f.x,f.z);const E=E0||W.edgesNear(f.x,f.z,f.v>2?f.hd:null,60).slice(0,5);if(!E.length)return null;
    const best=E[0].score,S=E.filter(e=>e.score<best+9);const st=S.map(e=>[e.e,W.costFrom(e.e,e.s)+(e.score-best)*1.2]);b=b||T.pin;const r=(T.via.length?W.routeVia(st,T.via,goal,b):null)||W.route(st,goal,b);if(!r)return null;
    const h=E.find(e=>e.e===r[0]);return{r,from:Math.min(h.s,W.lk(r[0]).len*.97)}}
  function use(q,f){const old=T.car?disp():null;T.map=T.car=W.plan(q.r,{from:q.from,v:f.v||0});T.s=T.sm=0;err=errM=0;T.pend=alt=null;bad=0;T.lost=false;T.done=false;if(old)blend(old);else{T.off=[0,0];T.snap=true}changed(T.map)}
  T.start=(g,f,b=null)=>{H=[];hN=hF=0;goal=g;T.last=f;T.v=f.v||0;T.car=null;const q=find(f,b);if(!q)return false;use(q,f);tFix=clock;return true};
  // новий маршрут (об’їзд затору): b = множник ціни ребра
  T.along=b=>{if(!T.last||T.pend)return null;const q=find(T.last,b);return q?{q,plan:W.plan(q.r,{from:q.from,v:T.v})}:null};
  T.take=n=>use(n.q,T.last);
  // попереду не проїхати: дозволяємо й розвернутися, якщо дорога двобічна
  T.back=()=>{const f=T.last;if(!f)return false;const q0=W.pose(T.map,T.sm),E=W.edgesNear(f.x,f.z,null,60),m=E.length?E.reduce((a,b)=>Math.min(a,b.d),1e9):0,L=E.filter(e=>e.d<m+6).slice(0,6).map(e=>{const a=W.atE(e.e,e.s);return{...e,score:e.d+(Math.abs(norm(Math.atan2(a[3],a[2])-q0.h))>1.6?6:0)}}).sort((a,b)=>a.score-b.score),q=L.length?find(f,null,L):null;if(!q)return false;use(q,f);return true};
  T.goal=()=>goal;
  // зупинки по дорозі: новий список, а за потреби й нова кінцева точка
  T.stop=(v,g)=>{const o=T.via,og=goal;T.via=v||[];if(g)goal=g;const q=T.last&&find(T.last,null);if(!q||T.via.length&&!(q.r.vias||[]).length){T.via=o;goal=og;return false}use(q,T.last);return true};
  // тунель чи дорога під будинком: супутників не видно, тому неточним точкам не віримо і ведемо далі з тією ж швидкістю
  T.dark=()=>{if(!T.car)return false;const w=W.lk(T.car.laneAt(T.s)[0]).w;return w.lv<0||!!w.un};
  T.fix=f=>{if(T.map&&!T.done&&f.acc>20&&T.dark()){if(clock-tFix<100&&f.v>.7)T.v+=(f.v-T.v)*.4;return}
    // стрибок GPS: ще секунду тому були тут, а точка вже за сотню метрів. Кілька таких точок пропускаємо
    if(T.map&&!T.done&&T.last&&clock-tFix<4){const o=disp(),d=hyp(f.x-o[0],f.z-o[1]);if(d>Math.max(55,f.acc*1.7)+(f.v||0)*1.2&&nJ<7&&lG<40){nJ++;tFix=clock;if(f.v!=null)T.v+=(f.v-T.v)*.4;return}nJ=0;lG=d}T.last=f;tFix=clock;T.weak=f.acc>45;if(!T.map||T.done)return;
    const v=f.v==null?T.v:f.v;T.v+=(v-T.v)*.6;if(v<.5)T.v=0;const age=clamp(f.age||0,0,2),w=Math.max(90,v*7+60);
    const pm=W.project(T.map,f.x,f.z,T.sm-60,T.sm+w),mv=v>2.5&&f.hd!=null,dh=h=>mv?Math.abs(norm(h-f.hd)):0;
    let pc=pm;
    if(T.pend){pc=W.project(T.car,f.x,f.z,T.s-60,T.s+w);decide(f,pm,pc,dh)}
    if(!T.pend)pc=W.project(T.map,f.x,f.z,T.sm-60,T.sm+w);
    const set=(cur,p)=>{const e=p.s+v*age-cur;return v<.7&&Math.abs(e)<15?0:e};
    if(pc.dist<60){err=set(T.s,pc);errM=T.pend&&pm.dist<60?set(T.sm,pm):err;if(Math.abs(err)>90){const o=disp();T.s=clamp(T.s+err,0,T.car.len);if(!T.pend)T.sm=T.s;err=errM=0;blend(o)}}
    const lim=Math.max(24,f.acc*1.2+14),far=Math.min(pm.dist,pc.dist)>lim||(mv&&v>4&&Math.min(dh(pm.h),dh(pc.h))>1&&Math.min(pm.dist,pc.dist)>9);
    match(f,v);let on=99;if(H.length){const[ci]=W.locate(T.map,T.sm),S=new Set(T.map.R.slice(Math.max(0,ci-3),ci+9));for(const h of H)if(S.has(h.e)&&h.c<on)on=h.c}
    if(T.pend)hN=0;else hN=on>4.5?hN+1:Math.max(0,hN-1);bad=far&&pm.dist>Math.max(55,f.acc*2.2)?bad+1:0;
    if((hN>=2||bad>=5&&hF<3)&&clock-tRe>4){tRe=clock;const E=H.filter(h=>h.c<2.5).slice(0,5).map(h=>({e:h.e,s:h.s,d:0,score:h.c*6})),q=find(f,null,E.length&&hN>=2?E:null);if(q){use(q,f);hN=0;say('Маршрут перебудовано')}else T.lost=true}};
  // роздвоєння: з’їзд показуємо тільки коли GPS підтвердив, що ти на ньому
  function decide(f,pm,pc,dh){const P=T.pend,a=W.pose(T.map,pm.s),b=W.pose(T.car,pc.s),sep=hyp(a.x-b.x,a.z-b.z),ha=Math.abs(norm(pm.h-pc.h));let e=0;
    if(sep>5)e+=clamp((pc.dist-pm.dist)/Math.max(sep,f.acc*.8),-1,1)*Math.min(1,sep/12);
    if(ha>.06&&f.v>2.5&&f.hd!=null)e+=clamp((dh(pc.h)-dh(pm.h))/Math.max(ha,.12),-1,1)*.8;
    P.ev+=e;P.n++;const past=T.sm-P.at;
    if(P.ev>EV||(past>220&&pm.dist<pc.dist)){const o=disp();T.car=T.map;T.s=T.sm=pm.s;T.pend=null;alt=null;err=errM=0;blend(o)}
    else if(P.ev<-EV||past>220){const o=disp(),t=P.t;T.map=T.car;T.s=T.sm=pc.s;T.pend=null;alt=null;err=errM=0;blend(o);changed(T.map);say(/exit|keep/.test(t)?"З’їзд позаду, веду далі":'Поворот позаду, веду далі')}}
  T.tick=dt=>{clock+=dt;if(!T.map||T.done)return;const quiet=clock-tFix;const dk=quiet>5&&T.dark();if(quiet>5)T.weak=!dk;const v=quiet>(dk?110:25)?0:T.v;
    const go=(k,e)=>{const c=clamp(e/1.3,-v,25)*dt;return[Math.max(0,v*dt+c),e-c]};
    let d;[d,err]=go('s',err);T.s=clamp(T.s+d,0,T.car.len);if(T.pend){[d,errM]=go('m',errM);T.sm=clamp(T.sm+d,0,T.map.len)}else{T.sm=T.s;errM=err}
    const k=Math.exp(-dt*1.1);T.off[0]*=k;T.off[1]*=k;
    if(!T.pend){if(T.via.length&&T.map.vias.length&&T.sm>T.map.vias[0].s-9){const v=T.map.vias.shift();T.via=T.via.slice(1);on.via&&on.via(v)}const i=T.map.man.findIndex(m=>m.s>T.sm-2&&m.t!=='merge'&&m.t!=='via'),m=T.map.man[i];
      if(m&&m.t!=='end'&&m.t!=='round'&&m.s-T.sm<140){if(!alt||alt.m!==m){const r=W.miss(T.map,i,goal);alt={m,r}}
        const split=/exit|keep/.test(m.t);if(alt.r&&m.s-T.sm<(split?8:13)&&(split||v>9.5)){const o=disp(),[ei,ds]=W.locate(T.map,T.sm),ln=T.map.laneAt(T.sm)[1];
          T.car=W.plan(W.cut(alt.r,ei),{from:ds,lane:ln,v:T.v});T.s=W.project(T.car,...o,0,60).s;T.pend={at:m.s,ev:0,n:0,t:m.t};blend(o)}}
      if(T.map.len-T.sm<28&&T.v<9){T.done=true;say('Ви на місці')}}};
  return T}
if(typeof module!=='undefined')module.exports=Tracker;else root.Tracker=Tracker;
})(this);
