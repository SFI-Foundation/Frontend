/* Confidential local review. No records, drafts, search terms or tokens in browser storage. */
(() => {
  'use strict';
  const mount=document.getElementById('sfiImports');if(!mount)return;
  const $=id=>document.getElementById(id), E=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const historyMode=mount.dataset.mode==='history', base=()=>window.SFI_API_BASE+'/api/sfi/private/imports';
  const t=key=>window.SFIManufacturerUI?.t(key)||key;
  const h=key=>`<span data-access-text="${E(key)}">${E(t(key))}</span>`;
  const headers={'Content-Type':'application/json','X-Requested-With':'XMLHttpRequest'};
  const labels={uploaded:'Uploaded',processing:'Processing',review:'Needs review',committed:'Imported',failed:'Unable to read document',cancelled:'Cancelled',discarded:'Discarded'};
  let sessionIdentity='',viewTicket=0,epoch=0,stage=null,queue=[],workflowStep='upload',workflowBusy=false,editVersion=0,savedVersion=0,saving=null,saveTimer=null,pollTimer=null,historyOffset=0,uploading=false,authorized=false,authorization=null;
  const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('sfi-manufacturer-imports'):null;
  const safeMessage=text=>/parser|traceback|libreoffice|pandoc|antiword|conversion command|worker_|extraction|\/tmp\/|\/home\/|[a-z]:[\\/]|sqlite|sqlalchemy|exception|stack trace|errno|instance[\\/]/i.test(text)?'The document could not be read. Check the file and try again.':text;
  function message(text){$('importMessage').textContent=t(safeMessage(text));}
  function clearPrivate(text){if($('importSourceReview')?.open)$('importSourceReview').close();epoch++;viewTicket++;for(const item of queue)item.xhr?.abort();authorized=false;stage=null;queue=[];editVersion=0;savedVersion=0;clearTimeout(saveTimer);clearTimeout(pollTimer);$('importWorkspace').hidden=true;$('importLogin').hidden=false;
    for(const id of ['importQueue','importIdentityFields','importSummary','importValidation','importPanel-products','importPanel-tests','importPanel-associations','importPanel-source','importHistoryRows','importFilename','importResult','importConfirmSummary','importAcknowledgements','importHistoryCount','importStageStatus','importSaveState'])$(id)?.replaceChildren();
    if($('importReview'))$('importReview').hidden=true;setWorkflowStep('upload');message(text);
  }
  async function request(path='',method='GET',data){
    const generation=epoch;const response=await fetch(base()+path,{method,credentials:'include',cache:'no-store',headers:method==='GET'?undefined:headers,body:data===undefined?undefined:JSON.stringify(data)});
    const payload=await response.json();if(generation!==epoch)throw Error('Session changed.');
    if(response.status===401||response.status===403){clearPrivate('Authorized staff sign-in is required.');throw Error('Authorized staff access is required.');}
    if(!response.ok)throw Error(payload.message||'The request could not be completed.');return payload;
  }
  const fieldId=(group,key,field)=>'import-'+group+'-'+key+'-'+field;
  const editable=()=>stage?.status==='review';
  function field(group,row,key,label,{area=false,options=null,check=false}={}){
    const id=fieldId(group,row.key,key),attrs=`id="${id}" data-group="${group}" data-key="${E(row.key)}" data-field="${key}" ${editable()?'':'disabled'}`;
    if(check)return `<label class="sfi-import-check" for="${id}"><input type="checkbox" ${attrs} ${row[key]?'checked':''}>${h(label)}</label>`;
    let control=area?`<textarea ${attrs}>${E(Array.isArray(row[key])?row[key].join('\n'):row[key])}</textarea>`:options?`<select ${attrs}>${options.map(([v,l])=>`<option value="${E(v)}" ${String(row[key])===String(v)?'selected':''}>${E(group==='associations'&&key==='state'?t(l):l)}</option>`).join('')}</select>`:`<input ${attrs} value="${E(row[key])}" maxlength="10000">`;
    return `<label for="${id}">${h(label)}${control}</label>`;
  }
  const options=group=>(stage?.plan?.[group]||[]).map(r=>[r.key,r.name||r.number||r.specification||r.test_type||r.key]);
  function resolution(group,row){
    const r=row.resolution, id=fieldId(group,row.key,'resolution'),catalog=stage.validation.catalog[group]||[], matches=stage.validation.candidates[group]?.[row.key]||[];
    const target=catalog.find(x=>x.id===r.target_id);
    return `<section class="sfi-import-resolution" aria-label="${E(t('Duplicate decision'))}"><label for="${id}">${h('Duplicate decision')}<select id="${id}" data-resolution="action" data-group="${group}" data-key="${E(row.key)}" ${editable()?'':'disabled'}>${[['new','Create new record'],['unresolved','Choose a decision'],['link','Link · keep existing values'],['correct','Authorize a correction']].map(([v,l])=>`<option value="${v}" ${r.action===v?'selected':''}>${E(t(l))}</option>`).join('')}</select></label>
      ${matches.length?`<small>${matches.length} candidate${matches.length===1?'':'s'} to compare</small>`:''}
      ${r.action==='link'||r.action==='correct'||r.action==='unresolved'?`<label>${h('Existing record')}<select data-resolution="target_id" data-group="${group}" data-key="${E(row.key)}" aria-label="Existing ${group} record for ${E(row.key)}" ${editable()?'':'disabled'}><option value="">${E(t('Choose existing record'))}</option>${catalog.map(x=>`<option value="${x.id}" ${r.target_id===x.id?'selected':''}>#${x.id} · ${E(x.name||x.number||x.specification||x.test_type||x.description?.slice(0,70)||'Unknown')}</option>`).join('')}</select></label>`:''}
      ${r.action==='link'?`<label class="sfi-import-check"><input type="checkbox" data-resolution="keep_existing" data-group="${group}" data-key="${E(row.key)}" ${r.keep_existing?'checked':''} ${editable()?'':'disabled'}>${h('I reviewed the differences and choose the existing values.')}</label>`:''}
      ${(r.action==='correct'||matches.length&&r.action==='new')?`<label>${h('Reason / authorization')}<input data-resolution="note" data-group="${group}" data-key="${E(row.key)}" value="${E(r.note)}" maxlength="2000" ${editable()?'':'disabled'}></label>`:''}
      ${target?`<div><button type="button" class="sfi-btn sfi-btn-outline" aria-haspopup="dialog" data-sfi-dialog-open>${h('Compare existing values')}</button><dialog class="sfi-context-dialog"><header><h2>${h('Compare existing values')}</h2><button type="button" class="sfi-btn sfi-btn-outline" data-sfi-dialog-close><span data-i18n="Close" data-access-text="Close" data-record-text="Close">Close</span></button></header><div class="sfi-context-body"><dl class="sfi-import-comparison">${Object.entries(target).filter(([k,v])=>['name','number','specification','test_type','description','materials','classifications','current_raw','expiration_raw','current_date_raw','expiration_raw'].includes(k)&&v!=null).map(([k,v])=>`<dt>${h(({name:'Name',number:'Report number',specification:'Specification program',test_type:'Test type',description:'Description',materials:'Materials',classifications:'Classifications',current_raw:'Current test date',current_date_raw:'Current test date',expiration_raw:'Expiration date'})[k])}</dt><dd>${E(Array.isArray(v)?v.join(' · '):v)}</dd>`).join('')}</dl></div></dialog></div>`:''}
      ${r.action==='correct'&&group==='products'?'<p class="sfi-import-row-note">This authorized correction replaces the product’s name, description, material and classification lines. Previous values remain in the import record.</p>' :''}</section>`;
  }
  function table(caption,heads,rows,extra='') {return `<div class="sfi-import-table" role="region" aria-label="${E(t(caption))}" tabindex="0"><table class="sfi-import-editor ${extra}"><caption>${h(caption)}</caption><thead><tr>${heads.map(h=>`<th scope="col">${E(t(h))}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;}
  const steps=['upload','review','resolve','confirm'];
  function setWorkflowStep(next,focus=false){
    if(historyMode)return;
    workflowStep=steps.includes(next)&&stage?.plan?next:'upload';mount.dataset.step=workflowStep;
    const index=steps.indexOf(workflowStep),selected=!!stage?.plan,editing=editable();
    $('importUploadPanel').hidden=workflowStep!=='upload';$('importMain').hidden=!selected;
    $('importReviewSections').hidden=!selected||!['review','resolve'].includes(workflowStep);
    $('importIssues').hidden=workflowStep!=='resolve';
    $('importAcknowledgements').hidden=!editing||workflowStep!=='resolve';
    $('importExtractReady').hidden=!selected||workflowStep!=='upload'||!editing;
    $('importConfirmSummary').hidden=!editing||workflowStep!=='confirm';
    $('importActions').hidden=!editing;
    $('importSave').hidden=!['review','resolve'].includes(workflowStep);
    $('importCompare').hidden=workflowStep!=='resolve';
    $('importConfirm').hidden=workflowStep!=='confirm';
    $('importMoreActions').hidden=!['upload','resolve'].includes(workflowStep);
    $('importBack').hidden=workflowStep==='upload';
    $('importContinue').hidden=!selected||workflowStep==='confirm';
    $('importContinue').disabled=workflowBusy;
    const label=workflowStep==='upload'?'Review records':workflowStep==='review'?'Continue to resolve issues':'Continue to confirmation';
    $('importContinue').dataset.accessText=label;$('importContinue').textContent=t(label);
    for(const button of $('importSteps').querySelectorAll('[data-step]')){
      const current=button.dataset.step===workflowStep;
      if(current)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');
      button.disabled=workflowBusy||!selected&&button.dataset.step!=='upload'||steps.indexOf(button.dataset.step)>index;
    }
    applyIssueView();
    if(focus)$('importSteps').querySelector('[aria-current=step]')?.focus();
  }
  function applyIssueView(){
    if(!stage)return;
    const resolving=workflowStep==='resolve',issues=stage.validation.issues||[];
    const required=(group,key)=>issues.some(i=>i.group===group&&i.key===key);
    for(const control of mount.querySelectorAll('[data-group]')){
      const row=control.closest('tr')||control.closest('.sfi-import-fields');
      if(row)row.hidden=resolving&&!required(control.dataset.group,control.dataset.key);
      const decision=control.closest('.sfi-import-resolution');
      if(decision){decision.hidden=resolving&&!required(control.dataset.group,control.dataset.key);}
    }
    for(const [id,groups] of [['importIdentity',['manufacturers','enrollments']],['importSection-products',['products']],['importSection-tests',['reports','tests']],['importSection-associations',['associations']]]){
      const section=$(id);section.hidden=resolving&&!issues.some(i=>groups.includes(i.group));
    }
    for(const button of mount.querySelectorAll('[data-add]'))button.hidden=resolving;
    $('importAcknowledgements').hidden=!editable()||!resolving||!issues.some(i=>i.group==='document');
    selectReviewGroup(reviewGroup);
  }
  const reviewLabels={name:'Name',number:'Report number',specification:'Specification program',test_type:'Test type',description:'Description',materials:'Materials',classifications:'Classifications',current_raw:'Current test date',expiration_raw:'Expiration date',source_refs:'Source references',resolution:'Duplicate decision',action:'Decision',target_id:'Existing record',note:'Reason / authorization',keep_existing:'Keep existing values',confirmed:'Coverage decision',basis:'Source / correction basis',state:'Coverage',accept_unknown:'Unconfirmed information',accept_source_flags:'Source flags reviewed',document_resolution:'Source document decision',product:'Product',test:'Test',report:'Report',enrollment:'Program'};
  function reviewedValue(value,field=''){
    if(value==null)return t('Not recorded');
    if(Array.isArray(value))return value.map(v=>reviewedValue(v,field)).join(' · ');
    if(typeof value==='object')return Object.entries(value).filter(([key])=>reviewLabels[key]).map(([key,v])=>t(reviewLabels[key])+': '+reviewedValue(v,key)).join('; ');
    if(typeof value==='boolean')return t(value?'Yes':'No');
    if(field==='source_refs'&&/^\d+:\d+$/.test(String(value))){const [table,row]=String(value).split(':');return t('Table')+' '+table+' · '+t('Row')+' '+row;}
    const choices=field==='action'?{new:'Create new record',link:'Link · keep existing values',correct:'Authorize a correction',unresolved:'Choose a decision'}:field==='state'?{source_stated:'Source-stated / staff-confirmed',needs_review:'Needs review · unconfirmed'}:{};return choices[value]?t(choices[value]):String(value);
  }
  function reviewHistory(){
    const actions={uploaded:'Uploaded',review_saved:'Review saved',comparisons_refreshed:'Comparisons refreshed',confirmed:'Imported',cancelled:'Cancelled'};
    return `<div><button type="button" class="sfi-btn sfi-btn-outline" aria-haspopup="dialog" data-sfi-dialog-open>${h('Review history')}</button><dialog class="sfi-context-dialog"><header><h2>${h('Review history')}</h2><button type="button" class="sfi-btn sfi-btn-outline" data-sfi-dialog-close><span data-i18n="Close" data-access-text="Close" data-record-text="Close">Close</span></button></header><div class="sfi-context-body">${(stage.events||[]).filter(e=>actions[e.action]).map(e=>`<article><h3>${h(actions[e.action])}</h3><p>${h('Staff')} #${E(e.staff_id)} · <time datetime="${E(e.at)}">${E(e.at)}</time></p>${(e.changes?.changes||[]).length?table('Reviewed changes',['Record','Field','Before','After'],e.changes.changes.map(change=>{const record=stage.plan[change.group]?.find(r=>r.key===change.key)||change.after||change.before;const label=record&&typeof record==='object'?(record.name||record.number||record.test_type||record.specification||t('Record')):t('Document review');return `<tr><th scope="row">${E(label)}</th><td>${h(reviewLabels[change.field]||'Record')}</td><td>${E(reviewedValue(change.before,change.field))}</td><td>${E(reviewedValue(change.after,change.field))}</td></tr>`;})):''}</article>`).join('')||`<p>${h('No history yet.')}</p>`}</div></dialog></div>`;
  }
  let sourceReturn=null;
  function sourceReview(testKey='all'){
    if(!stage)return;
    const test=stage.plan.tests.find(r=>r.key===testKey),rows=stage.source_rows||[];
    $('importPanel-source').innerHTML=`<p><a href="${E(base()+'/'+stage.id+'/original')}">${h('Download original document')}</a></p>${test?`<p>${E(test.test_type)} · ${h('Select source rows supporting this test.')}</p>`:''}`+
      rows.map(r=>{const ref=`${r.table+1}:${r.row+1}`;return `<article class="sfi-import-source-row"><h3>${h('Table')} ${r.table+1} · ${h('Row')} ${r.row+1}</h3>${test?`<label class="sfi-import-check"><input type="checkbox" data-source-test="${E(test.key)}" data-source-ref="${ref}" ${(test.source_refs||[]).includes(ref)?'checked':''} ${editable()?'':'disabled'}>${h('Use as source evidence')}</label>`:''}<div>${r.cells.map(c=>`<p>${E(c.text)}</p>`).join('')}</div>${r.review?.length?`<p class="sfi-import-row-note">${E(r.review.join(' · '))}</p>`:''}</article>`;}).join('')+
      `<div><button type="button" class="sfi-btn sfi-btn-outline" aria-haspopup="dialog" data-sfi-dialog-open>${h('Original reviewed values')}</button><dialog class="sfi-context-dialog"><header><h2>${h('Original reviewed values')}</h2><button type="button" class="sfi-btn sfi-btn-outline" data-sfi-dialog-close><span data-i18n="Close" data-access-text="Close" data-record-text="Close">Close</span></button></header><div class="sfi-context-body">${['manufacturers','enrollments','products','reports','tests'].map(group=>(stage.original?.[group]||[]).map(row=>`<article><h3>${E(row.name||row.number||row.test_type||row.specification||t('Unconfirmed'))}</h3><dl>${Object.entries(row).filter(([key,value])=>!['key','resolution','manufacturer','enrollment','report','source_refs'].includes(key)&&value!==null&&(typeof value!=='object'||Array.isArray(value))).map(([key,value])=>`<dt>${h(({name:'Name',number:'Report number',test_type:'Test type',description:'Description',specification:'Specification program',current_raw:'Current test date',expiration_raw:'Expiration date',materials:'Materials',classifications:'Classifications',unknown:'Report number unconfirmed',accept_unknown:'Unconfirmed information'})[key]||'Value')}</dt><dd>${E(Array.isArray(value)?value.join(' · '):value)}</dd>`).join('')}</dl></article>`).join('')).join('')}</div></dialog></div>`+reviewHistory();
    sourceReturn=document.activeElement;$('importSourceReview').showModal();$('importSourceClose').focus();window.SFIManufacturerUI?.translate($('importSourceReview'));
  }
  function rememberStep(){if(stage){const url=new URL(location.href);url.searchParams.set('import',stage.id);url.hash=workflowStep;window.history.replaceState(null,'',url);}}
  async function navigate(next){
    if(workflowBusy||!stage)return;const generation=epoch,id=stage.id;workflowBusy=true;setWorkflowStep(workflowStep);
    try{
      await save();if(generation!==epoch||stage?.id!==id)return;
      if(next==='confirm'&&editable()&&(stage.validation.issues.length||stage.stale||editVersion!==savedVersion)){
        setWorkflowStep('resolve',true);message('Resolve the highlighted issues before continuing.');return;
      }
      setWorkflowStep(next,true);rememberStep();message('');
    }catch(error){message(error.message);}finally{workflowBusy=false;setWorkflowStep(workflowStep);}
  }
  let reviewGroup='products';
  const reviewGroups={identity:['manufacturers','enrollments'],products:['products'],tests:['reports','tests'],associations:['associations']};
  function selectReviewGroup(name,focus=false){
    const available=Object.keys(reviewGroups).filter(key=>workflowStep!=='resolve'||stage?.validation.issues.some(issue=>reviewGroups[key].includes(issue.group)));
    reviewGroup=available.includes(name)?name:available[0]||'products';
    for(const [key,groups] of Object.entries(reviewGroups)){
      const tab=$('importTab-'+key),panel=$(key==='identity'?'importIdentity':'importSection-'+key),selected=available.includes(key)&&key===reviewGroup;
      if(!tab||!panel)continue;tab.hidden=!available.includes(key);tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;panel.hidden=!selected;if(selected&&focus)tab.focus();
    }
  }
  function reveal(element){if(!element)return;const key=element.dataset.group;const group=Object.keys(reviewGroups).find(name=>reviewGroups[name].includes(key));if(group)selectReviewGroup(group);element.focus();}

  function renderReview(){
    if(!stage?.plan)return;
    const focus=document.activeElement;const remembered=focus?.id&&mount.contains(focus)?{id:focus.id,start:focus.selectionStart,end:focus.selectionEnd}:null;
    const dialogKey=dialog=>(dialog.closest('[data-record]')?.dataset.record||'document')+'/'+dialog.querySelector('h2')?.textContent;
    const openContexts=new Set([...mount.querySelectorAll('dialog.sfi-context-dialog[open]')].map(dialogKey));
    $('importEmpty').hidden=true;$('importReview').hidden=false;$('importFilename').textContent=stage.filename;$('importStageStatus').textContent=`${t(labels[stage.status]||stage.status)}`;
    $('importSaveState').textContent=t(editVersion===savedVersion?'Saved':'Saving…');
    const v=stage.validation,summary=v.summary;
    $('importSummary').innerHTML=Object.entries({Manufacturers:summary.manufacturers,Products:summary.products,Reports:summary.reports,Duplicates:summary.duplicate_candidates,'Needs review':v.issues.length}).map(([k,n])=>`<div><dt>${h(k)}</dt><dd>${n}</dd></div>`).join('');
    const issues=v.issues||[];
    $('importValidation').innerHTML=`${stage.stale?`<p><strong>${h('Existing records changed.')}</strong> ${h('Refresh comparisons before confirming.')}</p>`:''}${issues.length?`<p><strong>${issues.length} ${t('decisions remaining')}</strong></p><ul>${issues.slice(0,6).map(i=>`<li><button type="button" data-issue-group="${i.group}" data-issue-key="${E(i.key)}">${E(i.message)}</button></li>`).join('')}</ul>${issues.length>6?`<div><button type="button" class="sfi-btn sfi-btn-outline" aria-haspopup="dialog" data-sfi-dialog-open>Show all ${issues.length} indicators</button><dialog class="sfi-context-dialog"><header><h2>Show all ${issues.length} indicators</h2><button type="button" class="sfi-btn sfi-btn-outline" data-sfi-dialog-close><span data-i18n="Close" data-access-text="Close" data-record-text="Close">Close</span></button></header><div class="sfi-context-body"><ul>${issues.map(i=>`<li>${E(i.message)}</li>`).join('')}</ul></div></dialog></div>`:''}`:`<p>${h('No unresolved issues.')}</p>`}`;
    const p=stage.plan;
    $('importIdentityFields').innerHTML=p.manufacturers.map(r=>`<div class="sfi-import-fields">${field('manufacturers',r,'name','Manufacturer name')}</div>${resolution('manufacturers',r)}`).join('')+p.enrollments.map(r=>`<div class="sfi-import-fields">${field('enrollments',r,'specification','Specification program')}</div>${resolution('enrollments',r)}`).join('');
    $('importPanel-products').innerHTML=table('Product models',['Product / program','Description','Materials & classification'],p.products.map(r=>`<tr data-record="${E(r.key)}"><td>${field('products',r,'name','Product name')}${field('products',r,'enrollment','Program',{options:options('enrollments')})}${resolution('products',r)}</td><td>${field('products',r,'description','Product description',{area:true})}<small>${h("Formal model identifiers remain unconfirmed.")}</small></td><td>${field('products',r,'materials','Materials / variations · one per line',{area:true})}${field('products',r,'classifications','Classification · one per line',{area:true})}</td></tr>`))+`<button type="button" class="sfi-btn sfi-btn-outline" data-add="products" ${editable()?'':'disabled'}>${h("Add product")}</button>`;
    $('importPanel-tests').innerHTML=table('Laboratory reports',['Report number','Manufacturer / duplicate decision'],p.reports.map(r=>`<tr data-record="${E(r.key)}"><td>${field('reports',r,'number','Report number')}${field('reports',r,'unknown','Retain unknown report number',{check:true})}<small>${new Set(p.associations.filter(a=>p.tests.find(t=>t.key===a.test)?.report===r.key).map(a=>a.product)).size} products · ${p.tests.filter(t=>t.report===r.key).length} tests. Coverage is reviewed separately.</small></td><td>${resolution('reports',r)}</td></tr>`))+
      table('Individual tests and dates',['Test / description','Report / source','Current / expiration dates'],p.tests.map(r=>`<tr data-record="${E(r.key)}"><td>${field('tests',r,'test_type','Test type')}<div><button type="button" class="sfi-btn sfi-btn-outline" aria-haspopup="dialog" data-sfi-dialog-open>${h('Source description')}</button><dialog class="sfi-context-dialog"><header><h2>${h('Source description')}</h2><button type="button" class="sfi-btn sfi-btn-outline" data-sfi-dialog-close><span data-i18n="Close" data-access-text="Close" data-record-text="Close">Close</span></button></header><div class="sfi-context-body">${field('tests',r,'description','Source test description',{area:true})}</div></dialog></div>${resolution('tests',r)}</td><td>${field('tests',r,'report','Report',{options:options('reports')})}<button type="button" class="sfi-btn sfi-btn-outline" data-view-source="${E(r.key)}">${h('View source')}</button></td><td>${field('tests',r,'current_raw','Current test date')}${field('tests',r,'expiration_raw','Expiration date')}${field('tests',r,'accept_unknown','Keep missing / ambiguous information unconfirmed',{check:true})}<small>${h("Use YYYY-MM-DD or M/D/YYYY. Two-digit years remain flagged; no test outcome or certification is inferred.")}</small></td></tr>`),'sfi-import-tests')+
      `<button type="button" class="sfi-btn sfi-btn-outline" data-add="reports" ${editable()?'':'disabled'}>${h("Add report")}</button><button type="button" class="sfi-btn sfi-btn-outline" data-add="tests" ${editable()?'':'disabled'}>${h("Add test")}</button>`;
    const existingProducts=stage.validation.catalog.products||[];
    $('importPanel-associations').innerHTML=`<p class="sfi-import-row-note">${h("A shared report does not establish coverage by itself. Select the product and individual test, then confirm only coverage you have reviewed.")}</p>`+table('Product / test coverage',['Product','Test','Coverage decision'],p.associations.map(r=>`<tr data-record="${E(r.key)}"><td>${field('associations',r,'product','Product',{options:options('products')})}</td><td>${field('associations',r,'test','Test',{options:options('tests')})}</td><td>${field('associations',r,'state','Coverage',{options:[['source_stated','Source-stated / staff-confirmed'],['needs_review','Needs review · unconfirmed']]})}${field('associations',r,'basis','Source / correction basis',{area:true})}${field('associations',r,'confirmed','I explicitly confirm this coverage decision',{check:true})}<button type="button" class="sfi-btn sfi-btn-outline" data-remove-association="${E(r.key)}" ${editable()?'':'disabled'}>${h("Remove coverage")}</button></td></tr>`))+
      `<button type="button" class="sfi-btn sfi-btn-outline" data-add="associations" ${editable()?'':'disabled'}>${h("Add coverage")}</button>${existingProducts.length?`<div class="sfi-import-section"><button type="button" class="sfi-btn sfi-btn-outline" aria-haspopup="dialog" data-sfi-dialog-open>${h("Associate an existing product with these reports")}</button><dialog class="sfi-context-dialog"><header><h2>${h("Associate an existing product with these reports")}</h2><button type="button" class="sfi-btn sfi-btn-outline" data-sfi-dialog-close><span data-i18n="Close" data-access-text="Close" data-record-text="Close">Close</span></button></header><div class="sfi-context-body"><label>${h("Existing product")}<select id="importExistingProduct"><option value="">${h("Choose a product")}</option>${existingProducts.map(x=>`<option value="${x.id}">#${x.id} · ${E(x.name)}</option>`).join('')}</select></label><button id="importLinkProduct" type="button" class="sfi-btn sfi-btn-outline" ${editable()?'':'disabled'}>${h("Add linked product to this review")}</button><p class="sfi-import-row-note">${h("The server checks the manufacturer and program before confirmation.")}</p></div></dialog></div>`:''}`;
    const changes={new:0,link:0,correct:0};
    for(const group of ['manufacturers','enrollments','products','reports','tests'])for(const row of p[group])if(row.resolution?.action in changes)changes[row.resolution.action]++;
    $('importConfirmSummary').innerHTML=`<h3>${h('Proposed changes')}</h3><p>${changes.new} ${h('new')} · ${changes.link} ${h('linked')} · ${changes.correct} ${h('corrected')} · ${p.associations.length} ${h('associations')}</p><small>${h('All changes are committed together after confirmation.')}</small>`;
    $('importAcknowledgements').innerHTML=`<label class="sfi-import-check" for="importAcceptFlags"><input type="checkbox" id="importAcceptFlags" ${p.accept_source_flags?'checked':''} ${editable()?'':'disabled'}>${h("I reviewed the source flags. Historical uncertainty and unconfirmed identifiers, enrollment, requirements and outcomes will remain recorded.")}</label>${stage.duplicate_source_id?`<label class="sfi-import-check" for="importLinkSource"><input type="checkbox" id="importLinkSource" ${p.document_resolution==='link'?'checked':''} ${editable()?'':'disabled'}>${h("This is an identical source document. Link to the existing source; do not create another copy.")}</label>`:''}`;
    $('importActions').hidden=!editable();$('importConfirm').disabled=!!issues.length||stage.stale||editVersion!==savedVersion;
    $('importResult').hidden=stage.status!=='committed';
    if(stage.status==='committed'){
      const r=stage.result;$('importResult').innerHTML=`<h3>${h("Import complete")}</h3><p>${r.created} created · ${r.linked} linked · ${r.updated} updated · ${r.unchanged} unchanged · ${r.flagged_items} flagged</p><p>${h("Original values, staff corrections and this result are retained in import history.")}</p><a class="sfi-btn sfi-btn-primary" href="/sfi-manufacturer-records/">${h("View updated dashboard")}</a>`;
    }
    for(const i of issues){const row=mount.querySelector(`[data-record="${CSS.escape(i.key)}"]`);row?.querySelector('input,textarea')?.setAttribute('aria-invalid','true');}
    setWorkflowStep(workflowStep);window.SFIManufacturerUI?.translate(mount);
    for(const dialog of mount.querySelectorAll('dialog.sfi-context-dialog'))if(openContexts.has(dialogKey(dialog))&&!dialog.open&&!dialog.closest('[hidden]'))dialog.showModal();
    if(remembered){const target=$(remembered.id);if(target?.closest('[hidden]'))($('importValidation').querySelector('button')||$('importContinue')).focus({preventScroll:true});else target?.focus({preventScroll:true});if(typeof remembered.start==='number'&&target?.setSelectionRange)try{target.setSelectionRange(remembered.start,remembered.end);}catch{}}
  }

  function changed(rerender=false){editVersion++;$('importSaveState').textContent=t('Unsaved changes');$('importConfirm').disabled=true;clearTimeout(saveTimer);saveTimer=setTimeout(()=>save().catch(e=>message(e.message)),600);if(rerender)renderReview();}
  async function save(){
    if(!stage||!editable()||editVersion===savedVersion)return;
    if(saving){await saving;if(editVersion!==savedVersion)return save();return;}
    const generation=epoch,id=stage.id,version=editVersion,body={revision:stage.revision,plan:JSON.parse(JSON.stringify(stage.plan))};
    $('importSaveState').textContent=t('Saving…');
    saving=(async()=>{const data=await request('/'+id,'PATCH',body);if(epoch!==generation||stage?.id!==id)return;savedVersion=version;
      if(version===editVersion){stage=data;renderReview();}else{stage.revision=data.revision;stage.validation=data.validation;stage.stale=data.stale;}
    })();
    try{await saving;}catch(error){if(stage?.id===id)$('importSaveState').textContent=t('Not saved · retry');throw error;}finally{saving=null;}
    if(editVersion!==savedVersion)return save();
  }
  function renderQueue(){if(historyMode)return;
    $('importQueueEmpty').hidden=true;$('importPending').hidden=queue.length===0;
    $('importQueue').innerHTML=queue.map(q=>`<li class="${stage?.id===q.id?'is-selected':''}"><button type="button" data-open="${E(q.id)}">${E(q.filename)}</button><small>${E(t(q.localStatus||labels[q.status]||q.status))}</small>${q.uploadPercent!==undefined?`<progress max="100" value="${q.uploadPercent}" aria-label="Upload progress"></progress>`:q.status==='processing'?'<progress aria-label="Reading document"></progress>':''}${q.error?`<small>${E(t(safeMessage(q.error)))}</small>`:''}${['uploaded','failed'].includes(q.status)||q.status==='processing'?`<button type="button" class="sfi-btn sfi-btn-outline" data-process="${E(q.id)}">${h(q.status==='processing'?'Recover interrupted processing':'Read document')}</button>`:''}${!q.id.startsWith('local-')&&['uploaded','processing','failed'].includes(q.status)?`<button type="button" class="sfi-btn sfi-btn-outline" data-cancel-stage="${E(q.id)}">${h('Cancel')}</button><button type="button" class="sfi-btn sfi-btn-outline" data-discard-stage="${E(q.id)}">${h('Discard')}</button>`:''}${q.id.startsWith('local-')?`<button type="button" class="sfi-btn sfi-btn-outline" data-remove-local="${E(q.id)}">${h('Remove')}</button>`:''}</li>`).join('');
  }
  async function refreshQueue(){const data=await request();queue=[...queue.filter(q=>q.id.startsWith('local-')),...data.items];renderQueue();}
  async function openStage(id,initialStep='upload'){const ticket=++viewTicket;await save();if(id.startsWith('local-'))return;const data=await request('/'+id);if(!authorized||ticket!==viewTicket)return;
    if(!data.plan){message(data.error||`${labels[data.status]||data.status}. Open the saved document to continue.`);return;}
    stage=data;editVersion=0;savedVersion=0;workflowStep=stage.status==='committed'?'confirm':steps.includes(initialStep)?initialStep:'upload';
    if(workflowStep==='confirm'&&editable()&&(stage.validation.issues.length||stage.stale))workflowStep='resolve';
    reviewGroup='products';
    message('');renderReview();renderQueue();rememberStep();
  }
  function uploadFile(item){return new Promise((resolve,reject)=>{
    const xhr=new XMLHttpRequest(),generation=epoch;item.xhr=xhr;xhr.open('POST',base());xhr.withCredentials=true;xhr.setRequestHeader('X-Requested-With','XMLHttpRequest');
    xhr.upload.onprogress=e=>{if(generation!==epoch)return;item.uploadPercent=e.lengthComputable?Math.round(e.loaded/e.total*100):0;renderQueue();};
    xhr.onabort=()=>reject(Error('Upload stopped. Refresh the queue to recover or discard any saved upload.'));xhr.onerror=()=>reject(Error('Upload interrupted. Refresh the queue to recover any saved upload.'));
    xhr.onload=()=>{if(generation!==epoch){reject(Error('Session changed.'));return;}let data;try{data=JSON.parse(xhr.responseText);}catch{reject(Error('The upload could not be read.'));return;}
      if(xhr.status===401||xhr.status===403)clearPrivate('Authorized staff sign-in is required.');
      xhr.status>=200&&xhr.status<300?resolve(data):reject(Error(data.message||'The document could not be uploaded.'));
    };const form=new FormData();form.append('file',item.file);xhr.send(form);
  });}
  async function processStage(id){const q=queue.find(x=>x.id===id);if(q){q.status='processing';q.localStatus=null;renderQueue();}
    try{await request('/'+id+'/process','POST',{});await refreshQueue();await openStage(id);}catch(error){if(q){q.status='failed';q.error=error.message;renderQueue();}throw error;}
  }
  async function addFiles(files){if(!authorized)return;if(uploading){message('Wait for the current upload queue to finish.');return;}
    if(files.length>10||files.length+queue.filter(x=>!x.id.startsWith('local-')).length>10){message('Use up to 10 active files. Confirm, cancel or discard saved work first.');return;}
    const items=[];for(const file of files){const item={id:'local-'+crypto.randomUUID(),filename:file.name,file,status:'pending',localStatus:'Queued'};
      if(!/\.docx?$/i.test(file.name)||!file.size||file.size>8*1024*1024){item.status='failed';item.localStatus='Not uploaded';item.error='Choose a nonempty .doc or .docx file up to 8 MB.';}else items.push(item);queue.push(item);}
    renderQueue();uploading=true;const generation=epoch;
    try{for(const item of items){if(epoch!==generation)break;if(!queue.includes(item))continue;item.localStatus='Uploading';item.uploadPercent=0;renderQueue();try{const data=await uploadFile(item);const localIndex=queue.findIndex(x=>x.id===item.id);if(localIndex>=0)queue.splice(localIndex,1);if(!queue.some(x=>x.id===data.id))queue.push(data);renderQueue();
        if(data.status==='committed'){await openStage(data.id);message('This identical document was already imported. No duplicate records were created.');}else if(data.status==='review')await openStage(data.id);else await processStage(data.id);
      }catch(error){item.localStatus='Needs attention';item.error=error.message;delete item.uploadPercent;renderQueue();message(error.message);}}}
    finally{uploading=false;}
  }
  function newResolution(){return {action:'new',target_id:null,note:'',keep_existing:false};}
  function addRow(group){const key=group[0]+crypto.randomUUID().replaceAll('-','').slice(0,12),p=stage.plan;let row;
    if(group==='products')row={key,enrollment:p.enrollments[0].key,name:'',description:'',materials:[],classifications:[],resolution:newResolution()};
    if(group==='reports')row={key,manufacturer:p.manufacturers[0].key,number:'',unknown:false,resolution:newResolution()};
    if(group==='tests')row={key,report:p.reports[0]?.key||'',test_type:'',description:'',current_raw:'',expiration_raw:'',accept_unknown:false,source_refs:[],resolution:newResolution()};
    if(group==='associations')row={key,product:p.products[0]?.key||'',test:p.tests[0]?.key||'',state:'needs_review',basis:'Staff review: ',confirmed:false};
    if(row){p[group].push(row);changed(true);}
  }
  async function history(){const generation=epoch,data=await request('/history','POST',{query:$('importHistoryQuery').value,status:$('importHistoryStatus').value,offset:historyOffset});if(generation!==epoch)return;
    $('importHistoryRows').innerHTML=data.items.map(r=>`<tr><th scope="row">${E(r.filename)}<small>${E(new Date(r.created_at).toLocaleString())}</small></th><td>${E(r.staff)}</td><td>${E(t(labels[r.status]||r.status))}</td>${['created','linked','updated','unchanged','flagged_items'].map(k=>`<td>${k==='flagged_items'?Number(r.flagged_items||0):r.result?Number(r.result[k]||0):0}</td>`).join('')}<td>${r.status==='discarded'?t('Discarded'):`<a href="/sfi-import-records/?import=${encodeURIComponent(r.id)}">${h(r.status==='committed'?'View result':'Open review')}</a>`}</td></tr>`).join('');
    $('importHistoryCount').textContent=`${t('Import History')} · ${data.total} ${t(data.total===1?'file':'files')}`;$('importHistoryEmpty').hidden=data.items.length>0;$('importHistoryPrevious').disabled=historyOffset===0;$('importHistoryNext').disabled=historyOffset+data.items.length>=data.total;window.SFIManufacturerUI?.translate(mount);
  }
  function authorize(){
    if(authorization?.generation===epoch)return authorization.promise;
    const generation=++epoch,current={generation};authorization=current;
    $('importWorkspace').hidden=true;
    current.promise=(async()=>{
      try{
        await request('/capabilities');if(epoch!==generation)return;authorized=true;
        if(historyMode)await history();else{
          await refreshQueue();const id=new URLSearchParams(location.search).get('import');
          if(id&&/^[0-9a-f-]{36}$/i.test(id))await openStage(id,location.hash.slice(1)||'review');
          else setWorkflowStep('upload');
        }
        if(epoch!==generation)return;
        $('importWorkspace').hidden=false;$('importLogin').hidden=true;message('');
      }catch(error){if(epoch===generation){$('importLogin').hidden=false;message(error.message);}}
      finally{if(authorization===current)authorization=null;}
    })();
    return current.promise;
  }
  $('importLogin').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget,button=form.querySelector('button');button.disabled=true;try{
      const response=await fetch(window.SFI_API_BASE+'/api/authenticate',{method:'POST',credentials:'include',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({uid:form.elements.uid.value.trim(),password:form.elements.password.value})});
      if(!response.ok)throw Error('Sign-in failed. Check the staff account and password.');form.elements.password.value='';await window.SFIAuth?.refresh(true);await authorize();
    }catch(error){message(error.message);}finally{button.disabled=false;}});
  if(!historyMode){
    $('importSourceClose').addEventListener('click',()=>{$('importSourceReview').close();sourceReturn?.isConnected&&sourceReturn.focus();});
    $('importChoose').addEventListener('click',()=>$('importFiles').click());$('importFiles').addEventListener('change',e=>{addFiles([...e.target.files]);e.target.value='';});
    const drop=$('importDrop');drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('is-dragging');});drop.addEventListener('dragleave',()=>drop.classList.remove('is-dragging'));drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('is-dragging');addFiles([...e.dataTransfer.files]);});
    $('importRefreshQueue').addEventListener('click',()=>refreshQueue().catch(e=>message(e.message)));
    $('importQueue').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.open)openStage(b.dataset.open).catch(e=>message(e.message));if(b.dataset.process)processStage(b.dataset.process).catch(e=>message(e.message));if(b.dataset.removeLocal){const item=queue.find(x=>x.id===b.dataset.removeLocal);item?.xhr?.abort();queue=queue.filter(x=>x.id!==b.dataset.removeLocal);renderQueue();}if(b.dataset.cancelStage||b.dataset.discardStage){const id=b.dataset.cancelStage||b.dataset.discardStage,discard=!!b.dataset.discardStage;if(!confirm(discard?'Permanently discard this uncommitted document and review?':'Cancel processing? No manufacturer records will change.'))return;(async()=>{const current=await request('/'+id);await request('/'+id+(discard?'':'/cancel'),discard?'DELETE':'POST',{revision:current.revision});await refreshQueue();message(discard?'Document discarded.':'Import cancelled.');})().catch(e=>message(e.message));}});
    mount.addEventListener('input',e=>{const t=e.target;if(!stage||!editable())return;
      if(t.dataset.sourceTest){const row=stage.plan.tests.find(r=>r.key===t.dataset.sourceTest);if(row){row.source_refs=(row.source_refs||[]).filter(ref=>ref!==t.dataset.sourceRef);if(t.checked)row.source_refs.push(t.dataset.sourceRef);changed();}return;}
      if(t.id==='importAcceptFlags'){stage.plan.accept_source_flags=t.checked;changed();return;}if(t.id==='importLinkSource'){stage.plan.document_resolution=t.checked?'link':'new';changed();return;}
      const row=stage.plan[t.dataset.group]?.find(r=>r.key===t.dataset.key);if(!row)return;
      if(t.dataset.resolution){const f=t.dataset.resolution;row.resolution[f]=f==='target_id'?(t.value?Number(t.value):null):t.type==='checkbox'?t.checked:t.value;changed(['action','target_id'].includes(f));}
      else if(t.dataset.field){const f=t.dataset.field;row[f]=Array.isArray(row[f])?t.value.split('\n').filter(x=>x.trim()):t.type==='checkbox'?t.checked:t.value;changed();}
    });
    mount.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.viewSource){sourceReview(b.dataset.viewSource);return;}if(b.dataset.add&&editable())addRow(b.dataset.add);
      if(b.dataset.removeAssociation&&editable()){stage.plan.associations=stage.plan.associations.filter(x=>x.key!==b.dataset.removeAssociation);changed(true);}
      if(b.dataset.issueGroup){
        const group=b.dataset.issueGroup;
        if(group==='document'){reveal($(stage.duplicate_source_id&&stage.plan.document_resolution!=='link'?'importLinkSource':'importAcceptFlags'));return;}
        const selector=`[data-group="${group}"][data-key="${CSS.escape(b.dataset.issueKey)}"]`;
        reveal(mount.querySelector(selector+'[data-resolution="action"]')||mount.querySelector(selector));
      }
      if(b.id==='importLinkProduct'&&editable()){
        const old=stage.validation.catalog.products.find(x=>x.id===Number($('importExistingProduct').value));if(!old)return;
        const program=stage.validation.catalog.enrollments.find(x=>x.id===old.enrollment_id),p=stage.plan;
        let enrollment=p.enrollments.find(x=>x.resolution.target_id===program.id||x.specification===program.specification);
        if(!enrollment){enrollment={key:'e'+crypto.randomUUID().slice(0,8),manufacturer:p.manufacturers[0].key,specification:program.specification,resolution:{action:'link',target_id:program.id,note:'',keep_existing:true}};p.enrollments.push(enrollment);}
        p.products.push({key:'p'+crypto.randomUUID().slice(0,8),enrollment:enrollment.key,name:old.name,description:old.description,materials:old.materials,classifications:old.classifications,resolution:{action:'link',target_id:old.id,note:'',keep_existing:true}});changed(true);
      }
    });
    $('importBack').addEventListener('click',()=>navigate(steps[Math.max(0,steps.indexOf(workflowStep)-1)]));
    $('importContinue').addEventListener('click',()=>navigate(steps[Math.min(3,steps.indexOf(workflowStep)+1)]));
    $('importSteps').addEventListener('click',e=>{const b=e.target.closest('[data-step]');if(b&&!b.disabled&&steps.indexOf(b.dataset.step)<steps.indexOf(workflowStep))navigate(b.dataset.step);});
    $('importRecordTabs').addEventListener('click',e=>{const button=e.target.closest('[data-review-group]');if(button)selectReviewGroup(button.dataset.reviewGroup);});
    $('importRecordTabs').addEventListener('keydown',e=>{const buttons=[...$('importRecordTabs').querySelectorAll('button:not([hidden])')],index=buttons.indexOf(e.target);if(index<0)return;let next;if(e.key==='ArrowRight')next=(index+1)%buttons.length;if(e.key==='ArrowLeft')next=(index+buttons.length-1)%buttons.length;if(e.key==='Home')next=0;if(e.key==='End')next=buttons.length-1;if(next!==undefined){e.preventDefault();selectReviewGroup(buttons[next].dataset.reviewGroup,true);}});
    $('importSave').addEventListener('click',()=>save().then(()=>message('Progress saved. No manufacturer records have changed.')).catch(e=>message(e.message)));
    $('importCompare').addEventListener('click',async()=>{try{await save();stage=await request('/'+stage.id+'/compare','POST',{revision:stage.revision});renderReview();message('Comparisons refreshed. Review any new conflicts before confirming.');}catch(e){message(e.message);}});
    $('importConfirm').addEventListener('click',async()=>{if(workflowStep!=='confirm'||!editable())return;const id=stage?.id;try{await save();if(stage?.id!==id)return;if(!confirm('Confirm '+stage.filename+'? The entire reviewed import will be committed together.'))return;$('importConfirm').disabled=true;const result=await request('/'+id+'/confirm','POST',{revision:stage.revision});stage=await request('/'+result.id);editVersion=0;savedVersion=0;renderReview();await refreshQueue();channel?.postMessage('changed');window.dispatchEvent(new CustomEvent('sfi-manufacturer-imported'));message('Import complete. The manufacturer dashboard has been refreshed.');}catch(e){message(e.message);if(stage)stage.stale=true;setWorkflowStep('resolve');renderReview();}});
    for(const [id,discard] of [['importCancel',false],['importDiscard',true]])$(id).addEventListener('click',async()=>{const targetId=stage?.id;if(!stage||!confirm(discard?'Permanently discard this uncommitted document and review?':'Cancel this import? Existing manufacturer records will not change.'))return;try{await save();if(stage?.id!==targetId)return;const saved=await request('/'+targetId);await request('/'+targetId+(discard?'':'/cancel'),discard?'DELETE':'POST',{revision:saved.revision});stage=null;$('importReview').hidden=true;setWorkflowStep('upload');window.history.replaceState(null,'',location.pathname);await refreshQueue();message(discard?'Uncommitted document and review discarded.':'Import cancelled. Its private history is retained.');}catch(e){message(e.message);}});
    window.addEventListener('beforeunload',e=>{if(authorized&&(editVersion!==savedVersion||uploading)){e.preventDefault();e.returnValue='';}});
  }else{
    $('importHistorySearch').addEventListener('submit',e=>{e.preventDefault();historyOffset=0;history().catch(e=>message(e.message));});$('importHistoryStatus').addEventListener('change',()=>{historyOffset=0;history().catch(e=>message(e.message));});
    $('importHistoryPrevious').addEventListener('click',()=>{historyOffset=Math.max(0,historyOffset-50);history().catch(e=>message(e.message));});$('importHistoryNext').addEventListener('click',()=>{historyOffset+=50;history().catch(e=>message(e.message));});
  }
  window.addEventListener('sfi-session',e=>{const detail=e.detail||{},user=detail.user,access=user?.manufacturer_access,next=user?JSON.stringify([user.id||user.uid,access?.staff,access?.revision]):'';if(detail.state!=='authenticated'||access?.staff===false){sessionIdentity=next;clearPrivate('Authorized staff sign-in is required.');return;}if(next&&next===sessionIdentity&&authorized)return;if(next&&next!==sessionIdentity){clearPrivate('Checking staff access…');sessionIdentity=next;}authorize();});
  window.addEventListener('pagehide',()=>clearPrivate('Checking staff access…'));
  window.addEventListener('pageshow',e=>{if(e.persisted)authorize();});
  window.addEventListener('sfi-manufacturer-language',()=>{if(stage)renderReview();else setWorkflowStep('upload');if(historyMode)history().catch(e=>message(e.message));});
  setWorkflowStep('upload');authorize();
})();
