/* Non-sensitive preference state. Guest storage loads before CSS; account hydration is separate. */
(function (root) {
  'use strict';
  // Racing identity and appearance belong to this versioned, account-capable store.
  // The OCS engine continues to own website language and non-SFI page preferences.
  /** @typedef {{density: 'comfortable'|'compact',
   * corners: 'standard'|'rounded', textSize: 'system'|'small'|'default'|'large'|'extra-large', lineSpacing: boolean, letterSpacing: boolean,
   * underlineLinks: boolean, highContrast: boolean, enhancedFocus: boolean,
   * reducedMotion: boolean, noTransitions: boolean, largeTargets: boolean,
   * readingFont: boolean, contentWidth: 'standard'|'reading', reducedDistractions: boolean,
   * resultsPerPage: 10|20|50, showMetadata: boolean, rememberFilters: boolean,
   * highlightMatches: boolean, resultDensity: 'comfortable'|'compact', pdfIndicators: boolean,
   * shortcuts: boolean}} Preferences */
  const KEY = 'sfi.preferences.v1', FILTER_KEY = 'sfi.searchFilters.v1';
  const DEFAULTS = Object.freeze({
    racingTheme: 'sfi-classic', appearance: 'system', density: 'comfortable', corners: 'standard', textSize: 'system',
    lineSpacing: false, letterSpacing: false, underlineLinks: false,
    highContrast: false, enhancedFocus: false, reducedMotion: false,
    noTransitions: false, largeTargets: false, readingFont: false,
    contentWidth: 'standard', reducedDistractions: false, resultsPerPage: 20,
    showMetadata: true, rememberFilters: false, highlightMatches: true,
    resultDensity: 'comfortable', pdfIndicators: true, shortcuts: true });
  const ENUMS = Object.freeze({ racingTheme: ['sfi-classic','formula-1','nascar','indycar','wec','imsa','wrc','formula-e','nhra','gt-racing','formula-drift','motogp','off-road-baja'], appearance: ['light','dark','system'], density: ['comfortable', 'compact'],
    corners: ['standard', 'rounded'], textSize: ['system', 'small', 'default', 'large', 'extra-large'],
    contentWidth: ['standard', 'reading'], resultsPerPage: [10, 20, 50],
    resultDensity: ['comfortable', 'compact'] });
  // Legacy theme/accent values migrate to supported racing tokens. Language stays
  // with OCS; obsolete fields never become arbitrary CSS or account identity.
  const RETIRED = Object.freeze(['theme', 'accent', 'language']);
  function validate(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input) ||
        ![Object.prototype, null].includes(Object.getPrototypeOf(input))) throw new Error('Invalid preferences');
    const result = {};
    for (const key of Object.keys(input)) {
      if (RETIRED.includes(key)) continue;
      if (!Object.hasOwn(DEFAULTS, key)) throw new Error('Unsupported preference');
      const value = input[key];
      if (ENUMS[key] ? !ENUMS[key].includes(value) : typeof value !== 'boolean') throw new Error('Invalid preference value');
      result[key] = value;
    }
    return { ...root.SFIRacingThemes?.migrate(input), ...result };
  }
  function parse(raw) {
    if (typeof raw !== 'string' || raw.length > 16384) throw new Error('Invalid preference file');
    const data = JSON.parse(raw);
    if (!data || Array.isArray(data) || Object.keys(data).length !== 2 ||
        data.version !== 1 || !Object.hasOwn(data, 'preferences')) throw new Error('Unsupported preference version');
    return { ...DEFAULTS, ...validate(data.preferences) };
  }
  function guestValues(raw) {
    const next=raw?parse(raw):{...DEFAULTS};
    const saved=raw?JSON.parse(raw).preferences:{};
    return !Object.hasOwn(saved,'racingTheme')&&!Object.hasOwn(saved,'appearance')?{...next,...root.SFIRacingThemes?.legacyGuest()}:next;
  }
  let current = { ...DEFAULTS }, storageOK = true, recovered = false, accountMode = false;
  try {
    const raw=root.localStorage.getItem(KEY);current=guestValues(raw);
    if(root.SFIRacingThemes&&(raw||current.racingTheme!=='sfi-classic'||current.appearance!=='system'))root.localStorage.setItem(KEY,JSON.stringify({version:1,preferences:current}));
  }
  catch (error) { recovered = error instanceof SyntaxError || error.message?.startsWith('Invalid') || error.message?.startsWith('Unsupported'); storageOK = recovered; }
  const motion = root.matchMedia?.('(prefers-reduced-motion: reduce)');
  function apply() {
    root.SFIRacingThemes?.apply(current);
    const html = root.document.documentElement;
    html.dataset.sfiTextSize = current.textSize;
    // OpenCS "Site Default" means SFI's own palette here; the theme bridge in
    // _sass/sfi/base/_opencs-theme.scss is skipped while this flag is set.
    try { html.toggleAttribute('data-sfi-site-default', JSON.parse(root.localStorage.getItem('sitePreferences'))?.sfiSiteDefault === true); }
    catch { html.removeAttribute('data-sfi-site-default'); }
    html.dataset.sfiMotion = current.reducedMotion || motion?.matches ? 'reduced' : 'normal';
    for (const key of ['density', 'corners', 'contentWidth', 'resultDensity']) html.dataset['sfi' + key[0].toUpperCase() + key.slice(1)] = current[key];
    for (const key of ['lineSpacing', 'letterSpacing', 'underlineLinks', 'highContrast', 'enhancedFocus', 'noTransitions', 'largeTargets', 'readingFont', 'reducedDistractions']) {
      html.dataset['sfi' + key[0].toUpperCase() + key.slice(1)] = String(current[key]);
    }
    // Text size is applied by Sass from data-sfi-text-size (_sass/sfi/base/_preferences.scss).
  }
  function announce() { apply(); root.dispatchEvent(new root.CustomEvent('sfi-preferences', { detail: { ...current } })); }
  function persist() {
    if (accountMode) return;
    try { root.localStorage.setItem(KEY, JSON.stringify({ version: 1, preferences: current })); storageOK = true; recovered = false; }
    catch { storageOK = false; }
  }
  function clearFilters() { try { root.localStorage.removeItem(FILTER_KEY); return true; } catch { return false; } }
  function update(patch) {
    current = { ...current, ...validate(patch) };
    if (!current.rememberFilters) clearFilters();
    persist(); announce(); return { ...current };
  }
  function reset(keys = Object.keys(DEFAULTS)) {
    const patch = {};
    for (const key of keys) { if (!Object.hasOwn(DEFAULTS, key)) throw new Error('Unsupported preference'); patch[key] = DEFAULTS[key]; }
    return update(patch);
  }
  function clear() {
    current = { ...DEFAULTS };
    try { if (!accountMode) { if(root.SFIRacingThemes)root.localStorage.setItem(KEY,JSON.stringify({version:1,preferences:DEFAULTS}));else root.localStorage.removeItem(KEY); } root.localStorage.removeItem(FILTER_KEY); storageOK = true; recovered = false; }
    catch { storageOK = false; }
    announce();
  }
  function readCategory() {
    if (!current.rememberFilters) return null;
    try { const data = JSON.parse(root.localStorage.getItem(FILTER_KEY)); return data?.version === 1 && typeof data.category === 'string' && data.category.length <= 100 ? data.category : null; }
    catch { return null; }
  }
  function rememberCategory(category) {
    if (!current.rememberFilters || typeof category !== 'string' || category.length > 100) return;
    try { root.localStorage.setItem(FILTER_KEY, JSON.stringify({ version: 1, category })); } catch { storageOK = false; }
  }
  root.SFIPreferences = Object.freeze({ DEFAULTS, ENUMS, RETIRED, KEY, FILTER_KEY, validate, parse,
    get: () => ({ ...current }), status: () => ({ storageOK, recovered }), update, reset, clear,
    clearFilters, readCategory, rememberCategory,
    clearGuest: () => {
      try { if(root.SFIRacingThemes)root.localStorage.setItem(KEY,JSON.stringify({version:1,preferences:DEFAULTS}));else root.localStorage.removeItem(KEY); root.localStorage.removeItem(FILTER_KEY); storageOK = true; recovered = false; }
      catch { storageOK = false; }
      if (!accountMode) { current = { ...DEFAULTS }; announce(); }
    },
    accountMode: value => { accountMode = value; },
    replace: values => { current = { ...DEFAULTS, ...validate(values) }; announce(); },
    restoreGuest: () => {
      accountMode = false;
      try { current=guestValues(root.localStorage.getItem(KEY)); }
      catch { current = { ...DEFAULTS }; }
      announce();
    },
    exportJSON: () => JSON.stringify({ version: 1, preferences: current }, null, 2),
    importJSON: raw => { const next = parse(raw); return update(next); } });
  motion?.addEventListener('change', announce);
  root.addEventListener('storage', event => {
    if (accountMode || (event.key !== KEY && event.key !== null)) return;
    try { current=guestValues(event.newValue); recovered = false; announce(); }
    catch { /* Another tab's invalid data cannot replace this tab's valid state. */ }
  });
  apply();
})(window);
