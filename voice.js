// Голос: українською кажемо, що робити, польською назву дороги. Працює на голосах самого телефона.
(function(root){
function Voice(W,store){
  const ss=root.speechSynthesis,log=[];let lv=store.get('voice',2),uk=null,pl=null,busy=0,plan=null,said=new Map(),st={},t=0,over=0,ovAt={},pend=null;
  const scan=()=>{if(!ss)return;const v=ss.getVoices(),best=k=>v.filter(x=>x.lang.toLowerCase().replace('_','-').startsWith(k)).sort((a,b)=>/enhanced|premium|natural/i.test(b.name)-/enhanced|premium|natural/i.test(a.name)||b.localService-a.localService)[0]||null;uk=best('uk');pl=best('pl')};scan();if(ss&&ss.addEventListener)ss.addEventListener('voiceschanged',scan);
  const utter=(x,v,l)=>{const u=new SpeechSynthesisUtterance(x);u.lang=v?v.lang:l;if(v)u.voice=v;u.rate=1.03;u.onend=u.onerror=()=>{busy=Math.max(0,busy-1)};busy++;ss.speak(u)};
  // pr: 1 дрібниця, 2 правило, 3 маневр
  function say(x,pr=2,road=''){log.push(x+(road?' | '+road:''));if(log.length>200)log.shift();if(!lv||(lv===1&&pr<3)||!ss)return;if(ss.speaking||busy){if(pr<3){pend=[x,road,t];return}ss.cancel();busy=0}pend=null;utter(x,uk,'uk-UA');if(road&&pl)utter(road,pl,'pl-PL')}
  const M=d=>{if(d>=950){const k=Math.round(d/500)/2;return k===1?'1 кілометр':k===1.5?'півтора кілометра':k%1?`${String(k).replace('.',',')} кілометра`:k<5?`${k} кілометри`:`${k} кілометрів`}const m=d>=300?Math.round(d/100)*100:d>=100?Math.round(d/50)*50:Math.round(d/10)*10;return m+' метрів'};
  const ORD=['','перший','другий','третій','четвертий',"п’ятий",'шостий','сьомий','восьмий'],GEN=['','першої','другої','третьої','четвертої',"п’ятої"];
  const act=m=>({right:'поверніть праворуч',left:'поверніть ліворуч',slightR:'поверніть правіше',slightL:'поверніть лівіше',exitR:"з’їжджайте праворуч",exitL:"з’їжджайте ліворуч",keepR:'тримайтеся правіше',keepL:'тримайтеся лівіше',uturn:'розверніться',merge:'виїжджайте на трасу',round:`на кільці ${ORD[m.x]||m.x+'-й'} з’їзд`,via:'зупинка',end:'ви на місці'})[m.t]+(m.lt?(m.t==='round'?', ':' ')+m.lt:'')||'';
  function lane(m){const[e,j]=plan.laneAt(Math.max(0,m.s-8)),n=W.nl(e),B=e&1?W.lk(e).w.bb:W.lk(e).w.bf;if(n<2)return'';const r=n-1-j;let bus=B&&B[n-1]==='1';return r===0?'тримайтеся правої крайньої смуги':j===0?'тримайтеся лівої крайньої смуги':bus&&r===1?'тримайтеся другої смуги справа, крайня для автобусів':`тримайтеся ${GEN[r+1]||r+1+'-ї'} смуги справа`}
  const cap=s=>s[0].toUpperCase()+s.slice(1);
  function tick(s,v,dt,lim,hint,lm=''){if(!plan)return;t+=dt;if(pend&&ss&&!busy&&!ss.speaking){const[x,r,a]=pend;pend=null;if(t-a<4)say(x,2,r)}const i=plan.man.findIndex(m=>m.s>s+2);if(i<0)return;const m=plan.man[i],d=m.s-s,w=W.lk(plan.laneAt(s)[0]).w,fast=w.c<2,mid=!fast&&W.lim(w)>=70;
    const th=w.c>7?[]:m.t==='end'||m.t==='via'?[250]:m.t==='merge'?[]:fast?[2000,900,350]:mid?[1000,450,170]:[500,190],now=Math.max(w.c>7?12:18,v*2.6),k=Math.round(m.s/8)+m.t;let q=said.get(k);
    if(q==null){q=-1;for(let j=0;j<th.length;j++)if(d<th[j]*.72)q=j;said.set(k,q);if(q<0&&d>th[0]*1.6&&!st.far&&t>1&&i===0&&m.t!=='end'){st.far=1;say(`${cap(M(d))} їдьте прямо`,3)}}
    if(m.t!=='end'&&m.t!=='via'&&d<now&&q<90){said.set(k,99);if(m.t==='merge'){say('Розганяйтеся і виїжджайте на трасу',3);return}const n=plan.man[i+1],nx=n&&!/end|merge|via/.test(n.t)&&n.s-m.s<230?`, потім одразу ${act(n)}`:'';say(cap(act(m))+nx,3);return}
    for(let j=th.length-1;j>q;j--)if(d<=th[j]){said.set(k,j);if(m.t==='end'){say(`Через ${M(d)} ви на місці`,3);return}if(m.t==='via'){say(`Через ${M(d)} зупинка`,3);return}const ln=j<=(fast||mid?1:0)?lane(m):'',rd=j===0?[...(m.dst&&m.dst[1]||[]),...(m.dst&&m.dst[0]&&m.dst[0].length?m.dst[0].slice(0,2):[m.to&&m.to[1]])].filter(Boolean).join(', '):'';
      if(lm&&j===th.length-1&&j>0){say(`Через ${M(d)} ${act(m)}, біля${lm==='костелу'?' костелу':''}`,3,lm==='костелу'?'':lm);st.last=t;return}
      say(`Через ${M(d)} ${act(m)}${ln?'. '+cap(ln):''}`,3,rd);st.last=t;return}
    if(hint&&hint!==st.h&&t-(st.last??-9)>5)say(hint==='R'?'Перестройтеся праворуч':'Перестройтеся ліворуч',2);st.h=hint;
    if(lim&&v*3.6>lim+9){over+=dt;if(over>4&&t-(ovAt[lim]??-999)>120){ovAt[lim]=t;say(`Обмеження ${lim}`,2)}}else over=0}
  return{tick,say,log,load(p,keep){plan=p;if(!keep){said=new Map();st={}}},unlock(){if(!ss)return;scan();try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;ss.speak(u)}catch(e){}},stop(){if(ss)ss.cancel();busy=0;plan=null},
    get level(){return lv},set level(n){lv=n;store.set('voice',n);if(!n&&ss)ss.cancel()},get ready(){scan();return ss?uk?'':'none':'no'},sample(){const l=lv;lv=2;say('Через 200 метрів поверніть ліворуч. Тримайтеся лівої крайньої смуги',3);lv=l}}}
if(typeof module!=='undefined')module.exports=Voice;else root.Voice=Voice;
})(typeof window!=='undefined'?window:globalThis);
