import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const context = {module:{exports:{}}};
vm.runInNewContext(readFileSync(new URL('../assets/fishos-portfolio.js',import.meta.url),'utf8'),context);
const {unique,selectPhotos} = context.module.exports;
const rows = [
  {id:'a',original_name:'creek.jpg',created_at:'2026-02-03'},
  {id:'b',original_name:'fly.png',created_at:'2026-02-04'}
];
const items = {a:{title:'River',tags:['blue'],collections:['Nature','Fish']},
  b:{title:'Adams',tags:['Dry fly'],collections:['Flies I’ve Tied']}};
const names = (filter,query,sort) => Array.from(selectPhotos(rows,items,filter,query,sort), p=>p.title);
test('Portfolio filters by multiple collections and combined title, filename and tag search',()=>{
  assert.deepEqual(names('Fish','BLUE creek riv','Newest'),['River']);
  assert.deepEqual(names('Nature','dry','Newest'),[]);
  assert.deepEqual(names('All Photos',"flies i've tied",'Newest'),['Adams']);
  assert.deepEqual([...unique([' Dry ','dry','',' Fish'])],['dry','Fish']);
});
test('Portfolio ordering preserves the source and falls back to filenames',()=>{
  assert.deepEqual(names('All Photos','','Newest'),['Adams','River']);
  assert.deepEqual(names('All Photos','','Oldest'),['River','Adams']);
  assert.deepEqual(names('All Photos','','Title'),['Adams','River']);
  assert.equal(selectPhotos(rows,{},'All Photos','','Oldest')[0].title,'creek');
  assert.equal(rows[0].id,'a');
});
