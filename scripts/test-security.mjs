import { archiveName } from './release-info.mjs';
// Security regression checks (Dec 18, 2026 review). Static, synthetic.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const versioned = fs.readFileSync(new URL('../' + archiveName, import.meta.url), 'utf8');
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

test('secrets scan: all top-level assets + SW, not just entry', () => {
  const dir = new URL('../assets/', import.meta.url);
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js'));
  assert.ok(files.length > 50, 'scan actually covers the asset set');
  for (const f of [...files.map((x) => 'assets/' + x), 'sw.js']) {
    const src = fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /sb_secret_[A-Za-z0-9_-]+/, f);
    assert.doesNotMatch(src, /-----BEGIN [A-Z ]*PRIVATE KEY/, f);
    assert.doesNotMatch(src, /\bAKIA[0-9A-Z]{16}\b/, f);
    assert.doesNotMatch(src, /\bghp_[A-Za-z0-9]{20,}\b/, f);
    for (const t of src.matchAll(/eyJ[A-Za-z0-9_-]+\.([A-Za-z0-9_-]+)\.[A-Za-z0-9_-]+/g)) {
      assert.notEqual(JSON.parse(Buffer.from(t[1], 'base64url')).role, 'service_role', f);
    }
  }
});

test('CSP: no unsafe-eval, no wildcard hosts except supabase, https-only scripts', () => {
  const csp = html.match(/Content-Security-Policy" content="([^"]+)"/)[1];
  assert.doesNotMatch(csp, /unsafe-eval/);
  assert.match(csp, /frame-src 'self'/);
  assert.match(csp, /form-action 'self'/);
  assert.match(csp, /worker-src 'self'/);
  assert.match(csp, /manifest-src 'self'/);
  for (const host of csp.matchAll(/https:\/\/(\*\.[a-z0-9.-]+|[a-z0-9.-]+)/g)) {
    assert.ok(!host[1].startsWith('*.') || host[1] === '*.supabase.co', host[0]);
  }
  assert.doesNotMatch(html, /<script[^>]+src=["']http:\/\//);
  assert.doesNotMatch(html, /<link[^>]+href=["']http:\/\//);
});

test('signed-out read-only gate wired at central save path', () => {
  const js = fs.readFileSync(new URL('../assets/fishos-dedupe-v1.js', import.meta.url), 'utf8');
  assert.match(js, /if \(!signedIn\(\)\) \{ paint\(\); return false; \}/);
  assert.match(js, /__fishos91/);
  // Auth/RLS posture notes stay documented for the owner dashboard items.
  const dev = fs.readFileSync(new URL('../DEVELOPMENT.md', import.meta.url), 'utf8');
  assert.match(dev, /leaked-password protection/);
  assert.match(dev, /RLS\/ownership policies/);
});
