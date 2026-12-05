/* Contextual information dialogs and small tab sets. No persistent UI data. */
(function(root){
 'use strict';
 const doc=root.document;
 function select(button,focus=false){
  const group=button.closest('[data-sfi-tabs]');if(!group)return;
  for(const tab of group.querySelectorAll('[data-sfi-tab]')){
   const chosen=tab===button;tab.setAttribute('aria-selected',String(chosen));tab.tabIndex=chosen?0:-1;
   const panel=doc.getElementById(tab.getAttribute('aria-controls'));if(panel)panel.hidden=!chosen;
  }
  if(focus)button.focus();
 }
 doc.addEventListener('click',event=>{
  const opener=event.target.closest('[data-sfi-dialog-open]');
  if(opener){const dialog=opener.nextElementSibling;if(dialog?.tagName==='DIALOG'){if(!dialog.id)dialog.id='sfi-context-'+(++sequence);opener.setAttribute('aria-controls',dialog.id);opener.setAttribute('aria-haspopup','dialog');const heading=dialog.querySelector('h2');if(heading){heading.id=dialog.id+'-title';dialog.setAttribute('aria-labelledby',heading.id);}dialog.showModal();}return;}
  const closer=event.target.closest('[data-sfi-dialog-close]');if(closer){closer.closest('dialog')?.close();return;}
  const tab=event.target.closest('[data-sfi-tab]');if(tab)select(tab);
 });
 doc.addEventListener('keydown',event=>{
  const tab=event.target.closest('[data-sfi-tab]');if(!tab)return;
  const tabs=[...tab.closest('[data-sfi-tabs]').querySelectorAll('[data-sfi-tab]')],index=tabs.indexOf(tab);let next;
  if(event.key==='ArrowRight')next=(index+1)%tabs.length;if(event.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;if(event.key==='Home')next=0;if(event.key==='End')next=tabs.length-1;
  if(next!==undefined){event.preventDefault();select(tabs[next],true);}
 });
 let sequence=0;
 doc.addEventListener('close',event=>{const dialog=event.target;if(dialog.matches?.('dialog.sfi-context-dialog'))dialog.previousElementSibling?.focus();},true);
 root.addEventListener('pagehide',()=>{doc.querySelectorAll('dialog.sfi-context-dialog[open]').forEach(dialog=>{dialog.close();dialog.querySelector('[data-context-private]')?.replaceChildren();});});
})(window);
