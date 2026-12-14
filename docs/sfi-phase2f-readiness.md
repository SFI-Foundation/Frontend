# Phase 2F integration review

The review branches start from the merged Phase 2E frontend and backend. Client
reports, record-level evidence, screenshots, database copies and account-specific
configuration belong in private storage outside either repository.

## Repeatable verification

Build the production site with the frontend's own Gemfile before running artifact
checks. Explicit paths prevent another worktree's inherited Bundler configuration
from selecting the wrong dependencies.

```sh
BUNDLE_GEMFILE="$PWD/Gemfile" JEKYLL_ENV=production bundle exec jekyll build \
  --config _config.yml --destination /tmp/sfi-readiness-production --disable-disk-cache
SFI_BUILT_SITE=/tmp/sfi-readiness-production npm test
BUNDLE_GEMFILE="$PWD/Gemfile" bundle exec ruby scripts/test-sfi-sass.rb /tmp/sfi-readiness-production
ruby scripts/test-sfi-import-gates.rb
BUNDLE_GEMFILE="$PWD/Gemfile" bundle exec ruby scripts/test-sfi-preview-watcher.rb
python -m unittest discover -s tests -p 'test*.py'
```

Use the project Python environment with its declared document-conversion and
entrypoint dependencies installed. The Sass check intentionally targets the public
production build: private previews also load the authorized manufacturer stylesheet.
The Node build-dependent checks must run with `SFI_BUILT_SITE` set; an unset value
skips four artifact checks.

Run backend SQLite, explicit disposable MySQL, profile/settings, configuration and
rendered-client Flask integration suites as documented in the backend and existing
phase verification guides. Never point mutation tests at an approved preview or
production database. MySQL test schemas must be disposable and removed afterwards.

## Paired private preview

The managed preview adapter supports `phase2f` alongside the previous phases. Its
private database and local configuration are supplied separately; startup does not
seed accounts or rewrite business data. Stop is safe when neither service is running.
Inspect status and the actual command, working directory, configuration, API target
and database after selecting a worktree.

From the Frontend checkout, with its Backend sibling and dependencies installed:

```sh
make manufacturer-preview-status
make manufacturer-preview
# After a launcher/configuration change:
make manufacturer-preview-restart
# Stop only the managed pair:
make manufacturer-preview-stop
```

Provision `Backend/instance/sfi/databases/manufacturer-preview.db` and
`Backend/instance/sfi/config/local-preview.json` through the existing private
setup first. For an existing storage root elsewhere, export
`SFI_PRIVATE_DATA_DIR=/absolute/private/storage` for every command. Override
`MANUFACTURER_PREVIEW_BACKEND=/absolute/path/to/Backend` and
`MANUFACTURER_PREVIEW_WORKSPACE=/absolute/path/to/workspace` when needed.
These commands delegate to the existing phase2f paired launcher; ordinary
`make jekyll-serve` continues to serve the public configuration.

Open <http://localhost:4500/sfi-manufacturer-management/> for the five workspace
cards. `/sfi-manufacturer-records/` is the dashboard reached from the first card.
A 404 at either address usually means the frontend started without
`_config.yml,_config.phase2f-local.yml` in development mode. A missing menu link
after the page loads can mean the public backend (`main.py`) is running instead
of `scripts/manufacturer_local.py`, or the signed-in account is not configured
staff. Confirm the selected private database and API, sign in again, and check
the profile's server-verified `manufacturer_access.staff` flag. An Admin label
alone does not establish this allowlist. Keep the private opt-in disabled in
production and keep database/account configuration outside Git.

The Phase 2F development configuration uses bounded forced polling to reduce CPU
consumption in large WSL checkouts. Native/default watchers and production builds
retain their existing behavior. Verify watching by changing and restoring a private
source file and checking both served versions; a successful initial build is not
proof of regeneration.

## Isolated browser workflows

The backend browser-fixture utility accepts `--synthetic --directory <new-empty-private-dir>`.
It creates synthetic manufacturers and accounts in a disposable database and listens
on the dedicated test API port. It never depends on a removed staff credential file.
The browser scripts assert the disposable configuration and route their own isolated
contexts to that API. They must never import an actual Admin session.

Responsive assertions wait for two animation frames after changing viewport size,
allowing the existing ResizeObserver navigation behavior to settle before measuring.
This avoids a false overflow failure during a browser resize without changing the UI.

A client-review sign-off is separate from approval to expose confidential features
in production. Default-off publication gates, source-document approval, staff UID
allowlisting and disabled live notification delivery remain in force.
