/* Przed publikacją: node tools/wersja.js
   Dopisuje do adresów plików numer wersji (?v=...), żeby przeglądarka nie mieszała starych plików z nowymi. */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..'),h=require('crypto').createHash('sha256');
['js','img'].forEach(d=>fs.readdirSync(path.join(R,d)).sort().forEach(f=>h.update(d+'/'+f).update(fs.readFileSync(path.join(R,d,f)))));
const v=h.digest('hex').slice(0,8),p=path.join(R,'index.html'),s=fs.readFileSync(p,'utf8');
require('./widget.js').pisz(p,s.replace(/((?:js|img)\/[\w-]+\.(?:js|webp))(?:\?v=\w+)?/g,'$1?v='+v));console.log('wersja',v);
require('./widget.js').zapisz();/* folder widget/makieta z tej samej wersji */
