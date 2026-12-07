/* Read-only review of the actual preview. No private DOM, traces or screenshots are saved. */
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const staff=JSON.parse(fs.readFileSync(process.env.SFI_NAV_STAFF_CONFIGURATION));
const origin='http://localhost:4500';let stage='launch';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:process.platform==='win32'?[]:['--no-sandbox']});
 const errors=[],mutations=[],details=[];let trackDetails=false;
 try{
  const context=await browser.newContext({viewport:{width:1366,height:900}});
  // Public-page translation is not needed to verify the local confidential UI.
  await context.route('https://**',r=>r.abort());
  const p=await context.newPage();p.on('pageerror',e=>errors.push(e.name));
  p.on('request',r=>{
   if(trackDetails&&/\/imports\/[0-9a-f-]{36}(?:$|\/)/i.test(r.url()))details.push(r.method());
   if(r.url().includes('/api/sfi/private/')&&!['GET','HEAD','OPTIONS'].includes(r.method())&&!/\/(search|history)$/.test(r.url()))mutations.push(r.method());
  });
  stage='guest homepage';await p.goto(origin+'/');await p.waitForFunction(()=>window.SFIAuth?.snapshot().state==='guest');
  assert.equal(await p.locator('.sfi-home-hero-actions').count(),0);assert.equal(await p.locator('.sfi-home-quick-links a').count(),0);
  assert.equal(await p.locator('.sfi-feature-card:visible').count(),6);assert.equal(await p.locator('#manufacturerHomeCard h3').textContent(),'Manufacturer Resources');
  stage='guest importer denial';await p.goto(origin+'/sfi-import-records/');await p.locator('#importLogin:not([hidden])').waitFor();assert.equal(await p.locator('#importWorkspace').isVisible(),false);
  stage='staff sign-in';await p.goto(origin+'/login/');await p.locator('#loginUid').fill(staff.uid);await p.locator('#loginPass').fill(staff.password);await p.locator('#loginBtn').click();await p.waitForURL('**/sfi-profile/');
  stage='staff homepage card';await p.goto(origin+'/');await p.locator('#manufacturerHomeCard[href="/sfi-manufacturer-management/"]').waitFor();
  assert.equal(await p.locator('.sfi-feature-card:visible').count(),6);assert.equal(await p.locator('#manufacturerHomeCard h3').textContent(),'Manufacturer Dashboard');
  const sizes=await p.locator('.sfi-feature-card:visible').evaluateAll(cards=>cards.map(card=>({width:card.getBoundingClientRect().width,height:card.getBoundingClientRect().height})));
  if(process.env.SFI_LAYOUT_DEBUG)console.log(JSON.stringify({sizes}));
  assert(sizes.every(size=>Math.abs(size.width-sizes[0].width)<1));assert(sizes.every(size=>Math.abs(size.height-sizes[0].height)<1));
  await p.locator('#manufacturerHomeCard').click();await p.waitForURL('**/sfi-manufacturer-management/');await p.locator('.sfi-manufacturer-hub').waitFor();
  stage='staff header and clean account menu';await p.locator('#accountToggle').click();await p.locator('#accountMenu:not([hidden])').waitFor();
  for(const id of ['accountManufacturerDashboard','accountManufacturerAccounts','accountImports','accountImportHistory'])assert.equal(await p.locator('#'+id).count(),0);
  assert.equal(await p.locator('#navManufacturerRecords').textContent(),'Manufacturer Records');await p.locator('#accountToggle').click();await p.locator('#navManufacturerRecords').click();await p.waitForURL('**/sfi-manufacturer-management/');
  stage='compact empty upload';trackDetails=true;await p.goto(origin+'/sfi-import-records/');await p.locator('#importWorkspace:not([hidden])').waitFor();
  assert.equal(await p.locator('#sfiImports').getAttribute('data-step'),'upload');assert.equal(await p.locator('#importMain').isVisible(),false);assert.equal(await p.locator('#importQueue [data-open]').count(),0);assert.equal(await p.locator('#importPending').isVisible(),false);
  assert.equal(await p.locator('#importSteps [data-step]').count(),4);assert.deepEqual(details,[]);trackDetails=false;
  await p.locator('#importSteps [aria-current=step]').focus();await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.id),'importChoose');
  stage='clean import history';await p.goto(origin+'/sfi-import-history/');await p.locator('#importWorkspace:not([hidden])').waitFor();await p.locator('#importHistoryEmpty:not([hidden])').waitFor();assert.equal(await p.locator('#importHistoryRows tr').count(),0);assert(await p.locator('#importHistoryPrevious').isDisabled());assert(await p.locator('#importHistoryNext').isDisabled());
  stage='global language';await p.goto(origin+'/settings/');await p.locator('#pref-language').selectOption('es');
  await p.goto(origin+'/');await p.locator('#manufacturerHomeCard[href="/sfi-manufacturer-management/"]').waitFor();assert.equal(await p.locator('#manufacturerHomeCard h3').textContent(),'Panel de fabricantes');
  stage='responsive themes and Spanish workflow';
  for(const path of ['/','/sfi-import-records/','/sfi-import-history/']){
   await p.goto(origin+path);if(path==='/')await p.locator('#manufacturerHomeCard[href="/sfi-manufacturer-management/"]').waitFor();else await p.locator('#importWorkspace:not([hidden])').waitFor();
   for(const theme of ['Light','Midnight']){
    await p.evaluate(theme=>SitePreferences.applyPreferences({...SitePreferences.PRESETS[theme],language:'es'}),theme);
    for(const width of [1366,390]){await p.setViewportSize({width,height:900});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
   }
   if(path==='/sfi-import-records/'){
    assert.match(await p.locator('#importSteps').textContent(),/Cargar/);assert.equal(await p.locator('#importChoose').textContent(),'Elegir archivos');assert.equal(await p.locator('#google-translate-script').count(),0);
   }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(mutations,[]);
  console.log(JSON.stringify({pass:true,browser:process.platform==='win32'?'Windows Edge':'Linux Chromium',pageErrors:0,liveMutations:0,initialDetailFetches:details.length,checks:['guest denial','hero actions removed','quick links removed and six staff cards','matching role-aware homepage card','staff header to hub and clean account menu','compact initial upload','empty import history','global English/Spanish','desktop/mobile light/dark','keyboard focus']}));
 }catch(e){console.log(JSON.stringify({pass:false,stage,type:e.name}));process.exitCode=1;}
 finally{await browser.close();}
})();
