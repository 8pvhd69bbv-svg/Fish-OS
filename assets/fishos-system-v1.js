/* Fish-OS system registry — SINGLE SOURCE (Dec 19, 2026).
   window.FishOS is the one namespace future code reads: version, tokens,
   icon registry (delegates to FishIconsA, the ONLY nav painter), routes.
   Do not add competing painters/layers; see docs/UPDATE_SYSTEM.md. */
(function(global){'use strict';
  var TOKENS={bg:'#070e0d',surface:'#101a12',lime:'#79c900',limeBright:'#c6f542',gold:'#e8b64c',text:'#eef5e4',muted:'#b7c9a4',danger:'#e5484d',touch:44,icon:22};
  function icons(){return global.FishIconsA||null;}
  var api={version:'V1.108',tokens:TOKENS,
    icon:function(name){var i=icons();return i?i.svg(name):'';},
    iconForRoute:function(r){var i=icons();return i?i.iconForRoute(r):null;},
    paintIcons:function(){var i=icons();if(i&&i.paint)i.paint();},
    painters:['FishIconsA']};
  global.FishOS=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
