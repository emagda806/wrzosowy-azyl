/* lekka część strony: dane, słońce w ogrodach, nawigacja; makieta 3D wczytuje się osobno */
/* ---------- DANE (kopie z ../dane, wpisane tu, żeby plik działał bez serwera) ---------- */
const STATUS={d:['Dostępny','#DCE5CF'],r:['Rezerwacja','#F3E6D2'],s:['Sprzedany','#E3E7DD']}; /* kolory działek jak na planie osiedla na stronie */
const T1='30.06.2027',T7='31.12.2027',T3='30.06.2028';
const U={
'1A':{t:'b123',a:123.51,p:548.38,s:'d',c:1169000,m:9464.82,r:'3 · 2',g:'1 auto',h:T1},
'1B':{t:'b123',a:123.51,p:546.62,s:'d',c:1169000,m:9464.82,r:'3 · 2',g:'1 auto',h:T1},
'2A':{t:'b123',pl:'b122',a:122.49,p:541.54,s:'s',r:'3 · 2',g:'1 auto',h:T1},
'2B':{t:'b123',pl:'b122',a:122.49,p:541.46,s:'s',r:'3 · 2',g:'1 auto',h:T1},
'3A':{t:'b111p',a:111.53,pod:33.15,p:531.57,s:'r',c:1299000,m:11647.09,r:'3 · 1',g:'1 auto',h:T3},
'3B':{t:'b111p',a:111.53,pod:33.15,p:530.42,s:'d',c:1299000,m:11647.09,r:'3 · 1',g:'1 auto',h:T3},
'4A':{t:'b116',pl:'b111p',a:116.57,p:541.11,s:'d',c:1129000,m:9685.17,r:'3 · 2',g:'1 auto',h:T3},
'4B':{t:'b116',pl:'b111p',a:116.57,p:536.89,s:'d',c:1129000,m:9685.17,r:'3 · 2',g:'1 auto',h:T3},
'Dom 5':{t:'w175',a:175.26,p:1048,s:'d',c:1690000,m:9642.82,r:'4 · 2',g:'2 auta',h:T3},
'6A':{t:'b116',pl:'b111p',a:116.57,p:516.71,s:'d',c:1129000,m:9685.17,r:'3 · 2',g:'1 auto',h:T3},
'6B':{t:'b116',pl:'b111p',a:116.57,p:512.29,s:'d',c:1129000,m:9685.17,r:'3 · 2',g:'1 auto',h:T3},
'Dom 7':{t:'w175',a:175.26,p:1036,s:'s',r:'4 · 2',g:'2 auta',h:T7}};
/* Układ i szerokości: rzuty z rspinwestycje.pl. Wysokości e, r, ge (okap, kalenica, garaż) i wysokość portali: odczytane z wizualizacji, DO POTWIERDZENIA z przekrojem.
   Domy 5 i 7: okap +4,01, kalenica +7,18, garaż +5,94 wg projektu dz. 207/11 (podłoga w makiecie jest na 0,07).
   Budynki 1 i 2: wysokość dachu zmierzona ze zdjęcia z budowy (22.12.2026, dokładność ok. 10 cm). */
/* Bryły (m): w szerokość, d głębokość bryły głównej, e okap, r wzniesienie dachu, gw/gp garaż szer./wysunięcie */
const BUD={
1:{twin:true,w:16,d:18.15,e:3.4,r:2.25,gw:6.94,gp:4.13,rn:0.83,rs:0.82,ge:3.66,tn:1.8,ts:[5.55,13.45,1.8],por:[5.55,13.45],gwin:[1.55,3.15]},
2:{twin:true,w:16,d:17.93,e:3.4,r:2.25,gw:6.94,gp:4.2,rn:0.8,rs:0.83,ge:3.66,tn:1.9,ts:[5.35,13.25,1.8],por:[5.35,13.25],gwin:[1.62,3.22]},
3:{twin:true,w:15,d:18.0,e:4.6,r:2.17,gw:6.94,gp:4.13,rn:0.78,rs:0.82,ge:3.66,tn:2.0,ts:[5.45,13.35,2.5],por:[5.45,13.35],gwin:[1.55,3.15],attic:true,okna:2},
4:{twin:true,w:15,d:18.0,e:4.6,r:2.17,gw:6.94,gp:4.13,rn:0.78,rs:0.82,ge:3.66,tn:2.0,ts:[5.45,13.35,2.5],por:[5.45,13.35],gwin:[1.55,3.15],okna:2},
5:{twin:false,w:11,d:16.2,e:4.08,r:3.17,gw:6.7,gp:6.3,rn:0.5,rs:0.5,ge:4.08,tn:2.5,ts:[1.65,10.05,3.0],por:[1.65,10.05],gwin:[3.55,5.15],pompa:13.45},
6:{twin:true,w:15,d:18.0,e:4.6,r:2.17,gw:6.94,gp:4.13,rn:0.78,rs:0.82,ge:3.66,tn:2.0,ts:[5.45,13.35,2.5],por:[5.45,13.35],gwin:[1.55,3.15],okna:2},
7:{twin:false,w:11,d:16.2,e:4.08,r:3.17,gw:6.7,gp:6.3,rn:0.5,rs:0.5,ge:4.08,tn:2.0,ts:[1.65,10.05,3.0],por:[1.65,10.05],gwin:[3.55,5.15],pompa:13.45,sciana:0xa3a5a6}};
/* rn/rs: cofnięcie ściany szczytowej za ramę (N/S), ge: okap garażu, tn: głębokość tarasu płn., ts: taras boczny [v0,v1,głębokość],
   por: portal okienny [v0,v1], gwin: okno garażu [od, do] od czoła garażu; pompa: odległość pompy ciepła od środka domu w stronę ulicy (przy narożniku garażu, projekty dz. 207/11 i 207/13); sciana: kolor ścian bocznych, gdy inny niż biały (7: RAL 9006); v liczone od lica ściany północnej */
Object.values(BUD).forEach(B=>{B.zn=-B.d/2+B.rn;B.zs=B.d/2-B.rs;B.len=B.zs-B.zn;B.gl=B.gp+B.rs;B.gz=B.d/2+B.gp-B.gl/2});
/* Działki ULDK (NW, SW, SE, NE) */
const P=[
['207/7',1,['1A','1B'],[[22.4404510,51.2373344],[22.4404728,51.2370028],[22.4408975,51.2370143],[22.4408748,51.2373460]]],
['207/8',2,['2A','2B'],[[22.4408748,51.2373460],[22.4408975,51.2370143],[22.4413170,51.2370257],[22.4412941,51.2373575]]],
['207/9',3,['3A','3B'],[[22.4412941,51.2373575],[22.4413170,51.2370257],[22.4417279,51.2370367],[22.4417052,51.2373688]]],
['207/10',4,['4A','4B'],[[22.4417052,51.2373688],[22.4417279,51.2370367],[22.4421471,51.2370481],[22.4421246,51.2373758]]],
['207/11',5,['Dom 5'],[[22.4421246,51.2373758],[22.4421471,51.2370481],[22.4425610,51.2370592],[22.4425390,51.2373817]]],
['207/12',6,['6A','6B'],[[22.4425390,51.2373817],[22.4425610,51.2370592],[22.4429744,51.2370704],[22.4429526,51.2373874]]],
['207/13',7,['Dom 7'],[[22.4429526,51.2373874],[22.4429744,51.2370704],[22.4433980,51.2370819],[22.4433766,51.2373934]]]];
const fmtPLN=v=>v.toLocaleString('pl-PL').replace(/\s/g,'\u00A0')+'\u00A0zł',SITE='https://rspinwestycje.pl/inwestycje/wrzosowy-azyl/',slug=id=>(id.startsWith('Dom')?'':'lokal-')+id.toLowerCase().replace(' ','-'); /* format linków jak na stronie: ?dom=lokal-1a */
const LAT=51.2372,LON=22.4419,LAT0=51.23720,LON0=22.44192,NORTH_SETBACK=8.5,
  /* odległość ściany północnej od tylnej granicy działki, per budynek, wg planu osiedla na stronie (SVG, podziałka 20 m); budynek 1: 8,12 m wg projektu zagospodarowania dz. 207/7 */
  SETB={1:8.12,2:9.7,3:8.9,4:8.75,5:6.36,6:8.2,7:5.64},EAST_GAP={5:6.4,7:6.46};
const toXN=([lo,la])=>[(lo-LON0)*69760,(la-LAT0)*111250];
let sel='1A',fs='all',ft='all',cmode='trawnik';
const f1=x=>x.toLocaleString('pl-PL',{maximumFractionDigits:1});
const ORDER=['1A','1B','2A','2B','3A','3B','4A','4B','Dom 5','6A','6B','Dom 7'],PARTS=['rano','w południe','wieczorem'];
const MDAYS=[[80,'III'],[111,'IV'],[141,'V'],[172,'VI'],[202,'VII'],[233,'VIII'],[264,'IX'],[294,'X']],MCACHE={};
ORDER.forEach(id=>{if(SLONCE[id])MCACHE[id]=SLONCE[id].map(g=>({g}))});
const MFULL=['marzec','kwiecień','maj','czerwiec','lipiec','sierpień','wrzesień','październik'];
/* własne ikony (proste SVG): słońce rośnie z liczbą godzin; pora roku nad miesiącem */
function sunIcon(s,size=28){s=Math.max(0,Math.min(1,s));const c=size/2,r=size*(0.13+0.13*s),L=size*(0.05+0.2*s),n=8,col=s<0.15?'#B9BBB4':'#D9A441',fill=s<0.15?'#E3E4DF':`rgba(217,164,65,${0.35+0.65*s})`;
  let rays='';for(let k=0;k<n;k++){const a=k/n*Math.PI*2,x1=c+Math.cos(a)*(r+size*0.06),y1=c+Math.sin(a)*(r+size*0.06),x2=c+Math.cos(a)*(r+size*0.06+L),y2=c+Math.sin(a)*(r+size*0.06+L);rays+=`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`}
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" class="sunic" aria-hidden="true"><g stroke="${col}" stroke-width="1.4" stroke-linecap="round">${rays}</g><circle cx="${c}" cy="${c}" r="${r.toFixed(1)}" fill="${fill}" stroke="${col}" stroke-width="1.2"/></svg>`}
const SEASON=i=>i<3?`<svg width="16" height="16" viewBox="0 0 16 16" class="seas" aria-hidden="true"><path d="M8 14V7M8 9C8 6 6 4.5 3.5 4.5 3.5 7 5.5 9 8 9ZM8 7.5C8 5 9.8 3 12.5 3 12.5 5.8 10.6 7.5 8 7.5Z" fill="none" stroke="#7F9866" stroke-width="1.2" stroke-linejoin="round"/></svg>`
  :i<6?`<svg width="16" height="16" viewBox="0 0 16 16" class="seas" aria-hidden="true"><circle cx="8" cy="8" r="3" fill="#F0DFA6" stroke="#D9A441" stroke-width="1.2"/><g stroke="#D9A441" stroke-width="1.2" stroke-linecap="round"><path d="M8 1.5v1.8M8 12.7v1.8M1.5 8h1.8M12.7 8h1.8M3.4 3.4l1.3 1.3M11.3 11.3l1.3 1.3M3.4 12.6l1.3-1.3M11.3 4.7l1.3-1.3"/></g></svg>`
  :`<svg width="16" height="16" viewBox="0 0 16 16" class="seas" aria-hidden="true"><path d="M3 13C3 7 7 3 13 3 13 9 9 13 3 13ZM3 13 9 7" fill="none" stroke="#B5763A" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
function renderCmp(){const el=document.getElementById('cmp');if(!el)return;/* widget.html: sama makieta */const ids=ORDER,got=ids.filter(id=>MCACHE[id]);
  if(!got.length){el.innerHTML='';return}
  const vals=got.flatMap(id=>MCACHE[id].map(x=>x.g)),lo=Math.min(...vals),hi=Math.max(...vals),S=v=>(v-lo+0.6)/(hi-lo+0.6);
  const avg=MDAYS.map((_,i)=>got.reduce((s,id)=>s+MCACHE[id][i].g,0)/got.length),rng=MDAYS.map((_,i)=>{const a=got.map(id=>MCACHE[id][i].g);return[Math.min(...a),Math.max(...a)]});
  const hm=v=>Math.round(v),r2=([a,b])=>hm(a)===hm(b)?`${hm(a)} h`:`${hm(a)}–${hm(b)} h`;
  document.getElementById('yrLede').textContent=`W czerwcu ogrody mają ${r2(rng[3])} słońca, w marcu ${r2(rng[0])}, w październiku ${r2(rng[7])}. Im większe słońce, tym dłużej świeci w ogrodzie. Wliczony jest cień domów i drzew rosnących za działką 1A.`;
  const strip=`<div class="yrstrip">${MDAYS.map(([,m],i)=>`<div class="yrm">${SEASON(i)}<span class="yrm__n">${MFULL[i]}</span>${sunIcon(S(avg[i]),56)}<b>${f1(avg[i])} h</b><span class="yrm__s">średnio</span></div>`).join('')}</div>`;
  const op=el.querySelector('details')?.open?' open':'';el.innerHTML=strip+`<details class="yrmore"${op}><summary class="chip">Każdy dom osobno</summary><div class="panel"><table class="cennik yeargrid"><thead><tr><th>Lokal</th>${MDAYS.map(([,m])=>`<th class="num">${m}</th>`).join('')}<th></th></tr></thead><tbody>`+
    ids.map(id=>{const m=MCACHE[id];return `<tr data-yr="${id}" class="${id===sel?'sel':''}"><td class="code">${id}</td>`+
      (m?m.map((x,i)=>`<td class="cell" title="${id}, ${MFULL[i]}: ${f1(x.g)} h">${sunIcon(S(x.g),26)}<span>${f1(x.g)}</span></td>`).join(''):MDAYS.map(()=>'<td class="cell"></td>').join(''))+`<td class="go"><a href="${SITE}?dom=${slug(id)}#domy" target="_blank" rel="noopener" title="Karta domu ${id} na stronie inwestycji">karta →</a></td></tr>`}).join('')+
    `</tbody></table></div></details>`;
  el.querySelectorAll('.go a').forEach(a=>a.onclick=e=>e.stopPropagation());el.querySelectorAll('[data-yr]').forEach(r=>r.onclick=()=>{sel=r.dataset.yr;uruchomMakiete().then(()=>paint());document.getElementById('makieta').scrollIntoView({behavior:'smooth'})})}
/* ---------- WCZYTYWANIE MAKIETY 3D ----------
   Strona startuje bez biblioteki 3D. Komputer: makieta wczytuje się sama, gdy dojdzie się do niej przewijaniem.
   Telefon: zostaje obraz z przyciskiem, makieta po stuknięciu. */
/* numer wersji z adresu tego pliku (dopisuje go tools/wersja.js) */
const WERSJA=new URL(document.currentScript.src).search;
const skrypt=src=>new Promise((ok,zle)=>{const e=document.createElement('script');e.src=src+WERSJA;e.onload=ok;e.onerror=()=>{e.remove();zle(new Error(src))};document.head.appendChild(e)});
let makietaP=null;
function uruchomMakiete(){if(makietaP)return makietaP;const st=document.getElementById('start3d'),b=st.querySelector('button'),t=b.textContent;b.textContent='Wczytuję makietę…';b.disabled=true;
  makietaP=skrypt('js/three.js').then(()=>skrypt('js/makieta.js')).then(()=>{if(!window.makietaGotowa)throw new Error('makieta');return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}).then(()=>{st.classList.add('koniec');setTimeout(()=>st.remove(),500)});
  makietaP.catch(()=>{makietaP=null;b.disabled=false;b.textContent=t;st.querySelector('p').textContent='Nie udało się wczytać makiety. Spróbuj jeszcze raz.'});return makietaP}
{const w=document.getElementById('wrap'),st=document.getElementById('start3d');st.querySelector('button').onclick=()=>uruchomMakiete().catch(()=>{});
 if(window.USTAW&&USTAW.start?USTAW.start==='auto':matchMedia('(min-width:1001px) and (pointer:fine)').matches){const io=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){io.disconnect();uruchomMakiete().catch(()=>{})}},{threshold:0.35});io.observe(w)}
 /* przyciski nad makietą działają od razu: wczytują makietę i powtarzają kliknięcie */
 document.querySelector('#makieta .toolbar').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||window.makietaGotowa)return;e.stopImmediatePropagation();uruchomMakiete().then(()=>b.click()).catch(()=>{})},true);
 document.querySelector('.journey [data-go="in"]')?.addEventListener('click',()=>uruchomMakiete().then(()=>setTimeout(()=>{paint();if(!intOn)setInterior(true)},300)).catch(()=>{}))}
/* mapka okolicy dopiero, gdy ktoś się do niej zbliża */
{const m=document.getElementById('mapa');if(m){const io=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){io.disconnect();skrypt('js/mapa.js')}},{rootMargin:'600px 0px'});io.observe(m)}}

renderCmp();
{const n=Object.values(U).filter(u=>u.s==='d').length,e=document.getElementById('nextAvail');if(e)e.textContent=`${n} z ${Object.keys(U).length} domów jest dostępnych. Rzuty, metraże i karta każdego domu.`}
/* aktywna pozycja podmenu jak na stronie */
{const links=[...document.querySelectorAll('.pnav a[href^="#"],.tabbar a')];const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)links.forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id))}),{rootMargin:'-40% 0px -55% 0px'});
links.forEach(a=>{const s=document.querySelector(a.getAttribute('href'));if(s)io.observe(s)})}
/* typografia: bez sierot – jednoliterowe spójniki i przyimki oraz liczby z jednostką łączone twardą spacją */
{const RX1=/(^|[\s(„–—])([aiouwzAIOUWZ]) +/g,RX2=/(\d) +(h|km|m²|m|min|zł|°)(?=[\s.,;:)·]|$)/g;
 const fix=root=>{const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName)?2:1});let n;
   while(n=w.nextNode()){const v=n.nodeValue,r=v.replace(RX1,'$1$2\u00A0').replace(RX1,'$1$2\u00A0').replace(RX2,'$1\u00A0$2').replace(/(Etap\w*) (I{1,3})\b/g,'$1\u00A0$2');if(r!==v)n.nodeValue=r}};
 fix(document.body);let q;new MutationObserver(()=>{clearTimeout(q);q=setTimeout(()=>fix(document.body),60)}).observe(document.body,{childList:true,subtree:true,characterData:true})}
