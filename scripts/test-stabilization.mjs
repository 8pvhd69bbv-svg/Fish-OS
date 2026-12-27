import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,existsSync} from 'node:fs';
import {cacheGeneration,archiveName} from './release-info.mjs';
import {audit} from './audit.mjs';
const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
const html=read('index.html');

test('current tickets match the active ledger and have one renderer',()=>{
  const context={window:{}};
  vm.runInNewContext(read('assets/fishos-tickets-v1-0795.js'),context);
  const rows=[];
  let group;
  for(const line of read('OPEN_TICKETS.md').split(/\r?\n/)){
    if(line.startsWith('## '))group=line.slice(3).split(' —')[0];
    if(!/^\| FISH-\d+ \|/.test(line))continue;
    const [,id,feature,size,status]=line.split('|').map(v=>v.trim());
    rows.push({id,feature,size,status,group});
  }
  assert.ok(rows.length);
  assert.equal(new Set(rows.map(t=>t.id)).size,rows.length);
  assert.deepEqual(JSON.parse(JSON.stringify(context.window.fishosTickets69.tickets)),rows);
  assert.doesNotMatch(read('assets/fishos-cleanup-v1-065.js'),/ticketPage|data-c65-ticket/);
});

test('one navigation writer and shared hooks for current modules',async()=>{
  const report=await audit();
  assert.equal(report.goAssignments,0);
  assert.deepEqual(report.failures,[]);
  assert.equal(html,read(archiveName));
  for(const file of ['calendar-v1-0725','details-v1-0725','dedupe-v1','pins-v1']){
    const path='assets/fishos-'+file+'.js';
    assert.ok(html.indexOf(path)>html.indexOf('assets/fishos-partial-v1-0725.js'));
    assert.match(read(path),/fishosRender725\.register/);
    assert.ok(!report.assignmentLines.render[path]);
  }
});

test('shell includes loaded scripts and styles, scoped cache handles offline versioned GETs only',async()=>{
  const scope='https://example.test/Fish-OS/',events={},files=new Map();
  const cache={add:r=>files.set(r.url,'offline'),match:url=>files.get(url),put:(url,res)=>files.set(url,res)};
  const self={registration:{scope},location:new URL(scope),addEventListener:(name,fn)=>events[name]=fn,skipWaiting(){}};
  let response;
  const caches={open:async name=>{assert.equal(name,'fishos-pwa-v'+cacheGeneration);return cache}};
  vm.runInNewContext(read('sw.js'),{self,caches,URL,Request,fetch:async()=>{if(!response)throw Error('offline');return response}});
  await new Promise(resolve=>events.install({waitUntil:resolve}));
  for(const path of files.keys())assert.ok(existsSync(new URL(path.slice(scope.length),root)),path);
  for(const [,path] of html.matchAll(/(?:src|href)=["'](assets\/[^"'?]+\.(?:css|js))/g))assert.ok(files.has(scope+path),path);
  function request(path,options={}){
    let result;
    events.fetch({request:{url:new URL(path,scope).href,headers:new Headers(),method:'GET',...options},respondWith:value=>result=value});
    return result;
  }
  assert.equal(await request('./',{mode:'navigate'}),'offline');
  const path='assets/fishos-auth-persist-v1.js';
  assert.equal(await request(path+'?v='+cacheGeneration),'offline');
  for(const bad of ['../assets/a.js','https://other.test/',path+'?token=x',path+'?v=0','private','auth','assets/unknown.js'])assert.equal(request(bad),undefined);
  assert.equal(request(path,{method:'POST'}),undefined);
  assert.equal(request(path,{headers:new Headers({Authorization:'test'})}),undefined);
  response={status:200,type:'basic',redirected:true,clone:()=> 'updated'};
  await request(path);
  assert.equal(files.get(scope+path),'offline');
  response.redirected=false;
  await request(path);
  assert.equal(files.get(scope+path),'updated');
});

test('session restoration blocks saves, sign-out shows one banner, login restores only gated controls',()=>{
  let paint, saved=0;
  const banners=new Set();
  function control(disabled=false){
    const attrs=new Map();
    return {disabled,tagName:'INPUT',closest:()=>null,
      getAttribute:k=>attrs.get(k),setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k)};
  }
  const fields=[control(),control(true)];
  const main={prepend:b=>banners.add(b),querySelectorAll:selector=>selector==='[data-readonly91]'?
    fields.filter(f=>f.getAttribute('data-readonly91')!==undefined):fields};
  const document={body:{classList:{toggle(){}}},addEventListener(){},
    getElementById:id=>id==='main'?main:[...banners].find(b=>b.id===id),
    createElement:()=>({setAttribute(){},remove(){banners.delete(this)}})};
  const c={state:{page:'home',profile:{loggedIn:false},authRestoring:true},document,
    fishosRender725:{register:h=>paint=h.after},persistData(){saved++},setTimeout(){},setInterval(){}};
  c.window=c;
  vm.runInNewContext(read('assets/fishos-dedupe-v1.js'),c);
  assert.equal(c.persistData(),false);
  assert.equal(banners.size,0);
  assert.equal(fields[0].disabled,true);
  c.state.authRestoring=false;
  paint();paint();
  assert.equal(banners.size,1);
  assert.match([...banners][0].innerHTML,/read-only/);
  c.state.page='fishing-game';paint();
  assert.equal(banners.size,0);
  c.state.page='home';c.state.profile.loggedIn=true;paint();c.persistData();
  assert.deepEqual(fields.map(f=>f.disabled),[false,true]);
  assert.equal(saved,1);
});
