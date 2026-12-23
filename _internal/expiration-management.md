---
layout: sfi
title: Expiration Management
permalink: /sfi-expiration-management/
sitemap: false
sfi_confidential: true
sfi_expiration: true
---
<section id="expirationWorkspace" class="sfi-expiration sfi-access" aria-labelledby="expirationHeading">
  {% include sfi/manufacturer-navigation.html %}
  <header class="sfi-hub-banner">
    {% include sfi/photograph.html key="services-banner" caption=false decorative=true sizes="(max-width: 600px) 100vw, 1100px" %}
    <div><h1 id="expirationHeading" data-exp-text="Expiration Management">Expiration Management</h1><p data-exp-text="Manufacturer report dates and reminder planning">Manufacturer report dates and reminder planning</p></div>
  </header>
  <p id="expirationMessage" role="status" aria-live="polite">Checking access…</p>
  <button type="button" id="expirationRetry" hidden class="sfi-btn sfi-btn-outline" data-exp-text="Refresh">Refresh</button>
  <div id="expirationContent" hidden>
    <p class="sfi-exp-notice" data-exp-text="Live delivery is disabled. Reminder intervals and wording remain provisional.">Live delivery is disabled. Reminder intervals and wording remain provisional.</p>
    <div id="expirationTabs" role="tablist" aria-label="Expiration Management" data-exp-aria="Expiration Management">
      <button role="tab" type="button" id="exp-tab-reports" aria-controls="exp-panel-reports" aria-selected="true" data-exp-tab="reports" data-exp-text="Report dates">Report dates</button>
      <button role="tab" type="button" id="exp-tab-notifications" aria-controls="exp-panel-notifications" aria-selected="false" tabindex="-1" data-exp-tab="notifications" data-exp-text="Reminders">Reminders</button>
      <button role="tab" type="button" id="exp-tab-policy" aria-controls="exp-panel-policy" aria-selected="false" tabindex="-1" data-exp-tab="policy" data-exp-text="Schedule & templates">Schedule & templates</button>
      <button role="tab" type="button" id="exp-tab-recipients" aria-controls="exp-panel-recipients" aria-selected="false" tabindex="-1" data-exp-tab="recipients" data-exp-text="Recipients">Recipients</button>
      <button role="tab" type="button" id="exp-tab-history" aria-controls="exp-panel-history" aria-selected="false" tabindex="-1" data-exp-tab="history" data-exp-text="History">History</button>
    </div>
    <section id="exp-panel-reports" role="tabpanel" aria-labelledby="exp-tab-reports">
      <div id="expirationSummary" class="sfi-exp-summary"></div>
      <form id="expirationFilters" class="sfi-exp-filters">
        <label><span data-exp-text="Manufacturer">Manufacturer</span><select id="expManufacturer"><option value="" data-exp-text="All manufacturers">All manufacturers</option></select></label>
        <label><span data-exp-text="Specification">Specification</span><select id="expProgram"><option value="" data-exp-text="All programs">All programs</option></select></label>
        <label><span data-exp-text="Date status">Date status</span><select id="expStatus"><option value="" data-exp-text="All statuses">All statuses</option><option value="upcoming" data-exp-text="Upcoming">Upcoming</option><option value="today" data-exp-text="Due today">Due today</option><option value="elapsed" data-exp-text="Overdue">Overdue</option><option value="needs_review" data-exp-text="Date verification">Date verification</option><option value="missing" data-exp-text="Missing date">Missing date</option><option value="future" data-exp-text="Future date">Future date</option><option value="held" data-exp-text="Held">Held</option><option value="removed" data-exp-text="Removed">Removed</option><option value="archived" data-exp-text="Archived">Archived</option><option value="superseded" data-exp-text="Superseded">Superseded</option></select></label>
        <label><span data-exp-text="Product or report">Product or report</span><input id="expQuery" type="search" maxlength="200" autocomplete="off" data-no-translate></label>
        <label><span data-exp-text="From">From</span><input id="expStart" type="date"></label><label><span data-exp-text="Through">Through</span><input id="expEnd" type="date"></label>
        <button type="submit" class="sfi-btn sfi-btn-primary" data-exp-text="Apply filters">Apply filters</button>
      </form>
      <div class="sfi-exp-toolbar"><p id="expirationAsOf"></p><div role="group" aria-label="View" data-exp-aria="View"><button type="button" data-exp-view="list" aria-pressed="true" data-exp-text="List">List</button><button type="button" data-exp-view="calendar" aria-pressed="false" data-exp-text="Calendar">Calendar</button></div><label id="expMonthLabel" hidden><span data-exp-text="Month">Month</span><input id="expMonth" type="month"></label></div>
      <div id="expirationReports"></div><div id="expirationPaging" class="sfi-exp-toolbar"><span id="expirationCount"></span><button type="button" id="expPrevious" data-exp-text="Previous">Previous</button><button type="button" id="expNext" data-exp-text="Next">Next</button></div>
      <p data-exp-text="Date status describes reports only. Certification, test outcomes, and renewal requirements are not inferred.">Date status describes reports only. Certification, test outcomes, and renewal requirements are not inferred.</p>
    </section>
    <section id="exp-panel-notifications" role="tabpanel" aria-labelledby="exp-tab-notifications" hidden>
      <form id="notificationFilters" class="sfi-exp-filters"><label><span data-exp-text="State">State</span><select id="noticeState"><option value="" data-exp-text="All states">All states</option><option value="pending_review" data-exp-text="Pending review">Pending review</option><option value="scheduled" data-exp-text="Draft approved">Draft approved</option><option value="delivery_disabled" data-exp-text="Delivery disabled">Delivery disabled</option><option value="cancelled" data-exp-text="Cancelled">Cancelled</option><option value="delivered" data-exp-text="Delivered">Delivered</option><option value="failed" data-exp-text="Failed">Failed</option></select></label><label><span data-exp-text="Manufacturer">Manufacturer</span><select id="noticeManufacturer"></select></label><label><span data-exp-text="Review status">Review status</span><select id="noticeReviewStatus"><option value="" data-exp-text="All statuses">All statuses</option><option value="unreviewed" data-exp-text="Unreviewed">Unreviewed</option><option value="approved" data-exp-text="Draft approved">Draft approved</option><option value="rejected" data-exp-text="Rejected">Rejected</option><option value="cancelled" data-exp-text="Cancelled">Cancelled</option><option value="stale" data-exp-text="Stale approval">Stale approval</option></select></label><label><span data-exp-text="Specification">Specification</span><input id="noticeProgram" maxlength="200"></label><label><span data-exp-text="From">From</span><input id="noticeStart" type="date"></label><label><span data-exp-text="Through">Through</span><input id="noticeEnd" type="date"></label><label><span data-exp-text="Search">Search</span><input id="noticeQuery" type="search" maxlength="200" autocomplete="off"></label><button type="submit" class="sfi-btn sfi-btn-primary" data-exp-text="Search">Search</button></form>
      <div class="sfi-exp-toolbar"><button type="button" id="expReconcile" class="sfi-btn sfi-btn-outline" data-exp-text="Refresh reminder plans">Refresh reminder plans</button><span id="notificationCount"></span></div><div id="expirationNotifications"></div><div class="sfi-exp-toolbar"><button id="noticePrevious" type="button" data-exp-text="Previous">Previous</button><button id="noticeNext" type="button" data-exp-text="Next">Next</button></div>
    </section>
    <section id="exp-panel-policy" role="tabpanel" aria-labelledby="exp-tab-policy" hidden><div id="expirationPolicy"></div></section>
    <section id="exp-panel-recipients" role="tabpanel" aria-labelledby="exp-tab-recipients" hidden><p data-exp-text="Only approved account identities are eligible. SFI must verify each business email; imported document addresses are not used.">Only approved account identities are eligible. SFI must verify each business email; imported document addresses are not used.</p><div id="expirationRecipients"></div></section>
    <section id="exp-panel-history" role="tabpanel" aria-labelledby="exp-tab-history" hidden><div id="expirationHistory"></div><div class="sfi-exp-toolbar"><button id="historyPrevious" type="button" data-exp-text="Previous">Previous</button><button id="historyNext" type="button" data-exp-text="Next">Next</button></div></section>
  </div>
  <dialog aria-labelledby="expirationDialogTitle" id="expirationDialog" class="sfi-context-dialog"><header><h2 id="expirationDialogTitle"></h2><button type="button" id="expirationDialogClose" class="sfi-btn sfi-btn-outline" data-exp-text="Close">Close</button></header><div id="expirationDialogBody" class="sfi-context-body"></div></dialog>
</section>

{% if site.sfi_record_management == true %}
<link rel="stylesheet" href="{{ '/_internal/record-management.css' | relative_url }}">
<script src="{{ '/_internal/record-management-i18n.js' | relative_url }}" defer></script>
<script src="{{ '/_internal/record-management.js' | relative_url }}" defer></script>
{% endif %}
