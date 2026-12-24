import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { UPSTREAM_COMMIT } from '../src/lib/skills.ts';
import { loadGuideEntries, loadOtherExampleLinks } from '../src/lib/guides.ts';

const upstreamRoot = path.join(process.cwd(), 'upstream/pure-skills');

test('greenfield worked example is extracted verbatim from the README', () => {
  const entry = loadGuideEntries().find((item) => item.id === 'example-greenfield');
  assert.ok(entry);
  const readme = readFileSync(path.join(upstreamRoot, 'README.md'), 'utf8');
  const section = readme.match(
    /### 1\. Greenfield: empty directory → production via the router\n([\s\S]*?)### 2\. Existing repo/,
  );
  assert.ok(section);
  const body = section[1].trim();
  assert.ok(entry.markdown.includes('You: Build a URL shortener API in this empty directory.'));
  assert.ok(entry.markdown.includes('1. **`pure-flow`** detects an empty project'));
  assert.ok(entry.markdown.includes('stops for spec approval'));
  assert.ok(entry.markdown.includes('stops for plan approval'));
  assert.ok(entry.markdown.includes('Illustrative finished ship record'));
  assert.ok(entry.markdown.includes('Ship decision: GO'));
  assert.ok(entry.markdown.includes(body));
  assert.ok(entry.sourceUrl.includes(`/blob/${UPSTREAM_COMMIT}/README.md#L`));
});

test('other worked examples are linked, not copied', () => {
  const links = loadOtherExampleLinks();
  assert.deepEqual(
    links.map((link) => link.title),
    [
      '2. Existing repo: feature or change',
      '3. Repair: bug or failing test',
    ],
  );
  for (const link of links) {
    assert.ok(link.sourceUrl.includes(`/blob/${UPSTREAM_COMMIT}/README.md#L`));
  }
  const example = loadGuideEntries().find((item) => item.id === 'example-greenfield');
  assert.ok(example);
  assert.equal(example.markdown.includes('Use pure-grill to add CSV import'), false);
});
