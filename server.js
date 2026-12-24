'use strict';
const http = require('node:http');
const { readFileSync, readdirSync } = require('node:fs');
const { join, extname } = require('node:path');
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.mp3':'audio/mpeg','.svg':'image/svg+xml','.woff':'font/woff','.webmanifest':'application/manifest+json'};
const root = join(__dirname, 'public');
const files = new Map(readdirSync(root,{recursive:true}).filter(p=>types[extname(p)]).map(p=>['/'+p.replaceAll('\\','/'),readFileSync(join(root,p))]));
http.createServer((req,res)=>{
  let path=req.url.split('?')[0];
  if(path==='/') path='/index.html';
  if(path==='/health') return res.end('ok');
  let file=files.get(path);
  if(!file || !['HEAD','GET'].includes(req.method)) {res.writeHead(404);return res.end();}
  const headers={'Content-Type':types[extname(path)], 'X-Content-Type-Options':'nosniff',
    'Cache-Control':/^\/(art|audio)\//.test(path)?'public,max-age=86400':'no-cache',
    'Referrer-Policy':'no-referrer', 'Accept-Ranges':'bytes'};
  let status=200;
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  if(range){
    const from=Number(range[1]),to=Math.min(range[2]?Number(range[2]):file.length-1,file.length-1);
    if(from>to){res.writeHead(416,{'Content-Range':'bytes */'+file.length});return res.end()}
    headers['Content-Range']='bytes '+from+'-'+to+'/'+file.length;
    file=file.subarray(from,to+1);status=206;
  }
  res.writeHead(status,{...headers,'Content-Length':file.length});res.end(req.method==='HEAD'?undefined:file);
}).listen(Number(process.env.PORT)||8080,'0.0.0.0',()=>console.log('Mexés ready'));
