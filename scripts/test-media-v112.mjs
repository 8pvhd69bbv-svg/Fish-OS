import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source = readFileSync(new URL('../assets/fishos-media-v112.js', import.meta.url),'utf8');
const file = {id:'photo', original_name:'steelhead.jpg', path:'a/research/p', mime_type:'image/jpeg', user_id:'a', bucket_id:'fishos-private', size_bytes:100};
const movie = {...file,id:'movie',original_name:'water.mp4',mime_type:'video/mp4',path:'a/research/v'};

function app(rows = [file,movie]) {
  class Node {
    isConnected = true; children = []; style = {}; value = '';
    append(...items){ this.children.push(...items); }
    replaceChildren(...items){ this.children = items; }
    add(option){ this.append(option); }
  }
  const ui = {}, calls = [], urls = new Set();
  const storage = {
    async download(path){ calls.push(['download',path]); return {data:{}}; },
    async upload(path){ calls.push(['upload',path]); return {}; },
    async remove(paths){ calls.push(['remove',paths]); return {}; }
  };
  const client = {
    storage:{from(name){assert.equal(name,'fishos-private');return storage;}},
    from(name){
      assert.equal(name,'fishos_files');
      const where = {};
      return {
        select(){return this;}, eq(k,v){ where[k]=v;return this; },order(){return this;},
        async range(start,end){
          assert.equal(where.user_id,'a');
          calls.push(['query',start]);
          return {data:rows.filter(row => !where.id || where.id===row.id).slice(start,end+1)};
        },
        async insert(row){
          calls.push(['insert',row]);
          if(ctx.rejectInsert)return {error:true};
          rows.push({...row,id:'new'});return {};
        }
      };
    }
  };
  const ctx = {
    state:{privateHydrated:true, profile:{loggedIn:true,userId:'a'},supabase:{url:'project'}},
    fishStorage:{scope:'project:a'}, supabaseClient:client,
    DATA:{fish:[{species:'Steelhead',date:'2026-01-01'}],trips:[{id:'trip1',name:'Coast'}],field_settings:{keep:true}},
    fishosSpecies79:{canonical:x=>x,rows:()=>[{name:'Steelhead'}]},
    fishosPages71:{imageType:t=>t==='image/jpeg'},
    fishosRender725:{register(hook){ctx.render=hook.before;}},
    addEventListener(){}, MutationObserver:class{observe(){} disconnect(){}},
    URL:{createObjectURL(){const id='blob:'+Math.random();urls.add(id);return id;},revokeObjectURL(id){urls.delete(id);}},
    Option:class{constructor(text,value){Object.assign(this,{text,value});}},
    document:{createElement:tag=>Object.assign(new Node(),{tag}),getElementById:()=>ui.host},
    openModal(title,html){
      ctx.html=html;
      const nodes = [...html.matchAll(/data-m="(\w+)"/g)].map(([,m])=>ui[m]=Object.assign(new Node(),{dataset:{m}}));
      ui.host = Object.assign(new Node(),{querySelectorAll:()=>nodes});
    },
    closeModal(){ui.host.isConnected=false;},
    persistData(){calls.push(['persist']);},syncCloud:async()=>!ctx.rejectSave,
    crypto:{randomUUID:()=> 'uuid'}
  };
  ctx.window=ctx;
  vm.runInNewContext(source,ctx);
  return {ctx,ui,urls,calls,storage,open:ctx.FishMedia.open};
}
test('signed out, stale scope or still loading never queries private files',async()=>{
  const {ctx,calls,open}=app();
  ctx.state.profile.loggedIn=false;await open();
  ctx.state.profile.loggedIn=true;ctx.state.privateHydrated=false;await open();
  ctx.state.privateHydrated=true;ctx.fishStorage.scope='project:b';await open();
  assert.match(ctx.html,/Sign in/);
  assert.deepEqual(calls,[]);
});
test('filters paths, owner, bucket and type, pages through catalog and releases blob previews',async()=>{
  const {ui,urls,open,ctx,calls}=app([...Array(200).fill({...file,user_id:'b'}), {...file,path:'a/../b'},
    {...file,bucket_id:'public'}, {...file,mime_type:'image/svg+xml'}, file,movie]);
  await open();
  assert.equal(ui.grid.children.length,2);
  assert.equal(calls[1][1],200);
  await new Promise(setImmediate); assert.equal(urls.size,1);
  ui.kind.value='video';ui.kind.onchange();
  assert.equal(urls.size,0);
  ui.grid.children[0].onclick();await new Promise(setImmediate);
  assert.equal(ui.frame.children[0].tag,'video');
  assert.equal(ui.frame.children[0].controls,true);
  ctx.state.profile.userId='b';ctx.render();
  assert.equal(urls.size,0);
  assert.equal(ui.host.isConnected,false);
});
test('links survive record reordering, cloud errors are visible and clearing keeps files',async()=>{
  const {ctx,ui,open,calls}=app();
  await open();
  ui.grid.children[0].onclick();ui.fish.value='0';ui.fish.onchange();ui.trips.value='0';
  ctx.rejectSave=true;
  await ui.save.onclick();
  assert.match(ui.message.textContent,/unconfirmed/);
  const link=ctx.DATA.field_settings.media_links.photo;
  assert.equal(link.fish.media_id,ctx.DATA.fish[0].media_id);
  assert.equal(link.trips.id,'trip1');assert.equal(link.species,'Steelhead');
  ctx.DATA.fish.unshift({name:'Other'});
  ui.back.onclick();ui.search.value='Coast';ui.search.oninput();
  assert.equal(ui.grid.children.length,1);
  ui.grid.children[0].onclick();assert.equal(ui.fish.value,'1');
  ctx.rejectSave=false;
  await ui.clear.onclick();
  assert.equal(ctx.DATA.field_settings.keep,true);
  assert.equal(ctx.DATA.field_settings.media_links.photo,undefined);
  assert.equal(calls.some(([name])=>name==='remove'),false);
});
test('guarded private upload, duplicate prevention, supported types and rollback',async()=>{
  const {ctx,ui,open,calls}=app();
  const f={name:'boat.mp4',size:9,type:'video/mp4'};
  await open();
  ui.files.files=[f,f,{...f,type:'text/html'}];await ui.upload.onclick();
  assert.match(ui.status.textContent,/Uploaded 1. Skipped 2/);
  const inserted=calls.find(([op])=>op==='insert')[1];
  assert.equal(inserted.path,'a/research/uuid-boat.mp4');
  assert.equal(inserted.user_id,'a');
  ctx.rejectInsert=true;
  ui.files.files=[{...f,name:'bad.mp4'}];await ui.upload.onclick();
  assert.equal(calls.at(-1)[1][0],'a/research/uuid-bad.mp4');
});
test('account change while awaiting storage blocks late preview and catalog writes',async()=>{
  const {ctx,ui,open,calls,storage,urls}=app();
  let finish;
  storage.download=()=>new Promise(resolve=>{finish=resolve;});
  await open();
  storage.upload=async()=>{ctx.state.profile.userId='b';return {};};
  ui.files.files=[{name:'video.mp4',size:2,type:'video/mp4'}];await ui.upload.onclick();
  finish({data:{}});await Promise.resolve();
  assert.equal(urls.size,0);
  assert.equal(calls.some(([name])=>name==='insert'),false);
});

test('stale references cannot overwrite links, and saving does not reload a video',async()=>{
  const {ctx,ui,open,calls}=app([movie]);
  await open();
  ui.grid.children[0].onclick();
  ui.fish.value='0';
  ctx.DATA.fish=[{species:'Different catch'}];
  await ui.save.onclick();
  assert.match(ui.message.textContent,/Record changed/);
  assert.equal(ctx.DATA.field_settings.media_links,undefined);
  ui.fish.value='';
  ui.trips.value='0';
  await ui.save.onclick();
  assert.equal(ctx.DATA.field_settings.media_links.movie.trips.id,'trip1');
  assert.equal(calls.filter(([op])=>op==='download').length,1);
});
test('catalog and local references are checked again before editing',async()=>{
  const rows=[file];
  const {ctx,ui,open}=app(rows);
  await open();
  ui.grid.children[0].onclick();
  ui.trips.value='0';
  rows.length=0;
  await ui.save.onclick();
  assert.match(ui.message.textContent,/File or links changed/);
  assert.equal(ctx.DATA.field_settings.media_links,undefined);
});

test('Portfolio uses only the current account photos and invalidates asynchronous downloads', async()=>{
  const {ctx,storage} = app([file,movie,{...file,id:'other',user_id:'b'}]);
  const session = ctx.FishMedia.connect({isConnected:true},{});
  const rows = await session.list();
  assert.equal(rows.length,1);
  await assert.rejects(session.load({...file,path:'b/private'}));
  storage.download = async()=>{ctx.fishStorage.scope='project:b';return {data:{}};};
  await assert.rejects(session.load(rows[0]));
  assert.equal(session.active(),false);
  assert.equal(ctx.FishMedia.connect({isConnected:true},{}),null);
});
