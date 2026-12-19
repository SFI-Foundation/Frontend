# Public manufacturer integration — Frontend #73

Implements the engineering component of [Frontend #73](https://github.com/SFI-Foundation/Frontend/issues/73)
using [merged Backend PR #70](https://github.com/SFI-Foundation/Backend/pull/70).
Vayun owns final styling under [Frontend #72](https://github.com/SFI-Foundation/Frontend/issues/72).
Official records, publication policy, customer database migration/activation and
customer acceptance remain pending under [Backend #69](https://github.com/SFI-Foundation/Backend/issues/69).

## Public contract and routing

The existing `SFI_API_BASE` supplies the origin. Only these public GET endpoints
are used by this feature, with `credentials: omit` and `cache: no-store`:

- `/api/sfi/specs/<result.id>/manufacturers`
- `/api/sfi/manufacturers/<manufacturer_id>`
- `/api/sfi/manufacturers/<manufacturer_id>/specifications`

`/api/sfi/manufacturers` exists but is not needed by the interface. No new APIs or
private dashboard payloads are used. Catalog `id` is used unchanged; the displayed
specification number and string `canonical_id` never become a directory ID.

`/sfi-manufacturer/?id=<stable-id>` is a Jekyll page that supports direct navigation
and refresh. The generated `relative_url` paths preserve deployment subpaths.
Optional `q`, `category`, `page`, `limit` parameters preserve the originating search.
The back link accepts only those parameters and always targets the local specs page.
Specification association links on the profile search for the returned spec number.

No directory requests are made merely to render search cards. Opening the existing
OCS context-dialog pattern fetches all list pages sequentially, at up to 200 records
per page, at most 100 requests and 20,000 records. A smaller returned page size is
honored. Inconsistent totals/pages, duplicate identities, incomplete pages, limits
or any later failure discard the entire result and offer retry. There is no silent
truncation. Each request times out after 15 seconds. Search changes, close,
visibility changes and navigation abort/invalidate old requests, including clients
that deliver an old response despite cancellation. Reopening always refetches.

Only explicitly approved, correctly shaped public profiles/associations are accepted.
The client copies the documented field allowlists, never arbitrary response fields.
All API text uses `textContent`; external websites require HTTP(S), no embedded
credentials, and `noopener noreferrer` in a new tab. Contacts remain literal text.
Manufacturer names/contact text are excluded from machine translation.

Approval is never persisted in browser storage or a client cache. The current DOM
is cleared when hidden/navigated away. An unavailable detail signals an ephemeral
same-origin BroadcastChannel invalidation; any open association dialog refetches.
No internal status or absent manufacturer count is inferred from a 404/empty list.

## Hooks for Vayun

No new CSS, inline styles, framework, homepage redesign or navigation-menu entry
is introduced. Existing OCS `sfi-btn sfi-btn-outline`, `sfi-context-dialog`,
`sfi-context-body`, `sfi__container`, `sfi__section` provide functional presentation.

- `.sfi-manufacturer-association`: per-card control and transient returned-name summary.
- `[data-manufacturers-for]`: canonical catalog ID; keep it unchanged.
- `[data-manufacturer-summary]`: returned names/status on the current visible result;
  search changes, hiding/navigation and invalidation clear it. Closing drops the
  dialog response; reopening always refetches rather than reusing approval data.
- `#sfiManufacturerDialog.sfi-manufacturer-dialog`: shared native modal.
- `#sfiManufacturerTitle`: accessible dialog name, including selected spec.
- `.sfi-context-body [role=status]`, `ul`, retry button: load/empty/error/list regions.
- `.sfi-manufacturer-details`: detail-page body hook.
- `#sfiManufacturerStatus`, `#sfiManufacturerDetails`, `#sfiManufacturerRetry`:
  live status, allowlisted profile/list, retry action.
- `#sfiManufacturerBack`: safe search-context return link.
- `SFIManufacturerUI.associations(...).reset()` cancels/clears the current modal.
- `SFIManufacturerDirectory.client(...)`: no-cache public contract adapter.

Keep native `showModal`, accessible names, keyboard wrap, Escape/cancel handling,
focus restoration, live status regions and hidden retry states. Keep the distinction
between approved public relationships and individual product certification. Add any
final styling to existing OCS Sass components/tokens; preserve literal API text,
localization keys, themes and accessibility preferences.

## Isolated preview

Keep the normal site/backend on **localhost:4500 / localhost:8605**, using their
existing protected configuration and database. Do not migrate that database or
change private flags to demonstrate this feature.

The primary development frontend serves `feat/sfi-spec-manufacturer-integration`
on 4500 with `_config.yml,_config.phase2f-local.yml`. The compatible backend remains
on 8605: the protected database lacks the seven directory columns required by the
merged backend models. Its unavailable manufacturer state is expected until the
customer migration and directory activation are approved under Backend #69.
That primary database is never migrated or replaced by the isolated demo.

Use the merged backend's existing `scripts/prepare_directory_preview.py` with
`--synthetic --directory <new-folder-inside-protected-instance/sfi/qa>`.
Start its existing `scripts/manufacturer_local.py` with that new database/config
and `--port 8607`. See `Backend/docs/sfi-manufacturer-directory.md` for commands.
Do not store credentials/configuration or database files in this frontend checkout.

From this frontend checkout, with its normal Ruby bundle installed:

```sh
JEKYLL_ENV=development bundle exec jekyll serve \
  --host 127.0.0.1 --port 4100 --baseurl '' \
  --config _config.yml,_config.directory-preview.yml \
  --destination /tmp/sfi-directory-preview --disable-disk-cache --watch --force_polling
```

Port 4100 is used because the merged backend already allows that browser origin;
4501 is not in its fixed CORS list. Use **http://127.0.0.1:4100/sfi-specs/?q=1.1**
in a separate browser context/profile, distinct from the normal `localhost` site.
Public manufacturer requests need no test authentication. Test credentials stay
inside the new backend's protected instance storage.

`_config.directory-preview.yml` is development-only. The Jekyll guard refuses a
production build with its flag or the isolated port configured, missing explicit
opt-in, a different origin, or private application features enabled. The file and
scripts/tests/docs are excluded from static output. Production uses `_config.yml`
alone and contains no synthetic profiles, fixture API target or test configuration.

## Verification

```sh
JEKYLL_ENV=production bundle exec jekyll build --destination /tmp/sfi-production
SFI_BUILT_SITE=/tmp/sfi-production npm test
npm run test:styles -- /tmp/sfi-production
npm run test:redesign -- /tmp/sfi-production
```

Focused tests: `node --test scripts/test-sfi-manufacturer-directory.mjs`.
Live synthetic browser tests:

```sh
PLAYWRIGHT_MODULE=/path/to/playwright AXE_MODULE=/path/to/@axe-core/playwright \
CHROME_PATH=/path/to/chromium SFI_DIRECTORY_EVIDENCE=/private/evidence \
node scripts/test-sfi-directory-browser.cjs
```

The browser test uses real responses from 8607 and requests a page size of one at
the network boundary to exercise complete pagination. It does not mock directory
JSON. It requires the documented fresh synthetic fixture, not customer data.
It covers desktop/mobile, native keyboard focus, new tabs/direct refresh, optional
fields, neutral unknown/withheld responses, Spanish, theme preferences and scoped
axe scans. Unit tests additionally cover network/HTTP/503 failures, bounded
pagination, retry/loading, stale responses, public allowlists, unsafe URLs and HTML
injection. Existing production confidentiality and regression tests remain intact.

The older optional `bundle exec ruby scripts/test-sfi-sass.rb <site>` currently
rejects the pre-existing `:root:is([data-sfi-motion=...]) .sfi-site .sfi-loading`
selector. The Sass tree and that test are unchanged by this feature. Modern OCS
Sass compilation/scope checks above pass; do not remove or weaken the legacy test.

Finalization against main `951d3dfe7`: 250 regression tests passed with no failures
or skips; the production build, confidentiality scan (2,127 generated files),
current OCS Sass compilation/scope and redesign checks passed. Ten live synthetic
browser check groups passed, including public-field allowlists/no-store headers,
pagination, popup/detail navigation, neutral errors, accessibility and localization.
The optional Ruby Sass audit was reproduced against both pristine main and this
branch: both report the exact same reduced-motion selector failure. Compiled SFI
CSS matched pristine main before that audit failure; no Sass or audit files changed.

This demonstrates engineering with fictional data only. It is not customer
acceptance or real public manufacturer verification; Backend #69 remains open.
