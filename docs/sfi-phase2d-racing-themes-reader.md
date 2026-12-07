> Private runtime files now live under the backend instance directory. See
> Backend/docs/sfi-instance-storage.md for migration and deployment instructions.

# Phase 2D racing themes and approved-document reader

## Final adaptive header and additional PDF recovery

This update starts at frontend `cc37a5165` / backend `639815b` on the existing
Phase 2D branches. The twelve-theme selector and previously approved compact
profile, logo, reader, six-card staff homepage, four-workspace manufacturer hub,
account navigation, importer, authorization and audit behavior are retained.

The OCS-style header now permits up to 1460px, removes the nested 1200px cap,
uses consistent gaps/padding/alignment and preserves complete desktop labels.
A synchronous pre-paint width measurement selects the existing mobile menu when
the actual row no longer fits, including translated labels, authorized
Manufacturer Records, account state, loaded fonts and accessibility settings.
Resize, localization, authorization and font/preference changes are observed.
The no-JavaScript fallback keeps every destination available in a stacked layout.
No redundant navigation or controls were added. Public header strings have local
English/Spanish translations. Transparent artwork and account/preferences controls
are unchanged.

Actual Linux Chromium and Windows Edge each passed **3,456 states**:
12 themes × 2 modes × 2 languages × 6 font/accessibility configurations × 12 widths
(320, 390, 600, 820, 1024, 1100, 1200, 1280, 1366, 1440, 1600, 1920px).
Assertions cover single-line desktop text, bounds, non-overlap, page overflow,
contrast, actual layout switching, account dropdown, keyboard menu/Escape/focus
return and zero preference writes. Platform font metrics produce different valid
collapse widths. The header screenshots are outside Git under
`Backend/instance/sfi/archives/phase2d/header-pdf-review/header-screenshots/`; account identity
is masked. No private page body, trace or screenshot is committed.

The paired catalog repair increased approved PDF actions **63 → 70**, unavailable
**48 → 41**, rejected **16 → 18**, unchecked **3 → 0**, and manual review
**29 → 23**. Recovered IDs: **3.2, 6.1W, 8.1, 9.1, 11.1, 21.1, 22.1**.
Original archive PDFs stay private; public bytes and exact canonical revision
validation are required. Complete original-48 and remaining-41 reports, evidence,
backups and preservation checks are private. The backend's
`docs/sfi-phase2d-pdf-reconciliation.md` documents discoveries and safeguards.

All 70 approved API actions and all 41 unavailable denials passed. Both browsers
rendered/navigated/searched every recovered document; the full toolbar, download,
print initiation, cancellation and all 24 theme/mode combinations passed on
representative recovered 6.1W and 8.1 documents. Existing PDF limitations remain:
external PDF.js CDN, no OCR, bounded raster printing, and no unavailable archive
fallback. No physical print job was submitted.

Final regressions passed: **216 frontend Node tests**, **172 backend tests**
(five opt-in MySQL cases skipped there and **all five passed separately**),
**25 isolated profile/settings tests**, and **17 configuration/PDF-ingest checks**
plus its intentional separately covered profile skip. The backend total is
177 discovered cases, including the seven new recovery/cache/alias/discontinuation
safeguard tests. Production build, default-off/exclusion gates, 36-partial Sass
scope and confidentiality scans passed. Navigation cleanup passed with zero
mutations and zero initial import-detail fetches. All 30 non-catalog tables
match the immediate pre-apply private backup; original independent presentation
saves made during review were retained. Original documents and all non-document
catalog values remain unchanged; all 63 original approval payloads are identical.

Exact changed files in this refinement:

Frontend:

- `_sass/sfi/components/_navigation.scss`
- `_sass/sfi/pages/_settings.scss`
- `assets/js/sfi/localization.js`
- `assets/js/sfi/navigation.js`
- `docs/sfi-phase2d-racing-themes-reader.md`
- `scripts/test-sfi-header-browser.cjs`
- `scripts/test-sfi-pdf-reader-browser.cjs`

Backend:

- `catalog.py`
- `catalog_import.py`
- `catalog_links.py`
- `catalog_review.py`
- `docs/sfi-phase2d-pdf-reconciliation.md`
- `scripts/revalidate_catalog_documents.py`
- `tests/test_pdf_recovery.py`

## Final twelve-theme selector refinement — December 4, 2026

This section supersedes the team-selector and series-card iterations below.
The starting commits are frontend `cd94b4c682c3550fde9ac8d5caaf3b7ddba4db6b`
and backend `5e18466e909fea8e04e731b65a14e915b99c1ba5`, on the existing
`phase2/administrative-record-management` branches. Work is local only.

### Current themes and compact interface

| ID / theme | Original palette |
| --- | --- |
| `sfi-classic` — SFI Classic (default) | Navy, white, silver |
| `nascar` — NASCAR | Yellow, red, blue, charcoal |
| `indycar` — IndyCar | Blue, red, silver |
| `imsa` — IMSA | Red, white, graphite |
| `nhra` — NHRA Drag Racing | Crimson, black, white |
| `ihra` — IHRA Drag Racing | Orange, navy, silver |
| `arca` — ARCA | Red, blue, white |
| `rally-racing` — Rally Racing | Blue, orange, graphite |
| `dirt-track-racing` — Dirt Track Racing | Bronze, dark red, charcoal |
| `kart-racing` — Kart Racing | Lime green, blue, black |
| `powerboat-racing` — Powerboat Racing | Marine blue, cyan, white |
| `tractor-pulling` — Tractor Pulling | Green, gold, dark gray |

The single grid has six columns/two rows when its available width is at least
800px, four columns from 620px, three from 460px, two below that, and one at
300px or less. Container queries measure the actual Preferences content rather
than assuming the browser width. Each native button has a small left color
indicator, label, rounded corners, border, accessible name and tooltip. The
selected button has an accent border, subtly tinted surface, emphasized label
and `aria-pressed`; keyboard focus has its own visible outline. Hit areas are
at least 46px high, growing with accessibility preferences or wrapped labels.
No standalone circle grid, category headings, banners or extra descriptions
remain. Light/Dark/System stay separate. Labels/tooltips include local Spanish.

The existing token generator, semantic status colors, shared CSS, preference
version 1, account conflict revisions and cross-device synchronization remain.
Legacy guest values canonicalize on load and export. Server reads normalize
responses without rewriting stored rows or incrementing revisions. A save
writes supported values; no database migration or live bulk update is needed.
Unrelated fields, old profile interests, authorization, private manufacturer
records, approvals and source documents remain intact. Unsupported identifiers
still fail strict validation. Account/guest selections remain separate.

### Reference and compatible OCS reuse

Reviewed SFI's official [members](https://sfifoundation.com/members/),
[affiliates](https://sfifoundation.com/affiliates/) and
[specifications/manufacturers](https://sfifoundation.com/specifications-participating-manufacturers/)
pages. These document NASCAR, INDYCAR, IMSA, NHRA, IHRA, ARCA and associations
for rally, dirt tracks, karting, boat racing and pulling. Palette hex values
are original UI interpretations; no organization artwork or partnership claims
are introduced.

Inspected both the existing local OCS files and actual upstream implementations:

- [`assets/js/pages/dashboard/preferences.js`](https://github.com/Open-Coding-Society/pages/blob/main/assets/js/pages/dashboard/preferences.js),
  blob `feb3021b40098da39728c23019aa5a3f742eb9d4`: `ThemeRenderer.setPresets`
  (lines 359–391), compact indicator/name buttons, and fill-mode swatches.
- [`_sass/open-coding/preferences.scss`](https://github.com/Open-Coding-Society/pages/blob/main/_sass/open-coding/preferences.scss),
  blob `ddf7ba4b5e5ff44ccc0c54a7d9b5b276dce93fc4`: rounded swatch borders,
  text alignment, `aria-pressed` selection and small color indicators.
- [`_sass/open-coding/dashboard-v2.scss`](https://github.com/Open-Coding-Society/pages/blob/main/_sass/open-coding/dashboard-v2.scss),
  blob `616c02194c37e33eea7665b27f1f7e55b0944edf`: compact theme grid/gaps.
- Upstream [`LICENSE`](https://github.com/Open-Coding-Society/pages/blob/main/LICENSE),
  blob `4b0942ebd880bb7fbeea6981408c20e8606c0c81`: MIT, compatible with adaptation.

Reused/adapted those button, indicator, border and grid treatments with
`ocs__prefs-swatch` / `ocs__dashboard-theme-grid` hooks and SFI-scoped rules.
Names use safe text nodes. Kept the SFI validated store and API instead of OCS's
Java preference API, automatic page reload, AI/custom-theme editors, or large
preview samples. No unrelated upstream merge or dependency was added.
The MIT notice for the adapted portions is retained below.

### Exact migration mapping

All 41 former team IDs are covered, including the unchanged SFI default.
F1/Formula E use the available open-wheel choice; sports-car teams use IMSA;
rally teams use Rally Racing. MotoGP has no corresponding current discipline,
so those preferences fall back to SFI Classic without dropping other settings.

| Previous team ID(s) | Supported ID |
| --- | --- |
| `sfi-classic`, `motogp-ducati`, `motogp-aprilia`, `motogp-ktm`, `motogp-yamaha`, `motogp-honda` | `sfi-classic` |
| `f1-ferrari`, `f1-mercedes`, `f1-mclaren`, `f1-red-bull`, `f1-aston-martin`, `f1-williams`, `f1-alpine`, `f1-haas`, `f1-audi`, `f1-cadillac`, `f1-racing-bulls`, `indycar-penske`, `indycar-ganassi`, `indycar-andretti`, `indycar-arrow-mclaren`, `indycar-rll`, `fe-porsche`, `fe-jaguar`, `fe-nissan`, `fe-mahindra`, `fe-ds-penske` | `indycar` |
| `nascar-hendrick`, `nascar-gibbs`, `nascar-penske`, `nascar-trackhouse`, `nascar-23xi` | `nascar` |
| `endurance-ferrari`, `endurance-toyota`, `endurance-porsche`, `endurance-bmw`, `endurance-cadillac`, `endurance-corvette` | `imsa` |
| `wrc-toyota`, `wrc-hyundai`, `wrc-msport` | `rally-racing` |

| Earlier series ID | Supported ID |
| --- | --- |
| `sfi-classic` | `sfi-classic` |
| `formula-1` | `indycar` |
| `nascar` | `nascar` |
| `indycar` | `indycar` |
| `wec` | `imsa` |
| `imsa` | `imsa` |
| `wrc` | `rally-racing` |
| `formula-e` | `indycar` |
| `nhra` | `nhra` |
| `gt-racing` | `imsa` |
| `formula-drift` | `rally-racing` |
| `motogp` | `sfi-classic` |
| `off-road-baja` | `rally-racing` |

| Earlier generic accent (or legacy racingTheme value) | Supported ID |
| --- | --- |
| `red` | `nhra` |
| `blue` | `sfi-classic` |
| `green` | `tractor-pulling` |
| `purple` | `dirt-track-racing` |
| `orange` | `ihra` |
| `teal` | `powerboat-racing` |
| `monochrome` | `sfi-classic` |

Old `theme: light/dark/system` becomes `appearance` if absent; an explicit
appearance wins. Explicit racing identity wins over an obsolete accent.
Known OCS `sitePreferences.bg` presets migrate only if SFI has no explicit
racing identity/appearance: Midnight/Light → SFI Classic, Green → Tractor
Pulling, Cyberpunk/Sepia → Dirt Track Racing, Ocean → Powerboat Racing,
Sunset → IHRA. Existing OCS language and accessibility settings are retained.
The client and server share all 55 noncanonical alias targets; four earlier
series IDs and SFI Classic are already canonical. Unknown custom OCS colors
fall back to SFI Classic while retaining a valid inferred appearance.

### Verification evidence

Final checks passed:

- Frontend Node regression: **216 passed**, zero failures/skips. Focused theme/settings
  run: 26 passed, covering every legacy guest ID at startup/refresh/import/export,
  all token contrast pairs, semantic statuses and compact selector semantics.
- Backend discovery: **170 discovered, 165 passed, five opt-in MySQL skips**.
  All **five MySQL checks passed separately** on fresh disposable schemas.
- Isolated profile/settings runner: **25 passed**, including 12 × 3 canonical
  appearance saves, every alias save, every legacy read with no row/revision
  rewrite, generic migrations, strict types, account isolation, restart
  persistence and stale-edit conflicts.
- Configuration/PDF-ingest discovery: **17 passed, one intentional skip** for
  the separately executed profile runner.
- Actual **Linux Chromium and Windows Edge**: all **24 light/dark combinations**,
  system appearance changes, computed text/control contrast, visible focus,
  selected borders/weight, Enter/Space/Tab, 6/4/3/2/1 responsive columns,
  cross-tab guest persistence, refresh, Spanish labels/tooltips, nine public
  routes and six authorized staff routes, with zero page errors.
- Both browsers: independent account/guest values, save/refresh, second-device
  values, conflict/reload and logout/login restoration on disposable API 8615.
  Compact profile/name dialog, separate community/motorsport editors, authorized
  role page, logout clearing and transparent logo also passed. All three account
  forms were checked in **72 theme/mode/form combinations per browser**.
- Actual registration/approval/rejection, manufacturer isolation, shared access,
  active-session revocation and read-only permissions passed on the disposable
  copy. The real preview's six-card homepage, clean header/dropdown navigation,
  four-workspace hub, lazy data behavior, single Back controls, compact importer
  and empty Import History remain preserved. Navigation check reported zero
  mutations and zero initial document-detail fetches. No SFI HTML disclosures
  remain; the permitted PDF overflow/mobile/account menus are retained.
- **111 canonical specifications / 63 approved actions / 48 unavailable**:
  all **63 API actions passed**, verifying actual PDF bytes against approved
  hashes. The actual ten-page reader passed navigation, editable page number,
  zoom/fit, rotation, fullscreen, lazy thumbnails, text search/highlights,
  approved download, native print initiation, rapid-action cancellation,
  mobile fit, Spanish/keyboard/close, and all 24 white-canvas theme combinations
  in both browsers. No physical print job or new document approval was made.
- Production build, default-off/private-feature gates, **36-partial Sass scope**,
  production exclusions and confidentiality scans passed. Existing unrelated
  Jekyll/Sass/ORM deprecation warnings remain.
- Every value in all **31 preview tables**, including saved account preferences,
  matches the new pre-change backup. The earlier independent source/document
  fingerprints still match. Live import stages/events and staging files remain
  empty, integrity/foreign keys pass, and reminder delivery remains disabled.
  No fictional records, new accounts or test approvals reached the real preview.

Public-only Preferences screenshots (desktop light/dark, mobile and Spanish)
are saved outside Git in `Backend/instance/sfi/archives/phase2d/motorsport-theme-review/screenshots/`.
Both verified worktrees remain running at `http://localhost:4500/settings/` and
`http://localhost:8605/api/sfi/health`. No push, PR, merge, deployment or Phase 2E
work occurred. Existing reader limits remain: external PDF.js CDN, no OCR, bounded
raster printing, and the 48 unapproved documents remain unavailable.

### Exact changed files for the twelve-theme refinement

Frontend:

- `_sass/sfi/base/_racing-themes.scss`
- `assets/js/sfi/localization.js`
- `assets/js/sfi/racing-themes.js`
- `assets/js/sfi/settings.js`
- `docs/sfi-phase2d-racing-themes-reader.md`
- `scripts/test-sfi-compact-account-browser.cjs`
- `scripts/test-sfi-pdf-reader-browser.cjs`
- `scripts/test-sfi-racing-account-browser.cjs`
- `scripts/test-sfi-racing-themes-browser.cjs`
- `scripts/test-sfi-racing-themes.mjs`
- `scripts/test-sfi-settings.mjs`

Backend:

- `api/sfi_settings.py`
- `docs/sfi-phase2d-racing-reader-api.md`
- `testing/test_sfi_profile.py`
The actual Phase 2D worktrees serve development config `_config.yml,_config.phase2d-local.yml`
on frontend `http://localhost:4500` / backend `http://localhost:8605` using the
existing private preview database. Browser mutation tests route only to an
explicit disposable database on 8615. Public-only screenshots and private
verification evidence stay outside Git in
`Backend/instance/sfi/archives/phase2d/motorsport-theme-review/`.

### License notice for adapted OCS selector portions

MIT License

Copyright (c) 2026 Open Coding Society

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Earlier team-theme and compact UI refinement (historical) — December 4, 2026

This historical iteration superseded the earlier series-card selector and
profile/disclosure layout documented below. Work continues on
`phase2/administrative-record-management`, starting at frontend `1e9a79063`
and backend `ed8e5a3`. No push, PR, merge, deployment or Phase 2E work is included.

### Requested team palettes

There are 41 original palettes, including the default. These are independent
color interpretations: no racing team logos, official artwork, endorsement or
partnership claims are used.

| Group | Available palettes |
| --- | --- |
| Default | SFI Classic |
| Formula 1 | Ferrari; Mercedes; McLaren; Red Bull Racing; Aston Martin; Williams; Alpine; Haas; Audi; Cadillac; Racing Bulls |
| IndyCar | Team Penske; Chip Ganassi Racing; Andretti Global; Arrow McLaren; Rahal Letterman Lanigan Racing |
| Formula E | Porsche; Jaguar; Nissan; Mahindra; DS Penske |
| NASCAR | Hendrick Motorsports; Joe Gibbs Racing; Team Penske; Trackhouse Racing; 23XI Racing |
| WEC / IMSA | Ferrari AF Corse; Toyota Gazoo Racing; Porsche Penske Motorsport; BMW M Team WRT; Cadillac Racing; Corvette Racing |
| WRC | Toyota Gazoo Racing; Hyundai Motorsport; M-Sport Ford |
| MotoGP | Ducati; Aprilia; KTM; Yamaha; Honda |

The selector uses 36px three-color circles inside larger labeled hit areas.
Every series row remains visible, wraps on mobile, and has no banners or
accordion. Names appear in labels, tooltips and accessible names; a border,
checkmark and `aria-pressed` indicate selection. Light/Dark/System remain
separate controls. The duplicate appearance-preview card/link was removed.

The existing token generator supplies backgrounds, surfaces, forms, links,
buttons, borders and focus states. Semantic status colors and the white PDF
canvas remain independent of the team palette. Tokens enforce 4.5:1 text and
3:1 control-boundary contrast. Local English/Spanish labels remain available.

Generic accent values and all 12 obsolete series IDs migrate to supported team
IDs, while `sfi-classic` stays the default. JSON version 1, guest storage,
account revisions/conflicts, logout restoration and device synchronization
remain compatible. Exports use canonical IDs. Backend GET normalization does
not rewrite a saved preference row or increment its revision; a user save
persists canonical choices. Invalid values cannot become CSS or permissions.

Team/series references consulted for broad inspiration include the official
[Formula 1 teams](https://www.formula1.com/en/teams),
[IndyCar teams](https://www.indycar.com/teams),
[Formula E teams](https://www.fiaformulae.com/en/teams), and
[WEC competitors](https://www.fiawec.com/en/page/awesome-competitors).
The implemented hex values are original UI colors, not official team assets.

### Removed or replaced disclosures

| Previous control | Current interface |
| --- | --- |
| Profile saved-community summary and legacy community accordion | One Community interests editor on `/sfi-account-interests/` |
| Profile Edit Preferences accordion | Motorsport interests tab on the dedicated interest-editing page |
| Profile Manage User Roles accordion | Authorized `/sfi-account-roles/` page, linked from the account sidebar |
| Recommended for You and repeated public-page links | Removed from the profile |
| Always-visible display-name form | Native Edit display name dialog |
| Specification category disclosure and duplicate category-card grid | One compact category selector retaining category counts/filtering |
| Revision/recertification disclosure | Contextual document-information dialog |
| Understanding specifications disclosure | Concise inline guidance |
| Equipment detector raw model-output disclosure | Contextual model-output dialog |
| Manufacturer Programs/Products/Test reports disclosures | Three related tabs in the management dialog |
| Record source references and original extracted values | Contextual source dialog |
| Audit event comparisons and nested source references | Event-detail/source dialogs |
| Manufacturer request/review history and shared-report disclosures | Contextual history/shared-report dialogs |
| My Manufacturer expandable product cards | Compact product actions opening product/test details |
| Import Manufacturer/Products/Test reports/Associations disclosures | Accessible record-group tabs within the existing four-stage workflow |
| Import duplicate/conflict disclosures | Inline decisions for the selected group in Resolve Issues |
| Import existing-value comparisons, source descriptions, original values, history and full issue lists | Contextual dialogs |
| Import options disclosure | Compact contextual Cancel/Discard actions |

The PDF toolbar overflow menu, mobile navigation and account dropdown remain.
The audit covers the active SFI pages and their generated administrative UI;
unrelated classroom/lesson source remains outside this refinement. Native
modal focus, Escape, tab arrow/Home/End navigation and focus return are retained.
The importer remembers its current workflow step after refresh, retains drafts,
and reopens an active context editor safely after autosave regeneration.

The compact profile shows Name, Username, Role, Edit display name, and one
manufacturer-access status/action. Account navigation leads to Preferences,
interests and authorized role management. Existing community and motorsport
answers use their original API fields and storage; neither set is discarded
or conflated. Account values are excluded from external translation; labels
use the local dictionary. Role-directory data and private drafts clear on logout.

### Logo

The official `images/sfi/SFI-Logo.png` was already a 404 × 170 RGBA transparent
PNG. Its bytes, lettering, proportions and artwork are unchanged. The white
rectangle came from a CSS background on the header image; that rule was
removed. Header/mobile/account pages share this asset, the footer now reuses
it, `object-fit: contain` preserves its proportions, and a small shape-following
light outline keeps its dark lettering recognizable on dark surfaces. The
image has meaningful SFI Foundation alternative text. No raster editing or
newly generated logo was necessary.

### Verification and preservation

- Complete frontend Node regression: 215 passed, no skips.
- Frontend Python tools: six passed. A resource-related notebook-startup timeout
  on the first concurrent run passed on rerun with the same assertions.
- Backend discovery: 165 non-MySQL checks passed; the five opt-in MySQL checks
  passed separately on fresh disposable schemas.
- Profile/settings runner: 24 passed, including all 41 × 3 theme/mode saves,
  all series aliases, invalid-value rejection, conflicts, persistence and
  read-only normalization of old stored preferences.
- Configuration discovery: 17 passed; its intentional profile-runner skip is
  covered by the separate 24-test runner.
- Rendered frontend/Flask profile bridge: seven passed; gear bridge: one passed.
- Chromium and Windows Edge: 82 light/dark combinations, system appearance,
  computed controls, guest refresh/cross-tab persistence, Spanish, keyboard,
  public/staff desktop/mobile layouts, and zero page errors.
- Both browsers exercised account theme save/refresh, second-device conflicts,
  logout/login restoration, the compact account pages, name dialog, separate
  motorsport/community saves, role page, transparent logo and logout clearing.
  Each browser also applied all 82 palettes to all three account forms.
- Manufacturer permissions, account isolation, contextual editing, shared
  reports, stale edits, archive/restore, associations and audit comparisons
  passed on a disposable API. Import review, refresh persistence, duplicate
  decisions, original-file fingerprint, atomic confirmation and source/history
  dialogs passed there as well. No private screenshots were captured.
- All 63 approved PDF byte/approval actions passed. The canonical baseline stays
  111 specifications / 63 approved PDFs / 48 unavailable. The reader's navigation,
  zoom/fit, search/highlights, thumbnails, rotation, fullscreen, permitted
  download/print, rapid-action cancellation and keyboard behavior passed in
  both browsers. Revocation cleared an open reader and disabled export/print
  on the disposable database; the copied approval was restored afterward.
- Production/default-off gates, Sass scoping and confidentiality checks passed.
  The shared dialog/tab CSS is scoped under `.sfi-site`.

All 30 business tables compare equal to the private pre-task backup, including
manufacturers, models, reports, associations, sources, accounts, permissions and
audit history. An existing account's valid presentation-theme changes are
retained; unrelated saved settings are unchanged. Live Import History and
staging storage are empty, source files are preserved, integrity/foreign-key
checks pass, and reminder delivery remains disabled. Mutation tests used only
explicit disposable copies on 8615. Private artifacts remain outside Git.

The actual worktrees continue to serve localhost 4500/8605 using development
mode and `_config.yml,_config.phase2d-local.yml`. Source checks include
uncommitted edits; Linux Chromium and actual Windows Edge reached these services.
The paired review services are left running. Public-only preference/header
screenshots are outside Git under `Backend/instance/sfi/archives/phase2d/team-ui-review/screenshots/`.

Review `/settings/`, `/sfi-profile/`, `/sfi-account-interests/`,
`/sfi-account-roles/`, `/sfi-specs/`, and `/sfi-manufacturer-management/`.
Remaining limits: the 48 PDFs without approval stay unavailable; PDF.js uses
the existing CDN, text search is not OCR, and printing retains its bounded
raster rendering. Existing unrelated Jekyll/post/Sass/ORM warnings remain.

### Exact files changed in this refinement

- `_includes/sfi/account-navigation.html`
- `_includes/sfi/footer.html`
- `_includes/sfi/nav.html`
- `_internal/manufacturer-access-nav.js`
- `_internal/manufacturer-access.css`
- `_internal/manufacturer-access.js`
- `_internal/manufacturer-imports.css`
- `_internal/manufacturer-imports.js`
- `_internal/manufacturer-imports.md`
- `_internal/record-management.css`
- `_internal/record-management.js`
- `_layouts/sfi.html`
- `_sass/sfi/base/_layout.scss`
- `_sass/sfi/base/_racing-themes.scss`
- `_sass/sfi/pages/_profile.scss`
- `_sass/sfi/pages/_settings.scss`
- `assets/js/sfi/context-ui.js`
- `assets/js/sfi/detect-renderer.js`
- `assets/js/sfi/localization.js`
- `assets/js/sfi/onboarding.js`
- `assets/js/sfi/preferences.js`
- `assets/js/sfi/profile.js`
- `assets/js/sfi/racing-themes.js`
- `assets/js/sfi/settings.js`
- `assets/js/sfi/spec-search.js`
- `docs/sfi-phase2d-racing-themes-reader.md`
- `navigation/login.md`
- `navigation/settings.html`
- `navigation/sfi-account-interests.html`
- `navigation/sfi-account-roles.html`
- `navigation/sfi-profile.html`
- `navigation/sfi-specs.md`
- `scripts/test-sfi-account-menu.mjs`
- `scripts/test-sfi-compact-account-browser.cjs`
- `scripts/test-sfi-compact-import-browser.cjs`
- `scripts/test-sfi-compact-ui.mjs`
- `scripts/test-sfi-document-imports.mjs`
- `scripts/test-sfi-import-source-review-browser.cjs`
- `scripts/test-sfi-integration.mjs`
- `scripts/test-sfi-manufacturer-access-browser.cjs`
- `scripts/test-sfi-onboarding.mjs`
- `scripts/test-sfi-pdf-reader-browser.cjs`
- `scripts/test-sfi-profile.mjs`
- `scripts/test-sfi-racing-account-browser.cjs`
- `scripts/test-sfi-racing-themes-browser.cjs`
- `scripts/test-sfi-racing-themes.mjs`
- `scripts/test-sfi-record-management-browser.cjs`
- `scripts/test-sfi-settings.mjs`
- `scripts/test-sfi-spec-search.mjs`

## Earlier series-theme reader extension (historical)


Local verification: 2026-12-04. Both repositories remain on
`phase2/administrative-record-management`. This extension starts at frontend
`74e2e0c4c94c9ae20a1fee393e6cc3fb44e16e36` and backend
`f68c00eb331934b1ff3b67e07cae0cc39b398223`. Commit hashes for this extension
are provided in the handoff. No publication, deployment, notification delivery,
or Phase 2E work is included.

## Themes and preference flow

| Theme | Coordinated palette | Group |
| --- | --- | --- |
| SFI Classic (default) | Navy, white, silver | SFI Classic |
| Formula 1 | Racing red, black, white | Open-wheel |
| NASCAR | Red, yellow, blue, charcoal | Stock car and drag |
| IndyCar | Blue, red, metallic silver | Open-wheel |
| WEC | Navy, cyan, gold | Sports car and endurance |
| IMSA | Red, white, blue, graphite | Sports car and endurance |
| WRC | Blue, orange, black | Rally, drifting and off-road |
| Formula E | Electric blue, purple, charcoal | Open-wheel |
| NHRA | Red, white, dark gray | Stock car and drag |
| GT Racing | British racing green, gold, graphite | Sports car and endurance |
| Formula Drift | Purple, lime green, black | Rally, drifting and off-road |
| MotoGP | Red, orange, charcoal | Motorcycle |
| Off-Road / Baja | Sand, orange, dark brown | Rally, drifting and off-road |

`racing-themes.js` owns the definitions, original CSS preview motifs, palette
generation, migration and system-appearance listener. One scoped Sass bridge
maps their variables into existing SFI/OCS components. Backgrounds, surfaces,
buttons, forms, links, borders, selected states, header and focus indicators
share these variables. All themes support light, dark and system appearance.
Fixed success, warning and error palettes remain independent of racing colors.
The document canvas stays white. Existing photographs and licensing credits
remain intact; no organization logos or partnership claims were added.

Settings replaces generic accent/seasonal presets with compact grouped theme
cards containing an original graphic preview, three-color palette and selected
indicator. Selection previews immediately and uses the existing automatic
save mechanism. Light/Dark/System controls remain. Existing accessibility,
language, search and account controls remain available.

The existing version-1 preference envelope now owns `racingTheme` and
`appearance`. Existing validated `theme`/`accent` values and recognized OCS
guest palettes migrate to supported choices. Explicit new values take
precedence. Arbitrary imported values cannot become CSS. Exports contain the
canonical keys; older configurations remain importable. The backend retains
legacy keys for compatibility and validates the 13 new IDs and three modes.
No schema migration is needed: the existing JSON preference column is reused.

Guest choices persist locally and synchronize across tabs. Account choices
use authenticated GET/PATCH `/api/sfi/settings`, existing revision conflicts,
and database persistence. They do not enter guest storage. Logout restores
the separate guest choices; login and another device restore account values.
Legacy OCS customization remains unchanged outside the SFI layout.

## Approved-document reader

The compact SVG toolbar provides previous/next page, editable page number and
total, zoom percentage and controls, fit width/page, local text search, and
lazy page thumbnails. The overflow menu contains rotation, fullscreen,
download, print and protected original-document access. Close remains visible.
Controls have localized labels/tooltips, visible focus states and keyboard
shortcuts. The layout adapts to mobile and all themes. Native dialog focus
handling and the existing accessibility preferences remain active.

Shortcuts: Left/Right, +/−, W (width), P (page), R (rotate), T (thumbnails),
Shift+F (fullscreen), Ctrl/Cmd+F (search), Ctrl/Cmd+S (download),
Ctrl/Cmd+P (print), Escape (close). Site shortcut preferences are respected.

PDF.js 3.11.174 and its matching worker remain pinned to the existing CDN;
evaluation is disabled. Render cancellation, document generations and render
tickets serialize canvas reuse during rapid actions. Main render bitmaps are
bounded; thumbnails use separate canvases and an intersection observer.
Closing or invalidating a document cancels work and clears its rendered and
search state. Search is local PDF text extraction with escaped result snippets,
page navigation and highlights; it sends no document text or query elsewhere.

All document bytes still come from `/api/sfi/specs/{id}/pdf`. A new read-only,
no-store `/pdf/approval` endpoint supplies an opaque current-publication
fingerprint and explicit export policy flags. It returns 404 for unavailable
or revoked documents and exposes no archive/source metadata. Open and each
reader action validate the publication fingerprint. An open visible reader
also rechecks every 15 seconds and on returning to the tab. Revocation or a
changed revision clears the reader and disables actions. Download and print
refetch approved bytes and recheck their approval. PDF print permissions and
explicit publication-policy flags are honored. Existing server byte hashes,
revision checks, publication approvals and revocations remain authoritative.

Printing uses a separate PDF.js document and sandboxed HTML print frame with
original page sizes/orientation. Rendering is capped at 150 dpi and an adaptive
48-million-pixel budget across pages. This avoids native PDF-iframe renderer
crashes observed during Chromium testing. Original vector PDF downloads remain
unchanged. Print initialization was exercised without submitting physical jobs.

## OCS investigation and reuse

Actual upstream files were inspected through GitHub; there was no upstream
merge. Pinned revisions:

- [pages, 05b253e](https://github.com/Open-Coding-Society/pages/tree/05b253e2500e506ac2ca30bd91b5aa61be4d70d0)
- [flask, 4a32dbc](https://github.com/Open-Coding-Society/flask/tree/4a32dbc769b39de83015e569d35034838c1ba9b8)

Both upstream root licenses are MIT, copyright 2026 Open Coding Society.
The adapted helper includes the full MIT notice alongside the JavaScript.
The repository's existing license is unchanged.

| Investigated files/features | Result |
| --- | --- |
| pages `assets/js/pages/viewer/README.md`, `toolbar.js` | Adapted `setViewerLink` and `mountViewerAction` into a small SFI adapter for protected-original access and overflow actions. Course shell and unrelated layout behavior omitted. |
| pages `_sass/open-coding/mixins/_viewer.scss`, `_sass/open-coding/elements/_viewer.scss`, `_includes/page-viewer.html` | Reused the already-present, upstream-identical container mixin with attribution. Retained OCS-style accessible action placement; course previous/next routing is unsuitable for PDF page state. |
| pages `_projects/systems/courses/sass/_document-reader.scss`, reader `js/browser.js` tree and `tests/document_reader.test.mjs` | Investigated course reader layout/navigation and tests. Assignment/course routing and content registries are incompatible with the protected specification API. |
| pages `_includes/admin_foundation.html` | Inspected base64 PDF popup, download and all-page canvas rendering. Not copied: arbitrary embedded documents, dynamic moving PDF.js module, generated popup HTML and unbounded rendering do not meet SFI approval/rendering requirements. |
| pages `_projects/lessons/ap-frq-simulator/index.ipynb` | Inspected actual notebook code using PDF.js 3.11.174/worker and canvas zoom. Kept the existing compatible pinned PDF.js pair; exam logic and all-page rendering were not integrated. |
| Local OCS sprint/calendar/admin interfaces | Inspected Font Awesome print/download controls. SFI omits the icon font, so the reader uses original inline SVGs consistent with current SFI navigation. |
| flask `api/user_preferences.py` | Inspected authenticated current-user preference flow. Reused the existing SFI account/revision implementation rather than adding a parallel store. |
| flask `api/data_export_import_api.py` | Inspected classroom bulk export/import utilities. Not integrated: unrelated authorization and broad data-export scope. No upstream document-serving route was copied. |

## Verification evidence

| Check | Result |
| --- | --- |
| Complete frontend Node regression | 210 passed |
| Frontend Python tools | 6 passed |
| Complete backend regression | 170 passed, including SQLite and five MySQL migration/concurrency/rollback tests; no skips |
| Isolated profile/preferences suite | 23 passed, including all 13 × 3 preference combinations, restart persistence, authorization and revision conflicts |
| Backend configuration checks | 17 passed; one intentional profile-import skip (profile suite run separately) |
| Frontend/Flask bridges | 7 integration tests and 1 gear submission/admin test passed on disposable databases |
| Production/default-off gates | Passed: strict localhost opt-in and exclusion of private administrative assets, retired demonstrations, test fixtures and private files |
| Sass and redesign | Passed: 40 imports, 36 active SFI partials, four intentional OCS dependencies, scoped selectors, real Jekyll CSS, approved photographic layout |
| Public links | 468 production and 578 development links checked, no errors |
| PDF availability before/after | 111 canonical specifications; 63 approved actions; 48 unavailable; no approvals or catalog values changed |
| Actual PDF API actions | All 63 approval and byte endpoints passed; byte fingerprints matched current approved records |
| Linux Chromium and Windows Edge | All 26 theme/appearance combinations, system mode, actual theme cards, guest refresh/cross-tab behavior, nine public and six staff routes, mobile overflow, Spanish, keyboard and zero page errors |
| Account browser workflows, both browsers | Separate guest/account choices, autosave/refresh, second-device sync, stale conflict/reload, logout/login restoration; mutations only on disposable API |
| Reader browser workflows, both browsers | Real 10-page PDF, page entry, navigation, zoom/fits, rotation, native fullscreen, thumbnails, text search/highlights, protected download, native print initiation, all themes, Spanish/mobile/keyboard; zero page errors |
| Open-reader revocation browser check | On the disposable database, current approval was revoked while the PDF was open; the next action cleared the rendered page and disabled export/print. The test restored the copied approval afterward. |
| Manufacturer and importer browser regressions | Staff CRUD, shared report impact, stale edits, archive/restore, corrections and audit comparisons; account approval/rejection/revocation/isolation; four-stage import persistence/duplicates/atomic confirmation. Mutations only on disposable API. |
| Simplification audit | Six staff cards, no hero shortcuts, one staff header link, clean dropdown, four hub cards, no unopened-workspace data requests, one Back per workspace, compact dashboard/importer and empty live Import History |

The real localhost entry points were used. Linux Chromium and Windows Edge
were actually executed; Windows reached the same localhost services. Theme
token tests enforce at least 4.5:1 text and 3:1 boundary contrast, and computed
browser checks cover actual controls. These checks are not a claim of a formal
site-wide WCAG certification or a screen-reader user study.

## Data, confidentiality and preview

A private SQLite backup and all-table fingerprint baseline were taken before
implementation. All 30 business tables, including catalog, manufacturer,
product, report, association, account permission and audit data, compare equal
to that baseline. The separate account-settings table has one existing
account's newly saved racing theme/appearance; these valid saves were retained
and all unrelated preferences remain identical. No live test accounts or
manufacturer mutations were introduced. Mutation tests used the separate
8615 database and synthetic documents, never the live source documents.
Live Import History and staging storage remain empty. The previously discarded
original Word document, independent source fingerprints, SQLite integrity and
foreign keys remain intact. Reminder delivery remains disabled.

Outgoing commits, working files and completed development/production artifacts
were scanned for actual private record values, document names/fingerprints,
credentials, database headers and prohibited artifacts. No confidential
records, databases, screenshots, source documents or credentials are included.
Both completed artifacts passed the full scan (2,120 production files and
2,138 development files).
The narrowly scoped upstream MIT notice is included. Public screenshots remain
outside both repositories under the private review directory.

The managed launcher and GNUmakefile adapter select the actual Phase 2D
worktrees. The frontend uses `_config.yml,_config.phase2d-local.yml`, development
mode, port 4500 and the 8605 API. The backend uses the existing private preview
database outside Git. Both services remain running; ordinary changes were
verified after watch/reload regeneration.

Review:

- `http://localhost:4500/settings/` — Racing Themes, modes and accessibility.
- `http://localhost:4500/sfi-specs/` — open an approved PDF, use reader controls.
- `http://localhost:4500/sfi-manufacturer-management/` — authorized staff hub.
- `http://localhost:4500/` — approved photographic homepage.
- `http://localhost:8605/api/sfi/specs` — current canonical availability.

Public-only evidence: `Backend/instance/sfi/archives/phase2d/racing-review/screenshots/`
contains 26 guest-homepage PNGs, `index.html` and `theme-overview.png`.

## Limits

- The 48 specifications without approved PDFs remain unavailable. No archive
  document was newly published or approved during this work.
- PDF.js still requires the existing CDN. A clear protected-original fallback
  is retained for rendering failures.
- Search covers embedded text, not OCR; results are bounded to 2,000 matches
  with the first 200 listed to keep the UI responsive.
- Printing is rasterized with the bounded resolution described above. Native
  print/fullscreen behavior depends on browser support and user settings.
- Existing repository-wide Jekyll duplicate-destination/post-link warnings,
  Sass import deprecations and SQLAlchemy relationship warnings remain outside
  this change. They did not prevent the completed build or regression suites.

## Complete changed-file list

### Follow-up review, December 4, 2026

The existing racing-theme and reader implementation was reviewed again on the
same Phase 2D branches. A small reader correction allows Fit Width/Fit Page
below 25% on short mobile screens; Zoom Out can no longer enlarge a page fitted
below that scale. Automated Chromium and Windows Edge checks now also exercise
rapid navigation, zoom, rotation, closing/reopening, and a rotated page fitted
inside a 390 × 320 viewport. Both browsers passed without page errors.

The backend administrative migration now explicitly registers its import-stage
foreign-key model, so its MySQL verification works independently of full test
discovery. All five MySQL checks passed using fresh disposable schemas.

Repeat checks confirmed all 63 approved PDF byte/approval actions, the unchanged
111/63/48 catalog baseline, all 26 light/dark theme combinations in both
browsers, system mode, guest/account persistence, Spanish, keyboard and mobile
layouts, the navigation simplification, and preservation of all 30 business
tables. The separate guest and account preference stores remain intact. No
publication, delivery, real-record mutation or Phase 2E work was performed.

Final follow-up regression: 211 frontend Node tests with no failures/skips,
six frontend Python checks, 165 backend checks plus all five independent MySQL
checks, 23 isolated profile/settings checks, 17 configuration checks, seven
profile integration checks and one gear integration check passed. The single
configuration-discovery skip is the profile runner executed separately.
The fresh production build, Sass/import gates, account permissions, importer,
confidentiality scans and live data-preservation audit passed. The 26 public
theme screenshots remain in the existing private review gallery outside Git.

The frontend follow-up also changes `scripts/test-sfi-pdf-viewer.mjs` and
`scripts/test-sfi-pdf-reader-browser.cjs`. Backend follow-up changes are documented
in its existing `docs/sfi-phase2d-racing-reader-api.md` report.

### Original extension files

- `_layouts/sfi.html`
- `_sass/open-coding/mixins/_viewer.scss`
- `_sass/sfi/_main.scss`
- `_sass/sfi/base/_opencs-theme.scss`
- `_sass/sfi/base/_preferences.scss`
- `_sass/sfi/base/_racing-themes.scss`
- `_sass/sfi/components/_pdf-viewer.scss`
- `_sass/sfi/pages/_settings.scss`
- `assets/js/sfi/localization.js`
- `assets/js/sfi/ocs-viewer-toolbar.LICENSE.txt`
- `assets/js/sfi/ocs-viewer-toolbar.js`
- `assets/js/sfi/pdf-viewer.js`
- `assets/js/sfi/preferences.js`
- `assets/js/sfi/racing-themes.js`
- `assets/js/sfi/settings.js`
- `assets/js/user-preferences.js`
- `docs/sfi-phase2d-racing-themes-reader.md`
- `navigation/sfi-specs.md`
- `scripts/test-sfi-gear-sass.mjs`
- `scripts/test-sfi-manufacturer-access-browser.cjs`
- `scripts/test-sfi-manufacturer-navigation-browser.cjs`
- `scripts/test-sfi-pdf-reader-browser.cjs`
- `scripts/test-sfi-pdf-viewer.mjs`
- `scripts/test-sfi-racing-account-browser.cjs`
- `scripts/test-sfi-racing-themes-browser.cjs`
- `scripts/test-sfi-racing-themes.mjs`
- `scripts/test-sfi-sass.rb`
- `scripts/test-sfi-settings.mjs`
