/* Live merged backend, isolated synthetic DB only. No real account data/screenshots.
   SFI_DIRECTORY_FRONTEND=http://127.0.0.1:4100 PLAYWRIGHT_MODULE=/.../playwright
   AXE_MODULE=/.../@axe-core/playwright SFI_DIRECTORY_EVIDENCE=/private/output node this-file */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { AxeBuilder } = require(process.env.AXE_MODULE || '@axe-core/playwright');
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const frontend = process.env.SFI_DIRECTORY_FRONTEND || 'http://127.0.0.1:4100';
const api = 'http://127.0.0.1:8607/api/sfi';
assert.equal(new URL(frontend).hostname, '127.0.0.1');
assert.equal(new URL(frontend).port, '4100');
const evidence = process.env.SFI_DIRECTORY_EVIDENCE; assert(evidence);
let stage = 'launch', browser;
const result = { passed: false, checks: [], screenshots: [], pageErrors: [] };
(async () => {
 try {
  fs.mkdirSync(evidence, { recursive: true });
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  const page = await context.newPage(); page.on('pageerror', e => result.pageErrors.push(e.name));
  const requests = []; page.on('request', r => { if (/\/manufacturers(?:\?|$)/.test(r.url())) requests.push(r.url()); });
  // Ask the real backend for single-item pages to exercise pagination without JSON mocks.
  await context.route(api + '/specs/*/manufacturers?*', route => {
    const url = new URL(route.request().url()); url.searchParams.set('limit', '1'); return route.continue({ url: url.href });
  });
  const check = text => result.checks.push(text);
  async function shot(name) { await page.screenshot({ path: path.join(evidence, name), animations: 'disabled' }); result.screenshots.push(name); }
  async function search(number) {
    await page.locator('#sfiSearch').fill(number); await page.locator('#sfiSearchForm').evaluate(e => e.requestSubmit());
    await page.waitForFunction(() => document.querySelector('#sfiResults').getAttribute('aria-busy') === 'false');
    await page.locator('[data-manufacturers-for]').first().waitFor();
  }
  stage = 'live API';
  const health = await (await context.request.get(api + '/health')).json(); assert.equal(health.mode, 'isolated-fictional-directory');
  const listing = await context.request.get(api + '/manufacturers');
  assert.match(listing.headers()['cache-control'], /no-store/);
  const profiles = await listing.json(); assert.equal(profiles.total, 3);
  const profileFields = new Set(['manufacturer_id', 'display_name', 'verification_status', 'website', 'contact_name', 'email', 'phone', 'address']);
  const specificationFields = new Set(['id', 'spec_number', 'product_name', 'verification_status']);
  for (const item of profiles.items) {
    assert.match(item.display_name, /^FICTIONAL TEST ONLY/); assert.equal(item.verification_status, 'approved');
    assert(Object.keys(item).every(key => profileFields.has(key)));
    const detail = await context.request.get(api + '/manufacturers/' + item.manufacturer_id);
    assert.equal(detail.status(), 200); assert.match(detail.headers()['cache-control'], /no-store/);
    assert(Object.keys(await detail.json()).every(key => profileFields.has(key)));
    const specifications = await context.request.get(api + '/manufacturers/' + item.manufacturer_id + '/specifications');
    assert.equal(specifications.status(), 200); assert.match(specifications.headers()['cache-control'], /no-store/);
    for (const spec of (await specifications.json()).items) {
      assert(Object.keys(spec).every(key => specificationFields.has(key))); assert.equal(spec.verification_status, 'approved');
    }
  }
  check('real merged backend public API with isolated synthetic records');
  check('live public profile/association field allowlists and no-store headers');
  stage = 'desktop search and pagination';
  await page.goto(frontend + '/sfi-specs/'); await page.locator('#sfiResults article').first().waitFor();
  assert.equal(requests.length, 0, 'no directory requests at result render');
  await search('1.1'); await page.locator('[data-manufacturers-for]').first().click();
  const dialog = page.locator('#sfiManufacturerDialog'); await dialog.locator('li a').nth(1).waitFor();
  assert.equal(await dialog.locator('li a').count(), 2); assert.match(await dialog.innerText(), /2 published/);
  assert(requests.some(url => new URL(url).searchParams.get('page') === '2'));
  await shot('manufacturer-associations-desktop.png'); check('lazy canonical lookup and all real paginated associations');
  stage = 'keyboard and accessibility';
  const close = dialog.getByRole('button', { name: 'Close', exact: true }), last = dialog.locator('li a').last();
  await last.focus(); await page.keyboard.press('Tab'); assert.equal(await close.evaluate(e => e === document.activeElement), true);
  await page.keyboard.press('Shift+Tab'); assert.equal(await last.evaluate(e => e === document.activeElement), true);
  const accessibility = await new AxeBuilder({ page }).include('#sfiManufacturerDialog').analyze();
  assert.equal(accessibility.violations.length, 0); check('dialog axe scan, native focus containment, keyboard wrap');
  stage = 'new-tab detail and refresh';
  const [details] = await Promise.all([context.waitForEvent('page'), dialog.locator('li a').first().click()]);
  await details.locator('#sfiManufacturerDetails h2').waitFor(); assert.match(await details.locator('#sfiManufacturerDetails h2').innerText(), /FICTIONAL TEST ONLY Alpha/);
  assert.equal(await details.locator('#sfiManufacturerDetails li').count(), 2);
  assert.equal(await details.evaluate(() => window.opener === null), true);
  await details.reload(); await details.locator('#sfiManufacturerDetails h2').waitFor();
  await details.screenshot({ path: path.join(evidence, 'manufacturer-details-desktop.png'), animations: 'disabled' }); result.screenshots.push('manufacturer-details-desktop.png');
  const detailAxe = await new AxeBuilder({ page: details }).include('#sfi-main').analyze(); assert.equal(detailAxe.violations.length, 0);
  check('secure new-tab details, approved optional website, direct refresh and detail axe scan');
  await details.close(); await page.bringToFront();
  // Returning to another tab clears old approvals; reopen to get the current list.
  if (await dialog.isVisible()) await page.keyboard.press('Escape');
  await page.locator('[data-manufacturers-for]').first().click(); await dialog.locator('li a').nth(1).waitFor();
  await page.keyboard.press('Escape'); assert.equal(await dialog.isVisible(), false);
  assert.equal(await page.locator('[data-manufacturers-for]').first().evaluate(e => e === document.activeElement), true);
  assert.match(await page.locator('[data-manufacturer-summary]').first().innerText(), /FICTIONAL TEST ONLY Alpha.*Approved public association/);
  check('Escape close and opener focus restoration');
  stage = 'one/empty and unavailable live cases';
  await search('16.1'); await page.locator('[data-manufacturers-for]').first().click(); await dialog.locator('li a').waitFor(); assert.equal(await dialog.locator('li a').count(), 1); await page.keyboard.press('Escape');
  await search('3.2A'); await page.locator('[data-manufacturers-for]').first().click(); await dialog.getByText(/No published manufacturer associations/).waitFor(); await page.keyboard.press('Escape');
  for (const id of ['unknown-manufacturer', 'fictional-directory-hold', 'fictional-directory-removed']) {
    await page.goto(frontend + '/sfi-manufacturer/?id=' + id); await page.getByText('Manufacturer information is unavailable.', { exact: true }).waitFor();
    assert.equal(await page.locator('#sfiManufacturerDetails').innerText(), '');
  }
  check('single/empty associations and identical neutral live unknown/withheld detail states');
  stage = 'disabled directory against original backend';
  const disabled = route => route.continue({ url: route.request().url().replace('127.0.0.1:8607', '127.0.0.1:8605') });
  await context.route(api + '/specs/*/manufacturers?*', disabled);
  await page.goto(frontend + '/sfi-specs/'); await search('1.1'); await page.locator('[data-manufacturers-for]').first().click();
  await dialog.getByText('Manufacturer information is unavailable.', { exact: true }).waitFor();
  assert.equal(await dialog.locator('li').count(), 0); await page.keyboard.press('Escape');
  await context.unroute(api + '/specs/*/manufacturers?*', disabled);
  check('disabled directory response from unchanged original backend stays distinct from empty associations');
  stage = 'mobile and Spanish';
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto(frontend + '/sfi-specs/'); await search('1.1');
  await page.evaluate(() => dispatchEvent(new CustomEvent('sfi-language-preference', { detail: { language: 'es' } })));
  await page.locator('[data-manufacturers-for]').first().click(); await dialog.locator('li a').nth(1).waitFor();
  assert.match(await dialog.innerText(), /asociaciones de fabricantes publicadas/);
  assert.equal(await dialog.evaluate(e => e.scrollWidth <= e.clientWidth), true);
  await shot('manufacturer-associations-mobile-spanish.png'); await page.keyboard.press('Escape');
  await page.goto(frontend + '/sfi-manufacturer/?id=fictional-directory-beta'); await page.locator('#sfiManufacturerDetails h2').waitFor();
  assert.equal(await page.locator('#sfiManufacturerDetails dt').count(), 0);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await shot('manufacturer-details-mobile.png'); check('mobile modal/details, optional fields, Spanish labels, no horizontal overflow');
  stage = 'themes and preferences';
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce', forcedColors: 'active' }); await page.reload(); await page.locator('#sfiManufacturerDetails h2').waitFor();
  assert.equal(await page.locator('#sfiManufacturerDetails h2').isVisible(), true); check('dark/forced-colors/reduced-motion detail remains usable');
  assert.deepEqual(result.pageErrors, []); result.passed = true;
 } catch (error) { result.failure = { stage, type: error.name, message: error.message }; process.exitCode = 1; }
 finally { await browser?.close(); fs.writeFileSync(path.join(evidence, 'directory-browser-results.json'), JSON.stringify(result, null, 2)); console.log(JSON.stringify(result)); }
})();
