'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const root = fs.realpathSync(path.resolve(process.cwd(),'dist/dsn-frontend/browser'));
const port = Number(process.argv[2] || 4173);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Choose a local port from 1024 to 65535');
const types = {
  '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg',
  '.webp':'image/webp','.avif':'image/avif','.ico':'image/x-icon','.woff2':'font/woff2','.woff':'font/woff',
  '.mp4':'video/mp4','.webm':'video/webm','.vtt':'text/vtt; charset=utf-8','.pdf':'application/pdf',
};
const within = file => file === root || file.startsWith(root + path.sep);
http.createServer((req,res) => {
  try {
    if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405,{Allow:'GET, HEAD'}); res.end(); return; }
    const pathname = decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
    if (pathname.split('/').some(part => part.startsWith('.')) || pathname.includes('\\') || pathname.includes('\0')) {
      res.writeHead(403); res.end(); return;
    }
    let target = path.resolve(root,'.'+pathname);
    if (!within(target)) { res.writeHead(403); res.end(); return; }
    if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
      if (path.extname(pathname)) { res.writeHead(404); res.end(); return; }
      target=path.join(root,'index.html');
    }
    target=fs.realpathSync(target);
    if (!within(target)) { res.writeHead(403); res.end(); return; }
    const stat=fs.statSync(target), ext=path.extname(target).toLowerCase();
    const headers={
      'Content-Type':types[ext] || 'application/octet-stream',
      'Cache-Control': /-[A-Za-z0-9]{8}\.(?:js|css|woff2)$/.test(target) ? 'public, max-age=31536000, immutable' : 'no-cache',
      'X-Content-Type-Options':'nosniff',
      'Accept-Ranges':'bytes',
      'Vary':'Accept-Encoding',
    };
    let start=0,end=stat.size-1,status=200;
    if(req.headers.range){
      const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
      if(!match || (!match[1]&&!match[2])) { res.writeHead(416,{'Content-Range':'bytes */'+stat.size});res.end();return; }
      if(!match[1]) start=Math.max(0,stat.size-Number(match[2]));
      else {start=Number(match[1]);if(match[2])end=Math.min(Number(match[2]),end);}
      if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>end||start>=stat.size){
        res.writeHead(416,{'Content-Range':'bytes */'+stat.size});res.end();return;
      }
      status=206;headers['Content-Range']='bytes '+start+'-'+end+'/'+stat.size;
    }
    const gzip = status===200 && stat.size>1024 && /\.(html|css|js|json|svg|vtt)$/.test(target)
      && /(?:^|,)\s*gzip\s*(?:,|$)/.test(req.headers['accept-encoding']||'');
    if(gzip) headers['Content-Encoding']='gzip'; else headers['Content-Length']=Math.max(0,end-start+1);
    res.writeHead(status,headers);
    if(req.method==='HEAD'||stat.size===0){res.end();return;}
    const file=fs.createReadStream(target,{start,end});
    file.on('error',()=>res.destroy());
    res.on('close',()=>file.destroy());
    if(gzip){const compressor=zlib.createGzip();compressor.on('error',()=>res.destroy());file.pipe(compressor).pipe(res);}
    else file.pipe(res);
  } catch { if(!res.headersSent)res.writeHead(400);res.end(); }
}).listen(port,'127.0.0.1',()=>console.log('Local production preview: http://127.0.0.1:'+port));
