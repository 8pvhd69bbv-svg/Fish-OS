import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {createRequire} from 'node:module';const require=createRequire(import.meta.url);
const icons=require('../assets/fishos-icons-a-v1.js');
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Fly Recipes + Link Review sidebar icons present and distinct',()=>{
 assert.equal(icons.iconForRoute('fly-recipes'),'recipe');
 assert.equal(icons.iconForRoute('link-review'),'link');
 assert.equal(icons.iconForLabel('Fly Recipes').icon,'recipe');
 assert.equal(icons.iconForLabel('Link Review').icon,'link');
 /* injected buttons carry data-route (no onclick attr to parse) */
 assert.match(read('assets/fishos-recipes-v1.js'),/dataset\.route = 'fly-recipes'/);
 assert.match(read('assets/fishos-links-v1.js'),/dataset\.route = 'link-review'/);
});
test('Resources vs Research no longer same icon',()=>{
 assert.equal(icons.iconForRoute('resources'),'library');
 assert.equal(icons.iconForRoute('research'),'search');
 const names=['recipe','link','search','library','book','fly'];
 assert.equal(new Set(names.map(n=>icons.svg(n))).size,names.length,'all distinct paths');
});
test('Ask Wyatt inset in final contract, never clipped right',()=>{
 const css=read('assets/fishos-system-v1.css');
 assert.match(css,/body #fishAIBar\{right:max\(12px,env\(safe-area-inset-right/);
 assert.match(css,/body #fishAIBar button\{max-width:100%/);
 assert.match(css,/body #fishAIPanel\{right:max\(8px,env\(safe-area-inset-right/);
});
test('generated icon SVGs match registry',()=>{
 for(const n of ['recipe','link','search','library']){
  assert.ok(read('icons/'+n+'.svg').includes(icons.ICONS[n].replaceAll('currentColor','#c6f542')),n);
 }
});
