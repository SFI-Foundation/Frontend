/* Real localhost homepage restoration checks. Use the same PLAYWRIGHT_MODULE,
   CHROME_PATH, SFI_REFRESH_URL, SFI_REFRESH_EVIDENCE and SFI_AXE_CORE variables
   as test-sfi-ui-refresh-browser.cjs. No account or catalog mutations. */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const origin = process.env.SFI_REFRESH_URL || "http://localhost:4600";
const evidence =
  process.env.SFI_REFRESH_EVIDENCE || "/tmp/sfi-home-restoration";
const original = [
  ["Find Specifications", "/sfi-specs/", "card-specifications"],
  [
    "Certification Programs",
    "/services/#certification-programs",
    "card-certification",
  ],
  ["Testing & Services", "/services/#testing", "card-testing"],
  ["News & Updates", "/news-events/", "card-news"],
  ["About SFI", "/about/", "card-about"],
  ["Contact SFI", "/contact/", "card-contact"],
];
const checks = [];
const pass = (text) => {
  checks.push(text);
  console.log("PASS:", text);
};
(async () => {
  fs.mkdirSync(evidence, { recursive: true });
  const browser = await chromium.launch({
    args: ["--no-sandbox"],
    ...(process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : {}),
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    colorScheme: "light",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const home = async () => {
    const response = await page.goto(origin + "/");
    assert.equal(response.status(), 200);
    await page.waitForFunction(
      () => window.SFIAuth?.snapshot().state === "guest",
    );
  };
  const overflow = async () =>
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
  const photos = async () =>
    page.locator("img").evaluateAll(async (imgs) => {
      imgs.forEach((i) => (i.loading = "eager"));
      await Promise.all(imgs.map((i) => i.decode()));
    });
  try {
    for (const [index, [title, destination, photo]] of original.entries()) {
      await home();
      const card = page.locator(".sfi-feature-card").nth(index);
      assert.equal(await card.getAttribute("href"), destination);
      assert.equal(await card.locator("h3").innerText(), title);
      assert.equal(
        await card.locator("figure").getAttribute("data-photograph"),
        photo,
      );
      assert.equal(await card.isVisible(), true);
      await card.click();
      await page.waitForURL(origin + destination);
      if (destination.includes("#"))
        assert.equal(
          await page
            .locator(destination.slice(destination.indexOf("#")))
            .count(),
          1,
        );
      assert.equal(
        (await page.request.get(origin + destination)).status(),
        200,
      );
      pass(
        `${title}: original visible photo card clicks through to ${destination}`,
      );
    }
    for (const [width, columns] of [
      [1440, 3],
      [820, 2],
      [390, 1],
      [320, 1],
    ]) {
      await page.setViewportSize({ width, height: 1000 });
      await home();
      await overflow();
      assert.equal(
        await page
          .locator(".sfi-feature-grid")
          .evaluate(
            (e) => getComputedStyle(e).gridTemplateColumns.split(" ").length,
          ),
        columns,
      );
      assert.equal(await page.locator(".sfi-feature-card:visible").count(), 6);
      pass(
        `${width}px: ${columns} grid column(s), six visible choices and no horizontal overflow`,
      );
    }
    for (const width of [1440, 390]) {
      await page.setViewportSize({
        width,
        height: width === 1440 ? 1000 : 844,
      });
      for (const theme of ["light", "dark"]) {
        await home();
        await page.evaluate(
          (theme) =>
            SFIPreferences.update({ theme, language: "en", accent: "red" }),
          theme,
        );
        await page.waitForTimeout(200);
        await photos();
        await overflow();
        const backdrop = await page
          .locator(".sfi-home-hero > figure")
          .evaluate((e) => ({
            position: getComputedStyle(e).position,
            width: e.getBoundingClientRect().width,
          }));
        assert.equal(backdrop.position, "absolute");
        assert.ok(backdrop.width >= width - 4);
        assert.equal(
          await page
            .locator(".sfi-home-hero img")
            .evaluate((e) => getComputedStyle(e).objectFit),
          "cover",
        );
        const focal = await page
          .locator(".sfi-home-hero img")
          .evaluate((e) => getComputedStyle(e).objectPosition);
        assert.equal(focal, width === 1440 ? "65% 55%" : "64% 50%");
        // Axe cannot always infer a photo's pixels. Bound contrast against a
        // pure-white photograph using the actual rendered scrim colors/alpha.
        const photoContrast = await page.evaluate(() => {
          const luminance = (rgb) =>
            rgb
              .map((c) => {
                c /= 255;
                return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
              })
              .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
          const contrast = (rgba) =>
            1.05 /
            (luminance(
              rgba.slice(0, 3).map((c) => c * rgba[3] + 255 * (1 - rgba[3])),
            ) +
              0.05);
          const colors = (value) =>
            [...value.matchAll(/rgba\(([^)]+)\)/g)].map((m) =>
              m[1].split(",").map(Number),
            );
          const hero = document.querySelector(".sfi-home-hero");
          const stops = colors(
            getComputedStyle(hero, "::before").backgroundImage,
          );
          let heroMinimum = Math.min(...stops.map(contrast));
          const panel = colors(
            getComputedStyle(
              document.querySelector(".sfi-feature-card-content"),
            ).backgroundImage,
          );
          let smallCopy = heroMinimum;
          if (innerWidth > 600) {
            const bounds = hero.getBoundingClientRect();
            const end = Math.max(
              ...[...hero.querySelectorAll(".sfi-banner-content > p")].flatMap(
                (p) => {
                  const range = document.createRange();
                  range.selectNodeContents(p);
                  return [...range.getClientRects()].map(
                    (r) => (r.right - bounds.left) / bounds.width,
                  );
                },
              ),
            );
            const at = (position) => {
              const left = position <= 0.55 ? stops[0] : stops[1];
              const right = position <= 0.55 ? stops[1] : stops[2];
              const mix =
                position <= 0.55 ? position / 0.55 : (position - 0.55) / 0.45;
              return contrast([
                ...left.slice(0, 3),
                left[3] + (right[3] - left[3]) * mix,
              ]);
            };
            smallCopy = at(end);
            const title = document.createRange();
            title.selectNodeContents(hero.querySelector("h1"));
            heroMinimum = at(
              Math.max(
                ...[...title.getClientRects()].map(
                  (r) => (r.right - bounds.left) / bounds.width,
                ),
              ),
            );
          }
          return {
            heroMinimum,
            smallCopy,
            cardText: Math.min(...panel.map(contrast)),
          };
        });
        assert.ok(
          photoContrast.heroMinimum >= 3,
          JSON.stringify(photoContrast),
        );
        assert.ok(
          photoContrast.smallCopy >= 4.5,
          JSON.stringify(photoContrast),
        );
        assert.ok(photoContrast.cardText >= 4.5, JSON.stringify(photoContrast));
        if (process.env.SFI_AXE_CORE) {
          await page.addScriptTag({ path: process.env.SFI_AXE_CORE });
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
          assert.deepEqual(violations, []);
        }
        const suffix = width === 1440 ? "desktop" : "mobile";
        await page.screenshot({
          path: path.join(
            evidence,
            `home-${suffix}${theme === "dark" ? "-dark" : ""}.png`,
          ),
          fullPage: true,
        });
        pass(
          `${suffix} ${theme}: full-width photo backdrop, expected crop, all photos decoded and axe contrast passed`,
        );
      }
    }
    await page.setViewportSize({ width: 1440, height: 1000 });
    await home();
    await page.keyboard.press("Tab");
    await page.locator(".sfi-feature-card").first().focus();
    await page.waitForTimeout(250);
    const card = page.locator(".sfi-feature-card").first();
    assert.notEqual(
      await card.evaluate((e) => getComputedStyle(e).outlineStyle),
      "none",
    );
    assert.ok(
      parseFloat(
        await card.evaluate((e) => getComputedStyle(e).outlineWidth),
      ) >= 3,
    );
    await page.evaluate(() => SFIPreferences.update({ reducedMotion: true }));
    await card.hover();
    await page.waitForTimeout(250);
    assert.equal(
      await card.evaluate((e) => getComputedStyle(e).transform),
      "none",
    );
    assert.equal(
      await card.locator("img").evaluate((e) => getComputedStyle(e).transform),
      "none",
    );
    assert.equal(
      await card.evaluate((e) => getComputedStyle(e).transitionDuration),
      "0s",
    );
    await page.evaluate(() => SFIPreferences.update({ reducedMotion: false }));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForTimeout(250);
    assert.equal(
      await card.evaluate((e) => getComputedStyle(e).transform),
      "none",
    );
    pass(
      "Keyboard card focus is visible; application and system reduced-motion settings disable lift, zoom and transitions",
    );
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() =>
      SFIPreferences.update({ language: "es", theme: "dark" }),
    );
    await page.waitForFunction(() => document.documentElement.lang === "es");
    await overflow();
    for (const [index, [label]] of original.entries())
      assert.equal(
        await page.locator(".sfi-feature-card h3").nth(index).innerText(),
        await page.evaluate((label) => SFILocales.es.translation[label], label),
      );
    await page.setViewportSize({ width: 320, height: 844 });
    await overflow();
    const lastAccentLine = await page
      .locator(".sfi-home-hero h1 span")
      .evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return [...range.getClientRects()].at(-1).width;
      });
    assert.ok(
      lastAccentLine > 60,
      "Spanish headline should not strand a final letter on a separate line",
    );
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator("#navToggle").click();
    assert.equal(await page.locator("#navLinks").isVisible(), true);
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#navLinks").isVisible(), false);
    await page.evaluate(() => window.scrollTo(0, 0));
    await photos();
    await page.screenshot({
      path: path.join(evidence, "home-spanish-dark.png"),
      fullPage: true,
    });
    pass(
      "All six original labels translate to Spanish; compact mobile menu and Escape work over the new homepage",
    );
    await page.evaluate(() =>
      SFIPreferences.update({ reducedDistractions: true }),
    );
    assert.equal(await page.locator(".sfi-feature-card:visible").count(), 6);
    assert.equal(
      await page
        .locator(".sfi-home-hero > figure")
        .evaluate((e) => getComputedStyle(e).visibility),
      "hidden",
    );
    await overflow();
    pass(
      "Reduced distractions hides imagery/texture while retaining all six choices",
    );
    assert.deepEqual(errors, []);
    pass("No browser JavaScript exceptions");
  } finally {
    fs.writeFileSync(
      path.join(evidence, "homepage-restoration-results.json"),
      JSON.stringify({ original, checks, errors }, null, 2) + "\n",
    );
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
