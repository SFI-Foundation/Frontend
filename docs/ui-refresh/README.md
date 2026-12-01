# SFI UI refresh review

Built from `origin/main` at `737945f73` on `feat/sfi-ui-refresh`.

The refresh borrows OCS Kit Pages' rounded navigation, split hero, stronger heading hierarchy and bordered cards. It retains SFI's logo, existing photography, Inter/Arial typography, runtime color tokens, red default accent, light/dark themes and preference system. Three homepage paths lead to existing Specifications, Programs & Services, and manufacturer participation content. Six useful homepage destinations remain available.

The public catalog receives larger controls, clearer result cards and PDF actions. Its search/ranking code, API contracts, metadata, pagination and PDF authorization rules are unchanged. Contact, Profile, Preferences, Admin and Manufacturer Dashboard page bodies are unchanged. Manufacturer demo output still requires the existing development opt-in.

## Local review

- Home: http://localhost:4600/
- Specifications: http://localhost:4600/sfi-specs/
- Representative shared headers: http://localhost:4600/sfi-profile/, http://localhost:4600/settings/, http://localhost:4600/contact/

The review runs in development mode with the three local Jekyll configurations, the isolated board catalog API on 8606, and the prepared demo database. The workstation's API overlay and launcher source override are local configuration, excluded from this commit. The existing 4500/8605 preview remains separate.

## Verification

- Production Jekyll build completed. Existing legacy post-name deprecation and duplicate-destination warnings remain.
- `npm test`: 66 passed.
- `node --test scripts/test-sfi-spec-search.mjs`: 12 passed.
- `npm run test:redesign -- <production-output>`: passed; generated CSS matches the actual Sass entry, photographic hashes/credits and card destinations validated.
- Production artifact checks: 12 passed across public output guards, responsive photo assets, search-index encoding and manufacturer demo behavior. Demo flag gate checks passed.
- Chromium at 1440px, 390px and 320px: homepage/search, mobile menu, keyboard activation, skip link, Escape focus restoration, visible focus and no horizontal overflow passed.
- Real local API: `1.1`, `3.2A` and `racing gloves` rank their canonical targets first with no duplicate identity. Approved PDF action opened a new tab and the official server returned HTTP 200 and PDF bytes. `3.2A` displayed an unavailable state without a PDF link.
- Category filters, pagination, empty results, loading, simulated API failure and retry passed.
- Existing settings controls switched theme/language. Spanish labels, enlarged text/spacing, enhanced focus, larger targets, reduced motion and compact result density passed.
- 32 axe contrast scans passed: homepage/search across light/dark and seven accents at desktop width, plus the default SFI accent in both themes at phone width.
- Shared guest header checked on Profile, Preferences and Contact. Member/admin menu permissions, keyboard controls and DELETE sign-out checked with explicit browser fixtures; no real account was changed.
- Polling watcher served a reversible source edit and its restoration. Preview remained running.
- Windows PowerShell reached home, search and API health via localhost, all HTTP 200.

The separate legacy `test-sfi-sass.rb` architecture audit still reports `_sass/sfi/components/_chatbot.scss` as unused. That partial and the import entry are unchanged from main. The redesign build test independently verifies compiled CSS equality. Real authenticated sessions and Firefox/Safari were not exercised.

## Screenshots

| Page | Desktop | Phone |
| --- | --- | --- |
| Homepage | [Screenshot](home-desktop.png) | [Screenshot](home-mobile.png) |
| Specification Search | [Screenshot](specs-desktop.png) | [Screenshot](specs-mobile.png) |

Also captured: [mobile navigation](navigation-mobile.png) and [Spanish dark theme](home-spanish-dark.png). The [existing photography manifest](../site-photography/image-manifest.json) records sources, authors and licenses; the site's photography credits remain linked in the footer.

## Browser check reproduction

Use an installed Playwright module and Chromium, plus axe-core for contrast scans:

```sh
PLAYWRIGHT_MODULE=/path/to/playwright \
CHROME_PATH=/path/to/chromium \
SFI_AXE_CORE=/path/to/axe.min.js \
SFI_REFRESH_URL=http://localhost:4600 \
SFI_REFRESH_EVIDENCE=/tmp/sfi-ui-refresh-evidence \
node scripts/test-sfi-ui-refresh-browser.cjs
```

Search/PDF requests use the actual configured API. Browser fixtures are limited to account roles/sign-out and a simulated failure/retry scenario.
