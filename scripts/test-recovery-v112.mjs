import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('export and fresh account hydration preserve links, reviews, station choices and custom categories',()=>{
 let removed=false;
 const app=vm.createContext({DATA:{},state:{},saveLocal(){},PUBLIC_DATA_BASELINE:{},document:{getElementById:id=>id==='fishModal'?{remove(){removed=true}}:null}});
 for(const name of ['privatePayload','applyPrivate']){
   vm.runInContext(html.match(new RegExp('^  function '+name+'\\([^\\n]+','m'))[0],app);
 }
 const input={
   links:[{id:'src',category:'Local reports',title:'Water conditions'}],
   fish:[{id:'catch',species:'Brown Trout',links:[{coll:'trips',id:'trip'}]}],
   trips:[{id:'trip',title:'Test trip'}],
   journal:[{id:'entry',notes:'Caught two brown trout.'}],
   field_settings:{flow_stations:['14103000','14137000','14091500'],
     media_links:{image:{fish:{id:'catch'},trips:{id:'trip'},species:'Brown Trout'}},
     country_source_reviews:[{country:'canada',source_id:'src',status:'unverified'}]}
 };
 const exportData=()=>JSON.parse(JSON.stringify(app.privatePayload()));
 app.applyPrivate(structuredClone(input));const snapshot=exportData();
 vm.runInContext(html.slice(html.indexOf('  function resetPrivateMemory(){'),html.indexOf('  function selectPrivateAccount(')),app);
 app.resetPrivateMemory();assert.ok(removed);app.applyPrivate({});assert.deepEqual(exportData().field_settings,{});
 assert.deepEqual(exportData().links,[]);
 app.applyPrivate(snapshot);const restored=exportData();
 for(const key of Object.keys(input))assert.deepEqual(restored[key],input[key],key);
});
test('media playback accepts local object URLs and new scripts are in the public shell',()=>{
 assert.match(html,/media-src 'self' blob:;/);
 const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
 for(const module of ['evidence','sources','media']){
  const path='assets/fishos-'+module+'-v112.js';
  assert.ok(html.includes(path));assert.ok(sw.includes(path));
 }
});
