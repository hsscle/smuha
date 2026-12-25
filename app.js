(async()=>{
const $=i=>document.getElementById(i),LIVE=!!window.SMUHA_LIVE,store={get(k,d){try{return JSON.parse(localStorage.getItem('smuha.'+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem('smuha.'+k,JSON.stringify(v))}catch(e){}}};
const files=['roads','meta','green','buildings','rails','lamps','places'];let done=0;
const load=async f=>{const r=await fetch(f+'.json');if(!r.ok)throw Error(f);const j=await r.json();$('bar').firstChild.style.width=(++done/files.length*88)+'%';return j};
let D;try{D=await Promise.all(files.map(load))}catch(e){$('lt').textContent='Карта не завантажилась. Перевір інтернет і онови сторінку.';return}
$('lt').textContent='Розкладаю смуги';await new Promise(r=>setTimeout(r,30));
const [roads,meta,green,blds,rails,lamps,places]=D,W=Core.World(roads,meta);let V;
try{V=View($('v'),W,{green,blds,rails,lamps:lamps[0]})}catch(e){console.error(e);$('lt').textContent='Цей браузер не показує 3D (WebGL вимкнено).';return}
const keys=store.get('keys',{}),TR=Traffic(W,keys),RU=Rules(W);
// ---- іконки
const svg=(p,vb='0 0 64 64')=>`<svg viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="8" stroke-linejoin="round" aria-hidden="true">${p}</svg>`,hd=(x,y,a)=>`<path d="M0-13 13 8H-13Z" transform="translate(${x} ${y}) rotate(${a})" fill="currentColor" stroke="none"/>`,flip=s=>`<g transform="matrix(-1 0 0 1 64 0)">${s}</g>`;
const R={right:`<path d="M20 58V34q0-10 10-10h14"/>${hd(50,24,90)}`,slightR:`<path d="M22 58V38L42 20"/>${hd(46,16,48)}`,exitR:`<path d="M20 58V8" opacity=".4"/><path d="M20 58V42L42 22"/>${hd(46,18,48)}`,through:`<path d="M32 58V20"/>${hd(32,14,0)}`,uturn:`<path d="M44 58V28a12 12 0 0 0-24 0v14"/>${hd(20,46,180)}`,round:`<circle cx="32" cy="28" r="13"/><path d="M32 60V42"/>${hd(52,14,48)}`,end:`<path d="M20 60V8"/><path d="M20 10h28l-7 10 7 10H20" fill="currentColor"/>`,merge:`<path d="M34 58V20"/>${hd(34,14,0)}<path d="M52 58V48L36 34" opacity=".55"/>`};
R.left=flip(R.right);R.slightL=flip(R.slightR);R.exitL=flip(R.exitR);R.keepR=R.exitR;R.keepL=R.exitL;
const lane=t=>{const u=(t||'').split(';').filter(x=>x&&x!=='none');if(!u.length)return svg(R.through);return svg(u.map(x=>x==='through'?R.through:/merge/.test(x)?(/left/.test(x)?R.slightL:R.slightR):/slight_right/.test(x)?R.slightR:/slight_left/.test(x)?R.slightL:/right/.test(x)?R.right:/left/.test(x)?R.left:/reverse/.test(x)?R.uturn:'').join(''))};
// знаки для підказок
const s0=p=>`<svg viewBox="0 0 48 48" aria-hidden="true">${p}</svg>`,sq=(c,p)=>s0(`<rect x="2" y="2" width="44" height="44" rx="8" fill="${c}"/>${p}`),warn=p=>s0(`<path d="M24 4 46 43H2Z" fill="#ffd93b" stroke="#cf2027" stroke-width="5" stroke-linejoin="round"/>${p}`),W_='stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"',K_='stroke="#14202c" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"';
const I={rail:s0('<path d="M5 13 43 35M43 13 5 35" stroke="#cf2027" stroke-width="11"/><path d="M7 14 41 34M41 14 7 34" stroke="#fff" stroke-width="5"/>'),stop:s0('<path d="M15 2h18l13 13v18L33 46H15L2 33V15Z" fill="#cf2027"/><text x="24" y="30" font-size="14.5" font-weight="800" text-anchor="middle" fill="#fff" font-family="Overpass,Arial">STOP</text>'),yield:s0('<path d="M3 6h42L24 44Z" fill="#ffd93b" stroke="#cf2027" stroke-width="5.5" stroke-linejoin="round"/>'),
 round:s0(`<circle cx="24" cy="24" r="22" fill="#1552a6"/><path d="M24 12a12 12 0 0 1 11 8M36 28a12 12 0 0 1-10 8M14 32a12 12 0 0 1-1-14" ${W_}/><path d="m30 21 7 1 1-7M31 39l-6-3 3-6M8 22l5-5 5 5" ${W_} stroke-width="3"/>`),blinkR:sq('#17803d',`<path d="M12 24h20M24 14l10 10-10 10" ${W_}/>`),merge:sq('#1552a6',`<path d="M20 40V10M13 17l7-8 7 8M35 40v-7L22 23" ${W_}/>`),brake:sq('#1552a6',`<path d="M14 40V8M14 28 32 14M22 12h11v11" ${W_}/>`),dist:sq('#1552a6',`<path d="M10 12v24M38 12v24M16 24h16M20 19l-5 5 5 5M28 19l5 5-5 5" ${W_} stroke-width="3.4"/>`),
 light:s0('<rect x="13" y="2" width="22" height="44" rx="7" fill="#2a3036"/><circle cx="24" cy="11" r="5" fill="#5b2a2a"/><circle cx="24" cy="24" r="5" fill="#5a4b22"/><circle cx="24" cy="37" r="5.5" fill="#37d067"/>'),arrow:s0('<rect x="6" y="2" width="20" height="44" rx="6" fill="#2a3036"/><circle cx="16" cy="11" r="5.5" fill="#ff4338"/><circle cx="16" cy="24" r="5" fill="#5a4b22"/><circle cx="16" cy="37" r="5" fill="#24452f"/><rect x="28" y="28" width="18" height="18" rx="4" fill="#2a3036"/><path d="M31 37h9M37 32.500l5 4.500-5 4.500" stroke="#37d067" stroke-width="3" fill="none"/>'),left:sq('#1552a6',`<path d="M32 40V26q0-6-6-6H13M20 12l-8 8 8 8" ${W_}/>`),
 zebra:s0('<rect x="2" y="2" width="44" height="44" rx="6" fill="#1552a6"/><path d="M24 7 42 40H6Z" fill="#fff"/><circle cx="25" cy="17" r="2.600" fill="#14202c"/><path d="m25 21-2 7 4 4 1 6M23 28l-5 8M24 22l-5 4M25 22l5 4" stroke="#14202c" stroke-width="2.400" fill="none" stroke-linecap="round"/>'),zone:sq('#1552a6',`<path d="M8 36h32M12 36V22l8-7 8 7v14M31 36V26h7v10" ${W_} stroke-width="3"/>`),hand:warn(`<path d="M17 34l14-14M31 34 17 20" ${K_}/>`),tram:s0('<rect x="10" y="5" width="28" height="34" rx="7" fill="#cf2027"/><rect x="14" y="11" width="20" height="11" rx="2" fill="#fff"/><circle cx="17" cy="31" r="2.500" fill="#ffd93b"/><circle cx="31" cy="31" r="2.500" fill="#ffd93b"/><path d="M14 44h20" stroke="#5d6a77" stroke-width="3"/>'),bump:warn(`<path d="M10 37h7q7-11 14 0h7" ${K_}/>`),cam:sq('#1552a6',`<path d="M8 17h20v14H8zM28 21l11-5v16l-11-5" ${W_} stroke-width="3.400"/>`),
 corr:sq('#d3222a',`<path d="M24 41V7M9 34 6 24l5-9M39 34l3-10-5-9" ${W_}/><path d="m19 13 5-6 5 6" ${W_}/>`),zip:sq('#1552a6',`<path d="M17 41V8M10 15l7-7 7 7M36 41V31L20 21" ${W_}/>`)};
const ico=k=>I[k]||s0(`<circle cx="24" cy="24" r="19" fill="#fff" stroke="#d3222a" stroke-width="7"/><text x="24" y="30.500" font-size="17" font-weight="800" text-anchor="middle" fill="#14202c" font-family="Overpass,Arial">${+k||''}</text>`);
$('cam').innerHTML=svg('<path d="M32 10v44M18 24l14-14 14 14M18 40l14 14 14-14" stroke-width="6"/>');
const PLY=svg('<path d="M18 10 52 32 18 54Z" fill="currentColor"/>'),PAU=svg('<path d="M20 10V54M44 10V54" stroke-width="12"/>');
const say={right:'Поверни праворуч',left:'Поверни ліворуч',slightR:'Візьми правіше',slightL:'Візьми лівіше',exitR:"З'їзд праворуч",exitL:"З'їзд ліворуч",keepR:'Тримайся правіше',keepL:'Тримайся лівіше',merge:'Виїжджай на дорогу',uturn:'Розворот',end:'Кінець маршруту'};
const nf=(n,d=1)=>n.toFixed(d).replace('.',','),fd=d=>d>=1000?nf(d/1000)+' км':d>=300?Math.round(d/50)*50+' м':Math.max(0,Math.round(d/10)*10)+' м';
// ---- стан
let mode='',car,map,s=0,sm=0,goal,run=false,mult=1,off=[0,0],miss=null,note=null,noteT=0,ab=[2,8],snap=true,last={},G=null,watch=0,wake=null,dest=null,lastPos=null,tT=-1e9,busy=false,clock=0;
const xy=p=>Core.xy(p[1],p[2]),set=(k,v,h)=>{if(last[k]===v)return;last[k]=v;h?$(k).innerHTML=v:$(k).textContent=v},cls=(k,v)=>{if(last['c'+k]===v)return;last['c'+k]=v;$(k).className=v},hide=(k,v)=>{if(last['h'+k]===v)return;last['h'+k]=v;$(k).hidden=v};
const tell=(t,d=4.5)=>{note=t;noteT=d};
function show(p){V.setRoute(p);RU.load(p)}
// ---- симуляція
function trip(a,b,at=0){const r=W.trip(xy(places[a]),xy(places[b]));if(!r)return false;ab=[a,b];goal=new Set([W.to(r[r.length-1])]);car=map=W.plan(r);s=sm=Math.min(at,car.len*.3);miss=null;note=null;off=[0,0];snap=true;RU.reset();show(map);run=true;mode='sim';dest={name:places[b][0]};buttons();return true}
function passBy(){const k=map.man.findIndex(m=>m.s>sm+12&&m.t!=='merge'),nr=k<0?null:W.miss(map,k,goal);if(!nr){tell('Тут повз не проїхати');return}
  const[i,d]=W.locate(car,s),a=W.pose(car,s),ln=car.laneAt(s)[1],p=W.plan(nr.slice(i),{from:d,lane:ln,v:a.v}),b=W.pose(p,0);off=[a.x-b.x,a.z-b.z];miss={at:map.man[k].s,t:map.man[k].t};car=p;s=0}
function simStep(dt){if(run){const a=W.pose(car,s),ds=Math.max(a.v,1.2)*dt*mult;s=Math.min(car.len,s+ds);sm=Math.min(map.len,sm+ds);if(s>=car.len)run=false}
  const f=Math.exp(-dt*mult*.8);off[0]*=f;off[1]*=f;if(miss&&sm>miss.at+14){map=car;sm=s;show(map);tell(/exit/.test(miss.t)?"З'їзд проїхали, веду далі прямо":'Поворот проїхали, веду далі прямо');miss=null}}
// ---- справжня їзда
const N2H=h=>Math.atan2(-Math.cos(h*Math.PI/180),Math.sin(h*Math.PI/180));
function fixOf(p){const c=p.coords,[x,z]=Core.xy(c.latitude,c.longitude),v=c.speed!=null&&c.speed>=0?c.speed:null;let hd=c.heading!=null&&!isNaN(c.heading)&&c.heading>=0?N2H(c.heading):null,vv=v;
  if(lastPos&&(v==null||hd==null)){const dt=(p.timestamp-lastPos.t)/1000,d=Math.hypot(x-lastPos.x,z-lastPos.z);if(dt>.5&&dt<6){if(v==null)vv=d/dt;if(hd==null&&d>6)hd=Math.atan2(z-lastPos.z,x-lastPos.x)}}
  if(!lastPos||Math.hypot(x-lastPos.x,z-lastPos.z)>3||p.timestamp-lastPos.t>4000)lastPos={x,z,t:p.timestamp};return{x,z,acc:c.accuracy||10,v:vv,hd,deg:c.heading,age:Math.max(0,Math.min(2,(Date.now()-p.timestamp)/1000)),lat:c.latitude,lon:c.longitude}}
const inMap=f=>f.lat>50.196&&f.lat<50.334&&f.lon>18.792&&f.lon<19.238;
async function keepAwake(){try{wake=await navigator.wakeLock.request('screen')}catch(e){}}
function err(t){$('err').textContent=t||'';$('err').hidden=!t}
function go(d){ // d: {name,lat,lon}
  if(!LIVE)return;err('');if(!navigator.geolocation){err('Цей браузер не дає доступу до GPS.');return}
  const[gx,gz]=Core.xy(d.lat,d.lon),ends=W.near(gx,gz,6);if(!ends.length){err('Це місце поза картою. Поки працює Катовіце й околиці.');return}
  dest=d;goal=new Set(ends.slice(0,1));const alt=ends.slice(1);$('start').hidden=true;$('load').hidden=false;$('lt').textContent='Шукаю тебе на карті';keepAwake();G=Tracker(W,{say:tell,route:p=>{map=p;show(p);tT=Math.min(tT,clock-110)}});lastPos=null;let started=false,tries=0;stopWatch();
  const back=t=>{stopWatch();G=null;$('load').hidden=true;$('start').hidden=false;err(t)};
  watch=navigator.geolocation.watchPosition(async p=>{const f=fixOf(p);if(!G)return;if(started){G.fix(f);return}
    if(!inMap(f)){back('Ти зараз поза картою. Поки працює Катовіце, Руда-Шльонська, Хожув, Свєнтохловіце, Сосновець і Мисловіце.');return}
    if(f.acc>60&&tries++<8)return;let ok=G.start(goal,f);for(const e of alt){if(ok)break;goal=new Set([e]);ok=G.start(goal,f)}
    if(!ok){if(tries++>12)back('Не знайшов дороги звідси. Під’їдь ближче до вулиці і спробуй ще раз.');return}
    started=true;mode='gps';snap=true;last={};RU.reset();RU.load(G.map);$('load').hidden=true;$('ui').hidden=false;buttons();const rc=store.get('recent',[]).filter(r=>r.name!==d.name);store.set('recent',[d,...rc].slice(0,5));tT=-1e9;traffic(true)},
   e=>{if(!started||e.code===1)back(e.code===1?'Немає дозволу на геолокацію. Увімкни його для Safari в налаштуваннях айфона і натисни ще раз.':'GPS не відповідає. Вийди під небо і спробуй ще раз.')},{enableHighAccuracy:true,maximumAge:0,timeout:20000})}
function stopWatch(){if(watch){navigator.geolocation.clearWatch(watch);watch=0}}
function stop(){stopWatch();G=null;mode='';run=false;if(wake){wake.release().catch(()=>{});wake=null}$('ui').hidden=true;openStart()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&mode==='gps')keepAwake()});
// ---- затори: раз на 2,5 хвилини і після зміни маршруту
async function traffic(first){if(!TR.on||busy||mode!=='gps'||!G||!G.last||G.pend||!dest)return;busy=true;tT=clock;const g=G,p0=g.map;
  try{const f=g.last,r=await TR.best([f.lat,f.lon],[dest.lat,dest.lon],f.v>3&&f.deg!=null?f.deg:null);if(G!==g||mode!=='gps')return;
    let p=g.map,ov=TR.overlap(p,g.sm,r.pts);
    if(ov<.88&&!g.pend){const n=g.along(TR.bias(r.pts)),on=n?TR.overlap(n.plan,0,r.pts):0;
      if(n&&on>.86){let take=first,save=0;if(!first){const c=await TR.along(p,g.sm).catch(()=>null);if(G!==g||g.map!==p)return;if(c){save=c.secs-r.secs;take=save>120;if(!take)TR.apply(p,g.sm,c)}}
        if(take&&!g.pend){const m=g.along(TR.bias(r.pts));if(m){g.take(m);p=g.map;ov=1;if(!first)tell(`Об'їжджаю затор, економія ${Math.round(save/60)} хв`,6)}}}}
    if(ov>.8)TR.apply(p,g.sm,r);if(r.src==='Google'||ov<=.8){const c=await TR.along(p,g.sm).catch(()=>null);if(G!==g||g.map!==p)return;if(c){const q=r.src==='Google'&&ov>.8?{...c,secs:r.secs,delay:r.delay,src:'Google'}:c;TR.apply(p,g.sm,q)}}
    V.setRoute(p);tT=clock;$('ks').dataset.e=''}
  catch(e){if(e.status===403||e.status===401)$('ks').dataset.e='bad'}finally{busy=false}}
// ---- екран
function hud(dt){const a=W.pose(car,s),pm=W.pose(map,sm),mi=map.man.findIndex(x=>x.s>sm-4),m=map.man[mi]||map.man[map.man.length-1],d=Math.max(0,m.s-sm),v=G?G.v:a.v;
  set('ic',svg(R[m.t]||R.through),1);set('dist',m.t==='end'&&d<25?'На місці':fd(d));set('what',m.t==='round'?`На кільці ${m.x}-й з'їзд`:say[m.t]);
  set('road',m.t==='end'?(dest?dest.name:''):[m.to.filter(Boolean).join(', '),[...m.dst[1].filter(r=>!m.to.includes(r)),...m.dst[0]].join(', ')].filter(Boolean).join(' → '));
  const nx=map.man[mi+1],th=nx&&nx.t!=='end'&&nx.s-m.s<450&&d<1200;hide('then',!th);if(th)set('ti',svg(R[nx.t]||R.through),1);
  const w0=W.lk(map.laneAt(sm)[0]).w,close=d<(w0.c<2?1000:320)&&m.t!=='end'&&m.t!=='merge',S=close?Math.max(sm,m.s-6):sm,[e,ln,ei]=map.laneAt(S),n=W.nl(e),T=(W.anyTurn(e)||'').split('|'),mp=close?map.maps[ei]:null;
  let h='';for(let j=0;j<n;j++)h+=`<i class="${j===ln?'on':!mp||(mp[j]&&mp[j].length)?'ok':''}">${lane(T[j])}</i>`;set('lanes',h,1);
  const c=map.changes.find(c=>c.s+70>sm),cl=map.laneAt(sm),nn=W.nl(cl[0]);let t,k='';
  if(note){t=note;k='new'}
  else if(c&&c.s-sm<(w0.c<2?450:150)){let sum=c.d;for(const o of map.changes)if(o!==c&&o.s>c.s&&o.s-c.s<260&&Math.sign(o.d)===Math.sign(c.d))sum+=o.d;const wh=(Math.abs(sum)>1?`на ${Math.abs(sum)} смуги `:'')+(sum>0?'праворуч':'ліворуч'),q=c.s-sm;t=q>25?`Через ${fd(q)} перестройся ${wh}`:`Перестроюйся ${wh}`;k='go'+(q<90?sum>0?' R':' L':'')}
  else if(map.ending(sm)<Math.min(500,m.t==='merge'?0:d))t=`Смуга закінчиться через ${fd(map.ending(sm))}`;
  else{t=nn<2?(d<90&&/right|left/.test(m.t)?say[m.t]:'Одна смуга'):cl[1]===nn-1?'Їдь у правій смузі':cl[1]===0?'Їдь у лівій смузі':nn===3?'Їдь у середній смузі':`Їдь у ${nn-cl[1]}-й смузі справа`;if(d<70){if(/R$|right/.test(m.t))k='R';else if(/L$|left/.test(m.t))k='L'}}
  set('ht',t);cls('hint',k);
  const jam=(map.jams||[]).reduce((x,j)=>j.a<sm+250&&j.b>sm?Math.max(x,j.l):x,0),tip=RU.tick(sm,v,dt*(G?1:mult),jam);hide('tip',!tip);if(tip){set('tic',ico(tip.icon),1);set('tt',tip.text)}
  const w=W.lk(car.laneAt(s)[0]).w,kv=Math.round(v*3.6);set('lim',w.ms||'');cls('lim',w.ms?'':'no');set('spn',kv);cls('sp',w.ms&&kv>w.ms+3?'over':'');
  const left=(map.T[map.T.length-1]-pm.t)*(map.k||1);set('eta',new Date(Date.now()+left*1000).toLocaleTimeString('uk',{hour:'2-digit',minute:'2-digit'}));set('km',nf((map.len-sm)/1000));set('mi',Math.max(0,Math.ceil(left/60)));
  const dl=Math.round((map.delay||0)/60);set('jam',dl>0?`хв, затор +${dl}`:map.src?'хв, без заторів':'хв');cls('jam',dl>1?'j':'');
  if(G)hide('gps',!G.weak);else hide('gps',true);if(mode==='sim'&&$('play')){set('play',run?PAU:PLY,1);$('mis').disabled=!!miss||m.t==='end'}}
function frame(dt){clock+=dt;if(noteT>0&&(noteT-=dt)<=0)note=null;
  if(mode==='gps'&&G){G.tick(dt);car=G.car;map=G.map;s=G.s;sm=G.sm;off=G.off;if(G.snap){snap=true;G.snap=false}if(clock-tT>150&&!G.done)traffic(false)}else if(mode==='sim')simStep(dt);else return;
  if(!car)return;V.draw(car,s,sm,map,dt*(G?1:Math.min(2,mult)),off,snap);snap=false;hud(dt)}
function buttons(){last={};$('crs').textContent=mode==='sim'?'Симуляція. ':TR.on?'Затори: '+(keys.google?'Google':'TomTom')+'. ':'';
  $('ctl').innerHTML=mode==='sim'?'<button class="s" id="play" aria-label="Пауза або далі"></button><button class="s" id="spd" aria-label="Швидкість симуляції">×'+mult+'</button><button id="mis">Проїхати повз</button><button id="chg">Маршрут</button>':'<button id="rul">Правила</button><button id="fin">Завершити</button>';
  if(mode==='sim'){$('play').onclick=()=>{if(s>=car.len)trip(...ab);else run=!run};$('spd').onclick=()=>{mult=mult===1?2:mult===2?4:1;$('spd').textContent='×'+mult};$('mis').onclick=passBy;$('chg').onclick=()=>{run=false;openStart()}}else{$('rul').onclick=()=>$('rules').hidden=false;$('fin').onclick=stop}}
// ---- старт
const li=(o,name,sub,f)=>{const b=document.createElement('button');b.textContent=name;if(sub){const m=document.createElement('small');m.textContent=sub;b.append(m)}b.onclick=f;o.append(b)};
let from=2;
function openStart(){$('start').hidden=false;$('start').scrollTop=0;err('');const q=$('quick');q.textContent='';const rc=LIVE?store.get('recent',[]):[];$('rh').textContent=LIVE?'Швидкий вибір':'Куди';
  if(LIVE){rc.forEach(r=>li(q,r.name,'Нещодавно',()=>go(r)));places.forEach(p=>{if(!rc.some(r=>r.name===p[0]))li(q,p[0],'',()=>go({name:p[0],lat:p[1],lon:p[2]}))})}
  else{places.forEach((p,i)=>i!==from&&li(q,p[0],'',()=>{if(trip(from,i)){$('start').hidden=true}else err('Не знайшов дороги між цими точками.')}));const f=$('fl');f.textContent='';$('from').hidden=false;places.forEach((p,i)=>li(f,(i===from?'✓ ':'')+p[0],'',()=>{from=i;openStart()}))}
  $('srch').hidden=!LIVE||!keys.tomtom;$('keys').hidden=!LIVE;$('demo').hidden=!LIVE;const bad=$('ks').dataset.e==='bad';$('ks').textContent=bad?'Ключ не підійшов. Скопіюй його ще раз.':keys.google&&keys.tomtom?'Увімкнено: час від Google, місця заторів від TomTom.':keys.google?'Увімкнено: Google.':keys.tomtom?'Увімкнено: TomTom. Пошук адрес теж працює.':'Встав ключ TomTom, і з’являться затори та пошук адрес.'}
document.querySelectorAll('[data-k]').forEach(b=>b.onclick=async()=>{const k=b.dataset.k,i=$(k==='google'?'kg':'kt'),v=i.value.trim();if(!v){delete keys[k];store.set('keys',keys);openStart();return}b.textContent='Перевіряю';const was=keys[k];keys[k]=v;const r=await TR.test(k);b.textContent='Зберегти';if(r==='bad'){if(was)keys[k]=was;else delete keys[k];$('ks').textContent='Ключ не підійшов. Скопіюй його ще раз.';return}store.set('keys',keys);i.value='';$('ks').dataset.e='';openStart();if(r==='net')$('ks').textContent='Зберіг, але перевірити не вийшло: немає зв’язку.'});
let qT=0,qN=0;$('q').oninput=()=>{clearTimeout(qT);const v=$('q').value.trim();if(v.length<3){$('res').textContent='';return}qT=setTimeout(async()=>{const n=++qN;try{const r=await TR.search(v,lastPos?TR.ll(lastPos.x,lastPos.z):null);if(n!==qN)return;$('res').textContent='';if(!r.length)err('Нічого не знайшов у межах карти.');else err('');r.forEach(x=>li($('res'),x.name,x.sub,()=>go(x)))}catch(e){err('Пошук не відповідає. Перевір інтернет.')}},350)};
$('demo').onclick=()=>{$('start').hidden=true;$('ui').hidden=false;mult=1;trip(2,8,1180)};
$('toRules').onclick=()=>$('rules').hidden=false;$('rulesX').onclick=()=>$('rules').hidden=true;
let cz=0;$('cam').onclick=()=>{cz=(cz+1)%3;V.zoom([1,1.55,.72][cz])};
// ---- правила коротко
const RL=[['rail','Залізничний переїзд',['<b>Червоне блимає, два червоних по черзі або просто червоне:</b> стій перед сигналізатором, навіть якщо шлагбаум ще вгорі.','<b>Шлагбаум опускається або ще піднімається:</b> заїжджати не можна. Чекай, поки підніметься повністю.','<b>Напівшлагбаум</b> об’їжджати не можна ніколи.','<b>За переїздом немає місця:</b> стій перед ним, навіть якщо все відкрито.','<b>Без шлагбаума і світла:</b> пригальмуй так, щоб встигнути стати, глянь в обидва боки. Є STOP, то повна зупинка.','<b>Не обганяй</b> на переїзді і прямо перед ним.','<b>Застряг між шлагбаумами:</b> їдь уперед і ламай шлагбаум, він на це розрахований. Машина не їде: усі геть від колій, дзвони 112 і назви номер із жовтої наклейки.']],
['light','Світлофор',['<b>Жовте:</b> стій, якщо можеш зупинитись без різкого гальмування.','<b>Червоне з жовтим:</b> їхати ще не можна, зараз буде зелене.','<b>Блимає жовте:</b> світлофор не керує. Дивись на знаки, без знаків пропусти того, хто справа.','<b>Кругле зелене наліво:</b> пропусти зустрічних.','<b>Зелена стрілка в самому світлофорі</b> (напрямний): твій шлях вільний, зустрічних не буде.','<b>Маленька зелена стрілка збоку при червоному:</b> спершу повна зупинка, потім пропусти всіх і повертай.','<b>Зелене, але за перехрестям затор:</b> не виїжджай, поки не звільниться місце.']],
['merge','Смуги',['Їдь якомога ближче до правого краю. Лівіша смуга для обгону або повороту.','<b>Направо</b> з правої смуги, <b>наліво</b> з лівої, якщо стрілки не кажуть інакше.','Перестроюєшся: пропусти тих, хто вже в тій смузі, і тих, хто заїжджає в неї справа.','Поворотник завчасно, а після маневру одразу вимкни.']],
['round','Кільце',['Зі знаком «дай дорогу» перед кільцем головні ті, хто вже на ньому.','<b>Перший з’їзд:</b> права смуга. <b>Наліво або назад:</b> ліва.','Перед виїздом перейди в праву, пропусти тих, хто там, і ввімкни правий поворотник.']],
['brake','Траса',['<b>В’їзд:</b> розганяйся на смузі розгону, а тих, хто вже на трасі, пропусти.','<b>З’їзд:</b> перейди на смугу гальмування і тільки там гальмуй.','<b>Дистанція в метрах:</b> щонайменше половина швидкості. 120 км/год це 60 м.','Розворот і задній хід заборонені. Пропустив з’їзд, то їдь до наступного.']],
['corr','Затор',['<b>Коридор для швидкої:</b> ліва смуга притискається вліво, усі інші вправо.','<b>Замок:</b> коли смуга закінчується в заторі, їдь до кінця, там впускають по одній машині.','На вільній трасі замок не діє: зі смуги розгону пропускаєш ти.']],
['zebra','Пішоходи, трамвай, автобус',['Пропусти пішохода, який на переході <b>або вже ступає</b> на нього.','Не обганяй на переході без світлофора і не об’їжджай машину, що стоїть перед ним.','Повертаєш: пропусти тих, хто переходить дорогу, на яку ти їдеш.','<b>Трамвай на зупинці без острівця:</b> зупинись і пропусти людей.','<b>На перехресті без знаків</b> трамвай має перевагу з будь-якого боку.','У місті дай автобусу від’їхати від зупинки, якщо він увімкнув поворотник.']]];
$('rl').innerHTML=RL.map(([i,t,l],n)=>`<details${n?'':' open'}><summary>${I[i]}<span>${t}</span></summary><ul>${l.map(x=>`<li>${x}</li>`).join('')}</ul></details>`).join('');
// ---- день / ніч за сонцем
function night(d=new Date()){const n=(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-Date.UTC(d.getUTCFullYear(),0,0))/864e5,dec=-.4093*Math.cos(6.2832*(n+10)/365),B=6.2832*(n-81)/364,eq=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B),H=((d.getUTCHours()*60+d.getUTCMinutes()+4*19.02+eq)/4-180)*Math.PI/180,la=.8773;return Math.sin(la)*Math.sin(dec)+Math.cos(la)*Math.cos(dec)*Math.cos(H)<-.05}
const dn=(x=night())=>{V.setNight(x);document.documentElement.classList.toggle('n',x)};dn();setInterval(()=>dn(),60000);
let t0=0;const loop=t=>{const dt=Math.min(.06,(t-t0)/1000||0);t0=t;frame(dt);requestAnimationFrame(loop)};
window.App={frame,trip:(a,b,c)=>trip(a,b,c),passBy,dn,go,jump:v=>{s=sm=v;snap=true},get st(){return{s,sm,car,map,miss,mode,G}},W,V,TR,RU};
$('load').hidden=true;$('lt').textContent='';if(LIVE)openStart();else{$('ui').hidden=false;trip(2,8,1180)}
if(!window.__still)requestAnimationFrame(loop);
})();
