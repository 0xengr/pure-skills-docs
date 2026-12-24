import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { SKILL_SUMMARIES } from '../data/skill-summaries.ts';

export const UPSTREAM_REPO = '0xengr/pure-skills';
export const UPSTREAM_COMMIT = '9681a9026851445061647d1ddffe0a033977a042';
export const UPSTREAM_ROOT = path.join(process.cwd(), 'upstream/pure-skills');

export interface SkillPathRef {
  path: string;
  line: number;
  heading: string;
  sourceUrl: string;
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  license: string;
  compatibility: string;
  version: string;
  author: string;
  title: string;
  corePrinciple: string;
  sourceUrl: string;
  solves: string;
  solvesSourceUrl: string;
  whenNot: string;
  whenNotSourceUrl: string;
  scenarioNumber: number;
  scenarioTitle: string;
  scenarioPrompt: string;
  scenarioSourceUrl: string;
  paths: SkillPathRef[];
  nextSkills: string[];
  routeDependent: boolean;
  nextConditional: boolean;
  nextSourceUrl: string;
}

export interface SkillGroup {
  title: string;
  description: string;
  skills: string[];
}

interface Heading {
  level: number;
  text: string;
  line: number;
}

interface Frontmatter {
  [key: string]: string;
  metadata: string;
}

export function upstreamUrl(repoPath: string, line?: number): string {
  const clean = repoPath.replace(/^\/+/, '');
  const base = `https://github.com/${UPSTREAM_REPO}/blob/${UPSTREAM_COMMIT}/${clean}`;
  return typeof line === 'number' && line > 0 ? `${base}#L${line}` : base;
}

function readUpstream(repoPath: string): string {
  return readFileSync(path.join(UPSTREAM_ROOT, repoPath), 'utf8');
}

function unquote(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseFrontmatter(source: string, id: string): Frontmatter {
  const match = source.match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) throw new Error(`Skill ${id}: missing frontmatter`);
  const values: Frontmatter = { metadata: '' };
  let currentKey = '';
  for (const line of match[1].split('\n')) {
    const nested = line.match(/^\s{2}([A-Za-z0-9_-]+):\s*(.*)$/);
    if (nested && currentKey === 'metadata') {
      values[`metadata.${nested[1]}`] = unquote(nested[2]);
      continue;
    }
    const top = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (top) {
      currentKey = top[1];
      values[currentKey] = unquote(top[2]);
    }
  }
  return values;
}

function parseHeadings(source: string): Heading[] {
  const headings: Heading[] = [];
  let inFence = false;
  const lines = source.split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = line.match(/^(#{1,6})\s+(.+?)\s*$/);
    if (match) {
      headings.push({
        level: match[1].length,
        text: match[2],
        line: index + 1,
      });
    }
  }
  return headings;
}

function findHeading(headings: Heading[], text: string, id: string): Heading {
  const found = headings.find((heading) => heading.text === text);
  if (!found) {
    throw new Error(`Skill ${id}: heading not found: ${JSON.stringify(text)}`);
  }
  return found;
}

function sectionBody(
  source: string,
  headings: Heading[],
  headingText: string,
  id: string,
): string {
  const heading = findHeading(headings, headingText, id);
  const lines = source.split('\n');
  const next = headings.find(
    (candidate) => candidate.line > heading.line && candidate.level <= heading.level,
  );
  const endLine = next ? next.line - 1 : lines.length;
  return lines.slice(heading.line, endLine).join('\n').trim();
}

const SCENARIO_SKILL_BY_NUMBER: Record<number, string> = {
  1: 'pure-flow',
  2: 'pure-grill',
  3: 'pure-plan',
  4: 'pure-build',
  5: 'pure-debug',
  6: 'pure-verify',
  7: 'pure-review',
  8: 'pure-secure',
  9: 'pure-ship',
  10: 'pure-maintain',
  11: 'pure-forge',
};

function extractScenarioPrompts(): Map<
  string,
  { number: number; title: string; prompt: string; sourceUrl: string }
> {
  const source = readUpstream('tests/scenarios.md');
  const lines = source.split('\n');
  const result = new Map<
    string,
    { number: number; title: string; prompt: string; sourceUrl: string }
  >();
  for (let index = 0; index < lines.length; index += 1) {
    const heading = lines[index].match(/^## (\d+)\.\s+(.+)$/);
    if (!heading) continue;
    const number = Number(heading[1]);
    const title = heading[2].trim();
    let promptLine = 0;
    const promptLines: string[] = [];
    for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
      if (lines[cursor].startsWith('## ')) break;
      const quote = lines[cursor].match(/^>\s?(.*)$/);
      if (quote) {
        if (!promptLine) promptLine = cursor + 1;
        promptLines.push(quote[1].trim());
      } else if (promptLines.length > 0) {
        break;
      }
    }
    if (!promptLine) continue;
    const prompt = promptLines.join('\n');
    const skillId = SCENARIO_SKILL_BY_NUMBER[number];
    if (!skillId) continue;
    if (result.has(skillId)) {
      throw new Error(`Duplicate scenario mapping for ${skillId}`);
    }
    result.set(skillId, {
      number,
      title,
      prompt,
      sourceUrl: upstreamUrl('tests/scenarios.md', promptLine),
    });
  }
  return result;
}

function isPathToken(token: string): boolean {
  if (!token || /\s/.test(token)) return false;
  if (/^(https?:|mailto:)/.test(token)) return false;
  if (token.includes(':') || token.includes('(') || token.includes(')')) return false;
  const hasSlash = token.includes('/');
  const hasExtension = /\.(md|json|jsonl|ya?ml|html|sh|mjs|ts|txt)$/.test(token);
  if (!hasSlash && !hasExtension) return false;
  return true;
}

function extractPaths(source: string, id: string, headings: Heading[]): SkillPathRef[] {
  const lines = source.split('\n');
  const refs: SkillPathRef[] = [];
  const seen = new Set<string>();
  let heading = '';
  let headingIndex = 0;
  let inFence = false;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const lineNumber = index + 1;
    while (headings[headingIndex] && headings[headingIndex].line <= lineNumber) {
      if (headings[headingIndex].line === lineNumber) {
        heading = headings[headingIndex].text;
      }
      headingIndex += 1;
    }
    const candidates: string[] = [];
    for (const match of line.matchAll(/`([^`]+)`/g)) {
      candidates.push(match[1].trim());
    }
    for (const match of line.matchAll(/\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
      candidates.push(match[1].split('#')[0].trim());
    }
    for (const token of candidates) {
      if (!isPathToken(token) || seen.has(token)) continue;
      seen.add(token);
      refs.push({
        path: token,
        line: lineNumber,
        heading,
        sourceUrl: upstreamUrl(`skills/${id}/SKILL.md`, lineNumber),
      });
    }
  }
  return refs;
}

function extractNextSkills(
  source: string,
  id: string,
  headings: Heading[],
  allIds: Set<string>,
): {
  nextSkills: string[];
  routeDependent: boolean;
  nextConditional: boolean;
  nextSourceUrl: string;
} {
  const lines = source.split('\n');
  const nextSkills: string[] = [];
  let firstMatchLine = 0;
  let conditional = false;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const values: string[] = [];
    const backticked = /`Next(?:\s+skill)?:\s*([^`]+)`/g;
    let hasBackticked = false;
    for (const match of line.matchAll(backticked)) {
      hasBackticked = true;
      values.push(match[1]);
      const after = line.slice((match.index ?? 0) + match[0].length);
      const alternate = after.match(/^\s+or\s+`([^`]+)`/);
      if (alternate) values.push(alternate[1]);
    }
    if (!hasBackticked) {
      const plain = line.match(/\bNext(?:\s+skill)?:\s*(.+)$/);
      if (plain) values.push(plain[1]);
    }
    if (values.length === 0) continue;
    const capture = values.join(' ');
    if (/\||\bor\b|\bif\b/.test(capture)) conditional = true;
    const found = [...capture.matchAll(/\bpure-[a-z]+\b/g)]
      .map((item) => item[0])
      .filter((candidate) => allIds.has(candidate));
    for (const candidate of found) {
      if (!nextSkills.includes(candidate)) nextSkills.push(candidate);
      if (!firstMatchLine) firstMatchLine = index + 1;
    }
  }

  if (id === 'pure-flow') {
    const routing = findHeading(headings, 'Step 2 — classify and route', id);
    const routeIds: string[] = [];
    for (let index = routing.line; index < lines.length; index += 1) {
      const line = lines[index];
      if (line.startsWith('## ')) break;
      if (!line.startsWith('|')) continue;
      const cells = line.split('|').map((cell) => cell.trim());
      if (cells.length < 4) continue;
      for (const item of cells[2].matchAll(/\bpure-[a-z]+\b/g)) {
        if (allIds.has(item[0]) && !routeIds.includes(item[0])) routeIds.push(item[0]);
      }
    }
    return {
      nextSkills: routeIds,
      routeDependent: true,
      nextConditional: true,
      nextSourceUrl: upstreamUrl(`skills/${id}/SKILL.md`, routing.line),
    };
  }

  if (nextSkills.length > 0) {
    return {
      nextSkills,
      routeDependent: false,
      nextConditional: conditional || nextSkills.length > 1,
      nextSourceUrl: upstreamUrl(`skills/${id}/SKILL.md`, firstMatchLine),
    };
  }

  const handoff = headings.find((heading) => heading.text === 'Handoff');
  const fallbackLine = handoff?.line;
  return {
    nextSkills: [],
    routeDependent: false,
    nextConditional: false,
    nextSourceUrl: upstreamUrl(`skills/${id}/SKILL.md`, fallbackLine),
  };
}

export function loadSkills(): Skill[] {
  const skillsDir = path.join(UPSTREAM_ROOT, 'skills');
  if (!existsSync(skillsDir)) {
    throw new Error(
      `Upstream skills directory missing at ${skillsDir}; initialize the submodule (git submodule update --init)`,
    );
  }
  const ids = readdirSync(skillsDir, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() && existsSync(path.join(skillsDir, entry.name, 'SKILL.md')),
    )
    .map((entry) => entry.name)
    .sort();
  const idSet = new Set(ids);
  const prompts = extractScenarioPrompts();

  if (Object.keys(SKILL_SUMMARIES).some((id) => !idSet.has(id))) {
    throw new Error('Skill summaries contain an id that is not in upstream/pure-skills');
  }

  return ids.map((id) => {
    const source = readUpstream(`skills/${id}/SKILL.md`);
    const frontmatter = parseFrontmatter(source, id);
    const headings = parseHeadings(source);
    const titleHeading = headings.find((heading) => heading.level === 1);
    if (!titleHeading) throw new Error(`Skill ${id}: missing H1 title`);
    const summary = SKILL_SUMMARIES[id];
    if (!summary) throw new Error(`Skill ${id}: missing editorial summary`);
    const solvesHeading = findHeading(headings, summary.solvesSourceHeading, id);
    const whenNotHeading = findHeading(headings, summary.whenNotSourceHeading, id);
    const scenario = prompts.get(id);
    if (!scenario) throw new Error(`Skill ${id}: missing scenario prompt`);
    const coreHeading = headings.find(
      (heading) => heading.text === 'Core principle' || heading.text === 'Core principles',
    );
    if (!coreHeading) throw new Error(`Skill ${id}: missing core principle heading`);
    const corePrinciple = sectionBody(source, headings, coreHeading.text, id);
    const paths = extractPaths(source, id, headings);
    if (paths.length === 0) throw new Error(`Skill ${id}: no path references extracted`);
    const next = extractNextSkills(source, id, headings, idSet);

    return {
      id,
      name: frontmatter.name ?? '',
      description: frontmatter.description ?? '',
      license: frontmatter.license ?? '',
      compatibility: frontmatter.compatibility ?? '',
      version: frontmatter['metadata.version'] ?? '',
      author: frontmatter['metadata.author'] ?? '',
      title: titleHeading.text,
      corePrinciple,
      sourceUrl: upstreamUrl(`skills/${id}/SKILL.md`),
      solves: summary.solves,
      solvesSourceUrl: upstreamUrl(`skills/${id}/SKILL.md`, solvesHeading.line),
      whenNot: summary.whenNot,
      whenNotSourceUrl: upstreamUrl(`skills/${id}/SKILL.md`, whenNotHeading.line),
      scenarioNumber: scenario.number,
      scenarioTitle: scenario.title,
      scenarioPrompt: scenario.prompt,
      scenarioSourceUrl: scenario.sourceUrl,
      paths,
      nextSkills: next.nextSkills,
      routeDependent: next.routeDependent,
      nextConditional: next.nextConditional,
      nextSourceUrl: next.nextSourceUrl,
    };
  });
}

export function skillStaticPaths(): Array<{
  params: { id: string };
  props: { skill: Skill };
}> {
  return loadSkills().map((skill) => ({
    params: { id: skill.id },
    props: { skill },
  }));
}

export function getSkillGroups(): SkillGroup[] {
  const raw = JSON.parse(readUpstream('skills.sh.json')) as {
    groupings?: Array<{ title?: string; description?: string; skills?: string[] }>;
  };
  if (!Array.isArray(raw.groupings)) {
    throw new Error('skills.sh.json: missing groupings array');
  }
  return raw.groupings.map((group, index) => {
    if (!group.title || !Array.isArray(group.skills)) {
      throw new Error(`skills.sh.json: invalid grouping at index ${index}`);
    }
    return {
      title: group.title,
      description: group.description ?? '',
      skills: group.skills,
    };
  });
}
