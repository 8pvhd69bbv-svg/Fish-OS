import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source = readFileSync(new URL('../assets/fishos-portfolio-share.js', import.meta.url), 'utf8');
const photo = {title:'A "trout" <script>', tags:['Fish & flies', '</span>'], notes:'private notes'};
const original = new Blob(['EXIF GPS private']);
const tick = () => new Promise(resolve => setImmediate(resolve));

function setup(navigator = {}) {
  const buttons = {};
  const revoked = [];
  const files = [];
  const actions = {append(item) { buttons[item.textContent] = item; }};
  const dialog = {
    style:{}, setAttribute(){}, querySelector(s){return s === 'div' ? actions : {};},
    showModal(){this.open = true;},
    close(value = ''){this.open = false; this.returnValue = value; this.onclose();},
    remove(){this.removed = true;}
  };
  const canvas = {
    getContext:() => ({fillRect(){}, drawImage(){}}),
    toDataURL(type){
      assert.equal(type, 'image/jpeg');
      assert.equal(this.width, 1600);
      assert.equal(this.height, 800);
      return 'data:image/jpeg;base64,Zm9v';
    }
  };
  const window = {};
  runInNewContext(source, {
    window, Blob, File, navigator,
    document:{body:{append(){}}, createElement(tag){
      return {dialog, canvas, button:{style:{}}, a:{click(){files.push(this.href);}}}[tag];
    }},
    Image:class {naturalWidth = 3200; naturalHeight = 1600; async decode(){}},
    URL:{createObjectURL:file => file, revokeObjectURL:url => revoked.push(url)},
    setInterval, clearInterval, setTimeout:fn => fn()
  });
  return {share:window.sharePortfolio, buttons, files, revoked, dialog};
}

test('offline portfolio encodes pixels and escapes visible text only', async () => {
  const {share, buttons, files, revoked, dialog} = setup();
  const done = share([photo], '</title>', async () => original, () => true);
  await tick();
  assert.equal(buttons.Share, undefined);
  assert.equal(files.length, 0);
  buttons.Download.onclick();
  assert.match(await done, /download/);
  const html = await files[0].text();
  assert.match(html, /&lt;\/title&gt;/);
  assert.match(html, /A &quot;trout&quot; &lt;script&gt;/);
  assert.match(html, /Fish &amp; flies/);
  assert.match(html, /data:image\/jpeg;base64,Zm9v/);
  assert.doesNotMatch(html, /private|<script>|https?:/);
  assert.deepEqual(revoked, [original, files[0]]);
  assert.ok(dialog.removed);
});

test('native share requires a second gesture and allows retry after cancellation', async () => {
  let count = 0;
  const {share, buttons} = setup({
    canShare:data => data.files[0].type === 'text/html',
    async share(){if (!count++) throw new DOMException('Cancelled', 'AbortError');}
  });
  const done = share([photo], 'Fish', async () => original, () => true);
  await tick();
  assert.equal(count, 0);
  await buttons.Share.onclick();
  assert.equal(buttons.Download.disabled, false);
  await buttons.Share.onclick();
  assert.match(await done, /shared/);
});

test('stale session and cancellation both stop pending exports', async () => {
  for (const cancel of [true, false]) {
    const {share, buttons, dialog} = setup();
    let active = true, finish, calls = 0;
    const done = share([photo, photo], 'Fish', () => {
      calls++;
      return new Promise(resolve => {finish = resolve;});
    }, () => active);
    if (cancel) buttons.Cancel.onclick();
    else active = false;
    finish(original);
    assert.equal(await done, '');
    assert.equal(calls, 1);
    assert.ok(dialog.removed);
    assert.equal(buttons.Download, undefined);
  }
});

test('load failure never exports a partial portfolio or exposes the underlying error', async () => {
  const {share, dialog, buttons} = setup();
  let count = 0;
  await assert.rejects(share([photo, photo], 'Fish', async () => {
    if (count++) throw new Error('private URL');
    return original;
  }, () => true), /^Error: Could not prepare photo 2\. Check that it opens and try again\.$/);
  assert.ok(dialog.removed);
  assert.equal(buttons.Download, undefined);
});
