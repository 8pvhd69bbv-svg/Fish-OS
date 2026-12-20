import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const index=read('index.html'),css=read('assets/fishos-markup-v1102.css'),icons=read('assets/fishos-icons-a-v1.js'),rio=read('assets/fishos-design-pass-v1.js');
test('V1.106 parity + no country profile banner',()=>{assert.ok(index.includes('V1.106'));assert.equal(index,read('Fish_OS_V1.106.html'));assert.ok(!index.includes('COUNTRY PROFILE'))});
test('rio outpainted wide bg, full fish, no zoom scale',()=>{assert.match(rio,/outpainted background/);assert.match(css,/rio-mascot img\{object-fit:cover!important;object-position:center!important;transform:none!important\}/);assert.ok(!css.includes('scale(1.45)'))});
test('header fits mobile, brand up, menu clean',()=>{assert.match(css,/brand\{transform:translateY\(-3px\)\}/);assert.match(css,/#accountBtn\{min-width:76px/);assert.match(icons,/a:menu/);assert.match(icons,/M4 7h16M4 12h16M4 17h16/)});
test('distinct icons robust label match',()=>{assert.match(icons,/legacy markup varies/);for(const l of ['Dashboard','Trips','Species Tracker','Gear','Account'])assert.ok(icons.includes("'"+l+"'"),l)});
test('country notes easy-verify, no duplicate rating',()=>{assert.ok(index.includes('Easy-verify research'));assert.ok(index.includes('no need to repeat it in notes'))});
