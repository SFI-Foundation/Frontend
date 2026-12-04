import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
const code=readFileSync(new URL('../assets/js/sfi/pdf-viewer.js',import.meta.url),'utf8');
const tick=()=>new Promise(r=>setTimeout(r,10));
function view({failure=false}={}){
 const dom=new JSDOM('<html><body></body></html>',{url:'http://localhost:4500/',runScripts:'outside-only'}),w=dom.window,tasks=[];let drawing=0,maximum=0,destroyed=0;
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
 w.HTMLCanvasElement.prototype.getContext=()=>({});
 const document={numPages:3,destroy(){destroyed++;return Promise.reject(Error('Synthetic cancelled destruction'));},async getPage(){return {getViewport:({scale})=>({width:100*scale,height:200*scale}),render(){drawing++;maximum=Math.max(maximum,drawing);let resolve,reject,settled=false;const promise=new Promise((a,b)=>{resolve=a;reject=b;});const task={promise,finish(){if(!settled){settled=true;drawing--;resolve();}},cancel(){if(!settled){settled=true;drawing--;reject(Object.assign(Error('Synthetic cancelled render'),{name:'RenderingCancelledException'}));}}};tasks.push(task);if(failure)queueMicrotask(()=>{settled=true;drawing--;reject(Error('Synthetic render failure'));});return task;}};}};
 w.pdfjsLib={getDocument:()=>({promise:Promise.resolve(document)})};w.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)});w.eval(code);
 return {w,d:w.document,tasks,maximum:()=>maximum,destroyed:()=>destroyed,close:()=>w.close()};
}
test('rapid zoom and page changes cancel and settle drawings without sharing the canvas',async()=>{
 const h=view();try{const open=h.w.SFIPdfViewer.open({id:1});await tick();assert.equal(h.tasks.length,1);
 h.d.querySelector('[data-pdf=zoom-in]').click();h.d.querySelector('[data-pdf=next]').click();await tick();
 assert.equal(h.tasks.length,2);assert.equal(h.maximum(),1);h.tasks.at(-1).finish();await open;await tick();assert.equal(h.d.querySelector('[data-pdf=message]').hidden,true);assert.match(h.d.querySelector('[data-pdf=page]').textContent,/Page 2/);
 h.d.querySelector('[data-pdf=close]').click();await tick();assert.equal(h.destroyed(),1);
 }finally{h.close();}
});
test('closing or replacing an unfinished PDF ignores cancelled rendering and destruction',async()=>{
 const h=view();try{const first=h.w.SFIPdfViewer.open({id:1});await tick();h.d.querySelector('[data-pdf=close]').click();await first;await tick();assert.equal(h.d.querySelector('dialog').open,false);
 const second=h.w.SFIPdfViewer.open({id:2});await tick();h.tasks.at(-1).finish();await second;assert.equal(h.d.querySelector('[data-pdf=message]').hidden,true);
 }finally{h.close();}
});
test('a real render failure uses the existing fallback without an unhandled rejection',async()=>{
 const h=view({failure:true});try{await h.w.SFIPdfViewer.open({id:1,original:'https://sfifoundation.com/wp-content/spec.pdf'});assert.match(h.d.querySelector('[data-pdf=message]').textContent,/could not be shown/);assert.equal(h.d.querySelector('[data-pdf=original]').hidden,false);}finally{h.close();}
});
