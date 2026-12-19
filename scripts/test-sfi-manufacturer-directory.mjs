import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { execFileSync } from 'node:child_process';
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const tick = () => new Promise(resolve => setTimeout(resolve, 10));
const alpha = { manufacturer_id: 'fictional-alpha', display_name: 'FICTIONAL Alpha', verification_status: 'approved' };
const beta = { ...alpha, manufacturer_id: 'fictional-beta', display_name: 'FICTIONAL Beta' };
const spec = { id: 73, canonical_id: '16.1', spec_number: '16.1', product_name: 'Synthetic catalog', categories: [] };
const response = (body, status = 200) => ({ ok: status === 200, status, json: async () => body });
const page = (items, total = items.length, number = 1, limit = 200) => response({ items, total, page: number, limit });
function fixture(handler, { detail = false, search = '', spanish = false, broadcast } = {}) {
  const dom = new JSDOM(read(detail ? 'navigation/sfi-manufacturer.md' : 'navigation/sfi-specs.md'), { runScripts: 'outside-only', url: `http://localhost:4501/Frontend/${detail ? 'sfi-manufacturer' : 'sfi-specs'}/${search}` });
  const w = dom.window, doc = w.document, calls = [];
  if (broadcast) w.BroadcastChannel = broadcast;
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event('close')); };
  if (spanish) w.localStorage.setItem('sitePreferences', '{"language":"es"}');
  w.fetch = async (url, options) => {
    const u = new URL(url); calls.push({ url: u, options });
    if (u.pathname.endsWith('/categories')) return response(['Auto Racing']);
    if (u.pathname.endsWith('/stats')) return response({ by_category: {} });
    if (/\/specs(?:\/search)?$/.test(u.pathname)) return response({ items: [spec], total: 1 });
    return handler(u, options);
  };
  for (const file of ['localization', 'manufacturer-directory', 'manufacturer-ui', 'spec-search']) w.eval(read(`assets/js/sfi/${file}.js`));
  doc.getElementById('sfiResults')?.setAttribute('data-manufacturer-path', '/Frontend/sfi-manufacturer/');
  doc.getElementById('sfiManufacturerBack')?.setAttribute('href', '/Frontend/sfi-specs/');
  const app = detail ? w.SFIManufacturerUI.details({ api: 'http://backend.test/api/sfi' }) : w.SFISpecSearch.mount({ api: 'http://backend.test/api/sfi' });
  return { dom, w, doc, app, calls, async open() { await app.load(); doc.querySelector('[data-manufacturers-for]').click(); await tick(); }, close() { dom.window.close(); } };
}
test('canonical catalog ID, lazy paginated complete list, new-tab stable links and no-store public requests', async () => {
  const f = fixture(u => u.searchParams.get('page') === '1' ? page([alpha], 2, 1, 1) : page([beta], 2, 2, 1));
  try {
    await f.app.load(); assert.equal(f.calls.filter(c => c.url.pathname.includes('manufacturers')).length, 0);
    f.doc.querySelector('[data-manufacturers-for]').click(); await tick();
    const calls = f.calls.filter(c => c.url.pathname.includes('manufacturers'));
    assert.equal(calls.length, 2); assert.equal(calls[0].url.pathname, '/api/sfi/specs/73/manufacturers');
    assert.equal(calls[1].url.searchParams.get('page'), '2');
    for (const { options } of calls) { assert.equal(options.credentials, 'omit'); assert.equal(options.cache, 'no-store'); assert.ok(options.signal); }
    const links = f.doc.querySelectorAll('#sfiManufacturerDialog li a'); assert.equal(links.length, 2);
    assert.equal(new URL(links[0].href).pathname, '/Frontend/sfi-manufacturer/'); assert.equal(new URL(links[0].href).searchParams.get('id'), alpha.manufacturer_id);
    assert.equal(links[0].target, '_blank'); assert.equal(links[0].rel, 'noopener noreferrer');
    assert.match(f.doc.querySelector('[data-manufacturer-summary]').textContent, /Alpha.*Beta/);
    assert.match(f.doc.querySelector('#sfiManufacturerDialog').textContent, /2 published/);
    f.doc.querySelector('#sfiManufacturerDialog button').click();
    assert.equal(f.doc.activeElement.dataset.manufacturersFor, '73'); assert.match(f.doc.querySelector('[data-manufacturer-summary]').textContent, /Alpha.*Beta/);
    f.doc.querySelector('[data-manufacturers-for]').click(); await tick();
    assert.equal(f.calls.filter(c => c.url.pathname.includes('manufacturers')).length, 4, 'reopening refetches approvals');
  } finally { f.close(); }
});
test('loading, single association, empty, disabled directory, network/HTTP errors and retry', async () => {
  for (const kind of ['single', 'empty', 'disabled', 'network', 'server', 'http']) {
    let resolve;
    const f = fixture(() => new Promise(r => { resolve = r; }));
    try {
      await f.app.load(); f.doc.querySelector('[data-manufacturers-for]').click();
      assert.match(f.doc.querySelector('#sfiManufacturerDialog').textContent, /Loading manufacturer/);
      if (kind === 'network') resolve(Promise.reject(new Error('private raw response')));
      else resolve(kind === 'single' ? page([alpha]) : kind === 'empty' ? page([]) : response({}, { disabled: 404, server: 503, http: 500 }[kind]));
      await tick();
      const text = f.doc.querySelector('#sfiManufacturerDialog').textContent;
      assert.doesNotMatch(text, /private raw response|uncertified|withdrawn|suspended/);
      assert.match(text, kind === 'single' ? /1 published/ : kind === 'empty' ? /No published/ : kind === 'disabled' ? /unavailable/ : kind === 'server' ? /503/ : /retry/i);
      const retry = f.doc.querySelector('#sfiManufacturerDialog .sfi-context-body button');
      assert.equal(retry.hidden, ['single', 'empty'].includes(kind));
      if (!retry.hidden) { retry.click(); resolve(page([alpha])); await tick(); assert.equal(f.doc.querySelectorAll('#sfiManufacturerDialog li').length, 1); }
    } finally { f.close(); }
  }
});
test('pagination failures discard partial lists and reject inconsistent, duplicate and unbounded responses', async () => {
  for (const mode of ['failure', 'duplicate', 'total', 'page', 'short', 'unbounded']) {
    const f = fixture(u => {
      if (u.searchParams.get('page') === '1') return mode === 'unbounded' ? page([alpha], 20001) : mode === 'short' ? page([], 2, 1, 1) : page([alpha], 2, 1, 1);
      return mode === 'failure' ? response({}, 503) : mode === 'duplicate' ? page([alpha], 2, 2, 1) : mode === 'total' ? page([beta], 3, 2, 1) : page([beta], 2, 1, 1);
    });
    try { await f.open(); assert.equal(f.doc.querySelectorAll('#sfiManufacturerDialog li').length, 0); assert.equal(f.doc.querySelector('#sfiManufacturerDialog .sfi-context-body button').hidden, false); }
    finally { f.close(); }
  }
});
test('stale manufacturer response after close, retry, or rapidly changing search never resurrects approvals', async () => {
  const pending = [];
  const f = fixture((url, options) => new Promise(resolve => pending.push({ resolve, options })));
  try {
    await f.app.load(); const open = () => f.doc.querySelector('[data-manufacturers-for]').click(); open();
    f.doc.querySelector('#sfiManufacturerDialog button').click(); assert.equal(pending[0].options.signal.aborted, true);
    open(); pending[1].resolve(page([beta])); await tick(); pending[0].resolve(page([alpha])); await tick();
    assert.doesNotMatch(f.doc.querySelector('#sfiManufacturerDialog').textContent, /FICTIONAL Alpha/);
    f.doc.querySelector('#sfiSearch').dispatchEvent(new f.w.Event('input')); assert.equal(f.doc.querySelector('#sfiManufacturerDialog').open, false);
    assert.equal(f.doc.querySelectorAll('#sfiManufacturerDialog li').length, 0);
    assert.equal(f.doc.querySelector('[data-manufacturer-summary]'), null);
  } finally { f.close(); }
});
test('direct manufacturer navigation, allowlisting, optional fields, unsafe URLs and text-only data', async () => {
  const payload = { ...alpha, display_name: '<img src=x onerror=alert(1)>', website: 'javascript:alert(1)', contact_name: '<script>bad()</script>', email: 'public@example.invalid', phone: '+1 TEST', address: 'FICTIONAL public address', expiration_date: 'SECRET-FIELD', notes: 'SECRET-FIELD', password: 'SECRET-FIELD' };
  const f = fixture(u => u.pathname.endsWith('/specifications') ? page([{ id: 73, spec_number: '16.1', product_name: '<svg onload=alert(1)>', verification_status: 'approved', test_date: 'SECRET-FIELD' }]) : response(payload), { detail: true, search: '?id=fictional-alpha&q=helmet&category=Auto%20Racing&page=2&limit=10&return=https://evil.test' });
  try {
    await tick(); const host = f.doc.querySelector('#sfiManufacturerDetails');
    assert.equal(host.querySelector('img,script,svg'), null); assert.doesNotMatch(host.textContent, /SECRET-FIELD|javascript:/);
    assert.match(host.textContent, /<img.*<script>.*public@example.invalid/s);
    const back = new URL(f.doc.querySelector('#sfiManufacturerBack').href); assert.equal(back.pathname, '/Frontend/sfi-specs/'); assert.equal(back.searchParams.get('page'), '2'); assert.equal(back.searchParams.has('return'), false);
    assert.equal(new URL(host.querySelector('li a').href).searchParams.get('q'), '16.1');
    assert.deepEqual(Object.keys(f.w.SFIManufacturerDirectory.profile(payload)).sort(), ['address', 'contact_name', 'display_name', 'email', 'manufacturer_id', 'phone', 'verification_status', 'website']);
  } finally { f.close(); }
  const optional = fixture(u => u.pathname.endsWith('/specifications') ? page([]) : response(alpha), { detail: true, search: '?id=fictional-alpha' });
  try { await tick(); assert.equal(optional.doc.querySelectorAll('dt').length, 0); assert.match(optional.doc.querySelector('#sfiManufacturerDetails').textContent, /No published/); } finally { optional.close(); }
});
test('unknown/withdrawn details and a failing association page hide prior profile and internal status', async () => {
  for (const code of [404, 503]) {
    const f = fixture(u => u.pathname.endsWith('/specifications') ? response({}, code) : response(alpha), { detail: true, search: '?id=fictional-alpha' });
    try { await tick(); assert.equal(f.doc.querySelector('#sfiManufacturerDetails').textContent, ''); assert.match(f.doc.querySelector('#sfiManufacturerStatus').textContent, /unavailable/); assert.doesNotMatch(f.doc.body.textContent, /withdrawn|held|suspended/); } finally { f.close(); }
  }
  const f = fixture(() => response({}, 404), { detail: true, search: '?id=unknown-manufacturer' });
  try { await tick(); assert.match(f.doc.querySelector('#sfiManufacturerStatus').textContent, /unavailable/); } finally { f.close(); }
});
test('dialog accessible name, keyboard wrap, Escape and Spanish public labels preserve literal names', async () => {
  const f = fixture(() => page([alpha]), { spanish: true });
  try {
    await f.open(); const dialog = f.doc.querySelector('#sfiManufacturerDialog'), close = dialog.querySelector('button'), link = dialog.querySelector('a');
    assert.equal(dialog.getAttribute('aria-labelledby'), 'sfiManufacturerTitle'); assert.match(dialog.querySelector('h2').textContent, /Fabricantes para SFI 16.1/);
    assert.equal(close.textContent, 'Cerrar'); assert.match(dialog.textContent, /Asociación pública aprobada/); assert.equal(link.textContent, alpha.display_name); assert.equal(link.getAttribute('translate'), 'no');
    link.focus(); link.dispatchEvent(new f.w.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })); assert.equal(f.doc.activeElement, close);
    close.dispatchEvent(new f.w.KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true })); assert.equal(f.doc.activeElement, link);
    dialog.dispatchEvent(new f.w.Event('cancel', { cancelable: true })); assert.equal(dialog.open, false); assert.equal(f.doc.activeElement.dataset.manufacturersFor, '73');
  } finally { f.close(); }
});
test('external URL validation and non-approved payloads fail closed', () => {
  const f = fixture(() => page([]));
  try {
    const d = f.w.SFIManufacturerDirectory;
    for (const url of ['javascript:alert(1)', 'data:text/html,x', 'ftp://example.invalid', '//example.invalid', 'https://user:password@example.invalid']) assert.equal(d.website(url), null);
    assert.equal(d.website('https://example.invalid'), 'https://example.invalid/');
    for (const status of ['pending', 'withdrawn', 'approved ', 'APPROVED']) assert.throws(() => d.profile({ ...alpha, verification_status: status }));
    assert.throws(() => d.profile({ ...alpha, manufacturer_id: '../private' }));
    assert.doesNotMatch(f.w.SFISpecSearch.card({ ...spec, id: undefined }), /data-manufacturers-for/);
    assert.match(f.w.SFISpecSearch.card(spec), /data-manufacturers-for="73"/);
  } finally { f.close(); }
});
test('search return context restores category/page/limit and uses local routing only', async () => {
  const f = fixture(() => page([]), { search: '?q=helmet&category=Auto%20Racing&page=2&limit=10' });
  try { await f.app.load(); const url = f.calls.find(c => /\/specs\/search$/.test(c.url.pathname)).url; assert.equal(url.searchParams.get('page'), '2'); assert.equal(url.searchParams.get('limit'), '10'); assert.equal(url.searchParams.get('category'), 'Auto Racing'); } finally { f.close(); }
});
test('production source excludes development config, fixtures and private directory APIs', () => {
  const source = read('assets/js/sfi/manufacturer-directory.js') + read('assets/js/sfi/manufacturer-ui.js');
  assert.doesNotMatch(source, /localStorage|sessionStorage|\/private\/|fictional-directory/);
  assert.match(read('_plugins/directory_preview_guard.rb'), /Jekyll.env == 'development'/);
  assert.match(read('_config.yml'), /- tests\n/);
  const built = process.env.SFI_BUILT_SITE;
  if (built) {
    assert.doesNotMatch(readFileSync(built + '/assets/js/sfi/api-base.js', 'utf8'), /8607|fictional-directory/);
    assert.doesNotMatch(readFileSync(built + '/sfi-manufacturer/index.html', 'utf8'), /FICTIONAL TEST|fictional-directory|8607/);
  }
});
test('development preview guard refuses production, missing opt-in and private feature combinations', () => {
  const script = `
    require 'ostruct'
    module Jekyll
      def self.env; ENV.fetch('JEKYLL_ENV'); end
      module Errors; class FatalException < StandardError; end; end
      module Hooks
        def self.register(*args)
          config = {'sfi_directory_preview' => ENV['PREVIEW'] == 'true', 'sfi_api_base' => ENV.fetch('API')}
          config['sfi_private_manufacturers'] = ENV['PRIVATE'] == 'true'
          yield OpenStruct.new(config: config)
        end
      end
    end
    load ARGV.fetch(0)
  `;
  const run = (env) => execFileSync('ruby', ['-e', script, new URL('../_plugins/directory_preview_guard.rb', import.meta.url).pathname], { env: { ...process.env, JEKYLL_ENV: 'development', PREVIEW: 'true', API: 'http://127.0.0.1:8607', ...env }, stdio: 'pipe' });
  run({});
  for (const env of [{ JEKYLL_ENV: 'production' }, { PREVIEW: 'false' }, { PRIVATE: 'true' }, { API: 'http://localhost:8605' }]) assert.throws(() => run(env));
  run({ JEKYLL_ENV: 'production', PREVIEW: 'false', API: '' });
});
test('bounded pagination never issues more than 100 requests or reports a partial list', async () => {
  let count = 0;
  const f = fixture(u => { count++; return page([{ ...alpha, manufacturer_id: 'fictional-' + count }], 101, Number(u.searchParams.get('page')), 1); });
  try {
    await assert.rejects(f.w.SFIManufacturerDirectory.client({ api: 'http://backend.test/api/sfi' }).bySpec(73), error => error.kind === 'pagination');
    assert.equal(count, 100);
  } finally { f.close(); }
});
test('a neutral detail 404 invalidates and refetches a prior open association list', async () => {
  const channels = [];
  class Channel { constructor() { channels.push(this); } postMessage(data) { for (const target of channels) if (target !== this) target.onmessage?.({ data }); } }
  let count = 0;
  const search = fixture(() => page([++count === 1 ? alpha : beta]), { broadcast: Channel });
  let details;
  try {
    await search.open(); assert.match(search.doc.querySelector('#sfiManufacturerDialog').textContent, /FICTIONAL Alpha/);
    details = fixture(() => response({}, 404), { detail: true, search: '?id=fictional-alpha', broadcast: Channel });
    await tick();
    assert.match(search.doc.querySelector('#sfiManufacturerDialog').textContent, /FICTIONAL Beta/);
    assert.doesNotMatch(search.doc.querySelector('#sfiManufacturerDialog').textContent, /FICTIONAL Alpha/);
    assert.equal(count, 2);
  } finally { search.close(); details?.close(); }
});
test('late detail responses cannot replace a newer profile after cancellation', async () => {
  const pending = [];
  const f = fixture((u, options) => u.pathname.endsWith('/specifications') ? page([]) : new Promise(resolve => pending.push({ resolve, options })), { detail: true, search: '?id=fictional-alpha' });
  try {
    const newest = f.app.load(); assert.equal(pending[0].options.signal.aborted, true);
    pending[1].resolve(response(beta)); await newest;
    pending[0].resolve(response(alpha)); await tick();
    assert.equal(f.doc.querySelector('#sfiManufacturerDetails h2').textContent, beta.display_name);
  } finally { f.close(); }
});
