/* English text helper. Page translation is handled by the OpenCS engine
   (assets/js/user-preferences.js → Google Translate), as on OpenCS pages.
   Keeps the SFII18n API that SFI scripts call: t(), translate(), number(), date(). */
(function (root) {
  'use strict';
  // Keys are the English text; only identifier-style keys need an entry here.
  const ENGLISH = {
    'catalog.canonicalConfirmation': '{{action}} canonical {{label}}? This affects all {{count}} associated rows; history and related records are retained.'
  };
  const t = (key, values = {}) => String(ENGLISH[key] ?? key)
    .replace(/{{(\w+)}}/g, (match, name) => (Object.hasOwn(values, name) ? String(values[name]) : match));
  // With SFI's own palette selected the OpenCS engine applies no saved theme
  // (preferencesReset), which also skips the language; apply it here instead.
  try {
    const saved = JSON.parse(root.localStorage.getItem('sitePreferences'));
    if (saved?.sfiSiteDefault && saved.language) root.SitePreferences?.applyLanguage(saved.language);
  } catch { /* storage unavailable: English */ }
  root.SFII18n = Object.freeze({
    t,
    translate: () => {},
    missing: () => [],
    number: value => new Intl.NumberFormat('en').format(value),
    date: (value, options = {}) => new Intl.DateTimeFormat('en', options).format(new Date(value))
  });
})(window);
