/* Liczy godziny słońca w ogrodach i zapisuje js/slonce-dane.js.
   Uruchomić po każdej zmianie brył, ogrodów albo drzew: node tools/slonce.js */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const srv=spawn(process.execPath,[path.join(__dirname,'serwer.js'),'8193']);process.on('exit',()=>srv.kill());
(async()=>{await new Promise(r=>setTimeout(r,600));const b=await chromium.launch(),p=await b.newPage({viewport:{width:1100,height:700}});await p.goto('http://127.0.0.1:8193/');
 const d=await p.evaluate(async()=>{await uruchomMakiete();window.requestAnimationFrame=()=>0;job++;return Object.fromEntries(ORDER.map(id=>[id,monthly(id).map(x=>+x.g.toFixed(2))]))});await b.close();
 fs.writeFileSync(path.join(__dirname,'../js/slonce-dane.js'),'/* godziny słońca w ogrodach, 21. dnia miesięcy III–X; plik tworzy tools/slonce.js, nie edytować ręcznie */\nconst SLONCE='+JSON.stringify(d)+';\n');console.log('zapisano');process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
