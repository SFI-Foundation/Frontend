---
layout: sfi
title: Manufacturer Import History
body_class: sfi-import-page
permalink: /sfi-import-history/
sitemap: false
sfi_confidential: true
sfi_document_imports: true
---
<section id="sfiImports" class="sfi-import" data-mode="history" aria-labelledby="importHeading">
  <header class="sfi-import-heading"><div><a class="sfi-import-back" href="{{ '/sfi-manufacturer-records/' | relative_url }}">← Manufacturer dashboard</a><h1 id="importHeading">Import history</h1><p>Your private document imports, saved reviews and results.</p></div><a class="sfi-btn sfi-btn-primary" href="{{ '/sfi-import-records/' | relative_url }}">Import records</a></header>
  <p id="importMessage" role="status" aria-live="polite">Checking staff access…</p>
  <form id="importLogin" class="sfi-import-login" hidden><label>Staff user ID<input name="uid" autocomplete="username" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><button class="sfi-btn sfi-btn-primary" type="submit">Sign in</button></form>
  <div id="importWorkspace" hidden>
    <form id="importHistorySearch" class="sfi-import-history-filter"><label>Search document names<input id="importHistoryQuery" type="search" maxlength="200" autocomplete="off"></label><label>Status<select id="importHistoryStatus"><option value="">All statuses</option><option value="uploaded">Uploaded</option><option value="processing">Processing</option><option value="review">Needs review</option><option value="committed">Imported</option><option value="failed">Processing failed</option><option value="cancelled">Cancelled</option><option value="discarded">Discarded</option></select></label><button type="submit" class="sfi-btn sfi-btn-secondary">Search</button></form>
    <div class="sfi-import-table" role="region" aria-label="Import history" tabindex="0"><table class="sfi-import-history"><caption id="importHistoryCount">Import history</caption><thead><tr><th scope="col">Document / import date</th><th scope="col">Staff</th><th scope="col">Status</th><th scope="col">Created</th><th scope="col">Linked</th><th scope="col">Updated</th><th scope="col">Unchanged</th><th scope="col">Flagged</th><th scope="col">Review</th></tr></thead><tbody id="importHistoryRows"></tbody></table></div><p id="importHistoryEmpty" hidden>No imports match this search.</p><div class="sfi-import-history-pages"><button id="importHistoryPrevious" class="sfi-btn sfi-btn-outline" type="button">Previous</button><button id="importHistoryNext" class="sfi-btn sfi-btn-outline" type="button">Next</button></div>
  </div>
</section>
<script src="{{ '/_internal/manufacturer-imports.js' | relative_url }}" defer></script>
