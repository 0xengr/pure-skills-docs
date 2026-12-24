import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const templates = [
  'src/pages/index.astro',
  'src/pages/workflow.astro',
  'src/pages/install.astro',
  'src/components/Footer.astro',
  'src/pages/skills/[id].astro',
];

test('page templates do not hard-code upstream counts, gates, or commit pins', () => {
  for (const file of templates) {
    const source = readFileSync(file, 'utf8');
    assert.doesNotMatch(source, /\b11 skills\b/i, `${file}: hard-coded skill count`);
    assert.doesNotMatch(source, /Three doors, four gates/i, `${file}: hard-coded door/gate heading`);
    assert.doesNotMatch(source, /three entry doors|four gates/i, `${file}: hard-coded door/gate copy`);
    assert.doesNotMatch(source, /9681a90/, `${file}: hard-coded upstream commit`);
    assert.doesNotMatch(source, /0xengr\/pure-skills\/blob\//, `${file}: hand-written pinned URL`);
  }
});
