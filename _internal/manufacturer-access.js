/* Confidential request, staff review and read-only organization views. No record persistence in browser storage. */
(() => {
  'use strict';
  const root=document.getElementById('manufacturerAccess'),UI=window.SFIManufacturerUI;if(!root||!UI)return;
  const $=id=>document.getElementById(id),t=UI.t;
  const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const label=s=>t(({pending:'Pending',approved:'Approved',rejected:'Rejected',revoked:'Revoked',requested:'Requested',updated:'Updated',resubmitted:'Resubmitted',approve:'Approve',reject:'Reject',revoke:'Revoke'})[s]||'No request');
  const headers={'Content-Type':'application/json','X-Requested-With':'XMLHttpRequest'};
  const base=()=>window.SFI_API_BASE+'/api/sfi/private';
  const view=root.dataset.view;let generation=0,searchTicket=0,userId=null,permissions=null,own=null,selected=null,rows=[],organizations=[],portal=null,offset=0,total=0,unfilteredTotal=0,loading=false,reloadPending=false;
  const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('sfi-manufacturer-access'):null;
  const fields=['company_name','business_email','position','verification'];
  function message(key){const el=$('accessMessage');el.dataset.accessText=key;el.textContent=t(key);}
  function state(value,key){root.dataset.accessState=value;root.setAttribute('aria-busy',String(value==='loading'));message(key);}
  function clear(){
    generation++;searchTicket++;permissions=null;own=null;selected=null;rows=[];organizations=[];portal=null;total=0;unfilteredTotal=0;
    $('accessContent').hidden=true;$('accessGate').hidden=false;
    for(const id of ['accessStatus','accessHistory','accessResults','accessDetail','portalCompany','portalProducts','portalExpirations','accessSidebar','accessCount'])$(id)?.replaceChildren();
    $('accessRequestForm')?.reset();if($('accessQuery'))$('accessQuery').value='';if($('portalQuery'))$('portalQuery').value='';
    for(const id of ['accessPrevious','accessNext'])if($(id))$(id).disabled=true;
    if($('accessEmpty'))$('accessEmpty').hidden=true;if($('accessDetail'))$('accessDetail').hidden=true;
    state('unauthorized','Sign in with your registered account to continue.');
  }
  async function request(path,method='GET',body){
    const ticket=generation,controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
    try{
      const response=await fetch(base()+path,{method,credentials:'include',cache:'no-store',signal:controller.signal,headers:method==='GET'?undefined:headers,body:body===undefined?undefined:JSON.stringify(body)});
      let data;try{data=await response.json();}catch(e){if(response.ok)throw e;data={};}
      if(ticket!==generation)throw Object.assign(Error('stale'),{stale:true});
      if(!response.ok){
        const key=response.status===401?'Sign in with your registered account to continue.':response.status===403?(view==='staff'?'Authorized SFI staff access is required.':'Approved manufacturer access is required.'):data.code==='self_review'?'Another staff account must review your request.':data.code==='organization'?'Select an existing manufacturer before approving.':response.status===409?'The request changed. Refresh before trying again.':response.status===400?'Check the form fields.':'Unable to load access information.';
        throw Object.assign(Error(key),{status:response.status});
      }
      return data;
    }catch(e){if(ticket!==generation)throw Object.assign(Error('stale'),{stale:true});throw e;}finally{clearTimeout(timeout);}
  }
  function error(e){
    if(e.stale)return;
    if(e.status===401||e.status===403){window.dispatchEvent(new Event('sfi-record-access-denied'));clear();state('unauthorized',e.message);}
    else if(e.status===400||e.status===409)state('authorized',e.message);
    else {clear();$('accessGate').hidden=true;state('error',e.status?e.message:'The service could not be reached. Try again.');}
  }
  function sidebar(){
    const nav=$('accessSidebar');if(!nav)return;nav.replaceChildren();
    for(const [text,url] of [...UI.links(permissions),['My Profile','/sfi-profile/'],['Preferences','/settings/']]){const a=document.createElement('a');a.href=url;a.textContent=t(text);nav.append(a);}
  }
  function history(events){return events?.length?'<ol>'+events.map(e=>`<li>${E(label(e.action))} · <time>${E(e.at)}</time>${e.actor?' · '+E(e.actor):''}${e.reason?'<p>'+E(e.reason)+'</p>':''}</li>`).join('')+'</ol>':`<p>${E(t('No history yet.'))}</p>`;}
  function renderRequest(fill=false){
    const description={pending:'Your request is awaiting SFI staff verification.',approved:'Your manufacturer access is approved.',rejected:'Your request was rejected. You may submit updated verification information.',revoked:'Your access was revoked. Company records are no longer available.'};
    $('accessStatus').innerHTML=`<p><strong>${E(label(own?.status))}</strong></p><p>${E(t(description[own?.status]||'No manufacturer access has been requested.'))}</p>${own?.updated_at?`<p>${E(t('Last updated'))}: ${E(own.updated_at)}</p>`:''}${own?.status==='approved'?`<a class="sfi-btn sfi-btn-primary" href="/sfi-my-manufacturer/">${E(t('My Manufacturer'))}</a>`:''}`;
    $('accessHistory').innerHTML=`<div><button type="button" class="sfi-btn sfi-btn-outline" aria-haspopup="dialog" data-sfi-dialog-open>${E(t('History'))}</button><dialog class="sfi-context-dialog"><header><h2>${E(t('History'))}</h2><button type="button" class="sfi-btn sfi-btn-outline" data-sfi-dialog-close><span data-i18n="Close" data-access-text="Close" data-record-text="Close">Close</span></button></header><div class="sfi-context-body">${history(own?.history)}</div></dialog></div>`;
    $('accessRequestForm').hidden=own?.status==='approved';
    $('accessSubmit').textContent=t(own?.status==='pending'?'Save request':'Submit request');
    if(fill)for(const field of fields)$('accessRequestForm').elements[field].value=own?.[field]||'';
  }
  function renderResults(){
    $('accessCount').textContent=`${t('Account results')}: ${total}`;
    $('accessEmpty').hidden=rows.length!==0;
    $('accessEmpty').dataset.accessText=unfilteredTotal===0?'No manufacturer access requests yet':'No accounts match your filters';
    $('accessEmpty').textContent=t($('accessEmpty').dataset.accessText);
    $('accessColumns').classList.toggle('is-empty',rows.length===0);
    $('accessResults').innerHTML=rows.map(r=>`<li><button type="button" data-account="${r.id}" aria-pressed="${selected?.id===r.id}"><strong>${E(r.company_name)}</strong><span>${E(r.user.name)} · ${E(r.business_email)}</span><span>${E(label(r.status))}</span></button></li>`).join('');
    $('accessPrevious').disabled=total===0||offset===0;$('accessNext').disabled=offset+rows.length>=total;
  }
  function renderDetail(preserve=false){
    $('accessDetail').hidden=rows.length===0;
    if(!rows.length){$('accessDetail').replaceChildren();return;}
    if(!selected){$('accessDetail').innerHTML=`<p>${E(t('Select an account to review.'))}</p>`;return;}
    const oldOrg=preserve?$('accessOrganization')?.value:null,oldReason=preserve?$('accessReason')?.value:null;
    const r=selected;
    $('accessDetail').innerHTML=`<h2>${E(r.company_name)}</h2><dl>${[[t('Account'),r.user.name+' · '+r.user.uid],[t('Business email'),r.business_email],[t('Position or job title'),r.position],[t('Additional verification information'),r.verification],[t('Status'),label(r.status)],[t('Existing manufacturer'),r.manufacturer_name||t('Not recorded')],[t('Approved by'),r.approved_by_name||r.approved_by||t('Not recorded')],[t('Approved at'),r.approved_at||t('Not recorded')]].map(([k,v])=>`<dt>${E(k)}</dt><dd>${E(v)}</dd>`).join('')}</dl>
      ${['pending','approved'].includes(r.status)?`<form id="accessDecision">${r.status==='pending'?`<label>${E(t('Existing manufacturer'))}<select id="accessOrganization"><option value="">${E(t('Choose a manufacturer'))}</option>${organizations.map(o=>`<option value="${o.id}">${E(o.name)}</option>`).join('')}</select></label>${organizations.length?'':`<p>${E(t('No organizations are available for association.'))}</p>`}`:''}<label>${E(t('Review reason (staff only)'))}<textarea id="accessReason" required maxlength="1000" rows="3" data-no-translate></textarea></label><div class="sfi-access-actions">${(r.status==='pending'?['approve','reject']:['revoke']).map(action=>`<button class="sfi-btn ${action==='approve'?'sfi-btn-primary':'sfi-btn-outline'}" type="submit" name="action" value="${action}">${E(label(action))}</button>`).join('')}</div></form>`:''}
      <div ><button type="button" class="sfi-btn sfi-btn-outline" aria-haspopup="dialog" data-sfi-dialog-open>${E(t('Review history'))}</button><dialog class="sfi-context-dialog"><header><h2>${E(t('Review history'))}</h2><button type="button" class="sfi-btn sfi-btn-outline" data-sfi-dialog-close><span data-i18n="Close" data-access-text="Close" data-record-text="Close">Close</span></button></header><div class="sfi-context-body">${history(r.history)}</div></dialog></div>`;
    if(oldOrg&&$('accessOrganization'))$('accessOrganization').value=oldOrg;
    if(oldReason&&$('accessReason'))$('accessReason').value=oldReason;
    $('accessDecision')?.addEventListener('submit',async e=>{
      e.preventDefault();const action=e.submitter?.value;if(!action)return;
      const id=r.id,reason=$('accessReason').value.trim(),maker=action==='approve'?Number($('accessOrganization').value):null;
      if(action==='approve'&&!maker){message('Select an existing manufacturer before approving.');$('accessOrganization').focus();return;}
      if(!confirm(t('Confirm this access decision?')))return;
      const buttons=[...e.currentTarget.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
      try{const data=await request('/manufacturer-accounts/'+id+'/decision','POST',{revision:r.revision,action,manufacturer_id:maker,reason});
        if(selected?.id!==id)return;selected=data;await searchAccounts();renderDetail();message('Decision saved.');channel?.postMessage('changed');
      }catch(failure){error(failure);}finally{buttons.forEach(b=>b.disabled=false);}
    });
  }
  async function searchAccounts(){
    const ticket=++searchTicket;state('loading','Checking access…');
    $('accessPrevious').disabled=true;$('accessNext').disabled=true;
    try{
      const data=await request('/manufacturer-accounts/search','POST',{query:$('accessQuery').value,status:$('accessFilter').value,offset});
      if(ticket!==searchTicket)throw Object.assign(Error('stale'),{stale:true});
      rows=data.items;total=data.total;unfilteredTotal=data.unfiltered_total??data.total;
      if(!rows.some(row=>row.id===selected?.id))selected=null;
      renderResults();renderDetail();state('authorized','');
    }catch(e){if(ticket!==searchTicket)throw Object.assign(Error('stale'),{stale:true});throw e;}
  }
  const empty=key=>`<p>${E(t(key))}</p>`;
  function testTable(tests){return tests.length?`<div class="sfi-access-table" role="region" tabindex="0" aria-label="${E(t('Test records'))}"><table><caption>${E(t('Test records'))}</caption><thead><tr>${['Test type','Report','Current test','Expiration','Date status','Outcome'].map(h=>'<th scope="col">'+E(t(h))+'</th>').join('')}</tr></thead><tbody>${tests.map(r=>`<tr><th scope="row">${E(r.test_type||t('Not recorded'))}</th><td>${E(r.report_number||t('Not recorded'))}${r.shared?`<div><button type="button" class="sfi-btn sfi-btn-outline" aria-haspopup="dialog" data-sfi-dialog-open>${E(t('Shared report'))}</button><dialog class="sfi-context-dialog"><header><h2>${E(t('Shared report'))}</h2><button type="button" class="sfi-btn sfi-btn-outline" data-sfi-dialog-close><span data-i18n="Close" data-access-text="Close" data-record-text="Close">Close</span></button></header><div class="sfi-context-body"><ul>${r.shared_models.map(m=>'<li>'+E(m.name)+'</li>').join('')}</ul></div></dialog></div>`:''}</td><td>${E(('current_date_display' in r?r.current_date_display:r.current_date_raw)||t('Unknown date'))}</td><td>${E(('expiration_display' in r?r.expiration_display:r.expiration_raw)||t('Unknown date'))}</td><td>${E(t(r.status))}</td><td>${E(t(({passed:'Passed',failed:'Failed',inconclusive:'Inconclusive'})[r.result]||'Unconfirmed'))}</td></tr>`).join('')}</tbody></table></div>`:empty('No confirmed test associations.');}
  function renderPortal(){
    const p=portal;if(!p)return;
    $('portalCompany').innerHTML=`<h2>${E(p.company.name)}</h2><p>${E(t('As of'))} ${E(p.as_of)} · ${E(p.timezone)} · ${E(t('Read-only'))}</p><dl>${Object.entries({Products:p.overview.products,Reports:p.overview.reports,'Expiring soon':p.overview.expiring_soon,Elapsed:p.overview.elapsed}).map(([k,v])=>'<dt>'+E(t(k))+'</dt><dd>'+E(v)+'</dd>').join('')}</dl><h3>${E(t('Specification programs'))}</h3>${p.programs.length?'<ul>'+p.programs.map(e=>'<li>SFI '+E(e.specification)+' · '+E(e.status==='unconfirmed'?t('Unconfirmed'):e.status)+'</li>').join('')+'</ul>':empty('No participating programs are recorded.')}`;
    $('portalProducts').innerHTML=p.products.length?p.products.map(product=>`<div class="sfi-access-card"><button type="button" class="sfi-btn sfi-btn-outline" aria-haspopup="dialog" data-sfi-dialog-open><strong>${E(product.name)}</strong> · SFI ${E(p.programs.find(e=>e.id===product.program_id)?.specification||'')}</button><dialog class="sfi-context-dialog"><header><h2><strong>${E(product.name)}</strong> · SFI ${E(p.programs.find(e=>e.id===product.program_id)?.specification||'')}</h2><button type="button" class="sfi-btn sfi-btn-outline" data-sfi-dialog-close><span data-i18n="Close" data-access-text="Close" data-record-text="Close">Close</span></button></header><div class="sfi-context-body"><p>${E(product.description)}</p><p><strong>${E(t('Classifications'))}:</strong> ${E(product.classifications.join('; ')||t('Not recorded'))}</p><p><strong>${E(t('Materials and variations'))}:</strong> ${E(product.variations.join('; ')||t('Not recorded'))}</p>${testTable(p.tests.filter(r=>product.test_ids.includes(r.id)))}</div></dialog></div>`).join(''):empty('No products match this search.');
    $('portalExpirations').innerHTML=p.expirations.length?testTable(p.expirations):empty('No upcoming expirations are recorded.');
  }
  async function load(){
    if(loading){reloadPending=true;return;}loading=true;const ticket=generation;
    try{
      state('loading','Checking access…');$('accessGate').hidden=true;const data=await request('/manufacturer-access');if(ticket!==generation)return;
      permissions=data.permissions;own=data.access;root.dataset.staffReady=String(!!permissions.staff);
      if(view==='staff'&&!permissions.staff)window.dispatchEvent(new Event('sfi-record-access-denied'));
      if((view==='staff'&&!permissions.staff)||(view==='portal'&&!permissions.can_view)){clear();state('unauthorized',view==='staff'?'Authorized SFI staff access is required.':'Approved manufacturer access is required.');return;}
      if(view==='request'){
        if(!own){const profile=window.SFIAuth?.snapshot().user?.preferences;for(const [field,value] of [['company_name',profile?.organization_name],['position',profile?.job_title]])if(value)$('accessRequestForm').elements[field].value=value;}
        renderRequest(!!own);
      }else if(view==='staff'){
        window.dispatchEvent(new CustomEvent('sfi-manufacturer-staff-ready'));
        organizations=(await request('/manufacturer-accounts/organizations')).items;await searchAccounts();renderDetail();
      }else{portal=await request('/manufacturer-portal');renderPortal();}
      if(ticket!==generation)return;sidebar();$('accessContent').hidden=false;$('accessGate').hidden=true;state('authorized','');UI.translate(root);
    }catch(e){error(e);}finally{loading=false;if(reloadPending){reloadPending=false;load();}}
  }
  if($('accessLanguage'))$('accessLanguage').value=UI.language();UI.translate(root);
  $('accessLanguage')?.addEventListener('change',e=>UI.setLanguage(e.target.value));
  window.addEventListener('sfi-manufacturer-language',()=>{sidebar();if(view==='request')renderRequest();if(view==='staff'){renderResults();renderDetail(true);}if(view==='portal')renderPortal();});
  $('accessRetry').addEventListener('click',()=>{clear();load();});
  $('accessRequestForm')?.addEventListener('submit',async e=>{
    e.preventDefault();const form=e.currentTarget,button=$('accessSubmit');button.disabled=true;
    try{const body=Object.fromEntries(fields.map(field=>[field,form.elements[field].value]));body.revision=own?.revision||0;
      const data=await request('/manufacturer-access','POST',body);own=data.access;renderRequest(true);message('Request saved. Staff approval is required before access is granted.');window.SFIAuth?.refresh(true).catch(()=>{});channel?.postMessage('changed');
    }catch(failure){error(failure);}finally{button.disabled=false;}
  });
  $('accessSearch')?.addEventListener('submit',e=>{e.preventDefault();offset=0;selected=null;renderDetail();searchAccounts().catch(error);});
  $('accessFilter')?.addEventListener('change',()=>{$('accessSearch').requestSubmit();});
  $('accessResults')?.addEventListener('click',async e=>{const b=e.target.closest('[data-account]');if(!b)return;try{selected=await request('/manufacturer-accounts/'+b.dataset.account);renderResults();renderDetail();$('accessDetail').focus({preventScroll:true});$('accessDetail').scrollIntoView?.({block:'nearest'});}catch(failure){error(failure);}});
  for(const [id,delta] of [['accessPrevious',-25],['accessNext',25]])$(id)?.addEventListener('click',()=>{offset=Math.max(0,offset+delta);selected=null;renderDetail();searchAccounts().catch(error);});
  $('portalSearch')?.addEventListener('submit',async e=>{e.preventDefault();try{portal=await request('/manufacturer-portal/search','POST',{query:$('portalQuery').value});renderPortal();}catch(failure){error(failure);}});
  window.addEventListener('sfi-session',e=>{
    if(e.detail.state!=='authenticated'){if(['guest','loading','unavailable'].includes(e.detail.state)){userId=null;clear();if(e.detail.state==='loading'){$('accessGate').hidden=true;state('loading','Checking access…');}else if(e.detail.state==='unavailable'){$('accessGate').hidden=true;state('error','The service could not be reached. Try again.');}}return;}
    if(userId!==e.detail.user?.uid){userId=e.detail.user?.uid;clear();load();}
    else if(view==='portal'&&e.detail.user?.manufacturer_access?.can_view===false){clear();message('Approved manufacturer access is required.');}
  });
  async function recheck(){if(document.hidden||loading||view!=='portal'||!portal)return;try{const d=await request('/manufacturer-access');if(!d.permissions.can_view){clear();message('Approved manufacturer access is required.');window.SFIAuth?.refresh(true).catch(()=>{});}}catch(e){clear();error(e);}}
  let timer=setInterval(recheck,5000);
  window.addEventListener('focus',recheck);window.addEventListener('pagehide',()=>{clearInterval(timer);clear();});
  window.addEventListener('pageshow',e=>{if(e.persisted){timer=setInterval(recheck,5000);load();}});
  if(channel)channel.onmessage=e=>{if(e.data==='changed'){if(view==='portal')recheck();window.SFIAuth?.refresh(true).catch(()=>{});}};
  userId=window.SFIAuth?.snapshot().user?.uid;load();
})();
