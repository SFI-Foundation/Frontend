import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const source = readFileSync(new URL('../_includes/mermaid.html', import.meta.url), 'utf8')
  .replace(/^<script>\s*|\s*<\/script>\s*$/g, '');

for (const diagram of ['', '<pre><code class="language-mermaid">graph TD; A-->B;</code></pre>', '<div class="mermaid">graph TD; A-->B;</div>']) {
  test(`Mermaid loads only when a diagram exists: ${diagram ? 'diagram' : 'plain page'}`, () => {
    const dom = new JSDOM(`<html><head></head><body>${diagram}</body></html>`, { runScripts: 'outside-only' });
    try {
      const { window } = dom;
      let initialized = 0, rendered = 0;
      window.mermaid = { initialize: () => initialized++, run: () => rendered++ };
      window.eval(source);
      window.document.dispatchEvent(new window.Event('DOMContentLoaded'));
      const scripts = window.document.querySelectorAll('script[src*="mermaid"]');
      assert.equal(scripts.length, diagram ? 1 : 0);
      assert.equal(rendered, 0);
      if (diagram) {
        scripts[0].dispatchEvent(new window.Event('load'));
        assert.equal(initialized, 1);
        assert.equal(rendered, 1);
        assert.equal(window.document.querySelectorAll('.mermaid').length, 1);
        assert.equal(window.document.querySelector('pre code.language-mermaid'), null);
      }
    } finally { dom.window.close(); }
  });
}
