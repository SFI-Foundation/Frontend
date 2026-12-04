/* In-page specification PDF viewer, using PDF.js 3.11.174 as on Open Coding Society.
   PDFs come from the SFI API (GET /api/sfi/specs/<id>/pdf) because sfifoundation.com
   does not allow cross-origin reads. Any element with data-spec-pdf="<id>" opens it;
   data-spec-title and data-spec-url (the official PDF) are optional.
   Styles: _sass/sfi/components/_pdf-viewer.scss. Zoom is a data attribute, not inline CSS. */
(function (root) {
  'use strict';
  const doc = root.document;
  const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  const ZOOMS = [100, 125, 150, 200];
  let dialog, canvas, pdf = null, page = 1, zoom = 100, request = 0, library = null, renderRequest = 0, renderTask = null;

  function loadLibrary() {
    if (root.pdfjsLib) return Promise.resolve(root.pdfjsLib);
    library ??= new Promise((resolve, reject) => {
      const script = doc.createElement('script');
      script.src = PDFJS + 'pdf.min.js';
      script.crossOrigin = 'anonymous';
      script.onload = () => {
        root.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js';
        resolve(root.pdfjsLib);
      };
      script.onerror = () => { library = null; reject(new Error('PDF.js failed to load')); };
      doc.head.append(script);
    });
    return library;
  }

  const part = name => dialog.querySelector(`[data-pdf="${name}"]`);
  function build() {
    dialog = doc.createElement('dialog');
    dialog.className = 'sfi-pdf-viewer';
    dialog.setAttribute('aria-labelledby', 'sfiPdfTitle');
    dialog.innerHTML = `
      <div class="sfi-pdf-viewer__bar">
        <h2 id="sfiPdfTitle" class="sfi-pdf-viewer__title" data-pdf="title"></h2>
        <div class="sfi-pdf-viewer__controls">
          <button type="button" class="sfi__btn" data-pdf="prev" aria-label="Previous page">&#8249;</button>
          <span class="sfi-pdf-viewer__page" data-pdf="page" aria-live="polite"></span>
          <button type="button" class="sfi__btn" data-pdf="next" aria-label="Next page">&#8250;</button>
          <button type="button" class="sfi__btn" data-pdf="zoom-out" aria-label="Zoom out">&minus;</button>
          <span class="sfi-pdf-viewer__zoom" data-pdf="zoom"></span>
          <button type="button" class="sfi__btn" data-pdf="zoom-in" aria-label="Zoom in">+</button>
          <a class="sfi__link" data-pdf="original" target="_blank" rel="noopener noreferrer">Open original</a>
          <button type="button" class="sfi__btn" data-pdf="close">Close</button>
        </div>
      </div>
      <div class="sfi-pdf-viewer__body" data-pdf="body">
        <p class="sfi-pdf-viewer__message" data-pdf="message" role="status"></p>
        <canvas data-pdf="canvas" aria-label="Specification page"></canvas>
      </div>`;
    doc.body.append(dialog);
    canvas = part('canvas');
    part('prev').addEventListener('click', () => show(page - 1));
    part('next').addEventListener('click', () => show(page + 1));
    part('zoom-in').addEventListener('click', () => setZoom(1));
    part('zoom-out').addEventListener('click', () => setZoom(-1));
    part('close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => { request++; releaseDocument(); });
    dialog.addEventListener('keydown', event => {
      if (event.target.closest('a, input')) return;
      if (event.key === 'ArrowLeft') show(page - 1);
      if (event.key === 'ArrowRight') show(page + 1);
    });
    root.addEventListener('resize', () => { if (dialog.open && pdf) show(page); });
  }

  function message(text) {
    part('message').textContent = text;
    part('message').hidden = !text;
    canvas.hidden = Boolean(text);
  }
  function controls() {
    const total = pdf?.numPages || 0;
    part('page').textContent = total ? `Page ${page} of ${total}` : '';
    part('prev').disabled = !pdf || page <= 1;
    part('next').disabled = !pdf || page >= total;
    part('zoom-out').disabled = !pdf || zoom === ZOOMS[0];
    part('zoom-in').disabled = !pdf || zoom === ZOOMS[ZOOMS.length - 1];
    part('zoom').textContent = `${zoom}%`;
  }
  function setZoom(step) {
    zoom = ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, ZOOMS.indexOf(zoom) + step))];
    part('body').dataset.zoom = String(zoom);
    show(page);
  }

  function releaseDocument() {
    renderRequest++;
    renderTask?.cancel();
    const previous = pdf;
    pdf = null;
    // PDF.js destruction is asynchronous and can reject when a render is cancelled.
    if (previous) Promise.resolve(previous.destroy()).catch(() => {});
  }
  function unavailable(original = part('original').hidden ? '' : part('original').href) {
    message(original
      ? 'This specification could not be shown here. Use “Open original” to view it on sfifoundation.com.'
      : 'This specification could not be shown here.');
    controls();
  }
  async function show(number) {
    if (!pdf) return;
    const document = pdf, ticket = request, revision = ++renderRequest;
    page = Math.max(1, Math.min(document.numPages, number));
    controls();
    const currentRequest = () => ticket === request && revision === renderRequest && pdf === document;
    try {
      const current = await document.getPage(page);
      if (!currentRequest()) return;
      // Never let two PDF.js tasks write to the same canvas. A newer request
      // cancels and settles the previous drawing before resizing its bitmap.
      const previous = renderTask;
      if (previous) { previous.cancel(); await previous.promise.catch(() => {}); }
      if (!currentRequest()) return;
      const width = part('body').clientWidth * (zoom / 100);
      const base = current.getViewport({ scale: 1 });
      const viewport = current.getViewport({ scale: (width / base.width) * (root.devicePixelRatio || 1) });
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const task = current.render({ canvasContext: canvas.getContext('2d'), viewport });
      renderTask = task;
      try { await task.promise; }
      finally { if (renderTask === task) renderTask = null; }
    } catch (error) {
      if (currentRequest() && error?.name !== 'RenderingCancelledException') unavailable();
    }
  }

  async function open({ id, title, original }) {
    if (!dialog) build();
    const ticket = ++request;
    releaseDocument(); page = 1; zoom = 100;
    part('body').dataset.zoom = '100';
    part('title').textContent = title || 'SFI specification';
    const link = part('original');
    link.hidden = !original;
    if (original) link.href = original;
    controls();
    message('Loading specification…');
    if (!dialog.open) dialog.showModal();
    try {
      const [lib, response] = await Promise.all([
        loadLibrary(),
        fetch(`${root.SFI_API_BASE || ''}/api/sfi/specs/${encodeURIComponent(id)}/pdf`, { credentials: 'omit' })
      ]);
      if (!response.ok) throw new Error('PDF unavailable');
      const data = new Uint8Array(await response.arrayBuffer());
      const loaded = await lib.getDocument({ data, isEvalSupported: false }).promise;
      if (ticket !== request) { Promise.resolve(loaded.destroy()).catch(() => {}); return; }
      pdf = loaded;
      message('');
      await show(1);
    } catch {
      if (ticket !== request) return;
      unavailable(original);
    }
  }

  doc.addEventListener('click', event => {
    const trigger = event.target.closest('[data-spec-pdf]');
    if (!trigger) return;
    event.preventDefault();
    open({ id: trigger.dataset.specPdf, title: trigger.dataset.specTitle, original: trigger.dataset.specUrl });
  });
  root.SFIPdfViewer = Object.freeze({ open });
})(window);
