// FISH-039 atmosphere pass synthetic checks: species, XP, pond growth/breeding.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../assets/stillwater-legacy.js',import.meta.url),'utf8');
function harness(stored){const nodes=new Map(),memory=new Map(stored?[[ 'fishos-stillwater-adventure-v2',JSON.stringify(stored)]]:[]);const classes={toggle(){},add(){},remove(){}};function el(id){if(!nodes.has(id))nodes.set(id,{id,tagName:'BUTTON',hidden:id==='overlay',textContent:'',innerHTML:'',style:{},dataset:{},classList:classes,setAttribute(){},querySelectorAll(){return []},addEventListener(){},getContext(){return context},focus(){}});return nodes.get(id);}const context=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});const flies=[0,1,2].map(i=>Object.assign(el('fly'+i),{dataset:{fly:String(i)}}));const zoneButtons=[0,1,2].map(i=>Object.assign(el('zone'+i),{dataset:{zone:String(i)}}));const sandbox={console,Image:class{complete=false;naturalWidth=0},document:{hidden:false,getElementById:el,querySelector:()=>el('tag'),querySelectorAll:s=>s==='.fly'?flies:s==='[data-zone]'?zoneButtons:[],addEventListener(){}},window:{addEventListener(){}},localStorage:{getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v)},requestAnimationFrame:()=>1,cancelAnimationFrame(){},Math:Object.create(Math)};sandbox.Math.random=()=>.5;const ctx=vm.createContext(sandbox);vm.runInContext(source.replace(/\}\)\(\);\s*$/,`globalThis.gameTest={down,up,handleKeyDown,handleKeyUp,get aim(){return aim},riverTick,landed,ready,lodge,startService,cook,serve,serviceTick,changeZone,claimQuests,togglePause,choose,persist,populate,species,gainXp,levelOf,growPond,windNow,get dragLevel(){return dragLevel}, get save(){return save}, get phase(){return phase}, get modal(){return modal}, get population(){return population},get customers(){return customers}, get income(){return income},get paused(){return paused},set(k,v){if(k==='power')power=v;if(k==='timer')timer=v;if(k==='held')held=v;if(k==='aim')aim=v;if(k==='depth')depth=v;if(k==='tension')tension=v;},step(dt){timer+=dt;riverTick(dt);},get progress(){return progress},get tension(){return tension}};})();`),ctx);return {g:ctx.gameTest,nodes,memory};}

test('five species; cutthroat in Alder Bend, steelhead in Copper Gorge',()=>{
  const {g}=harness();
  assert.equal(g.species.length,5);
  assert.equal(g.species[3].name,'Cutthroat trout');
  assert.equal(g.species[4].name,'Steelhead');
  g.save.caught=10; g.changeZone(1);
  assert.ok(g.population.some(f=>f.kind===3));
  g.changeZone(2);
  assert.ok(g.population.some(f=>f.kind===4));
  assert.ok(g.population.some(f=>f.legendary&&f.kind===2));
});

test('old 3-species journal save migrates to five without losing records',()=>{
  const {g}=harness({journal:[{n:4,best:41},{n:1,best:30},{n:2,best:55}],caught:7,xp:250,pond:[{kind:2,size:50,day:1},{kind:9,size:10,day:1}]});
  assert.equal(g.save.journal.length,5);
  assert.equal(g.save.journal[0].n,4);
  assert.equal(g.save.journal[4].n,0);
  assert.equal(g.save.xp,250);
  assert.equal(g.save.pond.length,1);
});

test('XP levels and level-up coin bonus',()=>{
  const {g}=harness();
  assert.equal(g.levelOf(0),1);
  assert.equal(g.levelOf(100),2);
  assert.equal(g.levelOf(400),3);
  const coins=g.save.coins;
  g.gainXp(120);
  assert.equal(g.levelOf(g.save.xp),2);
  assert.equal(g.save.coins,coins+50);
});

test('pond fish grow daily, cap at species max, pairs breed fry',()=>{
  const {g}=harness();
  g.save.day=2;
  g.save.pond=[{kind:0,size:64.5,day:1},{kind:0,size:40,day:1}];
  const fry=g.growPond();
  assert.equal(g.save.pond[0].size,65);
  assert.equal(g.save.pond[1].size,41.5);
  assert.equal(fry,1);
  assert.equal(g.save.pond.length,3);
  assert.equal(g.save.pond[2].size,12);
});

test('drag keys adjust drag level within bounds; wind is deterministic',()=>{
  const {g}=harness();
  const key=code=>({code,target:{tagName:'CANVAS'},preventDefault(){},repeat:false});
  assert.equal(g.dragLevel,1);
  g.handleKeyDown(key('BracketRight')); assert.equal(g.dragLevel,2);
  g.handleKeyDown(key('BracketRight')); assert.equal(g.dragLevel,2);
  g.handleKeyDown(key('BracketLeft')); assert.equal(g.dragLevel,1);
  assert.equal(g.windNow(),g.windNow());
  assert.ok(g.windNow()>=-2&&g.windNow()<=2);
});
