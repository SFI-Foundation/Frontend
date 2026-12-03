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
  <header class="sfi-import-heading"><div><a class="sfi-import-back" href="{{ '/sfi-manufacturer-records/' | relative_url }}">← Manufacturer dashboard</a><h1 id="importHeading">Import records</h1><p>Review Word documents before adding or correcting records. Nothing is imported until you confirm.</p></div><a class="sfi-btn sfi-btn-outline" href="{{ '/sfi-import-history/' | relative_url }}">Import history</a></header>
  <p id="importMessage" role="status" aria-live="polite">Checking staff access…</p>
  <form id="importLogin" class="sfi-import-login" hidden><label>Staff user ID<input name="uid" autocomplete="username" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><button class="sfi-btn sfi-btn-primary" type="submit">Sign in</button></form>
  <div id="importWorkspace" hidden>
    <div class="sfi-import-workspace">
      <aside class="sfi-import-sidebar" aria-label="Import queue">
        <div id="importDrop" class="sfi-import-drop"><h2>Add documents</h2><p>Drop Word files here</p><button id="importChoose" class="sfi-btn sfi-btn-primary" type="button">Choose files</button><input id="importFiles" type="file" accept=".doc,.docx" multiple hidden><small>.doc or .docx · 8 MB per file · up to 10 active files</small></div>
        <a id="importExample" class="sfi-import-example" href="#">Download fictional example (.docx)</a>
        <div class="sfi-import-queue-heading"><h2>Import queue</h2><button id="importRefreshQueue" type="button" class="sfi-btn sfi-btn-outline">Refresh</button></div>
        <ul id="importQueue" class="sfi-import-queue"></ul><p id="importQueueEmpty">Your saved reviews will appear here.</p>
        <p class="sfi-import-footnote">Private staff workspace. Records stay in their source language. Files and reviews are saved on the local backend.</p>
      </aside>
      <section class="sfi-import-main" aria-label="Document review">
        <div id="importEmpty" class="sfi-import-empty"><h2>Upload, review, confirm</h2><p>Choose a document from the queue to inspect its products, reports, dates and coverage.</p><ol><li>Upload a Word document.</li><li>Correct values and resolve duplicate candidates.</li><li>Save and confirm the complete import.</li></ol></div>
        <div id="importReview" hidden>
          <div class="sfi-import-review-heading"><div><h2 id="importFilename" data-no-translate></h2><p id="importStageStatus"></p></div><span id="importSaveState" role="status" aria-live="polite">Saved</span></div>
          <dl id="importSummary" class="sfi-import-summary"></dl>
          <div id="importValidation" class="sfi-import-validation" aria-live="polite"></div>
          <details id="importIdentity" class="sfi-import-section" open><summary>Manufacturer &amp; specification programs</summary><div id="importIdentityFields"></div></details>
          <div id="importTabs" class="sfi-import-tabs" role="tablist" aria-label="Review sections"><button type="button" role="tab" id="importTab-products" data-tab="products" aria-controls="importPanel-products" aria-selected="true">Products</button><button type="button" role="tab" id="importTab-tests" data-tab="tests" aria-controls="importPanel-tests" aria-selected="false" tabindex="-1">Reports &amp; tests</button><button type="button" role="tab" id="importTab-associations" data-tab="associations" aria-controls="importPanel-associations" aria-selected="false" tabindex="-1">Coverage</button><button type="button" role="tab" id="importTab-source" data-tab="source" aria-controls="importPanel-source" aria-selected="false" tabindex="-1">Source &amp; changes</button></div>
          <div id="importPanel-products" role="tabpanel" aria-labelledby="importTab-products" class="sfi-import-panel"></div>
          <div id="importPanel-tests" role="tabpanel" aria-labelledby="importTab-tests" class="sfi-import-panel" hidden></div>
          <div id="importPanel-associations" role="tabpanel" aria-labelledby="importTab-associations" class="sfi-import-panel" hidden></div>
          <div id="importPanel-source" role="tabpanel" aria-labelledby="importTab-source" class="sfi-import-panel" hidden></div>
          <div class="sfi-import-confirm-flags" id="importAcknowledgements"></div>
          <div id="importResult" class="sfi-import-result" hidden></div>
          <footer class="sfi-import-actions" id="importActions"><div><button id="importDiscard" type="button" class="sfi-btn sfi-btn-outline">Discard</button><button id="importCancel" type="button" class="sfi-btn sfi-btn-outline">Cancel import</button></div><div><button id="importCompare" type="button" class="sfi-btn sfi-btn-outline">Refresh comparisons</button><button id="importSave" type="button" class="sfi-btn sfi-btn-secondary">Save progress</button><button id="importConfirm" type="button" class="sfi-btn sfi-btn-primary">Confirm import</button></div></footer>
        </div>
      </section>
    </div>
  </div>
</section>
<script src="{{ '/_internal/manufacturer-imports.js' | relative_url }}" defer></script>
