# Review: pure-skills-docs-site

Verdict: APPROVE WITH NOTES
Commit: 41e49c4ccd01d42023b11db71ed119ea42638765
Base: 4b825dc642cb6eb9a060e54bf8d69288fbee4904
Findings: 0 Critical, 0 Required, 5 Optional, 3 Nit

## Review target

Full implementation from empty tree to release commit `41e49c4` (code through `ade44dd`, S7 Vercel config/smoke check, and root-anchored `.vercelignore` fix verified by dry run). Independent fresh-context review ran against `aecf43c`; re-review confirmed the Required fixes at `e7403f1` and final route fix at `ade44dd` (APPROVE: 0 Critical, 0 Required).

## Axes

- **Spec compliance:** PASS. All requested routes and six skill blocks exist; content is generated/linked from the pinned submodule; all spec acceptance criteria except production deploy (requires explicit go/no-go) are verified.
- **Standards and simplicity:** PASS. Static Astro build, small vanilla theme script, shared extraction modules, no client frameworks; findings below are non-blocking.
- **Tests and verification:** PASS. 44 tests pass, including content extraction, metadata anchors, prompt equality, routes, dist fixture checks, theme contracts, and template fact guards; fresh build/check/check:dist and browser QA passed.
- **Security quick pass:** PASS. No secrets, external runtime assets, trackers, iframes, unsafe target attributes, or unreviewed dynamic HTML found; full security diff report tracks one owner-confirmation item (`NV-1`) before deploy.

## Initial Required findings (resolved)

1. **Path extraction missed Markdown-linked reference files** — fixed in `e7403f1`; `extractPaths` now includes Markdown link targets and tests assert `references/tdd-loop.md`, `references/authoring-rules.md`, `references/pressure-tests.md`.
2. **Hand-copied upstream facts in templates/footer** — fixed in `e7403f1`; counts are generated, `Footer` uses `upstreamUrl()`, `tests/template-facts.test.ts` guards all page templates and header/footer.
3. **Skip-link/selection hard-coded white on accent** — fixed in `e7403f1`; both use `--accent-contrast`; axe light/dark × three accents passes.
4. **Route test did not exercise actual page route builder** — fixed in `ade44dd`; `skillStaticPaths()` is shared by `src/pages/skills/[id].astro` and tests; re-review approved.

## Residual Optional / Nit notes

- Optional: install page preserves upstream `blob/main` URL inside the agent prompt (intentional verbatim prompt; mutable upstream link).
- Optional: `rewriteRelativeLinks` skips images/fenced-code handling; current upstream has no relative images.
- Optional: `corePrinciple` and `RoutingRow.skillIds` extracted but unused.
- Optional: sticky header keeps portfolio `backdrop-filter` blur despite DESIGN “no glassmorphism” wording (matches portfolio implementation).
- Optional: browser QA script lives outside the repo (ad hoc Playwright/axe script); results recorded in evidence.
- Nit: theme view-transition CSS sits outside declared layers (copied from portfolio).
- Nit: CI actions pinned by major tag (least-privilege permissions present).
- Nit: security report and evidence commit headers refreshed after this review.

## Verification evidence

- `pnpm test` → 44 tests, 44 pass, 0 fail
- `pnpm check` → 0 errors, 0 warnings, 0 hints
- `pnpm build` → 17 pages; sitemap emitted
- `pnpm check:dist` → 17 HTML files verified
- `node scripts/smoke-production.mjs http://127.0.0.1:4322` → 21 checks passed
- Browser QA (Playwright + axe) → all checks passed (routes × 320/390/768/1280, light/dark × orange/green/blue, persistence, reduced motion, mobile nav, skip link)

## Gaps

- Production deployment and live production smoke are pending explicit owner approval; deployment config/smoke script were reviewed locally and exercised against local preview.
- Vercel project/domain ownership requires owner confirmation (security `NV-1`).
