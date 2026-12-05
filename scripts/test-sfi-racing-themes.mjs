import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
test('every saved series identifier migrates atomically to a supported team and exports canonically',()=>{
 const h=fixture();try{
  for(const [old,canonical] of Object.entries(h.themes.aliases)){
   h.store.importJSON(JSON.stringify({version:1,preferences:{racingTheme:old,appearance:'dark',density:'compact'}}));
   assert.equal(h.store.get().racingTheme,canonical);assert.equal(h.store.get().density,'compact');
   const exported=JSON.parse(h.store.exportJSON());assert.equal(exported.preferences.racingTheme,canonical);
   assert(h.themes.ids.includes(canonical));assert.equal(h.w.document.documentElement.dataset.sfiRacingTheme,canonical);
  }
 }finally{h.close();}
});
function fixture({raw,ocs,dark=false}={}){
 const dom=new JSDOM('<html><body class="sfi-site"><main></main></body></html>',{url:'http://localhost:4500/',runScripts:'outside-only'}),w=dom.window;let change;
 w.matchMedia=()=>({matches:dark,addEventListener:(_,fn)=>change=fn});
 if(raw)w.localStorage.setItem('sfi.preferences.v1',JSON.stringify(raw));if(ocs)w.localStorage.setItem('sitePreferences',JSON.stringify(ocs));
 w.eval(read('assets/js/sfi/racing-themes.js'));w.eval(read('assets/js/sfi/preferences.js'));
 return {w,store:w.SFIPreferences,themes:w.SFIRacingThemes,patch:p=>w.SFIPreferences.update(w.JSON.parse(JSON.stringify(p))),change:()=>change?.(),close:()=>w.close()};
}
test('all 41 team themes provide AA text and controls with stable semantic colors in both modes',()=>{
 const h=fixture();try{assert.equal(h.themes.THEMES.length,41);assert.equal(new Set(h.themes.ids).size,41);
 for(const mode of ['light','dark']){let semantics;for(const id of h.themes.ids){const p=h.themes.tokens(id,mode);for(const bg of [p.bg,p.surface,p.surface2]){for(const color of [p.text,p.muted,p.primary,p.strong])assert(h.themes.contrast(color,bg)>=4.5,`${id}/${mode}: ${color} on ${bg}`);assert(h.themes.contrast(p.border,bg)>=3);}assert(h.themes.contrast(p.primary,p.onPrimary)>=4.5);for(const state of ['success','warning','error'])assert(h.themes.contrast(p[state],p[state+'Bg'])>=4.5);const s=[p.success,p.warning,p.error];if(semantics)assert.deepEqual(s,semantics);semantics=s;}}
 }finally{h.close();}
});
test('guest theme/mode persist and system appearance resolves without replacing the selection',()=>{
 const h=fixture({dark:true});try{assert.equal(h.store.get().racingTheme,'sfi-classic');assert.equal(h.w.document.documentElement.dataset.sfiColorMode,'dark');h.patch({racingTheme:'fe-jaguar',appearance:'light'});const saved=JSON.parse(h.w.localStorage.getItem(h.store.KEY));assert.equal(saved.preferences.racingTheme,'fe-jaguar');assert.equal(saved.preferences.appearance,'light');h.store.accountMode(true);h.store.replace(h.w.JSON.parse('{"racingTheme":"endurance-cadillac","appearance":"dark"}'));assert.equal(h.w.document.documentElement.dataset.sfiRacingTheme,'endurance-cadillac');assert.equal(JSON.parse(h.w.localStorage.getItem(h.store.KEY)).preferences.racingTheme,'fe-jaguar');h.store.restoreGuest();assert.equal(h.store.get().racingTheme,'fe-jaguar');assert.equal(h.w.document.documentElement.dataset.sfiColorMode,'light');}finally{h.close();}
});
test('old SFI preference files and known OCS guest palettes migrate to supported racing themes',()=>{
 const h=fixture({ocs:{bg:'#154734',accent:'#16eba4',language:'es'}});try{assert.equal(h.store.get().racingTheme,'f1-aston-martin');assert.equal(h.store.get().appearance,'dark');h.store.accountMode(true);h.store.replace(h.w.JSON.parse('{"racingTheme":"endurance-cadillac"}'));h.store.restoreGuest();assert.equal(h.store.get().racingTheme,'f1-aston-martin');h.store.importJSON(JSON.stringify({version:1,preferences:{theme:'light',accent:'purple',density:'compact'}}));assert.equal(h.store.get().racingTheme,'motogp-aprilia');assert.equal(h.store.get().appearance,'light');assert.equal(h.store.get().density,'compact');assert.equal(JSON.parse(h.w.localStorage.getItem('sitePreferences')).language,'es');assert.throws(()=>h.patch({racingTheme:'untrusted'}));assert.throws(()=>h.patch({appearance:'<script>'}));}finally{h.close();}
});
test('explicit racing preferences take priority over obsolete colors and keep exports non-sensitive',()=>{
 const h=fixture({raw:{version:1,preferences:{racingTheme:'nascar-penske',appearance:'system',theme:'dark',accent:'purple'}},ocs:{bg:'#154734',accent:'#16eba4'}});try{assert.equal(h.store.get().racingTheme,'nascar-penske');assert.equal(h.store.get().appearance,'system');assert.doesNotMatch(h.store.exportJSON(),/password|uid|token|email|role|"accent"|"theme"/);for(const id of h.themes.ids){h.patch({racingTheme:id});assert.equal(h.w.document.documentElement.dataset.sfiRacingTheme,id);}}finally{h.close();}
});
