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
    const card=document.getElementById('staffManufacturerCard');if(card)card.hidden=!p?.staff;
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
