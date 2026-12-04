# Phase 2D local verification — 2026-12-04

Current follow-up: [targeted cleanup, compact importer and homepage navigation](sfi-phase2d-cleanup-verification.md). The subsequently authorized accidental staged upload was removed after backup; the previous PDF timeout has also cleared.

Phase 2D is implemented on `phase2/administrative-record-management` in both
isolated worktrees. Backend base is merged Phase 2C main `72eda13`; frontend base
is merged Phase 2C main `7a13b9a47`. Phase 2A records, Phase 2B imports and Phase 2C
account/access mechanisms were verified present and reused. Unrelated primary
checkout changes and older worktrees remain untouched. No push, PR, merge,
deployment, invitation, email or notification was performed.

See [implementation, schema, API and operating guide](sfi-phase2d-record-management.md).
Exact final local commit hashes are returned in the handoff and private verification
receipt; this report is included in those commits.

## Resulting behavior

The Manufacturer Management navigation hub opens the four existing workspaces on
demand. Manufacturer Accounts now owns company/contact editing, program enrollment
management and general Audit History, independently of account requests. The compact
Manufacturer Dashboard retains product/test overviews and contextual editing.
Product/model/material/variation/classification editing, report/laboratory/test/date/
outcome management, shared associations, superseding references, archive/restore
and record-specific history remain available.
The staff Audit History panel provides manufacturer/type/action/staff/UTC-date
filters, private-body search, pagination and expandable before/after comparisons.

All changes require allowlisted administrator authentication and a reason. Both
record revision and related graph state are checked in the write transaction.
Shared reports display affected models and require explicit review. Data, metadata
and append-only audit rows commit atomically. Ordinary APIs cannot edit/delete
history. Incorrect associations are archived, not deleted; malformed legacy
cross-manufacturer mappings may be removed but cannot be restored into coverage.

Source documents, original extraction/cells/flags, previous reviewed values and
source-row associations remain available. Manual corrections are recorded
separately. Later imports recognize former values, invalidate stale comparisons,
require renewed association confirmation and preserve explicit correction reasons.
An import audit failure rolls back the whole confirmation. Repeated confirmation
is idempotent. Multiple changes to a record within one import are represented by
its first before-image and final committed after-image.

No certification, passed result, required coverage, laboratory or renewal rule is
inferred. Unknown dates/types remain unconfirmed. Confirmed outcomes need a basis.
Archive is distinct from expiration; approved manufacturer users remain read-only
and cannot see internal history or use any staff management operation.

## Regression and browser results

| Check | Result |
| --- | --- |
| Full backend discovery | 155 passed; no failures or skips |
| Final focused management/import discovery | 19 passed; includes two additional lifecycle/legacy-CLI cases |
| Included MySQL 8.4 checks | 5 passed: existing catalog/access checks plus new administrative migration/Unicode/FK/audit rollback |
| Backend configuration/PDF ingestion | 17 passed; discovery intentionally skips the separate profile runner |
| Direct isolated profile/preferences/auth runner | 22 passed |
| Frontend Node discovery against fresh production output | 193 passed; no failures/skips |
| Frontend Python conversion/notebook tests | 6 passed |
| Rendered frontend → real Flask bridges | 7 + 1 passed, live HTTP over Unix sockets |
| Fresh production build and publication gates | Passed; default-off and forced production opt-in rejection |
| Scoped Sass/styles/redesign and public paths | Passed; production 15 pages / 583 navigation and asset targets |
| Development paths | Passed; 15 public pages / 766 navigation and asset targets |
| Linux administrative workflow, isolated API | Passed; create/edit, programs, materials/classes, explicit outcomes, shared impact, superseding reports, stale reload, archive/restore, association removal/restore and audit comparisons |
| Read-only manufacturer reviewed data | Passed; corrected dates and explicit outcomes in English/Spanish without source notes or staff audit access |
| Existing Phase 2C browser workflow | Passed with management enabled; registration, self-reported-role denial, staff decisions, multi-user organizations, scoped IDs, read-only enforcement and active revocation |
| Existing importer browser workflow | Passed; actual read-only staff review/original bytes and isolated Word extraction/edit/link/atomic confirmation/idempotency/history |
| Actual 4500/8605 Linux Chromium and Windows Edge | Passed; existing five products, editing/source UI, empty audit, bilingual labels, dark theme, mobile keyboard dialogs and pending import; zero record mutations |
| Public search and official PDF viewer | Search passed; current official PDF fetch times out and the proxy returns 502. Automated PDF tests pass; live canvas recheck is blocked by the external source. |
| Actual isolated API restart | Passed; corrected records, archive/restore history, audit rows and approved/revoked/pending grants persist |
| Source watching and reload | Passed using reversible source edits; original bytes restored |

Synthetic mutation accounts/documents/databases are confined to explicit private
fixtures. The browser mutation harness requires an isolated configuration and
redirects only its browser context to port 8615. The live review pair is never
used for mutation verification. Private screenshots/traces were not captured;
a synthetic-only cropped dialog image was inspected outside Git.

Initial verification corrected two test assumptions (source-row count and a
legacy fixture field name), normalized SQLite UTC timestamps in revision images, updated the read-only portal to show reviewed dates and outcomes while retaining original source strings,
and fixed the UI catalog-refresh race after saving. Browser locators were scoped
to the edit form and waited for its API response. Successful final reruns are the
results reported above. Public single-stylesheet assertions were run against
production output; private development intentionally has additional private CSS.
Existing ORM/Sass/Jekyll warnings and unrelated duplicate permalink warnings remain.

## Preservation and confidentiality

The Phase 2C database was copied read-only into restricted Phase 2D storage and
backed up before the additive migration. All 29 pre-existing tables fingerprint
identically after migration, reloads and actual browser review. Accounts, grants,
profiles/preferences, products, reports, associations, source rows, staged original
and reviewed values, import events and the pending upload remain unchanged.
Original protected databases/documents and upload hashes match their baseline.
Integrity and foreign keys pass; backups remain restricted. Live record-state and
record-audit tables are empty because no real edits were performed for testing.
No fictional accounts, manufacturer records, sample downloads or simulated dates
were introduced into the running review application.

Changed working/staged source, every outgoing commit/blob, and fresh production
and private-development artifacts are audited for actual private values, original
source names/hashes, known local credentials, provider/private-key patterns,
databases, backups, confidential documents and screenshots. Tests and private
fixtures are excluded from builds. Detailed private baselines, logs, credentials,
backups, documents and browser evidence remain outside both Git repositories.
The final audit result and exact hashes are retained in the private handoff receipt.

## Running preview and review

The root `./start-sfi-board-review.sh restart` adapter and the primary frontend
GNUmakefile selection now explicitly use the Phase 2D worktrees and preserved
Phase 2D database. Process cwd/commands and `make preview-status` verify the actual
source, including uncommitted work before commit. Jekyll uses development mode,
empty baseurl, polling and `_config.yml,_config.phase2d-local.yml`. The API uses
backend stat reload with debugger disabled. Unrelated ports/databases/worktrees
are preserved.

- Dashboard/editing/Audit History: <http://localhost:4500/sfi-manufacturer-records/>
- Staff account management: <http://localhost:4500/sfi-manufacturer-accounts/>
- Manufacturer portal: <http://localhost:4500/sfi-my-manufacturer/>
- Pending imports/history: <http://localhost:4500/sfi-import-records/> / <http://localhost:4500/sfi-import-history/>
- Profiles/preferences: <http://localhost:4500/sfi-profile/> / <http://localhost:4500/settings/>
- API health: <http://localhost:8605/api/sfi/health>

Use the existing private staff credentials. Select Manage Manufacturer for company,
program and report actions, or use the product's contextual editing/history actions.
A report's form opens its test entries and shows affected models before editing.
Use Audit History on the same dashboard for filters and comparisons. Its initial
empty state is intentional; no historical staff actions were invented.

## Outstanding limits

- Explicit private development only; the live runtime remains SQLite. MySQL
  verification covers the additive schema and transactions, not a newly supported
  private web runtime.
- Existing product modeling retains one primary enrollment. Models may move between
  programs within their manufacturer; no automatic record merging is introduced.
- Audit starts with Phase 2D changes. Earlier original-source/import history remains
  in its existing ledger; no retrospective actors or correction reasons are fabricated.
- SFI staff remains responsible for affiliation, source interpretation, outcomes,
  program participation and shared coverage. Each account retains one organization.
- Notification delivery remains disabled. Legacy Word converter compatibility and
  existing catalog comparison size limits remain; DOCX is the fallback for formats
  the bounded legacy converter cannot parse.
- The current official PDF source request times out and the local proxy returns
  502; live PDF rendering cannot be reconfirmed during this handoff. No PDF or
  backend code changed in the navigation follow-up. Existing automated PDF checks pass.
- Existing unrelated Jekyll duplicate-post destinations and Sass/SQLAlchemy
  deprecation warnings remain.
- Human website review is pending. No Phase 2D publication or deployment is authorized.

## Changed files

### Backend

```text
README.md
api/sfi_imports.py
api/sfi_manufacturer_access.py
api/sfi_manufacturer_portal.py
api/sfi_manufacturers.py
api/sfi_record_management.py
docs/sfi-phase2d-record-management.md
docs/sfi-phase2d-verification.md
manufacturer_review.py
model/sfi_record_management.py
record_management.py
scripts/import_manufacturer_records.py
scripts/manufacturer_local.py
scripts/migrate_record_management.py
scripts/prepare_record_management.py
tests/test_record_import_history.py
tests/test_record_management.py
```

### Frontend

```text
README.md
_config.phase2d-local.yml
_config.yml
_internal/manufacturer-access-i18n.js
_internal/manufacturer-access.js
_internal/manufacturer-records.js
_internal/manufacturer-records.md
_internal/record-management-i18n.js
_internal/record-management.css
_internal/record-management.js
_plugins/private_manufacturers.rb
docs/sfi-phase2d-record-management.md
docs/sfi-phase2d-verification.md
scripts/sfi-phase2-preview.py
scripts/test-sfi-import-gates.rb
scripts/test-sfi-record-management-browser.cjs
scripts/test-sfi-record-management.mjs
```


## Navigation follow-up verification

The local interface reorganization changes frontend code only. Both branches
remain `phase2/administrative-record-management`; the backend remains at
`02765905d033cb965fa909ef13740fb1ec73ff9f`. Schema, API behavior, private data,
source provenance and permissions are unchanged by this follow-up.

Review starts at <http://localhost:4500/sfi-manufacturer-management/>. The hub
has four OCS buttons and loads no workspace controllers or workspace data.
Manufacturer Accounts has independent Manufacturer Management and Account Access
Requests sections. Its selector, creation, management and Audit History remain
usable when the request search is empty. The dashboard keeps product filters and
contextual editing; manufacturer management, the duplicate import action, local
language selector and archived-products checkbox are removed. Archived records
are available through the compact status filter inside Manage Manufacturer.
Secondary program/product/report lists and reminders use disclosure controls.

Linux Chromium and Windows Edge both verified the real 4500/8605 pair: lazy hub,
four correctly styled buttons, direct URLs, Back and browser Back/Forward,
relocated controls, staff audit access, global English/Spanish preferences,
default/light/dark themes, desktop/mobile layouts and keyboard dialogs/navigation.
Both recorded zero workspace requests on the hub, zero live data mutations and
zero page exceptions. Button backgrounds/text and minimum target height are
checked as well as interaction. The OCS API and button/container mixins are
imported narrowly under `.sfi-manufacturer-nav`; no classroom bundle is loaded.

The existing isolated account-access browser suite and administrative mutation
browser suite passed with the reorganized interface. The latter covers shared
reports, superseding reports, stale reloads, archive/restore, association changes,
audit comparisons and read-only manufacturer outcomes. The importer passed actual
read-only review/original-download checks and disposable-copy upload, extraction,
edit, duplicate-link, atomic-confirmation, idempotency and history checks. General
regression results above reflect this follow-up: 155 backend, five included MySQL,
193 frontend Node, six frontend Python, 17 configuration plus an intentional
profile-discovery skip, 22 separate profile and 7 + 1 rendered Flask bridge cases.
Production/default gates, actual compiled Sass, styles, redesign and paths pass.

A new fingerprint baseline verified all 31 live tables and the uploaded document.
The original 29-table Phase 2C/source-document baseline also remains unchanged.
Pending imports, permissions, original source bytes and zero live audit/state
mutations are preserved, and the live database contains no fictional accounts or
records. Outgoing commits, working files and the production/development builds
were scanned for actual confidential values, credentials and private artifacts;
no findings. Build output, credentials, databases and QA evidence remain outside
Git. The launcher and GNUmakefile adapter select the Phase 2D worktrees with
`_config.yml,_config.phase2d-local.yml`, the existing private SQLite database and
ports 4500/8605. A reversible hub-source edit regenerated and restored correctly.

### Files changed in the navigation follow-up

```text
_includes/sfi/manufacturer-navigation.html
_includes/sfi/nav.html
_internal/manufacturer-access-i18n.js
_internal/manufacturer-access-nav.js
_internal/manufacturer-access.js
_internal/manufacturer-accounts.md
_internal/manufacturer-import-history.md
_internal/manufacturer-imports.md
_internal/manufacturer-management.md
_internal/manufacturer-records.js
_internal/manufacturer-records.md
_internal/record-management-i18n.js
_internal/record-management.css
_internal/record-management.js
_plugins/private_manufacturers.rb
_sass/sfi/_main.scss
_sass/sfi/components/_manufacturer-navigation.scss
assets/js/user-preferences.js
docs/sfi-phase2d-record-management.md
docs/sfi-phase2d-verification.md
scripts/test-sfi-administration.mjs
scripts/test-sfi-gear-sass.mjs
scripts/test-sfi-import-gates.rb
scripts/test-sfi-manufacturer-access-browser.cjs
scripts/test-sfi-manufacturer-navigation-browser.cjs
scripts/test-sfi-manufacturer-records.mjs
scripts/test-sfi-record-management-browser.cjs
scripts/test-sfi-record-management.mjs
scripts/test-sfi-sass.rb
```

Backend files changed in this follow-up: none. No push, PR, merge or deployment was performed.
