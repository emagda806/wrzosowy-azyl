/* Te same ujęcia każdego domu w dwóch wersjach makiety + proste testy brył.
   node tools/porownaj.js <stary.html> <nowy.html> <katalog na zrzuty>
   Każda wersja musi leżeć w swoim katalogu razem z js/, img/ i fonts/. BEZ_TERENU=1 pomija podkład mapy. */
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),{spawn}=require('child_process');
const [,,A,B,OUT]=process.argv;
/* lokalny serwer, bo z pliku przeglądarka nie wczyta podkładu do 3D */
const PORT={stara:8191,nowa:8192},srv=[['stara',A],['nowa',B]].map(([n,f])=>spawn(process.execPath,[path.join(__dirname,'serwer.js'),PORT[n],path.dirname(path.resolve(f))]));process.on('exit',()=>srv.forEach(x=>x.kill()));
(async()=>{await new Promise(r=>setTimeout(r,600));const br=await chromium.launch();let bad=0;
  const run=async(n,f)=>{const p=await br.newPage({viewport:{width:800,height:600}});
    p.on('pageerror',e=>{bad++;console.log(n,'BŁĄD JS',e.message)});
    p.on('console',m=>{if(m.text().startsWith('USUNIETE'))console.log(n,m.text())});
    await p.goto(`http://127.0.0.1:${PORT[n]}/${path.basename(f)}`);await p.evaluate(()=>window.uruchomMakiete&&uruchomMakiete());await p.waitForFunction(()=>groundM.map);await p.waitForTimeout(500);
    if(process.env.BEZ_TERENU)await p.evaluate(()=>{groundM.map=null;groundM.needsUpdate=true});
    const t=await p.evaluate(()=>{document.documentElement.requestFullscreen=undefined;document.getElementById('fsBtn').click();
      document.querySelectorAll('.hud,.sunbar,#info,#labels,#legend').forEach(e=>e.style.display='none');ctl.minDistance=1;const out=[];
      Object.keys(units).forEach(id=>{const o=units[id],B=BUD[o.b],g=o.house.parent,pl=PLANS[U[id].t];
        const drzwi=pl.win.filter(w=>w[3]===0);if(drzwi.length!==1||drzwi[0][0]!=='v1')out.push(id+': rzut nie ma dokładnie jednych drzwi od frontu');
        /* płaskie ciemne/białe elementy dostawione do ściany bocznej na wysokości drzwi = dodatkowe wejście */
        g.children.forEach(c=>{const q=c.geometry&&c.geometry.parameters;if(q&&q.width<0.1&&q.height>2&&Math.abs(Math.abs(c.position.x)-B.w/2)<0.1&&(!B.twin||Math.sign(c.position.x)===o.sd))out.push(id+': dodatkowe drzwi w ścianie bocznej')});
        pl.win.forEach((a,i)=>pl.win.slice(i+1).forEach(b=>{if(a[0]===b[0]&&a[1]<b[2]&&b[1]<a[2])out.push(id+': nachodzące na siebie okna')}))});return out});
    console.log(n,t.length?t.join('\n  '):'testy brył OK');if(n==='nowa')bad+=t.length;
    /* bez pętli animacji: jedno renderowanie na ujęcie, obraz prosto z płótna */
    await p.evaluate(()=>{window.requestAnimationFrame=()=>0});
    for(const id of await p.evaluate(()=>Object.keys(units)))for(const v of ['front','ogrod','bok']){
      const u=await p.evaluate(([id,v])=>{const o=units[id],B=BUD[o.b],g=o.house.parent,s=o.sd||-1,x=o.house.position.x,
          [a,b]={front:[[x+s*5,5,B.d/2+19],[x,2,B.d/2]],ogrod:[[x+s*5,5,-B.d/2-17],[x,2,-B.d/2]],bok:[[s*(B.w/2+8),3.5,9],[s*B.w/2,1.5,2]]}[v],V=q=>g.localToWorld(new THREE.Vector3(...q));
        cam.position.copy(V(a));cam.lookAt(V(b));ren.render(scene,cam);return ren.domElement.toDataURL('image/jpeg',.85)},[id,v]);
      fs.writeFileSync(path.join(OUT,`${id.replace(' ','')}-${v}-${n}.jpg`),Buffer.from(u.split(',')[1],'base64'))}
    /* wnętrza: rzut z góry + meble w ścianach i zastawione drzwi */
    for(const id of await p.evaluate(()=>Object.keys(units))){
      const {u,t}=await p.evaluate(id=>{sel=id;buildInterior(id);cancelAnimationFrame(camAnim);const g=INT.g,B=BUD[units[id].b],t=[],gi=g.matrixWorld.clone().invert();g.updateMatrixWorld(true);
        const bb=m=>new THREE.Box3().setFromBufferAttribute(m.geometry.attributes.position).applyMatrix4(gi.clone().multiply(m.matrixWorld)),W=[],F=[],WP=[],FP=[],pod=m=>INT.att&&INT.att.children.includes(m);/* WP, FP: ściany i meble poddasza */
        g.traverse(m=>{if(!m.isMesh)return;if(m.userData.sciana)(pod(m)?WP:W).push(bb(m));else if(m.userData.mebel)(pod(m)?FP:F).push(bb(m))});
        let sc=0,dr=0;const gd=[];FP.forEach(f=>{const c=f.clone().expandByScalar(-0.03);if(!c.isEmpty()&&WP.some(w=>w.intersectsBox(c)))sc++});F.forEach(f=>{const c=f.clone().expandByScalar(-0.06);if(c.isEmpty())return;if(W.some(w=>w.intersectsBox(c)))sc++;
          if(f.max.y>0.15&&f.min.y<1.9&&(INT.gaps||[]).some(([x,z,wd,n])=>{const h=wd/2-.1,dx=n==='x'?.65:h,dz=n==='x'?h:.65;const hit=c.intersectsBox(new THREE.Box3(new THREE.Vector3(x-dx,.1,z-dz),new THREE.Vector3(x+dx,1.9,z+dz)));if(hit)gd.push('('+x.toFixed(1)+','+(z-B.zn).toFixed(1)+')');return hit}))dr++});
        if(g.userData.usuniete)console.log('USUNIETE '+id+' '+g.userData.usuniete);
        if(sc)t.push(id+': meble wchodzące w ścianę: '+sc);if(dr)t.push(id+': meble zastawiające drzwi: '+dr+' '+[...new Set(gd)].join(' '));
        const c=g.localToWorld(new THREE.Vector3(0,0,0));cam.position.set(c.x,34,c.z+9);cam.lookAt(c);const shot=()=>{scene.updateMatrixWorld(true);ren.render(scene,cam);return ren.domElement.toDataURL('image/jpeg',.85)};
        const u=[shot()];if(INT.att){setLevel(1);u.push(shot())}clearInterior();return{u,t}},id);
      if(t.length){console.log(n,t.join('\n  '));if(n==='nowa')bad+=t.length}
      u.forEach((q,i)=>fs.writeFileSync(path.join(OUT,`${id.replace(' ','')}-${i?'poddasze':'wnetrze'}-${n}.jpg`),Buffer.from(q.split(',')[1],'base64')))}
    await p.close()};
  await Promise.all([run('stara',A),run('nowa',B)]);await br.close();
  /* które domy zmieniły wygląd (kontrola, czy poprawka nie ruszyła innych) */
  const zm={};fs.readdirSync(OUT).filter(f=>f.endsWith('-nowa.jpg')).forEach(f=>{const o=path.join(OUT,f.replace('-nowa','-stara')),[id,v]=f.split('-');if(!fs.existsSync(o)||!fs.readFileSync(o).equals(fs.readFileSync(path.join(OUT,f))))(zm[id]=zm[id]||[]).push(v)});
  console.log('zmienione ujęcia:',Object.entries(zm).map(([k,v])=>k+' ('+v.join(', ')+')').join('; ')||'brak');process.exit(bad?1:0)})();
