---
layout: sfi
title: Manufacturer Dashboard
body_class: sfi-manufacturer-dashboard
permalink: /sfi-manufacturer-records/
sitemap: false
sfi_confidential: true
---
<div id="manufacturerRecords" translate="no" class="sfi-records notranslate">
  {% if site.sfi_record_management == true %}{% include sfi/manufacturer-navigation.html %}{% elsif site.sfi_manufacturer_accounts == true %}<nav id="manufacturerAccountSidebar" class="sfi-access-nav" aria-label="Manufacturer administration"></nav>{% endif %}
  <header class="sfi-records-heading"><h1 data-record-text="Manufacturer Dashboard">Manufacturer dashboard</h1><button type="button" class="sfi-btn sfi-btn-outline" id="recordsRefresh" data-record-text="Refresh">Refresh</button></header>
  <p id="recordsMessage" role="status" aria-live="polite">Checking staff access…</p>
  <form id="recordsLogin" hidden class="sfi-records-filters">
    <label><span data-record-text="Staff user ID">Staff user ID</span><input class="sfi__field" name="uid" autocomplete="username" required></label>
    <label><span data-record-text="Password">Password</span><input class="sfi__field" name="password" type="password" autocomplete="current-password" required></label>
    <button class="sfi-btn sfi-btn-primary" type="submit"><span data-record-text="Sign in">Sign in</span></button>
  </form>
  <div id="recordsContent" hidden>
    <dl id="recordsOverview" class="sfi-records-overview" aria-label="Record overview"></dl>
    <p id="recordsAsOf" class="sfi-records-summary"></p>
    <div class="sfi-records-workspace">
      <section class="sfi-records-models" aria-labelledby="recordsListHeading">
        <div class="sfi-records-section-heading"><h2 id="recordsListHeading" data-record-text="Product models">Product models</h2><button type="button" id="recordsClear" class="sfi-btn sfi-btn-outline"><span data-record-text="Clear filters">Clear filters</span></button></div>
        <div class="sfi-records-filters">
          <label><span data-record-text="Filter products by manufacturer">Filter products by manufacturer</span><select id="recordsManufacturer" class="sfi__field"><option value="" data-record-text="All manufacturers">All manufacturers</option></select></label>
          <label><span data-record-text="Specification program">Specification program</span><select id="recordsSpec" class="sfi__field"><option value="" data-record-text="All programs">All programs</option></select></label>
          <label><span data-record-text="Search products">Search products</span><input type="search" id="recordsSearch" class="sfi__field" placeholder="Model or description"></label>
          <label><span data-record-text="Expiration status">Expiration status</span><select id="recordsStatus" class="sfi__field"><option value="" data-record-text="All dates">All dates</option><option value="Expiring soon" data-record-text="Expiring soon">Expiring soon</option><option value="Expires today" data-record-text="Expires today">Expires today</option><option value="Elapsed" data-record-text="Elapsed">Elapsed</option><option value="Future date" data-record-text="Future date">Future date</option><option value="Unknown date" data-record-text="Unknown date">Unknown date</option></select></label>
        </div>
        <ul id="recordsModels" class="sfi-records-list" aria-label="Product models"></ul>
        <p id="recordsCount" role="status" class="sfi-records-summary"></p>
      </section>
      <section class="sfi-records-details" id="recordsDetail" aria-label="Selected product details"></section>
    </div>
    <div class="sfi-records-review-bar"><button type="button" id="recordsReviewAssociations" class="sfi-btn sfi-btn-outline" data-inspect="associations" hidden><span data-record-text="Review associations">Review associations</span> <span id="recordsUnlinkedCount"></span></button><span class="sfi-records-summary" data-record-text="Certification is not inferred. Unconfirmed values require review.">Certification is not inferred. Unconfirmed values require review.</span></div>
  </div>
<dialog id="recordsInspector" class="sfi-records-inspector" aria-labelledby="recordsInspectorHeading">
  <header><h2 id="recordsInspectorHeading" data-record-text="Record details">Record details</h2><button id="recordsInspectorClose" type="button" class="sfi-btn sfi-btn-outline" data-record-text="Close">Close</button></header>
  <div id="recordsInspectorTabs" class="sfi-records-detail-tabs" role="tablist" aria-label="Record details">
    <button type="button" id="recordTab-product" data-detail-tab="product" role="tab" aria-controls="recordPane-product" aria-selected="true" data-record-text="Product information">Product information</button>
    <button type="button" id="recordTab-sources" data-detail-tab="sources" role="tab" aria-controls="recordPane-sources" aria-selected="false" tabindex="-1" data-record-text="Sources and shared reports">Sources and shared reports</button>
    <button type="button" id="recordTab-reminders" data-detail-tab="reminders" role="tab" aria-controls="recordPane-reminders" aria-selected="false" tabindex="-1" data-record-text="Expiration details">Expiration details</button>
    <button type="button" id="recordTab-associations" data-detail-tab="associations" role="tab" aria-controls="recordPane-associations" aria-selected="false" tabindex="-1" data-record-text="Coverage review">Coverage review</button>
  </div>
  <section id="recordPane-product" role="tabpanel" aria-labelledby="recordTab-product"></section>
  <section id="recordPane-sources" role="tabpanel" aria-labelledby="recordTab-sources" hidden></section>
  <section id="recordPane-reminders" role="tabpanel" aria-labelledby="recordTab-reminders" hidden></section>
  <section id="recordPane-associations" role="tabpanel" aria-labelledby="recordTab-associations" hidden><div id="recordsUnlinked"></div></section>
</dialog>
</div>

<script src="{{ '/_internal/manufacturer-records.js' | relative_url }}" defer></script>
{% if site.sfi_record_management == true %}
<link rel="stylesheet" href="{{ '/_internal/record-management.css' | relative_url }}">
<script src="{{ '/_internal/record-management-i18n.js' | relative_url }}" defer></script>
<script src="{{ '/_internal/record-management.js' | relative_url }}" defer></script>
{% endif %}
