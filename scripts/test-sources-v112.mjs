import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const editor = read('index.html').split('\n').find(line => line.startsWith('window.fishos53LinkEdit=i=>'));
const scripts = ['dedupe-v1', 'backend-v1', 'sources-v112'].map(name => read('assets/fishos-' + name + '.js'));

function fixture() {
  const data = {links: [
    {id:'a', country:'Peru', title:'Waters', url:'https://example.org/first', category:'Watersheds', extra:12},
    {id:'b', title:'Birding', url:'https://example.org/second', category:'Research'}
  ], destination_notes:[{country:'Peru', source_id:'missing'}, {country:'Chile', source:'Waters'}],
    field_settings:{other:true}};
  const ctx = {URL, FishOS:{}, DATA:data, fishStorage:{scope:'project:alpha'},
    state:{page:'resources', profile:{userId:'alpha', loggedIn:true},privateHydrated:true},
    fishosRender725:{register(h) {ctx.hooks=h;}}, saves:0, persistData(){ctx.saves++;},
    array:x=>x, esc:String, alert:message=>{ctx.warning=message;}, closeModal(){}, render(){}};
  ctx.window=ctx;
  vm.createContext(ctx);
  vm.runInContext(scripts[0],ctx);
  vm.runInContext(scripts[1],ctx);
  vm.runInContext(editor,ctx);
  vm.runInContext(scripts[2],ctx);
  const fields = {};
  ctx.Option = class { constructor(label, value) {Object.assign(this,{label,value});} };
  ctx.document = {querySelector:()=>null, createElement:()=>({append(){},setAttribute(){}}), getElementById:id=>fields[id]};
  ctx.openModal = () => {
    fields.f53category={id:'f53category', value:'Research', replaceWith(input){fields.f53category=input;}};
    fields.f53title={value:'Waters'};
    fields.f53url={value:'https://example.org/first'};
    fields.f53notes={value:'notes'};
    fields.f53save={isConnected:true};
  };
  return {ctx, data, fields, ...ctx.FishOS.sources};
}

test('existing editor preserves imported categories and metadata and saves trimmed custom categories',()=>{
  const {ctx,data,fields,choices}=fixture();
  ctx.fishos53LinkEdit(0);
  assert.equal(fields.f53category.value,'Watersheds');
  fields.f53category.value='  Travel guides ';
  fields.f53save.onclick();
  assert.equal(ctx.saves,1);
  const restored=JSON.parse(JSON.stringify(data.links));
  assert.equal(restored[0].category,'Travel guides');
  assert.equal(restored[0].extra,12);
  assert.equal(restored[0].id,'a');
  assert.deepEqual([...choices([...restored,{category:'travel GUIDES'}])].slice(4),['Travel guides']);
});

test('reject reserved category, stale edit and account switch without saving',()=>{
  const {ctx,data,fields}=fixture();
  ctx.fishos53LinkEdit(0);
  fields.f53category.value='all';
  fields.f53save.onclick();
  assert.match(ctx.warning,/other than All/);
  fields.f53category.value='Guides';
  data.links[0].title='updated';
  fields.f53save.onclick();
  assert.match(ctx.warning,/changed/);
  ctx.fishos53LinkEdit(0);
  ctx.state.profile.userId='beta';
  fields.f53save.onclick();
  assert.match(ctx.warning,/Account changed/);
  assert.equal(ctx.saves,0);
});

test('custom filter respects original card indexes and resets when account changes',()=>{
  const {ctx,data}=fixture();
  const chips=['All','Research'].map(textContent=>({textContent,classList:{toggle(){}},setAttribute(){}}));
  let selector;
  const toolbar={querySelectorAll:()=>chips,append(label){selector=label.pick;}};
  chips[0].closest=()=>toolbar;
  const cards=data.links.map((x,i)=>({style:{},querySelector:s=>s==='.titlebar'?{textContent:'Research'}:
    {getAttribute:()=> 'fishos53LinkEdit('+i+')'}}));
  ctx.document.createElement=()=>({append(pick){this.pick=pick;}});
  ctx.document.getElementById=()=>({querySelector:()=>chips[0],querySelectorAll:()=>cards});
  ctx.fishosPartial725={resourceGroups:()=>data.links.map((x,i)=>[{x,i}])};
  ctx.render=()=>{cards.forEach(x=>x.style={});ctx.hooks.before();ctx.hooks.after();};
  ctx.render();
  selector.value='Watersheds';
  selector.onchange();
  assert.equal(cards[1].style.display,'none');
  assert.equal(cards[0].style.display,undefined);
  ctx.state.profile.userId='beta';
  ctx.fishStorage.scope='project:beta';
  ctx.render();
  assert.equal(cards[1].style.display,undefined);
  assert.equal(ctx.saves,0);
});

test('country matches are suggestions only, unresolved IDs cannot be verified, review survives reload and resets on URL change',()=>{
  const {ctx,data,reviewRows,record}=fixture();
  const [row,missing]=reviewRows(data,'peru');
  assert.equal(row.status,'');
  assert.equal(missing.status,'unresolved');
  assert.throws(()=>record(ctx.fishStorage.scope,'peru',missing,'verified'));
  assert.equal(ctx.saves,0);
  record(ctx.fishStorage.scope,'peru',row,'verified');
  assert.equal(ctx.saves,1);
  assert.equal(data.field_settings.other,true);
  const restored=JSON.parse(JSON.stringify(data));
  assert.equal(reviewRows(restored,'peru')[0].status,'verified');
  assert.equal(reviewRows(restored,'chile')[0].status,'');
  record(ctx.fishStorage.scope,'peru',row,'rejected');
  assert.equal(reviewRows(data,'peru')[0].status,'rejected');
  record(ctx.fishStorage.scope,'peru',row,'unverified');
  assert.equal(reviewRows(data,'peru')[0].status,'unverified');
  restored.links[0].url='https://example.org/changed';
  assert.equal(reviewRows(restored,'peru')[0].status,'');
});

test('country reviews guard stale records, logout, hydration and account ownership',()=>{
  const {ctx,data,reviewRows,record}=fixture();
  const row=reviewRows(data,'peru')[0];
  const write=()=>record('project:alpha','peru',row,'verified');
  ctx.state.privateHydrated=false;
  assert.throws(write);
  ctx.state.privateHydrated=true;
  ctx.state.profile.loggedIn=false;
  assert.throws(write);
  ctx.state.profile.loggedIn=true;
  ctx.fishStorage.scope='project:beta';
  assert.throws(write);
  ctx.fishStorage.scope='project:alpha';
  data.links[0].title='replacement';
  assert.throws(write);
  assert.equal(data.field_settings.country_source_reviews,undefined);
  assert.equal(ctx.saves,0);
});

test('manual country link stays pending until reviewed and a refused save preserves prior status',()=>{
  const {ctx,data,reviewRows,record}=fixture();
  const link=data.links[1];
  record(ctx.fishStorage.scope,'peru',{link,id:link.id,title:link.title,url:link.url},'unverified');
  const row=reviewRows(data,'peru').find(x=>x.id==='b');
  assert.equal(row.status,'unverified');
  ctx.persistData=()=>false;
  assert.throws(()=>record(ctx.fishStorage.scope,'peru',row,'verified'),/Save unavailable/);
  assert.equal(reviewRows(data,'peru').find(x=>x.id==='b').status,'unverified');
});
