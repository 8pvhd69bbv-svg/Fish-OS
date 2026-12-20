// Stillwater PixiJS graphics layer (V1.115, Austin Dec 20 2026).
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
   /* V1.115: real fish art is canvas sprite; Pixi keeps wake/splash only */
  }
  splash=splash.filter(d=>d.l>0);
  for(const d of splash){d.l-=.022;d.x+=d.vx/60;d.y+=d.vy/60;d.vy+=9;
   fx.circle(d.x,d.y,2.4).fill({color:0xffffff,alpha:.85*d.l});}
  rod.clear(); /* V1.115 canvas rod is the one rod; Pixi = water/fx only */
 });
}catch(e){window.__SW_PIXI_OK=false;console.warn('Pixi layer off, canvas game continues',e)}
