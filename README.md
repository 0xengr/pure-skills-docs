# Pure Skills docs

Documentation site for [Pure Skills](https://github.com/0xengr/pure-skills), built with Astro and deployed to Vercel at [pure-skills.vercel.app](https://pure-skills.vercel.app).

Repository: [0xengr/pure-skills-docs](https://github.com/0xengr/pure-skills-docs).

## Requirements

- Node.js ≥ 22.23.4
- pnpm 12.26.0

## Commands

```bash
pnpm install
pnpm dev       # local dev at http://localhost:4321
pnpm test      # node test suite
pnpm check     # astro check / TypeScript
pnpm build     # static build to dist/
pnpm check:dist # verify built routes, links, metadata, sitemap
pnpm preview   # preview built site
pnpm smoke     # production smoke check (defaults to https://pure-skills.vercel.app)
```

## Source of truth

Upstream Pure Skills content is consumed from the pinned `upstream/pure-skills` submodule. Do not hand-copy facts into page templates.

## Deploy

The Vercel project `pure-skills` is connected to `0xengr/pure-skills-docs` (`main` branch) for automatic production deployments on push.

Manual production deploy/verification commands:

```bash
vercel deploy --prod --yes --project pure-skills --create-if-missing
pnpm smoke
```

The project is a static Vercel deployment at `https://pure-skills.vercel.app`.

## Project docs

- [Product](docs/PRODUCT.md)
- [Design](docs/DESIGN.md)
- [Security](docs/SECURITY.md)
- [Quality](docs/QUALITY.md)
- [Spec](docs/specs/pure-skills-docs-site.md) · [Plan](docs/plans/pure-skills-docs-site.md)

## License

MIT. See [LICENSE](LICENSE). Upstream Pure Skills content is MIT licensed by 0xengr.
