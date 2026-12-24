import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  findBrokenInternalLinks,
  validateHtml,
} from '../scripts/check-dist.mjs';

const validHtml = `<!doctype html><html><head>
<title>Page</title>
<meta name="description" content="A page">
<link rel="stylesheet" href="/_astro/site.css">
<script type="module" src="/_astro/site.js"></script>
</head><body>
<div class="theme-control"></div>
<h1>Heading</h1>
<a href="/skills/pure-flow/">Flow</a>
<a href="/favicon.svg">Icon</a>
<a href="https://example.com">External</a>
<a href="#main">Skip</a>
</body></html>`;

test('validateHtml accepts a complete local document', () => {
  assert.deepEqual(validateHtml(validHtml, 'index.html'), []);
});

test('validateHtml reports missing metadata, h1, and theme control', () => {
  const errors = validateHtml('<html><head></head><body><p>Bare</p></body></html>', 'bare.html');
  assert.ok(errors.some((error: string) => /title/i.test(error)));
  assert.ok(errors.some((error: string) => /description/i.test(error)));
  assert.ok(errors.some((error: string) => /h1/i.test(error)));
  assert.ok(errors.some((error: string) => /theme-control/.test(error)));
});

test('validateHtml rejects external runtime assets and iframes', () => {
  const html = validHtml
    .replace('</head>', '<script src="https://cdn.example.com/x.js"></script><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=X"></head>')
    .replace('</body>', '<img src="https://cdn.example.com/a.png" alt="x"><iframe src="/embed/"></iframe></body>');
  const errors = validateHtml(html, 'external.html');
  assert.ok(errors.some((error: string) => /external script/i.test(error)));
  assert.ok(errors.some((error: string) => /external link/i.test(error)));
  assert.ok(errors.some((error: string) => /external image/i.test(error)));
  assert.ok(errors.some((error: string) => /iframe/i.test(error)));
});

test('findBrokenInternalLinks resolves local targets and ignores external links', () => {
  const files = new Set(['/skills/pure-flow/', '/favicon.svg', '/_astro/site.css', '/_astro/site.js']);
  const exists = (target: string) => files.has(target);
  assert.deepEqual(findBrokenInternalLinks(validHtml, exists), []);
  const broken = validHtml.replace('/skills/pure-flow/', '/skills/missing/');
  const errors = findBrokenInternalLinks(broken, exists);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /\/skills\/missing\//);
});
