import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
function setup({ raw, blocked = false, dark = false, motion = false, page = false } = {}) {
  const dom = new JSDOM(page ? read('navigation/settings.html') : '<html><head></head><body class="sfi-site"><input id="sfiSearch"><button>Control</button><p tabindex="0">Content</p><a data-i18n="Settings">Settings</a></body></html>', { url: 'https://sfi.test/settings/', runScripts: 'outside-only' });
  const w = dom.window, media = {};
  w.matchMedia = query => media[query] ||= { matches: query.includes('color-scheme') ? dark : motion, listeners: [], addEventListener(_, fn) { this.listeners.push(fn); } };
  if (raw) w.localStorage.setItem('sfi.preferences.v1', raw);
  w.localStorage.setItem('session', 'do-not-touch'); w.localStorage.setItem('sfiMyGear', 'keep-gear');
  if (blocked) Object.defineProperty(w, 'localStorage', { get() { throw new w.DOMException('Storage blocked', 'SecurityError'); } });
  w.fetch = async () => ({ ok: false, status: 401 });
  const load = file => w.eval(read(file));
  load('assets/js/sfi/preferences.js');
  const prefs = w.SFIPreferences;
  const update = value => prefs.update(w.JSON.parse(JSON.stringify(value)));
  const plain = value => JSON.parse(JSON.stringify(value));
  const reload = () => load('assets/js/sfi/preferences.js');
  const locale = () => load('assets/js/sfi/localization.js');
  const engine = () => load('assets/js/user-preferences.js');
  return { dom, w, media, prefs, update, plain, reload, locale, engine, load };
}
function check(name, fn) { test(name, async () => { const h = setup(); try { await fn(h); } finally { h.dom.window.close(); } }); }
check('default preferences are complete, non-sensitive and browser-local', ({prefs,w}) => {
  assert.equal(prefs.get().density,'comfortable'); assert.equal(prefs.get().resultsPerPage,20);
  assert.equal(prefs.get().rememberFilters,false);
  for (const key of ['theme','accent','language']) assert.equal(Object.hasOwn(prefs.get(),key),false);
  assert.equal(w.localStorage.getItem('sitePreferences'),null);
  assert.doesNotMatch(prefs.exportJSON(), /session|role|password|email|token|uid/);
});
check('OpenCS light/dark themes preserve explicit selection until reset', ({engine,update,w}) => {
  engine();
  for (const name of ['Light','Midnight']) {
    const theme=w.SitePreferences.PRESETS[name]; w.SitePreferences.applyPreferences(theme);
    update({density:'compact',theme:'system'});
    assert.equal(w.document.documentElement.style.getPropertyValue('--pref-bg-color'),theme.bg);
    assert.equal(w.document.documentElement.style.getPropertyValue('--pref-text-color'),theme.text);
  }
  w.SitePreferences.resetPreferences();
  assert.equal(w.document.documentElement.style.getPropertyValue('--pref-bg-color'),'');
  assert.equal(w.document.getElementById('user-theme-override-css'),null);
});
check('all current preset accents update shared tokens and retain AA contrast', ({engine,w}) => {
  engine();
  const luminance = hex => hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
  for (const [name,theme] of Object.entries(w.SitePreferences.PRESETS)) {
    w.SitePreferences.applyPreferences(theme);
    assert.equal(w.document.documentElement.style.getPropertyValue('--pref-accent-color'),theme.accent);
    const a=luminance(theme.accent), b=luminance(theme.bg);
    assert.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,name);
  }
});
check('theme and accessibility survive storage reload', ({prefs,update,reload,w}) => {
  update({density:'compact',textSize:'extra-large',enhancedFocus:true,lineSpacing:true,readingFont:true}); reload();
  assert.equal(w.SFIPreferences.get().density,'compact'); assert.equal(w.SFIPreferences.get().lineSpacing,true);
  assert.equal(w.document.documentElement.dataset.sfiTextSize,'extra-large'); assert.equal(w.document.documentElement.dataset.sfiEnhancedFocus,'true');
  assert.match(read('_sass/sfi/base/_preferences.scss'),/extra-large: 125%/);
});
check('OS reduced motion cannot be overridden by normal animations', ({w,update,media}) => {
  const motion=media['(prefers-reduced-motion: reduce)']; motion.matches=true; motion.listeners.forEach(fn=>fn());
  update({reducedMotion:false}); assert.equal(w.document.documentElement.dataset.sfiMotion,'reduced');
  motion.matches=false; motion.listeners.forEach(fn=>fn()); assert.equal(w.document.documentElement.dataset.sfiMotion,'normal');
  update({reducedMotion:true}); assert.equal(w.document.documentElement.dataset.sfiMotion,'reduced');
});
check('schema rejects unknown keys, identity, prototype pollution and wrong types', ({prefs,w}) => {
  for (const patch of [{role:'Admin'},{token:'secret'},{uid:1},{density:'evil'},{resultsPerPage:1000},{resultsPerPage:'20'},{highContrast:'true'},[],null]) {
    assert.throws(()=>prefs.validate(w.JSON.parse(JSON.stringify(patch))));
  }
  assert.throws(()=>prefs.validate(w.JSON.parse('{"__proto__":{"isAdmin":true}}')));
  assert.equal({}.isAdmin,undefined);
  assert.deepEqual(JSON.parse(JSON.stringify(prefs.validate(w.JSON.parse('{"theme":"dark","accent":"red","language":"es","density":"compact"}')))),{density:'compact'});
});
check('invalid imports are atomic and credentials/roles cannot enter the store', ({prefs,update}) => {
  update({density:'compact'});
  for (const raw of ['{','[]','null','{"version":2,"preferences":{}}','{"version":1,"preferences":{"density":"comfortable","role":"Admin"}}','{"version":1,"preferences":{},"token":"x"}','x'.repeat(20000)]) {
    assert.throws(()=>prefs.importJSON(raw)); assert.equal(prefs.get().density,'compact');
  }
  prefs.importJSON('{"version":1,"preferences":{"density":"compact","resultsPerPage":50}}');
  assert.equal(prefs.get().density,'compact'); assert.equal(prefs.get().resultsPerPage,50);
});
test('malformed stored JSON and invalid schema recover to safe defaults', () => {
  for (const raw of ['{','null','{"version":1,"preferences":{"density":"url(javascript:evil)"}}']) {
    const h=setup({raw}); assert.equal(h.prefs.get().density,'comfortable'); assert.equal(h.prefs.status().recovered,true); h.dom.window.close();
  }
});
test('blocked storage preserves in-memory settings and reports failure', () => {
  const h=setup({blocked:true}); h.update({density:'compact'});
  assert.equal(h.prefs.get().density,'compact'); assert.equal(h.prefs.status().storageOK,false); h.prefs.clear();
  assert.equal(h.prefs.get().density,'comfortable'); h.dom.window.close();
});
check('resets touch only preferences and remembered filters', ({prefs,update,w,plain}) => {
  update({density:'compact',rememberFilters:true}); prefs.rememberCategory('Auto Racing'); assert.equal(prefs.readCategory(),'Auto Racing');
  prefs.reset(['density']); assert.equal(prefs.get().density,'comfortable'); assert.equal(prefs.get().rememberFilters,true);
  prefs.clear(); assert.equal(w.localStorage.getItem(prefs.KEY),null); assert.equal(w.localStorage.getItem(prefs.FILTER_KEY),null);
  assert.equal(w.localStorage.getItem('session'),'do-not-touch'); assert.equal(w.localStorage.getItem('sfiMyGear'),'keep-gear');
  assert.deepEqual(plain(prefs.get()),plain(prefs.DEFAULTS));
});
check('remembered categories require opt-in; search text is never stored', ({prefs,update,w}) => {
  prefs.rememberCategory('Auto Racing'); assert.equal(prefs.readCategory(),null);
  update({rememberFilters:true}); prefs.rememberCategory('Auto Racing'); assert.equal(prefs.readCategory(),'Auto Racing');
  assert.deepEqual(JSON.parse(w.localStorage.getItem(prefs.FILTER_KEY)),{version:1,category:'Auto Racing'});
  update({rememberFilters:false}); assert.equal(w.localStorage.getItem(prefs.FILTER_KEY),null);
});
check('cross-tab updates apply and invalid updates cannot replace valid state', ({w,prefs}) => {
  w.dispatchEvent(new w.StorageEvent('storage',{key:prefs.KEY,newValue:'{"version":1,"preferences":{"density":"compact"}}'}));
  assert.equal(prefs.get().density,'compact');
  w.dispatchEvent(new w.StorageEvent('storage',{key:prefs.KEY,newValue:'broken'})); assert.equal(prefs.get().density,'compact');
  w.dispatchEvent(new w.StorageEvent('storage',{key:prefs.KEY,newValue:null})); assert.equal(prefs.get().density,'comfortable');
});
check('language selection delegates to OpenCS while English helpers preserve safe fallbacks', ({locale,engine,w}) => {
  engine(); locale();
  const combo=w.document.createElement('select'); combo.className='goog-te-combo';
  for(const value of ['', 'es', 'ja']) { const option=w.document.createElement('option'); option.value=value; combo.append(option); }
  w.document.body.append(combo);
  const calls=[]; combo.addEventListener('change',()=>calls.push(combo.value));
  for(const language of ['es','ja','']) {
    w.SitePreferences.applyLanguage(language);
    assert.equal(w.document.documentElement.dataset.translateLang,language);
    assert.equal(combo.value,language);
  }
  assert.deepEqual(calls,['es','ja','']);
  assert.equal(w.SFII18n.t('Unregistered safe text'),'Unregistered safe text');
  assert.equal(w.SFII18n.number(12345),new Intl.NumberFormat('en').format(12345));
  assert.equal(w.SFII18n.t('Hello {{name}}',{name:'Alex'}),'Hello Alex');
});
check('current language choices and English keys replace retired dictionaries', ({locale,engine,w}) => {
  engine(); locale();
  for(const code of ['', 'es','ja']) assert.equal(typeof w.SitePreferences.LANGUAGES[code].name,'string');
  const page = new JSDOM(read('navigation/settings.html') + read('_includes/sfi/nav.html'));
  for (const node of page.window.document.querySelectorAll('[data-i18n]')) {
    if(node.dataset.i18n.includes('{{')) continue;
    assert.equal(w.SFII18n.t(node.dataset.i18n),node.dataset.i18n);
  }
  const layout=read('_layouts/sfi.html');
  assert.match(layout,/user-preferences\.js/); assert.doesNotMatch(layout,/i18next|sfi\/locales\.js/);
  assert.equal(w.SFII18n.t('catalog.canonicalConfirmation',{action:'Edit',label:'model',count:2}),
    'Edit canonical model? This affects all 2 associated rows; history and related records are retained.');
  page.window.close();
});
check('keyboard shortcuts avoid editable controls, browser modifiers and disabled mode', ({w,load,update}) => {
  const input=w.document.getElementById('sfiSearch'); input.getClientRects=()=>[{}]; load('assets/js/sfi/shortcuts.js');
  const press=(target,key,extras={})=>{const e=new w.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,...extras}); target.dispatchEvent(e); return e;};
  assert.equal(press(w.document.body,'/').defaultPrevented,true); assert.equal(w.document.activeElement,input);
  assert.equal(press(input,'/').defaultPrevented,false); assert.equal(press(w.document.querySelector('button'),'?').defaultPrevented,false);
  assert.equal(press(w.document.body,',',{ctrlKey:true}).defaultPrevented,false);
  assert.equal(press(w.document.body,'/',{metaKey:true}).defaultPrevented,false);
  update({shortcuts:false}); assert.equal(press(w.document.body,'/').defaultPrevented,false);
});
test('settings controls save, settings search filters categories, guest account shows sign-in', async () => {
  const h=setup({page:true}); try {
    h.locale(); h.load('assets/js/sfi/settings.js'); await new Promise(r=>setImmediate(r));
    const doc=h.w.document; const density=doc.getElementById('pref-density'); density.value='compact'; density.dispatchEvent(new h.w.Event('change'));
    assert.equal(h.prefs.get().density,'compact'); assert.equal(doc.getElementById('settingsAccountDetails').hidden,true);
    assert.equal(doc.getElementById('settingsSignIn').hidden,false);
    const search=doc.getElementById('settingsSearch'); search.value='Interface spacing'; search.dispatchEvent(new h.w.Event('input'));
    assert.equal(doc.getElementById('appearance').hidden,false); assert.equal(doc.getElementById('notifications').hidden,true);
    search.value='no possible setting here'; search.dispatchEvent(new h.w.Event('input')); assert.equal(doc.getElementById('settingsEmpty').hidden,false);
    const labels=[...doc.querySelectorAll('[data-preference]')]; assert.equal(labels.length,Object.keys(h.prefs.DEFAULTS).length);
    labels.forEach(control=>assert.ok(doc.querySelector(`label[for="${control.id}"]`)));
  } finally { h.dom.window.close(); }
});
test('Settings persists OpenCS theme/language and Site Default retains SFI palette', async () => {
  const h=setup({page:true}); try {
    h.engine(); h.locale();
    const combo=h.w.document.createElement('select'); combo.className='goog-te-combo';
    for(const value of ['', 'es']) { const option=h.w.document.createElement('option'); option.value=value; combo.append(option); }
    h.w.document.body.append(combo);
    h.load('assets/js/sfi/settings.js'); await new Promise(r=>setImmediate(r));
    const doc=h.w.document;
    doc.querySelector('[data-theme-name="Light"]').click();
    assert.equal(JSON.parse(h.w.localStorage.getItem('sitePreferences')).bg,h.w.SitePreferences.PRESETS.Light.bg);
    assert.equal(doc.documentElement.style.getPropertyValue('--pref-bg-color'),h.w.SitePreferences.PRESETS.Light.bg);
    const language=doc.getElementById('pref-language'); language.value='es'; language.dispatchEvent(new h.w.Event('change'));
    assert.equal(JSON.parse(h.w.localStorage.getItem('sitePreferences')).language,'es'); assert.equal(combo.value,'es');
    doc.getElementById('resetAppearance').click();
    const saved=JSON.parse(h.w.localStorage.getItem('sitePreferences'));
    assert.equal(saved.sfiSiteDefault,true); assert.equal(saved.language,'es'); assert.equal(saved.bg,undefined);
    assert.equal(h.w.localStorage.getItem('preferencesReset'),'true');
    assert.equal(doc.documentElement.hasAttribute('data-sfi-site-default'),true);
    assert.equal(doc.documentElement.style.getPropertyValue('--pref-bg-color'),'');
    h.locale(); assert.equal(doc.documentElement.dataset.translateLang,'es');
    for(const key of ['theme','accent','language']) assert.equal(Object.hasOwn(h.prefs.get(),key),false);
  } finally { h.dom.window.close(); }
});
test('authenticated account values are rendered as text and read via credentialed no-store GET', async () => {
  const h=setup({page:true}); try {
    let request; h.w.SFI_API_BASE='https://backend.test';
    h.w.fetch=async (url,options)=>{request={url,options};return {ok:true,status:200,json:async()=>({name:'<img src=x onerror=alert(1)>',role:'User',role_label:'Member'})};};
    h.locale(); h.load('assets/js/sfi/settings.js'); await new Promise(r=>setImmediate(r));
    assert.equal(request.url,'https://backend.test/api/sfi/profile'); assert.equal(request.options.credentials,'include'); assert.equal(request.options.cache,'no-store'); assert.equal(request.options.method,undefined);
    assert.equal(h.w.document.getElementById('settingsAccountDetails').hidden,false);
    assert.equal(h.w.document.querySelector('#settingsAccountName img'),null);
    assert.equal(h.w.document.getElementById('settingsAccountRole').textContent,'Member');
    const search=h.w.document.getElementById('settingsSearch'); search.value='onerror'; search.dispatchEvent(new h.w.Event('input'));
    assert.equal(h.w.document.getElementById('account').hidden,true,'Settings search never indexes personal account values');
  } finally { h.dom.window.close(); }
});


test('saved account status is absent while explicit confirmations and errors remain', async () => {
  const h=setup({page:true}); try {
    let state='ready';
    h.w.SFIPreferenceSync={status:()=>({state,canEdit:true,message:state==='ready'?'Saved to your account':'Account preferences unavailable. Changes have not been saved. Retry.'})};
    h.locale();h.load('assets/js/sfi/settings.js');await new Promise(r=>setImmediate(r));
    const storage=h.w.document.getElementById('settingsStorage');
    assert.equal(storage.hidden,true);assert.equal(storage.textContent,'');
    h.w.document.getElementById('resetAppearance').click();
    assert.equal(h.w.document.getElementById('settingsStatus').textContent,'Changes saved.');
    state='error';h.w.dispatchEvent(new h.w.CustomEvent('sfi-preference-sync'));
    assert.equal(storage.hidden,false);assert.match(storage.textContent,/Changes have not been saved/);
    state='ready';h.w.dispatchEvent(new h.w.CustomEvent('sfi-preference-sync'));
    assert.equal(storage.hidden,true);assert.equal(storage.textContent,'');
    h.update({density:'compact'});assert.equal(storage.textContent,'');
  } finally { h.dom.window.close(); }
});

test('blocked-storage warning and authenticated status survive live preference updates', async () => {
  const h=setup({page:true,blocked:true}); try {
    h.w.fetch=async()=>({ok:true,status:200,json:async()=>({name:'Test member',role_label:'Member'})});
    h.locale(); h.load('assets/js/sfi/settings.js'); await new Promise(r=>setImmediate(r));
    assert.match(h.w.document.getElementById('settingsStorage').textContent,/Storage is unavailable/);
    h.update({density:'compact'});
    assert.match(h.w.document.getElementById('settingsStorage').textContent,/Storage is unavailable/);
    assert.equal(h.w.document.getElementById('accountStatus').textContent,'');
  } finally { h.dom.window.close(); }
});
