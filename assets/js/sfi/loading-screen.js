/* Initial document preparation only. Authentication and data loaders own their
   own readiness; this decorative overlay must never become an access gate. */
(function (root) {
  'use strict';
  const overlay = document.getElementById('sfi-loading');
  if (!overlay) return;
  const navigation = root.performance?.getEntriesByType('navigation')[0];
  let internalNavigation = false;
  try { internalNavigation = new URL(document.referrer).origin === root.location.origin; } catch { /* direct visit */ }
  if (navigation?.type === 'back_forward' || (navigation?.type === 'navigate' && internalNavigation)) {
    overlay.remove();
    return;
  }

  const events = new AbortController();
  let completed = false;
  let documentReady = false;
  let visibleSince;
  let holdTimer, safetyTimer, removalTimer, paintFrame;
  const quiet = () => root.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.dataset.sfiMotion === 'reduced' ||
    document.documentElement.dataset.sfiNoTransitions === 'true' ||
    document.documentElement.dataset.sfiReducedDistractions === 'true';

  function remove() {
    completed = true;
    clearTimeout(holdTimer);
    clearTimeout(safetyTimer);
    clearTimeout(removalTimer);
    root.cancelAnimationFrame(paintFrame);
    events.abort();
    overlay.remove();
  }

  function finishWhenReady() {
    if (completed || !documentReady || visibleSince === undefined) return;
    // Hold only the decorative overlay. Requests and page initialization keep running.
    const remaining = 1000 - (root.performance.now() - visibleSince);
    if (remaining > 0) {
      clearTimeout(holdTimer);
      holdTimer = root.setTimeout(finishWhenReady, remaining);
      return;
    }
    completed = true;
    if (quiet()) { remove(); return; }
    const message = overlay.querySelector('[data-sfi-loading-message]');
    message.dataset.i18n = 'Ready';
    message.textContent = root.SFII18n?.t('Ready') || 'Ready';
    overlay.dataset.state = 'finished';
    removalTimer = root.setTimeout(remove, 160);
  }

  function ready() {
    documentReady = true;
    finishWhenReady();
  }

  document.addEventListener('DOMContentLoaded', ready, { once: true, signal: events.signal });
  // No focus changes, body locks or inert content. User intent dismisses immediately.
  for (const name of ['keydown', 'pointerdown', 'wheel', 'touchstart']) {
    root.addEventListener(name, remove, { once: true, passive: true, capture: true, signal: events.signal });
  }
  root.addEventListener('pagehide', remove, { once: true, signal: events.signal });
  // Start immediately, including cached loads and refreshes. Measure the minimum
  // from the first render opportunity so even fast pages get a full visible second.
  root.SFII18n?.translate(overlay);
  overlay.hidden = false;
  paintFrame = root.requestAnimationFrame(() => {
    if (completed) return;
    visibleSince = root.performance.now();
    finishWhenReady();
  });
  safetyTimer = root.setTimeout(remove, 8000);
  // Deferred scripts run while readyState is "interactive", before other
  // deferred scripts and DOMContentLoaded finish preparing the document.
  if (document.readyState === 'complete' || navigation?.domContentLoadedEventEnd > 0) ready();
})(window);
