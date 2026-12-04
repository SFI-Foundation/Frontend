---
layout: sfi
title: Manufacturer Access Request
permalink: /sfi-manufacturer-access/
sitemap: false
sfi_confidential: true
sfi_manufacturer_access: true
---
<section id="manufacturerAccess" class="sfi-access" data-view="request" aria-labelledby="accessHeading">
  <header class="sfi-access-heading"><h1 id="accessHeading" data-access-text="Manufacturer Access Request">Manufacturer Access Request</h1><label><span data-access-text="Language">Language</span><select id="accessLanguage"><option value="en">English</option><option value="es">Español</option></select></label></header>
  <nav id="accessSidebar" class="sfi-access-nav" aria-label="Account navigation" data-access-aria="Account navigation"></nav>
  <p id="accessMessage" role="status" aria-live="polite" data-access-text="Checking access…">Checking access…</p>
  <div id="accessGate" hidden><p data-access-text="Sign in with your registered account to continue.">Sign in with your registered account to continue.</p><a class="sfi-btn sfi-btn-primary" href="{{ '/login/' | relative_url }}" data-access-text="Sign In">Sign In</a></div>
  <button id="accessRetry" type="button" class="sfi-btn sfi-btn-outline" data-access-text="Refresh">Refresh</button>
  <div id="accessContent" hidden>
    <section id="request-status" class="sfi-access-card" aria-labelledby="accessStatusHeading"><h2 id="accessStatusHeading" data-access-text="Request Status">Request Status</h2><div id="accessStatus"></div><div id="accessHistory"></div></section>
    <form id="accessRequestForm" class="sfi-access-card" aria-labelledby="accessRequestHeading">
      <h2 id="accessRequestHeading" data-access-text="Request manufacturer access">Request manufacturer access</h2>
      <p data-access-text="SFI staff must verify your affiliation before you can view company records. Your profile interests do not grant access.">SFI staff must verify your affiliation before you can view company records. Your profile interests do not grant access.</p>
      <div class="sfi-access-fields"><label><span data-access-text="Company name">Company name</span><input name="company_name" required maxlength="200" autocomplete="organization" data-no-translate></label>
      <label><span data-access-text="Business email">Business email</span><input name="business_email" type="email" required maxlength="254" autocomplete="email" data-no-translate></label>
      <label><span data-access-text="Position or job title">Position or job title</span><input name="position" required maxlength="120" autocomplete="organization-title" data-no-translate></label></div>
      <label><span data-access-text="Additional verification information">Additional verification information</span><textarea name="verification" maxlength="2000" rows="4" data-no-translate></textarea></label>
      <p data-access-text="Provide only information needed to verify your company affiliation. No invitation or approval email will be sent.">Provide only information needed to verify your company affiliation. No invitation or approval email will be sent.</p>
      <button id="accessSubmit" class="sfi-btn sfi-btn-primary" type="submit" data-access-text="Submit request">Submit request</button>
    </form>
  </div>
</section>
