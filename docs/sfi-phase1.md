# SFI specification search

The existing /sfi-specs/ Jekyll page and scoped SFI theme use the Flask
list/search/categories/stats API. Exact specification ranking, canonical
identities, categories and pagination are owned by the backend. Product-specific
recertification information is distinct from manufacturer retesting.

Only verified current official PDFs expose publication actions. Unavailable,
rejected or unconfirmed documents have no download/view action. Experimental
classification remains excluded from public search. Authorization is enforced
server-side; selecting a role in the browser cannot grant privileges.

The focused local catalog service never creates sample accounts. Use normal
password authentication and the explicitly authorized private configuration for
manufacturer administration. The former sample-manufacturer dashboard and role
selector are permanently removed.

Verification retains specification-number and keyword search, category filters,
canonical deduplication, pagination, empty/error/retry states, official-PDF rules,
keyboard controls and responsive layouts. See [current administrative operation](sfi-phase2b-document-imports.md)
and the paired backend's catalog guide for migrations, private imports, provenance
and approval/revalidation procedures. No deployment is authorized by these guides.
