/* tło tylko do filmu: niebo z chmurami, pola, dalekie lasy; uruchamiane w przeglądarce */
window.zrobTlo=()=>{
 let z=1234567;const R=()=>(z=(z*16807)%2147483647)/2147483647;
 /* powtarzalny szum: suma warstw wygładzonych losowych siatek */
 const szum=(N,sk)=>{const A=new Float32Array(N*N);let am=1,su=0;for(const s of sk){const G=new Float32Array(s*s).map(R);for(let y=0;y<N;y++){const v=y*s/N,j=v|0,f=v-j,fy=f*f*(3-2*f);for(let x=0;x<N;x++){const u=x*s/N,i=u|0,g=u-i,fx=g*g*(3-2*g),i1=(i+1)%s,j1=(j+1)%s;A[y*N+x]+=am*((G[j*s+i]*(1-fx)+G[j*s+i1]*fx)*(1-fy)+(G[j1*s+i]*(1-fx)+G[j1*s+i1]*fx)*fy)}}su+=am;am*=.55}
  let a=9,b=-9;for(const v of A){a=Math.min(a,v);b=Math.max(b,v)}return A.map(v=>(v-a)/(b-a))};
 const plotno=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const tekst=(c,rep)=>{const t=new THREE.CanvasTexture(c);t.anisotropy=ren.capabilities.getMaxAnisotropy();if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
 const szary=(A,N)=>{const c=plotno(N,N),g=c.getContext('2d'),d=g.createImageData(N,N);for(let i=0;i<N*N;i++){d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=A[i]*255;d.data[i*4+3]=255}g.putImageData(d,0,0);return c};
 /* ---- niebo ---- */
 const U={top:{value:new THREE.Color()},hor:{value:new THREE.Color()},swiatlo:{value:new THREE.Color()},cien:{value:new THREE.Color()},blask:{value:new THREE.Color()},sl:{value:new THREE.Vector3(0,1,0)},ile:{value:.5},czas:{value:0},noc:{value:0},ch:{value:tekst(szary(szum(1024,[4,8,16,32,64,128,256]),1024),1)}};
 const nm=new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform vec3 top,hor,swiatlo,cien,blask,sl;uniform float ile,czas,noc;uniform sampler2D ch;
  float g(vec2 p){return texture2D(ch,p).r*.66+texture2D(ch,p*3.1+.37).r*.23+texture2D(ch,p*8.3+.11).r*.11;}
  float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 k=mix(hor,top,pow(smoothstep(0.,.62,y),.62));
   float s=max(dot(v,normalize(sl)),0.);k+=blask*(pow(s,6.)*.28+pow(s,60.)*.35);
   if(v.y>.015){vec2 p=v.xz/(v.y+.16)*.17+vec2(czas*.0011,czas*.0004);float a=g(p),pr=1.-ile,m=smoothstep(pr+.01,pr+.145,a);
    float b=g(p+normalize(sl.xz+.001)*.011),l=clamp(.62+(a-b)*6.-(a-pr)*.9,0.,1.);
    float w=texture2D(ch,vec2(p.x*.35,p.y*1.5)+.61).r;k=mix(k,mix(k,swiatlo,.55),smoothstep(.5,.95,w)*.45*smoothstep(.03,.3,v.y));
    k=mix(k,mix(cien,swiatlo,l)+blask*pow(s,8.)*.25,m*.94*smoothstep(.015,.13,v.y));
    if(noc>0.&&m<.3){vec2 q=floor(v.xz/(v.y+.3)*190.);k+=step(.9985,h2(q))*noc*(.25+.5*h2(q+3.))*smoothstep(.1,.5,v.y);}}
   gl_FragColor=vec4(k,1.);}`});
 const kop=new THREE.Mesh(new THREE.SphereGeometry(5000,48,32),nm);kop.renderOrder=-10;kop.frustumCulled=false;scene.add(kop);
 /* ---- pola: jeden wzór rysowany na dwóch mapach (blisko dokładna, daleko duża) ---- */
 const ca=Math.cos(ROAD.a),sa=Math.sin(ROAD.a),KOL=['#b4c78c','#d9c88a','#9dba76','#c6cf98','#b39c7c','#8cab68','#d2c07e','#a9c283','#c2b48c'],POLA=[];
 const PAS=[];for(let o=14,k=0;o<3400;k++){const gl=[150,210,260,330][Math.min(3,k)]*(.85+.3*R());PAS.push([o,o+gl]);o+=gl+(k%2?5:3)}for(let o=-47,k=0;o>-3400;k++){const gl=[170,200,280,340][Math.min(3,k)]*(.85+.3*R());PAS.push([o-gl,o]);o-=gl+(k%2?5:3)}
 PAS.forEach(([a,b])=>{const dal=Math.min(Math.abs(a),Math.abs(b));let s=-3400-R()*60,p=-1;while(s<3400){const w=(dal<60?46:dal<500?34:60)*(.5+1.6*R());let c;do c=Math.floor(R()*KOL.length);while(c===p);p=c;POLA.push([s,a,w,b-a,KOL[c],R()]);s+=w}});
 const NS=szary(szum(512,[5,11,23,47,95]),512);
 const mapa=(x0,z0,mx,mz,w,h)=>{const c=plotno(w,h),g=c.getContext('2d'),k=w/mx;g.fillStyle='#aebf8a';g.fillRect(0,0,w,h);g.setTransform(ca*k,-sa*k,sa*k,ca*k,(ROAD.mx-x0)*k,(-ROAD.mn-z0)*k);
  POLA.forEach(([s,o,ws,wo,kol,r])=>{g.fillStyle=kol;g.fillRect(s,o,ws+.5,wo);
   /* rzędy upraw i ślady kół */
   if(k>1.5){g.globalAlpha=.1;g.fillStyle=r<.5?'#5d6b3a':'#fff8d8';for(let i=.8;i<ws;i+=1.6)g.fillRect(s+i,o,.55,wo);g.globalAlpha=.28;g.fillStyle='#8d8562';for(let i=9+r*4;i<ws-2;i+=18){g.fillRect(s+i,o,.45,wo);g.fillRect(s+i+1.8,o,.45,wo)}}
   g.globalAlpha=.75;g.fillStyle='#8fa365';g.fillRect(s-.5,o,1,wo);g.globalAlpha=1});
  /* polne drogi między pasami */
  PAS.forEach(([a,b],i)=>{if(i%2)return;const o=a>0?b:a-3;g.fillStyle='#c9bb97';g.fillRect(-3400,o+.4,6800,2.4);g.fillStyle='#9fae72';g.fillRect(-3400,o+1.3,6800,.6)});
  /* łąka tuż przy osiedlu */
  g.fillStyle='#b3c78d';g.fillRect(-3400,-47,6800,61);
  g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='soft-light';for(const [m,al] of [[260,.55],[70,.4]]){g.globalAlpha=al;const q=g.createPattern(NS,'repeat');q.setTransform(new DOMMatrix().scale(m*k/512));g.fillStyle=q;g.fillRect(0,0,w,h)}g.globalAlpha=1;g.globalCompositeOperation='source-over';return tekst(c)};
 const DET=tekst(szary(szum(512,[64,128,256,512]),512),1);
 const detal=(m,sila=1)=>{const st=m.onBeforeCompile;m.onBeforeCompile=h=>{st.call(m,h);h.uniforms.det={value:DET};h.uniforms.detF={value:sila};
  h.vertexShader='varying vec2 vWp;\n'+h.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xz;');
  h.fragmentShader='uniform sampler2D det;uniform float detF;varying vec2 vWp;\n'+h.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n float dn=texture2D(det,vWp/.8).r*.24+texture2D(det,vWp/1.9).r*.26+texture2D(det,mat2(.8,.6,-.6,.8)*vWp/5.3).r*.3+texture2D(det,mat2(.6,-.8,.8,.6)*vWp/43.).r*.2;diffuseColor.rgb*=1.+(dn-.5)*.8*detF;')};
  m.customProgramCacheKey=()=>'detal-trawa'+(m.map?1:0);m.needsUpdate=true};
 detal(groundM);detal(TRAWA,.8);Object.values(units).forEach(o=>detal(o.pm,.8));
 const dalM=osniez(MS(0xffffff),0.88);dalM.map=mapa(-3000,-3000,6000,6000,4096,4096);detal(dalM);
 const pl=new THREE.Mesh(new THREE.PlaneGeometry(6000,6000,60,60),dalM);pl.rotation.x=-Math.PI/2;pl.position.y=POZ.pole-.35;scene.add(pl);
 /* ---- lasy: pasy drzew ---- */
 const las=(()=>{const w=4096,h=512,c=plotno(w,h),g=c.getContext('2d');for(let x=60;x<w-60;x+=38+R()*40){const H=h*(.55+.38*R()),ig=R()<.22,sr=ig?60+R()*30:78+R()*52,t=.72+.42*R();
   g.fillStyle='#4a4132';g.fillRect(x-3,h-H*.5,6,H*.5);
   if(ig){for(let i=0;i<9;i++){const y=h-H+i*H*.095,q=sr*.75*(.14+i*.11);g.fillStyle=`rgb(${(58+i*2)*t|0},${(86+i)*t|0},${50*t|0})`;g.beginPath();g.moveTo(x,y-H*.1);g.lineTo(x+q,y+H*.1);g.lineTo(x-q,y+H*.1);g.fill()}}
   else for(let i=0;i<150;i++){const f=i/150,an=R()*6.28,rr=Math.sqrt(R()),yy=h-H*.62+Math.sin(an)*rr*H*.36,xx=x+Math.cos(an)*rr*sr,ja=(1-(yy-(h-H))/(H*.75))*.55+.62;g.fillStyle=`rgb(${96*ja*t+f*14|0},${128*ja*t+f*16|0},${62*ja*t|0})`;g.beginPath();g.arc(xx,yy,sr*(.12+.13*R()),0,7);g.fill()}}
  g.fillStyle='#55683a';for(let x=0;x<w;x+=8){const q=40+R()*70;g.beginPath();g.arc(x,h,q,0,7);g.fill()}g.clearRect(0,0,w,6);const t=tekst(c,1);t.wrapT=THREE.ClampToEdgeWrapping;return t})();
 const P=[],N=[],T=[],I=[],C=[],pas=(s0,o0,s1,o1,H)=>{const w=([s,o])=>[ROAD.mx+ca*s+sa*o,-(ROAD.mn+sa*s-ca*o)],A=w([s0,o0]),B=w([s1,o1]),L=Math.hypot(s1-s0,o1-o0)/(H*8),u=R(),j=.8+.35*R();
   for(const [a,b,ua,ub] of [[A,B,u,u+L],[B,A,u+L,u]]){const n=P.length/3;P.push(a[0],-.2,a[1],b[0],-.2,b[1],b[0],H,b[1],a[0],H,a[1]);T.push(ua,0,ub,0,ub,1,ua,1);for(let i=0;i<4;i++){N.push(0,1,0);C.push(j,j,j)}I.push(n,n+1,n+2,n,n+2,n+3)}};
 const blok=(s,o,ws,wo,H=17)=>{for(let q=0;q<=wo;q+=11){let x=s-R()*8;const kon=s+ws+R()*8;while(x<kon){const d=Math.min(kon-x,60);pas(x,o+q+R()*5-2.5,x+d,o+q+R()*5-2.5,H*(.85+.3*R()));x+=d}}for(let q=0;q<=ws;q+=22)pas(s+q,o,s+q+R()*4,o+wo,H*(.85+.3*R()))};
 [[-1700,-1250,1100,220],[-300,-1750,1500,220],[1500,-1300,900,250],[1000,1250,900,220],[-1900,1500,1200,220],[-300,1750,1500,240],[-2300,-300,350,500],[1900,-200,350,600]].forEach(q=>blok(...q));
 /* ==== OKOLICA wg ortofotomapy (img/teren.webp, 1536x1152 px = 1200x900 m): prawdziwe pola, obwodnica, drogi, domy ==== */
 const M1=.78125,OX=(x,y)=>[x*M1-600,y*M1-450],L1=a=>a.map(([x,y])=>OX(x/2,y/2)),L2=a=>a.map(([x,y])=>OX(1100+x/2,y/2)),L0=a=>a.map(([x,y])=>OX(x,y)),LT=a=>a.map(([x,y])=>OX(x*1.536,y*1.536));
 const dalej=(l,d0,d1)=>{const k=(a,b,d)=>{const q=Math.hypot(a[0]-b[0],a[1]-b[1]);return[a[0]+(a[0]-b[0])/q*d,a[1]+(a[1]-b[1])/q*d]};const n=l.length;return[...(d0?[k(l[0],l[1],d0)]:[]),...l,...(d1?[k(l[n-1],l[n-2],d1)]:[])]};
 const OBW=dalej(L1([[-60,520],[45,700],[150,870],[262,1070],[388,1290],[487,1480],[555,1660],[640,1890],[735,2200]]),2200,2200),
  SER1=dalej(L1([[30,480],[150,630],[290,890],[440,1170],[565,1420],[660,1640],[740,1860],[870,2280]]),0,1500),SER2=dalej(L1([[0,840],[90,990],[230,1230],[330,1400],[430,1640],[510,1880],[600,2130],[650,2300]]),1500,1500),
  POLN=dalej(L0([[0,168],[135,132],[240,105],[380,82],[480,79],[640,64],[900,42],[1250,22],[1345,11],[1420,-6]]),1800,1800),
  WSCH=dalej(L2([[640,0],[710,130],[740,280],[790,520],[840,760],[865,1000],[865,1240],[790,1360],[690,1510],[600,1620],[515,1730],[410,1890],[345,2080],[310,2180],[230,2255],[160,2310]]),1500,1500),
  LACZ=L1([[300,270],[322,300],[300,345],[200,390],[90,430],[30,480]]),DOJ=[L2([[850,850],[390,860],[125,868]]),L2([[830,1320],[430,1328],[60,1332]]),L2([[365,1970],[160,1940],[0,1915]]),L1([[565,1420],[760,1405],[960,1400]])];
 /* pola: jasność ze zdjęcia zamieniona na barwy upraw */
 const mapaO=im=>{const w=8192,h=6144,c=plotno(w,h),g=c.getContext('2d'),q=plotno(1536,1152),e=q.getContext('2d');e.drawImage(im,0,0);e.drawImage(im,368,0,5,1152,371,0,6,1152);const d=e.getImageData(0,0,1536,1152),D=d.data;
  const K=[[0,0x55683f],[.34,0x718a4c],[.5,0x8fa95f],[.64,0xa5ba74],[.76,0xb7c587],[.88,0xcdc792],[1,0xd9cba0]].map(([a,k])=>[a,new THREE.Color(k)]),t=new THREE.Color();
  for(let i=0;i<D.length;i+=4){const v=.26+.74*Math.max(0,Math.min(1,((D[i]+D[i+1]+D[i+2])/3-128)/112));let j=0;while(j<K.length-2&&v>K[j+1][0])j++;t.copy(K[j][1]).lerp(K[j+1][1],(v-K[j][0])/(K[j+1][0]-K[j][0]));D[i]=t.r*255;D[i+1]=t.g*255;D[i+2]=t.b*255}
  e.putImageData(d,0,0);g.imageSmoothingQuality='high';g.drawImage(q,0,0,w,h);
  const k=w/1200;g.save();g.setTransform(ca*k,-sa*k,sa*k,ca*k,(ROAD.mx+600)*k,(-ROAD.mn+450)*k);
  /* łąka przy osiedlu zamiast placu budowy */
  g.filter='blur(60px)';g.globalAlpha=.55;g.fillStyle='#a6bd7c';g.fillRect(-125,-95,520,210);g.globalAlpha=1;g.filter='blur(14px)';g.fillStyle='#a9bf80';g.fillRect(-125,-52,480,70);g.filter='none';g.globalAlpha=.16;g.fillStyle='#6d7a48';for(let o=-400;o<420;o+=9)if(o<-55||o>22){g.fillRect(-700,o,1400,.45);g.fillRect(-700,o+1.8,1400,.45)}g.globalAlpha=1;g.restore();
  g.globalCompositeOperation='soft-light';for(const [m,al] of [[260,.4],[70,.35]]){g.globalAlpha=al;const p=g.createPattern(NS,'repeat');p.setTransform(new DOMMatrix().scale(m*k/512));g.fillStyle=p;g.fillRect(0,0,w,h)}return tekst(c)};
 const fotka=new Image();fotka.onload=()=>{groundM.map=mapaO(fotka);groundM.needsUpdate=true;window.TLO_OK=1};fotka.src='img/teren.webp';
 /* drogi: wstęgi z rysunkiem poprzecznym [od, do, kolor, przerywana] w metrach od lewej krawędzi */
 const gladz=l=>new THREE.CatmullRomCurve3(l.map(([x,z])=>new THREE.Vector3(x,0,z)),false,'centripetal');
 const wstega=(l,sz,rys,y,co=6)=>{const kr=gladz(l),n=Math.ceil(kr.getLength()/co),Q=kr.getSpacedPoints(n),P=[],U=[],I=[],N=[];let dl=0;Q.forEach((p,i)=>{const a=Q[Math.max(0,i-1)],b=Q[Math.min(n,i+1)],q=Math.hypot(b.x-a.x,b.z-a.z),nx=-(b.z-a.z)/q,nz=(b.x-a.x)/q;if(i)dl+=p.distanceTo(Q[i-1]);for(const s of [-1,1]){P.push(p.x+nx*s*sz/2,y,p.z+nz*s*sz/2);U.push((s+1)/2,dl/12);N.push(0,1,0)}if(i){const k=i*2;I.push(k-2,k-1,k,k,k-1,k+1)}});
  const c=plotno(1024,512),g=c.getContext('2d'),m=1024/sz;rys.forEach(([a,b,kol,pr])=>{g.fillStyle=kol;g.fillRect(a*m,0,(b-a)*m,pr?512*pr:512)});g.globalCompositeOperation='soft-light';g.globalAlpha=.35;g.drawImage(NS,0,0,1024,512);
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));G.setIndex(I);
  const o=new THREE.Mesh(G,osniez(new THREE.MeshLambertMaterial({map:tekst(c,1),side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}),.3));o.frustumCulled=false;scene.add(o);return kr};
 const AS='#74777a',BI='#eceae2',TR='#8fa365',PO='#a9a595';
 const jezdnia=x=>[[x,x+11.5,AS],[x+.6,x+.9,BI],[x+4.4,x+4.65,BI,.33],[x+8.2,x+8.5,BI]];
 const kObw=wstega(OBW,40,[[0,40,TR],[3.6,4,'#b9bcbd'],[36,36.4,'#b9bcbd'],[18.6,18.9,'#b9bcbd'],[21.1,21.4,'#b9bcbd'],...jezdnia(5).map(([a,b,k,p])=>[21-a+2.5-5+0-(b-a)-0,21-a+2.5-5,k,p]),...jezdnia(22.5)],POZ.pole+.45);
 for(const l of [SER1,SER2])wstega(l,6,[[0,6,PO],[.5,5.5,'#b4b1a6']],POZ.pole+.12);
 for(const l of [POLN,WSCH])wstega(l,9.5,[[0,9.5,PO],[1.4,8.1,AS],[1.6,1.75,BI],[7.75,7.9,BI],[4.68,4.82,BI,.4]],POZ.pole+.2);
 wstega(LACZ,7,[[0,7,PO],[.8,6.2,AS]],POZ.pole+.15);for(const l of DOJ)wstega(l,5,[[0,5,PO],[.6,4.4,'#aaa79c']],POZ.pole+.1);
 /* domy: proste bryły z dachem dwuspadowym, w miejscach ze zdjęcia */
 const HP=[],HN=[],HC=[],HI=[],sciana=(p,kol)=>{const n=HP.length/3,a=new THREE.Vector3(...p[0]),nn=new THREE.Vector3(...p[1]).sub(a).cross(new THREE.Vector3(...p[2]).sub(a)).normalize(),c=new THREE.Color(kol);p.forEach(q=>{HP.push(...q);HN.push(nn.x,nn.y,nn.z);HC.push(c.r,c.g,c.b)});for(let i=2;i<p.length;i++)HI.push(n,n+i-1,n+i)};
 const DACH=[0x8f4a38,0x6d4438,0x55585c,0x7d3f33,0x4a4c50,0x9a5a44],SCI=[0xf0ece2,0xe6dcc6,0xf4f2ee,0xdcd8cf,0xe9e0c9],bryla=(x,z,w,d,h,r,ob,dach,sc)=>{const co=Math.cos(ob),si=Math.sin(ob),T=(a,y,b)=>[x+a*co+b*si,y,z-a*si+b*co],W=w/2,D=d/2,e=.5;
  sciana([T(-W,0,D),T(W,0,D),T(W,h,D),T(-W,h,D)],sc);sciana([T(W,0,-D),T(-W,0,-D),T(-W,h,-D),T(W,h,-D)],sc);sciana([T(W,0,D),T(W,0,-D),T(W,h,-D),T(W,h+r,0),T(W,h,D)],sc);sciana([T(-W,0,-D),T(-W,0,D),T(-W,h,D),T(-W,h+r,0),T(-W,h,-D)],sc);
  const y=h-r*e/D;sciana([T(-W-e,y,D+e),T(W+e,y,D+e),T(W+e,h+r+.1,0),T(-W-e,h+r+.1,0)],dach);sciana([T(W+e,y,-D-e),T(-W-e,y,-D-e),T(-W-e,h+r+.1,0),T(W+e,h+r+.1,0)],dach);
  /* okna */for(const q of [-1,1])for(const f of h>4?[1,3.8]:[1])for(let i=-1;i<=1;i++){const a=i*W*.6,zz=q*(D+.04);const v=[T(a-.7,f,zz),T(a+.7,f,zz),T(a+.7,f+1.4,zz),T(a-.7,f+1.4,zz)];sciana(q>0?v:v.reverse(),0x3b444c)}};
 const DOMY=[...L2([[270,460],[470,435],[605,335],[620,425],[680,465],[600,520],[685,520],[565,650],[625,665],[685,640],[725,725],[585,890],[670,890],[740,945],[185,905],[275,915],[360,895],[415,975],[675,1015],[745,1015],[670,1060],[715,1090],[455,1265],[505,1265],[675,1190],[715,1222],[655,1275],[700,1262],[755,1275],[180,1280],[350,1370],[425,1380],[510,1385],[575,1350],[690,1345],[765,155],[800,150],[845,130],[850,410],[850,490],[850,540],[868,650],[800,1470],[790,1550],[695,1620],[675,1670],[600,1830],[400,1750],[340,1760],[260,1790],[240,1860],[350,1820],[310,1890],[490,1890],[500,1960],[590,1970],[625,1980],[455,2030],[480,2100],[155,1820],[110,1840],[50,1840],[100,1995],[150,2060],[85,2090],[120,2140],[430,2140],[410,2220],[480,2220]]),
  ...L1([[100,20],[145,95],[230,150],[285,125],[45,265],[430,130],[520,130],[500,40],[680,45],[770,235],[640,100],[275,590],[350,600],[865,1445],[30,1640],[35,1770]]),...L0([[540,20],[575,42],[640,15],[800,8],[865,8],[900,10],[1160,8],[1200,5],[700,-6],[760,-8],[980,-8],[1040,-10],[1100,-6],[1250,-12],[1310,-8]]),...LT([[365,472],[415,468],[630,640],[720,640],[745,640],[655,722],[688,720]])];
 /* dalej domy wzdłuż dróg (poza zdjęciem) */
 [[POLN,1],[WSCH,1]].forEach(([l])=>{const K=gladz(l),n=K.getLength()/30|0;for(let i=0;i<=n;i++){const p=K.getPointAt(i/n);if(Math.abs(p.x)<590&&Math.abs(p.z)<445)continue;const t=K.getTangentAt(i/n);for(const s of [-1,1]){if(R()<.3)continue;const r=20+R()*25;const x=p.x-t.z*s*r,z=p.z+t.x*s*r;if(Math.abs(x)<600&&Math.abs(z)<450)continue;DOMY.push([x,z])}}});
 DOMY.forEach(([x,z])=>{const pi=R()<.55;bryla(x,z,10+R()*4,8.5+R()*2,pi?5.6:3.2,2.6+R()*1.4,ROAD.a+(R()<.5?0:Math.PI/2)+(R()-.5)*.12,DACH[R()*DACH.length|0],SCI[R()*SCI.length|0])});
 {const [[x,z]]=L2([[567,95]]);bryla(x,z,46,28,6,1.2,.09,0x8a8d90,0xe4e2dc)}
 /* auta na obwodnicy i drogach */
 const pudlo=(p,t,b,w,h,kol)=>{const ob=-Math.atan2(t.z,t.x);const co=Math.cos(ob),si=Math.sin(ob),T=(a,y,q)=>[p.x+a*co+q*si,y,p.z-a*si+q*co],A=b/2,B=w/2,y0=.95,y1=y0+h;sciana([T(-A,y0,B),T(A,y0,B),T(A,y1,B),T(-A,y1,B)],kol);sciana([T(A,y0,-B),T(-A,y0,-B),T(-A,y1,-B),T(A,y1,-B)],kol);sciana([T(A,y0,B),T(A,y0,-B),T(A,y1,-B),T(A,y1,B)],kol);sciana([T(-A,y0,-B),T(-A,y0,B),T(-A,y1,B),T(-A,y1,-B)],kol);sciana([T(-A,y1,B),T(A,y1,B),T(A,y1,-B),T(-A,y1,-B)],kol)};
 const KA=[0xf2f2f0,0x2a2d31,0x9aa0a5,0x30507a,0x8c2f28,0xd9d9d6];{const dl=kObw.getLength();for(let d=900;d<dl-900;d+=45+R()*110){const t=kObw.getTangentAt(d/dl),p=kObw.getPointAt(d/dl),s=R()<.5?-1:1,o=s*(R()<.8?10:6.5);p.x-=t.z*o;p.z+=t.x*o;if(R()<.2){pudlo(p,t,13.6,2.5,3.1,[0xf0efea,0xdfe3e6,0x3f6ea8][R()*3|0]);const q=p.clone().addScaledVector(t,s*8.2);pudlo(q,t,2.2,2.4,2.5,KA[R()*6|0])}else{const k=KA[R()*6|0];pudlo(p,t,4.4,1.8,.8,k);p.y=0;pudlo(p,t,2.3,1.6,1.35,0x22262a)}}}
 {const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(HP,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(HN,3));G.setAttribute('color',new THREE.Float32BufferAttribute(HC,3));G.setIndex(HI);const o=new THREE.Mesh(G,osniez(new THREE.MeshLambertMaterial({vertexColors:true}),.9));o.frustumCulled=false;scene.add(o)}
 /* drzewa ze zdjęcia: [x,y,szer.,wys.] w skali miniatury 1000x750 */
 const LD=[],drzewo=(x,z,H)=>LD.push([x,z,H/6,Math.floor(R()*3),R(),R()]);
 [[430,440,115,45,.014,7],[575,440,235,42,.014,8],[840,372,62,55,.022,10],[530,555,65,125,.012,8],[595,512,200,14,.012,6],[60,165,80,28,.03,9],[0,0,245,55,.012,9],[250,0,570,16,.012,8],[860,85,80,55,.012,8],[885,150,95,210,.01,8],[830,395,165,65,.01,8],[620,570,220,150,.007,7],[840,580,150,170,.008,8],[95,548,60,55,.03,11],[125,655,70,95,.02,9],[355,640,60,40,.02,8],[990,0,60,700,.006,9]].forEach(([x,y,w,h,g,H])=>{const n=w*h*1.44*g;for(let i=0;i<n;i++){const [[X,Z]]=LT([[x+R()*w,y+R()*h]]);drzewo(X,Z,H*(.65+.7*R()))}});
 /* te same drzewa 3D co w makiecie: bliżej dokładniejsze; pory roku działają jak dla zarośli za 1A */
 {const m=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),k=new THREE.Color();GAT.forEach((Gt,n)=>[0,1].forEach(dl=>{const L=LD.filter(d=>d[3]===n&&(Math.hypot(d[0],d[1])>300?1:0)===dl);if(!L.length)return;
  const o=new THREE.InstancedMesh(Gt.l[1+dl],LISM,L.length),p=new THREE.InstancedMesh(Gt.p,PIENM,L.length);L.forEach(([x,z,s,,a,b],i)=>{m.compose(new THREE.Vector3(x,POZ.pole-.4*s,z),q.setFromAxisAngle(up,a*6.283),new THREE.Vector3(s,s*(.9+.2*b),s));o.setMatrixAt(i,m);p.setMatrixAt(i,m);o.setColorAt(i,k.setHex(Gt.k[b*3|0]).multiplyScalar(.82+.16*a))});
  o.frustumCulled=p.frustumCulled=false;o.receiveShadow=true;o.castShadow=!dl;scene.add(o,p);SEZ.push({o,b:o.instanceColor.array.slice(),krzak:false})}))}
 const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));G.setAttribute('color',new THREE.Float32BufferAttribute(C,3));G.setIndex(I);
 const lm=new THREE.MeshLambertMaterial({map:las,alphaTest:.45,vertexColors:true}),lasy=new THREE.Mesh(G,lm);lm.onBeforeCompile=h=>{h.fragmentShader=h.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=1.;')};lasy.frustumCulled=false;scene.add(lasy);
 /* barwy nieba zależnie od wysokości słońca: [wys., góra, horyzont, chmura w słońcu, chmura w cieniu, blask] */
 const NB=[[-.16,0x141C33,0x3F4A68,0x4A5270,0x252D46,0x000000],[-.07,0x2A3C62,0xA08E98,0x8E8296,0x454A68,0x4E2C1C],[0,0x4C6796,0xF0B894,0xF6B48E,0x77708F,0xB0602A],[.1,0x5A88BC,0xF6D9B4,0xFFE2C0,0x9C97A8,0xA8753A],[.26,0x4F8AC4,0xDCE6EA,0xFFFBF2,0xAEB9C6,0x54452C],[2,0x3F80C2,0xD3E3EC,0xFFFFFF,0xB4C0CC,0x2E281E]];
 const LIS=[[1,0x9C9A78],[80,0xC6C29A],[115,0xE8F0C8],[172,0xffffff],[235,0xF4F0D8],[266,0xFFC98A],[300,0xD89A62],[335,0xA08E78],[365,0x9C968C]];
 return (alt,az,day,czas,ile)=>{let i=0;while(i<NB.length-2&&alt>NB[i+1][0])i++;const a=NB[i],b=NB[i+1],f=Math.max(0,Math.min(1,(alt-a[0])/(b[0]-a[0]))),K=j=>new THREE.Color(a[j]).lerp(new THREE.Color(b[j]),f);
  U.top.value.copy(K(1));U.hor.value.copy(K(2));U.swiatlo.value.copy(K(3));U.cien.value.copy(K(4));U.blask.value.copy(K(5));U.sl.value.copy(sun.position).sub(sun.target.position).normalize();if(alt<0)U.sl.value.set(-Math.sin(az),Math.tan(alt),Math.cos(az)).normalize();U.czas.value=czas;U.ile.value=ile;U.noc.value=Math.max(0,Math.min(1,(-alt-.03)/.1));
  kop.position.copy(cam.position);scene.fog.color.copy(U.hor.value);scene.fog.near=220;scene.fog.far=1900;
  dalM.color.copy(groundM.color);let j=0;while(j<LIS.length-2&&day>LIS[j+1][0])j++;const q=(day-LIS[j][0])/(LIS[j+1][0]-LIS[j][0]);lm.color.set(LIS[j][1]).lerp(new THREE.Color(LIS[j+1][1]),q)}};
