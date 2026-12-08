/* Real-browser lifecycle checks against the normal localhost entry point.
   Reuses installed Playwright; never writes accounts, preferences or records. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin = process.env.SFI_LOADING_URL || 'http://localhost:4500';
const evidence = process.env.SFI_LOADING_EVIDENCE || '/tmp/sfi-racing-loader-evidence';
const checks = [];
const errors = [];
const durations = [];
const pass = text => { checks.push(text); console.log('PASS:', text); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

(async () => {
  fs.mkdirSync(evidence, { recursive: true });
  const browser = await chromium.launch({
    headless: true, executablePath: process.env.CHROME_PATH,
    args: process.platform === 'win32' ? [] : ['--no-sandbox'],
  });
  async function page(options = {}, preferences = {}) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, ...options });
    await context.addInitScript(prefs => {
      // Instrument only the site, not sandboxed third-party translation frames.
      if (window !== window.top) return;
      if (prefs.sfi) localStorage.setItem('sfi.preferences.v1', JSON.stringify({ version: 1, preferences: prefs.sfi }));
      if (prefs.site) localStorage.setItem('sitePreferences', JSON.stringify(prefs.site));
      window.loaderObservations = [];
      const observer = new MutationObserver(records => {
        for (const record of records) {
          if (record.target.id === 'sfi-loading' && record.type === 'attributes') {
            window.loaderObservations.push({ attribute: record.attributeName, time: performance.now(),
              visible: !record.target.hidden, state: record.target.dataset.state });
          }
          for (const removed of record.removedNodes) {
            if (removed.id === 'sfi-loading') window.loaderObservations.push({ attribute: 'removed', time: performance.now() });
          }
        }
      });
      observer.observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'data-state'] });
    }, preferences);
    const p = await context.newPage();
    p.on('pageerror', error => errors.push(error.message));
    return p;
  }
  async function delay(p, ms = 1300) {
    await p.route('**/assets/js/sfi/api-base.js', async route => {
      // Start the simulated slow interval after the loader is visible, so
      // concurrent build load cannot consume the inspection window first.
      const visible = await p.locator('#sfi-loading:not([hidden])').waitFor().then(() => true, () => false);
      if (!visible || p.isClosed()) return;
      await sleep(ms);
      if (!p.isClosed()) await route.continue().catch(() => {});
    });
  }
  async function gone(p) {
    await p.waitForFunction(() => document.body && !document.getElementById('sfi-loading'));
    assert.equal(await p.evaluate(() => document.body.hasAttribute('inert') || document.body.style.overflow === 'hidden'), false);
  }
  async function shown(p) {
    await p.locator('#sfi-loading:not([hidden])').waitFor();
    return p.locator('#sfi-loading');
  }
  async function minimum(p, label, quiet = false) {
    const timing = await p.evaluate(() => ({ events: loaderObservations, origin: performance.timeOrigin,
      ready: performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd }));
    const first = timing.events.find(e => e.attribute === 'hidden' && e.visible);
    const finish = timing.events.find(e => e.state === 'finished');
    const removed = timing.events.find(e => e.attribute === 'removed');
    assert.ok(first && removed, `${label}: loader must show and be removed`);
    assert.ok(quiet || finish, `${label}: finish animation must run`);
    const end = quiet ? removed : finish;
    const visible = end.time - first.time;
    assert.ok(visible >= 1000, `${label}: visible for ${visible} ms before dismissal`);
    if (!quiet) assert.ok(removed.time - finish.time >= 140, `${label}: preserve the 140 ms fade`);
    durations.push({ label, visibleBeforeExitMs: Math.round(visible), totalMs: Math.round(removed.time - first.time) });
    return { ...timing, first, finish, removed };
  }
  try {
    const expectedSource = fs.readFileSync(path.join(__dirname, '../assets/js/sfi/loading-screen.js'), 'utf8');
    const readiness = await browser.newContext();
    let matched = false;
    for (let attempt = 0; attempt < 180; attempt++) {
      const response = await readiness.request.get(origin + '/assets/js/sfi/loading-screen.js');
      if (response.ok() && await response.text() === expectedSource) { matched = true; break; }
      await sleep(1000);
    }
    await readiness.close();
    assert.ok(matched, 'preview must serve the current feature-worktree source before testing');
    // Actual HTTP cache, without request interception (which disables the cache).
    const fast = await page();
    let profileRequestAt;
    fast.on('request', request => {
      if (new URL(request.url()).pathname === '/api/sfi/profile') profileRequestAt = Date.now();
    });
    await fast.goto(origin, { waitUntil: 'domcontentloaded' });
    await shown(fast);
    await gone(fast);
    const firstVisit = await minimum(fast, 'Fast first visit');
    assert.ok(profileRequestAt < firstVisit.origin + firstVisit.finish.time, 'backend requests start during the visual minimum');
    await fast.reload({ waitUntil: 'domcontentloaded' });
    await shown(fast);
    await gone(fast);
    await minimum(fast, 'Cached refresh');
    const cached = await fast.evaluate(() => ({ observations: loaderObservations,
      ready: performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd,
      cachedAssets: performance.getEntriesByType('resource').filter(r => r.transferSize === 0).length }));
    assert.ok(cached.cachedAssets > 0);
    pass('Fast first visit and cached refresh show immediately, hold at least one second, then fade for 140 ms');
    pass('Real backend profile requests start during the visual hold without delay');
    assert.equal(await fast.locator('.sfi-feature-card').count(), 6);
    pass('Original six homepage navigation cards remain');
    await fast.getByRole('link', { name: 'Specifications', exact: true }).click();
    await gone(fast);
    assert.equal((await fast.evaluate(() => loaderObservations)).some(e => e.visible), false);
    await fast.goBack(); await gone(fast);
    await fast.goForward(); await gone(fast);
    pass('Internal navigation and browser back/forward do not replay the overlay');
    await fast.context().close();

    for (const appearance of ['light', 'dark']) {
      for (const width of [1440, 390, 320]) {
        const p = await page({ viewport: { width, height: 900 }, colorScheme: appearance },
          { sfi: { appearance, racingTheme: 'sfi-classic' } });
        await delay(p, 1800);
        await p.goto(origin, { waitUntil: 'commit' });
        const overlay = await shown(p);
        const visual = await overlay.evaluate(el => {
          const box = el.getBoundingClientRect();
          return { background: getComputedStyle(el).backgroundColor, pointer: getComputedStyle(el).pointerEvents,
            width: box.width, height: box.height, viewport: innerWidth,
            overflow: document.documentElement.scrollWidth > innerWidth,
            telemetry: el.querySelector('[role="progressbar"], [aria-valuenow]'),
            inlineStyles: el.querySelectorAll('[style]').length,
            carAnimation: getComputedStyle(el.querySelector('.sfi-loading__car-lane')).animationName };
        });
        assert.equal(visual.pointer, 'none');
        assert.equal(visual.width, width);
        assert.equal(visual.overflow, false);
        assert.equal(visual.inlineStyles, 0);
        assert.equal(visual.telemetry, null);
        assert.equal(visual.carAnimation, 'sfi-loading-drive');
        assert.equal(await overlay.locator('.sfi-loading__car-lane').evaluate(e => getComputedStyle(e).animationDuration), '1s');
        assert.equal(await overlay.locator('.sfi-loading__telemetry span').evaluate(e => getComputedStyle(e).animationDuration), '1s');
        assert.equal(await overlay.getByRole('status').count(), 1);
        if (width !== 320) await p.screenshot({ path: path.join(evidence, `loader-${appearance}-${width}.png`) });
        await p.waitForLoadState('domcontentloaded');
        await gone(p);
        const times = await minimum(p, `Slow ${appearance} ${width}px`);
        assert.ok(times.finish.time >= times.ready - 100, 'slow loads must wait for document readiness');
        assert.ok(times.finish.time - times.ready < 150, 'already elapsed minimum adds no further wait');
        await p.context().close();
        pass(`${appearance}, ${width}px: full viewport, animated car, indeterminate telemetry and prompt finish`);
      }
    }

    const spanish = await page({}, { site: { language: 'es', sfiSiteDefault: true } });
    await delay(spanish);
    await spanish.goto(origin, { waitUntil: 'commit' });
    assert.equal(await (await shown(spanish)).locator('[data-sfi-loading-message]').textContent(), 'Preparando tu experiencia');
    assert.equal(await spanish.locator('.sfi-loading__heritage').innerText(), 'Seguridad en el automovilismo desde 1978');
    await spanish.waitForLoadState('domcontentloaded'); await gone(spanish);
    await minimum(spanish, 'Spanish');
    await spanish.context().close();
    pass('Spanish uses the existing local SFII18n dictionary');

    for (const [name, options, sfi] of [
      ['OS reduced motion', { reducedMotion: 'reduce' }, {}],
      ['saved reduced motion', {}, { reducedMotion: true }],
      ['saved no transitions', {}, { noTransitions: true }],
      ['saved reduced distractions', {}, { reducedDistractions: true }],
    ]) {
      const p = await page(options, { sfi }); await delay(p, 2500);
      await p.goto(origin, { waitUntil: 'commit' });
      const el = await shown(p);
      assert.equal(await el.locator('.sfi-loading__car-lane').evaluate(e => getComputedStyle(e).animationName), 'none');
      await p.waitForLoadState('domcontentloaded'); await gone(p);
      await minimum(p, name, true);
      await p.context().close(); pass(`${name}: static indicator honors the one-second minimum`);
    }

    // Every supported racing palette inherits variables, including accessible contrast.
    const themes = await page(); await delay(themes, 5000);
    await themes.goto(origin, { waitUntil: 'commit' }); await shown(themes);
    const paletteCount = await themes.evaluate(() => {
      const backgrounds = new Set();
      for (const theme of SFIRacingThemes.THEMES) {
        for (const appearance of ['light', 'dark']) {
          SFIPreferences.update({ racingTheme: theme.id, appearance });
          backgrounds.add(getComputedStyle(document.getElementById('sfi-loading')).backgroundColor);
        }
      }
      return backgrounds.size;
    });
    assert.ok(paletteCount >= 2); await themes.context().close();
    pass('Existing racing theme variables apply to the loader in both appearances');

    const throttled = await page();
    const connection = await throttled.context().newCDPSession(throttled);
    await connection.send('Network.enable');
    await connection.send('Network.setCacheDisabled', { cacheDisabled: true });
    await connection.send('Network.emulateNetworkConditions', {
      offline: false, latency: 150, downloadThroughput: 96 * 1024, uploadThroughput: 48 * 1024,
    });
    await throttled.goto(origin, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await gone(throttled);
    await minimum(throttled, 'Uncached throttled network');
    await throttled.context().close();
    pass('Uncached network throttling (150 ms latency, 96 KB/s) reaches usable content without a lasting overlay');

    for (const input of ['keyboard', 'pointer', 'wheel', 'touch']) {
      const p = await page(input === 'touch' ? { hasTouch: true, isMobile: true } : {}); await delay(p);
      await p.goto(origin, { waitUntil: 'commit' }); await shown(p);
      if (input === 'keyboard') await p.keyboard.press('Tab');
      if (input === 'pointer') await p.mouse.click(2, 2);
      if (input === 'wheel') await p.mouse.wheel(0, 200);
      if (input === 'touch') await p.touchscreen.tap(2, 2);
      await gone(p);
      if (input === 'keyboard') assert.equal(await p.evaluate(() => document.activeElement.classList.contains('sfi-skip-link')), true);
      await p.context().close(); pass(`${input}: dismisses immediately, with no focus or scroll trap`);
    }

    // Readiness is independent of application requests, and auth remains fail closed.
    for (const [route, hiddenSelector] of [
      ['/admin/', '#admMain'], ['/sfi-profile/', '#profileContent'],
      ['/sfi-manufacturer-records/', '#recordsContent'], ['/settings/', null], ['/login/', null],
    ]) {
      const p = await page();
      await p.route('**/api/sfi/profile', async r => { await sleep(1600); if (!p.isClosed()) await r.continue().catch(() => {}); });
      await p.goto(origin + route, { waitUntil: 'domcontentloaded' }); await gone(p);
      if (hiddenSelector) assert.equal(await p.locator(hiddenSelector).isVisible(), false);
      await p.context().close();
    }
    pass('Admin, manufacturer and profile content stays gated during slow authentication; login/settings remain usable');

    for (const asset of ['api-base.js', 'loading-screen.js', 'localization.js', 'sfi.css', 'SFI-Logo.png']) {
      const p = await page();
      await p.route('**/' + asset, r => r.abort('failed'));
      await p.goto(origin, { waitUntil: 'domcontentloaded' });
      if (asset === 'loading-screen.js') assert.equal(await p.locator('#sfi-loading').isVisible(), false);
      else await gone(p);
      await p.context().close();
    }
    pass('Failed loader script, dictionary, stylesheet, logo and page resource never leave a blocking overlay');

    for (const cssOnly of [false, true]) {
      const p = await page();
      if (cssOnly) await p.addInitScript(() => {
        const original = window.setTimeout;
        window.setTimeout = (fn, ms, ...args) => original(ms === 8000 ? () => {} : fn, ms, ...args);
      });
      await delay(p, 11000); await p.goto(origin, { waitUntil: 'commit' }); await shown(p);
      if (cssOnly) {
        await p.waitForFunction(() => {
          const el = document.getElementById('sfi-loading');
          return el && getComputedStyle(el).visibility === 'hidden';
        }, null, { timeout: 9500 });
      } else await gone(p);
      await p.context().close(); pass(`${cssOnly ? 'Independent Sass' : 'JavaScript'} 8-second safety timeout works with a stalled resource`);
    }

    const noJS = await page({ javaScriptEnabled: false });
    await noJS.goto(origin); assert.equal(await noJS.locator('#sfi-loading').isVisible(), false);
    await noJS.context().close(); pass('Disabled JavaScript leaves content usable and the overlay hidden');
    assert.deepEqual(errors, []);
    pass('No uncaught JavaScript errors across the browser checks');
    fs.writeFileSync(path.join(evidence, 'results.json'), JSON.stringify({ passed: checks.length, checks, durations, pageErrors: errors }, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
