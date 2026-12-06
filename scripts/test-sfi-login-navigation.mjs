import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
const read = file => readFileSync(new URL('../'+file,import.meta.url),'utf8');
const html = read('navigation/login.md');
const loginSource = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1].replace(/^import .*;\s*$/gm,'');
const settle = async()=>{for(let i=0;i<12;i++)await new Promise(r=>setImmediate(r));};
function fixture({search='',base='/',authenticated=false,invalid=false,cookie=true,shared=false}={}) {
 const dom=new JSDOM(html,{url:'http://localhost:4500'+base+'login/'+search});
 const document=dom.window.document,listeners={},redirects=[],requests=[];
 Object.defineProperty(document,'currentScript',{value:{dataset:{sfiAuthBase:base}}});
 const location={origin:'http://localhost:4500',pathname:base+'login/',search,hash:'',replace(url){redirects.push({url,formHidden:document.querySelector('#authForm').classList.contains('sfi__hidden')});}};
 let signedIn=authenticated,person={uid:'synthetic',name:'Synthetic account',role:'User',can_manage_roles:false};
 const window={location,addEventListener(type,fn){(listeners[type]??=[]).push(fn);},dispatchEvent(e){for(const fn of listeners[e.type]||[])fn(e);}};
 const emit=()=>window.dispatchEvent(new dom.window.CustomEvent('sfi-session',{detail:{state:signedIn?'authenticated':'guest',user:signedIn?person:null}}));
 if(shared)window.SFIAuth={async refresh(){emit();return signedIn?person:null;},notifyChange(){},snapshot:()=>({state:signedIn?'authenticated':'guest'}),async signOut(){signedIn=false;emit();}};
 const fetch=async(url,options={})=>{requests.push({url,method:options.method||'GET'});let status=200,data={};if(url.endsWith('/api/authenticate')){if(options.method==='DELETE')signedIn=false;else if(invalid){status=401;data={message:'Invalid credentials.'};}else signedIn=cookie;}else if(url.endsWith('/api/sfi/profile')){status=signedIn?200:401;data=person;}return{ok:status===200,status,json:async()=>data};};
 const context=vm.createContext({document,window,fetch,URL,URLSearchParams,CustomEvent:dom.window.CustomEvent,API_BASE:'http://localhost:8605'});
 vm.runInContext(read('assets/js/sfi/auth-navigation.js'),context);
 return {dom,document,window,redirects,requests,start(){vm.runInContext(loginSource.replace(/\{\{\s*["\']([^"\']*)["\']\s*\|\s*relative_url\s*\}\}/g,(_,path)=>base+path.replace(/^\//,"")),context);},person(value){person={...person,...value};},async login(){document.querySelector('#loginUid').value=person.uid;document.querySelector('#loginPass').value='synthetic-test-password';window.doLogin();await settle();},close:()=>dom.window.close()};
}

test('return destinations preserve paths, queries/fragments and same-origin absolute URLs',()=>{
 const f=fixture();try{const nav=f.window.SFIAuthNavigation;
 for(const path of ['/sfi-profile/','/sfi-my-manufacturer/?tab=reports#record','/settings/?q=font%20size','http://localhost:4500/admin/'])assert.equal(nav.validate(path),path.replace('http://localhost:4500',''));
 assert.equal(nav.destination('?next=%2Fadmin%2F'),'/admin/');
 assert.equal(nav.destination('?returnTo=%2Fsettings%2F%23account'),'/settings/#account');
 }finally{f.close();}
});

test('unsafe, ambiguous and authentication-loop destinations fail closed',()=>{
 const f=fixture();try{for(const value of ['https://other.example/','//other.example/','javascript:alert(1)','data:text/html,test','http://localhost:8605/','http://user:pass@localhost:4500/admin/','/\\other.example/','/%5cother.example/','/%252f%252fother.example/','/%0d%0aevil',' /admin/','admin/','/login/','/logout/','/signup/','/authentication/login/','/a/../logout/','/%6cogin/','/%256cogin/','/%zz']){
 assert.equal(f.window.SFIAuthNavigation.validate(value),null,value);
 assert.equal(f.window.SFIAuthNavigation.destination('?returnTo='+encodeURIComponent(value)),'/sfi-profile/',value);
 }
 for(const search of ['?returnTo=/admin/&next=/settings/','?returnTo=/admin/&returnTo=/settings/'])assert.equal(f.window.SFIAuthNavigation.destination(search),'/sfi-profile/');
 }finally{f.close();}
});

test('baseurl destinations remain inside the current site and protected prompts retain context',()=>{
 const f=fixture({base:'/Frontend/'});try{const nav=f.window.SFIAuthNavigation;
 assert.equal(nav.destination(),'/Frontend/sfi-profile/');assert.equal(nav.validate('/admin/'),null);assert.equal(nav.validate('/Frontend-other/admin/'),null);assert.equal(nav.validate('/Frontend/login/'),null);assert.equal(nav.validate('/Frontend/sfi-account-interests/?onboarding=1'),'/Frontend/sfi-account-interests/?onboarding=1');
 f.document.body.innerHTML='<p id="profileSignIn"><a href="/Frontend/login/">Sign in</a></p><a id="accountSignIn" href="/Frontend/login/">Header</a><div id="accessGate"><a href="/Frontend/sfi-manufacturer-access/">Request Status</a></div>';
 f.window.location.pathname='/Frontend/sfi-account-interests/';f.window.location.search='?onboarding=1';f.window.location.hash='#community';f.document.dispatchEvent(new f.dom.window.Event('DOMContentLoaded'));
 const url=new URL(f.document.querySelector('#profileSignIn a').href);assert.equal(url.pathname,'/Frontend/login/');assert.equal(url.searchParams.get('returnTo'),'/Frontend/sfi-account-interests/?onboarding=1#community');assert.equal(f.document.querySelector('#accountSignIn').getAttribute('href'),'/Frontend/login/');assert.equal(f.document.querySelector('#accessGate a').getAttribute('href'),'/Frontend/sfi-manufacturer-access/');
 }finally{f.close();}
});

for(const [type,person] of [['Admin',{role:'Admin',can_manage_roles:true}],['registered',{role:'User'}],['approved manufacturer',{role:'User',manufacturer_status:'approved'}],['pending applicant',{role:'User',manufacturer_status:'pending'}]])test(type+' signs in to profile only after cookie verification',async()=>{
 const f=fixture({shared:true});try{f.person(person);f.start();await settle();assert.equal(f.redirects.length,0);await f.login();assert.deepEqual(f.redirects,[{url:'/sfi-profile/',formHidden:true}]);assert.equal(f.document.querySelector('#profileCard'),null);assert.equal(f.document.querySelector('#loginPass').value,'');}finally{f.close();}
});

test('already authenticated visitors redirect once and protected destinations take priority',async()=>{
 for(const shared of [false,true]){const f=fixture({authenticated:true,shared,search:'?returnTo=%2Fsfi-my-manufacturer%2F%3Ftab%3Dreports%23upcoming'});try{f.start();await settle();assert.deepEqual(f.redirects,[{url:'/sfi-my-manufacturer/?tab=reports#upcoming',formHidden:true}]);assert.equal(f.requests.filter(r=>r.method==='POST').length,0);}finally{f.close();}}
});

test('invalid credentials and unverified/expired sessions retain the sign-in form and errors',async()=>{
 for(const options of [{invalid:true},{cookie:false}]){const f=fixture(options);try{f.start();await settle();await f.login();assert.equal(f.redirects.length,0);assert.equal(f.document.querySelector('#authForm').classList.contains('sfi__hidden'),false);assert.match(f.document.querySelector('#msgBox').textContent,/Invalid credentials|allow cookies/);assert.equal(f.document.querySelector('#loginBtn').disabled,false);}finally{f.close();}}
});

test('registration keeps optional onboarding, unless a protected destination was requested',async()=>{
 for(const search of ['', '?returnTo=%2Fsfi-manufacturer-access%2F','?returnTo=%2Fsfi-profile%2F']){const f=fixture({shared:true,search});try{f.start();await settle();f.document.querySelector('#regName').value='Synthetic new member';f.document.querySelector('#regUid').value='synthetic-new-member';f.document.querySelector('#regPass').value='synthetic-test-password';f.window.doRegister();await settle();assert.equal(f.redirects.length,1);assert.equal(f.redirects[0].formHidden,true);assert.equal(f.redirects[0].url,search?decodeURIComponent(search.split('=')[1]):'/sfi-account-interests/?onboarding=1');}finally{f.close();}}
});
