// FISH-014 sessions 1-3 regression: legacy wrappers consolidated
// onto shared dispatcher; zero visible change.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const versioned = fs.readFileSync(new URL('../Fish_OS_V1.105.html', import.meta.url), 'utf8');

test('legacy inline render wrapper count drops 25 -> 21 (sessions 1+2+3+4)', () => {
  assert.equal((html.match(/window\.render\s*=\s*function/g) || []).length, 21);
  assert.match(html, /FISH-014 session 1/);
  assert.match(html, /FISH-014 session 2/);
  assert.match(html, /FISH-014 session 3/);
  assert.match(html, /FISH-014 session 4/);
  assert.equal(html, versioned);
});

test('notice hook registers on shared dispatcher, same conditions/text', () => {
  const start = html.indexOf('FISH-014 session 1');
  const block = html.slice(html.lastIndexOf('(() => {', start), html.indexOf('})();', start) + 5);
  let hook = null;
  const children = [];
  const main = { prepend: (el) => children.unshift(el) };
  const c = vm.createContext({
    console,
    state: { page: 'home', profile: { loggedIn: false } },
    document: {
      readyState: 'complete',
      getElementById: (id) => id === 'main' ? main : (children.find(x => x.id === id) || null),
      createElement: () => ({}),
      addEventListener: () => {}
    }
  });
  c.window = c; c.globalThis = c;
  c.fishosRender725 = { register: (h) => { hook = h; } };
  vm.runInContext(block, c);
  assert.ok(hook && typeof hook.after === 'function');
  assert.equal(children.length, 1);
  assert.equal(children[0].id, 'privateSessionNotice');
  assert.match(children[0].textContent, /Sign in before adding records/);
  hook.after(); // idempotent: no duplicate
  assert.equal(children.length, 1);
  c.state.profile.loggedIn = true;
  children.length = 0;
  hook.after(); // signed in: no notice
  assert.equal(children.length, 0);
  c.state.profile.loggedIn = false;
  c.state.page = 'fishing-game';
  hook.after(); // game page excluded, as before
  assert.equal(children.length, 0);
});

test('session 3: V33 mapLinks hook keeps setTimeout(0) append ordering', () => {
  const start = html.indexOf('<script id="fishos-v33-focused-map-import">');
  assert.ok(start >= 0);
  const block = html.slice(html.indexOf('>', start) + 1, html.indexOf('</script>', start));
  let hook = null;
  const timers = [];
  const children = [];
  const main = {
    appendChild: (el) => children.push(el),
    querySelector: (sel) => children.find(x => '#' + x.id === sel) || null
  };
  const c = vm.createContext({
    console,
    state: { page: 'trip-test' },
    DATA: { locations: [{ name: 'Test Lake', lat: 1.5, lon: -2.5 }] },
    setTimeout: (fn, ms) => { timers.push({ fn, ms }); },
    document: {
      readyState: 'complete',
      getElementById: (id) => id === 'main' ? main : null,
      createElement: () => ({ style: {} }),
      addEventListener: () => {}
    }
  });
  c.window = c; c.globalThis = c;
  c.fishosRender725 = { register: (h) => { hook = h; } };
  vm.runInContext(block, c);
  assert.ok(hook && typeof hook.after === 'function');
  // Initial 100ms startup call retained, as before.
  assert.deepEqual(timers.map(t => t.ms), [100]);
  timers.length = 0;
  hook.after();
  // Deferred, not synchronous: outer wrappers (e.g. workspace-v66 trip
  // research box) still append first, links card lands after them.
  assert.equal(children.length, 0);
  assert.deepEqual(timers.map(t => t.ms), [0]);
  children.push({ id: 'trip-research-box' });
  timers[0].fn();
  assert.deepEqual(children.map(x => x.id), ['trip-research-box', 'fishos33-links']);
  assert.match(children[1].innerHTML, /MAPS & FIELD DATA/);
  assert.match(children[1].innerHTML, /GOOGLE MAPS/);
  assert.match(children[1].innerHTML, /query=fishing%20locations/);
  timers.length = 0;
  hook.after(); timers[0].fn(); // idempotent: no duplicate card
  assert.equal(children.filter(x => x.id === 'fishos33-links').length, 1);
  // Location detail uses saved coords, as before.
  children.length = 0; timers.length = 0;
  c.state.page = 'location-testlake';
  hook.after(); timers[0].fn();
  assert.equal(children.length, 1);
  assert.match(children[0].innerHTML, /query=1\.5%2C-2\.5/);
  // Other pages untouched; addImport stays dead on account.
  for (const page of ['home', 'account']) {
    children.length = 0; timers.length = 0;
    c.state.page = page;
    hook.after(); timers[0].fn();
    assert.equal(children.length, 0, page);
  }
});

test('session 4: addStats hook reuses existing Miles logged stat, no duplicate', () => {
  const fnStart = html.indexOf(' function addStats(){');
  const fnEnd = html.indexOf(' /* FISH-014 session 4', fnStart);
  assert.ok(fnStart > 0 && fnEnd > fnStart);
  const regStart = html.indexOf(' function registerAddStats()', fnEnd);
  const regEnd = html.indexOf(' addStats();', regStart);
  const block = html.slice(fnStart, fnEnd) + html.slice(regStart, regEnd) + 'addStats();';
  // Fake dashstats as dashboardStats (outer wrapper) leaves it: Hours +
  // Miles logged already placed, Miles without data-fishos-mileage.
  function stat(label, value) {
    const b = { textContent: value };
    const span = { textContent: label };
    return { className: 'stat', dataset: {}, children: [b, span],
      get textContent() { return b.textContent + span.textContent; },
      querySelector: (sel) => sel === 'b' ? b : sel === 'span' ? span : null,
      addEventListener: () => {} };
  }
  const hours = stat('Hours fished', '0.0');
  const miles = stat('Miles logged', '9.9');
  const stats = { children: [hours, miles],
    querySelector: (sel) => stats.children.find((x) => sel === '[data-fishos-mileage]' && x.dataset.fishosMileage) || null,
    querySelectorAll: (sel) => sel === '.stat' ? stats.children : [],
    appendChild: (el) => stats.children.push(el) };
  let hook = null;
  const c = vm.createContext({
    console,
    state: { page: 'home' },
    DATA: { trip_sessions: [{ miles_fished: 3.25, hours: 2 }, { miles_fished: 1.25, hours: 1 }], trips: [] },
    go: () => {},
    document: {
      readyState: 'complete',
      querySelector: (sel) => sel === '#main .dashstats' ? stats : null,
      createElement: () => stat('', ''),
      addEventListener: () => {}
    }
  });
  c.window = c; c.globalThis = c;
  c.fishosRender725 = { register: (h) => { hook = h; } };
  vm.runInContext(block, c);
  assert.ok(hook && typeof hook.after === 'function', 'registered on dispatcher');
  assert.equal(stats.children.length, 2, 'no duplicate Miles logged appended');
  assert.equal(miles.dataset.fishosMileage, '1');
  assert.equal(miles.querySelector('b').textContent, '4.5');
  assert.equal(hours.querySelector('b').textContent, '3.0');
  hook.after(); // idempotent on re-render
  assert.equal(stats.children.length, 2);
  c.state.page = 'resources';
  hook.after(); // other pages untouched
  assert.equal(stats.children.length, 2);
});
