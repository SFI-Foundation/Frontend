/* Functional presentation uses the existing OCS buttons/context dialog and Sass. */
(function (root) {
  'use strict';
  const D = root.SFIManufacturerDirectory;
  const t = (key, values) => root.SFII18n?.t(key, values) || key.replace(/{{(\w+)}}/g, (_, name) => values?.[name] ?? '');
  const notice = 'Published manufacturer associations do not certify individual products.';
  const empty = 'No published manufacturer associations are currently available. This does not establish product or manufacturer certification.';
  function node(doc, tag, text, className) {
    const el = doc.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (className) el.className = className;
    return el;
  }
  function literal(el) { el.setAttribute('data-no-translate', ''); el.classList.add('notranslate'); el.setAttribute('translate', 'no'); return el; }
  function errorText(error) {
    return t({ unavailable: 'Manufacturer information is unavailable.', service: 'The manufacturer directory is temporarily unavailable (503). Please retry.', network: 'Could not connect to the manufacturer directory. Please retry.', pagination: 'The complete manufacturer list could not be loaded. Please retry.', response: 'Manufacturer information could not be read. Please retry.' }[error.kind] || 'Manufacturer information could not be loaded. Please retry.');
  }
  function contextParams(value) {
    const source = new URLSearchParams(value), result = new URLSearchParams();
    if (source.has('q')) result.set('q', source.get('q').slice(0, 200));
    if (source.has('category')) result.set('category', source.get('category').slice(0, 200));
    for (const key of ['page', 'limit']) if (/^[1-9]\d{0,5}$/.test(source.get(key) || '')) result.set(key, source.get(key));
    return result;
  }
  function associations({ api, document: doc = root.document, fetch, results, getContext, detailsPath }) {
    const service = D.client({ api, fetch });
    const dialog = node(doc, 'dialog', undefined, 'sfi-context-dialog sfi-manufacturer-dialog');
    dialog.id = 'sfiManufacturerDialog'; dialog.setAttribute('aria-labelledby', 'sfiManufacturerTitle');
    const header = node(doc, 'header'), title = node(doc, 'h2'); title.id = 'sfiManufacturerTitle';
    const close = node(doc, 'button', t('Close'), 'sfi-btn sfi-btn-outline'); close.type = 'button';
    header.append(title, close);
    const body = node(doc, 'div', undefined, 'sfi-context-body'), status = node(doc, 'p'); status.setAttribute('role', 'status');
    const list = node(doc, 'ul'), note = node(doc, 'p', t(notice));
    const retry = node(doc, 'button', t('Retry manufacturer information'), 'sfi-btn sfi-btn-outline'); retry.type = 'button'; retry.hidden = true;
    body.append(status, list, retry, note); dialog.append(header, body); doc.body.append(dialog);
    let controller, generation = 0, opener, specId;
    function clear(clearSummaries = true) {
      ++generation; controller?.abort(); list.replaceChildren(); body.removeAttribute('aria-busy');
      if (clearSummaries) results.querySelectorAll('[data-manufacturer-summary]').forEach(el => el.replaceChildren());
    }
    function reset() { clear(); if (dialog.open) dialog.close(); }
    function summary(text) { const el = opener?.parentElement.querySelector('[data-manufacturer-summary]'); if (el) el.textContent = text; }
    async function load() {
      clear(); const current = generation; controller = new root.AbortController();
      close.textContent = t('Close'); retry.textContent = t('Retry manufacturer information'); note.textContent = t(notice);
      status.textContent = t('Loading manufacturer information…'); retry.hidden = true; body.setAttribute('aria-busy', 'true');
      try {
        const items = await service.bySpec(specId, controller.signal);
        if (current !== generation || !dialog.open) return;
        status.textContent = items.length ? t(items.length === 1 ? '1 published manufacturer association' : '{{count}} published manufacturer associations', { count: items.length }) : t(empty);
        const params = contextParams(getContext());
        for (const item of items) {
          const li = node(doc, 'li'), link = literal(node(doc, 'a', item.display_name));
          const url = new URL(detailsPath, root.location.href); url.search = params.toString(); url.searchParams.set('id', item.manufacturer_id);
          link.href = url.href; link.target = '_blank'; link.rel = 'noopener noreferrer';
          const status = node(doc, 'span', ' — ' + t('Approved public association') + ' · ' + t('Opens in a new tab'));
          li.append(link, status); list.append(li);
        }
        summary(items.length ? items.map(item => item.display_name).join('; ') + ' — ' + t('Approved public association') : t(empty));
      } catch (error) {
        if (current !== generation) return;
        list.replaceChildren(); status.textContent = errorText(error); retry.hidden = false;
      } finally { if (current === generation) body.setAttribute('aria-busy', 'false'); }
    }
    results.addEventListener('click', event => {
      const button = event.target.closest('[data-manufacturers-for]');
      if (!button || !results.contains(button)) return;
      opener = button; specId = Number(button.dataset.manufacturersFor);
      title.textContent = t('Manufacturers for {{spec}}', { spec: button.dataset.manufacturerSpec });
      button.setAttribute('aria-controls', dialog.id); dialog.showModal(); close.focus(); load();
    });
    close.addEventListener('click', () => dialog.close());
    retry.addEventListener('click', load);
    dialog.addEventListener('cancel', event => { event.preventDefault(); dialog.close(); });
    // Keep returned names visible on the current card. No response object is cached;
    // reopening refetches, and search/visibility/navigation/invalidation clears it.
    dialog.addEventListener('close', () => { if (dialog.open) return; clear(false); if (opener?.isConnected) opener.focus(); });
    dialog.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      const controls = [...dialog.querySelectorAll('button:not([hidden]), a[href]')].filter(el => !el.disabled);
      const first = controls[0], last = controls.at(-1);
      if (event.shiftKey && doc.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && doc.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    root.addEventListener('pagehide', reset);
    root.addEventListener('pageshow', event => { if (event.persisted) reset(); });
    doc.addEventListener('visibilitychange', () => { if (doc.hidden) reset(); });
    const channel = typeof root.BroadcastChannel === 'function' ? new root.BroadcastChannel('sfi-public-directory-invalidation') : null;
    if (channel) channel.onmessage = () => { if (dialog.open) load(); else clear(); };
    return { reset };
  }
  function details({ api, document: doc = root.document, fetch }) {
    const host = doc.getElementById('sfiManufacturerDetails'); if (!host) return;
    root.SFII18n?.translate(doc);
    const service = D.client({ api, fetch }), params = new URLSearchParams(root.location.search), id = params.get('id');
    const back = doc.getElementById('sfiManufacturerBack'), backUrl = new URL(back.getAttribute('href'), root.location.href);
    backUrl.search = contextParams(params).toString(); back.href = backUrl.href;
    const retry = doc.getElementById('sfiManufacturerRetry'), status = doc.getElementById('sfiManufacturerStatus');
    let controller, generation = 0;
    const channel = typeof root.BroadcastChannel === 'function' ? new root.BroadcastChannel('sfi-public-directory-invalidation') : null;
    function clear() { ++generation; controller?.abort(); host.replaceChildren(); }
    async function load() {
      clear(); const current = generation; controller = new root.AbortController();
      retry.hidden = true; status.textContent = t('Loading manufacturer information…'); host.setAttribute('aria-busy', 'true');
      try {
        const profile = await service.profile(id, controller.signal);
        const specs = await service.specifications(id, controller.signal);
        if (current !== generation) return;
        host.append(literal(node(doc, 'h2', profile.display_name)), node(doc, 'p', t('Approved public manufacturer')));
        const fields = node(doc, 'dl');
        for (const [key, label] of [['website', 'Website'], ['contact_name', 'Public contact'], ['email', 'Email'], ['phone', 'Phone'], ['address', 'Address']]) {
          if (!profile[key]) continue;
          const dd = literal(node(doc, 'dd', profile[key]));
          if (key === 'website') {
            const safe = D.website(profile.website);
            if (safe) { const link = node(doc, 'a', profile.website); link.href = safe; link.target = '_blank'; link.rel = 'noopener noreferrer'; dd.replaceChildren(link); }
            else continue;
          }
          fields.append(node(doc, 'dt', t(label)), dd);
        }
        host.append(fields, node(doc, 'h3', t('Published specification associations')));
        if (!specs.length) host.append(node(doc, 'p', t(empty)));
        const list = node(doc, 'ul');
        for (const spec of specs) {
          const li = node(doc, 'li'), link = literal(node(doc, 'a', `SFI ${spec.spec_number} — ${spec.product_name}`));
          const url = new URL(backUrl); url.search = new URLSearchParams({ q: spec.spec_number, category: 'all' }).toString(); link.href = url.href;
          li.append(link, node(doc, 'span', ' — ' + t('Approved public association'))); list.append(li);
        }
        host.append(list, node(doc, 'p', t(notice))); status.textContent = t('Manufacturer information loaded.');
      } catch (error) {
        if (current !== generation) return;
        host.replaceChildren(); status.textContent = errorText(error); retry.hidden = false;
        if (error.kind === 'unavailable') channel?.postMessage('invalidate');
      } finally { if (current === generation) host.setAttribute('aria-busy', 'false'); }
    }
    retry.addEventListener('click', load);
    root.addEventListener('sfi-language', load);
    root.addEventListener('pagehide', clear);
    root.addEventListener('pageshow', event => { if (event.persisted) load(); });
    doc.addEventListener('visibilitychange', () => { if (doc.hidden) { clear(); status.textContent = ''; } else load(); });
    load(); return { load };
  }
  root.SFIManufacturerUI = { associations, details, contextParams };
})(typeof window === 'undefined' ? globalThis : window);
