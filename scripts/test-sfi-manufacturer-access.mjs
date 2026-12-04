import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {JSDOM} from 'jsdom';
const root=path.resolve(import.meta.dirname,'..'),read=file=>readFileSync(path.join(root,file),'utf8');
const tick=()=>new Promise(resolve=>setTimeout(resolve,30));
const permissions={staff:false,status:'pending',can_view:false,revision:1};
const applicant={status:'pending',revision:1,company_name:'Synthetic Company',business_email:'qa@company.example',position:'QA',verification:'Test-only verification',history:[{action:'requested',at:'2026-12-03T00:00:00Z'}]};
const company={company:{id:1,name:'Synthetic Alpha'},as_of:'2026-12-03',timezone:'America/Los_Angeles',programs:[{id:1,specification:'1.1',status:'unconfirmed'}],products:[{id:1,program_id:1,name:'Synthetic model',description:'Synthetic description',classifications:['QA class'],variations:[],test_ids:[1]}],reports:[{id:1,number:'QA-001'}],tests:[{id:1,report_id:1,report_number:'QA-001',test_type:'Spin Test',current_date_raw:'01/01/2026',expiration_raw:'01/31/2027',status:'Expiring soon',shared:true,shared_models:[{id:1,name:'Synthetic model'},{id:2,name:'Synthetic second model'}]}],overview:{products:1,reports:1,expiring_soon:1,elapsed:0},expirations:[],read_only:true};
async function view(kind='request',{grant=permissions,own=applicant,late=false,language='en'}={}){
 const file={request:'manufacturer-access',staff:'manufacturer-accounts',portal:'manufacturer-portal'}[kind];
 const dom=new JSDOM(read('_internal/'+file+'.md')+read('_includes/sfi/nav.html'),{url:'http://localhost:4500/',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,d=w.document;
 let currentGrant={...grant},currentOwn=structuredClone(own),state='authenticated';const calls=[];let poll,release;
 if(language==='es')w.localStorage.setItem('sitePreferences',JSON.stringify({language:'es'}));
 w.SFI_API_BASE='http://localhost:8605';w.BroadcastChannel=undefined;w.confirm=()=>true;
 w.setInterval=fn=>{poll=fn;return 1;};w.clearInterval=()=>{poll=null;};
 const user=()=>({uid:'test-account',manufacturer_access:currentGrant,preferences:{organization_name:'Synthetic saved preference',job_title:'QA'}});
 w.SFIAuth={snapshot:()=>({state,user:user()}),refresh:async()=>{}};
 w.fetch=async(url,options={})=>{
  calls.push({url,options});let status=200,data;
  if(url.endsWith('/manufacturer-access')){
   if(late){late=false;await new Promise(resolve=>release=resolve);}
   if(options.method==='POST'){const b=JSON.parse(options.body);currentOwn={...currentOwn,...b,status:'pending',revision:b.revision+1};}
   data={permissions:currentGrant,access:currentOwn};
  }else if(url.endsWith('/manufacturer-accounts/search'))data={items:[],total:0,limit:25,offset:0};
  else if(url.endsWith('/manufacturer-accounts/organizations'))data={items:[{id:1,name:'Synthetic Alpha'}]};
  else if(url.endsWith('/manufacturer-portal'))data=structuredClone(company);
  else {status=404;data={};}
  return {ok:status===200,status,json:async()=>data};
 };
 for(const file of ['manufacturer-access-i18n.js','manufacturer-access-nav.js','manufacturer-access.js'])w.eval(read('_internal/'+file));
 await tick();return {w,d,calls,poll:()=>poll?.(),release:()=>release(),grant:value=>{currentGrant=value;},session:value=>{state=value;w.dispatchEvent(new w.CustomEvent('sfi-session',{detail:{state:value,user:user()}}));},close:()=>w.close()};
}
test('applicants see only their request and no manufacturer choices or staff links',async()=>{
 const h=await view();try{
  assert.equal(h.d.querySelector('#accessContent').hidden,false);assert.match(h.d.querySelector('#accessStatus').textContent,/Pending/);
  assert.equal(h.d.querySelector('#accessRequestForm').elements.company_name.value,'Synthetic Company');
  assert.equal(h.d.querySelector('#accountManufacturerAccounts').hidden,true);assert.equal(h.d.querySelector('#accountManufacturerAccess').hidden,false);
  assert.equal(h.calls.some(c=>c.url.includes('/organizations')),false);assert.equal(h.w.localStorage.length,0);
 }finally{h.close();}
});
test('empty requests prefill self-reported profile fields without assigning an organization',async()=>{
 const h=await view('request',{own:null,grant:{...permissions,status:'none',revision:0}});try{
  assert.match(h.d.querySelector('#accessStatus').textContent,/No request/);assert.equal(h.d.querySelector('#accessRequestForm').elements.company_name.value,'Synthetic saved preference');
  h.d.querySelector('#accessRequestForm').elements.business_email.value='qa@company.example';h.d.querySelector('#accessRequestForm').dispatchEvent(new h.w.Event('submit',{bubbles:true,cancelable:true}));await tick();
  const body=JSON.parse(h.calls.find(c=>c.options.method==='POST').options.body);assert.deepEqual(Object.keys(body).sort(),['business_email','company_name','position','revision','verification']);assert.equal(body.revision,0);
 }finally{h.close();}
});
test('staff account management has empty states and authorized organization choices',async()=>{
 const h=await view('staff',{grant:{...permissions,staff:true}});try{
  assert.equal(h.d.querySelector('#accessContent').hidden,false);assert.equal(h.d.querySelector('#accessEmpty').hidden,false);
  assert.equal(h.d.querySelector('#accountManufacturerAccounts').hidden,false);assert.equal(h.d.querySelector('#accountImports').hidden,false);assert.equal(h.d.querySelector('#accountMyManufacturer').hidden,true);
  assert.equal(h.d.querySelector('#accessPrevious').disabled,true);assert.equal(h.d.querySelector('#accessNext').disabled,true);
 }finally{h.close();}
});
test('manufacturer portal renders only the returned safe projection and read-only controls',async()=>{
 const h=await view('portal',{grant:{...permissions,status:'approved',can_view:true}});try{
  assert.equal(h.d.querySelector('#accessContent').hidden,false);assert.match(h.d.querySelector('#portalCompany').textContent,/Synthetic Alpha/);assert.match(h.d.querySelector('#portalProducts').textContent,/Shared report/);
  assert.equal(h.d.querySelector('#accountMyProducts').hidden,false);assert.equal(h.d.querySelector('#accountManufacturerAccounts').hidden,true);
  assert.equal(h.d.querySelectorAll('[data-action=approve],[data-action=import],input[name=manufacturer_id]').length,0);assert.equal(h.w.localStorage.length,0);
 }finally{h.close();}
});
test('revocation polling clears previously rendered records and sidebar',async()=>{
 const h=await view('portal',{grant:{...permissions,status:'approved',can_view:true}});try{
  h.grant({...permissions,status:'revoked'});await h.poll();await tick();
  assert.equal(h.d.querySelector('#accessContent').hidden,true);assert.equal(h.d.querySelector('#portalProducts').textContent,'');assert.equal(h.d.querySelector('#portalCompany').textContent,'');
 }finally{h.close();}
});
test('logout clears inputs and late request responses cannot restore private content',async()=>{
 const h=await view('request',{late:true});try{
  h.session('guest');h.release();await tick();assert.equal(h.d.querySelector('#accessContent').hidden,true);assert.equal(h.d.querySelector('#accessRequestForm').elements.company_name.value,'');assert.equal(h.d.querySelector('#accessStatus').textContent,'');
 }finally{h.close();}
});
test('restoring a browser history entry reauthorizes and restarts revocation checks',async()=>{
 const h=await view('portal',{grant:{...permissions,status:'approved',can_view:true}});try{
  h.w.dispatchEvent(new h.w.Event('pagehide'));assert.equal(h.d.querySelector('#portalCompany').textContent,'');
  const event=new h.w.Event('pageshow');Object.defineProperty(event,'persisted',{value:true});h.w.dispatchEvent(event);await tick();
  assert.equal(h.d.querySelector('#accessContent').hidden,false);h.grant({...permissions,status:'revoked'});await h.poll();await tick();assert.equal(h.d.querySelector('#accessContent').hidden,true);
 }finally{h.close();}
});
test('Spanish and English interface translations remain local and retain source values',async()=>{
 const h=await view('request',{language:'es'});try{
  assert.equal(h.d.querySelector('#accessHeading').textContent,'Solicitud de acceso de fabricante');assert.match(h.d.querySelector('#accessStatus').textContent,/Pendiente/);
  const original=h.d.querySelector('#accessRequestForm').elements.company_name.value;
  h.d.querySelector('#accessLanguage').value='en';h.d.querySelector('#accessLanguage').dispatchEvent(new h.w.Event('change'));assert.equal(h.d.querySelector('#accessHeading').textContent,'Manufacturer Access Request');assert.equal(h.d.querySelector('#accessRequestForm').elements.company_name.value,original);
  assert.ok(h.calls.every(c=>c.url.startsWith('http://localhost:8605/')));
 }finally{h.close();}
});
test('private account artifacts remain absent from supplied production output',()=>{
 if(!process.env.SFI_BUILT_SITE)return;
 for(const name of ['sfi-manufacturer-access','sfi-manufacturer-accounts','sfi-my-manufacturer','_internal/manufacturer-access.js','_internal/manufacturer-access-nav.js','_internal/manufacturer-access-i18n.js','_internal/manufacturer-access.css'])assert.equal(existsSync(path.join(process.env.SFI_BUILT_SITE,name)),false,name);
 assert.doesNotMatch(readFileSync(path.join(process.env.SFI_BUILT_SITE,'sfi-profile/index.html'),'utf8'),/profileManufacturerAccess/);
});
