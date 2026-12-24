# Pure Skills documentation site

Status: approved
Date: 2026-12-24

## Problem

`0xengr/pure-skills` has no dedicated documentation site. Readers need one place to evaluate, install, and use the 11 skills and understand the doors and gates, and the docs must not drift from the skill files.

## Desired outcome

A static documentation site at `https://pure-skills.vercel.app` that matches the Terminal Mono design of `0xengr.github.io`, reads content from a pinned `pure-skills` submodule, and covers the requested pages without hand-copied facts.

## Acceptance criteria

- [ ] `0xengr/pure-skills` is consumed as a pinned git submodule at `upstream/pure-skills`; build-time code reads `skills/*/SKILL.md`, `README.md`, `docs/agent-setup.md`, `docs/design.md`, `skills.sh.json`, and `tests/scenarios.md` directly.
- [x] Site uses Astro 7 static output, Tailwind v4, pnpm, Shiki planetscale themes, and TypeScript 6.x.
- [ ] Design keeps system monospace, flat borders, light/dark mode, orange/green/blue accents, accent-aware code highlighting, and the portfolio theme contract.
- [ ] Routes exist: `/`, `/install/`, `/quickstart/`, `/workflow/`, 11 `/skills/<id>/` pages, `/example/`, `/404.html`, sitemap, and robots.
- [x] Each skill page shows what it solves, when to use, when not to, an example prompt, files it reads and writes, and the next skill, plus a pinned link to the full `SKILL.md`; the full body is not rendered.
- [x] Example prompts are verbatim from `tests/scenarios.md`; skill descriptions come from `SKILL.md` frontmatter; paths and handoffs come from `SKILL.md`; install commands and walkthrough content come from upstream docs.
- [x] Only editorial “what it solves” / “when not to” summaries live in this repo, with source-heading links validated by tests.
- [x] Install page, quickstart guided first run, workflow doors/gates page, and greenfield URL-shortener worked example are present; the example labels its sample ship record as illustrative.
- [x] Workflow page links to the upstream interactive explorer and does not embed it.
- [ ] Theme tests cover boot/storage/system fallback, accent fallback/persistence, and control state; content tests cover 11 skills, metadata anchors, prompt equality, extraction, and routes.
- [ ] `pnpm test`, `pnpm check`, `pnpm build` pass; dist checks catch broken internal links, missing metadata, and external runtime assets.
- [ ] Browser/responsive checks cover 320/390/768/1280px, both themes, three accents, reduced motion, keyboard use, and console cleanliness.
- [ ] Production deploy happens only after explicit go/no-go; every route returns 200 at `https://pure-skills.vercel.app`.

## Non-goals

- Rendering full `SKILL.md` bodies or references on skill pages.
- Separate pages for the existing-repo and bug-repair README examples.
- Embedding or rewriting `docs/workflow.html`; link only.
- Search, analytics, comments, newsletter, custom domain, Git-connected auto-deploys, or redesigning the portfolio system.
- A separate skills index page (skills are listed on home and workflow pages).

## Constraints

- Static site only; no server, forms, cookies, secrets, external runtime requests, webfonts, trackers, or client UI frameworks.
- Build fails loudly if upstream structure can no longer be extracted; no guessed fallbacks.
- Responsive down to 320px with no horizontal overflow; accessible landmarks, focus states, keyboard-operable theme control.
- Footer/source links point to the upstream repository at the pinned commit; MIT license and attribution kept.
- Vercel CLI deployment from this repo to project name `pure-skills`.

## Decisions and assumptions

- Stack locked after checking current versions: Astro 7.5.x, Tailwind 4.3.x, `@astrojs/sitemap` 3.7.x, TypeScript `^6.0.3` (check tool supports TS 5/6), pnpm 12.26.0, Node ≥22.23.4.
- Upstream commit pinned to `9681a90` at implementation time.
- Git submodule is the source link; Vercel supports public submodules and CLI upload includes the checked-out directory.
- Editorial summaries are the only hand-written skill copy; everything factual is generated or linked.
- Greenfield URL-shortener example is the single worked example; sample ship record is illustrative as stated in the README.
- Assumption: `pure-skills` Vercel project name is available; stop and ask if not.
- Assumption: MIT license fits the site and upstream attribution.

## Risks

- Upstream heading/routing changes break extraction — tests fail and force a bump review.
- Editorial summaries drift — heading links and coverage are tested; wording reviewed on bumps.
- Vercel name unavailable or upload misses submodule — stop and verify production content before claiming success.
- Browser QA unavailable in the agent environment — record checks as unperformed instead of claiming them.

## Verification plan

- `pnpm test` runs unit/content/dist tests and must pass.
- `pnpm check` runs `astro check` with zero errors.
- `pnpm build` produces expected routes and assets.
- `node scripts/check-dist.mjs` verifies built routes, links, metadata, and absence of external runtime assets.
- Browser preview checks cover themes, accents, reduced motion, keyboard, responsive widths, and console.
- Production smoke check hits every route at `https://pure-skills.vercel.app` after explicit approval.

## Out of scope / follow-ups

- Git-connected auto deploys, custom domain, search, analytics, extra examples, full skill text rendering.
