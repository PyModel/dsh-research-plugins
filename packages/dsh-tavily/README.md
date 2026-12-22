# @pymodel/dsh-tavily

Tavily web search and a Tavily MCP bridge for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH).

- **Web search provider** `tavily`: keyless search, or save a [Tavily API key](https://app.tavily.com/) for account quota. Set it up from a focused card on the plugin's DSH page. Choose a different provider in DSH's native **Plugins → Official → Web search and fetch** page.
- **Tavily MCP bridge**: `mcp__tavily__tavily_search` and `tavily_extract` work keyless; `tavily_crawl`, `tavily_map`, and `tavily_research` unlock with `TAVILY_API_KEY`.
- **Automatic updates**: registry installs check for newer DSH-compatible releases and install them through DSH's plugin manager.
- **DSH 0.3 native**: provider metadata (`title` and localized `description`), current locale registration, and the current plugin settings slot. No legacy shims.

Requires **DSH `>=0.3.0-rc.4 <0.4.0-0`**, tested with DSH 0.3.0-rc.4.

## Install

```sh
dsh plugin --profile web add @pymodel/dsh-tavily
dsh web
```

DSH Desktop:

```sh
dsh plugin --profile desktop add @pymodel/dsh-tavily
```

Open **Plugins → @pymodel/dsh-tavily**. Expand the card to save or clear a key and use **Test connection**. The key is optional; leave it blank for keyless search.

Or install from Git for a read-only development copy (no automatic updates):

```sh
dsh plugin --profile web add github:PyModel/dsh-research-plugins#path:packages/dsh-tavily
```

Remove with `dsh plugin --profile web remove @pymodel/dsh-tavily`.

## Web search

The bundle patch composes `web.searchProvider: tavily` and keeps DSH's `web.fetchProvider: http`. The registered provider advertises itself as **Tavily** in DSH's native provider menus, with English and Chinese descriptions.

| Saved `TAVILY_API_KEY` | Behavior |
| --- | --- |
| absent | Tavily keyless (`X-Tavily-Access-Mode: keyless`) |
| present | Tavily with `Authorization: Bearer <key>` and account quota |

To use a different search provider, select it in **Plugins → Official → Web search and fetch**. This replaces the old in-card on/off switch with DSH's normal provider management. Result count follows the `web_search` tool's `maxResults` and is capped at Tavily's maximum of 20.

The card supports show/hide for a typed key, clearing a saved key, unsaved-change tracking, and a relative probe (`POST api/tavily-probe`) on DSH's shared `/api` connection. **Test connection** runs one real Tavily search (`max_results: 1`); it uses one credit when a saved or draft key is present. It reports invalid keys, rate or plan limits, timeouts, network failures, and Tavily's own error text.

## Configuration

Optional config on the `web-search-tavily` row in `cordis.patch.yml`:

```yaml
- id: web-search-tavily
  config:
    searchDepth: basic
    autoParameters: false
    searchTimeoutMs: 30000
    autoUpdate: true
```

| Field | Default | Meaning |
| --- | --- | --- |
| `searchDepth` | `basic` | `basic`, `fast`, `ultra-fast` (1 credit), or `advanced` (2 credits); unknown values fall back to `basic` |
| `autoParameters` | `false` | Let Tavily tune topic and time range per query |
| `searchTimeoutMs` | `30000` | Per-search deadline in milliseconds |
| `baseURL` | `https://api.tavily.com` | HTTPS, or plain HTTP only for `localhost` / `127.0.0.1` gateways |
| `autoUpdate` | `true` | Install newer DSH-compatible registry releases automatically |

## Automatic updates

Thirty seconds after loading, and then every six hours, the Host plugin calls DSH's `pluginManager.listVersions()` for `@pymodel/dsh-tavily`. It chooses the newest release that has a bundle patch, is not deprecated, and declares an `engines.dsh` range compatible with the running DSH. It installs that exact version with `pluginManager.updateBundle()`.

Constraints and behavior:

- Works only when the plugin is installed from an npm registry under its own name. Linked checkouts, GitHub installs, tarballs, and npm aliases are skipped.
- Network failures or a failed install leave the current plugin running and are retried at the next interval. Updates never block provider startup.
- With HMR available, DSH swaps the plugin in place. Without HMR, the new files are written and DSH applies them on the next restart.
- DSH's own **Plugins** page still shows **Update available** when a compatible release is newer than the installed copy. Automatic updates continue from 0.5.0 onward; upgrading to 0.5.0 from an older version is done once through the Plugins page or CLI.
- Set `autoUpdate: false` to disable the background check entirely.

## MCP bridge

The bundle inserts an MCP row at `mcp-tavily` using `@deepseek-ai/dsh-mcp-client` with `serverName: tavily` and endpoint `https://mcp.tavily.com/mcp/`. The call timeout is ten minutes so `tavily_research` can finish; startup failures never block DSH.

The row reads `TAVILY_API_KEY` from the launch environment and injects it as a Bearer header. With no key it sends `X-Tavily-Access-Mode: keyless`. Put the key in a real environment variable, the project `.env`, or `$DSH_HOME/.env`:

```sh
export TAVILY_API_KEY=tvly-...
```

Restart DSH after changing `.env`. **A key saved in the settings card is used by web search, not by the MCP bridge**, because MCP rows resolve from the launch environment. Do not commit real keys.

If your profile already has a Tavily MCP row with id `mcp-tavily` or `serverName: tavily`, DSH refuses to boot with both. Remove one, or override this row and restate the whole config:

```yaml
- id: mcp-tavily
  config:
    serverName: tavily
    transport: streamable-http
    url: http://127.0.0.1:8787/tavily/mcp
    toolCallTimeoutMs: 600000
    failOnStartupError: false
```

## Credentials

| Ref | Use |
| --- | --- |
| `TAVILY_API_KEY` | Optional web-search key. Saved through the card in DSH's credentials plane; the Host provider resolves it from `credentials`, falling back to the launch environment |
| `TAVILY_SEARCH_ENABLED` | Retired in 0.5.0 and no longer read. An existing value is harmless and can be deleted |

The card never writes keys into the settings file. The probe is mounted on DSH's authenticated connection, so other sites cannot use it to spend credits.

## Development

```sh
pnpm install
pnpm test
```

The package is plain ESM and hand-written client JavaScript; there is no build step. Tests cover request/response mapping, cancellation and errors, key resolution, the probe route, key save/clear races, bilingual dictionaries, native slot registration, auto-update version selection, and packed tarball contents.

## Changelog

### 0.5.0

- **DSH 0.3:** targets `>=0.3.0-rc.4 <0.4.0-0`; updates peers and dev dependencies; uses the current `plugins.bundle.config` slot and current client locale and plugin-manager package dependencies. Removed the 0.1.5 settings registration and private `web.searchProviders` access.
- **Automatic updates:** adds the DSH plugin-manager updater for future compatible registry releases (`autoUpdate`, default `true`).
- **Cleaner card:** the card is now focused on the API key, with saved/keyless/keyless-clear states, a compact mode badge, native error colors, keyboard focus states, reduced-motion support, and complete English and Chinese strings. Clearing a key is a reversible draft until saved; edits made during an in-flight save are preserved.
- **Simpler provider:** pure Tavily provider with `title` and localized `description`. Removed `TAVILY_SEARCH_ENABLED` and the in-card on/off switch; use DSH's native **Web search and fetch** provider selector instead.

### 0.4.0

- Moved the probe to DSH's authenticated `/api` connection.
- Registered only `web` as a required Host service, so headless / ACP / SDK profiles can load the provider.
- Added Tavily error messages, rate-limit classification, ISO publication dates, `ultra-fast` support, result cap at 20, load-failure reporting, and Chinese titles.
- Added the ten-minute MCP tool timeout for `tavily_research`, `engines.dsh`, tarball LICENSE, and npm provenance.

### 0.3.x

- Restored DSH settings card loading and credentials writes on DSH 0.1.5–0.2.x.
- Added keyless Tavily search and MCP mode, configuration for `searchDepth` and `autoParameters`, and caller-abort preservation.

### 0.1–0.2

- First release as `@pymodel/dsh-tavily`, with a Tavily web-search provider and MCP bridge.

## License

[MIT](LICENSE) © 2026 PyModel LLC · built by [elkaix](https://github.com/elkaix)
