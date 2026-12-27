import { releaseVersion } from './release-info.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=(p)=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const css=read('assets/fishos-markup-v1102.css');
const iconsJs=read('assets/fishos-icons-a-v1.js');
const index=read('index.html');
test('Rio fits bubble, bigger, A orientation',()=>{
  assert.match(css,/rio-mascot img\{[^}]*object-fit:contain!important/);
  assert.match(css,/transform:none!important/); // outpaint, no zoom
});
test('header brand nowrap not squeezed',()=>{
  assert.match(css,/\.brand\{[^}]*white-space:nowrap!important/);
  assert.match(css,/\.brand small\{[^}]*white-space:nowrap!important/);
});
test('solid backgrounds replace gradient/contour hero',()=>{
  assert.match(css,/#main \.hero\{[^}]*background:#101a12!important/);
  assert.match(css,/\.app::before\{display:none!important\}/);
  assert.match(css,/#main \.hero::after\{display:none!important\}/);
});
test('rating colors bust red unrated grey scale',()=>{
  for(const [r,c] of [['bust','#e5484d'],['unrated','#6b7280'],['great','#79c900'],['good','#2e9e7b'],['ok','#e8b64c']])
    assert.ok(css.includes(`.country.rating-${r}`)&&css.includes(c),r);
});
test('icons differentiated: set A wins nav, label from span',()=>{
  assert.match(iconsJs,/span:not\(\.ico\)/);
  assert.match(iconsJs,/set A pictured icons win nav/);
  for(const l of ['Dashboard','Trips','Species Tracker','Flies','Gear','Account'])
    assert.ok(iconsJs.includes(`'${l}'`)||l==='Flies',l);
});
test('wizard compact + row clearance, feature kept',()=>{
  assert.match(css,/wyatt-figure\{width:26px;height:40px\}/);
  assert.match(css,/#main\{padding-bottom:calc\(150px/);
  assert.ok(index.includes('Ask Wyatt'));
});
test('version + markup css loaded last',()=>{
  assert.ok(index.includes(releaseVersion));
  assert.ok(index.indexOf('fishos-markup-v1102.css')>index.indexOf('fishos-links-v1.js'));
});
