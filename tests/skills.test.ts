import assert from 'node:assert/strict';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  UPSTREAM_COMMIT,
  getSkillGroups,
  loadSkills,
  skillStaticPaths,
  upstreamUrl,
} from '../src/lib/skills.ts';
import { SKILL_SUMMARIES } from '../src/data/skill-summaries.ts';

const ROOT = process.cwd();
const upstreamRoot = path.join(ROOT, 'upstream/pure-skills');

test('loads all 11 skills from the pinned submodule', () => {
  const skills = loadSkills();
  assert.equal(skills.length, 11);
  const ids = skills.map((skill) => skill.id);
  assert.deepEqual(ids, [
    'pure-build',
    'pure-debug',
    'pure-flow',
    'pure-forge',
    'pure-grill',
    'pure-maintain',
    'pure-plan',
    'pure-review',
    'pure-secure',
    'pure-ship',
    'pure-verify',
  ]);

  const submoduleHead = execFileSync('git', ['-C', upstreamRoot, 'rev-parse', 'HEAD'], {
    encoding: 'utf8',
  }).trim();
  assert.equal(UPSTREAM_COMMIT, submoduleHead);

  for (const skill of skills) {
    assert.equal(skill.name, skill.id);
    assert.match(skill.description, /^Use when /);
    assert.equal(skill.license, 'MIT');
    assert.equal(skill.version, '0.1.0');
    assert.ok(skill.title.length > 0);
    assert.ok(skill.corePrinciple.length > 0);
    assert.ok(skill.sourceUrl.includes(`/blob/${UPSTREAM_COMMIT}/skills/${skill.id}/SKILL.md`));
  }
});

test('maps one verbatim scenario prompt to each skill', () => {
  const skills = loadSkills();
  const scenarios = readFileSync(path.join(upstreamRoot, 'tests/scenarios.md'), 'utf8');
  const scenarioPrompts = new Map(
    [...scenarios.matchAll(/^## (\d+)\. .+\n> (.+)$/gm)].map((match) => [
      Number(match[1]),
      match[2].trim(),
    ]),
  );

  const seen = new Set<number>();
  for (const skill of skills) {
    assert.ok(skill.scenarioNumber >= 1 && skill.scenarioNumber <= 11);
    assert.equal(seen.has(skill.scenarioNumber), false);
    seen.add(skill.scenarioNumber);
    assert.equal(skill.scenarioPrompt, scenarioPrompts.get(skill.scenarioNumber));
    assert.ok(skill.scenarioSourceUrl.includes(`/blob/${UPSTREAM_COMMIT}/tests/scenarios.md#L`));
  }
  assert.equal(seen.size, 11);
});

test('extracts path references from each SKILL.md with source lines', () => {
  const skills = loadSkills();
  for (const skill of skills) {
    assert.ok(skill.paths.length > 0, `${skill.id} should reference paths`);
    const source = readFileSync(path.join(upstreamRoot, 'skills', skill.id, 'SKILL.md'), 'utf8');
    const lines = source.split('\n');
    for (const ref of skill.paths) {
      assert.ok(ref.path.length > 0);
      assert.ok(ref.line > 0);
      assert.ok(lines[ref.line - 1].includes(ref.path));
      assert.ok(ref.sourceUrl.includes(`#L${ref.line}`));
    }
  }
  const grill = skills.find((skill) => skill.id === 'pure-grill');
  assert.ok(grill?.paths.some((ref) => ref.path === 'docs/specs/<slug>.md'));
  assert.ok(grill?.paths.some((ref) => ref.path === 'AGENTS.md'));

  const build = skills.find((skill) => skill.id === 'pure-build');
  assert.ok(build?.paths.some((ref) => ref.path === 'references/tdd-loop.md'));
  const forge = skills.find((skill) => skill.id === 'pure-forge');
  assert.ok(forge?.paths.some((ref) => ref.path === 'references/authoring-rules.md'));
  assert.ok(forge?.paths.some((ref) => ref.path === 'references/pressure-tests.md'));
});

test('derives a static route for every skill through the shared static-paths builder', () => {
  const paths = skillStaticPaths();
  assert.equal(paths.length, 11);
  const routes = paths.map((entry) => `/skills/${entry.params.id}/`);
  assert.ok(routes.includes('/skills/pure-flow/'));
  for (const entry of paths) {
    assert.equal(entry.props.skill.id, entry.params.id);
  }
});

test('extracts explicit next skills and route-dependent flow destinations', () => {
  const byId = new Map(loadSkills().map((skill) => [skill.id, skill]));
  assert.deepEqual(byId.get('pure-grill')?.nextSkills, ['pure-plan']);
  assert.deepEqual(byId.get('pure-plan')?.nextSkills, ['pure-build']);
  assert.deepEqual(byId.get('pure-debug')?.nextSkills, ['pure-verify']);
  assert.deepEqual(byId.get('pure-review')?.nextSkills, [
    'pure-secure',
    'pure-ship',
    'pure-build',
  ]);
  assert.equal(byId.get('pure-flow')?.routeDependent, true);
  assert.ok(byId.get('pure-flow')?.nextSkills.includes('pure-grill'));
  assert.ok(byId.get('pure-flow')?.nextSkills.includes('pure-debug'));
  assert.equal(byId.get('pure-forge')?.nextSkills.length, 0);
  assert.equal(byId.get('pure-ship')?.nextSkills.length, 0);
});

test('editorial summaries cover exactly the 11 skills and point at real headings', () => {
  const skills = loadSkills();
  const skillIds = new Set(skills.map((skill) => skill.id));
  assert.deepEqual(new Set(Object.keys(SKILL_SUMMARIES)), skillIds);
  for (const skill of skills) {
    const summary = SKILL_SUMMARIES[skill.id];
    assert.ok(summary, `missing summary for ${skill.id}`);
    assert.ok(summary.solves.length > 10);
    assert.ok(summary.whenNot.length > 10);
    assert.ok(skill.solvesSourceUrl.includes(`/blob/${UPSTREAM_COMMIT}/skills/${skill.id}/SKILL.md#L`));
    assert.ok(skill.whenNotSourceUrl.includes(`/blob/${UPSTREAM_COMMIT}/skills/${skill.id}/SKILL.md#L`));
    const source = readFileSync(path.join(upstreamRoot, 'skills', skill.id, 'SKILL.md'), 'utf8');
    const lines = source.split('\n');
    const solvesLine = Number(skill.solvesSourceUrl.split('#L')[1]);
    const whenNotLine = Number(skill.whenNotSourceUrl.split('#L')[1]);
    assert.ok(lines[solvesLine - 1].startsWith('#'));
    assert.ok(lines[whenNotLine - 1].startsWith('#'));
  }
});

test('skill groups come from skills.sh.json and include every skill once', () => {
  const groups = getSkillGroups();
  assert.deepEqual(
    groups.map((group) => group.title),
    ['Enter', 'Build & Verify', 'Review & Ship', 'Operate & Author'],
  );
  const grouped = groups.flatMap((group) => group.skills);
  assert.equal(grouped.length, 11);
  assert.equal(new Set(grouped).size, 11);
  const ids = new Set(loadSkills().map((skill) => skill.id));
  for (const id of grouped) assert.ok(ids.has(id));
});

test('upstreamUrl points at the pinned commit and optional line', () => {
  assert.equal(
    upstreamUrl('README.md'),
    `https://github.com/0xengr/pure-skills/blob/${UPSTREAM_COMMIT}/README.md`,
  );
  assert.equal(
    upstreamUrl('skills/pure-flow/SKILL.md', 12),
    `https://github.com/0xengr/pure-skills/blob/${UPSTREAM_COMMIT}/skills/pure-flow/SKILL.md#L12`,
  );
});
