/* Original motorsport-inspired palettes and previews. No organization logos or affiliation. */
(function(root){
 'use strict';
 const definitions=[
 ['sfi-classic','SFI Classic','SFI Classic','Navy, white and silver','#153f70','#8db8ef','#d0d8e2','#526981','#ffffff','#101b2b','grid'],
 ['formula-1','Formula 1','Open-wheel racing','Racing red, black and white','#bb182b','#ff7c86','#171b22','#f1f3f5','#fff8f8','#1a1014','apex'],
 ['nascar','NASCAR','Stock car and drag racing','Red, yellow, blue and charcoal','#a81a30','#ff8194','#f5cc26','#235abe','#fffbee','#1d1c20','checkered'],
 ['indycar','IndyCar','Open-wheel racing','Blue, red and metallic silver','#174fb2','#8cb7ff','#c9243d','#bcc8d5','#f5f8ff','#101c30','speed'],
 ['wec','WEC','Sports car and endurance racing','Navy, cyan and gold','#075a74','#63d9f2','#c8a55a','#142c51','#f2fafb','#0c1e2b','endurance'],
 ['imsa','IMSA','Sports car and endurance racing','Red, white, blue and graphite','#ad1832','#ff8a9b','#2860a2','#dce4ec','#f7f9fd','#141c29','stripes'],
 ['wrc','WRC','Rally, drifting and off-road racing','Blue, orange and black','#1756a1','#7ebdff','#e58428','#151e27','#f5f9fc','#0e2029','rally'],
 ['formula-e','Formula E','Open-wheel racing','Electric blue, purple and charcoal','#005eac','#6bd6ff','#8855d7','#242c3e','#f3f8ff','#121b30','electric'],
 ['nhra','NHRA','Stock car and drag racing','Red, white and dark gray','#ab172b','#ff8791','#e2e4e8','#3f4650','#fff7f7','#221619','drag'],
 ['gt-racing','GT Racing','Sports car and endurance racing','British racing green, gold and graphite','#07563c','#72dbb5','#c3a24b','#263b33','#f3f9f3','#10231d','touring'],
 ['formula-drift','Formula Drift','Rally, drifting and off-road racing','Purple, lime green and black','#6731a6','#caabff','#b8db38','#1c1725','#faf6ff','#1d142c','drift'],
 ['motogp','MotoGP','Motorcycle racing','Red, orange and charcoal','#aa2423','#ff9688','#ef8c2e','#34343c','#fff7f1','#251916','lean'],
 ['off-road-baja','Off-Road / Baja','Rally, drifting and off-road racing','Sand, orange and dark brown','#8b3e16','#ffb37a','#ceaf78','#4b3523','#fbf4e7','#251e15','terrain']
 ];
 const THEMES=Object.freeze(definitions.map(([id,name,group,description,light,dark,secondary,trim,lightBg,darkBg,motif])=>Object.freeze({id,name,group,description,light,dark,secondary,trim,lightBg,darkBg,motif})));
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
  const theme=THEMES.find(t=>t.id===id)||THEMES[0],dark=mode==='dark',bg=dark?theme.darkBg:theme.lightBg;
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
 const legacyAccents={red:'formula-1',blue:'sfi-classic',green:'gt-racing',purple:'formula-drift',orange:'off-road-baja',teal:'wec',monochrome:'sfi-classic'};
 function migrate(input={}){
  const patch={};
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
   const old={'#154734':'gt-racing','#0a0a0f':'formula-drift','#0c1929':'wec','#2a1433':'formula-e','#f4ecd8':'off-road-baja'};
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
 root.SFIRacingThemes=Object.freeze({THEMES,ids,tokens,contrast,migrate,legacyGuest,apply,legacyPreview});
})(window);
