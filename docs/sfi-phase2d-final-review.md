# Phase 2D final debugging and UI review — 2026-12-04

Both repositories use `phase2/administrative-record-management`. This pass starts
from frontend `58a240a0c02a58f4989f594bbaad933d057ccb5a` and backend
`db1dc67f96691931c5b4b22deaf7e82a7e8f0875`. Work remains local. No push, PR,
merge, deployment, Phase 2E work, email, invitation or reminder delivery occurred.
Final local commit hashes are provided in the handoff rather than embedded in
the commits themselves.

## Interface changes

- Authorized staff see six equally sized homepage cards in a desktop 3×2 grid:
  Find Specifications; Certification Programs & Testing; News & Updates;
  About SFI; Contact SFI; Manufacturer Dashboard. The combined card opens
  `/services/`, which retains both certification-program and testing sections.
  `/about/` remains the separate About destination. Original section URLs remain
  valid. The manufacturer card uses the existing licensed motorsport engineering
  photograph; the homepage no longer repeats the cockpit photograph.
- Both sets of hero shortcuts are gone, including their exclusive container and
  styles. Public visitors retain five useful cards; approved manufacturers retain
  organization-specific navigation. The staff card/header entry require trusted
  access state and the private development configuration.
- Manufacturer Records is a normal main OCS header link to the hub. Four staff
  shortcuts are removed from the account dropdown. Profile, Preferences, authorized
  Admin Dashboard, Sign Out and approved manufacturer portal actions are retained.
- The hub has a compact photographic banner and four accessible, whole-card OCS
  actions in a 2×2 desktop grid. Mobile uses one column. It loads no workspace
  controller, manufacturer catalog, accounts query or import details.
- Dashboard, Accounts, Import Records, Import History and the staff Audit History
  view share one top Back link to the hub. Contextual actions remain inside the
  relevant view. Direct URLs and browser Back/Forward work independently.
- Dashboard keeps summary counts, filters/model list, selected product and report
  table. Product identity/enrollment, classification, date and outcome uncertainty
  remain visible. A keyboard-accessible detail dialog groups full information,
  sources/shared reports, reminders and unresolved coverage into four tabs.
  Report editing, association changes and history remain contextual. Internal
  audit history takes over its workspace instead of stacking below another form.
- Import Records retains Upload → Review → Resolve Issues → Confirm. Empty pending
  queues are hidden. Review starts with editable products; only one record group
  opens at a time. Resolve Issues shows affected rows/groups only. Confirmation
  shows proposed creation/link/correction counts before the atomic commit.
  Source inspection is a deliberate dialog with original download, readable source
  rows, original values, readable before/after review history with staff and timestamps,
  and reviewed source-evidence selection. Raw proposal JSON,
  technical comparison dumps and parser diagnostics are absent from normal UI.
  Original extraction/review events remain persisted privately. Back/reload saves
  and restores reviewed values. No discarded document was reimported live.
- Global language/theme/accent/accessibility preferences are reused. New labels
  have local Spanish translations; private record values are never translated
  through a remote service. The banner respects reduced-distraction preferences.
- The PDF viewer retains its visual design. Render cancellation and serialization
  now handle rapid zoom/page/resize/close requests without concurrent canvas writes
  or unhandled PDF.js cancellation/destruction promises.

## PDF investigation and repair

The active database is the prepared private Phase 2D SQLite database, not a blank
catalog. It contains 148 legacy rows deduplicated into 111 canonical identities,
with metadata for 108. The Phase 2A preparation deliberately validated only 1.1
and 3.3 for smoke checks; that partially validated catalog was carried into Phases
2B–2D. Earlier Phase 1 evidence contained 63 approvals. This is principally a
selected-database preparation regression, not a frontend rendering condition,
missing archive, migration loss or permission bypass.

Original source reconciliation was repeated privately from Specs.zip,
SpecList.docx and SpecList3.pdf. Earlier 106/77 figures were superseded by the
existing corrected full-identity reconciliation: 108 list identities and 79 matches.
The two slash-qualified age/rating identities retain their approved shared-document
mapping. The 79 list matches use 78 distinct archive documents; including legacy
canonical identities accounts for all 80 files and 82 matching canonical identities.
Local archive presence does not grant publication permission.

| Measure | Before | After |
| --- | ---: | ---: |
| Canonical specifications | 111 | 111 |
| Archive PDFs (unique document identities) | 80 | 80 |
| Distinct archive PDFs matching the two source lists | 78 | 78 |
| Distinct archive PDFs matching the complete canonical catalog | 80 | 80 |
| Canonical identities matching an archive PDF | 82 | 82 |
| Source-list identities / matching identities | 108 / 79 | 108 / 79 |
| Historical Phase 1 approvals | 63 | 63 |
| Current verified official PDFs | 2 | 63 |
| Newly restored official PDF actions | — | 61 |
| Rejected identity/revision candidates | 0 | 16 |
| Needs review | 16 | 29 |
| Not checked, including legacy-only identities | 93 | 3 |
| Canonical identities with no archive PDF | 29 | 29 |
| Unmatched archive documents against complete canonical catalog | 0 | 0 |
| Archive documents absent from the two source lists | 2 | 2 |

The two archive documents absent from the lists correspond to legacy canonical
identities; lack of revision/publication evidence keeps their actions unavailable.
Three canonical identities lack prepared metadata. All 48 unavailable identities
remain unavailable: 16 rejected, 29 needing review and three not checked. No archive
file was published. All original source files remain private and unchanged.

The database was privately backed up before repair. Fresh official discovery and
content checks evaluated 80 candidate URLs with the existing identity/revision
validator. Only fresh positive evidence grants `verified_current`. Prior evidence
supplies candidate URLs/history, never a stale positive status. The maintenance
script changes only document evidence/history, refuses concurrent catalog changes,
and creates another restricted backup. Historical evidence is retained.

The PDF API additionally rechecks approval after the official fetch and compares
returned bytes to the approved SHA-256 when available. Changed bytes fail closed;
revocation during the download returns no PDF. Existing synthetic legacy fixtures
without hashes remain compatible. Search, aliases, filters, pagination, canonical
IDs and viewer design are unchanged. See Backend documentation
`docs/sfi-phase2d-pdf-reconciliation.md` for operating details.

## Preservation and confidentiality

Before/after table fingerprints prove all 30 non-catalog tables unchanged. All
108 metadata entries retain every non-document value and previous history.
Manufacturer records, models, reports, shared associations, original source rows,
account permissions, revisions and audit events are preserved. Integrity and
foreign-key checks pass. Independent source/database protection checksums match.

The earlier targeted accidental-import removal remains intact: Import History,
review events and active staging storage are empty. Its preserved Word original
still matches the removal receipt. No fictional live records or accounts exist.
All mutation workflows use disposable database copies and synthetic fixtures.
Private databases, original files, backups, browser captures and detailed receipts
remain outside both Git repositories. The detailed evidence directory is private
`phase2d/final-review` under the existing private-data root.

## Verification

| Check | Final result |
| --- | --- |
| Full frontend Node discovery | 202 passed; no skips |
| Frontend Python preview/configuration tests | 6 passed |
| Full backend discovery | 169 passed; no skips; isolated SQLite and all three disposable MySQL suites |
| Catalog rerun after correcting a test-only missing import | 30 passed |
| Backend configuration/security discovery | 17 passed; one intentional profile-discovery skip |
| Isolated profile/preferences tests run directly | 22 passed |
| Real Flask frontend integration | 7 passed |
| Real Flask gear/reviewer integration | 1 passed |
| Default/private/production gate assertions | Passed; private opt-in is localhost/development only |
| Production build, scoped Sass and licensed photography | Passed; 35 active partials, 38 imports, 12 distinct public photographic placements |
| Local destination/anchor checks | 455 production and 565 development targets; zero errors |
| Actual PDF API | All 63 approved actions returned PDF bytes matching approved hashes |
| Actual PDF viewer | 1.1, 16.1 and 3.3 render/zoom/close in Linux Chromium and Windows Edge; zero page errors |
| Homepage/hub/workspaces | Both browsers; six staff cards, 3×2 homepage, 2×2 hub, zero unopened-workspace requests, one Back link, direct URLs and Back/Forward |
| Real-data review | Both browsers; no canonical live mutations; desktop/mobile, English/Spanish, Light/Midnight, keyboard focus/dialogs |
| Complete four-stage importer | Linux Chromium and Windows Edge; synthetic DOCX files on disposable database; correction persistence, duplicate decisions, original fingerprint, explicit coverage, atomic/idempotent confirmation and history |
| Source-review history | Both browsers; before/after values, staff/time, source-row selections and reload persistence; synthetic staging only |
| Staff record management | Disposable browser workflow: manufacturer/contact/program/product/report/test creation and editing, shared impact, superseding report, stale reload, archive/restore, association correction/history |
| Authorization and isolation | Staff administrator + UID allowlist; pending/rejected/revoked/guest denial; self-reported role denial; cross-organization identifiers; active-session revocation; read-only manufacturer portal |
| Audit/transactions | Append-only endpoint restrictions, complete before/after/actor/reason/source history, failed-audit rollback, duplicate and stale-revision rejection; SQLite/MySQL restart persistence |
| Private preservation | All 30 other tables and 108 non-document metadata payloads unchanged; integrity/FK and source protection fingerprints pass; zero live fixtures |
| Import History | Empty; zero active staging files; previously discarded original Word file preserved |
| Confidentiality | Entire outgoing commit/blob sets, working changes and both complete artifacts scanned; zero findings |

The initial full backend run exposed a missing `json` import in the two new PDF
tests. That test-only error was corrected; the catalog suite and subsequent full
169-case discovery pass. PDF browser acceptance also exposed and fixed actual
unhandled/colliding render tasks. Earlier failed or interrupted attempts are not
counted as final passes. Source-download latency required a longer browser deadline;
all final representative downloads rendered successfully with no JavaScript errors.


## Preview and review

The root launcher and GNUmakefile adapter select the actual Phase 2D worktrees.
Frontend runs in development with `_config.yml,_config.phase2d-local.yml`, port
4500, polling regeneration and destination `/tmp/sfi-phase2d-site`. The API runs
from the matching backend worktree on port 8605 with the prepared private database
and reload enabled. Built/served asset content is checked against changed sources.

1. Open <http://localhost:4500/> and sign in with the existing staff account.
2. Open <http://localhost:4500/sfi-manufacturer-management/> through the staff
   card/header. Select each workspace; Back always returns here.
3. Review <http://localhost:4500/sfi-manufacturer-records/> and use Record details,
   Test reports, Associations and View Change History for secondary operations.
4. Review organizations/accounts and Audit History at
   <http://localhost:4500/sfi-manufacturer-accounts/>.
5. Inspect the compact initial <http://localhost:4500/sfi-import-records/> and clean
   empty <http://localhost:4500/sfi-import-history/>. Importing a real document is
   unnecessary for review; mutation verification already used isolated databases.
6. Search <http://localhost:4500/sfi-specs/> and open approved PDF actions.

Both required services remain running. Default/production builds exclude private
routes/controllers and staff links. This is a local review, not a deployment.

## Limitations

Forty-eight specification identities still lack a currently approved PDF; archive
presence alone cannot resolve them. Official PDF downloads and the existing PDF.js
CDN depend on external connectivity. Live browser checks allow for variable source
latency; approval does not change on a transient download failure. Inherited
Jekyll duplicate-post/link and Sass deprecation warnings, plus legacy SQLAlchemy
relationship/deprecation warnings, remain outside this UI cleanup.

## Complete changed-file list for this pass

### Frontend

```text
_data/sfi_home_navigation.yml
_includes/sfi/feature-grid.html
_includes/sfi/manufacturer-navigation.html
_includes/sfi/nav.html
_internal/manufacturer-access-i18n.js
_internal/manufacturer-access-nav.js
_internal/manufacturer-accounts.md
_internal/manufacturer-imports.css
_internal/manufacturer-imports.js
_internal/manufacturer-imports.md
_internal/manufacturer-management.md
_internal/manufacturer-records.js
_internal/manufacturer-records.md
_internal/record-management-i18n.js
_internal/record-management.css
_internal/record-management.js
_sass/sfi/components/_manufacturer-navigation.scss
_sass/sfi/components/_navigation.scss
_sass/sfi/pages/_home.scss
_sass/sfi/pages/_manufacturer.scss
_sass/sfi/pages/_settings.scss
assets/js/sfi/pdf-viewer.js
docs/sfi-phase2d-final-review.md
index.md
scripts/test-sfi-administration.mjs
scripts/test-sfi-compact-import-browser.cjs
scripts/test-sfi-document-imports.mjs
scripts/test-sfi-import-source-review-browser.cjs
scripts/test-sfi-manufacturer-access-browser.cjs
scripts/test-sfi-manufacturer-access.mjs
scripts/test-sfi-manufacturer-navigation-browser.cjs
scripts/test-sfi-manufacturer-records.mjs
scripts/test-sfi-pdf-availability-browser.cjs
scripts/test-sfi-pdf-viewer.mjs
scripts/test-sfi-phase2d-cleanup-browser.cjs
scripts/test-sfi-photo-assets.mjs
scripts/test-sfi-record-management-browser.cjs
scripts/test-sfi-redesign.mjs
```

### Backend

```text
api/sfi_spec.py
docs/sfi-phase2d-pdf-reconciliation.md
scripts/revalidate_catalog_documents.py
tests/test_document_revalidation.py
tests/test_phase1_catalog.py
```
