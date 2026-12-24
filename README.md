# Pure Skills docs

Documentation site for [Pure Skills](https://github.com/0xengr/pure-skills), built with Astro and deployed to Vercel.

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
```

## Source of truth

Upstream Pure Skills content is consumed from the pinned `upstream/pure-skills` submodule. Do not hand-copy facts into page templates.

## Project docs

- [Product](docs/PRODUCT.md)
- [Design](docs/DESIGN.md)
- [Security](docs/SECURITY.md)
- [Quality](docs/QUALITY.md)
- [Spec](docs/specs/pure-skills-docs-site.md) · [Plan](docs/plans/pure-skills-docs-site.md)

## License

MIT. See [LICENSE](LICENSE). Upstream Pure Skills content is MIT licensed by 0xengr.
