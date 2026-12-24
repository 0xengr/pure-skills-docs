# Product

## Users and problem

Developers and agent users evaluating Pure Skills need one reliable place to understand, install, and use the skill suite. The source of truth lives in `0xengr/pure-skills`; the docs site must present that material without drifting.

## Outcomes and success measures

- Reader can go from home → install → quickstart → workflow → a skill page → worked example.
- Every skill page and guide fact is generated from or linked to the pinned upstream submodule.
- Site matches the Terminal Mono design of `0xengr.github.io` and is deployed at `https://pure-skills.vercel.app`.

## Principles

- Source of truth over hand-copied prose.
- Generated facts; only the two interpretive skill summaries are editorial and linked to source headings.
- Static, fast, accessible, no trackers or external runtime requests.
- Copy the portfolio design system rather than redesigning it.

## Non-goals

- Rendering full `SKILL.md` bodies or references.
- Extra worked-example pages, embedded explorer, search, analytics, comments, custom domain.
