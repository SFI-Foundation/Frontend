# Certification dashboard integration — Frontend #74

This extends the approved manufacturer portal, Expiration Management and the
existing Record Management editor. The administrative hub remains unchanged.
Backend #72 implements the contract in `docs/sfi-certification-reminders.md` in
the Backend repository. Official data and activation remain under Backend #69/#71.

## Workspaces and data flow

- `/sfi-my-manufacturer/`: existing organization/product projections remain in
  place. The reminders section adds server-paginated source deadlines,
  certification status, independent source verification, lifecycle, policy
  timezone, own consent revision and the current recipient's latest 100 preview
  projections. Its search body deliberately contains no organization or recipient
  selector. The server rechecks the approved organization and identity.
- `/sfi-expiration-management/`: record/date filters use private POST bodies and
  server offsets of 50. Held, removed, archived and superseded records remain
  inspectable. Source deadlines and proposed reminder dates have separate columns.
  `elapsed` is labeled Overdue; neither it nor test results imply certification
  failure, noncompliance or approval.
- Source details open the same certification editor used by contextual report
  editing in `/sfi-manufacturer-records/`. The existing impact confirmation,
  affected-product identities, revision envelope, reason, source references and
  before/after audit workflow remain in use. Raw extraction is preserved.
- Notification, policy, recipient and history datasets load only when their tab
  opens. The source editor's catalog loads on demand in Expiration Management.
  Opening the administrative hub does not fetch these datasets.

## API bindings

The existing cookie-authenticated private request convention is retained:
`credentials: include`, `cache: no-store`, JSON mutations/searches and
`X-Requested-With: XMLHttpRequest`. The browser supplies its allowed loopback
Origin. Authentication tokens and private responses are never added to storage.

All reminder routes are relative to `/api/sfi/private/expirations`:

| Method | Path | Use |
| --- | --- | --- |
| GET | `/portal` | Own organization, preferences and own notice projections |
| POST | `/portal/search` | Paginated own source-deadline filters |
| PATCH | `/portal/preferences` | Only `enabled` and current preference `revision` |
| GET / POST | base / `/search` | Staff record overview and source-date filters |
| GET / PUT | `/policy` | Preserve full configuration and revision; reasoned edits |
| POST | `/schedule` | Explicit private preview reconciliation, with reason |
| GET | `/recipients` | Approved account identities, verification and consent |
| PUT | `/recipients/{user_id}` | Exact current email, access revision and verification revision |
| POST | `/notifications/search` | State, review state, manufacturer, specification and source-date filters |
| POST | `/notifications/{id}/preview` | Actual English/Spanish backend draft text and current review identity |
| POST | `/notifications/{id}/decision` | Preview `identity`, `review_revision`, action, reason and explicit override |
| POST | `/notifications/{id}/cancel` | Reason only, as specified by the backend |
| GET | `/notifications/{id}/history` | Review events and before/after values |
| POST | `/history` | Authorized global notification audit pages, 25 per page |

Certification source edits use
`PATCH /api/sfi/private/records/reports/{id}/certification`, through the existing
report detail/edit/history workflow. Values include explicit certification status,
source lifecycle, basis and up to three deadline kinds. Dates stay ISO calendar
dates; a missing date must explicitly have missing verification. Confirmed dates
need a source reference. Backend validation remains authoritative.

## Review and policy behavior

Approval approves a **private draft only**. The UI displays an unconditional
UNAPPROVED SFI DRAFT notice alongside backend wording. There are no send, dispatch,
automatic scheduling or production activation controls. The existing reconciliation
operation generates private previews only.

Review submits identity and revision from the freshly fetched preview, never from
an older list row. Approval, rejection, cancellation and permitted date overrides
require a reason. An override cannot bypass consent or recipient verification.
Stale previews have no approval/rejection controls. Any HTTP 409 discards the
current review form and its reason, refetches the relevant dataset and requires
fresh review. Certification-source conflicts similarly replace the stale form
with fresh server values. Ordinary record edits retain their established reload
workflow.

Backend-provided source dates, scheduled dates and timezone are displayed directly.
The frontend does no reminder arithmetic. Existing interval definitions and all
template/contact values are preserved. When absent and capacity permits, the
provisional six-calendar-month and 90-calendar-day definitions are appended to
the policy draft with `enabled:false`; only an explicit reasoned staff save
persists them. Enabled means inclusion in private previews. It does not approve
SFI policy or delivery.

## Import workflow and permission decision

The existing staff-only protected import workflow already supports nonempty Word
`.doc`/`.docx` files up to 8 MB, a bounded queue, upload progress, processing,
review, duplicate/correction decisions, source-row confirmation, revision-checked
confirmation, history, interrupted-processing recovery, cancellation and discard.
Those APIs and controls are reused. Additional cleanup removes private review
content immediately on a staff/account change, and processing errors suppress
Windows paths and internal exception details as well as existing Unix/converter
details. The server still enforces every operation.

Manufacturer self-service uploads remain **pending Jennifer/Chris approval**.
No manufacturer upload control or new upload permission is added. A hidden button
is never relied on as authorization.

## Privacy, localization and styling handoff

Private pages/assets remain explicitly development-gated and absent from
production output, public manufacturer details and specification search. No
private API data is put in localStorage, sessionStorage, service-worker caches,
analytics, static build inputs or URLs. Logout, account changes, access denial,
page hiding and late responses clear or invalidate private content. Server
authorization is authoritative.

New UI strings use the existing English/Spanish dictionaries; company names,
source text and backend message previews remain unmodified text. Dialogs use
native modal semantics, accessible labels, Escape and focus return. Existing
keyboard tab controls, themes and accessibility preferences remain in place.

Vayun owns final presentation under Frontend #72. Styling hooks reuse existing
`.sfi-expiration`, `.sfi-exp-filters`, `.sfi-exp-table-wrap`, `.sfi-exp-badge`,
`[data-date-status]`, `.sfi-management-grid`, `.sfi-management-impact`,
`[data-deadline-kind]`, `#reviewReminder`, `#portalDeadlineBody` and the existing
OCS/SFI button classes. No standalone stylesheet, inline style, UI framework or
hub redesign is introduced. Any styling follow-up should use existing OCS Sass
tokens/components and retain mobile table scrolling and visible focus.

## Reproducing isolated acceptance

Use a checkout of merged Backend main and its existing Python environment:

```sh
PYTHON_DOTENV_DISABLED=1 SFI_DATABASE_URI=sqlite:// \
  /path/to/backend/venv/bin/python scripts/sfi-certification-fixture.py \
  --backend /path/to/merged/Backend --port 8608 --document /tmp/Fictional.docx
SFI_SYNTHETIC_DOCUMENT=/tmp/Fictional.docx \
  PLAYWRIGHT_MODULE=/path/to/playwright CHROME_PATH=/path/to/chromium-or-edge \
  node scripts/test-sfi-certification-browser.cjs
```

The fixture reuses backend fictional test builders, creates a new temporary
database/documents, freezes only the deadline reference at 2028-02-29, and never
loads customer environment/configuration. It includes more than one record page,
two manufacturers, consent/verification, missing/unverified/today/overdue dates,
held/removed/archive states and both provisional intervals. The test uses a fresh
browser context and forwards API HTTP requests to port 8608 without fabricating
responses. The ordinary customer backend on 8605 is never used by this suite.
Do not enable any real transport or run these builders against an existing DB.

The primary customer database still lacks seven directory columns required by
Backend #66/#70. Preserve the compatible backend on 8605 until separately
authorized migration under #69/#71. Keep the new frontend on 4500; advanced APIs
are demonstrated against the isolated merged backend. Default/production private
feature gates remain off.

Pending customer decisions: official roster and source records/formats;
authoritative deadlines, timezone and notice timing; holds/removal/renewals;
recipient identity, consent, repeat notices and overrides; approved bilingual
wording and contact instructions; manufacturer upload permissions; customer
acceptance, migration and separately authorized production activation/delivery.
Engineering acceptance does not approve any of these decisions.
