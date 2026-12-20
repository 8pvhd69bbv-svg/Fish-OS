import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const icons = require('../assets/fishos-icons-a-v1.js');
const wyatt = require('../assets/fishos-wyatt-v1.js');
const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const index = read('index.html');
const iconsCss = read('assets/fishos-icons-a-v1.css');
const wyattCss = read('assets/fishos-wyatt-v1.css');
const wyattJs = read('assets/fishos-wyatt-v1.js');

test('set A keepers exist: fish, pin, wizard, weather, compass, log', () => {
  for (const name of ['fish', 'pin', 'wizard', 'weather', 'compass', 'log']) {
    assert.ok(icons.ICONS[name], name);
    assert.match(icons.svg(name), /viewBox="0 0 24 24"/);
    assert.match(icons.svg(name), /stroke="currentColor"/);
  }
});

test('rod is a single line, fly reads as a tied fly', () => {
  const rodPaths = icons.ICONS.rod.match(/<path/g) || [];
  assert.ok(rodPaths.length >= 1 && rodPaths.length <= 3, 'rod single-line style, pictured curved rod');
  assert.ok((icons.ICONS.fly.match(/<path/g) || []).length >= 4,
    'fly has hook/body/wing/hackle strokes');
});

test('every nav label maps to a set A icon', () => {
  const labels = ['Dashboard', 'Trips', 'Journal', 'Locations', 'Calendar',
    'Maps', 'Tracking', 'Fish Tracker', 'Fly Tying', 'Fly Pattern Index',
    'Gear', 'Inventory', 'Research', 'Destinations', 'Resources', 'Knots',
    'Casting', 'Packing', 'Stillwater Game', 'Wyatt the Wizard', 'Account',
    'Upload', 'Custom Icons', 'Gear Health', 'Water Profile', 'Year Recap',
    'HOME', 'TRIPS', 'JOURNAL', 'FISH', 'FLIES', 'ACCOUNT'];
  for (const label of labels) {
    const hit = icons.iconForLabel(label);
    assert.ok(hit && icons.ICONS[hit.icon], label);
  }
  assert.equal(icons.iconForLabel('Dashboard').icon, 'compass');
  assert.equal(icons.iconForLabel('Journal').icon, 'log');
  assert.equal(icons.iconForLabel('Locations').icon, 'pin');
  assert.equal(icons.iconForLabel('Wyatt the Wizard').icon, 'wizard');
  assert.equal(icons.iconForLabel('Water Profile').icon, 'weather');
  assert.equal(icons.iconForLabel('Gear').icon, 'rod');
  assert.equal(icons.iconForLabel('Fly Tying').icon, 'fly');
});

test('standalone icon files match set A, lime on dark', () => {
  for (const name of ['rod', 'fly', 'fish', 'pin', 'wizard', 'weather',
    'compass', 'log', 'map', 'backpack', 'calendar', 'trophy', 'camera']) {
    const svg = read('icons/' + name + '.svg');
    assert.match(svg, /stroke="#c6f542"/, name + ' lime');
    assert.ok(svg.includes(icons.ICONS[name].replaceAll('currentColor', '#c6f542')),
      name + ' in sync with registry');
  }
});

test('lime on dark + header icon background fills the bubble', () => {
  assert.match(iconsCss, /\.ico-a\{[^}]*color:#c6f542/);
  assert.match(iconsCss, /\.rio-mascot\{[^}]*background:#070e0d/);
  assert.match(iconsCss, /\.rio-mascot img\{[^}]*width:100%!important/);
  assert.match(iconsCss, /\.rio-mascot img\{[^}]*height:100%!important/);
  assert.match(iconsCss, /\.rio-mascot img\{[^}]*object-fit:contain/);
  assert.match(iconsCss, /\.rio-mascot img\{[^}]*transform:none!important/);
});

test('left column scrolls itself; #main is the page scroller', () => {
  assert.match(iconsCss, /body #side\{[^}]*overflow-y:auto/);
  assert.match(iconsCss, /body #side\{[^}]*overscroll-behavior:contain/);
  assert.match(iconsCss, /body #side\{[^}]*-webkit-overflow-scrolling:touch/);
  assert.match(iconsCss, /body #main\{[^}]*overflow-y:auto/);
  assert.match(iconsCss, /body \.app\{[^}]*height:100dvh/);
  assert.match(iconsCss, /@media\(max-width:799px\)/);
});

test('route changes scroll to top, in-page renders do not', () => {
  assert.equal(icons.shouldScrollTop('journal', 'home', true), true);
  assert.equal(icons.shouldScrollTop('home', 'home', true), true,
    'Dashboard tap while on Dashboard still tops');
  assert.equal(icons.shouldScrollTop('home', 'home', false), false);
  const js = read('assets/fishos-icons-a-v1.js');
  assert.match(js, /main\.scrollTop = 0/);
  assert.match(js, /wrapNav\('go'\)/);
  assert.match(js, /wrapNav\('back'\)/);
});

test('AI assistant is Wyatt the Wizard everywhere user-facing', () => {
  assert.equal(wyatt.NAME, 'Wyatt the Wizard');
  for (const gone of ['>AI HELP<', 'FISH OS / AI ASSISTANT', 'Ask Fish OS AI',
    "['fishos-ai','FishOS AI']", "shell('FishOS AI'", '>ASK AI<',
    'OPEN AI ASSISTANT', "append('AI',answer)"]) {
    assert.ok(!index.includes(gone), 'gone: ' + gone);
  }
  for (const kept of ['Ask Wyatt', 'WYATT THE WIZARD', "append('Wyatt',answer)",
    "['fishos-ai','Wyatt the Wizard']", 'ASK WYATT']) {
    assert.ok(index.includes(kept), 'kept: ' + kept);
  }
  /* Internal ids/API/route unchanged so saved state + backend keep working. */
  for (const id of ['fishAIBar', 'fishAIPanel', 'FishOSAI', 'fishos-ai']) {
    assert.ok(index.includes(id), id);
  }
});

test('chat bubbles map speakers, legacy AI rows become Wyatt', () => {
  assert.equal(wyatt.bubbleKind('You'), 'you');
  assert.equal(wyatt.bubbleKind('Wyatt'), 'wyatt');
  assert.equal(wyatt.bubbleKind('AI'), 'wyatt');
  assert.equal(wyatt.bubbleKind('Error'), 'error');
  assert.equal(wyatt.speakerLabel('AI'), 'Wyatt');
  assert.ok(wyatt.CHIPS.length >= 3);
});

test('chat revamp: dark panel, bubbles, composer keys, safe areas', () => {
  assert.match(wyattCss, /#fishAIPanel\{[^}]*border-radius:18px/);
  assert.match(wyattCss, /\.wyatt-bubble\.you\{/);
  assert.match(wyattCss, /\.wyatt-bubble\.wyatt\{/);
  assert.match(wyattCss, /env\(safe-area-inset-bottom/);
  assert.match(wyattCss, /@media\(max-width:799px\)/);
  assert.match(wyattCss, /font-size:16px/, 'iOS no focus zoom');
  assert.match(wyattJs, /e\.key === 'Enter' && !e\.shiftKey/);
  assert.match(wyattJs, /e\.key === 'Escape'/);
  assert.match(wyattJs, /aria-expanded/);
  /* Records opt-in wording survives the revamp. */
  assert.match(wyattJs, /Include my fishing data/);
});

test('legacy painters yield to set A / Wyatt (no repaint loop)', () => {
  assert.match(read('assets/fishos-navigation-v1-074.js'),
    /if \(window\.FishIconsA\) return;/);
  assert.match(read('assets/fishos-artwork-v1-072.js'),
    /if\(window\.FishIconsA\)return;/);
  assert.match(read('assets/fishos-artwork-v1-072.js'),
    /if\(wizard&&!window\.FishWyatt\)/);
  assert.match(read('assets/fishos-update-v1-071.js'),
    /!window\.FishWyatt/);
  assert.match(index, /function iconAdd\(\)\{if\(window\.FishIconsA\)return;/);
});

test('new layers load last and are in the SW shell', () => {
  const tail = index.slice(index.indexOf('fishos-diag-v1.js'));
  for (const asset of ['fishos-icons-a-v1.css', 'fishos-wyatt-v1.css',
    'fishos-icons-a-v1.js', 'fishos-wyatt-v1.js']) {
    assert.ok(tail.includes(asset), asset + ' loads after diag');
    assert.ok(read('sw.js').includes(asset), asset + ' precached');
  }
});
