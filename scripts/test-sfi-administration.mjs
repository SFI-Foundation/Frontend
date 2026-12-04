import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import path from 'node:path';
import {JSDOM} from 'jsdom';
const root=path.resolve(import.meta.dirname,'..');
const read=name=>readFileSync(path.join(root,name),'utf8');
const tick=()=>new Promise(resolve=>setTimeout(resolve,25));

test('retired manufacturer demonstration and SFI prototype cannot be built or launched',()=>{
 for(const name of ['_internal/manufacturer-demo.md','_internal/manufacturer-demo.js','_plugins/internal_demos.rb','_config.development.yml','_config.board-review.yml','scripts/sfi-board-preview.py','navigation/classroom/sfi-prototype.md','assets/css/sfi-prototype.scss'])assert.equal(existsSync(path.join(root,name)),false,name);
 assert.doesNotMatch(read('_config.yml'),/sfi_manufacturer_demo/);
 assert.doesNotMatch(read('index.md'),/manufacturer-demo|sfi_manufacturer_demo/);
 assert.doesNotMatch(read('scripts/sfi-phase2-preview.py'),/_config.development|_config.board-review|Fictional demo/);
});
test('administrative views contain no example download, reset controls or simulated clock',()=>{
 const source=['_internal/manufacturer-records.md','_internal/manufacturer-records.js','_internal/manufacturer-imports.md','_internal/manufacturer-import-history.md','_internal/manufacturer-imports.js','_sass/sfi/pages/_manufacturer.scss'].map(read).join('\n');
 assert.doesNotMatch(source,/Fictional|sampleRecords|demoReset|demoInstant|demoControls|importExample|example\.docx|sfi-demo/);
 assert.match(source,/Reminder delivery is disabled until SFI confirms its notification policy/);
 assert.match(source,/Expiration details/);
});
test('an empty authorized dashboard stays empty and provides administrative next steps',async()=>{
 const dom=new JSDOM(read('_internal/manufacturer-records.md'),{url:'http://localhost:4500/sfi-manufacturer-records/',runScripts:'outside-only'}),w=dom.window;
 const data={as_of:'2026-12-03',timezone:'America/Los_Angeles',date_note:'Dates only',overview:{manufacturers:0,models:0,reports:0,expiring_soon:0,elapsed:0},manufacturers:[],products:[],tests:[],unassociated_tests:[],capabilities:{document_imports:true}};
 w.SFI_API_BASE='http://localhost:8605';w.fetch=async()=>({ok:true,status:200,json:async()=>data});
 try{w.eval(read('_internal/manufacturer-records.js'));await tick();const d=w.document;
  assert.equal(d.querySelectorAll('#recordsModels button').length,0);assert.match(d.querySelector('#recordsModels').textContent,/No product models have been imported/);assert.match(d.querySelector('#recordsDetail').textContent,/Upload a Word document/);assert.match(d.querySelector('#recordsUnlinked').textContent,/No test associations require review/);assert.equal(d.querySelector('#recordsImportLink'),null);assert.match(read('_internal/manufacturer-management.md'),/sfi-import-records/);assert.match(read('_includes/sfi/manufacturer-navigation.html'),/sfi-manufacturer-management/);assert.equal(w.localStorage.length,0);
 }finally{w.close();}
});
test('empty import queue and history do not inject sample files or records',async()=>{
 for(const history of [false,true]){
  const dom=new JSDOM(read('_internal/'+(history?'manufacturer-import-history.md':'manufacturer-imports.md')),{url:'http://localhost:4500/',runScripts:'outside-only'}),w=dom.window;
  w.CSS={escape:x=>x};w.SFI_API_BASE='http://localhost:8605';w.SFIAuth={snapshot:()=>({state:'authenticated'})};w.fetch=async url=>({ok:true,status:200,json:async()=>String(url).endsWith('capabilities')?{document_imports:true}:{items:[],total:0,offset:0,limit:50}});
  try{w.eval(read('_internal/manufacturer-imports.js'));await tick();const d=w.document;assert.equal(d.querySelector('#importWorkspace').hidden,false);assert.equal(d.querySelector('#importExample'),null);assert.doesNotMatch(d.querySelector('#importWorkspace').textContent,/Fictional|sample document/);if(history){assert.equal(d.querySelector('#importHistoryRows').children.length,0);assert.equal(d.querySelector('#importHistoryEmpty').hidden,false);assert.match(d.querySelector('#importHistoryEmpty').textContent,/No imports/);}else{assert.equal(d.querySelectorAll('#importQueue li').length,0);assert.equal(d.querySelector('#importMain').hidden,true);assert.equal(d.querySelector('#importPending').hidden,true);}assert.equal(w.localStorage.length,0);}finally{w.close();}
 }
});
test('private files regenerate without enabling a demonstration',()=>{
 const plugin=read('_plugins/private_manufacturers.rb');assert.match(plugin,/PrivateManufacturerWatch/);assert.match(plugin,/sfi_private_manufacturers/);assert.doesNotMatch(plugin,/sfi_manufacturer_demo/);
});
test('supplied build excludes retired routes, synthetic fixtures and private downloads',()=>{
 if(!process.env.SFI_BUILT_SITE)return;
 const site=process.env.SFI_BUILT_SITE;
 for(const name of ['sfi-manufacturer-demo','classroom/sfi-prototype','assets/css/sfi-prototype.css','_internal/manufacturer-demo.js','scripts/fixtures','tests','api/sfi/private/imports/example.docx'])assert.equal(existsSync(path.join(site,name)),false,name);
 for(const name of ['index.html','assets/css/sfi.css'])assert.doesNotMatch(readFileSync(path.join(site,name),'utf8'),/Fictional Apex Safety Lab|sampleRecords|demoReset|demoInstant|sfi-demo/);
});
