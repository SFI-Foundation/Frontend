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
async function view(kind='request',{grant=permissions,own=applicant,late=false,language='en',accessStatus=200,connectionFailure=false,stall=false,search={items:[],total:0,unfiltered_total:0,limit:25,offset:0}}={}){
 const file={request:'manufacturer-access',staff:'manufacturer-accounts',portal:'manufacturer-portal'}[kind];
 const dom=new JSDOM(read('_internal/'+file+'.md')+read('_includes/sfi/nav.html')+read('_includes/sfi/feature-grid.html'),{url:'http://localhost:4500/',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,d=w.document;
 let currentGrant={...grant},currentOwn=structuredClone(own),currentSearch=search,state='authenticated';const calls=[];let poll,release;
 if(language==='es')w.localStorage.setItem('sitePreferences',JSON.stringify({language:'es'}));
 w.SFI_API_BASE='http://localhost:8605';w.BroadcastChannel=undefined;w.confirm=()=>true;
 w.setInterval=fn=>{poll=fn;return 1;};w.clearInterval=()=>{poll=null;};
 if(stall){const timeout=w.setTimeout.bind(w);w.setTimeout=(fn,ms,...args)=>timeout(fn,ms===15000?1:ms,...args);}
 const user=()=>({uid:'test-account',manufacturer_access:currentGrant,preferences:{organization_name:'Synthetic saved preference',job_title:'QA'}});
 w.SFIAuth={snapshot:()=>({state,user:user()}),refresh:async()=>{}};
 w.fetch=async(url,options={})=>{
  calls.push({url,options});let status=200,data;
  if(url.endsWith('/manufacturer-access')){
   if(connectionFailure)throw Error('Isolated network failure');
   if(stall)await new Promise((_,reject)=>options.signal.addEventListener('abort',()=>reject(new w.DOMException('Timed out','AbortError')),{once:true}));
   if(late){late=false;await new Promise(resolve=>release=resolve);}
   if(options.method==='POST'){const b=JSON.parse(options.body);currentOwn={...currentOwn,...b,status:'pending',revision:b.revision+1};}
   data={permissions:currentGrant,access:currentOwn};status=accessStatus;
  }else if(url.endsWith('/manufacturer-accounts/search'))data=currentSearch;
  else if(url.endsWith('/manufacturer-accounts/organizations'))data={items:[{id:1,name:'Synthetic Alpha'}]};
  else if(url.endsWith('/manufacturer-portal'))data=structuredClone(company);
  else {status=404;data={};}
  return {ok:status===200,status,json:async()=>data};
 };
 w.eval(read('assets/js/sfi/localization.js'));
 for(const file of ['manufacturer-access-i18n.js','manufacturer-access-nav.js','manufacturer-access.js'])w.eval(read('_internal/'+file));
 await tick();return {w,d,calls,poll:()=>poll?.(),release:()=>release(),search:value=>{currentSearch=value;},grant:value=>{currentGrant=value;},session:value=>{state=value;w.dispatchEvent(new w.CustomEvent('sfi-session',{detail:{state:value,user:user()}}));},close:()=>w.close()};
}
test('applicants see only their request and no manufacturer choices or staff links',async()=>{
 const h=await view();try{
  assert.equal(h.d.querySelector('#accessContent').hidden,false);assert.match(h.d.querySelector('#accessStatus').textContent,/Pending/);
  assert.equal(h.d.querySelector('#accessRequestForm').elements.company_name.value,'Synthetic Company');
  assert.equal(h.d.querySelector('#navManufacturerRecords').hidden,true);assert.equal(h.d.querySelector('#accountManufacturerAccess').hidden,false);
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
  assert.equal(h.d.querySelector('#navManufacturerRecords').hidden,false);assert.equal(h.d.querySelector('#accountImports'),null);assert.equal(h.d.querySelector('#accountMyManufacturer').hidden,true);
  assert.equal(h.d.querySelector('#accessPrevious').disabled,true);assert.equal(h.d.querySelector('#accessNext').disabled,true);
  assert.equal(h.d.querySelector('#accessEmpty').textContent,'No manufacturer access requests yet');assert.equal(h.d.querySelector('#accessDetail').hidden,true);
  assert.equal(h.d.querySelector('#manufacturerAccess').dataset.accessState,'authorized');assert.equal(h.d.querySelector('#accessMessage').textContent,'');
  h.session('authenticated');h.w.SFIManufacturerUI.translate();await tick();assert.equal(h.d.querySelector('#accessMessage').textContent,'');
 }finally{h.close();}
});
test('delayed staff initialization stays loading until complete and translation preserves the final state',async()=>{
 const h=await view('staff',{grant:{...permissions,staff:true},late:true});try{
  assert.equal(h.d.querySelector('#manufacturerAccess').dataset.accessState,'loading');assert.equal(h.d.querySelector('#manufacturerAccess').getAttribute('aria-busy'),'true');assert.equal(h.d.querySelector('#accessContent').hidden,true);
  h.release();await tick();assert.equal(h.d.querySelector('#manufacturerAccess').dataset.accessState,'authorized');assert.equal(h.d.querySelector('#manufacturerAccess').getAttribute('aria-busy'),'false');
  h.w.SFIManufacturerUI.setLanguage('es');assert.equal(h.d.querySelector('#accessMessage').textContent,'');assert.equal(h.d.querySelector('#accessEmpty').textContent,'Todavía no hay solicitudes de acceso de fabricantes');
 }finally{h.close();}
});
test('denied staff access and connection failures have distinct terminal states',async()=>{
 for(const options of [{accessStatus:401},{accessStatus:403},{accessStatus:404},{accessStatus:500},{connectionFailure:true},{stall:true}]){
  const h=await view('staff',{grant:{...permissions,staff:true},...options});try{
   const denied=[401,403].includes(options.accessStatus);assert.equal(h.d.querySelector('#manufacturerAccess').dataset.accessState,denied?'unauthorized':'error');assert.equal(h.d.querySelector('#manufacturerAccess').getAttribute('aria-busy'),'false');assert.equal(h.d.querySelector('#accessContent').hidden,true);assert.equal(h.d.querySelector('#accessCount').textContent,'');
   assert.equal(h.d.querySelector('#accessMessage').textContent,options.accessStatus===401?'Sign in with your registered account to continue.':options.accessStatus===403?'Authorized SFI staff access is required.':options.accessStatus?'Unable to load access information.':'The service could not be reached. Try again.');
   h.w.SFIManufacturerUI.translate();assert.doesNotMatch(h.d.querySelector('#accessMessage').textContent,/Checking access/);
  }finally{h.close();}
 }
});
test('filtered empty results hide detail and distinguish existing requests from an empty database',async()=>{
 const row={...applicant,id:1,user:{name:'Synthetic reviewer',uid:'qa'}};
 const h=await view('staff',{grant:{...permissions,staff:true},search:{items:[row],total:1,unfiltered_total:1}});try{
  assert.equal(h.d.querySelector('#accessDetail').hidden,false);
  h.search({items:[],total:0,unfiltered_total:1});h.d.querySelector('#accessQuery').value='missing';h.d.querySelector('#accessSearch').dispatchEvent(new h.w.Event('submit',{cancelable:true}));await tick();
  assert.equal(h.d.querySelector('#accessEmpty').textContent,'No accounts match your filters');assert.equal(h.d.querySelector('#accessDetail').hidden,true);assert.equal(h.d.querySelector('#accessPrevious').disabled,true);assert.equal(h.d.querySelector('#accessNext').disabled,true);
  h.w.SFIManufacturerUI.setLanguage('es');assert.equal(h.d.querySelector('#accessEmpty').textContent,'Ninguna cuenta coincide con sus filtros');assert.equal(h.d.querySelector('#accessMessage').textContent,'');
 }finally{h.close();}
});
test('pagination enables only available pages',async()=>{
 const row=id=>({...applicant,id,user:{name:'Synthetic reviewer '+id,uid:'qa-'+id}});
 const h=await view('staff',{grant:{...permissions,staff:true},search:{items:Array.from({length:25},(_,i)=>row(i+1)),total:26,unfiltered_total:26}});try{
  assert.equal(h.d.querySelector('#accessPrevious').disabled,true);assert.equal(h.d.querySelector('#accessNext').disabled,false);
  h.search({items:[row(26)],total:26,unfiltered_total:26});h.d.querySelector('#accessNext').click();await tick();assert.equal(h.d.querySelector('#accessPrevious').disabled,false);assert.equal(h.d.querySelector('#accessNext').disabled,true);
 }finally{h.close();}
});
test('a slow old search cannot replace newer filter results or restart its loading state',async()=>{
 const h=await view('staff',{grant:{...permissions,staff:true}});try{
  const original=h.w.fetch,pending=[];h.w.fetch=(url,options)=>url.endsWith('/manufacturer-accounts/search')?new Promise(resolve=>pending.push(resolve)):original(url,options);
  h.d.querySelector('#accessQuery').value='older';h.d.querySelector('#accessSearch').dispatchEvent(new h.w.Event('submit',{cancelable:true}));
  h.d.querySelector('#accessQuery').value='newer';h.d.querySelector('#accessSearch').dispatchEvent(new h.w.Event('submit',{cancelable:true}));
  const response=total=>({ok:true,status:200,json:async()=>({items:[],total,unfiltered_total:10})});
  pending[1](response(0));await tick();pending[0](response(5));await tick();assert.equal(h.d.querySelector('#accessCount').textContent,'Account results: 0');assert.equal(h.d.querySelector('#manufacturerAccess').dataset.accessState,'authorized');assert.equal(h.d.querySelector('#accessMessage').textContent,'');
 }finally{h.close();}
});
test('manufacturer portal renders only the returned safe projection and read-only controls',async()=>{
 const h=await view('portal',{grant:{...permissions,status:'approved',can_view:true}});try{
  assert.equal(h.d.querySelector('#accessContent').hidden,false);assert.match(h.d.querySelector('#portalCompany').textContent,/Synthetic Alpha/);assert.match(h.d.querySelector('#portalProducts').textContent,/Shared report/);
  assert.equal(h.d.querySelector('#accountMyProducts').hidden,false);assert.equal(h.d.querySelector('#navManufacturerRecords').hidden,true);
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

test('one visible manufacturer card follows verified permissions and clears on logout or loading',async()=>{
 for(const [grant,title,url] of [
  [{...permissions,staff:true,can_view:true},'Manufacturer Dashboard','sfi-manufacturer-management'],
  ...['none','pending','approved','rejected','revoked'].map(status=>[
   {staff:false,can_view:status==='approved',status},status==='approved'?'My Manufacturer':'Manufacturer Resources',status==='approved'?'sfi-my-manufacturer':'about/#manufacturers-role'])
 ]){
  const h=await view('request',{grant});try{
   const card=h.d.querySelector('#manufacturerHomeCard');
   const check=(label,destination)=>{assert.equal(card.hidden,false);assert.equal(card.querySelector('h3').textContent,label);assert.ok(card.getAttribute('href').includes(destination));};
   check(title,url);
   assert.equal(h.d.querySelector('#navManufacturerRecords').hidden,!grant.staff);
   assert.equal(h.d.querySelectorAll('#navManufacturerRecords').length,1);
   if(grant.staff){
    assert.equal(h.d.querySelector('#navManufacturerRecords').textContent,'Manufacturer Records');
    assert.match(h.d.querySelector('#navManufacturerRecords').getAttribute('href'),/sfi-manufacturer-management/);
    for(const id of ['accountImports','accountManufacturerDashboard','accountManufacturerAccounts','accountImportHistory'])assert.equal(h.d.getElementById(id),null);
   }
   for(const state of ['loading','unavailable','guest']){h.session(state);check('Manufacturer Resources','about/#manufacturers-role');}
   h.session('authenticated');check(title,url);
   h.w.SFIManufacturerUI.setLanguage('es');
   h.w.dispatchEvent(new h.w.CustomEvent('sfi-language-preference',{detail:{language:'es'}}));
   check({'Manufacturer Dashboard':'Panel de fabricantes','My Manufacturer':'Mi fabricante','Manufacturer Resources':'Recursos para fabricantes'}[title],url);
   h.session('guest');check('Recursos para fabricantes','about/#manufacturers-role');await tick();
  }finally{h.close();}
 }
});
test('homepage keeps six cards while private destinations remain absent from production',()=>{
 assert.doesNotMatch(read('index.md'),/sfi-home-hero-actions/);
 assert.doesNotMatch(read('index.md'),/sfi-home-quick-links/);
 assert.match(read('_includes/sfi/feature-grid.html'),/sfi_record_management == true/);
 if(process.env.SFI_BUILT_SITE)assert.doesNotMatch(readFileSync(path.join(process.env.SFI_BUILT_SITE,'index.html'),'utf8'),/data-staff-url|data-portal-url|sfi-manufacturer-management/);
});
