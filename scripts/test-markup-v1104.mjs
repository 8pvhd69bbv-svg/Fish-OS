import { releaseVersion, archiveName } from './release-info.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const index=read('index.html'),css=read('assets/fishos-markup-v1102.css');
test('country spacing no overlap',()=>{assert.ok(index.includes('country-workspace'));assert.match(css,/country-research p\{margin:0 0 10px/);assert.match(css,/country-profile label\{display:block;margin:0 0 14px\}/)});
test('wyatt chat solid',()=>{assert.match(css,/#fishAIPanel\{background:#0d160f!important/);assert.match(css,/backdrop-filter:none/);assert.ok(index.includes('Ask Wyatt'))});
test('no snag/configure/settings UI, backend kept',()=>{assert.ok(!index.includes('CONFIGURE WYATT WORKER'));assert.ok(!index.includes('FishOSAI.settings()">SETTINGS'));assert.ok(!read('assets/fishos-wyatt-v1.js').includes('hit a snag'));assert.ok(index.includes('fishos_ai_worker_url'))});
test('archive parity',()=>{assert.ok(index.includes(releaseVersion));assert.equal(index,read(archiveName))});
