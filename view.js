// 3D-сцена. Дороги, перехрестя, будинки, рейки, дерева, машина, маршрут. День і ніч.
function View(canvas,W,D){
  const T=THREE,TS=300,{clamp,sst,norm}=Core,hyp=Math.hypot;
  const ren=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,2,3200);
  const hex=h=>{const c=new T.Color(h);return[c.r,c.g,c.b]};
  const DAY={sky:'#a9cdf0',hor:'#eef3f6',ground:'#ffffff',road:'#ffffff',mark:'#ffffff',tree:'#ffffff',prop:'#ffffff',sun:[.62,.42],night:0};
  const NIGHT={sky:'#060a14',hor:'#1c2536',ground:'#1f2734',road:'#7b8798',mark:'#dfe7f2',tree:'#33424b',prop:'#7f8a99',sun:[.3,.12],night:1};
  scene.fog=new T.Fog('#eef3f6',480,1500);
  const hemi=new T.HemisphereLight('#ffffff','#a8ab98',.66),sun=new T.DirectionalLight('#fff0d8',.5);sun.position.set(-.55,1,.5);scene.add(hemi,sun);
  const mk=o=>new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,...o}),mG=mk(),mR=mk({stencilWrite:true,stencilRef:1,stencilZPass:T.ReplaceStencilOp}),mM=mk();const SOL={stencilWrite:true,stencilRef:1,stencilFunc:T.NotEqualStencilFunc},GLS={stencilWrite:true,stencilRef:1,stencilFunc:T.EqualStencilFunc,transparent:true};
  // небо
  const skyU={a:{value:new T.Color()},b:{value:new T.Color()}},sky=new T.Mesh(new T.SphereGeometry(2600,24,12),new T.ShaderMaterial({uniforms:skyU,side:T.BackSide,depthWrite:false,fog:false,vertexShader:'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 a;uniform vec3 b;varying float h;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(0.,.32,h)),1.);}'}));sky.renderOrder=-9;sky.frustumCulled=false;scene.add(sky);
  // земля з легкою текстурою
  const GC='#ecebe6',gm=new T.MeshBasicMaterial({color:GC}),ground=new T.Mesh(new T.PlaneGeometry(60000,60000),gm);ground.rotation.x=-Math.PI/2;ground.position.y=-.3;ground.renderOrder=-5;scene.add(ground);
  const buf=()=>({p:[],c:[]}),geo=b=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));return g};
  const tri=(b,a,c,d,k)=>{b.p.push(...a,...c,...d);b.c.push(...k,...k,...k)},quad=(b,a,c,d,e,k)=>{tri(b,a,c,d,k);tri(b,a,d,e,k)};
  {const b=buf(),C=[hex('#d3e6c0'),hex('#bcd9a6'),hex('#a5d3ec')];for(const g of D.green){const p=[];for(let i=1;i<g.length;i+=2)p.push(new T.Vector2(g[i]/10,g[i+1]/10));let f;try{f=T.ShapeUtils.triangulateShape(p,[])}catch(e){continue}const y=-.2+g[0]*.03;for(const t of f)tri(b,[p[t[0]].x,y,p[t[0]].y],[p[t[1]].x,y,p[t[1]].y],[p[t[2]].x,y,p[t[2]].y],C[g[0]])}
    const m=new T.Mesh(geo(b),mG);m.frustumCulled=false;m.renderOrder=-4;scene.add(m)}
  const woods=D.green.filter(g=>g[0]===1||g[0]===0).map(g=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=1;i<g.length;i+=2){a=Math.min(a,g[i]/10);c=Math.max(c,g[i]/10);b=Math.min(b,g[i+1]/10);d=Math.max(d,g[i+1]/10)}return{g,w:g[0],a,b,c,d}});
  const inside=(g,x,z)=>{let r=false;for(let i=1,j=g.length-2;i<g.length;j=i,i+=2){const xi=g[i]/10,zi=g[i+1]/10,xj=g[j]/10,zj=g[j+1]/10;if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)r=!r}return r};
  // ---- плитки
  const tile=new Map(),key=(x,z)=>Math.floor(x/TS)+','+Math.floor(z/TS),tl=k=>tile.get(k)||tile.set(k,{L:[],C:[],B:[],R:[],P:[]}).get(k);
  for(const l of W.links){const n=Math.max(1,Math.ceil(l.len/240));for(let i=0;i<n;i++){const a=l.len*i/n,b=l.len*(i+1)/n,m=W.at(l,(a+b)/2),t=tl(key(m[0],m[1]));t.L.push(l);t.C.push([l,a,b])}}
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
    for(let i=0;i<arms.length;i++){const A=arms[i],B=arms[(i+1)%arms.length];let g=B.a-A.a;if(i===arms.length-1)g+=2*Math.PI;
      const pt=(l,e,s,sd)=>{const f=frame(l,e?l.len-s:s),o=W.edges(l,e?l.len-s:s)[sd];return[f[0]+f[2]*o,f[1]+f[3]*o]};
      // майже пряме продовження, але дорога стала ширша чи вужча: плавний клин замість сходинки
      if(g>2.75&&g<3.6){const df=A.plus-B.minus,X=df>0?B:A,s=Math.min(16,Math.abs(df)*4.5,X.l.len*.7);if(Math.abs(df)>.35&&A.l!==B.l){const wa=pt(A.l,A.e,df>0?0:s,A.e?0:1),wb=pt(B.l,B.e,df>0?s:0,B.e?1:0),F=df>0?pt(B.l,B.e,0,B.e?1:0):pt(A.l,A.e,0,A.e?0:1);cuts.set(ck(X.l,X.e,df>0?(X.e?1:0):(X.e?0:1)),s);const dx=wb[0]-wa[0],dz=wb[1]-wa[1],dl=hyp(dx,dz)||1;let o=[dz/dl,-dx/dl];if(o[0]*(wa[0]-N[0])+o[1]*(wa[1]-N[1])<0)o=[-o[0],-o[1]];
          S.c.push({I:[(wa[0]+wb[0])/2,(wa[1]+wb[1])/2],F,A:wa,B:wb,N,oa:o,ob:o,out:o,y:W.H[n]?W.hAt(A.l,A.e?A.l.len:0):0,c:Math.min(A.l.w.c,B.l.w.c),walk:walk(A.l)&&walk(B.l),line:!walk(A.l)&&!walk(B.l)&&Math.min(A.l.w.c,B.l.w.c)<4,g})}continue}
      if(g>2.75||g<.09)continue;
      const ax=N[0]+A.p[0]*A.plus,az=N[1]+A.p[1]*A.plus,bx=N[0]-B.p[0]*B.minus,bz=N[1]-B.p[1]*B.minus,cr=A.u[0]*B.u[1]-A.u[1]*B.u[0],ta=((bx-ax)*B.u[1]-(bz-az)*B.u[0])/cr,tb=((bx-ax)*A.u[1]-(bz-az)*A.u[0])/cr;
      const big=Math.min(A.l.w.c,B.l.w.c)<4,r=g<.6?2:big?8:5.5,c=Math.min(r/Math.tan(g/2),14),sa=clamp(ta+c,0,A.l.len*.85),sb=clamp(tb+c,0,B.l.len*.85);
      cuts.set(ck(A.l,A.e,A.e?0:1),sa);cuts.set(ck(B.l,B.e,B.e?1:0),sb);if(ta<-3||tb<-3||ta>60||tb>60)continue;
      const I=[ax+A.u[0]*ta,az+A.u[1]*ta];
      const oa=A.p,ob=[-B.p[0],-B.p[1]],h=g/2,m=[A.u[0]+B.u[0],A.u[1]+B.u[1]],ml=hyp(...m)||1;S.c.push({I,A:pt(A.l,A.e,sa,A.e?0:1),B:pt(B.l,B.e,sb,B.e?1:0),oa,ob,out:[m[0]/ml/Math.sin(h),m[1]/ml/Math.sin(h)],y:W.H[n]?W.hAt(A.l,A.e?A.l.len:0):0,c:Math.min(A.l.w.c,B.l.w.c),walk:walk(A.l)&&walk(B.l),line:!walk(A.l)&&!walk(B.l)&&big,g})}
    return S}
  const walk=l=>l.w.c>=2&&l.w.c<=6&&!l.w.link&&W.lim(l.w)<=60&&l.w.lv===0;
  const cutOf=(l,e,s)=>{shape(e?l.b:l.a);return cuts.get(ck(l,e,s))||0};
  function frame(l,s){const p=W.at(l,s);let dx,dz;const c=l.cum,i=(()=>{let lo=0,hi=c.length-1;while(hi-lo>1){const m=lo+hi>>1;c[m]<=s?lo=m:hi=m}return lo})();
    const P=l.pts,sg=(k)=>{const a=P[k],b=P[k+1],d=hyp(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/d,(b[1]-a[1])/d]},nt=k=>{if(k===0)return l.ta||sg(0);if(k===P.length-1)return l.tb||sg(k-1);const a=sg(k-1),b=sg(k),m=hyp(a[0]+b[0],a[1]+b[1])||1;return[(a[0]+b[0])/m,(a[1]+b[1])/m]};
    const t=clamp((s-c[i])/((c[i+1]-c[i])||1),0,1),a=nt(i),b=nt(i+1);dx=a[0]+(b[0]-a[0])*t;dz=a[1]+(b[1]-a[1])*t;const d=hyp(dx,dz)||1;dx/=d;dz/=d;return[p[0],p[1],-dz,dx,W.hAt(l,s),dx,dz]}
  const K={fast:hex('#646b77'),city:hex('#666d79'),small:hex('#828993'),shoulder:hex('#747b86'),curb:hex('#ffffff'),walk:hex('#dcdad3'),line:hex('#ffffff'),grass:hex('#cbdfb7'),conc:hex('#c9ccce'),rail:hex('#eceff1'),dark:hex('#9aa1a6'),bal:hex('#b7b0a4'),steel:hex('#6d747b'),red:hex('#d8352c')};
  function roads(ls,R){const g=buf(),r=buf(),m=buf();
    for(const[l,c0_,c1_]of ls){const w=l.w,fast=w.c<2,ct=w.c,base=w.lv<0?.1:.12+(7-ct)*.02,Y=.33,c=fast?K.fast:ct<6?K.city:K.small,wk=walk(l),br=w.lv>0;
      const S=new Set([0,l.len]);l.cum.forEach(v=>S.add(v));const up=W.H[l.a]>0||W.H[l.b]>0||br,st=up?7:l.sa||l.sb?10:30;for(let s=st;s<l.len;s+=st)S.add(s);if(l.growL||l.growR)for(let s=4;s<46&&s<l.len;s+=5)S.add(s);if(l.shrL||l.shrR)for(let s=4;s<46&&s<l.len;s+=5)S.add(l.len-s);
      const cu=[[cutOf(l,0,0),cutOf(l,1,0)],[cutOf(l,0,1),cutOf(l,1,1)]];for(const[a,b]of cu){if(a<l.len)S.add(a);if(b<l.len)S.add(l.len-b)}
      S.add(c0_);S.add(c1_);const inC=s=>s>=c0_&&(s<c1_||c1_===l.len);const ss=[...S].filter(v=>v>=c0_&&v<=c1_).sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>.05||v===c1_),F=ss.map(s=>frame(l,s)),E=ss.map(s=>W.edges(l,s)),at=(f,o,y)=>[f[0]+f[2]*o,f[4]+y,f[1]+f[3]*o];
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
      if(br)for(let s=14;s<l.len-6;s+=30){if(!inC(s))continue;const f=frame(l,s),e=W.edges(l,s);if(f[4]<4)continue;for(const o of l.n>1?[e[0]+1.6,e[1]-1.6]:[(e[0]+e[1])/2]){const t=.7,q=(u,v,y)=>[f[0]+f[2]*(o+u)+f[5]*v,y,f[1]+f[3]*(o+u)+f[6]*v],P=[[-t,-t],[t,-t],[t,t],[-t,t]];for(let i=0;i<4;i++){const a=P[i],b=P[(i+1)%4];quad(r,q(a[0],a[1],f[4]-1),q(b[0],b[1],f[4]-1),q(b[0],b[1],-.25),q(a[0],a[1],-.25),i%2?K.conc:K.dark)}}}
      // лінії між смугами
      const xa=shape(l.a).x,xb=shape(l.b).x,ca=xa?Math.max(cu[0][0],cu[1][0]):0,cb=xb?Math.max(cu[0][1],cu[1][1])+.6:0,dv=w.one?-1:w.nb;l.cb=cb;l.ca=ca;
      if(ct<7&&l.n>1&&!(ct===6&&l.n<3&&W.lim(w)<40))for(let k=1;k<l.n;k++){const mid=k===dv,dbl=mid&&l.n>2,on=fast?6:3.2,off=fast?11:4.8;
        for(let s=ca;s<l.len-cb-.5;){if(s>=c1_&&c1_<l.len)break;const sol=(cb&&s>l.len-cb-26)||dbl,e=Math.min(l.len-cb,s+(sol?6:on)),A=frame(l,s),B=frame(l,e),a=W.edges(l,s),b=W.edges(l,e),o=a[2]+k*l.W,q=b[2]+k*l.W;
          if(s>=c0_&&o>a[0]+.9&&o<a[1]-.9&&q>b[0]+.9&&q<b[1]-.9){const t=fast?.1:.075;for(const d of dbl?[-.15,.15]:[0])quad(m,at(A,o+d-t,Y),at(B,q+d-t,Y),at(B,q+d+t,Y),at(A,o+d+t,Y),K.line)}
          s=sol?e+.001:e+off}}
      // стрілки на асфальті
      for(const e of w.one?[l.id*2]:[l.id*2,l.id*2+1]){const t=W.turnStr(e);if(!t)continue;const c0=e&1?ca:cb;for(const d of[9,40]){if(l.len<c0+d+6||!inC(e&1?c0+d:l.len-c0-d))continue;t.split('|').forEach((tk,i)=>{if(!tk||tk==='none')return;const s=l.len-c0-d,p=W.atE(e,s),o=W.laneOff(e,i,s),h=W.hAt(l,e&1?l.len-s:s)+Y,cx=p[0]-p[3]*o,cz=p[1]+p[2]*o,q=(a,f)=>[cx-p[3]*a+p[2]*f,h,cz+p[2]*a+p[3]*f];
          for(const u of tk.split(';')){const L=/left/.test(u)?-1:1,sl=/slight|merge/.test(u),th=/through/.test(u);
            quad(m,q(-.11,-2.6),q(.11,-2.6),q(.11,th?1.6:.4),q(-.11,th?1.6:.4),K.line);
            if(th)tri(m,q(-.42,1.5),q(.42,1.5),q(0,3.3),K.line);else if(sl){quad(m,q(-.11,.2),q(.11,.2),q(L*.7+.11,1.5),q(L*.7-.11,1.5),K.line);tri(m,q(L*.3,1.75),q(L*1.02,1.1),q(L*1.12,2.7),K.line)}else if(/left|right/.test(u)){quad(m,q(0,.05),q(0,.4),q(L*.65,.4),q(L*.65,.05),K.line);tri(m,q(L*.6,-.55),q(L*.6,1),q(L*1.4,.22),K.line)}}})}}
      // зебри, стоп-лінії, лежачі поліцейські
      for(const[s,t,f]of l.f){if(!inC(s))continue;const F0=frame(l,s),e=W.edges(l,s),q=(o,d,y=Y)=>[F0[0]+F0[2]*o+F0[5]*d,F0[4]+y,F0[1]+F0[3]*o+F0[6]*d];
        if(t===2&&ct<7){for(let o=e[0]+.35;o<e[1]-.3;o+=1)quad(m,q(o,-1.9),q(o+.5,-1.9),q(o+.5,1.9),q(o,1.9),K.line);if(f||wk)for(const[sg,on]of[[-1,1],[1,!w.one]])if(on||w.one&&sg<0){const a=sg<0?(w.one?e[0]:e[2]+w.nb*l.W):e[0],b=sg<0?e[1]:e[2]+w.nb*l.W;if(f)quad(m,q(a+.15,sg*3.4),q(b-.15,sg*3.4),q(b-.15,sg*3.8),q(a+.15,sg*3.8),K.line)}}
        else if(t===5)for(let o=e[0]+.2,i=0;o<e[1]-.3;o+=.6,i++)quad(m,q(o,-.7,Y+.03),q(o+.6,-.7,Y+.03),q(o+.6,.7,Y+.03),q(o,.7,Y+.03),i%2?K.line:hex('#d8544a'));
        else if(t===3||t===4){const rv=f<0,a=w.one?e[0]:rv?e[0]:e[2]+w.nb*l.W,b=w.one?e[1]:rv?e[2]+w.nb*l.W:e[1];if(t===3)quad(m,q(a+.1,-.25),q(b-.1,-.25),q(b-.1,.25),q(a+.1,.25),K.line);else for(let o=a+.2;o<b-.4;o+=1)tri(m,q(o,rv?-.35:.35),q(o+.7,rv?-.35:.35),q(o+.35,rv?.45:-.45),K.line)}}
      // кути перехресть
      for(const[n,e]of[[l.a,0],[l.b,1]]){if(e?c1_<l.len:c0_>0)continue;const S=shape(n);if(W.smooth(n))continue;const x=W.X(n),z=W.Z(n),y=W.hAt(l,e?l.len:0)+base-.006,rd=Math.min(...LS(n).map(q=>q.n*q.W/2));if(S.x||!l.w.one)for(let i=0;i<22;i++){const a=i/22*6.2832,b=(i+1)/22*6.2832;tri(r,[x,y,z],[x+Math.cos(a)*rd,y,z+Math.sin(a)*rd],[x+Math.cos(b)*rd,y,z+Math.sin(b)*rd],c)}
        if(S.done)continue;S.done=0;for(const k of S.c){if(k.d===tid)continue;k.d=tid;const cc=k.c<2?K.fast:k.c<6?K.city:K.small,y=k.y+.12+(7-k.c)*.02-.004,cv=(o,t)=>{const a=[k.A[0]+k.oa[0]*o,k.A[1]+k.oa[1]*o],b=[k.B[0]+k.ob[0]*o,k.B[1]+k.ob[1]*o],i=[k.I[0]+k.out[0]*o,k.I[1]+k.out[1]*o],u=1-t;return[u*u*a[0]+2*u*t*i[0]+t*t*b[0],u*u*a[1]+2*u*t*i[1]+t*t*b[1]]},v=(p,y)=>[p[0],y,p[1]];
          const fp=k.F||k.I;if(k.N){tri(r,v(k.N,y),v(k.A,y),v(fp,y),cc);tri(r,v(k.N,y),v(k.B,y),v(fp,y),cc)}for(let i=0;i<8;i++){const a=cv(0,i/8),b=cv(0,(i+1)/8);tri(r,[fp[0],y,fp[1]],v(a,y),v(b,y),cc);if(k.walk){quad(r,v(a,.07),v(b,.07),v(cv(.32,(i+1)/8),.07),v(cv(.32,i/8),.07),K.curb);quad(g,v(cv(.32,i/8),.04),v(cv(.32,(i+1)/8),.04),v(cv(2.5,(i+1)/8),.04),v(cv(2.5,i/8),.04),K.walk)}
            else if(k.line)quad(m,v(cv(-.2,i/8),k.y+Y),v(cv(-.2,(i+1)/8),k.y+Y),v(cv(-.06,(i+1)/8),k.y+Y),v(cv(-.06,i/8),k.y+Y),K.line)}}}
    }
    // рейки
    for(const[k,br,a,b]of R){const L=hyp(b[0]-a[0],b[1]-a[1]);if(L<.2)continue;const dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,q=(p,o,y)=>[p[0]-dz*o,p[2]+y,p[1]+dx*o],y=.29;if(k!==1){quad(g,q(a,-1.7,.02),q(b,-1.7,.02),q(b,1.7,.02),q(a,1.7,.02),K.bal);if(a[2]>.4||b[2]>.4)for(const s of[-1,1]){if(br)quad(r,q(a,s*2,.6),q(b,s*2,.6),q(b,s*2,-1.1),q(a,s*2,-1.1),K.steel);else quad(g,q(a,s*1.7,0),q(b,s*1.7,0),[b[0]-dz*s*(1.7+b[2]*1.4),-.25,b[1]+dx*s*(1.7+b[2]*1.4)],[a[0]-dz*s*(1.7+a[2]*1.4),-.25,a[1]+dx*s*(1.7+a[2]*1.4)],K.grass)}
        if(L<400)for(let s=.4;s<L;s+=1.6){const p=[a[0]+dx*s,a[1]+dz*s,a[2]+(b[2]-a[2])*s/L];quad(g,[p[0]-dz*-1.25-dx*.13,p[2]+.06,p[1]+dx*-1.25-dz*.13],[p[0]-dz*1.25-dx*.13,p[2]+.06,p[1]+dx*1.25-dz*.13],[p[0]-dz*1.25+dx*.13,p[2]+.06,p[1]+dx*1.25+dz*.13],[p[0]-dz*-1.25+dx*.13,p[2]+.06,p[1]+dx*-1.25+dz*.13],K.dark)}}
      for(const s of[-.72,.72])quad(m,q(a,s-.06,y),q(b,s-.06,y),q(b,s+.06,y),q(a,s+.06,y),K.steel)}
    return[[g,mG,-3],[r,mR,-2],[m,mM,-1]].filter(q=>q[0].p.length).map(([b,mt,o])=>{const k=new T.Mesh(geo(b),mt);k.renderOrder=o;return k})}
  let tid=0;
  // ---- будинки
  const bU={uClip:{value:60},uFog:{value:new T.Color()},uTint:{value:new T.Color()},uN:{value:0},uF:{value:new T.Vector2(480,1500)}};
  const bMat=x=>new T.ShaderMaterial({...x,uniforms:bU,vertexShader:`attribute vec3 color;attribute vec2 w;varying vec3 vC;varying vec2 vW;varying float vL;varying float vD;uniform float uClip;
    void main(){vec3 p=position;vec4 a=viewMatrix*vec4(p.x,0.,p.z,1.);float k=smoothstep(uClip,uClip+45.,-a.z);p.y=min(p.y,mix(4.,p.y,k));vec4 mv=viewMatrix*vec4(p,1.);vD=-mv.z;vC=color;vW=w;
    vL=w.x<-.5?1.:.86+.13*dot(normal,normalize(vec3(-.55,.0,.6)));gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`varying vec3 vC;varying vec2 vW;varying float vL;varying float vD;uniform vec3 uFog;uniform vec3 uTint;uniform float uN;uniform vec2 uF;
    float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
    void main(){vec3 c=vC*vL;if(vW.x>-.5){vec2 q=vec2(vW.x/2.9,(vW.y-.5)/3.);vec2 f=fract(q),i=floor(q);float e=clamp(vD/1500.,.02,.5);
      float win=smoothstep(.24-e,.24+e,f.x)*smoothstep(.24-e,.24+e,1.-f.x)*smoothstep(.3-e,.3+e,f.y)*smoothstep(.18-e,.18+e,1.-f.y)*step(0.,q.y)*(1.-smoothstep(260.,560.,vD));
      c=mix(c,vec3(.66,.74,.83)*vL,win*.55*(1.-uN));c*=mix(.88,1.,smoothstep(0.,6.,vW.y));c*=mix(vec3(1.),uTint,uN);c=mix(c,vec3(1.,.80,.46),win*uN*step(.62,h(i+floor(vC.xy*97.)))*.85);}
      else c*=mix(vec3(1.),uTint*1.12,uN);
      float al=1.;
      #ifdef GLASS
      al=mix(.2,1.,smoothstep(260.,430.,vD));c=mix(c,vec3(1.),.12*(1.-uN));
      #endif
      gl_FragColor=vec4(mix(c,uFog,smoothstep(uF.x,uF.y,vD)),al);}`,side:T.DoubleSide}),bm=bMat(SOL),bm2=bMat({...GLS,defines:{GLASS:1}});
  const BC=['#fbf9f5','#f5f1ea','#ffffff','#f2efe9','#f7efe6','#f6f6f4','#eef1f4','#f8f2e4','#f5ebe4'].map(hex),SX=.5,SZ=-.46;
  function houses(B){const p=[],n=[],c=[],w=[],s=buf(),sc=hex('#d6d5d0');const v=(x,y,z,a,b,k,u,h)=>{p.push(x,y,z);n.push(a,0,b);c.push(...k);w.push(u,h)};
    for(const b of B){const H=b[0]/10,P=[[b[1]/10,b[2]/10]];for(let i=3;i<b.length;i+=2){const q=P[P.length-1];P.push([q[0]+b[i]/10,q[1]+b[i+1]/10])}const k=BC[Math.abs(b[1]*7+b[2])%BC.length],rf=k.map(x=>x*.965),N=P.length,sh=Math.min(H,22);let u=0;
      for(let i=0;i<N;i++){const a=P[i],q=P[(i+1)%N],L=hyp(q[0]-a[0],q[1]-a[1])||1,nx=(q[1]-a[1])/L,nz=-(q[0]-a[0])/L;v(a[0],-.25,a[1],nx,nz,k,u,0);v(q[0],-.25,q[1],nx,nz,k,u+L,0);v(q[0],H,q[1],nx,nz,k,u+L,H);v(a[0],-.25,a[1],nx,nz,k,u,0);v(q[0],H,q[1],nx,nz,k,u+L,H);v(a[0],H,a[1],nx,nz,k,u,H);u+=L;
        quad(s,[a[0],-.1,a[1]],[q[0],-.1,q[1]],[q[0]+SX*sh,-.1,q[1]+SZ*sh],[a[0]+SX*sh,-.1,a[1]+SZ*sh],sc)}
      let f;try{f=T.ShapeUtils.triangulateShape(P.map(q=>new T.Vector2(q[0],q[1])),[])}catch(e){continue}for(const t of f){for(const i of t)v(P[i][0],H,P[i][1],0,0,rf,-1,H);tri(s,...t.map(i=>[P[i][0]+SX*sh,-.1,P[i][1]+SZ*sh]),sc)}}
    if(!p.length)return[];const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('w',new T.Float32BufferAttribute(w,2));const q=new T.Mesh(g,bm2);q.renderOrder=3;const sd=new T.Mesh(geo(s),mG);sd.renderOrder=-3;return[new T.Mesh(g,bm),q,sd]}
  // ---- дерева, ліхтарі, знаки
  const merge=a=>{const p=[],n=[];for(let g of a){if(g.index)g=g.toNonIndexed();p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array)}const r=new T.BufferGeometry();r.setAttribute('position',new T.Float32BufferAttribute(p,3));r.setAttribute('normal',new T.Float32BufferAttribute(n,3));return r};
  const ball=(r,x,y,z,s=1)=>{const g=new T.IcosahedronGeometry(r,1);g.scale(1,s,1);g.translate(x,y,z);return g},cone=(r,h,y)=>{const g=new T.ConeGeometry(r,h,9);g.translate(0,y,0);return g};
  const tg=[merge([ball(1,0,2.3,0,1.05),ball(.72,.62,1.75,.25),ball(.7,-.55,1.8,-.35),ball(.62,.05,3.05,.1)]),merge([cone(1.05,1.9,1.45),cone(.82,1.6,2.45),cone(.55,1.3,3.3)])],tk=new T.CylinderGeometry(.12,.16,1.6,6);tk.translate(0,.7,0);
  const tm=new T.MeshLambertMaterial({color:'#fff',...SOL}),tm2=new T.MeshLambertMaterial({color:'#fff',...GLS,opacity:.3}),km=new T.MeshLambertMaterial({color:'#a08c78',...SOL}),TC=[['#9cca7e','#a8d48a','#92c275','#b3da97'],['#78ae80','#84b98a','#6fa578']].map(a=>a.map(c=>new T.Color(c)));
  const pg=new T.BoxGeometry(1,1,1);pg.translate(0,.5,0);const pm=new T.MeshLambertMaterial({color:'#fff'}),glowM=new T.MeshBasicMaterial({color:'#ffd08a',transparent:true,opacity:.34,blending:T.AdditiveBlending,depthWrite:false}),headM=new T.MeshBasicMaterial({color:'#fff'});
  {const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.4,'#777');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,64,64);glowM.map=new T.CanvasTexture(c)}
  const gl=new T.PlaneGeometry(1,1);gl.rotateX(-Math.PI/2);const shM=new T.MeshBasicMaterial({color:'#d6d5d0'}),shG=new T.CircleGeometry(1,12);shG.rotateX(-Math.PI/2);
  const sign=(d)=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');d(x);const t=new T.CanvasTexture(c);return new T.MeshBasicMaterial({map:t,transparent:true,alphaTest:.4,side:T.DoubleSide})};
  const poly=(x,n,r,a0,f)=>{x.beginPath();for(let i=0;i<n;i++){const a=a0+i/n*6.2832;x.lineTo(64+Math.cos(a)*r,64+Math.sin(a)*r)}x.closePath();x.fillStyle=f;x.fill()};
  const SG={3:sign(x=>{poly(x,8,62,.3927,'#fff');poly(x,8,57,.3927,'#cf2027');x.fillStyle='#fff';x.font='800 40px -apple-system,Arial';x.textAlign='center';x.fillText('STOP',64,79)}),4:sign(x=>{poly(x,3,63,1.5708,'#cf2027');poly(x,3,38,1.5708,'#ffd93b')}),1:sign(x=>{x.lineWidth=20;x.strokeStyle='#cf2027';for(const w of[1,0]){x.lineWidth=w?24:14;x.strokeStyle=w?'#cf2027':'#fff';x.beginPath();x.moveTo(8,36);x.lineTo(120,92);x.moveTo(120,36);x.lineTo(8,92);x.stroke()}})},sgG=new T.PlaneGeometry(1,1);
  const M4=new T.Matrix4(),Q=new T.Quaternion(),UP=new T.Vector3(0,1,0),V3=(x,y,z)=>new T.Vector3(x,y,z);
  const inst=(g,m,a)=>{if(!a.length)return null;const i=new T.InstancedMesh(g,m,a.length);a.forEach((t,k)=>{Q.setFromAxisAngle(UP,t[6]||0);i.setMatrixAt(k,M4.compose(V3(t[0],t[1],t[2]),Q,V3(t[3],t[4],t[5])));if(t[7])i.setColorAt(k,t[7])});i.frustumCulled=false;return i};
  const rnd=s=>()=>(s=Math.imul(s^s>>>15,1|s),s^=s+Math.imul(s^s>>>7,61|s),((s^s>>>14)>>>0)/4294967296),C3=c=>new T.Color(c),GR=C3('#7a828a'),WH=C3('#ffffff'),RD=C3('#e0423a'),YL=C3('#f0b93a'),GN=C3('#43b45c'),BK=C3('#2a3036');
  function build(k){tid++;const t=tile.get(k),g=new T.Group();if(!t)return g;const[tx,tz]=k.split(',').map(Number),x0=tx*TS,z0=tz*TS,R=rnd(tx*7919+tz*104729+5),add=m=>m&&g.add(m);
    roads(t.C,t.R).forEach(add);houses(t.B).forEach(add);
    const ar=[],bb=[];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const o=tile.get((tx+i)+','+(tz+j));if(o){ar.push(...o.L);bb.push(...o.B)}}
    const free=(x,z,pad)=>{for(const l of ar){const w=l.n*l.W/2+pad;const m=l.pts;for(let i=1;i<m.length;i++){const a=m[i-1],b=m[i];if(Math.min(a[0],b[0])-w>x||Math.max(a[0],b[0])+w<x||Math.min(a[1],b[1])-w>z||Math.max(a[1],b[1])+w<z)continue;const dx=b[0]-a[0],dz=b[1]-a[1],u=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);if(hyp(a[0]+dx*u-x,a[1]+dz*u-z)<w)return false}}for(const q of t.R){const a=q[2],b=q[3],dx=b[0]-a[0],dz=b[1]-a[1],u=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);if(hyp(a[0]+dx*u-x,a[1]+dz*u-z)<4)return false}return true};
    const inB=(x,z)=>{for(const b of bb){let px=b[1]/10,pz=b[2]/10;if(Math.abs(px-x)>90||Math.abs(pz-z)>90)continue;let a=px,c=px,d=pz,e=pz;for(let i=3;i<b.length;i+=2){px+=b[i]/10;pz+=b[i+1]/10;a=Math.min(a,px);c=Math.max(c,px);d=Math.min(d,pz);e=Math.max(e,pz)}if(x>a-2.2&&x<c+2.2&&z>d-2.2&&z<e+2.2)return true}return false};
    const tr=[[],[]],tr2=[],ts=[],tree=(x,z,r,c)=>{const h=r*(1+R()*.3),a=R()*6;tr[c].push([x,-.25,z,r,h,r,a,TC[c][R()*TC[c].length|0]]);tr2.push([x,-.25,z,r,r,r]);ts.push([x+SX*r*2,-.09,z+SZ*r*2,r*1.25,1,r*1.25])};
    for(const w of woods){if(w.a>x0+TS||w.c<x0||w.b>z0+TS||w.d<z0)continue;const N=w.w?200:46;for(let i=0;i<N;i++){const x=x0+R()*TS,z=z0+R()*TS;if(x>w.a&&x<w.c&&z>w.b&&z<w.d&&inside(w.g,x,z)&&free(x,z,6)&&!inB(x,z))tree(x,z,w.w?2.1+R()*1.3:1.7+R()*.9,w.w&&R()<.45?1:0)}}
    for(const[l,c0,c1]of t.C)if(l.w.c<6&&!l.w.link&&l.w.lv===0)for(let s=Math.max(9,c0)+R()*10;s<Math.min(l.len-9,c1);s+=17+R()*20){const f=frame(l,s);if(f[4]>.3)continue;const e=W.edges(l,s),sg=l.w.one?1:R()<.5?-1:1,o=sg>0?e[1]+4.4+R()*3:e[0]-4.4-R()*3,x=f[0]+f[2]*o,z=f[1]+f[3]*o;if(free(x,z,3.6)&&!inB(x,z))tree(x,z,1.45+R()*.8,0)}
    for(const i of[0,1]){const a=inst(tg[i],tm,tr[i]);if(a){add(a);const b=new T.InstancedMesh(tg[i],tm2,tr[i].length);b.instanceMatrix=a.instanceMatrix;b.instanceColor=a.instanceColor;b.frustumCulled=false;b.renderOrder=3;add(b)}}add(inst(tk,km,tr2));{const q=inst(shG,shM,ts);if(q){q.renderOrder=-3;add(q)}}
    const po=[],hd=[],gw=[];for(const[x,z]of t.P){po.push([x,-.2,z,.13,7,.13,0,GR]);hd.push([x,6.75,z,.55,.14,.55,0]);gw.push([x,.42,z,17,1,17])}
    const sgn={1:[],3:[],4:[]};
    for(const[l,c0,c1]of t.C)for(const[s,ty,f]of l.f){if(s<c0||s>=c1&&c1<l.len)continue;const F=frame(l,s),e=W.edges(l,s),rv=f<0,put=(o,d)=>[F[0]+F[2]*o+F[5]*d,F[4],F[1]+F[3]*o+F[6]*d],a=Math.atan2(F[5],F[6]);
      if(ty===9){for(const sd of l.w.one?[1]:[1,-1]){const o=sd>0?e[1]+1:e[0]-1,[x,y,z]=put(o,0),u=-sd;po.push([x,y-.2,z,.15,3.3,.15,a,GR],[x,y+2.9,z,.46,1.35,.32,a,BK]);[RD,YL,GN].forEach((c,i)=>po.push([x+F[5]*u*.18,y+3.82-i*.42,z+F[6]*u*.18,.27,.27,.08,a,c]))}}
      else if((ty===3||ty===4)&&f){const o=rv?e[0]-1.1:e[1]+1.1,[x,y,z]=put(o,0);po.push([x,y-.2,z,.08,2.4,.08,a,GR]);sgn[ty].push([x-F[5]*(rv?-.08:.08),y+2.6,z-F[6]*(rv?-.08:.08),.95,.95,1,a+(rv?0:Math.PI)])}
      else if(ty===1){for(const sd of[1,-1]){const o=sd>0?e[1]+1.2:e[0]-1.2,[x,y,z]=put(o,-sd*5);po.push([x,y-.2,z,.1,3,.1,a,GR]);sgn[1].push([x,y+3,z,1.5,1.5,1,a]);if(f===1){po.push([x,y-.2,z+.0,.5,1.1,.5,a,YL]);const up=[x-F[2]*sd*.1,y+.8,z-F[3]*sd*.1];for(let i=0;i<8;i++)po.push([up[0]-F[2]*sd*i*.16,up[1]+i*.62,up[2]-F[3]*sd*i*.16,.12,.62,.12,a,i%2?RD:WH])}}}}
    add(inst(pg,pm,po));add(inst(pg,headM,hd));const gg=inst(gl,glowM,gw);if(gg){gg.visible=night;gg.userData.g=1;gg.renderOrder=6;g.add(gg)}
    for(const i in sgn)add(inst(sgG,SG[i],sgn[i]));return g}
  const live=new Map();let night=false;
  function tiles(x,z,dx,dz,max){const want=[],cx=Math.floor(x/TS),cz=Math.floor(z/TS);for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){const mx=(cx+i+.5)*TS-x,mz=(cz+j+.5)*TS-z,f=mx*dx+mz*dz,d=hyp(mx,mz);if(d<1500&&f>-460&&(d<640||f/d>.5))want.push([d-(f>0?60:0),(cx+i)+','+(cz+j)])}
    want.sort((a,b)=>a[0]-b[0]);let n=0;for(const[,k]of want)if(!live.has(k)&&n++<max){const g=build(k);live.set(k,g);scene.add(g)}
    if(live.size>90){const s=new Set(want.map(w=>w[1]));for(const[k,g]of live)if(!s.has(k)){scene.remove(g);g.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.geometry)o.geometry.dispose()});live.delete(k)}}}
  // ---- машина: гладкий кузов з перерізів
  const car=new T.Group(),beam=new T.Mesh(),MCar=Car3D(T);{
    const M=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);car.add(o);return o};car.add(MCar.g);
    const tx=(f,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));return new T.CanvasTexture(c)};
    const sh=M(new T.PlaneGeometry(4,6.9),new T.MeshBasicMaterial({map:tx(x=>{const g=x.createRadialGradient(32,32,8,32,32,32);g.addColorStop(0,'rgba(8,14,24,.62)');g.addColorStop(.55,'rgba(8,14,24,.35)');g.addColorStop(1,'rgba(8,14,24,0)');x.fillStyle=g;x.fillRect(0,0,64,64)},64,64),transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.08;
    beam.geometry=new T.PlaneGeometry(13,30);beam.material=new T.MeshBasicMaterial({map:tx(x=>{const g=x.createLinearGradient(0,128,0,0);g.addColorStop(0,'rgba(255,246,214,.34)');g.addColorStop(1,'rgba(255,246,214,0)');x.fillStyle=g;x.beginPath();x.moveTo(26,128);x.lineTo(38,128);x.lineTo(64,0);x.lineTo(0,0);x.fill()},64,128),transparent:true,depthWrite:false,blending:T.AdditiveBlending});beam.rotation.x=-Math.PI/2;beam.rotation.z=Math.PI;beam.position.set(0,.1,17);car.add(beam);
    car.scale.setScalar(1.22);// своя машина видна завжди, навіть під мостом чи деревом
    car.traverse(o=>{if(!o.isMesh)return;o.renderOrder=o===beam?0:o===sh?7:9;if(o!==beam&&o!==sh)o.material.transparent=true});const cl=new T.Mesh(new T.PlaneGeometry(.01,.01),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));cl.renderOrder=8;cl.frustumCulled=false;cl.onBeforeRender=r=>{r.state.buffers.depth.setMask(true);r.clearDepth()};car.add(cl);scene.add(car)}
  // ---- маршрут
  const RC=['#0a7aff','#ffab1a','#ff6a1f','#e0242f','#7d0c14'].map(hex);let rib=[];
  function setRoute(p){rib.forEach(m=>{scene.remove(m);m.geometry.dispose();m.material.dispose()});rib=[];const n=p.P.length;
    for(const[w,y,o,op,dt,wt]of[[1.32,.42,1,.95,1,1],[1.02,.46,2,1,1,0],[1.02,.46,4,.34,0,0]]){const a=new Float32Array(n*6),c=new Float32Array(n*6),I=[];
      for(let i=0;i<n;i++){const u=p.P[Math.max(0,i-1)],v=p.P[Math.min(n-1,i+1)],q=p.P[i];let dx=v[0]-u[0],dz=v[1]-u[1];const d=hyp(dx,dz)||1;dx/=d;dz/=d;a.set([q[0]+dz*w,q[2]+y,q[1]-dx*w,q[0]-dz*w,q[2]+y,q[1]+dx*w],i*6);let k=0;for(const j of p.jams||[])if(p.cum[i]>=j.a&&p.cum[i]<=j.b)k=Math.max(k,j.l);const h=wt?[1,1,1]:RC[k];c.set([...h,...h],i*6);if(i)I.push(2*i-2,2*i-1,2*i,2*i-1,2*i+1,2*i)}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setIndex(I);const k=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:op,depthWrite:false,depthTest:!!dt,side:T.DoubleSide,fog:!!wt}));k.frustumCulled=false;k.renderOrder=o;scene.add(k);rib.push(k)}
    signs(p)}
  // ---- кого пропустити: червоні смуги зі стрілками, що біжать до перехрестя
  let fl=[],bd=[];const fT={value:0};
  function setFlows(L){fl.forEach(f=>{scene.remove(f.g);f.g.children.forEach(m=>m.geometry.dispose())});fl=L.map(f=>{const u={t:fT,o:{value:0}},g=new T.Group(),mt=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,vertexShader:'attribute vec3 uw;varying vec3 v;void main(){v=uw;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 v;uniform float t;uniform float o;void main(){float a=abs(v.x),y=fract((v.y+a*v.z*.9-t*7.)/7.);float s=smoothstep(.30,.36,y)*(1.-smoothstep(.62,.68,y))*(1.-smoothstep(.62,.7,a));float e=1.-smoothstep(.9,1.,a),f=smoothstep(0.,16.,v.y);gl_FragColor=vec4(mix(vec3(.86,.12,.13),vec3(1.),s),(mix(.5,.95,s))*e*f*o);}'});
      for(const P of f.L){const p=[],w=[],I=[];let s=0;P.forEach((q,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)];let dx=b[0]-a[0],dz=b[2]-a[2];const d=hyp(dx,dz)||1;dx/=d;dz/=d;if(i)s+=hyp(q[0]-P[i-1][0],q[2]-P[i-1][2]);const h=q[3]*.86;p.push(q[0]+dz*h,q[1]+.55,q[2]-dx*h,q[0]-dz*h,q[1]+.55,q[2]+dx*h);w.push(-1,s,h,1,s,h);if(i)I.push(2*i-2,2*i-1,2*i,2*i-1,2*i+1,2*i)});const g2=new T.BufferGeometry();g2.setAttribute('position',new T.Float32BufferAttribute(p,3));g2.setAttribute('uw',new T.Float32BufferAttribute(w,3));g2.setIndex(I);const m=new T.Mesh(g2,mt);m.frustumCulled=false;m.renderOrder=6;g.add(m)}
      g.visible=false;scene.add(g);return{g,u,s:f.s,a:f.a}})}
  const tex=new Map();function sTex(k,svg){if(tex.has(k))return tex.get(k);const c=document.createElement('canvas');c.width=c.height=160;const t=new T.CanvasTexture(c),i=new Image();i.onload=()=>{const x=c.getContext('2d');x.shadowColor='rgba(10,20,32,.45)';x.shadowBlur=9;x.shadowOffsetY=3;x.drawImage(i,14,12,132,132);t.needsUpdate=true};i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="132" height="132" '));tex.set(k,t);return t}
  const stG=new T.CylinderGeometry(.07,.07,1,6);stG.translate(0,.5,0);
  function setBoards(p,L){bd.forEach(b=>{scene.remove(b.m,b.l);b.m.material.dispose();b.l.material.dispose()});bd=L.map(b=>{const q=W.pose(p,b.s),m=new T.Sprite(new T.SpriteMaterial({map:sTex(b.k,b.svg),transparent:true,depthTest:false,depthWrite:false,sizeAttenuation:false,opacity:0,fog:false})),l=new T.Mesh(stG,new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:0,depthTest:false}));m.center.set(.5,0);m.position.set(q.x,q.y+8,q.z);l.position.set(q.x,q.y+.4,q.z);l.scale.y=8;m.renderOrder=11;l.renderOrder=10;scene.add(m,l);return{m,l,s:b.s}})}
  function overlay(sp,dt){fT.value+=dt;for(const f of fl){const w=sp>f.s-f.a&&sp<f.s+4?1:0,o=f.u.o;o.value+=(w-o.value)*Math.min(1,dt*4);f.g.visible=o.value>.02}
    const px=2*Math.tan(cam.fov*Math.PI/360)/vh;for(const b of bd){const d=b.s-sp,w=d>22&&d<330?1:0,m=b.m.material;m.opacity+=(w*.94-m.opacity)*Math.min(1,dt*4);b.m.visible=b.l.visible=m.opacity>.02;b.l.material.opacity=m.opacity*.5;const s=(d<140?62:62-Math.min(1,(d-140)/190)*22)*px;b.m.scale.set(s,s,1)}}
  // ---- щити над трасою
  let sg=[];
  function signs(p){sg.forEach(s=>{scene.remove(s.g);s.g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material.map){o.material.map.dispose();o.material.dispose()}})});sg=[];
    for(const m of p.man){const lines=m.dst[0],refs=m.dst[1];if(!lines.length||!/exit|keep/.test(m.t))continue;const s=m.s-110;if(s<20)continue;const q=W.pose(p,s),r=W.pose(p,s+3),dx=(r.x-q.x)/3,dz=(r.z-q.z)/3,[e]=p.laneAt(s),l=W.lk(e);
      const c=document.createElement('canvas');c.width=640;c.height=320;const x=c.getContext('2d'),blue=W.lk(p.R[m.i+1]).w.c===0,rr=(a,b,w,h,r)=>{x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()};x.fillStyle=blue?'#1a56a8':'#17784a';rr(4,4,632,312,26);x.fill();x.lineWidth=8;x.strokeStyle='#fff';rr(14,14,612,292,18);x.stroke();
      x.fillStyle='#fff';x.textBaseline='middle';const y=refs.length?72:0;let X=44;x.font='800 50px -apple-system, Arial, sans-serif';for(const t of refs){const wd=x.measureText(t).width+30;x.fillStyle='#c62828';rr(X,40,wd,62,8);x.fill();x.fillStyle='#fff';x.fillText(t,X+15,74);X+=wd+16}
      const h=(320-y-40)/lines.length;lines.forEach((t,i)=>{let f=Math.min(66,h-6);x.font='700 '+f+'px -apple-system, Arial, sans-serif';while(x.measureText(t).width>420)x.font='700 '+(--f)+'px -apple-system, Arial, sans-serif';x.fillText(t,44,y+24+h*(i+.5))});
      const sd=/R$/.test(m.t)?1:-1;x.save();x.translate(545,175);x.rotate(sd*.75);x.lineWidth=26;x.beginPath();x.moveTo(0,78);x.lineTo(0,-30);x.stroke();x.beginPath();x.moveTo(0,-88);x.lineTo(48,-22);x.lineTo(-48,-22);x.fill();x.restore();
      const g=new T.Group(),t=new T.CanvasTexture(c);t.anisotropy=4;const b=new T.Mesh(new T.PlaneGeometry(9.6,4.8),new T.MeshBasicMaterial({map:t,transparent:true}));b.position.y=9.4;b.rotation.y=Math.PI;g.add(b);
      const mt=new T.MeshLambertMaterial({color:'#aeb5bb'}),bx=(w,h,d,X,Y,Z)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),mt);o.position.set(X,Y,Z);g.add(o)},ed=W.edges(l,l.len/2),half=(ed[1]-ed[0])/2+3.4,la=p.P[q.i][4],off=l.w.one?(la+.5)*l.W-l.n*l.W/2:0;bx(half*2,.3,.3,off,8.6,.4);bx(half*2,.3,.3,off,10.2,.4);for(let i=-half+1;i<half;i+=2)bx(.14,1.6,.14,off+i,9.4,.4);bx(.42,10.6,.42,off-half,5.2,.4);bx(.42,10.6,.42,off+half,5.2,.4);
      g.position.set(q.x,q.y,q.z);g.rotation.y=Math.atan2(dx,dz);scene.add(g);sg.push({g,s})}}
  // ---- день / ніч
  let setNight=function(n){night=n;const P=n?NIGHT:DAY;skyU.a.value.set(P.sky);skyU.b.value.set(P.hor);scene.fog.color.set(P.hor);bU.uFog.value.set(P.hor);bU.uTint.value.set('#313c50');bU.uN.value=P.night;gm.color.set(GC).multiply(new T.Color(P.ground));mG.color.set(P.ground);shM.color.set('#d6d5d0').multiply(new T.Color(P.ground));mR.color.set(P.road);mM.color.set(P.mark);tm.color.set(P.tree);tm2.color.set(P.tree);km.color.set('#a08c78').multiply(new T.Color(P.tree));pm.color.set(P.prop);headM.color.set(n?'#ffe2ab':'#c9cfd4');hemi.intensity=P.sun[0];sun.intensity=P.sun[1];beam.visible=n;for(const g of live.values())g.children.forEach(o=>{if(o.userData.g)o.visible=n})};
  // ---- камера: слідує за машиною, пальцями можна наблизити, нахилити, повернути і посунути
  const cs={h:null,v:0},usr={z:1,t:0,r:0,x:0,y:0,at:-1e9};let vw=0,vh=0,cy=0,fo=1,rad=50,yaw=0,phi=.6,clock=0,moved=()=>{};
  function size(){const w=canvas.clientWidth,h=canvas.clientHeight;if(w===vw&&h===vh)return;vw=w;vh=h;ren.setPixelRatio(Math.min(devicePixelRatio||1,2));ren.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?62:50;cy=h*(w<h?.71:.72);fo=h/2/Math.tan(cam.fov*Math.PI/360);cam.updateProjectionMatrix()}
  function draw(p,s,sp,shown,dt,off=[0,0],snap){size();clock+=dt;const a=W.pose(p,s),b=W.pose(p,Math.min(p.len,s+4)),c=W.pose(p,Math.max(0,s-2)),dx=b.x-c.x,dz=b.z-c.z,hd=Math.atan2(dx,dz),x=a.x+off[0],z=a.z+off[1];
    car.position.set(x,a.y+.36,z);car.rotation.set(0,hd,0);car.rotateX(-Math.atan2(b.y-c.y,hyp(dx,dz)||1));
    const f=W.pose(p,Math.min(p.len,s+30)),ch=Math.atan2(f.x-c.x,f.z-c.z)||hd;if(cs.h==null||snap){cs.h=ch;cs.v=a.v}cs.h+=norm(ch-cs.h)*Math.min(1,dt*2);cs.v+=(a.v-cs.v)*Math.min(1,dt*.7);
    if(!pts.size&&performance.now()-usr.at>7000){const e=Math.exp(-dt*2.6);usr.r*=e;usr.x*=e;usr.y*=e}const fr=Math.abs(usr.r)>.05||hyp(usr.x,usr.y)>4;moved(fr);
    const k=clamp((cs.v-8)/22,0,1);rad=(41+k*15)*usr.z;phi=clamp(.63+usr.t,.24,1.5);yaw=cs.h+usr.r;const sx=Math.sin(yaw),sz=Math.cos(yaw),tx=x+usr.x,tz=z+usr.y,D=rad*Math.cos(phi),Y=rad*Math.sin(phi),th=phi-Math.atan2(cy-vh/2,fo);
    cam.position.set(tx-sx*D,a.y+Y,tz-sz*D);cam.lookAt(tx-sx*D+sx*100,a.y+Y-Math.tan(Math.min(1.54,th))*100,tz-sz*D+sz*100);bU.uClip.value=Math.max(20,rad*.92);const F=1+Math.max(0,rad-60)/90;scene.fog.near=480*F;scene.fog.far=1500*Math.min(1.4,F);bU.uF.value.set(scene.fog.near,scene.fog.far);sky.position.copy(cam.position);
    const j=W.idx(shown.cum,clamp(sp+3.4,0,shown.len));rib.forEach(m=>m.geometry.setDrawRange(j*6,Math.min(1100,shown.P.length-1-j)*6));
    for(const g of sg)g.g.visible=g.s>sp+5&&g.s<sp+480;overlay(sp,dt);tiles(tx,tz,sx,sz,snap?99:1);ren.render(scene,cam)}
  // жести як у звичних картах: щипок — масштаб, поворот двома, двома вгору-вниз — нахил, одним — посунути
  const pts=new Map();let mode='',base=null;const pt=e=>[e.clientX,e.clientY],mark=()=>{usr.at=performance.now()};
  const pan=(dx,dy)=>{const m=rad/fo,sx=Math.sin(yaw),sz=Math.cos(yaw),u=dy*m/Math.max(.45,Math.sin(phi)),r=-dx*m;usr.x+=sx*u-sz*r;usr.y+=sz*u+sx*r;const d=hyp(usr.x,usr.y);if(d>900){usr.x*=900/d;usr.y*=900/d}},zm=f=>{usr.z=clamp(usr.z*f,.34,5)};
  canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,pt(e));mode='';base=null;mark()});
  canvas.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;const o=pts.get(e.pointerId),n=pt(e);mark();if(pts.size===1){if(e.buttons===2){usr.r+=(n[0]-o[0])*.006;usr.t=clamp(usr.t+(n[1]-o[1])*.005,-.38,.87)}else if(mode!=='off'){base=base||[0];base[0]+=hyp(n[0]-o[0],n[1]-o[1]);if(base[0]>8)pan(n[0]-o[0],n[1]-o[1])}}
    else if(pts.size===2){const other=[...pts.entries()].find(q=>q[0]!==e.pointerId)[1],v=q=>[q[0]-other[0],q[1]-other[1]],a=v(o),b=v(n),la=hyp(...a)||1,lb=hyp(...b)||1,da=norm(Math.atan2(b[1],b[0])-Math.atan2(a[1],a[0]));if(!base||base.length<3)base=[0,0,0];base[0]+=Math.log(lb/la);base[1]+=da;base[2]+=(n[1]-o[1])/2;
      if(!mode){const flat=Math.abs(a[1])<la*.6;if(flat&&Math.abs(base[2])>9&&Math.abs(base[0])<.09&&Math.abs(base[1])<.12)mode='tilt';else if(Math.abs(base[0])>.09||Math.abs(base[1])>.14)mode='zoom'}
      if(mode==='tilt')usr.t=clamp(usr.t+(n[1]-o[1])/2*.008,-.38,.87);else if(mode==='zoom'){zm(la/lb);usr.r-=da}}pts.set(e.pointerId,n)});
  const pe=e=>{pts.delete(e.pointerId);if(pts.size===1)mode='off';mark()};canvas.addEventListener('pointerup',pe);canvas.addEventListener('pointercancel',pe);canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('wheel',e=>{e.preventDefault();zm(Math.exp(e.deltaY*.0012));mark()},{passive:false});
  const sn=setNight;setNight=n=>{sn(n);MCar.night(n)};
  setNight(false);
  return{lights:MCar.light,draw,setRoute,setFlows,setBoards,setNight,usr,home(){usr.r=usr.x=usr.y=0;usr.at=-1e9},onMove(f){moved=f},ren,scene,cam}
}
