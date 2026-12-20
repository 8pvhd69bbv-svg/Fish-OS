// Regenerate icons/*.svg FROM the registry (assets/fishos-icons-a-v1.js).
// Registry is source of truth; never hand-edit generated SVGs.
import {writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {ICONS}=require('../assets/fishos-icons-a-v1.js');
const names=['compass','fish','pin','wizard','weather','log','rod','fly','calendar','backpack','map','trophy','camera','recipe','link','search','library','book','globe','user','gear','box','knot','pulse','upload','check','weather'];
for(const n of names){
  const body=ICONS[n].replaceAll('currentColor','#c6f542');
  writeFileSync(new URL('../icons/'+n+'.svg',import.meta.url),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#c6f542" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${body}</svg>\n`);
}
console.log('synced '+names.length+' icons from registry');
