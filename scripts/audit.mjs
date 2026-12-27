/* Read-only source audit. Historical releases are recovery inputs, not deletion candidates. */
import {readFile,readdir} from 'node:fs/promises';
import vm from 'node:vm';
import {pathToFileURL} from 'node:url';
export async function audit(root=new URL('../',import.meta.url)){
 const entry=await readFile(new URL('index.html',root),'utf8'),files=await readdir(root),releases=files.filter(x=>/^Fish_OS_.*\.html$/.test(x));
 // Query strings and fragments identify browser requests, not separate files on disk.
 const refs=s=>[...s.matchAll(/\b(?:src|href)\s*=\s*["'](?:\.\/)?((?:assets|icons)\/[^"'?#]+)(?:[?#][^"']*)?["']/gi)].map(m=>m[1]);
 const scripts=[...entry.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/dgi)];
 const external=new Set(scripts.flatMap(([,attrs])=>refs(attrs)));
 const writes={render:{},go:{}};
 // Static assignment sites, including named wrappers installed through the global alias.
 // A site need not run on every route. Do not count equality checks or historical scripts.
 function inspect(file,source,offset=0){
  for(const match of source.matchAll(/\b(?:window|global|globalThis)\s*\.\s*(render|go)\s*=(?!=|>)/g)){
   const line=offset+source.slice(0,match.index).split('\n').length;
   (writes[match[1]][file]??=[]).push(line);
  }
 }
 for(const script of scripts){
  const [,attrs,body]=script;
  if(!/\bsrc\s*=/i.test(attrs))inspect('index.html',body,entry.slice(0,script.indices[2][0]).split('\n').length-1);
 }
 const current=refs(entry),all=new Set(current),failures=[];
 for(const file of releases)for(const ref of refs(await readFile(new URL(file,root),'utf8')))all.add(ref);
 // Follow the public dependencies of embedded HTML games as well as the app shell.
 for(const ref of all)if(ref.startsWith('assets/')&&ref.endsWith('.html')){
  try{
   const frame=await readFile(new URL(ref,root),'utf8');
   for(const m of frame.matchAll(/(?:src|href)=["'](stillwater-(?:game\.(?:js|css)|brown-trout\.png))["']/g)){
    const child='assets/'+m[1];
    all.add(child);
    const source=await readFile(new URL(child,root),'utf8');
    if(child.endsWith('.js'))new vm.Script(source,{filename:child});
   }
  }catch(e){failures.push(ref+': '+e.message)}
 }
 for(const ref of new Set(current)){
  try{
   const source=await readFile(new URL(ref,root),'utf8');
   if(ref.endsWith('.js')||external.has(ref)){
    new vm.Script(source,{filename:ref});
    if(external.has(ref))inspect(ref,source);
   }
  }catch(e){failures.push(ref+': '+e.message)}
 }
 const duplicates=current.filter((ref,i)=>current.indexOf(ref)!==i),assets=(await readdir(new URL('assets/',root))).map(x=>'assets/'+x),unreferenced=assets.filter(x=>!all.has(x));
 const count=sites=>Object.values(sites).reduce((sum,lines)=>sum+lines.length,0);
 return {
  localScriptCount:external.size,
  legacyInlineRenderWrappers:writes.render['index.html']?.length??0,
  legacyExternalRenderWrappers:count(writes.render)-(writes.render['index.html']?.length??0),
  renderAssignments:count(writes.render),
  goAssignments:count(writes.go),
  assignmentLines:writes,
  currentReferences:current.length,
  uniqueCurrentReferences:new Set(current).size,
  duplicateCurrentReferences:duplicates,
  historicalReleases:releases.length,
  assetsReferencedByCurrentOrHistorical:all.size,
  assetsWithoutStaticReference:unreferenced,
  currentDesignRenderer:current.filter(x=>/fishos-design-v/.test(x)),
  currentStylesheet:current.filter(x=>/fishos-ui-.*\.css$/.test(x)),
  failures
 };
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
 const output=await audit();
 console.log(JSON.stringify(output,null,2));
 if(output.failures.length||output.duplicateCurrentReferences.length)process.exitCode=1;
}
