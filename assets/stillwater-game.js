'use strict';
/* Stillwater Pyramid one-spot prototype — first-person, no timer. */
const FLIES=[{name:'Tui Chub',sub:'streamer · deep',bite:.75},{name:'Midge',sub:'under indicator',bite:.6},{name:'Beetle',sub:'surface',bite:.5}];
const SPECIES=[
 {name:'Lahontan Cutthroat',w:.82,min:2,max:14,color:'#c98a4b',xp:30,coins:24},
 {name:'Rainbow Trout',w:.12,min:1,max:5,color:'#7fb069',xp:18,coins:14},
 {name:'Smallmouth Bass',w:.06,min:.8,max:4,color:'#5a7d4f',xp:16,coins:12}];
function pickSpecies(r=Math.random()){let a=0;for(const s of SPECIES){a+=s.w;if(r<a)return s}return SPECIES[0]}
function fishSize(s,r=Math.random()){const lb=+(s.min+Math.pow(r,1.7)*(s.max-s.min)).toFixed(1);const inch=Math.round(12+Math.cbrt(lb)*7);return{lb,inch}}
function rewards(s,lb,kept){const m=1+lb/6;return{xp:Math.round(s.xp*m*(kept?.7:1)),coins:Math.round(s.coins*m*(kept?.5:1))}}
function tensionStep(t,reeling,run,dt){t+=(reeling?34:-26)*dt+run*dt;return Math.max(0,Math.min(120,t))}
if(typeof module!=='undefined')module.exports={FLIES,SPECIES,pickSpecies,fishSize,rewards,tensionStep};
if(typeof document==='undefined'){/* node test import */}else{
const $=id=>document.getElementById(id),cv=$('scene'),ctx=cv.getContext('2d');
let W,H,DPR;function resize(){DPR=Math.min(2,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*DPR;cv.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0)}addEventListener('resize',resize);
let save=JSON.parse(localStorage.getItem('stillwater-pyramid')||'{"coins":0,"xp":0,"tank":[],"pb":0}');
const persist=()=>localStorage.setItem('stillwater-pyramid',JSON.stringify(save));
let state='aim',power=0,dir=1,fly=0,castT=0,dist=0,fish=null,tension=45,stam=100,holding=false,aimX=.5,clockMin=372,ripples=[];
const fliesEl=$('flies');FLIES.forEach((f,i)=>{const b=document.createElement('button');b.innerHTML=`${f.name}<small>${f.sub}</small>`;b.onclick=()=>{if(state==='aim'){fly=i;sync()}};fliesEl.appendChild(b)});
function sync(){$('coins').textContent=save.coins;$('xp').textContent=save.xp;$('level').textContent=1+Math.floor(save.xp/200);$('tankCount').textContent=save.tank.length;[...fliesEl.children].forEach((b,i)=>b.classList.toggle('sel',i===fly))}
function msg(t){$('msg').textContent=t}
function setAction(t){$('action').textContent=t}
const act=$('action');
function press(e){e.preventDefault();holding=true;
 if(state==='aim'){state='charge';power=0;dir=1;$('powerWrap').hidden=false;msg('Release in the gold…')}
 else if(state==='drift'){state='strip';msg('Stripping… watch for the grab')}
 else if(state==='fight'){msg('Reeling — keep tension in green')}
}
function release(e){e.preventDefault();if(!holding)return;holding=false;
 if(state==='charge'){state='cast';castT=0;dist=18+power*.55;$('powerWrap').hidden=true;msg(`Cast ${Math.round(dist)} ft — let it sink`);setAction('HOLD TO STRIP')}
 else if(state==='strip'){state='drift';msg('Dead drift…')}
}
act.addEventListener('pointerdown',press);addEventListener('pointerup',release);act.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointermove',e=>{if(state==='aim')aimX=e.clientX/W});
addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat)press(e)});addEventListener('keyup',e=>{if(e.code==='Space')release(e)});
function hookup(){const s=pickSpecies(),z=fishSize(s);fish={s,...z,x:aimX,y:.52};stam=55+z.lb*7;tension=45;state='fight';$('tensionWrap').hidden=false;setAction('HOLD TO REEL');msg(`HOOKUP! ${s.name} — hold to reel, ease off on runs`)}
function landed(){state='landed';$('tensionWrap').hidden=true;const pb=fish.lb>save.pb;if(pb)save.pb=fish.lb;
 const c=$('catchCard');c.hidden=false;
 c.innerHTML=`<div class="big">🐟</div><h2>${fish.s.name}</h2><p><b>${fish.lb} lb</b> · ${fish.inch} in ${pb?'· ★ PERSONAL BEST':''}</p><p>Keep for the tank, or release for full XP + coins.</p><button class="keep" id="keepBtn">KEEP IN TANK</button><button class="release" id="relBtn">RELEASE</button>`;
 $('keepBtn').onclick=()=>finish(true);$('relBtn').onclick=()=>finish(false);setAction('—')}
function finish(kept){const r=rewards(fish.s,fish.lb,kept);save.xp+=r.xp;save.coins+=r.coins;
 if(kept){save.tank.push({name:fish.s.name,lb:fish.lb,inch:fish.inch,fed:0});save.tank.sort((a,b)=>b.lb-a.lb);save.tank=save.tank.slice(0,8)}
 persist();$('catchCard').hidden=true;fish=null;state='aim';setAction('HOLD TO CAST');msg(kept?`Tanked! +${r.xp} XP +${r.coins} coins`:`Released strong. +${r.xp} XP +${r.coins} coins`);sync()}
$('tankBtn').onclick=()=>{const c=$('tankCard');c.hidden=!c.hidden;
 c.innerHTML=`<h2>🏆 Trophy Tank</h2>${save.tank.length?'<ul>'+save.tank.map((f,i)=>`<li>${f.name} — ${f.lb} lb · ${f.inch} in <button data-feed="${i}">FEED</button></li>`).join('')+'</ul>':'<p>Empty. Land a cutty and keep it.</p>'}<button class="release" onclick="document.getElementById('tankCard').hidden=true">CLOSE</button>`;
 c.querySelectorAll('[data-feed]').forEach(b=>b.onclick=()=>{const f=save.tank[+b.dataset.feed];f.fed++;if(f.fed%3===0)f.lb=+(f.lb+.1).toFixed(1);persist();$('tankBtn').click();$('tankBtn').click()})};
let last=performance.now();
function tick(now){const dt=Math.min(.05,(now-last)/1000);last=now;clockMin+=dt*.5;
 const hh=String(Math.floor(clockMin/60)%24).padStart(2,'0'),mm=String(Math.floor(clockMin%60)).padStart(2,'0');$('clock').textContent=`${hh}:${mm} · calm · ladder`;
 if(state==='charge'){power+=dir*95*dt;if(power>100){power=100;dir=-1}if(power<0){power=0;dir=1}$('powerFill').style.height=power+'%'}
 if(state==='cast'){castT+=dt;if(castT>1.1){state='drift';msg('Sunk. Hold to strip, release to drift')}}
 if(state==='drift'||state==='strip'){const p=FLIES[fly].bite*(state==='strip'?.16:.07)*dt;if(Math.random()<p)hookup();
   else if(Math.random()<dt*.05){state='aim';setAction('HOLD TO CAST');msg('No grab. Cast again — try another fly')}}
 if(state==='fight'&&fish){const run=Math.sin(now/700)*22+(Math.random()<dt*.5?38:0);
   tension=tensionStep(tension,holding,run,dt);$('tensionFill').style.width=Math.min(100,tension)+'%';
   if(holding&&tension<92)stam-=dt*(7+fish.lb);
   if(tension>=112){state='aim';fish=null;$('tensionWrap').hidden=true;setAction('HOLD TO CAST');msg('💥 Broke off! Ease off when tension spikes')}
   else if(stam<=0)landed()}
 draw(now/1000);requestAnimationFrame(tick)}
function draw(t){const sky=ctx.createLinearGradient(0,0,0,H*.55);sky.addColorStop(0,'#2b4a67');sky.addColorStop(.7,'#e8a56b');sky.addColorStop(1,'#ffd9a0');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H*.55);
 ctx.fillStyle='#ffe9b8';ctx.beginPath();ctx.arc(W*.72,H*.34,34,0,7);ctx.fill();
 ctx.fillStyle='#5b4a5e';ctx.beginPath();ctx.moveTo(0,H*.55);[0,.18,.34,.52,.68,.85,1].forEach((x,i)=>ctx.lineTo(W*x,H*(.55-[0,.16,.07,.2,.1,.15,0][i])));ctx.lineTo(W,H*.55);ctx.fill();
 const wat=ctx.createLinearGradient(0,H*.55,0,H);wat.addColorStop(0,'#7fa8a0');wat.addColorStop(.4,'#3d6b66');wat.addColorStop(1,'#173f3a');ctx.fillStyle=wat;ctx.fillRect(0,H*.55,W,H*.45);
 ctx.strokeStyle='#ffffff33';for(let i=0;i<26;i++){const y=H*.57+((i*37+t*14)%(H*.4));ctx.beginPath();ctx.moveTo((i*173)%W,y);ctx.lineTo((i*173)%W+36+((i*13)%50),y);ctx.stroke()}
 // tufa + ladder (left, first-person standing on it)
 ctx.fillStyle='#cbb99a';ctx.beginPath();ctx.ellipse(W*.1,H*.6,54,26,0,0,7);ctx.fill();ctx.beginPath();ctx.ellipse(W*.9,H*.58,70,22,0,0,7);ctx.fill();
 ctx.strokeStyle='#d7dde2';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(W*.2,H);ctx.lineTo(W*.24,H*.66);ctx.moveTo(W*.34,H);ctx.lineTo(W*.3,H*.66);ctx.stroke();ctx.lineWidth=5;
 for(let i=0;i<4;i++){const y=H*(.72+i*.08);ctx.beginPath();ctx.moveTo(W*(.235-i*.008),y);ctx.lineTo(W*(.305+i*.008),y);ctx.stroke()}
 // cruising fish shadows + rises
 for(let i=0;i<4;i++){const x=W*((.3+i*.17+Math.sin(t*.3+i)*.03)),y=H*(.63+i*.05);ctx.fillStyle='#0c2b26aa';ctx.beginPath();ctx.ellipse(x,y,26,7,0,0,7);ctx.fill();
  if(Math.sin(t*1.4+i*2)> .92){ctx.strokeStyle='#fff9';ctx.beginPath();ctx.ellipse(x,y,16+((t*30+i*9)%22),5,0,0,7);ctx.stroke()}}
 // fly + line
 const tipX=W*.78,tipY=H*.38;let fx=null,fy=null;
 if(state==='cast'){const p=Math.min(1,castT/1.1);fx=tipX+(W*aimX-tipX)*p;fy=tipY+(H*.66-tipY)*p-Math.sin(p*Math.PI)*H*.18}
 if(state==='drift'||state==='strip'){fx=W*aimX+Math.sin(t)*8;fy=H*.66+Math.cos(t*1.3)*4;ctx.strokeStyle='#fff8';ctx.beginPath();ctx.ellipse(fx,fy,14+((t*24)%18),4,0,0,7);ctx.stroke()}
 if(state==='fight'&&fish){fx=W*(.5+Math.sin(t*2.2)*.18);fy=H*.68+Math.sin(t*5)*6;
   ctx.fillStyle=fish.s.color;ctx.beginPath();ctx.ellipse(fx,fy,30+fish.lb*2,9+fish.lb,Math.sin(t*5)*.4,0,7);ctx.fill();
   ctx.beginPath();ctx.moveTo(fx-30-fish.lb*2,fy);ctx.lineTo(fx-48-fish.lb*2,fy-12);ctx.lineTo(fx-48-fish.lb*2,fy+12);ctx.fill()}
 if(fx!==null){ctx.strokeStyle='#f5f0d8';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(tipX,tipY);ctx.quadraticCurveTo((tipX+fx)/2,Math.min(tipY,fy)-30,fx,fy);ctx.stroke();
  ctx.fillStyle='#222';ctx.beginPath();ctx.arc(fx,fy,4,0,7);ctx.fill()}
 // rod + correctly seated reel, foreground right
 const bend=state==='fight'?Math.sin(t*5)*14+26:(state==='charge'?power*.22:0);
 ctx.strokeStyle='#3a2a1c';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(W*1.02,H*1.02);ctx.quadraticCurveTo(W*.9,H*.72,tipX+bend*.4,tipY+bend);ctx.stroke();
 ctx.strokeStyle='#6b4a2a';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(W*.97,H*.9);ctx.quadraticCurveTo(W*.88,H*.68,tipX+bend*.4,tipY+bend);ctx.stroke();
 const rx=W*.93,ry=H*.86;ctx.fillStyle='#c8ccd2';ctx.beginPath();ctx.arc(rx,ry,30,0,7);ctx.fill();ctx.fillStyle='#7d8590';ctx.beginPath();ctx.arc(rx,ry,19,0,7);ctx.fill();
 ctx.strokeStyle='#333';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(rx,ry);ctx.lineTo(rx+24,ry+20);ctx.stroke();ctx.fillStyle='#222';ctx.beginPath();ctx.arc(rx+27,ry+23,7,0,7);ctx.fill();
 ctx.fillStyle='#8a5a33';ctx.save();ctx.translate(W*.985,H*.96);ctx.rotate(-.7);ctx.fillRect(-14,-52,28,104);ctx.restore();
}
resize();sync();requestAnimationFrame(tick);

}
