import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('skip link and text selection use the accent contrast token', () => {
  const css = readFileSync('src/styles/global.css', 'utf8');
  const skipLink = css.match(/\.skip-link\s*\{([^}]*)\}/)?.[1] ?? '';
  assert.match(skipLink, /background:\s*var\(--accent\)/);
  assert.match(skipLink, /color:\s*var\(--accent-contrast\)/);
  const selection = css.match(/::selection\s*\{([^}]*)\}/)?.[1] ?? '';
  assert.match(selection, /color:\s*var\(--accent-contrast\)/);
  const btnPrimary = css.match(/\.btn-primary\s*\{([^}]*)\}/)?.[1] ?? '';
  assert.match(btnPrimary, /color:\s*var\(--accent-contrast\)/);
});
