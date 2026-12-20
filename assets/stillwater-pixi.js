// Stillwater PixiJS graphics layer (V1.113, Austin Dec 20 2026).
// PixiJS 8.24 vendored locally (MIT, assets/vendor/PIXI-LICENSE.txt), no CDN.
// Canvas game keeps all features/logic; Pixi adds parallax mist, water
// sparkle, splash particles, fight fish wake/jump, and a glowing loaded-rod
// arc that bends with tension. If WebGL/Pixi fails, canvas game runs alone.
import * as PIXI from './vendor/pixi.min.mjs';
const host=document.getElementById('game');
try{
 const app=new PIXI.Application();
 await app.init({resizeTo:host,backgroundAlpha:0,antialias:true,preference:'webgl'});
 app.canvas.id='pixiScene';app.canvas.setAttribute('aria-hidden','true');
 host.insertBefore(app.canvas,host.children[1]||null);
 const mist=new PIXI.Graphics(),spark=new PIXI.Graphics(),fx=new PIXI.Graphics(),rod=new PIXI.Graphics();
 app.stage.addChild(mist,spark,fx,rod);
 const drops=Array.from({length:90},(_,i)=>({x:Math.random(),y:Math.random(),s:.4+Math.random(),p:i*1.7}));
 let splash=[];
 window.__SW_PIXI_OK=true;
 app.ticker.add(()=>{
  const t=performance.now()/1000,W=app.screen.width,H=app.screen.height;
  const S=window.__SW||{state:'menu',tension:0,rodBend:0,power:0};
  mist.clear();spark.clear();fx.clear();rod.clear();
  // parallax mist bands drifting at three depths
  for(let i=0;i<3;i++){const y=H*(.34+i*.09)+Math.sin(t*.25+i)*6;
   mist.ellipse(((t*(6+i*5))%(W+420))-210,y,W*.42,16+i*8).fill({color:0xeaf4ee,alpha:.05+i*.025});}
  // water sparkle particles
  for(const d of drops){const x=((d.x+t*.008*d.s)%1)*W,y=H*.46+((d.y+t*.012*d.s)%1)*H*.5;
   spark.circle(x,y,1+d.s*1.6).fill({color:0xffffff,alpha:.10+.18*Math.abs(Math.sin(t*2+d.p))});}
  // fight: wake rings, splash particles, jumping fish silhouette
  if(S.state==='fight'){
   const fxX=W*(.5+Math.sin(t*1.7)*.16),fy=H*.62;
   for(let i=0;i<3;i++){const p=((t*.9+i/3)%1);
    fx.ellipse(fxX,fy+8,20+p*90,5+p*18).stroke({color:0xffffff,width:2,alpha:.45*(1-p)});}
   if(Math.random()<.5)splash.push({x:fxX+(Math.random()-.5)*70,y:fy,vx:(Math.random()-.5)*90,vy:-90-Math.random()*130,l:1});
   const jump=Math.max(0,Math.sin(t*2.2)); 
   if(jump>.55){const jy=fy-(jump-.55)*H*.55,dir=Math.cos(t*1.7)>=0?1:-1;
    fx.ellipse(fxX,jy,54,15).fill({color:0x2c4a3a,alpha:.85});
    fx.poly([fxX-dir*50,jy,fxX-dir*78,jy-16,fxX-dir*78,jy+16]).fill({color:0x2c4a3a,alpha:.85});
    fx.circle(fxX+dir*38,jy-4,3).fill({color:0xffffff,alpha:.9});}
  }
  splash=splash.filter(d=>d.l>0);
  for(const d of splash){d.l-=.022;d.x+=d.vx/60;d.y+=d.vy/60;d.vy+=9;
   fx.circle(d.x,d.y,2.4).fill({color:0xffffff,alpha:.85*d.l});}
  // loaded rod: segmented blank, bend grows with rodBend/tension.
  // Same butt/angle family as canvas rodGeometry so layers register.
  const bend=Math.min(1.25,(S.rodBend||0)+(S.state==='fight'?(S.tension||0)/260:0));
  const butt={x:W*.86,y:H*1.02},len=Math.min(W,H)*1.02;
  const ang=-2.25+(S.state==='charge'?(S.power||0)/100*.55:0)-bend*.38+Math.sin(t*1.3)*.008;
  const tip={x:butt.x+Math.cos(ang)*len,y:butt.y+Math.sin(ang)*len};
  const bendAmt=bend*len*.34;
  const mid={x:(butt.x+tip.x)/2+Math.cos(ang+1.35)*bendAmt,y:(butt.y+tip.y)/2+Math.sin(ang+1.35)*bendAmt};
  const pts=[];for(let i=0;i<=24;i++){const u=i/24;
   pts.push({x:(1-u)*(1-u)*butt.x+2*(1-u)*u*mid.x+u*u*tip.x,
             y:(1-u)*(1-u)*butt.y+2*(1-u)*u*mid.y+u*u*tip.y});}
  const loadColor=(S.tension||0)>92?0xff5a3c:(S.tension||0)>62?0xffc93c:0x9fe870;
  rod.moveTo(pts[0].x,pts[0].y);for(const p of pts)rod.lineTo(p.x,p.y);
  rod.stroke({color:0x14261c,width:9,alpha:.55,cap:'round'});
  rod.moveTo(pts[3].x,pts[3].y);for(let i=3;i<pts.length;i++)rod.lineTo(pts[i].x,pts[i].y);
  rod.stroke({color:loadColor,width:2.6,alpha:.35+bend*.5,cap:'round'});
  // guides glint
  for(const u of [.3,.46,.6,.72,.82,.9,.96]){const p=pts[Math.round(u*24)];
   rod.circle(p.x,p.y+6,4.6).stroke({color:0xe8f2ec,width:1.6,alpha:.8});}
 });
}catch(e){window.__SW_PIXI_OK=false;console.warn('Pixi layer off, canvas game continues',e)}
