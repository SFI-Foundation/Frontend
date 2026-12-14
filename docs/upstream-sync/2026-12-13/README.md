# SFI UI polish and selective Pages sync — 2026-12-13

SFI base: `b744ed2fbe6f6a441e36c03b15c35c2498bf988e`.
Pages upstream: `Open-Coding-Society/pages`, audited through
`7e3362bdc52330396458911bc2a5db901a3f2868`.
Previous audit: `fcb48d146cafa2a468578ce92b47b4d6eaebfbe3`.

This continues the repository's selective synchronization approach. It does
not merge all upstream ancestry or replace the SFI application with the OCS
template. The [inventory](classification.tsv) records all 1,657 paths touched
by the 548 newly reachable upstream commits, including intermediate changes.
One path is imported, 297 already match the endpoint, 66 have no net change,
and 1,293 retain the SFI version or absence. File decisions are based on the
path inventory, endpoint blobs and compatibility with the retained SFI app;
this is not a claim that every classroom feature was functionally tested.
An absent blob in the inventory is shown as `-`.

## Resulting UI

- Header and homepage cards use smaller, consistent corner radii, lighter
  borders and token-based shadows, including when a racing theme is active.
- Signed-in account buttons use the same outlined treatment as other header
  controls. The expanded mobile menu separates account access from page links.
- The mobile toggle changes from a hamburger to a close icon. Existing
  Escape/focus behavior, labels and automatic width measurement remain intact.
- Single-column cards release reserved title/description height and reduce
  padding. Desktop cards keep aligned actions. Hover actions retain readable
  theme text rather than assuming the page background is a contrast color.

The six existing homepage destinations, hero copy, photography, role-aware
card behavior, theme preferences and reduced-motion support are retained.
No duplicate hero buttons or quick links are added.

## Upstream import

`_includes/mermaid.html` now loads Mermaid only when the page has a diagram,
as in upstream commit `a58116eb7`. It also uses the upstream resolved theme
colors for diagram backgrounds, clusters and edges. SFI's runtime layout does
not include this legacy helper; retained legacy pages benefit from the fix.
Three regression cases cover ordinary pages, fenced diagrams and existing
Mermaid elements, including rendering after the script's load event.

OCS classroom content, project moves, account systems, service-worker/push
features, deployment automation and setup-tool changes remain outside this
sync. SFI configuration, dependencies, authentication and API contracts are
unchanged. The new PR workflow validates the proposed frontend on Linux and
has read-only repository permissions; it does not deploy.

## Validation

- `npm test`: 233 cases; 228 pass, four optional artifact checks skip, and the
  existing Jekyll search-template case cannot run in this Windows environment.
  Ruby is absent initially; a workspace-local Ruby install also requires MSYS2
  for native gem dependencies. No system runtime or dependency files changed.
- Actual SFI Sass entry compiles successfully with all 41 imports.
- Local Chromium preview: 17 passing states. Proposed widths are 320, 390,
  768, 1024 and 1440 px, with classic light/English, classic dark/Spanish and
  NASCAR dark/English. Checks cover six cards, overflow, keyboard outlines,
  mobile open/close icons and Escape returning focus. Zero page errors.
- Before/after desktop and mobile PNGs and the browser JSON report are supplied
  as task deliverables. They use the actual SFI templates rendered by LiquidJS
  and compiled Sass, with guest API responses stubbed. This preview is not a
  complete Jekyll build or a live backend integration test. The GitHub connector
  supports text commits, so those binary screenshots are not committed here.
- `git diff --check` passes.

`.github/workflows/sfi-pr-checks.yml` runs a production Jekyll build, the source
and artifact checks, scoped Sass checks and redesign verification on Ubuntu.
Its check result is the authoritative full-build result for this PR. No
production deployment or change to the existing deployment workflow is made.
