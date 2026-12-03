# SFI website verification

Current verification covers the approved homepage, public specification search,
PDF publication rules, account/profile/preferences navigation, and authenticated
manufacturer administration. The old interactive manufacturer sample and role
selector are removed; previous demonstration startup commands no longer apply.

Run the complete Node suite with SFI_BUILT_SITE pointing to a fresh production
build, the Python conversion tests, scoped Sass and photography checks, and
scripts/test-sfi-import-gates.rb. The real profile and gear bridge suites create
synthetic accounts only in isolated temporary databases.

Use [administrative operation](sfi-phase2b-document-imports.md) for the current
local preview. All private records, browser captures and logs remain outside Git.
