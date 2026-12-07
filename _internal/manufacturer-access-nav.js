/* Uses only server-verified access flags. All data endpoints enforce their own scopes. */
(() => {
  const UI=window.SFIManufacturerUI;if(!UI)return;
  const slots=['accountManufacturerDashboard','accountManufacturerAccounts','accountImports','accountImportHistory',
    'accountMyManufacturer','accountMyProducts','accountMyExpirations','accountManufacturerAccess','accountManufacturerStatus'];
  let user=null;
  function render(){
    for(const id of slots){const el=document.getElementById(id);if(el)el.hidden=true;}
    const authenticated=window.SFIAuth?.snapshot().state==='authenticated';
    const p=authenticated?user?.manufacturer_access:null;
    // Keep one public card in the grid throughout authentication. Only verified
    // access changes its destination; no organization data is fetched or stored.
    const card=document.getElementById('manufacturerHomeCard');
    if(card){
      const staff=p?.staff===true&&card.dataset.staffUrl;
      const approved=p?.can_view===true&&card.dataset.portalUrl;
      card.href=staff?card.dataset.staffUrl:approved?card.dataset.portalUrl:card.dataset.publicUrl;
      const title=staff?'Manufacturer Dashboard':approved?'My Manufacturer':'Manufacturer Resources';
      const description=staff?'Manage manufacturer records and certification.':approved?"View your organization's authorized records.":'Learn about manufacturer participation and certification.';
      for(const [selector,key] of [['h3',title],['p',description]]){
        const el=card.querySelector(selector);el.dataset.i18n=key;el.textContent=window.SFII18n?.t(key)||key;
      }
    }
    const show=(id,label)=>{const el=document.getElementById(id);if(el){el.hidden=false;el.textContent=UI.t(label);}};
    const header=document.getElementById('navManufacturerRecords');if(header)header.hidden=!p?.staff;
    if(p?.staff){}
    else if(p?.can_view){for(const [id,label] of [['accountMyManufacturer','My Manufacturer'],['accountMyProducts','My Products and Test Records'],['accountMyExpirations','Upcoming Expirations']])show(id,label);}
    else if(p){show('accountManufacturerAccess','Manufacturer Access Request');show('accountManufacturerStatus','Request Status');}
    for(const id of ['profileManufacturerAccess','adminManufacturerAccounts']){const el=document.getElementById(id);if(el)el.hidden=!p||(id==='adminManufacturerAccounts'&&!p.staff);}
    const status=document.getElementById('profileManufacturerAccessStatus');if(status)status.textContent=p?UI.t(({pending:'Pending',approved:'Approved',rejected:'Rejected',revoked:'Revoked'})[p.status]||'No request'):'';
    const action=document.getElementById('profileManufacturerAction');
    if(action&&p){const label=p.staff?'Manufacturer Records':p.can_view?'My Manufacturer':p.status==='none'?'Manufacturer Access Request':'View request status';action.href=p.staff?'/sfi-manufacturer-management/':p.can_view?'/sfi-my-manufacturer/':'/sfi-manufacturer-access/';action.dataset.accessText=label;action.textContent=UI.t(label);}
    const sidebar=document.getElementById('manufacturerAccountSidebar');
    if(sidebar){sidebar.replaceChildren();if(p)for(const [label,url] of UI.links(p)){const a=document.createElement('a');a.href=url;a.textContent=UI.t(label);sidebar.append(a);}}
    UI.translate();
  }
  window.addEventListener('sfi-session',e=>{user=e.detail.state==='authenticated'?e.detail.user:null;render();queueMicrotask(()=>UI.translate());});
  window.addEventListener('sfi-manufacturer-language',render);
  user=window.SFIAuth?.snapshot().user;render();
})();
