/* Makieta 3D Wrzosowego Azylu na dowolnej stronie. Wklejka i ustawienia: INSTRUKCJA.md
   Ten plik wstawia ramkę z makietą i obsługuje pełny ekran (także na iPhonie). Ramka oddziela style makiety od stylów strony. */
(()=>{
  /* gdy wtyczka do przyspieszania strony sklei skrypty, adres pliku jest inny: wtedy adres domyślny */
  const s=document.currentScript,src=s&&/\/widget\.js(\?|$)/.test(s.src)?s.src:'https://emagda806.github.io/wrzosowy-azyl/widget/widget.js',ADRES=new URL('makieta/index.html',src).href,
    USTAWIENIA=['dom','widok','miesiac','godzina','start','przyciski','slonce','pasek','budowa','opisy','linki','kolor','tlo'];
  function wstaw(el){if(el.dataset.gotowe)return;el.dataset.gotowe='1';
    const f=document.createElement('iframe'),tel=matchMedia('(max-width:760px)').matches;
    const q=new URLSearchParams({v:/*wersja*/'8b812237'});USTAWIENIA.forEach(k=>el.dataset[k]&&q.set(k,el.dataset[k]));f.src=ADRES+'?'+q;f.title='Makieta 3D osiedla Wrzosowy Azyl';f.loading='lazy';f.allow='fullscreen';f.allowFullscreen=true;
    const ZWYKLY=`display:block;box-sizing:border-box;width:100%;max-width:none;min-width:0;margin:0;padding:0;border:0;height:${tel?'min(76vh,660px)':'min(88vh,900px)'}`;
    const zwykly=()=>{f.style.cssText=ZWYKLY;if(el.dataset.wysokosc)f.style.height=el.dataset.wysokosc};zwykly();
    let pelny=false,html='',body='';
    const ustaw=on=>{if(on===pelny)return;pelny=on;const H=document.documentElement.style,B=document.body.style;
      if(on){el.style.minHeight=f.offsetHeight+'px';html=H.overflow;body=B.overflow;H.overflow=B.overflow='hidden';
        f.style.cssText='display:block!important;box-sizing:border-box!important;position:fixed!important;inset:0!important;width:100vw!important;max-width:none!important;height:100vh!important;height:100dvh!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;z-index:2147483647!important';
        /* nad wszystkim, nawet gdy strona ma animowane sekcje albo przyklejony nagłówek */
        if(f.showPopover){f.setAttribute('popover','manual');try{f.showPopover()}catch(e){f.removeAttribute('popover')}}}
      else{if(f.hasAttribute('popover')){try{f.hidePopover()}catch(e){}f.removeAttribute('popover')}zwykly();H.overflow=html;B.overflow=body;el.style.minHeight=''}};
    addEventListener('message',e=>{if(e.source!==f.contentWindow||!e.data||typeof e.data.wrzosowyAzyl!=='string')return;const m=e.data.wrzosowyAzyl;
      if(m==='gotowy')f.contentWindow.postMessage({wrzosowyAzyl:'jestem'},'*');else if(m==='pelny')ustaw(true);else if(m==='zwykly')ustaw(false)});
    addEventListener('keydown',e=>{if(e.key==='Escape'&&pelny)f.contentWindow.postMessage({wrzosowyAzyl:'zamknij'},'*')});
    el.appendChild(f)}
  const start=()=>document.querySelectorAll('.wrzosowy-azyl-makieta').forEach(wstaw);
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start):start();
})();
