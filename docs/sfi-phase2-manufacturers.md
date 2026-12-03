# Local Phase 2 manufacturer preview

The local `phase2/manufacturer-records-20261202` branch starts from current main
plus the locally rebased board review. Frontend main `f14004063` includes the UI
refresh and OpenCS preference, translation, and PDF-viewer changes. The homepage
conflict was resolved by retaining both current main actions and adding opt-in
review links. The resolved board branch is prepared for existing PR #44; Phase 2A is stacked above it so the draft contains only its own changes.

From the workspace root run `./start-sfi-board-review.sh status`, then
`./start-sfi-board-review.sh restart`. The local wrapper selects the Phase 2
worktrees, ports 4500/8605, and private local database. The ignored GNUmakefile in
the primary frontend uses the same source through `sfi.previewWorktree` and the
versioned `scripts/sfi-local-preview.mk`; normal `make serve`, `make refresh`, and
`make preview-status` manage this pair. Existing board-review scripts still
support their independent 4600/8606 demo. Other worktrees and databases are not
modified by the Phase 2 launcher.

The effective frontend configuration is `_config.yml,_config.development.yml,
_config.board-review.yml,_config.phase2-local.yml` with `JEKYLL_ENV=development`.
Jekyll binds 127.0.0.1 with polling. The backend binds 127.0.0.1, uses stat reload,
and keeps its debugger off. Never use the Phase 2 overlay for publication: it is
rejected under production. Default development and production builds exclude
both internal dashboards and their controllers.

Open <http://localhost:4500/sfi-manufacturer-records/>. Use the generated staff
credentials stored privately beside the database, outside both repositories.
The frontend has an empty scaffold and gets records only after server-side
password authentication and staff authorization. Signing out, switching accounts,
or restoring a history entry clears records and reauthorizes. Records are never
saved to localStorage or sessionStorage.

The compact model list and detail panel follow the current SFI surface, text,
focus, theme, and accessibility tokens. Each test keeps its own date status.
Shared reports expand to show their models; reminders group by report and
expiration date, showing only models affected on that date. Required testing,
test results, enrollment, and formal identifiers remain unconfirmed. Material
coverage candidates appear as needing review. Reminders are expandable previews;
there is no sending endpoint, scheduler, email provider, or background job.

The confidential page suppresses external translation and limits network access
to self and the localhost API using CSP. Records remain in the source language.
Public pages retain the merged OpenCS language behavior. The current theme
engine and existing SFI accessibility preferences continue to apply locally.

The fictional school demo remains at <http://localhost:4500/sfi-manufacturer-demo/>
and reads its fictional browser dataset, without calling the private record API.
A separate school server can use the existing board-review worktrees/config and
a public-only isolated catalog database; never copy a private database into that
fixture.

## Checks

- `npm run test:manufacturers` covers selection/filtering, reminder dates, missing
  data, shared reports, escaping, authorization responses, stale responses after
  logout, and confidential/public translation behavior.
- `node --test --test-isolation=none tests/theme_contrast.test.mjs
  tests/preferences_layout.test.mjs tests/dashboard_theme_preview.test.mjs`
  checks the current merged preference architecture.
- Backend tests, actual document reconciliation, localhost browser checks, and
  production artifact scans are documented in the paired backend guide.
- Complete independent frontend suite: **162 passed, 0 failed, 0 skipped**, including production artifact checks. The original 28 legacy failures plus the additionally discovered signup alias were reproduced on clean main and clean pre-repair Phase 2A, then repaired for the approved merged UI. The [individual review](sfi-phase2a-integration-review.md) documents expected/observed behavior, root causes and retained assertions.
- Frontend conversion tests: **6 passed**. Real profile bridge: **7 passed** (six profile unit tests plus one full persistence flow); real gear bridge: **1 passed**. Backend discovery: **96 passed, 3 optional MySQL tests skipped**.
- Full production and default-off development builds, API resolution, 15 pages/584 internal targets, homepage photography/redesign preservation, strict demo gates and scoped style compilation passed. The pre-existing unused `_chatbot.scss` architecture-audit failure reproduces on main and remains reported.
- Linux Chromium and dedicated Windows Edge checks pass on the actual localhost pair. They cover account navigation/profile/settings, private records, filters, report/reminder expansion, keyboard controls, light/dark themes, desktop/mobile, logout clearing and no external requests from the confidential page. Homepage cards retain mouse, keyboard and mobile touch navigation. Approved public PDFs open in the current viewer; unapproved documents expose no action.
- The existing catalog source bundle was imported into the isolated preview database after a private backup. The existing official-site validator verified public PDFs 1.1 and 3.3. A digest of all ten manufacturer tables stayed identical; no source manufacturer data was rewritten.

No real-record screenshots or traces are captured. Logs, private documents, reconciliation, databases, credentials and captures remain outside GitHub. The user authorized reviewed commits and draft PR publication; every outgoing commit/blob is audited before pushing. No merge, auto-merge, deployment or Phase 2B work is authorized.

## Review organization

Existing board PRs: [Frontend #44](https://github.com/SFI-Foundation/Frontend/pull/44) and [Backend #50](https://github.com/SFI-Foundation/Backend/pull/50), branch `demo/board-review-20261125`, target `main`. Separate Phase 2A frontend/backend drafts use `phase2/manufacturer-records-20261202` and target the corresponding board branch. This keeps already-reviewed board changes and legacy test repairs out of the Phase 2A diff. After board review is merged in a later authorized session, retarget Phase 2A to main and recheck the diff. All work remains unmerged and undeployed.

## Changed files

Local diff against current origin/main, including the replayed board-review change:

```text
_config.board-review.yml
_config.phase2-local.yml
_config.yml
_internal/manufacturer-demo.js
_internal/manufacturer-demo.md
_internal/manufacturer-records.js
_internal/manufacturer-records.md
_layouts/sfi.html
_plugins/internal_demos.rb
_plugins/private_manufacturers.rb
_sass/sfi/_main.scss
_sass/sfi/pages/_manufacturer.scss
assets/js/user-preferences.js
docs/sfi-board-review.md
docs/sfi-phase2-manufacturers.md
index.md
package.json
scripts/sfi-board-preview.py
scripts/sfi-local-preview.mk
scripts/sfi-local-preview.py
scripts/sfi-phase2-preview.py
scripts/test-sfi-board-review-browser.cjs
scripts/test-sfi-manufacturer-demo.mjs
scripts/test-sfi-manufacturer-records-browser.cjs
scripts/test-sfi-manufacturer-records.mjs
```
