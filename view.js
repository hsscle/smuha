// 3D-сцена. Дороги, перехрестя, будинки, рейки, дерева, машина, маршрут. День і ніч.
function View(canvas,W,D){
  const T=THREE,TS=300,{clamp,sst,norm}=Core,hyp=Math.hypot;
  const ren=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,2,3200);
  const hex=h=>{const c=new T.Color(h);return[c.r,c.g,c.b]};
  const DAY={sky:'#86b6e2',hor:'#e6eef2',ground:'#ffffff',road:'#ffffff',mark:'#ffffff',tree:'#ffffff',prop:'#ffffff',sun:[.62,.42],night:0};
  const NIGHT={sky:'#0b1322',hor:'#263247',ground:'#27313f',road:'#7b8798',mark:'#dfe7f2',tree:'#33424b',prop:'#7f8a99',sun:[.3,.12],night:1};
  scene.fog=new T.Fog('#e6eef2',480,1500);
  const hemi=new T.HemisphereLight('#ffffff','#a8ab98',.66),sun=new T.DirectionalLight('#fff0d8',.5);sun.position.set(-.55,1,.5);scene.add(hemi,sun);
  const mk=o=>new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,...o}),mG=mk(),mR=mk(),mM=mk();
  // небо
  const skyU={a:{value:new T.Color()},b:{value:new T.Color()}},sky=new T.Mesh(new T.SphereGeometry(2600,24,12),new T.ShaderMaterial({uniforms:skyU,side:T.BackSide,depthWrite:false,fog:false,vertexShader:'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 a;uniform vec3 b;varying float h;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(0.,.32,h)),1.);}'}));sky.renderOrder=-9;sky.frustumCulled=false;scene.add(sky);
  // земля з легкою текстурою
  const gtex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,256,256);let s=3;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<150;i++){const R=14+r()*46,a=r()*256,b=r()*256,v=r()<.5?'255,255,255':'205,206,188';for(const dx of[-256,0,256])for(const dy of[-256,0,256]){const g=x.createRadialGradient(a+dx,b+dy,0,a+dx,b+dy,R);g.addColorStop(0,`rgba(${v},.22)`);g.addColorStop(1,`rgba(${v},0)`);x.fillStyle=g;x.fillRect(a+dx-R,b+dy-R,2*R,2*R)}}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(420,420);t.anisotropy=4;return t})();
  const GC='#dcdccb',gm=new T.MeshBasicMaterial({color:GC,map:gtex}),ground=new T.Mesh(new T.PlaneGeometry(60000,60000),gm);ground.rotation.x=-Math.PI/2;ground.position.y=-.3;scene.add(ground);
  const buf=()=>({p:[],c:[]}),geo=b=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));return g};
  const tri=(b,a,c,d,k)=>{b.p.push(...a,...c,...d);b.c.push(...k,...k,...k)},quad=(b,a,c,d,e,k)=>{tri(b,a,c,d,k);tri(b,a,d,e,k)};
  {const b=buf(),C=[hex('#c3d8a6'),hex('#a9c98f'),hex('#9cc6de')];for(const g of D.green){const p=[];for(let i=1;i<g.length;i+=2)p.push(new T.Vector2(g[i]/10,g[i+1]/10));let f;try{f=T.ShapeUtils.triangulateShape(p,[])}catch(e){continue}const y=-.2+g[0]*.03;for(const t of f)tri(b,[p[t[0]].x,y,p[t[0]].y],[p[t[1]].x,y,p[t[1]].y],[p[t[2]].x,y,p[t[2]].y],C[g[0]])}
    const m=new T.Mesh(geo(b),mG);m.frustumCulled=false;scene.add(m)}
  const woods=D.green.filter(g=>g[0]===1||g[0]===0).map(g=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=1;i<g.length;i+=2){a=Math.min(a,g[i]/10);c=Math.max(c,g[i]/10);b=Math.min(b,g[i+1]/10);d=Math.max(d,g[i+1]/10)}return{g,w:g[0],a,b,c,d}});
  const inside=(g,x,z)=>{let r=false;for(let i=1,j=g.length-2;i<g.length;j=i,i+=2){const xi=g[i]/10,zi=g[i+1]/10,xj=g[j]/10,zj=g[j+1]/10;if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)r=!r}return r};
  // ---- плитки
  const tile=new Map(),key=(x,z)=>Math.floor(x/TS)+','+Math.floor(z/TS),tl=k=>tile.get(k)||tile.set(k,{L:[],B:[],R:[],P:[]}).get(k);
  for(const l of W.links){const m=W.at(l,l.len/2);tl(key(m[0],m[1])).L.push(l)}
  for(const b of D.blds)tl(key(b[1]/10,b[2]/10)).B.push(b);
  for(const r of D.rails){for(let i=5;i<r.length;i+=3){const a=[r[i-3]/10,r[i-2]/10,r[i-1]/10],b=[r[i]/10,r[i+1]/10,r[i+2]/10];tl(key((a[0]+b[0])/2,(a[1]+b[1])/2)).R.push([r[0],r[1],a,b])}}
  for(let i=0;i<D.lamps.length;i+=2)tl(key(D.lamps[i]/10,D.lamps[i+1]/10)).P.push([D.lamps[i]/10,D.lamps[i+1]/10]);
  // ---- форма перехресть: заокруглені кути і місця, де обриваються лінії
  const LS=n=>[...new Set(W.inn[n].concat(W.out[n]).map(e=>e>>1))].map(i=>W.links[i]);
  const shapes=new Map(),cuts=new Map(),ck=(l,e,s)=>l.id*4+e*2+s;
  function shape(n){if(shapes.has(n))return shapes.get(n);const S={c:[],x:false};shapes.set(n,S);const q=W.smooth(n);
    if(q){if(q.t!=='one'){const f=q.t==='split';for(let i=1;i<q.G.length;i++){const A=W.lk(q.G[i-1]),B=W.lk(q.G[i]),m=Math.min(A.len,B.len,160);let s=0;for(;s<m;s+=4){const u=frame(A,f?s:A.len-s),v=frame(B,f?s:B.len-s),a=W.edges(A,f?s:A.len-s)[1],b=W.edges(B,f?s:B.len-s)[0];if((v[0]+v[2]*b-u[0]-u[2]*a)*u[2]+(v[1]+v[3]*b-u[1]-u[3]*a)*u[3]>.5)break}
          cuts.set(ck(A,f?0:1,1),s);cuts.set(ck(B,f?0:1,0),s)}}return S}
    const N=[W.X(n),W.Z(n)],arms=[];for(const l of LS(n))for(const e of l.a===n?(l.b===n?[0,1]:[0]):[1]){const d=Math.min(9,l.len*.6),p=W.at(l,e?l.len-d:d),L=hyp(p[0]-N[0],p[1]-N[1])||1,u=[(p[0]-N[0])/L,(p[1]-N[1])/L],ed=W.edges(l,e?l.len:0);arms.push({l,e,u,p:[-u[1],u[0]],plus:e?-ed[0]:ed[1],minus:e?ed[1]:-ed[0],a:Math.atan2(u[1],u[0])})}
    S.x=arms.length>2;if(arms.length<2)return S;arms.sort((a,b)=>a.a-b.a);
    for(let i=0;i<arms.length;i++){const A=arms[i],B=arms[(i+1)%arms.length];let g=B.a-A.a;if(i===arms.length-1)g+=2*Math.PI;if(g>2.75||g<.09)continue;
      const ax=N[0]+A.p[0]*A.plus,az=N[1]+A.p[1]*A.plus,bx=N[0]-B.p[0]*B.minus,bz=N[1]-B.p[1]*B.minus,cr=A.u[0]*B.u[1]-A.u[1]*B.u[0],ta=((bx-ax)*B.u[1]-(bz-az)*B.u[0])/cr,tb=((bx-ax)*A.u[1]-(bz-az)*A.u[0])/cr;
      const big=Math.min(A.l.w.c,B.l.w.c)<4,r=g<.6?2:big?8:5.5,c=Math.min(r/Math.tan(g/2),14),sa=clamp(ta+c,0,A.l.len*.85),sb=clamp(tb+c,0,B.l.len*.85);
      cuts.set(ck(A.l,A.e,A.e?0:1),sa);cuts.set(ck(B.l,B.e,B.e?1:0),sb);if(ta<-3||tb<-3||ta>60||tb>60)continue;
      const I=[ax+A.u[0]*ta,az+A.u[1]*ta],pt=(l,e,s,sd)=>{const f=frame(l,e?l.len-s:s),o=W.edges(l,e?l.len-s:s)[sd];return[f[0]+f[2]*o,f[1]+f[3]*o]};
      const oa=A.p,ob=[-B.p[0],-B.p[1]],h=g/2,m=[A.u[0]+B.u[0],A.u[1]+B.u[1]],ml=hyp(...m)||1;S.c.push({I,A:pt(A.l,A.e,sa,A.e?0:1),B:pt(B.l,B.e,sb,B.e?1:0),oa,ob,out:[m[0]/ml/Math.sin(h),m[1]/ml/Math.sin(h)],y:W.H[n]?W.hAt(A.l,A.e?A.l.len:0):0,c:Math.min(A.l.w.c,B.l.w.c),walk:walk(A.l)&&walk(B.l),line:!walk(A.l)&&!walk(B.l)&&big,g})}
    return S}
  const walk=l=>l.w.c>=2&&l.w.c<=6&&!l.w.link&&W.lim(l.w)<=60&&l.w.lv===0;
  const cutOf=(l,e,s)=>{shape(e?l.b:l.a);return cuts.get(ck(l,e,s))||0};
  function frame(l,s){const p=W.at(l,s);let dx,dz;const c=l.cum,i=(()=>{let lo=0,hi=c.length-1;while(hi-lo>1){const m=lo+hi>>1;c[m]<=s?lo=m:hi=m}return lo})();
    const P=l.pts,sg=(k)=>{const a=P[k],b=P[k+1],d=hyp(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/d,(b[1]-a[1])/d]},nt=k=>{if(k===0)return l.ta||sg(0);if(k===P.length-1)return l.tb||sg(k-1);const a=sg(k-1),b=sg(k),m=hyp(a[0]+b[0],a[1]+b[1])||1;return[(a[0]+b[0])/m,(a[1]+b[1])/m]};
    const t=clamp((s-c[i])/((c[i+1]-c[i])||1),0,1),a=nt(i),b=nt(i+1);dx=a[0]+(b[0]-a[0])*t;dz=a[1]+(b[1]-a[1])*t;const d=hyp(dx,dz)||1;dx/=d;dz/=d;return[p[0],p[1],-dz,dx,W.hAt(l,s),dx,dz]}
  const K={fast:hex('#666d78'),city:hex('#787f89'),small:hex('#8b9199'),shoulder:hex('#7f868f'),curb:hex('#f1efe8'),walk:hex('#cfccc0'),line:hex('#ffffff'),grass:hex('#b9cf9b'),conc:hex('#c9ccce'),rail:hex('#eceff1'),dark:hex('#9aa1a6'),bal:hex('#b7b0a4'),steel:hex('#6d747b'),red:hex('#d8352c')};
  function roads(ls,R){const g=buf(),r=buf(),m=buf();
    for(const l of ls){const w=l.w,fast=w.c<2,ct=w.c,base=w.lv<0?.1:.12+(7-ct)*.02,Y=.33,c=fast?K.fast:ct<6?K.city:K.small,wk=walk(l),br=w.lv>0;
      const S=new Set([0,l.len]);l.cum.forEach(v=>S.add(v));const up=W.H[l.a]>0||W.H[l.b]>0||br,st=up?7:l.sa||l.sb?10:30;for(let s=st;s<l.len;s+=st)S.add(s);if(l.growL||l.growR)for(let s=4;s<46&&s<l.len;s+=5)S.add(s);if(l.shrL||l.shrR)for(let s=4;s<46&&s<l.len;s+=5)S.add(l.len-s);
      const cu=[[cutOf(l,0,0),cutOf(l,1,0)],[cutOf(l,0,1),cutOf(l,1,1)]];for(const[a,b]of cu){if(a<l.len)S.add(a);if(b<l.len)S.add(l.len-b)}
      const ss=[...S].sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>.05),F=ss.map(s=>frame(l,s)),E=ss.map(s=>W.edges(l,s)),at=(f,o,y)=>[f[0]+f[2]*o,f[4]+y,f[1]+f[3]*o];
      const sR=fast&&!w.link?2.7:fast||ct<4&&!wk?.7:.25,sL=fast&&!w.link?1:fast||ct<4&&!wk?.6:.25,line=!wk&&(ct<4||W.lim(w)>60);
      for(let i=1;i<ss.length;i++){const A=F[i-1],B=F[i],a=E[i-1],b=E[i],s0=ss[i-1],s1=ss[i];
        if(!wk)quad(r,at(A,a[0]-sL,base-.03),at(B,b[0]-sL,base-.03),at(B,b[1]+sR,base-.03),at(A,a[1]+sR,base-.03),fast||ct<4?K.shoulder:c);
        quad(r,at(A,a[0],base),at(B,b[0],base),at(B,b[1],base),at(A,a[1],base),c);
        for(const j of[0,1]){const sg=j?1:-1;if(s0<cu[j][0]-.01||s1>l.len-cu[j][1]+.01)continue;
          if(wk){quad(r,at(A,a[j],.07),at(B,b[j],.07),at(B,b[j]+sg*.32,.07),at(A,a[j]+sg*.32,.07),K.curb);if(j||!w.one||w.n1)quad(g,at(A,a[j]+sg*.32,.04),at(B,b[j]+sg*.32,.04),at(B,b[j]+sg*2.5,.04),at(A,a[j]+sg*2.5,.04),K.walk)}
          else if(line){const o=-sg*.14,e=fast?.1:.07;quad(m,at(A,a[j]+o-e,Y),at(B,b[j]+o-e,Y),at(B,b[j]+o+e,Y),at(A,a[j]+o+e,Y),K.line)}}
        const h=Math.max(A[4],B[4]);
        if(h>.3)for(const[o,oo,q]of[[a[0]-sL,b[0]-sL,-1],[a[1]+sR,b[1]+sR,1]]){
          if(br){quad(r,at(A,o,base+.9),at(B,oo,base+.9),at(B,oo,base-1.2),at(A,o,base-1.2),q>0?K.conc:K.rail);quad(r,at(A,o,base+.9),at(B,oo,base+.9),at(B,oo+q*.3,base+.9),at(A,o+q*.3,base+.9),K.rail)}
          else{const f=(p,o)=>[p[0]+p[2]*(o+q*p[4]*1.4),-.25,p[1]+p[3]*(o+q*p[4]*1.4)];quad(g,at(A,o,base-.05),at(B,oo,base-.05),f(B,oo),f(A,o),K.grass)}}
        if(fast&&!w.link&&w.one&&!br)quad(r,at(A,a[0]-1.25,.8),at(B,b[0]-1.25,.8),at(B,b[0]-1.25,.42),at(A,a[0]-1.25,.42),K.rail)}
      if(br)for(let s=14;s<l.len-6;s+=30){const f=frame(l,s),e=W.edges(l,s);if(f[4]<4)continue;for(const o of l.n>1?[e[0]+1.6,e[1]-1.6]:[(e[0]+e[1])/2]){const t=.7,q=(u,v,y)=>[f[0]+f[2]*(o+u)+f[5]*v,y,f[1]+f[3]*(o+u)+f[6]*v],P=[[-t,-t],[t,-t],[t,t],[-t,t]];for(let i=0;i<4;i++){const a=P[i],b=P[(i+1)%4];quad(r,q(a[0],a[1],f[4]-1),q(b[0],b[1],f[4]-1),q(b[0],b[1],-.25),q(a[0],a[1],-.25),i%2?K.conc:K.dark)}}}
      // лінії між смугами
      const xa=shape(l.a).x,xb=shape(l.b).x,ca=xa?Math.max(cu[0][0],cu[1][0]):0,cb=xb?Math.max(cu[0][1],cu[1][1])+.6:0,dv=w.one?-1:w.nb;l.cb=cb;l.ca=ca;
      if(ct<7&&l.n>1&&!(ct===6&&l.n<3&&W.lim(w)<40))for(let k=1;k<l.n;k++){const mid=k===dv,dbl=mid&&l.n>2,on=fast?6:3.2,off=fast?11:4.8;
        for(let s=ca;s<l.len-cb-.5;){const sol=(cb&&s>l.len-cb-26)||dbl,e=Math.min(l.len-cb,s+(sol?6:on)),A=frame(l,s),B=frame(l,e),a=W.edges(l,s),b=W.edges(l,e),o=a[2]+k*l.W,q=b[2]+k*l.W;
          if(o>a[0]+.9&&o<a[1]-.9&&q>b[0]+.9&&q<b[1]-.9){const t=fast?.1:.075;for(const d of dbl?[-.15,.15]:[0])quad(m,at(A,o+d-t,Y),at(B,q+d-t,Y),at(B,q+d+t,Y),at(A,o+d+t,Y),K.line)}
          s=sol?e+.001:e+off}}
      // стрілки на асфальті
      for(const e of w.one?[l.id*2]:[l.id*2,l.id*2+1]){const t=W.turnStr(e);if(!t)continue;const c0=e&1?ca:cb;for(const d of[9,40]){if(l.len<c0+d+6)continue;t.split('|').forEach((tk,i)=>{if(!tk||tk==='none')return;const s=l.len-c0-d,p=W.atE(e,s),o=W.laneOff(e,i,s),h=W.hAt(l,e&1?l.len-s:s)+Y,cx=p[0]-p[3]*o,cz=p[1]+p[2]*o,q=(a,f)=>[cx-p[3]*a+p[2]*f,h,cz+p[2]*a+p[3]*f];
          for(const u of tk.split(';')){const L=/left/.test(u)?-1:1,sl=/slight|merge/.test(u),th=/through/.test(u);
            quad(m,q(-.11,-2.6),q(.11,-2.6),q(.11,th?1.6:.4),q(-.11,th?1.6:.4),K.line);
            if(th)tri(m,q(-.42,1.5),q(.42,1.5),q(0,3.3),K.line);else if(sl){quad(m,q(-.11,.2),q(.11,.2),q(L*.7+.11,1.5),q(L*.7-.11,1.5),K.line);tri(m,q(L*.3,1.75),q(L*1.02,1.1),q(L*1.12,2.7),K.line)}else if(/left|right/.test(u)){quad(m,q(0,.05),q(0,.4),q(L*.65,.4),q(L*.65,.05),K.line);tri(m,q(L*.6,-.55),q(L*.6,1),q(L*1.4,.22),K.line)}}})}}
      // зебри, стоп-лінії, лежачі поліцейські
      for(const[s,t,f]of l.f){const F0=frame(l,s),e=W.edges(l,s),q=(o,d,y=Y)=>[F0[0]+F0[2]*o+F0[5]*d,F0[4]+y,F0[1]+F0[3]*o+F0[6]*d];
        if(t===2&&ct<7){for(let o=e[0]+.35;o<e[1]-.3;o+=1)quad(m,q(o,-1.9),q(o+.5,-1.9),q(o+.5,1.9),q(o,1.9),K.line);if(f||wk)for(const[sg,on]of[[-1,1],[1,!w.one]])if(on||w.one&&sg<0){const a=sg<0?(w.one?e[0]:e[2]+w.nb*l.W):e[0],b=sg<0?e[1]:e[2]+w.nb*l.W;if(f)quad(m,q(a+.15,sg*3.4),q(b-.15,sg*3.4),q(b-.15,sg*3.8),q(a+.15,sg*3.8),K.line)}}
        else if(t===5)for(let o=e[0]+.2,i=0;o<e[1]-.3;o+=.6,i++)quad(m,q(o,-.7,Y+.03),q(o+.6,-.7,Y+.03),q(o+.6,.7,Y+.03),q(o,.7,Y+.03),i%2?K.line:hex('#d8544a'));
        else if(t===3||t===4){const rv=f<0,a=w.one?e[0]:rv?e[0]:e[2]+w.nb*l.W,b=w.one?e[1]:rv?e[2]+w.nb*l.W:e[1];if(t===3)quad(m,q(a+.1,-.25),q(b-.1,-.25),q(b-.1,.25),q(a+.1,.25),K.line);else for(let o=a+.2;o<b-.4;o+=1)tri(m,q(o,rv?-.35:.35),q(o+.7,rv?-.35:.35),q(o+.35,rv?.45:-.45),K.line)}}
      // кути перехресть
      for(const[n,e]of[[l.a,0],[l.b,1]]){const S=shape(n);if(W.smooth(n))continue;const x=W.X(n),z=W.Z(n),y=W.hAt(l,e?l.len:0)+base-.006,rd=Math.min(...LS(n).map(q=>q.n*q.W/2));if(S.x||!l.w.one)for(let i=0;i<22;i++){const a=i/22*6.2832,b=(i+1)/22*6.2832;tri(r,[x,y,z],[x+Math.cos(a)*rd,y,z+Math.sin(a)*rd],[x+Math.cos(b)*rd,y,z+Math.sin(b)*rd],c)}
        if(S.done)continue;S.done=0;for(const k of S.c){if(k.d===tid)continue;k.d=tid;const cc=k.c<2?K.fast:k.c<6?K.city:K.small,y=k.y+.12+(7-k.c)*.02-.004,cv=(o,t)=>{const a=[k.A[0]+k.oa[0]*o,k.A[1]+k.oa[1]*o],b=[k.B[0]+k.ob[0]*o,k.B[1]+k.ob[1]*o],i=[k.I[0]+k.out[0]*o,k.I[1]+k.out[1]*o],u=1-t;return[u*u*a[0]+2*u*t*i[0]+t*t*b[0],u*u*a[1]+2*u*t*i[1]+t*t*b[1]]},v=(p,y)=>[p[0],y,p[1]];
          for(let i=0;i<8;i++){const a=cv(0,i/8),b=cv(0,(i+1)/8);tri(r,[k.I[0],y,k.I[1]],v(a,y),v(b,y),cc);if(k.walk){quad(r,v(a,.07),v(b,.07),v(cv(.32,(i+1)/8),.07),v(cv(.32,i/8),.07),K.curb);quad(g,v(cv(.32,i/8),.04),v(cv(.32,(i+1)/8),.04),v(cv(2.5,(i+1)/8),.04),v(cv(2.5,i/8),.04),K.walk)}
            else if(k.line)quad(m,v(cv(-.2,i/8),k.y+Y),v(cv(-.2,(i+1)/8),k.y+Y),v(cv(-.06,(i+1)/8),k.y+Y),v(cv(-.06,i/8),k.y+Y),K.line)}}}
    }
    // рейки
    for(const[k,br,a,b]of R){const L=hyp(b[0]-a[0],b[1]-a[1]);if(L<.2)continue;const dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,q=(p,o,y)=>[p[0]-dz*o,p[2]+y,p[1]+dx*o],y=.29;if(k!==1){quad(g,q(a,-1.7,.02),q(b,-1.7,.02),q(b,1.7,.02),q(a,1.7,.02),K.bal);if(a[2]>.4||b[2]>.4)for(const s of[-1,1]){if(br)quad(r,q(a,s*2,.6),q(b,s*2,.6),q(b,s*2,-1.1),q(a,s*2,-1.1),K.steel);else quad(g,q(a,s*1.7,0),q(b,s*1.7,0),[b[0]-dz*s*(1.7+b[2]*1.4),-.25,b[1]+dx*s*(1.7+b[2]*1.4)],[a[0]-dz*s*(1.7+a[2]*1.4),-.25,a[1]+dx*s*(1.7+a[2]*1.4)],K.grass)}
        if(L<400)for(let s=.4;s<L;s+=1.6){const p=[a[0]+dx*s,a[1]+dz*s,a[2]+(b[2]-a[2])*s/L];quad(g,[p[0]-dz*-1.25-dx*.13,p[2]+.06,p[1]+dx*-1.25-dz*.13],[p[0]-dz*1.25-dx*.13,p[2]+.06,p[1]+dx*1.25-dz*.13],[p[0]-dz*1.25+dx*.13,p[2]+.06,p[1]+dx*1.25+dz*.13],[p[0]-dz*-1.25+dx*.13,p[2]+.06,p[1]+dx*-1.25+dz*.13],K.dark)}}
      for(const s of[-.72,.72])quad(m,q(a,s-.06,y),q(b,s-.06,y),q(b,s+.06,y),q(a,s+.06,y),K.steel)}
    return[[g,mG],[r,mR],[m,mM]].filter(q=>q[0].p.length).map(([b,mt])=>new T.Mesh(geo(b),mt))}
  let tid=0;
  // ---- будинки
  const bU={uClip:{value:60},uFog:{value:new T.Color()},uTint:{value:new T.Color()},uN:{value:0},uF:{value:new T.Vector2(480,1500)}};
  const bm=new T.ShaderMaterial({uniforms:bU,vertexShader:`attribute vec3 color;attribute vec2 w;varying vec3 vC;varying vec2 vW;varying float vL;varying float vD;uniform float uClip;
    void main(){vec3 p=position;vec4 a=viewMatrix*vec4(p.x,0.,p.z,1.);float k=smoothstep(uClip,uClip+45.,-a.z);p.y=min(p.y,mix(4.,p.y,k));vec4 mv=viewMatrix*vec4(p,1.);vD=-mv.z;vC=color;vW=w;
    vL=w.x<-.5?1.05:.80+.2*dot(normal,normalize(vec3(-.55,.0,.6)));gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`varying vec3 vC;varying vec2 vW;varying float vL;varying float vD;uniform vec3 uFog;uniform vec3 uTint;uniform float uN;uniform vec2 uF;
    float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
    void main(){vec3 c=vC*vL;if(vW.x>-.5){vec2 q=vec2(vW.x/2.9,(vW.y-.5)/3.);vec2 f=fract(q),i=floor(q);float e=clamp(vD/1500.,.02,.5);
      float win=smoothstep(.24-e,.24+e,f.x)*smoothstep(.24-e,.24+e,1.-f.x)*smoothstep(.3-e,.3+e,f.y)*smoothstep(.18-e,.18+e,1.-f.y)*step(0.,q.y)*(1.-smoothstep(260.,560.,vD));
      c=mix(c,vec3(.50,.60,.70)*vL,win*.62*(1.-uN));c*=mix(.80,1.,smoothstep(0.,5.,vW.y));c*=mix(vec3(1.),uTint,uN);c=mix(c,vec3(1.,.80,.46),win*uN*step(.62,h(i+floor(vC.xy*97.)))*.85);}
      else c*=mix(vec3(1.),uTint*1.12,uN);
      gl_FragColor=vec4(mix(c,uFog,smoothstep(uF.x,uF.y,vD)),1.);}`,side:T.DoubleSide});
  const BC=['#efe9dd','#e8dfd0','#f3f0ea','#e2ddd4','#ecd6c4','#e6e4df','#dfe3e6','#e9d9b9','#e3c9b8'].map(hex),SX=.5,SZ=-.46;
  function houses(B){const p=[],n=[],c=[],w=[],s=buf(),sc=hex('#c4c5b4');const v=(x,y,z,a,b,k,u,h)=>{p.push(x,y,z);n.push(a,0,b);c.push(...k);w.push(u,h)};
    for(const b of B){const H=b[0]/10,P=[[b[1]/10,b[2]/10]];for(let i=3;i<b.length;i+=2){const q=P[P.length-1];P.push([q[0]+b[i]/10,q[1]+b[i+1]/10])}const k=BC[Math.abs(b[1]*7+b[2])%BC.length],rf=k.map(x=>Math.min(1,x*.93+.02)),N=P.length,sh=Math.min(H,22);let u=0;
      for(let i=0;i<N;i++){const a=P[i],q=P[(i+1)%N],L=hyp(q[0]-a[0],q[1]-a[1])||1,nx=(q[1]-a[1])/L,nz=-(q[0]-a[0])/L;v(a[0],-.25,a[1],nx,nz,k,u,0);v(q[0],-.25,q[1],nx,nz,k,u+L,0);v(q[0],H,q[1],nx,nz,k,u+L,H);v(a[0],-.25,a[1],nx,nz,k,u,0);v(q[0],H,q[1],nx,nz,k,u+L,H);v(a[0],H,a[1],nx,nz,k,u,H);u+=L;
        quad(s,[a[0],-.1,a[1]],[q[0],-.1,q[1]],[q[0]+SX*sh,-.1,q[1]+SZ*sh],[a[0]+SX*sh,-.1,a[1]+SZ*sh],sc)}
      let f;try{f=T.ShapeUtils.triangulateShape(P.map(q=>new T.Vector2(q[0],q[1])),[])}catch(e){continue}for(const t of f){for(const i of t)v(P[i][0],H,P[i][1],0,0,rf,-1,H);tri(s,...t.map(i=>[P[i][0]+SX*sh,-.1,P[i][1]+SZ*sh]),sc)}}
    if(!p.length)return[];const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('w',new T.Float32BufferAttribute(w,2));return[new T.Mesh(g,bm),new T.Mesh(geo(s),mG)]}
  // ---- дерева, ліхтарі, знаки
  const merge=a=>{const p=[],n=[];for(let g of a){if(g.index)g=g.toNonIndexed();p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array)}const r=new T.BufferGeometry();r.setAttribute('position',new T.Float32BufferAttribute(p,3));r.setAttribute('normal',new T.Float32BufferAttribute(n,3));return r};
  const ball=(r,x,y,z,s=1)=>{const g=new T.IcosahedronGeometry(r,1);g.scale(1,s,1);g.translate(x,y,z);return g},cone=(r,h,y)=>{const g=new T.ConeGeometry(r,h,9);g.translate(0,y,0);return g};
  const tg=[merge([ball(1,0,2.3,0,1.05),ball(.72,.62,1.75,.25),ball(.7,-.55,1.8,-.35),ball(.62,.05,3.05,.1)]),merge([cone(1.05,1.9,1.45),cone(.82,1.6,2.45),cone(.55,1.3,3.3)])],tk=new T.CylinderGeometry(.12,.16,1.6,6);tk.translate(0,.7,0);
  const tm=new T.MeshLambertMaterial({color:'#fff'}),km=new T.MeshLambertMaterial({color:'#8a7461'}),TC=[['#86b266','#93bd70','#7aa75f','#a0c47a'],['#5f9468','#6b9f70','#568a62']].map(a=>a.map(c=>new T.Color(c)));
  const pg=new T.BoxGeometry(1,1,1);pg.translate(0,.5,0);const pm=new T.MeshLambertMaterial({color:'#fff'}),glowM=new T.MeshBasicMaterial({color:'#ffd08a',transparent:true,opacity:.34,blending:T.AdditiveBlending,depthWrite:false}),headM=new T.MeshBasicMaterial({color:'#fff'});
  {const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.4,'#777');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,64,64);glowM.map=new T.CanvasTexture(c)}
  const gl=new T.PlaneGeometry(1,1);gl.rotateX(-Math.PI/2);const shM=new T.MeshBasicMaterial({color:'#c4c5b4'}),shG=new T.CircleGeometry(1,12);shG.rotateX(-Math.PI/2);
  const sign=(d)=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');d(x);const t=new T.CanvasTexture(c);return new T.MeshBasicMaterial({map:t,transparent:true,alphaTest:.4,side:T.DoubleSide})};
  const poly=(x,n,r,a0,f)=>{x.beginPath();for(let i=0;i<n;i++){const a=a0+i/n*6.2832;x.lineTo(64+Math.cos(a)*r,64+Math.sin(a)*r)}x.closePath();x.fillStyle=f;x.fill()};
  const SG={3:sign(x=>{poly(x,8,62,.3927,'#fff');poly(x,8,57,.3927,'#cf2027');x.fillStyle='#fff';x.font='800 40px Overpass,Arial';x.textAlign='center';x.fillText('STOP',64,79)}),4:sign(x=>{poly(x,3,63,1.5708,'#cf2027');poly(x,3,38,1.5708,'#ffd93b')}),1:sign(x=>{x.lineWidth=20;x.strokeStyle='#cf2027';for(const w of[1,0]){x.lineWidth=w?24:14;x.strokeStyle=w?'#cf2027':'#fff';x.beginPath();x.moveTo(8,36);x.lineTo(120,92);x.moveTo(120,36);x.lineTo(8,92);x.stroke()}})},sgG=new T.PlaneGeometry(1,1);
  const M4=new T.Matrix4(),Q=new T.Quaternion(),UP=new T.Vector3(0,1,0),V3=(x,y,z)=>new T.Vector3(x,y,z);
  const inst=(g,m,a)=>{if(!a.length)return null;const i=new T.InstancedMesh(g,m,a.length);a.forEach((t,k)=>{Q.setFromAxisAngle(UP,t[6]||0);i.setMatrixAt(k,M4.compose(V3(t[0],t[1],t[2]),Q,V3(t[3],t[4],t[5])));if(t[7])i.setColorAt(k,t[7])});i.frustumCulled=false;return i};
  const rnd=s=>()=>(s=Math.imul(s^s>>>15,1|s),s^=s+Math.imul(s^s>>>7,61|s),((s^s>>>14)>>>0)/4294967296),C3=c=>new T.Color(c),GR=C3('#7a828a'),WH=C3('#ffffff'),RD=C3('#e0423a'),YL=C3('#f0b93a'),GN=C3('#43b45c'),BK=C3('#2a3036');
  function build(k){tid++;const t=tile.get(k),g=new T.Group();if(!t)return g;const[tx,tz]=k.split(',').map(Number),x0=tx*TS,z0=tz*TS,R=rnd(tx*7919+tz*104729+5),add=m=>m&&g.add(m);
    roads(t.L,t.R).forEach(add);houses(t.B).forEach(add);
    const ar=[],bb=[];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const o=tile.get((tx+i)+','+(tz+j));if(o){ar.push(...o.L);bb.push(...o.B)}}
    const free=(x,z,pad)=>{for(const l of ar){const w=l.n*l.W/2+pad;const m=l.pts;for(let i=1;i<m.length;i++){const a=m[i-1],b=m[i];if(Math.min(a[0],b[0])-w>x||Math.max(a[0],b[0])+w<x||Math.min(a[1],b[1])-w>z||Math.max(a[1],b[1])+w<z)continue;const dx=b[0]-a[0],dz=b[1]-a[1],u=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);if(hyp(a[0]+dx*u-x,a[1]+dz*u-z)<w)return false}}for(const q of t.R){const a=q[2],b=q[3],dx=b[0]-a[0],dz=b[1]-a[1],u=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);if(hyp(a[0]+dx*u-x,a[1]+dz*u-z)<4)return false}return true};
    const inB=(x,z)=>{for(const b of bb){let px=b[1]/10,pz=b[2]/10;if(Math.abs(px-x)>90||Math.abs(pz-z)>90)continue;let a=px,c=px,d=pz,e=pz;for(let i=3;i<b.length;i+=2){px+=b[i]/10;pz+=b[i+1]/10;a=Math.min(a,px);c=Math.max(c,px);d=Math.min(d,pz);e=Math.max(e,pz)}if(x>a-2.2&&x<c+2.2&&z>d-2.2&&z<e+2.2)return true}return false};
    const tr=[[],[]],tr2=[],ts=[],tree=(x,z,r,c)=>{const h=r*(1+R()*.3),a=R()*6;tr[c].push([x,-.25,z,r,h,r,a,TC[c][R()*TC[c].length|0]]);tr2.push([x,-.25,z,r,r,r]);ts.push([x+SX*r*2,-.09,z+SZ*r*2,r*1.25,1,r*1.25])};
    for(const w of woods){if(w.a>x0+TS||w.c<x0||w.b>z0+TS||w.d<z0)continue;const N=w.w?200:46;for(let i=0;i<N;i++){const x=x0+R()*TS,z=z0+R()*TS;if(x>w.a&&x<w.c&&z>w.b&&z<w.d&&inside(w.g,x,z)&&free(x,z,6)&&!inB(x,z))tree(x,z,w.w?2.1+R()*1.3:1.7+R()*.9,w.w&&R()<.45?1:0)}}
    for(const l of t.L)if(l.w.c<6&&!l.w.link&&l.w.lv===0)for(let s=9+R()*10;s<l.len-9;s+=17+R()*20){const f=frame(l,s);if(f[4]>.3)continue;const e=W.edges(l,s),sg=l.w.one?1:R()<.5?-1:1,o=sg>0?e[1]+4.4+R()*3:e[0]-4.4-R()*3,x=f[0]+f[2]*o,z=f[1]+f[3]*o;if(free(x,z,3.6)&&!inB(x,z))tree(x,z,1.45+R()*.8,0)}
    add(inst(tg[0],tm,tr[0]));add(inst(tg[1],tm,tr[1]));add(inst(tk,km,tr2));add(inst(shG,shM,ts));
    const po=[],hd=[],gw=[];for(const[x,z]of t.P){po.push([x,-.2,z,.13,7,.13,0,GR]);hd.push([x,6.75,z,.55,.14,.55,0]);gw.push([x,.42,z,17,1,17])}
    const sgn={1:[],3:[],4:[]};
    for(const l of t.L)for(const[s,ty,f]of l.f){const F=frame(l,s),e=W.edges(l,s),rv=f<0,put=(o,d)=>[F[0]+F[2]*o+F[5]*d,F[4],F[1]+F[3]*o+F[6]*d],a=Math.atan2(F[5],F[6]);
      if(ty===9){for(const sd of l.w.one?[1]:[1,-1]){const o=sd>0?e[1]+1:e[0]-1,[x,y,z]=put(o,0),u=-sd;po.push([x,y-.2,z,.15,3.3,.15,a,GR],[x,y+2.9,z,.46,1.35,.32,a,BK]);[RD,YL,GN].forEach((c,i)=>po.push([x+F[5]*u*.18,y+3.82-i*.42,z+F[6]*u*.18,.27,.27,.08,a,c]))}}
      else if((ty===3||ty===4)&&f){const o=rv?e[0]-1.1:e[1]+1.1,[x,y,z]=put(o,0);po.push([x,y-.2,z,.08,2.4,.08,a,GR]);sgn[ty].push([x-F[5]*(rv?-.08:.08),y+2.6,z-F[6]*(rv?-.08:.08),.95,.95,1,a+(rv?0:Math.PI)])}
      else if(ty===1){for(const sd of[1,-1]){const o=sd>0?e[1]+1.2:e[0]-1.2,[x,y,z]=put(o,-sd*5);po.push([x,y-.2,z,.1,3,.1,a,GR]);sgn[1].push([x,y+3,z,1.5,1.5,1,a]);if(f===1){po.push([x,y-.2,z+.0,.5,1.1,.5,a,YL]);const up=[x-F[2]*sd*.1,y+.8,z-F[3]*sd*.1];for(let i=0;i<8;i++)po.push([up[0]-F[2]*sd*i*.16,up[1]+i*.62,up[2]-F[3]*sd*i*.16,.12,.62,.12,a,i%2?RD:WH])}}}}
    add(inst(pg,pm,po));add(inst(pg,headM,hd));const gg=inst(gl,glowM,gw);if(gg){gg.visible=night;gg.userData.g=1;gg.renderOrder=6;g.add(gg)}
    for(const i in sgn)add(inst(sgG,SG[i],sgn[i]));return g}
  const live=new Map();let night=false;
  function tiles(x,z,dx,dz,max){const want=[],cx=Math.floor(x/TS),cz=Math.floor(z/TS);for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){const mx=(cx+i+.5)*TS-x,mz=(cz+j+.5)*TS-z,f=mx*dx+mz*dz,d=hyp(mx,mz);if(d<1500&&f>-520&&(d<620||f/d>.5))want.push([d-(f>0?60:0),(cx+i)+','+(cz+j)])}
    want.sort((a,b)=>a[0]-b[0]);let n=0;for(const[,k]of want)if(!live.has(k)&&n++<max){const g=build(k);live.set(k,g);scene.add(g)}
    if(live.size>90){const s=new Set(want.map(w=>w[1]));for(const[k,g]of live)if(!s.has(k)){scene.remove(g);g.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.geometry)o.geometry.dispose()});live.delete(k)}}}
  // ---- машина: гладкий кузов з перерізів
  const car=new T.Group(),beam=new T.Mesh();{
    const loft=(S,N=28)=>{const p=[],ix=[];S.forEach(([z,w,a,b,n,tp=0])=>{for(let i=0;i<N;i++){const t=i/N*6.2832,c=Math.cos(t),s=Math.sin(t),x=Math.sign(c)*Math.abs(c)**(2/n),y=Math.sign(s)*Math.abs(s)**(2/n);p.push(x*w*(1-tp*(y+1)/2),(a+b)/2+y*(b-a)/2,z)}});const M=S.length;for(let i=0;i<M-1;i++)for(let j=0;j<N;j++){const a=i*N+j,b=i*N+(j+1)%N,c=a+N,d=b+N;ix.push(a,b,c,b,d,c)}for(const e of[0,M-1]){const c=p.length/3;p.push(0,(S[e][2]+S[e][3])/2,S[e][0]);for(let j=0;j<N;j++){const a=e*N+j,b=e*N+(j+1)%N;e?ix.push(a,b,c):ix.push(b,a,c)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g};
    const wh=new T.MeshPhongMaterial({color:'#f7f9fb',shininess:70,specular:'#777f88',side:T.DoubleSide}),gs=new T.MeshPhongMaterial({color:'#1d2732',shininess:140,specular:'#9fb4c8',side:T.DoubleSide}),bk=new T.MeshLambertMaterial({color:'#20252b'}),rd=new T.MeshBasicMaterial({color:'#f0322a'}),lt=new T.MeshBasicMaterial({color:'#fff8e2'}),M=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);car.add(o);return o};
    M(loft([[-2.32,.72,.52,.92,3],[-2.24,.88,.4,1.08,4],[-2,.94,.34,1.14,5],[-1.2,.96,.32,1.14,5],[0,.96,.32,1.1,5],[1,.95,.32,1.06,5],[1.75,.93,.34,.98,4.5],[2.12,.86,.38,.86,4],[2.3,.66,.46,.74,3]]),wh);
    M(loft([[-2.1,.72,1,1.14,4,.1],[-1.86,.8,1,1.5,4,.2],[-1.4,.82,1,1.64,4,.22],[-.4,.83,1,1.68,4,.22],[.35,.82,1,1.6,4,.22],[1,.79,1,1.28,4,.16],[1.3,.74,1,1.1,3,.1]]),gs);
    M(loft([[-1.95,.56,1.5,1.58,4],[-1.5,.62,1.6,1.7,4],[-.4,.63,1.64,1.74,4],[.2,.6,1.6,1.7,4],[.42,.52,1.56,1.62,4]]),wh);
    for(const s of[-1,1]){for(const z of[-1.42,1.42]){const w=M(new T.CylinderGeometry(.37,.37,.26,22),bk,s*.86,.37,z);w.rotation.z=Math.PI/2}M(new T.BoxGeometry(.44,.13,.1),rd,s*.62,.93,-2.24);M(new T.BoxGeometry(.4,.13,.1),lt,s*.62,.74,2.16);M(loft([[-.12,.06,0,.14,3],[0,.12,-.02,.18,3],[.14,.05,.02,.13,3]],12),wh,s*1.03,1.08,.72)}
    M(new T.BoxGeometry(1,.035,.06),rd,0,.95,-2.27);M(new T.BoxGeometry(.52,.13,.03),new T.MeshBasicMaterial({color:'#e8edf1'}),0,.68,-2.33);
    const tx=(f,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));return new T.CanvasTexture(c)};
    const sh=M(new T.PlaneGeometry(4,6.9),new T.MeshBasicMaterial({map:tx(x=>{const g=x.createRadialGradient(32,32,8,32,32,32);g.addColorStop(0,'rgba(8,14,24,.62)');g.addColorStop(.55,'rgba(8,14,24,.35)');g.addColorStop(1,'rgba(8,14,24,0)');x.fillStyle=g;x.fillRect(0,0,64,64)},64,64),transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.08;
    beam.geometry=new T.PlaneGeometry(13,30);beam.material=new T.MeshBasicMaterial({map:tx(x=>{const g=x.createLinearGradient(0,128,0,0);g.addColorStop(0,'rgba(255,246,214,.34)');g.addColorStop(1,'rgba(255,246,214,0)');x.fillStyle=g;x.beginPath();x.moveTo(26,128);x.lineTo(38,128);x.lineTo(64,0);x.lineTo(0,0);x.fill()},64,128),transparent:true,depthWrite:false,blending:T.AdditiveBlending});beam.rotation.x=-Math.PI/2;beam.rotation.z=Math.PI;beam.position.set(0,.1,17);car.add(beam);
    car.scale.setScalar(1.22);car.traverse(o=>{if(o.isMesh)o.renderOrder=o===beam?0:o===sh?7:8});scene.add(car)}
  // ---- маршрут
  const RC=['#1f7bff','#ffb020','#f4651f','#d3202b','#7d0c14'].map(hex);let rib=[];
  function setRoute(p){rib.forEach(m=>{scene.remove(m);m.geometry.dispose();m.material.dispose()});rib=[];const n=p.P.length;
    for(const[w,y,o,op,dt,wt]of[[1.32,.42,1,.95,1,1],[1.02,.46,2,1,1,0],[1.02,.46,3,.28,0,0]]){const a=new Float32Array(n*6),c=new Float32Array(n*6),I=[];
      for(let i=0;i<n;i++){const u=p.P[Math.max(0,i-1)],v=p.P[Math.min(n-1,i+1)],q=p.P[i];let dx=v[0]-u[0],dz=v[1]-u[1];const d=hyp(dx,dz)||1;dx/=d;dz/=d;a.set([q[0]+dz*w,q[2]+y,q[1]-dx*w,q[0]-dz*w,q[2]+y,q[1]+dx*w],i*6);let k=0;for(const j of p.jams||[])if(p.cum[i]>=j.a&&p.cum[i]<=j.b)k=Math.max(k,j.l);const h=wt?[1,1,1]:RC[k];c.set([...h,...h],i*6);if(i)I.push(2*i-2,2*i-1,2*i,2*i-1,2*i+1,2*i)}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setIndex(I);const k=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:op,depthWrite:false,depthTest:!!dt,side:T.DoubleSide,fog:!!wt}));k.frustumCulled=false;k.renderOrder=o;scene.add(k);rib.push(k)}
    signs(p)}
  // ---- щити над трасою
  let sg=[];
  function signs(p){sg.forEach(s=>{scene.remove(s.g);s.g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material.map){o.material.map.dispose();o.material.dispose()}})});sg=[];
    for(const m of p.man){const lines=m.dst[0],refs=m.dst[1];if(!lines.length||!/exit|keep/.test(m.t))continue;const s=m.s-110;if(s<20)continue;const q=W.pose(p,s),r=W.pose(p,s+3),dx=(r.x-q.x)/3,dz=(r.z-q.z)/3,[e]=p.laneAt(s),l=W.lk(e);
      const c=document.createElement('canvas');c.width=640;c.height=320;const x=c.getContext('2d'),blue=W.lk(p.R[m.i+1]).w.c===0,rr=(a,b,w,h,r)=>{x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()};x.fillStyle=blue?'#1a56a8':'#17784a';rr(4,4,632,312,26);x.fill();x.lineWidth=8;x.strokeStyle='#fff';rr(14,14,612,292,18);x.stroke();
      x.fillStyle='#fff';x.textBaseline='middle';const y=refs.length?72:0;let X=44;x.font='800 50px Overpass, Arial, sans-serif';for(const t of refs){const wd=x.measureText(t).width+30;x.fillStyle='#c62828';rr(X,40,wd,62,8);x.fill();x.fillStyle='#fff';x.fillText(t,X+15,74);X+=wd+16}
      const h=(320-y-40)/lines.length;lines.forEach((t,i)=>{let f=Math.min(66,h-6);x.font='700 '+f+'px Overpass, Arial, sans-serif';while(x.measureText(t).width>420)x.font='700 '+(--f)+'px Overpass, Arial, sans-serif';x.fillText(t,44,y+24+h*(i+.5))});
      const sd=/R$/.test(m.t)?1:-1;x.save();x.translate(545,175);x.rotate(sd*.75);x.lineWidth=26;x.beginPath();x.moveTo(0,78);x.lineTo(0,-30);x.stroke();x.beginPath();x.moveTo(0,-88);x.lineTo(48,-22);x.lineTo(-48,-22);x.fill();x.restore();
      const g=new T.Group(),t=new T.CanvasTexture(c);t.anisotropy=4;const b=new T.Mesh(new T.PlaneGeometry(9.6,4.8),new T.MeshBasicMaterial({map:t,transparent:true}));b.position.y=9.4;b.rotation.y=Math.PI;g.add(b);
      const mt=new T.MeshLambertMaterial({color:'#aeb5bb'}),bx=(w,h,d,X,Y,Z)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),mt);o.position.set(X,Y,Z);g.add(o)},ed=W.edges(l,l.len/2),half=(ed[1]-ed[0])/2+3.4,la=p.P[q.i][4],off=l.w.one?(la+.5)*l.W-l.n*l.W/2:0;bx(half*2,.3,.3,off,8.6,.4);bx(half*2,.3,.3,off,10.2,.4);for(let i=-half+1;i<half;i+=2)bx(.14,1.6,.14,off+i,9.4,.4);bx(.42,10.6,.42,off-half,5.2,.4);bx(.42,10.6,.42,off+half,5.2,.4);
      g.position.set(q.x,q.y,q.z);g.rotation.y=Math.atan2(dx,dz);scene.add(g);sg.push({g,s})}}
  // ---- день / ніч
  let setNight=function(n){night=n;const P=n?NIGHT:DAY;skyU.a.value.set(P.sky);skyU.b.value.set(P.hor);scene.fog.color.set(P.hor);bU.uFog.value.set(P.hor);bU.uTint.value.set('#39455a');bU.uN.value=P.night;gm.color.set(GC).multiply(new T.Color(P.ground));mG.color.set(P.ground);shM.color.set('#c4c5b4').multiply(new T.Color(P.ground));mR.color.set(P.road);mM.color.set(P.mark);tm.color.set(P.tree);km.color.set('#8a7461').multiply(new T.Color(P.tree));pm.color.set(P.prop);headM.color.set(n?'#ffe2ab':'#c9cfd4');hemi.intensity=P.sun[0];sun.intensity=P.sun[1];beam.visible=n;for(const g of live.values())g.children.forEach(o=>{if(o.userData.g)o.visible=n})};
  // ---- камера
  const cs={h:null,v:0,z:1,k:1};let vw=0,vh=0,cy=0,fo=1;
  function size(){const w=canvas.clientWidth,h=canvas.clientHeight;if(w===vw&&h===vh)return;vw=w;vh=h;ren.setPixelRatio(Math.min(devicePixelRatio||1,2));ren.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?64:50;cy=h*(w<h?.7:.72);fo=h/2/Math.tan(cam.fov*Math.PI/360);cam.updateProjectionMatrix()}
  function draw(p,s,sp,shown,dt,off=[0,0],snap){size();const a=W.pose(p,s),b=W.pose(p,Math.min(p.len,s+4)),c=W.pose(p,Math.max(0,s-2)),dx=b.x-c.x,dz=b.z-c.z,hd=Math.atan2(dx,dz),x=a.x+off[0],z=a.z+off[1];
    car.position.set(x,a.y+.36,z);car.rotation.set(0,hd,0);car.rotateX(-Math.atan2(b.y-c.y,hyp(dx,dz)||1));
    const f=W.pose(p,Math.min(p.len,s+30)),ch=Math.atan2(f.x-c.x,f.z-c.z)||hd;if(cs.h==null||snap){cs.h=ch;cs.v=a.v;cs.z=cs.k}cs.h+=norm(ch-cs.h)*Math.min(1,dt*2);cs.v+=(a.v-cs.v)*Math.min(1,dt*.7);cs.z+=(cs.k-cs.z)*Math.min(1,dt*4);
    const k=clamp((cs.v-8)/22,0,1),D=(33+k*13)*cs.z,Y=(24+k*9)*cs.z*(cs.k>1.2?1.25:1),sx=Math.sin(cs.h),sz=Math.cos(cs.h),th=Math.atan2(Y,D)-Math.atan2(cy-vh/2,fo);cam.position.set(x-sx*D,a.y+Y,z-sz*D);cam.lookAt(x-sx*D+sx*100,a.y+Y-Math.tan(th)*100,z-sz*D+sz*100);bU.uClip.value=hyp(D,Y)*.9;sky.position.copy(cam.position);
    const j=W.idx(shown.cum,clamp(sp+3.4,0,shown.len));rib.forEach(m=>m.geometry.setDrawRange(j*6,Math.min(1100,shown.P.length-1-j)*6));
    for(const g of sg)g.g.visible=g.s>sp+5&&g.s<sp+480;tiles(x,z,sx,sz,snap?99:1);ren.render(scene,cam)}
  const wm=[];car.traverse(o=>{if(o.material&&o.material.isMeshPhongMaterial)wm.push(o.material)});const sn=setNight;setNight=n=>{sn(n);wm.forEach(m=>m.emissive.set(n?(m.shininess>100?'#0c1218':'#6d7580'):'#000'))};
  setNight(false);
  return{draw,setRoute,setNight,zoom:k=>{cs.k=k},ren,scene,cam}
}
