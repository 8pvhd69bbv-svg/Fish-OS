(() => {
  'use strict';
  const defaults = ['Flies I’ve Tied', 'Fish', 'Nature'];
  const all = 'All Photos';
  const fold = s => s.toLowerCase().replaceAll('’', "'").trim();
  const unique = names => [...new Map(names.map(s => s.trim()).filter(Boolean).map(s => [fold(s), s])).values()];
  const list = a => Array.isArray(a) ? a.filter(x => typeof x === 'string') : [];
  function selectPhotos(rows, items, collection, search, order) {
    const terms = fold(search).split(/\s+/);
    return rows.map(row => {
      const item = Object.hasOwn(items, row.id) ? items[row.id] : null;
      const title = typeof item?.title === 'string' && item.title || row.original_name?.replace(/\.[^.]+$/, '') || 'Photo';
      return {row, title, tags:list(item?.tags), collections:list(item?.collections)};
    }).filter(p => {
      if (collection !== all && !p.collections.includes(collection)) return false;
      const text = fold([p.title, p.row.original_name, ...p.tags, ...p.collections].join(' '));
      return terms.every(term => text.includes(term));
    }).sort((a,b) => order === 'Title' ? a.title.localeCompare(b.title, undefined, {numeric:true}) :
      (order === 'Oldest' ? 1 : -1) * (Date.parse(a.row.created_at) - Date.parse(b.row.created_at)));
  }
  if (typeof module !== 'undefined') { module.exports = {selectPhotos,unique}; return; }

  const style = document.querySelector('link[href*="fishos-portfolio.css"]');
  const shareIcon = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 15V2m-5 5 5-5 5 5M7 10H3v11h18V10h-4"/></svg>';
  const searchIcon = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 7 7"/></svg>';
  function node(type, text, cls) {
    const el = document.createElement(type);
    el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function mount(main) {
    const host = node('section','');
    host.id = 'photo-portfolio';
    main.replaceChildren(host);
    const root = host.attachShadow({mode:'open'});
    root.innerHTML = `
      <header><button id="home">FISHOS</button>
        <nav><button data-route="home">Home</button><button data-route="journal">Logbook</button>
        <button data-route="fly-pattern-index">Patterns</button><strong>Portfolio</strong></nav>
        <button id="share" aria-label="Share Portfolio">${shareIcon}<span>Share Portfolio</span></button>
      </header>
      <section>
        <div class="heading"><h1>Photo Portfolio</h1>
          <button id="find" aria-label="Search and sort" aria-expanded="false">${searchIcon}</button>
          <button id="add" class="green">＋ Add Photos</button>
          <input id="files" type="file" multiple hidden accept="image/jpeg,image/png,image/webp,image/gif,image/avif">
        </div>
        <div id="tools">
          <div id="tabs"></div>
          <div id="searchbar"><label>${searchIcon}<input type="search" placeholder="Search photos" aria-label="Search photos"></label>
          <select aria-label="Sort photos"><option>Newest</option><option>Oldest</option><option>Title</option></select></div>
        </div>
        <div role="status" id="status"></div>
        <div id="grid"></div>
        <button id="more" hidden>Show more</button>
        <button id="create">＋ Create your first collection</button>
      </section>
      <dialog aria-labelledby="dialogTitle"><form>
        <h2 id="dialogTitle"></h2><div id="fields"></div><p role="alert"></p>
        <footer><button id="cancel" type="button">Cancel</button><button class="green">Save</button></footer>
      </form></dialog>`;
    root.prepend(style.cloneNode());
    const $ = selector => root.querySelector(selector);
    const status = $('#status'), grid = $('#grid'), tabs = $('#tabs'), search = $('input[type=search]');
    const dialog = $('dialog'), fields = $('#fields'), files = $('#files'), share = $('#share');
    const media = FishMedia.connect(host, status);
    $('#home').onclick = () => go('home');
    for (const b of root.querySelectorAll('[data-route]')) b.onclick = () => go(b.dataset.route);
    $('#find').onclick = e => {
      const open = $('#searchbar').classList.toggle('open');
      e.currentTarget.setAttribute('aria-expanded', open);
      if (open) search.focus();
    };
    if (!media) {
      status.textContent = 'Sign in and let your records load to view your private photos. ';
      const login = node('button','Account','green');
      login.onclick = () => go('account');
      status.append(login);
      $('#tools').hidden = $('#create').hidden = $('#find').hidden = share.hidden = $('#add').hidden = true;
      return {active:()=>host.isConnected && !state.privateHydrated, close:()=>host.remove()};
    }

    const urls = new Map();
    let rows = [], collection = all, matches = [], limit = 12, busy = false, ready = false;
    const data = () => {
      const settings = DATA.field_settings, portfolio = settings?.photo_portfolio;
      if ([settings,portfolio,portfolio?.items].some(x => x != null && (typeof x !== 'object' || Array.isArray(x)))
          || (portfolio?.collections != null && !Array.isArray(portfolio.collections)))
        throw Error('Could not read collections. Reload before editing.');
      return portfolio || {};
    };
    const collections = () => [...defaults, ...list(data().collections)];
    const active = () => media.active() && state.page === 'portfolio';
    function close() {
      media.close();
      dialog.close();
      for (const url of urls.values()) URL.revokeObjectURL(url);
      urls.clear();
      host.remove();
    }
    async function run(task) {
      if (busy || !active()) return;
      busy = true;
      $('#tools').inert = grid.inert = true;
      for (const b of [share,$('#add'),$('#create'),$('#more')]) b.disabled = true;
      try { status.textContent = await task() || ''; }
      catch (error) { status.textContent = error.message || 'Please try again.'; }
      finally {
        busy = false;
        $('#tools').inert = grid.inert = false;
        share.disabled = !matches.length;
        $('#add').disabled = $('#create').disabled = !ready;
        $('#more').disabled = false;
      }
    }
    async function save(next) {
      if (!active()) return '';
      DATA.field_settings = {...DATA.field_settings, photo_portfolio:next};
      drawTabs();
      draw();
      try {
        persistData();
        if (await syncCloud()) return 'Saved.';
      } catch {}
      return 'Cloud save unconfirmed. Save again when connected.';
    }
    function drawTabs() {
      tabs.replaceChildren();
      for (const name of [all,...collections()]) {
        const b = node('button',name);
        b.setAttribute('aria-pressed', name === collection);
        b.onclick = () => {
          collection = name;
          for (const item of tabs.children) item.setAttribute('aria-pressed', item === b);
          draw();
        };
        tabs.append(b);
      }
      const plus = node('button','＋');
      plus.setAttribute('aria-label','Create collection');
      plus.onclick = create;
      tabs.append(plus);
      tabs.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
      $('#create').textContent = list(data().collections).length ? '＋ New collection' : '＋ Create your first collection';
    }
    async function preview(p, img) {
      try {
        if (!urls.has(p.row.id)) {
          const blob = await media.load(p.row);
          if (!active() || !img.isConnected) return;
          if (!urls.has(p.row.id)) urls.set(p.row.id, URL.createObjectURL(blob));
        }
        img.src = urls.get(p.row.id);
      } catch { img.alt = 'Preview unavailable'; }
    }
    function draw(reset = true) {
      if (!active()) return;
      if (reset) limit = 12;
      matches = selectPhotos(rows, data().items || {}, collection, search.value, $('select').value);
      const shown = matches.slice(0,limit);
      const visible = new Set(shown.map(p => p.row.id));
      for (const [id,url] of urls) if (!visible.has(id)) {
        URL.revokeObjectURL(url);
        urls.delete(id);
      }
      grid.replaceChildren();
      if (!shown.length) grid.append(node('p', search.value ? 'No matches. Try another search.' :
        'Add photos here or open a photo in All Photos to choose its collections.', 'empty'));
      for (const p of shown) {
        const card = node('button','','photo'), img = node('img','');
        img.alt = p.title;
        const caption = node('span','');
        caption.append(node('b',p.title));
        const tag = p.tags[0] || p.collections[0];
        if (tag) caption.append(node('small',tag));
        card.append(img,caption);
        card.onclick = () => edit(p);
        grid.append(card);
        preview(p,img);
      }
      $('#more').hidden = matches.length <= limit;
      share.disabled = busy || !matches.length;
      share.title = 'Share all ' + matches.length + ' matching photos';
    }
    function form(title, html, submit) {
      if (!active() || busy) return;
      $('#dialogTitle').textContent = title;
      fields.innerHTML = html;
      $('form p').textContent = '';
      $('#cancel').onclick = () => dialog.close();
      $('form').onsubmit = e => {
        e.preventDefault();
        if (!active()) return;
        const task = submit();
        if (task) { dialog.close(); run(task); }
      };
      dialog.showModal();
    }
    function create() {
      form('New collection','<label>Collection name<input required maxlength="50" autofocus></label>', () => {
        const name = $('#fields input').value.trim();
        if (!name || [all,...collections()].some(x => fold(x) === fold(name))) {
          $('form p').textContent = 'Enter a unique collection name.';
          return;
        }
        return () => {
          collection = name;
          search.value = '';
          return save({...data(), collections:[...list(data().collections),name]});
        };
      });
    }
    function edit(p) {
      form('Photo details',`<img alt=""><label>Title<input id="title" maxlength="160" required></label>
        <label>Tags, separated by commas<input id="tags" maxlength="500"></label>
        <fieldset><legend>Collections</legend></fieldset>`, () => {
        const title = $('#title').value.trim();
        if (!title) { $('form p').textContent = 'Enter a title.'; return; }
        const tags = unique($('#tags').value.split(','));
        const names = Array.from(fields.querySelectorAll(':checked'), c => c.value);
        return () => save({...data(),items:{...data().items,[p.row.id]:{title,tags,collections:names}}});
      });
      preview(p,$('#fields img'));
      $('#title').value = p.title;
      $('#tags').value = p.tags.join(', ');
      for (const name of collections()) {
        const label = node('label',name), box = node('input','');
        box.type = 'checkbox';
        box.value = name;
        box.checked = p.collections.includes(name);
        label.prepend(box);
        $('fieldset').append(label);
      }
    }
    search.oninput = $('select').onchange = () => draw();
    $('#create').onclick = create;
    $('#more').onclick = () => { limit += 12; draw(false); };
    $('#add').onclick = () => files.click();
    files.onchange = () => run(async () => {
      const batch = [...files.files], added = [];
      files.value = '';
      if (!batch.length) return;
      if (batch.some(f => !fishosPages71.imageType(f.type))) return 'Choose JPEG, PNG, WebP, GIF or AVIF photos.';
      let result;
      try { result = await media.upload(batch,added); }
      catch (e) { result = e.message; }
      if (!active()) return;
      rows = await media.list();
      search.value = '';
      if (collection !== all && added.length) {
        const items = {...data().items};
        for (const row of rows) if (added.includes(row.path)) items[row.id] = {collections:[collection]};
        result += ' ' + await save({...data(),items});
      } else draw();
      return result;
    });
    share.onclick = () => run(() => window.sharePortfolio(matches, collection === all ? 'Photo Portfolio' : collection,
      p => media.load(p.row), active));
    run(async () => {
      status.textContent = 'Loading photos…';
      rows = await media.list();
      if (!active()) return;
      drawTabs();
      draw();
      ready = true;
    });
    return {active,close};
  }

  let view;
  function dispose() { view?.close(); view = null; }
  window.addEventListener('pagehide',dispose);
  window.addEventListener('pageshow',e => { if (e.persisted && state.page === 'portfolio') render(); });
  fishosRender725.register({
    before() { if (view && (state.page !== 'portfolio' || !view.active())) dispose(); },
    render() {
      if (state.page !== 'portfolio') return false;
      if (!view) {
        side();
        mobile();
        view = mount(document.getElementById('main'));
      }
      return true;
    }
  });
})();
