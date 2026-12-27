import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('Brown Trout sprite follows swim direction and falls back while unavailable',()=>{
 const source=readFileSync(new URL('../assets/stillwater-game.js',import.meta.url),'utf8');
 const sprite={complete:false,naturalWidth:0};
 const sandbox={Image:function(){return sprite}};
 vm.runInNewContext(source.slice(source.indexOf('const brownTrout='),source.indexOf('function specByName')),sandbox);
 assert.equal(sprite.src,'stillwater-brown-trout.png');
 let vectors=0;
 const scales=[],draws=[];
 const ctx=new Proxy({
  createLinearGradient(){vectors++;return {addColorStop(){}}},
  scale(x){scales.push(x)},drawImage(...args){draws.push(args)}
 },{get:(o,k)=>o[k]??(()=>{})});
 const render=(name='Brown Trout',flip=1)=>sandbox.drawFish(ctx,0,0,100,{name},0,flip);
 render();
 sprite.complete=true;
 render();
 Object.assign(sprite,{naturalWidth:1536,naturalHeight:2288});
 render('Rainbow Trout');
 assert.equal(vectors,3);
 assert.equal(draws.length,0);
 scales.length=0;
 render();
 render('Brown Trout',-1);
 assert.deepEqual(scales,[1,-1,-1,-1]);
 sandbox.drawFish(ctx,0,0,100,{name:'Brown Trout'},2,1);
 assert.equal(draws.pop()[1],3*192);
 assert.deepEqual(draws,Array(2).fill([sprite,0,106,192,88,-50,-27.5,120,55]));
});
