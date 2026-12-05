/* Original team-inspired palettes. Team names identify color inspiration only. No organization logos or affiliation. */
(function(root){
 'use strict';
 const definitions=[
  ["sfi-classic","SFI Classic","Default","#153f70","#8db8ef","#d0d8e2","#526981"],
  ["f1-ferrari","Ferrari","Formula 1","#bb182b","#ff8791","#f4cf39","#171b22"],
  ["f1-mercedes","Mercedes","Formula 1","#006b63","#58e0c5","#c4cdd1","#222a30"],
  ["f1-mclaren","McLaren","Formula 1","#a44808","#ffb36b","#22262f","#72c8ed"],
  ["f1-red-bull","Red Bull Racing","Formula 1","#183c7d","#9dbaff","#efc52a","#cd2444"],
  ["f1-aston-martin","Aston Martin","Formula 1","#07563c","#72dbb5","#b8d438","#283b33"],
  ["f1-williams","Williams","Formula 1","#174fb2","#8cb7ff","#49b7eb","#e7edf7"],
  ["f1-alpine","Alpine","Formula 1","#1264a3","#85cbff","#e88cbe","#202b42"],
  ["f1-haas","Haas","Formula 1","#a82335","#ff8a99","#dbe1e6","#343940"],
  ["f1-audi","Audi","Formula 1","#b12c32","#ff969c","#bcc2ca","#25272b"],
  ["f1-cadillac","Cadillac","Formula 1","#464d59","#bfcbdc","#c4a567","#171c25"],
  ["f1-racing-bulls","Racing Bulls","Formula 1","#2453b9","#a1bbff","#e9edf6","#d6424d"],
  ["indycar-penske","Team Penske","IndyCar","#af2231","#ff919d","#e9e9e9","#222932"],
  ["indycar-ganassi","Chip Ganassi Racing","IndyCar","#124b96","#92bcff","#d82b3d","#f1d249"],
  ["indycar-andretti","Andretti Global","IndyCar","#1553a2","#82bdff","#e0b94d","#242d3a"],
  ["indycar-arrow-mclaren","Arrow McLaren","IndyCar","#9d460e","#ffb47d","#e7b22d","#252c36"],
  ["indycar-rll","Rahal Letterman Lanigan Racing","IndyCar","#174594","#9ebfff","#d53143","#c8d1df"],
  ["fe-porsche","Porsche","Formula E","#ae2636","#ff95a2","#e3e7ee","#252a33"],
  ["fe-jaguar","Jaguar","Formula E","#006d63","#6fe4ca","#282c34","#d3e2dc"],
  ["fe-nissan","Nissan","Formula E","#b3223a","#ff8ba1","#f1f2f5","#232b34"],
  ["fe-mahindra","Mahindra","Formula E","#ae2630","#ff98a0","#c6cbd2","#222a35"],
  ["fe-ds-penske","DS Penske","Formula E","#74561c","#e5c27e","#242329","#b8a680"],
  ["nascar-hendrick","Hendrick Motorsports","NASCAR","#2051a1","#91beff","#d72c3d","#e7eaf2"],
  ["nascar-gibbs","Joe Gibbs Racing","NASCAR","#ac2432","#ff949b","#22272d","#e7ddcf"],
  ["nascar-penske","Team Penske","NASCAR","#194c9e","#97beff","#e2bf37","#d22a3d"],
  ["nascar-trackhouse","Trackhouse Racing","NASCAR","#08757b","#6de1e4","#d9e353","#252c34"],
  ["nascar-23xi","23XI Racing","NASCAR","#ad243b","#ff8e9f","#d8dce4","#22252e"],
  ["endurance-ferrari","Ferrari AF Corse","WEC / IMSA","#ac2035","#ff91a3","#e4c138","#243f75"],
  ["endurance-toyota","Toyota Gazoo Racing","WEC / IMSA","#ac1f2a","#ff929a","#e9ebee","#22282e"],
  ["endurance-porsche","Porsche Penske Motorsport","WEC / IMSA","#ae293a","#ff9aac","#e8e9ee","#2a2d33"],
  ["endurance-bmw","BMW M Team WRT","WEC / IMSA","#1956a0","#91c4ff","#cb2944","#72bce7"],
  ["endurance-cadillac","Cadillac Racing","WEC / IMSA","#28577d","#9bc8ee","#c2a366","#2b303a"],
  ["endurance-corvette","Corvette Racing","WEC / IMSA","#806213","#f0d16a","#252a31","#d4d8dc"],
  ["wrc-toyota","Toyota Gazoo Racing","WRC","#aa2631","#ff969e","#e8ebef","#282c34"],
  ["wrc-hyundai","Hyundai Motorsport","WRC","#1c5b88","#8bcbea","#e7874c","#293443"],
  ["wrc-msport","M-Sport Ford","WRC","#204ca2","#96baff","#bd3d70","#d5dfef"],
  ["motogp-ducati","Ducati","MotoGP","#b1222d","#ff8c94","#eeeef0","#292c32"],
  ["motogp-aprilia","Aprilia","MotoGP","#465d23","#c0df89","#9b55b6","#252c2c"],
  ["motogp-ktm","KTM","MotoGP","#a54a09","#ffb176","#232c3b","#c5d3e5"],
  ["motogp-yamaha","Yamaha","MotoGP","#254ab0","#a3b6ff","#e5eaf3","#252937"],
  ["motogp-honda","Honda","MotoGP","#ad2530","#ff959c","#e39248","#d6e1ee"]
 ];
 const THEMES=Object.freeze(definitions.map(([id,name,group,light,dark,secondary,trim])=>Object.freeze({id,name,group,description:name+" · "+group,light,dark,secondary,trim})));
 const aliases=Object.freeze({"formula-1":"f1-ferrari","nascar":"nascar-penske","indycar":"indycar-andretti","wec":"endurance-cadillac","imsa":"endurance-porsche","wrc":"wrc-hyundai","formula-e":"fe-jaguar","nhra":"nascar-gibbs","gt-racing":"f1-aston-martin","formula-drift":"motogp-aprilia","motogp":"motogp-ducati","off-road-baja":"motogp-ktm"});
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
 const legacyAccents={red:'f1-ferrari',blue:'sfi-classic',green:'f1-aston-martin',purple:'motogp-aprilia',orange:'motogp-ktm',teal:'fe-jaguar',monochrome:'sfi-classic'};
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
   const old={'#154734':'f1-aston-martin','#0a0a0f':'motogp-aprilia','#0c1929':'endurance-cadillac','#2a1433':'fe-jaguar','#f4ecd8':'motogp-ktm'};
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
