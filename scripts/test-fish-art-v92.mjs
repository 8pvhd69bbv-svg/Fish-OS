import { archiveName } from './release-info.mjs';
// FISH-092 synthetic checks: fish artwork registry + resolver, Rio
// favicon/apple-touch embeds, wiring. No network, no live data.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function load() {
  const c = vm.createContext({ console });
  c.window = c;
  c.globalThis = c;
  // No document: resolver must load and work headless.
  vm.runInContext(fs.readFileSync(new URL('../assets/fish-art/registry.js', import.meta.url), 'utf8'), c);
  vm.runInContext(fs.readFileSync(new URL('../assets/fishos-fish-art-v1.js', import.meta.url), 'utf8'), c);
  return c;
}
const c = load();
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const versioned = fs.readFileSync(new URL('../' + archiveName, import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

test('registry covers every unique catalog species once', () => {
  const species = c.FISH_ART_REGISTRY.species;
  assert.equal(species.length, 195);
  assert.equal(new Set(species.map((s) => s.key)).size, 195);
  assert.equal(species.filter((s) => s.priority === 1).length, 35);
  for (const s of species) {
    assert.ok(s.key && s.name && s.group, s.name);
    assert.ok(['ready', 'planned'].includes(s.status), s.name);
    if (s.status === 'planned') assert.equal(s.asset, null, s.name);
  }
});

test('brown trout resolves to ready Rio artwork by name, key and alias', () => {
  for (const name of ['Brown Trout', 'brown trout', 'brown-trout', 'brown', 'Rio']) {
    const entry = c.FishArt.resolve(name);
    assert.ok(entry, name);
    assert.equal(entry.key, 'brown-trout');
    assert.equal(entry.asset,'icons/brown-trout.png');
    assert.equal(entry.thumb,entry.asset);
  }
});

test('planned and unknown species fall back to null, never broken art', () => {
  assert.equal(c.FishArt.resolve('Brook Trout'), null);
  assert.equal(c.FishArt.resolve('Bonefish'), null);
  assert.equal(c.FishArt.resolve('Not A Fish'), null);
  assert.equal(c.FishArt.resolve(''), null);
  assert.equal(c.FishArt.resolve(null), null);
});

test('embedded artwork payload stays sane', () => {
  const entry = c.FishArt.resolve('Brown Trout');
  assert.ok(entry.asset.length < 20000, 'card ' + entry.asset.length);
  assert.ok(entry.thumb.length < 10000, 'thumb ' + entry.thumb.length);
});

test('real Rio favicon + apple-touch embeds present, files identical', () => {
  assert.match(html, /<link rel="icon" type="image\/png" sizes="64x64" href="data:image\/png;base64,/);
  assert.match(html, /<link rel="apple-touch-icon" sizes="180x180" href="data:image\/png;base64,/);
  assert.match(html, /href="icons\/apple-touch-icon\.png"/); // file ref kept
  assert.equal(html, versioned);
});

test('registry, resolver, styles wired last; SW v7 precaches them', () => {
  const dedupe = html.indexOf('assets/fishos-dedupe-v1.js');
  const registry = html.indexOf('assets/fish-art/registry.js');
  const resolver = html.indexOf('assets/fishos-fish-art-v1.js');
  assert.ok(dedupe > -1 && registry > dedupe && resolver > registry);
  assert.match(html, /assets\/fishos-fish-art-v1\.css/);
  assert.match(sw, /fishos-pwa-v\d+/);
  assert.match(sw, /assets\/fish-art\/registry\.js/);
  assert.match(sw, /assets\/fishos-fish-art-v1\.js/);
});

test('giant trevally resolves to owner-approved GT hub artwork', () => {
  for (const name of ['Giant Trevally', 'giant-trevally', 'GT', 'gt']) {
    const entry = c.FishArt.resolve(name);
    assert.ok(entry, name);
    assert.equal(entry.key, 'giant-trevally');
    assert.match(entry.asset, /^data:image\/webp;base64,/);
    assert.match(entry.thumb, /^data:image\/webp;base64,/);
    assert.ok(entry.asset.length < 20000 && entry.thumb.length < 10000);
  }
  const ready = c.FISH_ART_REGISTRY.species.filter((s) => s.status === 'ready').map((s) => s.key).sort();
  assert.equal(ready.join(','), 'brown-trout,giant-trevally,lahontan-cutthroat-trout,permit,rainbow-trout,steelhead');
});

test('Rio uses the same horizontal artwork in checklist and species detail',()=>{
 const ctx=load(),nodes=[],hero=[],button={textContent:'Brown Trout'};
 const rio='icons/brown-trout.png';
 const row={querySelector:selector=>selector==='button'?button:nodes[0],insertBefore:node=>nodes.push(node)};
 const detail={getAttribute:()=>button.textContent,querySelector:()=>hero[0],insertBefore:node=>hero.push(node)};
 ctx.document={createElement:()=>({style:{}}),querySelector:()=>null};
 const scope={querySelectorAll:s=>s==='.fishrow'?[row]:[],querySelector:s=>s==='#species79-detail'?detail:null};
 assert.equal(ctx.FishArt.decorate(scope),2);
 assert.equal(nodes[0].src,rio);
 assert.equal(hero[0].src,rio);
 assert.equal(nodes[0].style.objectFit,'contain');
 assert.equal(ctx.FishArt.decorate(scope),0);
});
