import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {JSDOM} from 'jsdom';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const original=JSON.parse(read('scripts/fixtures/fictional-import-review.json'));
const tick=ms=>new Promise(r=>setTimeout(r,ms));
test('staff access revocation removes import controls and private review immediately',async()=>{
 const h=await view();try{
  const before=h.requests.length;
  h.w.dispatchEvent(new h.w.CustomEvent('sfi-session',{detail:{state:'authenticated',user:{id:99,manufacturer_access:{staff:false,can_view:true}}}}));
  await tick(20);assert(h.d.querySelector('#importWorkspace').hidden);assert.equal(h.d.querySelector('#importIdentityFields').textContent,'');
  assert.equal(h.requests.length,before);assert.doesNotMatch(h.d.querySelector('#importQueue').textContent,/Fictional/);
 }finally{h.close();}
});
test('document processing errors suppress Windows storage paths and internal exceptions',async()=>{
 const payload=JSON.parse(JSON.stringify(original));payload.plan=null;payload.error='C:\\private\\customer.docx: SQLAlchemy exception';
 const h=await view({payload});try{
  assert.doesNotMatch(h.d.querySelector('#importMessage').textContent,/customer|SQLAlchemy|C:/);
  assert.match(h.d.querySelector('#importMessage').textContent,/could not be read/);
 }finally{h.close();}
});
test('an unchanged verified staff session does not restart an active import review',async()=>{
 const h=await view();try{
  const detail={state:'authenticated',user:{id:9,manufacturer_access:{staff:true,revision:2}}};
  h.w.dispatchEvent(new h.w.CustomEvent('sfi-session',{detail}));await tick(40);
  const before=h.requests.length;
  h.w.dispatchEvent(new h.w.CustomEvent('sfi-session',{detail}));await tick(20);
  assert.equal(h.requests.length,before);assert.equal(h.d.querySelector('#importWorkspace').hidden,false);
 }finally{h.close();}
});
async function view({guest=false,history=false,ready=false,pending=false,open=true,payload=original}={}){
 const dom=new JSDOM(read('_internal/'+(history?'manufacturer-import-history.md':'manufacturer-imports.md')),{url:'http://localhost:4500/'+(history?'sfi-import-history/':'sfi-import-records/'),runScripts:'outside-only'}),w=dom.window;
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;};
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
  if(route===''){if(pending)await new Promise(r=>release=r);return response(200,{items:[stage]});}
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
 if(open&&!history&&!guest&&!pending){w.document.querySelector('#importQueue [data-open]').click();await tick(30);w.document.getElementById('importContinue').click();await tick(20);}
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
  h.d.getElementById('importContinue').click();await tick(20);
  assert.equal(h.d.querySelectorAll('#importSummary dd').length,5);assert.equal(h.d.querySelectorAll('#importSummary dd')[4].textContent,String(h.stage().validation.issues.length));assert.match(h.d.getElementById('importValidation').textContent,/decisions remaining/);
  assert.equal(h.d.getElementById('importConfirm').disabled,true);
  h.d.querySelector('[data-issue-group="document"]').click();assert.equal(h.d.activeElement.id,'importAcceptFlags');
  assert.equal(h.d.querySelectorAll('[data-group="associations"][data-field="confirmed"]').length,3);
  assert.match(h.d.getElementById('importPanel-tests').textContent,/2 products.*2 tests/s);
  h.d.querySelector('[data-view-source]').click();assert.equal(h.d.querySelector('#importSourceReview').open,true);assert.match(h.d.querySelector('#importPanel-source').textContent,/Download original document/);assert.doesNotMatch(h.d.querySelector('#importPanel-source').textContent,/Original extracted proposal|Recent review changes/);h.d.querySelector('#importSourceClose').click();assert.equal(h.w.localStorage.length,0);assert.equal(h.w.sessionStorage.length,0);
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
test('review tabs select one group at a time and workflow Back retains saved values',async()=>{
 const h=await view();try{
  assert.equal(h.d.querySelector('#sfiImports').dataset.step,'review');
  const product=h.d.getElementById('importSection-products');h.d.getElementById('importTab-products').click();await tick(10);
  const reports=h.d.getElementById('importSection-tests');h.d.getElementById('importTab-tests').click();await tick(10);
  assert.equal(product.hidden,true);assert.equal(reports.hidden,false);assert.equal(h.d.querySelectorAll('details').length,0);
  h.d.getElementById('importBack').click();await tick(20);
  assert.equal(h.d.querySelector('#sfiImports').dataset.step,'upload');
  assert.equal(h.w.location.hash,'#upload');
  h.d.getElementById('importContinue').click();await tick(20);
  assert.equal(h.w.location.hash,'#review','The current review step must survive a reload');
  h.d.getElementById('importBack').click();await tick(20);
  assert.equal(h.d.getElementById('importReviewSections').hidden,true);
  assert.equal(h.d.getElementById('importUploadPanel').hidden,false);
  for(const node of h.d.querySelectorAll('#importReview input[id],#importReview textarea[id]'))assert.ok(h.d.querySelector(`label[for="${node.id}"]`));
 }finally{h.close();}
});
test('confirmation uses the saved stage and broadcasts only a change marker',async()=>{
 const h=await view({ready:true});try{
  h.d.getElementById('importContinue').click();await tick(20);h.d.getElementById('importContinue').click();await tick(20);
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

test('initial upload shows only pending items and does not fetch a full review until selected',async()=>{
 const h=await view({open:false});try{
  assert.equal(h.d.querySelector('#sfiImports').dataset.step,'upload');
  assert.equal(h.d.querySelector('#importMain').hidden,true);
  assert.equal(h.d.querySelector('#importIdentityFields').children.length,0);
  assert.equal(h.requests.some(r=>r.url.endsWith('/'+original.id)),false);
  h.d.querySelector('#importQueue [data-open]').click();await tick(20);
  assert.equal(h.d.querySelector('#importMain').hidden,false);
  assert.equal(h.d.querySelector('#importReviewSections').hidden,true);
  assert.equal(h.d.querySelector('#importContinue').textContent,'Review records');
 }finally{h.close();}
});
test('unresolved validation blocks the confirmation stage and opens the issues section',async()=>{
 const h=await view();try{
  h.d.getElementById('importContinue').click();await tick(20);
  h.d.getElementById('importContinue').click();await tick(20);
  assert.equal(h.d.querySelector('#sfiImports').dataset.step,'resolve');
  assert.equal(h.d.getElementById('importIssues').hidden,false);
  assert.match(h.d.getElementById('importMessage').textContent,/Resolve the highlighted/);
  assert.equal(h.d.getElementById('importConfirm').hidden,true);
  assert.equal(h.requests.some(r=>r.url.endsWith('/confirm')),false);
 }finally{h.close();}
});


test('Resolve Issues hides completed record groups and Back restores their editable values',async()=>{
 const payload=JSON.parse(JSON.stringify(original));payload.validation.issues=[{group:'document',key:'source',message:'Review source flags.'}];
 const h=await view({payload});try{const before=h.d.querySelector('[data-group=products][data-field=name]').value;h.d.getElementById('importContinue').click();await tick(20);
  for(const id of ['importIdentity','importSection-products','importSection-tests','importSection-associations'])assert.equal(h.d.getElementById(id).hidden,true,id);
  assert.equal(h.d.getElementById('importAcknowledgements').hidden,false);h.d.getElementById('importBack').click();await tick(20);assert.equal(h.d.getElementById('importSection-products').hidden,false);assert.equal(h.d.querySelector('[data-group=products][data-field=name]').value,before);
 }finally{h.close();}
});


test('source review keeps human-readable previous values, corrected values, staff and timestamps',async()=>{
 const payload=JSON.parse(JSON.stringify(original));payload.events=[{action:'review_saved',staff_id:7,at:'2026-12-03T01:02:03Z',changes:{changes:[{group:'products',key:payload.plan.products[0].key,field:'description',before:'Synthetic original description',after:'Synthetic correction'},{group:'products',key:payload.plan.products[0].key,field:'resolution',before:{action:'new'},after:{action:'correct',note:'Synthetic reviewed reason'}}]}}];
 const h=await view({payload});try{h.d.querySelector('[data-view-source]').click();const text=h.d.getElementById('importPanel-source').textContent;for(const value of ['Synthetic original description','Synthetic correction','Synthetic reviewed reason','Staff #7','2026-12-03T01:02:03Z','Before','After'])assert(text.includes(value),value);assert.doesNotMatch(text,/Original extracted proposal|Recent review changes|target_id|keep_existing/);}finally{h.close();}
});
