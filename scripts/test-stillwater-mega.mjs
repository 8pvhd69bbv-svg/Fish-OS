import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';
const req=createRequire(import.meta.url);const g=req('../assets/stillwater-game.js');
const html=readFileSync(new URL('../assets/stillwater-game.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../assets/stillwater-game.css',import.meta.url),'utf8');
const js=readFileSync(new URL('../assets/stillwater-game.js',import.meta.url),'utf8');

test('flies dictate distinct techniques',()=>{
 const techs=new Set(g.FLIES.map(f=>f.tech));
 for(const t of ['streamer','indicator','dry','swing','popper'])assert.ok(techs.has(t),t);
 assert.match(js,/biteWindow/);assert.match(js,/SET THE HOOK/)});

test('locations, shop brands, quests, weather all present',()=>{
 assert.ok(g.LOCATIONS.length>=5);
 assert.ok(g.LOCATIONS.every(l=>l.species.length>=3));
 const brands=new Set(g.SHOP.map(s=>s.brand));
 for(const b of ['Echo','Sage','Lamson','Scientific Anglers','RIO','Fishpond'])assert.ok(brands.has(b),b);
 assert.ok(g.QUESTS.length>=8);assert.deepEqual(g.WEATHERS,['Calm','Wind','Overcast','Rain'])});

test('bite rate: dawn/overcast beats bright midday; wind hurts dries',()=>{
 const dry=g.FLIES.find(f=>f.tech==='dry'),str=g.FLIES.find(f=>f.tech==='streamer');
 assert.ok(g.biteMultiplier(6.5,'Overcast',str)>g.biteMultiplier(13,'Calm',str));
 assert.ok(g.biteMultiplier(18,'Calm',dry)>g.biteMultiplier(18,'Wind',dry))});

test('save migrates old pyramid save, defaults otherwise',()=>{
 const old=JSON.stringify({coins:321,xp:450,pb:9.5,tank:[{name:'Lahontan Cutthroat',lb:9.5,inch:27,fed:2}]});
 const s=g.migrateSave(null,old);
 assert.equal(s.coins,321);assert.equal(s.tank[0].lb,9.5);assert.equal(s.v,2);
 assert.equal(g.migrateSave('junk',null).coins,g.defaultSave().coins);
 assert.ok(g.levelFor(450)>g.levelFor(0))});

test('pins become spots, junk dropped, names capped, no coords kept',()=>{
 const spots=g.spotsFromPins([{name:'Secret Ladder',lat:1,lng:2},{title:'Creek Mouth'},
  {name:'Secret Ladder'},null,{lat:1},{name:'x'.repeat(90)}]);
 assert.equal(spots.length,3);assert.equal(spots[0].name,'Secret Ladder');
 assert.ok(spots[2].name.length<=48);assert.ok(!('lat' in spots[0]));
 assert.deepEqual(g.spotsFromPins('nope'),[])});

test('quest progress reads save metrics and caps at goal',()=>{
 const s=g.defaultSave();s.caught=99;s.pb=3;
 assert.equal(g.questProgress(g.QUESTS.find(q=>q.id==='five'),s),5);
 assert.equal(g.questProgress(g.QUESTS.find(q=>q.id==='big8'),s),3)});

test('one top HUD, start menu, Xbox prompts, tank room, sound, save',()=>{
 assert.equal((html.match(/class="hud"/g)||[]).length,1);
 for(const id of ['startMenu','continueBtn','newBtn','howBtn','catchCanvas','panel'])
  assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(html,/class="xb a"/);assert.match(js,/getGamepads/);
 assert.match(js,/TANK ROOM/);assert.match(js,/maybeBreed/);
 assert.match(js,/AudioContext/);assert.match(js,/stillwater-save-v2/);
 assert.match(js,/guides/);assert.match(js,/reelSpin/); /* line through guides, spinning reel */
 assert.doesNotMatch(js+html+css,/ps2/i)});

test('catch drawn sized by weight on canvas, not emoji',()=>{
 assert.match(js,/drawn to size/);assert.match(js,/Math\.cbrt\(f\.lb\)/);
 assert.match(js,/function drawFish/)});
