---
layout: sfi
title: Import Manufacturer Records
body_class: sfi-import-page
permalink: /sfi-import-records/
sitemap: false
sfi_confidential: true
sfi_document_imports: true
---
<section id="sfiImports" class="sfi-import" data-mode="review" aria-labelledby="importHeading">
  {% if site.sfi_record_management == true %}{% include sfi/manufacturer-navigation.html %}{% endif %}
  <header class="sfi-import-heading"><div><h1 id="importHeading" data-access-text="Import Records">Import Records</h1></div></header>
  <p id="importMessage" role="status" aria-live="polite">Checking staff access…</p>
  <form id="importLogin" class="sfi-import-login" hidden><label><span data-access-text="Staff user ID">Staff user ID</span><input name="uid" autocomplete="username" required></label><label><span data-access-text="Password">Password</span><input name="password" type="password" autocomplete="current-password" required></label><button class="sfi-btn sfi-btn-primary" type="submit" data-access-text="Sign in">Sign in</button></form>
  <div id="importWorkspace" hidden>
    <ol id="importSteps" class="sfi-import-steps" aria-label="Import workflow" data-access-aria="Import workflow">
      <li><button type="button" data-step="upload" aria-current="step"><span aria-hidden="true">1</span> <span data-access-text="Upload">Upload</span></button></li>
      <li><button type="button" data-step="review" disabled><span aria-hidden="true">2</span> <span data-access-text="Review">Review</span></button></li>
      <li><button type="button" data-step="resolve" disabled><span aria-hidden="true">3</span> <span data-access-text="Resolve Issues">Resolve Issues</span></button></li>
      <li><button type="button" data-step="confirm" disabled><span aria-hidden="true">4</span> <span data-access-text="Confirm">Confirm</span></button></li>
    </ol>
    <div class="sfi-import-workspace">
      <section id="importUploadPanel" class="sfi-import-sidebar" aria-label="Upload" data-access-aria="Upload">
        <div id="importDrop" class="sfi-import-drop"><div><h2 data-access-text="Upload a Word document">Upload a Word document</h2><small data-access-text=".doc or .docx · up to 8 MB">.doc or .docx · up to 8 MB</small></div><button id="importChoose" class="sfi-btn sfi-btn-primary" type="button" data-access-text="Choose files">Choose files</button><input id="importFiles" type="file" accept=".doc,.docx" multiple hidden></div>
        <div id="importPending" hidden><div class="sfi-import-queue-heading"><h2 data-access-text="Pending imports">Pending imports</h2><button id="importRefreshQueue" type="button" class="sfi-btn sfi-btn-outline" data-access-text="Refresh">Refresh</button></div>
        <ul id="importQueue" class="sfi-import-queue"></ul><p id="importQueueEmpty" hidden></p></div>
      </section>
      <section class="sfi-import-main" id="importMain" hidden aria-label="Document review" data-access-aria="Document review">
        <div id="importEmpty" hidden></div>
        <div id="importReview" hidden>
          <div class="sfi-import-review-heading"><div><h2 id="importFilename" data-no-translate></h2><p id="importStageStatus"></p></div><span id="importSaveState" role="status" aria-live="polite">Saved</span></div>
          <dl id="importSummary" class="sfi-import-summary"></dl>
          <p id="importExtractReady" data-access-text="Document ready for review.">Document ready for review.</p>
          <div id="importReviewSections" hidden>
            <section id="importIssues" class="sfi-import-section" hidden aria-label="Validation issues"><h3 data-access-text="Validation issues">Validation issues</h3><div id="importValidation" class="sfi-import-validation" aria-live="polite"></div></section>
            <div id="importRecordTabs" role="tablist" class="sfi-import-tabs" aria-label="Review records" data-access-aria="Review records">
            <button type="button" id="importTab-identity" role="tab" data-review-group="identity" aria-controls="importIdentity" aria-selected="false" tabindex="-1" data-access-text="Manufacturer information">Manufacturer information</button>
            <button type="button" id="importTab-products" role="tab" data-review-group="products" aria-controls="importSection-products" aria-selected="true" data-access-text="Products">Products</button>
            <button type="button" id="importTab-tests" role="tab" data-review-group="tests" aria-controls="importSection-tests" aria-selected="false" tabindex="-1" data-access-text="Test reports">Test reports</button>
            <button type="button" id="importTab-associations" role="tab" data-review-group="associations" aria-controls="importSection-associations" aria-selected="false" tabindex="-1" data-access-text="Report associations">Report associations</button></div>
            <section id="importIdentity" class="sfi-import-section" role="tabpanel" aria-labelledby="importTab-identity" hidden><div id="importIdentityFields"></div></section>
            <section id="importSection-products" class="sfi-import-section" role="tabpanel" aria-labelledby="importTab-products"><div id="importPanel-products" class="sfi-import-panel"></div></section>
            <section id="importSection-tests" class="sfi-import-section" role="tabpanel" aria-labelledby="importTab-tests" hidden><div id="importPanel-tests" class="sfi-import-panel"></div></section>
            <section id="importSection-associations" class="sfi-import-section" role="tabpanel" aria-labelledby="importTab-associations" hidden><div id="importPanel-associations" class="sfi-import-panel"></div></section>
            <button id="importInspectSource" type="button" class="sfi-btn sfi-btn-outline" data-view-source="all" data-access-text="View source document">View source document</button>
          </div>
          <div class="sfi-import-confirm-flags" id="importAcknowledgements" hidden></div>
          <div id="importConfirmSummary" hidden></div>
          <div id="importResult" class="sfi-import-result" hidden></div>
          <div id="importActions" class="sfi-import-context-actions" hidden>
            <button id="importSave" type="button" class="sfi-btn sfi-btn-secondary" data-access-text="Save progress">Save progress</button>
            <button id="importCompare" type="button" class="sfi-btn sfi-btn-outline" data-access-text="Refresh comparisons">Refresh comparisons</button>
            <button id="importConfirm" type="button" class="sfi-btn sfi-btn-primary" data-access-text="Confirm import">Confirm import</button>
            <div id="importMoreActions"><div class="sfi-import-context-actions"><button id="importDiscard" type="button" class="sfi-btn sfi-btn-outline" data-access-text="Discard">Discard</button><button id="importCancel" type="button" class="sfi-btn sfi-btn-outline" data-access-text="Cancel import">Cancel import</button></div></div>
          </div>
          <footer class="sfi-import-actions"><button id="importBack" type="button" class="sfi-btn sfi-btn-outline" data-access-text="Back">Back</button><button id="importContinue" type="button" class="sfi-btn sfi-btn-primary" data-access-text="Review records">Review records</button></footer>
        </div>
      </section>
    </div>
  </div>
  <dialog id="importSourceReview" class="sfi-import-source-dialog" aria-labelledby="importSourceHeading"><header><h2 id="importSourceHeading" data-access-text="Source review">Source review</h2><button type="button" id="importSourceClose" class="sfi-btn sfi-btn-outline" data-access-text="Close">Close</button></header><div id="importPanel-source"></div></dialog>
</section>
<script src="{{ '/_internal/manufacturer-imports.js' | relative_url }}" defer></script>
