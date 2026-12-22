# PyModel · DSH Research Plugins

Web search, web scraping, and current library documentation for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH).

![DSH 0.3](https://img.shields.io/badge/DSH-0.3-4f8ef7) [![@pymodel/dsh-tavily](https://img.shields.io/npm/v/@pymodel/dsh-tavily?label=%40pymodel%2Fdsh-tavily&color=cb3837)](https://www.npmjs.com/package/@pymodel/dsh-tavily) [![dsh-mcp-firecrawl](https://img.shields.io/npm/v/dsh-mcp-firecrawl?label=dsh-mcp-firecrawl&color=cb3837)](https://www.npmjs.com/package/dsh-mcp-firecrawl) [![dsh-mcp-context7](https://img.shields.io/npm/v/dsh-mcp-context7?label=dsh-mcp-context7&color=cb3837)](https://www.npmjs.com/package/dsh-mcp-context7) [![MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

## Plugins

| Package | Adds | Updates |
| --- | --- | --- |
| [`@pymodel/dsh-tavily`](packages/dsh-tavily) | Tavily web search provider with a settings card (keyless or API key), plus a Tavily MCP bridge | Automatic for registry installs |
| [`dsh-mcp-firecrawl`](packages/dsh-mcp-firecrawl) | Firecrawl MCP bridge (`mcp__firecrawl__*`); keyless tools work out of the box | Plugins page |
| [`dsh-mcp-context7`](packages/dsh-mcp-context7) | Context7 MCP bridge (`mcp__context7__*`) | Plugins page |

All three are drop-in bundles for DSH 0.3 and ship icons, English and Chinese titles, and zero-build packages. They require **DSH `>=0.3.0-rc.4 <0.4.0-0`** (tested with 0.3.0-rc.4). DSH 0.2 and earlier need the previous releases.

## Install

From npm (recommended for updates):

```sh
dsh plugin --profile web add @pymodel/dsh-tavily
dsh plugin --profile web add dsh-mcp-firecrawl
dsh plugin --profile web add dsh-mcp-context7
dsh web
```

DSH Desktop uses the `desktop` profile, not `web`:

```sh
dsh plugin --profile desktop add @pymodel/dsh-tavily
```

Install from Git only when you want the source checkout. Git installs do not auto-update:

```sh
dsh plugin --profile web add github:PyModel/dsh-research-plugins#path:packages/dsh-tavily
```

After installing, open **Plugins** in the sidebar. Tavily's card is on **@pymodel/dsh-tavily**; select another provider under **Official → Web search and fetch**.

## Updates

- **Tavily auto-updates.** It asks DSH's plugin manager for npm releases 30 seconds after loading, then every six hours, and installs the newest release that declares a bundle and accepts the running DSH version. This only applies to registry installs under the package's own name; linked checkouts, Git installs and aliases are left alone. Updates run through DSH, so HMR applies them live when available and otherwise they take effect on restart. Disable with `autoUpdate: false` on the `web-search-tavily` row (see [Tavily configuration](packages/dsh-tavily/README.md#configuration)).
- **Native registry updates.** DSH lists **Update available** on the Plugins page for npm-installed bundles when a newer compatible release exists. This covers Firecrawl and Context7 as well. These two are configuration-only bundles, so their update is user-triggered in DSH; no background updater is included.

## API keys

| Plugin | Environment variable | Without a key |
| --- | --- | --- |
| `@pymodel/dsh-tavily` — web search | `TAVILY_API_KEY` (or save a key in the Tavily card) | Tavily keyless search |
| `@pymodel/dsh-tavily` — MCP bridge | `TAVILY_API_KEY` | `tavily_search` and `tavily_extract` |
| `dsh-mcp-firecrawl` | `FIRECRAWL_API_KEY` | `firecrawl_search`, `firecrawl_scrape`, `firecrawl_parse` |
| `dsh-mcp-context7` | `CONTEXT7_API_KEY` | Context7 keyless |

Put MCP keys in the launch environment: a real environment variable, the project `.env`, or `$DSH_HOME/.env`. The MCP bundles attach them as `Authorization: Bearer` headers at load time; they never go into the URL or YAML. Restart DSH after changing `.env`. Keys saved in the Tavily settings card are stored in DSH's credentials plane (`$DSH_HOME/.credentials.yaml`) and are used by the web-search provider, not by the MCP bridge.

## Already have your own MCP row?

Each MCP bundle inserts one row: `mcp-tavily` (`serverName: tavily`), `mcp-firecrawl` (`firecrawl`), or `mcp-context7` (`context7`). A duplicate id or `serverName` prevents DSH from booting. If you already have your own row, delete it or override the bundle's row, restating its whole config. See [row overrides](packages/dsh-tavily/README.md#mcp-bridge).

## Development

```sh
pnpm install
pnpm test   # provider, probe, settings card, auto-update logic, manifests and tarballs
```

The packages are plain ESM/JS with no build step. CI runs the test suite on the locked DSH 0.3 packages. Publishing the GitHub release runs the `Publish to npm` workflow with npm provenance.

## License

[MIT](LICENSE) © 2026 PyModel LLC · built by [elkaix](https://github.com/elkaix)
