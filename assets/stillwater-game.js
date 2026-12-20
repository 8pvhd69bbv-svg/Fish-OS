'use strict';
/* Stillwater — Fish-OS Arcade mega build.
   Empty procedural scenes (no fish until you hook one), fly-driven techniques,
   tank room, shop, locations, quests, weather/time, gear brands, money/XP,
   synth sound, local save, pins-as-spots, Xbox controller support.
   Pure logic is exported for node tests; DOM code only runs in a browser. */

/* ---------------- data ---------------- */
/* technique: how the fly is fished — the fly dictates the input rhythm.
   streamer: hold to strip, release to pause; grab comes on the strip.
   indicator: dead-drift under a bobber; tap to set when it dips.
   dry: dead-drift on top; tap to set when the fish sips it.
   swing: tight-line swing; tap to set when the rod tip ticks.
   popper: tap to pop, pause; tap to set on the blowup. */
const FLIES=[
 {id:'tui', name:'Tui Chub', sub:'streamer · strip it', tech:'streamer', bite:1.0, price:0, best:'dawn/dusk, wind chop'},
 {id:'midge', name:'Balanced Midge', sub:'under indicator', tech:'indicator', bite:.92, price:0, best:'calm, bright midday'},
 {id:'beetle', name:'Foam Beetle', sub:'dry · dead drift', tech:'dry', bite:.85, price:0, best:'calm, overcast'},
 {id:'leech', name:'Marabou Leech', sub:'streamer · slow strip', tech:'streamer', bite:1.12, price:120, best:'overcast, low light'},
 {id:'pheasant', name:'Pheasant Tail', sub:'nymph · tight-line swing', tech:'swing', bite:1.05, price:150, best:'rivers, any light'},
 {id:'popper', name:'Bass Popper', sub:'topwater · pop + pause', tech:'popper', bite:1.0, price:180, best:'warm, calm evenings'},
 {id:'crab', name:'Permit Crab', sub:'flats · slow crawl', tech:'indicator', bite:1.15, price:320, best:'flats, sun high'},
 {id:'intruder', name:'Intruder', sub:'steelhead swing', tech:'swing', bite:1.18, price:380, best:'coast, rain'}];
const SP=(name,w,min,max,body,belly,mark,xp,coins)=>({name,w,min,max,body,belly,mark,xp,coins});
const LOCATIONS=[
 {id:'pyramid',name:'PYRAMID LAKE',sub:'Ladders at dawn · Lahontan cutthroat',travel:0,level:1,scene:'pyramid',
  species:[SP('Lahontan Cutthroat',.74,2,15,'#c98a4b','#f2ddba','spots',30,24),
           SP('Rainbow Trout',.14,1,5,'#7fae6d','#f4e8d8','stripe',18,14),
           SP('Smallmouth Bass',.07,.8,4.5,'#6d8a4f','#e6e2c8','bars',16,12),
           SP('Tui Chub',.05,.2,1.2,'#9db3a8','#eef2e4','none',8,6)]},
 {id:'cascade',name:'CASCADE LAKE',sub:'Alpine stillwater · rainbows + kokanee',travel:60,level:2,scene:'lake',
  species:[SP('Rainbow Trout',.5,.8,6,'#7fae6d','#f4e8d8','stripe',20,16),
           SP('Kokanee',.28,.6,3,'#b8c4c9','#f2f4f4','none',16,18),
           SP('Brown Trout',.16,1,8,'#a67c3f','#f0dcae','spots',28,24),
           SP('Largemouth Bass',.06,1,7,'#5f7d45','#eef0d8','stripe',22,20)]},
 {id:'truckee',name:'TRUCKEE RIVER',sub:'Pocket water · browns in the seams',travel:90,level:3,scene:'river',
  species:[SP('Brown Trout',.45,.6,7,'#a67c3f','#f0dcae','spots',28,24),
           SP('Rainbow Trout',.35,.5,4,'#7fae6d','#f4e8d8','stripe',20,16),
           SP('Mountain Whitefish',.2,.5,3,'#b9c2b4','#f4f6ee','none',12,10)]},
 {id:'coast',name:'COASTAL RIVER',sub:'Winter steelhead water',travel:220,level:5,scene:'coast',
  species:[SP('Steelhead',.55,4,18,'#8fa8b5','#f2f4f6','stripe',60,55),
           SP('Coastal Cutthroat',.3,.8,4,'#b58a55','#f2ddba','spots',26,22),
           SP('Chinook Salmon',.15,8,32,'#7d8f7a','#eef0e2','spots',90,85)]},
 {id:'flats',name:'TROPICAL FLATS',sub:'White sand · bones, permit, tarpon',travel:600,level:7,scene:'flats',
  species:[SP('Bonefish',.62,2,9,'#c9d4d2','#f7faf8','none',55,60),
           SP('Permit',.23,6,28,'#aebfc4','#f4f7f7','none',110,130),
           SP('Tarpon',.15,20,90,'#93aeb8','#eef4f6','none',140,160)]}];
/* Generic table for pin spots (your imported pins become fishable spots). */
const PIN_SPECIES=[SP('Rainbow Trout',.4,.8,6,'#7fae6d','#f4e8d8','stripe',20,16),
 SP('Brown Trout',.3,.8,8,'#a67c3f','#f0dcae','spots',28,24),
 SP('Lahontan Cutthroat',.2,1.5,12,'#c98a4b','#f2ddba','spots',30,24),
 SP('Smallmouth Bass',.1,.8,5,'#6d8a4f','#e6e2c8','bars',16,12)];
const SHOP=[
 {id:'rod-echo',cat:'Rods',brand:'Echo',name:'Boost 9ft 6wt',price:220,stat:'cast',amt:12,desc:'+12 ft cast distance'},
 {id:'rod-sage',cat:'Rods',brand:'Sage',name:'R8 Core 9ft 7wt',price:750,stat:'cast',amt:26,desc:'+26 ft cast, tighter loops'},
 {id:'reel-lamson',cat:'Reels',brand:'Lamson',name:'Guru S',price:260,stat:'drag',amt:14,desc:'Smoother drag: wider tension sweet spot'},
 {id:'reel-hatch',cat:'Reels',brand:'Hatch',name:'Finatic 7+',price:640,stat:'drag',amt:26,desc:'Sealed drag: big-fish insurance'},
 {id:'line-sa',cat:'Lines',brand:'Scientific Anglers',name:'Amplitude Smooth',price:140,stat:'bite',amt:.12,desc:'Slicker line: +12% bite rate'},
 {id:'line-rio',cat:'Lines',brand:'RIO',name:'InTouch Gold',price:170,stat:'bite',amt:.18,desc:'+18% bite rate, better mends'},
 {id:'net-fishpond',cat:'Extras',brand:'Fishpond',name:'Nomad Net',price:190,stat:'land',amt:.25,desc:'Land fish 25% faster at the net'},
 {id:'tank-xl',cat:'Extras',brand:'Stillwater',name:'Tank Upgrade +4',price:300,stat:'tank',amt:4,desc:'Tank holds 4 more fish'},
 {id:'food-premium',cat:'Extras',brand:'Stillwater',name:'Premium Pellets',price:80,stat:'food',amt:2,desc:'Tank fish grow twice as fast'}];
const QUESTS=[
 {id:'first',name:'First Blood',desc:'Land your first fish',goal:1,metric:'caught',xp:40,coins:50},
 {id:'five',name:'Getting Warm',desc:'Land 5 fish',goal:5,metric:'caught',xp:80,coins:100},
 {id:'release3',name:'Catch & Release',desc:'Release 3 fish',goal:3,metric:'released',xp:70,coins:80},
 {id:'big8',name:'Ladder Legend',desc:'Land a fish 8 lb or better',goal:8,metric:'best',xp:150,coins:200},
 {id:'travel2',name:'Road Trip',desc:'Fish 2 different locations',goal:2,metric:'places',xp:100,coins:120},
 {id:'feed10',name:'Tank Keeper',desc:'Feed your tank 10 times',goal:10,metric:'feeds',xp:60,coins:70},
 {id:'rich',name:'Flush',desc:'Hold 1,000 coins at once',goal:1000,metric:'coins',xp:120,coins:150},
 {id:'twenty',name:'Stillwater Regular',desc:'Land 20 fish',goal:20,metric:'caught',xp:220,coins:300},
 {id:'breed',name:'New Generation',desc:'Breed a fry in your tank',goal:1,metric:'bred',xp:160,coins:180}];
const WEATHERS=['Calm','Wind','Overcast','Rain'];
const SAVE_KEY='stillwater-save-v2',OLD_KEY='stillwater-pyramid';

/* ---------------- pure logic ---------------- */
function pickSpecies(table,r=Math.random()){let a=0;for(const s of table){a+=s.w;if(r<a)return s}return table[table.length-1]}
function fishSize(s,r=Math.random()){const lb=+(s.min+Math.pow(r,1.7)*(s.max-s.min)).toFixed(1);
 const inch=Math.max(6,Math.round(9+Math.cbrt(lb)*6.4));return{lb,inch}}
function rewards(s,lb,kept){const m=1+lb/6;return{xp:Math.round(s.xp*m*(kept?.7:1)),coins:Math.round(s.coins*m*(kept?.5:1))}}
function tensionStep(t,reeling,run,dt,drag=0){t+=(reeling?34-drag*.4:-26)*dt+run*dt;return Math.max(0,Math.min(120,t))}
function levelFor(xp){return 1+Math.floor(Math.sqrt(xp/120))}
function xpForLevel(lv){return 120*(lv-1)*(lv-1)}
/* bite multiplier from time of day + weather + fly + gear */
function biteMultiplier(hour,weather,fly,lineBonus=0){
 let m=fly?fly.bite:1;
 if(hour>=5&&hour<9)m*=1.35;else if(hour>=17&&hour<20)m*=1.3;
 else if(hour>=11&&hour<15)m*=.72;else if(hour>=21||hour<4.5)m*=.55;
 m*={Calm:1,Wind:1.12,Overcast:1.22,Rain:1.05}[weather]??1;
 if(fly&&fly.tech==='dry'&&weather==='Wind')m*=.6;
 if(fly&&fly.tech==='dry'&&weather==='Overcast')m*=1.25;
 if(fly&&fly.tech==='streamer'&&weather==='Wind')m*=1.15;
 return m*(1+lineBonus)}
function defaultSave(){return{v:2,coins:40,xp:0,tank:[],tankCap:8,pb:0,caught:0,released:0,feeds:0,bred:0,
 places:['pyramid'],loc:'pyramid',fly:'tui',ownedFlies:['tui','midge','beetle'],gear:[],quests:{},
 sound:true,clockMin:372,weather:'Calm',seenIntro:false}}
function migrateSave(raw,oldRaw){
 let s=defaultSave();
 try{if(raw){const p=JSON.parse(raw);if(p&&p.v===2)s={...s,...p}}}catch(e){}
 if(!raw&&oldRaw){try{const o=JSON.parse(oldRaw);
   s.coins=o.coins||s.coins;s.xp=o.xp||0;s.pb=o.pb||0;
   s.tank=(o.tank||[]).map(f=>({name:f.name,lb:f.lb,inch:f.inch,fed:f.fed||0,grow:0}));
   s.caught=s.tank.length;}catch(e){}}
 return s}
/* Turn imported pin records into fishable spots. Accepts the shapes Fish-OS
   pins use ({name/title, lat/latitude, lng/lon/longitude}); junk is dropped,
   names are length-capped, coordinates are never required to fish a spot. */
function spotsFromPins(list){
 if(!Array.isArray(list))return[];
 const out=[],seen=new Set();
 for(const p of list){if(!p||typeof p!=='object')continue;
  const name=String(p.name||p.title||'').trim().slice(0,48);if(!name||seen.has(name))continue;
  seen.add(name);out.push({id:'pin:'+name,name,sub:'Your pin · fish it like you marked it',pin:true,scene:'pyramid',species:PIN_SPECIES})}
 return out.slice(0,60)}
function questProgress(q,save){const v={caught:save.caught,released:save.released,best:save.pb,
 places:save.places.length,feeds:save.feeds,coins:save.coins,bred:save.bred}[q.metric]||0;
 return Math.min(q.goal,v)}
if(typeof module!=='undefined')module.exports={FLIES,LOCATIONS,PIN_SPECIES,SHOP,QUESTS,WEATHERS,
 pickSpecies,fishSize,rewards,tensionStep,levelFor,xpForLevel,biteMultiplier,defaultSave,migrateSave,
 spotsFromPins,questProgress,SAVE_KEY};

/* ---------------- browser game ---------------- */
if(typeof document!=='undefined'){
const $=id=>document.getElementById(id),cv=$('scene'),ctx=cv.getContext('2d');
let W=0,H=0,DPR=1;
function resize(){DPR=Math.min(2,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;
 cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0)}
addEventListener('resize',resize);
let save=migrateSave(localStorage.getItem(SAVE_KEY),localStorage.getItem(OLD_KEY));
const persist=()=>{try{localStorage.setItem(SAVE_KEY,JSON.stringify(save))}catch(e){}};
const loc=()=>pinSpot||LOCATIONS.find(l=>l.id===save.loc)||LOCATIONS[0];
const fly=()=>FLIES.find(f=>f.id===save.fly)||FLIES[0];
const gearStat=st=>SHOP.filter(g=>save.gear.includes(g.id)&&g.stat===st).reduce((a,g)=>a+g.amt,0);
let pinSpot=null,pinSpots=[];
let state='menu',panel=null,power=0,dir=1,aimX=.5,castT=0,dist=0,holding=false;
let fish=null,tension=45,stam=100,presentT=0,biteAt=0,biteWindow=0,spookAt=0,stripDist=0;
let ripples=[],splashes=[],rain=[],rodBend=0,reelSpin=0,lineSlack=1,weatherT=0,msgT=0;
let catchAnim=null,tankSim=null,shopTab='Flies',lastPad=[],padSeen=false;
const horizon=()=>H*.42;

/* ----- synth sound (no audio files) ----- */
let AC=null;
function ac(){if(!save.sound)return null;if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}
 if(AC&&AC.state==='suspended')AC.resume();return AC}
function tone(f0,f1,dur,type='sine',gain=.12){const a=ac();if(!a)return;const o=a.createOscillator(),g=a.createGain();
 o.type=type;o.frequency.setValueAtTime(f0,a.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(30,f1),a.currentTime+dur);
 g.gain.setValueAtTime(gain,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+dur);
 o.connect(g).connect(a.destination);o.start();o.stop(a.currentTime+dur)}
function noise(dur,filterF,gain=.15){const a=ac();if(!a)return;const n=a.sampleRate*dur,buf=a.createBuffer(1,n,a.sampleRate),
 d=buf.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
 const src=a.createBufferSource();src.buffer=buf;const f=a.createBiquadFilter();f.type='bandpass';f.frequency.value=filterF;
 const g=a.createGain();g.gain.value=gain;src.connect(f).connect(g).connect(a.destination);src.start()}
const sfx={click:()=>tone(700,500,.06,'triangle',.06),cast:()=>noise(.45,900,.12),
 splash:()=>noise(.3,500,.18),pop:()=>{noise(.12,700,.2);tone(300,90,.12,'sine',.1)},
 strip:()=>noise(.15,1200,.05),tick:()=>tone(1200,900,.05,'square',.04),
 hook:()=>{tone(520,880,.16,'triangle',.14);noise(.35,600,.2)},
 coin:()=>{tone(990,990,.08,'square',.05);setTimeout(()=>tone(1320,1320,.12,'square',.05),70)},
 reel:()=>tone(1800,1400,.03,'square',.025),break:()=>{tone(900,120,.25,'sawtooth',.08);noise(.2,2000,.1)},
 level:()=>{[523,659,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,f,.18,'triangle',.1),i*110))},
 feed:()=>noise(.2,800,.08),quest:()=>{[659,880].forEach((f,i)=>setTimeout(()=>tone(f,f,.16,'triangle',.1),i*100))}};

/* ----- HUD (the one top bar) ----- */
function msg(t,hold=0){$('msg').textContent=t;msgT=hold}
function setAction(t,hot=false){const a=$('action');a.textContent=t;a.classList.toggle('hot',hot)}
function phaseName(h){return h<4.5?'Night':h<7.5?'Dawn':h<11?'Morning':h<15?'Midday':h<17?'Afternoon':h<20?'Dusk':'Night'}
function sync(){const lv=levelFor(save.xp);
 $('locName').textContent=loc().name;
 $('coins').textContent=save.coins;$('xp').textContent=save.xp;$('level').textContent=lv;
 $('tankCount').textContent=save.tank.length;
 const cur=xpForLevel(lv),next=xpForLevel(lv+1);
 $('xpFill').style.width=Math.min(100,100*(save.xp-cur)/Math.max(1,next-cur))+'%';
 $('soundBtn').textContent=save.sound?'SOUND ON':'SOUND OFF';
 $('questBadge').hidden=!QUESTS.some(q=>!save.quests[q.id]&&questProgress(q,save)>=q.goal);
 document.querySelectorAll('#flies button').forEach(b=>{
  b.classList.toggle('sel',b.dataset.fly===save.fly);
  b.classList.toggle('locked',!save.ownedFlies.includes(b.dataset.fly))})}
function buildFlies(){const el=$('flies');el.innerHTML='';
 for(const f of FLIES){const b=document.createElement('button');b.type='button';b.dataset.fly=f.id;
  b.innerHTML=`${f.name}<small>${save.ownedFlies.includes(f.id)?f.sub:f.price+' coins · shop'}</small>`;
  b.onclick=()=>{if(!save.ownedFlies.includes(f.id)){openPanel('shop');shopTab='Flies';renderPanel();return}
   if(state==='aim'||state==='menu'){save.fly=f.id;persist();sfx.click();sync();
    msg(`${f.name} tied on — ${f.sub}. Best: ${f.best}.`)}};
  el.appendChild(b)}}
function cycleFly(step=1){const owned=FLIES.filter(f=>save.ownedFlies.includes(f.id));
 let i=owned.findIndex(f=>f.id===save.fly);i=(i+step+owned.length)%owned.length;
 save.fly=owned[i].id;persist();sfx.click();sync();msg(`${owned[i].name} — ${owned[i].sub}`)}

/* ----- fish illustration, sized by weight (no emoji, ever) ----- */
function drawFish(c,x,y,lenPx,spec,flop=0,flip=1){
 const spr=(window.SW_BLENDER&&window.SW_BLENDER.fish[spec.name])?artImg('bfish:'+spec.name,window.SW_BLENDER.fish[spec.name]):(window.SW_ART?artImg('fish:'+spec.name,window.SW_ART.fish[spec.name]):null);
 if(spr){const hh=lenPx*spr.naturalHeight/spr.naturalWidth;c.save();c.translate(x,y);
  c.scale(-flip,1); /* sprite faces left; flip=1 means head right */
  c.rotate(Math.sin(flop)*.16);const sq=1+Math.sin(flop*1.7)*.045;c.scale(1,sq);
  c.drawImage(spr,-lenPx/2,-hh/2,lenPx,hh);c.restore();return}
 const h=lenPx*.30;c.save();c.translate(x,y);c.scale(flip,1);c.rotate(Math.sin(flop)*.10);
 const bend=Math.sin(flop*1.7)*lenPx*.05;
 const grad=c.createLinearGradient(0,-h/2,0,h/2);
 grad.addColorStop(0,spec.body);grad.addColorStop(.55,spec.body);grad.addColorStop(1,spec.belly);
 c.fillStyle=grad;c.beginPath();
 c.moveTo(-lenPx/2,0);
 c.quadraticCurveTo(-lenPx*.18,-h*.62+bend,lenPx*.28,-h*.30+bend*.4);
 c.quadraticCurveTo(lenPx*.46,-h*.14,lenPx/2,0);
 c.quadraticCurveTo(lenPx*.46,h*.14,lenPx*.28,h*.30+bend*.4);
 c.quadraticCurveTo(-lenPx*.18,h*.62+bend,-lenPx/2,0);c.fill();
 /* tail */
 c.fillStyle=spec.body;c.beginPath();
 c.moveTo(-lenPx/2,0);c.lineTo(-lenPx/2-lenPx*.20,-h*.52+bend);
 c.quadraticCurveTo(-lenPx/2-lenPx*.10,bend,-lenPx/2-lenPx*.20,h*.52+bend);c.closePath();c.fill();
 /* dorsal + pectoral fins */
 c.globalAlpha=.75;c.beginPath();c.moveTo(-lenPx*.05,-h*.42+bend*.6);
 c.quadraticCurveTo(lenPx*.08,-h*.78+bend*.6,lenPx*.20,-h*.34+bend*.5);c.closePath();c.fill();
 c.beginPath();c.moveTo(lenPx*.18,h*.22);c.quadraticCurveTo(lenPx*.05,h*.62,lenPx*.30,h*.48);c.closePath();c.fill();
 c.globalAlpha=1;
 /* markings */
 if(spec.mark==='spots'){c.fillStyle='rgba(40,30,20,.55)';
  for(let i=0;i<26;i++){const px=-lenPx*.42+((i*67)%Math.round(lenPx*.8)),
   py=Math.sin(i*2.4)*h*.30+bend*.5;c.beginPath();c.arc(px,py,Math.max(1.2,lenPx*.012),0,7);c.fill()}}
 if(spec.mark==='stripe'){c.strokeStyle='rgba(200,90,90,.65)';c.lineWidth=Math.max(2,h*.13);
  c.beginPath();c.moveTo(-lenPx*.44,bend*.7);c.quadraticCurveTo(0,h*.02+bend*.4,lenPx*.42,0);c.stroke()}
 if(spec.mark==='bars'){c.fillStyle='rgba(40,55,35,.4)';
  for(let i=0;i<5;i++){const px=-lenPx*.3+i*lenPx*.15;c.fillRect(px,-h*.34+bend*.5,lenPx*.05,h*.68)}}
 /* gill + eye + jaw */
 c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=Math.max(1,lenPx*.008);
 c.beginPath();c.arc(lenPx*.30,0,h*.34,-1.1,1.1);c.stroke();
 c.fillStyle='#101410';c.beginPath();c.arc(lenPx*.40,-h*.10,Math.max(1.6,lenPx*.018),0,7);c.fill();
 c.fillStyle='#fff';c.beginPath();c.arc(lenPx*.405,-h*.13,Math.max(.7,lenPx*.007),0,7);c.fill();
 c.strokeStyle='rgba(0,0,0,.4)';c.beginPath();c.moveTo(lenPx/2,0);
 c.quadraticCurveTo(lenPx*.42,h*.10,lenPx*.36,h*.08);c.stroke();
 c.restore()}
function specByName(name){for(const l of LOCATIONS){const s=l.species.find(x=>x.name===name);if(s)return s}
 return PIN_SPECIES.find(x=>x.name===name)||PIN_SPECIES[0]}

/* ----- V1.115 A/B artwork (Austin pick: painterly+realistic, actual code) ----- */
const ART_IMGS={};
function artImg(key,src){if(!src)return null;if(!ART_IMGS[key]){const im=new Image();im.src=src;ART_IMGS[key]=im}
 return ART_IMGS[key].complete&&ART_IMGS[key].naturalWidth?ART_IMGS[key]:null}
function bgArt(){const a=window.SW_ART;return a?artImg('bg:'+loc().scene,a.bg[loc().scene]):null}
function drawCover(c,im,x,y,w,h){const sc=Math.max(w/im.naturalWidth,h/im.naturalHeight);
 const dw=im.naturalWidth*sc,dh=im.naturalHeight*sc;c.drawImage(im,x+(w-dw)/2,y+(h-dh)/2,dw,dh)}
/* ----- scene: empty water, nobody home until you hook one ----- */
function skyColors(hour,weather){
 if(weather==='Rain')return['#5d6d72','#8fa3a4','#c3cfc9'];
 if(weather==='Overcast')return['#7d929c','#b3c2bd','#d9ddc9'];
 if(hour<5||hour>=20.5)return['#0b1626','#1d2f45','#33505c'];
 if(hour<7.5)return['#3d5a80','#e08e5a','#f7c98b'];
 if(hour<11)return['#5d93c4','#a8c8dd','#e8e4c8'];
 if(hour<16.5)return['#4a90c9','#9fc9e2','#eef0d2'];
 if(hour<19)return['#46648f','#e39a63','#f9cf9a'];
 return['#2c3e63','#b06a6e','#e8a37c']}
function drawScene(t){
 const hour=(save.clockMin/60)%24,hor=horizon(),sc=loc().scene;
 const bg=bgArt();
 if(bg){drawCover(ctx,bg,0,0,W,H);
  /* living water: glitter, chop, ripples, splashes, rain, time tint over art */
  ctx.strokeStyle='rgba(255,255,255,.38)';ctx.lineWidth=1.6;
  const chop=save.weather==='Wind'?40:save.weather==='Calm'?14:24;
  for(let i=0;i<chop;i++){const y=H*.52+((i*53+t*(save.weather==='Wind'?52:18))%(H*.44));
   const x=(i*211+Math.sin(t+i)*9)%Math.max(1,W-70);
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+24+((i*13)%46),y);ctx.stroke()}
  ripples=ripples.filter(r=>t-r.t0<1.6);
  for(const r of ripples){const p=(t-r.t0)/1.6;ctx.strokeStyle=`rgba(255,255,255,${.65*(1-p)})`;ctx.lineWidth=2;
   ctx.beginPath();ctx.ellipse(r.x,r.y,8+p*52,3+p*15,0,0,7);ctx.stroke()}
  splashes=splashes.filter(s2=>t-s2.t0<.7);
  for(const s2 of splashes){const p=(t-s2.t0)/.7;ctx.fillStyle='rgba(255,255,255,.9)';
   for(let i=0;i<14;i++){const a=i/14*Math.PI,dx=Math.cos(a)*s2.r*p,dy=-Math.sin(a)*s2.r*.8*p+26*p*p;
    ctx.beginPath();ctx.arc(s2.x+dx,s2.y+dy,2.4,0,7);ctx.fill()}}
  if(save.weather==='Rain'){ctx.strokeStyle='rgba(220,235,240,.5)';ctx.lineWidth=1.4;
   for(let i=0;i<70;i++){const x=(i*137+t*420)%W,y=(i*89+t*640)%H;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-4,y+13);ctx.stroke()}}
  if(hour<5.5||hour>19.5){ctx.fillStyle=`rgba(8,16,34,${hour<5.5?.36:.27})`;ctx.fillRect(0,0,W,H)}
  if(save.weather==='Overcast'||save.weather==='Rain'){ctx.fillStyle='rgba(70,90,95,.20)';ctx.fillRect(0,0,W,H)}
  return hor}
 const[skyTop,skyMid,skyLow]=skyColors(hour,save.weather);
 const g=ctx.createLinearGradient(0,0,0,hor);
 g.addColorStop(0,skyTop);g.addColorStop(.65,skyMid);g.addColorStop(1,skyLow);
 ctx.fillStyle=g;ctx.fillRect(0,0,W,hor+2);
 /* sun / moon */
 const dayP=(hour-6)/12;
 if(dayP>0&&dayP<1&&save.weather!=='Rain'){const sx=W*(.15+.7*dayP),sy=hor-Math.sin(dayP*Math.PI)*H*.30;
  ctx.fillStyle=hour<8||hour>17?'#ffb35e':'#fff3c4';ctx.beginPath();ctx.arc(sx,sy,Math.max(14,W*.022),0,7);ctx.fill();
  ctx.fillStyle='rgba(255,200,110,.25)';ctx.beginPath();ctx.arc(sx,sy,Math.max(26,W*.045),0,7);ctx.fill()}
 if(hour>=20.5||hour<4.5){ctx.fillStyle='#eef2f5';ctx.beginPath();ctx.arc(W*.8,H*.14,15,0,7);ctx.fill();
  ctx.fillStyle=skyTop;ctx.beginPath();ctx.arc(W*.8+7,H*.14-4,13,0,7);ctx.fill();
  ctx.fillStyle='#ffffffcc';for(let i=0;i<40;i++){ctx.fillRect((i*197)%W,(i*89)%(hor*.7),1.6,1.6)}}
 /* clouds */
 ctx.fillStyle=save.weather==='Rain'?'rgba(70,85,92,.85)':'rgba(255,255,255,.55)';
 const cloudN=save.weather==='Calm'?3:7;
 for(let i=0;i<cloudN;i++){const cx=((i*263+t*(save.weather==='Wind'?26:7))%(W+240))-120,
   cy=H*.07+(i%3)*H*.05,s=34+(i%4)*16;
  ctx.beginPath();ctx.ellipse(cx,cy,s*1.7,s*.5,0,0,7);ctx.ellipse(cx+s*.7,cy+s*.12,s*1.2,s*.42,0,0,7);ctx.fill()}
 /* distant land by location */
 const land=hour<6||hour>19?'#22343a':'#5d7268';
 if(sc==='pyramid'){ /* the Pyramid + tufa shoreline */
  ctx.fillStyle='#8a7a63';ctx.beginPath();
  ctx.moveTo(W*.56,hor);ctx.lineTo(W*.74,hor-H*.30);ctx.lineTo(W*.80,hor-H*.30);ctx.lineTo(W*.95,hor);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(0,0,0,.16)';ctx.beginPath();ctx.moveTo(W*.74,hor-H*.30);ctx.lineTo(W*.80,hor-H*.30);
  ctx.lineTo(W*.95,hor);ctx.lineTo(W*.80,hor);ctx.closePath();ctx.fill();
  ctx.fillStyle=land;ctx.beginPath();ctx.moveTo(0,hor);ctx.lineTo(0,hor-H*.10);
  ctx.quadraticCurveTo(W*.3,hor-H*.16,W*.55,hor);ctx.closePath();ctx.fill();
  ctx.fillStyle='#cbbfa4';for(let i=0;i<7;i++){const tx=W*(.05+i*.075),th=H*(.03+((i*37)%40)/900);
   ctx.beginPath();ctx.moveTo(tx,hor+4);ctx.lineTo(tx+9,hor-th);ctx.lineTo(tx+19,hor+4);ctx.closePath();ctx.fill()}}
 else if(sc==='lake'||sc==='river'||sc==='coast'){
  ctx.fillStyle=land;ctx.beginPath();ctx.moveTo(0,hor);
  for(let x=0;x<=W;x+=40)ctx.lineTo(x,hor-H*.06-Math.abs(Math.sin(x*.006+2))*H*.14);
  ctx.lineTo(W,hor);ctx.closePath();ctx.fill();
  ctx.fillStyle=hour<6||hour>19?'#16241f':'#2e4a38';
  for(let i=0;i<Math.floor(W/46);i++){const tx=i*46+((i*31)%20),th=H*(.07+((i*53)%50)/700),
    ty=hor-H*.02-Math.abs(Math.sin(tx*.006+2))*H*.10;
   ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(tx+10,ty-th);ctx.lineTo(tx+20,ty);ctx.closePath();ctx.fill()}
  if(sc==='coast'){ctx.fillStyle='#e8e2d2';ctx.fillRect(W*.86,hor-H*.20,10,H*.20);
   ctx.fillStyle='#c0392b';ctx.fillRect(W*.86,hor-H*.20,10,9);ctx.fillRect(W*.86,hor-H*.13,10,9)}}
 else{ /* flats: mangrove fringe */
  ctx.fillStyle='#3d6b4a';ctx.fillRect(0,hor-H*.045,W,H*.045);
  for(let i=0;i<Math.floor(W/34);i++){ctx.beginPath();
   ctx.arc(i*34+14,hor-H*.045,17+((i*29)%12),0,7);ctx.fill()}}
 /* water */
 const wg=ctx.createLinearGradient(0,hor,0,H);
 const water={pyramid:['#7fa8a0','#2c5f5c','#143c3a'],lake:['#7fa5b8','#33617c','#16384a'],
  river:['#86a89a','#3d6b5c','#1d4034'],coast:['#7d9aa8','#3a5f72','#1c3542'],
  flats:['#a8d8cf','#5fb3a6','#2e7d74']}[sc]||['#7fa8a0','#2c5f5c','#143c3a'];
 wg.addColorStop(0,water[0]);wg.addColorStop(.4,water[1]);wg.addColorStop(1,water[2]);
 ctx.fillStyle=wg;ctx.fillRect(0,hor,W,H-hor);
 if(sc==='flats'){ctx.fillStyle='rgba(240,230,195,.35)';
  for(let i=0;i<9;i++){ctx.beginPath();ctx.ellipse((i*173)%W,hor+30+((i*97)%(H-hor-60)),70,10,0,0,7);ctx.fill()}}
 /* sun glitter + chop */
 ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=1.6;
 const chop=save.weather==='Wind'?34:save.weather==='Calm'?12:20;
 for(let i=0;i<chop;i++){const y=hor+8+((i*53+t*(save.weather==='Wind'?46:16))%(H-hor-14));
  const x=(i*211+Math.sin(t+i)*9)%Math.max(1,W-70);
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+24+((i*13)%46),y);ctx.stroke()}
 /* river current seams */
 if(sc==='river'||sc==='coast'){ctx.strokeStyle='rgba(255,255,255,.22)';ctx.lineWidth=3;
  for(let i=0;i<4;i++){ctx.beginPath();const x=W*(.2+i*.2);
   ctx.moveTo(x,hor+6);ctx.quadraticCurveTo(x+Math.sin(t*2+i)*16,(hor+H)/2,x-14,H);ctx.stroke()}}
 /* Pyramid ladder, foreground left */
 if(sc==='pyramid'){ctx.strokeStyle='#4a4238';ctx.lineWidth=5;
  const lx=W*.10,ly=H*.97,lh=H*.34;
  ctx.beginPath();ctx.moveTo(lx,ly);ctx.lineTo(lx+6,ly-lh);ctx.moveTo(lx+44,ly);ctx.lineTo(lx+50,ly-lh);ctx.stroke();
  ctx.lineWidth=4;for(let i=1;i<6;i++){const y=ly-lh*i/6;
   ctx.beginPath();ctx.moveTo(lx+6*i/6,y);ctx.lineTo(lx+44+6*i/6,y);ctx.stroke()}}
 /* ripples + splashes */
 ripples=ripples.filter(r=>t-r.t0<1.6);
 for(const r of ripples){const p=(t-r.t0)/1.6;ctx.strokeStyle=`rgba(255,255,255,${.6*(1-p)})`;ctx.lineWidth=2;
  ctx.beginPath();ctx.ellipse(r.x,r.y,8+p*44,3+p*13,0,0,7);ctx.stroke()}
 splashes=splashes.filter(s=>t-s.t0<.7);
 for(const s of splashes){const p=(t-s.t0)/.7;ctx.fillStyle='rgba(255,255,255,.85)';
  for(let i=0;i<10;i++){const a=i/10*Math.PI,dx=Math.cos(a)*s.r*p,dy=-Math.sin(a)*s.r*.7*p+22*p*p;
   ctx.beginPath();ctx.arc(s.x+dx,s.y+dy,2.2,0,7);ctx.fill()}}
 /* rain */
 if(save.weather==='Rain'){ctx.strokeStyle='rgba(220,235,240,.5)';ctx.lineWidth=1.4;
  for(let i=0;i<70;i++){const x=(i*137+t*420)%W,y=(i*89+t*640)%H;
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-4,y+13);ctx.stroke()}}
 /* night / dawn tint */
 if(hour<5.5||hour>19.5){ctx.fillStyle=`rgba(8,16,34,${hour<5.5?.34:.26})`;ctx.fillRect(0,0,W,H)}
 return hor}

/* ----- rod, guides, reel, and the animated line through them ----- */
function rodGeometry(t){
 const butt={x:W*.17,y:H*1.04};
 const charge=state==='charge'?power/100:0;
 const castP=state==='cast'?Math.min(1,castT/.85):0;
 const sweep=state==='cast'?Math.sin(castP*Math.PI)*.5:0;
 const ang=-1.55-charge*.35+sweep*.6+rodBend*.42+Math.sin(t*1.3)*.008; /* butt low-left, tip loads toward fish */
 const len=H*.84;
 const tip={x:butt.x+Math.cos(ang)*len,y:butt.y+Math.sin(ang)*len};
 const bendAmt=rodBend*len*.32+charge*len*.08; /* V1.115 rod visibly loads under tension */
 const mid={x:(butt.x+tip.x)/2+Math.cos(ang-1.35)*bendAmt*.55,
            y:(butt.y+tip.y)/2+Math.sin(ang-1.35)*bendAmt*.55};
 const pts=[];for(let i=0;i<=20;i++){const u=i/20;
  pts.push({x:(1-u)*(1-u)*butt.x+2*(1-u)*u*mid.x+u*u*tip.x,
            y:(1-u)*(1-u)*butt.y+2*(1-u)*u*mid.y+u*u*tip.y,u})}
 return{butt,tip,mid,pts,ang}}
function drawRodAndLine(t,flyPos){
 const{butt,tip,pts}=rodGeometry(t);
 /* line: reel -> every guide -> tip -> fly, sagging or taut by tension */
 const reel={x:butt.x-16,y:butt.y-H*.115};
 const guides=[.30,.46,.60,.72,.82,.90,.96].map(u=>pts[Math.round(u*20)]);
 if(flyPos){ctx.strokeStyle='rgba(255,248,220,.92)';ctx.lineWidth=1.8;ctx.beginPath();
  ctx.moveTo(reel.x,reel.y);
  for(const gpt of guides)ctx.lineTo(gpt.x,gpt.y+5);
  ctx.lineTo(tip.x,tip.y);
  const sag=lineSlack*(26+Math.abs(flyPos.x-tip.x)*.10);
  ctx.quadraticCurveTo((tip.x+flyPos.x)/2,(tip.y+flyPos.y)/2+sag*.35,flyPos.x,flyPos.y); /* ends AT mouth/fly */
  ctx.stroke();
  /* leader, finer */
  ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=1;ctx.beginPath();
  ctx.moveTo(flyPos.x,flyPos.y);ctx.lineTo(flyPos.x+6,flyPos.y+7);ctx.stroke()}
 /* Blender rod/reel sprite, pose crossfades with load */
 const rodSpr=window.SW_BLENDER?artImg('rod:'+(rodBend>.72?'max':rodBend>.28?'load':'idle'),
   window.SW_BLENDER.rod[rodBend>.72?'max':rodBend>.28?'load':'idle']):null;
 if(rodSpr){const rh=H*.94,rw=rh*rodSpr.naturalWidth/rodSpr.naturalHeight;
  ctx.drawImage(rodSpr,butt.x-rw*.34,butt.y-rh*.99,rw,rh);return tip}
 /* blank */
 ctx.strokeStyle='#22382e';ctx.lineWidth=6;ctx.lineCap='round';ctx.beginPath();
 ctx.moveTo(pts[0].x,pts[0].y);for(const p of pts)ctx.lineTo(p.x,p.y);ctx.stroke();
 ctx.strokeStyle='#3f6b52';ctx.lineWidth=2.4;ctx.beginPath();
 ctx.moveTo(pts[4].x,pts[4].y);for(let i=4;i<pts.length;i++)ctx.lineTo(pts[i].x,pts[i].y);ctx.stroke();
 /* cork grip */
 ctx.strokeStyle='#c8a06a';ctx.lineWidth=13;ctx.beginPath();
 ctx.moveTo(butt.x,butt.y);ctx.lineTo(pts[3].x,pts[3].y);ctx.stroke();
 /* guides */
 for(const gpt of guides){ctx.strokeStyle='#cfd8d2';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(gpt.x,gpt.y+6,4.6,0,7);ctx.stroke();
  ctx.beginPath();ctx.moveTo(gpt.x,gpt.y);ctx.lineTo(gpt.x,gpt.y+2);ctx.stroke()}
 /* reel: spool spins while you gain line */
 ctx.save();ctx.translate(reel.x,reel.y);
 ctx.fillStyle='#2b2f33';ctx.beginPath();ctx.arc(0,0,21,0,7);ctx.fill();
 ctx.strokeStyle='#9fb4ac';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,18,0,7);ctx.stroke();
 ctx.rotate(reelSpin);ctx.strokeStyle='#d8e2dc';ctx.lineWidth=3;
 for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(0,0);
  ctx.lineTo(Math.cos(i*2.1)*16,Math.sin(i*2.1)*16);ctx.stroke()}
 ctx.fillStyle='#79c900';ctx.beginPath();ctx.arc(15,0,4.5,0,7);ctx.fill();
 ctx.restore();
 ctx.strokeStyle='#2b2f33';ctx.lineWidth=5;ctx.beginPath();
 ctx.moveTo(reel.x+8,reel.y-14);ctx.lineTo(pts[2].x,pts[2].y);ctx.stroke();
 return tip}

/* ----- gameplay ----- */
const act=$('action');
function flyTargetY(){const d=Math.min(1,dist/85);return horizon()+(H-horizon())*(.62-.5*d)}
function presentSetup(){
 const f=fly(),hour=(save.clockMin/60)%24;
 const rate=biteMultiplier(hour,save.weather,f,gearStat('bite'));
 presentT=0;stripDist=0;
 biteAt=(2.2+Math.random()*5.5)/Math.max(.35,rate);
 spookAt=biteAt+7+Math.random()*5;biteWindow=0;
 const hints={streamer:'Strip it: hold to strip, pause on the release.',
  indicator:'Watch the bobber. Tap SET the instant it dips.',
  dry:'Dead drift. Tap SET when the fish sips it.',
  swing:'Tight-line swing. Tap SET when the rod tip ticks.',
  popper:'Tap to POP, then pause. Tap SET on the blowup.'};
 msg(hints[f.tech]);
 setAction(f.tech==='streamer'?'HOLD TO STRIP':f.tech==='popper'?'TAP TO POP':'TAP TO SET')}
function hookup(){const table=loc().pin?PIN_SPECIES:loc().species;
 const s=pickSpecies(table),z=fishSize(s);
 fish={s,...z,x:aimX,y:flyTargetY(),runPhase:Math.random()*9};
 stam=50+z.lb*6.5;tension=45;state='fight';lineSlack=.06;
 $('tensionWrap').hidden=false;setAction('HOLD TO REEL');
 sfx.hook();splashes.push({x:W*aimX,y:fish.y,t0:performance.now()/1000,r:26+z.lb*3});
 msg(`HOOKUP! Something ${z.lb>8?'heavy':z.lb>3?'solid':'quick'} — hold to reel, ease off on runs.`)}
function breakOff(why){state='aim';fish=null;lineSlack=1;$('tensionWrap').hidden=true;
 setAction('HOLD TO CAST');sfx.break();msg(why);sync()}
function landed(){state='landed';$('tensionWrap').hidden=true;lineSlack=1;
 const pb=fish.lb>save.pb;if(pb)save.pb=fish.lb;
 const rKeep=rewards(fish.s,fish.lb,true),rRel=rewards(fish.s,fish.lb,false);
 $('catchEyebrow').textContent=pb?'PERSONAL BEST':fish.lb>=8?'TROPHY':'LANDED';
 $('catchName').textContent=fish.s.name;
 $('catchStats').innerHTML=`<b>${fish.lb} lb</b> · ${fish.inch} in · ${loc().name.toLowerCase()}`;
 $('catchReward').textContent=
  `Keep: +${rKeep.xp} XP +${rKeep.coins} coins · Release: +${rRel.xp} XP +${rRel.coins} coins`;
 $('keepBtn').disabled=save.tank.length>=save.tankCap;
 $('keepBtn').textContent=save.tank.length>=save.tankCap?'TANK FULL':'KEEP IN TANK';
 $('catchOverlay').hidden=false;setAction('—');
 catchAnim={t0:performance.now()/1000,fish};
 sfx.splash();setTimeout(()=>sfx.coin(),250)}
function finishCatch(kept){if(!fish||state!=='landed')return;const r=rewards(fish.s,fish.lb,kept);
 const lvBefore=levelFor(save.xp);
 save.xp+=r.xp;save.coins+=r.coins;save.caught++;
 if(kept){save.tank.push({name:fish.s.name,lb:fish.lb,inch:fish.inch,fed:0,grow:0});
  save.tank.sort((a,b)=>b.lb-a.lb)}
 else save.released++;
 if(!save.places.includes(loc().id))save.places.push(loc().id);
 persist();$('catchOverlay').hidden=true;catchAnim=null;
 msg(kept?`In the tank. +${r.xp} XP +${r.coins} coins`:`Released strong. +${r.xp} XP +${r.coins} coins`);
 if(levelFor(save.xp)>lvBefore){sfx.level();msg(`LEVEL ${levelFor(save.xp)}! New water may be open in SPOTS.`,4)}
 fish=null;state='aim';setAction('HOLD TO CAST');sync()}
$('keepBtn').onclick=()=>finishCatch(true);
$('releaseBtn').onclick=()=>finishCatch(false);

function press(e){if(e&&e.preventDefault)e.preventDefault();ac();
 if(state==='menu'||panel||state==='landed')return;
 if(holding)return;holding=true;
 if(state==='aim'){state='charge';power=0;dir=1;$('powerWrap').hidden=false;
  msg('Release in the gold to send it forward…');setAction('RELEASE!')}
 else if(state==='present'){const f=fly();
  if(f.tech==='streamer'){sfx.strip()}
  else if(f.tech==='popper'&&biteWindow<=0){ /* a pop, not a set */
   splashes.push({x:W*aimX,y:flyTargetY(),t0:performance.now()/1000,r:20});
   ripples.push({x:W*aimX,y:flyTargetY(),t0:performance.now()/1000});sfx.pop();
   presentT=Math.max(presentT,biteAt-1.6-Math.random()*1.4);holding=false}
  else if(biteWindow>0){biteWindow=0;hookup()}
  else{ /* early set: spook risk */
   if(Math.random()<.45){state='aim';setAction('HOLD TO CAST');
    msg('Too soon — you lined it. Cast again.');sfx.splash()}
   else msg('Nothing there yet. Wait for it…')}}
 else if(state==='fight'){msg('Reeling — keep tension in the green.')}}
function release(e){if(e&&e.preventDefault)e.preventDefault();
 if(!holding)return;holding=false;
 if(state==='charge'){state='cast';castT=0;
  const gold=power>=62&&power<=82;
  dist=Math.round(16+power*.62+gearStat('cast')+(gold?8:0));
  if(save.weather==='Wind')aimX=Math.max(.08,Math.min(.92,aimX+(Math.random()-.3)*.07));
  $('powerWrap').hidden=true;sfx.cast();
  msg(gold?`Perfect cast — ${dist} ft, right in the zone.`:`Cast ${dist} ft forward.`)}
 else if(state==='present'&&fly().tech==='streamer')msg('Pause… that is when they eat it.')}
act.addEventListener('pointerdown',press);
addEventListener('pointerup',release);
act.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('selectstart',e=>e.preventDefault());
cv.addEventListener('pointermove',e=>{if(state==='aim'||state==='charge'){
 const r=cv.getBoundingClientRect();aimX=Math.max(.06,Math.min(.94,(e.clientX-r.left)/r.width))}});
cv.addEventListener('pointerdown',e=>{if(state==='aim'){
 const r=cv.getBoundingClientRect();aimX=Math.max(.06,Math.min(.94,(e.clientX-r.left)/r.width))}});
addEventListener('keydown',e=>{if(e.repeat)return;
 if(e.code==='Space'){press(e)}
 else if(e.code==='ArrowLeft')aimX=Math.max(.06,aimX-.05);
 else if(e.code==='ArrowRight')aimX=Math.min(.94,aimX+.05);
 else if(e.code==='KeyX')cycleFly(1);
 else if(e.code==='KeyY')openPanel('tank');
 else if(e.code==='Escape'){if(panel)closePanel();else openPanel('pause')}});
addEventListener('keyup',e=>{if(e.code==='Space')release(e)});

/* ----- Xbox controller ----- */
addEventListener('gamepadconnected',()=>{padSeen=true;$('padHints').hidden=false;
 msg('Xbox controller connected. A casts, X changes fly, Y opens the tank.',4)});
addEventListener('gamepaddisconnected',()=>{$('padHints').hidden=true});
function pollPad(){const pads=navigator.getGamepads?navigator.getGamepads():[];
 const gp=[...pads].find(p=>p&&p.connected);if(!gp)return;
 if(!padSeen){padSeen=true;$('padHints').hidden=false}
 const b=i=>!!(gp.buttons[i]&&gp.buttons[i].pressed);
 const edge=i=>b(i)&&!lastPad[i];
 const stick=gp.axes[0]||0;
 if(Math.abs(stick)>.25&&(state==='aim'||state==='charge'))
  aimX=Math.max(.06,Math.min(.94,aimX+stick*.012));
 if(edge(0)){if(state==='menu')startGame(false);
  else if(state==='landed')finishCatch(false);
  else press()}
 if(!b(0)&&lastPad[0])release();
 if(edge(1)){if(panel)closePanel()}
 if(edge(2))cycleFly(1);
 if(edge(3))openPanel('tank');
 if(edge(4))cycleFly(-1);
 if(edge(5))cycleFly(1);
 if(edge(9)){if(panel)closePanel();else openPanel('pause')}
 lastPad=gp.buttons.map(x=>x.pressed)}

function step(dt,t){
 save.clockMin+=dt*1.1; /* ~1 game hour per 55 real seconds */
 if(save.clockMin>=1440)save.clockMin-=1440;
 weatherT+=dt;
 if(weatherT>75){weatherT=0;const w=WEATHERS[Math.floor(Math.random()*WEATHERS.length)];
  if(w!==save.weather){save.weather=w;msg(`Weather rolling in: ${w.toLowerCase()}.`,3)}}
 const hour=(save.clockMin/60)%24;
 const hh=String(Math.floor(hour)).padStart(2,'0'),
       mm=String(Math.floor(save.clockMin%60)).padStart(2,'0');
 $('clock').textContent=`${hh}:${mm} · ${phaseName(hour)} · ${save.weather} · ${fly().name}`;
 rodBend+=(((state==='fight'?Math.min(1.15,tension/92):state==='charge'?power/220:0))-rodBend)*Math.min(1,dt*9);
 lineSlack+=(((state==='fight')?.06:state==='present'?(fly().tech==='swing'?.15:.8):1)-lineSlack)*Math.min(1,dt*4);
 if(state==='charge'){power+=dir*92*dt;if(power>100){power=100;dir=-1}if(power<0){power=0;dir=1}
  $('powerFill').style.height=power+'%'}
 if(state==='cast'){castT+=dt;if(castT>.85){state='present';sfx.splash();
   ripples.push({x:W*aimX,y:flyTargetY(),t0:t});presentSetup()}}
 if(state==='present'){presentT+=dt;const f=fly();
  if(f.tech==='streamer'&&holding){stripDist+=dt;if(Math.random()<dt*2.2)sfx.strip();
   if(presentT>=biteAt&&Math.random()<dt*1.6)hookup()}
  else if(f.tech==='streamer'&&presentT>=biteAt&&Math.random()<dt*.8)hookup();
  else if(f.tech!=='streamer'){
   if(biteWindow>0){biteWindow-=dt;
    if(biteWindow<=0){biteAt=presentT+2.5+Math.random()*4;spookAt=biteAt+6;
     msg('Missed it. It may come back…');setAction(f.tech==='popper'?'TAP TO POP':'TAP TO SET',false)}}
   else if(presentT>=biteAt){biteWindow=f.tech==='dry'?.85:1.05;
    setAction('SET THE HOOK!',true);sfx.tick();
    ripples.push({x:W*aimX,y:flyTargetY(),t0:t});
    msg({indicator:'Bobber down — SET!',dry:'It sipped it — SET!',
     swing:'Tip ticked — SET!',popper:'BLOWUP — SET!'}[f.tech])}}
  if(state==='present'&&presentT>spookAt){state='aim';setAction('HOLD TO CAST');
   msg('No takers. Recast, or change flies (X).')}}
 if(state==='fight'&&fish){
  const run=Math.sin(t*1.4+fish.runPhase)*20+(Math.random()<dt*.35?34+fish.lb:0);
  tension=tensionStep(tension,holding,run,dt,gearStat('drag'));
  $('tensionFill').style.width=Math.min(100,tension)+'%';
  if(holding&&tension<94){stam-=dt*(6.5+fish.lb)*(1+gearStat('land'));
   reelSpin+=dt*14;if(Math.random()<dt*9)sfx.reel()}
  if(Math.random()<dt*1.4)splashes.push({x:W*(.5+Math.sin(t*1.7+fish.runPhase)*.16),
   y:flyTargetY(),t0:t,r:18+fish.lb*2.4});
  if(tension>=114)breakOff('Broke off! Ease off when it runs and tension spikes.');
  else if(stam<=0)landed()}
 if(catchAnim){const c=$('catchCanvas'),cc=c.getContext('2d');
  const f=catchAnim.fish,age=t-catchAnim.t0;
  cc.clearRect(0,0,c.width,c.height);
  const wg=cc.createLinearGradient(0,0,0,c.height);
  wg.addColorStop(0,'#1d4a4a');wg.addColorStop(1,'#0a2a2a');
  cc.fillStyle=wg;cc.fillRect(0,0,c.width,c.height);
  cc.strokeStyle='rgba(255,255,255,.25)';
  for(let i=0;i<7;i++){cc.beginPath();cc.ellipse(c.width/2,c.height*.78,40+i*26+Math.sin(age*3+i)*5,7+i*3,0,0,7);cc.stroke()}
  /* drawn to size: a 2 lb fish is small, a 14 lb cutty fills the card */
  const lenPx=Math.min(430,150+Math.cbrt(f.lb)*115);
  const flop=Math.sin(age*7)*Math.exp(-age*.55);
  drawFish(cc,c.width/2,c.height*.46-Math.abs(Math.sin(age*3.5))*14*Math.exp(-age*.4),
   lenPx,f.s,flop*2.4,1);
  /* ruler */
  cc.fillStyle='rgba(255,255,255,.75)';cc.font='700 12px system-ui';cc.textAlign='center';
  cc.fillText(`${f.inch} in`,c.width/2,c.height-12);
  cc.strokeStyle='rgba(255,255,255,.6)';cc.beginPath();
  cc.moveTo(c.width/2-lenPx/2,c.height-26);cc.lineTo(c.width/2+lenPx/2,c.height-26);cc.stroke()}
 if(tankSim)stepTank(dt,t)}
function draw(t){
 window.__SW={state,tension,rodBend,power,holding};document.body.classList.toggle('fighting',state==='fight');
 drawScene(t);
 let flyPos=null;const fy=flyTargetY(),fx=W*aimX;
 if(state==='cast'){const p=Math.min(1,castT/.85),tip=rodGeometry(t).tip;
  flyPos={x:tip.x+(fx-tip.x)*p,y:tip.y+(fy-tip.y)*p-Math.sin(p*Math.PI)*H*.20}}
 else if(state==='present'){const f=fly();let x=fx,y=fy;
  if(f.tech==='streamer'&&holding)x=fx-Math.min(60,stripDist*26);
  if(f.tech==='dry'||f.tech==='popper')y=fy+Math.sin(t*2.4)*2.5;
  if(f.tech==='indicator'){y=fy+(biteWindow>0?9:Math.sin(t*2)*2);
   ctx.fillStyle='#e23b2e';ctx.beginPath();ctx.arc(x,y-8,7,Math.PI,0);ctx.fill();
   ctx.fillStyle='#f5f5f0';ctx.beginPath();ctx.arc(x,y-8,7,0,Math.PI);ctx.fill();
   ctx.strokeStyle='#222';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y-8,7,0,7);ctx.stroke()}
  if(biteWindow>0&&f.tech!=='indicator'){
   ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=2.4;
   ctx.beginPath();ctx.ellipse(x,y,16+Math.sin(t*16)*4,5,0,0,7);ctx.stroke()}
  if(f.tech==='dry'||f.tech==='popper'){ctx.strokeStyle='rgba(255,255,255,.4)';ctx.lineWidth=1.6;
   ctx.beginPath();ctx.ellipse(x,y+3,12+((t*20)%16),3.5,0,0,7);ctx.stroke()}
  flyPos={x,y}}
 else if(state==='fight'&&fish){
  /* BIG A/B fish art, fight only — no static trout at rest. Animated
     jump arc + roll; line ends exactly at the mouth. */
  const dir=Math.cos(t*1.7+fish.runPhase)>=0?1:-1;
  const x=W*(.5+Math.sin(t*1.7+fish.runPhase)*.08);
  const jump=Math.max(0,Math.sin(t*2.3+fish.runPhase));
  const lenPx=Math.min(W*.58,150+Math.cbrt(fish.lb)*88);
  const y=fy+lenPx*.10-jump*H*.20; /* body IN water at rest, clears only at jump peak */
  ctx.fillStyle='rgba(10,30,28,.28)';ctx.beginPath();
  ctx.ellipse(x,fy+12,lenPx*.55,lenPx*.13,0,0,7);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=2.5;
  for(let wi=0;wi<3;wi++){ctx.beginPath();ctx.ellipse(x,fy+8+wi*7,lenPx*(.30+wi*.13)+Math.sin(t*7+wi)*6,lenPx*.055+wi*3,0,0,7);ctx.stroke()}
  if(jump>.18&&Math.random()<.85)splashes.push({x:x+(Math.random()-.5)*lenPx*.55,y:fy+4,t0:t,r:44+Math.random()*42});
  ctx.save();ctx.beginPath();ctx.rect(0,0,W,fy+lenPx*.16);ctx.clip(); /* waterline clip: no floating fish */
  drawFish(ctx,x,y,lenPx,fish.s,Math.sin(t*9)*1.1,dir);ctx.restore();
  ctx.fillStyle='rgba(255,255,255,.85)';
  for(let di=0;di<16;di++){const dx=x+(Math.sin(di*37.7+t*3)*lenPx*.34),dy=fy-Math.abs(Math.sin(t*6+di*1.7))*lenPx*.16;
   ctx.beginPath();ctx.arc(dx,dy,1.8+(di%3),0,7);ctx.fill()}
  const rot=Math.sin(Math.sin(t*9)*1.1)*.16;
  flyPos={x:x+dir*lenPx*.42*Math.cos(rot),y:y+lenPx*.42*Math.sin(rot)}; /* mouth inset, verified screenshot */
  window.__SW_FIGHT={x,y,lenPx,dir,mouth:flyPos}}
 else if(state==='aim'||state==='charge'||state==='menu'){
  /* aim marker out front — cast goes forward, toward the water */
  ctx.strokeStyle='rgba(255,215,0,.75)';ctx.lineWidth=2;ctx.setLineDash([6,6]);
  ctx.beginPath();ctx.ellipse(fx,H*.60,26,8,0,0,7);ctx.stroke();ctx.setLineDash([]);
  const tip=rodGeometry(t).tip;flyPos={x:tip.x+8,y:tip.y+16}}
 drawRodAndLine(t,flyPos);
 if(flyPos&&(state==='present'||state==='cast')){
  ctx.fillStyle='#1c1c1c';ctx.beginPath();ctx.arc(flyPos.x,flyPos.y,3.6,0,7);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=1.2;ctx.beginPath();
  ctx.moveTo(flyPos.x-6,flyPos.y-4);ctx.lineTo(flyPos.x+6,flyPos.y+3);ctx.stroke()}}

/* ----- panels ----- */
function openPanel(name){panel=name;$('panel').hidden=false;sfx.click();renderPanel();
 if(name!=='tank')tankSim=null}
function closePanel(){panel=null;$('panel').hidden=true;tankSim=null;sfx.click();sync()}
$('panelClose').onclick=closePanel;
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openPanel(b.dataset.open));
$('soundBtn').onclick=()=>{save.sound=!save.sound;persist();sync();if(save.sound)sfx.click()};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderPanel(){const body=$('panelBody');
 if(panel==='tank')return renderTank(body);
 if(panel==='shop')return renderShop(body);
 if(panel==='spots')return renderSpots(body);
 if(panel==='quests')return renderQuests(body);
 if(panel==='pause')return renderPause(body);
 if(panel==='how')return renderHow(body)}

/* tank room: viewable room, fish swim, feed pellets, grow, breed */
function renderTank(body){$('panelTitle').textContent='Trophy Tank Room';
 body.innerHTML=`<canvas id="tankCanvas" width="900" height="620"></canvas>
  <div class="row"><div class="grow"><b>${save.tank.length} / ${save.tankCap} fish</b>
  <small>Feed them and they grow. Two of a kind, well fed, may breed a fry.</small></div>
  <button id="feedBtn" ${save.tank.length?'':'disabled'}>FEED ALL</button></div>
  ${save.tank.length?save.tank.map((f,i)=>`<div class="row"><div class="grow">
   <b>${esc(f.name)} — ${f.lb} lb · ${f.inch} in</b>
   <small>fed ${f.fed}x · growth ${Math.min(100,Math.round((f.grow||0)*100))}% to next 0.1 lb</small>
   <div class="qbar"><i style="width:${Math.min(100,(f.grow||0)*100)}%"></i></div></div>
   <button class="ghost" data-sell="${i}">SELL ${Math.round(f.lb*9)}c</button>
   <button class="ghost" data-free="${i}">RELEASE</button></div>`).join('')
  :'<p class="note">Empty tank. Land a fish and keep it — it will live here, swim, eat, and grow.</p>'}`;
 tankSim={fish:save.tank.map((f,i)=>({f,x:120+((i*137)%660),y:140+((i*71)%340),
   vx:(i%2?1:-1)*(14+((i*29)%16)),ph:i*1.7})),pellets:[]};
 const feed=$('feedBtn');if(feed)feed.onclick=()=>{
  save.feeds++;sfx.feed();
  for(let i=0;i<14;i++)tankSim.pellets.push({x:60+Math.random()*520,y:64,vy:16+Math.random()*14});
  persist();sync()};
 body.querySelectorAll('[data-sell]').forEach(b=>b.onclick=()=>{
  const f=save.tank.splice(+b.dataset.sell,1)[0];save.coins+=Math.round(f.lb*9);
  persist();sfx.coin();sync();renderTank(body)});
 body.querySelectorAll('[data-free]').forEach(b=>b.onclick=()=>{
  save.tank.splice(+b.dataset.free,1);save.released++;persist();sync();renderTank(body)})}
function stepTank(dt,t){const c=$('tankCanvas');if(!c){tankSim=null;return}
 const x=c.getContext('2d'),W2=c.width,H2=c.height;
 /* room: wall, floor, stand, glass */
 /* B modern artwork: dark gallery wall, LED glow, rimless glass */
 const wall=x.createLinearGradient(0,0,0,H2);wall.addColorStop(0,'#10181d');wall.addColorStop(1,'#1d2b2e');
 x.fillStyle=wall;x.fillRect(0,0,W2,H2);
 x.fillStyle='rgba(121,201,0,.16)';x.fillRect(0,34,W2,3);
 x.fillStyle='#0a0f12';x.fillRect(0,H2*.93,W2,H2*.07);
 x.fillStyle='#31454e';x.fillRect(0,0,W2,H2*.72);
 x.fillStyle='#4a3a28';x.fillRect(0,H2*.86,W2,H2*.14);
 x.fillStyle='#5d4a33';x.fillRect(W2*.06,H2*.80,W2*.88,H2*.07);
 x.fillStyle='#ffe9b0';x.beginPath();x.arc(W2*.5,26,13,0,7);x.fill();
 x.fillStyle='rgba(255,233,176,.14)';x.beginPath();
 x.moveTo(W2*.5,30);x.lineTo(W2*.14,H2*.8);x.lineTo(W2*.86,H2*.8);x.closePath();x.fill();
 const tx=W2*.025,ty=H2*.07,tw=W2*.95,th=H2*.82; /* C: tank WAY bigger */
 const tankBg=window.SW_BLENDER?artImg('tankscene',window.SW_BLENDER.tank):null;
 if(tankBg){drawCover(x,tankBg,0,0,W2,H2);
  tankSim.pellets=tankSim.pellets.filter(p=>p.y<H2*.80);
  for(const p of tankSim.pellets){p.y+=p.vy*dt;p.x+=Math.sin(t*3+p.y)*8*dt;
   x.fillStyle='#d9a441';x.beginPath();x.arc(p.x,p.y,3.4,0,7);x.fill()}
  for(const s of tankSim.fish){
   let target=null,bd=1e9;
   for(const p of tankSim.pellets){const d=(p.x-s.x)**2+(p.y-s.y)**2;if(d<bd){bd=d;target=p}}
   if(target&&bd<26*26){tankSim.pellets.splice(tankSim.pellets.indexOf(target),1);
    s.f.fed++;const rate=gearStat('food')?2:1;s.f.grow=(s.f.grow||0)+.16*rate;
    if(s.f.grow>=1){s.f.grow-=1;s.f.lb=+(s.f.lb+.1).toFixed(1);
     s.f.inch=Math.max(s.f.inch,Math.round(9+Math.cbrt(s.f.lb)*6.4));
     msg(`${s.f.name} grew to ${s.f.lb} lb in the tank.`,3);maybeBreed(s.f)}persist()}
   else if(target){s.vx+=Math.sign(target.x-s.x)*60*dt;s.y+=(target.y-s.y)*dt*1.4}
   s.x+=s.vx*dt;s.y+=Math.sin(t*1.8+s.ph)*9*dt;s.vx=Math.max(-46,Math.min(46,s.vx));
   if(s.x<W2*.14){s.x=W2*.14;s.vx=Math.abs(s.vx)||18}
   if(s.x>W2*.86){s.x=W2*.86;s.vx=-Math.abs(s.vx)||-18}
   s.y=Math.max(H2*.24,Math.min(H2*.72,s.y));
   const lenPx=Math.min(135,42+Math.cbrt(s.f.lb)*30);
   drawFish(x,s.x,s.y,lenPx,specByName(s.f.name),t*5+s.ph,s.vx>=0?1:-1)}
  x.fillStyle='rgba(255,255,255,.06)';x.beginPath();
  x.moveTo(W2*.16,H2*.16);x.lineTo(W2*.34,H2*.16);x.lineTo(W2*.20,H2*.80);x.lineTo(W2*.08,H2*.80);
  x.closePath();x.fill();return}
 const wg=x.createLinearGradient(0,ty,0,ty+th);
 wg.addColorStop(0,'#2e7d96');wg.addColorStop(1,'#123c52');
 x.fillStyle=wg;x.fillRect(tx,ty,tw,th);
 /* gravel + plants + bubbles */
 x.fillStyle='#8a7a5c';x.beginPath();x.moveTo(tx,ty+th);
 for(let px=0;px<=tw;px+=32)x.lineTo(tx+px,ty+th-10-Math.abs(Math.sin(px*.05))*9);
 x.lineTo(tx+tw,ty+th);x.closePath();x.fill();
 x.strokeStyle='#3f9e5f';x.lineWidth=4;
 for(let i=0;i<6;i++){const px=tx+30+i*(tw-60)/5;x.beginPath();x.moveTo(px,ty+th-8);
  x.quadraticCurveTo(px+Math.sin(t*1.6+i)*10,ty+th*.55,px+Math.sin(t*1.6+i+1)*16,ty+th*.34);x.stroke()}
 x.fillStyle='rgba(255,255,255,.5)';
 for(let i=0;i<16;i++){const bx=tx+((i*89)%tw),by=ty+th-((t*26+i*47)%(th-16));
  x.beginPath();x.arc(bx,by,2+(i%3),0,7);x.fill()}
 x.fillStyle='#3a4448';for(let i=0;i<9;i++){const rx=tx+40+i*(tw-80)/8,ry=ty+th-18-((i*37)%26);
  x.beginPath();x.ellipse(rx,ry,34+((i*23)%22),16+((i*17)%10),0,0,7);x.fill()}
 x.fillStyle='rgba(160,230,255,.10)';x.fillRect(tx,ty,tw,10);
 /* pellets sink; nearest fish eats, grows */
 tankSim.pellets=tankSim.pellets.filter(p=>p.y<ty+th-12);
 for(const p of tankSim.pellets){p.y+=p.vy*dt;p.x+=Math.sin(t*3+p.y)*8*dt;
  x.fillStyle='#d9a441';x.beginPath();x.arc(p.x,p.y,3.4,0,7);x.fill()}
 for(const s of tankSim.fish){
  let target=null,bd=1e9;
  for(const p of tankSim.pellets){const d=(p.x-s.x)**2+(p.y-s.y)**2;if(d<bd){bd=d;target=p}}
  if(target&&bd<26*26){tankSim.pellets.splice(tankSim.pellets.indexOf(target),1);
   s.f.fed++;const rate=gearStat('food')?2:1;
   s.f.grow=(s.f.grow||0)+.16*rate;
   if(s.f.grow>=1){s.f.grow-=1;s.f.lb=+(s.f.lb+.1).toFixed(1);
    s.f.inch=Math.max(s.f.inch,Math.round(9+Math.cbrt(s.f.lb)*6.4));
    msg(`${s.f.name} grew to ${s.f.lb} lb in the tank.`,3);maybeBreed(s.f)}
   persist()}
  else if(target){s.vx+=Math.sign(target.x-s.x)*60*dt;s.y+=(target.y-s.y)*dt*1.4}
  s.x+=s.vx*dt;s.y+=Math.sin(t*1.8+s.ph)*9*dt;
  s.vx=Math.max(-46,Math.min(46,s.vx));
  if(s.x<tx+50){s.x=tx+50;s.vx=Math.abs(s.vx)||18}
  if(s.x>tx+tw-50){s.x=tx+tw-50;s.vx=-Math.abs(s.vx)||-18}
  s.y=Math.max(ty+34,Math.min(ty+th-40,s.y));
  const lenPx=Math.min(150,46+Math.cbrt(s.f.lb)*34); /* fish proportionally smaller in big tank */
  drawFish(x,s.x,s.y,lenPx,specByName(s.f.name),t*5+s.ph,s.vx>=0?1:-1)}
 /* glass shine + frame */
 x.fillStyle='rgba(255,255,255,.07)';x.beginPath();
 x.moveTo(tx+tw*.12,ty);x.lineTo(tx+tw*.34,ty);x.lineTo(tx+tw*.16,ty+th);x.lineTo(tx+tw*.02,ty+th);
 x.closePath();x.fill();
 x.strokeStyle='#10181c';x.lineWidth=7;x.strokeRect(tx,ty,tw,th);
 x.fillStyle='#eef7e8';x.font='800 13px system-ui';x.textAlign='left';
 x.fillText('STILLWATER TANK ROOM — MODERN',tx+4,ty-10)}
function maybeBreed(f){const mates=save.tank.filter(o=>o!==f&&o.name===f.name&&o.fed>=4);
 if(mates.length&&f.fed>=4&&save.tank.length<save.tankCap&&Math.random()<.5){
  save.tank.push({name:f.name,lb:.2,inch:6,fed:0,grow:0});save.bred++;persist();
  msg(`A ${f.name} fry appeared in the tank!`,4);sfx.quest();
  if(panel==='tank')renderTank($('panelBody'))}}

function renderShop(body){$('panelTitle').textContent='Fly Shop';
 const tabs=['Flies','Rods','Reels','Lines','Extras'];
 body.innerHTML=((window.SW_BLENDER||window.SW_ART)?`<img class="hero-art" alt="Fly shop interior" src="${window.SW_BLENDER?window.SW_BLENDER.shop:window.SW_ART.shop}">`:'')+`<div class="tabs">${tabs.map(tb=>
  `<button data-tab="${tb}" class="${shopTab===tb?'sel':''}">${tb.toUpperCase()}</button>`).join('')}</div>
  <p class="note">Wallet: <b>${save.coins} coins</b>. Gear is game gear — stats apply in Stillwater only.</p>`+
  (shopTab==='Flies'?FLIES.map(f=>{const owned=save.ownedFlies.includes(f.id);
   return `<div class="row"><div class="grow"><b>${f.name}</b>
    <small>${f.sub} · best: ${f.best}</small></div>
    ${owned?`<button class="ghost" data-tie="${f.id}">${save.fly===f.id?'TIED ON':'TIE ON'}</button>`
     :`<button data-buyfly="${f.id}" ${save.coins<f.price?'disabled':''}>${f.price}c</button>`}</div>`}).join('')
  :SHOP.filter(g=>g.cat===shopTab).map(g=>{const owned=save.gear.includes(g.id);
   return `<div class="row"><div class="grow"><b>${g.brand} ${g.name}</b>
    <small>${g.desc}</small></div>
    ${owned?'<button class="ghost" disabled>OWNED</button>'
     :`<button data-buygear="${g.id}" ${save.coins<g.price?'disabled':''}>${g.price}c</button>`}</div>`}).join(''));
 body.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{shopTab=b.dataset.tab;sfx.click();renderShop(body)});
 body.querySelectorAll('[data-buyfly]').forEach(b=>b.onclick=()=>{
  const f=FLIES.find(x=>x.id===b.dataset.buyfly);
  if(save.coins<f.price)return;save.coins-=f.price;save.ownedFlies.push(f.id);save.fly=f.id;
  persist();sfx.coin();buildFlies();sync();renderShop(body)});
 body.querySelectorAll('[data-tie]').forEach(b=>b.onclick=()=>{
  save.fly=b.dataset.tie;persist();sfx.click();sync();renderShop(body)});
 body.querySelectorAll('[data-buygear]').forEach(b=>b.onclick=()=>{
  const g=SHOP.find(x=>x.id===b.dataset.buygear);
  if(save.coins<g.price)return;save.coins-=g.price;save.gear.push(g.id);
  if(g.stat==='tank')save.tankCap+=g.amt;
  persist();sfx.coin();sync();renderShop(body)})}

function renderSpots(body){$('panelTitle').textContent='Spots';
 const lv=levelFor(save.xp);
 body.innerHTML='<h3>DESTINATIONS</h3>'+LOCATIONS.map(l=>{
  const here=save.loc===l.id&&!pinSpot,locked=lv<l.level;
  return `<div class="row">${window.SW_ART?`<img class="spot-art" alt="" src="${window.SW_ART.bg[l.scene]}">`:''}<div class="grow"><b>${l.name}</b>
   <small>${l.sub}${locked?` · unlocks at LV ${l.level}`:''}</small></div>
   ${here?'<button class="ghost" disabled>FISHING HERE</button>'
    :`<button data-go="${l.id}" ${locked||save.coins<l.travel?'disabled':''}>${l.travel?`TRAVEL ${l.travel}c`:'GO'}</button>`}</div>`}).join('')+
  '<h3>YOUR PINS BECOME SPOTS</h3>'+
  (pinSpots.length?pinSpots.map(p=>`<div class="row"><div class="grow"><b>${esc(p.name)}</b>
    <small>${esc(p.sub)}</small></div>
    ${pinSpot&&pinSpot.id===p.id?'<button class="ghost" disabled>FISHING HERE</button>'
     :`<button data-pin="${esc(p.id)}">FISH IT</button>`}</div>`).join('')
   :`<p class="note">No pins found on this device yet. Import your personal or wishlist
     pins in Fish-OS Maps and they show up here as fishable spots — names only,
     coordinates never leave your account.</p>`);
 body.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{
  const l=LOCATIONS.find(x=>x.id===b.dataset.go);
  if(save.coins<l.travel||levelFor(save.xp)<l.level)return;
  save.coins-=l.travel;save.loc=l.id;pinSpot=null;
  if(!save.places.includes(l.id))save.places.push(l.id);
  state='aim';setAction('HOLD TO CAST');persist();sfx.coin();sync();closePanel();
  msg(`${l.name}. ${l.sub}. Pick a fly and cast forward.`,4)});
 body.querySelectorAll('[data-pin]').forEach(b=>b.onclick=()=>{
  pinSpot=pinSpots.find(p=>p.id===b.dataset.pin);if(!pinSpot)return;
  save.loc='pyramid';state='aim';setAction('HOLD TO CAST');persist();sync();closePanel();
  msg(`Fishing your pin: ${pinSpot.name}.`,4)})}

function renderQuests(body){$('panelTitle').textContent='Quests';
 body.innerHTML=QUESTS.map(q=>{const p=questProgress(q,save),done=save.quests[q.id],ready=p>=q.goal&&!done;
  return `<div class="row"><div class="grow"><b>${q.name}</b>
   <small>${q.desc} · ${p}/${q.goal} · reward ${q.xp} XP + ${q.coins}c</small>
   <div class="qbar"><i style="width:${100*p/q.goal}%"></i></div></div>
   ${done?'<button class="ghost" disabled>DONE</button>'
    :`<button data-claim="${q.id}" ${ready?'':'disabled'}>CLAIM</button>`}</div>`}).join('')+
  `<p class="note">Lifetime: ${save.caught} landed · ${save.released} released · best ${save.pb} lb · LV ${levelFor(save.xp)}</p>`;
 body.querySelectorAll('[data-claim]').forEach(b=>b.onclick=()=>{
  const q=QUESTS.find(x=>x.id===b.dataset.claim);
  if(save.quests[q.id]||questProgress(q,save)<q.goal)return;
  save.quests[q.id]=true;save.xp+=q.xp;save.coins+=q.coins;
  persist();sfx.quest();sync();renderQuests(body)})}

function renderPause(body){$('panelTitle').textContent='Menu';
 body.innerHTML=`
  <div class="row"><div class="grow"><b>Sound</b><small>Synth splashes, reel clicks, coin chimes</small></div>
   <button id="pSound">${save.sound?'ON':'OFF'}</button></div>
  <div class="row"><div class="grow"><b>How to play</b><small>Techniques, tension, tank, controller</small></div>
   <button id="pHow" class="ghost">OPEN</button></div>
  <div class="row"><div class="grow"><b>Save</b><small>Autosaves on this device after every catch, buy, and feed.</small></div>
   <button id="pSave" class="ghost">SAVE NOW</button></div>
  <div class="row"><div class="grow"><b>New game</b><small>Wipes coins, XP, tank, gear, and quests on this device.</small></div>
   <button id="pReset" class="danger">RESET</button></div>`;
 $('pSound').onclick=()=>{save.sound=!save.sound;persist();sync();renderPause(body)};
 $('pHow').onclick=()=>{panel='how';renderPanel()};
 $('pSave').onclick=()=>{persist();sfx.coin();msg('Saved.',2)};
 $('pReset').onclick=()=>{if($('pReset').dataset.arm){localStorage.removeItem(SAVE_KEY);
   save=defaultSave();pinSpot=null;persist();buildFlies();sync();closePanel();showMenu()}
  else{$('pReset').dataset.arm='1';$('pReset').textContent='TAP AGAIN TO WIPE'}}}
function renderHow(body){$('panelTitle').textContent='How to Play';
 body.innerHTML=`
  <h3>CAST FORWARD</h3><p>Aim with touch, mouse, arrow keys, or left stick.
  Hold <b>CAST</b> (Space / <i class="xb a">A</i>), release in the gold zone to send the fly forward.</p>
  <h3>THE FLY DICTATES THE TECHNIQUE</h3>
  <p><b>Streamer</b> — hold to strip, pause on release; they eat on the pause.<br>
  <b>Midge / crab</b> — dead-drift under the bobber; tap SET when it dips.<br>
  <b>Dry fly</b> — dead drift on top; tap SET when the fish sips it.<br>
  <b>Nymph / intruder</b> — tight-line swing; tap SET when the rod tip ticks.<br>
  <b>Popper</b> — tap to pop, pause, tap SET on the blowup.</p>
  <h3>THE FIGHT</h3><p>Hold to reel and watch the line run through the guides.
  Keep tension in the green — ease off when it spikes or you will break off.</p>
  <h3>TANK, SHOP, SPOTS, QUESTS</h3><p>Kept fish live in the tank room: feed them,
  they grow, pairs may breed. Coins buy flies and branded gear. Level up to unlock
  new water. Your imported Fish-OS pins become fishable spots.</p>
  <h3>WEATHER + TIME</h3><p>Dawn, dusk, and overcast fish best. Bright midday is tough.
  Wind helps streamers and hurts dries. The clock always runs.</p>
  <h3>XBOX CONTROLLER</h3><p><i class="xb a">A</i> cast / set / reel ·
  <i class="xb x">X</i> change fly · <i class="xb y">Y</i> tank ·
  <i class="xb b">B</i> back · LB/RB cycle flies · Start menu · stick aims.</p>`}

/* ----- pins -> spots: same-origin local data + host postMessage ----- */
function loadPinSpots(){
 const found=[];
 try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);
  if(!k||!/pin/i.test(k)||k===SAVE_KEY)continue;
  try{const v=JSON.parse(localStorage.getItem(k));
   const list=Array.isArray(v)?v:(v&&(v.pins||v.personal||v.wishlist))||null;
   if(list)found.push(...spotsFromPins(list))}catch(e){}}}catch(e){}
 const seen=new Set();pinSpots=found.filter(p=>!seen.has(p.id)&&seen.add(p.id)).slice(0,60)}
addEventListener('message',e=>{const d=e.data;
 if(d&&d.type==='stillwater-spots'&&Array.isArray(d.spots)){
  pinSpots=spotsFromPins(d.spots);if(panel==='spots')renderPanel()}});

/* ----- start menu (fixed: every button works, A starts) ----- */
function showMenu(){state='menu';$('startMenu').hidden=false;
 $('continueBtn').textContent=save.caught||save.xp?'CONTINUE':'START FISHING';
 $('menuFoot').textContent=save.caught?
  `LV ${levelFor(save.xp)} · ${save.caught} landed · best ${save.pb} lb · ${save.tank.length} in the tank. Touch, Space, or Xbox A.`
  :'Touch, mouse, keyboard (Space / arrows), or Xbox controller.'}
function startGame(fresh){if(fresh){save=defaultSave();pinSpot=null;persist();buildFlies()}
 $('startMenu').hidden=true;state='aim';setAction('HOLD TO CAST');sfx.click();sync();
 msg(`${loc().name}. Pick a fly, hold CAST, release in the gold.`,4)}
$('continueBtn').onclick=()=>startGame(false);
$('newBtn').onclick=()=>{if(save.caught&&!$('newBtn').dataset.arm){
  $('newBtn').dataset.arm='1';$('newBtn').textContent='WIPE SAVE + START NEW?';return}
 $('newBtn').dataset.arm='';$('newBtn').textContent='NEW GAME';startGame(true)};
$('howBtn').onclick=()=>{openPanel('how')};

/* ----- main loop ----- */
let last=performance.now();
function tick(now){if(document.hidden){last=now;requestAnimationFrame(tick);return}const dt=Math.min(.05,(now-last)/1000);last=now;const t=now/1000;
 pollPad();
 if(state!=='menu'&&!panel)step(dt,t);
 else if(tankSim)stepTank(dt,t);
 if(catchAnim)step(0,t);
 draw(t);requestAnimationFrame(tick)}
resize();buildFlies();loadPinSpots();sync();showMenu();requestAnimationFrame(tick);
/* QA hook: ?qa=fight|shop|tank|spots|loc:<id> renders that state for screenshots */
try{const qa=new URLSearchParams(location.search).get('qa');
 if(qa){$('startMenu').hidden=true;state='aim';sync();
  if(qa.startsWith('loc:')){save.loc=qa.slice(4);sync()}
  if(qa==='fight'){dist=55;hookup();tension=78;rodBend=.85}
  if(['shop','tank','spots'].includes(qa))openPanel(qa)}}catch(e){}
}
