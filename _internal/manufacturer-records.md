---
layout: sfi
title: Confidential Manufacturer Records
body_class: sfi-manufacturer-dashboard
permalink: /sfi-manufacturer-records/
sitemap: false
sfi_confidential: true
---
<div id="manufacturerRecords" translate="no" class="sfi-demo sfi-records notranslate">
  <header class="sfi-demo-heading"><h1>Manufacturer records</h1><a id="recordsImportLink" class="sfi-btn sfi-btn-primary" href="{{ '/sfi-import-records/' | relative_url }}" hidden>Import Records</a><button type="button" class="sfi-btn sfi-btn-outline" id="recordsRefresh">Refresh</button></header>
  <p class="sfi-demo-notice">Confidential local staff preview · Expiration reminders are previews only. Nothing is sent or scheduled. Records stay in their source language.</p>
  <p id="recordsMessage" role="status" aria-live="polite">Checking staff access…</p>
  <form id="recordsLogin" hidden class="sfi-demo-filters">
    <label>Staff user ID<input class="sfi__field" name="uid" autocomplete="username" required></label>
    <label>Password<input class="sfi__field" name="password" type="password" autocomplete="current-password" required></label>
    <button class="sfi-btn sfi-btn-primary" type="submit">Sign in</button>
  </form>
  <div id="recordsContent" hidden>
    <dl id="recordsOverview" class="sfi-records-overview" aria-label="Record overview"></dl>
    <p id="recordsAsOf" class="sfi-demo-summary"></p>
    <div class="sfi-demo-workspace">
      <section class="sfi-demo-models" aria-labelledby="recordsListHeading">
        <div class="sfi-demo-section-heading"><h2 id="recordsListHeading">Product models</h2><button type="button" id="recordsClear" class="sfi-btn sfi-btn-outline">Clear filters</button></div>
        <div class="sfi-demo-filters">
          <label>Manufacturer<select id="recordsManufacturer" class="sfi__field"><option value="">All manufacturers</option></select></label>
          <label>Specification program<select id="recordsSpec" class="sfi__field"><option value="">All programs</option></select></label>
          <label>Search products<input type="search" id="recordsSearch" class="sfi__field" placeholder="Model or description"></label>
          <label>Expiration status<select id="recordsStatus" class="sfi__field"><option value="">All dates</option><option>Expiring soon</option><option>Expires today</option><option>Elapsed</option><option>Future date</option><option>Unknown date</option></select></label>
        </div>
        <ul id="recordsModels" class="sfi-demo-list" aria-label="Product models"></ul>
        <p id="recordsCount" role="status" class="sfi-demo-summary"></p>
      </section>
      <section class="sfi-demo-details" id="recordsDetail" aria-label="Selected product details"></section>
    </div>
    <details class="sfi-demo-disclosure"><summary>Associations needing review <span id="recordsUnlinkedCount"></span></summary><div id="recordsUnlinked"></div></details>
    <details class="sfi-demo-disclosure"><summary>About these dates and records</summary><p>Report presence does not establish a passed test, certification, or complete required testing. Product identifiers, program enrollment, test requirements, two-digit years, and material-only coverage await confirmation. Manufacturer retesting is separate from a racer's item recertification.</p><p>Reminder dates use two calendar months (clamped at month end), 14 calendar days, and the expiration date. Each shared report lists its affected models.</p></details>
  </div>
</div>
<script src="{{ '/_internal/manufacturer-records.js' | relative_url }}" defer></script>
