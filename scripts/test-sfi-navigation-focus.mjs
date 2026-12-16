import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { JSDOM } from 'jsdom';

const source = readFileSync(new URL('../assets/js/sfi/navigation.js', import.meta.url), 'utf8');
const header = readFileSync(new URL('../_includes/sfi/nav.html', import.meta.url), 'utf8');

test('mobile navigation closes when keyboard focus leaves the header', () => {
  const dom = new JSDOM(header + '<main><button id="outside">Continue</button></main>', { runScripts: 'outside-only' });
  const { document } = dom.window;
  dom.window.eval(source);
  const toggle = document.getElementById('navToggle');
  toggle.click();
  document.querySelector('.opencs-bar__brand').focus();
  document.querySelector('.sfi-nav-preferences').focus();
  assert.equal(toggle.getAttribute('aria-expanded'), 'true', 'Moving within the header keeps navigation open');
  document.getElementById('outside').focus();
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  assert.equal(document.activeElement.id, 'outside', 'Dismissal does not steal keyboard focus');
  toggle.click();
  toggle.dispatchEvent(new dom.window.FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
  assert.equal(toggle.getAttribute('aria-expanded'), 'true', 'Window blur does not dismiss navigation');
  dom.window.close();
});
