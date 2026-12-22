/* Automatyczne sprawdzenie przed publikacją: node tools/sprawdz.js
   Kończy się kodem 1, gdy coś nie gra. Reszta listy (rzeczy do obejrzenia) jest w CLAUDE.md */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{spawn,execFileSync}=require('child_process');
const R=path.join(__dirname,'..'),PORT='8197',W=[],ok=(n,w,opis='')=>W.push([!!w,n,opis]);
for(const f of fs.readdirSync(path.join(R,'js')).filter(f=>f.endsWith('.js'))){let d=1;try{execFileSync(process.execPath,['--check',path.join(R,'js',f)],{stdio:'pipe'})}catch(e){d=0}ok('składnia '+f,d)}
{const p=path.join(R,'index.html'),a=fs.readFileSync(p,'utf8');execFileSync(process.execPath,[path.join(__dirname,'wersja.js')],{stdio:'pipe'});const b=fs.readFileSync(p,'utf8');if(a!==b)fs.writeFileSync(p,a);ok('numer wersji plików aktualny',a===b,a===b?'':'uruchom node tools/wersja.js i zapisz')}
const srv=spawn(process.execPath,[path.join(__dirname,'serwer.js'),PORT]);process.on('exit',()=>srv.kill());
(async()=>{await new Promise(r=>setTimeout(r,600));const b=await chromium.launch();
 const otworz=async(w,h)=>{const p=await b.newPage({viewport:{width:w,height:h}}),er=[];p.on('pageerror',e=>er.push(e.message));p.on('response',r=>r.status()>=400&&!/favicon/.test(r.url())&&er.push(r.status()+' '+r.url()));await p.goto(`http://127.0.0.1:${PORT}/`);await p.evaluate(()=>uruchomMakiete());
  await p.waitForFunction(()=>{try{return groundM.map&&document.getElementById('orbitHint').textContent}catch(e){return 0}});return [p,er]};
 const komputer=async()=>{const [p,er]=await otworz(1366,768);
  const o=await p.evaluate(()=>{window.requestAnimationFrame=()=>0;const o={},led=()=>LEDS.filter(m=>m.visible).length,h=v=>{hour.value=v;setSun()};scene.updateMatrixWorld(true);
   h(12);o.dzien=led();h(22);o.noc=led();o.led=LEDS.length;const bb=document.getElementById('buildBtn');bb.click();buildM=0;applyBuild();o.budowa=led();bb.click();o.poBudowie=led();h(17.5);
   o.wnetrza=Object.keys(units).filter(id=>{try{buildInterior(id);return !INT||INT.id!==id}catch(e){return true}});setInterior(false);
   /* pompy: 12 sztuk, nic na nich nie stoi */
   const P=[];scene.traverse(x=>x.userData.pompa&&P.push(x));o.pompy=P.length;o.kolizje=[];P.forEach(x=>{const bx=new THREE.Box3().setFromObject(x).expandByScalar(-0.02);x.parent.children.forEach(c=>{if(c===x||c.userData.house)return;const cb=new THREE.Box3().setFromObject(c);if(cb.intersectsBox(bx)&&cb.max.y>bx.min.y+0.4)o.kolizje.push(x.userData.pompa)})});
   /* stacja i droga nie wchodzą na sąsiada; auta nie wjeżdżają w stację */
   const{a,mx,mn,L}=ROAD,s=q=>(q.x-mx)*Math.cos(a)+(-q.z-mn)*Math.sin(a);let lo=1e9,md=1e9;const C=MOV.filter(m=>m.kind==='car');
   /* brama 3A: obrysy auta domownika, innych aut, skrzydeł i pieszych nie mogą się stykać (odstęp w metrach) */
   const pr=(o,a,b,c,d)=>{const e=o.matrixWorld.elements;return [[a,c],[b,c],[b,d],[a,d]].map(([x,z])=>[e[0]*x+e[8]*z+e[12],e[2]*x+e[10]*z+e[14]])},odst=(A,B)=>{let m=-1e9;[A,B].forEach(Q=>Q.forEach((p,i)=>{const q=Q[(i+1)%4],n=[q[1]-p[1],p[0]-q[0]],l=Math.hypot(...n),f=P=>P.map(v=>(v[0]*n[0]+v[1]*n[1])/l),x=f(A),y=f(B);m=Math.max(m,Math.min(...x)-Math.max(...y),Math.min(...y)-Math.max(...x))}));return m},
     bryly=k=>k.o?(k.o.updateMatrixWorld(),k.kind==='car'?pr(k.o,-2.2,2.2,-0.95,0.95):pr(k.o,-0.2,0.2,-0.2,0.2)):(k[0].parent.updateMatrixWorld(true),pr(k[0],Math.min(0,k[1]*1.95),Math.max(0,k[1]*1.95),-0.03,0.03));
   o.brama={wyjazdy:0,powroty:0,auta:9,skrzydla:9,piesi:9};let st=WYJ.st;
   const brama=()=>{const w=WYJ,b=o.brama;if(w.st!==st){st=w.st;if(st==='wyjazd')b.wyjazdy++;if(st==='wjazd')b.powroty++}if(st==='dom'||st==='trasa'&&!w.stop)return;const ja=bryly(w.m),sk=w.skrzydla.map(bryly);sk.forEach(x=>b.skrzydla=Math.min(b.skrzydla,odst(ja,x)));
     MOV.forEach(m=>{if(m===w.m)return;const x=bryly(m);if(m.kind==='car')b.auta=Math.min(b.auta,odst(ja,x));else [ja,...sk].forEach(y=>b.piesi=Math.min(b.piesi,odst(x,y)))})};
   const PS=MOV.filter(m=>m.kind==='walk').map(m=>m.o),ST=[];scene.traverse(x=>x.userData.stoi&&ST.push(x));const xz=x=>{x.updateWorldMatrix(true,false);const e=x.matrixWorld.elements;return[e[12],e[14]]},SX=ST.map(xz);o.piesi=9;
   for(let i=0;i<12000;i++){animStep(1/20);brama();{const X=PS.map(x=>[x.position.x,x.position.z]);X.forEach((q,j)=>{for(const w of X.slice(0,j).concat(SX))o.piesi=Math.min(o.piesi,Math.hypot(q[0]-w[0],q[1]-w[1]))})}C.forEach((m,j)=>{if(m.dom)return;lo=Math.min(lo,s(m.o.position));for(let k=0;k<j;k++)if(!C[k].dom)md=Math.min(md,m.o.position.distanceTo(C[k].o.position))})}
   o.autoOdDrogi=lo+L/2-ROAD.pocz;o.autaOdstep=md;const sb=new THREE.Box3().setFromObject(ROAD.trafo);o.drzewaNaStacji=DRZEWA.filter(d=>sb.distanceToPoint(new THREE.Vector3(d[0],sb.min.y,d[1]))<0.5).length;
   ren.render(scene,cam);o.trojkaty=ren.info.render.triangles;o.wywolania=ren.info.render.calls;return o});
  ok('komputer: bez błędów',!er.length,er.join('; '));ok('światła LED: w dzień zgaszone, w nocy wszystkie',o.dzien===0&&o.noc===o.led&&o.budowa===0&&o.poBudowie===o.led,`${o.dzien}/${o.noc}/${o.led}`);
  ok('wnętrza wszystkich lokali',!o.wnetrza.length,o.wnetrza.join(', '));ok('pompy ciepła: 12, bez kolizji',o.pompy===12&&!o.kolizje.length,o.pompy+' '+o.kolizje.join(', '));
  ok('auta zostają na drodze i nie zderzają się',o.autoOdDrogi>1.9&&o.autaOdstep>1.9,`od stacji ${o.autoOdDrogi.toFixed(1)} m, odstęp ${o.autaOdstep.toFixed(1)} m`);{const b=o.brama;ok('brama 3A: auto wyjeżdża i wraca, nikogo ani niczego nie dotyka',b.wyjazdy>0&&b.powroty>0&&b.auta>0.1&&b.skrzydla>0.1&&b.piesi>0.1,`wyjazdy ${b.wyjazdy}, powroty ${b.powroty}, odstępy: auta ${b.auta.toFixed(2)}, skrzydła ${b.skrzydla.toFixed(2)}, piesi ${b.piesi.toFixed(2)} m`)}ok('piesi w siebie nie wchodzą',o.piesi>0.4,`najmniej ${o.piesi.toFixed(2)} m od środka do środka`);ok('drzewa nie stoją na stacji',!o.drzewaNaStacji);
  ok('ciężar sceny (do 160 tys. trójkątów, 1500 wywołań)',o.trojkaty<160e3&&o.wywolania<1500,`${o.trojkaty} / ${o.wywolania}`)};
 const przyciski=async()=>{const [p,er]=await otworz(1366,768);await p.evaluate(()=>{document.documentElement.style.scrollBehavior='auto';document.getElementById('wrap').scrollIntoView({block:'end',behavior:'instant'})});await p.waitForTimeout(500);
  /* kliknięcia co ok. 10° z zatrzymaniem na 0°; przytrzymanie płynnie dojeżdża do 90° i tam robi postój */
  const kat=()=>p.evaluate(()=>(ctl.getAzimuthalAngle()-ROAD.a)*180/Math.PI),x=[];for(let i=0;i<4;i++){await p.click('[data-ob=l]');await p.waitForTimeout(900);let a=await kat(),b;for(let j=0;j<20;j++){await p.waitForTimeout(500);b=await kat();if(Math.abs(a-b)<0.01)break;a=b}x.push(b)}
  await p.evaluate(()=>{window.SL=[];window.CZ=[];requestAnimationFrame(function z(t){SL.push((ctl.getAzimuthalAngle()-ROAD.a)*180/Math.PI);CZ.push(t);requestAnimationFrame(z)})});const m=await p.locator('[data-ob=p]').boundingBox();await p.mouse.move(m.x+18,m.y+18);await p.mouse.down();await p.waitForFunction(()=>SL.length&&SL[SL.length-1]>100,null,{timeout:40000});await p.mouse.up();
  const post=await p.evaluate(()=>{const a=SL.findIndex(v=>Math.abs(v-90)<0.05);return a<0?0:Math.round(CZ[SL.findIndex((v,i)=>i>a&&v>90.05)]-CZ[a])}),roz=await p.evaluate(()=>new Set(SL.map(v=>v.toFixed(1))).size);
  ok('przyciski obrotu: płynnie, z zatrzymaniem na 0° i 90°',x.some(v=>Math.abs(v)<0.1)&&x[0]>12&&x[3]<-7&&x[3]>-13&&post>=500&&roz>12&&!er.length,x.map(v=>v.toFixed(1)).join(', ')+` · postój ${post} ms, położeń ${roz} `+er.join('; '))};
 const telefon=async()=>{const [p,er]=await otworz(390,844);const o=await p.evaluate(()=>({szer:document.documentElement.scrollWidth,ob:getComputedStyle(document.getElementById('obrot')).display}));ok('telefon: bez błędów',!er.length,er.join('; '));ok('telefon: nic nie wystaje, przyciski obrotu schowane',o.szer<=390&&o.ob==='none',o.szer+' '+o.ob)};
 for(const f of [()=>Promise.all([komputer(),telefon()]),przyciski])await f().catch(e=>ok('sprawdzenie przerwane',0,e.message.split('\n')[0]));
 await b.close();W.forEach(([d,n,t])=>console.log(d?'OK ':'ŹLE',n,t?'· '+t:''));const z=W.filter(w=>!w[0]).length;console.log(z?`\nNIE PUBLIKOWAĆ: ${z} do poprawy`:'\nWszystko OK');process.exit(z?1:0)})();
