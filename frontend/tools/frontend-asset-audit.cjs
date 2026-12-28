'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=process.cwd();
const walk=dir=>fs.existsSync(dir)?fs.readdirSync(dir,{withFileTypes:true}).flatMap(item=>item.isDirectory()?walk(path.join(dir,item.name)):item.isFile()?[path.join(dir,item.name)]:[]):[];
const report=(title,files)=>{
  const sizes=files.map(file=>({file:path.relative(root,file),kb:Math.round(fs.statSync(file).size/1024)})).sort((a,b)=>b.kb-a.kb);
  console.log('\n'+title+' — '+sizes.length+' files');
  console.table(sizes.slice(0,20));
};
report('Public photos and videos',walk(path.join(root,'public/assets')).filter(file=>/\.(webp|png|jpe?g|avif|mp4|webm)$/i.test(file)));
report('Built script, style and font assets',walk(path.join(root,'dist/dsn-frontend/browser')).filter(file=>/\.(js|css|woff2?)$/i.test(file)));
console.log('Review hero LCP, lazy media, JS execution, fonts and actual Lighthouse diagnostics; file sizes alone do not establish a performance score.');
