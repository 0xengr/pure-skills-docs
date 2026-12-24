import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  collectDistErrors,
  findBrokenInternalLinks,
  validateHtml,
} from '../scripts/check-dist.mjs';

const validHtml = `<!doctype html><html><head>
<title>Page</title>
<meta name="description" content="A page">
<link rel="stylesheet" href="/_astro/site.css">
<script type="module" src="/_astro/site.js"></script>
</head><body>
<div class="theme-control"></div>
<h1>Heading</h1>
<a href="/skills/pure-flow/">Flow</a>
<a href="/favicon.svg">Icon</a>
<a href="https://example.com">External</a>
<a href="#main">Skip</a>
</body></html>`;

test('validateHtml accepts a complete local document', () => {
  assert.deepEqual(validateHtml(validHtml, 'index.html'), []);
});

test('validateHtml reports missing metadata, h1, and theme control', () => {
  const errors = validateHtml('<html><head></head><body><p>Bare</p></body></html>', 'bare.html');
  assert.ok(errors.some((error: string) => /title/i.test(error)));
  assert.ok(errors.some((error: string) => /description/i.test(error)));
  assert.ok(errors.some((error: string) => /h1/i.test(error)));
  assert.ok(errors.some((error: string) => /theme-control/.test(error)));
});

test('validateHtml rejects external runtime assets and iframes', () => {
  const html = validHtml
    .replace('</head>', '<script src="https://cdn.example.com/x.js"></script><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=X"></head>')
    .replace('</body>', '<img src="https://cdn.example.com/a.png" alt="x"><iframe src="/embed/"></iframe></body>');
  const errors = validateHtml(html, 'external.html');
  assert.ok(errors.some((error: string) => /external script/i.test(error)));
  assert.ok(errors.some((error: string) => /external link/i.test(error)));
  assert.ok(errors.some((error: string) => /external image/i.test(error)));
  assert.ok(errors.some((error: string) => /iframe/i.test(error)));
});

test('findBrokenInternalLinks resolves local targets and ignores external links', () => {
  const files = new Set(['/skills/pure-flow/', '/favicon.svg', '/_astro/site.css', '/_astro/site.js']);
  const exists = (target: string) => files.has(target);
  assert.deepEqual(findBrokenInternalLinks(validHtml, exists), []);
  const broken = validHtml.replace('/skills/pure-flow/', '/skills/missing/');
  const errors = findBrokenInternalLinks(broken, exists);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /\/skills\/missing\//);
});


const SITE_URL = 'https://pure-skills.vercel.app';
const skillIds = readdirSync('upstream/pure-skills/skills', { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

function fixtureHtml(body: string) {
  return `<!doctype html><html><head><title>Fixture</title><meta name="description" content="Fixture page"><link rel="stylesheet" href="/_astro/site.css"></head><body><div class="theme-control"></div>${body}</body></html>`;
}

function skillBody() {
  return `<h1>Skill</h1><h2>What it solves</h2><h2>When to use it</h2><h2>When not to use it</h2><h2>Example prompt</h2><h2>Files it reads and writes</h2><h2>Next skill</h2>`;
}

function makeDistFixture(mutator?: (dir: string) => void) {
  const dir = mkdtempSync(path.join(tmpdir(), 'pure-skills-dist-'));
  const write = (relative: string, content: string) => {
    const full = path.join(dir, relative);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, content);
  };
  write('index.html', fixtureHtml('<h1>Pure Skills</h1><p>pure-flow</p>'));
  write('install/index.html', fixtureHtml('<h1>Install</h1><p>0xengr/pure-skills</p>'));
  write('quickstart/index.html', fixtureHtml('<h1>Quickstart</h1><p>stops for plan approval</p>'));
  write('workflow/index.html', fixtureHtml('<h1>Workflow</h1><p>Small-task shortcut</p>'));
  write('example/index.html', fixtureHtml('<h1>Example</h1><p>Illustrative finished ship record</p>'));
  write('404.html', fixtureHtml('<h1>Not found</h1>'));
  for (const id of skillIds) {
    write(`skills/${id}/index.html`, fixtureHtml(skillBody()));
  }
  write('_astro/site.css', 'body{}');
  write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap-index.xml\n`);
  const urls = ['/', '/install/', '/quickstart/', '/workflow/', '/example/', ...skillIds.map((id) => `/skills/${id}/`)];
  write('sitemap-0.xml', `<urlset>${urls.map((url) => `<url><loc>${SITE_URL}${url}</loc></url>`).join('')}</urlset>`);
  write('sitemap-index.xml', '<sitemapindex></sitemapindex>');
  mutator?.(dir);
  try {
    return { dir, errors: collectDistErrors(dir) };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('collectDistErrors accepts a complete dist fixture', () => {
  const { errors } = makeDistFixture();
  assert.deepEqual(errors, []);
});

test('collectDistErrors reports missing routes, metadata, and sitemap entries', () => {
  const missingRoute = makeDistFixture((dir) => rmSync(path.join(dir, 'skills/pure-flow/index.html')));
  assert.ok(missingRoute.errors.some((error: string) => error.includes('missing built page: skills/pure-flow/index.html')));

  const missingMeta = makeDistFixture((dir) => {
    const file = path.join(dir, 'example/index.html');
    writeFileSync(file, readFileSync(file, 'utf8').replace(/<title>[^<]*<\/title>/, ''));
  });
  assert.ok(missingMeta.errors.some((error: string) => error.includes('missing <title>')));

  const sitemapGap = makeDistFixture((dir) => {
    const file = path.join(dir, 'sitemap-0.xml');
    writeFileSync(file, readFileSync(file, 'utf8').replace(`${SITE_URL}/install/`, `${SITE_URL}/other/`));
  });
  assert.ok(sitemapGap.errors.some((error: string) => error.includes('sitemap: missing /install/')));

  const missingRobots = makeDistFixture((dir) => rmSync(path.join(dir, 'robots.txt')));
  assert.ok(missingRobots.errors.some((error: string) => error.includes('missing built file: robots.txt')));
});
