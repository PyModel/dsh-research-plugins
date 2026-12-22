# dsh-mcp-context7

[Context7](https://context7.com/) MCP for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness). Connects the Context7 MCP server through the harness's `@deepseek-ai/dsh-mcp-client` bridge and exposes its tools as `mcp__context7__*`, giving the model up-to-date, version-specific library documentation and code examples.

Requires **DSH `>=0.3.0-rc.4 <0.4.0-0`** (tested with DSH 0.3.0-rc.4).

## Install

```sh
dsh plugin --profile web add dsh-mcp-context7
dsh web
```

DSH Desktop uses `--profile desktop`:

```sh
dsh plugin --profile desktop add dsh-mcp-context7
```

Or follow GitHub (latest commit):

```sh
dsh plugin --profile web add github:pymodel/dsh-research-plugins#path:packages/dsh-mcp-context7
```

For updates, install from npm. DSH's **Plugins** page shows **Update available** when a newer compatible release is published and downloads it from the Plugins page. Git installs stay pinned to the checkout and are not auto-updated.

## API key (optional)

Context7 works without a key. For higher rate limits, get a key at [context7.com](https://context7.com/) and expose it as an env var or in a `.env` file:

```
CONTEXT7_API_KEY=...
```

The row stays enabled either way; an empty key simply means keyless.

## Tools

The model sees the Context7 tools under the `context7` namespace (for example `mcp__context7__resolve-library-id` and `mcp__context7__query-docs`).

## Remove

```sh
dsh plugin --profile web remove dsh-mcp-context7
```

Do not commit real keys. If your profile's `cordis.patch.yml` already inserts its own Context7 MCP row (id `mcp-context7` or `serverName` `context7`), DSH will not boot with both: delete that row, or turn it into an override of `mcp-context7` (see [Already have your own MCP row?](https://github.com/PyModel/dsh-research-plugins#already-have-your-own-mcp-row)).

## License

[MIT](LICENSE) © 2026 PyModel LLC · built by [elkaix](https://github.com/elkaix)
