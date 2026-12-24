import { readFileSync } from 'node:fs';
import path from 'node:path';
import { UPSTREAM_ROOT, upstreamUrl } from './skills.ts';

export interface GuideEntry {
  id: string;
  title: string;
  markdown: string;
  sourceUrl: string;
}

interface Section {
  heading: string;
  headingLine: number;
  body: string;
  bodyStartLine: number;
  lines: string[];
}

function read(rel: string): string {
  return readFileSync(path.join(UPSTREAM_ROOT, rel), 'utf8');
}

function sectionAt(file: string, headingPrefix: string, level: number): Section {
  const lines = read(file).split('\n');
  const marker = `${'#'.repeat(level)} ${headingPrefix}`;
  const start = lines.findIndex((line) => line === marker);
  if (start < 0) throw new Error(`${file}: heading not found: ${marker}`);
  const heading = lines[start].slice(level + 1).trim();
  let end = lines.length;
  let inFence = false;
  for (let index = start + 1; index < lines.length; index += 1) {
    if (/^\s*```/.test(lines[index])) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = lines[index].match(/^(#{1,6})\s/);
    if (match && match[1].length <= level) {
      end = index;
      break;
    }
  }
  const bodyLines = lines.slice(start + 1, end);
  let firstContent = 0;
  while (firstContent < bodyLines.length && bodyLines[firstContent].trim() === '') {
    firstContent += 1;
  }
  let lastContent = bodyLines.length - 1;
  while (lastContent >= firstContent && bodyLines[lastContent].trim() === '') {
    lastContent -= 1;
  }
  return {
    heading,
    headingLine: start + 1,
    body: bodyLines.slice(firstContent, lastContent + 1).join('\n'),
    bodyStartLine: start + 1 + firstContent + 1,
    lines: bodyLines.slice(firstContent, lastContent + 1),
  };
}

function rewriteRelativeLinks(markdown: string, baseDir: string): string {
  return markdown.replace(/(?<!!)\[([^\]]+)\]\(([^)]+)\)/g, (full, label, target: string) => {
    if (/^(https?:|mailto:|#|\/)/.test(target)) return full;
    const [rawPath, hash] = target.split('#');
    const clean = rawPath.replace(/^\.\//, '');
    const resolved = baseDir ? path.posix.join(baseDir, clean) : clean;
    const url = upstreamUrl(resolved) + (hash ? `#${hash}` : '');
    return `[${label}](${url})`;
  });
}

function installEntries(): GuideEntry[] {
  const agentSection = sectionAt('README.md', 'Let your agent set it up', 2);
  const manualSection = sectionAt('README.md', 'Install manually', 2);

  const agentSetupPath = 'docs/agent-setup.md';
  const agentSetup = read(agentSetupPath).split('\n');
  const promptMarker = agentSetup.findIndex((line) => line.trim() === 'User prompt to start:');
  if (promptMarker < 0) throw new Error(`${agentSetupPath}: missing setup prompt`);
  const promptLines: string[] = [];
  let promptLine = 0;
  for (let index = promptMarker + 1; index < agentSetup.length; index += 1) {
    const line = agentSetup[index];
    if (!line.trim() && promptLines.length === 0) continue;
    if (!line.startsWith('>')) break;
    if (!promptLine) promptLine = index + 1;
    promptLines.push(line);
  }
  if (promptLines.length === 0) throw new Error(`${agentSetupPath}: empty setup prompt`);

  return [
    {
      id: 'install-agent',
      title: agentSection.heading,
      markdown: rewriteRelativeLinks(agentSection.body, ''),
      sourceUrl: upstreamUrl('README.md', agentSection.headingLine),
    },
    {
      id: 'install-manual',
      title: manualSection.heading,
      markdown: rewriteRelativeLinks(manualSection.body, ''),
      sourceUrl: upstreamUrl('README.md', manualSection.headingLine),
    },
    {
      id: 'install-setup-guide',
      title: 'Agent setup guide prompt',
      markdown: promptLines.join('\n'),
      sourceUrl: upstreamUrl(agentSetupPath, promptLine),
    },
  ];
}

function quickstartEntries(): GuideEntry[] {
  const routerSection = sectionAt('README.md', 'How the router works', 2);
  const exampleHeading = '### 1. Greenfield: empty directory → production via the router';
  const example = sectionAt('README.md', exampleHeading.slice(4), 3);
  const readmeLines = read('README.md').split('\n');

  const fenceStart = example.lines.findIndex((line) => line.startsWith('```'));
  if (fenceStart < 0) throw new Error('README greenfield example: missing task code block');
  let fenceEnd = fenceStart + 1;
  while (fenceEnd < example.lines.length && !example.lines[fenceEnd].startsWith('```')) {
    fenceEnd += 1;
  }
  if (fenceEnd >= example.lines.length) {
    throw new Error('README greenfield example: unterminated task code block');
  }
  const taskMarkdown = example.lines.slice(fenceStart, fenceEnd + 1).join('\n');
  const taskLine = example.bodyStartLine + fenceStart;

  const stepLines: string[] = [];
  let firstStepLine = 0;
  for (let index = 0; index < example.lines.length; index += 1) {
    const line = example.lines[index];
    if (/^\d+\.\s/.test(line)) {
      stepLines.push(line);
      if (!firstStepLine) firstStepLine = example.bodyStartLine + index;
    }
  }
  if (stepLines.length === 0) throw new Error('README greenfield example: no numbered steps');

  // Sanity check the source offsets used for the first step.
  if (!readmeLines[firstStepLine - 1]?.match(/^1\.\s/)) {
    throw new Error('README greenfield example: step line offset mismatch');
  }

  return [
    {
      id: 'quickstart-router',
      title: 'Three ways to start',
      markdown: rewriteRelativeLinks(routerSection.body, ''),
      sourceUrl: upstreamUrl('README.md', routerSection.headingLine),
    },
    {
      id: 'quickstart-task',
      title: 'Give it a task',
      markdown: taskMarkdown,
      sourceUrl: upstreamUrl('README.md', taskLine),
    },
    {
      id: 'quickstart-steps',
      title: 'What happens next',
      markdown: stepLines.join('\n'),
      sourceUrl: upstreamUrl('README.md', firstStepLine),
    },
  ];
}

function exampleEntries(): GuideEntry[] {
  const example = sectionAt(
    'README.md',
    '1. Greenfield: empty directory → production via the router',
    3,
  );
  return [
    {
      id: 'example-greenfield',
      title: example.heading,
      markdown: rewriteRelativeLinks(example.body, ''),
      sourceUrl: upstreamUrl('README.md', example.headingLine),
    },
  ];
}

export interface ExampleLink {
  title: string;
  sourceUrl: string;
}

export function loadOtherExampleLinks(): ExampleLink[] {
  const lines = read('README.md').split('\n');
  const start = lines.findIndex((line) => line === '## Worked examples');
  if (start < 0) throw new Error('README: missing Worked examples section');
  const links: ExampleLink[] = [];
  for (let index = start + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (line.startsWith('## ')) break;
    const heading = line.match(/^### (.+)$/);
    if (heading && !heading[1].startsWith('1. ')) {
      links.push({
        title: heading[1].trim(),
        sourceUrl: upstreamUrl('README.md', index + 1),
      });
    }
  }
  if (links.length === 0) throw new Error('README: no other worked examples found');
  return links;
}

export function loadReadmeIntro(): { lead: string; sourceUrl: string } {
  const lines = read('README.md').split('\n');
  const heading = lines.findIndex((line) => line.startsWith('# '));
  if (heading < 0) throw new Error('README: missing H1');
  const start = lines.findIndex((line, index) => index > heading && line.trim() !== '');
  if (start < 0) throw new Error('README: missing intro paragraph');
  const paragraph: string[] = [];
  for (let index = start; index < lines.length; index += 1) {
    if (!lines[index].trim()) break;
    paragraph.push(lines[index].trim());
  }
  return {
    lead: paragraph.join(' '),
    sourceUrl: upstreamUrl('README.md', start + 1),
  };
}

export function loadGuideEntries(): GuideEntry[] {
  return [...installEntries(), ...quickstartEntries(), ...exampleEntries()];
}
