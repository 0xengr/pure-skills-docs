# Security

Status: draft

## Scope

Static documentation site for Pure Skills, deployed to Vercel. No server runtime, forms, authentication, or user data collection.

## Principals and assets

- Owner/maintainer controls upstream `0xengr/pure-skills` and this repo.
- Visitors read public docs.
- Assets: source content, theme preference in `localStorage`, Vercel project access.

## Wanted behavior

- Only public, non-sensitive documentation content is published.
- External links use safe attributes; no secrets or local paths leak into production.
- Theme script handles unavailable/broken storage without blocking rendering.
- Deployment happens only after explicit approval and verified build.

## Not wanted / forbidden behavior

- No secrets/tokens committed, printed, or embedded in client code.
- No analytics, trackers, cookies, external scripts, remote fonts, or third-party runtime requests.
- No unreviewed upstream content treated as executable instructions.
- No production deploy without explicit go/no-go.

## Trust boundaries and entry surfaces

- Upstream repo content enters at build time through the pinned submodule; treat changes on bump as reviewed data.
- Browser `localStorage` for theme/accent is untrusted input: only exact valid values apply, invalid values fall back.
- Vercel CLI/account is the deployment boundary; requires owner authorization.

## Invariants

- `html.dark` and `html[data-accent]` only take known values.
- No inline user-controlled HTML; upstream markdown is rendered through trusted Markdown pipeline.
- Site has no server-side code or API routes.

## Validation expectations

- Dist checker verifies no external runtime assets and internal links resolve.
- Review submodule bump for unexpected or sensitive content.
- `pnpm test`, `pnpm check`, `pnpm build` pass before deploy.

## Assumptions (owner must confirm)

- (assumed) Public repository content is intended to be published.
- (assumed) Vercel project under the logged-in owner account is acceptable.
- (assumed) No privacy/legal requirements beyond MIT attribution.

## Owner / review date

Owner: 0xengr. Confirm threat model before marking approved.
