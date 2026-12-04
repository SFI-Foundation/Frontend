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
  {% if site.sfi_record_management == true %}{% include sfi/manufacturer-navigation.html %}{% endif %}
  <header class="sfi-import-heading"><div><h1 id="importHeading" data-access-text="Import History">Import History</h1><p data-access-text="Your private document imports, saved reviews and results.">Your private document imports, saved reviews and results.</p></div></header>
  <p id="importMessage" role="status" aria-live="polite">Checking staff access…</p>
  <form id="importLogin" class="sfi-import-login" hidden><label>Staff user ID<input name="uid" autocomplete="username" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><button class="sfi-btn sfi-btn-primary" type="submit">Sign in</button></form>
  <div id="importWorkspace" hidden>
    <form id="importHistorySearch" class="sfi-import-history-filter"><label><span data-access-text="Search document names">Search document names</span><input id="importHistoryQuery" type="search" maxlength="200" autocomplete="off"></label><label><span data-access-text="Status">Status</span><select id="importHistoryStatus"><option value="">All statuses</option><option value="uploaded" data-access-text="Uploaded">Uploaded</option><option value="processing" data-access-text="Processing">Processing</option><option value="review" data-access-text="Needs review">Needs review</option><option value="committed" data-access-text="Imported">Imported</option><option value="failed" data-access-text="Processing failed">Processing failed</option><option value="cancelled" data-access-text="Cancelled">Cancelled</option><option value="discarded" data-access-text="Discarded">Discarded</option></select></label><button type="submit" class="sfi-btn sfi-btn-secondary">Search</button></form>
    <div class="sfi-import-table" role="region" aria-label="Import history" tabindex="0"><table class="sfi-import-history"><caption id="importHistoryCount">Import history</caption><thead><tr><th scope="col" data-access-text="Document / import date">Document / import date</th><th scope="col" data-access-text="Staff">Staff</th><th scope="col">Status</th><th scope="col" data-access-text="Created">Created</th><th scope="col" data-access-text="Linked">Linked</th><th scope="col" data-access-text="Updated">Updated</th><th scope="col" data-access-text="Unchanged">Unchanged</th><th scope="col" data-access-text="Flagged">Flagged</th><th scope="col" data-access-text="Review">Review</th></tr></thead><tbody id="importHistoryRows"></tbody></table></div><p id="importHistoryEmpty" hidden data-access-text="No imports match this search.">No imports match this search.</p><div class="sfi-import-history-pages"><button id="importHistoryPrevious" class="sfi-btn sfi-btn-outline" type="button">Previous</button><button id="importHistoryNext" class="sfi-btn sfi-btn-outline" type="button">Next</button></div>
  </div>
</section>
<script src="{{ '/_internal/manufacturer-imports.js' | relative_url }}" defer></script>
