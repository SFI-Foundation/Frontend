import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('secondary document information uses an accessible focus-returning dialog',()=>{
 const dom=new JSDOM('<body><main><button data-sfi-dialog-open>Source references</button><dialog class="sfi-context-dialog"><header><h2>Source references</h2><button data-sfi-dialog-close>Close</button></header><p>Retained source information</p></dialog></main></body>',{runScripts:'outside-only'}),w=dom.window;
 try{w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};w.eval(read('assets/js/sfi/context-ui.js'));
 const open=w.document.querySelector('[data-sfi-dialog-open]'),dialog=w.document.querySelector('dialog');open.focus();open.click();assert(dialog.open);assert.equal(dialog.getAttribute('aria-labelledby'),dialog.querySelector('h2').id);assert.equal(open.getAttribute('aria-controls'),dialog.id);dialog.querySelector('button').click();assert.equal(dialog.open,false);assert.equal(w.document.activeElement,open);assert.match(dialog.textContent,/Retained source/);
 }finally{w.close();}
});
test('related record tabs have roving keyboard focus and one visible panel',()=>{
 const dom=new JSDOM('<body><div data-sfi-tabs><div role="tablist"><button role="tab" data-sfi-tab aria-controls="programs" aria-selected="true">Programs</button><button role="tab" data-sfi-tab aria-controls="products" aria-selected="false" tabindex="-1">Products</button></div><section id="programs">Programs</section><section id="products" hidden>Products</section></div></body>',{runScripts:'outside-only'}),w=dom.window;
 try{w.eval(read('assets/js/sfi/context-ui.js'));const tabs=w.document.querySelectorAll('[role=tab]');tabs[0].focus();tabs[0].dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));assert.equal(w.document.activeElement,tabs[1]);assert.equal(tabs[1].getAttribute('aria-selected'),'true');assert.equal(w.document.getElementById('programs').hidden,true);assert.equal(w.document.getElementById('products').hidden,false);tabs[1].dispatchEvent(new w.KeyboardEvent('keydown',{key:'Home',bubbles:true,cancelable:true}));assert.equal(w.document.activeElement,tabs[0]);
 }finally{w.close();}
});
test('active SFI account and administrative pages have no accordion controls',()=>{
 for(const path of ['navigation/sfi-profile.html','navigation/sfi-account-interests.html','navigation/sfi-account-roles.html','navigation/sfi-specs.md','_internal/manufacturer-imports.md','_internal/manufacturer-imports.js','_internal/manufacturer-access.js','_internal/record-management.js','assets/js/sfi/spec-search.js','assets/js/sfi/detect-renderer.js'])assert.doesNotMatch(read(path),/<details\b|<summary\b/i,path);
 const profile=read('navigation/sfi-profile.html');assert.doesNotMatch(profile,/Recommended for You|recommendedLinks|interestForm|preferencesForm|roleManagement/);assert.match(profile,/profileNameDialog/);
 const interests=read('navigation/sfi-account-interests.html');assert.equal((interests.match(/id="interestForm"/g)||[]).length,1);assert.equal((interests.match(/id="preferencesForm"/g)||[]).length,1);
 assert.doesNotMatch(read('_sass/sfi/pages/_settings.scss'),/opencs-bar__brand img\s*\{\s*background:\s*#fff/);
});
