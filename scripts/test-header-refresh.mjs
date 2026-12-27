import { releaseVersion } from './release-info.mjs';
import test from 'node:test';import assert from 'node:assert';import fs from 'node:fs';
const css=fs.readFileSync('assets/fishos-header-refresh-v1.css','utf8');
const js=fs.readFileSync('assets/fishos-pull-refresh-v1.js','utf8');
const idx=fs.readFileSync('index.html','utf8');
test('header contract loaded last with safe-area + login 44px',()=>{
  assert.ok(idx.indexOf('fishos-header-refresh-v1.css')>idx.indexOf('fishos-wyatt-v1.css'));
  assert.match(css,/safe-area-inset-top/);assert.match(css,/#accountBtn/);assert.match(css,/min-height:44px/);
  assert.match(css,/min-height:calc\(60px \+ env\(safe-area-inset-top/);});
test('pull-to-refresh threshold + SW update + reload',()=>{
  assert.match(js,/THRESH=84/);assert.match(js,/scrollTop>0/);
  assert.match(js,/serviceWorker/);assert.match(js,/location\.reload/);});
test('current header version',()=>{assert.ok(!idx.includes('V1.095'));assert.ok(idx.includes(releaseVersion));});
test('clicks: closed drawer/scrim never eat taps, login uncompressed, Rio fills bubble',()=>{
  assert.match(css,/body:not\(\.side-open\) #side\{pointer-events:none/);
  assert.match(css,/body:not\(\.side-open\) #side-scrim\{pointer-events:none/);
  assert.match(css,/#main,body \.mobilebar\{pointer-events:auto/);
  assert.match(css,/#accountBtn\{[^}]*white-space:nowrap/);
  assert.match(css,/#accountBtn\{[^}]*min-width:84px/);
  assert.match(css,/\.rio-mascot img\{[^}]*object-fit:contain/);
});
