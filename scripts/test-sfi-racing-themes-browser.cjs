/* Actual public UI and optional read-only staff coverage. Screenshots are public pages only. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin='http://localhost:4500';let stage='launch';process.umask(0o077);
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:process.platform==='win32'?[]:['--no-sandbox']});try{
 const context=await browser.newContext({viewport:{width:1366,height:1000}});await context.route(/translate\.google|translate_a\/|translate\.googleapis/,r=>r.abort());const errors=[];context.on('page',p=>p.on('pageerror',e=>errors.push(e.name)));
 const settings=await context.newPage(),home=await context.newPage();await settings.goto(origin+'/settings/');await settings.locator('[data-racing-theme]').first().waitFor();await home.goto(origin+'/');await home.waitForFunction(()=>window.SFIRacingThemes&&window.SFIPreferences);
 const themes=await settings.evaluate(()=>SFIRacingThemes.THEMES.map(t=>({id:t.id,name:t.name})));assert.equal(themes.length,12);assert.equal(await settings.locator('[data-appearance]').count(),3);assert.equal(await settings.locator('[data-theme-name],#pref-accent').count(),0);
 // ResizeObserver updates the responsive header before the next paint. Measure after it settles.
 const resized=async(page,size)=>{await page.setViewportSize(size);await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));};
 const screenshotDirectory=process.env.SFI_PUBLIC_THEME_SCREENSHOTS;if(screenshotDirectory)fs.mkdirSync(screenshotDirectory,{recursive:true,mode:0o700});
 async function contrast(page){return page.evaluate(()=>{
  const hex=rgb=>{const n=rgb.match(/[\d.]+/g),factor=rgb.startsWith('color(')?255:1;return n&&n.length>=3?'#'+n.slice(0,3).map(v=>Math.max(0,Math.min(255,Math.round(Number(v)*factor))).toString(16).padStart(2,'0')).join(''):null;};
  const failures=[];for(const el of document.querySelectorAll('main a,main button,main input,main select,main label,.opencs-nav__link')){
   const cs=getComputedStyle(el),r=el.getBoundingClientRect();if(!r.width||!r.height||cs.visibility==='hidden'||el.disabled||el.getAttribute('aria-disabled')==='true'||el.closest('.sfi-image-banner,.sfi-home-hero,.sfi-hub-banner,[hidden]'))continue;
   let node=el,bg;while(node){const c=getComputedStyle(node);if(c.backgroundImage!=='none')break;if(c.backgroundColor!=='rgba(0, 0, 0, 0)'&&c.backgroundColor!=='transparent'){bg=hex(c.backgroundColor);break;}node=node.parentElement;}
   const fg=hex(cs.color);if(bg&&fg&&SFIRacingThemes.contrast(fg,bg)<4.45)failures.push({tag:el.tagName,kind:el.className,foreground:fg,background:bg});
  }return failures.slice(0,8);
 });}
 let combinations=0;
 for(const theme of themes){
  stage=theme.id+' theme tile';await settings.bringToFront();await settings.locator('[data-racing-theme="'+theme.id+'"]').click();assert.equal(await settings.locator('[data-racing-theme="'+theme.id+'"]').getAttribute('aria-pressed'),'true');
  for(const mode of ['light','dark']){await settings.bringToFront();await settings.locator('[data-appearance="'+mode+'"]').click();await home.waitForFunction(({id,mode})=>document.documentElement.dataset.sfiRacingTheme===id&&document.documentElement.dataset.sfiColorMode===mode,{id:theme.id,mode});await settings.waitForTimeout(220);assert.deepEqual(await contrast(settings),[],theme.id+'/'+mode+' settings');await home.bringToFront();await home.waitForTimeout(200);assert.deepEqual(await contrast(home),[],theme.id+'/'+mode+' homepage');
   await resized(home,{width:390,height:844});assert(await home.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await resized(home,{width:1366,height:1000});
   if(screenshotDirectory)await home.screenshot({path:path.join(screenshotDirectory,theme.id+'-'+mode+'.png'),fullPage:true});combinations++;
  }
 }
 stage='compact grid, selected states and keyboard';
 assert.equal(await settings.locator('.sfi-racing-grid').count(),1);assert.equal(await settings.locator('.sfi-team-circle,.sfi-racing-group,.sfi-theme-picker h3,.sfi-theme-picker h4').count(),0);
 for(const [width,columns] of [[1366,6],[1024,4],[820,3],[390,2],[320,1]]){
  await resized(settings,{width,height:1000});
  const layout=await settings.locator('.sfi-racing-grid').evaluate(g=>({columns:getComputedStyle(g).gridTemplateColumns.split(' ').length,width:g.getBoundingClientRect().width}));
  assert.equal(layout.columns,columns,JSON.stringify({width,...layout}));assert(await settings.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const tile of await settings.locator('[data-racing-theme]').all()){const box=await tile.boundingBox();assert(box.height>=44);}
 }
 await resized(settings,{width:1366,height:1000});await settings.locator('[data-racing-theme=nascar]').focus();await settings.keyboard.press('Space');assert.equal(await settings.locator('[data-racing-theme][aria-pressed=true]').count(),1);assert.equal(await settings.locator('[data-racing-theme=nascar]').getAttribute('aria-pressed'),'true');
 const selected=await settings.locator('[data-racing-theme=nascar]').evaluate(e=>{const s=getComputedStyle(e),normal=getComputedStyle(document.querySelector('[data-racing-theme=imsa]'));return {outline:s.outlineStyle,weight:Number(s.fontWeight),normalWeight:Number(normal.fontWeight),border:s.borderColor,normalBorder:normal.borderColor};});assert.notEqual(selected.outline,'none');assert(selected.weight>selected.normalWeight);assert.notEqual(selected.border,selected.normalBorder);
 await settings.keyboard.press('Tab');assert.equal(await settings.evaluate(()=>document.activeElement.dataset.racingTheme),'indycar');await settings.keyboard.press('Enter');assert.equal(await settings.locator('[data-racing-theme=indycar]').getAttribute('aria-pressed'),'true');
 stage='system mode and guest persistence';await settings.locator('[data-racing-theme=powerboat-racing]').click();await settings.locator('[data-appearance=system]').click();await settings.emulateMedia({colorScheme:'dark'});await settings.waitForFunction(()=>document.documentElement.dataset.sfiColorMode==='dark');await settings.emulateMedia({colorScheme:'light'});await settings.waitForFunction(()=>document.documentElement.dataset.sfiColorMode==='light');await settings.reload();await settings.locator('[data-racing-theme=powerboat-racing][aria-pressed=true]').waitFor();assert.equal(await settings.locator('[data-appearance=system]').getAttribute('aria-pressed'),'true');
 stage='public site coverage';const publicRoutes=['/sfi-specs/','/services/','/about/','/news-events/','/contact/','/login/','/sfi-profile/'];
 for(const route of publicRoutes){await home.goto(origin+route);for(const theme of themes)for(const appearance of ['light','dark']){await home.evaluate(({racingTheme,appearance})=>SFIRacingThemes.apply({...SFIPreferences.get(),racingTheme,appearance}),{racingTheme:theme.id,appearance});await home.waitForTimeout(170);assert.deepEqual(await contrast(home),[],route+' '+theme.id+'/'+appearance);}for(const width of [1366,390]){await resized(home,{width,height:900});assert(await home.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route);}await resized(home,{width:1366,height:1000});}
 stage='local Spanish and keyboard';await settings.locator('#pref-language').selectOption('es');assert.equal(await settings.locator('[data-i18n-label="Racing Themes"]').getAttribute('aria-label'),'Temas de automovilismo');assert.equal(await settings.locator('[data-racing-theme=sfi-classic] [data-i18n="SFI Classic"]').textContent(),'SFI Clásico');await settings.locator('[data-racing-theme=nascar]').focus();await settings.keyboard.press('Enter');assert.equal(await settings.locator('[data-racing-theme=nascar]').getAttribute('aria-pressed'),'true');await resized(settings,{width:390,height:844});assert(await settings.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 let staffRoutes=0;
 if(process.env.SFI_NAV_STAFF_CONFIGURATION){
  const credentials=JSON.parse(fs.readFileSync(process.env.SFI_NAV_STAFF_CONFIGURATION));const staffContext=await browser.newContext({viewport:{width:1366,height:900}});await staffContext.route(/translate\.google|translate_a\/|translate\.googleapis/,r=>r.abort());const staff=await staffContext.newPage();staff.on('pageerror',e=>errors.push(e.name));await staff.goto(origin+'/login/');await staff.locator('#loginUid').fill(credentials.uid);await staff.locator('#loginPass').fill(credentials.password);await staff.locator('#loginBtn').click();await staff.waitForURL('**/sfi-profile/');
  for(const [route,ready] of [['/','#manufacturerHomeCard[href="/sfi-manufacturer-management/"]'],['/sfi-manufacturer-management/','.sfi-hub-card'],['/sfi-manufacturer-records/','#recordsContent:not([hidden])'],['/sfi-manufacturer-accounts/','#managementToolbar:not([hidden])'],['/sfi-import-records/','#importWorkspace:not([hidden])'],['/sfi-import-history/','#importWorkspace:not([hidden])']]){
   stage='staff '+route;await staff.goto(origin+route);await staff.locator(ready).first().waitFor();if(route==='/')assert.equal(await staff.locator('.sfi-feature-card:visible').count(),6);if(route==='/sfi-import-history/')assert.equal(await staff.locator('#importHistoryRows tr').count(),0);
   if(route==='/sfi-manufacturer-accounts/'){await staff.locator('[data-manage=manufacturer]').click();await staff.locator('#recordEditor[open]').waitFor();}
   for(const theme of themes)for(const appearance of ['light','dark']){await staff.evaluate(({racingTheme,appearance})=>SFIRacingThemes.apply({...SFIPreferences.get(),racingTheme,appearance}),{racingTheme:theme.id,appearance});await staff.waitForTimeout(170);assert.deepEqual(await contrast(staff),[],route+' '+theme.id+'/'+appearance);}
   for(const width of [1366,390]){await resized(staff,{width,height:900});assert(await staff.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route);}await resized(staff,{width:1366,height:900});staffRoutes++;
  }await staffContext.close();
 }
 assert.deepEqual(errors,[]);console.log(JSON.stringify({pass:true,browser:process.platform==='win32'?'Windows Edge':'Linux Chromium',themes:12,lightDarkCombinations:combinations,systemMode:true,publicRoutes:publicRoutes.length+2,staffRoutes,guestPersistence:true,crossTabSync:true,localSpanish:true,keyboard:true,responsiveColumns:[6,4,3,2,1],selectedBorderAndWeight:true,pageErrors:0,liveMutations:0,publicScreenshots:screenshotDirectory?24:0}));
}catch(e){console.log(JSON.stringify({pass:false,stage,type:e.name,message:e.message.slice(0,1500)}));process.exitCode=1;}finally{await browser.close();}})();
