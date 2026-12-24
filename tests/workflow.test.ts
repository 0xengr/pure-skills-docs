import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  UPSTREAM_COMMIT,
  upstreamUrl,
} from '../src/lib/skills.ts';
import { loadWorkflow } from '../src/lib/workflow.ts';

test('workflow doors come from README and routed steps from routing rules', () => {
  const workflow = loadWorkflow();
  assert.deepEqual(
    workflow.doors.map((door) => door.title),
    ['New build', 'Change', 'Repair'],
  );
  assert.deepEqual(workflow.doors[0].steps, [
    'pure-grill',
    'pure-plan',
    'pure-build',
    'pure-verify',
    'pure-review',
    'pure-secure',
    'pure-ship',
  ]);
  assert.deepEqual(workflow.doors[2].steps, [
    'pure-debug',
    'pure-verify',
    'pure-review',
  ]);
  for (const door of workflow.doors) {
    assert.ok(door.description.length > 5);
    assert.ok(door.sourceUrl.includes(`/blob/${UPSTREAM_COMMIT}/skills/pure-flow/references/routing.md#L`));
  }
});

test('workflow gates come from the README model section', () => {
  const workflow = loadWorkflow();
  assert.deepEqual(
    workflow.gates.map((gate) => gate.title),
    ['Intent', 'Evidence', 'Review', 'Ship'],
  );
  assert.match(workflow.gates[0].description, /approved spec and acceptance criteria/);
  for (const gate of workflow.gates) {
    assert.ok(gate.description.length > 10);
    assert.ok(gate.sourceUrl.includes(`/blob/${UPSTREAM_COMMIT}/README.md#L`));
  }
});

test('small-task shortcut rules come from pure-flow and summary from README', () => {
  const workflow = loadWorkflow();
  assert.equal(workflow.shortcut.rules.length, 4);
  assert.match(workflow.shortcut.rules[0], /Roughly ≤2 files and <50 changed lines/);
  assert.match(workflow.shortcut.readmeNote, /tiny, low-risk edits/);
  assert.ok(workflow.shortcut.sourceUrl.includes(`/skills/pure-flow/SKILL.md#L`));
  assert.ok(workflow.shortcut.readmeSourceUrl.includes(`/README.md#L`));
});

test('routing table rows and explorer link are generated from pinned sources', () => {
  const workflow = loadWorkflow();
  assert.ok(workflow.routingRows.length >= 10);
  const bugRow = workflow.routingRows.find((row) => /Bug, crash/.test(row.situation));
  assert.ok(bugRow);
  assert.equal(bugRow.skillIds[0], 'pure-debug');
  for (const row of workflow.routingRows) {
    assert.ok(row.situation.length > 0);
    assert.ok(row.routeText.length > 0);
  }
  assert.equal(workflow.explorerUrl, upstreamUrl('docs/workflow.html'));
});

test('design lifecycle is read from the pinned design doc', () => {
  const workflow = loadWorkflow();
  assert.match(workflow.design.lifecycle, /pure-flow/);
  assert.match(workflow.design.lifecycle, /pure-debug/);
  assert.match(workflow.design.lifecycle, /pure-ship/);
  assert.ok(workflow.design.sourceUrl.includes(`/blob/${UPSTREAM_COMMIT}/docs/design.md#L`));
});
