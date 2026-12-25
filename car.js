/* Чорний кросовер власної форми. Кузов: гладкі поверхні з контурів у плані й висот, як у справжніх кузовних моделей.
   Скло, щілини дверей, ліхтарі, пластик намальовані в атласі; лак і скло відбивають небо, горизонт і дорогу. */
(function(root){
root.Car3D=function(T){
  const G=new T.Group(),{abs,min,max,cos,sin,PI,hypot,round,sign}=Math,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
  const WF=1.38,WR=-1.33,WY=.36,AR=.405;
  const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
  const spl=(P,k)=>{const o=[],n=P.length;for(let i=0;i<n-1;i++)for(let j=0;j<k;j++)o.push(P[i].map((_,q)=>cr(P[max(0,i-1)][q],P[i][q],P[i+1][q],P[min(n-1,i+2)][q],j/k)));o.push(P[n-1].slice());return o};
  // крива y(z) за вузлами, без викидів
  const crv=K=>z=>{let i=0;if(z<=K[0][0])return K[0][1];if(z>=K[K.length-1][0])return K[K.length-1][1];while(K[i+1][0]<z)i++;const[a,b]=[K[i],K[i+1]],h=b[0]-a[0],d=j=>{const p=K[j-1],q=K[j],r=K[j+1];if(!p||!r)return p?(q[1]-p[1])/(q[0]-p[0]):(r[1]-q[1])/(r[0]-q[0]);return(r[1]-p[1])/(r[0]-p[0])},t=(z-a[0])/h,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*a[1]+(t3-2*t2+t)*h*d(i)+(-2*t3+3*t2)*b[1]+(t3-t2)*h*d(i+1)};
  const top=crv([[-2.3,1.03],[-2.1,1.085],[-1.6,1.095],[-.8,1.07],[.2,1.045],[1.1,1.02],[1.6,.985],[1.95,.93],[2.18,.845],[2.3,.79]]),
    roof=crv([[-2.05,1.49],[-1.75,1.565],[-1.2,1.63],[-.6,1.66],[-.15,1.65],[.15,1.605],[.35,1.545]]),low=crv([[-2.3,.36],[-1.9,.27],[-1,.24],[1,.24],[1.9,.25],[2.3,.33]]);
  // ---- атлас: колір і властивості
  const PX=425,FX=470,SZ=2048,A=document.createElement('canvas'),Bc=document.createElement('canvas');A.width=A.height=Bc.width=Bc.height=SZ;const a=A.getContext('2d'),b=Bc.getContext('2d');
  // b: R відбиття, G стопи/габарити, B поворотник або фара
  const VW={s:[8,8,PX,(z,y)=>[8+(z+2.38)*PX,8+(1.74-y)*PX]],t:[0,0,PX,(x,z)=>[8+(z+2.38)*PX,826+abs(x)*PX]],r:[0,0,FX,(x,y)=>[490+x*FX,1200+(1.74-y)*FX]],f:[0,0,FX,(x,y)=>[1500+x*FX,1200+(1.74-y)*FX]]};
  const both=(col,pr,f)=>{for(const[c,s]of[[a,col],[b,pr]]){c.fillStyle=c.strokeStyle=s;f(c)}};
  const PAINT=['#0b0c0f','rgb(140,0,0)'],GLASS=['#0d1217','rgb(205,0,0)'],PLAST=['#1c1e21','rgb(28,0,0)'],GAP=['#010102','rgb(0,0,0)'],BLACK=['#08090a','rgb(120,0,0)'],CHR=['#aab2ba','rgb(255,0,0)'],LENS=['#120507','rgb(190,0,0)'];
  both(...PAINT,c=>c.fillRect(0,0,SZ,SZ));
  const path=(v,P,m,close=true)=>c=>{const q=P.map(p=>v==='t'?[8+(p[1]+2.38)*PX,826+p[0]*PX]:VW[v][3](m?-p[0]:p[0],p[1]));c.beginPath();if(P.r){const n=q.length;for(let i=0;i<n;i++){const p0=q[(i+n-1)%n],p=q[i],p1=q[(i+1)%n],r=(P[i][2]??P.r)*VW[v][2],l0=hypot(p0[0]-p[0],p0[1]-p[1]),l1=hypot(p1[0]-p[0],p1[1]-p[1]),k=min(r,l0/2,l1/2),A0=[p[0]+(p0[0]-p[0])*k/l0,p[1]+(p0[1]-p[1])*k/l0],A1=[p[0]+(p1[0]-p[0])*k/l1,p[1]+(p1[1]-p[1])*k/l1];i?c.lineTo(...A0):c.moveTo(...A0);c.quadraticCurveTo(...p,...A1)}c.closePath()}else{q.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));if(close)c.closePath()}};
  const R=(P,r)=>{P.r=r;return P};
  const fill=(v,P,M,m)=>both(...M,c=>{path(v,P,m)(c);c.fill()}),line=(v,P,M,w,m)=>both(...M,c=>{path(v,P,m,false)(c);c.lineWidth=w*VW[v][2];c.lineJoin=c.lineCap='round';c.stroke()}),two=(f,...q)=>{f(...q,false);f(...q,true)};
  const lin=(f,z0,z1,n=24)=>Array.from({length:n+1},(_,i)=>{const z=lerp(z0,z1,i/n);return[z,f(z)]});
  // бік: пластиковий низ і арки
  fill('s',[...lin(()=>.405,-2.4,2.4,2),[2.4,0],[-2.4,0]],PLAST);fill('s',[[1.8,.44],[2.4,.52],[2.4,0],[1.8,0]],PLAST);fill('s',[[-1.75,.46],[-2.4,.56],[-2.4,0],[-1.75,0]],PLAST);
  for(const z of[WF,WR])both(...PLAST,c=>{const[x,y]=VW.s[3](z,WY);c.beginPath();c.arc(x,y,(AR+.062)*PX,0,7);c.fill()});
  line('s',lin(()=>.408,WR+.46,WF-.46,2),GAP,.005);
  // щілини дверей, люк бака, бампери
  const dt=z=>top(z)-.004,G5=.0068;
  line('s',[[.94,dt(.94)],[.93,.9],[.905,.62],[.885,.41]],GAP,G5);line('s',[[-.055,dt(-.055)],[-.05,.8],[-.06,.41]],GAP,G5);line('s',[[-1.12,dt(-1.12)],[-1.1,.98],[-1.0,.86],[-.9,.72],[-.86,.6],[-.845,.41]],GAP,G5);
  line('s',[[.98,dt(.98)-.015],[1.5,.965],[1.9,.905],[2.05,.86]],GAP,G5);line('s',[[1.83,.41],[1.88,.62],[1.93,.76],[2.05,.79]],GAP,G5);line('s',[[-1.8,.47],[-1.86,.66],[-1.93,.8],[-2.2,.83]],GAP,G5);
  both(...GAP,c=>{const[x,y]=VW.s[3](-1.62,.93);c.lineWidth=.006*PX;c.beginPath();c.roundRect?c.roundRect(x-.075*PX,y-.068*PX,.15*PX,.136*PX,.045*PX):c.rect(x-.075*PX,y-.068*PX,.15*PX,.136*PX);c.stroke()});
  for(const z of[.075,-.94]){fill('s',R([[z,.945],[z+.215,.938],[z+.215,.905],[z,.912]],.016),GAP);fill('s',R([[z+.004,.941],[z+.21,.934],[z+.21,.912],[z+.004,.919]],.011),['#14161a','rgb(170,0,0)'])}
  // вікна збоку
  const re=z=>roof(z)-.085,wb=z=>top(z)+.028;const DLO=[[.83,wb(.83)+.005],...lin(wb,.76,-1.3,10),[-1.42,wb(-1.42)+.03],[-1.68,1.34],[-1.6,1.42],...lin(re,-1.4,-.12,8),[.05,re(.05)-.02],[.25,1.455],[.5,1.3],[.71,1.16]];
  fill('s',DLO.map(([z,y])=>[z,y]),['#050607','rgb(150,0,0)']);line('s',[...DLO,DLO[0]],['#050607','rgb(150,0,0)'],.03);
  const win=P=>fill('s',R(P,.03),GLASS);
  win([[.74,wb(.74)+.014,.01],[.0,wb(0)+.014],[.0,re(0)-.018],[.07,re(.07)-.034],[.25,1.43],[.49,1.282]]);win([[-.09,wb(-.09)+.014],[-1.0,wb(-1)+.014],[-1.05,re(-1.05)-.012],[-.09,re(-.09)-.012]]);win([[-1.08,wb(-1.08)+.014],[-1.35,wb(-1.35)+.016],[-1.61,1.335],[-1.53,1.408,.02],[-1.12,re(-1.12)-.012]]);
  line('s',lin(z=>top(z)+.012,.8,-1.4,14),CHR,.011);
  // корма
  fill('r',[[-1.2,.53],[1.2,.53],[1.2,0],[-1.2,0]],PLAST);fill('r',R([[-.66,1.115],[.66,1.115],[.565,1.44],[-.565,1.44]],.07),['#050607','rgb(150,0,0)']);fill('r',R([[-.63,1.14],[.63,1.14],[.54,1.42],[-.54,1.42]],.06),GLASS);
  for(let i=0;i<10;i++)line('r',[[-.56,1.18+i*.021],[.56,1.18+i*.021]],['#1b1510','rgb(190,0,0)'],.0016);line('r',[[-.02,1.135],[.3,1.17],[.36,1.176]],['#020202','rgb(20,0,0)'],.014);
  two((P,q,m)=>line('r',P,q,G5,m),[[.72,1.1],[.735,.86],[.7,.6],[.64,.575],[0,.575]],GAP);two((P,q,m)=>line('r',P,q,G5,m),[[.73,.835],[1,.85]],GAP);
  // ліхтарі: темна лінза, світлова лінія, стоп і поворотник
  fill('r',R([[-1,.99],[1,.99],[1,1.066],[-1,1.066]],.004),['#060607','rgb(165,0,0)']);
  two((P,q,m)=>fill('r',P,q,m),R([[.4,.968],[1,.93],[1,1.078],[.44,1.066]],.02),LENS);two((P,q,m)=>line('r',P,q,.016,m),[[.45,1.047],[1,1.054]],['#ff2a20','rgb(60,255,0)']);two((P,q,m)=>line('r',P,q,.009,m),[[.0,1.028],[.42,1.028]],['#c81a16','rgb(80,150,0)']);
  two((P,q,m)=>fill('r',P,q,m),R([[.47,.992],[.7,.976],[.7,1.022],[.48,1.026]],.008),['#7d0d10','rgb(90,120,0)']);two((P,q,m)=>fill('r',P,q,m),R([[.72,.974],[1,.952],[1,1.02],[.72,1.022]],.006),['#5a1a0c','rgb(90,0,150)']);
  fill('s',R([[-2.4,.93],[-1.99,.985],[-1.97,1.03],[-2.4,1.078]],.012),LENS);line('s',[[-2.4,1.054],[-2.02,1.022]],['#ff2a20','rgb(60,255,0)'],.015);fill('s',R([[-2.4,.955],[-2.1,.984],[-2.1,1.012],[-2.4,1.022]],.004),['#5a1a0c','rgb(90,0,150)']);
  fill('r',R([[-.33,.755],[.33,.755],[.31,.92],[-.31,.92]],.03),['#060708','rgb(90,0,0)']);fill('r',R([[-.26,.78],[.26,.78],[.26,.892],[-.26,.892]],.008),['#dfe3e6','rgb(16,0,0)']);line('r',[[-.31,.94],[.31,.94]],CHR,.01);
  two((P,q,m)=>fill('r',P,q,m),R([[.56,.455],[.82,.47],[.82,.495],[.56,.48]],.01),['#8a1014','rgb(120,60,0)']);
  // перед: суцільна темна смуга з фарами, решітка внизу
  fill('f',[[-1.2,.5],[1.2,.5],[1.2,0],[-1.2,0]],PLAST);fill('f',R([[-1,.735],[1,.735],[1,.832],[-1,.832]],.004),['#050607','rgb(180,0,0)']);
  two((P,q,m)=>line('f',P,q,.014,m),[[.36,.815],[1,.818]],['#e9f1ff','rgb(120,0,255)']);two((P,q,m)=>fill('f',P,q,m),R([[.5,.752],[.62,.752],[.62,.795],[.5,.795]],.012),['#cfdcec','rgb(255,0,255)']);two((P,q,m)=>fill('f',P,q,m),R([[.65,.752],[.77,.752],[.77,.795],[.65,.795]],.012),['#cfdcec','rgb(255,0,255)']);
  fill('s',R([[2.4,.735],[2.02,.77],[2.0,.815],[2.4,.832]],.012),['#050607','rgb(180,0,0)']);line('s',[[2.4,.818],[2.04,.806]],['#e9f1ff','rgb(120,0,255)'],.013);
  fill('f',R([[-.62,.42],[.62,.42],[.7,.64],[-.7,.64]],.05),['#050506','rgb(20,0,0)']);for(let i=0;i<6;i++)line('f',[[-.6-.012*i,.45+i*.032],[.6+.012*i,.45+i*.032]],['#2b2f34','rgb(110,0,0)'],.008);fill('f',R([[-.26,.5],[.26,.5],[.26,.612],[-.26,.612]],.008),['#dfe3e6','rgb(16,0,0)']);line('f',[[-.7,.3],[.7,.3]],CHR,.02);
  two((P,q,m)=>line('f',P,q,G5,m),[[0,.846],[.7,.85],[1,.86]],GAP);
  // зверху: лобове скло, скляний дах, капот
  const tp=(P,M)=>fill('t',P,M),tl=(P,M,w)=>line('t',P,M,w);
  tp([[-.02,1.12],[.5,1.08],[.7,.95],[.74,.8],[.57,.31],[-.02,.375]],['#050607','rgb(150,0,0)']);tp(R([[-.05,1.05],[.48,1.01],[.655,.9],[.665,.83],[.54,.375],[-.05,.425]],.03),GLASS);
  tp(R([[-.05,.13],[.45,.1],[.47,-1.05],[-.05,-1.07]],.05),['#07090b','rgb(215,0,0)']);tl([[-.02,-.47],[.46,-.47]],['#020203','rgb(40,0,0)'],.022);tl([[.55,.16],[.575,-.6],[.56,-1.6]],GAP,.009);
  tl([[.79,1.02],[.745,1.7],[.66,2.03],[.45,2.13],[0,2.165]],GAP,G5);tl([[-.02,1.125],[.5,1.09],[.74,.96]],['#0a0b0c','rgb(20,0,0)'],.05);tl([[.06,1.07],[.55,.95]],['#020202','rgb(20,0,0)'],.013);
  
  const tx=c=>{const t=new T.CanvasTexture(c);t.anisotropy=8;t.flipY=false;return t};
  const U={t0:{value:tx(A)},t1:{value:tx(Bc)},sky:{value:new T.Color('#9cc4ec')},hor:{value:new T.Color('#eef3f7')},gnd:{value:new T.Color('#8c929d')},sun:{value:new T.Vector3(-.5,.78,.38).normalize()},sunI:{value:1},amb:{value:1},tail:{value:.55},tl:{value:0},tr:{value:0},hd:{value:.35},lamp:{value:0},wh:{value:1},np:{value:0}};
  const mat=(o={},def={})=>new T.ShaderMaterial({uniforms:{...U,base:{value:new T.Color(o.c||'#0b0c0f')},refl:{value:o.r??.55}},defines:def,side:T.DoubleSide,transparent:true,vertexShader:`varying vec3 P;varying vec3 N;varying vec3 Wp;varying vec2 vUv;void main(){P=position;vUv=uv;N=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(position,1.);Wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`varying vec3 P;varying vec3 N;varying vec3 Wp;varying vec2 vUv;uniform sampler2D t0,t1;uniform vec3 sky,hor,gnd,sun,base;uniform float sunI,amb,tail,tl,tr,hd,lamp,refl,wh,np;
    vec3 env(vec3 r){float y=r.y;vec3 c=mix(hor,sky,pow(clamp(y,0.,1.),.55));
      float az=atan(r.x,r.z);float sk=.07+.05*sin(az*7.)+.035*sin(az*17.+1.7)+.02*sin(az*41.);c=mix(c,hor*.42,smoothstep(sk+.02,sk-.02,y)*smoothstep(-.02,.0,y)*.8);
      c+=hor*.35*smoothstep(.2,.0,abs(y-.5-.1*sin(az*2.+.6)))*smoothstep(.97,.75,y);c=mix(c,gnd*(.75+.25*smoothstep(-.02,-.5,y)),smoothstep(.0,-.03,y));
      float s=max(dot(r,sun),0.);c+=vec3(1.,.96,.88)*sunI*(pow(s,900.)*9.+pow(s,60.)*.5+pow(s,8.)*.12);
      c+=vec3(1.,.8,.5)*lamp*smoothstep(.965,1.,sin(dot(Wp.xz,vec2(.11,.13))+r.x*5.+r.z*4.))*smoothstep(.35,.8,y);return c;}
    void main(){vec3 n=normalize(N),v=normalize(cameraPosition-Wp);if(dot(n,v)<0.)n=-n;
      #ifdef BODY
      if(abs(P.x)>.58&&P.y<.95){float q=min(length(P.zy-vec2(${WF},${WY})),length(P.zy-vec2(${WR},${WY})));if(q<${AR})discard;}
      vec3 al=texture2D(t0,vUv).rgb;vec3 k=texture2D(t1,vUv).rgb;
      #else
      vec3 al=base;vec3 k=vec3(refl,0.,0.);
      #endif
      // уночі та сама машина в перламутровій фарбі: чорну на темній дорозі не видно
      float pm=np*smoothstep(.07,.025,abs(k.r-.549))*smoothstep(.034,.05,al.b)*smoothstep(.2,.1,al.r);al=mix(al,vec3(.86,.89,.94),pm);
      float gl=k.r,nv=max(dot(n,v),0.),metal=smoothstep(.9,1.,gl);float ao=mix(.35,1.,smoothstep(.15,.95,P.y));
      #ifdef WHEEL
      ao=.8;
      #endif
      vec3 r=reflect(-v,n),amc=mix(gnd*.55,mix(hor,sky,.35),n.y*.5+.5)*amb;
      vec3 c=al*(amc+sunI*.75*max(dot(n,sun),0.))*ao*(1.-metal*.7);
      float f0=mix(.19,.23,smoothstep(.6,.85,gl));vec3 F=mix(vec3(f0+(1.-f0)*pow(1.-nv,5.)),al+.1,metal);float g=smoothstep(.12,.5,gl);
      c+=env(r)*F*g*mix(ao,1.,.35)*mix(1.,1.25,smoothstep(.6,.85,gl)*(1.-metal));
      c+=vec3(hor)*(1.-g)*.05*pow(1.-nv,3.)*ao;
      c+=al*pm*(.36+.34*n.y+.10*max(dot(n,normalize(vec3(-.5,.3,-.4))),0.))*mix(.75,1.,ao);
      #ifdef BODY
      c+=vec3(1.,.10,.07)*k.g*tail*1.25+vec3(1.,.5,.3)*pow(k.g,3.)*max(tail-.6,0.);
      if(P.z<0.||abs(P.x)>2.)c=mix(c,vec3(1.,.62,.10),k.b*1.6*(P.x>0.?tl:tr));else c+=vec3(.95,.98,1.)*k.b*hd;
      #endif
      gl_FragColor=vec4(c,1.);}`});
  const BODY=mat({},{BODY:1}),M1=(c,r,d)=>mat({c,r},d),MP=M1('#0b0c0f',.55),MK=M1('#17191c',.1),MG=M1('#0b1015',.8),MC=M1('#9aa2ab',1);
  // ---- поверхні: ряд за рядом, один бік, потім дзеркало; нормалі зшиті по всьому кузову
  const V=[],UVs=[],IX=[];const uvOf=(k,p)=>{const q=k==='s'?VW.s[3](p[2],p[1]):k==='t'?VW.t[3](p[0],p[2]):VW[k][3](p[0],p[1]);return[q[0]/SZ,q[1]/SZ]};
  const grid=(rows,reg)=>{for(const m of[1,-1])for(let i=0;i<rows.length-1;i++)for(let j=0;j<rows[0].length-1;j++){const k=reg(i,j),q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([a,b])=>{const p=rows[a][b];return[p[0]*m,p[1],p[2]]});const s=V.length/3;for(const p of q){V.push(...p);UVs.push(...uvOf(k,p))}m>0?IX.push(s,s+1,s+2,s,s+2,s+3):IX.push(s,s+2,s+1,s,s+3,s+2)}};
  // нижній кузов: контур у плані × рівні по висоті
  const lev=[[0,.80,-.09],[.05,.865,-.035],[.14,.902,-.01],[.27,.913,0],[.42,.903,0],[.56,.905,-.004],[.70,.916,-.012],[.82,.924,-.022],[.90,.918,-.04],[.955,.893,-.066],[.985,.86,-.1],[1,.825,-.14]];
  const plan=(w,e)=>{const f=2.295+e,r=-2.29-e*.75;return spl([[0,f],[.3,f-.012],[.56,f-.055],[w-.17,f-.17],[w-.065,f-.36],[w-.018,f-.62],[w-.004,1.1],[w-.012,.4],[w-.012,-.4],[w+.004,-1.1],[w+.002,-1.62],[w-.03,r+.42],[w-.075,r+.2],[w-.17,r+.075],[.52,r+.022],[.26,r+.004],[0,r]],7)};
  const Lv=spl(lev,3),LR=Lv.map(([h,w,e])=>plan(w,e).map(([x,z])=>{const lo=low(z),t=top(z);let y=lerp(lo,t,h),X=x;const q=min(hypot(z-WF,y-WY),hypot(z-WR,y-WY));if(x>.6)X+=.018*ss(.53,.45,q);return[X,y,z]}));
  const N0=LR[0].length,fr=j=>j<24?'f':j>=N0-1-24?'r':'s';grid(LR,(i,j)=>fr(j));
  // верх нижнього кузова: капот і підвіконня
  const edge=LR[LR.length-1],deck=[1,.93,.8,.62,.42,.2,0].map(c=>edge.map(([x,y,z])=>[x*c,y+(z>1?.052:.03)*(1-c**2.2)*ss(2.3,1.9,z)+(z>1.1?.012*Math.exp(-(((c-.72)/.12)**2))*ss(2.1,1.7,z):0),z+(z>2.1?(1-c)*.0:0)]));grid(deck,()=>'t');
  // салон
  const GB=spl([[0,1.15],[.3,1.13],[.55,1.05],[.715,.89],[.782,.68],[.806,.22],[.812,-.45],[.808,-1.1],[.785,-1.62],[.745,-1.93],[.66,-2.1],[.45,-2.17],[.2,-2.19],[0,-2.19]],7),GT=spl([[0,.35],[.24,.335],[.42,.295],[.535,.21],[.592,.05],[.622,-.22],[.634,-.6],[.63,-1.05],[.608,-1.45],[.57,-1.7],[.49,-1.81],[.33,-1.855],[.15,-1.87],[0,-1.87]],7);
  const GR=[0,.12,.28,.46,.64,.8,.91,.97,1].map(h=>GB.map((p,j)=>{const q=GT[j],y0=top(p[1])-.02,y1=roof(q[1])-.052,z=lerp(p[1],q[1],h),bl=sin(h*PI)*.022,rr=h>.85?ss(.85,1,h):0;return[max(0,lerp(p[0],q[0],h)+(p[0]>.02?bl:0)-rr*.012),lerp(y0,y1,h)+rr*.014,z+bl*(p[1]>.9?1:p[1]<-1.9?-1:0)]}));
  const gr=j=>j<21?'t':j>=GB.length-1-24?'r':'s';grid(GR,(i,j)=>gr(j));
  const te=GR[GR.length-1];grid([1,.965,.9,.78,.6,.4,.2,0].map(c=>te.map(([x,y,z])=>[x*c,y+(roof(z)-y)*(1-c**3.2),z])),()=>'t');
  {const g=new T.BufferGeometry(),n=V.length/3,nr=new Float32Array(n*3),H=new Map(),ky=i=>round(V[i*3]*500)+','+round(V[i*3+1]*500)+','+round(V[i*3+2]*500);
    const fn=[];for(let i=0;i<IX.length;i+=3){const[p,q,r]=[IX[i],IX[i+1],IX[i+2]],s=k=>[V[k*3],V[k*3+1],V[k*3+2]],A=s(p),B=s(q),C=s(r),u=B.map((x,k)=>x-A[k]),w=C.map((x,k)=>x-A[k]),f=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];if(f[0]*A[0]*1.2+f[1]*(A[1]-.75)+f[2]*A[2]*.35<0)f.forEach((x,k)=>f[k]=-x);for(const k of[p,q,r]){const h=ky(k);let o=H.get(h);if(!o)H.set(h,o=[]);o.push(f);(fn[k]=fn[k]||[0,0,0]);fn[k][0]+=f[0];fn[k][1]+=f[1];fn[k][2]+=f[2]}}
    for(let i=0;i<n;i++){const m=fn[i]||[0,1,0],l=hypot(...m)||1,s=[0,0,0];for(const f of H.get(ky(i))||[]){const L=hypot(...f);if(L>1e-9&&(f[0]*m[0]+f[1]*m[1]+f[2]*m[2])/L/l>.72){s[0]+=f[0];s[1]+=f[1];s[2]+=f[2]}}const q=hypot(...s)||1;nr.set([s[0]/q,s[1]/q,s[2]/q],i*3)}
    g.setAttribute('position',new T.Float32BufferAttribute(V,3));g.setAttribute('normal',new T.BufferAttribute(nr,3));g.setAttribute('uv',new T.Float32BufferAttribute(UVs,2));g.setIndex(IX);G.add(new T.Mesh(g,BODY))}
  const put=(g,m,x=0,y=0,z=0,p=G)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};
  const tube=(S,m,k=6,n=20)=>{const Q=spl(S.map(s=>[...s,3].slice(0,6)),k),P=[],I=[];Q.forEach(([z,cx,cy,w,h,e=3])=>{for(let i=0;i<n;i++){const t=i/n*2*PI,c=cos(t),s=sin(t);P.push(cx+sign(c)*abs(c)**(2/e)*w,cy+sign(s)*abs(s)**(2/e)*h,z)}});for(let i=0;i<Q.length-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n;I.push(a,b,a+n,b,b+n,a+n)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return put(g,m)};
  // спойлер на даху, антена, дзеркала, вихлоп, арки зсередини
  {const P=[],I=[],rows=[[-1.7,.0,.004],[-1.88,-.004,.006],[-2.02,-.012,.002],[-2.04,-.034,-.004],[-1.94,-.07,-.02]],n=21;rows.forEach(([z,d,e])=>{for(let j=0;j<n;j++){const x=lerp(-.6,.6,j/(n-1)),c=abs(x)/.6;P.push(x,roof(max(z,-2.05))+d+.008-.05*c**3.2,z+.06*c**2.5)}});for(let i=0;i<rows.length-1;i++)for(let j=0;j<n-1;j++){const a=i*n+j;I.push(a,a+1,a+n,a+1,a+n+1,a+n)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();put(g,MP);put(new T.BoxGeometry(.3,.012,.02),M1('#5a0d10',.3),0,1.462,-2.03)}
  tube([[-1.62,0,1.58,.004,.002],[-1.56,0,1.645,.012,.062,2],[-1.45,0,1.63,.02,.04,2],[-1.32,0,1.628,.004,.006]],MP,5,12);
  const wheels=[];
  for(const s of[-1,1]){tube([[.6,s*.985,1.115,.02,.02],[.62,s*1.0,1.115,.085,.062],[.68,s*1.0,1.115,.098,.072],[.76,s*.985,1.11,.07,.052],[.81,s*.965,1.105,.01,.01]],MP,5,18);const mg=put(new T.PlaneGeometry(.165,.115),MC,s*1.0,1.115,.598);mg.rotation.y=PI;tube([[.64,s*.88,1.06,.075,.014],[.72,s*.88,1.06,.075,.014]],MK,2,10);
    const ex=put(new T.CylinderGeometry(.052,.052,.12,24,1,true),MC,s*.56,.335,-2.17);ex.rotation.x=PI/2;const ei=put(new T.CircleGeometry(.046,20),M1('#050505',0),s*.56,.335,-2.205);ei.rotation.y=PI;
    for(const z of[WF,WR]){const h=put(new T.CylinderGeometry(AR+.012,AR+.012,.36,40,1,true),M1('#070809',0),s*.74,WY,z);h.rotation.z=PI/2;
      // колесо: профіль шини, обід, п'ять подвійних спиць
      const w=new T.Group();w.position.set(s*.79,WY,z);G.add(w);wheels.push(w);const pr=[[.262,-.1],[.3,-.112],[.335,-.11],[.352,-.09],[.358,-.05],[.358,.05],[.352,.09],[.335,.11],[.3,.112],[.266,.1]].map(p=>new T.Vector2(...p)),ty=put(new T.LatheGeometry(pr,48),M1('#131416',.12,{WHEEL:1}),0,0,0,w);ty.rotation.z=PI/2;
      const rm=put(new T.LatheGeometry([[.2,-.05],[.245,.02],[.252,.09],[.268,.104],[.272,.096]].map(p=>new T.Vector2(...p)),48),M1('#6d747c',1,{WHEEL:1}),0,0,0,w);rm.rotation.z=-s*PI/2;const bk=put(new T.CircleGeometry(.25,32),M1('#0a0b0c',.05,{WHEEL:1}),s*.02,0,0,w);bk.rotation.y=s*PI/2;const bd=put(new T.CircleGeometry(.155,28),M1('#4b5158',.6,{WHEEL:1}),s*.03,0,0,w);bd.rotation.y=s*PI/2;
      const sp=new T.Shape();sp.moveTo(-.02,.04);sp.lineTo(-.03,.25);sp.lineTo(-.008,.256);sp.lineTo(.006,.05);sp.lineTo(-.006,.04);const sg=new T.ExtrudeGeometry(sp,{depth:.022,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:2}),sm=M1('#8d959e',1,{WHEEL:1});for(let i=0;i<5;i++)for(const k of[-1,1]){const q=put(sg,sm,s*.06,0,0,w);q.rotation.order='YXZ';q.rotation.y=s*PI/2;q.scale.x=k;q.rotation.z=i*2*PI/5+k*.14}
      const cp=put(new T.CylinderGeometry(.036,.042,.03,20),M1('#22262b',.6,{WHEEL:1}),s*.085,0,0,w);cp.rotation.z=PI/2}}
  const un=put(new T.PlaneGeometry(1.5,4.2),M1('#050607',0),0,.25,0);un.rotation.x=PI/2;
  let ph=0,br=0,nt=false;const cv=(u,c)=>U[u].value.set(c);
  const api={g:G,night(n){nt=n;cv('sky',n?'#0c1424':'#9cc4ec');cv('hor',n?'#39475e':'#eef3f7');cv('gnd',n?'#262c36':'#8c929d');U.sunI.value=n?.0:1;U.amb.value=n?.7:1;U.lamp.value=n?.9:0;U.hd.value=n?1.2:.35;U.np.value=n?1:0},
    roll(d){for(const w of wheels)w.rotation.x+=d/.36},
    light(dt,side,brake){ph=side?(ph+dt)%.76:0;const on=side&&ph<.4?1:0;U.tl.value=side<0?on:0;U.tr.value=side>0?on:0;br+=((brake?1:0)-br)*min(1,dt*12);U.tail.value=(nt?.8:.4)+br*.75;if(api.glow)api.glow.opacity=(nt?.35:0)+br*(nt?.5:.3)}};return api}
})(typeof window!=='undefined'?window:globalThis);
