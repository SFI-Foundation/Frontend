/* Approved-document reader. PDF.js is also used by OCS's FRQ reader.
 * Every action checks the current publication revision. Export/print refetch
 * approved bytes; no private archive, arbitrary URL, upload or browser cache is used. */
(function(root){
 'use strict';
 const doc=root.document,PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
 const t=key=>root.SFII18n?.t(key)||key;
 const E=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 // Original inline SVGs follow the existing SFI icon convention. No icon font or racing logos.
 const icons={prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',plus:'M12 5v14M5 12h14',minus:'M5 12h14',width:'M3 4v16m18-16v16M4 12h16M8 8l-4 4 4 4m8-8 4 4-4 4',page:'M6 2h9l4 4v16H6zM15 2v5h4',search:'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',thumbs:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',rotate:'M4 8V3m0 5h5M4 8a9 9 0 1 1-1 8',full:'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5',download:'M12 2v13m-5-5 5 5 5-5M4 16v6h16v-6',print:'M6 8V2h12v6M6 17H3V8h18v9h-3M6 14h12v8H6z',close:'M5 5l14 14M19 5 5 19',more:'M4 12h1m6 0h1m6 0h1'};
 const svg=name=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"></path></svg>`;
 const button=(name,label,icon,shortcut='')=>`<button type="button" class="sfi__btn" data-pdf="${name}" aria-label="${E(t(label))}" title="${E(t(label)+(shortcut?' ('+shortcut+')':''))}" data-pdf-label="${label}"${shortcut?` aria-keyshortcuts="${shortcut}"`:''}>${svg(icon)}</button>`;
 let dialog,canvas,library=null,pdf=null,epoch=0,renderTicket=0,renderTask=null,controller=null;
 let ownsFullscreen=false;
 let page=1,scale=1,fit='width',rotation=0,currentId='',approval=null,printPermitted=false,exporting=false,activePane='';
 let searchTicket=0,matches=[],matchIndex=-1,textPages=new Map(),searchTimer=null,approvalTimer=null;
 let thumbnailTicket=0,thumbObserver=null,thumbTask=null,thumbQueue=[],thumbBusy=false,printCleanup=null;
 const part=name=>dialog?.querySelector(`[data-pdf="${name}"]`);
 const endpoint=()=>`${root.SFI_API_BASE||''}/api/sfi/specs/${encodeURIComponent(currentId)}/pdf`;
 const cancelled=()=>Object.assign(new Error('Reader changed'),{cancelled:true});
 function loadLibrary(){
  if(root.pdfjsLib)return Promise.resolve(root.pdfjsLib);
  library??=new Promise((resolve,reject)=>{const script=doc.createElement('script');script.src=PDFJS+'pdf.min.js';script.crossOrigin='anonymous';script.onload=()=>{root.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js';resolve(root.pdfjsLib);};script.onerror=()=>{library=null;script.remove();reject(Error('PDF library unavailable'));};doc.head.append(script);});return library;
 }
 function build(){
  dialog=doc.createElement('dialog');dialog.className='sfi-pdf-viewer notranslate';dialog.setAttribute('translate','no');dialog.setAttribute('aria-labelledby','sfiPdfTitle');
  dialog.innerHTML=`<header class="sfi-pdf-viewer__heading"><h2 id="sfiPdfTitle" data-pdf="title"></h2>${button('close','Close viewer','close','Escape')}</header>
   <div class="sfi-pdf-viewer__bar" role="toolbar" aria-label="${E(t('PDF reader'))}" data-i18n-label="PDF reader">
    <div class="sfi-pdf-viewer__controls">${button('prev','Previous page','prev','ArrowLeft')}<label class="sfi-pdf-viewer__page" data-pdf="page"><span data-i18n="Page">${t('Page')}</span><input data-pdf="page-input" type="number" min="1" value="1" inputmode="numeric" aria-label="${E(t('Page number'))}" data-i18n-label="Page number"><span data-pdf="total"></span></label>${button('next','Next page','next','ArrowRight')}</div>
    <div class="sfi-pdf-viewer__controls">${button('zoom-out','Zoom out','minus','-')}<output data-pdf="zoom" aria-label="${E(t('Zoom percentage'))}" data-i18n-label="Zoom percentage">100%</output>${button('zoom-in','Zoom in','plus','+')}</div>
    <div class="sfi-pdf-viewer__controls">${button('fit-width','Fit width','width','w')}${button('fit-page','Fit page','page','p')}${button('search','Search document','search','Control+f')}${button('thumbnails','Page thumbnails','thumbs','t')}</div>
    <details class="sfi-pdf-overflow" data-pdf="overflow"><summary aria-label="${E(t('More actions'))}" data-i18n-label="More actions" title="${E(t('More actions'))}">${svg('more')}</summary><div data-pdf="actions"></div></details>
   </div>
   <p data-pdf="status" class="sfi-pdf-action-status" role="status" aria-live="polite" hidden></p>
   <div class="sfi-pdf-viewer__panes"><aside data-pdf="sidebar" class="sfi-pdf-sidebar" hidden><header><h3 data-pdf="pane-title"></h3>${button('close-pane','Close','close')}</header>
    <section data-pdf="search-pane" hidden><form data-pdf="search-form"><label class="sfi-sr-only" for="sfiPdfQuery" data-i18n="Search document text">${t('Search document text')}</label><input id="sfiPdfQuery" data-pdf="query" type="search" maxlength="200" autocomplete="off" placeholder="${E(t('Search document text'))}" data-i18n-placeholder="Search document text">${button('find','Find','search')}</form><div class="sfi-pdf-match-navigation">${button('previous-match','Previous match','prev')}<span data-pdf="match-count" role="status" aria-live="polite"></span>${button('next-match','Next match','next')}</div><ol data-pdf="results" aria-label="${E(t('Search results'))}" data-i18n-label="Search results"></ol></section>
    <section data-pdf="thumbnail-pane" hidden aria-label="${E(t('Document pages'))}" data-i18n-label="Document pages"><div data-pdf="thumbnails-list"></div></section></aside>
    <div class="sfi-pdf-viewer__body" data-pdf="body" tabindex="0"><p data-pdf="message" class="sfi-pdf-viewer__message" role="status"></p><div data-pdf="sheet" class="sfi-pdf-sheet"><canvas data-pdf="canvas" aria-label="${E(t('Specification page'))}" data-i18n-label="Specification page"></canvas><div data-pdf="highlights" class="sfi-pdf-highlights" aria-hidden="true"></div></div></div></div>`;
  doc.body.append(dialog);canvas=part('canvas');
  const actions=part('actions');
  for(const [name,label,icon,key] of [['rotate','Rotate page','rotate','r'],['fullscreen','Fullscreen','full','Shift+f'],['download','Download PDF','download','Control+s'],['print','Print PDF','print','Control+p']]){
   const holder=doc.createElement('div');holder.innerHTML=button(name,label,icon,key);const action=holder.firstElementChild;const labelNode=doc.createElement('span');labelNode.dataset.i18n=label;labelNode.textContent=t(label);action.append(labelNode);
   if(root.SFIOCSViewer)root.SFIOCSViewer.mountViewerAction(actions,action);else actions.append(action);
  }
  const original=doc.createElement('a');original.dataset.pdf='original';original.className='sfi__link';original.target='_blank';original.rel='noopener noreferrer';original.dataset.i18n='Open original';original.textContent=t('Open original');original.hidden=true;actions.append(original);
  dialog.addEventListener('click',event=>{const trigger=event.target.closest('[data-pdf]');if(trigger?.tagName==='BUTTON'){event.preventDefault();action(trigger.dataset.pdf);}});
  part('page-input').addEventListener('change',()=>show(Number(part('page-input').value)));
  part('page-input').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();show(Number(part('page-input').value));}});
  part('search-form').addEventListener('submit',event=>{event.preventDefault();search();});part('query').addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(search,300);});
  part('results').addEventListener('click',event=>{const result=event.target.closest('[data-match]');if(result)jumpMatch(Number(result.dataset.match));});
  part('thumbnails-list').addEventListener('click',event=>{const target=event.target.closest('[data-page]');if(target)show(Number(target.dataset.page)).then(()=>part('body').focus());});
  dialog.addEventListener('close',()=>{epoch++;releaseDocument();if(ownsFullscreen){ownsFullscreen=false;doc.exitFullscreen?.().catch(()=>{});}});
  dialog.addEventListener('keydown',keyboard);
  root.addEventListener('resize',()=>{if(dialog.open&&pdf&&fit)show(page);});
  doc.addEventListener('fullscreenchange',()=>{if(dialog.open){dialog.classList.toggle('is-fullscreen',!!doc.fullscreenElement);updateLabels();if(pdf&&fit)show(page);}});
  root.addEventListener('pagehide',()=>{if(dialog.open)dialog.close();});
  doc.addEventListener('visibilitychange',()=>{if(!doc.hidden&&dialog.open&&pdf)checkApproval().catch(()=>{});});
  root.addEventListener('sfi-language',()=>{if(dialog){updateLabels();controls();}});
 }
 function updateLabels(){
  dialog.querySelectorAll('[data-pdf-label]').forEach(el=>{const label=t(el.dataset.pdfLabel);el.setAttribute('aria-label',label);el.title=label+(el.getAttribute('aria-keyshortcuts')?' ('+el.getAttribute('aria-keyshortcuts')+')':'');});
  root.SFII18n?.translate(dialog);
  if(part('fullscreen')){const label=doc.fullscreenElement?'Exit fullscreen':'Fullscreen';part('fullscreen').setAttribute('aria-label',t(label));part('fullscreen').title=t(label);}
  part('pane-title').textContent=t(activePane==='search'?'Search document':'Page thumbnails');
  for(const thumb of part('thumbnails-list').querySelectorAll('[data-page]')){thumb.setAttribute('aria-label',t('Page')+' '+thumb.dataset.page);thumb.querySelector('span').textContent=t('Page')+' '+thumb.dataset.page;}
  for(const result of part('results').querySelectorAll('[data-match]')){const match=matches[Number(result.dataset.match)];if(match)result.textContent=t('Page')+' '+match.page+' · '+match.text;}
  if(matches.length)part('match-count').textContent=(matchIndex+1)+' / '+matches.length+' '+t('matches');
 }
 function status(key=''){part('status').textContent=key?t(key):'';part('status').hidden=!key;}
 function message(key=''){part('message').textContent=key?t(key):'';part('message').hidden=!key;part('sheet').hidden=Boolean(key);}
 function controls(){
  if(!dialog)return;
  const available=!!pdf;part('page-input').value=String(page);part('page-input').max=String(pdf?.numPages||1);part('page-input').disabled=!available;part('total').textContent=t('of')+' '+(pdf?.numPages||'—');part('zoom').textContent=Math.round(scale*100)+'%';
  for(const key of ['zoom-in','zoom-out','fit-width','fit-page','search','thumbnails','rotate'])part(key).disabled=!available;
  part('prev').disabled=!available||page<=1;part('next').disabled=!available||page>=pdf.numPages;part('fullscreen').disabled=!available||!doc.documentElement.requestFullscreen;
  part('download').disabled=!available||exporting||!approval?.download_allowed;part('print').disabled=!available||exporting||!printPermitted||!approval?.print_allowed;
  part('previous-match').disabled=!available||!matches.length;part('next-match').disabled=!available||!matches.length;
  part('search').setAttribute('aria-pressed',String(activePane==='search'));part('thumbnails').setAttribute('aria-pressed',String(activePane==='thumbnails'));
  part('fit-width').setAttribute('aria-pressed',String(fit==='width'));part('fit-page').setAttribute('aria-pressed',String(fit==='page'));
  for(const thumb of part('thumbnails-list').querySelectorAll('[data-page]')){if(Number(thumb.dataset.page)===page)thumb.setAttribute('aria-current','page');else thumb.removeAttribute('aria-current');}
 }
 function releaseDocument(){
  printCleanup?.();
  renderTicket++;searchTicket++;thumbnailTicket++;renderTask?.cancel();thumbTask?.cancel();thumbObserver?.disconnect();thumbObserver=null;thumbQueue=[];clearTimeout(searchTimer);clearInterval(approvalTimer);controller?.abort();controller=null;
  const old=pdf;pdf=null;if(old)Promise.resolve(old.destroy()).catch(()=>{});approval=null;printPermitted=false;exporting=false;textPages.clear();matches=[];matchIndex=-1;
  if(dialog){activePane='';part('sidebar').hidden=true;canvas.dataset.rendered='false';delete canvas.dataset.page;delete canvas.dataset.rotation;part('sheet').setAttribute('aria-busy','false');part('results').replaceChildren();part('thumbnails-list').replaceChildren();part('highlights').replaceChildren();part('query').value='';part('match-count').textContent='';canvas.width=0;canvas.height=0;controls();}
 }
 async function readApproval(ticket=epoch){
  const response=await fetch(endpoint()+'/approval',{credentials:'omit',cache:'no-store'});if(ticket!==epoch)throw cancelled();if(!response.ok)throw Error('Approval unavailable');const result=await response.json();if(ticket!==epoch)throw cancelled();if(!result.revision)throw Error('Approval unavailable');return result;
 }
 function failClosed(){releaseDocument();message('Document action unavailable. Reload the specification.');part('original').hidden=true;status('');}
 async function checkApproval(ticket=epoch){
  try{const result=await readApproval(ticket);if(!approval||result.revision!==approval.revision)throw Error('Approval changed');return result;}
  catch(error){if(ticket===epoch&&!error.cancelled)failClosed();throw error.cancelled?error:Object.assign(error,{reported:true});}
 }
 async function approvedBytes(ticket,expected){
  const response=await fetch(endpoint(),{credentials:'omit',cache:'no-store',signal:controller?.signal});if(ticket!==epoch)throw cancelled();if(!response.ok)throw Error('PDF unavailable');const bytes=new Uint8Array(await response.arrayBuffer());if(ticket!==epoch)throw cancelled();
  const current=await readApproval(ticket);if(current.revision!==expected.revision)throw Error('Approval changed');return bytes;
 }
 async function show(number,verify=true){
  if(!pdf)return;
  const document=pdf,ticket=epoch,revision=++renderTicket;part('sheet').setAttribute('aria-busy','true');canvas.dataset.rendered='false';const requested=Number.isFinite(number)?Math.trunc(number):page;page=Math.max(1,Math.min(document.numPages,requested));controls();
  const current=()=>ticket===epoch&&revision===renderTicket&&pdf===document;
  try{
   if(verify)await checkApproval(ticket);if(!current())return;
   const sheet=await document.getPage(page);if(!current())return;
   const old=renderTask;if(old){old.cancel();await old.promise.catch(()=>{});}if(!current())return;
   const base=sheet.getViewport({scale:1,rotation});const availableWidth=Math.max(100,part('body').clientWidth-32),availableHeight=Math.max(100,part('body').clientHeight-32);
   if(fit)scale=fit==='page'?Math.min(availableWidth/base.width,availableHeight/base.height):availableWidth/base.width;
   // Fit modes must fit narrow mobile viewports, including rotated pages with
   // the sidebar open. Manual zoom also permits small scales so Zoom Out
   // cannot enlarge a page that was fitted below 25%.
   scale=fit?Math.min(4,scale):Math.max(.01,Math.min(4,scale));const ratio=Math.min(root.devicePixelRatio||1,2),viewport=sheet.getViewport({scale,rotation});
   const pixels=viewport.width*viewport.height*ratio*ratio;const outputScale=pixels>16000000?Math.sqrt(16000000/(viewport.width*viewport.height)):ratio;
   canvas.width=Math.floor(viewport.width*outputScale);canvas.height=Math.floor(viewport.height*outputScale);part('sheet').style.setProperty('--pdf-width',viewport.width+'px');part('sheet').style.setProperty('--pdf-height',viewport.height+'px');
   const task=sheet.render({canvasContext:canvas.getContext('2d'),viewport,transform:outputScale===1?null:[outputScale,0,0,outputScale,0,0]});renderTask=task;
   try{await task.promise;}finally{if(renderTask===task)renderTask=null;}if(!current())return;
   message('');canvas.dataset.rendered='true';canvas.dataset.page=String(page);canvas.dataset.rotation=String(rotation);part('sheet').setAttribute('aria-busy','false');part('body').scrollTop=0;drawHighlights(viewport);controls();
  }catch(error){if(current()&&!error.cancelled&&!error.reported&&error.name!=='RenderingCancelledException'){message('This specification could not be shown here.');controls();}}
 }
 function drawHighlights(viewport){
  const layer=part('highlights');layer.replaceChildren();
  for(let index=0;index<matches.length;index++){
   const match=matches[index];if(match.page!==page)continue;
   for(const item of match.items){
    if(!viewport.convertToViewportRectangle)continue;
    const box=viewport.convertToViewportRectangle([item.x,item.y,item.x+item.width,item.y+item.height]);const rect=doc.createElement('span');rect.className='sfi-pdf-match'+(index===matchIndex?' is-current':'');
    for(const [key,value] of Object.entries({left:Math.min(box[0],box[2]),top:Math.min(box[1],box[3]),width:Math.abs(box[2]-box[0]),height:Math.max(3,Math.abs(box[3]-box[1]))}))rect.style.setProperty('--match-'+key,value+'px');layer.append(rect);
   }
  }
  layer.querySelector('.is-current')?.scrollIntoView?.({block:'center'});
 }
 async function togglePane(name){
  if(!pdf)return;await checkApproval();activePane=activePane===name?'':name;part('sidebar').hidden=!activePane;part('search-pane').hidden=activePane!=='search';part('thumbnail-pane').hidden=activePane!=='thumbnails';updateLabels();controls();
  if(activePane==='search')part('query').focus();else if(activePane==='thumbnails')thumbnails();else thumbObserver?.disconnect();
  if(fit)show(page);
 }
 async function search(){
  if(!pdf)return;const ticket=epoch,revision=++searchTicket,document=pdf;clearTimeout(searchTimer);const query=part('query').value.normalize('NFKC').trim().toLocaleLowerCase();matches=[];matchIndex=-1;part('results').replaceChildren();part('highlights').replaceChildren();
  if(!query){part('match-count').textContent='';controls();return;}
  part('match-count').textContent=t('Searching…');
  try{
   await checkApproval(ticket);
   for(let n=1;n<=document.numPages;n++){
    if(ticket!==epoch||revision!==searchTicket||document!==pdf)return;
    let content=textPages.get(n);if(!content){content=await (await document.getPage(n)).getTextContent();if(ticket!==epoch||revision!==searchTicket||document!==pdf)return;textPages.set(n,content);}
    const chunks=[];let text='';for(const item of content.items){if(typeof item.str!=='string')continue;const str=item.str.normalize('NFKC');chunks.push({item,start:text.length,end:text.length+str.length});text+=str+' ';}
    const lower=text.toLocaleLowerCase();let position=0;
    while((position=lower.indexOf(query,position))!==-1&&matches.length<2000){
     const start=position,end=position+query.length,items=chunks.filter(c=>c.end>start&&c.start<end).map(c=>{const length=Math.max(1,c.end-c.start),left=Math.max(0,start-c.start)/length,right=Math.min(length,end-c.start)/length;return {x:c.item.transform[4]+c.item.width*left,y:c.item.transform[5],width:c.item.width*(right-left),height:c.item.height||Math.abs(c.item.transform[3])||10};});
     matches.push({page:n,text:text.slice(Math.max(0,start-35),Math.min(text.length,end+65)).trim(),items});position=end;
    }
   }
   if(ticket!==epoch||revision!==searchTicket||document!==pdf)return;
   const results=part('results');for(const [index,match] of matches.slice(0,200).entries()){const li=doc.createElement('li'),entry=doc.createElement('button');entry.type='button';entry.dataset.match=String(index);entry.textContent=t('Page')+' '+match.page+' · '+match.text;li.append(entry);results.append(li);}
   if(matches.length)await jumpMatch(0);else{part('match-count').textContent=t('No matches');controls();}
  }catch(error){if(ticket===epoch&&revision===searchTicket&&!error.reported&&!error.cancelled)part('match-count').textContent=t('Document search unavailable.');}
 }
 async function jumpMatch(index){if(!matches.length||!pdf)return;matchIndex=(index+matches.length)%matches.length;part('match-count').textContent=(matchIndex+1)+' / '+matches.length+' '+t('matches');await show(matches[matchIndex].page);controls();}
 function thumbnails(){
  thumbObserver?.disconnect();thumbObserver=null;thumbQueue=[];const list=part('thumbnails-list');list.replaceChildren();const generation=++thumbnailTicket;
  for(let n=1;n<=pdf.numPages;n++){const entry=doc.createElement('button');entry.type='button';entry.dataset.page=String(n);entry.className='sfi-pdf-thumbnail';entry.setAttribute('aria-label',t('Page')+' '+n);const image=doc.createElement('canvas');image.width=84;image.height=116;image.setAttribute('aria-hidden','true');const label=doc.createElement('span');label.textContent=t('Page')+' '+n;entry.append(image,label);list.append(entry);}
  if(root.IntersectionObserver){thumbObserver=new root.IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){thumbObserver?.unobserve(entry.target);thumbQueue.push({element:entry.target,generation});}drainThumbnails();},{root:part('sidebar'),rootMargin:'100px'});list.querySelectorAll('[data-page]').forEach(el=>thumbObserver.observe(el));}
  else{thumbQueue=[...list.querySelectorAll('[data-page]')].map(element=>({element,generation}));drainThumbnails();}controls();
 }
 async function drainThumbnails(){
  if(thumbBusy)return;thumbBusy=true;const document=pdf,ticket=epoch;
  try{while(thumbQueue.length&&document&&pdf===document&&epoch===ticket){const {element,generation}=thumbQueue.shift();if(generation!==thumbnailTicket||!element.isConnected)continue;const sheet=await document.getPage(Number(element.dataset.page));if(generation!==thumbnailTicket||pdf!==document)return;const base=sheet.getViewport({scale:1}),viewport=sheet.getViewport({scale:84/base.width}),image=element.querySelector('canvas');image.width=Math.ceil(viewport.width);image.height=Math.ceil(viewport.height);const task=sheet.render({canvasContext:image.getContext('2d'),viewport});thumbTask=task;try{await task.promise;}finally{if(thumbTask===task)thumbTask=null;}}}
  catch(error){if(ticket===epoch&&error.name!=='RenderingCancelledException')status('This specification could not be shown here.');}
  finally{thumbBusy=false;if(thumbQueue.length&&pdf&&activePane==='thumbnails')drainThumbnails();}
 }
 async function exportDocument(print=false){
  if(!pdf||exporting)return;const ticket=epoch;
  try{
   const current=await checkApproval(ticket);if(print?(!current.print_allowed||!printPermitted):!current.download_allowed){status('PDF permissions prohibit this action.');return;}
   exporting=true;controls();status(print?'Preparing print…':'Preparing download…');const bytes=await approvedBytes(ticket,current);if(ticket!==epoch)throw cancelled();
   const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
   if(!print){const link=doc.createElement('a');link.href=url;link.download='SFI_'+currentId+'.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status('');}
   else{
    URL.revokeObjectURL(url);printCleanup?.();const frame=doc.createElement('iframe');frame.className='sfi-pdf-print-frame';frame.title=t('Print preview');frame.setAttribute('aria-hidden','true');frame.setAttribute('sandbox','allow-same-origin allow-modals');doc.body.append(frame);
    const images=[];let cleanupTimer;const cleanup=()=>{clearTimeout(cleanupTimer);frame.remove();for(const image of images)URL.revokeObjectURL(image);if(printCleanup===cleanup)printCleanup=null;};printCleanup=cleanup;cleanupTimer=setTimeout(cleanup,120000);
    let printable;
    try{
     printable=await root.pdfjsLib.getDocument({data:bytes,isEvalSupported:false}).promise;
     const printDoc=frame.contentDocument;printDoc.title=t('Print preview');const style=printDoc.createElement('style');style.textContent='html,body{margin:0;padding:0;background:white;color:black;color-scheme:light}section{break-after:page;margin:0}section:last-child{break-after:auto}img{display:block;margin:0;max-width:none}';printDoc.head.append(style);
     for(let n=1;n<=printable.numPages;n++){
      if(ticket!==epoch)throw cancelled();const sheet=await printable.getPage(n),base=sheet.getViewport({scale:1});
      // At most 48 million pixels across print pages; no unbounded all-page canvases.
      const resolution=Math.min(150/72,Math.sqrt(48000000/(printable.numPages*base.width*base.height))),viewport=sheet.getViewport({scale:resolution}),imageCanvas=doc.createElement('canvas');imageCanvas.width=Math.ceil(viewport.width);imageCanvas.height=Math.ceil(viewport.height);
      await sheet.render({canvasContext:imageCanvas.getContext('2d'),viewport}).promise;if(ticket!==epoch)throw cancelled();
      const imageBlob=await new Promise((resolve,reject)=>imageCanvas.toBlob(blob=>blob?resolve(blob):reject(Error('Print page unavailable')),'image/png'));imageCanvas.width=0;imageCanvas.height=0;
      const imageURL=URL.createObjectURL(imageBlob);images.push(imageURL);const section=printDoc.createElement('section'),image=printDoc.createElement('img');section.style.page='sfi-print-'+n;style.textContent+='@page sfi-print-'+n+'{size:'+base.width+'pt '+base.height+'pt;margin:0}';image.style.width=base.width+'pt';image.style.height=base.height+'pt';image.alt=t('Page')+' '+n;image.src=imageURL;section.append(image);printDoc.body.append(section);await image.decode();
     }
     await checkApproval(ticket);frame.contentWindow.addEventListener('afterprint',cleanup,{once:true});frame.contentWindow.focus();frame.contentWindow.print();root.dispatchEvent(new CustomEvent('sfi-pdf-print-requested'));status('');
    }catch(error){cleanup();throw error;}finally{if(printable)await printable.destroy().catch(()=>{});}

   }
  }catch(error){if(ticket===epoch&&!error.cancelled&&!error.reported)status('Document action unavailable. Reload the specification.');}
  finally{if(ticket===epoch){exporting=false;controls();}}
 }
 async function fullscreen(){await checkApproval();try{if(doc.fullscreenElement){await doc.exitFullscreen();ownsFullscreen=false;}else{await doc.documentElement.requestFullscreen();ownsFullscreen=true;}}catch{status('Fullscreen is unavailable in this browser.');}}
 function action(name){
  const actions={prev:()=>show(page-1),next:()=>show(page+1),'zoom-in':()=>{fit='';scale=Math.min(4,scale+.25);return show(page);},'zoom-out':()=>{fit='';scale=Math.max(.01,scale-.25);return show(page);},'fit-width':()=>{fit='width';return show(page);},'fit-page':()=>{fit='page';return show(page);},rotate:()=>{rotation=(rotation+90)%360;return show(page);},search:()=>togglePane('search'),thumbnails:()=>togglePane('thumbnails'),'close-pane':()=>togglePane(activePane),'previous-match':()=>jumpMatch(matchIndex-1),'next-match':()=>jumpMatch(matchIndex+1),find:search,fullscreen,download:()=>exportDocument(),print:()=>exportDocument(true),close:()=>dialog.close()};
  if(actions[name])Promise.resolve(actions[name]()).catch(error=>{if(!error.cancelled&&!error.reported)status('Document action unavailable. Reload the specification.');});
 }
 function keyboard(event){
  if(root.SFIPreferences?.get().shortcuts===false)return;
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='f'){event.preventDefault();if(activePane==='search')part('query').focus();else action('search');return;}
  if((event.ctrlKey||event.metaKey)&&['p','s'].includes(event.key.toLowerCase())){event.preventDefault();action(event.key.toLowerCase()==='p'?'print':'download');return;}
  if(event.target.closest('input,textarea,select,[contenteditable=true]'))return;
  let name;if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='f')name='search';else if(!event.ctrlKey&&!event.metaKey&&!event.altKey)name=({ArrowLeft:'prev',ArrowRight:'next','+':'zoom-in','=':'zoom-in','-':'zoom-out',w:'fit-width',p:'fit-page',r:'rotate',t:'thumbnails',F:'fullscreen'})[event.key];
  if(name){event.preventDefault();action(name);}
 }
 async function open({id,title,original}){
  if(!/^\d+$/.test(String(id)))return;
  if(!dialog)build();const ticket=++epoch;releaseDocument();currentId=String(id);controller=new AbortController();page=1;scale=1;rotation=0;fit='width';activePane='';part('sidebar').hidden=true;part('overflow').open=false;part('title').textContent=title||'SFI specification';status('');message('Loading specification…');updateLabels();controls();if(!dialog.open)dialog.showModal();
  const destination={href:endpoint(),label:t('Open original'),title:t('Open original')};
  if(root.SFIOCSViewer)root.SFIOCSViewer.setViewerLink(part('original'),original?destination:null,{hideWhenUnavailable:true});else{part('original').hidden=!original;part('original').href=endpoint();}
  try{
   const [lib,publication]=await Promise.all([loadLibrary(),readApproval(ticket)]);if(ticket!==epoch)throw cancelled();approval=publication;const bytes=await approvedBytes(ticket,publication);const loaded=await lib.getDocument({data:bytes,isEvalSupported:false}).promise;
   if(ticket!==epoch){Promise.resolve(loaded.destroy()).catch(()=>{});return;}pdf=loaded;const permissions=await pdf.getPermissions?.();if(ticket!==epoch)throw cancelled();
   printPermitted=permissions==null||permissions.includes(lib.PermissionFlag?.PRINT??4)||permissions.includes(lib.PermissionFlag?.PRINT_HIGH_QUALITY??2048);message('');await show(1,false);controls();
   approvalTimer=setInterval(()=>{if(dialog.open&&pdf&&!doc.hidden)checkApproval().catch(()=>{});},15000);
  }catch(error){if(ticket!==epoch||error.cancelled)return;releaseDocument();message('This specification could not be shown here.');controls();}
 }
 doc.addEventListener('click',event=>{const trigger=event.target.closest('[data-spec-pdf]');if(!trigger)return;event.preventDefault();open({id:trigger.dataset.specPdf,title:trigger.dataset.specTitle,original:trigger.dataset.specUrl});});
 root.SFIPdfViewer=Object.freeze({open});
})(window);
