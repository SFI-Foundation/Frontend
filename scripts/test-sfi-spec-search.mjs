import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { JSDOM } from 'jsdom';

const source = readFileSync(new URL('../assets/js/sfi/spec-search.js', import.meta.url), 'utf8');
const page = readFileSync(new URL('../navigation/sfi-specs.md', import.meta.url), 'utf8');
const item = { id: 1, canonical_id: '16.1', spec_number: '16.1', product_name: 'Driver Restraints', description: 'Demo description', categories: ['Auto Racing', 'Drag Racing'], revision_date: 'March 1, 2026', recertification_rules: [{ product: 'Demo', period: '2 Years' }], document_status: 'verified_current', view_spec_url: 'https://sfifoundation.com/wp-content/pdfs/specs/Spec_16.1.pdf' };
const settle = () => new Promise(resolve => setTimeout(resolve, 5));
function setup(handler, preferences = null) {
  const dom = new JSDOM(page, { url: 'http://localhost:4000/Frontend/sfi-specs/', runScripts: 'outside-only' });
  dom.window.fetch = async () => { throw new Error('Unexpected default fetch'); };
  if (preferences) {
    dom.window.eval(readFileSync(new URL('../assets/js/sfi/preferences.js', import.meta.url), 'utf8'));
    dom.window.SFIPreferences.update(dom.window.JSON.parse(JSON.stringify(preferences)));
  }
  dom.window.eval(source);
  const calls = [];
  const fetch = async url => {
    const parsed = new URL(url); calls.push(parsed);
    if (parsed.pathname.endsWith('/categories')) return { ok: true, json: async () => ['Auto Racing', 'Drag Racing'] };
    if (parsed.pathname.endsWith('/stats')) return { ok: true, json: async () => ({ by_category: { 'Auto Racing': 1, 'Drag Racing': 1 } }) };
    return handler(parsed);
  };
  const app = dom.window.SFISpecSearch.mount({ api: 'http://backend.test/api/sfi', fetch });
  return { dom, app, calls, doc: dom.window.document };
}
const result = (items = [item], total = items.length) => ({ ok: true, json: async () => ({ items, total, page: 1, limit: 20 }) });

test('accessible API search, category overlap, clear, pagination and labels', async () => {
  const { dom, app, calls, doc } = setup(() => result([item, item], 21));
  await app.load(); await settle();
  assert.equal(doc.querySelectorAll('#sfiResults article').length, 1);
  assert.match(doc.getElementById('sfiResults').textContent, /Current revision: March 1, 2026/);
  assert.match(doc.getElementById('sfiResults').textContent, /Auto Racing.*Drag Racing/s);
  assert.equal(doc.querySelector('label[for="sfiSearch"]').textContent, 'Specification number or product name');
  assert.equal(doc.getElementById('sfiCount').getAttribute('role'), 'status');
  const pdf=doc.querySelector('#sfiResults button[data-spec-pdf]');
  assert.equal(pdf.dataset.specPdf,'1');
  assert.equal(pdf.dataset.specUrl,item.view_spec_url);
  assert.equal(pdf.type,'button');
  doc.getElementById('sfiSearch').value = '  16.1   ';
  doc.getElementById('sfiSearchForm').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
  await settle();
  assert.equal(calls.at(-1).pathname, '/api/sfi/specs/search');
  assert.equal(calls.at(-1).searchParams.get('q'), '16.1');
  assert.equal(calls.at(-1).searchParams.get('format'), 'page');
  doc.getElementById('sfiCategorySelect').value='Drag Racing';doc.getElementById('sfiCategorySelect').dispatchEvent(new dom.window.Event('change',{bubbles:true})); await settle();
  assert.equal(calls.at(-1).searchParams.get('category'), 'Drag Racing');
  assert.equal(doc.getElementById('sfiCategorySelect').value,'Drag Racing');
  doc.getElementById('sfiNext').click(); await settle();
  assert.equal(calls.at(-1).searchParams.get('page'), '2');
  assert.equal(doc.activeElement.id, 'sfiCount');
  doc.getElementById('sfiClear').click(); await settle();
  assert.equal(doc.activeElement.id, 'sfiSearch');
  assert.equal(calls.at(-1).pathname, '/api/sfi/specs');
  assert.equal(doc.getElementById('sfiResults').getAttribute('aria-busy'), 'false');
  dom.window.close();
});

test('pagination waits for a response and does not steal focus from a newer search', async () => {
  let resolve;
  let pending = false;
  const { dom, app, doc, calls } = setup(() => pending ? new Promise(r => { resolve = r; }) : result([item], 60));
  await app.load();
  pending = true;
  doc.getElementById('sfiNext').click();
  assert.equal(doc.getElementById('sfiPrevious').disabled, true);
  assert.equal(doc.getElementById('sfiNext').disabled, true);
  const count = calls.length;
  doc.getElementById('sfiNext').click();
  assert.equal(calls.length, count);
  doc.getElementById('sfiSearch').focus();
  doc.getElementById('sfiSearch').value = 'helmet';
  doc.getElementById('sfiSearch').dispatchEvent(new dom.window.Event('input'));
  resolve(result([item], 60));
  await settle();
  assert.equal(doc.activeElement.id, 'sfiSearch');
  assert.equal(doc.querySelectorAll('#sfiResults article').length, 0);
  dom.window.close();
});

test('refreshing categories keeps the existing dropdown and keyboard focus', async () => {
  const { dom, app, doc } = setup(() => result());
  await app.load(); await settle();
  const selector = doc.getElementById('sfiCategorySelect');
  selector.focus();
  doc.getElementById('sfiRetry').click();
  await settle();
  assert.equal(doc.getElementById('sfiCategorySelect'), selector);
  assert.equal(doc.activeElement, selector);
  assert.equal(selector.options.length, 3);
  dom.window.close();
});

test('failed later pages disable pagination until a successful retry', async () => {
  let failed = false;
  const { dom, app, doc } = setup(() => failed
    ? { ok: false, status: 503 }
    : result([item], 60));
  await app.load();
  failed = true;
  doc.getElementById('sfiNext').click(); await settle();
  assert.equal(doc.getElementById('sfiRetry').hidden, false);
  assert.equal(doc.getElementById('sfiPrevious').disabled, true);
  assert.equal(doc.getElementById('sfiNext').disabled, true);
  failed = false;
  doc.getElementById('sfiRetry').click(); await settle();
  assert.equal(doc.getElementById('sfiPrevious').disabled, false);
  assert.equal(doc.getElementById('sfiNext').disabled, false);
  assert.equal(doc.getElementById('sfiRetry').hidden, true);
  dom.window.close();
});

test('loading, empty and error states have actionable retry', async () => {
  let resolve;
  const { dom, app, doc } = setup(() => new Promise(r => { resolve = r; }));
  const loading = app.load();
  assert.equal(doc.getElementById('sfiResults').getAttribute('aria-busy'), 'true');
  resolve(result([])); await loading;
  assert.equal(doc.getElementById('sfiNoResults').hidden, false);
  assert.match(doc.getElementById('sfiCount').textContent, /^0/);
  const failure = app.load(); resolve({ ok: false, status: 503 }); await failure;
  assert.equal(doc.getElementById('sfiRetry').hidden, false);
  assert.match(doc.getElementById('sfiNoResults').textContent, /503/);
  dom.window.close();
});

test('stale responses never replace newer results', async () => {
  const resolvers = [];
  const { dom, app, doc } = setup(() => new Promise(resolve => resolvers.push(resolve)));
  const first = app.load(); const second = app.load();
  resolvers[1](result([{ ...item, product_name: 'Newest' }])); await second;
  resolvers[0](result([{ ...item, product_name: 'Stale' }])); await first;
  assert.match(doc.getElementById('sfiResults').textContent, /Newest/);
  assert.doesNotMatch(doc.getElementById('sfiResults').textContent, /Stale/);
  dom.window.close();
});

test('unverified, unsafe and outdated links cannot become actions; content escaped', () => {
  const { dom } = setup(() => result());
  const render = dom.window.SFISpecSearch.card;
  for (const change of [{ view_spec_url: 'javascript:alert(1)' }, { view_spec_url: 'https://evil.test/a.pdf' }, { view_spec_url: 'https://sfifoundation.com.evil.test/a.pdf' }, { document_status: 'outdated' }]) {
    const html = render({ ...item, ...change });
    assert.doesNotMatch(html, /<a |data-spec-pdf=/); assert.match(html, /unavailable/);
  }
  const html = render({ ...item, product_name: '<img src=x onerror=alert(1)>', description: '<script>bad()</script>' });
  assert.doesNotMatch(html, /<img|<script>/);
  assert.match(html, /&lt;script&gt;/);
  dom.window.close();
});

test('typing invalidates an in-flight response during the debounce window', async () => {
  const resolvers = [];
  const { dom, app, doc } = setup(() => new Promise(resolve => resolvers.push(resolve)));
  const old = app.load();
  doc.getElementById('sfiSearch').value = '20.1/2';
  doc.getElementById('sfiSearch').dispatchEvent(new dom.window.Event('input'));
  resolvers[0](result([{ ...item, product_name: 'Stale input' }])); await old;
  assert.doesNotMatch(doc.getElementById('sfiResults').textContent, /Stale input/);
  assert.equal(doc.getElementById('sfiResults').getAttribute('aria-busy'), 'true');
  assert.equal(doc.getElementById('sfiNext').disabled, true);
  dom.window.close();
});

test('category and explicit loads cancel a pending debounce without duplicate requests', async () => {
  const { dom, app, doc, calls } = setup(() => result());
  await app.load();
  doc.getElementById('sfiSearch').value = '20.1/1';
  doc.getElementById('sfiSearch').dispatchEvent(new dom.window.Event('input'));
  await app.setCategory('Drag Racing');
  const count = calls.length;
  await new Promise(resolve => setTimeout(resolve, 300));
  assert.equal(calls.length, count);
  assert.equal(calls.at(-1).searchParams.get('q'), '20.1/1');
  dom.window.close();
});

test('all non-current document states expose clear text without actions', () => {
  const { dom } = setup(() => result());
  for (const [status, label] of Object.entries({ not_checked: 'Not checked', rejected: 'Rejected or mismatched', temporarily_unavailable: 'Temporarily unavailable', needs_review: 'Needs manual review' })) {
    const html = dom.window.SFISpecSearch.card({ ...item, document_status: status });
    assert.match(html, new RegExp(label));
    assert.doesNotMatch(html, /<a |data-spec-pdf=/);
  }
  dom.window.close();
});


test('entire cleaned public page initializes without references to removed controls', async () => {
  const dom = new JSDOM(page, { url: 'http://localhost:4000/sfi-specs/', runScripts: 'outside-only' });
  dom.window.SFI_API_BASE = 'http://localhost:8605';
  dom.window.fetch = async url => ({ ok: !url.endsWith('/api/id'), json: async () =>
    url.includes('/categories') ? ['Auto Racing'] : url.includes('/stats') ?
      { total_specs: 1, total_categories: 1, total_subcategories: 0, by_category: {} } :
      { items: [item], total: 1, page: 1, limit: 20 } });
  dom.window.eval(source);
  for (const script of dom.window.document.querySelectorAll('script:not([src])')) dom.window.eval(script.textContent);
  await settle();
  assert.equal(dom.window.document.querySelectorAll('#sfiResults article').length, 1);
  assert.equal(dom.window.document.getElementById('statSpecs'), null);
  assert.match(dom.window.document.getElementById('sfiCount').textContent, /1–1 of 1/);
  dom.window.close();
});

test('homepage query initializes canonical search safely and reset clears category', async () => {
  const query = 'driver suit & <test>';
  const dom = new JSDOM(page, { url: 'http://localhost:4000/sfi-specs/?q=' + encodeURIComponent(query), runScripts: 'outside-only' });
  dom.window.fetch = async () => { throw new Error('Unexpected fetch'); };
  dom.window.eval(source);
  const calls = [];
  const fetch = async url => {
    const parsed = new URL(url); calls.push(parsed);
    return {ok: true, json: async () => parsed.pathname.endsWith('/categories') ? ['Auto Racing'] : parsed.pathname.endsWith('/stats') ? { by_category: { 'Auto Racing': 1 } } : {items: [item], total: 1}};
  };
  const app = dom.window.SFISpecSearch.mount({api:'http://backend.test/api/sfi',fetch});
  await app.load(); await settle();
  assert.equal(dom.window.document.getElementById('sfiSearch').value,query);
  assert.equal(calls.at(-1).searchParams.get('q'),query);
  assert.equal(dom.window.document.querySelector('#sfiResults test'),null);
  await app.setCategory('Auto Racing');
  dom.window.document.getElementById('sfiClear').click(); await settle();
  assert.equal(calls.at(-1).searchParams.get('category'),'all');
  assert.equal(calls.at(-1).searchParams.has('q'),false);
  assert.equal(dom.window.document.getElementById('sfiCategorySelect').value,'all');
  dom.window.close();
});


test('search preferences control page size, safe highlights and metadata without changing ranking or PDF authorization', async () => {
  const {dom,app,doc,calls}=setup(() => result([item,{...item,canonical_id:'3.2',spec_number:'3.2',document_status:'rejected'}],61),
    {resultsPerPage:10,showMetadata:false,pdfIndicators:false,highlightMatches:true});
  doc.getElementById('sfiSearch').value='Driver';
  await app.load();
  assert.equal(calls.at(-1).searchParams.get('limit'),'10');
  assert.equal(calls.at(-1).searchParams.get('sort'),null);
  assert.equal(doc.querySelectorAll('#sfiResults mark').length,2);
  assert.equal(doc.querySelector('#sfiResults .sfi__result-body > div[hidden]').hidden,true);
  assert.equal(doc.querySelector('#sfiResults .sfi__document-status').hidden,true);
  assert.equal(doc.querySelectorAll('#sfiResults [data-spec-pdf]').length,1,'Rejected PDF never acquires an action');
  assert.equal(doc.querySelectorAll('#sfiResults article')[1].querySelector('[data-spec-pdf]'),null);
  doc.getElementById('sfiNext').click(); await settle();
  assert.equal(calls.at(-1).searchParams.get('page'),'2');
  dom.window.SFIPreferences.update(dom.window.JSON.parse('{"resultsPerPage":50}')); await settle();
  assert.equal(calls.at(-1).searchParams.get('page'),'1');
  assert.equal(calls.at(-1).searchParams.get('limit'),'50');
  doc.getElementById('sfiSearch').value='<img src=x>'; await app.load();
  assert.equal(doc.querySelector('#sfiResults img'),null);
  dom.window.close();
});

test('invalid remembered category is reconciled with the canonical category list', async () => {
  const {dom,app,doc,calls}=setup(() => result(),{rememberFilters:true});
  dom.window.SFIPreferences.rememberCategory('Not a real category');
  await app.setCategory('Not a real category'); await settle();
  // Re-mount simulates another visit with the invalid category stored.
  dom.window.SFISpecSearch.mount({api:'http://backend.test/api/sfi',fetch:async url=>{
    const path=new URL(url); calls.push(path);
    return {ok:true,json:async()=>path.pathname.endsWith('/categories')?['Auto Racing']:path.pathname.endsWith('/stats')?{by_category:{}}:{items:[item],total:1}};
  }});
  await settle();
  assert.equal(dom.window.SFIPreferences.readCategory(),'all');
  assert.equal(doc.getElementById('sfiCategorySelect').value,'all');
  dom.window.close();
});
