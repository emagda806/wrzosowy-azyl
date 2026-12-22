/* Te same ujęcia każdego domu w dwóch wersjach makiety + proste testy brył.
   node tools/porownaj.js <stary.html> <nowy.html> <katalog na zrzuty> */
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const [,,A,B,OUT]=process.argv;
(async()=>{const br=await chromium.launch();let bad=0;
  const run=async(n,f)=>{const p=await br.newPage({viewport:{width:640,height:480}});
    p.on('pageerror',e=>{bad++;console.log(n,'BŁĄD JS',e.message)});
    await p.goto('file://'+path.resolve(f));await p.waitForTimeout(1500);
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
    await p.close()};
  await Promise.all([run('stara',A),run('nowa',B)]);await br.close();process.exit(bad?1:0)})();
