import { readFileSync } from 'node:fs';
import path from 'node:path';
import { UPSTREAM_ROOT, upstreamUrl } from './skills.ts';

export interface Door {
  title: string;
  description: string;
  steps: string[];
  sourceUrl: string;
}

export interface Gate {
  title: string;
  description: string;
  sourceUrl: string;
}

export interface RoutingRow {
  situation: string;
  routeText: string;
  skillIds: string[];
  sourceUrl: string;
}

export interface Workflow {
  doors: Door[];
  gates: Gate[];
  shortcut: {
    intro: string;
    rules: string[];
    after: string;
    sourceUrl: string;
    readmeNote: string;
    readmeSourceUrl: string;
  };
  routingRows: RoutingRow[];
  routingSourceUrl: string;
  explorerUrl: string;
  design: {
    lifecycle: string;
    sourceUrl: string;
  };
}

function plain(text: string): string {
  return text.replace(/`/g, '').replace(/\*\*/g, '').trim();
}

function read(rel: string): string {
  return readFileSync(path.join(UPSTREAM_ROOT, rel), 'utf8');
}

function numberedListAfter(
  lines: string[],
  marker: string,
): Array<{ title: string; description: string; line: number }> {
  const markerIndex = lines.findIndex((line) => line.includes(marker));
  if (markerIndex < 0) throw new Error(`README: marker not found: ${marker}`);
  const items: Array<{ title: string; description: string; line: number }> = [];
  for (let index = markerIndex + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line.trim()) {
      if (items.length > 0) break;
      continue;
    }
    const match = line.match(/^\d+\.\s+\*\*(.+?)\*\*\s+—\s+(.+)$/);
    if (!match) break;
    items.push({
      title: match[1].trim(),
      description: match[2].trim(),
      line: index + 1,
    });
  }
  if (items.length === 0) throw new Error(`README: no numbered items after ${marker}`);
  return items;
}

function loadReadmeModel(): {
  doorItems: Array<{ title: string; description: string; line: number }>;
  gateItems: Array<{ title: string; description: string; line: number }>;
  shortcutNote: string;
  shortcutLine: number;
} {
  const lines = read('README.md').split('\n');
  const doorItems = numberedListAfter(lines, '**Three doors:**');
  const gateItems = numberedListAfter(lines, '**Four gates:**');
  const shortcutIndex = lines.findIndex((line) =>
    line.startsWith('A small-task shortcut exists:'),
  );
  if (shortcutIndex < 0) throw new Error('README: missing small-task shortcut note');
  return {
    doorItems,
    gateItems,
    shortcutNote: lines[shortcutIndex]
      .replace(/^A small-task shortcut exists:\s*/, '')
      .trim(),
    shortcutLine: shortcutIndex + 1,
  };
}

function parseRoutingSections(): Map<
  string,
  { headingLine: number; lines: string[] }
> {
  const lines = read('skills/pure-flow/references/routing.md').split('\n');
  const sections = new Map<string, { headingLine: number; lines: string[] }>();
  let current: { headingLine: number; lines: string[] } | null = null;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const heading = line.match(/^##\s+(.+)$/);
    if (heading) {
      current = { headingLine: index + 1, lines: [] };
      sections.set(heading[1].trim(), current);
      continue;
    }
    if (current) current.lines.push(line);
  }
  return sections;
}

function loadRoutingRows(): RoutingRow[] {
  const lines = read('skills/pure-flow/SKILL.md').split('\n');
  const start = lines.findIndex((line) => line === '## Step 2 — classify and route');
  if (start < 0) throw new Error('pure-flow: Step 2 heading not found');
  const rows: RoutingRow[] = [];
  for (let index = start + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (line.startsWith('## ')) break;
    if (!line.startsWith('|')) continue;
    if (/^\|\s*-+/.test(line)) continue;
    const cells = line.split('|').map((cell) => cell.trim());
    if (cells.length < 4 || cells[1] === 'Situation') continue;
    const routeText = cells[2];
    if (!routeText) continue;
    rows.push({
      situation: cells[1],
      routeText,
      skillIds: [...new Set([...routeText.matchAll(/\bpure-[a-z]+\b/g)].map((m) => m[0]))],
      sourceUrl: upstreamUrl('skills/pure-flow/SKILL.md', index + 1),
    });
  }
  if (rows.length === 0) throw new Error('pure-flow: no routing rows found');
  return rows;
}

function loadShortcut(): Workflow['shortcut'] {
  const lines = read('skills/pure-flow/SKILL.md').split('\n');
  const start = lines.findIndex((line) => line === '## Step 3 — small-task shortcut');
  if (start < 0) throw new Error('pure-flow: Step 3 heading not found');
  const introLines: string[] = [];
  const rules: string[] = [];
  const afterLines: string[] = [];
  for (let index = start + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (line.startsWith('## ')) break;
    if (!line.trim()) continue;
    const bullet = line.match(/^- (.+)$/);
    if (bullet) {
      rules.push(plain(bullet[1]));
    } else if (rules.length === 0) {
      introLines.push(plain(line));
    } else {
      afterLines.push(plain(line));
    }
  }
  if (rules.length === 0) throw new Error('pure-flow: no shortcut rules found');
  const readme = loadReadmeModel();
  return {
    intro: introLines.join(' '),
    rules,
    after: afterLines.join(' '),
    sourceUrl: upstreamUrl('skills/pure-flow/SKILL.md', start + 1),
    readmeNote: readme.shortcutNote,
    readmeSourceUrl: upstreamUrl('README.md', readme.shortcutLine),
  };
}

function loadDesignLifecycle(): Workflow['design'] {
  const lines = read('docs/design.md').split('\n');
  const start = lines.findIndex((line) => line === '## Lifecycle');
  if (start < 0) throw new Error('docs/design.md: missing Lifecycle heading');
  const fenceStart = lines.findIndex(
    (line, index) => index > start && line.startsWith('```'),
  );
  if (fenceStart < 0) throw new Error('docs/design.md: missing lifecycle diagram');
  let fenceEnd = fenceStart + 1;
  while (fenceEnd < lines.length && !lines[fenceEnd].startsWith('```')) fenceEnd += 1;
  if (fenceEnd >= lines.length) throw new Error('docs/design.md: unterminated lifecycle diagram');
  const lifecycle = lines.slice(fenceStart + 1, fenceEnd).join('\n').trim();
  if (!lifecycle) throw new Error('docs/design.md: empty lifecycle diagram');
  return {
    lifecycle,
    sourceUrl: upstreamUrl('docs/design.md', start + 1),
  };
}

export function loadWorkflow(): Workflow {
  const readme = loadReadmeModel();
  const routingSections = parseRoutingSections();

  const doors: Door[] = readme.doorItems.map((item) => {
    const sectionEntry = [...routingSections.entries()].find(([title]) =>
      title.toLowerCase().includes(item.title.toLowerCase()),
    );
    if (!sectionEntry) {
      throw new Error(`Routing rules: no section for door ${item.title}`);
    }
    const [sectionTitle, section] = sectionEntry;
    const steps: string[] = [];
    for (const line of section.lines) {
      if (!/^\d+\./.test(line)) continue;
      for (const match of line.matchAll(/\bpure-[a-z]+\b/g)) {
        if (!steps.includes(match[0])) steps.push(match[0]);
      }
    }
    if (steps.length === 0) {
      throw new Error(`Routing rules: no skill steps in section ${sectionTitle}`);
    }
    return {
      title: item.title,
      description: item.description,
      steps,
      sourceUrl: upstreamUrl(
        'skills/pure-flow/references/routing.md',
        section.headingLine,
      ),
    };
  });

  const gates: Gate[] = readme.gateItems.map((item) => ({
    title: item.title,
    description: item.description,
    sourceUrl: upstreamUrl('README.md', item.line),
  }));

  return {
    doors,
    gates,
    shortcut: loadShortcut(),
    routingRows: loadRoutingRows(),
    routingSourceUrl: upstreamUrl('skills/pure-flow/SKILL.md'),
    explorerUrl: upstreamUrl('docs/workflow.html'),
    design: loadDesignLifecycle(),
  };
}
