/* lokalny serwer z kompresją gzip, jak na GitHub Pages: node tools/serwer.js [port] [katalog] */
const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib');
const R=path.resolve(process.argv[3]||path.join(__dirname,'..')),T={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',webp:'image/webp',avif:'image/avif',jpg:'image/jpeg',svg:'image/svg+xml',woff2:'font/woff2'};
http.createServer((q,s)=>{let f=path.join(R,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';
  if(!f.startsWith(R)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end()}
  const e=path.extname(f).slice(1),h={'content-type':T[e]||'application/octet-stream','cache-control':'max-age=600'};let b=fs.readFileSync(f);
  if(/^(html|js|css|svg)$/.test(e)){b=zlib.gzipSync(b);h['content-encoding']='gzip'}s.writeHead(200,h);s.end(b)}).listen(+process.argv[2]||8080,'127.0.0.1');
