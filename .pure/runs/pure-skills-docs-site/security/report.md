# Security report: diff (pure-skills-docs-site)

Verdict: PASS
Gate: pass
Commit: 41e49c4ccd01d42023b11db71ed119ea42638765
Base: 4b825dc642cb6eb9a060e54bf8d69288fbee4904

## Scope

Read-only security diff review of the complete static documentation site from the empty tree to HEAD, including build-time upstream content reads, rendered Markdown/link rewriting, client theme scripting, dependencies/config, CI, build checker, and Vercel deployment assumptions. Owner context: `docs/SECURITY.md` (Status: approved 2026-12-25).

## Findings

### Confirmed

None.

### Needs validation

None. NV-1 is resolved by explicit owner confirmation on 2026-12-25 of control of Vercel project `pure-skills` and `https://pure-skills.vercel.app`, plus approval to deploy.

### Rejected

- **NV-1 — Vercel production project/domain ownership** (`rejected` after owner confirmation): owner confirmed control of Vercel project `pure-skills` and `https://pure-skills.vercel.app` and approved production deployment on 2026-12-25. Evidence: `docs/SECURITY.md` approved assumptions, `astro.config.mjs:9`, `src/pages/robots.txt.ts:3-5`, `scripts/check-dist.mjs:5`, `src/layouts/BaseLayout.astro:22-24`.
- **R-1 — Markdown raw HTML/unsafe URL injection** (`rejected`): default Markdown rendering permits raw HTML, but pinned upstream fragments contain no raw HTML or unsafe URL schemes and no visitor-controlled input reaches the pipeline; current dist output inspected clean. Hardening note remains for untrusted upstream content.
- **R-2 — Path traversal/arbitrary file read via upstream content** (`rejected`): reads use fixed relative paths under `UPSTREAM_ROOT`; skill IDs come from directory entries; no symlinks; `upstreamUrl` prefixes fixed repo/commit host.
- **R-3 — Theme/localStorage DOM XSS** (`rejected`): only exact `dark|light` and `orange|green|blue` values apply, storage errors caught, `scriptString` escapes `<`; no DOM HTML sink from stored values.
- **R-4 — External links missing safe attributes** (`rejected`): all explicit `target="_blank"` anchors include `rel="noopener noreferrer"`; Markdown external links do not set `target="_blank"`.
- **R-5 — Secrets, trackers, external runtime requests, iframes** (`rejected`): none found in tracked source or dist; only local CSS/JS + inline boot script; GitHub documentation links are anchors.
- **R-6 — Build script/dependency/config/CI issue** (`rejected`): checker is read-only; package private, frozen lockfile in CI, registry integrity hashes, least-privilege CI permissions.

## Hardening notes

- If upstream content becomes less trusted, disable raw HTML in Markdown and sanitize link schemes; extend `check-dist` to CSS `url()`/`@import`, `srcset`, media/object/embed, unsafe schemes.
- Pin GitHub Actions to commit SHAs; consider Vercel static security headers/CSP after owner review.
- Confirm all draft assumptions in `docs/SECURITY.md` before marking it approved.

## Gaps

- Same-context static review plus fresh-context reviewer report; no live/production probing, no Vercel account verification.
- NV-1 resolved by owner confirmation; no open findings remain.
