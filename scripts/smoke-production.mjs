import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

const base = (process.argv[2] ?? process.env.SMOKE_BASE_URL ?? 'https://pure-skills.vercel.app').replace(/\/+$/, '');
const upstreamRoot = path.join(process.cwd(), 'upstream/pure-skills');
const skillIds = readdirSync(path.join(upstreamRoot, 'skills'), { withFileTypes: true })
  .filter(
    (entry) =>
      entry.isDirectory() &&
      existsSync(path.join(upstreamRoot, 'skills', entry.name, 'SKILL.md')),
  )
  .map((entry) => entry.name)
  .sort();
const commit = execFileSync('git', ['-C', upstreamRoot, 'rev-parse', 'HEAD'], {
  encoding: 'utf8',
}).trim();

const errors = [];
const fetchText = async (route, expectedStatus, label) => {
  const url = `${base}${route}`;
  let response;
  try {
    response = await fetch(url, { redirect: 'follow' });
  } catch (error) {
    errors.push(`${label}: request failed for ${url}: ${String(error)}`);
    return '';
  }
  const text = await response.text();
  if (response.status !== expectedStatus) {
    errors.push(`${label}: expected ${expectedStatus}, got ${response.status} for ${url}`);
  }
  return text;
};

const markers = [
  ['/', ['pure-flow', '/skills/pure-forge/']],
  ['/install/', ['0xengr/pure-skills', 'data-language="bash"']],
  ['/quickstart/', ['stops for plan approval', 'You: Build a URL shortener API in this empty directory.']],
  ['/workflow/', ['Small-task shortcut', 'interactive explorer']],
  ['/example/', ['Illustrative finished ship record', 'Ship decision: GO']],
];
for (const [route, expected] of markers) {
  const text = await fetchText(route, 200, route);
  for (const fragment of expected) {
    if (!text.includes(fragment)) errors.push(`${route}: missing content fragment: ${fragment}`);
  }
}

for (const id of skillIds) {
  const route = `/skills/${id}/`;
  const text = await fetchText(route, 200, route);
  for (const heading of [
    'What it solves',
    'When to use it',
    'When not to use it',
    'Example prompt',
    'Files it reads and writes',
    'Next skill',
  ]) {
    if (!text.includes(heading)) errors.push(`${route}: missing skill block: ${heading}`);
  }
  const source = `https://github.com/0xengr/pure-skills/blob/${commit}/skills/${id}/SKILL.md`;
  if (!text.includes(source)) errors.push(`${route}: missing pinned source URL ${source}`);
  if (text.includes('blob/9681a90') && !text.includes(source)) {
    errors.push(`${route}: stale pinned source URL`);
  }
}

const robots = await fetchText('/robots.txt', 200, 'robots.txt');
if (!robots.includes('Sitemap: https://pure-skills.vercel.app/sitemap-index.xml')) {
  errors.push('robots.txt: missing production sitemap URL');
}
const sitemapIndex = await fetchText('/sitemap-index.xml', 200, 'sitemap-index.xml');
if (!sitemapIndex.includes('sitemap')) errors.push('sitemap-index.xml: missing sitemap entries');
const sitemap = await fetchText('/sitemap-0.xml', 200, 'sitemap-0.xml');
for (const route of ['/', '/install/', '/quickstart/', '/workflow/', '/example/', ...skillIds.map((id) => `/skills/${id}/`)]) {
  if (!sitemap.includes(`https://pure-skills.vercel.app${route}</loc>`)) {
    errors.push(`sitemap-0.xml: missing ${route}`);
  }
}
const notFound = await fetchText('/this-page-does-not-exist/', 404, '404');
if (!notFound.includes('Page not found')) errors.push('404: missing custom not-found content');

if (errors.length > 0) {
  console.error(`Production smoke check failed (${errors.length}):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(
    `Production smoke check passed: ${markers.length + skillIds.length + 5} checks against ${base} (pinned ${commit.slice(0, 7)}).`,
  );
}
