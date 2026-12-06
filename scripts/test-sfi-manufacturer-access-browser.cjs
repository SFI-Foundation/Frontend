/* Disposable accounts and private copied database only. Never captures private DOM. */
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const configuration=JSON.parse(fs.readFileSync(process.env.SFI_ACCESS_TEST_CONFIGURATION));
assert.equal(configuration.isolated_access_test,true,'A prepared isolated access-test configuration is required');
assert.equal(configuration.api,'http://localhost:8615','Mutation tests must use the dedicated isolated API');
const frontend='http://localhost:4500',api='http://localhost:8605/api/sfi/private';
const headers={'Content-Type':'application/json','X-Requested-With':'XMLHttpRequest'};
let stage='launch';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--no-sandbox']});
 const sessions={},errors=[];let externalRequests=0;
 async function pageFor(name,registration=false){
  const credentials=name==='staff'?configuration.staff:configuration.accounts[name];
  const context=await browser.newContext({viewport:{width:1366,height:900}});
  await context.route('http://localhost:8605/**',r=>r.continue({url:r.request().url().replace('http://localhost:8605',configuration.api)}));
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.name));page.on('dialog',d=>d.accept());
  await page.goto(frontend+'/login/'+(registration?'#register':''));
  if(registration){await page.locator('#regName').fill(credentials.name);await page.locator('#regUid').fill(credentials.uid);await page.locator('#regPass').fill(credentials.password);await page.locator('#regBtn').click();}
  else{await page.locator('#loginUid').fill(credentials.uid);await page.locator('#loginPass').fill(credentials.password);await page.locator('#loginBtn').click();}
  if(registration){await page.waitForURL('**/sfi-account-interests/?onboarding=1',{timeout:45000});await page.locator('#profileContent:not([hidden])').waitFor();}
  else await page.locator('#profileCard:not(.sfi__hidden)').waitFor({timeout:45000});
  sessions[name]={page,context};return page;
 }
 async function rpc(page,path,method='GET',body){return page.evaluate(async({url,method,body,headers})=>{const r=await fetch(url,{method,credentials:'include',headers:method==='GET'?undefined:headers,body:body===undefined?undefined:JSON.stringify(body)});let data;try{data=await r.json();}catch{}return {status:r.status,body:data};},{url:api+path,method,body,headers});}
 async function requestFor(name){
  const p=sessions[name].page;await p.goto(frontend+'/sfi-manufacturer-access/');await p.locator('#accessContent:not([hidden])').waitFor();
  const form=p.locator('#accessRequestForm');await form.locator('[name=company_name]').fill('Isolated account verification '+name);await form.locator('[name=business_email]').fill(name+'@company.example');await form.locator('[name=position]').fill('Compliance reviewer');await form.locator('[name=verification]').fill('Isolated automated verification; no live account approval');
  await form.locator('button').click();await p.waitForFunction(()=>document.querySelector('#accessStatus').textContent.includes('Pending'));
  assert.equal((await rpc(p,'/manufacturer-portal')).status,403);assert.equal(await p.locator('#navManufacturerRecords').isVisible(),false);
 }
 async function decision(name,action,maker){
  const p=sessions.staff.page;await p.goto(frontend+'/sfi-manufacturer-accounts/');await p.locator('#accessContent:not([hidden])').waitFor();
  const button=p.locator('#accessResults button').filter({hasText:configuration.accounts[name].name});await button.click();await p.locator('#accessReason').waitFor();
  if(action==='Approve')await p.locator('#accessOrganization').selectOption(String(maker));
  await p.locator('#accessReason').fill('Isolated automated staff verification');
  const response=p.waitForResponse(r=>r.url().includes('/decision')&&r.request().method()==='POST');
  await p.getByRole('button',{name:action,exact:true}).click();const r=await response;assert.equal(r.status(),200);await p.waitForFunction(()=>document.querySelector('#accessMessage').textContent==='Decision saved.');return r.json();
 }
 async function checkFilters(expectedApproved){
  const p=sessions.staff.page;await p.goto(frontend+'/sfi-manufacturer-accounts/');await p.locator('#accessContent:not([hidden])').waitFor();
  await p.locator('#accessQuery').fill('no-accounts-with-this-filter');await p.locator('#accessSearch button').click();await p.waitForFunction(()=>document.querySelector('#accessEmpty').textContent==='No accounts match your filters'&&!document.querySelector('#accessEmpty').hidden);
  assert.equal(await p.locator('#accessDetail').isVisible(),false);assert(await p.locator('#accessPrevious').isDisabled());assert(await p.locator('#accessNext').isDisabled());assert.equal(await p.locator('#accessMessage').textContent(),'');
  await p.locator('#accessQuery').fill('');await p.locator('#accessFilter').selectOption('approved');await p.waitForFunction(count=>document.querySelectorAll('#accessResults button').length===count&&document.querySelector('#manufacturerAccess').dataset.accessState==='authorized',expectedApproved);
 }
 try{
  stage='guest';const guest=await browser.newPage();await guest.goto(frontend+'/sfi-manufacturer-access/');await guest.locator('#accessGate:not([hidden])').waitFor();assert.equal(await guest.locator('#accessContent').isVisible(),false);await guest.close();
  stage='authorized empty accounts';const staff=await pageFor('staff');await staff.goto(frontend+'/sfi-manufacturer-accounts/');await staff.locator('#accessContent:not([hidden])').waitFor();assert.equal(await staff.locator('#accessMessage').textContent(),'');assert.equal(await staff.locator('#accessEmpty').textContent(),'No manufacturer access requests yet');assert.equal(await staff.locator('#accessDetail').isVisible(),false);assert(await staff.locator('#accessPrevious').isDisabled());assert(await staff.locator('#accessNext').isDisabled());
  await staff.evaluate(()=>window.SFIAuth.refresh(true));assert.equal(await staff.locator('#accessMessage').textContent(),'');await staff.evaluate(()=>SitePreferences.applyLanguage('es'));assert.equal(await staff.locator('#accessMessage').textContent(),'');await staff.evaluate(()=>SitePreferences.applyLanguage('en'));
  stage='registration and onboarding';const alice=await pageFor('alice',true);await alice.goto(frontend+'/sfi-account-interests/');await alice.locator('#profileContent:not([hidden])').waitFor();
  await alice.locator('input[name=involvement][value=manufacturer]').check();await alice.locator('input[name=involvement][value=sfi_staff]').check();await alice.locator('#pref-organization_name').fill('Unverified profile claim');await alice.locator('#pref-job_title').fill('Unverified title');await alice.locator('#preferencesSave').click();
  await alice.waitForFunction(()=>document.querySelector('#preferencesStatus').textContent.includes('saved'));
  assert.equal((await rpc(alice,'/manufacturer-portal')).status,403);assert.equal((await rpc(alice,'/manufacturer-accounts/organizations')).status,403);
  stage='pending requests';await requestFor('alice');
  for(const name of ['bob','carol','dave']){await pageFor(name,true);await requestFor(name);}
  stage='staff accounts and administration';await staff.goto(frontend+'/admin/');await staff.locator('#adminManufacturerAccounts:not([hidden])').waitFor();assert.equal(await staff.locator('#admMain').evaluate(e=>e.classList.contains('adm-hidden')),false);
  for(const name of ['alice','bob'])await decision(name,'Approve',configuration.manufacturers[0]);await decision('carol','Approve',configuration.manufacturers[1]);
  stage='approved manufacturer homepage access';await alice.goto(frontend+'/');await alice.waitForFunction(()=>window.SFIAuth?.snapshot().user?.manufacturer_access?.can_view===true);assert.equal(await alice.locator('#staffManufacturerCard').isVisible(),false);assert.equal(await alice.locator('#navManufacturerRecords').isVisible(),false);
  stage='account search and filtering';await checkFilters(3);
  stage='manufacturer portal and isolation';const payloads={};
  for(const name of ['alice','bob','carol']){
   const p=sessions[name].page;await p.goto(frontend+'/sfi-my-manufacturer/');await p.locator('#accessContent:not([hidden])').waitFor();
   payloads[name]=(await rpc(p,'/manufacturer-portal')).body;assert.equal(payloads[name].company.id,configuration.manufacturers[name==='carol'?1:0]);
   assert.equal(await p.locator('#navManufacturerRecords').isVisible(),false);await p.locator('#accountToggle').click();assert(await p.locator('#accountMyProducts').isVisible());await p.locator('#accountToggle').click();
   assert.equal((await rpc(p,'/imports/capabilities')).status,403);assert.equal((await rpc(p,'/manufacturers')).status,403);
  }
  assert.deepEqual(payloads.alice.products,payloads.bob.products);
  for(const p of payloads.carol.products)assert.equal((await rpc(alice,'/manufacturer-portal/products/'+p.id)).status,404);
  for(const r of payloads.carol.reports)assert.equal((await rpc(alice,'/manufacturer-portal/reports/'+r.id)).status,404);
  assert.equal((await rpc(alice,'/manufacturer-portal/manufacturers/'+configuration.manufacturers[1])).status,404);
  assert.equal((await rpc(alice,'/manufacturer-portal/search','POST',{query:'',manufacturer_id:configuration.manufacturers[1]})).status,400);
  assert.equal((await rpc(alice,'/manufacturer-portal','PATCH',{})).status,405);
  stage='localization themes keyboard and mobile';
  await alice.locator('#accessLanguage').selectOption('es');assert.equal(await alice.locator('#accessHeading').textContent(),'Mi fabricante');assert.equal(await alice.locator('#portalCompany h2').textContent(),payloads.alice.company.name);await alice.locator('#accessLanguage').selectOption('en');
  for(const racingTheme of await alice.evaluate(()=>SFIRacingThemes.ids))for(const appearance of ['light','dark']){await alice.evaluate(({racingTheme,appearance})=>SFIRacingThemes.apply({...SFIPreferences.get(),racingTheme,appearance}),{racingTheme,appearance});for(const width of [1366,390]){await alice.setViewportSize({width,height:900});await alice.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));assert(await alice.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}assert(await alice.locator('#portalCompany').isVisible());assert.equal(await alice.locator('[data-manage]').count(),0);}
  await alice.evaluate(()=>window.SitePreferences.applyPreferences(window.SitePreferences.PRESETS.Midnight));
  for(const width of [1366,390]){await alice.setViewportSize({width,height:900});await alice.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));assert(await alice.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
  if(await alice.locator('#navToggle').isVisible()&&await alice.locator('#navToggle').getAttribute('aria-expanded')==='false')await alice.locator('#navToggle').click();
  await alice.locator('#accountToggle').focus();await alice.keyboard.press('ArrowDown');await alice.locator('#accountMenu').waitFor();await alice.keyboard.press('Escape');assert.equal(await alice.locator('#accountToggle').getAttribute('aria-expanded'),'false');
  stage='active-session revocation';await decision('alice','Revoke');await alice.bringToFront();assert.equal((await rpc(alice,'/manufacturer-portal')).status,403);await alice.locator('#accessContent').waitFor({state:'hidden',timeout:15000});assert.equal(await alice.locator('#portalProducts').textContent(),'');await checkFilters(2);
  stage='rejection and resubmission';await decision('dave','Reject');const dave=sessions.dave.page;await dave.reload();await dave.waitForFunction(()=>document.querySelector('#accessStatus').textContent.includes('Rejected'));await requestFor('dave');
  stage='persistence';await sessions.bob.page.reload();await sessions.bob.page.locator('#accessContent:not([hidden])').waitFor();assert.equal((await rpc(sessions.bob.page,'/manufacturer-portal')).status,200);
  stage='logout';await sessions.carol.page.evaluate(()=>window.SFIAuth.signOut());await sessions.carol.page.locator('#accessContent').waitFor({state:'hidden'});assert.equal(await sessions.carol.page.locator('#portalCompany').textContent(),'');
  assert.equal(errors.length,0);
  const result={pass:true,privateScreenshots:0,pageErrors:errors.length,checks:['authorized empty state remains stable after session refresh and translation','empty filter states and pagination','account searching and status filtering','normal registration','self-reported preferences cannot grant access','pending requests','staff administration link','staff approval/rejection','multiple users in one manufacturer','two-manufacturer identifier and API isolation','read-only records','local Spanish/English labels','dark theme','keyboard and mobile navigation','revocation during active session','resubmission','persistence','private DOM clearing on logout']};
  fs.writeFileSync(configuration.directory+'/access-browser-result.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 }catch(error){fs.writeFileSync(configuration.directory+'/browser-failure.txt',stage+'\n'+error.stack);console.log(JSON.stringify({pass:false,stage,type:error.constructor.name}));process.exitCode=1;}
 finally{await browser.close();}
})();
