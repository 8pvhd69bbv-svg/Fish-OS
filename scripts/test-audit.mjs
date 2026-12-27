import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {audit} from './audit.mjs';

test('audit follows current cache-busted scripts and separates archived references',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'fishos-audit-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 mkdirSync(join(dir,'assets'));
 const write=(path,body)=>writeFileSync(join(dir,path),body);
 write('index.html',[
  '<p>window.render=example</p>',
  '<script>window.render = function(){};</script>',
  '<script src="./assets/current.js?v=abc#test"></script>'
 ].join('\n'));
 write('assets/current.js','if(global.render === prior) global.render = wrapped;\nwindow.go = p=>p;');
 write('Fish_OS_fixture.html','<script src="assets/archived.js?v=old"></script>');
 write('assets/archived.js','window.render=function(){};');
 const root=pathToFileURL(dir+'/');
 const report=await audit(root);
 assert.deepEqual(report.failures,[]);
 assert.deepEqual(report.assetsWithoutStaticReference,[]);
 assert.deepEqual(report.assignmentLines,{
  render:{'index.html':[2],'assets/current.js':[1]},
  go:{'assets/current.js':[2]}
 });
 write('assets/current.js','window.render = {');
 const broken=await audit(root);
 assert.match(broken.failures[0],/^assets\/current\.js:/);
});
