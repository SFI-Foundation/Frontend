/* English text helper. Page translation is handled by the OpenCS engine
   (assets/js/user-preferences.js → Google Translate), as on OpenCS pages.
   Keeps the SFII18n API that SFI scripts call: t(), translate(), number(), date(). */
(function (root) {
  'use strict';
  // Keys are the English text; only identifier-style keys need an entry here.
  const ENGLISH = {
    'catalog.canonicalConfirmation': '{{action}} canonical {{label}}? This affects all {{count}} associated rows; history and related records are retained.'
  };
  const SPANISH = {
  "Specification page":"Página de la especificación",
  "Racing Themes": "Temas de automovilismo",
  "SFI Classic": "SFI Clásico",
  "Open-wheel racing": "Monoplazas",
  "Stock car and drag racing": "Stock cars y aceleración",
  "Sports car and endurance racing": "Deportivos y resistencia",
  "Rally, drifting and off-road racing": "Rally, derrapes y todoterreno",
  "Motorcycle racing": "Motociclismo",
  "GT Racing": "Carreras GT",
  "Off-Road / Baja": "Todoterreno / Baja",
  "Selected": "Seleccionado",
  "Light": "Claro",
  "Dark": "Oscuro",
  "System": "Sistema",
  "Appearance": "Apariencia",
  "Navy, white and silver": "Azul marino, blanco y plata",
  "Racing red, black and white": "Rojo de competición, negro y blanco",
  "Red, yellow, blue and charcoal": "Rojo, amarillo, azul y carbón",
  "Blue, red and metallic silver": "Azul, rojo y plata metalizada",
  "Navy, cyan and gold": "Azul marino, cian y dorado",
  "Red, white, blue and graphite": "Rojo, blanco, azul y grafito",
  "Blue, orange and black": "Azul, naranja y negro",
  "Electric blue, purple and charcoal": "Azul eléctrico, morado y carbón",
  "Red, white and dark gray": "Rojo, blanco y gris oscuro",
  "British racing green, gold and graphite": "Verde de competición británico, dorado y grafito",
  "Purple, lime green and black": "Morado, verde lima y negro",
  "Red, orange and charcoal": "Rojo, naranja y carbón",
  "Sand, orange and dark brown": "Arena, naranja y marrón oscuro",
  "Previous page": "Página anterior",
  "Next page": "Página siguiente",
  "Page number": "Número de página",
  "Page": "Página",
  "of": "de",
  "Zoom in": "Acercar",
  "Zoom out": "Alejar",
  "Zoom percentage": "Porcentaje de zoom",
  "Fit width": "Ajustar al ancho",
  "Fit page": "Ajustar página",
  "Search document": "Buscar en el documento",
  "Search document text": "Buscar texto en el documento",
  "Find": "Buscar",
  "Previous match": "Coincidencia anterior",
  "Next match": "Coincidencia siguiente",
  "matches": "coincidencias",
  "No matches": "Sin coincidencias",
  "Searching…": "Buscando…",
  "Page thumbnails": "Miniaturas de páginas",
  "Rotate page": "Girar página",
  "Fullscreen": "Pantalla completa",
  "Exit fullscreen": "Salir de pantalla completa",
  "Download PDF": "Descargar PDF",
  "Print PDF": "Imprimir PDF",
  "More actions": "Más acciones",
  "Close viewer": "Cerrar visor",
  "Close": "Cerrar",
  "Document actions": "Acciones del documento",
  "Loading specification…": "Cargando especificación…",
  "Preparing download…": "Preparando descarga…",
  "Preparing print…": "Preparando impresión…",
  "Document action unavailable. Reload the specification.": "Acción no disponible. Vuelva a cargar la especificación.",
  "PDF permissions prohibit this action.": "Los permisos del PDF prohíben esta acción.",
  "Fullscreen is unavailable in this browser.": "La pantalla completa no está disponible en este navegador.",
  "Open original": "Abrir original",
  "This specification could not be shown here.": "No se pudo mostrar esta especificación.",
  "Use Open original to view the official document.": "Use Abrir original para consultar el documento oficial.",
  "Document pages": "Páginas del documento",
  "Search results": "Resultados de búsqueda",
  "PDF reader": "Lector de PDF",
  "Press Enter to go to a page.": "Pulse Intro para ir a una página.",
  "Print preview": "Vista previa de impresión",
  "Document search unavailable.": "Búsqueda en el documento no disponible.",
  "No text is available on this page.": "Esta página no contiene texto disponible.",
  "Text matches on this page": "Coincidencias de texto en esta página"
};
  let language='en';try{language=JSON.parse(root.localStorage.getItem('sitePreferences'))?.language==='es'?'es':'en';}catch{}
  const t = (key, values = {}) => String((language==='es'?SPANISH[key]:null) ?? ENGLISH[key] ?? key)
    .replace(/{{(\w+)}}/g, (match, name) => (Object.hasOwn(values, name) ? String(values[name]) : match));
  // With SFI's own palette selected the OpenCS engine applies no saved theme
  // (preferencesReset), which also skips the language; apply it here instead.
  try {
    const saved = JSON.parse(root.localStorage.getItem('sitePreferences'));
    if (saved?.sfiSiteDefault && saved.language) root.SitePreferences?.applyLanguage(saved.language);
  } catch { /* storage unavailable: English */ }
  function translate(node=root.document){node.querySelectorAll('[data-i18n]').forEach(el=>{el.textContent=t(el.dataset.i18n);});for(const [attr,target] of [['i18nLabel','aria-label'],['i18nTitle','title'],['i18nPlaceholder','placeholder']])node.querySelectorAll('[data-'+attr.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())+']').forEach(el=>el.setAttribute(target,t(el.dataset[attr])));}
  root.addEventListener('sfi-language-preference',event=>{language=event.detail.language==='es'?'es':'en';translate();root.dispatchEvent(new CustomEvent('sfi-language'));});
  root.SFII18n = Object.freeze({
    t,
    translate,
    missing: () => [],
    number: value => new Intl.NumberFormat('en').format(value),
    date: (value, options = {}) => new Intl.DateTimeFormat('en', options).format(new Date(value))
  });
})(window);
