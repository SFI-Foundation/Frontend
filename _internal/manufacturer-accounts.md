---
layout: sfi
title: Manufacturer Accounts
permalink: /sfi-manufacturer-accounts/
sitemap: false
sfi_confidential: true
sfi_manufacturer_access: true
---
<section id="manufacturerAccess" class="sfi-access" data-view="staff" aria-labelledby="accessHeading">
  {% if site.sfi_record_management == true %}{% include sfi/manufacturer-navigation.html %}{% endif %}
  <header class="sfi-access-heading"><h1 id="accessHeading" data-access-text="Manufacturer Accounts">Manufacturer Accounts</h1></header>
  {% if site.sfi_record_management == true %}
  <section id="manufacturerManagement" class="sfi-management-section sfi-records" aria-labelledby="manufacturerManagementHeading">
    <h2 id="manufacturerManagementHeading" data-access-text="Manufacturer Management">Manufacturer Management</h2>
    <div id="manufacturerManagementContent"></div>
  </section>
  {% endif %}
  <section id="accountRequestsPanel" aria-labelledby="accessRequestsHeading"><h2 id="accessRequestsHeading" data-access-text="Account Access Requests">Account Access Requests</h2>
  <p id="accessMessage" role="status" aria-live="polite" data-access-text="Checking access…">Checking access…</p>
  <div id="accessGate" hidden><p data-access-text="Authorized SFI staff access is required.">Authorized SFI staff access is required.</p><a class="sfi-btn sfi-btn-primary" href="{{ '/login/' | relative_url }}" data-access-text="Sign In">Sign In</a></div>
  <button id="accessRetry" type="button" class="sfi-btn sfi-btn-outline" data-access-text="Refresh">Refresh</button>
  <div id="accessContent" hidden>
    <form id="accessSearch" class="sfi-access-filters"><label><span data-access-text="Search accounts">Search accounts</span><input id="accessQuery" type="search" maxlength="200" autocomplete="off" data-no-translate></label>
      <label><span data-access-text="Status">Status</span><select id="accessFilter"><option value="" data-access-text="All statuses">All statuses</option><option value="pending" data-access-text="Pending">Pending</option><option value="approved" data-access-text="Approved">Approved</option><option value="rejected" data-access-text="Rejected">Rejected</option><option value="revoked" data-access-text="Revoked">Revoked</option></select></label>
      <button class="sfi-btn sfi-btn-primary" type="submit" data-access-text="Search">Search</button></form>
    <p id="accessCount" role="status"></p>
    <div id="accessColumns" class="sfi-access-columns"><section aria-label="Manufacturer account results" data-access-aria="Manufacturer account results"><ul id="accessResults" class="sfi-access-list"></ul><p id="accessEmpty" hidden data-access-text="No manufacturer access requests yet">No manufacturer access requests yet</p>
      <div class="sfi-access-actions"><button id="accessPrevious" type="button" class="sfi-btn sfi-btn-outline" data-access-text="Previous" disabled>Previous</button><button id="accessNext" type="button" class="sfi-btn sfi-btn-outline" data-access-text="Next" disabled>Next</button></div></section>
      <section id="accessDetail" class="sfi-access-card" aria-label="Account review" data-access-aria="Account review" tabindex="-1" hidden></section></div>
  </div>
  </section>
</section>
{% if site.sfi_record_management == true %}
<link rel="stylesheet" href="{{ '/_internal/record-management.css' | relative_url }}">
<script src="{{ '/_internal/record-management-i18n.js' | relative_url }}" defer></script>
<script src="{{ '/_internal/record-management.js' | relative_url }}" defer></script>
{% endif %}
