/* Normal localhost UI. Account fixtures use a separately prepared synthetic API;
   credentials, private records, and screenshots of private pages are never saved. */
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const cfg = JSON.parse(fs.readFileSync(process.env.SFI_SIX_CARD_CONFIGURATION, 'utf8'));
assert.equal(cfg.isolated_access_test, true);
assert.equal(cfg.api, 'http://localhost:8616');
const origin = 'http://localhost:4500';
const original = ['/sfi-specs/', '/services/', '/news-events/', '/about/', '/contact/'];
const publicUrl = '/about/#manufacturers-role';
const labels = {
  guest: ['Manufacturer Resources', 'Recursos para fabricantes', publicUrl],
  regular: ['Manufacturer Resources', 'Recursos para fabricantes', publicUrl],
  pending: ['Manufacturer Resources', 'Recursos para fabricantes', publicUrl],
  approved: ['My Manufacturer', 'Mi fabricante', '/sfi-my-manufacturer/'],
  staff: ['Manufacturer Dashboard', 'Panel de fabricantes', '/sfi-manufacturer-management/'],
};
let stage = 'launch';
(async () => {
  const browser = await chromium.launch({headless:true, executablePath:process.env.CHROME_PATH,
    args:process.platform === 'win32' ? [] : ['--no-sandbox']});
  const errors = [], results = [];
  let layouts = 0, destinations = 0;
  try {
    for (const [kind, person] of (process.env.SFI_SIX_CARD_LIVE_ONLY ? [] : [['guest',null], ['regular',cfg.accounts.alice],
      ['pending',cfg.accounts.carol], ['approved',cfg.accounts.bob], ['staff',cfg.staff]])) {
      stage = kind + ' context';
      const context = await browser.newContext({viewport:{width:1440,height:1000}});
      let hold = false, release;
      const gate = new Promise(resolve => {release = resolve;});
      await context.route('http://localhost:8605/**', async route => {
        if (hold && route.request().url().endsWith('/api/sfi/profile')) await gate;
        await route.continue({url:route.request().url().replace('http://localhost:8605',cfg.api)});
      });
      // Local translations suffice; confidential views must never use third parties.
      await context.route('https://**',route => route.abort());
      const page = await context.newPage();
      page.on('pageerror',error => errors.push(error.name));
      if (person) {
        stage = kind + ' sign-in';
        await page.goto(origin + '/login/');
        await page.waitForFunction(() => typeof window.doLogin === 'function');
        await page.locator('#loginUid').fill(person.uid);
        await page.locator('#loginPass').fill(person.password);
        await page.locator('#loginBtn').click();
        await page.waitForURL('**/sfi-profile/');
      }
      stage = kind + ' delayed authentication';
      hold = true;
      await page.goto(origin + '/', {waitUntil:'domcontentloaded'});
      await page.waitForFunction(() => window.SFIAuth?.snapshot().state === 'loading');
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => ['ready','guest'].includes(window.SFIPreferenceSync?.status().state));
      const rectangles = () => page.locator('.sfi-feature-card').evaluateAll(cards => cards.map(card => {
        const r = card.getBoundingClientRect();return [r.x,r.y,r.width,r.height];
      }));
      assert.equal(await page.locator('.sfi-feature-card:visible').count(), 6);
      assert.equal(await page.locator('#manufacturerHomeCard h3').textContent(), 'Manufacturer Resources');
      const before = await rectangles();
      hold = false; release();
      await page.waitForFunction(expected => window.SFIAuth.snapshot().state === expected, person ? 'authenticated' : 'guest');
      await page.waitForFunction(title => document.querySelector('#manufacturerHomeCard h3')?.textContent === title, labels[kind][0]);
      const after = await rectangles();
      assert(before.every((r,i) => r.every((v,j) => Math.abs(v-after[i][j]) < 1)), 'Authentication must not move or resize cards');
      await page.locator('.sfi-feature-card img').evaluateAll(async imgs => {
        imgs.forEach(img => {img.loading = 'eager';});await Promise.all(imgs.map(img => img.decode()));
      });
      const themes = await page.evaluate(() => SFIRacingThemes.ids);
      assert.equal(themes.length, 12);
      for (const language of ['en','es']) {
        await page.evaluate(language => SitePreferences.applyLanguage(language), language);
        for (const racingTheme of themes) for (const appearance of ['light','dark']) {
          await page.evaluate(({racingTheme,appearance}) => SFIRacingThemes.apply({...SFIPreferences.get(),racingTheme,appearance}), {racingTheme,appearance});
          for (const [width,columns] of [[1440,3],[820,2],[390,1],[320,1]]) {
            stage = `${kind} ${language} ${racingTheme} ${appearance} ${width}`;
            await page.setViewportSize({width,height:1000});
            // The existing header measures available space on animation frames.
            await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
            const layout = await page.evaluate(() => {
              const cards = [...document.querySelectorAll('.sfi-feature-card')];
              return {columns:getComputedStyle(document.querySelector('.sfi-feature-grid')).gridTemplateColumns.split(' ').length,
                overflow:document.documentElement.scrollWidth > innerWidth,
                overflowNodes:[...document.querySelectorAll('body *')].filter(el=>el.getBoundingClientRect().right>innerWidth+1).map(el=>({tag:el.tagName,cls:el.className,x:el.getBoundingClientRect().x,width:el.getBoundingClientRect().width})).slice(0,12),
                cards:cards.map(card => {
                  const r = card.getBoundingClientRect(), action = card.querySelector('.sfi-feature-card-action');
                  return {width:r.width,height:r.height,visible:getComputedStyle(card).display !== 'none',
                    photo:card.querySelector('img').naturalWidth > 0,actionHeight:action.getBoundingClientRect().height,
                    border:getComputedStyle(card).borderWidth, titleColor:getComputedStyle(card.querySelector('h3')).color,
                    titleFits:card.querySelector('h3').scrollHeight <= card.querySelector('h3').clientHeight + 1};
                })};
            });
            assert.equal(layout.columns, columns, 'responsive column count'); assert.equal(layout.overflow, false, JSON.stringify(layout.overflowNodes));
            assert.equal(layout.cards.length, 6);
            assert(layout.cards.every(card => card.visible && card.photo && card.actionHeight >= 44 && card.titleFits));
            assert(layout.cards.every(card => Math.abs(card.width-layout.cards[0].width)<1 && Math.abs(card.height-layout.cards[0].height)<1));
            assert(layout.cards.every(card => card.border === layout.cards[0].border && card.titleColor === layout.cards[0].titleColor));
            assert.equal(await page.locator('#manufacturerHomeCard h3').textContent(), labels[kind][language === 'es' ? 1 : 0]);
            layouts++;
          }
        }
      }
      stage = kind + ' destination clicks';
      await page.setViewportSize({width:1440,height:1000});
      for (const [i,expected] of [...original,labels[kind][2]].entries()) {
        await page.goto(origin + '/');
        await page.waitForFunction(expected => window.SFIAuth?.snapshot().state === expected, person ? 'authenticated' : 'guest');
        assert.equal(await page.locator('.sfi-feature-card:visible').count(),6);
        const card = page.locator('.sfi-feature-card').nth(i);
        assert.equal(await card.getAttribute('href'),expected);
        await card.locator('.sfi-feature-card-action').click();
        await page.waitForURL(origin+expected);
        if (expected.includes('#')) assert.equal(await page.locator(expected.slice(expected.indexOf('#'))).count(),1);
        if (i===5 && kind==='approved') await page.locator('#accessContent:not([hidden])').waitFor();
        if (i===5 && kind==='staff') await page.locator('.sfi-manufacturer-hub').waitFor();
        destinations++;
      }
      stage = kind + ' authorization';
      const authorization = await page.evaluate(async () => {
        const statuses = [];
        for (const route of ['/manufacturer-portal','/manufacturers']) {
          const response = await fetch(SFI_API_BASE+'/api/sfi/private'+route,{credentials:'include'});
          statuses.push(response.status);
        }
        return statuses;
      });
      assert.equal(authorization[0],kind==='approved'?200:kind==='guest'?401:403);
      assert.equal(authorization[1],kind==='staff'?200:kind==='guest'?401:403);
      if (kind==='approved') {
        const isolation = await page.evaluate(async other => {
          const response = await fetch(SFI_API_BASE+'/api/sfi/private/manufacturer-portal/manufacturers/'+other,{credentials:'include'});
          return response.status;
        },cfg.manufacturers[1]);
        assert.equal(isolation,404);
      }
      stage = kind + ' keyboard and sign-out';
      await page.goto(origin+'/');
      await page.waitForFunction(expected => window.SFIAuth?.snapshot().state===expected,person?'authenticated':'guest');
      await page.locator('.sfi-feature-card').first().focus();
      for(let i=0;i<6;i++) {
        if(i) await page.keyboard.press('Tab');
        assert.equal(await page.locator('.sfi-feature-card').nth(i).evaluate(el => el===document.activeElement),true);
      }
      if (person) {
        await page.evaluate(() => SFIAuth.signOut());
        assert.equal(await page.locator('.sfi-feature-card:visible').count(),6);
        assert.equal(await page.locator('#manufacturerHomeCard').getAttribute('href'),publicUrl);
      }
      results.push(kind);
      console.log(JSON.stringify({account:kind,pass:true,layouts,destinations}));
      await context.close();
    }
    stage = 'real 8605 guest and Admin';
    const context = await browser.newContext({viewport:{width:1440,height:1000}});
    await context.route('https://**',route => route.abort());
    const page = await context.newPage();
    page.on('pageerror',error=>errors.push(error.name));
    await page.goto(origin+'/');await page.waitForFunction(()=>SFIAuth.snapshot().state==='guest');
    assert.equal(await page.evaluate(()=>SFI_API_BASE),'http://localhost:8605');
    assert.equal(await page.locator('.sfi-feature-card:visible').count(),6);
    if (process.env.SFI_ADMIN_ENV_FILE) {
      const env = require('node:util').parseEnv(fs.readFileSync(process.env.SFI_ADMIN_ENV_FILE,'utf8'));
      await page.goto(origin+'/login/');await page.waitForFunction(()=>typeof window.doLogin==='function');
      await page.locator('#loginUid').fill(env.ADMIN_UID);await page.locator('#loginPass').fill(env.ADMIN_PASSWORD);
      await page.locator('#loginBtn').click();await page.waitForURL('**/sfi-profile/');
      await page.locator('#profileContent:not([hidden])').waitFor();
      await page.waitForLoadState('load');
      await page.goto(origin+'/');await page.waitForFunction(()=>document.querySelector('#manufacturerHomeCard h3')?.textContent==='Manufacturer Dashboard');
      assert.equal(await page.locator('.sfi-feature-card:visible').count(),6);
      await page.locator('#manufacturerHomeCard').click();await page.waitForURL('**/sfi-manufacturer-management/');
      await page.locator('.sfi-manufacturer-hub').waitFor();await page.evaluate(()=>SFIAuth.signOut());
    }
    await context.close();
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({pass:true,browser:process.platform==='win32'?'Windows Edge':'Linux Chromium',
      liveOnly:!!process.env.SFI_SIX_CARD_LIVE_ONLY,accountTypes:results,layouts,destinations,authLayoutShifts:0,pageErrors:errors.length,privateScreenshots:0,
      liveDatabaseMutations:0,actualAdmin:!!process.env.SFI_ADMIN_ENV_FILE}));
  } catch(error) {
    console.log(JSON.stringify({pass:false,stage,type:error.name,message:error.message,line:error.stack?.split('\n')[1]}));
    process.exitCode=1;
  } finally {await browser.close();}
})();
