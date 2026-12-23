/* Składa folder widget/makieta (sama makieta, do osadzenia na innej stronie) z plików strony: node tools/widget.js
   Uruchamia się też samo z tools/wersja.js. Zawartości widget/makieta nie poprawia się ręcznie.
   Pliki pisane ręcznie: widget/widget.js, widget/przyklad.html, widget/INSTRUKCJA.md */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..'),CEL=path.join(R,'widget','makieta');
const PLIKI=['js/slonce-dane.js','js/strona.js','js/three.js','js/makieta.js','img/teren.webp','img/makieta.webp','img/makieta-m.webp'];
function strona(){const h=fs.readFileSync(path.join(R,'index.html'),'utf8');
 const wez=(rx,co)=>{const m=h.match(rx);if(!m)throw new Error('widget: brak w index.html: '+co);return m[1]};
 const styl=wez(/<style>([\s\S]*?)<\/style>/,'style'),czcionki=wez(/((?:<link rel="preload"[^>]*>\s*)+)/,'czcionki'),skrypty=wez(/((?:<script src="js\/[^>]*><\/script>\s*)+)<\/body>/,'skrypty');
 const panel=wez(/<section class="section" id="makieta">[\s\S]*?(<div class="panel">[\s\S]*?)\s*<\/section>/,'makieta');
 return `<!DOCTYPE html>
<!-- Plik składa tools/widget.js. Nie poprawiać ręcznie. -->
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex,nofollow">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="data:,">
<title>Makieta 3D osiedla Wrzosowy Azyl</title>
${czcionki.trim()}
<style>${styl}</style>
<style>
/* tylko widget: makieta wypełnia ramkę */
html,body{height:100%}
body.widget{padding:0!important;background:transparent}
.widget #makieta{display:flex;flex-direction:column;height:100%}
.widget #makieta>.panel{flex:1;min-height:0;display:flex;flex-direction:column;margin:0!important}
.widget .toolbar,.widget .panel__foot,.widget .seclink{flex:none}
.widget:not(.is-full) #wrap{flex:1;height:auto!important;min-height:0!important}
.widget .seclink{margin:0;padding:8px 2px 0;font-size:12px}
.bez-przyciskow .toolbar,.bez-opisow .panel__foot,.bez-slonca #heatBtn,.bez-slonca #heatProg,.bez-paska .sunbar:not(#buildbar),.bez-slonca #sunInfo,.bez-budowy #buildBtn,.bez-slonca.bez-budowy .tgroup:has(#heatBtn){display:none!important}
/* bez paska pór roku reszta zjeżdża na dół (chyba że jest tam pasek budowy) */
.bez-paska #wrap:has(#buildbar[style*=none]) .obrot{bottom:16px}.bez-paska #wrap:has(#buildbar[style*=none]) .tip{bottom:24px}
.bez-slonca .panel__foot{justify-content:flex-end}
@media(max-width:760px){.bez-paska .viewbar{bottom:10px}.bez-paska body.is-full .viewbar{bottom:max(28px,env(safe-area-inset-bottom))}.bez-paska body.is-full .walkpad{bottom:88px}}
/* na telefonie osi budowy i tak nie ma, więc bez mapy słońca grupa byłaby pusta */
@media(max-width:760px){.bez-slonca .tgroup:has(#heatBtn){display:none!important}}
</style>
<script>
/* ustawienia z adresu (?dom=3A&widok=ogrod...); nieznane wartości są pomijane */
const USTAW=(()=>{const q=new URLSearchParams(location.search),z=(k,rx)=>{const v=q.get(k)||'';return rx.test(v)?v:''},hex=/^#[0-9a-f]{6}$/i;
  return{dom:z('dom',/^([1-46][AB]|5|7)$/i).toUpperCase(),widok:z('widok',/^(ulica|ogrod|gora)$/),miesiac:z('miesiac',/^(mar|cze|wrz|gru|dzis)$/),godzina:z('godzina',/^\\d{1,2}(\\.\\d+)?$/),start:z('start',/^(auto|klik)$/),przyciski:z('przyciski',/^nie$/),slonce:z('slonce',/^tak$/),pasek:z('pasek',/^nie$/),budowa:z('budowa',/^nie$/),opisy:z('opisy',/^nie$/),linki:z('linki',/^tu$/),kolor:z('kolor',hex),tlo:z('tlo',hex)}})();window.USTAW=USTAW;
/* bez ustawienia: na komputerze sama, także w węższej kolumnie, na telefonie po stuknięciu */
if(!USTAW.start)USTAW.start=matchMedia('(min-width:761px) and (pointer:fine)').matches?'auto':'klik';
{const s=document.documentElement;if(USTAW.kolor)s.style.setProperty('--c-wrzos',USTAW.kolor);if(USTAW.tlo)s.style.setProperty('--c-papier',USTAW.tlo);if(USTAW.przyciski)s.classList.add('bez-przyciskow');if(!USTAW.slonce)s.classList.add('bez-slonca');if(USTAW.pasek)s.classList.add('bez-paska');if(USTAW.budowa)s.classList.add('bez-budowy');if(USTAW.opisy)s.classList.add('bez-opisow')}
</script>
</head>
<body class="widget">
<main id="makieta" aria-label="Makieta 3D osiedla Wrzosowy Azyl">
  ${panel}
</main>
<div hidden><div id="rank"></div></div><!-- ranking słońca jest tylko na głównej stronie -->
<script>
{const d=document.getElementById('doy'),g=document.getElementById('hour'),n=new Date();
 if(USTAW.miesiac)d.value=USTAW.miesiac==='dzis'?Math.floor((Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())-Date.UTC(n.getFullYear(),0,0))/864e5):{mar:80,cze:172,wrz:266,gru:355}[USTAW.miesiac];
 if(USTAW.godzina)g.value=USTAW.godzina;
 if(USTAW.linki)document.addEventListener('click',e=>{const a=e.target.closest('a[target=_blank]');if(a)a.target='_top'},true);
 /* po wczytaniu strona.js, przed startem makiety */
 document.addEventListener('DOMContentLoaded',()=>{if(USTAW.dom)sel=/\\d$/.test(USTAW.dom)?'Dom '+USTAW.dom:USTAW.dom;
  if(USTAW.widok){const f=uruchomMakiete;let raz=0;uruchomMakiete=()=>f().then(()=>{if(!raz++)goCam(USTAW.widok)})}})}
/* pełny ekran w ramce: powiększa ją widget.js na stronie; bez niego pełny ekran przeglądarki */
if(parent!==window){let byl=false;const wyslij=m=>parent.postMessage({wrzosowyAzyl:m},'*');
  addEventListener('message',e=>{if(e.source!==parent||!e.data)return;if(e.data.wrzosowyAzyl==='jestem')window.wRamce=true;if(e.data.wrzosowyAzyl==='zamknij'&&document.body.classList.contains('is-full'))document.getElementById('fsBtn').click()});
  new MutationObserver(()=>{const on=document.body.classList.contains('is-full');if(on===byl)return;byl=on;if(window.wRamce)wyslij(on?'pelny':'zwykly');else if(on&&!document.fullscreenElement&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{})}).observe(document.body,{attributes:true,attributeFilter:['class']});
  wyslij('gotowy')}
</script>
${skrypty.trim()}
</body>
</html>
`}
/* zapis tylko przy zmianie i w całości naraz (plik obok, potem zamiana), żeby dwa równoczesne uruchomienia nie wyzerowały pliku */
function pisz(p,t){const b=Buffer.from(t);if(fs.existsSync(p)&&fs.readFileSync(p).equals(b))return;const q=p+'.tmp'+process.pid;fs.writeFileSync(q,b);fs.renameSync(q,p)}
/* nazwa pliku -> zawartość */
function zloz(){const h=strona(),m=new Map([['index.html',Buffer.from(h)]]);const fonty=[...new Set([...h.matchAll(/fonts\/[\w-]+\.woff2/g)].map(x=>x[0]))];
 [...PLIKI,...fonty].forEach(f=>m.set(f,fs.readFileSync(path.join(R,f))));return m}
const pliki=(d,p='')=>fs.existsSync(d)?fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?pliki(path.join(d,e.name),p+e.name+'/'):[p+e.name]):[];
/* numer wersji widgetu: dopisany do adresów w widget.js i przyklad.html, żeby przeglądarka nie łączyła starych plików z nowymi */
const RECZNE=['widget.js','przyklad.html'].map(f=>path.join(R,'widget',f)),NR=/(\/\*wersja\*\/'|widget\.js\?v=)\w*/g;
function numery(m){const h=require('crypto').createHash('sha256'),T=RECZNE.map(p=>{const t=fs.readFileSync(p,'utf8');if(!t.match(NR))throw new Error('widget: pusty albo uszkodzony plik '+p);return t.replace(NR,'$1')});m.forEach((b,f)=>h.update(f).update(b));T.forEach(t=>h.update(t));const v=h.digest('hex').slice(0,8);return T.map(t=>t.replace(NR,'$1'+v))}
const aktualny=()=>{const m=zloz(),j=pliki(CEL);return numery(m).every((t,i)=>t===fs.readFileSync(RECZNE[i],'utf8'))&&j.length===m.size&&j.every(f=>m.has(f)&&m.get(f).equals(fs.readFileSync(path.join(CEL,f))))};
function zapisz(){const m=zloz();numery(m).forEach((t,i)=>pisz(RECZNE[i],t));pliki(CEL).filter(f=>!m.has(f)).forEach(f=>fs.unlinkSync(path.join(CEL,f)));m.forEach((b,f)=>{const p=path.join(CEL,f);fs.mkdirSync(path.dirname(p),{recursive:true});pisz(p,b)});
 const z=require('zlib'),kb=x=>Math.round(x/1024)+' KB',B=[...m],s=B.reduce((a,[,b])=>a+b.length,0),g=B.reduce((a,[f,b])=>a+(/\.(js|html)$/.test(f)?z.gzipSync(b).length:b.length),0);
 console.log('widget/makieta: plików '+m.size+', na dysku '+kb(s)+', do pobrania najwyżej '+kb(g))}
module.exports={zapisz,aktualny,pisz};if(require.main===module)zapisz();
