// Кого пропустити: шукає на маршруті місця, де ти поступаєшся, і смуги, якими їдуть ті, хто має перевагу.
(function(root){
function Yield(W){
  const norm=Core.norm,DEG=180/Math.PI,lk=W.lk;
  const signed=e=>{const l=lk(e);return l.f.some(([s,t,f])=>(t===3||t===4)&&(!f||f===(e&1?-1:1))&&(e&1?s:l.len-s)<45)};
  const back=(e,n)=>{const r=[e];let L=lk(e).len;while(L<n&&r.length<8){const v=W.from(r[0]);let b=null,ba=.7;for(const x of W.I(v)){if((x^r[0])===1||lk(x).w.c>7&&lk(r[0]).w.c<8)continue;const a=Math.abs(W.ang(x,r[0]));if(a<ba){ba=a;b=x}}if(b==null)break;r.unshift(b);L+=lk(b).len}return r};
  // ламана по середині смуг ребра, останні n метрів перед вузлом
  function line(e,n,all){const R=back(e,n),p=[];let L=R.reduce((s,x)=>s+lk(x).len,0)-n;for(const x of R){const l=lk(x);if(L>l.len){L-=l.len;continue}const k=W.nl(x);for(let s=Math.max(0,L);;s=Math.min(l.len,s+4)){const a=W.laneOff(x,0,s),b=W.laneOff(x,k-1,s),o=all?(a+b)/2:b,q=W.atE(x,s),sg=1;p.push([q[0]-q[3]*o*sg,W.hAt(l,x&1?l.len-s:s),q[1]+q[2]*o*sg,all?(k*l.W)/2:l.W/2]);if(s>=l.len)break}L=0}return p}
  // хто я на цій дорозі: 1 головна за знаком, 2 головна за класом, 3 попереду поступаюсь, 4 рівнозначне, 0 невідомо або світлофор
  function state(p){const R=p.R,n=R.length,o=new Array(n).fill(0),me=new Set(R.flatMap(e=>[e,e^1]));let nx=0,nd=1e9;
    for(let i=n-1;i>=0;i--){const e=R[i],l=lk(e),v=W.to(e),q=W.smooth(v);nd+=l.len;
      if(!q){const side=W.I(v).filter(x=>!me.has(x));if(side.length&&!l.w.rb){const sg=signed(e),sd=side.some(signed),mc=Math.min(...side.map(x=>lk(x).w.c)),B=R[i+1];nd=l.len;
          if(W.signals.has(v))nx=0;else if(B!=null&&lk(B).w.rb||sg)nx=3;else if(l.w.m&1||sd)nx=1;else if(l.w.c<=4&&mc>l.w.c)nx=2;else if(l.w.c>=5&&mc===l.w.c)nx=4;else nx=0}}
      else if(l.w.c<2){nx=1;nd=l.len}
      o[i]=l.w.rb?0:l.w.m&1&&nx!==3?1:nx===3?(nd<170?3:0):nd<700?nx:0}
    return o}
  const F=p=>{const out=[],R=p.R,n=R.length,my=new Set(R.flatMap(e=>[e,e^1]));
    const add=(s,a,L,text,kind)=>{if(L.length&&!out.some(o=>Math.abs(o.s-s)<18))out.push({s,a,L:L.filter(l=>l.length>2),text,kind})};
    for(let i=0;i<n-1;i++){const e=R[i],v=W.to(e),l=lk(e),s=p.endS(i),q=W.smooth(v),B=R[i+1],here=p.info[i].here*DEG;
      // виїзд на трасу зі смуги розгону
      if(q&&q.t==='merge'&&l.w.link&&!lk(B).w.link&&lk(B).w.c<3){const o=q.G.find(x=>x!==e);if(o!=null)add(s,260,[line(o,170,false)],'Траса має перевагу',"merge");continue}
      if(q)continue;
      const arms=new Set(W.I(v).concat(W.O(v)).map(x=>x>>1));if(arms.size<3)continue;
      // кільце
      if(lk(B).w.rb&&!l.w.rb){const o=W.I(v).find(x=>lk(x).w.rb);if(o!=null)add(s,170,[line(o,45,true)],'Пропустіть тих, хто на кільці','round');continue}
      if(l.w.rb)continue;
      const sig=p.ev.some(x=>x.t===9&&x.s>s-45&&x.s<s+12),h=W.atE(e,Math.max(0,l.len-6)),hd=Math.atan2(h[3],h[2]);
      const ins=W.I(v).filter(x=>!my.has(x)&&lk(x).w.c<7).map(x=>{const a=W.atE(x,Math.max(0,lk(x).len-8)),d=norm(Math.atan2(a[3],a[2])-hd)*DEG;return{x,d,side:Math.abs(d)>140?'o':d>0?'l':'r'}}).filter(k=>Math.abs(k.d)>35);
      const net=p.info[i].net*DEG,turn=Math.abs(here)>35?here:Math.abs(net)>40?net:0;
      // мій знак «дай дорогу» або STOP десь у межах 45 м до вузла (з урахуванням роздільної смуги)
      let mine=false,d=0;for(let k=i;k>=0&&d<45;k--){if(signed(R[k])){mine=true;break}d+=lk(R[k]).len}
      const zone=l.w.c>=7&&lk(B).w.c<7;
      if((mine||zone)&&!sig){const L=ins.filter(k=>zone||!signed(k.x)).filter(k=>turn>35?k.side==='l':turn<-35?true:k.side!=='o');if(L.length){const a=L.some(k=>k.side==='l'),b=L.some(k=>k.side==='r'),c=L.some(k=>k.side==='o');
          add(s,130,L.map(k=>line(k.x,70,true)),'Пропустіть усіх, хто їде '+[a&&'зліва',b&&'справа',c&&'назустріч'].filter(Boolean).join(' і '),'yield')}}
      else if(turn<-35&&!mine){const o=ins.find(k=>k.side==='o');if(o)add(s,sig?110:120,[line(o.x,75,true)],sig?'Кругле зелене: спершу пропустіть зустрічних':'Пропустіть зустрічних','left')}
      else if(!sig&&l.w.c>=5&&!ins.some(k=>signed(k.x))&&!mine){const o=ins.find(k=>k.side==='r');if(o&&lk(o.x).w.c<=l.w.c+1&&lk(o.x).w.c<7)add(s,75,[line(o.x,45,true)],'Без знаків: пропустіть того, хто справа','hand')}}
    return out};F.state=state;return F}
if(typeof module!=='undefined')module.exports=Yield;else root.Yield=Yield;
})(this);
