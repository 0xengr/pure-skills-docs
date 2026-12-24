import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE_URL = 'https://pure-skills.vercel.app';

export function validateHtml(html, fileLabel = 'page') {
  const errors = [];
  const add = (message) => errors.push(`${fileLabel}: ${message}`);

  if (!/<title>\s*[^<]+\s*<\/title>/i.test(html)) add('missing <title>');
  if (
    !/<meta\b(?=[^>]*\bname=["']description["'])(?=[^>]*\bcontent=["'][^"']+["'])[^>]*>/i.test(
      html,
    )
  ) {
    add('missing meta description');
  }
  if (!/<h1\b[^>]*>/i.test(html)) add('missing <h1>');
  if (!/class="theme-control"/.test(html)) add('missing theme-control');

  if (/<script\b[^>]*\bsrc=["']https?:\/\//i.test(html)) add('external script found');
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    const rel = tag.match(/\brel=["']([^"']+)["']/i)?.[1] ?? '';
    const href = tag.match(/\bhref=["']([^"']+)["']/i)?.[1] ?? '';
    if (
      /(?:^|\s)(?:stylesheet|preload|preconnect|dns-prefetch|modulepreload|prefetch|icon)(?:\s|$)/i.test(
        rel,
      ) &&
      /^https?:\/\//i.test(href)
    ) {
      add('external link asset found');
      break;
    }
  }
  if (/<img\b[^>]*\bsrc=["']https?:\/\//i.test(html)) add('external image found');
  if (/<iframe\b/i.test(html)) add('iframe found');
  if (/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(html)) add('remote font found');

  return errors;
}

export function findBrokenInternalLinks(html, exists) {
  const errors = [];
  const matches = html.matchAll(/\b(?:href|src)="([^"]+)"/g);
  for (const match of matches) {
    const raw = match[1].replace(/&amp;/g, '&');
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(raw)) continue;
    if (!raw.startsWith('/')) continue;
    const pathname = raw.split(/[?#]/)[0];
    if (!pathname || pathname === '/') {
      if (!exists('/')) errors.push(`broken internal link: ${raw}`);
      continue;
    }
    if (!exists(pathname)) errors.push(`broken internal link: ${raw}`);
  }
  return errors;
}

function walkHtmlFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walkHtmlFiles(full));
    else if (entry.isFile() && entry.name.endsWith('.html')) files.push(full);
  }
  return files;
}

function htmlToText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

export function collectDistErrors(distDir) {
  const errors = [];
  if (!existsSync(distDir)) return [`dist directory not found: ${distDir}`];

  const upstreamSkills = path.join(process.cwd(), 'upstream/pure-skills/skills');
  const skillIds = readdirSync(upstreamSkills, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() &&
        existsSync(path.join(upstreamSkills, entry.name, 'SKILL.md')),
    )
    .map((entry) => entry.name)
    .sort();

  const expectedPages = [
    'index.html',
    'install/index.html',
    'quickstart/index.html',
    'workflow/index.html',
    'example/index.html',
    '404.html',
    ...skillIds.map((id) => `skills/${id}/index.html`),
  ];
  for (const relative of expectedPages) {
    if (!existsSync(path.join(distDir, relative))) errors.push(`missing built page: ${relative}`);
  }
  for (const relative of ['robots.txt', 'sitemap-index.xml']) {
    if (!existsSync(path.join(distDir, relative))) errors.push(`missing built file: ${relative}`);
  }

  const htmlFiles = walkHtmlFiles(distDir);
  const existsInDist = (pathname) => {
    let decoded;
    try {
      decoded = decodeURIComponent(pathname);
    } catch {
      decoded = pathname;
    }
    const clean = decoded.replace(/^\/+/, '');
    const base = path.join(distDir, clean);
    if (!base.startsWith(path.resolve(distDir))) return false;
    if (decoded.endsWith('/')) return existsSync(path.join(base, 'index.html'));
    if (path.extname(decoded)) {
      return existsSync(base) && statSync(base).isFile();
    }
    return (
      existsSync(path.join(base, 'index.html')) ||
      (existsSync(base) && statSync(base).isFile())
    );
  };

  for (const file of htmlFiles) {
    const html = readFileSync(file, 'utf8');
    const label = path.relative(distDir, file);
    errors.push(...validateHtml(html, label));
    errors.push(
      ...findBrokenInternalLinks(html, existsInDist).map((error) => `${label}: ${error}`),
    );
  }

  const text = (relative) => htmlToText(readFileSync(path.join(distDir, relative), 'utf8'));
  const requiredText = [
    ['index.html', 'Three doors, four gates'],
    ['install/index.html', '0xengr/pure-skills'],
    ['quickstart/index.html', 'stops for plan approval'],
    ['workflow/index.html', 'Small-task shortcut'],
    ['example/index.html', 'Illustrative finished ship record'],
  ];
  for (const [relative, fragment] of requiredText) {
    if (existsSync(path.join(distDir, relative)) && !text(relative).includes(fragment)) {
      errors.push(`${relative}: missing expected content fragment: ${fragment}`);
    }
  }
  for (const id of skillIds) {
    const relative = `skills/${id}/index.html`;
    if (!existsSync(path.join(distDir, relative))) continue;
    const pageText = text(relative);
    for (const heading of [
      'What it solves',
      'When to use it',
      'When not to use it',
      'Example prompt',
      'Files it reads and writes',
      'Next skill',
    ]) {
      if (!pageText.includes(heading)) {
        errors.push(`${relative}: missing skill block: ${heading}`);
      }
    }
  }

  if (existsSync(path.join(distDir, 'robots.txt'))) {
    const robots = readFileSync(path.join(distDir, 'robots.txt'), 'utf8');
    if (!robots.includes(`Sitemap: ${SITE_URL}/sitemap-index.xml`)) {
      errors.push('robots.txt: missing pinned sitemap URL');
    }
  }
  const sitemapFiles = readdirSync(distDir).filter((name) => /^sitemap.*\.xml$/.test(name));
  if (sitemapFiles.length === 0) errors.push('missing sitemap xml');
  const sitemapContent = sitemapFiles
    .map((name) => readFileSync(path.join(distDir, name), 'utf8'))
    .join('\n');
  for (const route of ['/', '/install/', '/quickstart/', '/workflow/', '/example/']) {
    if (!sitemapContent.includes(`${SITE_URL}${route}<`)) {
      errors.push(`sitemap: missing ${route}`);
    }
  }
  for (const id of skillIds) {
    if (!sitemapContent.includes(`${SITE_URL}/skills/${id}/<`)) {
      errors.push(`sitemap: missing /skills/${id}/`);
    }
  }

  return errors;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const distDir = path.resolve(process.cwd(), 'dist');
  const errors = collectDistErrors(distDir);
  if (errors.length > 0) {
    console.error(`Dist check failed (${errors.length}):`);
    for (const error of errors) console.error(`- ${error}`);
    process.exitCode = 1;
  } else {
    const count = walkHtmlFiles(distDir).length;
    console.log(`Dist check passed: ${count} HTML files verified.`);
  }
}
