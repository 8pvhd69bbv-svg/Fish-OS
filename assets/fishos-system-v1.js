/* Fish-OS system registry — SINGLE SOURCE (Dec 19, 2026).
   window.FishOS is the one namespace future code reads: version, tokens,
   icon registry (delegates to FishIconsA, the ONLY nav painter), routes.
   Do not add competing painters/layers; see docs/UPDATE_SYSTEM.md. */
(function(global){'use strict';
  var TOKENS={bg:'#070e0d',surface:'#101a12',lime:'#79c900',limeBright:'#c6f542',gold:'#e8b64c',text:'#eef5e4',muted:'#b7c9a4',danger:'#e5484d',touch:44,icon:22};
  function icons(){return global.FishIconsA||null;}
  var api={version:'V1.113',tokens:TOKENS,
    icon:function(name){var i=icons();return i?i.svg(name):'';},
    iconForRoute:function(r){var i=icons();return i?i.iconForRoute(r):null;},
    paintIcons:function(){var i=icons();if(i&&i.paint)i.paint();},
    painters:['FishIconsA']};
  const groups=[
    ['', ['Dashboard']],
    ['Logbook',['Journal','Tracking','Species Tracker','Year Recap']],
    ['Waters',['Map','Maps','Locations','Water Profile']],
    ['Plan a trip',['Trips','Calendar','Destinations','Packing','Pre-trip Check']],
    ['Bench',['Fly Tying','Fly Pattern Index','Fly Recipes','Knots','Casting']],
    ['Equipment',['Gear','Gear Health','Inventory']],
    ['Library',['Portfolio','Media Library','Resources','Research','Wyatt the Wizard','Stillwater Game']],
    ['System',['Upload','Link Review','Owner Tools','Account']]
  ];
  // Reuse the actual controls, including account-specific and dynamic actions.
  api.groups=groups;
  api.organizeNav=function(){
    const side=document.getElementById('side');
    if(!side || !side.querySelectorAll)return;
    if(global.FishMedia && !side.querySelector('#media-library-nav')){
      const media=document.createElement('button');
      media.type='button';media.id='media-library-nav';media.className='nav';
      media.setAttribute('aria-haspopup','dialog');
      media.innerHTML='<span>Media Library</span>';
      media.onclick=()=>global.FishMedia.open();
      side.append(media);
    }
    const buttons=Array.from(side.querySelectorAll('button.nav'));
    if(!buttons.length || buttons.every(b=>b.closest('[data-fos-group]')))return;
    const byLabel=b=>(b.querySelector('span:not(.ico)')||b).textContent.trim();
    const focus=document.activeElement, scroll=side.scrollTop;
    const fragment=document.createDocumentFragment();
    const pending=new Set(buttons);
    function group(name,list){
      if(!list.length)return;
      const g=document.createElement('div');
      g.className='navgroup';g.dataset.fosGroup=name;
      if(name){
        g.setAttribute('role','group');g.setAttribute('aria-label',name);
        const h=document.createElement('div');h.className='navlabel';h.textContent=name;g.append(h);
      }
      for(const b of list){g.append(b);pending.delete(b)}
      fragment.append(g);
    }
    for(const [name,labels] of groups)group(name,labels.flatMap(label=>buttons.filter(b=>byLabel(b)===label)));
    group('More',Array.from(pending));
    side.querySelectorAll('.navgroup').forEach(g=>{
      if(!g.querySelector('button,a,input,select,textarea,[tabindex]'))g.remove();
    });
    side.append(fragment);
    if(buttons.includes(focus))focus.focus({preventScroll:true});
    side.scrollTop=scroll;
  };
  global.FishOS=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
