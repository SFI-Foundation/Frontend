# Phase 2B: administrative document upload and import review

This local feature starts from frontend main `2602b9952` (merged #52). The paired
backend starts from main `ee9db26` (merged #54). Both repositories use isolated
branch `phase2/document-import-review` under `worktrees/phase2b/`. Existing primary
checkouts, unrelated edits, and actual manufacturer databases are preserved.
Nothing is pushed, opened as a PR, merged, or deployed by this phase.

## Local review

From the workspace root run `./start-sfi-board-review.sh status`, then
`./start-sfi-board-review.sh restart`. The managed pair and the primary frontend's
ignored GNUmakefile adapter select the Phase 2B worktrees, including uncommitted
source. Frontend uses development mode, polling, baseurl empty, port **4500**, and
`_config.yml,_config.development.yml,_config.board-review.yml,_config.phase2b-local.yml`.
Backend uses port **8605**, stat reload, debugger off, and the disposable database
under `sfi-private-data/phase2b/`, outside both Git repositories. It does not seed,
import, or migrate actual records on startup.

- Import Records: <http://localhost:4500/sfi-import-records/>
- Import History: <http://localhost:4500/sfi-import-history/>
- Manufacturer Dashboard: <http://localhost:4500/sfi-manufacturer-records/>
- Fictional example, after staff login:
  <http://localhost:8605/api/sfi/private/imports/example.docx>

Use the existing privately stored staff credentials beside the disposable DB.
Do not paste them into reports, screenshots, source, or commands.

1. Sign in, choose or drop one or more Word documents, and wait for extraction.
2. Inspect manufacturer/program, products, reports/tests, and individual coverage.
   New-record decisions are expandable. Duplicate candidates require explicit
   linking, creation with a reason where appropriate, or an authorized correction.
3. Correct values, check source references, and explicitly confirm each coverage
   decision. Leave uncertain coverage as needing review. For the example, retain
   the ambiguous test information as unknown and acknowledge retained source flags.
4. Save progress or refresh to recover the saved review. Review writes only staging.
5. Confirm when indicators are resolved. The complete import is atomic. Open the
   dashboard or its already-open tab to see refreshed records. Repeated confirms
   and identical document uploads return the saved import rather than duplicating it.
6. History supports private search and status filtering. Cancel keeps the saved
   document/review for history; discard removes uncommitted content and original
   bytes while retaining redacted status metadata. Committed provenance cannot be
   discarded through this interface.

The preview has fictional QA imports and an editable Fictional-review-example.docx
review in its disposable copy. The queue recovers that pending review on opening.
An identical example
may open its existing result, demonstrating duplicate detection. Use a separately
saved fictional document with changed content to exercise a new review.

## Interface and security

The private page reuses the approved SFI layout, theme and accessibility engines,
with a queue, five summary counts, editable tables, accessible tabs, expandable
source rows/comparisons, validation indicators, autosave and explicit final actions.
The dashboard and account menu expose Import Records only after the server grants
staff capability. General record editing is outside Phase 2B.

Every import endpoint requires local-only development mode, password-authenticated
Admin plus the server UID allowlist, and ownership of the individual review.
Writes additionally require the existing XMLHttpRequest header and trusted origin.
Guessed IDs return 404 to other staff. Self-declared roles grant no access.
Responses are no-store/private; history search uses POST bodies. Records, searches,
review edits and tokens are never stored in browser storage. Session changes clear
private DOM and fence late responses. Confidential pages suppress external
translation/network traffic while public language preferences remain intact.

Private files, conversion output, upload spools, worker JSON, review snapshots and
SQLite data stay in restricted local storage. The backend uses the Phase 2A
importer for the canonical extraction graph. Parsing runs in bounded local workers;
no cloud document parsing, email or external processing service is used.

Default `sfi_document_imports: false` emits no import pages, controllers, menu helper,
or private stylesheet. The opt-in requires the existing private manufacturer flag,
development mode and localhost API 8605. Production rejects opt-in. No confidential
records are embedded into Jekyll source or static output.

## Verification commands

```sh
SFI_BUILT_SITE=/tmp/sfi-phase2b-production npm test
bundle exec ruby scripts/test-sfi-import-gates.rb
bundle exec ruby scripts/test-sfi-demo-gates.rb
npm run test:styles -- /tmp/sfi-phase2b-production
npm run test:redesign -- /tmp/sfi-phase2b-production
python3 scripts/test-sfi-paths.py /tmp/sfi-phase2b-production
# Use the existing Python environment with requirements.txt installed:
python -m unittest discover -s tests -p 'test_*.py' -v
```

The eight new frontend tests use only `scripts/fixtures/fictional-import-review.json`.
The paired backend guide documents format/transaction/auth tests and exact API/DDL.
See the local verification report for final counts, browser evidence and limitations.
Actual-record screens and traces must never be captured for publication.

The optional local test startup allowance is
`SFI_TEST_STARTUP_TIMEOUT_MS=120000` for the profile/gear HTTP bridge runners and
`SFI_TEST_PROCESS_TIMEOUT_SECONDS=120` for notebook subprocess tests. Defaults
remain 30 seconds; all meaningful assertions are unchanged. A measured isolated
legacy Flask startup took 64.59 seconds during concurrent verification, so the
explicit allowance is used on this machine.

## Verified local results (2026-12-02)

- Frontend independent Node suite: **170 passed, 0 failed, 0 skipped**, with the
  completed production artifact supplied. Python conversion/entrypoint suite:
  **6 passed**. Profile HTTP bridge: **7 passed**; gear HTTP bridge: **1 passed**.
- Backend discovery: **115 run, 112 passed, 3 optional MySQL tests skipped**;
  new document-import coverage includes **16 tests**, all passed. Isolated
  backend profile/preferences/authorization tests: **22 passed**; configuration
  checks: **2 passed**. The final
  genuine Word fixture also passed all **5 focused format tests**.
- Full production and default-off development builds completed. Strict import/
  demo gates, scoped Sass compilation, 13 unique licensed photographs, six
  homepage cards, and 15 pages/584 internal navigation/asset targets passed.
- Actual localhost Chromium and Windows Edge passed staff authentication, upload,
  durable edits, explicit coverage, transaction confirmation, history and mobile
  layout. Genuine `.doc` conversion and confirmation passed in Chromium. Existing
  dashboard tabs refresh after imports; duplicate confirmations are harmless.
- Source watch behavior passed reversible frontend polling and backend stat-reload
  checks. No real-record screenshots or traces were made; fictional-only visual
  inspection used the existing light/default and Midnight preference engine.
- Private source/credential scans cover outgoing changes and both generated public
  builds. The only committed binary is the documented, hash-verified fictional
  legacy Word fixture in backend tests. Original database and all three actual
  source-document hashes are unchanged; private storage permissions are restricted.

Known limitations: wvWare rejects some LibreOffice-generated `.doc` table layouts
within bounded processing limits; save those as `.docx`. The existing full Sass
architecture audit still reports the unchanged, unused `_chatbot.scss`; scoped
compilation and visual regression checks pass. MySQL verification is opt-in and
was not run without its disposable schema. Private imports remain local-only and
explicitly enabled; general record editing/audit management belongs to Phase 2D.
