import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const html=read('index.html');
const source=html.slice(html.indexOf('// FISH-014 session 7.'),html.indexOf('// End shared V34'));
test('late routes own output, outer decorators run once and fallback keeps context',()=>{
 const log=[];
 const w={render(arg){log.push(this.id,arg);return 42}};
 const state={page:'other'};
 vm.runInNewContext(source,{window:w,state});
 const register=w.render.registerLegacyPage;
 register(['upload'],()=>log.push('upload'));
 register(['locations','maps'],p=>log.push(p),()=>log.push('inventory'));
 register(['locations'],()=>{log.push('try');return false},()=>log.push('review'));
 register(['fishing-game'],()=>log.push('concept'),()=>log.push('decorate'));
 register(['fishing-game','packing'],p=>log.push(p,'navigation'),()=>log.push('navigation'));
 register(['trips'],()=>log.push('trips','tools'),()=>log.push('tools'));
 assert.equal(w.render.call({id:'ctx'},'argument'),42);
 assert.deepEqual(log,['ctx','argument','inventory','review','decorate','navigation','tools']);
 for(const [page,expected] of Object.entries({
  upload:['upload','inventory','review','decorate','navigation','tools'],
  locations:['try','locations','review','decorate','navigation','tools'],
  maps:['maps','review','decorate','navigation','tools'],
  'fishing-game':['fishing-game','navigation','tools'],
  packing:['packing','navigation','tools'],trips:['trips','tools']
 })){
  log.length=0; state.page=page; w.render(); assert.deepEqual(log,expected);
 }
});
test('installation icons retain embedded Rio and use the declared dimensions',()=>{
 const embedded=html.match(/rel="apple-touch-icon" sizes="180x180" href="data:image\/png;base64,([^"]+)/)[1];
 const icon=fs.readFileSync(new URL('../icons/apple-touch-icon.png',import.meta.url));
 assert.deepEqual(icon,Buffer.from(embedded,'base64'));
 for(const {src,sizes} of JSON.parse(read('manifest.webmanifest')).icons.filter(x=>x.type==='image/png')){
  const png=fs.readFileSync(new URL('../'+src,import.meta.url));
  assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),sizes);
 }
});
test('Bench group, one-line brand and flexible measurement rows',()=>{
 const css=read('assets/fishos-system-v1.css');
 assert.ok(read('assets/fishos-system-v1.js').includes("['Bench',"));
 for(const selector of ['.brand small','#species79-groups .fishrow','.ui68-progress'])assert.ok(css.includes(selector));
});

test('small phone header keeps a full-height account button within 320px',()=>{
 const css=read('assets/fishos-system-v1.css');
 assert.match(css,/@media\(max-width:359px\)[^@]*#accountBtn\{[^}]*flex:0 0 62px!important/);
 assert.match(css,/#accountBtn\{min-height:var\(--fos-touch\)!important/);
});

test('V34–39 handlers preserve aliases, country exclusions, fallback and animation order',()=>{
 const calls=[],main={};
 const ctx={state:{},DATA:{rods:[]},document:{getElementById:()=>main},
  render(){calls.push('previous')},side(){},mobile(){},topAuth(){},
  console:{error(){calls.push('error')}},routeAnimation39(){calls.push('animation')},
  setTimeout(fn){fn()},v34ListFiles(){calls.push('files')},
  shell:()=>{throw Error('fallback')},countryPage39:page=>page};
 for(const fn of ['patternsPage','materialsPage','researchPage','iconPage','uploadPage','fishIndex38','resources39','flyIndex39'])ctx[fn]=()=>fn;
 ctx.window=ctx;vm.createContext(ctx);
 vm.runInContext(source,ctx);
 function block(first,end){
  const i=html.indexOf(first),j=html.indexOf(end,i);
  assert.ok(i>=0&&j>i,first);
  vm.runInContext(html.slice(i,j),ctx);
 }
 block("register(['fly-inventory'",'// Rename only the old import');
 block("window.render.registerLegacyPage(['upload','custom-icons'",'// Refresh after hydration');
 block("window.render.registerLegacyPage(['fish-tracker','fish-list']", '})();');
 block('const owns39=', '})();');
 for(const [page,view] of Object.entries({
   'fly-inventory':'materialsPage','fly-materials':'materialsPage','fly-tying-materials':'materialsPage',
   'fly-patterns':'flyIndex39','fly-pattern-index':'flyIndex39','flyting-patterns':'flyIndex39',
   'fish-list':'fishIndex38','fish-tracker':'fishIndex38','custom-icons':'iconPage','upload-guide':'iconPage',
   'custom-icons-upload-guide':'iconPage',upload:'uploadPage',research:'researchPage',
   resources:'resources39','destination-canada':'destination-canada',
   'destination-location-lake':'',journal:'','rod-list':''
 })){
  calls.length=0;main.innerHTML='';ctx.state.page=page;ctx.render();
  assert.equal(main.innerHTML,view,page);
  const expected=page==='rod-list'?['error','previous']:!view?['previous']:['upload','research'].includes(page)?['files']:[];
  assert.deepEqual(calls,[...expected,'animation'],page);
 }
});

test('option A keeps the left-facing fish and uses the four selected Rio paths',()=>{
 for(const [name,mark] of Object.entries({fly:'M15.8 9.8C13.6 5.6',rod:'M3.8 20.8 20.2 3.8',
  compass:'M12 5v1.4M12 17.6',calendar:'x="13.8" y="15.8"'})){
  assert.ok(read('icons/'+name+'.svg').includes(mark),name);
  assert.ok(read('assets/fishos-icons-a-v1.js').includes(mark),name);
 }
 const keeper=read('icons/fish.svg');
 assert.ok(keeper.includes('M2.6 11.2C5 8 8.4 6.2 12.4 6.4'));
});
