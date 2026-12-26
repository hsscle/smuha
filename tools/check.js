// Чи нова карта не гірша за стару: розміри, маршрути між містами, законні смуги. Помилка зупиняє оновлення.
const path=require('path'),fs=require('fs'),[root,neu]=process.argv.slice(2),C=require(path.join(root,'core.js')),J=(d,f)=>JSON.parse(fs.readFileSync(path.join(d,f+'.json')));
const bad=[];for(const f of['roads','ctl','green','land','big','buildings','rails','addr','poi','towns']){const n=d=>{const j=J(d,f);return f==='ctl'||f==='land'?j.reduce((s,x)=>s+x.length,0):j.length},a=n(root),b=n(neu),r=b/a;console.log(f,a,'->',b);if(!(r>.9&&r<1.35))bad.push(`${f}: було ${a}, стало ${b}`)}
{const n=d=>{try{return J(d,'park')[1].length}catch(e){return 0}},a=n(root),b=n(neu);console.log('park',a,'->',b);if(b<5000||a&&!(b/a>.85&&b/a<1.5))bad.push(`park: було ${a}, стало ${b}`)}
{const n=(d,f)=>{try{const j=J(d,f);return f==='srv'?j[1].length:j.length/8}catch(e){return 0}};for(const[f,m]of[['srv',20000],['bays',12000]]){const a=n(root,f),b=n(neu,f);console.log(f,a,'->',b);if(b<m||a&&!(b/a>.85&&b/a<1.5))bad.push(`${f}: було ${a}, стало ${b}`)}}
const W=C.World(J(neu,'roads'),J(neu,'meta'),J(neu,'ctl')),P=J(__dirname,'places');let no=0,ill=0,n=0;
for(let a=0;a<P.length;a++)for(let b=0;b<P.length;b++)if(a!==b){n++;const r=W.trip(C.xy(P[a][1],P[a][2]),C.xy(P[b][1],P[b][2]));if(!r){no++;continue}const p=W.plan(r);for(let i=0;i<r.length-1;i++){const l=p.laneAt(p.endS(i)-1.5);if(l[2]===i&&!(p.maps[i][l[1]]||[0]).length)ill++}}
W.attach(J(neu,'srv'));if(!W.srv)bad.push('проїзди не від цих доріг');else{let ok=0;for(const q of P){W.reset();const g=W.aim(...C.xy(q[1],q[2]),{});if(g)ok++}if(ok<P.length*.9)bad.push('цілі не знаходяться: '+ok+' з '+P.length)}
{const n=d=>{try{const j=J(d,'srv');return(j[3]||[]).length+(j[4]||[]).length}catch(e){return 0}},a=n(root),b=n(neu);console.log('перепони',a,'->',b);if(b<2500||a&&!(b/a>.8&&b/a<1.6))bad.push(`перепони: було ${a}, стало ${b}`)}
const cam=J(neu,'ctl')[2].length;console.log({n,no,ill,cam});if(no)bad.push('немає маршрутів: '+no);if(ill>12)bad.push('смуги не туди: '+ill);if(cam<J(root,'ctl')[2].length*.7)bad.push('камер поменшало: '+cam);
if(bad.length){console.error('Карту не оновлено.\n'+bad.join('\n'));process.exit(1)}
