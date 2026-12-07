> Private runtime files now live under the backend instance directory. See
> Backend/docs/sfi-instance-storage.md for migration and deployment instructions.

# SFI manufacturer administration

Both repositories use the existing `phase2/document-import-review` branch and
isolated worktrees under `worktrees/phase2b/`. The application reads authorized
manufacturer records and never supplies sample manufacturers, products, reports,
Word downloads, simulated dates or reset controls. The retired manufacturer and
classroom prototype pages, account selector, build flags and launchers are removed.
Synthetic fixtures remain exclusively in isolated automated tests.

## Local operation

From the workspace root use `./start-sfi-board-review.sh status` and
`./start-sfi-board-review.sh restart`. That existing adapter now selects the actual
Phase 2B worktrees and the managed **4500/8605** pair. The primary frontend's ignored
GNUmakefile selects the same source. No branch is switched and unrelated previews
are not stopped. Frontend uses JEKYLL_ENV=development, polling, empty baseurl and
`_config.yml,_config.phase2b-local.yml`. Backend uses stat reload, debugger off,
and the private database in `Backend/instance/sfi/archives/phase2b/`.

- Manufacturer Dashboard: <http://localhost:4500/sfi-manufacturer-records/>
- Import Records: <http://localhost:4500/sfi-import-records/>
- Import History: <http://localhost:4500/sfi-import-history/>

Use the existing staff credentials stored privately beside the database. Password
authentication, server Admin permission and the server UID allowlist are required.
Self-reported manufacturer roles do not grant access. A guest sees the sign-in
form; empty databases and queues show empty states without substituting records.

## Document workflow

1. Select or drop authorized .doc/.docx documents into the import queue. Upload and
   processing status are shown per file; errors explain supported format/limits.
2. Inspect manufacturer/program, products, reports/tests, dates and coverage.
   Compare duplicate candidates with existing records. Explicitly link, create a
   genuinely new record, or authorize a correction with a reason. Nothing is
   written to manufacturer records during extraction, review or saving progress.
3. Edit fields and source references, inspect original rows and correction history,
   and resolve validation indicators. Confirm shared coverage individually; a
   shared report alone never establishes coverage. Unknown historical information
   can remain explicitly unconfirmed. Original values remain separate from edits.
4. Save progress and return after refresh. Refresh comparisons if canonical records
   changed; previous link/correction decisions then require renewed review.
5. Confirm the complete import. The backend validates again and applies all records
   atomically. Dashboard tabs refresh. Repeated confirmations are harmless; an
   identical upload opens its saved review/result rather than duplicating records.
6. History supports document-name search, status filters and authorized review/
   result access. Cancel retains work in private history; discard removes
   uncommitted document/review content. Committed provenance cannot be discarded.

The real pending review present before the removal of verification data is retained,
including original bytes, extracted values and reviewed values. Its comparisons
were refreshed through the staff-authorized API. No real review was automatically
confirmed or cancelled. Deleted verification data was identified from source hashes
and immutable import provenance, with a complete restricted backup before cleanup.
Actual manufacturer rows, associations and source documents were verified unchanged.

## Dates, privacy and publication

Expiration status uses the actual current date in America/Los_Angeles. There are
no user-controlled simulation inputs. Reminder previews use the real report and
its confirmed affected models, with calendar-month clamping, two-week and expiration
dates. Delivery and scheduling remain disabled until SFI confirms notification
policy. Report presence does not imply certification, successful results or
complete required testing. Racer recertification remains a separate workflow.

Every import endpoint enforces staff authorization and review ownership. Writes
also require the trusted origin/XMLHttpRequest guard and current revision. Responses
are private/no-store. Searches use POST bodies. Confidential records, drafts and
tokens never enter browser storage or static assets. Session changes clear the
private DOM and fence late responses. Existing public language/accessibility/theme
preferences remain; confidential records are not sent to external translation.

Uploads, extraction, conversions, staged records, databases, credentials, backups
and logs stay outside Git and public build directories with restricted permissions.
The existing Phase 2A importer owns the extraction graph. Parsing remains local,
with bounded workers, real OLE/OOXML format validation and safe archive/XML limits.

Default flags are false. Private views/controllers are emitted only with the
explicit localhost development configuration; production opt-in is rejected. The
retired demo flag cannot emit any page or dataset. Private source watching is now
independent of that removed flag. Automated fixtures under scripts/tests are
excluded from both private-site and production artifacts.

## Verification

Run a fresh production build and the complete applicable suites:

```sh
JEKYLL_ENV=production bundle exec jekyll build --config _config.yml --baseurl '' --destination /tmp/sfi-real-admin-production --disable-disk-cache
SFI_BUILT_SITE=/tmp/sfi-real-admin-production npm test
bundle exec ruby scripts/test-sfi-import-gates.rb
npm run test:styles -- /tmp/sfi-real-admin-production
npm run test:redesign -- /tmp/sfi-real-admin-production
python scripts/test-sfi-paths.py /tmp/sfi-real-admin-production
python -m unittest discover -s tests -p 'test_*.py' -v
```

Real profile/gear HTTP bridges and isolated backend tests retain synthetic inputs
only in temporary databases. Optional slow-local-machine allowances are
SFI_TEST_STARTUP_TIMEOUT_MS=120000 for bridges and
SFI_TEST_PROCESS_TIMEOUT_SECONDS=120 for notebook subprocesses; normal startup
limits remain 30 seconds and meaningful assertions are unchanged.

Verify real administrative browser flows against a disposable private database copy
before confirmation tests. Keep actual source/database files unchanged, and never
capture real-record screenshots or traces. The local verification report records
final suite counts, the provenance cleanup/backup audit, current-worktree serving,
Windows localhost access and remaining limitations. No push, PR, merge or deployment
is authorized by this guide.

Final removal, preservation and regression results: [administrative verification](sfi-phase2b-administration-verification.md).
