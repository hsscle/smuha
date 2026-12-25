// Пошук адрес і місць без інтернету. Розуміє латиницю, польські літери і кирилицю («сподек», «міколовска 12»).
(function(root){
const CY={а:'a',б:'b',в:'v',г:'h',ґ:'g',д:'d',е:'e',є:'ie',ж:'z',з:'z',и:'i',і:'i',ї:'i',й:'i',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'c',ч:'c',ш:'s',щ:'sc',ь:'',ю:'iu',я:'ia',ы:'i',э:'e',ё:'io',ъ:'',"'":'','’':''},PLL={ł:'l',ó:'u',ą:'a',ę:'e',ś:'s',ć:'c',ń:'n',ż:'z',ź:'z'};
const fold=s=>{let r='';for(const c of s.toLowerCase())r+=CY[c]??PLL[c]??c;return r.replace(/szcz/g,'sc').replace(/sz/g,'s').replace(/cz/g,'c').replace(/ch/g,'h').replace(/rz/g,'z').replace(/w/g,'v').replace(/y|j/g,'i').replace(/i+/g,'i').replace(/([a-z])\1/g,'$1').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()};
const KW=[[1,'zapravka stacia benzin paliv'],[5,'apteka'],[6,'likarna spital bolnica klinika'],[7,'parkovka parking parkinh'],[2,'mahazin sklep produkti supermarket'],[4,'ida restoran kafe kava iedzenie piza'],[8,'vokzal dvozec stancia'],[10,'bank bankomat posta'],[9,'skola sadok universitet'],[3,'tc centr torhovii']].map(([c,s])=>[c,s.split(' ')]);
const DROP=new Set(['ul','ulica','al','alea','aleia','pl','plac','os','im']);
function Find(addr,poi,towns){
  const E=[];
  for(const r of addr){const n=(r.length-2)/3,m=2+3*(n>>1);E.push({k:'s',name:r[0],city:r[1],x:r[m+1],z:r[m+2],r,f:fold(r[0]).split(' '),g:fold(r[1]).split(' '),w:Math.min(2,Math.log10(n+1))})}
  for(const p of poi)E.push({k:'p',name:p[0],cat:p[1],x:p[2],z:p[3],sub:p[4],city:p[5],f:fold(p[0]).split(' '),g:fold(p[4]+' '+p[5]).split(' '),w:p[1]===3||p[1]===8?2.2:p[1]===6||p[1]===11?.8:0});
  for(const t of towns)E.push({k:'t',name:t[0],x:t[2],z:t[3],city:t[1]?'район':'місто',f:fold(t[0]).split(' '),g:[],w:t[1]===0?2.6:1});
  const big=towns.filter(t=>t[1]===0),town=(x,z)=>big.reduce((b,t)=>{const d=Math.hypot(t[2]-x,t[3]-z);return d<b[0]?[d,t[0]]:b},[1e9,''])[1];
  const grid=new Map(),gk=(a,b)=>a*100003+b;for(const r of addr)for(let i=2;i<r.length;i+=3){const k=gk(Math.floor(r[i+1]/80),Math.floor(r[i+2]/80));(grid.get(k)||grid.set(k,[]).get(k)).push([r,i])}
  const num=(r,q)=>{const d=parseInt(q);let b=null,bd=1e9;for(let i=2;i<r.length;i+=3){const n=String(r[i]).toLowerCase();if(n===q)return[i,true];const v=Math.abs(parseInt(n)-d);if(v<bd){bd=v;b=i}}return[b,false]};
  function search(q,me,max=12){const t=fold(q),R=look(q,me,max);
    if(t.length>2&&!t.includes(' ')){const k=KW.find(k=>k[1].some(w=>w.startsWith(t)||t.startsWith(w)));if(k){const c=me||[469,567],n=poi.filter(p=>p[1]===k[0]).map(p=>[Math.hypot(p[2]-c[0],p[3]-c[1]),p]).sort((a,b)=>a[0]-b[0]).slice(0,max).map(([,p])=>{const a=at(p[2],p[3],140),w=town(p[2],p[3]);return{name:p[0],sub:p[4]?p[4]+', '+(p[5]||w):a?a.name+', '+(a.sub||w):w,x:p[2],z:p[3],cat:p[1]}}),s=new Set(n.map(r=>r.name+r.sub));return n.slice(0,max-3).concat(R.filter(r=>!s.has(r.name+r.sub))).slice(0,max)}}
    if(R.length)return R;const w=q.trim().split(/\s+/);if(w.length>1)for(let i=0;i<w.length;i++){const r=look(w.filter((_,j)=>j!==i).join(' '),me,max);if(r.length)return r}return R}
  function look(q,me,max=12){let T=fold(q).split(' ').filter(Boolean);const ds=T.length>1?T.filter(t=>/^\d/.test(t)):[],no=ds.length&&(ds.length>1||T.indexOf(ds[0])>0)?ds[ds.length-1]:null;let W=T.filter(t=>t!==no&&!DROP.has(t));if(!W.length)W=T.filter(t=>t!==no);if(!W.length)return[];const out=[];
    for(const e of E){let s=0,ok=true,hit=0;for(let i=0;i<W.length;i++){const t=W[i];let b=0;for(let j=0;j<e.f.length;j++){const f=e.f[j];if(f===t)b=Math.max(b,j?3:4);else if(f.startsWith(t))b=Math.max(b,(j?2:3)*Math.min(1,.5+t.length/f.length))}if(b)hit++;else for(const f of e.g)if(f&&f.startsWith(t)){b=1;break}if(!b){ok=false;break}s+=b}
      if(!ok||!hit)continue;s+=e.w;if(hit===e.f.length)s+=1;if(no&&e.k==='s')s+=2.5;if(me)s-=Math.min(3,Math.hypot(e.x-me[0],e.z-me[1])/6000);out.push([s,e])}
    out.sort((a,b)=>b[0]-a[0]);const R=[],seen=new Set();for(const[,e]of out){let o;if(e.k==='s'){if(no){const[i,x]=num(e.r,no);o={name:e.name+' '+e.r[i],sub:e.city+(x?'':', найближчий номер'),x:e.r[i+1],z:e.r[i+2]}}else o={name:e.name,sub:e.city?'вулиця, '+e.city:'вулиця',x:e.x,z:e.z}}else o={name:e.name,sub:e.k==='t'?e.city:[e.sub,e.city].filter(Boolean).join(', ')||'',x:e.x,z:e.z,cat:e.cat};
      const k=o.name+'|'+o.sub+(o.sub?'':Math.round(o.x/300)+','+Math.round(o.z/300));if(seen.has(k))continue;seen.add(k);if(e.k==='p'&&(!e.sub||!e.city)){const q=at(o.x,o.z,140);o.sub=q?[q.name,q.sub||town(o.x,o.z)].join(', '):town(o.x,o.z)}else if(e.k==='s'&&!e.city)o.sub=(no?'':'вулиця, ')+town(o.x,o.z);R.push(o);if(R.length>=max)break}return R}
  function at(x,z,R=90){let b=null,bd=R;const cx=Math.floor(x/80),cz=Math.floor(z/80);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const[r,k]of grid.get(gk(cx+i,cz+j))||[]){const d=Math.hypot(r[k+1]-x,r[k+2]-z);if(d<bd){bd=d;b=[r,k]}}return b?{name:b[0][0]+' '+b[0][b[1]],sub:b[0][1]||town(x,z)}:null}
  return{search,at,fold,town}}
if(typeof module!=='undefined')module.exports=Find;else root.Find=Find;
})(this);
