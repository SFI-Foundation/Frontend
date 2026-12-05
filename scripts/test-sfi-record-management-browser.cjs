/* Explicit isolated API required. No private screenshots, traces or response logging. */
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const cfg=JSON.parse(fs.readFileSync(process.env.SFI_ACCESS_TEST_CONFIGURATION));
assert.equal(cfg.isolated_access_test,true);assert.equal(cfg.api,'http://localhost:8615');
let stage='launch';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--no-sandbox']});
 const errors=[];
 try{
  const c=await b.newContext({viewport:{width:1366,height:900}});
  await c.route('http://localhost:8605/**',r=>r.continue({url:r.request().url().replace('http://localhost:8605',cfg.api)}));
  const p=await c.newPage();p.on('pageerror',e=>errors.push(e.name));
  const base='http://localhost:8605/api/sfi/private/records';
  async function rpc(path='',method='GET',body){return p.evaluate(async({url,method,body})=>{const r=await fetch(url,{method,credentials:'include',headers:method==='GET'?undefined:{'Content-Type':'application/json','X-Requested-With':'XMLHttpRequest'},body:body===undefined?undefined:JSON.stringify(body)});return {status:r.status,body:await r.json()};},{url:base+path,method,body});}
  const ready=async()=>{await p.locator('#managementToolbar:not([hidden])').waitFor();await p.locator('#recordEditor').waitFor({state:'hidden'});};
  const click=async(kind,key,action='edit')=>{const target=p.locator('#recordEditor [data-manage="'+action+'"][data-kind="'+kind+'"][data-key="'+key+'"]').first();await target.evaluate(el=>{const panel=el.closest('[role=tabpanel]');if(panel?.hidden)document.querySelector('[aria-controls="'+panel.id+'"]').click();});await target.click();await p.locator('#recordEditForm').waitFor();};
  async function reason(){await p.locator('#recordEditForm [name=reason]').fill('Isolated Phase 2D browser verification');}
  async function save(kind,key='',action='edit'){
   await reason();if(await p.locator('#recordAffected').count())await p.locator('#recordAffected').check();
   const invalid=await p.locator('#recordEditForm').evaluate(f=>[...f.elements].filter(e=>e.willValidate&&!e.validity.valid).map(e=>e.name));assert.deepEqual(invalid,[],'Invalid form fields: '+invalid.join(','));
   const result=p.waitForResponse(r=>r.url().endsWith('/records/'+kind+(key?'/'+key:'')+(['archive','restore'].includes(action)?'/'+action:''))&&r.request().method()!=='GET');
   await p.locator('#recordSave').click();const r=await result;assert([200,201].includes(r.status()));const data=await r.json();await ready();return data;
  }
  async function panel(){await ready();await p.locator('[data-manage=manufacturer]').click();await p.locator('#recordEditor[open]').waitFor();}
  async function editProduct(id,action='edit'){
   await panel();await click('products',id,action);
  }
  async function associations(id){
   await panel();const target=p.locator('#recordEditor [data-manage=associations][data-key="'+id+'"]').first();await target.evaluate(el=>{const panel=el.closest('[role=tabpanel]');if(panel?.hidden)document.querySelector('[aria-controls="'+panel.id+'"]').click();});await target.click();
  }
  stage='normal staff sign-in';await p.goto('http://localhost:4500/login/');await p.locator('#loginUid').fill(cfg.staff.uid);await p.locator('#loginPass').fill(cfg.staff.password);await p.locator('#loginBtn').click();await p.locator('#profileCard:not(.sfi__hidden)').waitFor();
  await p.goto('http://localhost:4500/sfi-manufacturer-accounts/');await ready();
  stage='create manufacturer and contacts';await p.locator('[data-manage=create][data-kind=manufacturers]').click();await p.locator('#recordEditForm [name=name]').fill('Synthetic Phase 2D QA '+Date.now());await p.locator('#recordEditForm [name=email]').fill('qa@manufacturer.example');const maker=await save('manufacturers');
  await p.locator('#managementManufacturer').selectOption(String(maker.id));
  stage='enrollment';await panel();await click('enrollments','','create');await p.locator('#recordEditForm [name=specification]').selectOption('1.1');const program=await save('enrollments');
  stage='products materials and classes';const products=[];
  for(const n of [1,2]){await panel();await click('products','','create');await p.locator('#recordEditForm [name=name]').fill('Synthetic QA Model '+n);await p.locator('#recordEditForm [name=description]').fill('Synthetic browser verification model '+n);await p.locator('#recordEditForm [name=materials]').fill('Synthetic alloy');await p.locator('#recordEditForm [name=variations]').fill('Synthetic variant');await p.locator('#recordEditForm [name=classifications]').fill('QA');products.push(await save('products'));}
  stage='report and explicit test outcomes';await panel();await click('reports','','create');await p.locator('#recordEditForm [name=number]').fill('QA-ADMIN-001');await p.locator('#recordEditForm [name=laboratory]').fill('Synthetic QA Lab');const report=await save('reports');
  await panel();await click('reports',report.id);await click('tests','','create');await p.locator('#recordEditForm [name=test_type]').fill('Synthetic spin test');await p.locator('#recordEditForm [name=description]').fill('Synthetic signed report evidence');await p.locator('#recordEditForm [name=current_date]').fill('2026-01-31');await p.locator('#recordEditForm [name=expiration_date]').fill('2027-01-31');await p.locator('#recordEditForm [name=result]').selectOption('passed');await p.locator('#recordEditForm [name=outcome_basis]').fill('Synthetic explicitly signed outcome for isolated QA');await p.locator('#recordEditForm [name=review_status]').selectOption('resolved');const test=await save('tests');
  stage='shared associations';
  for(const product of products){
   await associations(product.id);await click('associations','','create');await p.locator('#recordEditForm [name=test_id]').selectOption(String(test.id));await p.locator('#recordEditForm [name=state]').selectOption('source_stated');await p.locator('#recordEditForm [name=basis]').fill('Synthetic report explicitly lists this model');await save('associations');
  }
  stage='shared-report impact confirmation';await panel();await click('reports',report.id);assert.equal(await p.locator('.sfi-management-impact li').count(),2);await p.locator('#recordEditForm [name=laboratory]').fill('Synthetic corrected laboratory');await reason();assert.equal(await p.locator('#recordEditForm').evaluate(f=>f.checkValidity()),false);await save('reports',report.id);
  stage='superseding report';await panel();await click('reports','','create');await p.locator('#recordEditForm [name=number]').fill('QA-ADMIN-002');await p.locator('#recordEditForm [name=supersedes_id]').selectOption(String(report.id));await save('reports');
  stage='product correction and stale conflict';await editProduct(products[0].id);await p.locator('#recordEditForm [name=description]').fill('Synthetic unsaved draft');
  const current=(await rpc('/products/'+products[0].id)).body;
  const values={enrollment_id:program.id,name:current.name,description:'Synthetic concurrent correction',identity_status:'confirmed',materials:current.materials,variations:current.variations,classifications:current.classifications};
  assert.equal((await rpc('/products/'+current.key,'PATCH',{values,revision:current.revision,impact:current.impact,affected_products:[],reason:'Synthetic concurrent staff edit'})).status,200);
  await reason();await p.locator('#recordSave').click();await p.locator('#editorReload:not([hidden])').waitFor();assert.equal(await p.locator('#recordEditForm [name=description]').inputValue(),'Synthetic unsaved draft');await p.locator('#editorReload').click();await p.waitForFunction(()=>document.querySelector('#recordEditForm [name=description]')?.value==='Synthetic concurrent correction');await p.locator('#recordEditForm [name=description]').fill('Synthetic reviewed correction');await save('products',products[0].id);
  stage='archive restore';await editProduct(products[0].id,'archive');await save('products',products[0].id,'archive');assert.equal((await rpc('/products/'+products[0].id)).body.archived,true);await panel();await p.locator('#managementRecordFilter').selectOption('archived');await click('products',products[0].id,'restore');await save('products',products[0].id,'restore');await panel();await p.locator('#managementRecordFilter').selectOption('active');await p.locator('#editorClose').click();
  stage='remove and restore incorrect association';let link=(await rpc()).body.associations.find(a=>a.product_id===products[0].id);
  await associations(products[0].id);await click('associations',link.key);await click('associations',link.key,'archive');await save('associations',link.key,'archive');
  await associations(products[0].id);await click('associations',link.key);await click('associations',link.key,'restore');await save('associations',link.key,'restore');
  stage='audit filters and before after';await p.locator('[data-manage=history]').first().click();await p.locator('#auditManufacturer').selectOption(String(maker.id));await p.locator('#auditFilters button[type=submit]').click();await p.waitForFunction(()=>document.querySelectorAll('#auditResults [data-sfi-dialog-open]').length>0);await p.locator('#auditResults > div > [data-sfi-dialog-open]').first().click();assert(await p.locator('#auditResults table').first().isVisible());
  const history=(await rpc('/history','POST',{manufacturer_id:maker.id})).body;assert(history.items.some(e=>e.action==='disassociate'));assert(history.items.every(e=>e.actor_id&&e.at&&e.reason&&e.before&&e.after));
  stage='Spanish themes mobile keyboard';await p.evaluate(()=>SitePreferences.applyLanguage('es'));assert.equal(await p.locator('#recordAuditHeading').textContent(),'Historial de auditoría');await p.evaluate(()=>SitePreferences.applyPreferences({...SitePreferences.PRESETS.Midnight,language:'es'}));
  for(const width of [1366,390]){await p.setViewportSize({width,height:900});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
  await p.locator('#auditClose').click();await p.locator('[data-manage=create][data-kind=manufacturers]').click();assert.equal(await p.locator('#editorHeading').textContent(),'Añadir fabricante');await p.keyboard.press('Escape');assert.equal(await p.locator('#recordEditor').isVisible(),false);
  stage='read-only manufacturer sees reviewed dates and outcomes';
  const viewerContext=await b.newContext({viewport:{width:1366,height:900}});
  await viewerContext.route('http://localhost:8605/**',r=>r.continue({url:r.request().url().replace('localhost:8605','localhost:8615')}));
  const viewer=await viewerContext.newPage();viewer.on('pageerror',e=>errors.push(e.name));
  const credentials={uid:'record-qa-'+Date.now(),password:require('node:crypto').randomBytes(24).toString('base64url'),name:'Synthetic read-only reviewer'};
  await viewer.goto('http://localhost:4500/login/#register');await viewer.locator('#regName').fill(credentials.name);await viewer.locator('#regUid').fill(credentials.uid);await viewer.locator('#regPass').fill(credentials.password);await viewer.locator('#regBtn').click();await viewer.waitForURL('**/sfi-account-interests/?onboarding=1');
  await viewer.goto('http://localhost:4500/sfi-manufacturer-access/');await viewer.locator('#accessRequestForm').waitFor();
  await viewer.locator('[name=company_name]').fill('Synthetic QA applicant');await viewer.locator('[name=business_email]').fill('qa@manufacturer.example');await viewer.locator('[name=position]').fill('Synthetic QA owner');await viewer.locator('#accessSubmit').click();await viewer.waitForFunction(()=>document.querySelector('#accessStatus').textContent.includes('Pending'));
  const approval=await p.evaluate(async({uid,manufacturer_id})=>{
   const post=async(path,body)=>{const r=await fetch('http://localhost:8605/api/sfi/private'+path,{method:'POST',credentials:'include',headers:{'Content-Type':'application/json','X-Requested-With':'XMLHttpRequest'},body:JSON.stringify(body)});return {status:r.status,body:await r.json()};};
   const search=await post('/manufacturer-accounts/search',{query:uid});if(search.status!==200||search.body.items.length!==1)return 0;
   const row=search.body.items[0];return (await post('/manufacturer-accounts/'+row.id+'/decision',{revision:row.revision,action:'approve',manufacturer_id,reason:'Isolated reviewed-date and outcome verification'})).status;
  },{uid:credentials.uid,manufacturer_id:maker.id});assert.equal(approval,200);
  await viewer.goto('http://localhost:4500/sfi-my-manufacturer/');await viewer.locator('#accessContent:not([hidden])').waitFor();
  assert.match(await viewer.locator('#portalProducts').textContent(),/2026-01-31/);assert.match(await viewer.locator('#portalProducts').textContent(),/Passed/);
  await viewer.locator('#accessLanguage').selectOption('es');assert.match(await viewer.locator('#portalProducts').textContent(),/Superada/);
  assert.equal(await viewer.evaluate(async()=>{const r=await fetch('http://localhost:8605/api/sfi/private/records/history',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json','X-Requested-With':'XMLHttpRequest'},body:'{}'});return r.status;}),403);
  await viewer.setViewportSize({width:390,height:844});assert(await viewer.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await viewer.evaluate(()=>SFIAuth.signOut());await viewer.locator('#accessContent').waitFor({state:'hidden'});await viewerContext.close();
  stage='logout clears private editing/history';await p.evaluate(()=>SFIAuth.signOut());await p.locator('#managementToolbar').waitFor({state:'hidden'});assert.equal(await p.locator('#editorBody').textContent(),'');assert.equal(await p.locator('#auditResults').textContent(),'');assert.equal(errors.length,0);
  console.log(JSON.stringify({pass:true,pageErrors:0,screenshots:0,liveMutations:0,checks:['manufacturer contacts','program enrollment','product materials variations classifications','test reports and explicit outcomes','shared report review','superseding report','stale edits and reload','manual correction','archive restore','association removal restore','audit filters comparisons','read-only manufacturer reviewed dates and bilingual outcomes','English Spanish','dark theme responsive keyboard','logout clearing']}));
  fs.writeFileSync(cfg.directory+'/record-management-browser-result.json',JSON.stringify({pass:true,manufacturer_id:maker.id,report_id:report.id,test_id:test.id,products:products.map(p=>p.id)},null,2));
 }catch(e){console.log(JSON.stringify({pass:false,stage,type:e.constructor.name}));fs.writeFileSync(cfg.directory+'/record-management-browser-failure.txt',stage+'\n'+e.stack);process.exitCode=1;}
 finally{await b.close();}
})();
