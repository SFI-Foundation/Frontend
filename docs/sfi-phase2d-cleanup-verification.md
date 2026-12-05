# Phase 2D cleanup and compact import workflow — 2026-12-04

Both repositories remain on `phase2/administrative-record-management`. These are
local changes only; no push, PR, merge, deployment, invitation or notification
was performed. Exact local commit hashes are returned in the handoff.

## Targeted accidental-import removal

The private database was backed up before investigation. Filename, stored UTC
creation time converted to the requested local time, revision, original-file
fingerprint, owner and event provenance identified exactly one staged review.
Its events were upload, processing, extraction and comparison refresh. It had no
confirmation time/actor, result, before-confirmation image, committed source/test
links or record-audit reference. Its source fingerprint matched an already
existing canonical source; that previous source and its records were retained.
No committed manufacturer changes or audit reversal were needed.

The offline maintenance command made another restricted database backup, preserved
the original Word bytes and a private receipt, and removed only the selected stage
and its four review events. The active staging spool was deleted after the SQL
transaction committed. History and the active staging directory are now empty.
Ordinary discard API retention behavior is unchanged; no purge HTTP endpoint exists.

Verification compared all 29 other database tables with the pre-cleanup baseline.
Manufacturers, products, reports, shared associations, original extraction/source
rows, account permissions, record revisions and audit rows are unchanged. Independent
source-document/database checksums also match. Backups and the preserved Word
original have mode 0600, in private directories outside both repositories. Integrity
and foreign-key checks pass. No fictional accounts or records exist in the live DB.
Sensitive selection metadata and original contents are retained only in the private
receipt, not in this repository.

## Interface and review instructions

- Homepage: <http://localhost:4500/>. The three large hero actions are removed;
  the smaller quick links and six public grid destinations remain. Verified staff
  see a seventh Manufacturer Dashboard card with the requested description,
  existing licensed motorsport photography and shared card styling. Grid rows
  keep matching dimensions. The card is absent from production/default builds.
- Staff account menu: one Manufacturer Dashboard entry opens
  <http://localhost:4500/sfi-manufacturer-management/>. It uses the existing OCS
  menu and server-verified staff access flags. Approved manufacturers retain their
  own read-only portal and cannot see the staff card/entry or use staff APIs.
- Import Records: <http://localhost:4500/sfi-import-records/>. Start with the compact
  upload area and pending queue. Selecting/uploading a file opens a short extraction
  summary. Continue through Upload, Review, Resolve Issues and Confirm. Manufacturer,
  product, report, association and source sections are collapsed; only one record
  section opens at a time. Duplicate decisions appear in Resolve Issues. Detailed
  source values and references remain nested disclosures. Continue refuses unresolved
  validation or stale comparisons. Back saves progress, and direct review URLs/reloads
  recover the saved plan and workflow step. Only final confirmation writes records.
- Import History: <http://localhost:4500/sfi-import-history/>. The actual application
  shows a clean empty state after the targeted removal.

The existing parser, validations, duplicate/conflict decisions, reviewed corrections,
original proposals, source references, optimistic revisions, transaction boundaries,
confirmation idempotency and import/record audit mechanisms are reused. There is
no schema migration or API contract change. Fixed interface labels follow global
English/Spanish preferences locally; source values retain their original language.

## Verification results

| Check | Result |
| --- | --- |
| Full backend discovery | 162 passed, including seven new targeted-maintenance safeguards |
| Included MySQL checks | Five passed: migration repeat/preservation, Unicode, constraints, concurrency and rollback |
| Configuration/PDF-ingestion discovery | 17 passed; separate profile runner intentionally skipped by discovery |
| Separate profile/preferences/auth runner | 22 passed |
| Full frontend Node discovery | 197 passed |
| Frontend Python conversion/notebook tests | Six passed |
| Rendered frontend → real Flask bridges | Seven + one passed over live HTTP/Unix sockets |
| New compact-import browser workflow | Passed using generated synthetic Word files on a disposable copy at 8615; zero live mutations |
| Existing account-access browser workflow | Passed, including approval/rejection/revocation, organization isolation, self-reported-role denial and approved-manufacturer homepage restrictions |
| Actual Linux Chromium and Windows Edge | Both passed: removed hero actions, matching staff-only card, single menu entry, hub links, initial compact uploader, empty history, English/Spanish, desktop/mobile, light/dark, keyboard focus; zero page errors or live mutations |
| Import semantics | Upload/extraction summary, collapsed review, correction/save/reload, original download hash, guarded confirmation, duplicate linking, explicit coverage/unknown dates, idempotency and persistent history passed |
| Production/default exclusion gates | Passed; private card/pages/controllers, fixtures, maintenance/test tools and confidential assets remain excluded |
| Actual compiled Sass/styles/redesign | Passed; original public photography, destinations, scoped styles and theme behavior retained |
| Navigation/assets | Production: 15 checked pages / 581 targets; development: 15 public pages / 765 targets |
| Public specification/PDF browser check | Passed with HTTP 200, real PDF bytes, PDF.js canvas, zoom and close; the previous external-source timeout did not recur |
| Confidentiality and preservation | No confidential records/credentials/private artifacts found in outgoing files or build output; only the authorized staging/history removal changed live data |

The duplicate browser document has distinct source bytes, so confirmation retains
one new provenance document while linking the existing manufacturer/product/report/
test records. Assertions verify unchanged canonical IDs, values, counts and shared
associations. This is exercised only in the disposable copy. No synthetic content
was uploaded to the live application. Private DOM screenshots/traces are not saved
by these test runners.

The running pair uses the actual Phase 2D worktrees, development configuration
`_config.yml,_config.phase2d-local.yml`, the existing private SQLite database and
ports 4500/8605. The GNUmakefile adapter still selects those worktrees. Private
runtime data remains outside Git. Services are left running for human review.

## Limits

Human review is pending; no publication is authorized. The maintenance utility is
an offline SQLite operation for an explicitly selected uncommitted stage, not a
committed-data reversal or general administrative history-deletion API. Existing
legacy Word converter limits and private-development scope remain. Unrelated
Jekyll duplicate-post/Sass/SQLAlchemy deprecation warnings persist without failures.

## Changed files

### Frontend

```text
_includes/sfi/feature-grid.html
_internal/manufacturer-access-i18n.js
_internal/manufacturer-access-nav.js
_internal/manufacturer-import-history.md
_internal/manufacturer-imports.css
_internal/manufacturer-imports.js
_internal/manufacturer-imports.md
_sass/sfi/components/_feature-grid.scss
_sass/sfi/pages/_home.scss
docs/sfi-phase2d-cleanup-verification.md
docs/sfi-phase2d-record-management.md
docs/sfi-phase2d-verification.md
index.md
scripts/test-sfi-administration.mjs
scripts/test-sfi-compact-import-browser.cjs
scripts/test-sfi-document-imports.mjs
scripts/test-sfi-home-restoration-browser.cjs
scripts/test-sfi-manufacturer-access-browser.cjs
scripts/test-sfi-manufacturer-access.mjs
scripts/test-sfi-phase2d-cleanup-browser.cjs
scripts/test-sfi-ui-refresh-browser.cjs
```

### Backend

```text
docs/sfi-phase2d-record-management.md
scripts/remove_uncommitted_import.py
tests/test_remove_uncommitted_import.py
```
