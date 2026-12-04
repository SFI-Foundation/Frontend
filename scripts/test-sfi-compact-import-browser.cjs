/* Synthetic Word uploads on an explicitly isolated copy only. Never logs private values. */
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const cfg=JSON.parse(fs.readFileSync(process.env.SFI_ACCESS_TEST_CONFIGURATION));
assert.equal(cfg.isolated_access_test,true);assert.equal(cfg.api,'http://localhost:8615');assert.equal(cfg.documents.length,2);
let phase='launch';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--no-sandbox']});const errors=[];
 try{
  const context=await browser.newContext({viewport:{width:1366,height:900}});
  await context.route('http://localhost:8605/**',r=>r.continue({url:r.request().url().replace('http://localhost:8605',cfg.api)}));
  const p=await context.newPage();p.on('pageerror',e=>errors.push(e.name));p.on('dialog',dialog=>dialog.accept());
  const headers={'Content-Type':'application/json','X-Requested-With':'XMLHttpRequest'},base='http://localhost:8605/api/sfi/private';
  async function rpc(path='',method='GET',body){return p.evaluate(async({url,method,body,headers})=>{const r=await fetch(url,{method,credentials:'include',headers:method==='GET'?undefined:headers,body:body===undefined?undefined:JSON.stringify(body)});return {status:r.status,body:await r.json()};},{url:base+'/imports'+path,method,body,headers});}
  async function catalog(){return p.evaluate(async base=>(await fetch(base+'/manufacturers',{credentials:'include'})).json(),base);}
  async function saved(){await p.waitForFunction(()=>/^(Saved|Guardado)$/.test(document.querySelector('#importSaveState')?.textContent),{},{timeout:20000});}
  async function step(name){await p.waitForFunction(name=>document.querySelector('#sfiImports')?.dataset.step===name,name);}
  async function section(name){const details=p.locator(name==='manufacturer'?'#importIdentity':'#importSection-'+name);if(!await details.evaluate(d=>d.open))await details.locator(':scope > summary').click();}
  phase='isolated authentication';await p.goto('http://localhost:4500/login/');await p.locator('#loginUid').fill(cfg.staff.uid);await p.locator('#loginPass').fill(cfg.staff.password);await p.locator('#loginBtn').click();await p.locator('#profileCard:not(.sfi__hidden)').waitFor();
  await p.goto('http://localhost:4500/sfi-import-records/');await p.locator('#importWorkspace:not([hidden])').waitFor();await step('upload');assert.equal(await p.locator('#importQueue [data-open]').count(),0);
  const baseline=await catalog();let afterFirst;
  for(let run=0;run<2;run++){
   phase=run?'duplicate upload summary':'new upload summary';
   if(run){await p.goto('http://localhost:4500/sfi-import-records/');await p.locator('#importWorkspace:not([hidden])').waitFor();}
   await p.locator('#importFiles').setInputFiles(cfg.documents[run]);await p.locator('#importReview:not([hidden])').waitFor({timeout:60000});await step('upload');
   assert.equal(await p.locator('#importReviewSections').isVisible(),false);assert.equal(await p.locator('#importMain').isVisible(),true);
   const queue=(await rpc()).body.items;assert.equal(queue.length,1);const id=queue[0].id;
   let stage=(await rpc('/'+id)).body;
   const originalHash=await p.evaluate(async url=>{const r=await fetch(url,{credentials:'include'});return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');},base+'/imports/'+id+'/original');
   assert.equal(originalHash,crypto.createHash('sha256').update(fs.readFileSync(cfg.documents[run])).digest('hex'));
   assert.deepEqual((await catalog()).overview,(run?afterFirst:baseline).overview);
   phase='review and saved correction';await p.locator('#importContinue').click();await step('review');assert.equal(await p.locator('[name=import-record-section][open]').count(),1);
   if(!run){
    await section('products');const field=p.locator('textarea[data-group=products][data-field=description]').first(),original=await field.inputValue();
    await field.fill(original+'\n');await saved();await p.reload();await p.locator('#importReview:not([hidden])').waitFor();await step('review');await section('products');assert.equal(await field.inputValue(),original+'\n');
    stage=(await rpc('/'+id)).body;assert.notEqual(stage.plan.products[0].description,stage.original.products[0].description);await field.fill(original);await saved();
   }
   phase='resolve gating';await p.locator('#importContinue').click();await step('resolve');await p.locator('#importContinue').click();await step('resolve');assert.equal(await p.locator('#importConfirm').isVisible(),false);
   stage=(await rpc('/'+id)).body;
   if(run){
    phase='duplicate decisions';assert(stage.validation.summary.duplicate_candidates>0);
    for(const group of ['manufacturers','enrollments','products','reports','tests']){
     await section(group==='manufacturers'||group==='enrollments'?'manufacturer':group==='products'?'products':'tests');
     for(const row of stage.plan[group]){
      const matches=stage.validation.candidates[group][row.key];assert(matches.length);
      const match=matches.find(c=>group!=='tests'||c.description===row.description&&c.current_date_raw===row.current_raw&&c.expiration_raw===row.expiration_raw)||matches[0];
      const selector='[data-group="'+group+'"][data-key="'+row.key+'"]';
      const decision=p.locator(selector+'[data-resolution=action]');await decision.evaluate(el=>el.closest('details').open=true);await decision.selectOption('link');
      await p.locator(selector+'[data-resolution=target_id]').selectOption(String(match.id));await p.locator(selector+'[data-resolution=keep_existing]').check();await saved();
     }
    }
   }
   phase='dates coverage and source acknowledgment';if(await p.locator('#importSection-tests').isVisible())await section('tests');
   for(const row of stage.plan.tests){const field=p.locator('[data-group=tests][data-key="'+row.key+'"][data-field=accept_unknown]');if(await field.isVisible()){await field.check();await saved();}}
   if(await p.locator('#importSection-associations').isVisible())await section('associations');
   for(const row of stage.plan.associations){await p.locator('[data-group=associations][data-key="'+row.key+'"][data-field=confirmed]').check();await saved();}
   if(await p.locator('#importAcceptFlags').isVisible()){await p.locator('#importAcceptFlags').check();await saved();}if(await p.locator('#importLinkSource').isVisible()){await p.locator('#importLinkSource').check();await saved();}
   stage=(await rpc('/'+id)).body;assert.equal(stage.validation.issues.length,0);assert.equal(stage.stale,false);
   phase='responsive localized resolve';await p.evaluate(()=>SitePreferences.applyPreferences({...SitePreferences.PRESETS.Midnight,language:'es'}));
   assert.match(await p.locator('#importSteps').textContent(),/Resolver problemas/);await p.setViewportSize({width:390,height:844});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await p.locator('#importContinue').focus();await p.keyboard.press('Shift+Tab');assert(await p.evaluate(()=>document.activeElement!==document.body));
   await p.evaluate(()=>SitePreferences.applyLanguage('en'));await p.setViewportSize({width:1366,height:900});
   phase='transactional confirmation';await p.locator('#importContinue').click();await step('confirm');assert.equal(await p.locator('#importReviewSections').isVisible(),false);assert(await p.locator('#importConfirm').isEnabled());
   await p.locator('#importConfirm').click();await p.locator('#importResult:not([hidden])').waitFor({timeout:30000});const committed=(await rpc('/'+id)).body;assert.equal(committed.status,'committed');
   assert.equal((await rpc('/'+id+'/confirm','POST',{revision:committed.revision})).status,200);
   if(run){
    // Different source bytes retain a new provenance document; every manufacturer, product, report and test is linked.
    assert.equal(committed.result.created,1);assert.equal(committed.result.updated,0);const linked=await catalog();assert.deepEqual(linked.overview,afterFirst.overview);
    assert.deepEqual(linked.products.map(p=>[p.id,p.name,p.description,p.associations]),afterFirst.products.map(p=>[p.id,p.name,p.description,p.associations]));
    assert.deepEqual(linked.tests.map(t=>[t.id,t.report_id,t.test_type,t.description,t.current_date_raw,t.expiration_raw]),afterFirst.tests.map(t=>[t.id,t.report_id,t.test_type,t.description,t.current_date_raw,t.expiration_raw]));
   }else{afterFirst=await catalog();assert(afterFirst.overview.models>baseline.overview.models);}
  }
  phase='history persistence';await p.goto('http://localhost:4500/sfi-import-history/');await p.locator('#importWorkspace:not([hidden])').waitFor();await p.locator('#importHistoryStatus').selectOption('committed');await p.waitForFunction(()=>document.querySelectorAll('#importHistoryRows tr').length===2);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({pass:true,liveMutations:0,pageErrors:0,checks:['synthetic uploads only on isolated API','compact upload and extraction summary','four stages with guarded confirmation','collapsed review sections','original download fingerprint','editing and reload persistence','duplicate link decisions','unknown dates and explicit coverage','English/Spanish mobile dark theme keyboard','atomic confirmation and idempotency','persistent import history']}));
 }catch(error){console.log(JSON.stringify({pass:false,phase,type:error.name}));fs.writeFileSync(cfg.directory+'/compact-import-failure.txt',phase+'\n'+error.stack);process.exitCode=1;}
 finally{await browser.close();}
})();
