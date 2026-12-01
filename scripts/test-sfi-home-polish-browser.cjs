/* Same environment variables as test-sfi-home-restoration-browser.cjs.
   Real local preferences/catalog; isolated browser state and emulated touch. */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const origin = process.env.SFI_REFRESH_URL || "http://localhost:4600";
const evidence = process.env.SFI_REFRESH_EVIDENCE || "/tmp/sfi-home-polish";
const destinations = [
  "/sfi-specs/",
  "/services/#certification-programs",
  "/services/#testing",
  "/news-events/",
  "/about/",
  "/contact/",
];
const checks = [];
const pass = (value) => {
  checks.push(value);
  console.log("PASS:", value);
};
(async () => {
  fs.mkdirSync(evidence, { recursive: true });
  const browser = await chromium.launch({
    args: ["--no-sandbox"],
    ...(process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : {}),
  });
  const errors = [];
  try {
    for (const width of [1440, 390]) {
      const context = await browser.newContext({
        viewport: { width, height: width === 1440 ? 1000 : 844 },
        hasTouch: width === 390,
        isMobile: width === 390,
        colorScheme: "light",
      });
      const page = await context.newPage();
      page.on("pageerror", (e) => errors.push(e.message));
      await page.addInitScript(() => {
        window.savedBanners = [];
        new MutationObserver(() => {
          const bar = document.querySelector("#preferenceSyncStatus");
          if (
            bar &&
            /Saved on this browser|Loading account preferences/.test(
              bar.textContent,
            )
          )
            savedBanners.push(bar.textContent);
        }).observe(document, {
          childList: true,
          subtree: true,
          characterData: true,
        });
      });
      const home = async () => {
        await page.goto(origin + "/");
        await page.waitForFunction(
          () => window.SFIAuth?.snapshot().state === "guest",
        );
      };
      const activate = async (locator) =>
        width === 390 ? locator.tap() : locator.click();
      await home();
      assert.deepEqual(await page.evaluate(() => savedBanners), []);
      assert.equal(await page.locator("#preferenceSyncStatus").count(), 0);
      const gap = await page.evaluate(
        () =>
          document.querySelector(".sfi-home-hero").getBoundingClientRect().top -
          document.querySelector(".opencs-bar").getBoundingClientRect().bottom,
      );
      assert.ok(gap <= 18 && gap >= 0, `No status strip: gap=${gap}`);
      assert.equal(
        await page
          .locator(".sfi-home-hero h1 span")
          .evaluate((e) => getComputedStyle(e).backgroundColor),
        "rgba(0, 0, 0, 0)",
      );
      assert.equal(
        await page
          .locator(".sfi-home-hero h1 span")
          .evaluate((e) => getComputedStyle(e).textDecorationLine),
        "underline",
      );
      assert.equal(
        await page
          .locator(".sfi-home-hero h1")
          .evaluate((e) => getComputedStyle(e).textWrap),
        "balance",
      );
      for (const theme of ["light", "dark"]) {
        await page.evaluate((theme) => SFIPreferences.update({ theme }), theme);
        await page.waitForTimeout(200);
        await page.evaluate(() => scrollTo(0, 1000));
        const header = await page.locator(".opencs-bar").boundingBox();
        assert.ok(header.y + header.height < 0);
        assert.notEqual(
          await page
            .locator(".opencs-bar")
            .evaluate((e) => getComputedStyle(e).position),
          "sticky",
        );
        assert.notEqual(
          await page
            .locator(".opencs-bar")
            .evaluate((e) => getComputedStyle(e).position),
          "fixed",
        );
        await page.evaluate(() => scrollTo(0, 0));
      }
      pass(
        `${width}px: no passive banner or strip; transparent underlined balanced headline; header scrolls away in both themes`,
      );
      await home();
      for (let index = 0; index < 3; index++) {
        const link = page.locator(".sfi-home-quick-links a").nth(index);
        assert.equal(await link.getAttribute("href"), destinations[index]);
        await activate(link);
        await page.waitForURL(origin + destinations[index]);
        if (index > 0) {
          await page.waitForLoadState("load");
          await page.waitForFunction(
            () =>
              window.SFIAuth?.snapshot().state === "guest" &&
              window.SFIPreferenceSync?.status().state === "guest",
          );
          const heading = await page
            .locator("#" + destinations[index].split("#")[1] + " h2")
            .boundingBox();
          const header = await page.locator(".opencs-bar").boundingBox();
          assert.ok(
            heading.y >= -1 && heading.y < 820,
            "Anchor heading is visible",
          );
          assert.ok(
            header.y + header.height < heading.y,
            "Navigation does not cover the anchor heading",
          );
        }
        await home();
      }
      pass(
        `${width}px: all three lightweight hero shortcuts navigate to their existing routes/anchors`,
      );
      for (let index = 0; index < 6; index++) {
        const card = page.locator(".sfi-feature-card").nth(index);
        assert.equal(await card.evaluate((e) => e.tagName), "A");
        assert.equal(await card.locator("a,button").count(), 0);
        assert.equal(
          await card.locator(".sfi-feature-card-action svg").isVisible(),
          true,
        );
        // Tap/click the visible action and arrow area; the entire card is one link.
        await activate(card.locator(".sfi-feature-card-action"));
        await page.waitForURL(origin + destinations[index]);
        await home();
      }
      pass(
        `${width}px: six whole-card links and visible arrow actions work with ${width === 390 ? "touch emulation" : "mouse"}`,
      );
      await activate(page.locator(".sfi-nav-preferences"));
      await page.waitForURL(origin + "/settings/");
      await page.locator("#pref-theme").selectOption("light");
      await page.locator("#pref-theme").selectOption("dark");
      assert.match(
        await page.locator("#settingsStatus").innerText(),
        /Saved on this browser/,
      );
      await page.reload();
      await page.waitForFunction(
        () => document.documentElement.dataset.sfiTheme === "dark",
      );
      await home();
      assert.equal(await page.locator("#preferenceSyncStatus").count(), 0);
      assert.equal(
        await page.locator("html").getAttribute("data-sfi-theme"),
        "dark",
      );
      pass(
        `${width}px: preferences link, explicit save feedback and reload persistence work without a homepage banner`,
      );
      if (width === 390) {
        await page.locator("#navToggle").tap();
        assert.equal(await page.locator("#navLinks").isVisible(), true);
        assert.equal(await page.locator("#accountSignIn").isVisible(), true);
        await page.locator('#navLinks a[href$="/contact/"]').tap();
        await page.waitForURL(origin + "/contact/");
        pass("Touch mobile menu and account sign-in remain available");
      } else {
        await page.evaluate(() => SFIPreferences.update({ theme: "light" }));
        const card = page.locator(".sfi-feature-card").first();
        await card.hover();
        await page.waitForTimeout(250);
        assert.notEqual(
          await card.evaluate((e) => getComputedStyle(e).transform),
          "none",
        );
        await page.mouse.down();
        await page.waitForTimeout(200);
        const pressed = await card.evaluate((e) => {
          const matrix = new DOMMatrixReadOnly(getComputedStyle(e).transform);
          return { x: matrix.m41, y: matrix.m42 };
        });
        assert.ok(
          pressed.x > 0 && pressed.y > 0,
          "Pressed card moves down/right rather than retaining the hover lift",
        );
        await page.mouse.move(0, 0);
        await page.mouse.up();
        await card.focus();
        await page.keyboard.press("Tab");
        await card.focus();
        assert.notEqual(
          await card.evaluate((e) => getComputedStyle(e).outlineStyle),
          "none",
        );
        await page.keyboard.press("Enter");
        await page.waitForURL(origin + "/sfi-specs/");
        await home();
        await page.locator("img").evaluateAll(async (imgs) => {
          imgs.forEach((i) => (i.loading = "eager"));
          await Promise.all(imgs.map((i) => i.decode()));
        });
        await page.screenshot({
          path: path.join(evidence, "home-desktop-viewport.png"),
        });
        pass(
          "Mouse lift/pressed state and keyboard focus/activation work; desktop viewport screenshot captured",
        );
      }
      await context.close();
    }
    assert.deepEqual(errors, []);
    pass("No browser JavaScript exceptions");
  } finally {
    fs.writeFileSync(
      path.join(evidence, "homepage-polish-results.json"),
      JSON.stringify({ checks, errors }, null, 2) + "\n",
    );
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
