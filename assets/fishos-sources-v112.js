/* Resources and owner-reviewed country references. Uses the existing account save path. */
(function (w) {
  'use strict';
  const list = x => Array.isArray(x) ? x : [];
  const categories = ['Fly Shop', 'Regulations', 'Research', 'Outfitters'];
  const text = x => String(x ?? '').trim();
  const category = x => text(x?.category);
  const key = x => text(x).toLowerCase();
  function choices(links) {
    const names = new Map();
    for (const name of [...categories, ...list(links).map(category)]) {
      if (name && key(name) !== 'all' && !names.has(key(name))) names.set(key(name), name);
    }
    return [...names.values()];
  }
  function owner() {
    const id = w.state?.profile?.userId;
    const scope = w.fishStorage?.scope;
    return id && w.state.profile.loggedIn && w.state.privateHydrated &&
      scope && scope.endsWith(':' + encodeURIComponent(id)) ? scope : null;
  }
  function guard(expected) {
    if (!expected || expected !== owner()) throw Error('Account changed or still loading. Reopen this page after signing in.');
  }
  function node(tag, label, cls) {
    const e = document.createElement(tag);
    if (label != null) e.textContent = label;
    if (cls) e.className = cls;
    return e;
  }
  function button(label, action) {
    const b = node('button', label, 'btn');
    b.type = 'button';
    b.onclick = action;
    return b;
  }

  // Keep the original editor, validation, record fields and save handler.
  const openEditor = w.fishos53LinkEdit;
  if (openEditor) w.fishos53LinkEdit = function (index) {
    const account = owner();
    if (!account) return alert('Sign in and wait for your resources to load before editing.');
    const item = w.DATA.links?.[index], snapshot = JSON.stringify(item);
    openEditor(index);
    const select = document.getElementById('f53category');
    const save = document.getElementById('f53save');
    if (!select || !save || !save.onclick) return;
    const input = node('input'), options = node('datalist');
    input.id = select.id;
    options.id = 'fos112-categories';
    input.setAttribute('list', options.id);
    input.placeholder = 'Choose or type a category';
    const names = choices(w.DATA.links);
    names.forEach(name => options.append(new Option(name, name)));
    const card = document.querySelector('.f53-resource-card button[onclick="fishos53LinkEdit(' + index + ')"]');
    input.value = category(item) || card?.closest('.f53-resource-card')?.querySelector('.titlebar')?.textContent || select.value;
    select.replaceWith(input, options, node('small', 'Choose a category or type a new one.'));
    const original = save.onclick;
    save.onclick = function (event) {
      try {
        guard(account);
        if (!save.isConnected || (index >= 0 && (item !== w.DATA.links?.[index] || snapshot !== JSON.stringify(item)))) {
          throw Error('Resource changed. Reopen the editor.');
        }
        const name = text(input.value);
        if (!name || key(name) === 'all') throw Error('Enter a category other than All.');
        input.value = names.find(n => key(n) === key(name)) || name;
        original.call(this, event);
      } catch (e) { alert(e.message); }
    };
  };

  // The existing renderer understands the four built-ins. Render its complete
  // search results, then filter those cards so imported categories work too.
  let active = 'All', lastScope;
  function before() {
    if (lastScope !== owner()) {
      lastScope = owner();
      active = 'All';
    }
    if (w.state.page !== 'resources') return;
    const names = choices(w.DATA.links);
    if (!names.includes(active)) active = 'All';
    w.f53category = 'All';
  }
  function resources(main) {
    const first = main.querySelector('button[onclick*="window.f53category"]');
    if (!first) return;
    const toolbar = first.closest('.toolbar');
    const names = choices(w.DATA.links);
    const filter = name => { active = name; w.render(); };
    for (const b of toolbar.querySelectorAll('button[onclick*="window.f53category"]')) {
      const name = text(b.textContent);
      b.onclick = () => filter(name);
      b.classList.toggle('gold', active === name);
      b.setAttribute('aria-pressed', String(active === name));
    }
    const custom = names.slice(categories.length);
    if (custom.length) {
      const label = node('label', 'Custom category ');
      const pick = node('select');
      pick.append(new Option('Choose category', ''));
      custom.forEach(name => pick.append(new Option(name, name)));
      pick.value = custom.includes(active) ? active : '';
      pick.onchange = () => filter(pick.value || 'All');
      label.append(pick);
      toolbar.append(label);
    }
    const groups = new Map();
    for (const group of w.fishosPartial725.resourceGroups()) groups.set(group[0].i, group);
    let count = 0;
    for (const card of main.querySelectorAll('.f53-resource-card')) {
      const edit = card.querySelector('button[onclick*="fishos53LinkEdit"]');
      const idx = Number(edit?.getAttribute('onclick').match(/\((\d+)\)/)?.[1]);
      const title = card.querySelector('.titlebar');
      const group = groups.get(idx);
      if (!group || !title) continue;
      const labels = group.map(v => category(v.x) || (v.i === idx ? text(title.textContent) : ''));
      title.textContent = labels[0];
      const visible = active === 'All' || labels.some(x => key(x) === key(active));
      if (!visible) card.style.display = 'none';
      else count++;
    }
    if (!count) toolbar.after(node('p', 'No resources match this category and search.', 'muted'));
  }

  const sourceTitle = x => text(x.title || x.name || x.url || x.href || 'Source');
  const sourceUrl = x => text(x.url || x.href);
  const sourceId = x => w.fishosDedupe91.stableId(x);
  function reviewRows(data, country) {
    const links = list(data.links).filter(x => x && typeof x === 'object');
    const reviews = list(data.field_settings?.country_source_reviews).filter(x => x?.country === country);
    const rows = new Map(), unresolved = [];
    function add(link, via) {
      const id = sourceId(link);
      if (rows.has(id)) return;
      const review = reviews.find(r => r.source_id === id);
      const title = sourceTitle(link), url = sourceUrl(link);
      const status = review && review.title === title && review.url === url ? review.status : '';
      rows.set(id, {id, title, url, via, status, link});
    }
    for (const match of w.FishOSBackend.countrySources(data, country)) {
      const hit = links.find(x => match.id ? String(x.id) === String(match.id) :
        sourceTitle(x) === match.title && sourceUrl(x) === match.url);
      if (hit) add(hit, match.via);
      else unresolved.push({...match, status: 'unresolved'});
    }
    for (const link of links) {
      const words = [link.country, link.category, link.tags, link.title, link.notes].join(' ');
      if (key(words).includes(key(country))) add(link, 'possible match');
    }
    for (const review of reviews) {
      const link = links.find(x => sourceId(x) === review.source_id);
      if (link) add(link, 'selected resource');
      else unresolved.push({title: review.title, id: review.source_id, status: 'unresolved'});
    }
    return [...rows.values(), ...unresolved];
  }
  function record(account, country, row, status) {
    guard(account);
    if (!country || !['verified', 'unverified', 'rejected'].includes(status) ||
        !list(w.DATA.links).includes(row.link) || sourceId(row.link) !== row.id ||
        sourceUrl(row.link) !== row.url || sourceTitle(row.link) !== row.title) {
      throw Error('Source changed. Reopen this page before reviewing.');
    }
    const previous = w.DATA.field_settings;
    if (previous != null && (typeof previous !== 'object' || Array.isArray(previous) ||
        (previous.country_source_reviews != null && !Array.isArray(previous.country_source_reviews))))
      throw Error('Source reviews could not be read. Reload before editing.');
    const settings = previous || {};
    const reviews = list(settings.country_source_reviews).filter(r =>
      r?.country !== country || r.source_id !== row.id);
    reviews.push({country, source_id: row.id, title: row.title, url: row.url, status});
    const updated = {...settings, country_source_reviews: reviews};
    w.DATA.field_settings = updated;
    try {
      if (w.persistData() === false) throw Error('Save unavailable. Reopen the page and try again.');
    } catch (error) {
      if (account === owner() && w.DATA.field_settings === updated) w.DATA.field_settings = previous;
      throw error;
    }
  }
  function countryPanel(main) {
    const page = w.state.page;
    if (!/^destination-(?!location(?:-|$)).+/.test(page)) return;
    const previous = main.querySelector('#fishos-country-sources');
    const account = owner();
    if (!account) { previous?.remove(); return; }
    const country = page.slice('destination-'.length).replace(/-/g, ' ');
    const rows = reviewRows(w.DATA, country);
    const panel = node('section', null, 'card');
    panel.id = 'fishos-country-sources';
    panel.append(node('h3', 'YOUR SOURCES'), node('p', 'Review each resource for this country. Only you can mark a source verified.', 'muted'));
    function save(row, status) {
      if (!panel.isConnected || page !== w.state.page) return;
      try {
        record(account, country, row, status);
        countryPanel(main); // preserve unsaved country notes
      } catch (e) { alert(e.message); }
    }
    for (const row of rows) {
      const item = node('div', null, 'card');
      const label = node('strong', row.title);
      if (/^https?:\/\//i.test(row.url)) {
        const link = node('a', row.title);
        link.href = row.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        item.append(link);
      } else item.append(label);
      if (!row.link) {
        item.append(node('p', 'Unresolved reference · ' + (row.id || 'No matching resource'), 'muted'));
      } else {
        const status = row.status === 'verified' ? 'Verified by you' : row.status === 'rejected' ? 'Not relevant' : 'Needs review';
        const origin = {'source_id':'Linked from country notes', 'country-tag':'Country tag',
          'text-match':'Text match in country notes'}[row.via] || row.via;
        item.append(node('p', status + ' · ' + origin, 'meta'));
        const bar = node('div', null, 'toolbar');
        if (row.status !== 'verified') bar.append(button('VERIFY SOURCE', () => save(row, 'verified')));
        if (row.status !== 'rejected') bar.append(button('NOT RELEVANT', () => save(row, 'rejected')));
        if (['rejected','verified'].includes(row.status)) bar.append(button('RESET REVIEW', () => save(row, 'unverified')));
        item.append(bar);
      }
      panel.append(item);
    }
    const options = list(w.DATA.links).filter(x => x && typeof x === 'object' && !rows.some(r => r.link === x));
    if (options.length) {
      const label = node('label', 'Link another saved resource ');
      const select = node('select');
      select.append(new Option('Choose a resource', ''));
      options.forEach((x, i) => select.append(new Option(sourceTitle(x), String(i))));
      label.append(select);
      panel.append(label, button('LINK FOR REVIEW', () => {
        if (!select.value) return select.focus();
        const link = options[Number(select.value)];
        save({link, id: sourceId(link), title: sourceTitle(link), url: sourceUrl(link)}, 'unverified');
      }));
    } else if (!rows.length) panel.append(node('p', 'Save a link in Resources to review it here.'));
    if (previous) previous.replaceWith(panel);
    else main.append(panel);
  }
  function after() {
    const main = document.getElementById('main');
    if (!main) return;
    if (w.state.page === 'resources') resources(main);
    else countryPanel(main);
  }
  w.FishOS.sources = {choices, reviewRows, record};
  w.fishosRender725.register({before, after});
})(window);
