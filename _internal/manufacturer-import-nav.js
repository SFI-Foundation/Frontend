/* Local opt-in staff navigation. The capability response contains no records. */
(() => {
  const link=document.getElementById('accountImports');if(!link)return;let generation=0;
  async function update(session){const ticket=++generation;link.hidden=true;
    if(session?.state!=='authenticated')return;
    try{const response=await fetch(window.SFI_API_BASE+'/api/sfi/private/imports/capabilities',{credentials:'include',cache:'no-store'});
      if(ticket===generation&&response.ok){const data=await response.json();if(ticket===generation)link.hidden=!data.document_imports;}}
    catch{link.hidden=true;}
  }
  window.addEventListener('sfi-session',event=>update(event.detail));update(window.SFIAuth?.snapshot());
})();
