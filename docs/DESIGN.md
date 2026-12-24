# Design

## Stack and runtime

- Astro 7 static output (`site: https://pure-skills.vercel.app`)
- Tailwind CSS v4 via `@tailwindcss/vite` plus CSS tokens/layers
- Shiki built-in highlighting with `planetscale-light.json` / `planetscale-dark.json`
- TypeScript 6.x, pnpm 12.26.0, Node ≥22.23.4
- Vanilla scripts only (theme control, mobile navigation)
- Vercel CLI deploy to static project `pure-skills`

## Architecture and boundaries

- `upstream/pure-skills` is a pinned git submodule (read-only source).
- Build-time modules read `skills/*/SKILL.md`, `README.md`, `docs/agent-setup.md`, `docs/design.md`, `skills.sh.json`, `tests/scenarios.md`.
- Pages render generated or extracted content; editorial summaries live in one metadata file and are anchor-validated.
- `src/styles/global.css` owns tokens/tokens/components; theme contract lives in `src/lib/theme.ts`; `ThemeControl.astro` is the UI adapter.
- Accessibility additions on top of the portfolio palette: `--accent-text` (AA-contrast accent text per mode/accent) and `--accent-contrast` (button label on accent fills); muted/subtle text uses `--muted` for AA contrast. Light Shiki token colors were darkened to AA contrast while keeping the same hue families; keyword tokens still follow `--accent-text`.

## Data and state

- No backend or database.
- Browser state only: `localStorage` keys `theme` (`dark`/`light`) and `accent` (`orange`/`green`/`blue`), with system color-scheme fallback and orange accent fallback.
- Upstream commit pin defines source links and content snapshot.

## Conventions

- Follow portfolio design-system rules: system monospace only, 1px flat borders, square corners, dashed dividers, accent-token-driven colors, no shadows/gradients/glassmorphism.
- All new CSS component rules live inside the existing `@layer components` block; base rules in `@layer base`.
- Shiki keyword hex `#F35815` follows the selected accent via CSS override.
- No external runtime requests, webfonts, trackers, or animation libraries.

## External integrations

- GitHub links to upstream files at the pinned commit.
- Vercel static deployment after explicit approval.

## Key decisions

- Submodule over fetch/vendoring — reproducible, no hand copies.
- Astro 7 + Tailwind 4 — matches portfolio and current compatible versions.
- Editorial summaries limited to “what it solves” / “when not to”, linked and tested.
