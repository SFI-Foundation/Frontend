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
  <header class="sfi-import-heading"><div><h1 id="importHeading" data-access-text="Import Records">Import Records</h1><p data-access-text="Review Word documents before adding or correcting records. Nothing is imported until you confirm.">Review Word documents before adding or correcting records. Nothing is imported until you confirm.</p></div></header>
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
        <div class="sfi-import-queue-heading"><h2 data-access-text="Pending imports">Pending imports</h2><button id="importRefreshQueue" type="button" class="sfi-btn sfi-btn-outline" data-access-text="Refresh">Refresh</button></div>
        <ul id="importQueue" class="sfi-import-queue"></ul><p id="importQueueEmpty" data-access-text="No pending imports.">No pending imports.</p>
      </section>
      <section class="sfi-import-main" id="importMain" hidden aria-label="Document review" data-access-aria="Document review">
        <div id="importEmpty" hidden></div>
        <div id="importReview" hidden>
          <div class="sfi-import-review-heading"><div><h2 id="importFilename" data-no-translate></h2><p id="importStageStatus"></p></div><span id="importSaveState" role="status" aria-live="polite">Saved</span></div>
          <dl id="importSummary" class="sfi-import-summary"></dl>
          <p id="importExtractReady" data-access-text="Extraction ready. Open the review to check the proposed records.">Extraction ready. Open the review to check the proposed records.</p>
          <div id="importReviewSections" hidden>
            <details id="importIssues" class="sfi-import-section" hidden><summary data-access-text="Validation issues">Validation issues</summary><div id="importValidation" class="sfi-import-validation" aria-live="polite"></div></details>
            <details id="importIdentity" class="sfi-import-section" name="import-record-section"><summary data-access-text="Manufacturer information">Manufacturer information</summary><div id="importIdentityFields"></div></details>
            <details id="importSection-products" class="sfi-import-section" name="import-record-section"><summary data-access-text="Products">Products</summary><div id="importPanel-products" class="sfi-import-panel"></div></details>
            <details id="importSection-tests" class="sfi-import-section" name="import-record-section"><summary data-access-text="Test reports">Test reports</summary><div id="importPanel-tests" class="sfi-import-panel"></div></details>
            <details id="importSection-associations" class="sfi-import-section" name="import-record-section"><summary data-access-text="Report associations">Report associations</summary><div id="importPanel-associations" class="sfi-import-panel"></div></details>
            <details id="importSection-source" class="sfi-import-section" name="import-record-section"><summary data-access-text="Source references and original values">Source references and original values</summary><div id="importPanel-source" class="sfi-import-panel"></div></details>
          </div>
          <div class="sfi-import-confirm-flags" id="importAcknowledgements" hidden></div>
          <p id="importConfirmSummary" hidden data-access-text="Review is complete. Confirm to commit these records together. Nothing changes until confirmation.">Review is complete. Confirm to commit these records together. Nothing changes until confirmation.</p>
          <div id="importResult" class="sfi-import-result" hidden></div>
          <div id="importActions" class="sfi-import-context-actions" hidden>
            <button id="importSave" type="button" class="sfi-btn sfi-btn-secondary" data-access-text="Save progress">Save progress</button>
            <button id="importCompare" type="button" class="sfi-btn sfi-btn-outline" data-access-text="Refresh comparisons">Refresh comparisons</button>
            <button id="importConfirm" type="button" class="sfi-btn sfi-btn-primary" data-access-text="Confirm import">Confirm import</button>
            <details id="importMoreActions"><summary data-access-text="Import options">Import options</summary><div class="sfi-import-context-actions"><button id="importDiscard" type="button" class="sfi-btn sfi-btn-outline" data-access-text="Discard">Discard</button><button id="importCancel" type="button" class="sfi-btn sfi-btn-outline" data-access-text="Cancel import">Cancel import</button></div></details>
          </div>
          <footer class="sfi-import-actions"><button id="importBack" type="button" class="sfi-btn sfi-btn-outline" data-access-text="Back">Back</button><button id="importContinue" type="button" class="sfi-btn sfi-btn-primary" data-access-text="Review extracted information">Review extracted information</button></footer>
        </div>
      </section>
    </div>
  </div>
</section>
<script src="{{ '/_internal/manufacturer-imports.js' | relative_url }}" defer></script>
