# Quality

## Definition of done

- Behavior matches the approved spec acceptance criteria.
- Tests cover changed behavior and run fresh; new production behavior is written test-first.
- `pnpm test`, `pnpm check`, and `pnpm build` pass; `node scripts/check-dist.mjs` passes once added.
- No external runtime requests, fonts, frameworks, or trackers.
- Evidence appended to `.pure/runs/pure-skills-docs-site/evidence.md`; unperformed checks labelled.

## Constraints and ratchets

- All 11 upstream skills must have generated pages and validated editorial summaries.
- Source extraction failures fail tests/build loudly; no silent fallbacks.
- Theme contract tests from the portfolio stay green (boot fallback, accent persistence, control state).
- Responsive down to 320px with no horizontal overflow; keyboard-accessible controls and visible focus.
- Production deploy only after explicit go/no-go and production smoke check of every route.

## Exceptions and expiry

- Browser-based visual checks may be recorded as unperformed if no browser is available; do not claim them as passed.
- Deployment is an external action requiring explicit approval before execution.
