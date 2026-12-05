/* Read-only localhost review. Credentials stay outside Git; no screenshots or DOM logs. */
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const staff=JSON.parse(fs.readFileSync(process.env.SFI_NAV_STAFF_CONFIGURATION));
const origin='http://localhost:4500',hub=origin+'/sfi-manufacturer-management/';
let stage='launch';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:process.platform==='win32'?[]:['--no-sandbox']});
 const errors=[],mutations=[],hubRequests=[];let trackHub=false;
 try{
  const context=await browser.newContext({viewport:{width:1366,height:900}}),page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.name));
  page.on('request',r=>{
   if(trackHub&&(/\/api\/sfi\/private\/(manufacturers|records|manufacturer-accounts|imports)(\/|$)/.test(r.url())||/\/_internal\/(manufacturer-records|record-management|manufacturer-access|manufacturer-imports)\.js/.test(r.url())))hubRequests.push(r.method());
   if(r.url().includes('/api/sfi/private/')&&!['GET','HEAD','OPTIONS'].includes(r.method())&&!/\/(search|history)$/.test(r.url()))mutations.push(r.method());
  });
  stage='staff sign-in';await page.goto(origin+'/login/');await page.locator('#loginUid').fill(staff.uid);await page.locator('#loginPass').fill(staff.password);await page.locator('#loginBtn').click();await page.locator('#profileCard:not(.sfi__hidden)').waitFor();
  stage='lazy hub';trackHub=true;await page.goto(hub);await page.locator('.sfi-manufacturer-hub').waitFor();await page.waitForTimeout(700);trackHub=false;
  assert.deepEqual(hubRequests,[]);assert.equal(await page.locator('#manufacturerRecords,#manufacturerAccess,#sfiImports,#recordEditor').count(),0);
  assert.equal(await page.locator('.sfi-hub-card .ocs__btn.accent.fill').count(),await page.locator('.sfi-hub-card[href="/sfi-expiration-management/"]').count()?5:4);
  const visibleButtons=()=>page.locator('.sfi-hub-card .ocs__btn.accent.fill').evaluateAll(buttons=>buttons.every(el=>{const c=getComputedStyle(el);return c.backgroundColor!=='rgba(0, 0, 0, 0)'&&c.color!==c.backgroundColor&&el.getBoundingClientRect().height>=44;}));
  assert(await visibleButtons(),'OCS buttons must have a visible fill and readable text in the default theme');
  const routes=[['Manufacturer Dashboard','/sfi-manufacturer-records/','#recordsContent:not([hidden])'],['Manufacturer Accounts','/sfi-manufacturer-accounts/','#managementToolbar:not([hidden])'],['Import Records','/sfi-import-records/','#importWorkspace:not([hidden])'],['Import History','/sfi-import-history/','#importWorkspace:not([hidden])']];
  for(const [name,path,ready] of routes){
   stage=name+' navigation';await page.locator('.sfi-hub-card').filter({has:page.getByRole('heading',{name,exact:true})}).click();await page.waitForURL(origin+path);await page.locator(ready).waitFor();
   assert.equal(await page.locator('.sfi-manufacturer-nav a').count(),1);assert.equal(await page.locator('.sfi-manufacturer-nav a').getAttribute('href'),'/sfi-manufacturer-management/');
   await page.locator('.sfi-manufacturer-nav').getByRole('link',{name:'Back',exact:true}).click();await page.waitForURL(hub);
   await page.goBack();await page.waitForURL(origin+path);await page.locator(ready).waitFor();
   await page.goForward();await page.waitForURL(hub);
  }
  stage='manufacturer controls and audit independent of request results';await page.goto(origin+'/sfi-manufacturer-accounts/');await page.locator('#managementToolbar:not([hidden])').waitFor();
  await page.locator('#accessContent:not([hidden])').waitFor();
  assert(await page.getByRole('heading',{name:'Manufacturer Management',exact:true}).isVisible());assert(await page.getByRole('heading',{name:'Account Access Requests',exact:true}).isVisible());
  await page.locator('#accessQuery').fill('no-account-results-navigation-review');await page.locator('#accessSearch button').click();await page.locator('#accessEmpty:not([hidden])').waitFor();
  await page.locator('[data-manage=manufacturer]').click();await page.locator('#recordEditor[open]').waitFor();
  assert(await page.locator('#managementRecordFilter').isVisible());await page.locator('#managementRecordFilter').selectOption('archived');await page.locator('#editorClose').click();
  await page.locator('[data-manage=create][data-kind=manufacturers]').click();await page.locator('#recordEditForm').waitFor();assert(await page.locator('[name=reason]').isVisible());await page.keyboard.press('Tab');assert(await page.locator('#recordEditor').evaluate(d=>d.contains(document.activeElement)));await page.keyboard.press('Escape');
  await page.locator('#managementToolbar [data-manage=history]').click();await page.waitForFunction(()=>{const p=document.querySelector('#auditStatus');return p&&p.textContent&&!p.textContent.includes('Loading');});assert(await page.locator('#auditFilters').isVisible());
  stage='audit history racing themes';for(const racingTheme of await page.evaluate(()=>SFIRacingThemes.ids))for(const appearance of ['light','dark']){await page.evaluate(({racingTheme,appearance})=>SFIRacingThemes.apply({...SFIPreferences.get(),racingTheme,appearance}),{racingTheme,appearance});assert(await page.locator('#auditFilters').isVisible());assert.equal(await page.locator('html').getAttribute('data-sfi-color-mode'),appearance);}await page.locator('#auditClose').click();
  stage='dashboard overview and contextual edit';await page.goto(origin+'/sfi-manufacturer-records/');await page.locator('#recordsContent:not([hidden])').waitFor();
  assert.equal(await page.locator('#managementManufacturer,#managementLanguage,#managementArchived,#recordsImportLink').count(),0);
  assert.equal(await page.locator('[data-kind=manufacturers]').count(),0);
  await page.locator('#recordsDetail [data-manage=edit][data-kind=products]').click();await page.locator('#recordEditForm').waitFor();assert(await page.locator('[name=reason]').isVisible());await page.keyboard.press('Escape');
  assert.equal(await page.locator('#recordsDetail details').count(),0);await page.locator('#recordsMore').click();await page.locator('#recordsInspector[open]').waitFor();await page.locator('#recordTab-sources').click();assert(await page.locator('#recordPane-sources').isVisible());await page.keyboard.press('Escape');
  stage='global language and theme preferences';await page.goto(origin+'/settings/');await page.locator('#pref-language').selectOption('es');
  await page.goto(hub);assert.equal(await page.locator('#managementHeading').textContent(),'Gestión de fabricantes');
  await page.locator('.sfi-hub-card').first().focus();await page.keyboard.press('Tab');assert.equal(await page.locator('.sfi-hub-card').nth(1).evaluate(el=>el===document.activeElement),true);
  for(const theme of ['Light','Midnight']){await page.evaluate(theme=>SitePreferences.applyPreferences({...SitePreferences.PRESETS[theme],language:'es'}),theme);for(const width of [1366,390]){await page.setViewportSize({width,height:900});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert(await visibleButtons());}}
  for(const [name,path,ready] of routes){
   await page.goto(origin+path);await page.locator(ready).waitFor();
   assert.equal(await page.locator('.sfi-manufacturer-nav a').textContent(),'Volver');
   for(const theme of ['Light','Midnight']){
    await page.evaluate(theme=>SitePreferences.applyPreferences({...SitePreferences.PRESETS[theme],language:'es'}),theme);
    for(const width of [1366,390]){await page.setViewportSize({width,height:900});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert(await page.locator('.sfi-manufacturer-nav a').isVisible());}
   }
  }
  stage='live language changes remain local';await page.goto(origin+'/sfi-manufacturer-accounts/');await page.locator('#managementToolbar:not([hidden])').waitFor();await page.evaluate(()=>SitePreferences.applyLanguage('en'));assert.equal(await page.locator('#accessHeading').textContent(),'Manufacturer Accounts');assert.equal(await page.locator('#accessLanguage').count(),0);
  assert.equal(await page.locator('#google-translate-script').count(),0);
  assert.deepEqual(mutations,[]);assert.deepEqual(errors,[]);
  console.log(JSON.stringify({pass:true,browser:process.platform==='win32'?'Windows Edge':'Linux Chromium',hubViewRequests:hubRequests.length,liveMutations:mutations.length,pageErrors:errors.length,checks:['lazy hub','four OCS workspace cards','direct URLs and Back/Forward','independent manufacturer controls','compact archived filter','staff audit','contextual product editor','global English/Spanish preferences','all views desktop/mobile light/dark','keyboard dialog and Escape']}));
 }catch(error){console.log(JSON.stringify({pass:false,stage,type:error.constructor.name}));process.exitCode=1;}
 finally{await browser.close();}
})();
