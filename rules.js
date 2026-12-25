// Підказки за польськими правилами (Prawo o ruchu drogowym, art. 9, 16, 17, 19, 22, 25, 26, 28; rozporządzenie o znakach § 95-98).
// Одна підказка за раз, коротка, і тільки там, де вона справді потрібна.
(function(root){
function Rules(W){
  let H=[],plan=null,cur=null,curT=0,gap=0,still=0,slow=0,count={},last={};
  const DEG=180/Math.PI;
  function load(p){plan=p;H=[];const add=(a,b,pr,k,icon,text,o={})=>{if(b>0&&a<p.len)H.push({a,b,pr,k,icon,text,...o})};
    const sig=p.ev.filter(e=>e.t===9),near=(l,s,d)=>l.some(e=>Math.abs(e.s-s)<d),rounds=p.man.filter(m=>m.t==='round');
    for(const e of p.ev){
      if(e.t===1)add(e.s-280,e.s+4,9,'rail','rail',e.f===1?'Переїзд зі шлагбаумом. Заїжджай, тільки якщо за ним є місце':e.f===2?'Переїзд без шлагбаума. Блимає червоне — стій':'Переїзд. Пригальмуй і подивись в обидва боки',{hold:1,at:e.s});
      else if(e.t===3)add(e.s-130,e.s+2,8,'stop','stop','Зупинись повністю, навіть якщо порожньо',{hold:1});
      else if(e.t===4&&!rounds.some(m=>e.s>m.s-70&&e.s<m.s+40))add(e.s-95,e.s,5,'yield','yield','Пропусти тих, хто на головній',{sp:500});
      else if(e.t===7)add(e.s-350,e.s,6,'cam','cam','Фоторадар'+(e.f?', ліміт '+e.f:''));
      else if(e.t===8)add(e.s-90,e.s,4,'tram','tram','Трамвай стоїть, а острівця немає? Зупинись і пропусти людей',{max:2,sp:2500});
      else if(e.t===5)add(e.s-70,e.s,2,'bump','bump','Лежачий поліцейський',{max:3,sp:900});
      else if(e.t===2&&!e.f&&W.nl(p.R[e.i])>1&&W.lk(p.R[e.i]).w.c<6)add(e.s-85,e.s,3,'zebra','zebra','Перехід без світлофора: не обганяй, пропусти пішохода',{max:2,sp:3000})}
    p.man.forEach((m,i)=>{const A=W.lk(p.R[m.i]).w,B=p.R[m.i+1]!=null?W.lk(p.R[m.i+1]).w:A,sg=near(sig,m.s,40);
      if(m.t==='round'){add(m.s-170,m.s-12,6,'round','round','Пропусти тих, хто вже на кільці',{sp:300});let k=m.i+1;while(k<p.R.length-1&&W.lk(p.R[k]).w.rb)k++;add(p.eS[k]-38,p.eS[k]+4,7,'rexit','blinkR','Правий поворотник і виїжджай')}
      else if(m.t==='merge'&&B.c<2){add(m.s-240,m.s+50,7,'merge','merge','Лівий поворотник і розганяйся. Хто на трасі, той має перевагу');if(B.c===0||W.lim(B)>=100)add(m.s+650,m.s+1500,2,'dist','dist','Дистанція: половина швидкості в метрах. При 120 це 60 м',{max:1})}
      else if(/exit/.test(m.t)&&A.c<2&&B.link)add(m.s-15,m.s+130,3,'brake','brake','Гальмуй уже на з’їзді, не на трасі',{max:2,sp:3000});
      else if(/^(left|slightL)$/.test(m.t)&&!A.rb)add(m.s-130,m.s-8,6,'left',sg?'light':'left',sg?'Кругле зелене: спершу пропусти зустрічних':'Пропусти зустрічних і пішоходів',{sp:250});
      else if(m.t==='right')sg?add(m.s-130,m.s-8,6,'arrow','arrow','Зелена стрілка при червоному: спершу повна зупинка',{sp:600}):add(m.s-80,m.s,3,'ped','zebra','Повертаєш: пропусти пішоходів на переході',{max:2,sp:900})});
    let pl=null;p.R.forEach((e,i)=>{const w=W.lk(e).w,s=p.eS[i],q=i?W.lk(p.R[i-1]).w:null;
      if(q&&w.c===7&&q.c!==7)add(s-60,s+70,5,'zone','zone','Зона проживання: 20 км/год, пішоходи головні',{max:2});
      if(q&&q.c===7&&w.c<7)add(s-60,s,7,'zout','yield','Виїзд із зони проживання: пропусти всіх',{max:2});
      if(w.ms&&pl&&pl-w.ms>=20&&!w.rb)add(s-230,s+10,5,'lim',''+w.ms,'Далі '+w.ms+' км/год',{sp:250});if(w.ms)pl=w.ms;
      if(i<p.R.length-1&&w.c===6&&p.info[i].kind==='x'&&new Set(W.inn[W.to(e)].concat(W.out[W.to(e)]).map(x=>x>>1)).size>2&&!p.ev.some(v=>(v.t===3||v.t===4||v.t===9)&&Math.abs(v.s-p.endS(i))<45))add(p.endS(i)-70,p.endS(i),4,'hand','hand','Якщо знаків немає, пропусти тих, хто справа',{max:2,sp:1500})});
    H.sort((x,y)=>x.a-y.a);cur=null}
  // викликати щокадру: s — позиція, v — м/с, t — секунди руху часу
  function tick(s,v,dt,jam=0){if(!plan)return null;still=v<.6?still+dt:0;const w=W.lk(plan.laneAt(s)[0]).w;slow=w.c<2&&v<7?slow+dt:0;gap-=dt;curT+=dt;
    // ситуації, коли стоїш або повзеш
    const rail=H.find(h=>h.k==='rail'&&h.at-s>-2&&h.at-s<110);let live=null;
    if(rail&&still>4)live={k:'wait',icon:'rail',pr:11,text:'Їдь, тільки коли шлагбаум піднявся повністю і червоне згасло'};
    else if((slow>12||jam>1&&w.c<2)&&plan.ending(s)<600)live={k:'zip',icon:'zip',pr:10,text:'Замок: їдь до кінця смуги, впускають по одному'};
    else if((slow>12||jam>1&&w.c<2&&v<18)&&W.nl(plan.laneAt(s)[0])>1)live={k:'corr',icon:'corr',pr:10,text:'Затор: зроби коридор. Ліва смуга вліво, решта вправо'};
    if(live){if(!cur||cur.k!==live.k){if(live.k!=='wait'&&last[live.k]!=null&&s-last[live.k]<2500&&s>=last[live.k])live=null;else{cur=live;curT=0;last[live.k]=s}}if(live&&(live.k==='wait'||curT<9))return cur}
    if(cur&&cur.a==null)cur=null;
    if(cur&&(s>cur.b||(!cur.hold&&curT>7.5))){cur.done=1;cur=null;gap=3}
    const ok=h=>!h.done&&s>=h.a&&s<=h.b&&!(h.max&&(count[h.k]||0)>=h.max)&&!(h.sp&&last[h.k]!=null&&Math.abs(s-last[h.k])<h.sp);
    let best=null;for(const h of H){if(h.a>s)break;if(ok(h)&&(!best||h.pr>best.pr))best=h}
    if(best&&best!==cur&&(!cur?gap<=0||best.pr>6:best.pr>cur.pr&&curT>2)){if(cur)cur.done=1;cur=best;curT=0;count[best.k]=(count[best.k]||0)+1;last[best.k]=s}
    return cur}
  return{load,tick,reset(){count={};last={}},get list(){return H}}}
if(typeof module!=='undefined')module.exports=Rules;else root.Rules=Rules;
})(this);
