// Read-only synthetic tests. These run before archive generation, too.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const {summarize,connections} = require('../assets/fishos-evidence-v112.js');
const engine = require('../assets/fishos-links-v1.js');
const names = ['Brown Trout','Rainbow Trout','Brook Trout','Chinook Salmon'];
const canonical = s => /^(king|king salmon|chinook)$/i.test(s) ? 'Chinook Salmon'
  : names.find(n=>n.toLowerCase()===s.toLowerCase()) || s;
const run = data => summarize(data,names,canonical);

test('reported totals include linked lengths once and preserve edits',()=>{
  const journal = [{id:'j',result:'Caught 3 brown trout. Landed a 19.5-inch brown trout.',notes:'Caught 3 brown trout.'}];
  const fish = [{id:'one',source_journal_id:'j',source_event_key:'date|water|name|brown trout|19.5',
    species:'brown trout',length_inches:21}];
  const data = {journal,fish}, before = structuredClone(data);
  const r = run(data);
  assert.deepEqual(data,before);
  assert.equal(r.total,3);
  assert.equal(r.speciesCount,1);
  assert.equal(r.groups[0].largest,21);
  assert.equal(r.byJournal.get(journal[0]).length,2);
  assert.equal(r.entries.filter(e=>e.length).length,1);
});

test('stable record keys collapse duplicates but distinct equal-length fish stay distinct',()=>{
  const x = {id:'a',species:'king',length_inches:23,source_key:'j|23',source_journal_id:'j'};
  const r = run({fish:[x,{...x},{...x,id:'b'},{species:'chinook salmon',length_in:23}],
    journal:[{id:'j',result:'Caught a 23" king salmon.'}]});
  assert.equal(r.total,2);
  assert.equal(r.speciesCount,1);
  assert.equal(r.groups[0].species,'Chinook Salmon');
});

test('separate reported estimates, measured catches, and non-catch mentions',()=>{
  const r = run({journal:[
    {result:'Landed about 20 inches brown trout. Caught a 16” brown trout. Caught two rainbow trout.'},
    {species:['Brook Trout'],notes:'Saw a 22" trout. Did not land any. Lost a 17" trout. Never caught a brook trout.'},
    {species:['Brook Trout'],result:'Caught a 22 inch leader. Hope to catch a 17" fish.'},
    {species:['Brown Trout'],result:'Caught 0 brown trout.'},
    {species:['Brown Trout'],result:'Caught a 10" fish.',confirmed_landed:false},
    {id:'x',species:['Brown Trout'],result:'Caught a 10" fish.'}
  ],field_settings:{journal_review:{'x|10':'dismissed'}},fish:[{species:'Bass',confirmed_landed:false}]});
  assert.equal(r.total,4);
  assert.equal(r.speciesCount,2);
  const g = r.groups.find(x=>x.species==='Brown Trout');
  assert.equal(g.estimated,20);
  assert.equal(g.largest,16);
});

test('structured journal count, incomplete measurements, species-only tags',()=>{
  const r = run({journal:[{species:'Brown Trout',catch_count:4},{species:['Rainbow Trout','Brown Trout'],fish_count:4},
    {species:'Rainbow Trout',confirmed_landed:true,length_inches:17}],
    fish:[{species:'Brown Trout',length_inches:-1},{species:'Brown Trout',length:'23 cm'}]});
  assert.equal(r.total,7);
  assert.equal(r.groups[0].largest,null);
  assert.equal(r.groups[1].largest,17);
});

test('an older linked edit wins over the original mention including a corrected species',()=>{
  const journal = [{id:'j1',result:'Landed a 12 inch brown trout.'},
    {id:'j2',result:'Caught a 19" brown trout.'}];
  const fish = [{species:'Brown Trout',length_inches:14,source_journal_id:'j1'},
    {species:'Rainbow Trout',length_inches:20,source_journal_id:'j2',source_key:'j2|19'}];
  const r = run({fish,journal});
  assert.deepEqual(r.entries.map(e=>e.length),[14,20]);
  assert.equal(r.speciesCount,2);
});

test('multiple explicitly landed sizes in one entry survive a partial import',()=>{
  const r = run({journal:[{id:'j',result:'Landed a 14" rainbow trout and a 15" rainbow trout.'},
    {result:'Almost caught a 26" rainbow trout.'},{result:'My friend caught two rainbow trout.'}],
    fish:[{species:'Rainbow Trout',source_journal_id:'j',length_inches:14}]});
  assert.deepEqual(r.entries.map(e=>e.length),[14,15]);
});

test('context uses applied links and omits unavailable targets, without changing counts',()=>{
  const row = {id:'j1',species:'Rainbow Trout',location:'Lake Example',result:'Caught two rainbow trout.'};
  const data = {journal:[row],locations:[{id:'l',name:'Lake Example'}],fish:[{id:'f',species:'Rainbow Trout'}]};
  assert.deepEqual(connections(data,'journal',row,engine),[]);
  const p = engine.proposeLinks(data);
  engine.applyLinks(data,p,p.map(x=>x.key));
  assert.equal(connections(data,'journal',row,engine).length,2);
  data.locations.length=0;
  assert.equal(connections(data,'journal',row,engine)[0].target,data.fish[0]);
  assert.equal(run(data).total,3);
});

test('explicit zero overrides older prose and empty log quantities',()=>{
 const data={journal:[{species:'Brown Trout',catch_count:0,notes:'Caught 3 brown trout.'}],fish:[{species:'Rainbow Trout',quantity:'0'}]};
 assert.equal(run(data).total,0);
});
