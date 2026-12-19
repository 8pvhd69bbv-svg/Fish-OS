import test from 'node:test';
import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const api = require('../assets/fishos-auth-persist-v1.js');

test('recover when session exists but UI signed out', () => {
  assert.equal(api.shouldRecover(false, { user: { id: '1' } }), true);
  assert.equal(api.shouldRecover(true, { user: { id: '1' } }), false);
  assert.equal(api.shouldRecover(false, null), false);
});
test('refresh attempt when UI signed in but session missing', () => {
  assert.equal(api.shouldAttemptRefresh(true, null), true);
  assert.equal(api.shouldAttemptRefresh(false, null), false);
  assert.equal(api.shouldAttemptRefresh(true, { user: {} }), false);
});
test('restoring flag', () => {
  assert.equal(api.isRestoring({ authRestoring: true }), true);
  assert.equal(api.isRestoring({}), false);
  assert.equal(api.isRestoring(null), false);
});
