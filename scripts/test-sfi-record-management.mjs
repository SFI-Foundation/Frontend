import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {JSDOM} from 'jsdom';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const tick=()=>new Promise(r=>setTimeout(r,20));
async function setup(){
 const dom=new JSDOM(read('_internal/manufacturer-records.md'),{url:'http://localhost:4500/sfi-manufacturer-records/',runScripts:'outside-only'}),w=dom.window,d=w.document;
 w.SFI_API_BASE='http://localhost:8605';w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;};
 let lang='en';w.SFIManufacturerUI={language:()=>lang,setLanguage:v=>{lang=v;w.dispatchEvent(new w.Event('sfi-manufacturer-language'));}};
 const maker={id:1,key:'1',name:'Synthetic private maker',manufacturer_id:1,revision:0,archived:false,details:{}};
 const report={id:1,key:'1',number:'QA-001',manufacturer_id:1,laboratory:'',revision:0,details:{}};
 const calls=[],catalog={manufacturers:[maker],products:[],enrollments:[],reports:[report],tests:[],associations:[],staff:[{id:7,name:'Synthetic staff'}],specifications:[]};
 let fail=false;
 w.fetch=async(url,options)=>{
  const path=url.split('/records')[1],body=options.body?JSON.parse(options.body):null;calls.push({url,options,body});
  let status=200,data=catalog;
  if(path==='/manufacturers/1')data={...maker,record_type:'manufacturers',impact:'qa-impact',source_refs:[],affected_products:[]};
  else if(path==='/reports/1')data={...report,record_type:'reports',impact:'qa-impact',source_refs:[],affected_products:[{id:2,name:'Synthetic model 2'},{id:3,name:'Synthetic model 3'}]};
  else if(path==='/history')data={items:[],total:0,offset:0,limit:25};
  if(options.method==='PATCH'&&fail){status=409;data={message:'Stale',code:'conflict'};}
  return {ok:status===200,status,json:async()=>data};
 };
 for(const file of ['record-management-i18n.js','record-management.js'])w.eval(read('_internal/'+file));
 w.dispatchEvent(new w.CustomEvent('sfi-records-loaded',{detail:{capabilities:{record_management:true}}}));await tick();
 return {w,d,calls,catalog,fail:()=>fail=true,close:()=>w.close()};
}
test('management is capability gated and clears forms/history on logout without storage',async()=>{
 const h=await setup();try{
  assert.equal(h.d.querySelector('#managementToolbar').hidden,false);
  h.d.querySelector('[data-manage=create][data-kind=manufacturers]').click();await tick();
  assert.equal(h.d.querySelector('#recordEditor').open,true);h.d.querySelector('[name=name]').value='Synthetic confidential draft';
  h.w.dispatchEvent(new h.w.CustomEvent('sfi-session',{detail:{state:'guest'}}));
  assert.equal(h.d.querySelector('#recordEditor').open,false);assert.equal(h.d.querySelector('#editorBody').textContent,'');assert.equal(h.d.querySelector('#auditResults').textContent,'');
  assert.equal(h.w.localStorage.length,0);assert.equal(h.w.sessionStorage.length,0);
 }finally{h.close();}
});
test('shared report form lists every affected product and requires explicit review',async()=>{
 const h=await setup();try{
  h.d.querySelector('#recordsDetail').innerHTML='<button data-manage="edit" data-kind="reports" data-key="1">Edit</button>';
  h.d.querySelector('#recordsDetail button').click();await tick();
  assert.match(h.d.querySelector('#editorBody').textContent,/Synthetic model 2/);assert.match(h.d.querySelector('#editorBody').textContent,/Synthetic model 3/);
  assert.equal(h.d.querySelector('#recordAffected').required,true);assert.equal(h.d.querySelector('[name=reason]').required,true);
  h.d.querySelector('#editorClose').click();assert.equal(h.d.querySelector('#recordEditor').open,false);
 }finally{h.close();}
});
test('stale edits retain the draft and offer server reload rather than overwriting',async()=>{
 const h=await setup();try{
  h.d.querySelector('#recordsDetail').innerHTML='<button data-manage="edit" data-kind="manufacturers" data-key="1">Edit</button>';
  h.d.querySelector('#recordsDetail button').click();await tick();h.fail();
  h.d.querySelector('[name=phone]').value='Synthetic draft';h.d.querySelector('[name=reason]').value='Synthetic correction';
  h.d.querySelector('#recordEditForm').dispatchEvent(new h.w.Event('submit',{cancelable:true}));await tick();
  assert.equal(h.d.querySelector('[name=phone]').value,'Synthetic draft');assert.equal(h.d.querySelector('#editorReload').hidden,false);
  assert.match(h.d.querySelector('#editorStatus').textContent,/Reload current values/);
  const write=h.calls.find(c=>c.options.method==='PATCH');assert.equal(write.body.revision,0);assert.equal(write.body.impact,'qa-impact');assert.deepEqual(write.body.affected_products,[]);
  h.d.querySelector('#editorReload').click();await tick();assert.equal(h.d.querySelector('[name=phone]').value,'');
 }finally{h.close();}
});
test('local Spanish labels leave private names and editable values unchanged',async()=>{
 const h=await setup();try{
  h.w.SFIManufacturerUI.setLanguage('es');assert.match(h.d.querySelector('#managementToolbar').textContent,/Añadir fabricante/);
  assert.equal(h.d.querySelector('#managementManufacturer option').textContent,'Synthetic private maker');
  h.d.querySelector('[data-manage=create][data-kind=manufacturers]').click();await tick();assert.equal(h.d.querySelector('#editorHeading').textContent,'Añadir fabricante');
  assert.match(h.d.querySelector('#recordEditForm').textContent,/Nombre de la empresa/);assert.match(h.d.querySelector('#recordEditForm').textContent,/Motivo del cambio/);
  assert.ok(h.calls.every(c=>c.url.startsWith('http://localhost:8605/')));
 }finally{h.close();}
});
test('audit filters stay in POST bodies, show empty state and disable unavailable pages',async()=>{
 const h=await setup();try{
  h.d.querySelector('[data-manage=history]').click();await tick();
  const c=h.calls.find(c=>c.url.endsWith('/history'));assert.equal(c.options.method,'POST');assert.equal(c.options.cache,'no-store');assert.equal(c.options.credentials,'include');
  assert.equal(c.options.headers['X-Requested-With'],'XMLHttpRequest');
  assert.equal(h.d.querySelector('#auditPrevious').disabled,true);assert.equal(h.d.querySelector('#auditNext').disabled,true);
  assert.match(h.d.querySelector('#auditStatus').textContent,/No audit events/);
 }finally{h.close();}
});
test('default and production output excludes all administrative editing assets',()=>{
 assert.match(read('_config.yml'),/sfi_record_management: false/);
 if(process.env.SFI_BUILT_SITE)for(const name of ['record-management.js','record-management-i18n.js','record-management.css'])assert.equal(existsSync(process.env.SFI_BUILT_SITE+'/_internal/'+name),false);
});
