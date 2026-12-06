---
layout: sfi
title: My Manufacturer
permalink: /sfi-my-manufacturer/
sitemap: false
sfi_confidential: true
sfi_manufacturer_access: true
sfi_expiration: true
---
<section id="manufacturerAccess" class="sfi-access" data-view="portal" aria-labelledby="accessHeading">
  <header class="sfi-access-heading"><h1 id="accessHeading" data-access-text="My Manufacturer">My Manufacturer</h1><label><span data-access-text="Language">Language</span><select id="accessLanguage"><option value="en">English</option><option value="es">Español</option></select></label></header>
  <nav id="accessSidebar" class="sfi-access-nav" aria-label="Account navigation" data-access-aria="Account navigation"></nav>
  <p id="accessMessage" role="status" aria-live="polite" data-access-text="Checking access…">Checking access…</p>
  <div id="accessGate" hidden><p data-access-text="Approved manufacturer access is required.">Approved manufacturer access is required.</p><a class="sfi-btn sfi-btn-primary" href="{{ '/sfi-manufacturer-access/' | relative_url }}" data-access-text="Request Status">Request Status</a></div>
  <button id="accessRetry" type="button" class="sfi-btn sfi-btn-outline" data-access-text="Refresh">Refresh</button>
  <div id="accessContent" hidden>
    <section id="portalCompany" class="sfi-access-card" aria-label="Company information" data-access-aria="Company information"></section>
    <p data-access-text="Certification records are read-only. Report presence does not establish certification or complete testing.">Certification records are read-only. Report presence does not establish certification or complete testing.</p>
    <section id="products" aria-labelledby="portalProductsHeading"><h2 id="portalProductsHeading" data-access-text="My Products and Test Records">My Products and Test Records</h2>
      <form id="portalSearch" class="sfi-access-filters"><label><span data-access-text="Search products">Search products</span><input id="portalQuery" type="search" maxlength="200" autocomplete="off" data-no-translate></label><button type="submit" class="sfi-btn sfi-btn-primary" data-access-text="Search">Search</button></form><div id="portalProducts"></div></section>
    <section id="{% if site.sfi_expiration_reminders == true %}legacyExpirations{% else %}expirations{% endif %}" {% if site.sfi_expiration_reminders == true %}hidden{% endif %} class="sfi-access-card" aria-labelledby="portalExpirationsHeading"><h2 id="portalExpirationsHeading" data-access-text="Upcoming Expirations">Upcoming Expirations</h2><div id="portalExpirations"></div><p data-access-text="Reminder delivery is disabled until SFI confirms its notification policy.">Reminder delivery is disabled until SFI confirms its notification policy.</p></section>
    {% if site.sfi_expiration_reminders == true %}
    <section id="expirations"><div id="portalReminderPreferences" class="sfi-expiration" hidden aria-labelledby="portalReminderHeading">
      <h2 id="portalReminderHeading" data-exp-text="Expiration reminders">Expiration reminders</h2>
      <p data-exp-text="Live delivery is disabled. Reminder intervals and wording remain provisional.">Live delivery is disabled. Reminder intervals and wording remain provisional.</p>
      <p id="portalReminderMessage" role="status" aria-live="polite"></p><div id="portalReminderBody"></div>
    </div></section>
    {% endif %}
  </div>
</section>
