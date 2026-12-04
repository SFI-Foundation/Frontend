/* Private local API view. Confidential records stay in memory; no browser storage. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  if (!$('manufacturerRecords')) return;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const value = v => v ? escape(v) : `<span class="sfi-records-review">${escape(t('Missing / unconfirmed'))}</span>`;
  let data = null, selected = null, requestId = 0;
  const api = () => window.SFI_API_BASE;
  const t = key => window.SFIRecordText?.t(key) || key;
  const recordState = (kind,key) => data?.record_states?.find(s=>s.record_type===kind&&s.record_key===String(key));
  function archived(kind,key) {
    if(recordState(kind,key)?.archived)return true;
    if(kind==='products'){
      const p=data.products.find(p=>p.id===Number(key));
      return !!p&&(archived('manufacturers',p.manufacturer_id)||archived('enrollments',p.enrollment_id));
    }
    return false;
  }
  const filters = ['recordsManufacturer','recordsSpec','recordsSearch','recordsStatus'];
  function clearPrivate(message, loading=false) {
    data = null; selected = null;
    for (const id of ['recordsOverview','recordsModels','recordsDetail','recordsUnlinked']) $(id).replaceChildren();
    $('recordsManufacturer').innerHTML = `<option value="" data-record-text="All manufacturers">${escape(t('All manufacturers'))}</option>`;
    $('recordsSpec').innerHTML = `<option value="" data-record-text="All programs">${escape(t('All programs'))}</option>`;
    if(!loading)for(const id of ['recordsSearch','recordsStatus'])$(id).value='';
    for(const id of ['recordsCount','recordsUnlinkedCount','recordsAsOf'])$(id).textContent='';
    $('recordsContent').hidden = true;
    if($('recordsImportLink'))$('recordsImportLink').hidden=true;
    $('recordsMessage').textContent = message;
    window.dispatchEvent(new CustomEvent('sfi-records-cleared',{detail:{loading}}));
  }
  const links = p => p.associations.filter(a=>!recordState('associations',`${p.id}:${a.test_id}`)?.archived).map(a => ({...data.tests.find(t => t.id === a.test_id), association:a})).filter(test=>!recordState('tests',test.id)?.archived&&!recordState('reports',test.report_id)?.archived);
  const manufacturer = id => data.manufacturers.find(m => m.id === id)?.name || '';
  function badge(status) {
    const tone = status === 'Elapsed' ? 'is-bad' : ['Unknown date','Expires today','Expiring soon'].includes(status) ? 'is-pending' : '';
    return `<span class="sfi-records-status ${tone}">${escape(t(status))}</span>`;
  }
  function testTable(tests) {
    if (!tests.length) return `<p>${escape(t('No confirmed test association. Required testing needs review.'))}</p>`;
    const headers=['Test type','Report','Current test','Expiration','Date status','Outcome'];
    return `<div class="sfi-records-table" role="region" aria-label="${escape(t('Test reports'))}" tabindex="0"><table class="sfi-records-tests"><caption>${escape(t('Test reports'))}</caption><thead><tr>${headers.map(label=>`<th scope="col">${escape(t(label))}</th>`).join('')}</tr></thead><tbody>${tests.map(test => `<tr><th scope="row">${value(test.test_type)}${test.association?.state==='needs_review'?`<small class="sfi-records-review">${escape(t('Coverage unconfirmed'))}</small>`:''}</th><td>${value(test.report_number)}${test.shared?`<details><summary>${escape(t('Shared report'))}</summary><ul>${(test.shared_models||test.affected_models).map(p=>`<li>${escape(p.name)}</li>`).join('')}</ul></details>`:''}</td><td>${value((test.date_state==='confirmed'||recordState('tests',test.id)?.details?.dates_reviewed)?test.current_date:test.current_date_raw)}</td><td>${value((test.date_state==='confirmed'||recordState('tests',test.id)?.details?.dates_reviewed)?test.expiration_date:test.expiration_raw)}</td><td>${badge(test.status)}${!['source_stated','confirmed'].includes(test.date_state)?`<small class="sfi-records-review">${escape(t('Dates need review'))}</small>`:''}</td><td>${escape(t(({passed:'Passed',failed:'Failed',inconclusive:'Inconclusive'})[test.result]||'Unconfirmed'))}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function renderDetail(product) {
    const detail = $('recordsDetail');
    if (!product) { detail.innerHTML = data.products.length ? `<p>${escape(t('No product selected.'))}</p>` : `<h2>${escape(t('Manufacturer records'))}</h2><p>No product models have been imported. Upload a Word document from Import Records to begin.</p>`; return; }
    const tests = links(product), confirmed = tests.filter(t => t.association.state === 'source_stated');
    const uniqueReminders = new Map();
    for (const test of confirmed) if (test.expiration_date) {
      const key = `${test.report_id}:${test.expiration_date}`;
      if (!uniqueReminders.has(key)) uniqueReminders.set(key, test);
    }
    detail.innerHTML = `<h2 id="recordsProductHeading">${escape(product.name)}</h2><p class="sfi-records-spec">${escape(manufacturer(product.manufacturer_id))} · SFI ${escape(product.specification)} · ${product.classifications.length ? product.classifications.map(escape).join(' / ') : t('Classification missing')}</p><p class="sfi-records-review">${escape(t(product.identity_status==='confirmed'?'Model identifier confirmed':'Model identifier unconfirmed'))} · ${escape(t('Program status'))}: ${escape(t(({unconfirmed:'Unconfirmed',participating:'Participating',inactive:'Inactive'})[product.enrollment_status]||'Unconfirmed'))}</p><details class="sfi-records-disclosure"><summary>${escape(t('Product description & variations'))}</summary><p class="sfi-records-source">${escape(product.description)}</p>${product.variations.length ? `<ul>${product.variations.map(v => `<li>${escape(v)}</li>`).join('')}</ul>` : '<p>Materials and variations missing / unconfirmed.</p>'}<p class="sfi-records-summary">Imported ${escape(product.imported_at)} · Modified ${escape(product.modified_at)}</p></details>${testTable(tests)}
      <details class="sfi-records-reminders sfi-records-disclosure"><summary>${escape(t('Expiration reminder previews'))}</summary>${uniqueReminders.size ? [...uniqueReminders.values()].map(test => `<details class="sfi-records-disclosure"><summary>${escape(test.report_number || 'Report number missing')} · ${escape(test.expiration_date)}${test.shared ? ' · Shared report' : ''}</summary><p class="sfi-records-review">Delivery disabled · Dates ${escape(t(test.date_state==='confirmed'?'staff confirmed':test.date_state==='source_stated'?'as stated':'require confirmation'))}</p>${test.reminders.map(r => `<details><summary>${escape(r.label)} · <time datetime="${escape(r.date)}">${escape(r.date)}</time></summary><p>Manufacturer retesting reminder for report ${escape(test.report_number || '(missing)')}, expiration ${escape(test.expiration_date)}.</p><p>Affected product models: ${test.affected_models.map(p => escape(p.name)).join('; ')}.</p></details>`).join('')}</details>`).join('') : '<p>No confirmed expiration date with confirmed product coverage.</p>'}</details>
      <details class="sfi-records-disclosure"><summary>${escape(t('Source references & interpretation review'))}</summary>${tests.map(t => `<h3>${escape(t.report_number || 'Report number missing')}</h3><p class="sfi-records-source">${escape(t.description)}</p><ul>${t.review.map(w => `<li>${escape(w)}</li>`).join('')}</ul><p>${t.sources.map(s => `${escape(s.reference)} · table ${s.table}, row ${s.row}`).join('<br>')}</p>`).join('')}<p>${escape(t('Only explicitly recorded outcomes and enrollments are confirmed. Required-test completeness is not inferred.'))}</p></details>`;
  }
  function render() {
    if (!data) return;
    const [m,s,q,status] = filters.map(id => $(id).value.trim());
    const products = data.products.filter(p => (window.SFIRecordManagement?.includeArchived()||!archived('products',p.id)) && (!m || String(p.manufacturer_id) === m) && (!s || p.specification === s) && (!q || (p.name+' '+p.description).toLowerCase().includes(q.toLowerCase())) && (!status || links(p).some(t => t.status === status)));
    if (!products.some(p => p.id === selected)) selected = products[0]?.id;
    $('recordsModels').innerHTML = products.map(p => {
      const tests = links(p), states = tests.map(t => t.status);
      const state = ['Elapsed','Expires today','Expiring soon','Unknown date','Future date'].find(s => states.includes(s)) || 'Unknown date';
      return `<li><button type="button" data-product-id="${p.id}" aria-pressed="${p.id === selected}"><span class="sfi-records-model-name"><strong>${escape(p.name)}</strong><span>SFI ${escape(p.specification)} · ${escape(manufacturer(p.manufacturer_id))}</span></span><span class="sfi-records-model-state">${archived('products',p.id)?`<span class="sfi-records-status">${escape(t('Archived'))}</span>`:''}${badge(state)}</span></button></li>`;
    }).join('') || `<li class="sfi-records-empty">${data.products.length ? 'No products match these filters.' : 'No product models have been imported.'}</li>`;
    $('recordsCount').textContent = `${products.length} of ${data.products.length} product models`;
    renderDetail(products.find(p => p.id === selected));
    const chosen=products.find(p=>p.id===selected);
    if(chosen)window.SFIRecordManagement?.decorate({...chosen,archived:!!recordState('products',chosen.id)?.archived},data);
    const unlinked = data.tests.filter(t => data.unassociated_tests.includes(t.id) && (!m || String(t.manufacturer_id) === m));
    $('recordsUnlinkedCount').textContent = `(${unlinked.length})`;
    $('recordsUnlinked').innerHTML = unlinked.length ? '<p>These source tests have no confirmed model coverage. Matching materials are review candidates only.</p>'+testTable(unlinked)+unlinked.map(t => `<details><summary>${escape(t.report_number || 'Missing report number')}</summary><p class="sfi-records-source">${escape(t.description)}</p><ul>${t.review.map(w => `<li>${escape(w)}</li>`).join('')}</ul></details>`).join('') : '<p>No test associations require review.</p>';
  }
  async function load() {
    const ticket = ++requestId;
    const previous=data?{selected,filters:filters.map(id=>$(id).value)}:null;
    clearPrivate('Checking staff access…',true);
    try {
      const response = await fetch(api()+'/api/sfi/private/manufacturers', {credentials:'include',cache:'no-store'});
      if (ticket !== requestId) return;
      if ([401,403].includes(response.status)) {
        clearPrivate(response.status === 401 ? 'Sign in with your authorized staff account.' : 'This account is not authorized for confidential records.');
        $('recordsLogin').hidden = false; return;
      }
      if (!response.ok) throw new Error();
      const payload = await response.json();
      if (ticket !== requestId) return;
      data = payload;
      if($('recordsImportLink'))$('recordsImportLink').hidden=!data.capabilities?.document_imports;
      $('recordsLogin').hidden = true; $('recordsContent').hidden = false;
      $('recordsMessage').textContent = '';
      const labels = {manufacturers:'Manufacturers',models:'Product models',reports:'Test reports',expiring_soon:'Expiring soon',elapsed:'Elapsed dates'};
      $('recordsOverview').innerHTML = Object.entries(labels).map(([k,label]) => `<div><dt data-record-text="${label}">${escape(t(label))}</dt><dd>${data.overview[k]}</dd></div>`).join('');
      $('recordsAsOf').textContent = `As of ${data.as_of}${data.timezone ? ` (${data.timezone})` : ""}. ${data.date_note}`;
      $('recordsManufacturer').innerHTML = `<option value="" data-record-text="All manufacturers">${escape(t('All manufacturers'))}</option>`+data.manufacturers.map(m => `<option value="${m.id}">${escape(m.name)}</option>`).join('');
      $('recordsSpec').innerHTML = `<option value="" data-record-text="All programs">${escape(t('All programs'))}</option>`+[...new Set(data.products.map(p => p.specification))].map(s => `<option>${escape(s)}</option>`).join('');
      if(previous){selected=previous.selected;filters.forEach((id,i)=>$(id).value=previous.filters[i]);}
      render();
      window.dispatchEvent(new CustomEvent('sfi-records-loaded',{detail:data}));
    } catch {
      if (ticket === requestId) clearPrivate('Records unavailable. Refresh to retry.');
    }
  }
  $('recordsModels').addEventListener('click', e => {
    const button = e.target.closest('[data-product-id]');
    if (button) { selected = Number(button.dataset.productId); render(); $('recordsModels').querySelector(`[data-product-id="${selected}"]`)?.focus(); }
  });
  filters.forEach(id => $(id).addEventListener(id === 'recordsSearch' ? 'input' : 'change', render));
  $('recordsClear').addEventListener('click', () => { filters.forEach(id => $(id).value = ''); render(); });
  $('recordsRefresh').addEventListener('click', load);
  $('recordsLogin').addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.currentTarget, button = form.querySelector('button'); button.disabled = true;
    try {
      const response = await fetch(api()+'/api/authenticate',{method:'POST',credentials:'include',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({uid:form.elements.uid.value,password:form.elements.password.value})});
      form.elements.password.value = '';
      if (!response.ok) { $('recordsMessage').textContent = 'Sign in unsuccessful.'; return; }
      await window.SFIAuth?.refresh(true); window.SFIAuth?.notifyChange(); await load();
    } catch { $('recordsMessage').textContent = 'Sign in unavailable. Try again.'; }
    finally { button.disabled = false; }
  });
  window.addEventListener('sfi-session', e => {
    if (['guest','loading','unavailable'].includes(e.detail.state)) { requestId++; clearPrivate('Sign in with your authorized staff account.'); $('recordsLogin').hidden = false; }
    else if (e.detail.state === 'authenticated') load();
  });
  // A restored history entry must reauthorize before confidential content appears.
  window.addEventListener('pagehide', () => { requestId++; clearPrivate('Checking staff access…'); });
  window.addEventListener('pageshow', e => { if (e.persisted) load(); });
  load();

  const importChannel=typeof BroadcastChannel==='function'?new BroadcastChannel('sfi-manufacturer-imports'):null;
  if(importChannel)importChannel.onmessage=event=>{if(event.data==='changed')$('recordsRefresh')?.click();};
  window.addEventListener('sfi-manufacturer-imported',()=>$('recordsRefresh')?.click());
  window.addEventListener('sfi-records-filter',render);
  window.addEventListener('sfi-record-access-denied',()=>{requestId++;clearPrivate('Sign in with your authorized staff account.');$('recordsLogin').hidden=false;});
})();
