# Phase 2E: expiration management interface

Based on merged Frontend PR #60 (`354334e93`), on `phase2/expiration-reminders`.
The approved Phase 2D photographic homepage, six staff cards, compact profile,
twelve motorsport themes, responsive single-line navigation, transparent logo,
PDF reader and four-stage importer remain intact.

A fifth workspace, **Expiration Management**, joins the existing manufacturer
hub at `/sfi-expiration-management/`. It uses the approved photographic banner,
OCS controls and one Back link. The hub fetches no workspace records. The new
controller/data are loaded only on the expiration workspace and My Manufacturer.

Existing product-inspector reminder previews reuse the centralized calendar helper and current policy, including local English/Spanish labels. They do not retain a second fixed schedule.

The compact staff workspace has five keyboard-navigable tabs:

- Report dates: summary, manufacturer/program/product/report/status/date filters,
  list and month calendar, with one report row and contextual associated-product
  and test-date details. Shared reports are not repeated per product.
- Reminders: intended recipients, dates, states, search/manufacturer filters,
  message previews, reasoned cancellation and preserved notification history.
- Schedule & templates: provisional enabled/disabled calendar-month/day intervals,
  configurable IANA timezone, bilingual plain-text templates, confirmed next steps
  and optimistic revision conflicts. Live delivery cannot be enabled here.
- Recipients: approved usernames and business identities requiring explicit staff
  verification. No arbitrary/imported email address entry is offered.
- History: paged planning, policy, recipient, preference and cancellation events.

My Manufacturer retains read-only test records and adds organization-scoped
report dates, proposed intervals, the user's consent and their own planned
notifications. Existing expiration navigation anchors remain valid. Consent
never edits certification records, grants access, or causes actual delivery.

All screens use the shared CSS variables, semantic status colors, existing
light/dark/system modes, accessibility settings and local EN/ES localization.
There are no accordion sections or machine translations of private values.
Responsive filters, a compact mobile calendar, native dialogs, visible focus,
ARIA labels, keyboard tab navigation and paginated tables retain usability.
Private record text is escaped, never stored in browser persistence, and cleared
on logout/access changes. Both response headers and delayed response bodies are
fenced against stale sessions. Searches keep confidential text in POST bodies.

## Runtime and publication gates

`_config.yml` leaves `sfi_expiration_reminders: false`. Explicit enablement
requires private record management, accounts/imports and localhost development.
Production opt-in fails closed; private pages/controllers/styles and fixtures
are excluded from production artifacts. The backend independently checks every
endpoint and unconditionally disables live delivery.

The managed pair launcher accepts an explicit `--phase phase2e`, uses the new
worktrees and privately prepared Phase 2E database, and replaces only recognized
SFI listeners on the requested ports. The GNUmakefile adapter selects the same
pair. Other worktrees/databases and 4600/8606 remain untouched. Root launch:

```sh
./start-sfi-board-review.sh restart
./start-sfi-board-review.sh status
```

The root local launcher must select this worktree's `scripts/sfi-phase2-preview.py`
and `--phase phase2e`; selection stays local. Jekyll uses development mode,
`_config.yml,_config.phase2e-local.yml`, polling and an external temporary build
directory. The backend uses stat reload with debugger disabled. No database
creation/seeding or scheduling occurs on startup.

Review links:

- <http://localhost:4500/sfi-manufacturer-management/>
- <http://localhost:4500/sfi-expiration-management/>
- <http://localhost:4500/sfi-my-manufacturer/#expirations>
- <http://localhost:4500/settings/>
- <http://localhost:4500/sfi-specs/>
- <http://localhost:8605/api/sfi/health>

Use existing privately supplied staff credentials. Synthetic mutation workflows
require an explicitly disposable API/database; the browser tests redirect their
own context to port 8615. No real records are used for mutation testing and no
confidential screenshots/traces are published.

## Verification

The handoff supplies exact commit hashes and complete suite results. Meaningful
browser/unit tests cover date filters/calendar, shared reports, guest/staff gates,
account consent persistence, staff recipient verification, interval saving,
planning/cancellation/history, delayed-response logout clearing, keyboard,
mobile, local Spanish and all 24 theme/appearance combinations. Actual Linux
Chromium and Windows Edge use the normal localhost pages. Backend tests cover
calendar/timezone, concurrency, atomic updates/imports, approval/revocation,
MySQL/SQLite and delivery-disabled protections. All 111 catalog identities and
70 approved PDFs remain subject to their existing approval/hash safeguards.

Policy is provisional: SFI/Jennifer must approve timezone, recipients, intervals,
message wording/contacts, send time/cadence, catch-up/retry and delivery policy
before any future external delivery implementation. No production deployment,
external mail scheduling, push or PR is part of this phase.

## Existing administrator verification

The private preview must explicitly select the existing administrator in its
backend staff allowlist. Administrator permission alone does not grant access to
confidential manufacturer or expiration records. The backend's private disabled
login list also rejects retired identities' existing tokens and sessions; account
rows remain available for historical audit references.

`scripts/test-sfi-admin-access-browser.cjs` signs in through `/login/` and checks
the Admin Dashboard, manufacturer hub/dashboard/accounts, importer/history, audit,
expiration workspace and reminder tabs, including refresh persistence. It performs
no business writes and captures no private screenshots or DOM output.

For explicit local verification, set `SFI_ADMIN_ENV_FILE` to the existing private
administrator environment file. The browser helper reads the configured identity
in memory using Node's environment-file parser, without copying credentials into
test files, reports, process arguments or generated assets. The existing explicit
`SFI_NAV_STAFF_CONFIGURATION` input remains available for disposable test fixtures.
The expiration browser suite accepts the same inputs. Use the native Windows Node
runtime and Edge executable for Windows checks, and Linux Chromium for Linux.
