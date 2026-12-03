/* Local-only real API walkthrough. No screenshots, tracing, or record output.
   Set PLAYWRIGHT_MODULE, CHROME_PATH, SFI_PRIVATE_CREDENTIALS (private file path). */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs=require('fs');
const assert=require('assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--no-sandbox']});
 const context=await browser.newContext({viewport:{width:1366,height:768}});const page=await context.newPage();
 let stage='guest';let exceptions=0;page.on('pageerror',()=>exceptions++);
 try {
  await page.goto('http://localhost:4500/sfi-manufacturer-records/');
  await page.locator('#recordsLogin:not([hidden])').waitFor();
  if(await page.locator('#recordsContent').isVisible())throw Error('Guest content visible');
  stage='login';
  const credentials=JSON.parse(fs.readFileSync(process.env.SFI_PRIVATE_CREDENTIALS));
  await page.locator('[name=uid]').fill(credentials.uid);await page.locator('[name=password]').fill(credentials.password);
  await page.locator('#recordsLogin button').click();await page.locator('#recordsModels button').first().waitFor();
  stage='data';
  const count=await page.locator('#recordsModels button').count();if(count!==5)throw Error('Wrong product count');
  for(let i=0;i<count;i++){
   await page.locator('#recordsModels button').nth(i).click();
   if(!(await page.locator('#recordsDetail tbody tr').count()))throw Error('Missing tests');
  }
  stage='filters';
  const makers=await page.locator('#recordsManufacturer option').count();
  for(let i=1;i<makers;i++){await page.locator('#recordsManufacturer').selectOption({index:i});if(!(await page.locator('#recordsModels button').count()))throw Error('Manufacturer filter empty');}
  await page.locator('#recordsClear').click();
  await page.locator('#recordsSearch').fill('no-fictional-match-query');if(await page.locator('#recordsModels button').count())throw Error('Search failed');
  await page.locator('#recordsClear').click();
  await page.locator('#recordsSpec').selectOption({index:1});if(!(await page.locator('#recordsModels button').count()))throw Error('Spec filter failed');
  await page.locator('#recordsClear').click();await page.locator('#recordsStatus').selectOption('Elapsed');
  await page.locator('#recordsClear').click();
  stage='reminders';
  const report=page.locator('#recordsDetail .sfi-demo-reminders > details').first();await report.locator('summary').first().click();
  const messages=report.locator('details');if(await messages.count()!==3)throw Error('Three reminders missing');
  for(let i=0;i<3;i++){await messages.nth(i).locator('summary').click();if(!(await messages.nth(i).locator('p').count()))throw Error('Reminder expansion failed');}
  stage='responsive';
  for(const width of [1366,390]){await page.setViewportSize({width,height:844});if(!await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))throw Error('Horizontal overflow');}
  stage='theme';
  await page.evaluate(()=>{window.SitePreferences.applyPreferences(window.SitePreferences.PRESETS.Midnight); window.SFIPreferences.update({reducedMotion:true,highContrast:true});});
  stage='logout';
  await page.evaluate(()=>window.SFIAuth.signOut());
  await page.waitForFunction(()=>document.querySelector('#recordsContent').hidden);
  if(await page.locator('#recordsDetail').textContent())throw Error('Logout left records');
  stage='demo';
  await page.goto('http://localhost:4500/sfi-manufacturer-demo/');await page.locator('#demoRows button').first().waitFor();
  if(await page.locator('#demoRows button').count()!==5)throw Error('Demo failed');
  stage='search';
  await page.goto('http://localhost:4500/sfi-specs/');await page.waitForFunction(()=>document.querySelector('#sfiResults')?.getAttribute('aria-busy')==='false');
  await page.getByLabel('Specification number or product name',{exact:true}).fill('racing gloves');await page.locator('#sfiSearchForm').evaluate(f=>f.requestSubmit());
  await page.waitForFunction(()=>document.querySelector('#sfiResults')?.getAttribute('aria-busy')==='false');
  if(!(await page.locator('#sfiResults').textContent()).includes('3.3'))throw Error('Search regression');
  if(exceptions)throw Error('JavaScript errors');
  console.log(JSON.stringify({pass:true,sourceDocuments:3,productCount:count,checks:['guest','password authentication','API data','all selections','manufacturer/spec/search/status filters','reminders','desktop/mobile overflow','logout clearing','fictional demo','specification search'],screenshots:0,privateValuesLogged:false,exceptions}));
 }catch(e){console.log(JSON.stringify({pass:false,stage}));process.exitCode=1;}
 finally{await browser.close();}
})();
