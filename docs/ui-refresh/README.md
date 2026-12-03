# SFI UI refresh review

Branch: `feat/sfi-ui-refresh`; draft PR #46 targets `main`.

## Homepage restoration against the PR base

Compared the base commit `737945f7335a0ae7186de2f08e7319fd31839e97` with the first pass before editing. Reviewed `index.md`, `sfi/feature-grid.html`, the home navigation/photography data, homepage Sass and English/Spanish dictionaries.

The first pass replaced the original full-width hero backdrop with a separate picture, replaced six photo cards with three, and moved the six original choices into a text-link row. The original headings, hero copy, purpose statement and About link survived. The base purpose section had an accent background; it was not a photographic section.

All six original choices are restored as individually visible photo cards in the main grid. Their data file is unchanged from the base, including every description, destination and photograph:

| Original label | Original destination | Original photograph |
| --- | --- | --- |
| Find Specifications | `/sfi-specs/` | `card-specifications` |
| Certification Programs | `/services/#certification-programs` | `card-certification` |
| Testing & Services | `/services/#testing` | `card-testing` |
| News & Updates | `/news-events/` | `card-news` |
| About SFI | `/about/` | `card-about` |
| Contact SFI | `/contact/` | `card-contact` |

The original hero photograph is again a full-width backdrop. The headline, “Setting the standard since 1978,” hero description, “Your next step,” “Explore SFI,” “Standards. Programs. Resources.,” complete purpose statement and “Learn about SFI Foundation” link are present. Find Specifications remains the primary action; Explore Programs is a secondary action.

## Homepage polish

- Successful guest/background preference saves create no global status banner or empty strip. Initial homepage preference loading is also quiet. Explicit setting changes still show confirmation in Preferences; saving, failure and retry feedback remain available.
- The rounded homepage header scrolls away rather than sticking over content or anchor destinations.
- The hero headline uses fluid, balanced typography with a wrapping accent underline and transparent background. The original full-width racing photograph has a gradient concentrated around the copy, leaving the cars visible.
- Three compact underlined shortcuts below the main buttons link directly to Find Specifications, Certification Programs and Testing & Services. They reuse the original routes and translations and wrap on phones.

## Design

OCS Kit Pages informed the rounded outlined navigation, oversized accent headline, angled band, dotted surface, offset card shadows and layered outlines. SFI retains its logo, motorsports photography, typography, runtime theme tokens, accent options and English/Spanish support. The homepage navigation remains in normal document flow and scrolls completely away on desktop and mobile. The grid uses three desktop columns, two tablet columns and one phone column. Photo crops vary by viewport and use localized scrims under text. Each photo card is one real link, with a visible arrow and coordinated hover, keyboard focus and pressed states; application and system reduced-motion settings disable movement.

The purpose section restores the original accent treatment with a subtle diagonal texture. Reduced-distraction preferences hide imagery and texture while leaving all six choices available.

The first pass's shared header and Specification Search styling remain. This revision changes homepage source/styles and the homepage feature include; search logic, API contracts, account modules, other page bodies and Manufacturer Dashboard gates are unchanged.

## Local review and verification

- Home: http://localhost:4500/
- Specifications: http://localhost:4500/sfi-specs/
- Shared headers: http://localhost:4500/sfi-profile/, http://localhost:4500/settings/, http://localhost:4500/contact/

The approved homepage remains in the current administrative preview. Use
`_config.yml,_config.phase2b-local.yml` in development mode and the managed
4500/8605 pair. See [current operation](../sfi-phase2b-document-imports.md).
The board-only configuration and fictional manufacturer demonstration are retired.

Passed:

- Production Jekyll build, generated CSS/source equality, and original homepage content/destination/photograph assertions.
- Existing frontend suite: 68 tests; Specification Search suite: 12 tests.
- Production artifact, photo, search-index and manufacturer checks: 12 tests. All 13 original public photographic placements and asset provenance verified.
- Browser click-throughs for all six cards and three hero shortcuts, including the two Services anchors. Mouse and touch emulation both passed; each card retains one native link.
- Grid/overflow checks at 1440, 820, 390 and 320px.
- Full-width hero positioning and desktop/mobile focal points; all screenshot images decoded.
- Desktop/phone light/dark screenshots and 32 axe contrast scans across homepage/search. Photo scrims additionally checked against a worst-case pure-white image: at least 3:1 for large headline text and 4.5:1 for small copy/card text.
- No saved banner during ordinary homepage load, no leftover strip, normal header scrolling in both themes, unobscured anchor headings, transparent headline emphasis, and explicit preference-change feedback/reload persistence.
- Hover lift, visible action arrows, pressed state, keyboard focus/activation, mobile menu/Escape, reduced motion from both application and operating system, reduced distractions, Spanish card labels and narrow-phone headline wrapping.
- Existing theme/language/accessibility controls, shared headers on Profile/Preferences/Contact, and account menu permissions/sign-out with explicit browser fixtures.
- Real API queries `1.1`, `3.2A`, `racing gloves`; approved PDF opened a new tab and returned official PDF bytes. `3.2A` showed unavailable without a PDF link. Filters, pagination, loading, empty results and simulated error/retry passed.
- Windows PowerShell reached home and search via localhost with HTTP 200.

No browser JavaScript exceptions were observed. Real authenticated sessions and Firefox/Safari were not exercised. Existing legacy build deprecation/duplicate-destination warnings remain. The separate legacy Sass architecture audit's previously recorded unused `_chatbot.scss` issue is unchanged; generated CSS equality passes independently.

## Screenshots

| Theme | Desktop | Phone |
| --- | --- | --- |
| Light | [Full homepage](home-desktop.png) | [Full homepage](home-mobile.png) |
| Dark | [Full homepage](home-desktop-dark.png) | [Full homepage](home-mobile-dark.png) |

Each full-page screenshot includes the photo-backed hero and all six cards. A [1440px desktop viewport screenshot](home-desktop-viewport.png) shows the header and hero without a saved-status strip or headline rectangles. Also captured: [mobile navigation](navigation-mobile.png), [Spanish dark theme](home-spanish-dark.png), and [desktop](specs-desktop.png)/[phone](specs-mobile.png) search. Existing sources, authors and licenses remain in the [photography manifest](../site-photography/image-manifest.json) and public footer credits.

## Browser reproduction

Use an installed Playwright module and Chromium, with axe-core for contrast scans:

```sh
PLAYWRIGHT_MODULE=/path/to/playwright \
CHROME_PATH=/path/to/chromium \
SFI_AXE_CORE=/path/to/axe.min.js \
SFI_REFRESH_URL=http://localhost:4500 \
SFI_REFRESH_EVIDENCE=/tmp/sfi-ui-refresh-evidence \
node scripts/test-sfi-home-restoration-browser.cjs
```

Run `scripts/test-sfi-home-polish-browser.cjs` with the same variables for banner removal, scrolling, shortcuts, pressed states, touch navigation and explicit preference feedback. Run `scripts/test-sfi-ui-refresh-browser.cjs` for search, preferences, navigation and account regression coverage. Catalog/PDF requests use the actual API; fixtures are limited to account roles/sign-out and simulated failure states.
