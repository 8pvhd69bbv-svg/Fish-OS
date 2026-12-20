/* FISH-011. A read-only projection. Checklist state, original text, edits and
   confirmed FishLinks associations remain owned by their existing editors. */
(function (app) {
  'use strict';
  const rows = x => Array.isArray(x) ? x : [];
  const objects = x => rows(x).filter(r => r && typeof r === 'object' && !Array.isArray(r));
  const key = s => String(s ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
  const id = x => String(x ?? '').trim();
  const words = ['zero','one','two','three','four','five','six','seven','eight','nine','ten'];
  const positive = n => /^\d+(?:\.\d+)?$/.test(String(n).trim()) && Number(n)>0 && Number.isFinite(Number(n)) ? Number(n) : null;
  const quantity = n => positive(n) && Number.isSafeInteger(Number(n)) ? Number(n) : null;
  const nameOf = r => r.species || r.name || r.fish_species || r.common_name || '';
  function inches(r) {
    const value = r.length_inches ?? r.length_in ?? r.size_inches ?? r.inches ?? r.length ?? r.size;
    return positive(String(value).trim().replace(/\s*(?:inches|inch|in\.?|["″”])$/i,''));
  }
  function dictionary(names, canonical) {
    const aliases = new Map();
    const normalize = s => {
      const text = String(s ?? '').trim(), resolved = canonical(text);
      return typeof resolved === 'string' ? resolved.trim() : text;
    };
    function add(s) { if (key(s)) aliases.set(key(s), normalize(s)); }
    names.forEach(add);
    for (const alias of ['king','king salmon','chinook','coho','silver salmon','chum','sockeye','pink salmon','red salmon','dog salmon']) add(alias);
    for (const [short, full] of [['brown','Brown Trout'],['rainbow','Rainbow Trout'],['brookie','Brook Trout'],['coastal cutthroat','Coastal Cutthroat Trout']]) aliases.set(short, normalize(full));
    const byLength = [...aliases.keys()].sort((a,b) => b.length-a.length);
    const resolve = s => aliases.get(key(s)) || normalize(s);
    function prefix(text) {
      const s = key(text);
      const match = byLength.find(n => s === n || s.startsWith(n+' ') || s === n+'s' || s.startsWith(n+'s '));
      return match && aliases.get(match);
    }
    return { resolve, prefix };
  }

  // Require a landing verb followed immediately by a count, measurement or
  // recognized species. Do not infer catches from the Species field alone.
  function reports(j, dict) {
    const fields = [j.result,j.observed,j.notes].filter(x => typeof x === 'string');
    const species = Array.isArray(j.species) ? j.species : String(j.species || '').split(/[,;/]/);
    const sole = species.length === 1 ? dict.resolve(species[0]) : '';
    const found = new Map();
    for (const field of fields) {
      for (const sentence of field.split(/[;\n!?]|[.](?!\d)/)) {
        if (/\b(?:never|not|no|didn.t|hadn.t|could|would|might|if|hope|target|saw|lost|missed|sighting|research|reported by|someone|depth|leader|tippet|girth|almost|nearly|other anglers?|friend|guide|they)\b/i.test(sentence)) continue;
        const parts = sentence.split(/\b(?:caught|landed)\b/i);
        if (parts.length < 2) continue;
        for (const phrase of parts.slice(1)) {
          for (let clause of phrase.split(/,|\band\b/i)) {
            clause = key(clause).replace(/^[:\s]*(?:(?:a|an|the)\s+)?/, '');
            const measure = clause.match(/^(?:(about|around|roughly|approximately|~|over)\s*)?(\d{1,3}(?:\.\d+)?)\s*(\+)?[-\s]*(?:inches\b|inch\b|in\b|["″”])[-\s]*/);
            const count = !measure && clause.match(/^(\d{1,4}|one|two|three|four|five|six|seven|eight|nine|ten)\b\s*/);
            const amount = count ? quantity(count[1]) || words.indexOf(count[1]) : 1;
            if (amount < 1 || (measure && !positive(measure[2]))) continue;
            const tail = clause.slice((measure || count || [''])[0].length).replace(/[:)]$/, '');
            const species = dict.prefix(tail) || (sole && (measure || count) && /^(?:fish\b|on\b|$)/.test(tail) ? sole : '');
            if (!species) continue;
            const length = measure ? Number(measure[2]) : null;
            const token = JSON.stringify([key(species),length]);
            const prior = found.get(token);
            if (!prior || prior.count < amount) found.set(token,{ species,count:amount,length,
              estimate:!!(measure && (measure[1] || measure[3])), journal:j, context:sentence.trim() });
          }
        }
      }
    }
    return [...found.values()];
  }

  function summarize(data, names = [], canonical = s => s) {
    const fish = objects(data.fish), journals = objects(data.journal);
    const dict = dictionary([...names,...fish.map(nameOf),...journals.flatMap(j => Array.isArray(j.species) ? j.species : String(j.species || '').split(/[,;/]/))],canonical);
    const byId = new Map(journals.filter(j => id(j.id)).map(j => [id(j.id),j]));
    const seen = new Set(), groups = new Map(), entries = [], byJournal = new Map();
    function add(e) {
      if (!e.count) return;
      entries.push(e);
      if (e.journal) {
        if (!byJournal.has(e.journal)) byJournal.set(e.journal,[]);
        byJournal.get(e.journal).push(e);
      }
      const k = key(e.species);
      if (!groups.has(k)) groups.set(k,{ species:e.species || 'Unspecified', count:0, entries:[], largest:null, estimated:null });
      const group = groups.get(k);
      group.count += e.count;
      group.entries.push(e);
      const field = e.estimate ? 'estimated' : 'largest';
      if (e.length) group[field] = Math.max(group[field] || 0,e.length);
    }
    for (const r of fish) {
      if (r.confirmed_landed === false || String(r.count ?? r.quantity).trim() === '0' || !nameOf(r) && !inches(r)) continue;
      const tokens = ['id','source_event_key','source_key'].filter(k => id(r[k])).map(k => k+':'+r[k]);
      if (tokens.some(t => seen.has(t))) continue;
      tokens.forEach(t => seen.add(t));
      const source = id(r.source_journal_id || r.journal_id || String(r.source_key || '').split('|')[0]);
      add({ fish:r, journal:byId.get(source), species:dict.resolve(nameOf(r)), length:inches(r),
        count:quantity(r.count ?? r.quantity) || 1, estimate:/estimat|approx/i.test(r.measurement_accuracy || '') });
    }
    const processed = new Set();
    for (const j of journals) {
      if (processed.has(id(j.id) || j) || j.confirmed_landed === false || String(j.catch_count ?? j.fish_count ?? j.landed_count).trim() === '0') continue;
      processed.add(id(j.id) || j);
      const linked = (byJournal.get(j) || []).slice();
      const parsed = reports(j,dict);
      const single = Array.isArray(j.species) ? j.species : String(j.species || '').split(/[,;/]/);
      const count = quantity(j.catch_count ?? j.fish_count ?? j.landed_count);
      if (single.length === 1 && key(single[0]) && (count || j.confirmed_landed === true)) {
        parsed.push({journal:j,species:dict.resolve(single[0]),count:count || 1,length:inches(j),
          estimate:/estimat|approx/i.test(j.measurement_accuracy || '')});
      }
      // A source key retains the original measurement even after an edit.
      // A species-only FishLinks link is contextual, never proof of identity.
      const totals = new Map(), measured = new Set();
      for (const e of parsed) {
        const k = key(e.species);
        const matches = linked.filter(x => x.fish && key(x.species)===k);
        if (!e.length) {
          if ((totals.get(k)?.count || 0)<e.count) totals.set(k,e);
          continue;
        }
        const token = JSON.stringify([k,e.length]);
        if (measured.has(token) || data.field_settings?.journal_review?.[j.id+'|'+e.length]==='dismissed') continue;
        measured.add(token);
        const represented = linked.some(x => x.fish && (
          (key(x.species)===k && x.length===e.length) ||
          x.fish.source_key===j.id+'|'+e.length ||
          (x.fish.source_event_key && Number(String(x.fish.source_event_key).split('|').pop())===e.length &&
            (key(x.species)===k || key(x.fish.source_context)===key(e.context)))));
        // Older imports may have only a journal ID, with no original event
        // key. A single edited row supersedes a single size in that entry.
        const singleEdit = matches.length===1 && !matches[0].fish.source_key && !matches[0].fish.source_event_key &&
          parsed.filter(p=>p.length && key(p.species)===k).length===1;
        if (!represented && !singleEdit && !matches.some(x => !x.length)) add(e);
      }
      for (const [k,e] of totals) {
        const already = (byJournal.get(j) || []).filter(x => key(x.species)===k).reduce((n,x)=>n+x.count,0);
        add({...e,count:Math.max(0,e.count-already)});
      }
    }
    return { groups:[...groups.values()].sort((a,b)=>b.count-a.count || a.species.localeCompare(b.species)),
      entries, byJournal, total:entries.reduce((sum,e)=>sum+e.count,0), speciesCount:groups.size-Number(groups.has('')) };
  }

  function connections(data, coll, row, engine = app.FishLinks) {
    if (!id(row?.id) || !engine || !rows(row.links).length) return [];
    return engine.linkedFor(data,coll,row.id).flatMap(link => {
      if (!Object.hasOwn(engine.COLLECTIONS,link.coll)) return [];
      const target = rows(data[link.coll]).find(x => x && id(x.id)===link.id);
      return target ? [{...link,target}] : [];
    });
  }
  const api = {summarize,connections};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;
  (app.FishOS ||= {}).evidence = api;
  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function button(text,action) {
    const b = el('button',text,'btn');
    b.type = 'button';
    const owner = state.profile?.userId;
    b.onclick = () => {
      if (owner!==state.profile?.userId || !b.isConnected || (state.profile?.loggedIn && !state.privateHydrated)) return;
      action();
    };
    return b;
  }
  function modal(title) {
    openModal(title,'<div id="catch-evidence" class="list"></div>');
    return document.getElementById('catch-evidence');
  }
  const tripRoute = x => 'trip-'+slug(x.id || x.name || x.title || '');
  function open(coll,row) {
    const index = rows(DATA[coll]).indexOf(row);
    if (index<0) return;
    closeModal();
    if (coll==='journal') return app.fishosEditors68.editJournal(index);
    if (coll==='fish') return app.fishos41FishEdit(objects(DATA.fish).indexOf(row));
    if (coll==='trips') return go(tripRoute(row));
    const prefixes = {locations:'location-detail-',flies:'fly-pattern-',rods:'rod-'};
    if (prefixes[coll]) return go(prefixes[coll]+index);
    const box = modal(app.FishLinks.COLLECTIONS[coll]);
    box.append(el('h3',app.FishLinks.labelOf(coll,row)));
    for (const k of ['location','notes','description','lat','lon','lng','materials','instructions']) {
      if (row[k]!=null && typeof row[k]!=='object') box.append(el('p',k+' · '+row[k]));
    }
    appendLinks(box,coll,row);
    box.append(button(coll==='map_pins'?'Open Maps':'Open recipes',()=>{
      closeModal();go(coll==='map_pins'?'maps':'fly-recipes');
    }));
  }
  function appendLinks(box,coll,row) {
    const links = connections(DATA,coll,row);
    if (!links.length) return;
    const area = el('div',null,'toolbar');
    for (const l of links) area.append(button(l.collectionLabel+' · '+l.label,()=>open(l.coll,l.target)));
    box.append(el('h4','Connected records'),area);
  }
  const stats = g => [g.count+' caught',g.largest && g.largest+' in longest',g.estimated && g.estimated+' in estimated'].filter(Boolean).join(' · ');
  function show(group) {
    const box = modal(group.species+' · '+stats(group));
    for (const e of group.entries) {
      const item = el('section',null,'card'), r = e.fish || e.journal;
      item.append(el('b',[e.count+' caught',e.length ? e.length+' in'+(e.estimate?' (estimate)':'') : 'Length unrecorded',
        r.date,r.location || r.place].filter(Boolean).join(' · ')));
      if (e.context || r.source_context) item.append(el('p',e.context || r.source_context));
      const actions = el('div',null,'toolbar');
      if (e.fish) actions.append(button('Edit catch',()=>open('fish',e.fish)));
      if (e.journal) actions.append(button('Journal · '+(e.journal.title || e.journal.date || 'Open source'),()=>open('journal',e.journal)));
      item.append(actions);
      if (e.fish) appendLinks(item,'fish',e.fish);
      if (e.journal) appendLinks(item,'journal',e.journal);
      box.append(item);
    }
  }
  function breakdown(box,report) {
    box.append(el('p','Saved catches and explicit journal reports. Linked catches count once. Checklist marks and species mentions stay separate.','muted small'));
    for (const group of report.groups) {
      const line = el('div',null,'ui68-progress');
      line.append(button(group.species,()=>show(group)),el('span',stats(group)));
      const track = el('div',null,'ui68-track'), fill = el('i');
      fill.style.width = (100*group.count/report.groups[0].count)+'%';
      track.append(fill);line.append(track);box.append(line);
    }
    if (!report.total) box.append(el('p','No catch evidence yet.'));
    box.append(button('Review journal measurements',()=>app.fishos42JournalReview()),button('Link Review',()=>{closeModal();go('link-review')}));
  }
  function tracking(main,report) {
    const card = title => [...main.querySelectorAll('.ui68-card > h2')].find(h=>key(h.textContent)===title)?.parentElement;
    const species = card('fish by species');
    if (!species) return;
    for (const stat of main.querySelectorAll('.ui68-stats .stat')) {
      const label = stat.querySelector('span'), value = stat.querySelector('b');
      if (!value) continue;
      if (key(label?.textContent)==='fish logged') { label.textContent='Fish recorded'; value.textContent=report.total; }
      if (key(label?.textContent)==='species in fish log') { label.textContent='Species recorded'; value.textContent=report.speciesCount; }
    }
    species.replaceChildren(species.querySelector('h2'));
    breakdown(species,report);
    const sizes = card('biggest fish / records');
    if (sizes) {
      sizes.replaceChildren(sizes.querySelector('h2'));
      const sorted = report.entries.slice().sort((a,b)=>(b.length || 0)-(a.length || 0));
      for (const [i,e] of sorted.entries()) {
        const line = el('div',null,'ui68-item'), desc = el('div'), r = e.fish || e.journal;
        desc.append(el('strong',e.species || 'Unspecified'),el('small',[r.date,r.location || r.place].filter(Boolean).join(' · ')));
        line.append(el('span',e.length ? i+1 : '–','ui68-rank'),desc,
          el('span',e.length ? e.length+' in'+(e.estimate?' (est.)':'') : 'No size','ui68-length'),
          button(e.fish?'Edit':'Journal',()=>open(e.fish?'fish':'journal',r)));
        sizes.append(line);
      }
      if (!sorted.length) sizes.append(el('p','No measured fish records yet.'));
    }
  }
  function after() {
    const main = document.getElementById('main'), page = state.page;
    if (!main || (state.profile?.loggedIn && !state.privateHydrated)) return;
    if (['tracking','fish-tracker','fish-list','journal'].includes(page)) {
      const names = typeof FISH_CATALOG==='undefined' ? [] : Object.values(FISH_CATALOG).flat();
      const report = summarize(DATA,names,app.fishosSpecies79?.canonical);
      if (page==='tracking') return tracking(main,report);
      const tools = main.querySelector('#species79-toolbar') || main.querySelector('.hero .ui68-actions');
      if (!tools || tools.querySelector('[data-evidence]')) return;
      const b = button(report.total+' fish · '+report.speciesCount+' species · View catches',()=>breakdown(modal('Fish by species'),report));
      b.dataset.evidence='';tools.append(b);
      if (page==='journal') {
        const linked = objects(DATA.journal).filter(j=>rows(j.links).length || report.byJournal.has(j));
        if (linked.length) tools.append(button('Connected entries',()=>{
          const box = modal('Journal · Connected entries');
          for (const j of linked) {
            const item = el('section',null,'card');
            item.append(button([j.title || 'Journal entry',j.date].filter(Boolean).join(' · '),()=>open('journal',j)));
            for (const e of report.byJournal.get(j) || []) {
              const text = [e.count+' × '+e.species,e.length && e.length+' in'+(e.estimate?' (est.)':'')].filter(Boolean).join(' · ');
              item.append(e.fish ? button(text,()=>open('fish',e.fish)) : el('p',text));
            }
            appendLinks(item,'journal',j);box.append(item);
          }
        }));
      }
      return;
    }
    if (typeof page!=='string') return;
    const route = page.match(/^(location-detail-|fly-pattern-|rod-)(\d+)$/);
    const coll = route ? {'location-detail-':'locations','fly-pattern-':'flies','rod-':'rods'}[route[1]] : page.startsWith('trip-') ? 'trips' : '';
    if (!coll || main.querySelector('#evidence-links')) return;
    const row = route ? rows(DATA[coll])[+route[2]] : objects(DATA.trips).find(t=>tripRoute(t)===page);
    if (!row?.links?.length) return;
    const box = el('section',null,'card');box.id='evidence-links';
    appendLinks(box,coll,row);
    if (box.children.length) main.append(box);
  }
  app.fishosRender725.register({after});
})(typeof window==='undefined' ? globalThis : window);
