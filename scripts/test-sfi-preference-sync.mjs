import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
const source=name=>readFileSync(new URL('../assets/js/sfi/'+name,import.meta.url),'utf8');
const tick=()=>new Promise(resolve=>setTimeout(resolve,10));
function fixture(handler, homepage = false){
 const dom=new JSDOM(homepage ? '<body class="sfi-site sfi-home"><main></main></body>' : '<main></main>',{url:'http://localhost:4000/',runScripts:'outside-only'}),w=dom.window;
 w.matchMedia=()=>({matches:false,addEventListener(){}});w.SFI_API_BASE='http://localhost:8605';w.fetch=async(...args)=>{const r=await handler(...args);return {...r,json:async()=>w.JSON.parse(JSON.stringify(await r.json()))};};
 w.eval(source('preferences.js'));w.eval(source('preference-sync.js'));
 return {dom,w,patch:p=>w.SFIPreferences.update(w.JSON.parse(JSON.stringify(p)))};
}
const response=(status,data)=>({status,ok:status>=200&&status<300,json:async()=>data});
test('server preferences override guests; logout restores guest values without account leakage',async()=>{
 let loggedIn=false,record={theme:'dark',language:'es',density:'compact'},revision=1;
 const h=fixture(async(_,options={})=>{
  if(!loggedIn)return response(401,{});
  if(options.method==='PATCH'){const body=JSON.parse(options.body);assert.equal(body.revision,revision);record={...record,...body.preferences};revision++;}
  return response(200,{version:1,revision,preferences:record});
 });
 try{
  await tick();h.patch({contentWidth:'reading'});const guest=h.w.localStorage.getItem(h.w.SFIPreferences.KEY);
  loggedIn=true;h.w.dispatchEvent(new h.w.CustomEvent('sfi-auth',{detail:{uid:'synthetic'}}));await tick();
  assert.equal(h.w.document.getElementById('preferenceSyncStatus'),null,'Successful hydration leaves no status wrapper or spacing');
  assert.equal(h.w.SFIPreferences.get().density,'compact');assert.equal(h.w.SFIPreferences.get().contentWidth,'standard');
  h.patch({contentWidth:'reading'});await new Promise(r=>setTimeout(r,350));assert.equal(record.contentWidth,'reading');
  assert.equal(h.w.document.getElementById('preferenceSyncMessage'),null,'Successful saves leave no persistent message');
  assert.equal(h.w.localStorage.getItem(h.w.SFIPreferences.KEY),guest);
  loggedIn=false;h.w.dispatchEvent(new h.w.CustomEvent('sfi-auth',{detail:null}));assert.equal(h.w.SFIPreferences.get().contentWidth,'reading');assert.equal(h.w.SFIPreferences.get().density,'comfortable');
 }finally{h.dom.window.close();}
});
test('failed initial account save retries revision zero without losing the edit',async()=>{
 let failing=true,record={},revision=0;
 const h=fixture(async(_,options={})=>{
  if(options.method==='PATCH'){if(failing)return response(503,{});record=JSON.parse(options.body).preferences;revision++;}
  return response(200,{version:1,revision,preferences:record});
 });
 try{
  await tick();h.patch({density:'compact'});await new Promise(r=>setTimeout(r,350));
  assert.equal(h.w.SFIPreferenceSync.status().state,'error');assert.equal(h.w.SFIPreferences.get().density,'compact');
  assert.match(h.w.document.getElementById('preferenceSyncMessage').textContent,/Changes have not been saved/);
  assert.equal(h.w.document.getElementById('preferenceSyncRetry').hidden,false);
  failing=false;h.w.document.getElementById('preferenceSyncRetry').click();await tick();
  assert.equal(record.density,'compact');assert.equal(h.w.SFIPreferenceSync.status().state,'ready');
  assert.equal(h.w.document.getElementById('preferenceSyncStatus'),null,'Retry success removes the complete notice');
  // A later failure must recreate actionable feedback after the row was removed.
  failing=true;h.patch({contentWidth:'reading'});await new Promise(r=>setTimeout(r,350));
  assert.equal(h.w.document.getElementById('preferenceSyncRetry').hidden,false);
 }finally{h.dom.window.close();}
});
test('late account responses cannot reapply settings after logout',async()=>{
 let resolveJSON;
 const h=fixture(async()=>({status:200,ok:true,json:()=>new Promise(resolve=>{resolveJSON=resolve;})}));
 try{
  await tick();h.w.SFIPreferenceSync.logout();resolveJSON({version:1,revision:1,preferences:{density:'compact',contentWidth:'reading'}});await tick();
  assert.equal(h.w.SFIPreferenceSync.status().state,'guest');assert.equal(h.w.SFIPreferences.get().density,'comfortable');
 }finally{h.dom.window.close();}
});
test('shared localization delegates public language changes while preserving content and values',async()=>{
 const h=fixture(async()=>response(401,{}));
 try{
  await tick();h.w.document.querySelector('main').innerHTML='<h1>Safety Standards That Drive <span>Motorsports Forward</span></h1><p data-no-translate>Home</p><div id="status"></div><select><option>Monthly</option></select><time datetime="2026-11-18">November 18, 2026</time><img alt="Analysis result"><select class="goog-te-combo"><option value=""></option><option value="es">Spanish</option></select>';
  h.w.eval(readFileSync(new URL('../assets/js/user-preferences.js',import.meta.url),'utf8'));
  h.w.eval(source('localization.js'));
  const combo=h.w.document.querySelector('.goog-te-combo');let changes=0;
  combo.addEventListener('change',()=>changes++);
  h.w.SitePreferences.applyLanguage('es');await tick();
  assert.equal(combo.value,'es');assert.equal(changes,1);
  assert.equal(h.w.document.documentElement.dataset.translateLang,'es');
  assert.ok(h.w.document.cookie.includes('googtrans=/en/es'));
  assert.equal(h.w.document.querySelector('[data-no-translate]').textContent,'Home');
  h.w.document.querySelector('#status').textContent='Your name has been saved.';await tick();
  assert.equal(h.w.document.querySelector('#status').textContent,'Your name has been saved.');
  assert.equal(h.w.document.querySelector('select').value,'Monthly');
  assert.equal(h.w.document.querySelector('img').alt,'Analysis result');
  assert.equal(h.w.document.querySelector('time').dateTime,'2026-11-18');
  h.w.SitePreferences.applyLanguage('');await tick();
  assert.equal(combo.value,'');assert.equal(changes,2);
  assert.doesNotMatch(h.w.document.cookie,/googtrans=/);
  assert.equal(h.w.SFII18n.t('Synthetic missing interface key'),'Synthetic missing interface key');
  assert.equal(h.w.document.querySelector('h1 span').textContent,'Motorsports Forward');
 }finally{h.dom.window.close();}
});
test('a previous account save cannot block the next account saving',async()=>{
 let account='first',releaseFirst,secondSaved=false;
 const h=fixture(async(_,options={})=>{
  if(options.method==='PATCH'){
   if(account==='first')return new Promise(resolve=>{releaseFirst=()=>resolve(response(200,{version:1,revision:2,preferences:{density:'compact'}}));});
   secondSaved=true;return response(200,{version:1,revision:2,preferences:JSON.parse(options.body).preferences});
  }
  return response(200,{version:1,revision:1,preferences:{}});
 });
 try{
  await tick();h.patch({density:'compact'});await new Promise(r=>setTimeout(r,350));assert.equal(typeof releaseFirst,'function');
  h.w.SFIPreferenceSync.logout();account='second';h.w.dispatchEvent(new h.w.CustomEvent('sfi-auth',{detail:{uid:'second'}}));await tick();
  h.patch({contentWidth:'reading'});await new Promise(r=>setTimeout(r,350));assert.equal(secondSaved,true);
  releaseFirst();await tick();assert.equal(h.w.SFIPreferenceSync.status().state,'ready');assert.equal(h.w.SFIPreferences.get().contentWidth,'reading');assert.equal(h.w.SFIPreferences.get().density,'comfortable');
 }finally{h.dom.window.close();}
});
test('guests retain local persistence when the account service is unavailable',async()=>{
 const h=fixture(async()=>{throw new Error('synthetic offline');});
 try{
  await tick();assert.equal(h.w.SFIPreferenceSync.status().state,'offlineGuest');assert.equal(h.w.SFIPreferenceSync.status().canEdit,true);
  h.patch({density:'compact',contentWidth:'reading'});const saved=JSON.parse(h.w.localStorage.getItem(h.w.SFIPreferences.KEY));assert.equal(saved.preferences.contentWidth,'reading');assert.equal(saved.preferences.density,'compact');
 }finally{h.dom.window.close();}
});


test('guest saves persist without a passive global status wrapper', async () => {
 const h=fixture(async()=>response(401,{}),true);
 try {
  await tick();assert.equal(h.w.document.getElementById('preferenceSyncStatus'),null);
  h.patch({density:'compact',contentWidth:'reading'});
  const record=JSON.parse(h.w.localStorage.getItem(h.w.SFIPreferences.KEY));
  assert.equal(record.preferences.density,'compact');assert.equal(record.preferences.contentWidth,'reading');
  h.w.dispatchEvent(new h.w.CustomEvent('sfi-language'));
  assert.equal(h.w.document.getElementById('preferenceSyncStatus'),null);
 } finally { h.dom.window.close(); }
});

test('homepage background loading has no strip but recoverable failures keep feedback and retry', async () => {
 let release;
 const h=fixture(()=>new Promise(resolve=>{release=resolve;}),true);
 try {
  await tick();assert.equal(h.w.document.getElementById('preferenceSyncStatus'),null);
  release(response(503,{}));await tick();
  assert.equal(h.w.SFIPreferenceSync.status().state,'offlineGuest');
  assert.match(h.w.document.getElementById('preferenceSyncMessage').textContent,/unavailable/);
  assert.equal(h.w.document.getElementById('preferenceSyncRetry').hidden,false);
 } finally { h.dom.window.close(); }
});
