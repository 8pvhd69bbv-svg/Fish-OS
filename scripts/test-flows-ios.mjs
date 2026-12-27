import { cacheGeneration } from './release-info.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../assets/fishos-flows-v1-0795.js',import.meta.url),'utf8');
const index=readFileSync(new URL('../index.html',import.meta.url),'utf8');
function fixture(){
  const storage=new Map();
  const ctx={URL,URLSearchParams,setTimeout,clearTimeout,
    DATA:{field_settings:{}},state:{page:'home',profile:{userId:'test-a',loggedIn:true},privateHydrated:false},
    document:{readyState:'loading',addEventListener(){}},addEventListener(){},
    fishosRender725:{register(){}},persistData(){},
    fishStorage:{scope:'guest',getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};
  ctx.window=ctx;
  vm.runInNewContext(source,ctx);
  return {ctx,ios:ctx.fishosFlows77.iosFix};
}

test('hydration flips (privateHydrated/scope) are not an account change',()=>{
  const {ios}=fixture();
  // Same user before/after iOS auth hydration: box + in-flight fetch survive.
  assert.equal(ios.sameAccount('test-a|true|false|guest','test-a|true|true|scope-a'),true);
  assert.equal(ios.sameAccount('test-a|true|true|scope-a','test-a|true|false|'),true);
  // Real switch / sign-out still rebuilds (no previous-account selections).
  assert.equal(ios.sameAccount('test-a|true|true|scope-a','test-b|true|true|scope-b'),false);
  assert.equal(ios.sameAccount('test-a|true|true|scope-a','|false|true|guest'),false);
});

test('no Safari-15.4-only Array.at / flatMap / replaceChildren in flows',()=>{
  assert.ok(!source.includes('.at('),'Array.at breaks older iOS Safari');
  assert.ok(!source.includes('.flatMap('));
  assert.ok(!source.includes('replaceChildren'));
  const {ios}=fixture();
  assert.equal(ios.lastOf([1,2,3]),3);
  assert.equal(ios.lastOf([]),undefined);
});

test('30-day series downsamples for iOS canvas but keeps the latest reading',()=>{
  const {ios}=fixture();
  const series=Array.from({length:2880},(_,i)=>({time:i,v:i}));
  const out=ios.downsample(series);
  assert.ok(out.length<=401);
  assert.equal(out[out.length-1].v,2879);
  assert.equal(ios.downsample(series.slice(0,10)).length,10);
});

test('box trapped in a collapsed details is rescued to a visible spot',()=>{
  const {ios}=fixture();
  let moved=null;
  const map={after(node){moved=node}};
  const box={isConnected:true,closest:sel=>sel.includes('details')?{}:null};
  const main={contains:()=>true,
    querySelector:sel=>sel==='#fishMap'?{closest:()=>map}:null,
    querySelectorAll:()=>[],appendChild(){throw Error('should land after map')}};
  ios.placeBox(main,box);
  assert.equal(moved,box);
  // Already visible: left alone (no render churn).
  let touched=false;
  const visible={isConnected:true,closest:()=>null};
  ios.placeBox({contains:()=>true,querySelector:()=>{touched=true},querySelectorAll:()=>[]},visible);
  assert.equal(touched,false);
});

test('fetch is patient, retried, and failure is visible with a retry button',()=>{
  const {ios}=fixture();
  assert.ok(ios.FETCH_TIMEOUT_MS>=20000,'12s timed out on iOS cellular');
  assert.ok(ios.FETCH_RETRIES>=1);
  assert.match(source,/RETRY USGS/);
  assert.match(source,/Retrying USGS/);
  assert.match(source,/USGS data temporarily unavailable/);
});

test('canvas has a visible height and DPR-aware sizing; grid cannot squeeze',()=>{
  assert.match(source,/min-height:122px/);
  assert.match(source,/devicePixelRatio/);
  assert.match(source,/canvas\.clientWidth\|\|340/,'zero-width fallback');
  assert.match(source,/auto-fit,minmax\(min\(100%,260px\),1fr\)/);
});

test('box re-mounts after hydration/resume and script is cache-busted',()=>{
  assert.match(source,/pageshow/);
  assert.match(source,/visibilitychange/);
  assert.match(source,/scheduleEnsure/);
  assert.ok(index.includes('assets/fishos-flows-v1-0795.js?v=' + cacheGeneration),
    'flows script needs the current cache generation so the iOS SW cache cannot serve the stale copy');
});
