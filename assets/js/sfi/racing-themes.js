/* Original SFI-relevant motorsport palettes. No organization logos or partnership claims. */
(function(root){
 'use strict';
 const definitions=[
   [
     "sfi-classic",
     "SFI Classic",
     "#153f70",
     "#8db8ef",
     "#ffffff",
     "#bac5d2",
     "#bac5d2"
   ],
   [
     "nascar",
     "NASCAR",
     "#f2cb29",
     "#ffe064",
     "#d82c36",
     "#194e9b",
     "#2b3037"
   ],
   [
     "indycar",
     "IndyCar",
     "#194f9d",
     "#9bbfff",
     "#c83443",
     "#c5cfdb",
     "#c5cfdb"
   ],
   [
     "imsa",
     "IMSA",
     "#af2535",
     "#ff98a2",
     "#ffffff",
     "#30353e",
     "#30353e"
   ],
   [
     "nhra",
     "NHRA Drag Racing",
     "#9a1734",
     "#ff9bb3",
     "#20232a",
     "#ffffff",
     "#ffffff"
   ],
   [
     "ihra",
     "IHRA Drag Racing",
     "#a54a0b",
     "#ffb578",
     "#203b60",
     "#c4ceda",
     "#c4ceda"
   ],
   [
     "arca",
     "ARCA",
     "#b12735",
     "#ff9aa4",
     "#24549b",
     "#ffffff",
     "#ffffff"
   ],
   [
     "rally-racing",
     "Rally Racing",
     "#205e9d",
     "#91c8ff",
     "#e58c42",
     "#303842",
     "#303842"
   ],
   [
     "dirt-track-racing",
     "Dirt Track Racing",
     "#825021",
     "#e7b681",
     "#7e2632",
     "#2d2c30",
     "#2d2c30"
   ],
   [
     "kart-racing",
     "Kart Racing",
     "#92bf21",
     "#c4e96a",
     "#285ca4",
     "#20272d",
     "#20272d"
   ],
   [
     "powerboat-racing",
     "Powerboat Racing",
     "#175b87",
     "#87c8f0",
     "#32c6dd",
     "#ffffff",
     "#ffffff"
   ],
   [
     "tractor-pulling",
     "Tractor Pulling",
     "#286333",
     "#9cdba1",
     "#d5b54e",
     "#343c38",
     "#343c38"
   ]
 ];
 const THEMES=Object.freeze(definitions.map(([id,name,light,dark,secondary,trim,previewTrim])=>Object.freeze({id,name,light,dark,secondary,trim,previewTrim})));
 const aliases=Object.freeze({"f1-ferrari":"indycar","f1-mercedes":"indycar","f1-mclaren":"indycar","f1-red-bull":"indycar","f1-aston-martin":"indycar","f1-williams":"indycar","f1-alpine":"indycar","f1-haas":"indycar","f1-audi":"indycar","f1-cadillac":"indycar","f1-racing-bulls":"indycar","indycar-penske":"indycar","indycar-ganassi":"indycar","indycar-andretti":"indycar","indycar-arrow-mclaren":"indycar","indycar-rll":"indycar","fe-porsche":"indycar","fe-jaguar":"indycar","fe-nissan":"indycar","fe-mahindra":"indycar","fe-ds-penske":"indycar","nascar-hendrick":"nascar","nascar-gibbs":"nascar","nascar-penske":"nascar","nascar-trackhouse":"nascar","nascar-23xi":"nascar","endurance-ferrari":"imsa","endurance-toyota":"imsa","endurance-porsche":"imsa","endurance-bmw":"imsa","endurance-cadillac":"imsa","endurance-corvette":"imsa","wrc-toyota":"rally-racing","wrc-hyundai":"rally-racing","wrc-msport":"rally-racing","motogp-ducati":"sfi-classic","motogp-aprilia":"sfi-classic","motogp-ktm":"sfi-classic","motogp-yamaha":"sfi-classic","motogp-honda":"sfi-classic","formula-1":"indycar","wec":"imsa","wrc":"rally-racing","formula-e":"indycar","gt-racing":"imsa","formula-drift":"rally-racing","motogp":"sfi-classic","off-road-baja":"rally-racing","red":"nhra","blue":"sfi-classic","green":"tractor-pulling","purple":"dirt-track-racing","orange":"ihra","teal":"powerboat-racing","monochrome":"sfi-classic"});
 const ids=Object.freeze(THEMES.map(t=>t.id));
 const rgb=hex=>hex.replace('#','').match(/../g).map(n=>parseInt(n,16));
 const hex=values=>'#'+values.map(n=>Math.round(n).toString(16).padStart(2,'0')).join('');
 const mix=(a,b,weight)=>hex(rgb(a).map((n,i)=>n*(1-weight)+rgb(b)[i]*weight));
 const luminance=color=>rgb(color).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((s,n,i)=>s+n*[.2126,.7152,.0722][i],0);
 const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
 const readable=(color,surfaces,minimum=4.5)=>{
  const target=luminance(surfaces[0])>.5?'#101725':'#ffffff';
  for(let n=0;n<=100;n++){const candidate=mix(color,target,n/100);if(surfaces.every(s=>contrast(candidate,s)>=minimum))return candidate;}
  return target;
 };
 function tokens(id,mode='light'){
  const theme=THEMES.find(t=>t.id===id)||THEMES[0],dark=mode==='dark',bg=dark?mix('#101725',theme.light,.12):mix('#ffffff',theme.secondary,.035);
  const surface=dark?mix(bg,'#ffffff',.055):'#ffffff',surface2=dark?mix(bg,'#ffffff',.105):mix(bg,theme.secondary,.045);
  const text=dark?'#f2f5f9':'#202d3b',muted=readable(dark?'#a9bacb':'#536174',[bg,surface,surface2]);
  const primary=readable(dark?theme.dark:theme.light,[bg,surface,surface2]);
  const onPrimary=contrast(primary,'#ffffff')>=4.5?'#ffffff':'#101725';
  return {bg,surface,surface2,text,muted,primary,onPrimary,secondary:theme.secondary,trim:theme.trim,
   strong:readable(mix(primary,text,.22),[bg,surface,surface2]),border:readable(mix(text,surface,.58),[bg,surface,surface2],3),
   selected:mix(surface,primary,dark?.17:.08),focus:primary,
   success:dark?'#7ce2a7':'#1b6c3d',warning:dark?'#ffcd73':'#8c5100',error:dark?'#ff9b92':'#a8281c',
   successBg:dark?'#173629':'#e6f4ec',warningBg:dark?'#382b16':'#fdf1dc',errorBg:dark?'#3c2023':'#fbe9e6'};
 }
 const legacyAccents=Object.freeze({"red":"nhra","blue":"sfi-classic","green":"tractor-pulling","purple":"dirt-track-racing","orange":"ihra","teal":"powerboat-racing","monochrome":"sfi-classic"});
 function migrate(input={}){
  const patch={};
  if(Object.hasOwn(aliases,input.racingTheme))patch.racingTheme=aliases[input.racingTheme];
  if(!Object.hasOwn(input,'appearance')&&['light','dark','system'].includes(input.theme))patch.appearance=input.theme;
  if(!Object.hasOwn(input,'racingTheme')&&Object.hasOwn(legacyAccents,input.accent))patch.racingTheme=legacyAccents[input.accent];
  return patch;
 }
 function legacyGuest(){
  try{
   const saved=JSON.parse(root.localStorage.getItem('sitePreferences'))||{};
   if(saved.sfiSiteDefault)return {};
   const patch={};
   if(/^#[a-f0-9]{6}$/i.test(saved.bg||''))patch.appearance=luminance(saved.bg)<.3?'dark':'light';
   const old={'#0b1220':'sfi-classic','#ffffff':'sfi-classic','#154734':'tractor-pulling','#0a0a0f':'dirt-track-racing','#0c1929':'powerboat-racing','#2a1433':'ihra','#f4ecd8':'dirt-track-racing'};
   if(old[String(saved.bg).toLowerCase()])patch.racingTheme=old[String(saved.bg).toLowerCase()];
   return patch;
  }catch{return {};}
 }
 const media=root.matchMedia?.('(prefers-color-scheme: dark)');
 let switchingTimer=null;
 let last={racingTheme:'sfi-classic',appearance:'system'};
 function apply(preferences=last){
  last={...last,...preferences};const mode=last.appearance==='system'?(media?.matches?'dark':'light'):last.appearance;
  const theme=THEMES.find(t=>t.id===last.racingTheme)||THEMES[0],palette=tokens(theme.id,mode),html=root.document.documentElement;
  if(html.dataset.sfiRacingTheme!==theme.id||html.dataset.sfiColorMode!==mode){html.dataset.sfiThemeSwitching='true';clearTimeout(switchingTimer);switchingTimer=root.setTimeout(()=>delete html.dataset.sfiThemeSwitching,400);}
  html.dataset.sfiRacingTheme=theme.id;html.dataset.sfiAppearance=last.appearance;html.dataset.sfiColorMode=mode;
  for(const [key,value] of Object.entries(palette))html.style.setProperty('--racing-'+key.replace(/[A-Z]/g,c=>'-'+c.toLowerCase()),value);
  // OCS button mixins and legacy utility consumers read the same selected palette.
  for(const [name,value] of Object.entries({'--pref-bg-color':palette.bg,'--pref-text-color':palette.text,'--pref-accent-color':palette.primary,'--pref-selection-color':palette.primary,'--panel':palette.surface,'--panel-mid':palette.surface2,'--background':palette.bg,'--text':palette.text,'--text-muted':palette.muted,'--ui-border':palette.border}))html.style.setProperty(name,value);
  root.dispatchEvent(new root.CustomEvent('sfi-racing-theme',{detail:{id:theme.id,mode,appearance:last.appearance}}));
 }
 function legacyPreview(prefs){
  const appearance=/^#[a-f0-9]{6}$/i.test(prefs?.bg||'')?(luminance(prefs.bg)<.3?'dark':'light'):last.appearance;
  apply({...root.SFIPreferences?.get(),appearance});
 }
 media?.addEventListener('change',()=>apply(root.SFIPreferences?.get()||last));
 root.SFIRacingThemes=Object.freeze({THEMES,ids,aliases,tokens,contrast,migrate,legacyGuest,apply,legacyPreview});
})(window);
