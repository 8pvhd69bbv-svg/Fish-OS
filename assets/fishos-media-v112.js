/* Media is a view of the private file catalog. Only record links live in the account payload. */
(() => {
  'use strict';
  const bucket = 'fishos-private';
  const columns = 'id,user_id,bucket_id,path,original_name,mime_type,size_bytes,category,notes,created_at';
  const videos = ['video/mp4', 'video/webm', 'video/quicktime', 'video/ogg'];
  const image = type => window.fishosPages71.imageType(type);
  const supported = type => image(type) || videos.includes(type);
  const list = x => Array.isArray(x) ? x : [];
  const object = x => x && typeof x === 'object' && !Array.isArray(x);
  const option = (select, label, value) => select.add(new Option(label, value));
  const records = kind => list(DATA[kind]).filter(object);
  const caption = (kind, row) => (kind === 'fish'
    ? [row.species || row.name, row.date, row.location || row.water, (row.length_inches || row.length) && (row.length_inches || row.length) + '″']
    : [row.name || row.title || row.id, row.start_date || row.date, row.place || row.location])
    .filter(Boolean).join(' · ') || (kind === 'fish' ? 'Catch' : 'Trip');
  const canonical = name => window.fishosSpecies79.canonical(name);
  let session;

  function owned(row, uid) {
    return row?.user_id === uid && typeof row.id === 'string' && /^[\w-]+$/.test(row.id)
      && (!row.bucket_id || row.bucket_id === bucket) && supported(row.mime_type)
      && typeof row.path === 'string' && row.path.startsWith(uid + '/')
      && !row.path.split('/').some(p => !p || p === '..' || p === '.' || /[\\%]/.test(p));
  }
  function account(s) {
    return s.client && window.supabaseClient === s.client && state.profile?.loggedIn && state.privateHydrated
      && s.uid && state.profile.userId === s.uid && s.scope === fishStorage.scope
      && s.scope === encodeURIComponent(state.supabase?.url || '') + ':' + encodeURIComponent(s.uid);
  }
  function active(s) {
    return (session === s || s.portfolio) && s.host.isConnected && account(s);
  }
  function guard(s) {
    if (!active(s)) throw Error('Reopen Media after your account finishes loading.');
  }
  function release(s) {
    s.page++;
    s.urls.forEach(url => URL.revokeObjectURL(url));
    s.urls.clear();
  }
  function dispose() {
    if (!session) return;
    const s = session;
    session = null;
    s.observer.disconnect();
    release(s);
    if (s.host.isConnected) closeModal();
  }
  function checkSession() {
    if (session && !active(session)) dispose();
  }
  window.addEventListener('pagehide', dispose);
  window.fishosRender725?.register({before: checkSession});

  function links() {
    const settings = DATA.field_settings;
    const map = settings?.media_links;
    if ((settings != null && !object(settings)) || (map != null && !object(map)))
      throw Error('Media links could not be read. Reload before editing.');
    return map || {};
  }
  function describe(link) {
    return [link?.fish?.label, link?.trips?.label, link?.species].filter(Boolean).join(' · ');
  }
  function filter(rows, map, kind, query) {
    const q = query.trim().toLowerCase();
    return rows.filter(row => {
      const link = map[row.id];
      if (kind === 'photo' && !image(row.mime_type)) return false;
      if (kind === 'video' && image(row.mime_type)) return false;
      if (kind === 'unlinked' && link) return false;
      if (['fish','trips','species'].includes(kind) && !link?.[kind]) return false;
      return [row.original_name, row.category, row.notes, describe(link)].join(' ').toLowerCase().includes(q);
    });
  }
  async function catalog(s, id) {
    const result = [];
    for (let offset = 0; ; offset += 200) {
      guard(s);
      let q = s.client.from('fishos_files').select(columns).eq('user_id', s.uid);
      if (id) q = q.eq('id', id);
      const page = await q.order('created_at', {ascending:false}).order('id').range(offset, offset + 199);
      guard(s);
      if (page.error || !Array.isArray(page.data)) throw Error('Could not load your files. Refresh to retry.');
      result.push(...page.data.filter(row => owned(row, s.uid)));
      if (id || page.data.length < 200) return result;
    }
  }
  async function preview(s, row, node, full) {
    const page = s.page;
    const current = () => active(s) && node.isConnected && s.page === page;
    const photo = image(row.mime_type);
    node.textContent = full ? 'Loading ' + (photo ? 'photo' : 'video') + '…' : photo ? 'Photo' : 'Video';
    if (!full && (!photo || Number(row.size_bytes) > 5000000)) return;
    try {
      if (!current() || !owned(row, s.uid)) return;
      const file = await s.client.storage.from(bucket).download(row.path);
      if (!current()) return;
      if (file.error || !file.data) throw Error();
      const url = URL.createObjectURL(file.data);
      s.urls.add(url);
      const media = document.createElement(photo ? 'img' : 'video');
      if (photo) media.alt = row.original_name || 'Photo';
      else { media.controls = true; media.playsInline = true; media.preload = 'metadata'; }
      media.style.cssText = full ? 'display:block;width:100%;max-height:48vh;object-fit:contain' :
        'display:block;width:100%;height:125px;object-fit:cover;border-radius:8px';
      media.onerror = () => { if (current()) node.textContent = 'Preview unavailable on this device.'; };
      media.src = url;
      node.replaceChildren(media);
    } catch {
      if (current()) node.textContent = 'Preview unavailable. Reopen to retry.';
    }
  }
  function gallery(s, start = 0) {
    guard(s);
    release(s);
    s.browse.hidden = false;
    s.viewer.hidden = true;
    const map = links();
    const rows = filter(s.rows, map, s.kind.value, s.search.value);
    s.start = start >= rows.length ? 0 : start;
    const slice = rows.slice(s.start, s.start + 8);
    s.result.textContent = rows.length ? (s.start + 1) + '–' + (s.start + slice.length) + ' of ' + rows.length :
      s.rows.length ? 'No matches. Change the filter or search.' : 'No media yet. Upload a photo or video to get started.';
    s.prev.disabled = s.start === 0;
    s.next.disabled = s.start + 8 >= rows.length;
    s.grid.replaceChildren();
    for (const row of slice) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'card';
      card.style.cssText = 'text-align:left;min-width:0;overflow-wrap:anywhere;cursor:pointer;color:inherit';
      const frame = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = row.original_name;
      const meta = document.createElement('div');
      meta.className = 'muted small';
      meta.textContent = [String(row.created_at || '').slice(0,10), describe(map[row.id])].filter(Boolean).join(' · ');
      card.append(frame, title, meta);
      card.onclick = () => { if (active(s)) viewer(s, row); };
      s.grid.append(card);
      preview(s, row, frame, false);
    }
  }

  // Old catches have no stable primary key. Only assign an ID when a link is saved.
  function picker(select, kind, prior) {
    const rows = records(kind);
    select.replaceChildren();
    option(select, 'None', '');
    const matches = [];
    rows.forEach((row, index) => {
      option(select, caption(kind, row) + ' (#' + (index + 1) + ')', String(index));
      if (prior && (prior.media_id ? row.media_id === prior.media_id : prior.id && row.id === prior.id)) matches.push(index);
    });
    if (matches.length === 1) select.value = String(matches[0]);
    else if (prior) {
      option(select, prior.label + (matches.length ? ' (ambiguous)' : ' (missing)'), 'missing');
      select.value = 'missing';
    }
    return () => {
      if (select.value === '') return null;
      if (select.value === 'missing') return prior;
      const row = rows[Number(select.value)];
      if (!row || !records(kind).includes(row)) throw Error('Record changed. Reopen this file.');
      const label = caption(kind, row);
      if (row.id && records(kind).filter(item => item.id === row.id).length === 1) return {id:row.id, label};
      if (!row.media_id || records(kind).some(other => other !== row && other.media_id === row.media_id))
        row.media_id = crypto.randomUUID();
      return {media_id:row.media_id, label};
    };
  }
  function viewer(s, row) {
    release(s);
    const page = s.page;
    s.browse.hidden = true;
    s.viewer.hidden = false;
    s.title.textContent = row.original_name;
    s.details.textContent = [row.mime_type, String(row.created_at || '').slice(0,10), row.notes].filter(Boolean).join(' · ');
    s.message.textContent = '';
    preview(s, row, s.frame, true);
    bindLinks(s, row, page);
    s.host.closest?.('.modalbody')?.scrollTo?.(0,0);
  }
  function bindLinks(s, row, page) {
    const prior = links()[row.id];
    const fish = picker(s.fish, 'fish', prior?.fish);
    const trips = picker(s.trips, 'trips', prior?.trips);
    const names = new Set(window.fishosSpecies79.rows().map(item => item.name));
    for (const item of records('fish')) names.add(canonical(item.species || item.name));
    if (prior?.species) names.add(prior.species);
    s.species.replaceChildren();
    option(s.species, 'None', '');
    for (const name of [...names].filter(Boolean).sort()) option(s.species, name, name);
    s.species.value = prior?.species || '';
    s.fish.onchange = () => {
      if (!active(s) || !/^\d+$/.test(s.fish.value)) return;
      const item = records('fish')[Number(s.fish.value)];
      if (item) s.species.value = canonical(item.species || item.name);
    };
    async function save(clear) {
      if (!active(s) || s.page !== page) return;
      const controls = [s.save,s.clear,s.back,s.fish,s.trips,s.species];
      controls.forEach(node => node.disabled = true);
      s.message.textContent = 'Saving…';
      try {
        const [fresh] = await catalog(s, row.id);
        guard(s);
        if (s.page !== page || fresh?.id !== row.id || fresh.path !== row.path || links()[row.id] !== prior)
          throw Error('File or links changed. Refresh the library.');
        const map = {...links()};
        const values = clear ? {} : {fish:fish(), trips:trips(), species:s.species.value};
        if (Object.values(values).some(Boolean)) map[row.id] = values;
        else delete map[row.id];
        DATA.field_settings = {...DATA.field_settings, media_links:map};
        let ok = false;
        try {
          persistData();
          ok = await syncCloud();
        } catch {
          // Retain edits in memory for retry, like the existing record-photo picker.
        }
        if (!active(s) || page !== s.page) return;
        bindLinks(s, row, page);
        s.message.textContent = ok ? (map[row.id] ? 'Links saved.' : 'Links cleared. File kept.') :
          'Cloud save unconfirmed. Links remain in this session. Save again to retry.';
      } catch (error) {
        if (active(s) && page === s.page) s.message.textContent = error.message;
      } finally {
        controls.forEach(node => node.disabled = false);
      }
    }
    s.save.onclick = () => save(false);
    s.clear.onclick = () => save(true);
  }

  // Use the Upload page's private bucket and catalog format, with guards across awaits.
  async function upload(s, files, added = []) {
    const key = file => String(file.name).toLowerCase() + '|' + file.size;
    const known = new Set(s.rows.filter(row => row.category === 'Media')
      .map(row => key({name:row.original_name, size:row.size_bytes})));
    let done = 0, skipped = 0;
    for (const file of files) {
      guard(s);
      if (!supported(file.type) || !file.size || known.has(key(file))) { skipped++; continue; }
      const path = s.uid + '/research/' + crypto.randomUUID() + '-' + file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-140);
      s.status.textContent = 'Uploading ' + file.name + '…';
      const storage = s.client.storage.from(bucket);
      const up = await storage.upload(path, file, {upsert:false,contentType:file.type});
      if (!account(s)) return;
      if (up.error) throw Error('Upload failed. Check the file size and storage access.');
      // Finish cataloging a successful upload even if the dialog was dismissed.
      const meta = await s.client.from('fishos_files').insert({user_id:s.uid, bucket_id:bucket, path,
        original_name:file.name, mime_type:file.type, size_bytes:file.size, category:'Media', notes:''});
      if (!account(s)) return;
      if (meta.error) {
        const result = await storage.remove([path]);
        throw Error(result.error ? 'Catalog save failed. Storage cleanup is unconfirmed.' : 'Catalog save failed. Upload rolled back.');
      }
      added.push(path);
      known.add(key(file));
      done++;
    }
    return 'Uploaded ' + done + '. Skipped ' + skipped + ' duplicate, empty or unsupported files.';
  }
  async function refresh(s, files) {
    if (!active(s)) return;
    s.refresh.disabled = s.upload.disabled = s.files.disabled = true;
    s.grid.inert = true;
    s.status.textContent = 'Loading your files…';
    try {
      const notice = files ? await upload(s, files) : '';
      guard(s);
      s.rows = await catalog(s);
      guard(s);
      if (files) { s.files.value = ''; s.search.value = ''; s.kind.value = ''; }
      gallery(s);
      s.status.textContent = notice;
    } catch (error) {
      if (active(s)) s.status.textContent = error.message + ' Refresh to check your files.';
    } finally {
      s.refresh.disabled = s.upload.disabled = s.files.disabled = false;
      s.grid.inert = false;
    }
  }
  function open() {
    dispose();
    const s = {uid:state.profile?.userId, scope:fishStorage.scope, client:window.supabaseClient, rows:[], urls:new Set(), page:0};
    if (!account(s)) {
      openModal('MEDIA LIBRARY', '<p class="media-signin">Sign in and wait for your records to load before opening Media.</p>');
      return;
    }
    openModal('MEDIA LIBRARY', `
      <div id="fish-media">
        <section data-m="browse">
          <div class="toolbar">
            <label>Search<input data-m="search" type="search" placeholder="File, species, catch or trip"></label>
            <label>Show<select data-m="kind"><option value="">All media</option><option value="photo">Photos</option>
              <option value="video">Videos</option><option value="fish">Linked to catches</option>
              <option value="trips">Linked to trips</option><option value="species">Linked to species</option>
              <option value="unlinked">No media links</option></select></label>
            <button class="btn" data-m="refresh">REFRESH</button>
          </div>
          <details><summary>Upload photos &amp; videos</summary>
            <p class="small muted">JPEG, PNG, WebP, GIF, AVIF, MP4, MOV, WebM and Ogg. Open an uploaded file to link it.</p>
            <label>Choose files<input type="file" data-m="files" multiple style="max-width:100%"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime,video/ogg"></label>
            <button class="btn gold" data-m="upload">UPLOAD MEDIA</button>
          </details>
          <p data-m="status" role="status"></p>
          <div class="toolbar"><button class="btn" data-m="prev">PREVIOUS</button>
            <span data-m="result" role="status"></span><button class="btn" data-m="next">NEXT</button></div>
          <div data-m="grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,165px),1fr));gap:12px"></div>
        </section>
        <section data-m="viewer" hidden>
          <button class="btn" data-m="back">BACK TO MEDIA</button>
          <h3 data-m="title" style="overflow-wrap:anywhere"></h3>
          <div data-m="frame"></div><p class="muted small" data-m="details" style="overflow-wrap:anywhere"></p>
          <div class="form">
            <label>Catch<select data-m="fish"></select></label><label>Trip<select data-m="trips"></select></label>
            <label>Species<select data-m="species"></select></label>
          </div>
          <div class="toolbar"><button class="btn gold" data-m="save">SAVE LINKS</button>
            <button class="btn" data-m="clear">CLEAR LINKS</button></div>
          <p role="status" data-m="message"></p>
        </section>
      </div>`);
    session = s;
    s.host = document.getElementById('fish-media');
    for (const node of s.host.querySelectorAll('[data-m]')) s[node.dataset.m] = node;
    s.observer = new MutationObserver(checkSession);
    s.observer.observe(document.body, {childList:true,subtree:true});
    s.refresh.onclick = () => refresh(s);
    s.prev.disabled = s.next.disabled = true;
    s.upload.onclick = () => {
      if (!s.files.files.length) { s.status.textContent = 'Choose photos or videos first.'; return; }
      return refresh(s, [...s.files.files]);
    };
    s.search.oninput = s.kind.onchange = () => { if (active(s)) gallery(s); };
    s.prev.onclick = () => gallery(s, Math.max(0, s.start - 8));
    s.next.onclick = () => gallery(s, s.start + 8);
    s.back.onclick = () => gallery(s, s.start);
    return refresh(s);
  }
  // Portfolio uses the same guarded catalog and upload path as Media Library.
  function connect(host, status) {
    const s = {host, status, portfolio:true, uid:state.profile?.userId, scope:fishStorage.scope,
      client:window.supabaseClient, rows:[]};
    if (!account(s)) return null;
    return {
      active: () => active(s),
      close: () => { s.portfolio = false; },
      async list() {
        s.rows = (await catalog(s)).filter(row => image(row.mime_type));
        return s.rows;
      },
      async upload(files, added) {
        return upload(s, files.filter(file => image(file.type)), added);
      },
      async load(row) {
        guard(s);
        if (!s.rows.includes(row) || !owned(row, s.uid)) throw Error('Refresh your portfolio.');
        const file = await s.client.storage.from(bucket).download(row.path);
        guard(s);
        if (file.error || !file.data) throw Error('Could not load photo.');
        return file.data;
      }
    };
  }
  window.FishMedia = {open, connect};
})();
