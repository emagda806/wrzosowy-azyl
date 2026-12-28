const planOf=id=>PLANS[U[id].pl||U[id].t];
/* ---------- SCENA ---------- */
const wrap=document.getElementById('wrap'),labels=document.getElementById('labels');
const H=()=>wrap.clientHeight;
const scene=new THREE.Scene();
const cam=new THREE.PerspectiveCamera(32,wrap.clientWidth/H(),1,1500);
const ren=new THREE.WebGLRenderer({antialias:true,alpha:true});
const LEKKO=matchMedia('(max-width:760px), (max-height:500px) and (max-width:1000px)').matches;/* telefon: mniejsza rozdzielczość i mapa cieni */
ren.setPixelRatio(Math.min(devicePixelRatio,LEKKO?1.5:2));ren.setSize(wrap.clientWidth,H());
ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;wrap.prepend(ren.domElement);
const ctl=new THREE.OrbitControls(cam,ren.domElement);ctl.enableDamping=true;ctl.maxPolarAngle=1.45;ctl.minDistance=15;ctl.maxDistance=420;
const hemi=new THREE.HemisphereLight(0xffffff,0xcfd3c4,0.78);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff4e2,0.9);sun.castShadow=true;sun.shadow.mapSize.set(LEKKO?2048:4096,LEKKO?2048:4096);
Object.assign(sun.shadow.camera,{left:-130,right:130,top:70,bottom:-70,near:140,far:540});
/* odsunięcie cienia od krawędzi, która go rzuca: 5 cm, na telefonie 9 cm (mapa cieni ma tam większe oczka); większe zostawia jasny pasek pod ramą dachu i nad bramą */
const CIEN_OD=(LEKKO?0.09:0.05)/400;sun.shadow.bias=-CIEN_OD;sun.shadow.normalBias=LEKKO?0.05:0.02;
scene.add(sun,sun.target);sun.target.position.set(0,0,2);

const M=(c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:c,transparent:true},o||{}));
const MS=c=>new THREE.MeshLambertMaterial({color:c});
const mesh=(g,m,cast=true)=>{const x=new THREE.Mesh(g,m);x.castShadow=cast;x.receiveShadow=true;return x};
const BX=(w,h,d,m,cast)=>mesh(new THREE.BoxGeometry(w,h,d),m,cast);
const shape=pts=>{const s=new THREE.Shape();pts.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));return s};
const ext=(s,d)=>new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});
const flat=(pts,h,m)=>{const g=ext(shape(pts),h);g.rotateX(-Math.PI/2);return mesh(g,m,false)};
const pent=(w,e,top,y0=0)=>shape([[-w/2,y0],[w/2,y0],[w/2,e],[0,top],[-w/2,e]]);
function clip(poly,c,e,keep){const out=[],f=p=>((p[0]-c[0])*e[0]+(p[1]-c[1])*e[1])*keep;
  for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],fa=f(a),fb=f(b);if(fa>=0)out.push(a);
    if(fa*fb<0){const t=fa/(fa-fb);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])])}}return out}

scene.fog=new THREE.Fog(0xEDEEEA,230,560);
/* teren wokół: ortofotomapa Geoportalu (wiosna), odbarwiona i rozjaśniona do koloru tła planu */
/* poziomy: działki i zieleń przy drodze 0,30 m, kostka i droga równo z podjazdami 0,37 m, pole 0,22 m. Bez schodka w bramach (inwestor) */
const POZ={pole:0.22,dzialka:0.3,droga:0.37};
/* śnieg: osiada na tym, co zwrócone do góry (ile = jak gęsto kryje); jeden suwak dla wszystkich materiałów, przy 0 nic nie zmienia */
const SNIEG={value:0},osniez=(m,ile=1)=>{const st=m.onBeforeCompile,wl=Object.prototype.hasOwnProperty.call(m,'onBeforeCompile');
  m.onBeforeCompile=h=>{if(wl)st(h);h.uniforms.snieg=SNIEG;h.uniforms.snIle={value:ile};
    h.vertexShader='varying float vSn;\n'+h.vertexShader.replace('#include <defaultnormal_vertex>','#include <defaultnormal_vertex>\nvSn=dot(normalize(transformedNormal),normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz));');
    h.fragmentShader='uniform float snieg,snIle;varying float vSn;\n'+h.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.16,1.2,1.26),snieg*snIle*smoothstep(0.2,0.6,vSn));')};
  m.customProgramCacheKey=()=>'snieg'+(wl?st.toString():'');return m};
const groundM=osniez(MS(0xEEF1E9),0.88);const ground=BX(1200,0.4,900,groundM,false);ground.position.y=POZ.pole-0.2;scene.add(ground);
new THREE.TextureLoader().load('img/teren.webp'+WERSJA,tx=>{tx.anisotropy=ren.capabilities.getMaxAnisotropy();groundM.map=tx;groundM.color.copy(typeof PORA==='object'?PORA.pole:new THREE.Color(0xffffff)).multiplyScalar(typeof PORA==='object'?PORA.k:1);groundM.needsUpdate=true});


const C={gr:0x5b5d60,roof:0x74787c,white:0xf3f1ec,wood:0xc0925f,glass:0x2e3338,pv:0x1f2733,wallW:0xeeece6,door:0x74777b,terr:0xd8d4cc};
const WOODTEX=(()=>{const cv=document.createElement('canvas');cv.width=128;cv.height=128;const g=cv.getContext('2d');
  for(let i=0;i<8;i++){const l=150+((i*37)%25);g.fillStyle=`rgb(${l+45},${l+5},${l-45})`;g.fillRect(i*16,0,16,128);g.fillStyle='rgba(80,50,25,.35)';g.fillRect(i*16+15,0,1,128)}
  const tx=new THREE.CanvasTexture(cv);tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.repeat.set(0.75,0.75);return tx})();
/* dach z blachy na rąbek (szary) i kostka podjazdu: wg zdjęcia budynku 1 z budowy */
const ROOFTEX=(()=>{const cv=document.createElement('canvas');cv.width=8;cv.height=64;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,8,64);g.fillStyle='#8d9094';g.fillRect(0,0,8,5);
  const tx=new THREE.CanvasTexture(cv);tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.repeat.set(1,2);tx.anisotropy=8;return tx})();
const KOSTKA=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=256;const g=cv.getContext('2d'),K=['#8b8f92','#6f7478','#a3a19a','#565b60','#b3aea2','#7d8286'];let s=11;const r=()=>(s=s*16807%2147483647)/2147483647;
  g.fillStyle='#4d5155';g.fillRect(0,0,256,256);for(let y=0;y<16;y++)for(let x=-1;x<8;x++){g.fillStyle=K[r()*K.length|0];g.fillRect(x*32+(y%2)*16+1,y*16+1,30,14)}
  const tx=new THREE.CanvasTexture(cv);tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.anisotropy=8;return tx})();
/* droga: szary behaton (kształt „I” 20 × 14 cm, dłuższym bokiem w poprzek drogi, co drugi rząd przesunięty o pół kostki), wg zdjęcia z budowy; obrazek = 2,24 × 2 m */
const BEHATON=()=>{const cv=document.createElement('canvas'),N=LEKKO?512:1024;cv.width=cv.height=N;const g=cv.getContext('2d');let s=23;const r=()=>(s=s*16807%2147483647)/2147483647;
  g.scale(N/2.24,N/2);g.fillStyle='#565654';g.fillRect(0,0,2.24,2);const P=0.14,D=0.2,e=0.014,f=0.0045;
  for(let i=0;i<16;i++)for(let j=0;j<10;j++){const v=134+(r()*22|0),x=(i+0.5)*P,y=(j+(i%2?0.5:0))*D;g.fillStyle=`rgb(${v},${v},${v-2})`;
    for(const dx of i===15?[0,-2.24]:i?[0]:[0,2.24])for(const dy of j===9&&i%2?[0,-2]:[0]){const a=P/2+e-f,b=P/2-e-f,X=x+dx,Y=y+dy,q=[[a,f],[a,0.04],[b,0.06],[b,0.14],[a,0.16],[a,D-f]];g.beginPath();q.forEach(([w,t])=>g.lineTo(X+w,Y+t));q.reverse().forEach(([w,t])=>g.lineTo(X-w,Y+t));g.fill()}}
  const tx=new THREE.CanvasTexture(cv);tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.anisotropy=ren.capabilities.getMaxAnisotropy();return tx};
/* krawężnik drogowy w odcinkach po 1 m */
const KRAW=()=>{const cv=document.createElement('canvas');cv.width=128;cv.height=4;const g=cv.getContext('2d');g.fillStyle='#bdbcb8';g.fillRect(0,0,128,4);g.fillStyle='#7c7b78';g.fillRect(0,0,2,4);
  const tx=new THREE.CanvasTexture(cv);tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.anisotropy=8;return tx};
const LAMPKI=[],LUDZIE=[],LEDS=[],LEDM=new THREE.MeshBasicMaterial({color:0xFFE2A8}),LEDJ=new THREE.MeshBasicMaterial({color:0xFFF3D2}),POSW=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
/* poświata listwy LED: pas wzdłuż skosu, od linii listwy w dół lub w górę; rz = [odległość, jasność 0-1] */
function poswiata(p0,p1,z,rz){const pos=[],col=[],idx=[];rz.forEach(([d,j],i)=>{pos.push(p0[0],p0[1]+d,z,p1[0],p1[1]+d,z);for(let n=0;n<2;n++)col.push(j,j*0.74,j*0.4);if(i){const k=i*2;idx.push(k-2,k-1,k,k-1,k+1,k)}});
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));G.setAttribute('color',new THREE.Float32BufferAttribute(col,3));G.setIndex(idx);const m=new THREE.Mesh(G,POSW);m.visible=false;m.renderOrder=5;return m}
/* okna: rama, skrzydła, ciemne wnętrze z firaną i odbicie nieba, które zmienia się z kątem patrzenia.
   Wszystkie rozmiary są w jednym obrazku (100 px na metr), więc okna nie dokładają trójkątów. Drugi obrazek mówi, gdzie jest szyba (odbija), a gdzie rama (nie odbija) */
const OKNA={N:1024,mat:[],poz:new Map(),x:4,y:4,h:0};
{const pl=tlo=>{const c=document.createElement('canvas');c.width=c.height=OKNA.N;const g=c.getContext('2d');g.fillStyle=tlo;g.fillRect(0,0,OKNA.N,OKNA.N);const t=new THREE.CanvasTexture(c);t.anisotropy=8;return[g,t]};
 [OKNA.g,OKNA.map]=pl('#74777b');[OKNA.s,OKNA.lsn]=pl('#000');
 /* otoczenie odbijane w szybach: niebo z chmurami, pas drzew i pole; horyzont nieco niżej, bo na makietę patrzy się z góry */
 const N=128,bok=k=>{const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');let s=k*97+13;const r=()=>(s=s*16807%2147483647)/2147483647;
   if(k===2||k===3){g.fillStyle=k===2?'#7fa6cc':'#8f9886';g.fillRect(0,0,N,N);return c}
   const w=g.createLinearGradient(0,0,0,N);[[0,'#7fa6cc'],[0.45,'#b9d0e2'],[0.62,'#e6ecec'],[0.625,'#76806f'],[0.67,'#8a9480'],[1,'#8f9886']].forEach(([a,b])=>w.addColorStop(a,b));g.fillStyle=w;g.fillRect(0,0,N,N);
   for(let i=0;i<16;i++){g.fillStyle=`rgba(255,255,255,${0.12+r()*0.2})`;g.beginPath();g.ellipse(r()*N,N*(0.12+r()*0.42),8+r()*20,2+r()*4,0,0,7);g.fill()}
   g.fillStyle='#5f6b5a';for(let i=0;i<26;i++){g.beginPath();g.arc(r()*N,N*0.63,1.5+r()*3.5,0,7);g.fill()}return c};
 OKNA.niebo=new THREE.CubeTexture([0,1,2,3,4,5].map(bok));OKNA.niebo.needsUpdate=true}
/* rysunek okna o wymiarach w × h m: n skrzydeł (0 = sama szyba), firany przy bokach; zwraca miejsce w obrazku */
function okno(w,h,n,firany){const k=[w.toFixed(1),h.toFixed(1),n,firany].join();if(OKNA.poz.has(k))return OKNA.poz.get(k);const O=OKNA,W=Math.round(w*100),H=Math.round(h*100);
  if(O.x+W+4>O.N){O.x=4;O.y+=O.h+6;O.h=0}const x=O.x,y=O.y,{g,s}=O;O.x+=W+6;O.h=Math.max(O.h,H);
  if(y+H>O.N)console.error('okna: brak miejsca w obrazku');
  g.fillStyle='#74777b';g.fillRect(x-2,y-2,W+4,H+4);const q=n||1,f=n?7:0,sl=n?5:0,L=(W-2*f-(q-1)*sl)/q;
  for(let i=0;i<q;i++){const a=x+f+i*(L+sl),b=y+f,l=L,d=H-2*f,t=g.createLinearGradient(0,b,0,b+d);t.addColorStop(0,'#171b1e');t.addColorStop(0.6,'#2b3033');t.addColorStop(1,'#45443f');g.fillStyle=t;g.fillRect(a,b,l,d);
    if(n){/* skrzydło: jaśniejsza krawędź i cień ramy na szybie */g.strokeStyle='#53575a';g.lineWidth=1.5;g.strokeRect(a-1,b-1,l+2,d+2);g.fillStyle='rgba(0,0,0,.4)';g.fillRect(a,b,l,5);g.fillRect(a,b,3,d)}
    if(firany){const fw=Math.min(W*0.2,45),pas=z=>{for(let u=0;u<fw;u+=5){const j=150+((u*7)%30);g.fillStyle=`rgba(${j},${j-4},${j-12},.55)`;g.fillRect(z<0?a+u:a+l-u-5,b,4.5,d)}};if(i===0)pas(-1);if(i===q-1)pas(1)}
    s.fillStyle='#fff';s.fillRect(a,b,l,d)}
  O.map.needsUpdate=O.lsn.needsUpdate=true;const r=[x/O.N,1-(y+H)/O.N,(x+W)/O.N,1-y/O.N];O.poz.set(k,r);return r}
/* nakłada okno na dwie największe ściany płytki; boki dostają kolor ramy */
function oszklij(o,w,h,n,firany){const [u0,v0,u1,v1]=okno(w,h,n,firany),U=o.geometry.attributes.uv,N=o.geometry.attributes.normal,p=o.geometry.parameters,m=Math.min(p.width,p.height,p.depth),os=m===p.width?'getX':m===p.height?'getY':'getZ';
  for(let i=0;i<U.count;i++){const c=Math.abs(N[os](i))>0.5;U.setXY(i,c?u0+(u1-u0)*U.getX(i):u0-1/OKNA.N,c?v0+(v1-v0)*U.getY(i):v0-1/OKNA.N)}return o}
const szklo=()=>{const m=M(0xffffff,{map:OKNA.map,specularMap:OKNA.lsn,envMap:OKNA.niebo,combine:THREE.MixOperation,reflectivity:0.5});OKNA.mat.push(m);return m};
/* moduł fotowoltaiczny 1,13 × 2 m: ogniwa i cienka rama; obrazek powtarza się co moduł */
const PVTEX=(()=>{const cv=document.createElement('canvas');cv.width=128;cv.height=256;const g=cv.getContext('2d');g.fillStyle='#5d656d';g.fillRect(0,0,128,256);g.fillStyle='#141b26';g.fillRect(3,3,122,250);
  g.fillStyle='#1f2939';for(let i=0;i<6;i++)for(let j=0;j<12;j++)g.fillRect(6+i*19.5,7+j*20+(j>5?4:0),18,18.5);
  const tx=new THREE.CanvasTexture(cv);tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.anisotropy=8;return tx})();
/* siatka z czworokątów [4 punkty, 4 pary uv]; bez spodu, którego nie widać */
function czworokaty(L){const p=[],u=[],i=[];L.forEach(([P,U])=>{const n=p.length/3;P.forEach(q=>p.push(...q));(U||[[0.005,0.5],[0.005,0.5],[0.005,0.5],[0.005,0.5]]).forEach(q=>u.push(...q));i.push(n,n+1,n+2,n,n+2,n+3)});
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));G.setIndex(i);G.computeVertexNormals();return G}
/* płytka bez spodu: x0..x1, z0..z1, wysokość y0..y1; U = uv wierzchu */
const plytka=(x0,x1,z0,z1,y0,y1,U)=>[[[[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],U],[[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]]],[[[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]]],[[[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]]],[[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]]]];
const PV={w:1.13,h:2},TUN={u:2.54,v:[8.86,11.1]};/* świetliki tunelowe: u od wspólnej ściany, v od ściany ogrodowej (rzut bliźniaka) */
const mats=wall=>({wall:M(wall),roof:osniez(M(C.roof,{map:ROOFTEX}),0.94),white:M(C.white),portal:M(C.gr),wood:M(0xffffff,{map:WOODTEX}),glass:szklo(),pv:M(C.pv),panel:M(0xffffff,{map:PVTEX}),rynna:M(0x26292c),kopula:M(0xDCE8EE),door:M(C.door),terr:M(0xffffff,{map:KOSTKA})});

/* ukryte ścianki poprzeczne (kierunek q wzdłuż z, 0 = obie) schowane 2 cm w głąb, żeby ich krawędź nie rysowała kreski na elewacji */
function wsun(G,q){const P=G.attributes.position,N=G.attributes.normal;for(let i=0;i<P.count;i++){const n=N.getZ(i),x=P.getX(i);if(Math.abs(n)>0.9&&(!q||n*q>0))P.setX(i,x-Math.sign(x)*Math.min(Math.abs(x),0.02))}return G}
/* bryła dwuspadowa, kalenica wzdłuż osi z (północ–południe). Szczyt: wystająca rama z tynku (rn/rs) i cofnięta ściana z drewna, jak na rzutach.
   e/e+r = wysokość okapu/kalenicy; ps = strona wspólnej ściany bliźniaka (-1/1), tam rama jest cieńsza */
function gable({w,d,e,r,m,pv,garage=0,skylights=0,rn=0.4,rs=0.4,ps=0}){
  const g=new THREE.Group(),top=e+r,k=r/(w/2),a=Math.atan(k),zn=-d/2+rn,zs=d/2-rs;
  /* bramy garażowe cofnięte w głąb elewacji (zdjęcie z budowy): wnęka 0,4 m, boki i góra w drewnie jak ściana */
  const BR=garage===2?[-1.62,1.62]:garage?[0]:[],bw=garage===2?2.5:4.9,BH=2.25,GL=garage?0.4:0,wneki=(x0,x1)=>[[x0,0],...BR.flatMap(x=>[[x-bw/2,0],[x-bw/2,BH],[x+bw/2,BH],[x+bw/2,0]]),[x1,0]];
  const tyl=ext(pent(w,e,top),zs-GL-zn).translate(0,0,zn),body=mesh(garage?zlacz([tyl,ext(shape([...wneki(-w/2,w/2),[w/2,e],[0,top],[-w/2,e]]),GL+0.05).translate(0,0,zs-GL-0.05)]):tyl,m.wall);body.userData.occ=1;g.add(body);
  const ax=w/2,y=(x,o)=>top-k*Math.abs(x)+o;
  const roofM=mesh(ext(shape([[-ax,y(ax,0.12)],[0,top+0.12],[ax,y(ax,0.12)],[ax,y(ax,0)],[0,top],[-ax,y(ax,0)]]),d+0.06).translate(0,0,-d/2-0.03),m.roof);roofM.userData.occ=1;g.add(roofM);
  /* czoło dachu to gładka obróbka blacharska, bez rąbków */
  {const N=roofM.geometry.attributes.normal,U=roofM.geometry.attributes.uv;for(let i=0;i<U.count;i++)if(Math.abs(N.getZ(i))>0.9)U.setXY(i,0.5,0.25)}
  /* rynny wzdłuż okapu (zdjęcia z budowy): zaczynają się tuż za ramą; od strony drugiego lokalu ich nie ma */
  {const P=[],R=0.09,za=-d/2+0.12,zb=d/2-0.12,cz=(a,b,c,q)=>P.push(...a,...b,...c,...a,...c,...q);
   [-1,1].forEach(q=>{if(q===ps)return;const x0=q*w/2,x1=q*(w/2+R),a=e-0.015,b=e+0.085,A=[x0,a,za],B=[x0+q*R*0.8,a,za],C=[x1,b,za],D=[x0,b,za],f=v=>[v[0],v[1],zb],F=(...v)=>q>0?cz(...v):cz(...v.reverse());
     F(B,C,f(C),f(B));F(A,B,f(B),f(A));F(C,D,f(D),f(C));F(A,D,C,B);F(f(A),f(B),f(C),f(D))});
   const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.computeVertexNormals();const o=mesh(G,m.rynna,false);o.userData.rynna=1;g.add(o)}
  const xl=w/2-(ps<0?0.27:0.5),xr=w/2-(ps>0?0.27:0.5),IN=-0.68;
  [[1,rs],[-1,rn]].forEach(([sd,rec])=>{if(rec<=0)return;
    const fr=mesh(ext(shape([[-w/2,0],[-xl,0],[-xl,y(xl,IN)],[0,top+IN],[xr,y(xr,IN)],[xr,0],[w/2,0],[w/2,e],[0,top],[-w/2,e]]),rec),m.white);fr.position.z=sd>0?zs:-d/2;fr.userData.occ=1;fr.userData.rama=1;g.add(fr);
    /* biała jest tylko od frontu: zewnętrzny bok ramy ma kolor ściany bocznej (zdjęcia z budowy); 5 cm zakładki, żeby na styku nie było szczeliny */
    {const A=fr.geometry.attributes,W=[[],[]],F=[[],[]];for(let i=0;i<A.position.count;i+=3){const bok=[0,1,2].every(j=>Math.abs(Math.abs(A.position.getX(i+j))-w/2)<1e-4),T=bok?W:F;if(bok&&ps&&Math.sign(A.position.getX(i))===ps)continue;/* bok przy drugim lokalu jest niewidoczny, a rysował kreskę na styku */for(let j=0;j<3;j++){T[0].push(A.position.getX(i+j),A.position.getY(i+j),A.position.getZ(i+j)+(bok?fr.position.z+(sd>0?(A.position.getZ(i+j)<0.01?-0.05:0):A.position.getZ(i+j)>rec-0.01?0.05:0):0));T[1].push(A.normal.getX(i+j),A.normal.getY(i+j),A.normal.getZ(i+j))}}
     const G=([p,n])=>{const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(p,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));return q};fr.geometry=wsun(G(F),-sd);body.geometry=zlacz([body.geometry,G(W)])}
    const wd=mesh(ext(shape([...(sd>0?wneki(-xl,xr):[[-xl,0],[xr,0]]),[xr,y(xr,IN)],[0,top+IN],[-xl,y(xl,IN)]]),0.04),m.wood,false);wd.position.z=sd>0?zs:zn-0.04;g.add(wd);
    if(sd>0)BR.forEach(x=>{const dr=BX(bw,BH,0.04,m.door,false),zb=zs-GL;dr.position.set(x,BH/2,zb+0.02);g.add(dr);
      [[-1,0],[1,0],[0,1]].forEach(([q,gora])=>{const l=mesh(new THREE.PlaneGeometry(gora?bw:GL+0.035,gora?GL+0.035:BH),m.wood,false);if(gora)l.rotation.x=Math.PI/2;else l.rotation.y=-q*Math.PI/2;l.position.set(x+q*(bw/2-0.015),gora?BH-0.015:BH/2,zb+(GL+0.035)/2);g.add(l)});
      /* brama segmentowa: poziome łączenia paneli */
      [0.5,0.95,1.4,1.85].forEach(yy=>{const l=mesh(new THREE.PlaneGeometry(bw-0.04,0.012),m.pv,false);l.position.set(x,yy,zb+0.047);g.add(l)})});
    /* listwa LED pod ramą szczytu */
    [[-1,xl],[1,xr]].forEach(([q,x])=>{const l=new THREE.Mesh(new THREE.BoxGeometry(x/Math.cos(a),0.09,0.09),LEDJ);l.position.set(q*x/2,y(x/2,IN-0.04),sd>0?zs+rec*0.6:zn-rec*0.6);l.rotation.z=-q*a;l.visible=false;g.add(l);LEDS.push(l);
      const p0=[0,top+IN],p1=[q*x,y(x,IN)];[poswiata(p0,p1,sd>0?zs+0.13:zn-0.07,[[0,0.62],[-0.3,0.42],[-0.9,0.2],[-1.8,0.06],[-2.6,0]]),poswiata(p0,p1,sd>0?zs+rec+0.02:-d/2-0.02,[[0,0.4],[0.16,0.16],[0.5,0]])].forEach(m=>{g.add(m);LEDS.push(m)})})});
  wsun(body.geometry,0);
  /* fotowoltaika: jeden pas przy kalenicy; okna dachowe w osi wg rzutu poddasza */
  if(pv)[1,-1].forEach(sg=>{const wew=sg===ps,{w:pw,h:ph}=PV,
     /* grupy modułów [od (v), ile]; na każdej połaci jeden rząd 10 sztuk przy kalenicy (inwestor). Od strony wspólnej ściany rozsunięte wokół świetlików; przy oknach dachowych rząd leży bliżej kalenicy, nad oknami */
     L=!ps?[[(zs-zn-10*pw)/2,10]]:wew?[[1.66,6],[9.415,1],[11.52,3]]:[[2.6,10]],s0=skylights?0.12:0.28,s1=s0+ph,
     p=mesh(czworokaty(L.flatMap(([v,n])=>{const A=[s0,s1].map(k=>sg*k).sort((a,b)=>a-b);
       return plytka(A[0],A[1],zn+v,zn+v+n*pw,0.13,0.19,sg>0?[[n,1],[n,0],[0,0],[0,1]]:[[n,0],[n,1],[0,1],[0,0]])})),m.panel,false);
    p.position.y=top;p.rotation.z=-sg*a;p.userData.moduly=L.reduce((k,q)=>k+q[1],0);g.add(p)});
  /* świetliki tunelowe nad kuchnią: kwadratowy kołnierz i okrągła kopułka, na połaci od strony wspólnej ściany */
  if(ps)TUN.v.forEach(v=>{const t=new THREE.Group(),x=w/2-TUN.u,K=[],o=(r,y,i)=>[Math.cos(i*Math.PI/4)*r,y,-Math.sin(i*Math.PI/4)*r];
    for(let i=0;i<8;i++)K.push([[o(0.19,0.18,i),o(0.19,0.18,i+1),o(0.15,0.27,i+1),o(0.15,0.27,i)]]);[[0,1,2,3],[0,3,4,7],[4,5,6,7]].forEach(q=>K.push([q.map(i=>o(0.15,0.27,i))]));
    t.add(mesh(czworokaty(plytka(-0.27,0.27,-0.27,0.27,0.1,0.18)),m.rynna,false),mesh(czworokaty(K),m.kopula,false));
    t.position.set(ps*x,y(x,0),zn+v);t.rotation.z=-ps*a;t.userData.swietlik=1;g.add(t)});
  /* połać zewnętrzna: 3 okna (dwa w pokoju, jedno w łazience), od strony wspólnej ściany: 2; odległości od ściany ogrodowej z rzutu poddasza */
  if(skylights)[1.6,3.4,6.15].forEach((v,i)=>[-1,1].forEach(s=>{if(i===2&&s===ps)return;const sk=oszklij(BX(1.4,0.08,0.78,m.glass,false),1.4,0.78,1);sk.position.set(s*2.51,y(2.51,0.15),zn+v);sk.rotation.z=-s*a;g.add(sk)}));
  /* miejsce na zimowe lampki: krawędź dachu od ulicy */
  LAMPKI.push({g,pts:[[-ax,y(ax,0.02)],[0,top+0.02],[ax,y(ax,0.02)]],z:d/2+0.07});
  g.userData.house=1;return g}

const units={},picks=[],shared=[];
const reg=(grp,ids)=>grp.traverse(o=>{if(o.isMesh){o.userData.ids=ids;o.userData.grp=grp;picks.push(o)}});
/* etykiety nad domami. Na telefonie (nie ma tam legendy) sprzedane i zarezerwowane mają słowo i ciemne tło, a dwie sprzedane połówki bliźniaka jedną wspólną; na komputerze sama kropka */
const krotko=id=>id.replace('Dom ','');/* w makiecie samo „5” i „7”; w liście i zapytaniach „Dom 5”, „Dom 7” */
function label(id,local,grp){const el=document.createElement('div'),s=U[id].s,A=id.replace(/B$/,'A'),para=s==='s'&&id!==A&&units[A]&&U[A].s==='s';el.className='lbl';
  el.innerHTML=`<i class="dot dot--${s}"></i><span class="lbl__k">${krotko(id)}</span>${s==='d'?'':`<span class="lbl__m">${krotko(id)} · ${STATUS[s][0].toLowerCase()}</span>`}`;labels.appendChild(el);
  units[id].el=el;grp.updateMatrixWorld();units[id].anchor=local.applyMatrix4(grp.matrixWorld);
  if(para){units[id].zA=A;units[A].zB=id;units[A].srodek=units[A].anchor.clone().lerp(units[id].anchor,0.5);units[A].el.querySelector('.lbl__m').textContent=`${A}, ${id} · sprzedane`}}
function slab(w,d,x,z,m,grp){const s=BX(w,0.16,d,m,false);s.position.set(x,0.08,z);grp.add(s);return s}

/* okna garażu 160 cm, wysoko pod okapem (hp 170) */
function garWin(gg,B,sides,m){if(B.gwin)sides.forEach(sd=>{const[a,b]=B.gwin,o=oszklij(BX(0.06,0.55,b-a,m,false),b-a,0.55,1);o.position.set(sd*(B.gw/2+0.02),1.97,B.gl/2-(a+b)/2);gg.add(o)})}
let SW0,SE1;const PLOTS=[];
P.forEach(([nr,b,ids,ll],pi)=>{
  const q=ll.map(toXN),[NW,SWp,SEp,NE]=q;if(!pi)SW0=SWp;if(pi===6)SE1=SEp;
  const B=BUD[b],ang=Math.atan2(SEp[1]-SWp[1],SEp[0]-SWp[0]),ex=[Math.cos(ang),Math.sin(ang)];
  const cx=(NW[0]+SWp[0]+SEp[0]+NE[0])/4,nN=(NW[1]+NE[1])/2,c=[cx,nN-(SETB[b]??NORTH_SETBACK)-B.d/2];
  /* domy wolnostojące stoją bliżej wschodniej granicy; dom 5 wg projektu zagospodarowania dz. 207/11: 6,46 m od granicy od pola, 6,97–6,45 m od sąsiada od wschodu; dom 7 wg dz. 207/13: 5,73 m od pola, 6,84 m od wschodu */
  if(!B.twin){const W=(Math.hypot(SEp[0]-SWp[0],SEp[1]-SWp[1])+Math.hypot(NE[0]-NW[0],NE[1]-NW[1]))/2,s=W/2-EAST_GAP[b]-B.w/2-(B.por?0.5:0);c[0]+=ex[0]*s;c[1]+=ex[1]*s}
  const grp=new THREE.Group();grp.position.set(c[0],0.3,-c[1]);grp.rotation.y=ang;scene.add(grp);PLOTS.push({q,grp,B,ids,ang,c,cx,nN});
  const gz=B.gz,kk=B.r/(B.twin?B.w/4:B.w/2);
  if(B.twin){
    ids.forEach((id,i)=>{const sd=i?1:-1;units[id]={pm:osniez(M(0xffffff,{transparent:false}),0.93),m:mats(C.gr),nr,b};
      units[id].poly=clip(q,c,ex,sd);const pl=flat(units[id].poly,0.3,units[id].pm);pl.userData.ids=[id];picks.push(pl);scene.add(pl);
      const hw=B.w/2,h=gable({w:hw,d:B.d,e:B.e,r:B.r,m:units[id].m,pv:1,skylights:B.okna||0,rn:B.rn,rs:B.rs,ps:-sd});
      h.position.x=sd*hw/2;grp.add(h);units[id].house=h;units[id].sd=sd;
      const t1=slab(hw-0.03,B.tn,sd*hw/2,B.zn-B.tn/2,units[id].m.terr,grp),t2=slab(2.1,6,sd*(B.w/2+1.05),-0.5,units[id].m.terr,grp);
      units[id].terr=[['północny',t1],[sd<0?'zachodni':'wschodni',t2]];reg(h,[id]);[t1,t2].forEach(o=>{o.userData.ids=[id];o.userData.grp=grp;picks.push(o)});
      label(id,new THREE.Vector3(sd*hw/2,B.e+B.r+2.4,0),grp)});
    const gm=mats(C.gr);shared.push([ids,gm]);
    const gg=gable({w:B.gw,d:B.gl,e:B.ge,r:kk*B.gw/2,m:gm,garage:2,rn:0,rs:0.45});garWin(gg,B,[-1,1],gm.glass);gg.position.z=gz;grp.add(gg);reg(gg,ids);
  }else{
    const id=ids[0];units[id]={pm:osniez(M(0xffffff,{transparent:false}),0.93),m:mats(C.wallW),nr,b};
    units[id].poly=q;const pl=flat(q,0.3,units[id].pm);pl.userData.ids=[id];picks.push(pl);scene.add(pl);
    const h=gable({w:B.w,d:B.d,e:B.e,r:B.r,m:units[id].m,pv:1,rn:B.rn,rs:B.rs});grp.add(h);reg(h,[id]);units[id].house=h;units[id].sd=0;
    const gx=-B.w/2+B.gw/2-0.012/* zakrywa krawędź ramy domu */,gg=gable({w:B.gw,d:B.gl,e:B.ge,r:kk*B.gw/2,m:units[id].m,garage:1,rn:0,rs:0.55});garWin(gg,B,[1],units[id].m.glass);gg.position.set(gx,0,gz);grp.add(gg);reg(gg,[id]);
    const t1=slab(B.w,B.tn,0,B.zn-B.tn/2,units[id].m.terr,grp),t2=slab(3,8.4,-B.w/2-1.5,-1.2,units[id].m.terr,grp);units[id].terr=[['północny',t1],['zachodni',t2]];
    [t1,t2].forEach(o=>{o.userData.ids=[id];o.userData.grp=grp;picks.push(o)});
    label(id,new THREE.Vector3(0,B.e+B.r+2.4,0),grp)}
});
const SEZ=[],MEBLE=[],OPASKI=[];/* opaski układane po ustawieniu tarasów */let ROAD,TRAWA,PODSZYT;
{ /* od ogrodzenia: 2,5 m zieleni, 5 m drogi, 0,5 m wrzosów (wymiary od inwestora) */
  const ZIEL=2.5,JEZD=5,WRZ=0.5,KR=0.15,OS=ZIEL+JEZD/2;TRAWA=osniez(MS(0xA9B98C),0.93);
  const a=Math.atan2(SE1[1]-SW0[1],SE1[0]-SW0[0]),L=Math.hypot(SE1[0]-SW0[0],SE1[1]-SW0[1]),mx=(SW0[0]+SE1[0])/2,mn=(SW0[1]+SE1[1])/2;
  /* droga kończy się równo z działką 1A; POCZ = odcinek przy stacji transformatorowej, na który nie wjeżdżają auta */
  const POCZ=5.2;ROAD={a,L,mx,mn,os:OS,ziel:ZIEL,pocz:POCZ};const put=(o,off)=>{o.position.set(mx+Math.sin(a)*off,o.position.y,-(mn-Math.cos(a)*off));o.rotation.y=a;scene.add(o)};
  /* za Domem 7 droga idzie dalej (kolejnych 7 działek, celowo niepokazanych na makiecie) */
  ROAD.dalej=210;{const D=ROAD.dalej,g=new THREE.Group(),v2=BX(D,0.1,ZIEL,TRAWA,false);v2.position.set(L/2+D/2,POZ.dzialka-0.05,ZIEL/2-OS);g.add(v2);put(g,OS)}
  /* dz. 206/4 – droga wewnętrzna z szarego behatonu i krawężniki drogowe po obu brzegach, równo z nawierzchnią (inwestor, zdjęcie z budowy) */
  {const D=L+3+ROAD.dalej,g=new THREE.Group(),pas=(h,d,y,z,map,u,v)=>{const o=BX(D,h,d,new THREE.MeshLambertMaterial({map}),false),P=o.geometry.attributes.position,U=o.geometry.attributes.uv;for(let i=0;i<P.count;i++)U.setXY(i,P.getX(i)/u,P.getZ(i)/v);o.position.set((3+ROAD.dalej)/2,y-h/2,z);g.add(o);return o};
   ROAD.jezdnia=pas(0.2,JEZD,POZ.droga-0.005,0,BEHATON(),2.24,2);const kt=KRAW();ROAD.kraw=[-1,1].map(q=>pas(0.155,KR,POZ.droga+0.008,q*(JEZD+KR)/2,kt,1,1));put(g,OS)}
  const verge=BX(L,0.1,ZIEL,TRAWA,false);verge.position.y=POZ.dzialka-0.05;put(verge,ZIEL/2);
  {const g=new THREE.Group(),lav=BX(L,0.12,WRZ,osniez(MS(0x7E8A72),0.9),false);lav.position.set(0,POZ.pole+0.06,0);g.add(lav);put(g,ZIEL+JEZD+KR+WRZ/2)}
  /* stacja transformatorowa przy rogu działki 1A: stoi na pasie zieleni i ok. 0,6 m na drodze, dłuższym bokiem wzdłuż drogi, drzwiami do pola (inwestor);
     3,66 × 2,66 m, 1 m od granicy sąsiada (projekt dz. 207/7), jasne ściany i płaski ciemny dach (zdjęcie). z = odległość od ogrodzenia */
  {const g=new THREE.Group(),t=new THREE.Group(),W=3.66,D=2.66,cx=1+W/2,cz=0.45+D/2,b=(w,h,d,c,x,y,z,cast=true)=>{const o=BX(w,h,d,y>2?osniez(MS(c),0.94):MS(c),cast);o.position.set(x,y,z);t.add(o);return o};
   b(W+0.8,0.18,D+0.7,0xC3C0B8,cx,0.09,cz+0.05,false);
   b(W+0.02,0.2,D+0.02,0x9A9B98,cx,0.26,cz);b(W,2.25,D,0xEDEBE5,cx,1.47,cz);b(W+0.24,0.16,D+0.24,0x3F4347,cx,2.68,cz);b(W+0.1,0.05,D+0.1,0x54585C,cx,2.78,cz);
   const f=cz+D/2;[[-0.87,1.15],[0.75,1.5]].forEach(([x,w])=>{b(w,2.02,0.04,0x6A6E71,cx+x,1.38,f+0.01);b(0.02,2.02,0.02,0x3F4347,cx+x,1.38,f+0.035);for(let i=0;i<7;i++)b(w-0.24,0.03,0.03,0x4A4E51,cx+x,0.56+i*0.07,f+0.035,false);b(0.05,0.2,0.05,0x24272A,cx+x+0.1,1.42,f+0.05,false)});
   const sh=new THREE.Shape();sh.moveTo(-0.16,-0.1);sh.lineTo(0.16,-0.1);sh.lineTo(0,0.19);const zn=new THREE.Mesh(new THREE.ShapeGeometry(sh),MS(0xF2C200));zn.position.set(cx-1.15,1.98,f+0.04);t.add(zn);
   t.position.set(-L/2,POZ.pole,0);g.add(t);put(g,0);ROAD.trafo=t}
  /* za lawendą samo pole: bez drugiej drogi i bez latarni */
[[-70,0.8,0x2A2C29,1.78],[-69.1,1.2,0x6D4C6A,1.66],[-10,-1.2,0x62655F,1.72],[39,0.9,0x8B978A,1.7],[39.8,1.3,0xB9A27E,1.12],[70,-1,0x4E5A66,1.8]].forEach(([s,,c,h])=>{const g=new THREE.Group(),pp=person(h,c);pp.position.x=s;pp.userData.stoi=1;g.add(pp);g.position.y=POZ.dzialka;put(g,0.27)});/* stoją przy ogrodzeniu, poza ścieżkami pieszych i nie przed bramami */
  /* złącza kablowe i światłowód na granicy działek 1/2, 3/4, 5/6 i za 7 (inwestor): na pasie zieleni, tuż przy płocie, drzwiczkami do drogi.
     Wymiary odczytane ze zdjęcia: drzwiczki 27 cm, złącze (ZK) 56 cm, wysokość 1,55 m, światłowód 0,43 × 0,95 m. Rysunek frontu w skali 560 px na metr */
  ROAD.zlacza=[];{const SZ=0xD9DBD6,szM=MS(SZ),wM=osniez(MS(0xCDD0CA),0.95),PX=560,
    front=(w,h,rys)=>{const cv=document.createElement('canvas');cv.width=w*PX;cv.height=h*PX;const g=cv.getContext('2d');g.scale(PX,PX);g.fillStyle='#D9DBD6';g.fillRect(0,0,w,h);rys(g);const t=new THREE.CanvasTexture(cv);t.anisotropy=8;return new THREE.MeshLambertMaterial({map:t})},
    /* jedna szafka: drzwiczki z tabliczką, ostrzeżeniem i klamką, pod nimi trzy (światłowód: dwa) moduły cokołu */
    szafka=(g,x,w,h,drz,n,napis,tw)=>{const c=x+w/2,r=(k,a,b,q,d)=>{g.fillStyle=k;g.fillRect(a,b,q,d)},l=(a,b,q,d)=>r('#A9ACA6',a,b,q,d);
      r('#8B8E89',x,0,0.007,h);r('#8B8E89',x+w-0.007,0,0.007,h);r('#8B8E89',x,drz,w,0.01);
      [0.33,0.67].forEach(k=>l(x+w*k,0.16,0.004,drz-0.24));
      const m=(h-drz)/n;for(let i=0;i<n;i++){const y=drz+i*m;if(i)r('#8B8E89',x,y,w,0.007);r('#C3C6C0',x+w*0.16,y+m*0.42,w*0.68,0.045);l(x+w*0.16,y+m*0.42,w*0.68,0.006)}
      r('#16306E',c-tw/2,0.075,tw,0.062);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.save();g.scale(1/PX,1/PX);const F=k=>'600 '+k+'px "Instrument Sans", Arial, sans-serif';g.font=F(100);g.font=F(Math.min(0.04*PX,(tw-0.018)*PX*100/g.measureText(napis).width));g.fillText(napis,c*PX,0.108*PX);g.restore();
      const ty=drz*0.47;r('#fff',c-0.036,ty,0.072,0.068);g.fillStyle='#F2B800';g.beginPath();g.moveTo(c,ty+0.006);g.lineTo(c+0.032,ty+0.062);g.lineTo(c-0.032,ty+0.062);g.fill();g.fillStyle='#1B1D1B';g.beginPath();[[5,21],[-6,40],[0,40],[-4,56],[7,35],[1,35]].forEach(([u,v])=>g.lineTo(c+u/1000,ty+v/1000));g.fill();r('#F2B800',c-0.036,ty+0.07,0.072,0.028);
      r('#B4B7B1',x+0.035,drz*0.5,0.036,0.15);r('#8B8E89',x+0.047,drz*0.5+0.02,0.012,0.11)};
    /* drzwiczki od lewej, patrząc od drogi, wg zdjęć z budowy; bliźniak ma osobne na każdy lokal. */
    [[0,'LOKAL 1A','LOKAL 1B','ZK nr 2293/4/1','LOKAL 2A','LOKAL 2B'],[2,'LOKAL 3A','LOKAL 3B','ZK nr 2293/4/2','LOKAL 4A','LOKAL 4B'],[4,'DOM 5','ZK nr 2293/4/3','LOKAL 6A','LOKAL 6B'],[6,'DOM 7','ZK nr 2293/4/4','DOM 8']].forEach(([i,...N])=>{
      const [ex,en]=PLOTS[i].q[2],g=new THREE.Group(),b=(w,h,d,x,M)=>{const o=BX(w,h,d,M);o.position.set(x,h/2,0);g.add(o);
       const da=BX(w+0.02,0.025,d+0.03,wM);da.position.set(x,h+0.012,0);g.add(da)},m=f=>[szM,szM,szM,szM,f,szM],zk=n=>n[0]==='Z',W=N.reduce((q,n)=>q+(zk(n)?0.56:0.27),0);
      b(W,1.55,0.3,0,m(front(W,1.55,c=>{let x=0;N.forEach(n=>{const w=zk(n)?0.56:0.27;szafka(c,x,w,1.55,0.86,3,n,zk(n)?0.2:0.14);x+=w})})));
      b(0.43,0.95,0.24,W/2+0.225,m(front(0.43,0.95,c=>szafka(c,0,0.43,0.95,0.44,2,'ŚWIATŁOWÓD',0.16))));
      const s=(ex-mx)*Math.cos(a)+(en-mn)*Math.sin(a),of=(ex-mx)*Math.sin(a)-(en-mn)*Math.cos(a)+0.22;
      g.position.set(mx+Math.sin(a)*of+s*Math.cos(a),POZ.dzialka-0.02,-(mn-Math.cos(a)*of)-s*Math.sin(a));g.rotation.y=a;g.userData.zlacze=s;g.userData.drzwi=N.length;scene.add(g);ROAD.zlacza.push(g)})}
  /* pas wrzosów: drobne kępki w 2 rzędach, z rozrzutem i kilkoma odcieniami (fiolet, róż, zieleń liści) */
  const lg=new THREE.Group(),step=0.19,rows=2,cnt=Math.floor(L/step)*rows,lm=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),osniez(new THREE.MeshLambertMaterial({flatShading:true}),0.75),cnt),m4=new THREE.Matrix4(),q4=new THREE.Quaternion(),v3=new THREE.Vector3(),s3=new THREE.Vector3(),col=new THREE.Color();
  let sd=12345;const rn=()=>(sd=sd*16807%2147483647)/2147483647,HC=[0x9C7FB0,0xB58DB8,0x8A6E9E,0xC39BC0,0xA486B4,0x7F8C6E];
  for(let i=0;i<cnt;i++){const r=i%rows,k=(i/rows)|0,rad=0.1+rn()*0.05;v3.set(-L/2+k*step+(r%2)*step/2+(rn()-.5)*0.12,0.12+rad*0.55,-0.11+r*0.22+(rn()-.5)*0.06);
    s3.set(rad*(1+rn()*0.4),rad*0.75,rad*(1+rn()*0.4));q4.setFromAxisAngle(new THREE.Vector3(0,1,0),rn()*6.28);m4.compose(v3,q4,s3);lm.setMatrixAt(i,m4);lm.setColorAt(i,col.setHex(HC[(rn()*HC.length)|0]))}
  lm.instanceColor.needsUpdate=true;lm.castShadow=true;lg.add(lm);SEZ.push({o:lm,b:lm.instanceColor.array.slice(),wrzos:1});lg.position.y=POZ.pole;put(lg,ZIEL+JEZD+KR+WRZ/2)}
/* drzewa i krzewy: pień z gałęziami i korona z kępek liści; wszystkie rysowane naraz (instancje), żeby telefon nadążał */
const kepka=igly=>{const n=128,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');let q=11;const R=()=>(q=q*16807%2147483647)/2147483647;
  x.lineCap='round';if(igly===2){/* zimowa kępka: gołe, rozwidlone gałązki */const g=(a0,b0,f,l,w)=>{const a1=a0+Math.cos(f)*l,b1=b0+Math.sin(f)*l,v=165+R()*60;x.strokeStyle=`rgb(${v|0},${v*0.95|0},${v*0.88|0})`;x.lineWidth=w;x.beginPath();x.moveTo(a0,b0);x.lineTo(a1,b1);x.stroke();if(w>1.2)for(let k=0;k<3;k++)g(a0+(a1-a0)*(0.45+0.27*k),b0+(b1-b0)*(0.45+0.27*k),f+(k%2?1:-1)*(0.35+R()*0.5),l*0.62,w*0.72)};for(let i=0;i<5;i++)g(64,64,i*1.257+R()*0.5,34,2.4)}
  else if(igly===1)for(let i=0;i<11;i++){const a=i*2.4+R()*0.6,d=8+Math.sqrt(i/11)*34,cx=64+Math.cos(a)*d,cy=64+Math.sin(a)*d;for(let k=0;k<26;k++){const f=R()*6.283,l=9+R()*12,v=150+R()*95;x.strokeStyle=`rgb(${v*0.9|0},${v|0},${v*0.88|0})`;x.lineWidth=1.8;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(f)*l,cy+Math.sin(f)*l);x.stroke()}}
  else for(let i=0;i<(igly?26:150);i++){const a=R()*6.283,d=Math.sqrt(R())*50,l=6+R()*5,v=170+R()*80;x.save();x.translate(64+Math.cos(a)*d,64+Math.sin(a)*d);x.rotate(R()*6.283);x.fillStyle=`rgb(${v*0.94|0},${v|0},${v*0.86|0})`;x.beginPath();x.moveTo(-l,0);x.quadraticCurveTo(0,-l*0.62,l,0);x.quadraticCurveTo(0,l*0.62,-l,0);x.fill();x.restore()}
  const d=x.getImageData(0,0,n,n).data,o=new Uint8Array(d);for(let i=0;i<o.length;i+=4)if(o[i+3]<200){o[i]=195;o[i+1]=208;o[i+2]=180}
  const t=new THREE.DataTexture(o,n,n,THREE.RGBAFormat);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t},LISCIE=kepka(0),IGLY=kepka(1),GALAZKI=kepka(2),PAKI=kepka(3),
LISM=new THREE.MeshLambertMaterial({map:LISCIE,alphaTest:0.22,side:THREE.DoubleSide,vertexColors:true}),
LISD=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:LISCIE,alphaTest:0.22,side:THREE.DoubleSide}),PIENM=new THREE.MeshLambertMaterial({vertexColors:true}),IGLM=LISM.clone(),IGLD=LISD.clone();IGLM.map=IGLD.map=IGLY;IGLM.alphaTest=IGLD.alphaTest=0.42;
/* obie strony liścia oświetlone jednakowo: o świetle decyduje kształt korony */
LISM.onBeforeCompile=h=>{h.fragmentShader=h.fragmentShader.replace(/\( ?gl_FrontFacing ?\) \?/g,'( true ) ?').replace('#include <alphatest_fragment>','#include <alphatest_fragment>\ndiffuseColor.a=1.0;')};
/* korona: bryly = [x,y,z,promień,spłaszczenie], n = liczba kępek, w = wielkość kępki */
function korona(bryly,n,w,z0,male=0){let q=z0*7919+3;const R=()=>(q=q*16807%2147483647)/2147483647;if(LEKKO){n=Math.round(n*0.62);w*=1.22}
  const P=[],N=[],U=[],K=[],I=[],suma=bryly.reduce((a,b)=>a+b[3]*b[3],0),ys=bryly.map(b=>[b[1]-b[3]*b[4],b[1]+b[3]*b[4]]),y0=Math.min(...ys.map(y=>y[0])),y1=Math.max(...ys.map(y=>y[1])),
    a=new THREE.Vector3(),b1=new THREE.Vector3(),b2=new THREE.Vector3(),o=new THREE.Vector3(),c=new THREE.Vector3(),sr=new THREE.Vector3(0,y0+(y1-y0)*0.4,0),nn=new THREE.Vector3();
  bryly.forEach(([bx,by,bz,br,sp])=>{const m=Math.round(n*br*br/suma);for(let i=0;i<m;i++){const u=1-2*(i+0.5)/m,f=i*2.39996+R(),t=Math.sqrt(1-u*u),g=0.72+0.3*R();
    o.set(Math.cos(f)*t,u,Math.sin(f)*t);c.set(bx+o.x*br*g,by+o.y*br*sp*g,bz+o.z*br*g);
    a.set(o.x+R()-0.5,o.y+R()-0.5,o.z+R()-0.5).normalize();b1.set(R()-0.5,R()-0.5,R()-0.5).cross(a).normalize();b2.crossVectors(a,b1);
    nn.copy(c).sub(sr).normalize().multiplyScalar(0.6).add(o).normalize();const s=w*(0.75+0.5*R())*(male?Math.min(1.1,0.45+br*0.38):1),wys=(c.y-y0)/(y1-y0),j=(0.78+0.34*wys)*(0.76+0.28*g)*(0.93+0.14*R()),k=P.length/3;
    [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([e,h])=>{P.push(c.x+(b1.x*e+b2.x*h)*s,c.y+(b1.y*e+b2.y*h)*s,c.z+(b1.z*e+b2.z*h)*s);N.push(nn.x,nn.y,nn.z);U.push((e+1)/2,(h+1)/2);K.push(j,j,j)});I.push(k,k+1,k+2,k,k+2,k+3)}});
  /* kępki w wymieszanej kolejności: rysując tylko część, dostaje się równomiernie rzadszą koronę (wiosna, późna jesień) */
  for(let i=I.length/6-1;i>0;i--){const j=Math.floor(R()*(i+1));for(let t=0;t<6;t++){const x=I[i*6+t];I[i*6+t]=I[j*6+t];I[j*6+t]=x}}
  return bufor(P,N,K,I,U)}
function bufor(P,N,K,I,U){const g=new THREE.BufferGeometry();[['position',P,3],['normal',N,3],['color',K,3],['uv',U,2]].forEach(([n,a,k])=>a&&g.setAttribute(n,new THREE.Float32BufferAttribute(a,k)));g.setIndex(I);return g}
/* pień i gałęzie: [od, do, promień dolny, promień górny] */
function pien(L,kol,laty){const P=[],N=[],K=[],I=[],up=new THREE.Vector3(),e1=new THREE.Vector3(),e2=new THREE.Vector3();
  L.forEach(([p,q,r0,r1])=>{const S=laty?6:5,H=laty?7:1;up.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]).normalize();e1.set(up.y,-up.x,0.3).cross(up).normalize();e2.crossVectors(up,e1);const k=P.length/3;
    for(let h=0;h<=H;h++)for(let i=0;i<=S;i++){const f=h/H,a=i/S*6.2832,x=e1.x*Math.cos(a)+e2.x*Math.sin(a),y=e1.y*Math.cos(a)+e2.y*Math.sin(a),z=e1.z*Math.cos(a)+e2.z*Math.sin(a),r=r0+(r1-r0)*f,c=laty&&(h*5+i*3)%7===0?0.3:0.9+0.1*((i*3+h)%3)/2;
      P.push(p[0]+(q[0]-p[0])*f+x*r,p[1]+(q[1]-p[1])*f+y*r,p[2]+(q[2]-p[2])*f+z*r);N.push(x,y,z);K.push(kol[0]*c,kol[1]*c,kol[2]*c);if(h<H&&i<S){const a0=k+h*(S+1)+i,b=a0+S+1;I.push(a0,b,a0+1,b,b+1,a0+1)}}});
  return bufor(P,N,K,I)}
/* SEZ: to, co zmienia kolor z porą roku (korony, krzewy, wrzosy), z letnimi kolorami */
const DRZEWA=[],KRZEWY=[],BR=[0.40,0.33,0.26],
GAT=[/* lipa */{l:[[150,0.69],[67,1.00],[15,1.73]].map(([n,w])=>korona([[0,4.3,0,1.75,1.05],[1.15,3.6,0.35,1.2,0.9],[-1.05,3.7,0.6,1.25,0.9],[0.1,3.5,-1.2,1.2,0.9],[-0.25,5.35,0.1,1.05,0.95]],n,w,1)),p:pien([[[0,-0.1,0],[0.05,2.3,0],0.24,0.17],[[0.05,2.1,0],[0,4.4,0.1],0.17,0.05],[[0,2,0],[1.1,3.6,0.35],0.1,0.03],[[0,2.1,0],[-1,3.7,0.55],0.1,0.03],[[0,2.2,0],[0.1,3.5,-1.1],0.09,0.03]],BR),k:[0xA6BF86,0x9DB87D,0xB0C68F]},
 /* klon, szeroki */{l:[[150,0.69],[67,1.00],[15,1.73]].map(([n,w])=>korona([[0.2,3.9,0,1.6,0.85],[1.5,3.5,-0.4,1.15,0.85],[-1.45,3.6,-0.3,1.2,0.85],[0.35,3.5,1.3,1.15,0.85],[-0.4,3.7,-1.35,1.1,0.85],[0.1,4.8,0.1,1.2,0.8]],n,w,2)),p:pien([[[0,-0.1,0],[-0.08,1.8,0.05],0.27,0.2],[[-0.08,1.6,0],[0.9,3.6,-0.2],0.15,0.04],[[-0.08,1.6,0],[-1.2,3.6,-0.2],0.15,0.04],[[-0.08,1.7,0],[0.2,4.6,0.2],0.14,0.04],[[0,1.8,0],[0.3,3.5,1.2],0.1,0.03]],BR),k:[0x98B37A,0xA2BB84,0x8FAB72]},
 /* brzoza, smukła */{l:[[120,0.55],[54,0.80],[15,1.38]].map(([n,w])=>korona([[0,5.2,0,0.85,1.35],[0.4,4,0.2,0.95,1.2],[-0.45,3.9,-0.1,0.95,1.2],[0,3.1,0.35,0.95,0.95],[0.15,3.3,-0.55,0.8,1]],n,w,3)),p:pien([[[0,-0.1,0],[0.08,3.2,0],0.15,0.1],[[0.08,3.1,0],[0,5.9,0],0.1,0.03],[[0.05,2.3,0],[0.6,3.9,0.2],0.05,0.02],[[0.05,2.5,0],[-0.6,4,-0.1],0.05,0.02]],[0.86,0.85,0.8],true),k:[0xB6CA91,0xAEC489,0xBFD09B]}],
IGL=[/* sosna: wysoki rudy pień, nieregularna korona u góry */{l:korona([[0.2,9.6,0,1.5,0.8],[-0.9,8.3,0.5,1.5,0.6],[1.1,7.9,-0.3,1.45,0.6],[-0.4,6.9,-1,1.5,0.55],[0.7,6.3,0.9,1.35,0.55],[-1.2,5.6,0.1,1.15,0.55],[0.9,4.9,-0.7,1,0.55]],165,0.58,5,1),p:pien([[[0,-0.1,0],[0.1,4.5,0],0.24,0.18],[[0.1,4.4,0],[0.15,9.6,0],0.18,0.05],[[0.1,6,0],[-1,8.2,0.5],0.07,0.03],[[0.1,5.6,0],[1.1,7.8,-0.3],0.07,0.03],[[0.1,4.4,0],[0.9,4.9,-0.7],0.06,0.02],[[0.1,4.8,0],[-1.1,5.6,0.1],0.06,0.02]],[0.47,0.35,0.27]),k:[0x7F9A72,0x76916A,0x88A27B]},
 /* świerk: stożek od ziemi */{l:korona([[0,1.5,0,2.1,0.34],[0,2.7,0,1.85,0.36],[0,3.9,0,1.6,0.4],[0,5.1,0,1.33,0.46],[0,6.3,0,1.06,0.56],[0,7.5,0,0.78,0.75],[0,8.7,0,0.5,1.2],[0,10,0,0.2,3]],185,0.6,6,1),p:pien([[[0,-0.1,0],[0,9.6,0],0.2,0.03]],BR),k:[0x6A8870,0x62806A,0x739078]}],
IGLASTE=[],KRZAK=korona([[0,0.1,0,0.85,0.8],[0.5,-0.05,0.25,0.6,0.8],[-0.45,0,-0.25,0.62,0.85],[0.05,-0.05,-0.5,0.55,0.8]],44,0.46,4),KRZAK3=korona([[0,0.1,0,0.9,0.8],[0.5,-0.05,0.2,0.6,0.8],[-0.45,0,-0.25,0.62,0.85]],11,0.9,7),DALEKIE=[],DALEKIEK=[];
const LISP=LISM.clone();LISP.color.setHex(0x92AA78);LISP.onBeforeCompile=IGLM.onBeforeCompile=LISM.onBeforeCompile;osniez(LISP,0.75);osniez(IGLM,0.7);
/* odległość lewej granicy działki od osi budynku */
const W0=({q,grp})=>-Math.min(...[q[0],q[1]].map(k=>grp.worldToLocal(new THREE.Vector3(k[0],0.3,-k[1])).x));
function tree(x,z,s){DRZEWA.push([x,z,s])}
function krzew(x,y,z,r,c){KRZEWY.push([x,y,z,r,c])}
function posadz(){const m=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),c=new THREE.Color(),h=(i,k)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)};
  const las=(g,mt,L,f,dep)=>{if(!L.length)return;const o=new THREE.InstancedMesh(g,mt,L.length);L.forEach((d,i)=>f(o,d,i));o.castShadow=true;o.receiveShadow=!dep;if(dep)o.customDepthMaterial=dep;o.frustumCulled=false;scene.add(o);if(mt===LISM)SEZ.push({o,b:o.instanceColor.array.slice(),krzak:g===KRZAK,gat:GAT.findIndex(G=>G.l.includes(g)),blisko:1})};
  GAT.forEach((G,n)=>{const L=DRZEWA.map((d,i)=>[...d,i]).filter(d=>[0,1,2,0,1][Math.floor(h(d[3],1)*5)]===n),bliskie=d=>Math.abs(d[1])<34&&d[0]>-108&&d[0]<118;
    const poz=([x,z,s,i])=>{const w=s*(0.92+0.16*h(i,3));return m.compose(new THREE.Vector3(x,0,z),q.setFromAxisAngle(up,h(i,2)*6.283),new THREE.Vector3(w,s*(0.94+0.14*h(i,4)),w))};
    [L.filter(bliskie),L.filter(d=>!bliskie(d))].forEach((L,k)=>las(G.l[k],LISM,L,(o,d,i)=>{o.setMatrixAt(i,poz(d));o.setColorAt(i,c.setHex(G.k[d[3]%3]).multiplyScalar(0.94+0.12*h(d[3],5)))},LISD));las(G.p,PIENM,L,(o,d,i)=>o.setMatrixAt(i,poz(d)))});
  IGL.forEach((G,n)=>{const L=IGLASTE.map((d,i)=>[...d,i+500]).filter(d=>d[3]===n),poz=([x,z,s,,i])=>{const w=s*(0.9+0.2*h(i,3));return m.compose(new THREE.Vector3(x,0,z),q.setFromAxisAngle(up,h(i,2)*6.283),new THREE.Vector3(w,s*(0.92+0.16*h(i,4)),w))};
    las(G.l,IGLM,L,(o,d,i)=>{o.setMatrixAt(i,poz(d));o.setColorAt(i,c.setHex(G.k[d[4]%3]).multiplyScalar(0.9+0.16*h(d[4],5)))},IGLD);las(G.p,PIENM,L,(o,d,i)=>o.setMatrixAt(i,poz(d)))});
  /* zieleń za 1A aż do obwodnicy: najlżejsze korony, bez cieni, pomijana, gdy jest poza kadrem */
  const dal=(g,L,f)=>{if(!L.length)return;const G=g.clone();G.boundingSphere=new THREE.Sphere(new THREE.Vector3(-300,5,8),150);const o=new THREE.InstancedMesh(G,LISM,L.length);L.forEach((d,i)=>f(o,d,i));scene.add(o);SEZ.push({o,b:o.instanceColor.array.slice(),krzak:g===KRZAK3})};
  GAT.forEach((G,n)=>dal(G.l[2],DALEKIE.filter(d=>d[3]===n),(o,[x,z,s],i)=>{const k=Math.round(x*7+z*13);o.setMatrixAt(i,m.compose(new THREE.Vector3(x,-0.9*s,z),q.setFromAxisAngle(up,h(k,2)*6.283),new THREE.Vector3(s,s,s)));o.setColorAt(i,c.setHex(G.k[(k%3+3)%3]).multiplyScalar(0.8+0.16*h(k,5)))}));
  dal(KRZAK3,DALEKIEK,(o,[x,z,s,k],i)=>{o.setMatrixAt(i,m.compose(new THREE.Vector3(x,s*0.55,z),q.setFromAxisAngle(up,h(i,6)*6.283),new THREE.Vector3(s,s,s)));o.setColorAt(i,c.setHex(k).multiplyScalar(0.92))});
  las(KRZAK,LISM,KRZEWY,(o,[x,y,z,r,k],i)=>{o.setMatrixAt(i,m.compose(new THREE.Vector3(x,y,z),q.setFromAxisAngle(up,h(i,6)*6.283),new THREE.Vector3(r,r,r)));o.setColorAt(i,c.setHex(k))},LISD)}
[[-112,-12,1.2],[-114,-2,1],[-113,10,1.3],[-110,22,1.1],[-118,4,0.9]].forEach(a=>tree(...a));
/* ---------- AUTA (stonowane kolory, jak na wizualizacjach) ---------- */
const CARC=[0x8E2F2A,0x2F4A6B,0xE9E8E3,0xB9B7B0,0x3F5B45,0xC9A04A,0x2A2C29,0x6B8CA6];
/* zaokrąglona bryła z przekrojów wzdłuż auta: [x, dół, góra, pół szerokości dołem, pół szerokości górą]; przód to +x */
function bryla(st,pw=4,N=28){const pos=[],idx=[],sg=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),e);
  st.forEach(([x,y0,y1,w0,w1])=>{for(let i=0;i<N;i++){const t=i/N*2*Math.PI,c=sg(Math.cos(t),2/pw),v=(sg(Math.sin(t),2/pw)+1)/2;pos.push(x,y0+(y1-y0)*v,-c*(w0+(w1-w0)*v))}});
  for(let k=0;k<st.length-1;k++)for(let i=0;i<N;i++){const a=k*N+i,b=k*N+(i+1)%N;idx.push(a,b,a+N,b,b+N,a+N)}
  [[0,1],[st.length-1,0]].forEach(([k,od])=>{const q=st[k],m=pos.length/3;pos.push(q[0],(q[1]+q[2])/2,0);for(let i=0;i<N;i++){const a=k*N+i,b=k*N+(i+1)%N;od?idx.push(m,b,a):idx.push(m,a,b)}});
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));G.setIndex(idx);G.computeVertexNormals();return G}
/* wartość z tabeli [x, w] wygładzona między punktami */
const tab=(T,x)=>{let i=0;while(i<T.length-2&&x>T[i+1][0])i++;const [a,b]=[T[i],T[i+1]],d=(b[1]-a[1])/(b[0]-a[0]),n=j=>j<=0||j>=T.length-1?(j<=0?(T[1][1]-T[0][1])/(T[1][0]-T[0][0]):d):(T[j+1][1]-T[j-1][1])/(T[j+1][0]-T[j-1][0]),h=b[0]-a[0],t=(x-a[0])/h,t2=t*t,t3=t2*t;
    return (2*t3-3*t2+1)*a[1]+(t3-2*t2+t)*h*n(i)+(3*t2-2*t3)*b[1]+(t3-t2)*h*n(i+1)};
/* siatka z punktów f(a, b); od = strona, po której widać powierzchnię */
const lm=(a,b,t)=>a+(b-a)*t,plat=(f,nu,nv,od)=>{const P=[],I=[];for(let a=0;a<=nu;a++)for(let b=0;b<=nv;b++)P.push(...f(a/nu,b/nv));for(let a=0;a<nu;a++)for(let b=0;b<nv;b++){const k=a*(nv+1)+b,l=k+nv+1;od?I.push(k,k+1,l,l,k+1,l+1):I.push(k,l,k+1,l,l+1,k+1)}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setIndex(I);G.computeVertexNormals();return G};
/* kabina auta jako jedna gładka powierzchnia: KG = wysokość dachu, KW = pół szerokości w pasie (wzdłuż x), poch = pochylenie boków do środka.
   kp = punkt powierzchni (v od pasa 0 do środka dachu 1, d = wysunięcie), vy = v dla danej wysokości, wsz = od prawej krawędzi przez środek do lewej */
function kabina(KG,KW,Y0,EX,poch){const kp=(x,v,z,d=0)=>{const t=v*Math.PI/2,c=Math.pow(Math.max(0,Math.cos(t)),EX),q=Math.pow(Math.sin(t),EX),h=tab(KG,x),w=tab(KW,x);return [x,Y0+(h-Y0)*q+d*Math.sin(t),z*(w*(1-poch*q)*c+d*Math.cos(t))]};
  return {kp,vy:(x,y)=>2/Math.PI*Math.asin(Math.pow(Math.max(0,Math.min(1,(y-Y0)/(tab(KG,x)-Y0))),1/EX)),wsz:(x,v0,b,d)=>{const q=b*2-1;return kp(x,1-Math.abs(q)*(1-v0),q<0?1:-1,d)}}}
/* kilka siatek w jednej, żeby auto rysowało się szybciej */
function zlacz(L){const P=[],N=[];L.forEach(G=>{const g=G.index?G.toNonIndexed():G;P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array)});const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return G}
/* kabina SUV-a: płynna linia od maski po tylną klapę, szyby wpuszczone, między nimi słupki w kolorze auta */
function kabinaSuv(){const XS=[-2.17,-2.13,-2.07,-2,-1.92,-1.82,-1.68,-1.45,-1.1,-0.7,-0.35,-0.05,0.15,0.35,0.6,0.85,1.05,1.25],Y0=0.95,
   {kp,vy,wsz}=kabina([[-2.17,1.02],[-2.07,1.2],[-1.95,1.42],[-1.8,1.58],[-1.5,1.665],[-1,1.705],[-0.5,1.71],[-0.1,1.68],[0.2,1.59],[0.6,1.39],[1,1.155],[1.25,0.99]],[[-2.17,0.8],[-2.07,0.83],[-1.95,0.85],[-1.5,0.87],[-0.5,0.875],[0.2,0.87],[0.6,0.86],[1,0.83],[1.25,0.76]],Y0,0.42,0.17),
   bok=(x0,x1,z,ty)=>plat((a,b)=>{const x=lm(x0,x1,a),d=vy(x,1.185),k=ty?1-a:0;return kp(x,lm(d,Math.max(d,lm(0.44,d,0.55*k*k)),b),z,0.007)},ty?6:x1>0?14:6,4,z<0),
   lus=z=>{const G=new THREE.BoxGeometry(0.1,0.05,0.2);G.rotateX(z*-0.2);G.translate(0.68,1.14,z*0.85);return G};
  return {kab:zlacz([plat((a,b)=>wsz(XS[Math.round(a*17)],0,b,0),17,18,0),lus(1),lus(-1)]),
   szyby:zlacz([plat((a,b)=>{const q=(b*2-1)**2;return wsz(lm(0.17-0.05*q,1.07-0.07*q,a),0.53,b,0.007)},8,14,0),plat((a,b)=>{const q=(b*2-1)**2;return wsz(lm(-2.06+0.02*q,-1.85,a),0.52,b,0.007)},6,12,0),
    ...[1,-1].flatMap(z=>[bok(-0.31,0.84,z),bok(-1.24,-0.41,z),bok(-1.84,-1.34,z,1)])])}}
const AUTO={
  /* SUV: 4,4 m długości, 1,7 m wysokości */
  nad:bryla([[-2.2,0.5,1.02,0.78,0.74],[-2.17,0.43,1.09,0.86,0.81],[-2.07,0.37,1.13,0.91,0.86],[-1.8,0.33,1.14,0.93,0.88],[-0.9,0.31,1.14,0.935,0.89],[0.6,0.31,1.13,0.935,0.89],[1.1,0.31,1.1,0.935,0.89],[1.6,0.33,1.07,0.93,0.88],[1.95,0.36,1.03,0.915,0.86],[2.11,0.4,0.98,0.87,0.82],[2.18,0.48,0.91,0.8,0.76]],6,40),
  ...kabinaSuv(),
  /* wąski pas świateł dookoła tyłu */
  pas:bryla([[-2.215,0.93,0.985,0.7,0.7],[-2.19,0.925,0.99,0.8,0.8],[-2.13,0.925,0.99,0.868,0.862],[-2.03,0.925,0.99,0.902,0.897],[-1.88,0.935,0.98,0.915,0.91]],10,36),
  /* progi, a z przodu grill i wlot w zderzaku */
  prog:zlacz([bryla([[-2.1,0.34,0.5,0.86,0.88],[-1.9,0.29,0.5,0.945,0.945],[1.85,0.29,0.5,0.945,0.945],[2.1,0.35,0.5,0.84,0.86]],8),
    bryla([[2.05,0.68,0.88,0.42,0.5],[2.2,0.68,0.88,0.4,0.48]],8,20),bryla([[2.0,0.4,0.56,0.74,0.68],[2.195,0.42,0.55,0.66,0.6]],8,20)]),
  /* listwy grilla i osłona pod zderzakiem */
  listwy:zlacz([0.735,0.78,0.825].map(y=>{const G=new THREE.BoxGeometry(0.02,0.012,0.84);G.translate(2.2,y,0);return G}).concat(bryla([[2.05,0.33,0.39,0.5,0.52],[2.17,0.36,0.4,0.46,0.48]],8,16))),
  /* nadkole tylko nad kołem: pełny walec wystawał 4 cm pod koło i chował jego dół w kostce */nadkole:new THREE.CylinderGeometry(0.45,0.45,0.22,18,1,false,1.35,3.583),kolo:new THREE.CylinderGeometry(0.38,0.38,0.22,28),felga:new THREE.CylinderGeometry(0.26,0.26,0.02,20),
  /* reflektory: pas zawinięty na róg nadwozia */
  reflektor:zlacz([1,-1].map(z=>plat((a,b)=>{const P=[[2.2,0.54],[2.205,0.68],[2.2,0.775],[2.17,0.815],[2.12,0.86],[2.04,0.892]],[x,w]=P[Math.round(a*5)];return [x,lm(0.79+0.03*a,0.87+0.015*a,b),z*w]},5,1,z>0))),lusterko:bryla([[-0.07,-0.06,0.07,0.085,0.075],[-0.055,-0.075,0.085,0.1,0.09],[0.03,-0.065,0.075,0.09,0.08],[0.075,-0.035,0.045,0.06,0.05]],5,16),tablica:new THREE.BoxGeometry(0.03,0.11,0.5),
  mSz:MS(0x23282C),mG:MS(0x1B1D1B),mF:MS(0xAEB2B3),mT:MS(0xA32A22),mTa:MS(0xE9E8E3)};
function car(col){const g=new THREE.Group(),A=AUTO,m=MS(col),b=(G,M,x=0,y=0,z=0,s)=>{const o=mesh(G,M);o.position.set(x,y,z);if(s)o.scale.set(...s);g.add(o);return o};
  b(A.nad,m);b(A.prog,A.mG);b(A.szyby,A.mSz);b(A.kab,m);b(A.pas,A.mT);b(A.tablica,A.mTa,-2.2,0.76);b(A.tablica,A.mTa,2.195,0.61);b(A.listwy,A.mF);
  [-1.36,1.36].forEach(x=>[-1,1].forEach(z=>{b(A.nadkole,A.mG,x,0.41,z*0.84).rotation.x=Math.PI/2;b(A.kolo,A.mG,x,0.38,z*0.85).rotation.x=Math.PI/2;b(A.felga,A.mF,x,0.38,z*0.956).rotation.x=Math.PI/2}));
  b(A.reflektor,LEDM);[-1,1].forEach(z=>{b(A.lusterko,m,0.68,1.2,z*0.95)});return g}
/* czerwone auto sportowe (bez marki): 4,5 m długości, 1,2 m wysokości, szczegółowość jak w pozostałych autach; dwie siatki z kolorami w wierzchołkach */
function sportowe(){const RED=0xC4121A,CZ=0x15171A,SZ=0x1B2024,V=(x,y,z)=>new THREE.Vector3(x,y,z),
  siatka=(L,M)=>{const P=[],N=[],K=[],c=new THREE.Color(),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
    L.forEach(([G,k,x=0,y=0,z=0,ro=[0,0,0],s=[1,1,1]])=>{const g=(G.index?G.toNonIndexed():G.clone()).applyMatrix4(m.compose(V(x,y,z),q.setFromEuler(e.set(...ro)),V(...s)));P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);c.setHex(k);for(let i=g.attributes.position.count;i--;)K.push(c.r,c.g,c.b)});
    const G=new THREE.BufferGeometry();[['position',P],['normal',N],['color',K]].forEach(([n,a])=>G.setAttribute(n,new THREE.Float32BufferAttribute(a,3)));return mesh(G,M)};
  const W=[[-2.27,0.7],[-2.2,0.8],[-2.05,0.875],[-1.8,0.925],[-1.4,0.95],[-0.6,0.915],[0,0.885],[0.8,0.91],[1.35,0.935],[1.85,0.87],[2.15,0.7],[2.28,0.48]],
    BL=[[-2.27,0.8],[-2.2,0.835],[-2.05,0.865],[-1.8,0.905],[-1.4,0.94],[-0.9,0.88],[-0.3,0.78],[0.3,0.73],[0.9,0.76],[1.35,0.79],[1.8,0.68],[2.1,0.52],[2.28,0.4]],
    SR=[[-2.27,0.81],[-2.2,0.845],[-2.05,0.865],[-1.8,0.885],[-1.3,0.88],[-0.4,0.8],[0.6,0.76],[1.2,0.66],[1.8,0.53],[2.1,0.44],[2.28,0.37]],
    DO=[[-2.27,0.42],[-2.2,0.36],[-2,0.25],[-1.4,0.16],[1.6,0.15],[2.1,0.18],[2.28,0.24]];
  /* karoseria: pół przekroju to punkty [część szerokości, wysokość], drugie pół to odbicie */
  const X=[-2.27,-2.24,-2.18,-2.05,-1.8,-1.4,-1,-0.6,0,0.6,1.05,1.4,1.75,2,2.15,2.28],pos=[],idx=[];
  X.forEach(x=>{const w=tab(W,x),b=tab(BL,x),c=tab(SR,x),d=tab(DO,x),t=x<-0.2&&x>-1.2?0.05*Math.sin((x+1.2)*Math.PI):0,
     H=[[0.86,d],[0.985,d+0.05],[1,d+(b-d)*0.3],[0.975-t,d+(b-d)*0.55],[1,b-0.1],[0.965,b-0.035],[0.86,b],[0.68,b+(c-b)*0.45-0.012],[0.45,c-0.008],[0.2,c]];
     [...H.map(([z,y])=>[z*w,y]),...H.slice().reverse().map(([z,y])=>[-z*w,y])].forEach(([z,y])=>pos.push(x,y,z))});
  const n=20;for(let k=0;k<X.length-1;k++)for(let i=0;i<n;i++){const a=k*n+i,b=k*n+(i+1)%n;idx.push(a,a+n,b,b,a+n,b+n)}
  [[0,1],[X.length-1,0]].forEach(([k,o])=>{const m=pos.length/3;pos.push(X[k],k?0.31:0.62,0);for(let i=0;i<n;i++){const a=k*n+i,b=k*n+(i+1)%n;o?idx.push(m,a,b):idx.push(m,b,a)}});
  const kar=new THREE.BufferGeometry();kar.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));kar.setIndex(idx);kar.computeVertexNormals();
  const B=(a,b,c)=>new THREE.BoxGeometry(a,b,c),C=(a,h,k=16)=>new THREE.CylinderGeometry(a,a,h,k),KU=new THREE.SphereGeometry(1,10,8),HP=Math.PI/2,
   /* kabina: jedna gładka powierzchnia od maski przez dach po klapę silnika. x wzdłuż auta, v od pasa (0) do środka dachu (1);
      szyby to płaty tej samej powierzchni wysunięte o 6 mm, więc między nimi zostają słupki w kolorze auta */
   KG=[[-1.95,0.8],[-1.7,0.87],[-1.4,0.965],[-1.05,1.08],[-0.7,1.165],[-0.35,1.2],[-0.05,1.185],[0.25,1.105],[0.6,0.955],[0.95,0.785],[1.2,0.655]],
   KW=[[-1.95,0.5],[-1.7,0.6],[-1.4,0.69],[-1.05,0.75],[-0.7,0.785],[-0.35,0.8],[-0.05,0.8],[0.25,0.785],[0.6,0.74],[0.95,0.64],[1.2,0.5]],Y0=0.64,EX=0.72,{kp,vy,wsz}=kabina(KG,KW,Y0,EX,0.26),
   kab=plat((a,b)=>wsz(lm(-1.95,1.2,a),0,b,0),22,20,0),
   przod=plat((a,b)=>{const q=(b*2-1)**2;return wsz(lm(0.13-0.05*q,1.0-0.1*q,a),0.57,b,0.006)},8,12,0),
   tyl=plat((a,b)=>{const q=(b*2-1)**2;return wsz(lm(-1.5+0.1*q,-0.74-0.06*q,a),lm(0.66,0.56,a),b,0.006)},6,10,0),
   /* boczna szyba: dołem równo z linią pasa, z przodu ostra przy lusterku, z tyłu opada łagodnym łukiem */
   bok=z=>plat((a,b)=>{const x=lm(-0.98,0.68,a),d=vy(x,0.815+0.03*(1-a)),k=Math.max(0,(-0.3-x)/0.68),g=Math.max(d,lm(0.48,d,k*k));return kp(x,lm(d,g,b),z,0.006)},16,4,z<0);
  const L=[[kar,RED],[kab,RED],[przod,SZ],[tyl,SZ],[bok(1),SZ],[bok(-1),SZ],
     /* spojler wyrastający z klapy, zwężony na końcach */
     [bryla([[-2.33,0.915,0.935,0.7,0.68],[-2.26,0.86,0.935,0.78,0.74],[-2.12,0.84,0.905,0.83,0.77],[-1.92,0.84,0.88,0.84,0.76]],5,24),RED]],
   K=[[B(3.1,0.07,1.8),CZ,-0.05,0.16,0],[bryla([[-2.285,0.6,0.77,0.6,0.6],[-2.2,0.59,0.78,0.63,0.63]],7,24),CZ],[bryla([[-2.25,0.24,0.41,0.52,0.6],[-2.16,0.19,0.43,0.66,0.72],[-1.9,0.15,0.4,0.8,0.8]],6,24),CZ],[B(0.02,0.1,0.44),0xE9E8E3,-2.278,0.505,0]];
  [-1,1].forEach(z=>{L.push([KU,RED,0.56,0.885,z*0.9,[0,z*0.2,0],[0.075,0.055,0.11]],[B(0.08,0.03,0.36),RED,0.57,0.815,z*0.73,[z*-0.35,0,0]]);
    K.push([KU,CZ,-0.72,0.6,z*0.855,[0,z*0.06,-0.35],[0.27,0.13,0.07]],[KU,CZ,2.27,0.315,z*0.24,[0,0,0],[0.035,0.045,0.17]],
     ...[0.31,0.49].flatMap(q=>[[C(0.075,0.03),0xD0241C,-2.282,0.685,z*q,[0,0,HP]],[C(0.03,0.034,10),0xF0A79A,-2.283,0.685,z*q,[0,0,HP]]]),[C(0.05,0.12,12),0xB9BDBE,-2.23,0.325,z*0.3,[0,0,HP]],[C(0.036,0.124,12),CZ,-2.232,0.325,z*0.3,[0,0,HP]]);
    [-1.36,1.36].forEach(x=>K.push([new THREE.CylinderGeometry(x>0?0.375:0.4,x>0?0.375:0.4,0.2,16,1,false,1.35,3.583),0x1B1D1B,x,0.37,z*0.852,[HP,0,0]],[C(0.345,0.22,24),0x1B1D1B,x,0.345,z*0.86,[HP,0,0]],[C(0.25,0.02,20),0xAEB2B3,x,0.345,z*0.968,[HP,0,0]]))});
  const g=new THREE.Group(),lak=new THREE.MeshPhongMaterial({vertexColors:true,specular:0x5A5A5A,shininess:60}),mat=new THREE.MeshLambertMaterial({vertexColors:true});g.add(siatka(L,lak),siatka(K,mat));
  [-1,1].forEach(z=>{const o=mesh(KU,LEDM);o.position.set(1.84,0.655,z*0.64);o.scale.set(0.2,0.03,0.05);o.rotation.set(0,z*0.35,-0.42);g.add(o)});return g}
/* ruch: auta na drodze i spacerowicze wzdłuż drogi; pozycja liczona wzdłuż osi drogi */
const MOV=[],VAUT=4.2;
function onRoad(o,s,off){const{a,mx,mn}=ROAD;o.position.x=mx+Math.sin(a)*off+s*Math.cos(a);o.position.z=-(mn-Math.cos(a)*off)-s*Math.sin(a)}
/* auta jeżdżą drogą wewnętrzną z kostki (5 m, jak na planie osiedla na stronie), piesi idą poboczem */
/* przy 1A droga się kończy i auta zawracają; z drugiej strony przyjeżdżają drogą zza Domu 7. Ruch prawostronny, równe odstępy, piesi zostają przy osiedlu */
const ZAW=1.2,LIMZ=-(ROAD.L/2-ROAD.pocz-3.6),LIMW=ROAD.L/2+ROAD.dalej-0.6,LIMP=ROAD.L/2-6.5;/* piesi zawracają przed stacją */
[0,1,3,-1].forEach((c,i)=>{const D=LIMW-LIMZ,f=(i/4+0.09)*2*D,dir=f<D?1:-1,o=c<0?sportowe():car(CARC[c]);o.userData.sport=c<0;scene.add(o);MOV.push({o,s:dir>0?LIMZ+f:LIMW-(f-D),off:ROAD.os+dir*ZAW,dir,v:VAUT,t:-1,kind:'car'})});
/* piesi: ruch prawostronny po pasie zieleni, każdy na swojej ścieżce (x = odległość od środka pasa) i w jednym tempie, więc nikt nikogo nie wyprzedza ani w nikogo nie wchodzi.
   u = droga przebyta w pętli: tam, zawrotka półkolem, z powrotem, zawrotka. Pary idą obok siebie */
const PI_V=1.25,PI_OS=1.55,PI_Z=2.6*PI_V,PI_P=2*(2*LIMP+PI_Z);
function pieszy(m){const A=2*LIMP,d=m.u<A+PI_Z?1:-1,q=d>0?m.u:m.u-A-PI_Z,f=Math.max(0,q-A)/PI_Z*Math.PI;m.dir=d;m.s=d*(Math.min(q,A)-LIMP+m.x*Math.sin(f));m.off=PI_OS+d*m.x*Math.cos(f)}
[[-40,0.27,1,0xC4553F,1.66],[-40,0.79,1,0x2F4A6B,1.8],[-90,0.45,1,0x6B8CA6,1.74],[25,0.45,-1,0xD9B44A,1.72],[80,0.27,-1,0xB86B8A,1.68],[80,0.79,-1,0x4F7F6A,1.15]].forEach(([s,x,dir,c,h],i)=>{const o=person(h,c);scene.add(o);const m={o,x,u:dir>0?s+LIMP:3*LIMP+PI_Z-s,v:PI_V,kind:'walk',ph:i*1.7};pieszy(m);MOV.push(m)});
/* brama 3A: dwa auta na zmianę. To, które stoi, wyjeżdża tyłem na drogę, a zaraz po nim na jego miejsce wjeżdża drugie (na początku czerwone sportowe); po chwili zamiana i tak w kółko.
   w.m = auto, które teraz stoi albo manewruje przy bramie, w.inny = drugie z pary.
   Kolejność: czeka na lukę w ruchu, piesi zatrzymują się przed bramą, skrzydła otwierają się na zewnątrz (105°), auto wyjeżdża, drugie wjeżdża, brama się zamyka.
   Miejsca w układzie drogi: s wzdłuż, off = odległość od ogrodzenia w stronę drogi */
/* podjazdy [miejsce wzdłuż drogi, pół szerokości]: kostka jest 7 cm nad trawą, więc pieszy lekko na nią wchodzi */
const PODJ=[],ziemia=s=>{let k=0;PODJ.forEach(([c,w])=>{k=Math.max(k,Math.min(1,(w+0.35-Math.abs(s-c))/0.3))});return POZ.dzialka+(POZ.droga-POZ.dzialka)*k};
let WYJ=null,WYJ7=null;const BRAMY=[];
/* brama domu 7: jedno skrzydło przesuwa się w lewo (patrząc od ulicy). Auto domownika wyjeżdża tyłem, zawraca za osiedlem, wraca i parkuje; i tak w kółko */
const WY={os:1,R1:4.5,R2:3.6,strefa:3.6,po:12,zawraca:ROAD.L/2+40,schodza:7,skrzydla:3.5,wyjazd:7.5,wjazd:6.8,przerwa:18};
const bramaRuch=(sg,off0,parkOff,kol)=>{const o=car(kol);scene.add(o);const m={o,s:sg,off:parkOff,dir:1,v:0,t:-1,kind:'car',dom:true,cap:99};MOV.push(m);const w={m,inny:null,sg,off0,parkOff,skrzydla:[],czas:WY.skrzydla,otw:26,ustaw:null,st:'dom',t:0,stop:false};BRAMY.push(w);wyjazdPoza(w,parkOff,sg,Math.PI/2);return w};
function wyjazdStart7(sg,off0,parkOff,przesun){WYJ7=Object.assign(bramaRuch(sg,off0,parkOff,0x3F5B45),{ustaw:przesun,czas:5,otw:36,t:WY.przerwa-8})}
function wyjazdStart(sg,off0,parkOff,skrzydla){WYJ=Object.assign(bramaRuch(sg,off0,parkOff,0x2F4A6B),{inny:MOV.find(q=>q.kind==='car'&&q.o.userData.sport),skrzydla,ustaw:k=>skrzydla.forEach(([g,q])=>g.rotation.y=-q*k*1.83),t:WY.przerwa-4});
  /* start: sportowe nadjeżdża ok. 28 s po uruchomieniu, tuż po wyjeździe domowego; dwa pozostałe auta co ćwierć okrążenia */
  const D=LIMW-LIMZ,f0=(D+LIMW-sg-28.5*VAUT)/(2*D);let i=0;MOV.forEach(q=>{if(q.kind!=='car'||q.dom)return;const f=((f0+(q===WYJ.inny?0:0.25*++i))%1)*2*D;q.dir=f<D?1:-1;q.s=q.dir>0?LIMZ+f:LIMW-(f-D);q.off=ROAD.os+q.dir*ZAW})}
/* jak w prawdziwym aucie po łuku idzie tylna oś (os = odległość osi od środka auta), więc tył nie zarzuca na drugi pas; podjazd i droga są na jednym poziomie */
const wyjazdOs=(w,off,s,kat)=>wyjazdPoza(w,off-WY.os*Math.sin(kat),s+WY.os*Math.cos(kat),kat);
function wyjazdPoza(w,off,s,kat){const o=w.m.o;onRoad(o,s,off);o.position.y=POZ.droga;o.rotation.y=ROAD.a+kat}
/* czy przez najbliższe sekundy oba pasy przy bramie będą wolne, a drugie auto z pary nadjedzie zaraz po wyjeździe; auta jadą w kółko stałym tempem, więc wystarczy policzyć, kiedy każde tu dotrze */
function wolnaDroga(sg){const D=(LIMW-LIMZ)/VAUT,Z=3.6,P=2*(D+Z),cel=[(sg-LIMZ)/VAUT,D+Z+(LIMW-sg)/VAUT],st=WY.schodza+WY.skrzydla;
  return MOV.every(m=>{if(m.kind!=='car'||m.dom||WYJ7&&m===WYJ7.m)return true;const t=m.dir>0?(m.t<0?(m.s-LIMZ)/VAUT:D+m.t*Z):(m.t<0?D+Z+(LIMW-m.s)/VAUT:2*D+Z+m.t*Z),za=c=>((c-t)%P+P)%P,a=za(cel[0]),b=za(cel[1]);if(m===WYJ.inny)return m.dir<0&&m.t<0&&b>st+WY.po&&b<st+WY.po+13;return !(a>st&&a<st+20)&&!(b>st-1&&b<st+11)})}
/* to samo dla domu 7; auta z pary 3A mogą zawrócić zaraz za osiedlem, więc liczy się najwcześniejszy możliwy przyjazd */
function wolnaDroga7(w){const sg=w.sg,Z=3.6,st=WY.schodza+w.czas,V=VAUT;return MOV.every(m=>{if(m.kind!=='car'||m.dom)return true;const wcz=WYJ&&m===WYJ.inny||m===WYJ.m;let a=1e9,b=1e9;
    if(m.t>=0){const z=(1-m.t)*Z;if(m.dir>0)b=z+(m.s-sg)/V;else a=z+(sg-m.s)/V}
    else if(m.dir>0){if(m.s<sg+6)a=(sg-m.s)/V;const L=wcz?Math.max(m.s,WY.zawraca):LIMW;b=(2*L-m.s-sg)/V+Z}
    else{if(m.s>sg-6)b=(m.s-sg)/V;a=(m.s+sg-2*LIMZ)/V+Z}
    return !(a>st-2&&a<st+20)&&!(wcz&&m.dir>0?b<st+11:b>st-2&&b<st+11)})}
/* ile miejsca ma auto przed sobą: inne auto na tym samym pasie albo zawracające, albo ktoś, kto właśnie manewruje przy bramie */
function przedNim(m){let d=1e9;const z=x=>{const k=(x-m.s)*m.dir;if(k>0&&k<d)d=k};MOV.forEach(q=>{if(q!==m&&q.kind==='car'&&!q.dom&&(q.dir===m.dir||q.t>=0))z(q.s)});
  BRAMY.forEach(w=>{if(w.m===m)return;if(w.st==='wyjazd')z(m.dir<0?w.sg+1:w.sg-4.5);else if(w.st==='wjazd'&&w.t<5&&m.dir<0)z(w.sg+2.6)});return d}
function wyjazdKrok(dt,w){const m=w.m,{R1,R2}=WY,os1=ROAD.os+ZAW,os2=ROAD.os-ZAW,gl=x=>x*x*(3-2*x),ustaw=w.ustaw,
   dalej=st=>{w.st=st;w.t=0},pusto=()=>!MOV.some(p=>p.kind==='walk'&&Math.abs(p.s-w.sg)<WY.strefa);
  const d2=w.inny;m.cap=99;if(d2){d2.o.visible=true;d2.cap=99}
  m.o.visible=!(buildOn&&w.st==='dom');if(buildOn&&w.st==='dom')return;
  w.t+=dt;const x=T=>Math.min(1,w.t/T);
  if(w.st==='dom'){if(w.t>WY.przerwa&&(d2?wolnaDroga(w.sg):wolnaDroga7(w))){w.stop=true;dalej('piesi')}}
  else if(w.st==='piesi'){if(w.t>=WY.schodza&&pusto())dalej('otwiera')}
  else if(w.st==='otwiera'){ustaw(gl(x(w.czas)));if(w.t>=w.czas)dalej('wyjazd')}
  else if(w.st==='wyjazd'){const pr=os1-R1-w.parkOff-WY.os,d=(pr+R1*Math.PI/2)*gl(x(WY.wyjazd)),f=Math.max(0,d-pr)/R1;
    wyjazdOs(w,d<pr?w.parkOff+WY.os+d:os1-R1+R1*Math.sin(f),w.sg-R1+R1*Math.cos(f),Math.PI/2-f);
    if(w.t>=WY.wyjazd){m.s=w.sg-R1+WY.os;m.off=os1;m.dir=1;m.t=-1;m.v=0;m.dom=false;if(!d2)return dalej('zamyka');w.m=d2;w.inny=m;/* drugie auto jest już blisko: brama czeka otwarta */const d=(d2.s-w.sg-R2+WY.os)*(d2.dir<0&&d2.t<0?1:-1);w.otwarta=d>0&&d<75;dalej(w.otwarta?'wpuszcza':'zamyka');return}}
  else if(w.st==='zamyka'){ustaw(1-gl(x(w.czas)));if(w.t>=w.czas){w.stop=false;dalej(m.dom?'dom':'trasa')}}
  else if(w.st==='trasa'){if(m.dir<0&&m.t<0){const d=m.s-w.sg-R2+WY.os;if(d<75)w.stop=true;if(d<w.otw&&pusto())dalej('wpuszcza')}}
  else if(w.st==='wpuszcza'&&!w.otwarta)ustaw(gl(x(w.czas)));
  else if(w.st==='wjazd'){const pr=os2-R2-w.parkOff-WY.os,d=(pr+R2*Math.PI/2)*(1-Math.pow(1-x(WY.wjazd),1.6)),f=Math.min(Math.PI/2,d/R2);
    wyjazdOs(w,os2-R2+R2*Math.cos(f)-Math.max(0,d-R2*Math.PI/2),w.sg+R2-R2*Math.sin(f),Math.PI-f);if(w.t>=WY.wjazd){w.otwarta=false;dalej('zamyka')}}
  /* na drodze: rusza spokojnie, a przed własną bramą zwalnia */
  if(!m.dom&&(w.st==='wpuszcza'||w.st==='trasa'&&w.stop)&&m.dir<0&&m.t<0){const d=m.s-w.sg-R2+WY.os,wolne=w.otwarta||w.st==='wpuszcza'&&w.t>=w.czas;
    if(d>-1){m.cap=Math.sqrt(wolne?4+1.8*Math.max(0,d):2.6*Math.max(0,d-0.5));/* brama jeszcze zamknięta: auto czeka przed nią */if(wolne&&d<=m.v*dt){m.dom=true;dalej('wjazd')}}}}
function animStep(dt){BRAMY.forEach(w=>wyjazdKrok(dt,w));for(const m of MOV){
  if(m.dom)continue;
  if(m.kind==='car'){let kat=m.dir>0?0:Math.PI,s=m.s;let lim=m.dir>0?m.lim||LIMW:-LIMZ;
    /* auta domowników z 3A i 7 nie jadą do końca długiej drogi: zawraca za osiedlem, gdy przeciwny pas jest wolny */
    if((WYJ&&m===WYJ.inny||WYJ7&&m===WYJ7.m)&&m.dir>0&&m.t<0&&m.s>WY.zawraca&&!MOV.some(q=>q.kind==='car'&&!q.dom&&q!==m&&(q.dir<0||q.t>=0)&&q.s>m.s-14&&q.s<m.s+55))lim=m.lim=m.s;
    if(m.t<0){m.v=Math.min(VAUT,m.v+1.1*dt,m.cap===undefined?99:m.cap,Math.sqrt(3*Math.max(0,przedNim(m)-6.8)));s=m.s+=m.dir*m.v*dt;if(m.s*m.dir>=lim){s=m.s=m.dir*lim;m.t=0}}
    else{m.t=Math.min(1,m.t+dt/3.6);const f=m.t*Math.PI;s=m.dir*(lim+ZAW*Math.sin(f));m.off=ROAD.os+m.dir*ZAW*Math.cos(f);kat+=f;if(m.t>=1){m.lim=0;m.dir=-m.dir;m.t=-1}}
    m.o.rotation.y=ROAD.a+kat;onRoad(m.o,s,m.off);m.o.position.y=POZ.droga;continue}
  if(BRAMY.some(w=>{if(!w.stop)return false;const a=Math.abs(m.s-w.sg),b=Math.abs(m.s+m.dir*m.v*dt-w.sg);return b<a&&a>=WY.strefa&&b<WY.strefa})){m.o.position.y=ziemia(m.s);continue} /* pieszy czeka, aż brama się zamknie */
  if(MOV.some(q=>{if(q===m||q.kind!=='walk')return false;const d=(q.u-m.u+PI_P)%PI_P;return d>0.3&&d<1.7})){m.o.position.y=ziemia(m.s);continue} /* ktoś stoi tuż przed nim: czeka */
  m.u=(m.u+m.v*dt)%PI_P;pieszy(m);onRoad(m.o,m.s,m.off);
  m.ph+=dt*7;m.o.position.y=ziemia(m.s)+Math.abs(Math.sin(m.ph))*0.04}}
/* ---------- MEBLE TARASOWE I SYLWETKI LUDZI (styl wizualizacji: drewno + białe poduszki) ---------- */
const WOOD=0xB08A60,CUSH=0xEDEBE4,CONC=0xCFCDC6;
/* na zimę: donice, leżaki, krzesła i fotele znikają (lato=1), stół zostaje, sofa stoi pod pokrowcem (zima=1) */
function furniture(kind){const g=new THREE.Group(),b=(w,h,d,c,x,y,z,lato=1)=>{const o=BX(w,h,d,MS(c));o.position.set(x,y,z);if(lato)o.userData.lato=1;g.add(o)};
  if(kind==='lounge'){b(2.0,0.3,0.8,WOOD,0,0.15,0,0);b(1.9,0.18,0.72,CUSH,0,0.39,0.02);b(1.9,0.45,0.16,CUSH,0,0.62,0.33);
    /* małe fotele naprzeciw siebie, po obu stronach niskiego stolika; tarasy mają 1,8–2,5 m, więc komplet jest płytki (1,44 m) */
    [-1,1].forEach(s=>{b(0.75,0.3,0.75,WOOD,s*1.5,0.15,-0.65);b(0.66,0.16,0.68,CUSH,s*1.47,0.38,-0.65);b(0.14,0.4,0.68,CUSH,s*1.8,0.58,-0.65)});
    b(0.8,0.32,0.4,WOOD,0,0.16,-0.78);
    const G=new THREE.BoxGeometry(2.1,0.76,0.92),A=G.attributes.position;for(let i=0;i<A.count;i++)if(A.getY(i)>0){A.setX(i,A.getX(i)*0.95);if(A.getZ(i)<0)A.setXYZ(i,A.getX(i),0.06,-0.4);else A.setZ(i,0.42)}G.computeVertexNormals();
    const po=mesh(G,MS(0xC2BBAD));po.position.set(0,0.52,0.02);po.userData.zima=1;po.visible=false;g.add(po)}
  else if(kind==='bistro'){b(1.3,0.06,0.8,WOOD,0,0.74,0,0);[[-.55,-.3],[.55,-.3],[-.55,.3],[.55,.3]].forEach(([x,z])=>b(0.06,0.72,0.06,0x3a3b3e,x,0.36,z,0));
    [-1,1].forEach(s=>{b(0.45,0.45,0.45,0x3a3b3e,s*0.9,0.22,0);b(0.06,0.4,0.45,0x3a3b3e,s*1.1,0.65,0)})}
  else if(kind==='dining'){b(1.6,0.06,0.8,WOOD,0,0.74,0,0);[[-.7,-.3],[.7,-.3],[-.7,.3],[.7,.3]].forEach(([x,z])=>b(0.06,0.72,0.06,0x3a3b3e,x,0.36,z,0));
    [-1,1].forEach(s=>[-0.45,0.45].forEach(x=>{b(0.45,0.45,0.45,0x3a3b3e,x,0.22,s*0.6);b(0.45,0.4,0.06,0x3a3b3e,x,0.65,s*0.8)}))}
  else if(kind==='planter'){b(0.7,0.55,0.7,CONC,0,0.27,0);const sh=mesh(KRZAK,LISP);sh.customDepthMaterial=LISD;sh.scale.setScalar(0.5);sh.position.y=0.95;sh.userData.lato=1;g.add(sh)}
  else if(kind==='lounger'){b(0.7,0.25,1.9,WOOD,0,0.13,0);b(0.64,0.08,1.3,CUSH,0,0.3,0.25);const bk=BX(0.64,0.08,0.7,MS(CUSH));bk.position.set(0,0.5,-0.6);bk.rotation.x=-0.6;bk.userData.lato=1;g.add(bk)}
  return g}
const PEOPLE=[0xC4553F,0x2F4A6B,0xD9B44A,0x6D4C6A,0x4F7F6A,0xB86B8A,0xE9E8E3,0x6B8CA6];
function person(h,col,sit){const g=new THREE.Group(),m=MS(col),hb=sit?h*0.42:h*0.66,sc=h/1.75;
  if(!sit){const lg=mesh(new THREE.CylinderGeometry(0.16*sc,0.13*sc,hb*0.48,10),MS(0x3B4252));lg.position.y=hb*0.24;g.add(lg)}
  const tb=sit?hb:hb*0.54,body=mesh(new THREE.CylinderGeometry(0.17*sc,0.19*sc,tb,10),m);body.position.y=(sit?0.45:hb*0.46)+tb/2;
  const head=mesh(new THREE.SphereGeometry(0.115*h/1.75,12,10),MS(0xD8C7B4));head.position.y=(sit?0.45:0)+hb+0.16*h/1.75;g.add(body,head);LUDZIE.push({g,body,head,sc,k:m.color.getHex()});return g}
/* ---------- INSPIRACJE Z WIZUALIZACJI: ogrodzenia, słupki z numerami, podjazdy, drzewa ---------- */
{const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(7);
 /* ogrodzenie panelowe wg zdjęcia z budowy: 1,7 m razem z podmurówką, panele z siatki ok. 2,5 m, cienkie grafitowe słupki */
 const OGR={h:1.7,pod:0.2,p:2.5},FL=[],seg=(a,b,skip,y=0.3)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/0.05),P=t=>[a[0]+(b[0]-a[0])*t,-(a[1]+(b[1]-a[1])*t)];let st=null;
   for(let i=0;i<=n;i++){const wol=skip&&skip(P(i/n)[0]);if(!wol&&st===null)st=i;if(st!==null&&(wol||i===n)){const e=wol?i-1:i;if((e-st)*L/n>0.2)FL.push([P(st/n),P(e/n),y]);st=null}}};
 const /* wg zdjęć z ogrodzenialublin.pl: profile ok. 9 cm, przerwy ok. 5 cm, pionowa rama i słupek w środku bramy */PROF={n:11,h:0.09,s:0.052,m:MS(0x2B3036)};
 const plateM=n=>{const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d');g.fillStyle='#D9D8D2';g.fillRect(0,0,64,64);
   g.fillStyle='#1B1D1B';g.font='500 30px "IBM Plex Mono", monospace';g.textAlign='center';g.textBaseline='middle';g.fillText(n,32,34);return new THREE.MeshLambertMaterial({map:new THREE.CanvasTexture(cv)})};
 const order=['1A','1B','2A','2B','3A','3B','4A','4B','Dom 5','6A','6B','Dom 7'],num=id=>String(order.indexOf(id)+1).padStart(2,'0');
 PLOTS.forEach(({q,grp,B,ids,ang,c,cx,nN},k)=>{const[NW,SWp,SEp,NE]=q,nS=x=>SWp[1]+(SEp[1]-SWp[1])*(x-SWp[0])/(SEp[0]-SWp[0]);
   const lx=B.twin?0:-B.w/2+B.gw/2;
   /* kostka wg zdjęcia z budowy: kończy się między drzwiami a okienkiem przy wejściu (krawędzie okien z rzutów), okienko jest już poza kostką */
   const kL=B.twin?-5.7:-B.w/2,kR=B.twin?5.7:3.5,kx=(kL+kR)/2,gx=c[0]+kx*Math.cos(ang)+Math.sin(ang)*(c[1]-nS(c[0])),gh=B.twin?5.25:0,
     /* domy 5 i 7 (inwestor): brama 5 m w świetle w osi garażu, furtka w osi drzwi wejściowych (z rzutu: 7,9 m od ściany), między nimi zwykłe ogrodzenie;
        gL, gB = słupki bramy, fs, gR = słupki furtki; auto domu 7 jeździ środkiem bramy */
     fu=-B.w/2+7.9-kx,fs=fu-0.525,gB=lx-kx+2.575,gL=B.twin?-gh:lx-kx-2.575,gR=B.twin?gh:fu+0.525;
   seg(SWp,NW);seg(NW,NE);seg(SWp,SEp,x=>x>gx+gL&&x<gx+gR&&(B.twin||x<gx+gB||x>gx+fs))/* siatka i podmurówka dochodzą do słupka bramy */;if(k===PLOTS.length-1)seg(SEp,NE);
   /* bliźniak: ogrodzenie między lokalami, z tyłu od ściany do granicy działki, z przodu od garażu do środkowego słupka bramy */
   if(B.twin){const os=z=>[c[0]+Math.sin(ang)*z,c[1]-Math.cos(ang)*z],a=os(-B.d/2),b=os(-B.d/2-1),m=(NE[1]-NW[1])/(NE[0]-NW[0]),t=(NW[1]+m*(a[0]-NW[0])-a[1])/((b[1]-a[1])-m*(b[0]-a[0]));
     seg(a,[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);seg(os(B.d/2+B.gp+0.05),[gx,nS(gx)])}
   /* stalowe słupki wg zdjęcia budynku 1. Bliźniak: furtka ok. 1 m, brama, szeroki słupek w osi, brama, furtka. Dom pojedynczy: brama i furtka od strony wejścia */
   (B.twin?[[-5.25,0.15],[-4.2,0.15],[0,0.34],[4.2,0.15],[5.25,0.15]]:[[gL,0.15],[gB,0.15],[fs,0.15],[gR,0.15]]).forEach(([dx,w])=>{const x=gx+dx,p=BX(w,1.63,0.15,MS(0x262C36));p.position.set(x,0.3+0.815,-nS(x));scene.add(p)});
   /* bramy i furtki z poziomych profili (zamknięte), między słupkami */
   (B.twin?[[-5.175,-4.275,-1],[-4.125,-0.17,0],[0.17,4.125,0],[4.275,5.175,1]]:[[gL+0.075,gB-0.075,0],[fs+0.075,gR-0.075,1]]).forEach(([a,b,f])=>{const x0=gx+a+0.03,x1=gx+b-0.03,xs=(x0+x1)/2,z0=-nS(x0),z1=-nS(x1),W=Math.hypot(x1-x0,z1-z0),g=new THREE.Group();
     /* brama 3A jest dwuskrzydłowa i otwiera się na zewnątrz */
     if(ids[0]==='3A'&&a<-1&&!f){const kr=Math.atan2(z1-z0,x1-x0),w=W/2-0.01,H=PROF.n*(PROF.h+PROF.s)-PROF.s,sk=[[x0,z0,1],[x1,z1,-1]].map(([x,z,q])=>{const o=new THREE.Group(),s=new THREE.Group();o.position.set(x,0.34,z);o.rotation.y=-kr;o.add(s);
        for(let i=0;i<PROF.n;i++){const t=BX(w,PROF.h,0.03,PROF.m);t.position.set(q*w/2,0.07+PROF.h/2+i*(PROF.h+PROF.s),0);s.add(t)}
        [0.035,w-0.035].forEach(k=>{const t=BX(0.07,H,0.05,PROF.m);t.position.set(q*k,0.07+H/2,0);s.add(t)});scene.add(o);return [s,q]});
       const {a:A,mx,mn}=ROAD,xs=(x0+x1)/2,n=-(z0+z1)/2,z=B.d/2+B.gp+0.4,zS=c[1]-nS(gx),of=(xs-mx)*Math.sin(A)-(n-mn)*Math.cos(A);
       wyjazdStart(0.15+(xs-mx)*Math.cos(A)+(n-mn)*Math.sin(A),of,of-(zS-Math.min(zS-2.6,z+2.6)),sk);return}
     /* domy 5 i 7: brama przesuwna, jedno skrzydło; jedzie tuż za słupkami ogrodzenia, po szynie dolnej */
     const prz=!B.twin&&!f;if(prz){const zp=1/W,kx1=(x1-x0)*zp,kz1=(z1-z0)*zp,bz=(z0+z1)/2-0.15,sz=BX(W+0.1,0.12,0.07,PROF.m);sz.position.y=0.05;g.add(sz);g.userData.przesuwna=[W,Math.hypot(x0-SWp[0],z0+SWp[1])];const przesun=k=>g.position.set(xs-kx1*(W-0.1)*k,0.34,bz-kz1*(W-0.1)*k);
       if(ids[0]==='Dom 7'){const {a:A,mx,mn}=ROAD,xa=gx+(lx-kx)*Math.cos(ang),n=nS(xa),z=B.d/2+B.gp+0.4,zS=c[1]-nS(gx),of=(xa-mx)*Math.sin(A)-(n-mn)*Math.cos(A);
         wyjazdStart7((xa-mx)*Math.cos(A)+(n-mn)*Math.sin(A),of,of-(zS-Math.min(zS-2.6,z+2.6)),przesun)}}
     g.position.set(xs,0.34,(z0+z1)/2-(prz?0.15:0));g.rotation.y=-Math.atan2(z1-z0,x1-x0);
     for(let i=0;i<PROF.n;i++){const t=BX(W,PROF.h,0.03,PROF.m);t.position.y=0.07+PROF.h/2+i*(PROF.h+PROF.s);g.add(t)}
     const H=PROF.n*(PROF.h+PROF.s)-PROF.s;(f||prz?[-1,1]:[-1,0,1]).forEach(k=>{const t=BX(0.07,H,0.05,PROF.m);t.position.set(k*(W/2-0.035),0.07+H/2,0);g.add(t)});
     if(f){const t=BX(0.04,0.22,0.05,MS(0xAEB2B3));t.position.set(-f*(W/2-0.07),0.95,0.03);g.add(t)}scene.add(g)});
   (B.twin?[[-1,ids[0]],[1,ids[1]]]:[[1,ids[0]]]).forEach(([sd,id])=>{const x=gx+(sd>0?gR+0.5:gL-0.5),pl=new THREE.Mesh(new THREE.PlaneGeometry(0.3,0.3),plateM(num(id)));pl.position.set(x,1.27,-nS(x)+0.34);scene.add(pl)});
   [[gx+gL-0.5,B.twin],[gx+gR+0.5,true]].forEach(([x,on])=>{if(!on)return;const mb=BX(0.42,0.5,0.26,osniez(MS(0x2A2C29),0.95));mb.position.set(x,1.25,-nS(x)+0.2);scene.add(mb)});
   (B.twin?[-1,1]:[1]).forEach(sd=>{const x=gx+(sd>0?gR+2.2:gL-2.2),bs=BX(2.2,1.25,0.95,MS(0x4E5053));bs.position.set(x,0.3+0.62,-nS(x)-0.75);scene.add(bs);
    const lid=BX(2.3,0.08,1.05,osniez(MS(0x3a3b3e),0.95));lid.position.set(x,0.3+1.29,-nS(x)-0.75);scene.add(lid)});
   const zF=B.d/2+B.gp+0.4,zS=c[1]-nS(gx);
   {/* kostka tej samej szerokości przed ogrodzeniem i za nim; w domach 5 i 7 od lewego słupka bramy do prawego słupka furtki */
    const a=B.twin?kL:kx+gL-0.075,b=B.twin?kR:kx+gR+0.075,W=b-a,za=B.zs+0.02,zb=zS+ROAD.ziel-0.06,L=zb-za,tx=KOSTKA.clone();tx.needsUpdate=true;tx.repeat.set(W/2.4,L/2.4);
    const k=BX(W,0.07,L,new THREE.MeshLambertMaterial({map:tx}),false);k.position.set((a+b)/2,0.035,(za+zb)/2);k.userData.deco=1;grp.add(k);
    const sr=gx+((a+b)/2-kx)*Math.cos(ang);PODJ.push([(sr-ROAD.mx)*Math.cos(ROAD.a)+(nS(sr)-ROAD.mn)*Math.sin(ROAD.a),W/2])}/* jedna równa płaszczyzna od garażu do drogi */
   /* zaparkowane auta na podjazdach (nie przy każdym domu) */
   (B.twin?[-1,1]:[0]).forEach((sd,j)=>{if((k+j)%3!==0||ids[0]==='Dom 7')return;const c=car(CARC[(k*2+j)%CARC.length]);c.rotation.y=Math.PI/2*(j?1:-1);
     c.position.set(lx+sd*(B.twin?1.55:0),0.07,Math.min(zS-2.6,zF+2.6));c.userData.deco=1;grp.add(c)});
   /* chodniki, wejścia */
   const lm=(w,h,d,col,x,y,z,cast=true)=>{const o=BX(w,h,d,MS(col),cast);o.position.set(x,y,z);grp.add(o);return o},zf=B.d/2;
   /* opaska z kostki wokół domu (zdjęcia z budowy): 0,6 m przy ścianach bocznych, 1,2 m przed ramą od wejścia, z ciemnym obrzeżem; kończy się przy tarasach i przy żwirze pod pompą.
      Tylko wierzch i bok od trawnika, w tej samej kostce i siatce co podjazd */
   OPASKI.push(()=>{const OP=0.6,PR=1.2,PL=planOf(ids[0]),sz=B.len/PL.D,zt=B.zn-B.tn,zf0=B.d/2+PR,zg=B.d/2+B.gp,u0=B.twin?kL:kx+gL-0.075,v0=zS+ROAD.ziel-0.06,kR2=B.twin?kR:kx+gR+0.075,
     K={p:[],u:[],i:[]},O={p:[],u:[],i:[]},cz=(D,q)=>{const n=D.p.length/3;q.forEach(([x,y,z])=>{D.p.push(x,y,z);D.u.push((x-u0)/2.4,(v0-z)/2.4)});D.i.push(n,n+1,n+2,n,n+2,n+3)},
     plac=(D,x0,x1,z0,z1,y)=>cz(D,[[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0]]),
     /* obrzeże 6 cm wzdłuż z (przy x) albo wzdłuż x (przy z); q = strona, po której jest trawa */
     obZ=(x,z0,z1,q)=>{plac(O,Math.min(x,x-q*0.06),Math.max(x,x-q*0.06),z0,z1,0.075);cz(O,q>0?[[x,0,z1],[x,0,z0],[x,0.075,z0],[x,0.075,z1]]:[[x,0,z0],[x,0,z1],[x,0.075,z1],[x,0.075,z0]])},
     obX=(z,x0,x1)=>{plac(O,x0,x1,z-0.06,z,0.075);cz(O,[[x0,0,z],[x1,0,z],[x1,0.075,z],[x0,0.075,z]])},
     bok=(q,z0,z1,dziury)=>{let a=z0;[...dziury,[z1,z1]].forEach(([d0,d1])=>{if(d0-a>0.05){const x=q*(B.w/2+OP);plac(K,Math.min(q*B.w/2,x),Math.max(q*B.w/2,x),a,d0,0.07);obZ(x,a,d0,q)}a=Math.max(a,d1)})},
     zp=B.twin?(B.zn+B.por[1]*sz+B.zs)/2:B.pompa,tar=[B.zn+B.ts[0]*sz,B.zn+B.ts[1]*sz],pom=[zp-0.94,zp+0.94],wej=q=>{const a=q*kR2,b=q*(B.w/2+OP);plac(K,Math.min(a,b),Math.max(a,b),B.zs+0.02,zf0,0.07);obX(zf0,Math.min(a,b),Math.max(a,b));obZ(b,B.d/2,zf0,q)};
    if(B.twin)[-1,1].forEach(q=>{bok(q,zt,B.d/2,[tar,pom]);wej(q)});else{bok(-1,zt,zg+OP,[tar,pom]);/* wokół narożnika garażu do podjazdu */plac(K,-B.w/2,u0,zg-0.55,zg+OP,0.07);obX(zg+OP,-B.w/2-OP,u0);bok(1,zt,B.d/2,[]);wej(1)}
    [[K,new THREE.MeshLambertMaterial({map:KOSTKA})],[O,MS(0x45494D)]].forEach(([D,m],i)=>{const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(D.p,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(D.u,2));G.setIndex(D.i);G.computeVertexNormals();const o=mesh(G,m,false);o.userData.deco=1;if(!i)o.userData.opaska=ids[0];grp.add(o)})});
   /* krzewy: kępy wzdłuż tylnego ogrodzenia i w tylnych rogach, z dala od tarasów i od płotu między lokalami; miejsce liczone od granic działki */
   const SH=[0x9FB684,0xABC08E,0x92AA78,0xB6C69A],R4=q.map(k=>grp.worldToLocal(new THREE.Vector3(k[0],0.3,-k[1]))),[nw,sw,se,ne]=R4,
     tyl=x=>nw.z+(ne.z-nw.z)*(x-nw.x)/(ne.x-nw.x),W2=(ne.x-nw.x)/2,sr=(ne.x+nw.x)/2;
   /* [strona, odległość od osi działki jako część połowy szerokości, odległość od tylnego płotu] */
   [[-1,0.92,1.1],[-1,0.8,1.0],[-1,0.93,2.6],[-1,0.5,1.0],[-1,0.41,1.2],[-1,0.32,0.95],[-1,0.94,4.3],[1,0.92,1.1],[1,0.81,1.0],[1,0.93,2.7],[1,0.52,1.0],[1,0.43,1.2],[1,0.34,0.95],[1,0.94,4.4]].forEach(([st,u,t],i)=>{
     const r=0.45+rnd()*0.5,x=sr+st*u*W2+(rnd()-0.5)*0.4,z=tyl(x)+t+(rnd()-0.5)*0.2;if(i>8){rnd();rnd()}const v=grp.localToWorld(new THREE.Vector3(x,r*0.7,z));krzew(v.x,v.y,v.z,r,SH[i%4])});
   /* tarasy: meble + ludzie */
   const put2=(o,x,z,ry=0)=>{o.position.set(x,o.position.y+0.16,z);o.rotation.y=ry;o.userData.deco=1;MEBLE.push(...o.children.filter(m=>m.userData.lato||m.userData.zima));grp.add(o);return o};
   /* komplet odsunięty od ściany (0,3–0,6 m, zależnie od głębokości tarasu) */
   const loz=B.zn-Math.min(0.6,B.tn-1.485)-1.025;
   if(B.twin)[-1,1].forEach((sd,j)=>{const hw=B.w/2,tz=B.zn-1.2,din=(k+j)%2,fz=din?B.zn-B.tn/2:loz;
     put2(furniture(din?'bistro':'lounge'),sd*hw/2,fz,Math.PI);put2(furniture('planter'),sd*(hw-0.95),B.zn-0.55);
     put2(furniture('lounger'),sd*(B.w/2+1.25),-1.5+j*0.3,0);
     if((k+j)%3===0)put2(person(1.7,PEOPLE[(k*2+j)%6],true),sd*hw/2-(din?0.9:1.47),fz+(din?0:0.65),Math.PI);
     if((k+j)%3===1){put2(person(1.75,PEOPLE[(k+j+2)%6]),sd*(hw/2+2.4),tz-2.6);put2(person(1.15,PEOPLE[(k+4)%6]),sd*(hw/2+1.2),tz-5.5)}
     if((k+j)%4===2)put2(person(1.68,PEOPLE[(k+1)%6]),sd*(B.w/2+1.3),zf+1.7)});
   else{const tz=B.zn-1.25;put2(furniture('lounge'),-1.5,loz,Math.PI);put2(furniture('dining'),-B.w/2-1.6,-1.2,Math.PI/2);put2(furniture('planter'),B.w/2-1.05,B.zn-0.55);
     put2(person(1.72,PEOPLE[k%6],true),-2.97,loz+0.65,Math.PI);put2(person(1.66,PEOPLE[(k+3)%6]),3,tz-3)}
   const tw=(lxx,lz,s)=>{const v=grp.localToWorld(new THREE.Vector3(lxx,0,lz));tree(v.x,v.z,s)};
   if(B.twin){tw(-B.w/2-4,-B.d/2-5.5,0.62);tw(B.w/2+4,-B.d/2-5.5,0.7)}else{tw(B.w/2+4.5,-B.d/2-5,0.75);tw(-B.w/2-5,B.d/2-2,0.55)}});
 /* za Domem 7: kolejnych 7 działek o tych samych szerokościach, ogrodzone z tyłu i między sobą, bez frontu i bez domów */
 {const A=PLOTS[0].q,Z=PLOTS[PLOTS.length-1].q,F=[Z[2][0]-A[1][0],Z[2][1]-A[1][1]],lf=Math.hypot(...F),u=[Z[3][0]-A[0][0],Z[3][1]-A[0][1]],lb=Math.hypot(...u);
  let f=Z[2],t=Z[3];PLOTS.forEach(({q})=>{const df=Math.hypot(q[2][0]-q[1][0],q[2][1]-q[1][1])/lf,dt=Math.hypot(q[3][0]-q[0][0],q[3][1]-q[0][1])/lb,f2=[f[0]+F[0]*df,f[1]+F[1]*df],t2=[t[0]+u[0]*dt,t[1]+u[1]*dt];
   seg(t,t2,null,0);seg(f2,t2,null,0);f=f2;t=t2});}
 {const{h,pod,p:PW}=OGR,cv=document.createElement('canvas');cv.width=128;cv.height=512;const g=cv.getContext('2d');/* 0,25 m × wysokość siatki: druty pionowe co 5 cm, poziome co 20 cm, podwójne na przegięciach */
  g.fillStyle='#2b3036';for(let i=0;i<5;i++)g.fillRect(i*25.6+11,0,4,512);const R=(h-pod)/512;for(let y=0;y<=h-pod;y+=0.2)g.fillRect(0,Math.min(507,y/R),128,4);[0.12,0.7,1.3].forEach(y=>g.fillRect(0,y/R,128,5));
  const tx=new THREE.CanvasTexture(cv);tx.wrapS=THREE.RepeatWrapping;tx.anisotropy=8;
  const pos=[],uv=[],nor=[],idx=[],SL=[],PD=[];
  FL.forEach(([a,b,Y])=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),k=pos.length/3,nx=-(b[1]-a[1])/L,nz=(b[0]-a[0])/L;
    pos.push(a[0],Y+pod,a[1],b[0],Y+pod,b[1],b[0],Y+h,b[1],a[0],Y+h,a[1]);uv.push(0,0,L/0.25,0,L/0.25,1,0,1);for(let i=0;i<4;i++)nor.push(nx,0,nz);idx.push(k,k+1,k+2,k,k+2,k+3);
    const n=Math.max(1,Math.round(L/PW));for(let i=0;i<=n;i++)SL.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,Y]);PD.push([a,b,L,Y])});
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));G.setIndex(idx);
  scene.add(new THREE.Mesh(G,new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,side:THREE.DoubleSide})));
  const mx=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);
  const sm=new THREE.InstancedMesh(new THREE.BoxGeometry(0.06,h+0.04,0.06),MS(0x2B3036),SL.length);SL.forEach(([x,z,Y],i)=>{mx.makeTranslation(x,Y+(h+0.04)/2,z);sm.setMatrixAt(i,mx)});sm.castShadow=true;scene.add(sm);
  const pm=new THREE.InstancedMesh(new THREE.BoxGeometry(1,pod,0.06),MS(0xB4B4AE),PD.length);PD.forEach(([a,b,L,Y],i)=>{q.setFromAxisAngle(up,-Math.atan2(b[1]-a[1],b[0]-a[0]));mx.compose(new THREE.Vector3((a[0]+b[0])/2,Y+pod/2,(a[1]+b[1])/2),q,new THREE.Vector3(L,1,1));pm.setMatrixAt(i,mx)});pm.receiveShadow=true;scene.add(pm)}
 for(let i=0;i<26;i++)tree(-150+rnd()*330,-62-rnd()*40,0.9+rnd()*0.8);
 for(let i=0;i<10;i++)tree(-150+rnd()*35,-30+rnd()*70,0.8+rnd()*0.7>1.4?1.4:0.8+rnd()*0.5);
 for(let i=0;i<12;i++)tree(-160+rnd()*340,70+rnd()*40,0.8+rnd()*0.6);
 /* sąsiad po lewej od 1A: gęsty pas sosen i świerków tuż za płotem (zdjęcie z budowy); przy stacji i drodze pusto */
 {const g=PLOTS[0].grp,xL=-W0(PLOTS[0]);let q=41;const R=()=>(q=q*16807%2147483647)/2147483647,M=[];
  for(let n=0;n<900&&M.length<34;n++){const rz=M.length<15?0:1,x=xL-(rz?5.2+R()*7.5:1.7+R()*2.2),z=-21+R()*(rz?33:31),od=rz?2.7:1.9;if(M.some(([a,b])=>Math.hypot(a-x,b-z)<od))continue;
   const v=g.localToWorld(new THREE.Vector3(x,0,z));if(DRZEWA.some(d=>Math.hypot(d[0]-v.x,d[1]-v.z)<2.6))continue;M.push([x,z]);IGLASTE.push([v.x,v.z,0.82+R()*0.42,R()<0.6?0:1])}}
 /* cała działka po lewej jest zarośnięta (inwestor, zdjęcie lotnicze): przy 1A krzaki i drzewa, dalej gęstsze zarośla, od 200 m las aż do obwodnicy */
 {let q=977;const R=()=>(q=q*16807%2147483647)/2147483647,ZK=[0x8FA673,0x9DB37F,0x86A06C,0xA3B488],lo=x=>x>-300?-13.5+(x+104)*-0.012:-21,hi=x=>x>-300?27-(x+104)*0.03:39,
   siej=(xa,xb,od,f)=>{for(let x=xa;x>xb;x-=od)for(let z=lo(x);z<hi(x);z+=od){const a=x+(R()-0.5)*od*0.9,b=z+(R()-0.5)*od*0.9;if(R()<0.9)f(a,b)}},
   wolne=(x,z,d)=>!IGLASTE.some(t=>Math.hypot(t[0]-x,t[1]-z)<d)&&!DRZEWA.some(t=>Math.hypot(t[0]-x,t[1]-z)<d);
  siej(-108,-138,9.5,(x,z)=>{if(x<-106&&wolne(x,z,3.6)){const s=0.85+R()*0.6;DRZEWA.push([x,z,s])}});
  siej(-107,-138,5.4,(x,z)=>{if(x<-105&&wolne(x,z,1.7)){const s=0.7+R()*0.9;KRZEWY.push([x,s*0.6,z,s,ZK[Math.floor(R()*4)]])}});
  siej(-141,-300,10.5,(x,z)=>DALEKIE.push([x,z,1+R()*0.7,Math.floor(R()*3)]));siej(-140,-300,8.6,(x,z)=>DALEKIEK.push([x,z,1.1+R()*1.2,ZK[Math.floor(R()*4)]]));
  siej(-304,-418,9.2,(x,z)=>{if(x>-426+(z+7)*0.48)DALEKIE.push([x,z,1.8+R()*0.7,Math.floor(R()*2.3)])});
  /* zielone podłoże pod zaroślami, przez które widać zdjęcie lotnicze */
  const sh=new THREE.Shape([[-104.2,15],[-300,11],[-302,22],[-428,20],[-404,-40],[-300,-33],[-103,-28]].map(([x,y])=>new THREE.Vector2(x,y))),po=PODSZYT=new THREE.Mesh(new THREE.ShapeGeometry(sh),osniez(new THREE.MeshLambertMaterial({color:0x8FA470,transparent:true,opacity:0.5,depthWrite:false}),0.85));po.rotation.x=-Math.PI/2;po.position.y=POZ.pole+0.03;po.receiveShadow=true;scene.add(po)}
 posadz();}

/* ---------- PORY ROKU: tylko wygląd (liście, trawa, wrzosy); godziny słońca liczone są jak dotąd ----------
   [dzień roku, ile liści, jesień 0–1, świeża zieleń 0–1, zima 0–1, kwitnienie wrzosów, śnieg 0–1]; między wierszami przejście jest płynne, lato = dotychczasowy wygląd */
const ROK=[[-10,0,1,0,1,-1,1],[45,0,0,0,1,-1,1],[60,0.05,0,1,0.9,-0.9,0],[70,0.2,0,1,0.7,-0.8,0],[80,0.33,0,1,0.6,-0.65,0],[98,0.6,0,1,0.15,-0.5,0],[118,1,0,0.9,0,-0.4,0],[172,1,0,0,0,0,0],[225,1,0,0,0,0.6,0],[250,1,0.45,0,0,1,0],[264,0.85,1,0,0,1,0],[295,0.75,1,0,0.15,0.5,0],[318,0.25,1,0,0.6,-0.4,0],[333,0,1,0,1,-1,0],[345,0,1,0,1,-1,1],[366,0,1,0,1,-1,1]],
  JESIEN=[0xE0AE3E,0xCF7A32,0xB4502F,0xD9BE4E,0xD68F35,0xC2612F].map(x=>new THREE.Color(x)),
  KOL=(...a)=>a.map(x=>new THREE.Color(x)),TR=KOL(0xB9C99C,0xB4D08C,0xB9C493,0xC2C7A6),PB=KOL(0xA9B98C,0xA6C27E,0xAAB483,0xB1B696),PO=KOL(0xffffff,0xF2FBE2,0xFBF5E4,0xF6F2E8),PS=KOL(0x8FA470,0x9CB872,0xB09A5C,0x9A917C),
  SWIEZY=new THREE.Color(0xB9D67C),GALAZ=new THREE.Color(0xB3A798),WRZK=new THREE.Color(0xA552B4),WRZZ=new THREE.Color(0x8A8068),PORA={trawnik:TR[0].clone(),pole:PO[0].clone(),pas:PB[0].clone(),dno:PS[0].clone(),dzien:0,k:1/* przyciemnienie trawy przy wysokim słońcu */};
/* gołe drzewa: konary i gałęzie w miejsce korony; powstają dopiero, gdy ktoś wybierze wiosnę, późną jesień lub zimę, więc nie spowalniają startu */
let KONARY=null,OPAD=null;
function konary(){const los=q=>()=>(q=q*16807%2147483647)/2147483647,O=new THREE.Vector3(),
  drzewo=(ile,dl,kat,start,kol,ziarno,krzak)=>{const R=los(ziarno),P=[],N=[],K=[],I=[],
    galaz=(p,d,l,r,poz)=>{const e1=new THREE.Vector3(d.y,-d.x,0.31).cross(d).normalize(),e2=new THREE.Vector3().crossVectors(d,e1),q=p.clone().addScaledVector(d,l),k=P.length/3,S=3,r1=r*0.55;
      if(!poz){/* najcieńsza gałązka: jeden wąski trójkąt */const j=0.85+0.25*R();[[p,1],[p,-1],[q,0]].forEach(([b,w])=>{P.push(b.x+e1.x*w*r*1.3,b.y+e1.y*w*r*1.3,b.z+e1.z*w*r*1.3);N.push(e2.x,Math.abs(e2.y)+0.4,e2.z);K.push(kol[0]*j,kol[1]*j,kol[2]*j)});I.push(k,k+1,k+2);return}
      for(let h=0;h<2;h++)for(let i=0;i<S;i++){const a=i/S*6.283,x=O.set(0,0,0).addScaledVector(e1,Math.cos(a)).addScaledVector(e2,Math.sin(a)),b=h?q:p,w=h?r1:r,j=0.85+0.25*R();P.push(b.x+x.x*w,b.y+x.y*w,b.z+x.z*w);N.push(x.x,x.y,x.z);K.push(kol[0]*j,kol[1]*j,kol[2]*j)}
      for(let i=0;i<S;i++){const n=(i+1)%S;I.push(k+i,k+n,k+S+i,k+n,k+S+n,k+S+i)}
      const m=poz===1?4:3,f0=R()*6.283;for(let i=0;i<m;i++){const f=f0+i*6.283/m+R()*0.6,t=i===0?1:0.45+0.5*R(),n=e1.clone().multiplyScalar(Math.cos(f)).addScaledVector(e2,Math.sin(f)),kr=i===0?0.18:0.55+0.3*R();
        n.multiplyScalar(Math.sin(kr)).addScaledVector(d,Math.cos(kr));n.y+=0.12;galaz(p.clone().addScaledVector(d,l*t),n.normalize(),l*(0.56+0.14*R()),r*(poz===1?0.32:0.5),poz-1)}};
    for(let i=0;i<ile;i++){const f=i*2.39996+R()*0.5,k=i===0&&!krzak?0.06:kat*(0.7+0.5*R());galaz(new THREE.Vector3(krzak?Math.cos(f)*0.12:0,start+(krzak?0:i*0.16),krzak?Math.sin(f)*0.12:0),new THREE.Vector3(Math.cos(f)*Math.sin(k),Math.cos(k),Math.sin(f)*Math.sin(k)),dl*(i===0?1.12:0.85+0.2*R()),krzak?0.03:0.085,krzak?1:2)}
    return bufor(P,N,K,I)},
  G=[drzewo(6,1.75,0.8,2.1,[0.42,0.35,0.29],11),drzewo(6,1.7,1.0,1.7,[0.42,0.35,0.29],23),drzewo(6,1.6,0.5,2.3,[0.55,0.47,0.42],37)],K=drzewo(6,0.62,0.75,-0.45,[0.5,0.33,0.27],51,1);
  const mt=osniez(PIENM.clone(),0.6);mt.side=THREE.DoubleSide;KONARY=SEZ.filter(q=>q.blisko).map(({o,krzak,gat})=>{const m=new THREE.InstancedMesh(krzak?K:G[gat],mt,o.count);m.instanceMatrix=o.instanceMatrix;m.castShadow=true;m.frustumCulled=false;scene.add(m);return m})}
/* opadłe liście pod drzewami w ogrodach i tuż za płotem */
function opad(){const T=DRZEWA.filter(d=>Math.abs(d[1])<34&&d[0]>-108&&d[0]<118),na=34,m=new THREE.InstancedMesh(new THREE.CircleGeometry(0.11,5).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial(),T.length*na),M=new THREE.Matrix4();let q=77,n=0;const R=()=>(q=q*16807%2147483647)/2147483647;
  T.forEach(([x,z,s],i)=>{for(let k=0;k<na;k++){const f=R()*6.283,d=(0.3+2.6*Math.sqrt(R()))*s,a=x+Math.cos(f)*d,b=z+Math.sin(f)*d,w=0.7+0.8*R(),dz=Object.values(units).some(u=>pip([a,-b],u.poly));
    M.makeRotationY(R()*6.283).scale(new THREE.Vector3(w,1,w*0.75)).setPosition(a,(dz?POZ.dzialka:POZ.pole)+0.012,b);m.setMatrixAt(n,M);m.setColorAt(n++,JESIEN[(i+(R()*2.4|0))%6])}});m.receiveShadow=true;m.frustumCulled=false;scene.add(m);OPAD=m}
/* zimowe ubrania: grubsze, ciemniejsze kurtki; w śniegu czapki i szaliki, a tarasy i ogrody pustoszeją */
const KURTKI=[0x2F3E55,0x7A3238,0x3F5244,0x54463B,0x5E4362,0x8A5E33],WELNA=[0xC8453B,0xE8E2D2,0x3E6E8C,0xD9A441,0x7B4B86,0x4F7F6A];let CZAPKI=null;
function ubierz(kurtka,mroz){if(mroz&&!CZAPKI){const cz=new THREE.SphereGeometry(0.128,12,5,0,6.2832,0,1.45),po=new THREE.SphereGeometry(0.04,6,5),sz=new THREE.TorusGeometry(0.105,0.04,5,12).rotateX(Math.PI/2);
    CZAPKI=[];LUDZIE.forEach(({g,head,sc},i)=>{const m=MS(WELNA[i%6]),a=[[cz,m,0.015],[po,MS(0xF1EDE2),0.155],[sz,MS(WELNA[(i*5+2)%6]),-0.125]].map(([q,t,dy])=>{const o=mesh(q,t);o.scale.setScalar(sc);o.position.copy(head.position);o.position.y+=dy*sc;g.add(o);return o});CZAPKI.push(...a)})}
  LUDZIE.forEach(({g,body,k},i)=>{body.material.color.setHex(kurtka?KURTKI[i%6]:k);body.scale.set(kurtka?1.15:1,1,kurtka?1.15:1);const jest=!(mroz&&g.userData.deco);g.children.forEach(o=>o.visible=jest)});
  if(CZAPKI&&!mroz)CZAPKI.forEach(o=>o.visible=false)}
/* grudniowe ozdoby: ciepłe lampki na krawędzi dachu od ulicy i jedna choinka w ogrodzie domu 5; powstają przy pierwszym wybraniu grudnia */
let OZDOBY=false,CHOINKA=null;
function lampki(){const K=new THREE.OctahedronGeometry(0.055,0),m=new THREE.MeshBasicMaterial({color:0xFFCF70}),M=new THREE.Matrix4();
  /* lampka wewnątrz sąsiedniej bryły (garaż przed domem) odpada */
  const wBryle=(L,x,y)=>LAMPKI.some(Q=>{if(Q===L||Q.g.parent!==L.g.parent)return false;const X=Math.abs(x+L.g.position.x-Q.g.position.x),z=L.z+L.g.position.z-Q.g.position.z,ax=Q.pts[2][0],t=Q.pts[1][1];return X<ax+0.12&&Math.abs(z)<Q.z&&y<t-(t-Q.pts[2][1])*X/ax+0.2});
  LAMPKI.forEach(L=>{let T=[];for(let q=0;q<2;q++){const[a,b]=[L.pts[q],L.pts[q+1]],n=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/0.36);for(let i=q;i<=n;i++)T.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n-0.05*(i%2)])}
    T=T.filter(([x,y])=>!wBryle(L,x,y));const o=L.o=new THREE.InstancedMesh(K,m,L.n=T.length);T.forEach(([x,y],i)=>o.setMatrixAt(i,M.makeTranslation(x,y,L.z)));o.frustumCulled=false;L.g.add(o);const w=L.g.children.find(c=>c.userData.ids);L.ids=w?w.userData.ids:[]});
  const P=PLOTS.find(p=>p.ids[0]==='Dom 5'),H=0.36,G=IGL[IGL.length-1],g=CHOINKA=new THREE.Group(),c=new THREE.Color(),zS=P.c[1]-(P.q[1][1]+P.q[2][1])/2;g.position.set(-8.6,0,zS-3.6);g.userData.deco=1;
  [[G.l,IGLM,IGLD],[G.p,PIENM]].forEach(([q,t,dep])=>{const o=new THREE.InstancedMesh(q,t,1);o.setMatrixAt(0,M.makeScale(H,H,H));if(dep){o.setColorAt(0,c.setHex(G.k[0]));o.customDepthMaterial=dep}o.castShadow=true;g.add(o)});
  const n=64,b=new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.05,0),m,n);for(let i=0;i<n;i++){const t=(i+0.5)/n,y=(0.9+9.3*t)*H,q=(1.95*(1-t)+0.2)*H,f=i*1.13;b.setMatrixAt(i,M.makeTranslation(Math.cos(f)*q,y,Math.sin(f)*q))}
  const gw=new THREE.Mesh(new THREE.OctahedronGeometry(0.16,0),m);gw.position.y=11.3*H;gw.scale.set(1,1.3,1);g.add(b,gw);P.grp.add(g)}
function ozdoby(){if(OZDOBY&&!CHOINKA)lampki();if(!CHOINKA)return;/* ukrywane liczbą lampek i dziećmi grupy, bo widocznością rządzą też tryb budowy i wnętrza */
  LAMPKI.forEach(L=>L.o.count=OZDOBY&&(!L.ids.length||L.ids.some(vis))?L.n:0);CHOINKA.children.forEach(o=>o.visible=OZDOBY)}
function pora(D){if(D===PORA.dzien)return;PORA.dzien=D;let i=0;while(ROK[i+1][0]<D)i++;const A=ROK[i],B=ROK[i+1],f=(D-A[0])/(B[0]-A[0]),[,lis,jes,swi,zim,wrz,snieg]=A.map((a,k)=>a+(B[k]-a)*f),gole=lis<0.18,c=new THREE.Color(),
   mix=(o,t)=>o.copy(t[0]).lerp(t[1],swi).lerp(t[2],jes*(1-zim)).lerp(t[3],zim);
  SNIEG.value=snieg;mix(PORA.trawnik,TR);mix(PORA.pas,PB);mix(PORA.pole,PO);mix(PORA.dno,PS);
  /* krzewy w donicach na tarasach są zimozielone (LISP); na zimę donice znikają */
  [LISM,LISD].forEach(m=>m.map=gole?GALAZKI:swi>0.5&&lis<0.7?PAKI:LISCIE);
  const rzadko=lis<0.7;if(rzadko&&!KONARY)konary();if(KONARY)KONARY.forEach(m=>m.visible=rzadko);
  const lisc=jes>0.7&&zim<0.8;if(lisc&&!OPAD)opad();if(OPAD)OPAD.visible=lisc;
  const ile=g=>{const n=g.index.count/6;g.setDrawRange(0,lis>=1?Infinity:Math.round(n*(gole?0.6:Math.max(0.25,lis)))*6)};ile(KRZAK);
  LISP.color.setHex(0x92AA78).lerp(SWIEZY,swi*0.6);
  SEZ.forEach(({o,b,krzak,wrzos,blisko},n)=>{const a=o.instanceColor.array;if(blisko)o.visible=!gole;if(!wrzos)ile(o.geometry);
    for(let k=0;k<o.count;k++){c.fromArray(b,k*3);
      if(wrzos)c.lerp(wrz>0?WRZK:WRZZ,Math.abs(wrz)*(wrz>0?0.5:0.75));
      else if(gole)c.lerp(GALAZ,0.92);
      else{const j=JESIEN[(k*7+n*5)%6];if(swi)c.lerp(SWIEZY,swi*0.7);if(jes)c.lerp(j,jes*(krzak?0.75:0.96))}
      c.toArray(a,k*3)}o.instanceColor.needsUpdate=true});
  {const z=zim>0.65;/* od połowy listopada do połowy marca */MEBLE.forEach(m=>m.visible=m.userData.zima?z:!z)}
  ubierz(zim>0.25,snieg>0.3);OZDOBY=D>=340||D<=6;trawniki()}
const trawniki=()=>{ozdoby();const k=PORA.k,F=(m,c)=>m.color.copy(c).multiplyScalar(k);F(TRAWA,PORA.pas);if(groundM.map)F(groundM,PORA.pole);if(PODSZYT)F(PODSZYT.material,PORA.dno);
  for(const id in units)F(units[id].pm,vis(id)?MODES[cmode].col(U[id]):new THREE.Color('#E9EAE5'));ramka();if(RAMKA)F(RAMKA.material,WRZOS)};
/* wybrana działka: trawa jak wszędzie, a wokół wrzosowa ramka tuż przy granicy */
let RAMKA=null;const WRZOS=new THREE.Color(0x7D5578);
function ramka(){if(RAMKA&&RAMKA.userData.id===sel)return;const u=units[sel];if(!u||!u.poly)return;
  if(!RAMKA){RAMKA=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshLambertMaterial({color:0x7D5578}));RAMKA.position.y=POZ.dzialka+0.04;/* pod kostką podjazdu */RAMKA.receiveShadow=true;scene.add(RAMKA)}
  const q=u.poly,n=q.length,pole=q.reduce((s,a,i)=>{const b=q[(i+1)%n];return s+a[0]*b[1]-b[0]*a[1]},0),zn=Math.sign(pole),
    /* wielokąt odsunięty do środka o d metrów */
    wsrod=d=>{const L=q.map((a,i)=>{const b=q[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(b[0]-a[0])/l,y=(b[1]-a[1])/l;return[a[0]-zn*y*d,a[1]+zn*x*d,x,y]});
      return L.map((b,i)=>{const a=L[(i+n-1)%n],m=a[2]*b[3]-a[3]*b[2];if(Math.abs(m)<1e-3)return[b[0],b[1]];const t=((b[0]-a[0])*b[3]-(b[1]-a[1])*b[2])/m;return[a[0]+a[2]*t,a[1]+a[3]*t]})},
    A=wsrod(0.22),B=wsrod(0.52),P=[];
  A.forEach((a,i)=>{const j=(i+1)%n,t=[a,A[j],B[j],a,B[j],B[i]];(zn>0?t:t.reverse()).forEach(v=>P.push(v[0],0,-v[1]))});
  RAMKA.geometry.dispose();const G=RAMKA.geometry=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.computeVertexNormals();RAMKA.userData.id=sel}

/* ---------- KOLOROWANIE, FILTRY, INFO ---------- */
const vis=id=>{const u=U[id];return(fs==='all'||u.s==='d')&&(ft==='all'||u.t===ft)};
const lerp=(a,b,t)=>new THREE.Color(a).lerp(new THREE.Color(b),Math.max(0,Math.min(1,t)));
const MODES={
  trawnik:{col:()=>PORA.trawnik,leg:()=>[['#2E6B4E','dostępny'],['#8F5310','rezerwacja'],['#5A5D57','sprzedany']]},
  status:{col:u=>new THREE.Color(STATUS[u.s][1]),leg:()=>Object.values(STATUS).map(s=>[s[1],s[0]])}};
const fade=(m,on)=>Object.values(m).forEach(x=>{x.opacity=on?1:0.16;x.depthWrite=on});
let tagOpen=false;
function paint(){trawniki();
  for(const id in units){const o=units[id],on=vis(id);
    fade(o.m,on);o.el.className='lbl lbl--'+U[id].s+(id===sel?' sel':'')+(o.zB&&o.zB===sel?' sel-m':'')+(o.zA?' lbl--para':'')+(on?'':' off');o.lw=0}
  shared.forEach(([ids,m])=>fade(m,ids.some(vis)));
  renderRank();if(typeof renderCmp==="function")document.querySelectorAll("[data-yr]").forEach(r=>r.classList.toggle("sel",r.dataset.yr===sel));
  document.getElementById('legend').innerHTML=heatOn?heatLegend():MODES[cmode].leg().map(([c,t])=>`<span><i style="background:${c}"></i>${t}</span>`).join('');
  const u=U[sel],st=STATUS[u.s];
  if(intOn&&(!INT||INT.id!==sel))buildInterior(sel);
  const bs=buildOn?stageOf(units[sel].b,buildM):null,wsr=intOn&&WS?Object.entries(WS.res):[];
  document.getElementById('info').innerHTML=`<div class="tag__head"><button class="tag__row tag__toggle" aria-expanded="${tagOpen}"><span class="tag__code">${krotko(sel)}</span><span class="status status--${u.s}">${st[0]}</span><span class="tag__chev">${tagOpen?'−':'+'}</span></button><button class="btn-in${intOn?' on':''}" id="tIn2">${intOn?'Wyjdź z domu':'Zajrzyj do środka →'}</button></div><div class="tag__body"${tagOpen?'':' hidden'}>${sunCard()}
    ${bs?`<div class="tag__sun"><div class="k">Budowa · ${mLabel(buildM)}</div><div class="tag__grid"><span>${bs[1]}</span><b>${bs[2]}</b></div></div>`:''}
    ${wsr.length?`<div class="tag__sun"><div class="k">Słońce przez okna · ${WS.day}</div><div class="tag__grid">${wsr.map(([k,r])=>`<span>${k}</span><b>${f1(r.hrs)} h</b>`).join('')}</div></div>`:''}
    ${intOn&&planOf(sel).attic?`<div class="tag__acts"><button class="chip chip--sm${INT&&INT.level===0?' on':''}" data-lvl="0">parter</button><button class="chip chip--sm${INT&&INT.level===1?' on':''}" data-lvl="1">poddasze</button></div>`:''}
    <div class="tag__acts"><button class="chip chip--sm${walking?' on':''}" id="tWalk">spacer</button></div>
    ${intOn?`<a class="tag__link" href="${SITE}#standard" target="_blank" rel="noopener">Standard wykończenia →</a>`:''}</div>
    <div class="tag__go">${u.s==='d'&&u.c?`<span class="tag__price">${fmtPLN(u.c)}</span>`:''}<a class="tag__link" href="${SITE}?dom=${slug(sel)}#domy" target="_blank" rel="noopener">${u.s==='d'?'Zapytaj o ten dom →':'Pełna karta domu →'}</a>${u.s!=='d'?`<a class="tag__link tag__link--alt" href="${SITE}#domy" target="_blank" rel="noopener">Wolne domy →</a>`:''}</div>`;
  document.getElementById('info').classList.toggle('tag--closed',!tagOpen);document.querySelector('.tag__toggle').onclick=()=>{tagOpen=!tagOpen;paint()};document.getElementById('tIn2').onclick=()=>setInterior(!intOn);
  document.querySelectorAll('[data-lvl]').forEach(b=>b.onclick=()=>setLevel(+b.dataset.lvl));document.getElementById('tWalk').onclick=()=>walk(!walking)}
document.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{const f=b.dataset.f;document.querySelectorAll(`[data-f="${f}"]`).forEach(c=>c.classList.toggle('on',c===b));if(f==='s')fs=b.dataset.v;else ft=b.dataset.v;paint()});
document.querySelector('[data-c=status]').onclick=function(){cmode=cmode==='status'?'trawnik':'status';this.classList.toggle('on',cmode==='status');paint()};

/* ---------- KAMERA ---------- */
const CAMS={ptak:[[70,48,118],[6,2,0]],gora:[[0,230,3],[0,0,2]],ulica:[[-50,1.7,62],[-40,3.6,0]],ogrod:[[25,14,-70],[10,2,0]]};
let camAnim=null;
function goCam(k){const[p,t]=CAMS[k],p0=cam.position.clone(),t0=ctl.target.clone(),P1=new THREE.Vector3(...p),T1v=new THREE.Vector3(...t);let s=0;
  cancelAnimationFrame(camAnim);(function step(){s=Math.min(1,s+0.04);const e=s<.5?2*s*s:1-Math.pow(-2*s+2,2)/2;cam.position.lerpVectors(p0,P1,e);ctl.target.lerpVectors(t0,T1v,e);if(s<1)camAnim=requestAnimationFrame(step)})()}
document.querySelectorAll('[data-cam]').forEach(b=>b.onclick=()=>goCam(b.dataset.cam));
cam.position.set(...CAMS.ptak[0]);ctl.target.set(...CAMS.ptak[1]);ctl.update();

/* ---------- SŁOŃCE (SunCalc, czas Europe/Warsaw) ---------- */
const doy=document.getElementById('doy'),hour=document.getElementById('hour'),MON=['sty','lut','mar','kwi','maj','cze','lip','sie','wrz','paź','lis','gru'];
const fmt=d=>d&&!isNaN(d)?d.toLocaleTimeString('pl-PL',{timeZone:'Europe/Warsaw',hour:'2-digit',minute:'2-digit'}):'—';
/* cienie liczone są dla całego osiedla; we wnętrzu (z bliska) tylko dla 90 m wokół oglądanego domu, inaczej światło przeciekało ok. 30 cm za cienkie ściany */
const CIEN={klucz:'',m:new THREE.Matrix4(),x:new THREE.Vector3(),y:new THREE.Vector3(),z:new THREE.Vector3(),c:new THREE.Vector3()};
function zasiegCieni(){const sc=sun.shadow.camera,p=sun.position,bl=INT&&(walking||cam.position.distanceTo(ctl.target)<(CIEN.klucz[0]==='b'?75:65)),k=bl?'b'+INT.id+p.x.toFixed(1)+p.y.toFixed(1)+p.z.toFixed(1):'o';if(k===CIEN.klucz)return;CIEN.klucz=k;
  if(bl){CIEN.m.lookAt(p,sun.target.position,sc.up).extractBasis(CIEN.x,CIEN.y,CIEN.z);INT.g.getWorldPosition(CIEN.c).sub(sun.target.position);const x=CIEN.c.dot(CIEN.x),y=CIEN.c.dot(CIEN.y),d=340-CIEN.c.dot(CIEN.z);
    Object.assign(sc,{left:x-45,right:x+45,top:y+45,bottom:y-45,near:d-100,far:d+100});sun.shadow.bias=-0.0002}
  else{Object.assign(sc,{left:-130,right:130,top:70,bottom:-70,near:140,far:540});sun.shadow.bias=-CIEN_OD}
  sc.updateProjectionMatrix();ren.shadowMap.needsUpdate=true}
function setSun(){pora(+doy.value);const D=+doy.value,h=+hour.value,off=(D>=87&&D<=303)?2:1,base=Date.UTC(2027,0,1)+(D-1)*864e5,dt=new Date(base+(h-off)*36e5),day=new Date(base);
  document.getElementById('dOut').textContent=day.getUTCDate()+' '+MON[day.getUTCMonth()];
  document.getElementById('hOut').textContent=Math.floor(h)+':'+String(Math.round((h%1)*60)).padStart(2,'0');
  document.querySelectorAll('[data-d]').forEach(c=>c.classList.toggle('on',+c.dataset.d===D));
  if(!window.SunCalc)return;
  const p=SunCalc.getPosition(dt,LAT,LON),tm=SunCalc.getTimes(new Date(base+10*36e5),LAT,LON),alt=p.altitude,az=p.azimuth,ea=Math.max(alt,0.03),R=340;
  sun.position.set(-Math.sin(az)*Math.cos(ea)*R,Math.sin(ea)*R,Math.cos(az)*Math.cos(ea)*R+2);
  LEDS.forEach(m=>m.visible=alt<0.16);OKNA.mat.forEach(m=>m.reflectivity=0.05+0.45*Math.min(1,Math.max(0,(alt+0.08)/0.3)));/* wieczorem szyby gasną razem z niebem */const f=Math.max(0,Math.sin(alt));sun.intensity=alt>0?0.28+0.42*Math.min(1,f*1.6):0;hemi.intensity=alt>0?0.66:0.45;sun.color.set(alt<0.18?0xffcf9a:0xfff4e2);
  /* poziome powierzchnie dostają latem w południe najwięcej światła: trawa i pole ciemnieją o tyle, żeby wyglądały jak po południu */
  {const k=Math.min(1,1/(hemi.intensity+sun.intensity*f));if(Math.abs(k-PORA.k)>0.002){PORA.k=k;trawniki()}}
  const dir=['północy','północnym wschodzie','wschodzie','południowym wschodzie','południu','południowym zachodzie','zachodzie','północnym zachodzie'][Math.round(((az*180/Math.PI+180)%360)/45)%8];
  document.getElementById('sunInfo').textContent=`Wschód ${fmt(tm.sunrise)} · zachód ${fmt(tm.sunset)} · `+(alt>0?`słońce na ${dir}, ${Math.round(alt*180/Math.PI)}° nad horyzontem`:'słońce pod horyzontem')}
doy.oninput=setSun;hour.oninput=setSun;
document.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{doy.value=b.dataset.d;setSun()});
const IC_PLAY='<svg class="ic" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5v9l7.5-4.5z" fill="currentColor"/></svg>',
  IC_PAUSE='<svg class="ic" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 1.5h2.5v9H2.5zM7 1.5h2.5v9H7z" fill="currentColor"/></svg>',
  IC_FULL='<svg class="ic" width="11" height="11" viewBox="0 0 12 12" aria-hidden="true"><path d="M1 4.5V1h3.5M11 4.5V1H7.5M1 7.5V11h3.5M11 7.5V11H7.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
  IC_CLOSE='<svg class="ic" width="11" height="11" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
let playing=null;const pb=document.getElementById('play');
const stop=()=>{clearInterval(playing);playing=null;pb.innerHTML=IC_PLAY};
pb.onclick=()=>{if(playing)return stop();pb.innerHTML=IC_PAUSE;if(+hour.value>=21.5)hour.value=4;
  playing=setInterval(()=>{hour.value=Math.min(22,+hour.value+0.125);setSun();if(+hour.value>=22)stop()},60)};

/* ---------- KLIK ---------- */
const ray=new THREE.Raycaster(),mv=new THREE.Vector2();let down=null;
ren.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
ren.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;
  const r=ren.domElement.getBoundingClientRect();mv.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mv,cam);
  const hit=ray.intersectObjects(picks).find(h=>h.object.material.opacity>0.5);if(!hit)return;const ids=hit.object.userData.ids,prev=sel;
  sel=ids.length===1?ids[0]:(hit.object.userData.grp.worldToLocal(hit.point.clone()).x<0?ids[0]:ids[1]);paint();
  /* telefon: drugie stuknięcie w wybrany dom otwiera wnętrze (zamiast przycisku) */
  if(MOB.matches&&!intOn&&!walking){if(prev===sel)setInterior(true);else mobTip('Stuknij jeszcze raz, aby zajrzeć do środka')}});
function mobTip(s){let t=document.querySelector('#wrap .tip');if(!t){t=document.createElement('div');t.className='tip';document.getElementById('wrap').appendChild(t)}t.textContent=s;t.classList.add('on');clearTimeout(mobTip.h);mobTip.h=setTimeout(()=>t.classList.remove('on'),2600)}
ren.domElement.addEventListener('dblclick',()=>{if(sel&&!walking)setInterior(true)});

{const fb=document.getElementById('fsBtn');fb.onclick=()=>{const on=document.body.classList.toggle('is-full');fb.innerHTML=on?IC_CLOSE+' Zamknij':IC_FULL+' Pełny ekran';
  if(on&&!window.wRamce/* widget: ekran powiększa widget/widget.js */&&document.documentElement.requestFullscreen&&matchMedia('(max-width:760px), (max-height:500px) and (max-width:1000px)').matches)document.documentElement.requestFullscreen().catch(()=>{});
  if(!on&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('is-full')&&!walking)fb.click()});
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&document.body.classList.contains('is-full'))fb.click()})}
/* telefon: poza pełnym ekranem makieta nie łapie przewijania (palec przewija stronę, stuknięcie wybiera dom); obracanie na pełnym ekranie */
const MOB=matchMedia('(max-width:760px), (max-height:500px) and (max-width:1000px)');
function syncTouch(){const lock=MOB.matches&&!document.body.classList.contains('is-full')&&!walking;ctl.enabled=!lock;ren.domElement.style.touchAction=lock?'pan-y':'none';wrap.classList.toggle('is-locked',lock);document.getElementById('obrot').classList.toggle('on',!MOB.matches&&!walking)}
/* sterowanie jak w mapach. Osiedle: jeden palec lub mysz przesuwa wzdłuż ulicy; dwa palce, prawy przycisk albo Shift obracają.
   We wnętrzu jeden palec lub mysz obraca. Poza pełnym ekranem na telefonie palec w pionie przewija stronę. */
const przesuwa=()=>!intOn&&!walking;
const XS=Object.values(units).map(o=>o.house.getWorldPosition(new THREE.Vector3()).x),XMIN=Math.min(...XS),XMAX=Math.max(...XS),osX=new THREE.Vector3();
function przesun(dx){cancelAnimationFrame(camAnim);osX.setFromMatrixColumn(cam.matrixWorld,0);
  const m=2*cam.position.distanceTo(ctl.target)*Math.tan(cam.fov*Math.PI/360)/H(),k=(osX.x<0?-1:1)/Math.max(0.5,Math.abs(osX.x)),x=ctl.target.x;
  const nx=Math.min(Math.max(XMAX,x),Math.max(Math.min(XMIN,x),x-dx*m*k));ctl.target.x=nx;cam.position.x+=nx-x}
{const el=ren.domElement,tp=new Map(),sph=new THREE.Spherical(),off=new THREE.Vector3();let mx=null,bylo=0;
 /* komputer: przy pierwszym przeciągnięciu podpowiedź, jak obracać */
 const podp=()=>{if(bylo||MOB.matches)return;bylo=1;mobTip('Obracanie: przyciski w lewym rogu lub dwa palce w bok na gładziku')};
 const obroc=(dTheta,scale=1,dPhi=0)=>{cancelAnimationFrame(camAnim);off.copy(cam.position).sub(ctl.target);sph.setFromVector3(off);sph.theta-=dTheta;sph.phi=Math.min(Math.max(ctl.maxPolarAngle,sph.phi),Math.max(0.02,sph.phi-dPhi));
   sph.radius=Math.min(ctl.maxDistance,Math.max(intOn?6:ctl.minDistance,sph.radius*scale));off.setFromSpherical(sph);cam.position.copy(ctl.target).add(off);cam.lookAt(ctl.target)};
 /* dotyk obsługujemy tutaj, mysz częściowo zostaje w OrbitControls */
 ctl.touches.ONE=ctl.touches.TWO=-1;
 wrap.addEventListener('pointerdown',e=>{const p=przesuwa();ctl.mouseButtons.LEFT=!p?THREE.MOUSE.ROTATE:e.shiftKey||e.ctrlKey||e.metaKey?THREE.MOUSE.PAN:-1;ctl.mouseButtons.RIGHT=p?THREE.MOUSE.ROTATE:THREE.MOUSE.PAN},true);
 el.addEventListener('pointerdown',e=>{if(walking)return;if(e.pointerType==='touch')tp.set(e.pointerId,[e.clientX,e.clientY]);
   else if(ctl.enabled&&!e.button&&ctl.mouseButtons.LEFT===-1){mx=e.clientX;el.setPointerCapture(e.pointerId)}});
 el.addEventListener('pointermove',e=>{if(walking)return;
   if(e.pointerType!=='touch'){if(mx!==null){const d=e.clientX-mx;mx=e.clientX;if(d&&przesuwa()){przesun(d);podp()}}return}
   if(!tp.has(e.pointerId))return;const p=tp.get(e.pointerId),q=[e.clientX,e.clientY],dx=q[0]-p[0],dy=q[1]-p[1];tp.set(e.pointerId,q);
   if(tp.size===1){if(przesuwa()){if(dx)przesun(dx)}else obroc(dx*0.009,1,ctl.enabled?dy*0.006:0)}
   else if(tp.size===2){down=null;const o=[...tp.entries()].find(([k])=>k!==e.pointerId)[1],a=[p[0]-o[0],p[1]-o[1]],b=[q[0]-o[0],q[1]-o[1]],d0=Math.hypot(...a),d1=Math.hypot(...b);if(d0<1||d1<1)return;
     const skret=Math.atan2(a[0]*b[1]-a[1]*b[0],a[0]*b[0]+a[1]*b[1]);obroc(dx*0.0025-skret,d0/d1,dy*0.0025)}});
 ['pointerup','pointercancel','lostpointercapture'].forEach(n=>el.addEventListener(n,e=>{if(e.pointerType==='touch')tp.delete(e.pointerId);else mx=null}));
 /* dwa palce nie przewijają ani nie powiększają strony */
 ['touchstart','touchmove'].forEach(n=>el.addEventListener(n,e=>{if(e.touches.length>1&&e.cancelable)e.preventDefault()},{passive:false}));
 ['gesturestart','gesturechange'].forEach(n=>el.addEventListener(n,e=>e.preventDefault()));
 /* gładzik: dwa palce w bok obracają, w pionie przybliżają jak dotąd */
 wrap.addEventListener('wheel',e=>{if(walking||!ctl.enabled||e.target!==el||Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;e.preventDefault();e.stopPropagation();obroc(-e.deltaX*0.003)},{capture:true,passive:false});
 document.getElementById('orbitHint').textContent='Przeciągnij: przesuwanie · prawy przycisk myszy: obracanie';
 /* przyciski. Obrót jest płynny; na ustawieniach prostych do ulicy (co 90°) makieta na chwilę się zatrzymuje, a puszczona tuż obok sama się wyrównuje.
    Krótkie kliknięcie: ok. 10°, z zatrzymaniem na prostym ustawieniu. Zbliżanie: krok albo płynnie */
 {const OBR={l:-1,p:1},ZB={b:0.6,d:1.7},Q=Math.PI/2,ST=Math.PI/180;let kr=null,cel=null;
  const kat=()=>Math.atan2(cam.position.x-ctl.target.x,cam.position.z-ctl.target.z),stop=()=>{cancelAnimationFrame(kr);kr=cel=null},
  wzgl=k=>(k-ROAD.a)/Q,zoom=(k,s)=>obroc(0,Math.pow(ZB[k],s)),
  /* najbliższe proste ustawienie na drodze od kąta k o d w stronę q; null, gdy go nie ma */
  prosta=(k,q,d)=>{const w=wzgl(k),r=q>0?Math.floor(w+1e-3)+1:Math.ceil(w-1e-3)-1;return Math.abs(r-w)*Q<=d?ROAD.a+Q*r:null},
  /* łagodne dojście do kąta c */
  ustaw=c=>{stop();cel=c;let t=performance.now(),r=c-kat(),s=0;r-=Math.round(r/(4*Q))*4*Q;const r0=r;
   kr=requestAnimationFrame(function krok(n){s=Math.min(1,s+Math.min(0.1,Math.max(0,n-t)/260));t=n;const zost=r0*Math.pow(1-s,3);obroc(zost-r);r=zost;if(s<1)kr=requestAnimationFrame(krok);else kr=cel=null})},
  stuk=(k,od)=>{const q=OBR[k],p=prosta(od,q,14*ST);ustaw(p===null?od+q*10*ST:p)};
  document.querySelectorAll('#obrot [data-ob]').forEach(b=>{const k=b.dataset.ob,q=OBR[k];let wcis=false,od=0,t0=0,t1=0,postoj=0;
   b.addEventListener('pointerdown',e=>{if(e.button)return;bylo=1;od=cel===null?kat():cel;stop();wcis=true;postoj=0;b.setPointerCapture(e.pointerId);t0=t1=performance.now();if(!q)zoom(k,0.12);
    kr=requestAnimationFrame(function krok(t){if(!wcis)return;const dt=Math.min(0.1,Math.max(0,t-t0)/1000);t0=t;
     if(!q)zoom(k,dt);else if(t>=postoj){const d=0.8*dt,p=prosta(kat(),q,d);if(p===null)obroc(-q*d);else{let r=p-kat();r-=Math.round(r/(4*Q))*4*Q;obroc(-r);postoj=t+600}}
     kr=requestAnimationFrame(krok)})});
   ['pointerup','pointercancel','lostpointercapture'].forEach(n=>b.addEventListener(n,()=>{if(!wcis)return;wcis=false;stop();if(!q)return;
    if(performance.now()-t1<220)return stuk(k,od);const r=Math.round(wzgl(kat()));if(Math.abs(wzgl(kat())-r)*Q<8*ST)ustaw(ROAD.a+Q*r)}));
   b.addEventListener('click',e=>{if(e.detail)return;bylo=1;if(q)stuk(k,cel===null?kat():cel);else zoom(k,0.3)})});addEventListener('blur',stop)}
 if(MOB.matches)setTimeout(()=>mobTip('Jeden palec przesuwa, dwa palce obracają'),900)}
/* pasek opcji na telefonie: wygaszenie krawędzi + jednorazowe „pokazanie”, że się przesuwa */
{const tb=document.querySelector('.toolbar'),upd=()=>{const max=tb.scrollWidth-tb.clientWidth;tb.classList.toggle('mid',tb.scrollLeft>4&&tb.scrollLeft<max-4);tb.classList.toggle('end',max>4&&tb.scrollLeft>=max-4)};
 tb.addEventListener('scroll',upd,{passive:true});addEventListener('resize',upd);upd();let shown=false;
 new IntersectionObserver(es=>{if(shown||!MOB.matches||!es[0].isIntersecting||tb.scrollWidth<=tb.clientWidth)return;shown=true;
   setTimeout(()=>{tb.scrollTo({left:90,behavior:'smooth'});setTimeout(()=>tb.scrollTo({left:0,behavior:'smooth'}),650)},500)},{threshold:0.9}).observe(tb)}
MOB.addEventListener('change',syncTouch);new MutationObserver(syncTouch).observe(document.body,{attributes:true,attributeFilter:['class']});setTimeout(syncTouch,0);
new ResizeObserver(()=>{cam.aspect=wrap.clientWidth/H();cam.updateProjectionMatrix();ren.setSize(wrap.clientWidth,H())}).observe(wrap);
const v=new THREE.Vector3(),cp=document.getElementById('compass');
let widac=true;new IntersectionObserver(e=>{widac=e[e.length-1].isIntersecting}).observe(wrap);
let nrK=1;requestAnimationFrame(function loop(t){requestAnimationFrame(loop);if(!widac&&!document.body.classList.contains('is-full'))return;walkStep(t||0);if(!walking)ctl.update();zasiegCieni();/* cienie co drugą klatkę: oko tego nie widzi, a to najcięższa część rysowania */ren.shadowMap.autoUpdate=!(nrK=++nrK%2);ren.render(scene,cam);ren.shadowMap.autoUpdate=true;cp.style.transform=`rotate(${ctl.getAzimuthalAngle()}rad)`;
  const W=wrap.clientWidth,Hh=H();const ZAJ=[];for(const id in units){const o=units[id];v.copy(MOB.matches&&o.srodek||o.anchor).project(cam);o.el.style.display=v.z>1?'none':'';if(v.z>1)continue;
    /* telefon: gdy etykiety by się zakryły, druga idzie wyżej */
    if(!MOB.matches){o.el.style.left=(v.x+1)/2*W+'px';o.el.style.top=(1-v.y)/2*Hh+'px';o.lw=0;continue}if(o.zA)continue;
    if(!o.lw){o.lw=o.el.offsetWidth;o.lh=o.el.offsetHeight}const x=(v.x+1)/2*W;let y=(1-v.y)/2*Hh;for(let k=0;k<4;k++){const z=ZAJ.find(q=>Math.abs(q[0]-x)<(q[2]+o.lw)/2+3&&Math.abs(q[1]-y)<o.lh+2);if(!z)break;y=z[1]-o.lh-2.5}ZAJ.push([x,y,o.lw]);
    o.el.style.left=x+'px';o.el.style.top=y+'px'}
  for(const r of ROOMEL){v.copy(r.p).project(cam);r.el.style.display=(v.z>1||r.off||!r.vis)?'none':'';r.el.style.left=((v.x+1)/2*W)+'px';r.el.style.top=((1-v.y)/2*Hh)+'px'}
  if(e2g.visible){v.copy(e2p).project(cam);e2el.style.left=((v.x+1)/2*W)+'px';e2el.style.top=((1-v.y)/2*Hh)+'px'}});
/* ---------- MAPA NASŁONECZNIENIA ----------
   Punkty co 1 m na każdej działce (bez obrysu budynków). Dla każdej pozycji słońca
   (co 15 min od wschodu do zachodu) promień z punktu w stronę słońca jest testowany
   na bryłach (ściany + dachy). Wynik = godziny bezpośredniego słońca. */
const occ=[];scene.updateMatrixWorld(true);
scene.traverse(o=>{if(o.isMesh&&o.userData.occ)occ.push({m:o,b:new THREE.Box3().setFromObject(o)})});
/* istniejące drzewa sąsiada przy 1A też zabierają słońce, ale nie całe: korona to elipsoida [x, z, wysokość środka, promień poziomy, pionowy, k],
   a przez c metrów korony przechodzi e^(-k·c) światła; przez środek sosny ok. 40%, świerka 20%, drzewa liściastego 25% (założenie).
   Drzewa w ogrodach osiedla to tylko dekoracja, więc ich nie liczymy */
const KORONY=IGLASTE.map(([x,z,s,g])=>g?[x,z,5.1*s,1.55*s,4.9*s,0.5]:[x,z,7.3*s,1.9*s,3*s,0.24]).concat(DRZEWA.concat(DALEKIE).filter(([x,z])=>x<-104&&x>-160&&z>-22&&z<34).map(([x,z,s])=>[x,z,4.1*s,2.1*s,1.7*s,0.33]));
function przezKorony(o,d){let c=0;for(const [x,z,y,a,b,k] of KORONY){const ox=(o.x-x)/a,oy=(o.y-y)/b,oz=(o.z-z)/a,dx=d.x/a,dy=d.y/b,dz=d.z/a,A=dx*dx+dy*dy+dz*dz,B=ox*dx+oy*dy+oz*dz,D=B*B-A*(ox*ox+oy*oy+oz*oz-1);
  if(D<=0)continue;const q=Math.sqrt(D),t=(-B+q)/A;if(t>0)c+=k*(t-Math.max(0,(-B-q)/A))}return Math.exp(-c)}
const rc=new THREE.Raycaster(),hits=[];
function blocked(o,d,far){rc.ray.origin.copy(o);rc.ray.direction.copy(d);rc.near=0;rc.far=far;
  for(const {m,b} of occ){if(!rc.ray.intersectsBox(b))continue;hits.length=0;m.raycast(rc,hits);if(hits.length)return true}return false}
/* ile słońca dociera: 0 = cień budynku, 1 = pełne, pomiędzy = przez korony drzew */
const slonce=(o,d)=>blocked(o,d,220)?0:przezKorony(o,d);
const pip=(p,poly)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];
  if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const SP=[],UPV=new THREE.Vector3(0,1,0),tmp=new THREE.Vector3();
for(const id in units){const o=units[id],xs=o.poly.map(p=>p[0]),ns=o.poly.map(p=>p[1]);
  const tb=o.terr.map(([k,m])=>[k,new THREE.Box3().setFromObject(m)]);o.sp=[];
  for(let x=Math.floor(Math.min(...xs))+0.5;x<Math.max(...xs);x++)for(let n=Math.floor(Math.min(...ns))+0.5;n<Math.max(...ns);n++){
    if(!pip([x,n],o.poly))continue;tmp.set(x,0.5,-n);if(blocked(tmp,UPV,30))continue;
    const t=tb.find(([,b])=>x>=b.min.x&&x<=b.max.x&&-n>=b.min.z&&-n<=b.max.z);
    o.sp.push(SP.length);SP.push({x,z:-n,id,t:t?t[0]:null})}}
const heat=new THREE.InstancedMesh(new THREE.PlaneGeometry(0.94,0.94).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial(),SP.length);
{const mtx=new THREE.Matrix4(),c0=new THREE.Color('#d8d6d0');SP.forEach((p,i)=>{mtx.makeTranslation(p.x,0.49,p.z);heat.setMatrixAt(i,mtx);heat.setColorAt(i,c0)})}
heat.visible=false;scene.add(heat);
const RAMP=['#2f3d66','#3d6f8f','#4f9e8f','#9cc46d','#f2d35b','#f5a84a'].map(c=>new THREE.Color(c));
const ramp=t=>{t=Math.max(0,Math.min(1,t))*(RAMP.length-1);const i=Math.min(RAMP.length-2,Math.floor(t));return RAMP[i].clone().lerp(RAMP[i+1],t-i)};
let heatOn=false,period='season',HS={},heatMax=1,heatLabel='',job=0;

const heatLegend=()=>`<span>0 h</span><span style="display:inline-block;width:130px;height:8px;background:linear-gradient(90deg,${RAMP.map(c=>'#'+c.getHexString()).join(',')})"></span><span>${f1(heatMax)} h (cały dzień)</span>`;
function sunDirs(D,step){const base=Date.UTC(2027,0,1)+(D-1)*864e5,tm=SunCalc.getTimes(new Date(base+10*36e5),LAT,LON),out=[];
  for(let t=tm.sunrise.getTime()+step*18e5;t<tm.sunset.getTime();t+=step*36e5){const p=SunCalc.getPosition(new Date(t),LAT,LON);
    if(p.altitude<0.035)continue;const lh=(t-base)/36e5+((D>=87&&D<=303)?2:1);(out.hr=out.hr||[]).push(lh);out.push(new THREE.Vector3(-Math.sin(p.azimuth)*Math.cos(p.altitude),Math.sin(p.altitude),Math.cos(p.azimuth)*Math.cos(p.altitude)))}
  return{dirs:out,hr:out.hr||[],len:(tm.sunset-tm.sunrise)/36e5}}
async function computeHeat(){const my=++job,prog=document.getElementById('heatProg');
  const days=period==='day'?[+doy.value]:[105,135,166,196,227,258],step=period==='day'?0.25:0.5;
  const sets=days.map(D=>sunDirs(D,step)),acc=new Float32Array(SP.length),bk=new Float32Array(SP.length*3),o=new THREE.Vector3(),bof=h=>h<11?0:h<15?1:2;
  const mx=sets.reduce((s,x)=>s+x.len,0)/sets.length;
  for(let i=0;i<SP.length;i++){const p=SP[i];o.set(p.x,0.5,p.z);let h=0;
    for(const s of sets)s.dirs.forEach((d,j)=>{const w=slonce(o,d);if(w){h+=step*w;bk[i*3+bof(s.hr[j])]+=step*w/sets.length}});
    acc[i]=h/sets.length;
    if(i%300===0){prog.textContent=`liczę… ${Math.round(i/SP.length*100)}%`;await new Promise(r=>setTimeout(r));if(my!==job)return}}
  heatMax=mx;HS={};
  const avB=ix=>[0,1,2].map(k=>ix.reduce((s,i)=>s+bk[i*3+k],0)/Math.max(1,ix.length));
  for(const id in units){const v=units[id].sp.map(i=>acc[i]),tr={},trI={};units[id].sp.forEach(i=>{const t=SP[i].t;if(t){(tr[t]=tr[t]||[]).push(acc[i]);(trI[t]=trI[t]||[]).push(i)}});
    HS[id]={avg:v.reduce((a,b)=>a+b,0)/v.length,half:v.filter(x=>x>=mx/2).length/v.length,
      terr:Object.entries(tr).map(([k,a])=>[k,a.reduce((x,y)=>x+y,0)/a.length]),b:avB(units[id].sp),tb:Object.fromEntries(Object.entries(trI).map(([k,ix])=>[k,avB(ix)]))}}
  SP.forEach((p,i)=>heat.setColorAt(i,ramp(acc[i]/Math.max(mx,1))));heat.instanceColor.needsUpdate=true;
  heatLabel=period==='day'?document.getElementById('dOut').textContent:'średnio kwi–wrz';
  prog.textContent='';paint()}
function sunCard(){if(!HS[sel])return'';const h=HS[sel];
  return `<div class="tag__sun"><div class="k">Słońce · ${heatLabel}</div>
  <div class="tag__grid"><span>Ogród</span><b>${f1(h.avg)} h</b>${h.terr.map(([k,v])=>`<span>Taras ${k}</span><b>${f1(v)} h</b>`).join('')}</div></div>`}

const when=b=>{const s=b[0]+b[1]+b[2];if(s<0.3)return'prawie bez słońca';const on=[0,1,2].filter(k=>b[k]>=s*0.3);return on.length===3?'przez cały dzień':on.map(k=>PARTS[k]).join(' i ')};
function dayBar(b){const tot=Math.max(1,heatMax);return `<div class="daybar">${b.map((x,k)=>`<i title="${PARTS[k]}: ${f1(x)} h" style="flex:${Math.max(0.0001,x)};opacity:${[0.55,0.8,1][k]}"></i>`).join('')}<i class="rest" style="flex:${Math.max(0,tot-b[0]-b[1]-b[2])}"></i></div>`}
function renderRank(){const el=document.getElementById('rank');if(!Object.keys(HS).length){el.style.display='none';return}el.style.display='';
  el.innerHTML=`<div class="kicker">Słońce w ogrodzie · ${heatLabel}</div><h2>Kiedy słońce jest w ogrodzie.</h2>
  <p class="lede">Domy po kolei, tak jak stoją przy ulicy. Pasek pokazuje, czy ogród ma słońce rano, w południe czy wieczorem.</p>
  <div class="panel"><table class="cennik"><thead><tr><th>Lokal</th><th style="width:38%">Ogród · rano → wieczór</th><th>Słońce w ogrodzie</th><th>Tarasy</th></tr></thead><tbody>`+
  ORDER.filter(id=>HS[id]).map(id=>{const h=HS[id];return `<tr data-rk="${id}" class="${id===sel?'sel':''}"><td class="code">${id}</td>
    <td>${dayBar(h.b)}</td><td style="font-size:13px">${when(h.b)}</td>
    <td style="font-size:13px;color:var(--c-beton)">${Object.entries(h.tb).map(([k,b])=>k+': '+when(b)).join(' · ')}</td></tr>`}).join('')+`</tbody></table>
  <div class="panel__foot"><span class="mono"><i class="sw" style="opacity:.55"></i>rano, do 11:00 <i class="sw" style="opacity:.8"></i>południe, 11–15 <i class="sw"></i>wieczór, od 15:00 <i class="sw rest"></i>cień</span></div></div>`;
  el.querySelectorAll('[data-rk]').forEach(r=>r.onclick=()=>{sel=r.dataset.rk;paint()});
  }
const hb=document.getElementById('heatBtn'),ho=document.getElementById('heatOpts');
hb.onclick=()=>{heatOn=!heatOn;hb.classList.toggle('on',heatOn);ho.style.display=heatOn?'flex':'none';heat.visible=heatOn;
  if(heatOn)computeHeat();else{job++;paint()}};
document.querySelectorAll('[data-per]').forEach(b=>b.onclick=()=>{period=b.dataset.per;document.querySelectorAll('[data-per]').forEach(c=>c.classList.toggle('on',c===b));computeHeat()});
let deb;const reheat=()=>{if(heatOn&&period==='day'){clearTimeout(deb);deb=setTimeout(computeHeat,250)}};
doy.addEventListener('input',reheat);document.querySelectorAll('[data-d]').forEach(b=>b.addEventListener('click',reheat));

/* ================= WNĘTRZE Z RZUTU =================
   Pokoje odczytane z rzutów (grafiki/rzuty). Bliźniaki: u = odległość od ściany wspólnej, v = od ściany północnej (m wg rzutu).
   Dom 5/7: u = od ściany zachodniej. Układ skalowany do bryły w makiecie. Rodzaj: l dzienna, s sypialna, h komunikacja, w mokra, t techniczna. */
const PLANS={
 /* budynki 3, 4 i 6: wg rzutów parteru i poddasza z 12.2026, z meblami z rysunku */
 b111p:{W:7.5,D:16.4,twin:true,rzut:3,wsp:0.12,rooms:[['Pokój',12.04,4.32,7.5,0,4.24,'s'],['',0,3.73,4.32,0,3.1,'s'],['Sypialnia',12.5,0,2.92,0,4.24,'s'],['',0,2.92,3.73,0,3.1,'s'],['Gabinet',10.14,4.32,7.5,4.24,8.15,'s'],
   ['Hall',6.62,2.92,4.32,3.1,8.15,'h'],['Łazienka',4.75,0,2.92,4.24,6.07,'w'],['Schody',5.27,0,2.92,6.07,8.15,'h'],['Salon + jadalnia',22.36,3.27,7.5,8.15,14.15,'l'],
   ['Kuchnia',12.9,0,3.27,8.15,12.38,'l'],['Spiżarka',4.88,0,3.27,12.38,14.15,'t'],['Wiatrołap',6.72,3.27,7.5,14.15,16.4,'h'],['Garaż',18.62,0,3.27,14.15,16.4,'t']],
   win:[['v0',0.8,2.6],['v0',4.58,6.38],['u1',6.35,7.45],['u1',8.8,12.8],['v1',4.03,5.13,0,2.15],['v1',5.76,6.46]],
   doors:[['u',4.32,3.67],['u',2.92,3.67],['u',4.32,5.64],['u',2.92,5.42,0.8],['u',3.27,13.5],['v',14.15,4.48],['v',14.15,2.42]],
   open:[['u',2.92,0,3.1],['u',4.32,0,3.1],['v',8.15,2.92,4.32],['u',3.27,8.15,12.38]]},
 b122:{W:8,D:16.3,twin:true,rooms:[['Sypialnia',10.55,4.7,8,0,4.22,'s'],['Garderoba',3.52,3.22,4.7,0,3.0,'s'],['Pokój',11.38,0,3.22,0,4.22,'s'],['Pokój',10.27,4.7,8,4.22,8.05,'s'],
   ['Hall',6.98,3.22,4.7,3.0,8.05,'h'],['Łazienka',8.36,0,3.22,4.22,6.5,'w'],['',0,0,1.35,6.5,8.05,'w'],['WC',2.72,1.35,3.22,6.5,8.05,'w'],['Salon + jadalnia',24.88,3.22,8,8.05,14.05,'l'],
   ['Kuchnia',12.9,0,3.22,8.05,12.28,'l'],['Spiżarka',4.88,0,3.22,12.28,14.05,'t'],['Wiatrołap',8.04,3.22,8,14.05,16.3,'h'],['Garaż',18.32,0,3.22,14.05,16.3,'t']],
   win:[['v0',0.72,2.54],['v0',5.23,7.05],['u1',6.25,7.35],['u1',8.7,12.7],['v1',4.02,5.15,0,2.15],['v1',5.75,6.45]],
   doors:[['u',4.7,2.2,0.8],['u',3.22,3.64],['u',4.7,3.64],['u',4.7,5.5],['u',3.22,5.13],['u',3.22,7.2],['u',3.22,13.4],['v',14.05,4.62],['v',14.05,2.47]],
   open:[['v',8.05,3.22,4.7],['u',3.22,8.05,12.28],['v',6.5,0,1.35]]},
 /* budynek 1: wg rzutu zamiennego (dwie łazienki zamiast łazienki i WC), z meblami z rysunku; wsp = połowa ściany między lokalami */
 b123:{W:8,D:16.5,twin:true,rzut:1,wsp:0.12,rooms:[['Sypialnia',10.95,4.7,8,0,4.33,'s'],['Garderoba',3.8,3.22,4.7,0,3.2,'s'],['Pokój',12.0,0,3.22,0,4.33,'s'],['Pokój',10.35,4.7,8,4.33,8.22,'s'],
   ['Hall',6.94,3.22,4.7,3.2,8.22,'h'],['Łazienka',5.97,0,3.22,4.33,6.45,'w'],['Łazienka',4.89,0,3.22,6.45,8.22,'w'],['Salon + jadalnia',25.01,3.22,8,8.22,14.25,'l'],
   ['Kuchnia',12.9,0,3.22,8.22,12.45,'l'],['Spiżarka',4.88,0,3.22,12.45,14.25,'t'],['Wiatrołap',8.04,3.22,8,14.25,16.5,'h'],['Garaż',18.62,0,3.22,14.25,16.5,'t']],
   win:[['v0',0.82,2.63],['v0',5.22,7.02],['u1',6.45,7.55],['u1',8.9,12.9],['v1',4.02,5.15,0,2.15],['v1',5.75,6.45]],
   doors:[['u',4.7,2.4,0.8],['u',3.22,3.77],['u',4.7,3.77],['u',4.7,5.6],['u',3.22,5.68],['u',3.22,7.55],['u',3.22,13.6],['v',14.25,4.46],['v',14.25,2.37]],
   open:[['v',8.22,3.22,4.7],['u',3.22,8.22,12.45]]},
 w175:{W:11,D:15.2,twin:false,rzut:5,rooms:[['Sypialnia',18.2,0,4.5,0,4.45,'s'],['',0,4.5,5.7,2.6,4.45,'s'],['Łazienka',5.59,4.5,7.15,0,2.6,'w'],['Pokój',11.52,7.15,11,0,3.8,'s'],
   ['Salon + jadalnia',29.23,0,5.7,4.45,10.1,'l'],['Kuchnia',13.45,0,5.7,10.1,12.85,'l'],['Komunikacja',13.22,5.7,7.15,2.6,12.85,'h'],['Pokój',11.17,7.15,11,3.8,7.25,'s'],
   ['Pokój',11.52,7.15,11,7.25,10.7,'s'],['Łazienka',6.63,7.15,11,10.7,12.85,'w'],['Spiżarka',3.3,0,2.0,12.85,15.2,'t'],['Pom. tech.',6.02,2.0,5.7,12.85,15.2,'t'],['Wiatrołap',9.01,5.7,11,12.85,15.2,'h']],
   win:[['v0',1.5,3.3,0.05,2.3],['v0',5.5,6.5,0.05,2.3],['v0',8.5,9.5,0.05,2.3],['u0',6.25,9.25,0.05,2.3],['u0',10.41,12.41,1.4,2.3],['u1',5.03,6.03,0.05,2.3],['u1',8.48,9.48,0.05,2.3],['u1',11.2,12.4,1.7,2.3],['v1',7.35,8.45,0,2.19],['v1',9.05,9.81,0.05,2.3]],
   doors:[['u',4.5,1.57],['u',5.7,3.24],['u',7.15,3.24],['u',7.15,5.04],['u',7.15,8.56],['u',7.15,11.79],['u',5.7,7.26,0.98],['u',5.7,11.54,0.98],['v',12.85,6.47],['v',12.85,1.39],['u',5.7,13.72]],
   open:[['u',4.5,2.6,4.45],['v',10.1,0,5.7]]}};
/* poddasze wg rzutu „+1” budynków 3, 4 i 6 (strop na +3,12 m, 34,45 m²: 12,22 + 15,60 + 2,57 + 4,06). Od salonu oddziela je pełna ściana (oś B), nad salonem jest otwarta przestrzeń.
   Wszystko w metrach: u od osi wspólnej ściany, v od lica ściany ogrodowej. s = klatka [u0,u1,v0,v1], st = koniec biegu górnego;
   sc = ściany działowe, pok = pokoje [nazwa, m², rodzaj, prostokąty podłogi], ok = środki okien dachowych [strona połaci, v] */
PLANS.b111p.attic={y:3.12,v1:8.15,s:[0,2.92,6.07,8.15],st:3.77,
 sc:[[3.68,3.78,0.34,5.06],[3.68,3.78,5.96,6.17],[0.12,3.78,6.07,6.17],[3.78,3.89,4.87,4.97],[4.79,5.08,4.87,4.97],[4.97,5.08,4.97,6.12],[4.97,5.08,6.99,7.1],[5.08,7.16,5.48,5.57],[3.78,5.08,7.1,7.2],[3.78,3.88,7.2,8.05]],
 pok:[['Pokój 1',12.22,'s',[[3.78,7.16,0.34,4.92],[5.03,7.16,4.92,5.53]]],['Pokój 2',15.6,'s',[[0.12,3.73,0.34,6.12]]],['Komunikacja',2.57,'h',[[3.73,5.03,4.92,7.15]]],['Łazienka',4.06,'w',[[5.03,7.16,5.53,8.05],[3.83,5.03,7.15,8.05]]]],
 ok:[[1,1.59],[1,3.38],[1,6.15],[-1,1.59],[-1,3.38]]};
/* okna na elewacjach brane z tych samych rzutów co wnętrze (u=0 ściana wspólna, v=0 ogród, v=D ulica) */
Object.keys(units).forEach(id=>{const o=units[id],B=BUD[o.b],PL=planOf(id),h=o.house;if(!PL||!h)return;
  const w=B.twin?B.w/2:B.w,sx=w/PL.W,sz=B.len/PL.D,X=u=>B.twin?-o.sd*w/2+o.sd*u*sx:-w/2+u*sx,Z=v=>B.zn+v*sz,add=m=>{m.userData.ids=[id];m.userData.grp=h.parent;picks.push(m);h.add(m);return m};
  PL.win.forEach(([s,a,b,sill=0.05,head=2.25])=>{const door=sill<0.02&&head<2.2,m=door?o.m.door:o.m.glass,H=head-sill,y=(sill+head)/2;let pn;
    if(s[0]==='v'){const x0=X(a),x1=X(b);pn=BX(Math.abs(x1-x0),H,0.06,m,false);pn.position.set((x0+x1)/2,y,s==='v0'?B.zn-0.06:B.zs+0.06)}
    else{const L=(b-a)*sz,sg=(s==='u1'?1:-1)*(B.twin?o.sd:1);pn=BX(0.06,H,L,m,false);pn.position.set(sg*(w/2+0.06),y,(Z(a)+Z(b))/2)}
    if(!door){const W=s[0]==='v'?pn.geometry.parameters.width:pn.geometry.parameters.depth;oszklij(pn,W,H,H<1?1:W>2.5?3:W>1.5?2:1,1)/* podział jak w projekcie: 3–4 m na trzy, 1,8 m na dwa, okno kuchenne bez podziału */}add(pn);
    /* drzwi wejściowe: pionowy pasek szkła */
    if(door&&s==='v1'){const sz1=add(oszklij(BX(0.16,1.6,0.02,o.m.glass,false),0.16,1.6,0));sz1.position.set(pn.position.x,1.15,pn.position.z+0.04)}});
  /* nad wejściami nie ma daszków (potwierdzone przez inwestora) */
  /* portal wokół okien bocznych: wystaje 0,5 m, w środku okładzina z drewna */
  if(B.por){const[p0,p1]=B.por,L=(p1-p0)*sz,z0=Z(p0),z1=Z(p1),pm=B.twin?o.m.white:o.m.portal;/* portale: bliźniaki białe, domy 5 i 7 szare (wizualizacja inwestora) */(B.twin?[o.sd]:[-1,1]).forEach(q=>{const x=q*(w/2+0.25);
    [z0+0.25,z1-0.25].forEach(z=>{const c=add(BX(0.5,3.1,0.5,pm));c.position.set(x,1.55,z);c.userData.occ=1});const c=add(BX(0.5,0.45,L,pm));c.position.set(x,2.88,(z0+z1)/2);c.userData.occ=1;
    const wd=add(mesh(new THREE.BoxGeometry(0.03,2.65,L-1),o.m.wood,false));wd.position.set(q*(w/2+0.015),1.33,(z0+z1)/2);
    /* LED w górnej belce portalu: listwa, światło w dół po ścianie i na taras */
    const zc=(z0+z1)/2,H=L/2-0.5,led=new THREE.Mesh(new THREE.BoxGeometry(0.09,0.06,2*H),LEDJ);led.position.set(q*(w/2+0.2),2.63,zc);
    const sw=poswiata([-H,2.65],[H,2.65],0,[[0,0.62],[-0.3,0.42],[-0.9,0.2],[-1.8,0.07],[-2.5,0]]);sw.rotation.y=Math.PI/2;sw.position.set(q*(w/2+0.12),0,zc);
    const pod=poswiata([-H,0],[H,0],0,[[0,0.26],[0.8,0.16],[2,0]]);pod.geometry.rotateX(-Math.PI/2);pod.rotation.y=-q*Math.PI/2;pod.position.set(q*(w/2+0.1),0.185,zc);
    [led,sw,pod].forEach(m=>{m.visible=false;h.add(m);LEDS.push(m)})})}});
/* domy 5 i 7 (rzuty dachu dz. 207/11 i 207/13): kwadratowe rury spustowe 8 cm w narożnikach i wyłaz na dachu garażu */
Object.keys(units).forEach(id=>{const o=units[id],B=BUD[o.b],h=o.house;if(B.twin||!h)return;const w=B.w/2,xg=B.gw-w,zE=B.d/2+B.gp,K=[],kl=(x0,x1,z0,z1,y1)=>K.push(...plytka(x0,x1,z0,z1,0,y1));
  [[-1,w,-B.d/2+0.4],[-1,w,B.d/2-1.4],[-1,w,zE-0.4],[1,w,-B.d/2+0.4],[1,w,B.d/2-0.9],[1,xg+0.01,zE-0.4]].forEach(([q,x,z])=>kl(q<0?-x-0.08:x,q<0?-x:x+0.08,z-0.04,z+0.04,B.e));
  const m=mesh(czworokaty(K),o.m.rynna,false);m.userData.ids=[id];m.userData.grp=h.parent;m.userData.rury=6;h.add(m);
  const kk=B.r/w,a=Math.atan(kk),x=1.45,wl=mesh(czworokaty(plytka(-0.5,0.5,-0.45,0.45,0,0.2)),o.m.rynna,false);wl.position.set(-w+B.gw/2+x,B.ge+kk*(B.gw/2-x)+0.1,B.d/2+0.75);wl.rotation.z=-a;wl.userData.wylaz=1;h.add(wl);});
/* taras boczny (z meblami) przesunięty na wprost największego okna salonu, jak na rzucie zagospodarowania */
Object.keys(units).forEach(id=>{const o=units[id],B=BUD[o.b],PL=planOf(id),t2=o.terr&&o.terr[1]&&o.terr[1][1];if(!PL||!t2)return;
  /* wymiary z rzutów: bliźniaki – taras 7,9 m kończy się na linii wiatrołapu; dom 175 – 3 × 8,4 m (25 m²) */
  const TS=B.ts;if(!TS)return;
  const sz=B.len/PL.D,zc=B.zn+(TS[0]+TS[1])/2*sz,L=(TS[1]-TS[0])*sz;
  const grp=t2.parent,bx=new THREE.Box3().setFromObject(t2).expandByScalar(0.6),inv=new THREE.Matrix4().copy(grp.matrixWorld).invert();
  const lb=bx.clone().applyMatrix4(inv),dz=zc-t2.position.z,L0=t2.geometry.parameters.depth,W0=t2.geometry.parameters.width,sx0=Math.sign(t2.position.x)||-1,xin=t2.position.x-sx0*W0/2;
  grp.children.forEach(c=>{if(c.userData.deco&&c.position.x>=lb.min.x&&c.position.x<=lb.max.x&&c.position.z>=lb.min.z&&c.position.z<=lb.max.z)c.position.z+=dz});
  t2.position.x=xin+sx0*TS[2]/2;t2.scale.x=TS[2]/W0;t2.position.z=zc;t2.scale.z=L/L0});
OPASKI.forEach(f=>f());
/* pompy ciepła (wg zdjęcia inwestora): przy bocznej ścianie, między ramą tarasu a przednim narożnikiem; w domach jednorodzinnych od strony pom. technicznego */
{const PC=MS(0xC9CDCF),PD=MS(0x1E2124),PB=MS(0xB9BBB8),PS=MS(0x8E9396),
  /* wygląd wg zdjęcia: okrągła kratka z promieni i pierścieni, jasny środek; żwir z obrzeżem */
  rys=(n,f)=>{const c=document.createElement('canvas');c.width=c.height=n;f(c.getContext('2d'),n);const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t},
  krata=new THREE.MeshLambertMaterial({map:rys(256,(x,n)=>{const k=n/2;x.fillStyle='#24282b';x.fillRect(0,0,n,n);x.strokeStyle='#aeb4b7';x.lineWidth=1.6;
    for(let i=0;i<48;i++){const a=i*Math.PI/24;x.beginPath();x.moveTo(k+Math.cos(a)*26,k+Math.sin(a)*26);x.quadraticCurveTo(k+Math.cos(a+0.12)*76,k+Math.sin(a+0.12)*76,k+Math.cos(a+0.32)*126,k+Math.sin(a+0.32)*126);x.stroke()}
    for(let r=40;r<126;r+=14){x.beginPath();x.arc(k,k,r,0,7);x.stroke()}x.fillStyle='#d3d7d9';x.beginPath();x.arc(k,k,25,0,7);x.fill()})}),
  zwir=new THREE.MeshLambertMaterial({map:rys(256,(x,n)=>{x.fillStyle='#b9b3a8';x.fillRect(0,0,n,n);let r=7;const R=()=>(r=r*16807%2147483647)/2147483647,K=['#e6e1d6','#d2cabb','#a59d90','#f1eee7','#8d8880','#c9b99f'];
    for(let i=0;i<1500;i++){x.fillStyle=K[Math.floor(R()*6)];x.beginPath();x.ellipse(R()*n,R()*n,3+R()*3,2+R()*2.5,R()*3,0,7);x.fill()}})}),
  /* części o tym samym materiale w jednej bryle: mniej rysowania na telefonie */
  scal=p=>{const m=new Map();p.children.slice().forEach(c=>{c.updateMatrix();const g=c.geometry.toNonIndexed().applyMatrix4(c.matrix);if(!m.has(c.material))m.set(c.material,[]);m.get(c.material).push(g);p.remove(c)});
    m.forEach((L,mt)=>{const g=new THREE.BufferGeometry();[['position',3],['normal',3],['uv',2]].forEach(([n,k])=>{const a=[];L.forEach(q=>{for(const v of q.attributes[n].array)a.push(v)});g.setAttribute(n,new THREE.Float32BufferAttribute(a,k))});p.add(mesh(g,mt,mt===PC||mt===PD))})},
  bx=(a,b,c)=>new THREE.BoxGeometry(a,b,c),G={sk:bx(0.4,0.82,1.12),gora:bx(0.44,0.035,1.16),ram:bx(0.02,0.76,0.74),kr:new THREE.CircleGeometry(0.35,40),lam:bx(0.012,0.014,0.26),bok:bx(0.3,0.02,0.012),noga:bx(0.5,0.24,0.16),pl:bx(0.62,0.05,0.24),zw:new THREE.PlaneGeometry(1.05,1.75),ob1:bx(0.06,0.12,1.87),ob2:bx(1.11,0.12,0.06)};
Object.keys(units).forEach(id=>{const o=units[id],B=BUD[o.b],PL=planOf(id),h=o.house;if(!PL||!h||!B.por)return;
  const q=B.twin?o.sd:-1,w=B.twin?B.w/2:B.w,p=new THREE.Group(),d=(g,m,x,y,z,cast=true)=>{const c=mesh(g,m,cast);c.position.set(q*x,y,q*z);p.add(c);return c};
  /* x od ściany na zewnątrz, z w lewo, gdy patrzy się na pompę */
  d(G.zw,zwir,0.525,0.07,0,false).rotation.x=-Math.PI/2;d(G.ob1,PB,1.08,0.04,0,false);[-0.905,0.905].forEach(z=>d(G.ob2,PB,0.555,0.04,z,false));
  [-0.36,0.36].forEach(z=>{d(G.pl,PB,0.5,0.09,z,false);d(G.noga,PD,0.5,0.23,z)});
  d(G.sk,PC,0.5,0.76,0);d(G.gora,PS,0.5,1.185,0);d(G.ram,PC,0.71,0.76,0.16,false);d(G.kr,krata,0.7225,0.76,0.16,false).rotation.y=q*Math.PI/2;
  for(let i=0;i<7;i++)d(G.lam,PS,0.704,0.62+i*0.05,-0.39,false);d(G.lam,PD,0.704,1.08,-0.39,false);
  [-1,1].forEach(e=>{for(let i=0;i<10;i++)d(G.bok,PD,0.5,0.45+i*0.065,e*0.563,false)});
  scal(p);p.position.set(h.position.x+q*w/2,0,B.twin?(B.zn+B.por[1]*B.len/PL.D+B.zs)/2:B.pompa);p.userData.deco=1;p.userData.pompa=id;h.parent.add(p)})}
/* tarasy z tej samej kostki co podjazdy, w tej samej skali */
Object.values(units).forEach(o=>(o.terr||[]).forEach(([,m])=>{const g=m.geometry.parameters,uv=m.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*g.width*m.scale.x/2.4,uv.getY(i)*g.depth*m.scale.z/2.4)}));
const FLOOR={l:0xDCC29A,s:0xE6D3B2,h:0xE6E2D9,w:0xDDE3E3,t:0xD6D4CD};
const ROOMEL=[];let INT=null,intOn=false;
const hideM=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
const HIDDEN=[];
function clearInterior(){HIDDEN.forEach(m=>m.visible=true);HIDDEN.length=0;if(!INT)return;INT.g.parent.remove(INT.g);INT.house.visible=true;ROOMEL.forEach(r=>r.el.remove());ROOMEL.length=0;INT=null}
function buildInterior(id){clearInterior();const o=units[id],B=BUD[o.b],PL=planOf(id),hs=o.house;
  const w=B.twin?B.w/2:B.w,d=B.len,e=B.e,sx=w/PL.W,sz=d/PL.D,ox=B.twin?-o.sd*w/2:-w/2,dir=B.twin?o.sd:1;
  const X=u=>ox+dir*u*sx,Z=v=>B.zn+v*sz,g=new THREE.Group();g.position.copy(hs.position);hs.parent.add(g);hs.visible=false;
  /* dachy sąsiada i garażu w pobliżu chowamy, żeby nie zasłaniały wnętrza */
  {const c0=new THREE.Vector3();hs.getWorldPosition(c0);    Object.values(units).forEach(u=>{if(u.house&&u.house!==hs&&u.house.visible){const p=new THREE.Vector3();u.house.getWorldPosition(p);if(Math.hypot(p.x-c0.x,p.z-c0.z)<14){u.house.visible=false;HIDDEN.push(u.house)}}});
   hs.parent.children.forEach(c=>{if(c.userData.house&&c!==hs&&c.visible){c.visible=false;HIDDEN.push(c)}})}
  const wallM=MS(0xF3F1EC),cutM=MS(0x2A2C29),glassM=new THREE.MeshLambertMaterial({color:0xBFD3DA,transparent:true,opacity:0.28});
  const box=(u0,u1,v0,v1,y0,y1,m,cast=true)=>{const a=Math.min(X(u0),X(u1)),b=Math.max(X(u0),X(u1)),o2=BX(b-a,y1-y0,(v1-v0)*sz,m,cast);o2.position.set((a+b)/2,(y0+y1)/2,(Z(v0)+Z(v1))/2);if(m===wallM)o2.userData.sciana=1;g.add(o2);return o2};
  const T=0.32,tu=T/sx,tv=T/sz,ti=0.12,tw=PL.wsp||tu;/* tw: ściana między lokalami */
  /* garaż wg rzutu (układ jak wnętrze: u, v): GU zewnętrzne lico ściany bocznej, VB płaszczyzna bramy, VL lico ściany z bramą, VE koniec ramy; w bliźniaku pomieszczenie wchodzi w bryłę domu */
  const zv=z=>(z-B.zn)/sz,zE=B.d/2+B.gp,zL=zE-(B.twin?0.45:0.55),GU=B.gw/(B.twin?2:1)/sx,VE=zv(zE),VL=zv(zL),VB=zv(zL-0.4),GH=Math.min(e,B.ge),BU=(B.twin?1.62:B.gw/2)/sx,BP=(B.twin?2.5:4.9)/2/sx,DT=3.9;
  /* ściany zewnętrzne z otworami okiennymi */
  const sides={v0:[0,PL.W],v1:[0,PL.W],u0:[0,PL.D],u1:[0,PL.D]};
  Object.entries(sides).forEach(([s,[A,Bn]])=>{const ws=PL.win.filter(x=>x[0]===s).sort((p,q)=>p[1]-q[1]);let cur=A;
    if(s==='v1'){if(B.twin)cur=GU-tu;else{ws.unshift([s,DT-0.45,DT+0.45,0,2.05]);ws[0].drzwi=1}}
    const piece=(a,b,y0,y1,m=wallM)=>{if(b-a<0.01||y1-y0<0.01)return;
      if(s==='v0')box(a,b,0,tv,y0,y1,m);else if(s==='v1')box(a,b,PL.D-tv,PL.D,y0,y1,m);else if(s==='u0')box(0,tw,a,b,y0,y1,m);else box(PL.W-tu,PL.W,a,b,y0,y1,m)};
    ws.forEach(q=>{const[,a,b,sill=0.05,head=2.25]=q;piece(cur,a,0,e);piece(a,b,0,sill);piece(a,b,head,e);if(!q.drzwi)piece(a,b,sill,head,glassM);cur=b});piece(cur,Bn,0,e)});
  /* ściany garażu przed domem: wspólna (bok), zewnętrzna z oknem i ta z bramą */
  if(B.twin&&e-GH>0.01)box(0,GU-tu,PL.D-tv,PL.D,GH,e,wallM);
  box(0,tw,PL.D,VE,0,GH,wallM);if(PL.wsp)[[0,PL.D,e],[PL.D,VE,GH]].forEach(([p,q,y])=>{box(-0.3,0,p,q,0,y+0.15,hideM).receiveShadow=false});/* niewidoczna osłona: przy cienkiej ścianie słońce przeciekało pod stropem */
  {const[a,b]=B.gwin,p=zv(zE-b),q=zv(zE-a);[[PL.D-tv,p,0,GH],[q,VE,0,GH],[p,q,0,1.7],[p,q,2.25,GH]].forEach(k=>box(GU-tu,GU,...k,wallM));box(GU-tu,GU,p,q,1.7,2.25,glassM)}
  box(tw,BU-BP,VB,VL,0,GH,wallM);box(BU+BP,GU-tu,VB,VL,0,GH,wallM);box(BU-BP,BU+BP,VB,VL,2.25,GH,wallM);
  /* ściany działowe (z przejściem 0,9 m) i podłogi */
  /* klatka schodowa (poddasze): otwarta na hol, od kuchni pełna ściana */
  /* PL.open: fragmenty bez ściany (pokój w kształcie litery L zapisany jako dwa prostokąty, drugi bez nazwy) */
  const OPEN=(PL.open||[]).concat(PL.attic?[['u',PL.attic.s[1],PL.attic.s[2],PL.attic.s[3]]]:[]),SOLID=PL.attic?[['v',PL.attic.s[3],0,PL.attic.s[1]+0.2]]:[];
  const GAPS=B.twin?[]:[['v',PL.D-tv/2,DT,0.9]],seen=new Set(),edge=(axis,c,a,b)=>{for(const[ax,oc,oa,ob]of OPEN)if(ax===axis&&Math.abs(oc-c)<0.01&&ob>a&&oa<b){if(oa>a)edge(axis,c,a,oa);if(ob<b)edge(axis,c,ob,b);return}
    const k=axis+c.toFixed(2)+':'+a.toFixed(2)+':'+b.toFixed(2);if(seen.has(k))return;seen.add(k);
    const solid=SOLID.some(([ax,oc,oa,ob])=>ax===axis&&Math.abs(oc-c)<0.01&&a>=oa-0.01&&b<=ob+0.01);
    const L=(b-a)*(axis==='u'?sz:sx),gap=solid?0:L>1.6?0.9:0,mid=(a+b)/2,hg=gap/2/(axis==='u'?sz:sx);
    /* PL.doors: [oś, współrzędna ściany, środek drzwi, szerokość]; bez listy jedno przejście w środku ściany */
    let segs=[[a,mid-hg],[mid+hg,b]];
    if(PL.doors){segs=[];let cur=a;PL.doors.filter(q=>q[0]===axis&&Math.abs(q[1]-c)<0.03&&q[2]>a&&q[2]<b).sort((p,q)=>p[2]-q[2]).forEach(([, ,m,wd=0.9])=>{segs.push([cur,m-wd/2]);cur=m+wd/2;GAPS.push([axis,c,m,wd])});segs.push([cur,b])}
    segs.forEach(([p,q])=>{if(q-p<=0)return;if(axis==='u')box(c-ti/2/sx,c+ti/2/sx,p,q,0,2.75,wallM);else box(p,q,c-ti/2/sz,c+ti/2/sz,0,2.75,wallM)})};
  const ext=(axis,c)=>axis==='u'?(c<0.05||c>PL.W-0.05):(c<0.05||c>PL.D-0.05);
  (B.twin?PL.rooms:PL.rooms.concat([['Garaż',36.42,0.35,6.35,PL.D-0.05,PL.D,'t']])).forEach(([n,a,u0,u1,v0,vk,k])=>{const v1=n==='Garaż'?VB:vk,f=box(u0,u1,v0,v1,0.02,n==='Garaż'?0.11/* nad kostką */:0.07,MS(FLOOR[k]),false);f.userData.room=n?ROOMEL.length:ROOMEL.length-1;
    if(v0<PL.D-0.1)[['u',u0,v0,vk],['u',u1,v0,vk],['v',v0,u0,u1],['v',vk,u0,u1]].forEach(([ax,c,p,q])=>{if(!ext(ax,c))edge(ax,c,p,q)});if(!n)return;
    const el=document.createElement('div');el.className='room';el.innerHTML=`${n}${a?`<span>${String(a).replace('.',',')} m²</span>`:''}`;labels.appendChild(el);const north=!!PL.attic&&v1<=PL.attic.v1+0.01;
    const pw=new THREE.Vector3((X(u0)+X(u1))/2,0.4,(Z(v0)+Z(v1))/2);g.updateMatrixWorld(true);ROOMEL.push({el,p:g.localToWorld(pw),lvl:0,north})});
  /* przekrój jak na rzucie: widoczne ściany ucięte na 1,3 m z ciemną krawędzią cięcia;
     pełna wysokość zostaje jako niewidoczna bryła rzucająca cień (słońce wpada tylko oknami) */
  const CUT=1.3,shadowM=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,shadowSide:THREE.DoubleSide});
  g.children.slice().forEach(m=>{if(m.material!==wallM&&m.material!==glassM)return;const P=m.geometry.parameters,y0=m.position.y-P.height/2,y1=m.position.y+P.height/2;
    if(m.material===glassM)m.castShadow=false; /* szyba nie rzuca cienia */
    if(y1<=CUT+0.01)return;if(m.material===wallM){const sh=m.clone();sh.material=shadowM;sh.castShadow=true;sh.receiveShadow=false;/* cienkie ściany rzucają cień środkiem grubości, żeby za nimi nie zostawała kreska światła */const gr=Math.min(P.width,P.depth);if(gr<0.2)sh.scale[P.width<P.depth?'x':'z']=0.04/gr;g.add(sh)}
    if(y0>=CUT){m.visible=false;return}
    const h=y1-y0,nh=CUT-y0;m.scale.y=nh/h;m.position.y=y0+nh/2;
    if(m.material===wallM){const cap=BX(P.width+0.002,0.03,P.depth+0.002,cutM,false);cap.position.set(m.position.x,CUT+0.015,m.position.z);g.add(cap)}});
  /* umeblowanie: różne w każdym domu (losowanie z ziarnem = kod lokalu), stonowane kolory jak na wizualizacjach */
  let seed=[...id].reduce((s,c)=>s*31+c.charCodeAt(0),7)%2147483647||1;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,pick=a=>a[Math.floor(rnd()*a.length)];
  const SOFA=[0xB9B2A6,0x6F7A6B,0x8C6E5A,0x4F5B66,0xD8D2C6,0x9A8F86],RUG=[0xD9CFC0,0xC8B9A6,0xB7BFB1,0xCFC3C9,0xE2DDD3],WD=[0xB08A60,0xC9A97F,0x8A6A4C,0xD8C4A6],ACC=[0xC4553F,0xD9B44A,0x4F7F6A,0x6D4C6A,0x6B8CA6],
    LIN=[0xF3F1EC,0xE6E0D4,0xD9DED8,0xE9DCDC],WHITE=0xF3F1EC,DARK=0x2A2C29;
  const bx=(w,h,d,c,x,y,z,ry=0)=>{const o=BX(w,h,d,MS(c));o.position.set(x,y,z);o.rotation.y=ry;o.userData.mebel=1;g.add(o);return o};
  const cyl=(r,h,c,x,y,z)=>{const o=mesh(new THREE.CylinderGeometry(r,r,h,18),MS(c));o.position.set(x,y,z);o.userData.mebel=1;g.add(o);return o};
  const plant=(x,z,s=1)=>{cyl(0.2*s,0.4*s,pick([0xCFCDC6,0x8A6A4C,0xE9E8E3]),x,0.2*s,z);const l=mesh(new THREE.IcosahedronGeometry(0.42*s,0),new THREE.MeshLambertMaterial({color:pick([0x6F8F5A,0x7F9866,0x5E7D52]),flatShading:true}));l.position.set(x,0.75*s,z);g.add(l)};
  const BEDS=PL.rooms.filter(q=>q[6]==='s'&&q[0]&&q[0]!=='Garderoba'),OFFICE=BEDS.length>=3?BEDS.filter(q=>q[0]==='Pokój').sort((p1,p2)=>p1[1]-p2[1])[0]:null;
  /* wolne dojście do drzwi: mebel (z tym, co na nim stoi) przesuwa się o najmniejszą odległość; drobiazg, dla którego nie ma miejsca, znika */
  const PRZEJ=GAPS.concat((PL.open||[]).filter(q=>q[0]==='v'&&q[3]-q[2]<1.6).map(([ax,c,p,q])=>[ax,c,(p+q)/2,q-p])).map(([ax,c,m,wd])=>{const x=ax==='u'?X(c):X(m),z=ax==='u'?Z(m):Z(c),h=wd/2-0.05,dx=ax==='u'?0.7:h,dz=ax==='u'?h:0.7;return new THREE.Box3(new THREE.Vector3(x-dx,0.1,z-dz),new THREE.Vector3(x+dx,2,z+dz))});
  const lbox=o=>{const b=new THREE.Box3();o.updateMatrix();const add=(m,M4)=>{if(m.geometry){m.geometry.computeBoundingBox();b.union(m.geometry.boundingBox.clone().applyMatrix4(M4))}m.children.forEach(c=>{c.updateMatrix();add(c,M4.clone().multiply(c.matrix))})};add(o,o.matrix);return b};
  const zwolnij=(items,[,,u0,u1,v0,v1])=>{const S0=0.03,IT=items.map(o=>({o,b:lbox(o)})).filter(q=>q.b.max.y>0.15),WL=g.children.filter(m=>m.userData.sciana&&m.visible).map(m=>lbox(m)),
      R=new THREE.Box3(new THREE.Vector3(Math.min(X(u0),X(u1))-0.01,-1,Z(v0)-0.01),new THREE.Vector3(Math.max(X(u0),X(u1))+0.01,5,Z(v1)+0.01)),shr=b=>b.clone().expandByVector(new THREE.Vector3(-S0,-S0,-S0));
    /* grupy: rzeczy, które się stykają */
    const G=[];IT.forEach(q=>{const t=G.filter(c=>c.some(p=>p.b.clone().expandByScalar(0.02).intersectsBox(q.b)));const nw=[q].concat(...t);t.forEach(c=>G.splice(G.indexOf(c),1));G.push(nw)});
    const hit=q=>PRZEJ.some(z=>z.intersectsBox(shr(q.b)));
    G.forEach(c=>{let H=c.filter(hit);if(!H.length)return;
      const vol=q=>{const v=q.b.getSize(new THREE.Vector3());return v.x*v.y*v.z};
      if(c.length>1&&H.every(q=>vol(q)<0.12)){H.forEach(q=>g.remove(q.o));return}
      const inne=G.filter(q=>q!==c).flat(),V=[];for(let i=-20;i<=20;i++)for(let j=-20;j<=20;j++)V.push([i*0.1,j*0.1]);
      V.sort((p,q)=>Math.hypot(...p)-Math.hypot(...q));
      const ok=V.find(([dx,dz])=>c.every(q=>{const b=shr(q.b).translate(new THREE.Vector3(dx,0,dz));return R.containsBox(b)&&!PRZEJ.some(z=>z.intersectsBox(b))&&!WL.some(w=>w.intersectsBox(b))&&!inne.some(p=>g.children.includes(p.o)&&p.b.intersectsBox(b))}));
      if(ok)c.forEach(q=>{q.o.position.x+=ok[0];q.o.position.z+=ok[1];q.b.translate(new THREE.Vector3(ok[0],0,ok[1]))});else{H.forEach(q=>g.remove(q.o));(g.userData.usuniete=g.userData.usuniete||[]).push(H.length)}})};
  const urzadz=ROOM=>{const[n,a,u0,u1,v0,v1,k]=ROOM,xa=Math.min(X(u0),X(u1))+0.35,xb=Math.max(X(u0),X(u1))-0.35,za=Z(v0)+0.35,zb=Z(v1)-0.35,w=xb-xa,d=zb-za,cx=(xa+xb)/2,cz=(za+zb)/2;
    if(!n){if(k==='s'&&u1-u0<1)bx((u1-u0)*sx-0.14,2.2,(v1-v0)*sz-0.5,0xD9D6CE,cx,1.1,cz+0.12);return}
    if(w<0.6||d<0.6)return;
    /* układ funkcjonalny: okna, otwarcie na kuchnię i ściany z drzwiami (przy holu, korytarzu, łazience) z rzutu */
    const R={u0,u1,v0,v1},EDGE=s=>s==='v0'?'za':s==='v1'?'zb':(s==='u0')===(dir>0)?'xa':'xb',OPP={za:'zb',zb:'za',xa:'xb',xb:'xa'};
    const ov=(a0,a1,b0,b1)=>Math.min(a1,b1)-Math.max(a0,b0);
    const nb=side=>PL.rooms.filter(q=>q!==ROOM).filter(([,,q0,q1,w0,w1])=>side==='v0'?Math.abs(w1-v0)<0.06&&ov(q0,q1,u0,u1)>0.5:side==='v1'?Math.abs(w0-v1)<0.06&&ov(q0,q1,u0,u1)>0.5:side==='u0'?Math.abs(q1-u0)<0.06&&ov(w0,w1,v0,v1)>0.5:Math.abs(q0-u1)<0.06&&ov(w0,w1,v0,v1)>0.5);
    const WIN={},DOOR={},OPEN={};['v0','v1','u0','u1'].forEach(sd=>{const ed=EDGE(sd),ext=sd==='v0'?v0<0.05:sd==='v1'?v1>PL.D-0.05:sd==='u0'?u0<0.05:u1>PL.W-0.05;
      if(ext)PL.win.forEach(([s2,a2,b2,sill=0.05,head=2.25])=>{if(s2!==sd)return;const o2=sd[0]==='v'?ov(a2,b2,u0,u1):ov(a2,b2,v0,v1);if(o2<0.3)return;if(sill<0.02&&head<2.2)DOOR[ed]=1;else WIN[ed]=Math.max(WIN[ed]||0,b2-a2)});
      nb(sd).forEach(([nn,,,,,,kk])=>{if(kk==='h'||kk==='w'||nn==='Garderoba')DOOR[ed]=1;if(kk==='l'&&k==='l')OPEN[ed]=1})});
    const F=ed=>{const al=ed==='za'||ed==='zb',span=al?w:d,dep=al?d:w;
      const pos=(r,f)=>ed==='za'?[cx+r,za+f]:ed==='zb'?[cx-r,zb-f]:ed==='xa'?[xa+f,cz-r]:[xb-f,cz+r];
      return{span,dep,rot:al?0:Math.PI/2,pos,box:(a,h,b,c,r,y,f)=>{const[x,z]=pos(r,f);return al?bx(a,h,b,c,x,y,z):bx(b,h,a,c,x,y,z)},
        sign:o=>({za:{xb:1,xa:-1},zb:{xa:1,xb:-1},xa:{za:1,zb:-1},xb:{zb:1,za:-1}})[ed][o]||0}};
    const free=ed=>!WIN[ed]&&!DOOR[ed]&&!OPEN[ed],bigWin=()=>Object.entries(WIN).sort((a,b)=>b[1]-a[1])[0]?.[0];
    if(n.startsWith('Salon')){const sc=pick(SOFA),wood=pick(WD);
      /* TV na pełnej ścianie, kanapa przodem do TV, jadalnia za kanapą przy kuchni, szezlong przy dużym oknie */
      const tvE=['za','zb','xa','xb'].filter(free).sort((a,b)=>F(b).dep-F(a).dep)[0]||'za',T=F(tvE),wE=bigWin(),sW=wE?T.sign(wE):0,kE=Object.keys(OPEN)[0],sK=kE?T.sign(kE):0;
      /* stół 0,45 m od ściany za krzesłami, między oparciem sofy a krzesłami przejście ok. 0,75 m; stół odsunięty w stronę okna, żeby nie stał w przejściu od drzwi */
      const fd=T.dep-0.93,fB=Math.max(2.6,Math.min(3.3,fd-0.83-0.75)),szz=sW!==0&&T.span>=3.2;
      /* przejście z holu w ścianie TV: strefa wypoczynku zaczyna się dopiero za nim */
      let lo=-T.span/2+(sW<0&&szz?1.05:0),hi=T.span/2-(sW>0&&szz?1.05:0);
      if(tvE==='za')(PL.open||[]).forEach(([ax,c,a2,b2])=>{if(ax!=='v'||Math.abs(c-v0)>0.03)return;const p=[X(a2)-cx,X(b2)-cx].sort((q1,q2)=>q1-q2);if(p[0]+p[1]<0)lo=Math.max(lo,p[1]+0.1);else hi=Math.min(hi,p[0]-0.1)});
      const sw=Math.min(2.4,hi-lo-0.1),rS=(lo+hi)/2;
      T.box(Math.min(1.8,sw),0.45,0.4,pick([WHITE,wood,DARK]),rS,0.22,0.22);T.box(1.25,0.72,0.05,DARK,rS,1.2,0.1);
      T.box(Math.min(T.span*0.7,2.8),0.01,Math.min(2.3,fB-0.5),pick(RUG),rS,0.08,(0.55+fB)/2);
      T.box(sw,0.42,0.9,sc,rS,0.21,fB-0.45);T.box(sw,0.45,0.2,sc,rS,0.62,fB-0.1).userData.oparcie=1;
      const chaise=rnd()<0.55&&sw>=2,sEnd=sK||(sW?-sW:1);
      if(chaise)T.box(0.9,0.42,1.5,sc,rS+sEnd*(sw/2-0.45),0.21,fB-0.9-0.6);
      const ct=rS-(chaise?sEnd*0.3:0);if(rnd()<0.5){const[x,z]=T.pos(ct,(0.45+fB-0.9)/2+0.05);cyl(0.38,0.36,wood,x,0.18,z)}else T.box(1.0,0.34,0.55,wood,ct,0.17,(0.45+fB-0.9)/2+0.05);
      if(szz){/* szezlong wzdłuż przeszklenia: oparcie od strony jadalni, widok na ogród z boku */
        const rz=sW*(T.span/2-0.45),c2=pick(LIN);T.box(0.72,0.32,1.75,c2,rz,0.16,0.55+0.88);T.box(0.72,0.36,0.42,c2,rz,0.5,0.55+1.55);T.box(0.62,0.1,0.5,pick(ACC),rz,0.37,0.55+1.2);
        const[lx,lz]=T.pos(rz-sW*0.05,0.55+1.95+0.25);cyl(0.03,1.5,DARK,lx,0.75,lz);cyl(0.18,0.2,0xF3F1EC,lx,1.55,lz)}
      else if(rnd()<0.7){const ac=pick(ACC),ra=(sW||1)*(T.span/2-0.45);T.box(0.75,0.42,0.75,ac,ra,0.21,1.1);T.box(0.14,0.4,0.75,ac,ra+(sW||1)*0.3,0.6,1.1)}
      const [dx,dz]=T.pos(sW&&tvE==='za'&&B.twin?sW*0.28:sK*0.25,fd),dt=furniture('dining');dt.position.set(dx,0,dz);dt.rotation.y=T.rot;dt.userData.jadalnia=1;dt.children.forEach(m=>m.userData.mebel=1);g.add(dt);
      {const rog=(PL.open||[]).some(q=>q[0]==='v'&&Math.abs(q[1]-v0)<0.03),[px,pz]=rog?T.pos((sW||1)*(T.span/2-0.25),T.dep-0.25):T.pos(-(sW||1)*(T.span/2-0.25),0.25);plant(px,pz,rog?0.8:1.2)}}
    else if(n==='Kuchnia'){const fr=pick([WHITE,0xD9D6CE,0x6F7A6B,0x4F5B66,0xC9A97F]),top=pick([0xE9E8E3,0x2A2C29,0xB9B7B0]);
      /* zabudowa na ścianie naprzeciw otwarcia na salon; stół jest w jadalni, więc w kuchni go nie ma */
      const kE=Object.keys(OPEN)[0],cE=kE?OPP[kE]:(w>=d?'za':'xa'),K=F(cE);
      let kl=-K.span/2,kh=K.span/2;if(cE==='za'||cE==='zb')(PL.doors||[]).forEach(([ax,c,m,wd=0.9])=>{if(ax!=='v'||Math.abs(c-(cE==='za'?v0:v1))>0.03||m<u0||m>u1)return;
        const q=(cE==='za'?1:-1)*(X(m)-cx),h=wd/2+0.05;if(q<0)kl=Math.max(kl,q+h);else kh=Math.min(kh,q-h)});
      const KS=kh-kl,kc=(kl+kh)/2;
      K.box(KS,0.9,0.62,fr,kc,0.45,0.31);K.box(KS,0.04,0.64,top,kc,0.92,0.32);
      K.box(0.66,2.05,0.66,pick([WHITE,0xB9B7B0]),kl+0.33,1.02,0.33);K.box(KS-0.7,0.7,0.35,fr,kc+0.35,1.85,0.18);
      K.box(0.6,0.02,0.5,DARK,kc+KS*0.22,0.95,0.32);K.box(0.5,0.03,0.4,0x9FA3A0,kc-KS*0.05,0.95,0.32);
      if(K.dep>=2.5){const iw=Math.min(1.8,KS-1.2);K.box(iw,0.92,0.85,fr,kc+0.2,0.46,0.62+1.05+0.42);K.box(iw+0.04,0.04,0.9,top,kc+0.2,0.94,0.62+1.05+0.42)}
      else if(kE&&K.span>4){const wE=bigWin(),sg=wE?K.sign(wE):1,L=3.0;K.box(L,0.92,0.75,fr,sg*(K.span/2-L/2),0.46,K.dep-0.05);K.box(L+0.04,0.04,0.8,top,sg*(K.span/2-L/2),0.94,K.dep-0.05)}}
    else if(ROOM===OFFICE){const wood=pick(WD),wE=bigWin();
      /* gabinet (najmniejszy pokój, gdy w domu są co najmniej 3 pokoje): biurko pod oknem, krzesło, regał na pełnej ścianie, fotel */
      const D=F(wE||['za','zb','xa','xb'].find(free)||'za'),dw2=Math.min(1.6,D.span-0.4);
      D.box(dw2,0.04,0.7,wood,0,0.74,0.4);[-1,1].forEach(sg=>D.box(0.05,0.72,0.66,DARK,sg*(dw2/2-0.05),0.36,0.4));
      D.box(0.55,0.32,0.03,DARK,0.15,1.0,0.25);D.box(0.5,0.45,0.5,pick(ACC),0,0.25,1.05);D.box(0.5,0.5,0.08,pick(ACC),0,0.72,1.3);
      const sh=['za','zb','xa','xb'].filter(ed=>free(ed)&&D.sign(ed)!==0);if(sh.length){const S=F(sh[0]),L=Math.min(2.0,S.span-1.0);const rs=S.sign(OPP[Object.keys(WIN)[0]]||'za')*(S.span/2-L/2-0.05)||0;S.box(L,2.0,0.35,pick([WHITE,wood,0xD9D6CE]),rs,1.0,0.18);
        [0.45,0.85,1.25,1.65].forEach((y,i)=>S.box(L*0.8,0.24,0.24,pick([0xC4553F,0x4F5B66,0xD9B44A,0x6F7A6B,0xE9E8E3]),rs+(i%2?0.08:-0.08),y+0.12,0.27))}
      if(D.dep>=3.2){const ac=pick(SOFA);D.box(0.75,0.42,0.75,ac,-(D.span/2-0.5),0.21,D.dep-0.5);D.box(0.75,0.4,0.14,ac,-(D.span/2-0.5),0.6,D.dep-0.15)}
      D.box(Math.min(1.6,D.span-0.6),0.01,1.2,pick(RUG),0,0.08,0.9)}
    else if(k==='s'&&n!=='Garderoba'){const big=(a||w*d)>11||n==='Sypialnia',bw=big?1.6:0.95,bl=2.05,lin=pick(LIN),wood=pick(WD),hasG=PL.rooms.some(q=>q[0]==='Garderoba');
      /* wezgłowie na ścianie bez okna i bez drzwi (najlepiej naprzeciw okna); szafa tylko przy ścianie bez drzwi */
      const wE=bigWin(),cand=['za','zb','xa','xb'].filter(ed=>!WIN[ed]&&!DOOR[ed]&&F(ed).dep>=bl+0.7&&F(ed).span>=bw+0.2);
      const hE=(wE&&cand.includes(OPP[wE]))?OPP[wE]:cand[0]||(wE?OPP[wE]:'za'),H=F(hE),sWin=wE?H.sign(wE):0;
      const sideFree=sg=>{const ed=['za','zb','xa','xb'].find(e2=>H.sign(e2)===sg);return ed&&!DOOR[ed]&&!WIN[ed]};
      const rB=big?0:(sideFree(-1)?-(H.span/2-bw/2):sideFree(1)?H.span/2-bw/2:0);
      H.box(bw+0.6,0.01,bl+0.4,pick(RUG),rB,0.08,bl/2+0.2);H.box(bw,0.42,bl,lin,rB,0.21,bl/2+0.03);H.box(bw,0.9,0.08,wood,rB,0.45,0.04);H.box(bw*0.9,0.12,0.5,pick(ACC),rB,0.48,bl-0.25);
      if(big)[-1,1].forEach(sg=>{if(Math.abs(rB+sg*(bw/2+0.25))+0.2<=H.span/2+0.1)H.box(0.42,0.5,0.4,wood,rB+sg*(bw/2+0.25),0.25,0.22)});
      /* biurko pod oknem w pokoju */
      if(!big&&wE===OPP[hE]){const rd=rB<0?H.span/2-0.65:rB>0?-(H.span/2-0.65):0,dw2=Math.min(1.2,H.span-0.2);if(H.dep-0.6>bl+0.15||Math.abs(rd-rB)>bw/2+0.6){H.box(dw2,0.75,0.6,wood,rd,0.37,H.dep-0.3);H.box(0.45,0.45,0.45,pick(ACC),rd,0.23,H.dep-0.85)}}
      /* szafa: na ścianie wezgłowia obok łóżka albo na wolnej ścianie bocznej za stopami łóżka; nigdy przy drzwiach */
      if(!(n==='Sypialnia'&&hasG)){const room2=H.span-(Math.abs(rB)+bw/2)-(big?0.5:0.1),sg=rB<0?1:rB>0?-1:(sideFree(1)?1:-1);
        if(!big&&room2>=0.8&&H.dep>=1.2){const ww=Math.min(1.4,room2-0.05);H.box(ww,2.2,0.6,pick([WHITE,0xD9D6CE,wood]),sg*(H.span/2-ww/2),1.1,0.3)}
        else if(sideFree(sg)&&H.dep-bl-0.15>=0.8){const L=Math.min(2.2,H.dep-bl-0.15);H.box(0.6,2.2,L,pick([WHITE,0xD9D6CE,wood]),sg*(H.span/2-0.3),1.1,bl+0.15+L/2)}}
      if(rnd()<0.5){const[px,pz]=H.pos(-(sWin||1)*(H.span/2-0.25),0.25);if(!big)plant(px,pz,0.7)}}
    else if(n==='Garderoba'){bx(0.5,2.2,d,0xD9D6CE,xa+0.25,1.1,cz);if(w>1.2)bx(0.5,2.2,d,0xD9D6CE,xb-0.25,1.1,cz)}
    else if(n==='Łazienka'||n==='WC'){const tile=pick([0xE9E8E3,0xCFCDC6,0xB7BFB1]);
      if(n==='Łazienka'){if((a||w*d)>6&&rnd()<0.7)bx(Math.min(w,1.7)-0.05,0.55,0.75,WHITE,cx,0.28,za+0.38);
        else{bx(0.9,0.04,0.9,tile,xa+0.45,0.06,za+0.45);bx(0.02,2.0,0.9,0xBFD3DA,xa+0.9,1.0,za+0.45)}
        bx(0.9,0.5,0.45,pick(WD),xb-0.5,0.7,zb-0.25);bx(0.5,0.5,0.03,0xD7E2E6,xb-0.5,1.4,zb-0.03)}
      bx(0.38,0.42,0.55,WHITE,cx,0.21,zb-0.3);bx(0.38,0.35,0.15,WHITE,cx,0.55,zb-0.08);if(n==='WC')bx(0.4,0.12,0.3,WHITE,xa+0.2,0.85,cz)}
    else if(n==='Wiatrołap'){/* szafa na ścianie bocznej bez okna i drzwi, ławka naprzeciw */
      const cand=['xa','xb','za','zb'].filter(free);if(cand.length){const S=F(cand[0]);S.box(Math.min(S.span-0.2,2.0),2.2,0.55,pick([WHITE,0xD9D6CE]),0,1.1,0.28);
        const o2=OPP[cand[0]];if(S.dep>=1.7&&free(o2)){const S2=F(o2);S2.box(1.0,0.45,0.4,pick(WD),0,0.22,0.2)}}}
    else if(n==='Hall'&&w>=1.0){const cand=['xa','xb','za','zb'].filter(free);if(cand.length){const S=F(cand[0]);S.box(Math.min(S.span*0.6,1.6),2.2,0.45,pick([WHITE,0xD9D6CE]),0,1.1,0.23)}}
    else if(n==='Komunikacja'){bx(0.35,0.8,1.2,pick(WD),xa+0.18,0.4,cz);plant(xa+0.25,za+0.3,0.7)}
    else if(k==='t'&&n!=='Garaż'){bx(0.5,1.9,d*0.8,0xD9D6CE,xa+0.25,0.95,cz);if(n.startsWith('Pom')){bx(0.6,0.85,0.6,WHITE,xb-0.3,0.42,zb-0.3);bx(0.55,1.8,0.55,WHITE,xb-0.3,0.9,za+0.3)}}
  };
  /* meble budynków 1 oraz 3, 4 i 6 dokładnie z rzutu; wymiary w metrach: u od osi ściany między lokalami, v od lica ściany ogrodowej */
  const m1=(u0,u1,v0,v1,y0,y1,c)=>bx(u1-u0,y1-y0,v1-v0,c,(X(u0)+X(u1))/2,(y0+y1)/2,Z((v0+v1)/2)),okr=(u,v,r,y0,y1,c,k=1)=>{const o=cyl(r,y1-y0,c,X(u),(y0+y1)/2,Z(v));o.scale.z=k;return o},
    szafa1=(...q)=>m1(...q,0.05,2.2,pick([WHITE,0xD9D6CE,0xD8C4A6])),
    lozko1=(u0,u1,v0,v1)=>{m1(u0,u1,v0,v1,0.05,0.3,pick(WD));m1(u0+0.03,u1-0.03,v0+0.05,v1-0.03,0.3,0.48,pick(LIN));m1(u0+0.15,u1-0.15,v0+0.08,v0+0.45,0.48,0.58,WHITE);m1(u0+0.02,u1-0.02,v1-0.8,v1-0.02,0.48,0.51,pick(ACC))},
    biurko1=(u0,u1,v0,v1)=>{const c=pick(WD);m1(u0,u1,v0,v1,0.71,0.75,c);[[u0,v0],[u1-0.05,v0],[u0,v1-0.05],[u1-0.05,v1-0.05]].forEach(([u,v])=>m1(u,u+0.05,v,v+0.05,0.05,0.71,DARK))},
    wc1=(u,v)=>{okr(u,v+0.24,0.18,0.08,0.42,WHITE,1.35);okr(u,v+0.24,0.185,0.42,0.45,0xDFDED8,1.35)},
    umyw1=(u0,u1,v)=>{m1(u0,u1,v,v+0.43,0.45,0.8,pick(WD));m1(u0,u1,v,v+0.43,0.8,0.87,WHITE);okr((u0+u1)/2,v+0.24,0.15,0.87,0.88,0xCFD6D8);m1(u0,u1,v,v+0.02,1.0,1.28,0xD7E2E6)},
    /* mebel z klocków obrócony wg rzutu: q = kierunek oparcia; klocek = [szer., wys., gł., x, y, z, kolor] */
    zestaw1=(u,v,q,L)=>{const K=new THREE.Group();L.forEach(([x,y,z,px,py,pz,c])=>{const o=bx(x,y,z,c,0,0,0);g.remove(o);o.position.set(px,py,pz);K.add(o)});
      K.position.set(X(u),0,Z(v));K.rotation.y=Math.atan2(X(u+Math.sin(q))-X(u),Z(v+Math.cos(q))-Z(v));g.add(K)},
    krz1=(u,v,q)=>zestaw1(u,v,q,[[0.44,0.05,0.42,0,0.45,0,DARK],[0.44,0.42,0.04,0,0.68,0.2,DARK],...[[-0.19,-0.18],[0.19,-0.18],[-0.19,0.18],[0.19,0.18]].map(([x,z])=>[0.04,0.38,0.04,x,0.24,z,DARK])]),
    /* hoker: cztery nogi, podnóżek, siedzisko i oparcie */
    hoker1=(u,v,c,q=Math.PI/2)=>zestaw1(u,v,q,[...[-0.15,0.15].flatMap(x=>[[0.04,0.57,0.04,x,0.335,-0.12,DARK],[0.04,0.93,0.04,x,0.515,0.18,DARK]]),[0.26,0.03,0.04,0,0.275,-0.12,DARK],[0.26,0.03,0.04,0,0.275,0.18,DARK],[0.38,0.07,0.38,0,0.655,0.03,c],[0.38,0.2,0.04,0,0.9,0.2,c]]),
    /* łóżko w poprzek: k = strona poduszki (1 = większe u) */
    lozkoP=(u0,u1,v0,v1,k)=>{const p=k>0?u1:u0,m2=(a,b,c0,c1,y0,y1,c)=>m1(Math.min(p-k*a,p-k*b),Math.max(p-k*a,p-k*b),c0,c1,y0,y1,c);m1(u0,u1,v0,v1,0.05,0.3,pick(WD));m1(u0+0.03,u1-0.03,v0+0.03,v1-0.03,0.3,0.48,pick(LIN));m2(0.08,0.45,v0+0.12,v1-0.12,0.48,0.58,WHITE);m2(u1-u0-0.8,u1-u0-0.02,v0+0.02,v1-0.02,0.48,0.51,pick(ACC))},
    /* fotel biurowy: siedzisko i oparcie w jednym kolorze, podłokietniki, podstawa na czterech kółkach */
    fotel1=(u,v,q=Math.PI)=>{const c=pick(ACC);zestaw1(u,v,q,[[0.5,0.09,0.48,0,0.49,0,c],[0.46,0.52,0.07,0,0.82,0.24,c],[0.12,0.16,0.04,0,0.53,0.26,DARK],[0.07,0.3,0.07,0,0.3,0,DARK],[0.58,0.05,0.07,0,0.14,0,DARK],[0.07,0.05,0.58,0,0.14,0,DARK],
      ...[-1,1].flatMap(k=>[[0.05,0.04,0.3,k*0.27,0.7,0.02,DARK],[0.04,0.22,0.05,k*0.27,0.59,0.06,DARK],[0.07,0.07,0.07,k*0.27,0.09,0,DARK],[0.07,0.07,0.07,0,0.09,k*0.27,DARK]])])},
    RZUT={1:{
     'Sypialnia@0':()=>{const c=pick(WD);m1(5.64,7.66,1.2,2.97,0.05,0.3,c);m1(5.66,7.6,1.23,2.94,0.3,0.5,pick(LIN));m1(7.6,7.67,1.15,3.02,0.05,1.05,c);[1.32,2.13].forEach(v=>m1(7.1,7.55,v,v+0.7,0.5,0.62,WHITE));m1(5.66,6.3,1.22,2.95,0.5,0.53,pick(ACC));m1(7.27,7.67,0.6,1.13,0.05,0.5,c);m1(7.27,7.67,3.04,3.44,0.05,0.5,c)},
     'Garderoba@0':()=>szafa1(3.29,3.78,0.38,3.12),
     'Pokój@0':()=>{lozko1(2.26,3.14,0.38,2.34);biurko1(0.14,0.92,0.38,1.94);fotel1(1.2,1.25,Math.PI/2);szafa1(0.14,0.72,2.4,4.26)},
     'Pokój@4.33':()=>{lozko1(6.75,7.64,4.44,6.4);szafa1(4.78,6.6,4.42,5.02);biurko1(4.8,6.5,7.33,8.13);fotel1(5.7,7.05)},
     /* łazienka z wanną: miska przy drzwiach, umywalka, wanna wzdłuż ściany między lokalami */
     'Łazienka@4.33':()=>{m1(2.27,2.78,4.4,4.53,0.05,1.1,0xCFCDC6);wc1(2.52,4.53);umyw1(1.33,1.88,4.4);
       m1(0.2,1.03,4.47,6.29,0.05,0.5,WHITE);okr(0.615,5.38,0.33,0.5,0.51,0xCFE0E4,2.4);okr(0.24,5.38,0.02,0.5,0.62,0x9FA3A0)},
     /* łazienka z prysznicem: umywalka, miska na stelażu, prysznic za szybą */
     'Łazienka@6.45':()=>{umyw1(2.27,2.81,6.51);m1(1.05,2.11,6.51,6.68,0.05,1.15,0xE9E8E3);wc1(1.52,6.68);
       m1(0.13,1.01,6.51,8.13,0.07,0.09,0xCFCDC6);m1(0.2,0.94,6.58,6.64,0.09,0.1,0x7E8386);const sz1=m1(1.01,1.03,6.51,7.5,0.08,2.0,0xBFD3DA);sz1.material=glassM;m1(0.13,0.16,6.9,6.93,0.7,1.25,0x9FA3A0)},
     /* salon: telewizor na ścianie pokoju, narożnik z szezlongiem przy oknie, za nim stół na sześć osób */
     'Salon + jadalnia@8.22':()=>{const sc=pick(SOFA),wd=pick(WD),wt=pick(WD),d=pick(ACC);m1(4.95,7.05,8.36,8.72,0.05,0.42,pick([WHITE,wd]));m1(5.2,6.75,8.36,8.41,0.75,1.28,DARK);
       m1(4.75,7.2,9.05,11.0,0.07,0.085,pick(RUG));m1(5.28,6.09,9.42,10.22,0.07,0.38,wd);
       m1(4.67,7.55,10.45,11.35,0.07,0.42,sc);m1(4.67,7.55,11.12,11.35,0.42,0.8,sc);m1(6.6,7.55,9.8,10.45,0.07,0.42,sc);m1(7.36,7.55,9.95,11.12,0.42,0.68,sc);m1(4.67,4.85,10.55,11.12,0.42,0.62,sc);
       [[4.95,0],[6.1,1],[6.9,0]].forEach(([u,k])=>m1(u,u+0.42,10.98,11.13,0.42,0.76,k?WHITE:d));
       m1(4.76,6.85,12.33,13.33,0.71,0.76,wt);[[4.82,12.39],[6.73,12.39],[4.82,13.21],[6.73,13.21]].forEach(([u,v])=>m1(u,u+0.06,v,v+0.06,0.05,0.71,DARK));
       [4.96,5.59,6.22].forEach(u=>{m1(u,u+0.44,11.98,12.4,0.05,0.47,DARK);m1(u,u+0.44,11.92,11.98,0.05,0.88,DARK);m1(u,u+0.44,13.26,13.66,0.05,0.47,DARK);m1(u,u+0.44,13.66,13.72,0.05,0.88,DARK)});plant(X(7.3),Z(13.8),0.9)},
     /* kuchnia: wyspa z trzema hokerami, blat w L, płyta przy ścianie między lokalami, zlew przy spiżarce, lodówka na końcu */
     'Kuchnia@8.22':()=>{const fr=pick([WHITE,0xD9D6CE,0x6F7A6B,0x4F5B66]),top=pick([0xE9E8E3,0x2A2C29]);m1(2.2,2.94,8.38,10.3,0.05,0.88,fr);m1(2.17,2.97,8.35,10.33,0.88,0.92,top);
       const hk=pick([0x5B4632,0x6E4F35]);[8.72,9.35,9.98].forEach(v=>hoker1(3.14,v,hk));
       m1(0.14,0.7,8.36,12.38,0.05,0.88,fr);m1(0.14,0.72,8.35,12.39,0.88,0.92,top);m1(0.14,0.48,8.36,10.3,1.45,2.15,fr);m1(0.2,0.66,10.6,11.17,0.92,0.93,DARK);
       m1(0.7,2.7,11.84,12.39,0.05,0.88,fr);m1(0.7,2.7,11.82,12.39,0.88,0.92,top);m1(0.95,1.5,11.92,12.3,0.92,0.93,0x9FA3A0);m1(2.71,3.29,11.82,12.39,0.05,2.05,0xCFD2D2)},
     'Spiżarka@12.45':()=>{okr(2.88,12.83,0.25,0.05,1.7,WHITE);m1(0.14,2.6,12.53,13.13,0.05,2.0,0xD9D6CE)},
     'Wiatrołap@14.25':()=>{szafa1(4.98,7.65,14.33,14.89);szafa1(3.31,3.9,14.7,16.15);okr(7.28,15.75,0.24,0.05,0.45,pick(ACC))}},
     3:{
     'Pokój@0':()=>{lozko1(6.25,7.13,0.38,2.35);biurko1(5.15,7.13,3.39,4.17);fotel1(6.46,3.12);szafa1(3.8,4.38,0.38,3.04)},
     'Sypialnia@0':()=>{const c=pick(WD);m1(0.2,2.12,1.19,2.99,0.05,0.3,c);m1(0.22,2.1,1.22,2.96,0.3,0.5,pick(LIN));m1(0.13,0.2,1.14,3.04,0.05,1.05,c);[1.31,2.14].forEach(v=>m1(0.25,0.7,v,v+0.7,0.5,0.62,WHITE));m1(1.46,2.1,1.21,2.97,0.5,0.53,pick(ACC));
       m1(0.13,0.52,0.76,1.13,0.05,0.5,c);m1(0.13,0.52,3.05,3.42,0.05,0.5,c);szafa1(3.07,3.65,0.38,3.04)},
     'Gabinet@4.24':()=>{lozko1(6.25,7.13,4.32,6.29);szafa1(4.4,5.8,4.32,4.8);biurko1(4.52,6.22,7.25,8.03);fotel1(5.42,6.98)},
     'Łazienka@4.24':()=>{m1(2.12,2.63,4.31,4.44,0.05,1.1,0xCFCDC6);wc1(2.37,4.44);umyw1(1.27,1.78,4.31);
       m1(0.14,0.94,4.34,6.0,0.05,0.5,WHITE);okr(0.54,5.17,0.31,0.5,0.51,0xCFE0E4,2.4);okr(0.2,5.17,0.02,0.5,0.62,0x9FA3A0)},
     /* salon: szafka RTV, kanapa oparciem do jadalni, owalny stół na sześć osób */
     'Salon + jadalnia@8.15':()=>{const sc=pick(SOFA),wt=pick(WD),ac=pick(ACC);m1(4.42,7.12,8.27,8.65,0.05,0.42,pick([WHITE,wt]));m1(4.95,6.63,8.27,8.32,0.75,1.28,DARK);
       m1(4.75,7.0,8.95,10.7,0.07,0.085,pick(RUG));m1(4.93,6.82,9.87,10.6,0.07,0.42,sc);m1(4.93,6.82,10.4,10.6,0.42,0.8,sc);[4.93,6.66].forEach(u=>m1(u,u+0.16,9.87,10.4,0.42,0.6,sc));[[5.13,0],[6.2,1]].forEach(([u,k])=>m1(u,u+0.42,10.26,10.4,0.42,0.76,k?WHITE:ac));
       okr(5.9,12.53,0.5,0.71,0.76,wt,1.22);okr(5.9,12.53,0.07,0.09,0.71,DARK);okr(5.9,12.53,0.28,0.05,0.09,DARK);
       [[5.9,11.8,Math.PI],[5.9,13.26,0],[6.42,12.14,2.2],[5.38,12.14,-2.2],[6.42,12.92,0.94],[5.38,12.92,-0.94]].forEach(q=>krz1(...q))},
     'Kuchnia@8.15':()=>{const fr=pick([WHITE,0xD9D6CE,0x6F7A6B,0x4F5B66]),top=pick([0xE9E8E3,0x2A2C29]),hk=pick([0x5B4632,0x6E4F35]);m1(1.95,2.7,8.28,10.19,0.05,0.88,fr);m1(1.92,2.73,8.27,10.22,0.88,0.92,top);[8.6,9.24,9.88].forEach(v=>hoker1(2.9,v,hk));
       m1(0.14,0.7,8.28,12.31,0.05,0.88,fr);m1(0.14,0.72,8.27,12.32,0.88,0.92,top);m1(0.14,0.48,8.28,10.2,1.45,2.15,fr);m1(0.2,0.66,10.5,11.07,0.92,0.93,DARK);
       m1(0.7,2.72,11.77,12.32,0.05,0.88,fr);m1(0.7,2.72,11.75,12.32,0.88,0.92,top);m1(1.02,1.57,11.85,12.23,0.92,0.93,0x9FA3A0);m1(2.73,3.31,11.74,12.32,0.05,2.05,0xCFD2D2)},
     'Spiżarka@12.38':()=>{okr(2.92,12.74,0.25,0.05,1.7,WHITE);m1(0.14,2.62,12.44,13.03,0.05,2.0,0xD9D6CE)},
     'Wiatrołap@14.15':()=>{szafa1(4.99,7.12,14.23,14.83);szafa1(3.38,3.92,14.23,16.03);okr(6.79,15.66,0.24,0.05,0.45,pick(ACC))}},
     /* domy 5 i 7: rzuty parteru dz. 207/11 i 207/13 (takie same) */
     5:{
     'Sypialnia@0':()=>{const c=pick(WD);m1(0.42,2.35,1.16,2.97,0.05,0.3,c);m1(0.44,2.33,1.19,2.94,0.3,0.5,pick(LIN));m1(0.36,0.42,1.1,3.03,0.05,1.05,c);[1.28,2.11].forEach(v=>m1(0.48,0.92,v,v+0.7,0.5,0.62,WHITE));m1(1.65,2.34,1.18,2.95,0.5,0.53,pick(ACC));
       m1(0.36,0.75,0.72,1.07,0.05,0.5,c);m1(0.36,0.75,3.06,3.42,0.05,0.5,c);szafa1(0.38,5.6,3.78,4.37)},
     '@2.6':()=>{},'Komunikacja@2.6':()=>{},
     'Łazienka@0':()=>{m1(4.6,5.45,0.34,0.47,0.05,1.1,0xCFCDC6);wc1(5.05,0.47);m1(4.6,6.1,2.08,2.52,0.45,0.8,pick(WD));m1(4.6,6.1,2.08,2.52,0.8,0.87,WHITE);okr(5.36,2.28,0.17,0.87,0.88,0xCFD6D8);m1(4.75,5.97,2.5,2.53,1.0,1.28,0xD7E2E6);
       m1(6.22,7.06,0.66,2.42,0.05,0.5,WHITE);okr(6.64,1.54,0.33,0.5,0.51,0xCFE0E4,2.4);okr(7.02,1.54,0.02,0.5,0.62,0x9FA3A0)},
     'Pokój@0':()=>{szafa1(7.23,7.82,0.38,2.33);m1(9.88,10.63,0.38,2.05,0.71,0.75,pick(WD));[[9.88,0.38],[9.88,2.0],[10.58,0.38],[10.58,2.0]].forEach(([u,v])=>m1(u,u+0.05,v,v+0.05,0.05,0.71,DARK));fotel1(9.6,1.2,-Math.PI/2);lozkoP(8.67,10.63,2.86,3.7,1)},
     'Pokój@3.8':()=>{szafa1(7.24,8.93,3.88,4.47);biurko1(8.97,10.63,3.88,4.62);fotel1(9.75,4.9,0);lozkoP(7.24,9.23,6.32,7.16,-1)},
     'Pokój@7.25':()=>{szafa1(7.24,8.93,7.34,7.93);biurko1(8.97,10.63,7.34,8.08);fotel1(9.75,8.36,0);lozkoP(7.24,9.23,9.77,10.61,-1)},
     /* łazienka: pralka, suszarka, miska, prysznic, blat z dwiema umywalkami */
     'Łazienka@10.7':()=>{[[7.26,7.82],[7.86,8.42]].forEach(([a,b])=>{m1(a,b,10.79,11.37,0.05,0.9,WHITE);m1(a+0.1,b-0.1,11.37,11.385,0.28,0.64,0x6E7376)});m1(8.82,9.34,10.79,10.92,0.05,1.1,0xCFCDC6);wc1(9.08,10.92);
       m1(9.75,10.65,10.79,11.66,0.07,0.09,0xCFCDC6);m1(9.85,10.55,10.86,10.92,0.09,0.1,0x7E8386);const sz1=m1(9.73,9.75,10.79,11.66,0.08,2.0,0xBFD3DA);sz1.material=glassM;
       m1(7.63,9.45,12.3,12.74,0.45,0.8,pick(WD));m1(7.63,9.45,12.3,12.74,0.8,0.87,WHITE);[8.12,8.95].forEach(u=>{okr(u,12.5,0.16,0.87,0.88,0xCFD6D8);m1(u-0.27,u+0.27,12.71,12.74,1.0,1.28,0xD7E2E6)})},
     /* salon: narożnik przy ścianie od tarasu, telewizor naprzeciw, stół na osiem osób */
     'Salon + jadalnia@4.45':()=>{const sc=pick(SOFA),wt=pick(WD),d=pick(ACC);m1(5.2,5.62,4.6,6.76,0.05,0.42,pick([WHITE,wt]));m1(5.57,5.63,4.9,6.55,0.75,1.28,DARK);
       m1(1.0,3.6,4.75,7.05,0.07,0.085,pick(RUG));m1(0.62,1.42,4.62,7.02,0.07,0.42,sc);m1(0.62,0.85,4.62,7.02,0.42,0.8,sc);m1(1.42,1.97,4.62,5.5,0.07,0.42,sc);m1(0.85,1.9,4.62,4.8,0.42,0.68,sc);m1(0.85,1.42,6.84,7.02,0.42,0.62,sc);[[4.95,0],[5.7,1],[6.3,0]].forEach(([v,k])=>m1(0.85,1.0,v,v+0.42,0.42,0.76,k?WHITE:d));
       m1(1.95,2.6,5.87,6.53,0.085,0.38,wt);
       m1(1.33,4.06,7.82,8.84,0.71,0.76,wt);[[1.4,7.88],[3.93,7.88],[1.4,8.72],[3.93,8.72]].forEach(([u,v])=>m1(u,u+0.06,v,v+0.06,0.05,0.71,DARK));[1.76,2.38,3.0,3.62].forEach(u=>{krz1(u,7.72,Math.PI);krz1(u,8.94,0)});
       m1(5.03,5.62,7.82,11.04,0.05,0.85,pick([WHITE,0xD9D6CE,wt]))},
     /* kuchnia: wyspa ze zlewem i trzema hokerami, zabudowa z płytą i lodówką przy spiżarce */
     'Kuchnia@10.1':()=>{const fr=pick([WHITE,0xD9D6CE,0x6F7A6B,0x4F5B66]),top=pick([0xE9E8E3,0x2A2C29]),hk=pick([0x5B4632,0x6E4F35]);m1(0.38,3.97,10.2,11.05,0.05,0.88,fr);m1(0.36,4.0,10.12,11.08,0.88,0.92,top);m1(2.55,3.4,10.56,10.98,0.92,0.93,0x9FA3A0);[1.37,2.08,2.79].forEach(u=>hoker1(u,10.0,hk,Math.PI));
       m1(1.85,4.98,12.18,12.77,0.05,0.88,fr);m1(1.83,4.98,12.16,12.77,0.88,0.92,top);m1(2.91,3.48,12.24,12.7,0.92,0.93,DARK);m1(1.85,4.98,12.43,12.77,1.45,2.15,fr);m1(4.99,5.6,12.16,12.77,0.05,2.05,0xCFD2D2)},
     'Spiżarka@12.85':()=>m1(0.36,0.86,12.95,14.84,0.05,2.0,0xD9D6CE),
     'Pom. tech.@12.85':()=>{okr(2.42,13.25,0.28,0.05,1.75,WHITE);m1(2.8,3.35,12.93,13.3,0.6,1.5,0xD9D6CE)},
     'Wiatrołap@12.85':()=>{szafa1(7.05,10.05,12.93,13.5);szafa1(10.12,10.65,12.95,14.84)}}};
  PL.rooms.forEach(ROOM=>{const i0=g.children.length,wg=PL.rzut&&RZUT[PL.rzut][ROOM[0]+'@'+ROOM[4]];if(wg){wg();return}urzadz(ROOM);zwolnij(g.children.slice(i0),ROOM)});
  /* garaż: brama (ucięta jak ściany), regał przy ścianie domu; po jednym aucie tylko w 2A i w domu 5, bo tam podjazd jest pusty */
  {const bw2=2*BP*sx,zb=Z(VB),br=BX(bw2,CUT,0.05,MS(C.door));br.position.set(X(BU),CUT/2,zb+0.03);const kr=BX(bw2,0.03,0.052,cutM,false);kr.position.set(X(BU),CUT+0.015,zb+0.03);
   const cb=BX(bw2,2.25-CUT,0.05,hideM);cb.receiveShadow=false;cb.position.set(X(BU),(2.25+CUT)/2,zb+0.03);g.add(br,kr,cb);g.userData.brama=br;
   const st=box(0,GU,PL.D,VE,GH,GH+0.1,hideM);st.receiveShadow=false;
   const zt=Z(B.twin?PL.rooms.find(q=>q[0]==='Garaż')[4]:PL.D);if(B.twin)bx(1.5,1.2,0.4,0xD9D6CE,X(1.12/sx),0.6,zt+0.28);
   const kol={'2A':0x2F4A6B,'Dom 5':0xB9B7B0}[id];if(kol){const c=car(kol);c.rotation.y=Math.PI/2;c.position.set(X((B.twin?1.74:1.95)/sx),0.11,(zt+zb)/2+(B.twin?0.45:0.1));c.userData.wGarazu=1;g.add(c)}}
  /* poddasze (budynki 3, 4 i 6): strop, pokoje, schody */
  let att=null;
  if(PL.attic){const A=PL.attic,[s0,s1,sv0,sv1]=A.s,woodM=MS(0xCDB08A),ag=new THREE.Group();g.add(ag);att=ag;
    const add=(u0,u1,v0,v1,y0,y1,m,cast)=>{const o=box(u0,u1,v0,v1,y0,y1,m,cast);g.remove(o);ag.add(o);return o};
    /* strop z otworem na schody: spocznik górny między końcem biegu a drzwiami na strych */
    add(0,PL.W,0,sv0,A.y-0.22,A.y,woodM);add(A.st,PL.W,sv0,A.v1,A.y-0.22,A.y,woodM);
    /* podłogi pokoi (do podpisów po najechaniu) i ściany ucięte na 1,3 m, czyli tam, gdzie przy ścianie bocznej zaczyna się skos */
    A.pok.forEach(([n,a,k,F])=>{const nr=ROOMEL.length,[u0,u1,v0,v1]=F[0];F.forEach(([p,q,t,w])=>{add(p,q,t,w,A.y,A.y+0.02,MS(FLOOR[k]),false).userData.room=nr});
      const el=document.createElement('div');el.className='room room--att';el.innerHTML=`${n}<span>${String(a.toFixed(2)).replace('.',',')} m²</span>`;labels.appendChild(el);
      g.updateMatrixWorld(true);ROOMEL.push({el,p:g.localToWorld(new THREE.Vector3(X((u0+u1)/2),A.y+0.4,Z((v0+v1)/2))),lvl:1,north:false})});
    const wl=(u0,u1,v0,v1)=>{add(u0,u1,v0,v1,A.y,A.y+1.3,wallM);add(u0,u1,v0,v1,A.y+1.3,A.y+1.33,cutM)};
    wl(0,PL.W,0,0.34);wl(PL.W-0.34,PL.W,0.34,A.v1-0.1);wl(0,0.12,0.34,A.v1-0.1);wl(0,PL.W,A.v1-0.1,A.v1+0.1);A.sc.forEach(q=>wl(...q));
    /* ściany klatki schodowej między parterem a poddaszem oraz niewidoczne osłony, żeby słońce nie przeciekało pod ścianami zewnętrznymi */
    add(0,0.12,sv0,A.v1,CUT,A.y,wallM);add(0,A.st,A.v1-0.1,A.v1+0.1,CUT,A.y,wallM);
    {const osl=hideM.clone();osl.shadowSide=THREE.FrontSide;[[PL.W-0.3,PL.W,0,A.v1],[-0.35,0.1,0,A.v1],[0,PL.W,0,0.3]].forEach(q=>{add(...q,A.y-0.2,A.y+1.3,osl).receiveShadow=false})}
    /* schody wg rzutu (17 × 18,35 × 27 cm): 6 stopni wzdłuż kuchni do spocznika +1,10 przy ścianie wspólnej, 11 stopni z powrotem na poddasze */
    const n=17,n1=6,rise=A.y/n,tr=0.27/sx,stM=MS(0xBF9E74),FW=0.9/sz,uLand=1.07,uS=uLand+(n1-1)*tr,vA=sv1-0.1/sz-FW,vB=sv1-0.1/sz,vC=sv0+0.05/sz,vD=vC+FW;
    const step=(u0,u1,v0,v1,y,front)=>{const o=box(u0,u1,v0,v1,y-0.05,y,woodM),r=box(front-0.03/sx,front+0.03/sx,v0,v1,y-rise,y-0.05,stM);if(y>CUT+0.01){g.remove(o);ag.add(o);g.remove(r);ag.add(r)}};
    for(let i=0;i<n1-1;i++){const y=(i+1)*rise,u1=uS-i*tr,u0=u1-tr*1.05;step(u0,u1,vA,vB,y,u1)}
    box(0.12,uLand,vC,vB,n1*rise-0.05,n1*rise,woodM);
    for(let i=0;i<n-n1-1;i++){const y=(n1+i+1)*rise,u0=uLand+i*tr,u1=u0+tr*1.05;step(u0,u1,vC,vD,y,u0)}
    /* balustrada 90 cm między biegami, wzdłuż biegu górnego */
    {const yb=q=>n1*rise+(q-uLand)*sx*rise/0.27,vb=vD+0.05/sz,uA=uLand+0.06,uB=A.st-0.04;for(let i=0;i<=8;i++){const u=uA+(uB-uA)*i/8,y=Math.min(A.y,yb(u));add(u-0.012,u+0.012,vb-0.012,vb+0.012,y,y+0.9,cutM)}
      const xa=X(uA),xb=X(uB),ya=yb(uA)+0.9,yc=Math.min(A.y,yb(uB))+0.9,o=BX(Math.hypot(xb-xa,yc-ya),0.045,0.045,woodM);o.position.set((xa+xb)/2,(ya+yc)/2,Z(vb));o.rotation.z=Math.atan2(yc-ya,xb-xa);ag.add(o)}
    /* meble w miejscach z rzutu; kolory losowane jak na parterze */
    {const m=(u0,u1,v0,v1,y0,y1,c)=>{const o=add(u0,u1,v0,v1,A.y+y0,A.y+y1,MS(c));o.userData.mebel=1;return o},wood=pick(WD);
     const lozko=(u0,u1,q)=>{const c=pick(LIN);m(Math.max(0.14,u0-0.25),Math.min(7.14,u1+0.25),1.0,2.6,0.02,0.035,pick(RUG));m(u0,u1,0.36,0.42,0,0.85,wood);m(u0,u1,0.42,2.38,0.02,0.42,c);m(u0+0.12,u1-0.12,0.46,0.86,0.42,0.54,WHITE);m(u0-0.01,u1+0.01,1.35,2.39,0.41,0.46,pick(ACC))};
     const szafa=(u0,u1,sz2)=>{const c=pick([WHITE,0xD9D6CE,wood]);m(u0,u1,0.36,2.36,0,2.2,c);[1.03,1.69].forEach(v=>m(sz2-0.006,sz2+0.006,v-0.008,v+0.008,0.05,2.15,DARK))};
     const biurko=(u0,u1,v0,v1,uk,vk)=>{m(u0,u1,v0,v1,0.71,0.75,wood);[u0+0.03,u1-0.03].forEach(u=>m(u-0.02,u+0.02,v0+0.03,v1-0.03,0,0.71,DARK));m(uk-0.19,uk+0.19,v1-0.4,v1-0.14,0.75,0.765,0x9FA3A0);m(uk-0.19,uk+0.19,v1-0.14,v1-0.12,0.75,1.0,DARK);
       const c=pick(ACC);[[0.25,0.25,-0.24,0.24,0.44,0.53,c],[0.23,0.23,-0.28,-0.21,0.56,1.08,c],[0.06,0.06,-0.28,-0.24,0.45,0.61,DARK],[0.035,0.035,-0.035,0.035,0.15,0.45,DARK],[0.29,0.29,-0.035,0.035,0.06,0.11,DARK],[0.035,0.035,-0.29,0.29,0.06,0.11,DARK],
        [0.295,-0.245,-0.17,0.13,0.68,0.72,DARK],[-0.245,0.295,-0.17,0.13,0.68,0.72,DARK],[0.29,-0.25,-0.1,-0.05,0.48,0.68,DARK],[-0.25,0.29,-0.1,-0.05,0.48,0.68,DARK]].forEach(([p,q,t,w,y0,y1,k])=>m(uk-p,uk+q,vk+t,vk+w,y0,y1,k))};
     lozko(6.24,7.12);szafa(3.8,4.4,4.4);biurko(5.1,7.14,4.89,5.46,6.06,4.6);
     lozko(0.14,1.02);szafa(3.07,3.66,3.07);biurko(0.14,2.13,5.29,6.05,0.82,5.0);
     /* łazienka: niska szafka pod skosem, umywalka z lustrem, miska na stelażu, prysznic we wnęce 120 × 84 cm */
     m(6.76,7.14,5.6,7.5,0,1.05,pick([WHITE,0xD9D6CE,wood]));m(5.52,6.12,5.58,6.0,0.45,0.8,wood);m(5.5,6.14,5.58,6.02,0.8,0.86,WHITE);m(5.81,5.83,5.62,5.7,0.86,1.05,0x9FA3A0);m(5.55,6.09,5.575,5.59,1.0,1.28,0xD7E2E6);
     m(5.74,6.76,7.86,8.04,0,1.12,0xE9E8E3);m(5.93,6.29,7.34,7.86,0.12,0.42,WHITE);m(5.92,6.3,7.33,7.8,0.42,0.45,0xDFDED8);m(6.02,6.2,7.85,7.86,0.95,1.05,0x9FA3A0);
     m(3.9,5.06,7.22,8.03,0.02,0.06,0xDCDDD9);m(3.9,3.93,7.55,7.7,0.06,1.28,0x9FA3A0);add(5.05,5.07,7.22,7.62,A.y+0.06,A.y+1.28,glassM)}
    /* połać z otworami na okna dachowe: niewidoczna, ale rzuca cień, więc na podłodze widać słońce wpadające przez okna */
    {const kk=B.r/(w/2),al=Math.atan(kk),yR=e+B.r-0.1,xr=(X(0)+X(PL.W))/2,D0=1.88,D1=3.1,DK=w/2+0.35,ukryj=o=>{o.receiveShadow=false;ag.add(o)},
       pl=(q,a,b,v0,v1)=>{if(v1-v0<0.01)return;const o=BX((b-a)/Math.cos(al),0.05,(v1-v0)*sz,hideM),c=q*Math.sign(X(1)-X(0));o.position.set(xr+c*(a+b)/2,yR-kk*(a+b)/2,(Z(v0)+Z(v1))/2);o.rotation.z=-c*al;ukryj(o)};
     [1,-1].forEach(q=>{let v=0;A.ok.filter(t=>t[0]===q).forEach(([,c])=>{pl(q,0,DK,v,c-0.39);pl(q,0,D0,c-0.39,c+0.39);pl(q,D1,DK,c-0.39,c+0.39);v=c+0.39});pl(q,0,DK,v,PL.D)});
     /* szczyty i ścianka działowa do dachu */
     [[0,0.34],[A.v1-0.1,A.v1+0.1],[PL.D-0.34,PL.D]].forEach(([p,q])=>[0.9,0.6,0.3].forEach(t=>{const o=BX(w*t,yR-kk*w*t/2-A.y,(q-p)*sz,hideM);o.position.set(xr,(A.y+yR-kk*w*t/2)/2,(Z(p)+Z(q))/2);ukryj(o)}));
     const o=BX(0.1,yR-A.y-0.05,5.8*sz,hideM);o.position.set(X(3.73),(A.y+yR)/2,Z(3.1));ukryj(o)}
    ag.visible=false}
  /* niewidoczny strop: zasłania słońce z góry, więc światło wpada tylko przez okna */
  const lid=box(0,PL.W,0,PL.D,e,e+0.15,hideM);lid.castShadow=true; /* na poddaszu zastępuje go połać z oknami */
  /* dywany i inne cienkie płaty bez własnego cienia: robiły się na nich prążki */
  g.traverse(m=>{if(m.userData.mebel&&m.geometry&&m.geometry.parameters.height<0.04)m.castShadow=false});
  g.traverse(m=>{if(m.isMesh){m.userData.ids=[id];m.userData.grp=o.house.parent;picks.push(m)}});
  INT={id,g,house:hs,att,lid,level:0,gaps:GAPS.concat((PL.open||[]).filter(q=>q[0]==='v'&&q[3]-q[2]<1.6&&PL.rooms.some(m=>m[6]==='h'&&Math.abs(m[5]-q[1])<0.03&&m[2]<=q[2]+0.03&&m[3]>=q[3]-0.03)).map(([ax,c,a2,b2])=>[ax,c,(a2+b2)/2,b2-a2])).map(([ax,c,m,wd])=>ax==='u'?[X(c),Z(m),wd,'x']:[X(m),Z(c),wd,'z'])};setLevel(0);g.updateMatrixWorld(true);computeWindowSun();
  const c=g.localToWorld(new THREE.Vector3(0,0,0)),off=new THREE.Vector3(B.twin?o.sd*9:10,24,22);flyTo(c.clone().add(off),c)}
function flyTo(P1,T1v){const p0=cam.position.clone(),t0=ctl.target.clone();let s=0;cancelAnimationFrame(camAnim);
  (function step(){s=Math.min(1,s+0.04);const e=s<.5?2*s*s:1-Math.pow(-2*s+2,2)/2;cam.position.lerpVectors(p0,P1,e);ctl.target.lerpVectors(t0,T1v,e);if(s<1)camAnim=requestAnimationFrame(step)})()}
/* słońce przez okna: punkty co 0,5 m na podłodze salonu, promień do słońca vs ściany, strop i sąsiednie bryły */
let WS=null;
function computeWindowSun(){if(!INT)return;const g=INT.g,PL=planOf(INT.id),o=units[INT.id],B=BUD[o.b];
  const w=B.twin?B.w/2:B.w,sx=w/PL.W,sz=B.len/PL.D,ox=B.twin?-o.sd*w/2:-w/2,dir=B.twin?o.sd:1;
  const mine=[];g.traverse(m=>{if(m.isMesh&&m.castShadow&&m.material!==undefined&&!(m.material.transparent&&m.material.opacity<0.5))mine.push({m,b:new THREE.Box3().setFromObject(m)})});
  const others=occ.filter(x=>{let p=x.m;while(p){if(p===INT.house)return false;p=p.parent}return true}),all=others.concat(mine);
  const res={};
  ['Salon + jadalnia','Kuchnia','Sypialnia'].forEach(name=>{const r=PL.rooms.find(x=>x[0]===name);if(!r)return;const[, ,u0,u1,v0,v1]=r,pts=[];
    for(let u=u0+0.3;u<u1-0.2;u+=0.5)for(let v=v0+0.3;v<v1-0.2;v+=0.5)pts.push(g.localToWorld(new THREE.Vector3(ox+dir*u*sx,0.6,B.zn+v*sz)));
    const{dirs}=sunDirs(+doy.value,0.25);let hrs=0,best=0,bestI=-1;const prof=[];
    dirs.forEach((dv,i)=>{let lit=0;for(const p of pts){rc.ray.origin.copy(p);rc.ray.direction.copy(dv);rc.far=220;let bl=false;
        for(const{m,b}of all){if(!rc.ray.intersectsBox(b))continue;hits.length=0;m.raycast(rc,hits);if(hits.length){bl=true;break}}if(!bl)lit+=przezKorony(p,dv)}
      const fr=lit/pts.length;prof.push(fr);if(fr>=0.05)hrs+=0.25;if(fr>best){best=fr;bestI=i}});
    res[name]={hrs,best,prof}});
  WS={day:document.getElementById('dOut').textContent,res};paint()}
function setLevel(l){if(!INT)return;INT.level=l;if(INT.att){INT.att.visible=l===1;INT.lid.visible=l!==1}ROOMEL.forEach(r=>r.off=l===1?(r.lvl===0&&r.north):r.lvl===1);
  document.querySelectorAll('[data-lvl]').forEach(b=>b.classList.toggle('on',+b.dataset.lvl===l))}
function setInterior(on){intOn=on;if(on){if(walking)walk(false);buildInterior(sel)}else{clearInterior();WS=null;goCam('ptak');paint()}}

/* ================= OŚ CZASU BUDOWY =================
   Miesiąc 0 = VI 2026. Etapy wg dane/harmonogram.json: [start, stan surowy zamknięty, stan deweloperski]. */
const BUILD={1:[0,6,12],2:[0,6,12],7:[6,12,18],3:[11,18,24],4:[11,18,24],5:[11,18,24],6:[11,18,24]};
const MRZ=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'],mLabel=m=>MRZ[(5+m)%12]+' '+(2026+Math.floor((5+m)/12));
let buildOn=false,buildM=0;const FOUND=[];
PLOTS.forEach(p=>{p.houses=p.grp.children.filter(c=>c.userData.house);p.houses.forEach(h=>{const bb=h.children[0].geometry.boundingBox||(h.children[0].geometry.computeBoundingBox(),h.children[0].geometry.boundingBox);
  const f=BX(bb.max.x-bb.min.x+0.4,0.35,bb.max.z-bb.min.z+0.4,MS(0xB8B6AE),false);f.position.set(h.position.x,-0.02,h.position.z);f.visible=false;p.grp.add(f);FOUND.push(f);h.userData.found=f})});
const kindOf=c=>c.userData.rynna?'roof':c.userData.swietlik||c.userData.moduly?'pv':c.material.envMap?'other':c.material===LEDJ||c.material===POSW?'led':c.userData.occ?(c.material.color&&c.material.color.getHex()===C.roof?'roof':'body'):c.material.map?'wood':c.material.color.getHex()===C.pv?'pv':'other';
function stageOf(b,m){const[s,r,d]=BUILD[b];if(m<s)return[0,'Przed startem',`start ${mLabel(s)}`];if(m<r)return[1+(m-s)/(r-s),'Budowa w toku',`stan surowy ${mLabel(r)}`];
  if(m<d)return[2,'Stan surowy zamknięty',`odbiór ${mLabel(d)}`];return[3,'Stan deweloperski','gotowe'] }
function applyBuild(){PLOTS.forEach(p=>{const bn=P.find(x=>x[2]===p.ids)[1],[st]=buildOn?stageOf(bn,buildM):[3];
  p.houses.forEach(h=>{const f=h.userData.found;f.visible=buildOn&&st>=1&&st<3;h.visible=st>=1.15&&!(INT&&(INT.house===h||HIDDEN.includes(h)));const k=st>=2?1:Math.max(0.12,(st-1.15)/0.6);h.scale.y=Math.min(1,k);
    h.children.forEach(c=>{const kd=kindOf(c);c.visible=kd==='roof'?st>=1.8:kd==='wood'||kd==='pv'||kd==='led'?(kd==='led'?c.visible&&st>=3:st>=3):true})});
  p.grp.children.forEach(c=>{if(c.userData.deco)c.visible=st>=3});
  p.ids.forEach(id=>units[id].terr.forEach(([,m])=>m.visible=st>=3))});
  if(buildOn){document.getElementById('bOut').textContent=mLabel(buildM);}paint()}
const bb=document.getElementById('buildBtn'),bbar=document.getElementById('buildbar'),sbar=document.querySelector('.sunbar'),bm=document.getElementById('bm');
bb.onclick=()=>{buildOn=!buildOn;bb.classList.toggle('on',buildOn);bbar.style.display=buildOn?'flex':'none';sbar.style.display=buildOn?'none':'flex';if(!buildOn)bstop();applyBuild();setSun()};
bm.oninput=()=>{buildM=+bm.value;applyBuild()};
let bplay=null;const bpb=document.getElementById('bplay'),bstop=()=>{clearInterval(bplay);bplay=null;bpb.innerHTML=IC_PLAY};
bpb.onclick=()=>{if(bplay)return bstop();bpb.innerHTML=IC_PAUSE;if(+bm.value>=24)bm.value=0;bplay=setInterval(()=>{bm.value=+bm.value+1;buildM=+bm.value;applyBuild();if(+bm.value>=24)bstop()},700)};
document.querySelectorAll('[data-bm]').forEach(b=>b.onclick=()=>{bm.value=b.dataset.bm;buildM=+bm.value;applyBuild()});

/* ================= SPACER NA WYSOKOŚCI OCZU ================= */
let animOn=true,walking=false,yaw=0,pitch=0,keys={},lastT=0,saved=null;
function walk(on){walking=on;syncTouch();document.getElementById('walkHint').style.display=on?'':'none';document.getElementById('orbitHint').style.display=on?'none':'';document.querySelectorAll('[data-walk]').forEach(b=>b.classList.toggle('on',on));
  if(on){if(intOn)setInterior(false);saved=[cam.position.clone(),ctl.target.clone()];ctl.enabled=false;cancelAnimationFrame(camAnim);
    const o=units[sel],gp=o.house.parent,B=BUD[o.b],lx=B.twin?o.sd*B.w/4:0,p=gp.localToWorld(new THREE.Vector3(lx,0,-B.d/2-7.8));cam.fov=62;cam.updateProjectionMatrix();
    cam.position.set(p.x,POZ.dzialka+1.65,p.z);const t=gp.localToWorld(new THREE.Vector3(lx,2,0));yaw=Math.atan2(-(t.x-p.x),-(t.z-p.z));pitch=0.05;cam.rotation.set(pitch,yaw,0,'YXZ')}
  else{ctl.enabled=true;keys={};cam.fov=32;cam.updateProjectionMatrix();if(saved){cam.position.copy(saved[0]);ctl.target.copy(saved[1])}}}
document.querySelectorAll('[data-walk]').forEach(b=>b.onclick=()=>walk(!walking));
addEventListener('keydown',e=>{if(!walking)return;if(e.key==='Escape')return walk(false);const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift'].includes(k)){keys[k]=1;e.preventDefault()}});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0});
let drag=null;ren.domElement.addEventListener('pointerdown',e=>{if(walking)drag=[e.clientX,e.clientY]});
addEventListener('pointerup',()=>drag=null);
ren.domElement.addEventListener('pointermove',e=>{if(!walking||!drag)return;yaw+=(e.clientX-drag[0])*0.004;pitch=Math.max(-1.2,Math.min(1.2,pitch+(e.clientY-drag[1])*0.004));drag=[e.clientX,e.clientY]});
function walkStep(t){const dt=Math.min(0.05,(t-lastT)/1000||0);lastT=t;if(animOn)animStep(dt);if(!walking)return;cam.rotation.set(pitch,yaw,0,'YXZ');
  const sp=(keys.shift?7:2.8)*dt,f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0),s=(keys.d?1:0)-(keys.a?1:0),tr=(keys.arrowright?1:0)-(keys.arrowleft?1:0);
  yaw-=tr*1.6*dt;cam.position.x+=(-Math.sin(yaw)*f+Math.cos(yaw)*s)*sp;cam.position.z+=(-Math.cos(yaw)*f-Math.sin(yaw)*s)*sp;cam.position.y=POZ.dzialka+1.65}

/* ================= ETAP II: działka 1445/2 (ULDK) ================= */
const E2=[[22.4433764,51.2374384],[22.4448746,51.2374916],[22.4453847,51.2375028],[22.4453594,51.2378628],[22.4448366,51.2378482],[22.4448549,51.2376123],[22.4417756,51.2375349],[22.4417654,51.2377699],[22.4414076,51.2377580],[22.4414374,51.2374064],[22.4417864,51.2374159]].map(toXN);
const e2g=new THREE.Group();{const fill=flat(E2,0.12,new THREE.MeshLambertMaterial({color:0xE7DEE5,transparent:true,opacity:0.85}));fill.position.y=0.02;e2g.add(fill);
  const pts=E2.concat([E2[0]]).map(([x,n])=>new THREE.Vector3(x,0.32,-n)),ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineDashedMaterial({color:0x6D4C6A,dashSize:1.2,gapSize:0.8}));ln.computeLineDistances();e2g.add(ln)}
e2g.position.y=POZ.pole;e2g.visible=false;scene.add(e2g);
const e2el=document.createElement('div');e2el.className='lbl lbl--e2';e2el.innerHTML='Etap II · dz. 1445/2';e2el.style.display='none';labels.appendChild(e2el);
const e2p=new THREE.Vector3(...(()=>{const c=E2.reduce((a,p)=>[a[0]+p[0]/E2.length,a[1]+p[1]/E2.length],[0,0]);return[c[0],3,-c[1]]})());
document.getElementById('animBtn').onclick=function(){animOn=!animOn;this.classList.toggle('on',animOn)};
document.getElementById('e2Btn').onclick=function(){e2g.visible=!e2g.visible;this.classList.toggle('on',e2g.visible);e2el.style.display=e2g.visible?'':'none';if(e2g.visible)flyTo(new THREE.Vector3(20,110,95),new THREE.Vector3(10,0,-20))};
/* ================= PORÓWNANIE: słońce w ogrodzie miesiąc po miesiącu ================= */
/* liczenie od nowa: tools/slonce.js zapisuje wynik do js/slonce-dane.js */
function monthly(id){const o=units[id],v=new THREE.Vector3(),out=[];
  MDAYS.forEach(([D])=>{const{dirs}=sunDirs(D,0.5),terr={};let sum=0;
    o.sp.forEach(i=>{const p=SP[i];v.set(p.x,0.5,p.z);let h=0;for(const d of dirs)h+=0.5*slonce(v,d);sum+=h;if(p.t)(terr[p.t]=terr[p.t]||[]).push(h)});
    out.push({g:sum/o.sp.length,t:Object.fromEntries(Object.entries(terr).map(([k,a])=>[k,a.reduce((x,y)=>x+y,0)/a.length]))})});
  return out}



/* nazwa pokoju tylko po najechaniu na jego podłogę */
const hov=new THREE.Raycaster(),hv=new THREE.Vector2();
ren.domElement.addEventListener('pointermove',e=>{if(!INT||!ROOMEL.length)return;const r=ren.domElement.getBoundingClientRect();
  hv.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);hov.setFromCamera(hv,cam);
  const fl=[];INT.g.traverse(o=>{if(o.isMesh&&o.userData.room!==undefined&&o.visible&&(o.parent.visible))fl.push(o)});
  const h=hov.intersectObjects(fl)[0],idx=h?h.object.userData.room:-1;ROOMEL.forEach((x,i)=>x.vis=i===idx)});
ren.domElement.addEventListener('pointerleave',()=>ROOMEL.forEach(x=>x.vis=false));
let wsd;const rews=()=>{if(intOn){clearTimeout(wsd);wsd=setTimeout(computeWindowSun,300)}};
doy.addEventListener('input',rews);document.querySelectorAll('[data-d]').forEach(b=>b.addEventListener('click',rews));
setSun();paint();
window.makietaGotowa=true;setTimeout(computeHeat,MOB.matches?1500:400);

/* ---------- wejście i wyjście z widoków: jeden pasek, Esc, na telefonie strzałki spaceru ---------- */
{const vb=document.getElementById('viewbar'),wp=document.createElement('div');wp.className='walkpad';
 const AR=d=>`<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
 wp.innerHTML=`<button data-k="w" aria-label="Idź do przodu">${AR('M4 11l5-5 5 5')}</button><button data-k="s" aria-label="Cofnij się">${AR('M4 7l5 5 5-5')}</button>`;
 document.getElementById('wrap').appendChild(wp);
 wp.querySelectorAll('button').forEach(b=>{const k=b.dataset.k,on=e=>{e.preventDefault();keys[k]=1},off=()=>{keys[k]=0};
   b.addEventListener('pointerdown',on);['pointerup','pointercancel','pointerleave'].forEach(n=>b.addEventListener(n,off))});
 const isMob=()=>MOB.matches;
 window.syncView=function(){const w=walking,i=intOn&&!w;document.body.classList.toggle('walking',w);document.body.classList.toggle('in-view',w||i);
   if(!w&&!i){vb.hidden=true;vb.innerHTML='';return}
   const esc=isMob()?'':'<span class="vb-k">Esc</span>';let h='';
   if(w)h=`<span class="vb-t">Spacer · ${sel}</span>${isMob()?'':'<span class="vb-k">W A S D · przeciągnij, by się rozejrzeć</span>'}${esc}<button class="vb-x" data-vx>${IC_CLOSE} Zakończ spacer</button>`;
   else{const att=planOf(sel)?.attic,l=INT?INT.level:0;
     h=`<span class="vb-t">Wnętrze · ${sel}</span>`+(att?`<span class="vb-sep"></span><button data-vl="0" class="${l===0?'on':''}">parter</button><button data-vl="1" class="${l===1?'on':''}">poddasze</button><span class="vb-sep"></span>`:'')+`${esc}<button class="vb-x" data-vx>${IC_CLOSE} Wyjdź z domu</button>`}
   vb.innerHTML=h;vb.hidden=false;
   vb.querySelector('[data-vx]').onclick=()=>{if(walking)walk(false);else setInterior(false)};
   vb.querySelectorAll('[data-vl]').forEach(b=>b.onclick=()=>setLevel(+b.dataset.vl))};
 const wrapFn=n=>{const f=window[n];window[n]=function(...a){const r=f.apply(this,a);syncView();return r}};
 ['setInterior','walk','setLevel'].forEach(wrapFn);
 /* Esc: najpierw spacer (obsłużony wyżej), potem wnętrze, na końcu pełny ekran */
 addEventListener('keydown',e=>{if(e.key!=='Escape'||walking||!intOn)return;e.stopImmediatePropagation();setInterior(false)},true);
 MOB.addEventListener?.('change',syncView);syncView()}
