import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { UPSTREAM_COMMIT, upstreamUrl } from '../src/lib/skills.ts';
import { loadGuideEntries } from '../src/lib/guides.ts';

const upstreamRoot = path.join(process.cwd(), 'upstream/pure-skills');

function entry(id: string) {
  const found = loadGuideEntries().find((item) => item.id === id);
  assert.ok(found, `missing guide entry ${id}`);
  return found;
}

test('install entries render README setup sections without relative links', () => {
  const readme = readFileSync(path.join(upstreamRoot, 'README.md'), 'utf8');

  const agent = entry('install-agent');
  assert.match(agent.markdown, /Read docs\/agent-setup\.md and set up Pure Skills for this project\./);
  assert.match(agent.markdown, /Read https:\/\/github\.com\/0xengr\/pure-skills\/blob\/main\/docs\/agent-setup\.md/);
  assert.doesNotMatch(agent.markdown, /\]\(docs\/agent-setup\.md\)/);
  assert.match(agent.markdown, new RegExp(upstreamUrl('docs/agent-setup.md').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.ok(agent.sourceUrl.includes(`/blob/${UPSTREAM_COMMIT}/README.md#L`));

  const manual = entry('install-manual');
  const manualBlock = readme.match(
    /## Install manually[\s\S]*?```bash\n([\s\S]*?)```/,
  );
  assert.ok(manualBlock);
  assert.ok(manual.markdown.includes('```bash\n' + manualBlock[1] + '```'));
  assert.ok(manual.sourceUrl.includes(`/blob/${UPSTREAM_COMMIT}/README.md#L`));
});

test('install agent-setup prompt comes from the setup guide', () => {
  const guide = entry('install-setup-guide');
  assert.match(
    guide.markdown,
    /Read the Pure Skills agent setup guide \(`docs\/agent-setup\.md` in the Pure Skills repo\) and set up Pure Skills for this project\./,
  );
  assert.ok(guide.sourceUrl.includes(`/blob/${UPSTREAM_COMMIT}/docs/agent-setup.md#L`));
});

test('quickstart task and steps come from the README greenfield example', () => {
  const readme = readFileSync(path.join(upstreamRoot, 'README.md'), 'utf8');
  const task = entry('quickstart-task');
  assert.match(task.markdown, /You: Build a URL shortener API in this empty directory\./);
  assert.ok(task.sourceUrl.includes(`/blob/${UPSTREAM_COMMIT}/README.md#L`));

  const steps = entry('quickstart-steps');
  assert.match(steps.markdown, /1\. \*\*`pure-flow`\*\* detects an empty project/);
  assert.match(steps.markdown, /2\. \*\*`pure-grill`\*\* asks one decision at a time/);
  assert.match(steps.markdown, /stops for spec approval/);
  assert.match(steps.markdown, /3\. \*\*`pure-plan`\*\* turns the approved spec/);
  assert.match(steps.markdown, /stops for plan approval/);
  assert.match(steps.markdown, /6\. \*\*`pure-ship`\*\* records readiness/);
  assert.ok(readme.includes('6. **`pure-ship`** records readiness'));
  assert.ok(steps.sourceUrl.includes(`/blob/${UPSTREAM_COMMIT}/README.md#L`));
});

test('quickstart router table comes from the README router section', () => {
  const readme = readFileSync(path.join(upstreamRoot, 'README.md'), 'utf8');
  const routerRows = readme
    .match(/## How the router works[\s\S]*?\| Way \| Example \| Extra setup \|[\s\S]*?\n\n/)?.[0]
    .split('\n')
    .filter((line) => line.startsWith('|'));
  assert.ok(routerRows && routerRows.length >= 4);
  const router = entry('quickstart-router');
  for (const row of routerRows!) {
    assert.ok(router.markdown.includes(row));
  }
  assert.ok(router.sourceUrl.includes(`/blob/${UPSTREAM_COMMIT}/README.md#L`));
});

test('all guide source urls are pinned to the upstream commit', () => {
  for (const item of loadGuideEntries()) {
    assert.ok(item.sourceUrl.includes(`/blob/${UPSTREAM_COMMIT}/`), item.id);
    assert.ok(item.markdown.trim().length > 0, item.id);
    assert.ok(item.title.trim().length > 0, item.id);
  }
});
