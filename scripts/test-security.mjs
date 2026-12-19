// Security regression checks (Dec 18, 2026 review). Static, synthetic.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const versioned = fs.readFileSync(new URL('../Fish_OS_V1.0795.html', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

test('no privileged secrets in entry; publishable key only', () => {
  assert.doesNotMatch(html, /sb_secret_[A-Za-z0-9_-]+/);
  assert.doesNotMatch(html, /-----BEGIN [A-Z ]*PRIVATE KEY/);
  for (const t of html.matchAll(/eyJ[A-Za-z0-9_-]+\.([A-Za-z0-9_-]+)\.[A-Za-z0-9_-]+/g)) {
    assert.notEqual(JSON.parse(Buffer.from(t[1], 'base64url')).role, 'service_role');
  }
  assert.match(html, /sb_publishable_/);
});

test('CSP + referrer policy present and scoped', () => {
  const m = html.match(/Content-Security-Policy" content="([^"]+)"/);
  assert.ok(m, 'CSP meta');
  assert.match(m[1], /default-src 'self'/);
  assert.match(m[1], /object-src 'none'/);
  assert.match(m[1], /base-uri 'self'/);
  assert.match(m[1], /connect-src[^;]*\*\.supabase\.co/);
  assert.doesNotMatch(m[1], /script-src[^;]*\*/);
  assert.match(html, /name="referrer" content="strict-origin-when-cross-origin"/);
});

test('CDN scripts pinned to exact versions', () => {
  assert.match(html, /unpkg\.com\/leaflet@1\.9\.4\//);
  assert.match(html, /@supabase\/supabase-js@2\.\d+\.\d+/);
  assert.doesNotMatch(html, /@supabase\/supabase-js@2["/]/);
});

test('no eval/document.write/javascript: URLs; _blank links noopener', () => {
  assert.doesNotMatch(html, /\beval\(|new Function\(|document\.write/);
  assert.doesNotMatch(html, /href=["']javascript:/i);
  for (const m of html.matchAll(/<a [^>]*target=\\?["']_blank\\?["'][^>]*>/g)) {
    assert.match(m[0], /noopener/, m[0].slice(0, 120));
  }
});

test('SW never caches cross-origin/auth; files identical', () => {
  assert.match(sw, /url\.origin !== self\.location\.origin/);
  assert.match(sw, /auth\|token\|session/);
  assert.match(sw, /req\.method !== 'GET'/);
  assert.equal(html, versioned);
});
