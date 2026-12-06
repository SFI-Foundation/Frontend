/* Read-only localhost account handoff. No private screenshots, DOM logs or credentials in output. */
const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const identity = require('./sfi-browser-credentials.cjs')();
let stage = 'launch';
(async () => {
  const browser = await chromium.launch({headless:true, executablePath:process.env.CHROME_PATH,
    args:process.platform === 'win32' ? [] : ['--no-sandbox']});
  try {
    const context = await browser.newContext({viewport:{width:1440,height:1000}});
    const page = await context.newPage(), errors = [], mutations = [];
    page.on('pageerror', error => errors.push(error.name));
    page.on('request', request => {
      if (request.url().includes('/api/sfi/private/') && !['GET','HEAD','OPTIONS'].includes(request.method()) &&
          !/\/(search|history)$/.test(new URL(request.url()).pathname)) mutations.push(request.method());
    });
    stage = 'normal Admin sign-in';
    await page.goto('http://localhost:4500/login/');
    await page.locator('#loginUid').fill(identity.uid);
    await page.locator('#loginPass').fill(identity.password);
    await page.locator('#loginBtn').click();
    await page.locator('#profileCard:not(.sfi__hidden)').waitFor();
    stage = 'Admin Dashboard';
    await page.goto('http://localhost:4500/admin/');
    await page.locator('#admMain:not(.adm-hidden)').waitFor();
    await page.waitForFunction(() => document.querySelector('#statUsers')?.textContent !== '—');
    const routes = [
      ['Manufacturer Management','/sfi-manufacturer-management/','.sfi-manufacturer-hub'],
      ['Manufacturer Dashboard','/sfi-manufacturer-records/','#recordsContent:not([hidden])'],
      ['Manufacturer Accounts','/sfi-manufacturer-accounts/','#managementToolbar:not([hidden])'],
      ['Import Records','/sfi-import-records/','#importWorkspace:not([hidden])'],
      ['Import History','/sfi-import-history/','#importWorkspace:not([hidden])'],
      ['Expiration Management','/sfi-expiration-management/','#expirationContent:not([hidden])']
    ];
    for (const [name, path, selector] of routes) {
      stage = name;
      await page.goto('http://localhost:4500' + path);
      await page.locator(selector).waitFor();
      assert.equal(await page.locator('details').count(), 0);
      if (path !== '/sfi-manufacturer-management/') assert.equal(await page.locator('.sfi-manufacturer-nav a').count(), 1);
      await page.reload();
      await page.locator(selector).waitFor();
    }
    stage = 'reminder configuration and review';
    for (const tab of ['notifications','policy','recipients','history']) {
      await page.locator('[data-exp-tab='+tab+']').click();
      await page.locator('#exp-panel-'+tab+':not([hidden])').waitFor();
      await page.locator({notifications:'#expirationNotifications',policy:'#expirationPolicyForm',
        recipients:'#expirationRecipients',history:'#expirationHistory'}[tab]).waitFor();
    }
    stage = 'Audit History';
    await page.goto('http://localhost:4500/sfi-manufacturer-accounts/');
    await page.locator('#managementToolbar:not([hidden])').waitFor();
    await page.locator('#managementToolbar [data-manage=history]').click();
    await page.locator('#auditFilters').waitFor();
    await page.waitForFunction(() => {
      const status = document.querySelector('#auditStatus');
      return status && status.textContent && !status.textContent.includes('Loading');
    });
    await page.keyboard.press('Escape');
    assert.deepEqual(errors, []);
    assert.deepEqual(mutations, []);
    await page.evaluate(() => SFIAuth.signOut());
    console.log(JSON.stringify({passed:true,browser:process.platform === 'win32'?'Windows Edge':'Linux Chromium',
      workspaces:9,refreshPersistence:true,liveMutations:0,privateScreenshots:0,pageErrors:0}));
  } catch (error) {
    console.log(JSON.stringify({passed:false,stage,type:error.name}));
    process.exitCode = 1;
  } finally { await browser.close(); }
})();
