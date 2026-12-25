// Підказки за польськими правилами (Prawo o ruchu drogowym, art. 9, 16, 17, 19, 22, 25, 26, 28; rozporządzenie o znakach § 95-98).
// Одна підказка за раз, коротка, і тільки там, де вона справді потрібна.
(function(root){
function Rules(W){
  let H=[],plan=null,cur=null,curT=0,gap=0,still=0,slow=0,count={},last={};
  const DEG=180/Math.PI;
  let A=[];
  function load(p){plan=p;H=[];A=[];const add=(a,b,pr,k,icon,text,o={})=>{if(b>0&&a<p.len)H.push({a,b,pr,k,icon,text,...o})},on=(s,c,pr=1)=>{if(s>0&&s<p.len)A.push({s,c,pr})};
    const Y=p.yields||[];for(const y of Y)if(y.kind!=='merge'){add(y.s-y.a,y.s+2,y.kind==='hand'?4:7,y.kind,{yield:'A-7',round:'C-12',left:/зелене/.test(y.text)?'light':'C-4',hand:'A-5'}[y.kind],y.text,{hold:y.kind==='yield',sp:y.kind==='round'?150:0,...(y.kind==='hand'?{max:3,sp:700}:{})});if(y.kind==='yield')on(y.s,'A-7',3);else if(y.kind==='hand')on(y.s,'A-5',2)}
    const sig=p.ev.filter(e=>e.t===9),near=(l,s,d)=>l.some(e=>Math.abs(e.s-s)<d),rounds=p.man.filter(m=>m.t==='round');for(const m of rounds)on(m.s,'C-12',3);
    for(const e of p.ev){
      if(e.t===1){on(e.s,e.f===1?'A-9':'A-10',5);add(e.s-280,e.s+4,9,'rail',e.f===1?'A-9':'A-10',e.f===1?'Переїзд зі шлагбаумом. Заїжджайте, лише якщо за ним є місце':e.f===2?'Переїзд без шлагбаума. Блимає червоне: стійте':'Переїзд. Пригальмуйте і подивіться в обидва боки',{hold:1,at:e.s})}
      else if(e.t===9)on(e.s,'light',2);
      else if(e.t===3){on(e.s,'B-20',5);add(e.s-130,e.s+2,8,'stop','B-20','Повна зупинка, навіть якщо порожньо',{hold:1})}
      else if(e.t===4){if(!rounds.some(m=>e.s>m.s-70&&e.s<m.s+40)){on(e.s,'A-7',3);if(!Y.some(y=>y.s>e.s-15&&y.s<e.s+60))add(e.s-95,e.s,5,'yield','A-7','Поступіться тим, хто на головній',{sp:500})}}
      else if(e.t===6){on(e.s,'A-21',2);if(!near(sig,e.s,45))add(e.s-90,e.s,4,'tramx','A-21','Трамвайні колії: гляньте в обидва боки',{max:3,sp:1500})}
      else if(e.t===8)add(e.s-90,e.s,4,'tram','D-17','Трамвай на зупинці без острівця: зупиніться і пропустіть людей',{max:2,sp:2500});
      else if(e.t===5){on(e.s,'A-11a',1);add(e.s-70,e.s,2,'bump','A-11a','Лежачий поліцейський',{max:3,sp:900})}
      else if(e.t===2&&W.lk(p.R[e.i]).w.c<7){if(!e.f&&!near(sig,e.s,25))on(e.s,'D-6',1);if(!e.f&&W.nl(p.R[e.i])>1&&W.lk(p.R[e.i]).w.c<6)add(e.s-85,e.s,3,'zebra','D-6','Перехід без світлофора: не обганяйте, пропустіть пішохода',{max:2,sp:3000})}}
    for(const c of p.cams||[]){if(c.k===1){on(c.b,'D-51',6);add(c.b-420,c.b+4,8,'cam','D-51','Фоторадар'+(c.lim?', обмеження '+c.lim:''),{hold:1})}
      else if(c.k===2){on(c.a,'D-51a',6);add(c.a-450,c.a+20,8,'sec','D-51a','Далі рахують середню швидкість'+(c.lim?', обмеження '+c.lim:''),{hold:1})}
      else{on(c.b,'red',6);add(c.b-220,c.b+4,7,'red','red','Камера на червоне світло',{hold:1})}}
    for(const c of p.inc||[]){on(c.s,c.c,6);add(c.s-(c.far||900),c.s+10,8,'inc'+Math.round(c.s),c.c,c.text,{})}
    for(const c of p.marks||[]){on(c.s,c.c,5);add(c.s-400,c.s+10,6,'mark'+Math.round(c.s),c.c,c.text,{})}
    p.man.forEach((m,i)=>{const A1=W.lk(p.R[m.i]).w,B=p.R[m.i+1]!=null?W.lk(p.R[m.i+1]).w:A1,sg=near(sig,m.s,40);
      if(m.t==='round'){let k=m.i+1;while(k<p.R.length-1&&W.lk(p.R[k]).w.rb)k++;add(p.eS[k]-38,p.eS[k]+4,7,'rexit','blinkR','Правий поворотник і виїжджайте')}
      else if(m.t==='merge'&&B.c<2){add(m.s-240,m.s+50,7,'merge','merge','Лівий поворотник і розганяйтеся. Перевага у тих, хто на трасі');if(B.c===0||W.lim(B)>=100){let k=m.i+1;while(k<p.R.length-1&&W.lk(p.R[k+1]).w.c<2)k++;if(p.eS[k]>m.s+800)add(m.s+650,Math.min(m.s+1500,p.eS[k]-40),2,'dist','dist','Дистанція: половина швидкості в метрах. На 120 км/год це 60 м',{max:1})}}
      else if(/exit/.test(m.t)&&A1.c<2&&B.link)add(m.s-15,m.s+130,3,'brake','brake','Гальмуйте вже на з’їзді, не на трасі',{max:2,sp:3000});
      else if(m.t==='right'&&A1.c<8)sg?add(m.s-130,m.s-8,6,'arrow','arrow','Зелена стрілка при червоному: спершу повна зупинка',{sp:600}):add(m.s-80,m.s,3,'ped','D-6','Повертаєте: пропустіть пішоходів на переході',{max:2,sp:900})});
    let pl=null,bus='';p.R.forEach((e,i)=>{const w=W.lk(e).w,s=p.eS[i],q=i?W.lk(p.R[i-1]).w:null,B=e&1?w.bb:w.bf;
      if(q&&w.c===7&&q.c!==7){on(s,'D-40',3);add(s-60,s+70,5,'zone','D-40','Зона проживання: 20 км/год, пішоходи головні',{max:2})}
      if(B&&B!==bus&&W.lk(e).len>25){const n=B.length,a=B[n-1]==='1';on(s,'D-12',2);add(s-60,s+90,5,'bus','D-12',a?'Права смуга лише для автобусів':'Одна зі смуг лише для автобусів',{max:4,sp:700})}bus=B;
      if(w.m&64&&(!q||!(q.m&64))){on(s,'D-37',2);add(s-160,s+20,4,'tun','D-37','Тунель: ближнє світло, без зупинок і розворотів',{max:2})}
      if(w.m&512&&(!q||!(q.m&512))&&w.c<7){on(s,'A-11',2);add(s-90,s+40,3,'bad','A-11','Розбита дорога, їдьте повільніше',{max:2,sp:1500})}
      if(w.m&4096&&(!q||!(q.m&4096)))add(s-150,s+60,3,'deer','A-18b','Тут виходять тварини',{max:1});
      if(q&&q.z&&!w.z&&w.c<7&&!w.rb)on(s,'B-44:'+q.z,1);if(w.z&&q&&!q.z&&w.c<7&&!w.rb)on(s,'B-43:'+w.z,2);
      if(w.ms&&pl&&pl!==w.ms&&!w.rb&&!w.z)on(s,'B-33:'+w.ms,3);if(w.ms&&pl&&pl-w.ms>=20&&!w.rb)add(s-230,s+10,5,'lim','B-33:'+w.ms,'Далі '+w.ms+' км/год',{sp:250});if(w.ms)pl=w.ms});
    for(const c of p.school||[])add(c-120,c+60,3,'school','A-17','Поруч школа, діти',{max:2,sp:900});
    H.sort((x,y)=>x.a-y.a);A.sort((x,y)=>x.s-y.s||y.pr-x.pr);cur=null}
  // що попереду: до трьох знаків із відстанню
  function ahead(s,v){const far=v>19?1500:450,o=[];for(const a of A){const d=a.s-s;if(d<9)continue;if(d>far)break;if(o.some(q=>Math.abs(q.s-a.s)<22&&q.pr>=a.pr)||o.some(q=>q.c===a.c&&a.pr<3))continue;const i=o.findIndex(q=>Math.abs(q.s-a.s)<22);if(i>=0){o[i]=a;continue}o.push(a);if(o.length>7)break}
    return o.sort((a,b)=>b.pr-a.pr).slice(0,3).sort((a,b)=>a.s-b.s).map(a=>({c:a.c,d:a.s-s}))}
  // один найважливіший знак попереду; більший ліміт, світлофори й кільця тут не кажемо, їх видно і так
  function next(s,far,cur){let b=null;for(const a of A){const d=a.s-s;if(d<18)continue;if(d>far)break;const m=/^B-(?:33|43):(\d+)/.exec(a.c);if(m?!cur||+m[1]>=cur:a.pr<3||a.c==='C-12'||a.c==='D-40')continue;const pr=m?4:a.pr;if(!b||pr>b.pr)b={c:a.c,d,pr}}return b}
  // що діє просто зараз
  function now(s){if(!plan)return[];const[e,,i]=plan.laneAt(s),w=W.lk(e).w,o=[],st=plan.state?plan.state[i]:0;if(st===1)o.push(['D-1',1]);else if(st===2)o.push(['D-1',.5]);else if(st===3)o.push(['A-7',1]);else if(st===4)o.push(['A-5',.85]);
    if(w.c===0&&!w.link)o.push(['D-9',1]);else if(w.m&16)o.push(['D-7',1]);if(w.c===7)o.push(['D-40',1]);else if(w.z)o.push(['B-43:'+w.z,1]);if(w.m&64)o.push(['D-37',1]);if(w.m&2)o.push(['B-25',1]);if(w.one&&w.c>=4&&!w.rb&&!w.link)o.push(['D-3',1]);if(w.m&128)o.push(['B-36',1]);else if(w.m&256)o.push(['B-35',1]);if(w.m&8192)o.push(['D-4a',1]);return o.slice(0,3)}
  // викликати щокадру: s — позиція, v — м/с, t — секунди руху часу
  function tick(s,v,dt,jam=0){if(!plan)return null;still=v<.6?still+dt:0;const w=W.lk(plan.laneAt(s)[0]).w;slow=w.c<2&&v<7?slow+dt:0;gap-=dt;curT+=dt;
    // ситуації, коли стоїш або повзеш
    const rail=H.find(h=>h.k==='rail'&&h.at-s>-2&&h.at-s<110);let live=null;
    if(rail&&still>4)live={k:'wait',icon:'A-9',pr:11,text:'Рушайте, коли шлагбаум піднявся повністю і червоне згасло'};
    else if((slow>12||jam>1&&w.c<2)&&plan.ending(s)<600)live={k:'zip',icon:'zip',pr:10,text:'Замок: їдьте до кінця смуги, впускають по одному'};
    else if((slow>12||jam>1&&w.c<2&&v<18)&&W.nl(plan.laneAt(s)[0])>1)live={k:'corr',icon:'corr',pr:10,text:'Затор: зробіть коридор. Ліва смуга вліво, решта вправо'};
    if(live){if(!cur||cur.k!==live.k){if(live.k!=='wait'&&last[live.k]!=null&&s-last[live.k]<2500&&s>=last[live.k])live=null;else{cur=live;curT=0;last[live.k]=s}}if(live&&(live.k==='wait'||curT<9))return cur}
    if(cur&&cur.a==null)cur=null;
    if(cur&&(s>cur.b||(!cur.hold&&curT>7.5))){cur.done=1;cur=null;gap=3}
    const ok=h=>!h.done&&s>=h.a&&s<=h.b&&!(h.max&&(count[h.k]||0)>=h.max)&&!(h.sp&&last[h.k]!=null&&Math.abs(s-last[h.k])<h.sp);
    let best=null;for(const h of H){if(h.a>s)break;if(ok(h)&&(!best||h.pr>best.pr))best=h}
    if(best&&best!==cur&&(!cur?gap<=0||best.pr>6:best.pr>cur.pr&&curT>2)){if(cur)cur.done=1;cur=best;curT=0;count[best.k]=(count[best.k]||0)+1;last[best.k]=s}
    return cur}
  return{load,tick,ahead,next,now,reset(){count={};last={};cur=null;gap=0;for(const h of H)h.done=0},get list(){return H}}}
if(typeof module!=='undefined')module.exports=Rules;else root.Rules=Rules;
})(this);
