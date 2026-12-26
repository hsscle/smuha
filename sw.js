// Карта (важка) береться з телефона, код — з мережі, а без інтернету теж з телефона
const DATA='smuha-map-e9fcb95e',CODE='smuha-code',HEAVY=/\.(json|png)$|three\.min\.js$/;
const MAP=['roads','meta','ctl','green','land','big','buildings','rails','lamps','addr','poi','towns','park','srv','bays'].map(f=>f+'.json').concat('three.min.js');
// нова карта качається у фоні цілою; поки не докачалась, працює попередня
self.addEventListener('install',e=>e.waitUntil(caches.open(DATA).then(c=>c.addAll(MAP)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('smuha-')&&n!==DATA&&n!==CODE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(HEAVY.test(u.pathname))e.respondWith(caches.open(DATA).then(async c=>{const h=await c.match(e.request);if(h)return h;const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r}));
  // код: якщо мережа думає довше 3 секунд, відкриваємо збережений
  else e.respondWith(caches.open(CODE).then(async c=>{const h=await c.match(e.request,{ignoreSearch:true}),n=fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok)c.put(e.request,r.clone());return r});if(!h)return n.catch(()=>Response.error());n.catch(()=>{});return Promise.race([n,new Promise(k=>setTimeout(()=>k(h),3000))]).catch(()=>h)}))});
