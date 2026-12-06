/* Navigation only: destinations never grant account or manufacturer permissions. */
(() => {
  const root = window;
  const base = new URL(document.currentScript?.dataset.sfiAuthBase || '/', root.location.origin);
  const profile = base.pathname + 'sfi-profile/';
  const login = base.pathname + 'login/';
  const excluded = new Set(['login', 'logout', 'signup', 'authentication/login', 'authentication/logout']);

  function validate(value) {
    if (typeof value !== 'string' || !value || value.length > 4096 || /[\\\s\u0000-\u001f\u007f]/.test(value)) return null;
    if (!value.startsWith('/') && !/^https?:\/\//i.test(value)) return null;
    if (value.startsWith('//')) return null;
    try {
      const url = new URL(value, root.location.origin);
      if (url.origin !== root.location.origin || url.username || url.password) return null;
      // Reject encoded separators/controls and authentication loops as well as
      // their literal forms. Preserve the original query and fragment verbatim.
      let path = url.pathname;
      for (let count = 0; count < 3; count++) {
        path = decodeURIComponent(path);
        if (/[\\\u0000-\u0020\u007f]/.test(path) || path.startsWith('//')) return null;
      }
      path = new URL(path, root.location.origin).pathname;
      if (!path.startsWith(base.pathname)) return null;
      const route = path.slice(base.pathname.length).replace(/\/+$/, '');
      if (excluded.has(route)) return null;
      return url.pathname + url.search + url.hash;
    } catch { return null; }
  }

  function requestedDestination(search = root.location.search) {
    const params = new URLSearchParams(search);
    // A single explicit destination avoids conflicting parameter precedence.
    const values = [...params.getAll('returnTo'), ...params.getAll('next')];
    return values.length === 1 ? validate(values[0]) : null;
  }

  const destination = search => requestedDestination(search) || profile;

  function loginURL(returnTo = root.location.pathname + root.location.search + root.location.hash) {
    const target = validate(returnTo);
    return login + (target ? '?returnTo=' + encodeURIComponent(target) : '');
  }

  function prepareLinks() {
    document.querySelectorAll('a[data-sfi-return-to], #profileSignIn a, #accessGate a, #settingsSignIn, #admGate a').forEach(link => {
      const target = new URL(link.href, root.location.origin);
      // Access gates also contain request-status links. Only enhance a plain
      // sign-in prompt; retain other actions and explicit existing destinations.
      if (target.origin === root.location.origin && target.pathname === login && !target.search && !target.hash) link.href = loginURL();
    });
  }
  root.SFIAuthNavigation = { validate, destination, requestedDestination, loginURL };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', prepareLinks);
  else prepareLinks();
})();
