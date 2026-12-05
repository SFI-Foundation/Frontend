import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
const code=readFileSync(new URL('../assets/js/sfi/pdf-viewer.js',import.meta.url),'utf8');
const tick=()=>new Promise(r=>setTimeout(r,20));
function view({failure=false,auto=false,permissions=null,download=true}={}){
 const dom=new JSDOM('<html><body class="sfi-site"></body></html>',{url:'http://localhost:4500/',runScripts:'outside-only'}),w=dom.window,tasks=[],requests=[];let drawing=0,maximum=0,destroyed=0,revision='a'.repeat(64),revoked=false;
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
 w.HTMLCanvasElement.prototype.getContext=()=>({});w.HTMLElement.prototype.scrollIntoView=function(){};
 const document={numPages:3,destroy(){destroyed++;return Promise.reject(Error('Synthetic cancelled destruction'));},async getPermissions(){return permissions;},async getPage(number){return {getViewport:({scale,rotation=0})=>({width:(rotation%180?200:100)*scale,height:(rotation%180?100:200)*scale,convertToViewportRectangle:rect=>rect.map(n=>n*scale)}),async getTextContent(){return {items:[{str:`Synthetic document page ${number}: flywheel <script>`,transform:[1,0,0,10,10,20],width:140,height:10}]};},render(){drawing++;maximum=Math.max(maximum,drawing);let resolve,reject,settled=false;const promise=new Promise((a,b)=>{resolve=a;reject=b;});const task={promise,finish(){if(!settled){settled=true;drawing--;resolve();}},cancel(){if(!settled){settled=true;drawing--;reject(Object.assign(Error('Synthetic cancelled render'),{name:'RenderingCancelledException'}));}}};tasks.push(task);if(failure)queueMicrotask(()=>{settled=true;drawing--;reject(Error('Synthetic render failure'));});else if(auto)queueMicrotask(()=>task.finish());return task;}};}};
 w.pdfjsLib={getDocument:()=>({promise:Promise.resolve(document)}),PermissionFlag:{PRINT:4,PRINT_HIGH_QUALITY:2048}};
 w.fetch=async(url,options)=>{requests.push({url,options});return url.endsWith('/approval')?{ok:!revoked,json:async()=>({revision,download_allowed:download,print_allowed:true})}:{ok:!revoked,arrayBuffer:async()=>new ArrayBuffer(8)};};
 w.eval(code);return {w,d:w.document,tasks,requests,maximum:()=>maximum,destroyed:()=>destroyed,revision:value=>revision=value,revoke:()=>revoked=true,close:()=>w.close()};
}
test('rapid zoom and page changes cancel and settle drawings without sharing the canvas',async()=>{
 const h=view();try{const open=h.w.SFIPdfViewer.open({id:1});await tick();assert.equal(h.tasks.length,1);h.d.querySelector('[data-pdf=zoom-in]').click();h.d.querySelector('[data-pdf=next]').click();await tick();assert.equal(h.tasks.length,2);assert.equal(h.maximum(),1);h.tasks.at(-1).finish();await open;await tick();assert.equal(h.d.querySelector('[data-pdf=message]').hidden,true);assert.equal(h.d.querySelector('[data-pdf=page-input]').value,'2');h.d.querySelector('[data-pdf=close]').click();await tick();assert.equal(h.destroyed(),1);assert(h.requests.filter(r=>r.url.endsWith('/approval')).length>=4);}finally{h.close();}
});
test('closing or replacing an unfinished PDF ignores cancelled rendering and destruction',async()=>{
 const h=view();try{const first=h.w.SFIPdfViewer.open({id:1});await tick();h.d.querySelector('[data-pdf=close]').click();await first;await tick();assert.equal(h.d.querySelector('dialog').open,false);const second=h.w.SFIPdfViewer.open({id:2});await tick();h.tasks.at(-1).finish();await second;assert.equal(h.d.querySelector('[data-pdf=message]').hidden,true);}finally{h.close();}
});
test('a real render failure uses the existing fallback without an unhandled rejection',async()=>{
 const h=view({failure:true});try{await h.w.SFIPdfViewer.open({id:1,original:'https://sfifoundation.com/wp-content/spec.pdf'});assert.match(h.d.querySelector('[data-pdf=message]').textContent,/could not be shown/);assert.equal(h.d.querySelector('[data-pdf=original]').hidden,false);assert.match(h.d.querySelector('[data-pdf=original]').href,/\/api\/sfi\/specs\/1\/pdf$/);}finally{h.close();}
});
test('search extracts real text in memory, escapes snippets, highlights results and navigates matches',async()=>{
 const h=view({auto:true});try{await h.w.SFIPdfViewer.open({id:1});h.d.querySelector('[data-pdf=search]').click();await tick();h.d.querySelector('[data-pdf=query]').value='flywheel';h.d.querySelector('[data-pdf=search-form]').dispatchEvent(new h.w.Event('submit',{bubbles:true,cancelable:true}));await tick();assert.equal(h.d.querySelectorAll('[data-match]').length,3);assert.equal(h.d.querySelector('[data-pdf=results] script'),null);assert.equal(h.d.querySelectorAll('.sfi-pdf-match').length,1);h.d.querySelector('[data-pdf=next-match]').click();await tick();assert.equal(h.d.querySelector('[data-pdf=page-input]').value,'2');assert.equal(h.w.localStorage.length,0);}finally{h.close();}
});
test('revocation or a changed revision clears the sheet and denies later document actions',async()=>{
 for(const revoked of [false,true]){const h=view({auto:true});try{await h.w.SFIPdfViewer.open({id:1});if(revoked)h.revoke();else h.revision('b'.repeat(64));h.d.querySelector('[data-pdf=next]').click();await tick();assert.match(h.d.querySelector('[data-pdf=message]').textContent,/Reload the specification/);assert.equal(h.d.querySelector('[data-pdf=canvas]').width,0);assert.equal(h.d.querySelector('[data-pdf=download]').disabled,true);assert.equal(h.d.querySelector('[data-pdf=original]').hidden,true);}finally{h.close();}}
});
test('PDF print restrictions and publication export policy disable their actions',async()=>{
 const h=view({auto:true,permissions:[],download:false});try{await h.w.SFIPdfViewer.open({id:1});assert.equal(h.d.querySelector('[data-pdf=print]').disabled,true);assert.equal(h.d.querySelector('[data-pdf=download]').disabled,true);assert.equal(h.d.querySelector('[data-pdf=next]').disabled,false);}finally{h.close();}
});
test('editable page numbers clamp safely and rotation, fit, shortcuts retain a usable reader',async()=>{
 const h=view({auto:true});try{await h.w.SFIPdfViewer.open({id:1});const page=h.d.querySelector('[data-pdf=page-input]');page.value='999';page.dispatchEvent(new h.w.Event('change'));await tick();assert.equal(page.value,'3');h.d.querySelector('[data-pdf=rotate]').click();await tick();h.d.querySelector('[data-pdf=fit-page]').click();await tick();assert.equal(h.d.querySelector('[data-pdf=fit-page]').getAttribute('aria-pressed'),'true');h.d.querySelector('dialog').dispatchEvent(new h.w.KeyboardEvent('keydown',{key:'f',ctrlKey:true,bubbles:true,cancelable:true}));await tick();assert.equal(h.d.activeElement,h.d.querySelector('[data-pdf=query]'));}finally{h.close();}
});
test('fit page and width shrink below 25% on narrow screens without reversing zoom out',async()=>{
 const h=view({auto:true});try{
  await h.w.SFIPdfViewer.open({id:1});
  const body=h.d.querySelector('[data-pdf=body]');
  Object.defineProperties(body,{clientWidth:{value:132},clientHeight:{value:132}});
  // Simulate an oversized landscape page. It must fit the available 100px.
  h.w.pdfjsLib.getDocument=()=>({promise:Promise.resolve({numPages:1,async destroy(){},async getPermissions(){return null;},async getPage(){return {getViewport:({scale})=>({width:800*scale,height:600*scale}),render(){return {promise:Promise.resolve(),cancel(){}};}};}})});
  await h.w.SFIPdfViewer.open({id:2});
  assert.equal(h.d.querySelector('[data-pdf=canvas]').width,100);
  assert.equal(h.d.querySelector('[data-pdf=zoom]').textContent,'13%');
  h.d.querySelector('[data-pdf=fit-page]').click();await tick();
  assert.equal(h.d.querySelector('[data-pdf=canvas]').width,100);
  assert.equal(h.d.querySelector('[data-pdf=canvas]').height,75);
  h.d.querySelector('[data-pdf=zoom-out]').click();await tick();
  assert.equal(h.d.querySelector('[data-pdf=zoom]').textContent,'1%');
 }finally{h.close();}
});
