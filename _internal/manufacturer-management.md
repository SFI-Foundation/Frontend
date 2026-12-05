---
layout: sfi
title: Manufacturer Management
permalink: /sfi-manufacturer-management/
sitemap: false
sfi_confidential: true
---
<section class="sfi-manufacturer-hub" aria-labelledby="managementHeading">
  <header class="sfi-hub-banner">
    {% include sfi/photograph.html key="services-banner" caption=false decorative=true sizes="(max-width: 600px) 100vw, 1100px" %}
    <div><h1 id="managementHeading" data-access-text="Manufacturer Management">Manufacturer Management</h1><p data-access-text="Records, access, and document review">Records, access, and document review</p></div>
  </header>
  <div class="sfi-hub-grid">
    <a class="sfi-hub-card" href="{{ '/sfi-manufacturer-records/' | relative_url }}" aria-labelledby="workspace-dashboard">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 17v-4m5 4V7m5 10v-7"/></svg>
      <h2 id="workspace-dashboard" data-access-text="Manufacturer Dashboard">Manufacturer Dashboard</h2><p data-access-text="View product models, tests, and expiration status.">View product models, tests, and expiration status.</p><span class="ocs__btn accent fill" data-access-text="Open workspace">Open workspace</span>
    </a>
    <a class="sfi-hub-card" href="{{ '/sfi-manufacturer-accounts/' | relative_url }}" aria-labelledby="workspace-accounts">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3m2-16a3 3 0 0 1 0 6m1 3a5 5 0 0 1 3 4v3"/></svg>
      <h2 id="workspace-accounts" data-access-text="Manufacturer Accounts">Manufacturer Accounts</h2><p data-access-text="Manage organizations and account access.">Manage organizations and account access.</p><span class="ocs__btn accent fill" data-access-text="Open workspace">Open workspace</span>
    </a>
    <a class="sfi-hub-card" href="{{ '/sfi-import-records/' | relative_url }}" aria-labelledby="workspace-imports">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M14 2H5v20h14V7zM14 2v5h5m-7 11V10m-4 4 4-4 4 4"/></svg>
      <h2 id="workspace-imports" data-access-text="Import Records">Import Records</h2><p data-access-text="Upload and review manufacturer documentation.">Upload and review manufacturer documentation.</p><span class="ocs__btn accent fill" data-access-text="Open workspace">Open workspace</span>
    </a>
    <a class="sfi-hub-card" href="{{ '/sfi-import-history/' | relative_url }}" aria-labelledby="workspace-history">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/></svg>
      <h2 id="workspace-history" data-access-text="Import History">Import History</h2><p data-access-text="View completed and pending imports.">View completed and pending imports.</p><span class="ocs__btn accent fill" data-access-text="Open workspace">Open workspace</span>
    </a>
    {% if site.sfi_expiration_reminders == true %}
    <a class="sfi-hub-card" href="{{ '/sfi-expiration-management/' | relative_url }}" aria-labelledby="workspace-expiration">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4m8-4v4m-9 8h3m4 0h3"/></svg>
      <h2 id="workspace-expiration" data-access-text="Expiration Management">Expiration Management</h2><p data-access-text="Review report dates and reminder plans.">Review report dates and reminder plans.</p><span class="ocs__btn accent fill" data-access-text="Open workspace">Open workspace</span>
    </a>
    {% endif %}
  </div>
</section>
