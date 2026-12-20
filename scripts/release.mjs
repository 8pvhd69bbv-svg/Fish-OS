// Fish-OS release bump — ONE command, no hand-edited version strings.
// Usage: node scripts/release.mjs V1.108 [--apply]
// Dry-run by default. --apply: bumps VER/chip/diag BUILD, SW cache +1,
// unifies every asset ?v= cache-buster to the new SW number, copies
// index.html to Fish_OS_<version>.html (byte-identical archive).
import {readFileSync,writeFileSync,copyFileSync,readdirSync} from 'node:fs';
const version=process.argv[2], apply=process.argv.includes('--apply');
if(!/^V\d+\.\d+$/.test(version||'')){console.error('usage: release.mjs V1.108 [--apply]');process.exit(1);}
const root=new URL('../',import.meta.url);
let index=readFileSync(new URL('index.html',root),'utf8');
let sw=readFileSync(new URL('sw.js',root),'utf8');
let diag=readFileSync(new URL('assets/fishos-diag-v1.js',root),'utf8');
let system=readFileSync(new URL('assets/fishos-system-v1.js',root),'utf8');
const cur=(index.match(/const VER='(V[\d.]+)'/)||[])[1];
const swNum=Number((sw.match(/fishos-pwa-v(\d+)/)||[])[1])+1;
console.log(`${cur} -> ${version}, SW -> v${swNum}${apply?' (applying)':' (dry-run)'}`);
if(!apply)process.exit(0);
index=index.replaceAll(cur,version).replace(/\?v=\d+/g,'?v='+swNum);
diag=diag.replaceAll(cur,version).replace(/SW\d+/,'SW'+swNum);
system=system.replace(/version:'V[\d.]+'/,`version:'${version}'`);
sw=sw.replace(/fishos-pwa-v\d+/,'fishos-pwa-v'+swNum);
writeFileSync(new URL('index.html',root),index);
writeFileSync(new URL('assets/fishos-diag-v1.js',root),diag);
writeFileSync(new URL('assets/fishos-system-v1.js',root),system);
writeFileSync(new URL('sw.js',root),sw);
for(const f of readdirSync(new URL('assets/',root)).filter(f=>f.endsWith('.js'))){
  const u=new URL('assets/'+f,root),t=readFileSync(u,'utf8');
  if(t.includes(cur))writeFileSync(u,t.replaceAll(cur,version));
}
// Keep regression suites aligned with the current archive and SW.
for (const file of readdirSync(new URL('scripts/',root)).filter(f=>/^test-.*\.mjs$/.test(f))) {
  const path=new URL('scripts/'+file,root),before=readFileSync(path,'utf8');
  const after=before.replaceAll(cur,version).replaceAll(cur.replace('.','\\.'),version.replace('.','\\.'))
    .replaceAll('fishos-pwa-v'+(swNum-1),'fishos-pwa-v'+swNum)
    .replaceAll('SW'+(swNum-1),'SW'+swNum).replaceAll('?v='+(swNum-1),'?v='+swNum);
  if (before!==after) writeFileSync(path,after);
}
copyFileSync(new URL('index.html',root),new URL(`Fish_OS_${version}.html`,root));
console.log('done: index == Fish_OS_'+version+'.html, cache-bust ?v='+swNum);
