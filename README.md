# pressguide

Essentras media placements and reputation services: outlet search, prices, free checkers. pressguide is a local forwarding client for the hosted MCP service at essentras.com: it answers `tools/list` on your own machine from the captured tool definitions and forwards every call to the service, returning the answers exactly as they come back.

## The tools

- **`check_instagram_recovery_path`** — Free and read-only. Required: `situation`.
- **`check_knowledge_panel_readiness`** — Free and read-only.
- **`check_review_removability`** — Free and read-only. Required: `ownership`.
- **`check_wikipedia_notability`** — Free and read-only. Required: `subject`.
- **`find_removal_route`** — Free and read-only. Required: `situation`.
- **`get_outlet`** — Full detail for a single outlet by its id (from a search result), including price, turnaround, authority and audience. Required: `id`.
- **`list_services`** — Every Essentras service beyond single placements (Knowledge Panels, Google review removal, removal from Google, Wikipedia, account recovery and unbans, verification, press plans, AI visibility) with its current USD price or the words "priced per case", refund terms, who decides, and the free chec...
- **`quote_placements`** — Prices a set of outlets and returns line items, any volume discount, the final total, and a checkout_url. Required: `items`.
- **`quote_service`** — The current price of 1 service (and of a tier, when it has tiers), its refund terms, who makes the final decision, and start_url: the page where the buyer reviews and pays. Required: `id`.
- **`search_outlets`** — Searches buyable media placements by budget, authority, geography, topic and link policy.

## Install and run

As an MCP server via npm:

```bash
npx -y @reneturcios/pressguide mcp
```

MCP client configuration:

```json
{
  "mcpServers": {
    "pressguide": {
      "command": "npx",
      "args": ["-y", "@reneturcios/pressguide", "mcp"]
    }
  }
}
```

As a container:

```bash
docker run -i ghcr.io/cloudcorprecords/pressguide
docker run --rm ghcr.io/cloudcorprecords/pressguide check_instagram_recovery_path '<json-args>'
```

## CLI

One binary serves both the command line and the MCP server. Each tool is a subcommand taking a single JSON string with that tool's arguments:

```bash
pressguide check_instagram_recovery_path '{"situation":"hacked"}'
pressguide check_knowledge_panel_readiness '{}'
pressguide --version
```

Exit codes: `0` when the forwarded call succeeds, `1` when the upstream result is an error, and `2` for usage problems such as an unknown subcommand or a malformed JSON argument.

## Configuration

- `PRESSGUIDE_MCP_URL` — Overrides the upstream endpoint. The default is the pinned hosted endpoint, `https://essentras.com/api/mcp`. (The override variable is a reconstruction added by this rebuild.)

The upstream registry record declares no headers on its remote, so pressguide sends no authentication header of any kind — the calls are keyless.

Upstream failures — a JSON-RPC error from the service, a non-2xx response, an unreadable body, or a request that fails outright — are reported to the caller as an error result whose text starts with `pressguide error:`.

## How forwarding works

The first forwarded call opens a session: an `initialize` request (protocol version `2025-03-26`), followed by a `notifications/initialized` notification, then the `tools/call` itself. If the service answers the initialize request with an `Mcp-Session-Id` header, that value is carried on every later request, and the open session is reused for the rest of the process. Replies are accepted either as plain JSON or as server-sent events. Successful results pass through verbatim, including any `isError` flag and any extra fields the service includes. The full captured surface is 10 tools.

## Development

```bash
npm install
npm run build   # tsc -> dist/ (dist/cli.js is the bin)
npm test        # tsx --test test/*.test.ts — stubbed upstream, no network
npm run dev     # run the CLI from source
```

The test suite checks the served tool list against the captured fixture, exercises the session handshake and its reuse, asserts that no `Authorization` header is sent under any environment, and verifies that arguments go upstream untouched and results come back untouched.

## License

MIT — see `LICENSE`. Copyright (c) 2026 Rene Turcios.
