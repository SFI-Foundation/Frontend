/* Local review: PLAYWRIGHT_MODULE=/path/to/playwright CHROME_PATH=/path/to/chrome
   SFI_REFRESH_URL=http://localhost:4600 SFI_REFRESH_EVIDENCE=/path/to/screenshots
   SFI_AXE_CORE=/path/to/axe.min.js node scripts/test-sfi-ui-refresh-browser.cjs
   Catalog/search/PDF checks use the real API. Account roles and failure states use
   explicit browser fixtures; no real account is created or changed. */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const origin = process.env.SFI_REFRESH_URL || "http://localhost:4600";
const evidence =
  process.env.SFI_REFRESH_EVIDENCE || "/tmp/sfi-ui-refresh-evidence";
const checks = [];
const pass = (text) => {
  checks.push(text);
  console.log("PASS:", text);
};
(async () => {
  fs.mkdirSync(evidence, { recursive: true });
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox"],
    ...(process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : {}),
  });
  const errors = [];
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    colorScheme: "light",
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  const go = async (route) => {
    const r = await page.goto(origin + route);
    assert.equal(r.status(), 200);
    await page.waitForFunction(
      () => window.SFIAuth?.snapshot().state === "guest",
    );
  };
  const idle = () =>
    page.waitForFunction(
      () =>
        document.querySelector("#sfiResults")?.getAttribute("aria-busy") ===
          "false" && !!document.querySelector("#sfiCount")?.textContent,
    );
  const search = async (query) => {
    await page.locator("#sfiSearch").fill(query);
    await page.locator("#sfiSearchForm").evaluate((f) => f.requestSubmit());
    await idle();
  };
  const overflow = async () =>
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
      "horizontal overflow",
    );
  const shot = async (name) => {
    await page.screenshot({
      path: path.join(evidence, name + ".png"),
      fullPage: true,
    });
  };
  try {
    await go("/");
    await overflow();
    assert.equal(await page.locator(".sfi-feature-card:visible").count(), 6);
    await page.keyboard.press("Tab");
    assert.equal(
      await page.evaluate(() => document.activeElement.className),
      "sfi-skip-link",
    );
    assert.notEqual(
      await page
        .locator(".sfi-skip-link")
        .evaluate((e) => getComputedStyle(e).outlineStyle),
      "none",
    );
    await page.keyboard.press("Enter");
    assert.equal(
      await page.evaluate(() => document.activeElement.id),
      "sfi-main",
    );
    await page.locator(".sfi-home-quick-links a").first().focus();
    assert.notEqual(
      await page
        .locator(".sfi-home-quick-links a")
        .first()
        .evaluate((e) => getComputedStyle(e).outlineStyle),
      "none",
    );
    await page.locator("h1").click();
    await shot("home-desktop");
    pass(
      "Homepage: six original photo cards, keyboard skip link, visible focus, no desktop overflow",
    );
    await page.locator(".sfi-home-quick-links a").first().click();
    await idle();
    assert.equal(new URL(page.url()).pathname, "/sfi-specs/");
    assert.equal(
      await page.locator('#navLinks [aria-current="page"]').innerText(),
      "Specifications",
    );
    for (const [query, number] of [
      ["1.1", "1.1"],
      ["3.2A", "3.2A"],
      ["racing gloves", "3.3"],
    ]) {
      await search(query);
      assert.equal(
        await page
          .locator("#sfiResults article")
          .first()
          .getAttribute("aria-label"),
        "SFI " + number,
      );
      assert.equal(
        await page
          .locator(`#sfiResults article[aria-label="SFI ${number}"]`)
          .count(),
        1,
      );
      pass(
        `Real API query ${query}: canonical SFI ${number} appears once and ranks first`,
      );
    }
    const action = page
      .locator("#sfiResults article")
      .first()
      .getByRole("link", { name: /View specification/ });
    const url = await action.getAttribute("href");
    assert.equal(await action.getAttribute("target"), "_blank");
    const popupPromise = context.waitForEvent("page");
    const requestPromise = context.waitForEvent("request", {
      predicate: (r) => r.url() === url,
    });
    await action.click();
    const popup = await popupPromise;
    await requestPromise;
    await popup.close();
    const pdf = await context.request.get(url);
    assert.equal(pdf.status(), 200);
    assert.equal((await pdf.body()).subarray(0, 5).toString(), "%PDF-");
    pass(
      "Approved PDF action opens a new tab; official server returns 200 and PDF bytes",
    );
    await search("3.2A");
    assert.match(
      await page.locator("#sfiResults article").first().innerText(),
      /Current PDF unavailable/,
    );
    assert.equal(
      await page.locator("#sfiResults article").first().locator("a").count(),
      0,
    );
    pass("3.2A unavailable PDF: explicit status, no PDF link");
    await page.locator("#sfiClear").click();
    await idle();
    await page.locator("#sfiNext").click();
    await idle();
    assert.match(await page.locator("#sfiCount").innerText(), /21/);
    await page.locator("#sfiPrevious").click();
    await idle();
    const category = page.locator("#sfiFilters button").nth(1);
    await category.click();
    await idle();
    assert.equal(await category.getAttribute("aria-pressed"), "true");
    await page.locator("#sfiClear").click();
    await idle();
    await overflow();
    await search("1.1");
    await page.locator("h1").click();
    await shot("specs-desktop");
    await search("zzzz-no-such-equipment");
    assert.equal(await page.locator("#sfiNoResults").isVisible(), true);
    await page.route("**/api/sfi/specs?**", async (route) => {
      await new Promise((r) => setTimeout(r, 500));
      await route.fulfill({ status: 503, json: { error: "Local QA outage" } });
    });
    await page.locator("#sfiClear").click();
    await page.waitForFunction(
      () =>
        document.querySelector("#sfiResults").getAttribute("aria-busy") ===
        "true",
    );
    await idle();
    assert.equal(await page.locator("#sfiRetry").isVisible(), true);
    await page.unroute("**/api/sfi/specs?**");
    await page.locator("#sfiRetry").click();
    await idle();
    assert.ok(await page.locator("#sfiResults article").count());
    pass(
      "Filters, pagination, empty results, loading, simulated error and retry",
    );
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await go("/");
      await overflow();
      assert.equal(await page.locator("#navLinks").isVisible(), false);
      assert.equal(
        await page.locator(".sfi-nav-preferences").isVisible(),
        true,
      );
      await page.locator("#navToggle").focus();
      await page.keyboard.press("Enter");
      assert.equal(await page.locator("#navLinks").isVisible(), true);
      await page.keyboard.press("Tab");
      assert.equal(
        await page.evaluate(
          () => document.activeElement.closest("#navLinks") !== null,
        ),
        true,
      );
      await page.keyboard.press("Escape");
      assert.equal(
        await page.evaluate(() => document.activeElement.id),
        "navToggle",
      );
      assert.equal(await page.locator("#navLinks").isVisible(), false);
      if (width === 390) {
        await shot("home-mobile");
        await page.locator("#navToggle").click();
        await shot("navigation-mobile");
        await page.keyboard.press("Escape");
      }
      await page.locator(".sfi-home-quick-links a").first().click();
      await idle();
      await overflow();
      if (width === 390) {
        await search("racing gloves");
        await page.locator("h1").click();
        await shot("specs-mobile");
      }
    }
    pass(
      "390px and 320px: stacked homepage/search, keyboard mobile menu, Escape restores focus, no overflow",
    );
    for (const route of ["/sfi-profile/", "/settings/", "/contact/"]) {
      await go(route);
      await overflow();
      await page.locator("#navToggle").click();
      assert.equal(await page.locator("#accountSignIn").isVisible(), true);
      assert.equal(await page.locator("#navLinks a").count(), 6);
    }
    pass("Shared guest header on Profile, Preferences and Contact");
    await go("/settings/");
    await page.locator("#pref-theme").selectOption("dark");
    await page.locator("#pref-language").selectOption("es");
    await page.waitForFunction(() => document.documentElement.lang === "es");
    assert.equal(
      await page.locator("html").getAttribute("data-sfi-theme"),
      "dark",
    );
    await go("/");
    await page.locator("#navToggle").click();
    assert.match(
      await page.locator("#navLinks").innerText(),
      /Especificaciones/,
    );
    assert.match(await page.locator("#navLinks").innerText(), /Programas/);
    assert.match(await page.locator("#navLinks").innerText(), /Recursos/);
    await overflow();
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator("h1").click();
    await shot("home-spanish-dark");
    await page.evaluate(() =>
      SFIPreferences.update({ language: "en", theme: "light" }),
    );
    pass(
      "Existing settings controls switch theme/language; Spanish navigation and cards fit on phone",
    );
    // Contrast across all accents uses actual new page markup and runtime tokens.
    if (process.env.SFI_AXE_CORE) {
      await page.setViewportSize({ width: 1440, height: 1000 });
      let scans = 0;
      for (const route of ["/", "/sfi-specs/"]) {
        await go(route);
        if (route !== "/") await idle();
        await page.addScriptTag({ path: process.env.SFI_AXE_CORE });
        for (const theme of ["light", "dark"])
          for (const accent of [
            "red",
            "blue",
            "green",
            "purple",
            "orange",
            "teal",
            "monochrome",
          ]) {
            await page.evaluate((v) => SFIPreferences.update(v), {
              theme,
              accent,
            });
            await page.waitForTimeout(200);
            const violations = await page.evaluate(async () =>
              (
                await axe.run(document, {
                  runOnly: { type: "rule", values: ["color-contrast"] },
                })
              ).violations.map((v) => ({
                id: v.id,
                nodes: v.nodes.map((n) => n.target),
              })),
            );
            assert.deepEqual(
              violations,
              [],
              JSON.stringify({ route, theme, accent, violations }),
            );
            scans++;
          }
      }
      pass(
        `${scans} axe contrast scans: homepage/search, light/dark and all seven accents`,
      );
    }
    await page.evaluate(() =>
      SFIPreferences.update({
        theme: "light",
        accent: "red",
        language: "en",
        textSize: "extra-large",
        letterSpacing: true,
        lineSpacing: true,
        largeTargets: true,
        enhancedFocus: true,
        highContrast: true,
        reducedMotion: true,
      }),
    );
    await page.setViewportSize({ width: 390, height: 844 });
    await overflow();
    await go("/");
    await overflow();
    pass(
      "Large text, spacing, larger targets, enhanced focus, high contrast and reduced motion fit on phone",
    );
    // Explicit role fixtures exercise presentation only; real account endpoints stay untouched.
    for (const admin of [false, true]) {
      const c = await browser.newContext({
        viewport: { width: 1440, height: 1000 },
      });
      let signedOut = false;
      await c.route("**/api/sfi/profile", (r) =>
        r.fulfill({
          status: signedOut ? 401 : 200,
          json: signedOut
            ? {}
            : { uid: "qa-user", name: "QA Reviewer", can_manage_roles: admin },
        }),
      );
      await c.route("**/api/id", (r) =>
        r.fulfill({ json: { role: admin ? "Admin" : "User", isAdmin: admin } }),
      );
      await c.route("**/api/sfi/settings", (r) =>
        r.fulfill({ status: 401, json: {} }),
      );
      await c.route("**/api/authenticate", (r) => {
        assert.equal(r.request().method(), "DELETE");
        signedOut = true;
        return r.fulfill({ status: 204 });
      });
      const p = await c.newPage();
      await p.goto(origin + "/");
      await p.locator("#accountToggle").waitFor({ state: "visible" });
      await p.locator("#accountToggle").focus();
      await p.keyboard.press("ArrowDown");
      assert.equal(
        await p.evaluate(() => document.activeElement.getAttribute("role")),
        "menuitem",
      );
      assert.equal(await p.locator("#accountAdmin").isVisible(), admin);
      await p.keyboard.press("End");
      await p.keyboard.press("Enter");
      await p.locator("#accountSignIn").waitFor({ state: "visible" });
      await c.close();
    }
    pass(
      "Member/admin account fixtures: keyboard menu, permission-based admin link, DELETE sign-out",
    );
    assert.deepEqual(errors, []);
    pass("No browser JavaScript exceptions");
  } finally {
    fs.writeFileSync(
      path.join(evidence, "results.json"),
      JSON.stringify({ checks, errors }, null, 2) + "\n",
    );
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
