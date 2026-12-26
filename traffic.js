// Живі затори. Google (час і об'їзд) та TomTom (час, об'їзд, де саме затор, пошук адрес). Ключі живуть тільки на цьому телефоні.
(function(root){
function Traffic(W,keys){
  const LA=50.265,LO=19.015,MX=111320*Math.cos(LA*Math.PI/180),MY=111195,ll=(x,z)=>[LA-z/MY,LO+x/MX],xz=(a,o)=>[(o-LO)*MX,-(a-LA)*MY],f6=n=>n.toFixed(6);
  const get=async(u,o={})=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{const r=await fetch(u,{...o,signal:c.signal});if(!r.ok){const e=new Error('HTTP '+r.status);e.status=r.status;throw e}return await r.json()}finally{clearTimeout(t)}};
  const TT='https://api.tomtom.com/';
  function ttParse(r){const pts=r.legs.flatMap(l=>l.points).map(p=>xz(p.latitude,p.longitude));return{src:'TomTom',pts,secs:r.summary.travelTimeInSeconds,delay:r.summary.trafficDelayInSeconds||0,jams:(r.sections||[]).filter(s=>s.sectionType==='TRAFFIC'&&(s.simpleCategory==='JAM'||s.simpleCategory==='ROAD_CLOSURE'||s.delayInSeconds>20)).map(s=>({i:s.startPointIndex,j:s.endPointIndex,l:Math.max(1,Math.min(4,s.magnitudeOfDelay||1)),d:s.delayInSeconds||0}))}}
  // час виїзду або прибуття: TomTom рахує із звичними для цієї години заторами
  const iso=d=>{const z=-d.getTimezoneOffset(),p=n=>String(Math.floor(Math.abs(n))).padStart(2,'0');return`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:00${z<0?'-':'+'}${p(z/60)}:${p(z%60)}`},whn=q=>q?Object.entries(q).map(([k,d])=>`&${k}=${encodeURIComponent(iso(d))}`).join(''):'';
  const tail=(h,q)=>`json?key=${encodeURIComponent(keys.tomtom)}&traffic=true&travelMode=car&routeType=fastest&sectionType=traffic${h==null?'':'&vehicleHeading='+Math.round(h)}${whn(q)}`;
  const ttBest=async(a,b,h,q)=>ttParse((await get(`${TT}routing/1/calculateRoute/${a.map(f6)}:${b.map(f6)}/${tail(h,q)}`)).routes[0]);
  const ttAlong=async(P,w)=>{const q=P.map(p=>ll(p[0],p[1]));return ttParse((await get(`${TT}routing/1/calculateRoute/${q[0].map(f6)}:${q[q.length-1].map(f6)}/${tail(null,w)}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({supportingPoints:q.map(p=>({latitude:+f6(p[0]),longitude:+f6(p[1])}))})})).routes[0])};
  const gBest=async(a,b,h,q)=>{const L=(p,h)=>({location:{latLng:{latitude:p[0],longitude:p[1]},...(h==null?{}:{heading:Math.round(h)%360})}});const r=(await get('https://routes.googleapis.com/directions/v2:computeRoutes',{method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':keys.google,'X-Goog-FieldMask':'routes.duration,routes.staticDuration,routes.polyline.geoJsonLinestring'},body:JSON.stringify({origin:L(a,h),destination:L(b),travelMode:'DRIVE',routingPreference:'TRAFFIC_AWARE',...(q&&q.departAt?{departureTime:q.departAt.toISOString()}:{}),polylineEncoding:'GEO_JSON_LINESTRING',polylineQuality:'HIGH_QUALITY'})})).routes[0];
    const s=parseInt(r.duration);return{src:'Google',pts:r.polyline.geoJsonLinestring.coordinates.map(c=>xz(c[1],c[0])),secs:s,delay:Math.max(0,s-parseInt(r.staticDuration)),jams:[]}};
  // наскільки лінія йде вздовж іншої
  function cover(P){const g=new Map(),C=30,k=(a,b)=>a*100003+b;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/12);for(let j=0;j<=n;j++){const x=a[0]+(b[0]-a[0])*j/(n||1),z=a[1]+(b[1]-a[1])*j/(n||1);g.set(k(Math.floor(x/C),Math.floor(z/C)),[(b[0]-a[0])/(L||1),(b[1]-a[1])/(L||1)])}}
    return(x,z,dx,dz)=>{const cx=Math.floor(x/C),cz=Math.floor(z/C);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const v=g.get(k(cx+i,cz+j));if(v&&v[0]*dx+v[1]*dz>.5)return true}return false}}
  const bias=P=>{const c=cover(P);return e=>{const l=W.lk(e),a=W.atE(e,l.len*.5),b=W.atE(e,Math.max(0,l.len-1)),q=W.atE(e,Math.min(l.len,1));return c(a[0],a[1],a[2],a[3])&&c(b[0],b[1],b[2],b[3])&&c(q[0],q[1],q[2],q[3])?.35:1.6}};
  const overlap=(p,s,P)=>{const c=cover(P);let n=0,k=0;for(let d=s+30;d<p.len-60;d+=60){const a=W.pose(p,d),b=W.pose(p,d+3);n++;if(c(a.x,a.z,(b.x-a.x)/3,(b.z-a.z)/3))k++}return n?k/n:1};
  // розкласти затори по нашій траєкторії
  function apply(p,s,r){const t0=W.pose(p,s).t,rest=p.T[p.T.length-1]-t0;p.k=rest>20?Math.max(.6,r.secs/rest):1;p.delay=r.delay;p.src=r.src;
    if(r.jams){const at=i=>{const q=r.pts[Math.min(i,r.pts.length-1)],m=W.project(p,q[0],q[1],s,p.len);return m.dist<45?m.s:null};p.jams=r.jams.map(j=>({a:at(j.i),b:at(j.j),l:j.l,d:j.d})).filter(j=>j.a!=null&&j.b!=null&&j.b>j.a)}}
  const sample=(p,s)=>{const o=[],L=p.len-s,n=Math.max(2,Math.min(140,Math.ceil(L/110)));for(let i=0;i<=n;i++){const q=W.pose(p,s+L*i/n);o.push([q.x,q.z])}return o};
  // події на дорозі: аварії, роботи, перекриття
  const IC={1:['crash','Аварія'],3:['A-30','Небезпека на дорозі'],5:['A-15','Слизько'],6:['jam','Затор'],7:['work','Закрита смуга'],8:['B-1','Дорогу перекрито'],9:['work','Дорожні роботи'],11:['A-30','Вода на дорозі'],14:['A-30','Зламане авто']};
  async function incidents(){if(!keys.tomtom)return[];const f=encodeURIComponent('{incidents{type,geometry{type,coordinates},properties{iconCategory,magnitudeOfDelay,delay,events{description},from,to}}}'),r=await get(`${TT}traffic/services/5/incidentDetails?key=${encodeURIComponent(keys.tomtom)}&bbox=18.79,50.195,19.24,50.335&fields=${f}&language=pl-PL&timeValidityFilter=present`);
    return(r.incidents||[]).map(q=>{const k=IC[q.properties&&q.properties.iconCategory],g=q.geometry;if(!k||!g)return null;const P=(g.type==='Point'?[g.coordinates]:g.coordinates).map(c=>xz(c[1],c[0]));return{c:k[0],text:k[1],P,cat:q.properties.iconCategory,delay:q.properties.delay||0}}).filter(Boolean)}
  // перекриті ділянки: точки вздовж них з напрямком, щоб маршрут туди не йшов
  const closed=L=>{const o=[];for(const q of L){if(q.cat!==8)continue;const P=q.P;if(P.length<2){o.push({x:P[0][0],z:P[0][1],r:9});continue}
    for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/60));if(L<1)continue;for(let j=0;j<n;j++){const u=(j+.5)/n;o.push({x:a[0]+(b[0]-a[0])*u,z:a[1]+(b[1]-a[1])*u,h:Math.atan2(b[1]-a[1],b[0]-a[0]),r:11})}}}return o};
  // де наш маршрут іде дорогою, якої друга карта не знає: шматки довші за 80 м. Проїзди парковок не рахуємо, їх там і не буває
  function odd(p,s,P){const c=cover(P),o=[];let a=null;for(let d=s+40;d<p.len-150;d+=12){const q=W.pose(p,d),r=W.pose(p,d+3),w=W.lk(p.laneAt(d)[0]).w,ok=w.c>7||c(q.x,q.z,(r.x-q.x)/3,(r.z-q.z)/3);if(!ok){if(!a)o.push(a={a:d,b:d});a.b=d}else if(a&&d-a.b>40)a=null}return o.filter(q=>q.b-q.a>=80)}
  // те саме, але точніше: перепитуємо лише про цей шматок, з частими точками. Повертає дороги, яких там справді немає
  async function unknown(p,s,P){const o=[];for(const q of odd(p,s,P).slice(0,3)){const a=Math.max(s,q.a-180),b=Math.min(p.len,q.b+180),n=Math.min(140,Math.max(4,Math.ceil((b-a)/22))),T=[];for(let i=0;i<=n;i++){const z=W.pose(p,a+(b-a)*i/n);T.push([z.x,z.z])}
      const r=await ttAlong(T),c=cover(r.pts);let m=0,k=0;const S=new Set();for(let d=q.a;d<=q.b;d+=12){const z=W.pose(p,d),y=W.pose(p,d+3);m++;if(!c(z.x,z.z,(y.x-z.x)/3,(y.z-z.z)/3)){k++;S.add(p.laneAt(d)[0])}}
      if(k>5&&k/m>.5){const w=[...S].map(e=>W.lk(e).w),nm=w.find(w=>w.name||w.ref);o.push({a:q.a,b:q.b,name:nm?nm.name||nm.ref:'',at:[...S].map(e=>{const l=W.lk(e),t=W.atE(e,l.len/2);return{x:t[0],z:t[1],h:Math.atan2(t[3],t[2]),r:6,p:Math.round(300/S.size)}})})}}return o}
  // картинки заторів для карти: кольорові лише ті ділянки, де повільніше, ніж зазвичай
  const tile=(z,x,y)=>`${TT}traffic/map/4/tile/flow/relative-delay/${z}/${x}/${y}.png?key=${encodeURIComponent(keys.tomtom)}&tileSize=512&thickness=6`;
  return{closed,odd,unknown,tile,get flow(){return!!keys.tomtom},incidents,ll,xz,cover,bias,overlap,apply,sample,ttAlong,
    get on(){return!!(keys.tomtom||keys.google)},
    async best(a,b,h,q){let er;if(keys.google&&!(q&&q.arriveBy&&keys.tomtom))try{return await gBest(a,b,h,q)}catch(e){er=e}if(keys.tomtom)return ttBest(a,b,h,q);throw er||new Error('no key')},
    async along(p,s,q){return keys.tomtom?ttAlong(sample(p,s),q):null},
    async search(q,near){if(!keys.tomtom)return null;const c=near||[50.265,19.02];const r=await get(`${TT}search/2/search/${encodeURIComponent(q)}.json?key=${encodeURIComponent(keys.tomtom)}&typeahead=true&limit=7&countrySet=PL&language=pl-PL&lat=${f6(c[0])}&lon=${f6(c[1])}&topLeft=50.335,18.79&btmRight=50.195,19.24`);
      return r.results.map(x=>({name:x.poi?x.poi.name:x.address.freeformAddress,sub:x.poi?x.address.freeformAddress:(x.address.municipality||''),lat:x.position.lat,lon:x.position.lon}))},
    async test(which){try{which==='google'?await gBest([50.2661,19.0253],[50.2596,19.0188]):await ttBest([50.2661,19.0253],[50.2596,19.0188]);return'ok'}catch(e){return e.status===403||e.status===401||e.status===400?'bad':'net'}}}}
if(typeof module!=='undefined')module.exports=Traffic;else root.Traffic=Traffic;
})(this);
