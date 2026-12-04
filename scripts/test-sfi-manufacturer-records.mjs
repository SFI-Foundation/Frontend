import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
const html=readFileSync(new URL('../_internal/manufacturer-records.md',import.meta.url),'utf8');
const script=readFileSync(new URL('../_internal/manufacturer-records.js',import.meta.url),'utf8');
const tick=()=>new Promise(resolve=>setTimeout(resolve,10));
function fixture(){return {as_of:'2026-12-02',date_note:'Dates only',overview:{manufacturers:2,models:2,reports:1,expiring_soon:1,elapsed:0},manufacturers:[{id:1,name:'Fictional Maker A'},{id:2,name:'Fictional Maker B'}],products:[1,2].map(id=>({id,name:`Fictional model ${id}`,description:'Fictional steel product',manufacturer_id:id,specification:id===1?'1.1':'3.3',classifications:[],variations:[],imported_at:'2026-12-02',modified_at:'2026-12-02',associations:[{test_id:1,state:'source_stated'}]})),tests:[{id:1,report_id:1,report_number:'FICT-001',manufacturer_id:1,test_type:'Fictional test',description:'Fictional description',current_date_raw:'01/31/26',expiration_raw:'03/31/27',expiration_date:'2027-03-31',date_state:'needs_review',status:'Expiring soon',shared:true,affected_models:[{id:1,name:'Fictional model 1'},{id:2,name:'Fictional model 2'}],reminders:[{label:'Two calendar months before',date:'2027-01-31'},{label:'Two weeks before',date:'2027-03-17'},{label:'Expiration date',date:'2027-03-31'}],review:['Formal identifier unconfirmed'],sources:[]}],unassociated_tests:[]};}
async function view(payload=fixture(),responseStatus=200){
 const dom=new JSDOM(html,{url:'http://localhost:4500/sfi-manufacturer-records/',runScripts:'outside-only'});
 const w=dom.window;w.SFI_API_BASE='http://localhost:8605';w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;};const requests=[];
 w.fetch=async(url,options)=>{requests.push({url,options});return {ok:responseStatus===200,status:responseStatus,json:async()=>payload};};
 w.eval(script);await tick();return {w,d:w.document,requests,dom};
}
test('authenticated view filters, selection, missing data, shared reports and all reminder dates',async()=>{
 const {w,d,requests}=await view();
 assert.equal(d.querySelectorAll('#recordsModels button').length,2);
 assert.match(d.querySelector('#recordsDetail').textContent,/Shared report/);
 assert.match(d.querySelector('#recordsDetail').textContent,/Classification missing/);
 assert.match(d.querySelector('#recordsDetail').textContent,/Dates need review/);
 assert.equal(d.querySelectorAll('#recordsDetail details').length,0);d.querySelector('#recordsMore').click();assert.equal(d.querySelector('#recordsInspector').open,true);d.querySelector('[data-detail-tab=reminders]').click();
 assert.deepEqual([...d.querySelectorAll('#recordPane-reminders time')].map(t=>t.dateTime),['2027-01-31','2027-03-17','2027-03-31']);d.querySelector('#recordsInspectorClose').click();
 d.querySelector('[data-product-id="2"]').click();assert.equal(d.querySelector('#recordsProductHeading').textContent,'Fictional model 2');
 for(const [id,input] of [['recordsManufacturer','1'],['recordsSpec','1.1'],['recordsStatus','Elapsed']]){
  d.getElementById(id).value=input;d.getElementById(id).dispatchEvent(new w.Event('change'));
 }
 assert.equal(d.querySelectorAll('#recordsModels button').length,0);
 d.querySelector('#recordsClear').click();assert.equal(d.querySelectorAll('#recordsModels button').length,2);
 d.querySelector('#recordsSearch').value='no matching product';d.querySelector('#recordsSearch').dispatchEvent(new w.Event('input'));
 assert.equal(d.querySelectorAll('#recordsModels button').length,0);
 assert.equal(requests.length,1);assert.equal(requests[0].options.credentials,'include');assert.equal(requests[0].options.cache,'no-store');
 assert.equal(w.localStorage.length,0);w.close();
});
test('source markup is escaped and logout clears every confidential view',async()=>{
 const payload=fixture();payload.products[0].name='<img src=x onerror="alert(1)">';payload.tests[0].description='<script>bad()</script>';
 const {w,d}=await view(payload);
 assert.equal(d.querySelectorAll('#recordsContent img,#recordsContent script').length,0);
 w.dispatchEvent(new w.CustomEvent('sfi-session',{detail:{state:'guest'}}));
 assert.equal(d.querySelector('#recordsContent').hidden,true);
 assert.equal(d.querySelector('#recordsDetail').textContent,'');assert.equal(d.querySelectorAll('#recordsManufacturer option').length,1);
 w.close();
});
test('guest and forbidden responses show no confidential values',async()=>{
 for(const code of [401,403]){const {w,d}=await view(fixture(),code);
  assert.equal(d.querySelector('#recordsLogin').hidden,false);assert.equal(d.querySelector('#recordsContent').hidden,true);
  assert.doesNotMatch(d.body.textContent,/Fictional Maker/);w.close();}
});
test('late private response after logout cannot resurrect records',async()=>{
 const dom=new JSDOM(html,{url:'http://localhost:4500/',runScripts:'outside-only'}),w=dom.window;
 w.SFI_API_BASE='http://localhost:8605';let resolve;
 w.fetch=()=>new Promise(r=>resolve=r);w.eval(script);
 w.dispatchEvent(new w.CustomEvent('sfi-session',{detail:{state:'guest'}}));
 resolve({ok:true,status:200,json:async()=>fixture()});await tick();
 assert.equal(w.document.querySelector('#recordsContent').hidden,true);
 assert.doesNotMatch(w.document.body.textContent,/Fictional Maker/);w.close();
});
test('confidential language guard blocks external translation and public translation remains available',()=>{
 const engine=readFileSync(new URL('../assets/js/user-preferences.js',import.meta.url),'utf8');
 for(const confidential of [true,false]){
  const dom=new JSDOM('<!doctype html><html><head></head><body></body></html>',{url:'http://localhost:4500/',runScripts:'outside-only'}),w=dom.window;
  w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
  if(confidential)w.document.documentElement.dataset.sfiConfidential='true';
  let language;w.addEventListener('sfi-language-preference',e=>language=e.detail.language);
  w.eval(engine);w.SitePreferences.applyLanguage('es');assert.equal(language,'es');
  assert.equal(Boolean(w.document.querySelector('#google-translate-script')),!confidential);
  w.SitePreferences.applyPreferences({...w.SitePreferences.PRESETS.Midnight,language:'es'});
  assert.equal(w.document.documentElement.style.getPropertyValue('--pref-bg-color'),w.SitePreferences.PRESETS.Midnight.bg);
  w.close();
 }
});
