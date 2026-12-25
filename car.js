/* Чорний кросовер. Кузов рахується з перерізів, блиск лаку від намальованого неба (matcap). */
(function(root){
root.Car3D=function(T){
  const G=new T.Group(),mats=[];
  const cap=f=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');f(x);return new T.CanvasTexture(c)};
  // лак: темний низ, смуга горизонту, небо зверху
  const paintT=cap(x=>{const g=x.createLinearGradient(0,0,0,256);[[0,'#aebccb'],[.07,'#6d7a89'],[.17,'#333a43'],[.3,'#191c21'],[.46,'#0c0d10'],[.62,'#070809'],[.82,'#0d0f12'],[1,'#22262b']].forEach(s=>g.addColorStop(...s));x.fillStyle=g;x.fillRect(0,0,256,256);
    const h=x.createRadialGradient(92,58,2,92,58,58);h.addColorStop(0,'rgba(255,255,255,.8)');h.addColorStop(.25,'rgba(205,220,236,.2)');h.addColorStop(1,'rgba(200,215,230,0)');x.fillStyle=h;x.fillRect(0,0,256,256);
    for(const s of[0,1]){const r=x.createLinearGradient(s?256:0,0,s?222:34,0);r.addColorStop(0,'rgba(150,172,194,.42)');r.addColorStop(1,'rgba(170,190,210,0)');x.fillStyle=r;x.fillRect(0,0,256,256)}});
  const glassT=cap(x=>{const g=x.createLinearGradient(0,0,0,256);[[0,'#c4d6e6'],[.14,'#7690a8'],[.32,'#30414f'],[.5,'#131a21'],[.75,'#090c10'],[1,'#161b21']].forEach(s=>g.addColorStop(...s));x.fillStyle=g;x.fillRect(0,0,256,256);x.fillStyle='rgba(225,238,250,.13)';x.beginPath();x.moveTo(30,256);x.lineTo(150,0);x.lineTo(196,0);x.lineTo(76,256);x.fill()});
  const metalT=cap(x=>{const g=x.createLinearGradient(0,0,0,256);[[0,'#ffffff'],[.3,'#c9d0d7'],[.48,'#7f8891'],[.56,'#4c535b'],[.75,'#8b949d'],[1,'#c4cad0']].forEach(s=>g.addColorStop(...s));x.fillStyle=g;x.fillRect(0,0,256,256)});
  const mc=(t,n,o)=>{const m=new T.MeshMatcapMaterial({matcap:t,side:T.DoubleSide,...o});mats.push([m,n]);return m};
  const paint=mc(paintT,.62),glass=mc(glassT,.42),metal=mc(metalT,.5),clad=new T.MeshLambertMaterial({color:'#1b1e22',side:T.DoubleSide}),tyre=new T.MeshLambertMaterial({color:'#101215'}),dark=new T.MeshBasicMaterial({color:'#08090b',side:T.DoubleSide}),
    tail=new T.MeshBasicMaterial({color:'#c8161c'}),tailB=new T.MeshBasicMaterial({color:'#ff4a42'}),head=new T.MeshBasicMaterial({color:'#f2f7ff'}),turn=[0,1].map(()=>new T.MeshBasicMaterial({color:'#8c1418'})),turnM=[0,1].map(()=>new T.MeshBasicMaterial({color:'#1a1d21'})),plate=new T.MeshBasicMaterial({color:'#e9edf0'});
  const put=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);G.add(o);return o};
  // поверхня: станції по довжині, у кожній півпрофіль [x,y]; згладжена в обидва боки
  const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
  const dens=(L,k)=>{const o=[],n=L.length;for(let i=0;i<n-1;i++)for(let j=0;j<k;j++){const A=L[Math.max(0,i-1)],B=L[i],C=L[i+1],D=L[Math.min(n-1,i+2)],t=j/k;o.push(B.map((_,q)=>Array.isArray(B[q])?B[q].map((_,w)=>cr(A[q][w],B[q][w],C[q][w],D[q][w],t)):cr(A[q],B[q],C[q],D[q],t)))}o.push(L[n-1]);return o};
  const skin=(st,m,{kz=5,kp=4,mirror=true,capE=true}={})=>{const S=dens(st.map(([z,...p])=>p.map(q=>[q[0],q[1],z])),kz).map(r=>dens(r,kp));const P=[],ix=[],rows=S.map(r=>mirror?r.concat(r.slice(0,-1).reverse().map(p=>[-p[0],p[1],p[2]])):r),N=rows[0].length;
    for(const r of rows)for(const p of r)P.push(...p);for(let i=0;i<rows.length-1;i++)for(let j=0;j<N-1;j++){const a=i*N+j,b=a+1,c=a+N,d=c+1;ix.push(a,c,b,b,c,d)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(ix);g.computeVertexNormals();put(g,m);
    if(capE)for(const r of[rows[0],rows[rows.length-1]]){const p=[],q=[],c=r.reduce((a,b)=>[a[0]+b[0]/N,a[1]+b[1]/N,a[2]+b[2]/N],[0,0,0]);p.push(...c);r.forEach(v=>p.push(...v));for(let j=0;j<N-1;j++)q.push(0,j+1,j+2);const e=new T.BufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute(p,3));e.setIndex(q);e.computeVertexNormals();put(e,m)}};
  // нижня частина кузова: поріг, бік, плече, капот і корма
  const B=(z,w,lo,mid,sh,top,tw)=>[z,[0,lo],[w*.82,lo],[w*.97,lo+.1],[w,mid],[w*.985,sh-.09],[w*.93,sh],[tw,top],[0,top+.015]];
  skin([B(-2.27,.77,.42,.62,.92,.97,.6),B(-2.2,.86,.36,.62,.98,1.04,.68),B(-1.98,.905,.31,.62,1.03,1.09,.74),B(-1.35,.92,.29,.62,1.02,1.08,.76),B(-.4,.905,.28,.6,.99,1.05,.76),B(.5,.905,.28,.6,.97,1.03,.76),B(1.05,.915,.28,.6,.965,1.045,.74),B(1.5,.915,.3,.6,.95,1.03,.7),B(1.9,.895,.33,.6,.91,.985,.66),B(2.12,.84,.36,.6,.84,.91,.6),B(2.24,.74,.4,.6,.75,.8,.52),B(2.275,.62,.46,.6,.68,.71,.42)],paint);
  // скло навколо салону
  const H=(z,b,wb,wt,t)=>[z,[wb,b],[wb*.985,b+(t-b)*.35],[wt+(wb-wt)*.3,b+(t-b)*.78],[wt,t-.045],[wt*.8,t],[0,t+.022]];
  const HS=[H(-2.1,1.04,.7,.62,1.1),H(-1.98,1.05,.76,.63,1.3),H(-1.78,1.05,.79,.64,1.52),H(-1.4,1.04,.8,.655,1.625),H(-.6,1.02,.81,.665,1.665),H(.05,1,.81,.66,1.645),H(.4,1,.8,.64,1.57),H(.8,1,.77,.63,1.34),H(1.2,1.0,.7,.6,1.05)];skin(HS,glass);
  const HD=dens(HS.map(([z,...p])=>p.map(q=>[q[0],q[1],z])),6).map(r=>dens(r,5)),sx=(z,y)=>{let i=0;while(i<HD.length-2&&HD[i+1][0][2]<z)i++;const a=HD[i],b=HD[i+1],t=Math.max(0,Math.min(1,(z-a[0][2])/(b[0][2]-a[0][2]))),r=a.map((p,k)=>[p[0]+(b[k][0]-p[0])*t,p[1]+(b[k][1]-p[1])*t]);for(let k=1;k<r.length;k++)if(r[k][1]>=y){const u=(y-r[k-1][1])/((r[k][1]-r[k-1][1])||1);return r[k-1][0]+(r[k][0]-r[k-1][0])*Math.max(0,u)}return r[r.length-6][0]};
  // дах, стійки, спойлер
  const K=(z,w,t)=>[z,[w+.045,t-.1],[w+.03,t-.03],[w*.82,t+.012],[0,t+.034]];
  skin([K(-1.86,.6,1.5),K(-1.72,.645,1.568),K(-1.4,.66,1.632),K(-.6,.67,1.672),K(.05,.665,1.652),K(.28,.65,1.615)],paint,{capE:false});
  skin([[-2.13,[.66,1.49],[.6,1.512],[0,1.53]],[-1.98,[.67,1.53],[.61,1.56],[0,1.578]],[-1.74,[.66,1.55],[.6,1.578],[0,1.6]]],paint,{capE:false});
  for(const s of[-1,1]){const pil=(b0,b1,t0,t1,y0,y1)=>{const P=[],ix=[],n=12,q=Math.max(1,Math.round(Math.abs(b1-b0)/.06)),w=q+1;for(let u=0;u<=n;u++){const f=u/n,y=y0+(y1-y0)*f;for(let i=0;i<w;i++){const g=i/q,z=(b0+(b1-b0)*g)*(1-f)+(t0+(t1-t0)*g)*f;P.push(s*(sx(z,y)+.014),y+.004,z);if(u<n&&i<q){const k=u*w+i;ix.push(k,k+1,k+w,k+1,k+w+1,k+w)}}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(ix);g.computeVertexNormals();put(g,paint)};
    pil(-2.03,-1.42,-1.72,-1.5,1.03,1.55);pil(-.42,-.32,-.42,-.33,1.0,1.63);pil(-1.32,-1.26,-1.3,-1.25,1.02,1.6);pil(.98,1.09,.33,.42,1.0,1.56);
    // хромована лінія під склом і рейлінг
    put(new T.BoxGeometry(.018,.022,2.72),metal,s*.822,1.025,-.36);skin([[-1.6,1.6],[-1.42,1.652],[-.6,1.7],[.02,1.682],[.2,1.64]].map(([z,y])=>[z,[s*.607,y-.035],[s*.607,y+.008],[s*.643,y+.008],[s*.643,y-.035]]),metal,{mirror:false,kz:4,kp:1});
    // дзеркало
    skin([[.62,[s*.93,1.05],[s*1.06,1.06],[s*1.07,1.15],[s*.95,1.17],[s*.93,1.05]],[.72,[s*.9,1.04],[s*1.09,1.04],[s*1.1,1.17],[s*.93,1.19],[s*.9,1.04]],[.84,[s*.92,1.07],[s*1.05,1.07],[s*1.06,1.14],[s*.95,1.15],[s*.92,1.07]]],paint,{mirror:false,kz:3,kp:3});
    // колеса: шина, диск, спиці, накладка арки
    for(const z of[-1.35,1.35]){const w=put(new T.CylinderGeometry(.355,.355,.24,36),tyre,s*.83,.355,z);w.rotation.z=Math.PI/2;const d=put(new T.CylinderGeometry(.262,.262,.02,32),dark,s*.948,.355,z);d.rotation.z=Math.PI/2;
      const rg=put(new T.TorusGeometry(.252,.016,8,36),metal,s*.955,.355,z);rg.rotation.y=Math.PI/2;for(let i=0;i<5;i++)for(const k of[-.13,.13]){const a=i*1.2566+k,p=put(new T.BoxGeometry(.018,.235,.03),metal,s*.957,.355+Math.cos(a)*.13,z+Math.sin(a)*.13);p.rotation.x=a}
      const ar=new T.TorusGeometry(.405,.05,8,28,Math.PI),am=put(ar,clad,s*.893,.355,z);am.rotation.y=Math.PI/2}
    put(new T.BoxGeometry(.06,.1,1.9),clad,s*.89,.31,0);
    // ліхтарі: витягнутий червоний клин, поворотник над ним, фара спереду
    skin([[-2.31,[s*.4,.905],[s*.8,.9],[s*.81,.985],[s*.42,.95],[s*.4,.905]],[-2.17,[s*.42,.9],[s*.885,.89],[s*.89,1.0],[s*.44,.965],[s*.42,.9]],[-2.0,[s*.88,.945],[s*.926,.94],[s*.926,.985],[s*.88,.985],[s*.88,.945]]],tail,{mirror:false,kz:3,kp:3});
    put(new T.BoxGeometry(.33,.022,.03),tailB,s*.62,.93,-2.315);
    put(new T.BoxGeometry(.24,.035,.05),turn[s<0?0:1],s*.72,.872,-2.272);put(new T.BoxGeometry(.03,.03,.1),turnM[s<0?0:1],s*1.093,1.1,.73);
    // фара: темне скло і дві світлові риски
    skin([[1.88,[s*.78,.86],[s*.886,.85],[s*.88,.915],[s*.78,.93],[s*.78,.86]],[2.1,[s*.52,.74],[s*.838,.73],[s*.832,.825],[s*.54,.86],[s*.52,.74]],[2.25,[s*.46,.69],[s*.735,.69],[s*.735,.75],[s*.48,.77],[s*.46,.69]]],dark,{mirror:false,kz:3,kp:3});
    for(const y of[.715,.755])put(new T.BoxGeometry(.2,.016,.03),head,s*.61,y,2.262);put(new T.BoxGeometry(.18,.03,.03),turnM[s<0?0:1],s*.66,.5,2.262);
    const ex=put(new T.CylinderGeometry(.05,.05,.1,18),metal,s*.52,.37,-2.27);ex.rotation.x=Math.PI/2}
  // задній бампер, номер, антена, люк
  skin([[-2.3,[.0,.35],[.7,.36],[.77,.5],[.7,.58],[0,.58]],[-2.16,[0,.33],[.78,.34],[.86,.48],[.85,.58],[0,.58]]],clad);
  // перед: решітка з горизонтальних ламелей, нижній бампер
  skin([[2.2,[0,.46],[.44,.47],[.5,.6],[.4,.67],[0,.67]],[2.288,[0,.48],[.4,.49],[.455,.6],[.37,.655],[0,.655]]],dark);for(const y of[.52,.56,.6,.64])put(new T.BoxGeometry(.78-Math.abs(y-.6)*1.2,.008,.02),metal,0,y,2.29);
  skin([[2.08,[0,.32],[.74,.34],[.84,.44],[0,.45]],[2.285,[0,.35],[.58,.36],[.66,.44],[0,.45]]],clad);
  put(new T.BoxGeometry(.52,.115,.02),plate,0,.74,-2.285);put(new T.BoxGeometry(.52,.11,.02),plate,0,.42,2.3);put(new T.BoxGeometry(.9,.018,.03),metal,0,.845,-2.285);
  skin([[-1.32,[.012,1.655],[.02,1.67],[0,1.76]],[-1.1,[.02,1.65],[.02,1.67],[0,1.69]]],paint,{kz:2,kp:2});
  const sun=put(new T.PlaneGeometry(.86,.72),glass,0,1.702,-.16);sun.rotation.x=-Math.PI/2+.02;
  // ---- світло: стопи, поворотники
  let nt=false,ph=0,br=0;
  return{g:G,night(n){nt=n;for(const[m,k]of mats)m.color.setScalar(n?k:1);clad.color.set(n?'#0d0f12':'#1b1e22');tyre.color.set(n?'#08090b':'#101215')},
    light(dt,side,brake){ph=side?(ph+dt)%.76:0;const on=side&&ph<.4;[turn,turnM].forEach((L,q)=>L.forEach((m,i)=>m.color.set(on&&(side<0?1:0)===i?'#ffae1f':q?'#1a1d21':nt?'#6d0c10':'#8c1418')));br+=((brake?1:0)-br)*Math.min(1,dt*12);tail.color.set(nt?'#a40f15':'#b3141b').lerp(new T.Color('#ff2a22'),br);tailB.color.set(nt?'#ff3a33':'#e8453e').lerp(new T.Color('#ffc4bd'),br)}}}
})(typeof window!=='undefined'?window:globalThis);
