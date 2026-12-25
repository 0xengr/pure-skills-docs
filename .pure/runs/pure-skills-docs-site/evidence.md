# Evidence: pure-skills-docs-site

Verdict: Verified
Commit: 41e49c4ccd01d42023b11db71ed119ea42638765
Date (UTC): 2026-12-25T02:15:30Z
Claim: S1–S7 complete; production deployed and production smoke verified
Verifier: same context

## Acceptance criteria

| Criterion | Check | Result | Evidence |
|---|---|---|---|
| Astro 7 static build with site URL | `pnpm build` | pass | exit 0; 1 page built; config site https://pure-skills.vercel.app |
| Terminal Mono tokens and Shiki themes configured | `pnpm check` / config review | pass | global.css tokens, planetscale JSON themes wired in astro.config.mjs |
| Theme boot/control contract | `pnpm test` | pass | 16/16 tests pass |
| TypeScript 6.x, Node engine, pnpm pinned | package.json review | pass | typescript ^6.0.3, node >=22.23.4, pnpm@12.26.0 |
| Project docs and approved spec/plan | docs review | pass | AGENTS.md, docs/{PRODUCT,DESIGN,SECURITY,QUALITY}.md, spec/plan present |
| Built home has boot script/control, no external runtime assets | grep dist/index.html | pass | theme-control and localStorage boot present; inline script + module bundle only |

## Commands run

### pnpm test
- exit code: 0
- output excerpt: `tests 16 / pass 16 / fail 0`

### pnpm check
- exit code: 0
- output excerpt: `Result (9 files): 0 errors, 0 warnings, 0 hints`

### pnpm build
- exit code: 0
- output excerpt: `1 page(s) built` · `/index.html`

### S1 smoking checks
- exit code: 0
- output excerpt: `S1 smoking checks: OK`

## Runtime / manual checks

- Visual browser QA: unperformed — deferred to S6 site-wide QA.
- Fresh-checkout install: `pnpm install` was run in this session; lockfile committed.

## Gaps

- None for S1 scope; visual checks deferred to S6.

## Slice build evidence — S1

Red:

- Added `tests/theme.test.ts` before implementation.
- `node --test tests/theme.test.ts` failed on missing `src/lib/theme.ts` module.
- Added throwing stubs in `src/lib/theme.ts`; reran `node --test tests/theme.test.ts` → failed with `Error: not implemented` for boot/control/accent tests.
- After implementing theme contract from the portfolio, `node --test tests/theme.test.ts` → 16 pass / 0 fail.

Final checks:

- `pnpm test` → 16 tests, 16 pass, 0 fail.
- `pnpm check` → Result (9 files): 0 errors, 0 warnings, 0 hints.
- `pnpm build` → 1 page built, complete.
- Built `dist/index.html` contains `localStorage.getItem("theme")` boot script and `class="theme-control"`; scripts are inline boot + bundled module; no external runtime script/font assets observed.
- Initial `pnpm check` failed due missing Node type definitions; added dev dependency `@types/node@^24.0.0` (resolved 24.19.5), reran check green.

Commit: `47434977a7a4d9214a8a4f8f30788fed91ea03fa`

### S2 checks
- `pnpm test` → 23 tests, 23 pass, 0 fail (7 content tests + 16 theme tests)
- `pnpm check` → Result (14 files): 0 errors, 0 warnings, 0 hints
- `pnpm build` → 12 pages built including 11 `/skills/<id>/` routes
- Smoke: 11 skill HTML files; skill page contains six block headings, verbatim scenario prompt, pinned source URL → `S2 smoke checks: OK`

## Slice build evidence — S2

Red:

- Added `tests/skills.test.ts` before `src/lib/skills.ts` and `src/data/skill-summaries.ts`; `node --test tests/skills.test.ts` failed on missing module.
- After adding first implementation, scenario parser mapped by title key and hit duplicate keys in later scenarios (`Duplicate scenario mapping for pure-build`); switched mapping to scenario numbers 1–11.
- Next-skill extractor over-collected `pure-review` from pure-debug's handoff prose; constrained extraction to backticked/next values and `or` alternates; reran → 7 pass / 0 fail.

Commit: `264ddcf4e8a211ef610d5466440f1d565627c363`

## Slice build evidence — S3

Red:

- Added `tests/workflow.test.ts` before `src/lib/workflow.ts`; `node --test tests/workflow.test.ts` failed on missing module.
- Implemented extraction from README doors/gates, `pure-flow` routing table/shortcut, and `routing.md`; targeted tests → 4 pass / 0 fail.

Verification:

- `pnpm test` → 27 tests, 27 pass, 0 fail
- `pnpm check` → Result (17 files): 0 errors, 0 warnings, 0 hints
- `pnpm build` → 13 pages built
- `dist/workflow/index.html` contains doors/gates headings, small-task shortcut, explorer link → `S3 smoke checks: OK`; fresh run after commit → `S3 fresh verification: OK`

Commit: `cebdce90c1dc53c65b0183ab99cab58a225b2259`

## Slice build evidence — S4

Red:

- Added `tests/guides.test.ts` before `src/lib/guides.ts`; failed on missing module.
- Implemented extraction from README + `docs/agent-setup.md`; fixed section parser to ignore headings inside fenced code blocks; targeted tests → 5 pass / 0 fail.

Verification:

- `pnpm test` → 32 tests, 32 pass, 0 fail
- `pnpm check` → 0 errors, 0 warnings, 0 hints
- `pnpm build` → 15 pages built including `/install/` and `/quickstart/`
- Built install has highlighted bash block and pinned agent-setup links; quickstart has verbatim task and gate stops → `S4 fresh verification: OK`

Commit: `e0ba3568724f6256e0f2a151c7ddbce5998118d5`

## Slice build evidence — S5

Red:

- Added `tests/home-example.test.ts` before `loadOtherExampleLinks` and greenfield example extraction; `node --test tests/home-example.test.ts` failed on missing export/entry.
- Added greenfield example entry + other-example link extraction; targeted tests → 2 pass / 0 fail.

Verification:

- `pnpm test` → 34 tests, 34 pass, 0 fail
- `pnpm check` → 0 errors, 0 warnings, 0 hints
- `pnpm build` → 16 pages built including `/` home and `/example/`
- Home links all 11 `/skills/<id>/` routes; example contains illustrative ship record, `Ship decision: GO`, and linked other examples → `S5 fresh verification: OK`

Commit: `8d201aea05d2f4eee65d1409a1761b2171b6fd80`

## Slice build evidence — S6

Red / fixes:

- Initially `BaseLayout.astro` did not import `global.css`, leaving pages unstyled (no stylesheet request in browser QA); added import and rebuilt.
- Added `tests/dist.test.ts` before `scripts/check-dist.mjs`; failed on missing module; implemented checker (external runtime asset check refined for canonical links) → 4 tests pass.
- Browser QA found horizontal overflow on `/workflow/` (fixed once CSS loaded; verified 0 overflow at 320/390/768/1280) and theme control visibility (fixed by CSS import).
- Axe serious color-contrast findings addressed with `--accent-text` / `--accent-contrast`, muted text tokens, and AA-adjusted light Shiki colors + comment colors; light/dark × orange/green/blue axe checks pass.
- Added sitemap integration, `robots.txt`, `404.astro` (noindex), `check:dist` script, CI dist step, and design lifecycle section sourced from `docs/design.md`.

Verification:

- `pnpm test` → 39 tests, 39 pass, 0 fail
- `pnpm check` → 0 errors, 0 warnings, 0 hints
- `pnpm build` → 17 pages built + sitemap-index.xml / sitemap-0.xml
- `pnpm check:dist` → `Dist check passed: 17 HTML files verified.`
- Browser QA (`node /tmp/opencode/qa/qa2.mjs`) → `Browser QA: all checks passed` (16 routes × 4 widths overflow/console/external requests, theme/accent persistence, skip link, keyboard activation, reduced motion, mobile docs menu, axe serious/critical on light/dark × 3 accents)
- Screenshots inspected: `/tmp/opencode/shots/` (home/install/quickstart/workflow/example/skill pages, dark mode, mobile)

Commit: `3b8feb4e2c2a76c5cd87beb4b297051eb0949e95`

## Review fix verification — e7403f1 / ade44dd / 276483c

- `tests/skills.test.ts` now asserts Markdown-linked reference paths and shared `skillStaticPaths()` route generation; `src/pages/skills/[id].astro` uses `skillStaticPaths()`.
- `tests/template-facts.test.ts` scans all page templates + Footer/Header for hard-coded counts/pins.
- `tests/design-contrast.test.ts` guards skip-link/selection/button contrast tokens; `tests/dist.test.ts` exercises `collectDistErrors` on synthetic dist fixtures.
- `pnpm test` → 44 tests, 44 pass; `pnpm check` → 0 errors; `pnpm build` → 17 pages; `pnpm check:dist` → `Dist check passed: 17 HTML files verified.`
- Browser QA re-run after fixes → `Browser QA: all checks passed`.
- Local production smoke (`node scripts/smoke-production.mjs http://127.0.0.1:4322`) → `Production smoke check passed: 21 checks ... (pinned 9681a90)`.
- Independent re-review (`review.md`) verdict: APPROVE / 0 Critical / 0 Required after final route fix.

## Slice build evidence — S7 (deploy)

- Initial deploy attempt (`vercel deploy --prod --yes --project pure-skills --create-if-missing`) failed at Vercel build: `ENOENT: ... upstream/pure-skills/README.md`.
- Root cause: `.vercelignore` unanchored patterns (`docs/`, `tests/`, `scripts/`, `README.md`) also excluded upstream submodule files. Fixed in `41e49c4` by anchoring to repo root; `vercel deploy --dry --json` confirmed upstream README/docs/design/scenarios/SKILL.md included (113 files).
- Successful deploy → project `pure-skills`, production alias `https://pure-skills.vercel.app`, deployment id `dpl_9PmKmkZHn25V7K2HfLh6zLmKYoac`, READY.
- `curl -sS -I https://pure-skills.vercel.app/` → HTTP/2 200; security headers present.
- `node scripts/smoke-production.mjs https://pure-skills.vercel.app` → `Production smoke check passed: 21 checks against https://pure-skills.vercel.app (pinned 9681a90).`

Release commit: `41e49c4ccd01d42023b11db71ed119ea42638765`
