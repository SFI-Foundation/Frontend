---
layout: sfi
title: Manufacturer information
description: Publicly approved manufacturer profiles and specification associations.
permalink: /sfi-manufacturer/
body_class: sfi-manufacturer-details
---

<header class="sfi-page-header"><div class="sfi-page-header-content">
  <h1 data-i18n="Manufacturer information">Manufacturer information</h1>
</div></header>
<div class="sfi__container"><section class="sfi__section">
  <p><a id="sfiManufacturerBack" href="{{ '/sfi-specs/' | relative_url }}" data-i18n="Back to specification results">Back to specification results</a></p>
  <p id="sfiManufacturerStatus" role="status" aria-live="polite"></p>
  <div id="sfiManufacturerDetails" aria-busy="true"></div>
  <button id="sfiManufacturerRetry" type="button" class="sfi-btn sfi-btn-outline" hidden data-i18n="Retry manufacturer information">Retry manufacturer information</button>
</section></div>
<script src="{{ '/assets/js/sfi/manufacturer-directory.js' | relative_url }}" defer></script>
<script src="{{ '/assets/js/sfi/manufacturer-ui.js' | relative_url }}" defer></script>
<script>document.addEventListener('DOMContentLoaded', () => window.SFIManufacturerUI.details({ api: window.SFI_API_BASE + '/api/sfi' }));</script>
