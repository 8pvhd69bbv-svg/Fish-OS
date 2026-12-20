/* V1.0795 shared USGS station catalog and 30-day discharge charts. */
(function(){
'use strict';
const stations=[
{id:'14303600',name:'Nestucca — Beaver'},
{id:'14092500',name:'Deschutes — Madras'},
{id:'14301500',name:'Wilson — Tillamook'},
{id:'14103000',name:'Deschutes — Moody'},
{id:'14305500',name:'Siletz — Siletz'},
{id:'14137000',name:'Sandy — Marmot'},
{id:'14091500',name:'Metolius — Grandview'},
{id:'14301300',name:'Miami — Garibaldi (historical site)'},
{id:'kilchis',name:'Kilchis — no USGS discharge gauge'}
];
const defaults=['14303600','14092500','14301500'];
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const identity=()=>[state.profile?.userId||'',!!state.profile?.loggedIn,!!state.privateHydrated,fishStorage.scope||''].join('|');
// iOS: auth hydration flips privateHydrated/scope several times after first
// paint, often with no render() in between. Treating that as an account
// change wiped the gauge box / discarded in-flight USGS fetches, leaving
// panes stuck on "Loading USGS…" (or no box at all) until a manual nav.
// Account identity = who, not hydration progress: only a real user switch
// (or sign-out) rebuilds the box. Writes still guard on privateHydrated.
const accountKey=(id)=>{const p=String(id||'').split('|');return p[0]+'|'+p[1]};
const sameAccount=(a,b)=>accountKey(a)===accountKey(b);
const FETCH_TIMEOUT_MS=20000,FETCH_RETRIES=1;
const lastOf=a=>a&&a.length?a[a.length-1]:undefined; // Array.at needs Safari 15.4+
function downsample(series,max){max=max||400;if(series.length<=max)return series;const step=Math.ceil(series.length/max),out=[];for(let i=0;i<series.length;i+=step)out.push(series[i]);if(out[out.length-1]!==series[series.length-1])out.push(series[series.length-1]);return out}
function catalog(){const custom=DATA.field_settings?.flow_station_catalog;return [...new Map([...stations,...(Array.isArray(custom)?custom:[]).filter(x=>x&&/^\d{8,15}$/.test(x.id)&&typeof x.name==='string')].map(x=>[x.id,x])).values()]}
let searchSerial=0,searchController;
let serial=0;
function settings(){
 const idList=new Set(catalog().map(x=>x.id));
 const fs=DATA.field_settings||{};
 const current=fs.flow_stations;
 if(Array.isArray(current)&&current.length===3)return current.map((x,i)=>idList.has(String(x))?String(x):defaults[i]);
 try{const saved=JSON.parse(fishStorage.getItem('fishos_flow_stations'));if(Array.isArray(saved)&&saved.length===3)return saved.map((x,i)=>idList.has(String(x))?String(x):defaults[i]);}catch(e){}
 return defaults.slice();
}
function placeBox(main,box){
 // The design layer slots this box into a collapsed <details> ("Activity
 // and workspace tools") on re-render; the review layer pulls it back out
 // only when the Leaflet map exists. On iOS (map slow/absent) the gauges
 // stayed hidden inside the closed details. Always rescue it to a visible
 // spot: after the map card, else before Today, else end of main.
 const hidden=box.closest&&box.closest('details:not([open])');
 if(box.isConnected&&!hidden&&main.contains(box))return;
 const map=main.querySelector('#fishMap')?.closest('.ui68-map');
 const today=Array.from(main.querySelectorAll('.card')).find(x=>x.querySelector('h3')?.textContent?.trim()==='Today');
 if(map&&map!==box)map.after(box);else if(today&&today!==box)today.before(box);else main.appendChild(box);
}
let ensureTimers=[];
function scheduleEnsure(){
 // Post-render rescue: design/review layers move nodes after our hook
 // runs, and iOS PWA resume (pageshow) may restore a stale DOM. Re-check
 // shortly after mount; controls() is idempotent when already mounted.
 ensureTimers.forEach(clearTimeout);ensureTimers=[0,350,1500].map(ms=>setTimeout(()=>{
   if(state.page!=='home')return;
   const main=document.getElementById('main'),box=main?.querySelector('#fishos59flows');
   if(!box||!box.querySelector('#f59gaugegrid')||!box.querySelector('#f59gaugegrid').dataset.initialized||(box.closest&&box.closest('details:not([open])')))controls();
 },ms));
}
function controls(){
 if(state.page!=='home'){searchSerial++;searchController?.abort();return;}
 const main=document.getElementById('main');if(!main)return;
 let box=main.querySelector('#fishos59flows');
 if(box&&!sameAccount(box.flowOwner,identity())){searchSerial++;searchController?.abort();box.remove();box=null;}
 if(!box){box=document.createElement('section');box.className='card';box.id='fishos59flows';box.style.marginTop='14px';}
 box.flowOwner=identity();
 if(!box.querySelector('#f59gaugegrid'))box.innerHTML='<h3>LOCAL RIVER FLOWS / USGS</h3><p class="muted">Measured discharge (cfs), last 30 days. Provisional observations; some stations may report late or have no data. Choose a different river in each panel.</p><div class="grid g3" id="f59gaugegrid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:12px"></div>';
 placeBox(main,box);
 scheduleEnsure();
 mountSearch(box);
 const cfg=settings(),grid=box.querySelector('#f59gaugegrid');if(!grid||grid.dataset.initialized==='1')return;grid.dataset.initialized='1';grid.innerHTML='';
 cfg.forEach((id,i)=>{const pane=document.createElement('div');pane.className='card';pane.style.margin='0';
 pane.innerHTML='<label class="small">STATION <select aria-label="USGS river station" id="f59-select-'+i+'" style="width:100%;max-width:100%;min-height:44px">'+catalog().map(x=>'<option value="'+E(x.id)+'" '+(id===x.id?'selected':'')+'>'+E(x.name)+'</option>').join('')+'</select></label><div class="small" id="f59-value-'+i+'" role="status" aria-live="polite">Loading USGS…</div><canvas id="f59-graph-'+i+'" width="340" height="122" style="display:block;width:100%;height:122px;min-height:122px" role="img" aria-label="30-day USGS discharge graph"></canvas><p class="small muted" id="f59-msg-'+i+'"></p><button type="button" class="btn" id="f59-retry-'+i+'" style="display:none;min-height:44px">RETRY USGS</button><a class="btn" id="f59-link-'+i+'" target="_blank" rel="noopener">OPEN USGS STATION</a>';
 grid.appendChild(pane);const owner=identity();pane.querySelector('#f59-retry-'+i).onclick=()=>{if(pane.isConnected)load(i,document.getElementById('f59-select-'+i)?.value||id,serial)};pane.querySelector('select').onchange=e=>{if(!sameAccount(owner,identity())||!pane.isConnected)return;const next=settings();next[i]=e.target.value;try{saveSelection(next);load(i,e.target.value,serial)}catch(error){pane.querySelector('.small[id]').textContent=error.message}}});
 const token=++serial;
 cfg.forEach((id,i)=>load(i,id,token));
}
function plot(canvas,series){
 series=downsample(series||[]);
 const ctx=canvas.getContext('2d');if(!ctx)return;
 // Size to the laid-out box (fallback 340 when hidden/zero-width on iOS)
 // and scale for retina so the line is not a faint 1px smear.
 const cssW=Math.max(260,Math.round(canvas.clientWidth||340)),cssH=122,dpr=Math.min(2,window.devicePixelRatio||1);
 canvas.style.display='block';canvas.style.width='100%';canvas.style.height=cssH+'px';canvas.style.minHeight=cssH+'px';
 if(canvas.width!==Math.round(cssW*dpr)||canvas.height!==Math.round(cssH*dpr)){canvas.width=Math.round(cssW*dpr);canvas.height=Math.round(cssH*dpr)}
 ctx.setTransform(dpr,0,0,dpr,0,0);
 const w=cssW,h=cssH;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#e7efe9';ctx.fillRect(0,0,w,h);
 if(series.length<2){ctx.fillStyle='#586b65';ctx.font='12px sans-serif';ctx.fillText('Not enough observations to graph',12,62);return}
 let lo=Math.min(...series.map(x=>x.v)),hi=Math.max(...series.map(x=>x.v));if(hi===lo)hi=lo+1;
 const t0=series[0].time,t1=lastOf(series).time;
 ctx.strokeStyle='#b5c5be';ctx.lineWidth=1;for(let j=1;j<=3;j++){ctx.beginPath();ctx.moveTo(34,7+(h-26)*j/4);ctx.lineTo(w-7,7+(h-26)*j/4);ctx.stroke()}
 ctx.fillStyle='#506e63';ctx.font='11px sans-serif';ctx.fillText(Math.round(hi).toLocaleString(),2,15);ctx.fillText(Math.round(lo).toLocaleString(),2,h-8);
 ctx.beginPath();series.forEach((x,j)=>{const px=35+(w-44)*(x.time-t0)/(t1-t0||1),py=8+(h-29)*(1-(x.v-lo)/(hi-lo));if(!j)ctx.moveTo(px,py);else ctx.lineTo(px,py)});ctx.lineWidth=2;ctx.strokeStyle='#477f9c';ctx.stroke();
}
// Share in-flight public readings. Each subscriber checks its own account and DOM.
const pendingReadings=new Map();
function readings(id,url){
 const key=id+'|'+url.split('?')[0];
 if(pendingReadings.has(key))return pendingReadings.get(key);
 const ctl=new AbortController(),timeout=setTimeout(()=>ctl.abort(),FETCH_TIMEOUT_MS);
 const work=fetch(url,{signal:ctl.signal,mode:'cors',cache:'no-store'}).then(res=>{
   if(!res.ok)throw Error('USGS HTTP '+res.status);
   return res.json();
 }).finally(()=>{clearTimeout(timeout);pendingReadings.delete(key)});
 pendingReadings.set(key,work);
 return work;
}
async function load(i,id,token){
 const value=document.getElementById('f59-value-'+i),note=document.getElementById('f59-msg-'+i),canvas=document.getElementById('f59-graph-'+i),link=document.getElementById('f59-link-'+i);
 if(!value||!canvas)return;const owner=identity();const current=()=>sameAccount(owner,identity())&&token===serial&&canvas.isConnected&&document.getElementById('f59-select-'+i)?.value===id;link.href='https://waterdata.usgs.gov/monitoring-location/USGS-'+id+'/';value.textContent='Loading USGS…';note.textContent='';
 if(id==='kilchis'){value.textContent='No USGS discharge station found';note.textContent='Kilchis is not measured by the Wilson gauge. Check the Oregon fishing report; select Wilson separately for nearby measured conditions.';link.href='https://myodfw.com/recreation-report/fishing-report/northwest-zone';link.textContent='OPEN OREGON FISHING REPORT';plot(canvas,[]);return}
 link.textContent='OPEN USGS STATION';
 /* USGS WaterServices degrading/decommissioned Feb 2027 (intentional
    delays from Nov 2026) — primary is the modern Water Data API,
    legacy kept only as fallback. */
 const start=new Date(Date.now()-30*864e5).toISOString();
 const url='https://api.waterdata.usgs.gov/ogcapi/v1/collections/continuous/items?f=json&monitoring_location_id=USGS-'+id+'&parameter_code=00060&datetime='+encodeURIComponent(start+'/..')+'&limit=10000';
 const legacyUrl='https://waterservices.usgs.gov/nwis/iv/?format=json&sites='+id+'&parameterCd=00060&period=P30D';
 const retry=document.getElementById('f59-retry-'+i);if(retry)retry.style.display='none';
 try{
 let json,lastError;
 for(let attempt=0;attempt<=FETCH_RETRIES;attempt++){
   try{
     if(!current())return;
     json=await readings(id,attempt?legacyUrl:url);lastError=null;break;
   }catch(e){lastError=e;if(attempt<FETCH_RETRIES&&current()){value.textContent='Retrying USGS…';await new Promise(r=>setTimeout(r,900))}}
 }
 if(lastError)throw lastError;
 let series;
 if(Array.isArray(json.features)){ /* modern GeoJSON */
   series=json.features.map(f=>({time:Date.parse(f.properties?.time),v:Number(f.properties?.value)}));
 }else{ /* legacy NWIS */
   const raw=[];(json.value?.timeSeries||[]).filter(x=>x.variable?.variableCode?.some(y=>y.value==='00060')).forEach(x=>(x.values||[]).forEach(o=>(o.value||[]).forEach(v=>raw.push(v))));
   series=raw.map(x=>({time:Date.parse(x.dateTime),v:Number(x.value)}));
 }
 series=series.filter(x=>Number.isFinite(x.time)&&Number.isFinite(x.v)&&x.v>=0).sort((a,b)=>a.time-b.time);
 if(!current())return;
 if(!series.length){value.textContent='No recent discharge readings';note.textContent='USGS returned no usable cfs observations for this station in the last 30 days.';plot(canvas,[]);return}
 const latest=lastOf(series),age=(Date.now()-latest.time)/3600000,stale=age>48;
 value.textContent=latest.v.toLocaleString()+' cfs '+(stale?'— STALE':'— latest observation');
 note.textContent=new Date(latest.time).toLocaleString()+' · '+(stale?'Reading is more than 48 hours old; not current.':'USGS provisional data.');
 plot(canvas,series);
 }catch(e){if(!current())return;value.textContent='USGS data temporarily unavailable';note.textContent='Tap RETRY USGS, or open the station for current measurements. '+(e?.name==='AbortError'?'Request timed out.':'Live chart could not load.');const r=document.getElementById('f59-retry-'+i);if(r)r.style.display='';plot(canvas,[])}
}
function saveSelection(next){
 if(state.profile?.loggedIn&&!state.privateHydrated)throw Error('Wait for your account to finish loading.');
 DATA.field_settings=DATA.field_settings||{};DATA.field_settings.flow_stations=next;
 fishStorage.setItem('fishos_flow_stations',JSON.stringify(next));persistData();
}
function searchURL(query){
 const q=String(query||'').trim().replace(/^USGS-/i,'');
 if(q.length<2)throw Error('Enter at least two letters or a station number.');
 const url=new URL('https://api.waterdata.usgs.gov/ogcapi/v1/collections/monitoring-locations/items');
 url.search=new URLSearchParams({f:'json',agency_code:'USGS',limit:'30',...(/^\d{8,15}$/.test(q)?{monitoring_location_number:q}:{q})});return url.href;
}
function parseStations(json){
 const found=new Map();for(const f of Array.isArray(json?.features)?json.features:[]){const p=f?.properties||{},id=String(p.monitoring_location_number||String(f?.id||p.id||'').replace(/^USGS-/,''));
 if((p.agency_code&&p.agency_code!=='USGS')||!/^\d{8,15}$/.test(id)||typeof p.monitoring_location_name!=='string')continue;
 found.set(id,{id,name:p.monitoring_location_name,state:p.state_name||'',type:p.site_type||''});}return [...found.values()];
}
function addStation(station,owner){
 if(owner!==identity())throw Error('Account changed. Search again.');
 if(state.profile?.loggedIn&&!state.privateHydrated)throw Error('Wait for your account to finish loading.');
 if(!station||!/^\d{8,15}$/.test(station.id)||typeof station.name!=='string')throw Error('Choose a valid station.');
 DATA.field_settings=DATA.field_settings||{};
 const existing=Array.isArray(DATA.field_settings.flow_station_catalog)?DATA.field_settings.flow_station_catalog:[];
 DATA.field_settings.flow_station_catalog=[...new Map([...existing.filter(x=>x&&/^\d{8,15}$/.test(x.id)),{id:station.id,name:station.name}].map(x=>[x.id,x])).values()];
 // Include scoped legacy selections in the same account snapshot.
 DATA.field_settings.flow_stations=settings();
 persistData();
}
function requestCurrent(token,owner,box){return token===searchSerial&&owner===identity()&&state.page==='home'&&box.isConnected}
function mountSearch(box){
 if(box.querySelector('#f77-station-search'))return;
 const section=document.createElement('section');section.id='f77-station-search';section.style.marginTop='14px';
 section.innerHTML='<h3>ADD A RIVER / USGS STATION</h3><form id="f77-search-form" class="toolbar"><label>River, place or station number <input id="f77-search-query" maxlength="120" placeholder="Nestucca or 14303600" required></label><button class="btn" type="submit">SEARCH USGS</button></form><p class="small muted">Search USGS by name or number, then add a station to every panel’s dropdown. Some stations have no recent discharge data. Signed-out selections are temporary.</p><p id="f77-search-status" role="status" aria-live="polite"></p><div id="f77-search-results" class="list"></div>';
 box.append(section);section.querySelector('form').onsubmit=async event=>{
 event.preventDefault();searchController?.abort();const token=++searchSerial,owner=identity(),status=section.querySelector('#f77-search-status'),results=section.querySelector('#f77-search-results'),button=section.querySelector('button[type="submit"]');
 results.innerHTML='';let timeout;const current=()=>requestCurrent(token,owner,section);
 try{
 const url=searchURL(section.querySelector('#f77-search-query').value);button.disabled=true;status.textContent='Searching USGS…';
 const controller=new AbortController();searchController=controller;timeout=setTimeout(()=>controller.abort(),15000);
 const response=await fetch(url,{signal:controller.signal});if(!current())return;if(!response.ok)throw Error('USGS returned HTTP '+response.status+'. Please retry.');
 const json=await response.json();if(!current())return;const rows=parseStations(json);
 status.textContent=rows.length?'Found '+rows.length+' stations'+(rows.length>=30?' (first 30; refine your search)':'')+'. Choose ADD TO ALL STATION LISTS.':'No matching USGS stations. Try a river name, nearby town or full station number.';
 rows.forEach(station=>{const row=document.createElement('div');row.className='card';row.innerHTML='<b>'+E(station.name)+'</b><p class="small">USGS '+E(station.id)+' · '+E([station.state,station.type].filter(Boolean).join(' · '))+'</p><button type="button" class="btn">ADD TO ALL STATION LISTS</button>';row.querySelector('button').onclick=()=>{
 if(!current())return;try{addStation(station,owner);const grid=box.querySelector('#f59gaugegrid');delete grid.dataset.initialized;controls();status.textContent='Added '+station.name+' to every panel’s station list.';}catch(error){status.textContent=error.message;}};results.append(row);});
 }catch(error){if(current())status.textContent=error.name==='AbortError'?'USGS search timed out. Please retry.':error.message||'USGS search unavailable. Please retry.';}
 finally{clearTimeout(timeout);if(current())button.disabled=false;}
 };
}
window.fishosFlows77={controls,settings,catalog,searchURL,parseStations,addStation,requestCurrent,iosFix:{readings,sameAccount,accountKey,downsample,lastOf,placeBox,FETCH_TIMEOUT_MS,FETCH_RETRIES}};
window.fishosRender725.register({after:controls});
document.addEventListener('DOMContentLoaded',controls,{once:true});
window.addEventListener?.('pageshow',()=>{if(state.page==='home')controls()});
document.addEventListener?.('visibilitychange',()=>{if(!document.hidden&&state.page==='home')scheduleEnsure()});
if(document.readyState!=='loading')controls();
})();
