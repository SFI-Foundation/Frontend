# Phase 2A integration review

Historical conflict and test evidence. The former demonstration was removed in
Phase 2B; current operation is documented in [administrative imports](sfi-phase2b-document-imports.md).

## Branch and conflict evidence

Latest fetched frontend main is `f140040630c99bbe6b2e31073a4c709d05ffa72e`; backend main is `acb4a5098e72045666cd265377df9bb954c8f3c8`. Frontend `origin` is the personal fork; the actual #44 head is in the `sfi` remote (`SFI-Foundation/Frontend`). Backend `origin` is `SFI-Foundation/Backend`. Primary checkout edits, including unrelated backend feedback work, remain untouched.

Original #44 head: `b010cc80a2b2589bda286205b00941e62b3c1770`; original #50 head: `f493ff222f5ca11327ae69dde7f014e0a305b37e`. Local replayed board commits: frontend `b6528ee255da1f971ba46b68d54479fac89fb80a`, backend `5a9fc7dd15fe4b69295b54a0f49322c281d38820`. Initial Phase 2A commits: frontend `7c8b41909`, backend `b14fa15`.

`git merge-tree --write-tree sfi/main b010cc80a2b2589bda286205b00941e62b3c1770` reproduces exactly one content conflict: **index.md**. The old board patch inserted a Manufacturer Dashboard action immediately after the old Find Specifications anchor. Merged UI refresh #46 changed that same hero block: it retained Find Specifications, introduced Explore Programs, and added the quick-link row. Choosing the old block would erase approved homepage work. The local replay keeps the full current main homepage and inserts only the development/boolean-opt-in demo anchor. Phase 2A additionally inserts its separately gated local staff anchor.

`_sass/sfi/_main.scss` auto-merges: its home/contact import gains manufacturer styling, while current main's PDF viewer import remains; the removed account sidebar is not revived. Range-diff shows only current-main context and the homepage action adapted to the approved button text. The other board functionality and strict demo gate remain. Backend range-diff reports the replayed board patch identical to the original remote patch.

## Baseline reproduction

Two detached, clean checkouts were used: latest main at `/tmp/sfi-integration-main-frontend` and original Phase 2A at `/tmp/sfi-integration-phase2-baseline`. Both used installed locked dependencies and fresh production artifacts. Source tests run with `node --test --test-isolation=none`, including every independent `node:test` suite in `scripts/` and `tests/`; the two argument-taking Flask bridges run separately. `SFI_BUILT_SITE` supplies the artifact tests, so none are silently skipped.

| Checkout | Tests | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: | ---: |
| Main, before repairs | 154 | 125 | 29 | 0 |
| Phase 2A, before repairs | 161 | 132 | 29 | 0 |
| Phase 2A, repaired | 162 | 162 | 0 | 0 |

All 29 failing test names are identical across the clean baselines. The previously reported 28 are individually reviewed below. An additional signup-alias failure appears when discovering the complete suite. No Phase 2A application regression was found among these failures. All fixes below correct obsolete test contracts or harnesses; the approved UI implementation remains intact. No test was deleted or newly skipped. One meaningful current Settings interaction test was added.

## Individual review of the reported 28 failures

Expected/observed columns describe the original failing assertion or setup. “On main” comes from the independent clean baseline. The last column states the cause and correction, including where current behavior intentionally differs.

| # | Original test and file | Original expectation | Observed before repair | On main | Root cause and correction |
| ---: | --- | --- | --- | --- | --- |
| 1 | `scripts/test-sfi-account-menu.mjs` — English/Spanish labels change while user content is excluded from translation | Spanish menu labels while identity stays unchanged | ENOENT for removed i18next vendor file | Yes | Translation moved to OpenCS/provider; obsolete loader. Test: real engine language dispatch, translatable menu keys and protected identity marker. |
| 2 | `scripts/test-sfi-profile.mjs` — login requires a working authentication cookie and signup requires eight characters | Unverified cookie keeps profile hidden; short password rejected | classList.remove is missing in the test DOM | Yes | Production uses sfi__hidden classes instead of inline display. Test harness: initialize and track actual classes; keep cookie verification and password-length assertions. |
| 3 | `scripts/test-sfi-profile.mjs` — signup reports failed automatic login; failed logout leaves profile visible | Failed logout leaves profile visible; signup login error remains actionable | Inline display is undefined instead of block | Yes | Visibility is class-based. Test harness/assertions: profile class remains visible; retain both failure-message assertions. |
| 4 | `scripts/test-sfi-preference-sync.mjs` — server preferences override guests; logout restores guest values without account leakage | Account language es/accent red override guest blue; logout restores guest values | Removed language/accent fields are undefined | Yes | Theme/language retired from SFI account schema. Test: retained density/contentWidth override, revisioned PATCH, unchanged guest storage and logout isolation; legacy keys may be received but are discarded. |
| 5 | `scripts/test-sfi-preference-sync.mjs` — failed initial account save retries revision zero without losing the edit | Theme dark survives failed PATCH and retry | Removed theme field is undefined; edit no longer represents an account preference | Yes | Theme moved to OpenCS. Test: density edit, revision-zero retry, error notice and recreation after a second failure. |
| 6 | `scripts/test-sfi-preference-sync.mjs` — late account responses cannot reapply settings after logout | Late account language cannot replace guest en | Guest language is undefined | Yes | Language is outside the SFI store. Test: late density/contentWidth response leaves guest defaults and guest state intact. |
| 7 | `scripts/test-sfi-preference-sync.mjs` — shared localization updates nested and dynamic UI while protecting user content | SFI dictionary translates nested/dynamic text, options, alt and dates | ENOENT for removed i18next vendor file | Yes | Provider now handles page translation; English helper remains. Test: real provider selection/change events and cookies, preserved content/option values/date identity, reversible default language and safe English fallback. No fabricated provider output. |
| 8 | `scripts/test-sfi-preference-sync.mjs` — a previous account save cannot block the next account saving | First theme PATCH remains pending while next account saves its accent | Retired theme produces no pending save; releaseFirst is undefined | Yes | Fixture edits retired fields. Test: pending first density save cannot block second contentWidth save or reapply first-account values. |
| 9 | `scripts/test-sfi-preference-sync.mjs` — guests retain local persistence when the account service is unavailable | Offline guest theme/language stored locally | Stored theme/language undefined | Yes | Those keys no longer belong to SFI preferences. Test: retained density/contentWidth persist during offlineGuest with editing enabled. |
| 10 | `scripts/test-sfi-preference-sync.mjs` — guest saves persist without a passive global status wrapper | Guest theme/language saved without status wrapper | Stored theme/language undefined | Yes | Fixture edits retired fields. Test: retained density/contentWidth persist; homepage wrapper remains absent after updates/events. |
| 11 | `scripts/test-sfi-settings.mjs` — default preferences are complete, non-sensitive and browser-local | SFI theme system/language en defaults | Retired theme/language undefined | Yes | Schema intentionally delegates those fields. Test: retained defaults, retired fields absent, no implicit OpenCS storage, and sensitive-key exclusion. |
| 12 | `scripts/test-sfi-settings.mjs` — light/dark themes and OS changes preserve an explicit selection | SFI matchMedia listener switches system theme; explicit overrides win | No SFI color-scheme listener exists | Yes | OpenCS preset engine replaced old automatic SFI theme ownership. Test: actual Light/Midnight tokens survive SFI updates until engine reset; remove assumptions about a retired OS-switch contract. |
| 13 | `scripts/test-sfi-settings.mjs` — all seven accents update static shared tokens and have white-text AA contrast | Seven SFI accents set tokens and contrast with white | SFIPreferences.ACCENTS is undefined | Yes | OpenCS presets use their own page/text/accent pairs. Test: every current preset applies actual accent token and meets independent AA accent/background contrast; full preset/seasonal contrast suite remains enabled. |
| 14 | `scripts/test-sfi-settings.mjs` — theme and accessibility survive storage reload | SFI dark plus accessibility persist; inline fontSize is 125% | Retired theme undefined; font size is now CSS-driven | Yes | Theme ownership and text-size application changed. Test: retained density/accessibility reload, data-sfi-text-size, enhanced-focus attribute and Sass extra-large 125% mapping. |
| 15 | `scripts/test-sfi-settings.mjs` — schema rejects unknown keys, identity, prototype pollution and wrong types | Invalid theme throws along with invalid active fields | Retired theme is discarded without throwing | Yes | Backwards-compatible retirement is intentional. Test: invalid active density/types and identity/prototype payloads still throw; explicitly assert retired keys are dropped. |
| 16 | `scripts/test-sfi-settings.mjs` — invalid imports are atomic and credentials/roles cannot enter the store | Dark theme remains unchanged after invalid imports | Theme undefined before atomicity assertion | Yes | Atomicity fixture uses retired state. Test: active density survives every invalid import; retain role/token/size/version rejection and valid import checks. |
| 17 | `scripts/test-sfi-settings.mjs` — malformed stored JSON and invalid schema recover to safe defaults | Invalid accent recovers to red with recovered flag | Accent undefined; retired accent is not invalid active schema | Yes | Accent removed from active schema. Test: malformed JSON and invalid active density recover to comfortable with recovered flag. |
| 18 | `scripts/test-sfi-settings.mjs` — blocked storage preserves in-memory settings and reports failure | Dark in-memory theme; clear restores system | Retired theme undefined | Yes | Fixture edits retired state. Test: density changes in memory despite blocked storage; storageOK false; clear restores comfortable. |
| 19 | `scripts/test-sfi-settings.mjs` — resets touch only preferences and remembered filters | Reset theme restores system without touching other storage | Unsupported preference for reset(theme) | Yes | Reset accepts active schema keys only. Test: reset density, retain opt-in filters, clear SFI preferences only, and preserve session/gear entries. |
| 20 | `scripts/test-sfi-settings.mjs` — cross-tab updates apply and invalid updates cannot replace valid state | Theme storage event applies dark, invalid event ignored, removal restores system | Retired theme undefined | Yes | Storage event fixture uses retired state. Test: active density storage event, invalid-event retention and removal default. |
| 21 | `scripts/test-sfi-settings.mjs` — language switches immediately, locale formats numbers and missing keys fall back | SFI dictionaries switch es/ja and locale number formats | ENOENT for removed i18next vendor file | Yes | OpenCS handles language; helper intentionally formats English source. Test: actual es/ja/default provider dispatch, current English number formatting, interpolation and unknown-key fallback. |
| 22 | `scripts/test-sfi-settings.mjs` — English/Spanish dictionaries have identical nonempty keys and all static new text has translations | Bundled en/es dictionaries cover static labels | ENOENT for removed i18next vendor file | Yes | Local translation dictionaries are retired. Test: supported OpenCS language registry, all retained label fallbacks, canonical interpolation, and layout loads engine without retired vendor/dictionaries. |
| 23 | `scripts/test-sfi-settings.mjs` — settings controls save, settings search filters categories, guest account shows sign-in | Old theme select saves; settings search and guest account work | ENOENT; old pref-theme also no longer exists | Yes | Merged theme picker replaces old select. Test: active density control, category search, empty state, labels and guest sign-in. Added separate real theme/language picker persistence test. |
| 24 | `scripts/test-sfi-settings.mjs` — authenticated account values are rendered as text and read via credentialed no-store GET | Authenticated identity is escaped and account read uses credentials/no-store | ENOENT before account assertions | Yes | Obsolete test-only localization setup. Test: load current English helper; retain URL/method/credentials/cache, XSS escaping, role and no personal-data search indexing assertions. |
| 25 | `scripts/test-sfi-settings.mjs` — saved account status is absent while explicit confirmations and errors remain | Saved wrapper absent, reset confirmation visible, errors actionable | ENOENT before status assertions | Yes | Obsolete test-only localization setup and retired language update. Test: current helper and active preference event; preserve reset confirmation/error/ready-state assertions. |
| 26 | `scripts/test-sfi-settings.mjs` — blocked-storage warning and authenticated status survive live translation | Dictionary translates storage warning; empty account status remains empty | ENOENT for removed vendor | Yes | Provider owns translation; original status must remain accurate. Test: blocked-storage warning and empty authenticated status persist through live retained-preference updates. |
| 27 | `scripts/test-sfi-spec-search.mjs` — accessible API search, category overlap, clear, pagination and labels | First result PDF is an anchor with noopener noreferrer | querySelector(a) is null | Yes | Approved PDF action now opens an in-page viewer button. Test: button type, exact spec ID and official source URL; retain canonical/category/pagination/focus/ARIA assertions. Browser checks original-link protection in modal. |
| 28 | `scripts/test-sfi-spec-search.mjs` — search preferences control page size, safe highlights and metadata without changing ranking or PDF authorization | Exactly one approved PDF anchor; rejected PDF has none | Zero anchors instead of one | Yes | PDF viewer replaced anchors with buttons. Test: exactly one viewer trigger, explicit absence on rejected card, and no action for unsafe/outdated URLs; retain ranking/page-size/highlight/metadata checks. |

## Additional failures found by complete discovery

- `scripts/test-sfi-account-routes.mjs` — **signup alias selects the existing Create Account tab without changing authentication**: expected inline block/none styles; the mock lacked classList.remove and the actual page uses sfi__hidden. Reproduced on main. The shared DOM now initializes real source classes and tracks add/remove/toggle/contains. Assertions require register visible, login hidden and auth form visible.
- `scripts/test-sfi-integration.mjs` — real login/profile/quiz/role bridge: same missing class API/inline-display assumptions, reproduced against main's production artifact. Uses actual class visibility now. Repaired bridge: **7 passed**, including its six imported profile checks and one complete persistence flow over a live Unix HTTP socket.
- `scripts/test-sfi-gear-sass.mjs`: old scope assertion rejected approved html text-size selectors and the OpenCS bridge. Reproduced on main. Allow only the four explicit root text-size values and the specific html.user-theme-active bridge that still targets .sfi-site. Other global selectors remain rejected. Repaired compilation: **34 imports**, quiz/admin stylesheet and presentation checks passed.
- `scripts/test-sfi-board-review-browser.cjs`: the optional browser walkthrough also assumed old popup PDF anchors. It now requires the viewer button/dialog, official bytes from the proxy, safe original link, and absence of actions for unapproved PDFs.

## Remaining unrelated blocker

The full Sass architecture audit fails on both main and Phase 2A because `_sass/sfi/components/_chatbot.scss` is unused. Reproduction: `bundle exec ruby scripts/test-sfi-sass.rb /tmp/sfi-integration-main-production` from the clean main checkout. Output: `FAIL: Unused SFI partials: .../_sass/sfi/components/_chatbot.scss`. It is not imported simply to silence an architecture assertion: that could change approved presentation. It is not excluded from the audit. The homepage/photography/redesign check independently confirms the actual shipped CSS matches the compiled entry. This known issue was also recorded in merged UI refresh #46.

## Verification commands

From the frontend checkout:

```bash
SFI_BUILT_SITE=/tmp/sfi-integration-production npm test
npm run test:redesign -- /tmp/sfi-integration-production
npm run test:styles -- /tmp/sfi-integration-production
node scripts/test-sfi-api-config.mjs /tmp/sfi-integration-production
python3 scripts/test-sfi-paths.py /tmp/sfi-integration-production
bundle exec ruby scripts/test-sfi-import-gates.rb
python -m unittest discover -s tests -q
node scripts/test-sfi-integration.mjs PYTHON BACKEND /tmp/sfi-integration-production
node scripts/test-sfi-gear-integration.mjs PYTHON BACKEND
```

Frontend Python conversion/entrypoint checks: **6 passed**. Gear bridge: **1 passed**. API/config checks passed; **15 pages and 584 internal targets** passed. Fresh production and flag-off development builds passed. Homepage redesign checks preserve all six original labels/descriptions/photos/destinations and all 13 public photographic placements. Backend discovery: **99 run, 96 passed, 3 optional disposable-MySQL checks skipped** because SFI_QA_MYSQL_URI is unset. No new skip was introduced.

Raw test output, database snapshots, logs, credentials, source documents and private reconciliation remain outside Git. No private browser screenshot or trace is captured.
