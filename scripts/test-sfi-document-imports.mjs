import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {JSDOM} from 'jsdom';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const original=JSON.parse(read('scripts/fixtures/fictional-import-review.json'));
const tick=ms=>new Promise(r=>setTimeout(r,ms));
async function view({guest=false,history=false,ready=false,pending=false,payload=original}={}){
 const dom=new JSDOM(read('_internal/'+(history?'manufacturer-import-history.md':'manufacturer-imports.md')),{url:'http://localhost:4500/'+(history?'sfi-import-history/':'sfi-import-records/'),runScripts:'outside-only'}),w=dom.window;
 w.CSS={escape:s=>s.replace(/[^a-zA-Z0-9_-]/g,'\\$&')};w.confirm=()=>true;w.SFI_API_BASE='http://localhost:8605';
 const messages=[],requests=[];w.BroadcastChannel=class{postMessage(value){messages.push(value);}};
 w.SFIAuth={snapshot:()=>({state:guest?'guest':'authenticated'}),refresh:async()=>({uid:'fictional'})};
 let stage=JSON.parse(JSON.stringify(payload)),release;
 if(ready){stage.validation.issues=[];stage.plan.accept_source_flags=true;for(const r of stage.plan.associations)r.confirmed=true;for(const r of stage.plan.tests)r.accept_unknown=true;}
 const response=(status,data)=>({status,ok:status>=200&&status<300,json:async()=>w.JSON.parse(JSON.stringify(data))});
 w.fetch=async(url,options={})=>{
  requests.push({url,options});if(guest)return response(401,{message:'Sign in'});
  const route=new URL(url).pathname.split('/imports')[1];
  if(route==='/capabilities')return response(200,{document_imports:true});
  if(route==='')return response(200,{items:[stage]});
  if(route==='/history')return response(200,{items:[{...stage,created_at:'2026-12-03T00:00:00Z',staff:'Fictional Staff',result:stage.result}],total:1,offset:0,limit:50});
  if(options.method==='PATCH'){
   const body=JSON.parse(options.body);assert.equal(body.revision,stage.revision);stage.plan=body.plan;stage.revision++;
   return response(200,stage);
  }
  if(route.endsWith('/confirm')){stage.status='committed';stage.result={created:12,linked:0,updated:0,unchanged:0,flagged_items:4};return response(200,stage);}
  if(pending)return new Promise(r=>{release=()=>r(response(200,stage));});
  return response(200,stage);
 };
 w.eval(read('_internal/manufacturer-imports.js'));await tick(30);
 return {dom,w,d:w.document,requests,messages,release:()=>release?.(),stage:()=>stage,close:()=>w.close()};
}

test('import review is staff-only and late responses cannot resurrect private content',async()=>{
 const guest=await view({guest:true});try{assert.equal(guest.d.getElementById('importWorkspace').hidden,true);assert.equal(guest.d.getElementById('importLogin').hidden,false);assert.doesNotMatch(guest.d.body.textContent,/Fictional Workshop/);}finally{guest.close();}
 const h=await view({pending:true});try{h.w.dispatchEvent(new h.w.CustomEvent('sfi-session',{detail:{state:'guest'}}));h.release();await tick(20);assert.equal(h.d.getElementById('importWorkspace').hidden,true);assert.equal(h.d.getElementById('importIdentityFields').textContent,'');}finally{h.close();}
});
test('authentication initialization is shared and upload controls wait for recovered reviews',async()=>{
 const h=await view({pending:true});try{
  assert.equal(h.d.getElementById('importWorkspace').hidden,true);
  for(let i=0;i<2;i++)h.w.dispatchEvent(new h.w.CustomEvent('sfi-session',{detail:{state:'authenticated'}}));
  await tick(10);assert.equal(h.requests.filter(r=>r.url.endsWith('/capabilities')).length,1);
  h.release();await tick(20);assert.equal(h.d.getElementById('importWorkspace').hidden,false);
 }finally{h.close();}
});
test('editable tables show source references, shared-report decisions and validation indicators',async()=>{
 const h=await view();try{
  assert.equal(h.d.querySelectorAll('#importSummary dd').length,5);assert.equal(h.d.querySelectorAll('#importSummary dd')[4].textContent,String(h.stage().validation.issues.length));assert.match(h.d.getElementById('importValidation').textContent,/decisions remaining/);
  assert.equal(h.d.getElementById('importConfirm').disabled,true);
  h.d.querySelector('[data-issue-group="document"]').click();assert.equal(h.d.activeElement.id,'importAcceptFlags');
  assert.equal(h.d.querySelectorAll('[data-group="associations"][data-field="confirmed"]').length,3);
  assert.match(h.d.getElementById('importPanel-tests').textContent,/2 products.*2 tests/s);
  assert.ok(h.d.querySelector('[data-field="source_refs"]'));assert.equal(h.w.localStorage.length,0);assert.equal(h.w.sessionStorage.length,0);
  for(const r of h.requests){assert.equal(r.options.credentials,'include');assert.equal(r.options.cache,'no-store');}
 }finally{h.close();}
});
test('editing autosaves the current revision and preserves original extracted values',async()=>{
 const h=await view();try{
  const input=h.d.querySelector('[data-group="products"][data-field="name"]');input.value='Fictional corrected model';input.dispatchEvent(new h.w.Event('input',{bubbles:true}));
  await tick(750);const save=h.requests.find(r=>r.options.method==='PATCH');assert.ok(save);
  assert.equal(JSON.parse(save.options.body).plan.products[0].name,'Fictional corrected model');
  assert.equal(h.stage().original.products[0].name,original.original.products[0].name);
  assert.equal(h.d.getElementById('importSaveState').textContent,'Saved');assert.equal(h.w.localStorage.length,0);
 }finally{h.close();}
});
test('all document values are escaped in inputs, source panels and history',async()=>{
 const payload=JSON.parse(JSON.stringify(original));payload.filename='<img src=x onerror=alert(1)>.docx';payload.plan.products[0].description='</textarea><img src=x onerror=alert(1)>';
 const h=await view({payload});try{assert.equal(h.d.querySelector('#importWorkspace img'),null);assert.equal(h.d.querySelector('[data-field="description"]').value,payload.plan.products[0].description);assert.equal(h.d.getElementById('importFilename').textContent,payload.filename);}finally{h.close();}
 const history=await view({history:true,payload});try{assert.equal(history.d.querySelector('#importHistoryRows img'),null);assert.match(history.d.getElementById('importHistoryRows').textContent,/<img src=x/);}finally{history.close();}
});
test('review tabs have native keyboard navigation and linked labels',async()=>{
 const h=await view();try{
  const first=h.d.querySelector('#importTabs [role="tab"]');first.focus();first.dispatchEvent(new h.w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));
  assert.equal(h.d.activeElement.id,'importTab-tests');assert.equal(h.d.getElementById('importPanel-tests').hidden,false);assert.equal(h.d.getElementById('importPanel-products').hidden,true);
  for(const node of h.d.querySelectorAll('#importReview input[id],#importReview textarea[id]'))assert.ok(h.d.querySelector(`label[for="${node.id}"]`));
 }finally{h.close();}
});
test('confirmation uses the saved stage and broadcasts only a change marker',async()=>{
 const h=await view({ready:true});try{
  assert.equal(h.d.getElementById('importConfirm').disabled,false);h.d.getElementById('importConfirm').click();await tick(30);
  assert.equal(h.requests.filter(r=>r.url.endsWith('/confirm')).length,1);assert.deepEqual(h.messages,['changed']);
  assert.equal(h.d.getElementById('importActions').hidden,true);assert.equal(h.d.getElementById('importResult').hidden,false);assert.match(h.d.getElementById('importResult').textContent,/12 created/);
 }finally{h.close();}
});
test('history searches use private POST bodies, never URL query strings or browser storage',async()=>{
 const h=await view({history:true});try{
  h.d.getElementById('importHistoryQuery').value='Fictional private search';h.d.getElementById('importHistorySearch').dispatchEvent(new h.w.Event('submit',{bubbles:true,cancelable:true}));await tick(20);
  const last=h.requests.at(-1);assert.ok(last.url.endsWith('/history'));assert.equal(last.options.method,'POST');assert.equal(JSON.parse(last.options.body).query,'Fictional private search');assert.equal(h.w.localStorage.length,0);
 }finally{h.close();}
});
test('private import assets are gated, scoped and absent from a supplied production artifact',()=>{
 assert.match(read('_config.yml'),/sfi_document_imports: false/);
 const plugin=read('_plugins/private_manufacturers.rb');assert.match(plugin,/if imports/);assert.match(plugin,/Document imports require the private/);
 const dom=new JSDOM('<style>'+read('_internal/manufacturer-imports.css')+'</style>');
 const walk=rules=>{for(const rule of rules){if(rule.selectorText)for(const selector of rule.selectorText.split(','))assert.ok(selector.trim().startsWith('.sfi-site '),selector);if(rule.cssRules)walk(rule.cssRules);}};
 walk(dom.window.document.styleSheets[0].cssRules);dom.window.close();
 if(process.env.SFI_BUILT_SITE)for(const name of ['sfi-import-records','sfi-import-history','_internal/manufacturer-imports.js','_internal/manufacturer-import-nav.js','_internal/manufacturer-imports.css'])assert.equal(existsSync(process.env.SFI_BUILT_SITE+'/'+name),false,name);
});
