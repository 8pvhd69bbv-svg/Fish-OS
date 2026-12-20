/* Pull-to-refresh (Austin Dec 19, 2026): at very top of #main, pull down
   past threshold, release -> check for SW update, then reload. Standard
   pull-DOWN gesture. No-op mid-scroll, in game, or on form fields. */
(function(){
  var startY=null,pulling=false,THRESH=84;
  function main(){return document.getElementById('main')}
  function indicator(){
    var el=document.getElementById('fishos-ptr');
    if(!el){el=document.createElement('div');el.id='fishos-ptr';
      el.textContent='Pull to refresh';document.body.appendChild(el)}
    return el;
  }
  document.addEventListener('touchstart',function(e){
    var m=main();if(!m||m.scrollTop>0)return;
    if(e.target.closest&&e.target.closest('input,textarea,select,canvas,#stillwater-game'))return;
    startY=e.touches[0].clientY;pulling=false;
  },{passive:true});
  document.addEventListener('touchmove',function(e){
    if(startY===null)return;var m=main();if(!m||m.scrollTop>0){startY=null;return}
    var dy=e.touches[0].clientY-startY;
    if(dy>24){pulling=true;var el=indicator();
      el.textContent=dy>=THRESH?'Release to refresh':'Pull to refresh';
      el.classList.add('show');}
  },{passive:true});
  document.addEventListener('touchend',function(e){
    var el=document.getElementById('fishos-ptr');
    var dy=startY===null?0:(e.changedTouches[0].clientY-startY);
    startY=null;
    if(pulling&&dy>=THRESH){
      if(el)el.textContent='Refreshing…';
      var done=function(){location.reload()};
      if('serviceWorker' in navigator){
        navigator.serviceWorker.getRegistration()
          .then(function(r){return r?r.update():null})
          .then(done,done);
        setTimeout(done,2500);
      }else done();
    }else if(el)el.classList.remove('show');
    pulling=false;
  },{passive:true});
  window.FishOSPullRefresh={threshold:THRESH};
})();
