# Directory listings

Copy for MCP directories and the steps to submit to each.

## Copy

- **Name:** Hostaway MCP
- **Short description:** MCP server for the Hostaway API. Connect Claude, ChatGPT or Cursor to your Hostaway account and manage listings, reservations, calendars and guest messages.
- **Long description:** Hostaway MCP connects AI assistants to your Hostaway property management account. It covers the full Hostaway Public API in 129 tools, including listings, reservations, calendars, guest conversations, reviews, finances, tasks and webhooks. Sign in with your own Hostaway account ID and API key, and choose read-only or read/write access. Use the hosted connector at hostaway-mcp.app or run it locally with npx. Unofficial, not affiliated with Hostaway.
- **Remote URL:** https://hostaway-mcp.app/mcp (Streamable HTTP, OAuth)
- **npm:** `npx -y hostaway-mcp-server` (env: `HOSTAWAY_ACCOUNT_ID`, `HOSTAWAY_API_KEY`, optional `HOSTAWAY_READ_ONLY`)
- **Website:** https://hostaway-mcp.app
- **Repo:** https://github.com/glweems/hostaway-mcp
- **Icon:** https://hostaway-mcp.app/icon-512.png
- **Category:** Business / Property management / Travel & hospitality
- **Tags:** mcp, mcp-server, hostaway, vacation-rental, property-management, short-term-rental, claude, chatgpt, ai-tools

## 1. npm and the official MCP Registry (automated)

`.github/workflows/release.yml` publishes both when a `v*` tag is pushed.

1. Create an npm account if needed, then an **Automation** access token (npmjs.com → Access Tokens → Generate New Token → Classic → Automation).
2. Add it to the repo as secret `NPM_TOKEN` (GitHub → Settings → Secrets and variables → Actions).
3. Push a tag matching `package.json`'s version: `git tag v0.3.0 && git push origin v0.3.0`.

The registry name `io.github.glweems/hostaway-mcp` is verified through GitHub OIDC, and `package.json`'s `mcpName` proves the npm package belongs to it. PulseMCP and other aggregators import from the registry automatically.

To release a new version: bump `version` in `package.json`, `src/version.ts` and both places in `server.json`, commit, tag, push.

## 2. Smithery

smithery.ai → sign in with GitHub → **Publish server** (smithery.ai/new) → choose the URL option → `https://hostaway-mcp.app/mcp`. It scans the server's tools through the OAuth flow; sign in with Hostaway credentials when asked.

## 3. Glama

glama.ai/mcp/servers → **Add server** → paste the repo URL. `glama.json` in the repo names `glweems` as maintainer so the listing can be claimed with the same GitHub account.

## 4. PulseMCP

Picks up servers from the official registry within about a week. To speed it up: pulsemcp.com/submit → paste the repo URL.

## 5. mcp.so

mcp.so → **Submit** (top nav) → sign in → paste the repo URL and the short description.

## Also worth doing

- GitHub repo **About**: description above, website `https://hostaway-mcp.app`, the topics above. Settings → General → Social preview: upload `assets/social-preview.png`.
- awesome-mcp-servers (github.com/punkpeye/awesome-mcp-servers): open a PR adding a line under a fitting category.
