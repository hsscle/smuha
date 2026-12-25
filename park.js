// Де стати: стоянки й місця вздовж вулиць. Зелене — найімовірніше безплатно, оранжеве — спершу глянути на знак, фіолетове — платно.
(function(root){
function Park(W,D){
  const hyp=Math.hypot,[ZN,LT,WT]=D,CS=250,cells=new Map(),cell=(i,j)=>{const k=i*100003+j;return cells.get(k)||cells.set(k,{L:[],S:null,w:[]}).get(k)},fl=v=>Math.floor(v/CS);
  const zones=ZN.map(z=>{const o={n:z[0],a:z[1],b:z[2],d:z[3],r:z[4]};if(Array.isArray(z[5])){o.v=z[5];o.box=z.slice(6).map(v=>v/10)}else{o.P=[];for(let i=5;i<z.length;i+=2)o.P.push([z[i]/10,z[i+1]/10])}return o});
  const inside=(P,x,z)=>{let r=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>z)!==(P[j][1]>z)&&x<(P[j][0]-P[i][0])*(z-P[i][1])/(P[j][1]-P[i][1])+P[i][0])r=!r;return r};
  const seg=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return hyp(a[0]+dx*t-x,a[1]+dz*t-z)},ring=(P,x,z,o)=>{let m=1e9;for(let i=o?1:0;i<P.length;i++)m=Math.min(m,seg(x,z,P[(i||P.length)-1],P[i]));return m};
  const zone=(x,z,nm)=>{for(let i=0;i<zones.length;i++){const q=zones[i];if(q.P?inside(q.P,x,z)||ring(q.P,x,z)<20:x>q.box[0]&&x<q.box[2]&&z>q.box[1]&&z<q.box[3]&&q.v.some(v=>nm.includes(v)))return i+1}return 0};
  LT.forEach((r,id)=>{const P=[[r[8]/10,r[9]/10]];for(let i=10;i<r.length;i+=2){const p=P[P.length-1];P.push([p[0]+r[i]/10,p[1]+r[i+1]/10])}let x=0,z=0,A=0;for(let i=0,j=P.length-1;i<P.length;j=i++){x+=P[i][0];z+=P[i][1];A+=P[j][0]*P[i][1]-P[i][0]*P[j][1]}
    const o={id,k:r[0],why:r[1],kd:r[2],z:r[3],cap:r[4],max:r[5],name:r[6],ch:r[7],P,x:x/P.length,z0:z/P.length,A:Math.abs(A/2)};o.Z=o.z0;cell(fl(o.x),fl(o.Z)).L.push(o)});
  // дороги з позначками про паркування і всі тихі вулиці
  const tag=new Map(WT.map(q=>[q[0],q]));for(let i=0;i<W.base;i++){const l=W.links[i],w=l.w,t=tag.get(l.wi);if(w.link||w.lv||w.rb||l.len<30)continue;if(!t&&!((w.c===5||w.c===6)&&W.lim(w)<=50))continue;const seen=new Set();for(let s=0;s<=l.len;s+=40){const p=W.at(l,s),k=fl(p[0])+','+fl(p[1]);if(!seen.has(k)){seen.add(k);cell(fl(p[0]),fl(p[1])).w.push(l)}}}
  const deg=n=>new Set(W.inn[n].concat(W.out[n]).map(e=>e>>1)).size,done=new Map();
  function near(x,z,r){const o=[];for(let i=fl(x-r);i<=fl(x+r);i++)for(let j=fl(z-r);j<=fl(z+r);j++){const c=cells.get(i*100003+j);if(c)o.push(c)}return o}
  // смуги вздовж дороги: 10 м від перехрестя і переходу лишаються вільними, як велить закон
  function strips(l){if(done.has(l.id))return done.get(l.id);const o=[],w=l.w,t=tag.get(l.wi),J=n=>deg(n)>2?13+(w.c<5?3:0):deg(n)<2?4:0,ff=l.f.filter(f=>f[1]===1||f[1]===2||f[1]===3||f[1]===9).map(f=>f[0]);
    for(const sd of[0,1]){const c=t?t[1+sd]:'';if(c==='n'||c==='s'||!c&&(w.c<5||w.c===7||w.one&&w.nf===1&&!sd))continue;let run=null;const end=()=>{if(run&&run.b-run.a>9)o.push(run);run=null};
      for(let s=J(l.a);s<=l.len-J(l.b);s+=4){const p=W.at(l,s),e=W.edges(l,s)[sd],sg=sd?1:-1,q=k=>[p[0]-p[3]*k,p[1]+p[2]*k],m=[...q(e-sg*1.05),W.hAt(l,s)],u=q(e+sg*1.2);let ok=!ff.some(f=>Math.abs(f-s)<11);
        if(ok)for(const cc of near(u[0],u[1],30)){if(cc.L.some(L=>Math.abs(L.x-u[0])<60&&Math.abs(L.Z-u[1])<60&&(inside(L.P,u[0],u[1])||ring(L.P,u[0],u[1])<2.2))){ok=false;break}}
        if(!ok){end();continue}if(!run)run={strip:1,l,sd,a:s,b:s,P:[]};run.b=s;run.P.push(m)}end()}
    for(const r of o){const m=r.P[r.P.length>>1];r.x=m[0];r.Z=m[1];r.name=w.name||'';r.z=zone(r.x,r.Z,r.name);const c=t?t[1+r.sd]:'';r.id='s'+l.id+(r.sd?'r':'l')+Math.round(r.a);r.k=c==='r'?3:c==='t'?r.z?5:4:c==='y'?r.z?5:0:1;r.why=c==='y'?4:c?1:2;r.cap=c?Math.floor((r.b-r.a)/6):0;r.max=0}
    done.set(l.id,o);return o}
  function items(x,z,r,st=true){const o=[],s=new Set();for(const c of near(x,z,r)){for(const L of c.L)if(hyp(L.x-x,L.Z-z)<r)o.push(L);if(st)for(const l of c.w)if(!s.has(l.id)){s.add(l.id);for(const q of strips(l))if(hyp(q.x-x,q.Z-z)<r+40)o.push(q)}}return o}
  // свята: у зонах тоді не платять
  const easter=y=>{const a=y%19,b=Math.floor(y/100),c=y%100,d=(19*a+b-(b>>2)-Math.floor((b-Math.floor((b+8)/25)+1)/3)+15)%30,e=(32+2*(b%4)+2*(c>>2)-d-c%4)%7,m=Math.floor((a+11*d+22*e)/451),q=d+e-7*m+114;return new Date(y,Math.floor(q/31)-1,q%31+1)};
  const hol=d=>{const k=(d.getMonth()+1)*100+d.getDate();if([101,106,501,503,815,1101,1111,1224,1225,1226].includes(k))return true;const n=Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-easter(d.getFullYear()))/864e5);return n===0||n===1||n===49||n===60};
  const pays=(z,d)=>{const w=d.getDay()||7;return w<=z.d&&!hol(d)&&d.getHours()>=z.a&&d.getHours()<z.b};
  const DN=['','у понеділок','у вівторок','у середу','у четвер','у п’ятницю','у суботу','у неділю'],when=(z,d)=>{for(let i=0;i<9;i++){const q=new Date(d.getFullYear(),d.getMonth(),d.getDate()+i,z.a);if(q>d&&pays(z,q))return(i?i===1?'завтра':DN[q.getDay()||7]:'сьогодні')+' о '+z.a+':00'}return''},hrs=z=>`${z.d===6?'з понеділка по суботу':'у робочі дні'} ${z.a}:00–${z.b}:00, ${z.r}`;
  const COL=['#2fbf55','#ff9500','#8b6cf6'],NAME=['Безплатно','Перевірте знак','Платно'];
  // що сказати про місце: c колір, t заголовок, y чому так
  function say(q,d=new Date()){const z=q.z?zones[q.z-1]:null;let c,t,y;
    if(q.k===5&&z){const p=pays(z,d),w=when(z,d);c=p?2:0;t=p?'Зараз платно':'Зараз безплатно';y=`${z.n}: платно ${hrs(z)}.`+(!p&&w?` Наступного разу платно ${w}.`:'')}
    else if(q.k===4||q.k===5){c=2;t='Платний паркінг';y=q.ch?`На карті вказано ціну: ${q.ch.replace(/PLN/g,'zł').replace(/\s*\/\s*hour/g,' за годину').replace(/\s*\/\s*day/g,' за день').replace(/\s*\/\s*month/g,' за місяць').replace(/;/g,', ')}.`:'Ціни на карті немає, вона на таблиці при в’їзді.'}
    else if(q.k===0){c=0;t='Ймовірно безплатно';y=['На карті це безплатна стоянка, відкрита для всіх.','На карті це безплатна стоянка. Обмежень на ній не вказано.','На карті стоянка відкрита для всіх. Про оплату нічого не сказано.','Місця вздовж вулиці. Заборон чи оплати на карті немає.','На карті позначено, що на цьому боці вулиці можна ставати.'][q.why]||''}
    else if(q.k===2){c=1;t='Для клієнтів';y=q.why?'Схоже на стоянку магазину. Часто там обмежений час або потрібен талон.':'На карті ця стоянка для клієнтів. Час і правила на таблиці при в’їзді.'}
    else if(q.k===3){c=1;t=q.strip?'Для мешканців':'За дозволом';y='На карті місця для мешканців або за дозволом. Без нього стояти не варто.'}
    else if(q.strip){c=1;t='Можна, якщо немає знака';y='За правилами на такій вулиці стають біля краю. Чи є тут знак заборони, карта не знає.'+(z?` ${z.n}: платно ${hrs(z)}.`:'')}
    else{c=1;t=q.why?'Двір, перевірте знак':'Перевірте знак';y=q.why?'Стоянка біля житлових будинків. Часто вона лише для мешканців, гляньте на табличку при в’їзді.':q.kd===2||q.kd===3?'Критий паркінг. Умови на карті не вказані.':'Чия це стоянка, карта не знає. Гляньте на табличку при в’їзді.'}
    const f=[];if(q.kd===4)f.push('Паркуй і їдь (P+R)');if(q.kd===2)f.push('Під землею');if(q.kd===3)f.push('Багатоповерховий');const e=q.cap&&!q.strip?q.cap:q.cap||(q.strip?0:Math.round(q.A/(q.kd===1?12.5:27))),m=e>20?Math.round(e/5)*5:e;if(q.cap&&!q.strip)f.push(q.cap+' '+pl(q.cap));else if(m>2)f.push('Приблизно '+m+' '+pl(m));if(q.max&&q.max<=30&&c<2){c=1;t='Лише до '+q.max+' хв';y='Коротка зупинка: '+q.max+' хв, далі штраф.'}else if(q.max)f.push('Не довше '+(q.max>=60&&q.max%60===0?q.max/60+' год':q.max+' хв'));return{c,col:COL[c],t,y,f:f.join(', ')}}
  const pl=n=>n%10===1&&n%100!==11?'місце':n%10>1&&n%10<5&&(n%100<12||n%100>14)?'місця':'місць';
  const dist=(q,x,z)=>q.strip?ring(q.P,x,z,1):inside(q.P,x,z)?0:ring(q.P,x,z);
  function hit(x,z,tol){let b=null,m=tol;for(const q of items(x,z,tol+160)){const d=dist(q,x,z)+(q.strip?.6:0);if(d<m){m=d;b=q}}return b}
  // найкращі місця навколо точки: ближче, безплатно, більше місць
  function best(x,z,R=800,n=8,d){return items(x,z,R).filter(q=>!q.strip||q.why===4).map(q=>{const s=say(q,d),m=hyp(q.x-x,q.Z-z);return{q,s,m,v:m+[0,330,220][s.c]-Math.min(50,q.cap||q.A/28)*2.2}}).sort((a,b)=>a.v-b.v).filter((a,i,A)=>!A.slice(0,i).some(b=>b.s.t===a.s.t&&hyp(b.q.x-a.q.x,b.q.Z-a.q.Z)<45)).slice(0,n)}
  // стоянка, на яку веде це місце: своя або найближча, що не двір і не вздовж вулиці
  function lotFor(d,B){const big=d.cat===3||d.cat===2,R=d.cat===3?220:big?130:85,ed=q=>{let m=dist(q,d.x,d.z);if(B)for(let i=0;i<B.length;i+=1){const p=B[i];m=Math.min(m,dist(q,p[0],p[1]))}return m};let b=null;
    for(const q of items(d.x,d.z,R+(B?160:90),false)){if(q.kd===1||q.k===3||q.A<150||q.max&&q.max<20)continue;const m=ed(q);if(m>(B?70:R))continue;const v=m+(q.k===2?-22:0)+(q.k===1&&q.why===1?45:0)+(q.k===4?18:0)-Math.min(60,q.A/220);if(!b||v<b.v)b={v,q,m}}return b&&b.q}
  // точка на стоянці: проїзд усередині неї, ближче до входу
  function spot(q,d){const T=[];let nx=0,nz=0,nd=1e9;for(let i=0,j=q.P.length-1;i<q.P.length;j=i++){const a=q.P[j],b=q.P[i],n=Math.max(1,Math.ceil(hyp(b[0]-a[0],b[1]-a[1])/12));for(let k=0;k<n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n,m=hyp(x-d.x,z-d.z);if(m<nd){nd=m;nx=x;nz=z}}}
    const u=hyp(q.x-nx,q.Z-nz)||1;for(const t of[.25,.5,.8,1.2])T.push([nx+(q.x-nx)*t,nz+(q.Z-nz)*t]);for(const[x,z]of T){const s=W.svNear(x,z,26);if(s&&(inside(q.P,s.x,s.z)||ring(q.P,s.x,s.z)<7))return s}return W.svNear(q.x,q.Z,60)}
  const lotAt=(x,z)=>items(x,z,75,false).some(q=>inside(q.P,x,z));
  return{lotAt,lotFor,spot,items,hit,say,best,zones,COL,NAME,hol,pays}}
if(typeof module!=='undefined')module.exports=Park;else root.Park=Park;
})(this);
