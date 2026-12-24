# Plan: pure-skills-docs-site

Status: approved
Source spec: docs/specs/pure-skills-docs-site.md
Owner: 0xengr
Execution: sequential

## Goal

Build the Pure Skills documentation site as a static Astro 7 / Tailwind v4 site matching the portfolio's Terminal Mono system, driven directly from a pinned `pure-skills` submodule, with home, install, quickstart, workflow, 11 skill pages, and a greenfield worked example. Every fact is generated from or linked to its upstream source; deploy to `https://pure-skills.vercel.app` only after explicit approval.

## Slices

### S1 — Walking skeleton: Astro + design system + theme tests
- Depends on: none
- Goal: Runnable site shell with quality commands, project docs, and the portfolio's theme contract.
- Areas/files: package/config files, `src/styles/global.css`, `src/lib/theme.ts`, `src/components/ThemeControl.astro`, `src/layouts/BaseLayout.astro`, `src/themes/planetscale-*.json`, placeholder home, `tests/theme.test.ts`, `AGENTS.md`, `docs/`.
- Interfaces: theme boot/control exports; `BaseLayout` props; design tokens/prose CSS; `pnpm test|check|build|dev|preview`.
- Acceptance criteria:
  - [ ] Astro 7.5.x static build works with site URL `https://pure-skills.vercel.app`
  - [ ] System mono, light/dark tokens, orange/green/blue accents, flat borders, Shiki planetscale themes configured
  - [ ] Theme boot/control behavior matches portfolio contract
  - [ ] TypeScript 6.x, Node engine ≥22.23.4, pnpm pinned
  - [ ] Project context docs and approved spec/plan recorded
- Write first tests: `tests/theme.test.ts` covering boot fallbacks and control state/persistence.
- Verification:
  - `pnpm test` → theme tests pass
  - `pnpm check` → 0 errors
  - `pnpm build` → succeeds; built home has boot script and theme control, no external runtime assets
- Risks / rollback: TS 7 incompatible with check tool → pin `^6.0.3`; revert scaffold on failure.
- Status: in-progress

### S2 — Skill pages generated from upstream `SKILL.md`
- Depends on: S1
- Goal: All 11 skill pages end to end from the pinned submodule.
- Areas/files: `.gitmodules`, `upstream/pure-skills`, upstream pin config, skill summaries metadata, skill extraction module, docs layout, skill route, `tests/skills.test.ts`.
- Interfaces: skill model and docs layout consumed by later pages.
- Acceptance criteria:
  - [ ] Submodule pinned; no skill facts hard-coded in page templates
  - [ ] `/skills/<id>/` exists for all 11 skills
  - [ ] Each page shows the six required blocks; prompts from `tests/scenarios.md`, paths/handoffs from `SKILL.md`
  - [ ] Editorial summaries link to existing `SKILL.md` headings
  - [ ] “Full SKILL.md” link points to the pinned commit
  - [ ] Missing/extra skill, missing anchor, or changed structure fails tests
- Write first tests: `tests/skills.test.ts` extraction, metadata coverage/anchors, prompt equality, source URLs; run red first.
- Verification: `pnpm test`, `pnpm check`, `pnpm build`; 11 built skill pages; spot-check against upstream.
- Risks / rollback: brittle parsing → pure helpers + tests; pin commit and validate submodule state.
- Status: todo

### S3 — Workflow page (doors and gates)
- Depends on: S2
- Goal: Workflow page generated from upstream docs and routing rules, in site design.
- Areas/files: workflow helpers, workflow route, `tests/workflow.test.ts`.
- Interfaces: doors, gates, shortcut, routing, skill groups.
- Acceptance criteria:
  - [ ] Shows three doors, four gates, small-task shortcut, routing rules from source
  - [ ] Groups/order from `skills.sh.json`; links to all 11 skill pages
  - [ ] Links to upstream explorer at pinned commit; no iframe
  - [ ] Sidebar/mobile layout work in both themes
- Write first tests: workflow extraction test for sections/counts/links; fail first.
- Verification: `pnpm test`, `pnpm check`, `pnpm build`; check built workflow page.
- Risks / rollback: upstream section changes fail tests; no guessed fallback.
- Status: todo

### S4 — Install and Quickstart pages
- Depends on: S3
- Goal: Install options and guided first run sourced from upstream.
- Areas/files: guide helpers, install route, quickstart route, `tests/guides.test.ts`.
- Interfaces: rendered markdown/code snippets from `README.md` and `docs/agent-setup.md`.
- Acceptance criteria:
  - [ ] Install page includes agent setup prompt and manual `skills` commands verbatim
  - [ ] Quickstart walks install → task → spec approval → plan approval using README content
  - [ ] Commands extracted from source; highlighted with accent-aware Shiki
  - [ ] Missing source sections fail tests
- Write first tests: compare extracted snippets to upstream; assert quickstart steps/links; fail first.
- Verification: `pnpm test`, `pnpm check`, `pnpm build`; check install/quickstart output.
- Risks / rollback: upstream wording changes caught by tests.
- Status: todo

### S5 — Home and worked example
- Depends on: S4
- Goal: Final home page and greenfield URL-shortener walkthrough.
- Areas/files: home route, example route, `tests/home-example.test.ts`.
- Interfaces: skill cards from skill model; README example steps.
- Acceptance criteria:
  - [ ] Home describes Pure Skills, summarizes doors/gates, lists all 11 skills with generated descriptions/links
  - [ ] Example renders README greenfield walkthrough through ship; sample ship record labelled illustrative
  - [ ] No invented results; other examples only linked
  - [ ] Header/footer/navigation final; source attribution present
- Write first tests: home skill-card coverage and example-step/label assertions; fail first.
- Verification: `pnpm test`, `pnpm check`, `pnpm build`; inspect built home/example HTML.
- Risks / rollback: README example structure changes fail tests; review before bump.
- Status: todo

### S6 — Site finish and quality gates
- Depends on: S5
- Goal: Complete site-wide polish, SEO/static files, accessibility and responsive verification.
- Areas/files: 404, robots, sitemap, `scripts/check-dist.mjs`, CSS/component refinements, dist tests.
- Acceptance criteria:
  - [ ] 404, sitemap, robots, canonical/meta/OG basics present
  - [ ] Dist checker catches broken internal links, missing titles/descriptions/H1, external runtime assets
  - [ ] Light/dark, three accents, persistence, reduced motion, keyboard/focus, console clean
  - [ ] 320/390/768/1280 widths have no horizontal overflow
  - [ ] Every spec criterion has evidence; unperformed checks labelled
- Write first tests: extend dist checker for routes, links, metadata; fail on incomplete build.
- Verification: `pnpm test`, `pnpm check`, `pnpm build`, `node scripts/check-dist.mjs`; browser QA matrix.
- Risks / rollback: browser unavailable → label manual checks unperformed.
- Status: todo

### S7 — Vercel deployment (explicit approval gate)
- Depends on: S6
- Goal: Deploy verified site to `https://pure-skills.vercel.app`.
- Areas/files: Vercel config if needed, deployment notes, production smoke script, `.vercel` ignored.
- Acceptance criteria:
  - [ ] Vercel project `pure-skills` linked/available
  - [ ] Production deploy only after explicit go/no-go
  - [ ] All routes 200 on production; generated content matches pinned commit
  - [ ] Rollback path known; deploy result recorded
- Write first tests: production smoke script checks routes/content; exercise against local preview first.
- Verification: `vercel --prod` after approval → smoke script against production passes.
- Risks / rollback: name taken or upload misses submodule → stop/fix; rollback to previous deployment.
- Status: todo

## Dependency edges

S1 -> S2 -> S3 -> S4 -> S5 -> S6 -> S7

## Checkpoints

- After S1: baseline test/check/build green; review theme shell.
- After S2: spot-check all skill pages against `SKILL.md` and summaries.
- After S5: review all content routes before polish.
- Before S7: explicit approval for production deploy.

## Out of scope

As in the spec: full `SKILL.md` bodies, extra worked-example pages, explorer iframe/rewrite, search, analytics, comments, custom domain, Git-connected auto-deploys, redesign.

## Stop conditions

- Spec ambiguity or conflicting constraints.
- Baseline checks fail before changes.
- Upstream structure cannot be extracted without guessing.
- Vercel project name unavailable or production deploy needs approval.
- More than 3 failed fix attempts on the same issue.
