# DuckDuckGo Search (pi tools + optional skill)

A [pi](https://github.com/earendil-works/pi) coding agent package for web search and webpage content extraction via DuckDuckGo's HTML endpoint. No API key required. Zero dependencies — plain Node.js.

After installation the agent gets two native tools, `duckduckgo_search` and `duckduckgo_fetch_content`. The script-based skill that powered earlier versions is still included, but optional (see [Optional skill](#optional-skill)).

JS port of [duckduckgo-mcp-server](https://github.com/nickclyde/duckduckgo-mcp-server).

## Install

```bash
pi install npm:@toninho09/duckduckgo-search
```

The tools run inside pi, so pi's own Node.js requirement applies. The optional skill scripts need Node.js 18+. The system `curl` is used only as a fallback when DuckDuckGo blocks the default HTTP client.

## Usage

Both tools are active by default. To turn them off for a session, run `pi --tools -duckduckgo_search,-duckduckgo_fetch_content` (or set `defaultTools`); `/reload` picks up changes.

### Web search — `duckduckgo_search`

| Parameter     | Default                            | Description                                    |
| ------------- | ---------------------------------- | ---------------------------------------------- |
| `query`       | —                                  | Search query (required)                        |
| `max_results` | `10`                               | Maximum results (1–50)                         |
| `region`      | `DDG_REGION`                       | Region code, e.g. `us-en`, `br-pt`, `jp-ja`    |
| `safe_search` | `DDG_SAFE_SEARCH` or `moderate`    | `strict` \| `moderate` \| `off`                |

Output: numbered list with title, URL, and summary for each result.

### Fetch page content — `duckduckgo_fetch_content`

| Parameter   | Default | Description                                            |
| ----------- | ------- | ------------------------------------------------------ |
| `url`       | —       | Public http(s) URL to fetch (required)                 |
| `start`     | `0`     | Character offset, for paginating long pages            |
| `max_chars` | `8000`  | Maximum characters to return (1–12000)                 |

Output: page title and cleaned text, ending with a `[Content info: ...]` footer that gives the next `start` when there is more to read. Handles HTML, plain text, JSON, and XML; respects page encodings (charset header and `<meta>` sniffing).

Tool output is capped at 50KB.

### Configuration (environment variables)

Read from the pi process for the tools, and from the shell for the skill scripts.

| Variable                 | Default    | Description                                    |
| ------------------------ | ---------- | ---------------------------------------------- |
| `DDG_SAFE_SEARCH`        | `moderate` | Default SafeSearch mode (strict/moderate/off)  |
| `DDG_REGION`             | *(none)*   | Default region code (e.g. `br-pt`)             |
| `DDG_ALLOW_PRIVATE_URLS` | off        | Set `1` to allow fetching private/internal URLs |

## Optional skill

Pi does not load the skill from this package anymore. If you prefer the script-based skill (for example, to read the instructions yourself or to use it outside pi), copy `skills/duckduckgo-search` from the installed package into your skills directory:

```bash
mkdir -p ~/.pi/agent/skills
cp -r ~/.pi/agent/npm/node_modules/@toninho09/duckduckgo-search/skills/duckduckgo-search ~/.pi/agent/skills/
```

Then run it from the skill directory, or let the agent use it via `/skill:duckduckgo-search`:

```bash
./scripts/search.js "query" -n 5 --region br-pt --safe strict
./scripts/content.js https://example.com --start 8000 --max 4000
```

## Notes

- Keep it under ~30 searches per minute; DuckDuckGo rate-limits abusive clients. If a search returns a block message, wait a few minutes and retry.
- `duckduckgo_fetch_content` (and `content.js`) refuses URLs that resolve to loopback/private/link-local/metadata addresses (SSRF guard, covering IPv4, IPv6, and alternate IP notations) and re-validates every redirect hop.

## License

[MIT](LICENSE)
