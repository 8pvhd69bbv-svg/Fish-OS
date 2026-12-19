// FISH-014 session 1 regression: signed-out notice wrapper consolidated
// onto shared dispatcher; zero visible change.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const versioned = fs.readFileSync(new URL('../Fish_OS_V1.0795.html', import.meta.url), 'utf8');

test('legacy inline render wrapper count drops 25 -> 23 (sessions 1+2)', () => {
  assert.equal((html.match(/window\.render\s*=\s*function/g) || []).length, 23);
  assert.match(html, /FISH-014 session 1/);
  assert.match(html, /FISH-014 session 2/);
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
