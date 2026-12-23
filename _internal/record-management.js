/* Staff-only contextual editing. No confidential values, drafts or history in storage. */
(() => {
  'use strict';
  const root=document.getElementById('manufacturerRecords')||document.getElementById('manufacturerManagement')||document.getElementById('expirationWorkspace');if(!root)return;
  const accounts=root.id==='manufacturerManagement',content=document.getElementById(accounts?'manufacturerManagementContent':root.id==='expirationWorkspace'?'expirationContent':'recordsContent');
  const $=id=>document.getElementById(id),t=key=>window.SFIRecordText?.t(key)||key;
  const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const kinds={manufacturers:'Manufacturers',enrollments:'Programs',products:'Products',reports:'Test reports',tests:'Tests',associations:'Associations'};
  const titles={manufacturers:['Add Manufacturer','Edit Manufacturer'],enrollments:['Add Program','Edit Program'],products:['Add Product','Edit Product'],reports:['Add Test Report','Edit Test Report'],tests:['Add Test Entry','Edit Test Entry'],associations:['Add Association','Edit Association']};
  const actions={create:'Create',update:'Update',archive:'Archive',restore:'Restore',associate:'Associate',disassociate:'Disassociate',import_create:'Import create',import_update:'Import update'};
  const fields={manufacturers:['name','contact_name','email','phone','address','website'],enrollments:['manufacturer_id','specification','status'],products:['enrollment_id','name','description','identity_status','materials','variations','classifications'],reports:['manufacturer_id','number','laboratory','supersedes_id'],tests:['report_id','test_type','description','current_date','expiration_date','result','outcome_basis','review_status'],associations:['product_id','test_id','state','basis']};
  const labels={name:'Company name',contact_name:'Contact name',email:'Email',phone:'Phone',address:'Address',website:'Website',manufacturer_id:'Manufacturer',specification:'Specification program',status:'Program status',enrollment_id:'Specification program',description:'Description',identity_status:'Identifier status',materials:'Materials',variations:'Variations',classifications:'Classifications',number:'Report number',laboratory:'Laboratory',supersedes_id:'Supersedes report',report_id:'Report number',test_type:'Test type',current_date:'Test date',expiration_date:'Expiration date',result:'Outcome',outcome_basis:'Outcome basis',review_status:'Interpretation review',product_id:'Product',test_id:'Test entry',state:'Association state',basis:'Association basis',revision:'Revision',archived:'Archived',current_date_raw:'Original test date',expiration_raw:'Original expiration date'};
  const h=key=>`<span data-record-text="${E(key)}">${E(t(key))}</span>`;
  const button=(label,kind,key='',action='edit')=>`<button type="button" data-manage="${action}" data-kind="${kind}" data-key="${E(key)}">${h(label)}</button>`;
  let catalog=null,epoch=0,searchTicket=0,context=null,focusReturn=null,busy=false,historyOffset=0,historyKey='',historyKind='',lastUid=null;
  const pending=new Set();
  content.insertAdjacentHTML('afterbegin',`<section id="managementToolbar" class="sfi-management-toolbar" hidden aria-label="${E(t('Administrative records'))}">${accounts?`<label>${h('Manufacturer')}<select id="managementManufacturer"></select></label>${button('Add Manufacturer','manufacturers','','create')}<button type="button" data-manage="manufacturer">${h('Manage Manufacturer')}</button><button type="button" data-manage="history">${h('Audit History')}</button>`:''}<p id="managementStatus" role="status" aria-live="polite"></p></section>`);
  content.insertAdjacentHTML('beforeend',`<section id="recordAudit" class="sfi-management" hidden aria-labelledby="recordAuditHeading"><header><h1 id="recordAuditHeading">${h('Audit History')}</h1><button type="button" id="auditClose">${h('Close')}</button></header><p id="auditScope"></p><form id="auditFilters" class="sfi-management-grid"><label>${h('Manufacturer')}<select name="manufacturer_id" id="auditManufacturer"></select></label><label>${h('Record type')}<select name="record_type" id="auditType"><option value="">${E(t('All types'))}</option>${Object.entries(kinds).map(([k,v])=>`<option value="${k}" data-record-text="${v}">${E(t(v))}</option>`).join('')}</select></label><label>${h('Action')}<select name="action"><option value="">${E(t('All actions'))}</option>${Object.entries(actions).map(([k,v])=>`<option value="${k}" data-record-text="${v}">${E(t(v))}</option>`).join('')}</select></label><label>${h('Staff')}<select name="actor_id" id="auditStaff"></select></label><label>${h('Start date (UTC)')}<input name="start" type="date"></label><label>${h('End date (UTC)')}<input name="end" type="date"></label><label>${h('Search history')}<input name="query" type="search" maxlength="200" autocomplete="off" data-no-translate></label><button type="submit">${h('Search')}</button></form><p id="auditStatus" role="status" aria-live="polite"></p><div id="auditResults"></div><div class="sfi-management-actions"><button type="button" id="auditPrevious" disabled>${h('Previous')}</button><button type="button" id="auditNext" disabled>${h('Next')}</button></div></section>`);
  root.insertAdjacentHTML('beforeend',`<dialog id="recordEditor" class="sfi-management" aria-labelledby="editorHeading"><header><h2 id="editorHeading"></h2><button type="button" id="editorClose">${h('Close')}</button></header><p id="editorStatus" role="alert" aria-live="assertive"></p><button type="button" id="editorReload" hidden>${h('Reload current values')}</button><div id="editorBody"></div></dialog>`);
  function localize(){root.querySelectorAll('[data-record-text]').forEach(el=>el.textContent=t(el.dataset.recordText));}
  function clear(){
    epoch++;searchTicket++;pending.forEach(c=>c.abort());pending.clear();catalog=null;context=null;
    setHistoryActive(false);$('managementToolbar').hidden=true;$('recordAudit').hidden=true;$('auditResults').replaceChildren();$('auditStatus').textContent='';$('auditFilters').reset();
    $('managementManufacturer')?.replaceChildren();$('managementStatus').textContent='';$('editorBody').replaceChildren();$('editorStatus').textContent='';$('editorHeading').textContent='';$('editorReload').hidden=true;
    for(const id of ['auditManufacturer','auditStaff'])$(id).replaceChildren();$('auditScope').textContent='';historyKey='';historyKind='';historyOffset=0;
    if($('recordEditor').open)$('recordEditor').close();
  }
  async function request(path='',method='GET',body){
    const ticket=epoch,controller=new AbortController();pending.add(controller);const timeout=setTimeout(()=>controller.abort(),15000);
    try{
      const r=await fetch(window.SFI_API_BASE+'/api/sfi/private/records'+path,{method,credentials:'include',cache:'no-store',signal:controller.signal,headers:method==='GET'?undefined:{'Content-Type':'application/json','X-Requested-With':'XMLHttpRequest'},body:body===undefined?undefined:JSON.stringify(body)});
      const d=await r.json();if(ticket!==epoch)throw Object.assign(Error(),{stale:true});
      if(!r.ok){if([401,403].includes(r.status)){clear();window.dispatchEvent(new Event('sfi-record-access-denied'));}throw Object.assign(Error(d.message||'No changes were saved.'),{status:r.status,code:d.code});}return d;
    }catch(e){if(ticket!==epoch)throw Object.assign(Error(),{stale:true});throw e;}finally{clearTimeout(timeout);pending.delete(controller);}
  }
  const opts=(rows,value,label,selected,empty='')=>(empty?`<option value="">${E(t(empty))}</option>`:'')+rows.map(r=>`<option value="${E(r[value])}"${String(r[value])===String(selected)?' selected':''}>${E(label(r))}${r.effectively_archived?' · '+E(t('Archived')):''}</option>`).join('');
  function fillOptions(){
    const selector=$('managementManufacturer');
    if(selector)selector.innerHTML=opts(catalog.manufacturers,'id',r=>r.name,selector.value);
    $('auditManufacturer').innerHTML=opts(catalog.manufacturers,'id',r=>r.name,$('auditManufacturer').value,'All manufacturers');
    $('auditStaff').innerHTML=opts(catalog.staff,'id',r=>r.name,$('auditStaff').value,'All staff');
  }
  async function refreshCatalog(){catalog=await request();fillOptions();$('managementToolbar').hidden=false;localize();window.dispatchEvent(new Event('sfi-records-filter'));}
  function selectedManufacturer(){return Number($('managementManufacturer')?.value)||catalog?.manufacturers[0]?.id;}
  const forManufacturer=kind=>catalog[kind].filter(r=>r.manufacturer_id===selectedManufacturer());
  function decorate(product,data){
    if(!catalog||!data?.capabilities?.record_management)return;
    const detail=$('recordsDetail');if(detail.querySelector('.record-context'))return;
    detail.insertAdjacentHTML('beforeend',`<div class="sfi-management-actions record-context">${button('Edit Product','products',product.id)}${button('Test reports','products',product.id,'reports')}${button('Associations','products',product.id,'associations')}${button('View Change History','products',product.id,'history')}</div>`);
    const seen=new Set();
    for(const row of detail.querySelectorAll('[data-report-id]')){
      const id=Number(row.dataset.reportId);if(!id||seen.has(id))continue;seen.add(id);
      row.lastElementChild.insertAdjacentHTML('beforeend',`<div class="sfi-management-actions record-context">${button('Edit','reports',id)}${button('Certification source','reports',id,'certification')}</div>`);
    }
  }
  window.SFIRecordManagement={decorate,includeArchived:()=>false,t,openCertification:async id=>{if(!window.SFIAuth?.snapshot().user?.manufacturer_access?.staff)return;if(!catalog)await refreshCatalog();await open('reports',String(id),'certification');}};
  function showDialog(title){
    setHistoryActive(false);window.SFIRecordDetails?.close();
    $('editorHeading').textContent=t(title);$('editorStatus').textContent='';$('editorReload').hidden=true;
    if(!$('recordEditor').open){focusReturn=document.activeElement;$('recordEditor').showModal();}
    $('editorClose').focus();
  }
  function close(){if($('recordEditor').open)$('recordEditor').close();context=null;$('editorBody').replaceChildren();focusReturn?.focus();}
  function fail(e){if(e.stale)return;const conflict=e.status===409&&e.code==='conflict';$('editorStatus').textContent=t(conflict?'This record changed. Reload current values before saving.':e.message||'Records unavailable. Refresh to retry.');$('editorReload').hidden=!(context?.key&&conflict);}
  let panelFilter='active';
  async function manufacturerPanel(){
    if(!catalog)return;showDialog('Manage Manufacturer');context=null;
    const id=selectedManufacturer(),m=catalog.manufacturers.find(r=>r.id===id);
    if(!m){$('editorBody').textContent=t('No records available.');return;}
    const visible=kind=>forManufacturer(kind).filter(r=>panelFilter==='all'||Boolean(r.effectively_archived)===(panelFilter==='archived'));
    const entries=(kind,label)=>visible(kind).map(r=>`<li><span data-no-translate>${E(r.name||r.number||(r.specification?'SFI '+r.specification:t('Unconfirmed')))}</span><div class="sfi-management-actions">${button(label,kind,r.id)}${kind==='products'?button('Manage Report Associations',kind,r.id,'associations'):''}${button('View Change History',kind,r.id,'history')}${button(r.archived?'Restore':'Archive',kind,r.id,r.archived?'restore':'archive')}</div></li>`).join('')||`<li>${E(t('No records available.'))}</li>`;
    $('editorBody').innerHTML=`<h3 data-no-translate>${E(m.name)}</h3><p>${E(t(m.effectively_archived?'Archived':'Active'))}</p><div class="sfi-management-actions">${button('Edit Manufacturer','manufacturers',id)}${button('View Change History','manufacturers',id,'history')}${button(m.archived?'Restore':'Archive','manufacturers',id,m.archived?'restore':'archive')}</div>
      <div class="sfi-management-actions">${button('Add Program','enrollments','','create')}${button('Add Product','products','','create')}${button('Add Test Report','reports','','create')}</div>
      <label>${h('Record status')}<select id="managementRecordFilter"><option value="active">${E(t('Active'))}</option><option value="archived">${E(t('Archived'))}</option><option value="all">${E(t('All records'))}</option></select></label>
      <div data-sfi-tabs><div role="tablist" class="sfi-compact-tabs" aria-label="${E(t('Administrative records'))}">
      ${[['enrollments','Programs'],['products','Products'],['reports','Test reports']].map(([kind,label],index)=>`<button type="button" data-sfi-tab role="tab" id="management-tab-${kind}" aria-controls="management-panel-${kind}" aria-selected="${index===0}" tabindex="${index===0?0:-1}">${h(label)} (${visible(kind).length})</button>`).join('')}</div>
      ${[['enrollments','Edit Program'],['products','Edit Product'],['reports','Edit Test Report']].map(([kind,label],index)=>`<section id="management-panel-${kind}" role="tabpanel" aria-labelledby="management-tab-${kind}" ${index?'hidden':''}><ul class="sfi-management-list">${entries(kind,label)}</ul></section>`).join('')}</div>`;
    $('managementRecordFilter').value=panelFilter;
    $('managementRecordFilter').addEventListener('change',e=>{panelFilter=e.target.value;manufacturerPanel();$('managementRecordFilter').focus();});
  }
  function input(kind,field,value){
    let choices=null;const mid=context.manufacturer_id||selectedManufacturer();
    const labelsFor={unconfirmed:'Unconfirmed',confirmed:'Confirmed',participating:'Participating',inactive:'Inactive',needs_review:'Needs review',resolved:'Resolved',passed:'Passed',failed:'Failed',inconclusive:'Inconclusive',source_stated:'Source stated'};
    if(field==='manufacturer_id')choices=catalog.manufacturers.filter(r=>r.id===mid).map(r=>[r.id,r.name]);
    if(field==='specification')choices=[...new Set(catalog.specifications.map(r=>r.number))].map(v=>[v,'SFI '+v]);
    if(field==='enrollment_id')choices=catalog.enrollments.filter(r=>r.manufacturer_id===mid&&!r.effectively_archived).map(r=>[r.id,'SFI '+r.specification]);
    if(field==='report_id'||field==='supersedes_id')choices=catalog.reports.filter(r=>r.manufacturer_id===mid&&String(r.id)!==String(context.kind==='reports'?context.key:'' )&&!r.effectively_archived).map(r=>[r.id,r.number||t('Unconfirmed')]);
    if(field==='product_id')choices=catalog.products.filter(r=>r.manufacturer_id===mid&&!r.effectively_archived).map(r=>[r.id,r.name]);
    if(field==='test_id')choices=catalog.tests.filter(r=>r.manufacturer_id===mid&&!r.effectively_archived).map(r=>[r.id,(catalog.reports.find(report=>report.id===r.report_id)?.number||'')+' · '+r.test_type]);
    const enums={status:['unconfirmed','participating','inactive'],identity_status:['unconfirmed','confirmed'],result:['unconfirmed','passed','failed','inconclusive'],review_status:['needs_review','resolved'],state:['needs_review','source_stated']};
    if(enums[field])choices=enums[field].map(v=>[v,t(labelsFor[v])]);
    const label=kind==='products'&&field==='name'?'Model identifier':labels[field];
    const required=['name','description','number','basis','manufacturer_id','enrollment_id','report_id','product_id','test_id','specification'].includes(field);
    const base=`name="${field}" data-no-translate ${required?'required':''}`;
    let element;
    if(choices)element=`<select ${base}>${field==='supersedes_id'?`<option value="">${E(t('None'))}</option>`:''}${choices.map(([id,label])=>`<option value="${E(id)}"${String(id)===String(value)?' selected':''}>${E(label)}</option>`).join('')}</select>`;
    else if(['description','materials','variations','classifications','address','basis','outcome_basis'].includes(field))element=`<textarea ${base} rows="3" maxlength="${field==='description'?10000:2000}">${E(Array.isArray(value)?value.join('\n'):value)}</textarea>`;
    else element=`<input ${base} type="${field.endsWith('_date')?'date':field==='email'?'email':field==='website'?'url':'text'}" maxlength="${field==='name'||field==='number'?200:500}" value="${E(value)}">`;
    return `<label class="${['description','materials','variations','classifications','basis','outcome_basis'].includes(field)?'is-wide':''}">${E(t(label))}${element}${['materials','variations','classifications'].includes(field)?`<small>${E(t('One value per line'))}</small>`:''}</label>`;
  }
  function certificationFields(row){
    const c=row?.details?.certification||{},select=(name,label,choices,value)=>`<label>${h(label)}<select name="${name}">${choices.map(([key,label])=>`<option value="${key}" ${key===value?'selected':''}>${E(t(label))}</option>`).join('')}</select></label>`;
    return `<p class="is-wide">${h('Source verification and certification status are independent. An overdue date does not establish failure or noncompliance.')}</p>${select('certification_status','Certification status',[['unverified','Unverified'],['pending','Pending'],['approved','Approved'],['expired','Expired'],['renewed','Renewed']],c.status||'unverified')}${select('certification_lifecycle','Record lifecycle',[['active','Active'],['held','Held'],['removed','Removed']],c.lifecycle||'active')}<label class="is-wide">${h('Verification basis')}<textarea name="certification_basis" maxlength="2000" data-no-translate>${E(c.basis||'')}</textarea></label>${[['testing','Testing due date'],['retesting','Retesting due date'],['certification_expiration','Certification expiration']].map(([kind,label])=>{const d=c.deadlines?.find(v=>v.kind===kind)||{};return `<fieldset class="is-wide" data-deadline-kind="${kind}"><legend>${h(label)}</legend><div class="sfi-management-grid"><label>${h('Source date')}<input type="date" name="${kind}_date" value="${E(d.date||'')}"></label>${select(kind+'_verification','Source verification',[['missing','Missing'],['unverified','Unverified'],['confirmed','Confirmed']],d.verification||'missing')}<label class="is-wide">${h('Source reference')}<textarea name="${kind}_source" maxlength="2000" data-no-translate>${E(d.source||'')}</textarea></label></div></fieldset>`;}).join('')}`;
  }
  function certificationValues(form){return {status:form.elements.certification_status.value,lifecycle:form.elements.certification_lifecycle.value,basis:form.elements.certification_basis.value,deadlines:['testing','retesting','certification_expiration'].map(kind=>({kind,date:form.elements[kind+'_date'].value||null,verification:form.elements[kind+'_verification'].value,source:form.elements[kind+'_source'].value}))};}
  async function open(kind,key='',action='edit',preset={}){
    if(!catalog)return;
    showDialog(action==='certification'?'Certification source':action==='archive'?'Archive':action==='restore'?'Restore':titles[kind][key?1:0]);$('editorBody').textContent=t('Loading…');
    const ticket=epoch,row=key?await request('/'+kind+'/'+key):null;if(ticket!==epoch)return;
    context={kind,key,action,row,manufacturer_id:row?.manufacturer_id||context?.manufacturer_id||selectedManufacturer(),preset};
    const extra=row?.details||{},values={...extra,...row,...preset};
    if(kind==='enrollments')values.status=row?.status||'unconfirmed';
    if(kind==='products')values.identity_status=row?.identity_status||'unconfirmed';
    if(kind==='reports')values.supersedes_id=extra.supersedes_id??null;
    if(kind==='tests'){values.result=row?.result||'unconfirmed';values.review_status=extra.review_status||'needs_review';values.outcome_basis=extra.outcome_basis||'';}
    if(kind==='tests'&&row&&!extra.dates_reviewed&&!['source_stated','confirmed'].includes(row.date_state)){
      values.current_date='';values.expiration_date='';
    }
    if(kind==='associations')values.state=row?.state||'needs_review';
    values.manufacturer_id=values.manufacturer_id||context.manufacturer_id;
    const archiving=['archive','restore'].includes(action),affected=row?.affected_products||[];
    $('editorBody').innerHTML=`<form id="recordEditForm"><div class="sfi-management-grid">${action==='certification'?certificationFields(row):archiving?'':fields[kind].map(field=>input(kind,field,values[field]??'')).join('')}</div>${archiving?`<p>${E(t('Archive preserves records, source references and history. It does not mean a test or certification expired.'))}</p>`:''}
      ${kind==='tests'?`<p class="sfi-management-status">${E(t('Unknown dates must stay blank. Only record outcomes explicitly confirmed by a source or staff verification.'))}</p>`:''}
      ${affected.length?`<section class="sfi-management-impact"><h3>${h('Affected products')}</h3><p>${h('This change applies to every product listed below.')}</p><ul>${affected.map(p=>`<li data-no-translate>${E(p.name)}</li>`).join('')}</ul><label class="sfi-management-check"><input id="recordAffected" type="checkbox" required>${h('I reviewed the affected products.')}</label></section>`:''}
      <label>${h('Change reason')}<textarea name="reason" required maxlength="2000" rows="3" data-no-translate></textarea></label><div class="sfi-management-actions"><button id="recordSave" type="submit">${h(archiving?action==='archive'?'Archive':'Restore':'Save changes')}</button><button type="button" data-manage="close">${h('Cancel')}</button></div></form>
      ${row?`<p class="sfi-management-status">${h(row.effectively_archived?'Archived':'Active')}</p><p>${h('Original source values and interpretation flags remain unchanged. Corrections and resolutions are recorded separately in history.')}</p><div><button type="button" class="sfi-btn sfi-btn-outline" aria-haspopup="dialog" data-sfi-dialog-open>${h('Source references')}</button><dialog class="sfi-context-dialog"><header><h2>${h('Source references')}</h2><button type="button" class="sfi-btn sfi-btn-outline" data-sfi-dialog-close><span data-i18n="Close" data-access-text="Close" data-record-text="Close">Close</span></button></header><div class="sfi-context-body"><pre data-no-translate>${E((row.source_refs||[]).map(r=>`#${r.source_id} · ${r.table}:${r.row}${r.original_flags?.length?' · '+r.original_flags.join('; '):''}`).join('\n')||t('None'))}</pre><h3>${h('Original extracted values')}</h3><pre data-no-translate>${E((row.original_source_rows||[]).map(r=>r.table+':'+r.row+' · '+r.cells.map(c=>typeof c==='string'?c:(c.text??JSON.stringify(c))).join(' | ')).join('\n')||t('None'))}</pre></div></dialog></div><div class="sfi-management-actions">${button('View Change History',kind,key,'history')}${button(row.archived?'Restore':kind==='associations'?'Remove Association':'Archive',kind,key,row.archived?'restore':'archive')}</div>`:''}
      ${kind==='reports'&&row&&!archiving&&action!=='certification'?`${button('Certification source','reports',row.id,'certification')}`:''}${kind==='reports'&&row&&!archiving&&action!=='certification'?`<h3>${h('Tests')}</h3>${button('Add Test Entry','tests','','create')} ${catalog.tests.filter(test=>test.report_id===row.id).map(test=>`<p><span data-no-translate>${E(test.test_type||t('Unconfirmed'))}</span> ${button('Edit Test Entry','tests',test.id)}${button('View Change History','tests',test.id,'history')}</p>`).join('')}`:''}`;
    if(row?.effectively_archived&&!archiving)$('recordSave').disabled=true;
    $('recordEditForm').addEventListener('submit',save);$('recordEditForm').querySelector('input,select,textarea')?.focus();
  }
  async function save(e){
    e.preventDefault();if(busy||!context)return;busy=true;const snapshot=context,form=e.currentTarget,button=$('recordSave');button.disabled=true;$('editorStatus').textContent=t('Loading…');
    try{
      const body={reason:form.elements.reason.value,values:{}};
      if(snapshot.action==='certification')body.values=certificationValues(form);else if(!['archive','restore'].includes(snapshot.action))for(const field of fields[snapshot.kind]){
        let value=form.elements[field].value;
        if(['materials','variations','classifications'].includes(field))value=value.split('\n').map(s=>s.trim()).filter(Boolean);
        else if(field.endsWith('_id'))value=value?Number(value):null;
        body.values[field]=value;
      }
      if(snapshot.row){body.revision=snapshot.row.revision;body.impact=snapshot.row.impact;body.affected_products=snapshot.row.affected_products.map(p=>p.id);}
      const path='/'+snapshot.kind+(snapshot.key?'/'+snapshot.key:'')+(snapshot.action==='certification'?'/certification':['archive','restore'].includes(snapshot.action)?'/'+snapshot.action:'');
      await request(path,snapshot.key&&['edit','certification'].includes(snapshot.action)?'PATCH':'POST',body);
      if(context!==snapshot)return;await refreshCatalog();if(context!==snapshot)return;close();window.dispatchEvent(new Event('sfi-records-changed'));$('managementStatus').textContent=t('Saved.');$('recordsRefresh')?.click();
    }catch(error){if(error.status===409&&snapshot.action==='certification'){const latest=await request('/reports/'+snapshot.key).catch(()=>null);if(latest&&context===snapshot){await open('reports',snapshot.key,'certification');$('editorStatus').textContent=t('This record changed. Review the latest source values before saving.');}else if(context===snapshot){context=null;$('editorBody').replaceChildren();fail(error);}}else fail(error);}finally{busy=false;if(button.isConnected)button.disabled=!!context?.row?.effectively_archived&&['edit','certification'].includes(context.action);}
  }
  function readable(value){if(value==null)return '—';if(Array.isArray(value))return value.map(v=>typeof v==='object'?JSON.stringify(v):v).join('\n');if(typeof value==='object')return Object.entries(value).filter(([k])=>k!=='aliases').map(([k,v])=>(labels[k]||k)+': '+readable(v)).join('\n');return String(value);}
  function comparison(before,after){
    const keys=[...new Set([...Object.keys(before),...Object.keys(after)])].filter(k=>!['identity','key','record_type','manufacturer_id','effectively_archived'].includes(k)&&JSON.stringify(before[k])!==JSON.stringify(after[k]));
    return `<div class="sfi-management-table" role="region" tabindex="0" aria-label="${E(t('Record history'))}"><table><thead><tr><th>${h('Field')}</th><th>${h('Before')}</th><th>${h('After')}</th></tr></thead><tbody>${keys.map(k=>`<tr><th>${E(t(labels[k]||k))}</th><td><pre data-no-translate>${E(readable(before[k]))}</pre></td><td><pre data-no-translate>${E(readable(after[k]))}</pre></td></tr>`).join('')}</tbody></table></div>`;
  }
  function setHistoryActive(active){
    (accounts?document.getElementById('manufacturerAccess'):root)?.classList.toggle('sfi-history-active',active);
    $('recordAudit').hidden=!active;
    if(!active&&location.hash==='#history')window.history.replaceState(null,'',location.pathname+location.search);
  }
  function reportsPanel(key){
    const product=catalog.products.find(p=>String(p.id)===key);if(!product)return;
    showDialog('Test reports');context={kind:'report-list',manufacturer_id:product.manufacturer_id};
    const ids=new Set(catalog.associations.filter(a=>a.product_id===product.id&&!a.effectively_archived).map(a=>catalog.tests.find(t=>t.id===a.test_id&&!t.effectively_archived)?.report_id));
    $('editorBody').innerHTML=`<h3 data-no-translate>${E(product.name)}</h3>${button('Add Test Report','reports','','create')}<ul class="sfi-management-list">${catalog.reports.filter(r=>ids.has(r.id)&&!r.effectively_archived).map(r=>`<li><strong data-no-translate>${E(r.number||t('Unconfirmed'))}</strong><div class="sfi-management-actions">${button('Edit Test Report','reports',r.id)}${button('Certification source','reports',r.id,'certification')}${button('View Change History','reports',r.id,'history')}</div></li>`).join('')||`<li>${E(t('No records available.'))}</li>`}</ul>`;
  }
  async function history(kind='',key=''){
    close();window.SFIRecordDetails?.close();setHistoryActive(true);window.history.replaceState(null,'',location.pathname+location.search+'#history');historyKind=kind;historyKey=key;historyOffset=0;$('auditFilters').reset();fillOptions();$('auditType').value=kind;
    $('auditScope').textContent=key?t('Record history')+' · '+t(kinds[kind])+' #'+key:'';$('recordAudit').hidden=false;
    await searchHistory();if($('recordAudit').hidden)return;$('recordAuditHeading').setAttribute('tabindex','-1');$('recordAuditHeading').focus();$('recordAudit').scrollIntoView({block:'start'});
  }
  async function searchHistory(){
    const ticket=++searchTicket;$('auditStatus').textContent=t('Loading…');$('auditPrevious').disabled=true;$('auditNext').disabled=true;
    try{
      const body=Object.fromEntries(new FormData($('auditFilters')));for(const k of ['manufacturer_id','actor_id'])body[k]=body[k]?Number(body[k]):null;
      body.offset=historyOffset;if(historyKey&&body.record_type===historyKind)body.record_key=historyKey;
      const data=await request('/history','POST',body);if(ticket!==searchTicket)return;
      $('auditResults').innerHTML=data.items.map(r=>`<div><button type="button" class="sfi-btn sfi-btn-outline" aria-haspopup="dialog" data-sfi-dialog-open>${E(t(kinds[r.record_type]))} #${E(r.record_key)} · ${E(t(actions[r.action]))} · <time>${E(r.at)}</time> · <span data-no-translate>${E(r.actor)}</span></button><dialog class="sfi-context-dialog"><header><h2>${E(t(kinds[r.record_type]))} #${E(r.record_key)} · ${E(t(actions[r.action]))} · <time>${E(r.at)}</time> · <span data-no-translate>${E(r.actor)}</span></h2><button type="button" class="sfi-btn sfi-btn-outline" data-sfi-dialog-close><span data-i18n="Close" data-access-text="Close" data-record-text="Close">Close</span></button></header><div class="sfi-context-body"><p><strong>${h('Reason')}:</strong> <span data-no-translate>${E(r.reason)}</span></p>${comparison(r.before,r.after)}${r.source_refs?.length?`<div><button type="button" class="sfi-btn sfi-btn-outline" aria-haspopup="dialog" data-sfi-dialog-open>${h('Source references')}</button><dialog class="sfi-context-dialog"><header><h2>${h('Source references')}</h2><button type="button" class="sfi-btn sfi-btn-outline" data-sfi-dialog-close><span data-i18n="Close" data-access-text="Close" data-record-text="Close">Close</span></button></header><div class="sfi-context-body"><pre data-no-translate>${E(r.source_refs.map(s=>'#'+s.source_id+' · '+s.table+':'+s.row).join('\n'))}</pre></div></dialog></div>`:''}</div></dialog></div>`).join('');
      $('auditStatus').textContent=data.total?t('History results')+': '+data.total:t('No audit events match these filters.');$('auditPrevious').disabled=historyOffset===0;$('auditNext').disabled=historyOffset+data.items.length>=data.total;
    }catch(error){if(!error.stale&&ticket===searchTicket){$('auditResults').replaceChildren();$('auditStatus').textContent=t('Records unavailable. Refresh to retry.');}}
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-manage]');if(!b||!catalog)return;
    const {manage:action,kind,key}=b.dataset;
    if(action==='close')close();
    else if(action==='manufacturer')manufacturerPanel().catch(fail);
    else if(action==='reports')reportsPanel(key);
    else if(action==='history')history(kind||'',key||'').catch(fail);
    else if(action==='associations'){
      const p=catalog.products.find(r=>String(r.id)===key);if(!p)return;
      showDialog('Manage Report Associations');context={kind:'associations',manufacturer_id:p.manufacturer_id,preset:{product_id:p.id}};
      $('editorBody').innerHTML=`<h3 data-no-translate>${E(p.name)}</h3>${button('Add Association','associations','','create')}${catalog.associations.filter(a=>a.product_id===p.id).map(a=>`<p data-no-translate>${E(catalog.tests.find(t=>t.id===a.test_id)?.test_type||'')} ${button('Edit Association','associations',a.key)}${button('View Change History','associations',a.key,'history')}</p>`).join('')}`;
    }else{
      const preset=action==='create'&&context?.kind==='reports'&&kind==='tests'?{report_id:Number(context.key)}:action==='create'&&context?.kind==='associations'?context.preset:{};
      open(kind,key||'',action==='create'?'create':action,preset).catch(fail);
    }
  });
  $('editorClose').addEventListener('click',close);$('recordEditor').addEventListener('cancel',()=>{context=null;$('editorBody').replaceChildren();});
  $('editorReload').addEventListener('click',()=>{if(context)open(context.kind,context.key,context.action).catch(fail);});
  window.addEventListener('sfi-manufacturer-language',()=>{document.documentElement.lang=window.SFIManufacturerUI?.language()||'en';localize();window.dispatchEvent(new Event('sfi-records-filter'));if(!$('recordAudit').hidden)searchHistory();});
  $('auditFilters').addEventListener('submit',e=>{e.preventDefault();historyOffset=0;searchHistory();});
  $('auditType').addEventListener('change',()=>{historyKey='';$('auditScope').textContent='';});
  $('auditPrevious').addEventListener('click',()=>{historyOffset=Math.max(0,historyOffset-25);searchHistory();});$('auditNext').addEventListener('click',()=>{historyOffset+=25;searchHistory();});
  $('auditClose').addEventListener('click',()=>{searchTicket++;setHistoryActive(false);$('auditResults').replaceChildren();$('auditFilters').reset();$('managementToolbar').querySelector('button')?.focus();});
  const loadCatalog=()=>refreshCatalog().then(()=>{if(location.hash==='#history')return history();}).catch(error=>{if(!error.stale){$('managementToolbar').hidden=false;$('managementStatus').textContent=t('Records unavailable. Refresh to retry.');}});
  if(accounts){
    window.addEventListener('sfi-manufacturer-staff-ready',loadCatalog);
    window.addEventListener('sfi-record-access-denied',clear);
    if(document.getElementById('manufacturerAccess')?.dataset.staffReady==='true')loadCatalog();
  }
  window.addEventListener('sfi-records-loaded',e=>{if(e.detail.capabilities?.record_management)refreshCatalog().catch(error=>{if(!error.stale)$('managementStatus').textContent=t('Records unavailable. Refresh to retry.');});else clear();});
  window.addEventListener('sfi-records-cleared',e=>{if(!e.detail?.loading)clear();});
  window.addEventListener('sfi-session',e=>{if(e.detail.state!=='authenticated'||e.detail.user?.manufacturer_access?.staff===false||lastUid&&lastUid!==e.detail.user?.uid)clear();lastUid=e.detail.state==='authenticated'?e.detail.user?.uid:null;});
  window.addEventListener('sfi-expirations-cleared',clear);window.addEventListener('pagehide',clear);localize();
})();
