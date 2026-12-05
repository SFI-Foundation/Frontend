# Phase 2D racing themes and approved-document reader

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

Public-only evidence: `sfi-private-data/phase2d/racing-review/screenshots/`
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
