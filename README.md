<img src="assets/icon-rounded.svg" alt="" width="72" height="72">

# Hostaway MCP

[![npm](https://img.shields.io/npm/v/hostaway-mcp-server)](https://www.npmjs.com/package/hostaway-mcp-server)
[![MCP Registry](https://img.shields.io/badge/MCP_Registry-io.github.glweems%2Fhostaway--mcp-blue)](https://registry.modelcontextprotocol.io/v0/servers?search=io.github.glweems/hostaway-mcp)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

> Independent open-source project. Not affiliated with or endorsed by Hostaway.

MCP server for the Hostaway API. Connect Claude, ChatGPT or Cursor to your Hostaway account and manage listings, reservations, calendars and guest messages.

It covers the full [Hostaway Public API](https://api.hostaway.com/documentation) in 129 tools, including listings, reservations, calendars, guest conversations, reviews, finances, tasks and webhooks. Sign in with your own Hostaway account ID and API key, and choose read-only or read/write access.

## Quick install

**Hosted connector URL:** `https://hostaway-mcp.app/mcp` (sign in with your Hostaway account ID and API key when prompted)

[![Add to Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=hostaway&config=eyJ1cmwiOiJodHRwczovL2hvc3Rhd2F5LW1jcC5hcHAvbWNwIn0%3D)
[![Add to VS Code](https://img.shields.io/badge/VS_Code-Add_Hostaway-0098FF?logo=visualstudiocode&logoColor=white)](https://insiders.vscode.dev/redirect/mcp/install?name=hostaway&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fhostaway-mcp.app%2Fmcp%22%7D)
[![Add to VS Code Insiders](https://img.shields.io/badge/VS_Code_Insiders-Add_Hostaway-24bfa5?logo=visualstudiocode&logoColor=white)](https://insiders.vscode.dev/redirect/mcp/install?name=hostaway&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fhostaway-mcp.app%2Fmcp%22%7D&quality=insiders)

- **Claude** (claude.ai, Desktop, mobile): Settings → Connectors → Add custom connector → paste the URL → Connect.
- **ChatGPT**: Settings → Apps & Connectors → Advanced settings → enable Developer mode, then Create → paste the URL → Authentication: OAuth.
- **Claude Code**: `claude mcp add --transport http hostaway https://hostaway-mcp.app/mcp`, then `/mcp` to sign in.

**Run locally (stdio)** with your credentials in env vars, in any MCP client:

```json
{
  "mcpServers": {
    "hostaway": {
      "command": "npx",
      "args": ["-y", "hostaway-mcp-server"],
      "env": {
        "HOSTAWAY_ACCOUNT_ID": "your-account-id",
        "HOSTAWAY_API_KEY": "your-api-key",
        "HOSTAWAY_READ_ONLY": "true"
      }
    }
  }
}
```

Claude Code: `claude mcp add hostaway -e HOSTAWAY_ACCOUNT_ID=... -e HOSTAWAY_API_KEY=... -- npx -y hostaway-mcp-server`

The rest of this README covers running from source and self-hosting.

## 1. Get your Hostaway credentials

In the Hostaway dashboard go to **Settings → Hostaway API** and create an API key. You need:

- **Account ID** → `HOSTAWAY_ACCOUNT_ID`
- **API key (client secret)** → `HOSTAWAY_API_KEY`

The server exchanges these for an access token (`POST /v1/accessTokens`) at first use and refreshes it automatically if Hostaway rejects it. Your key never leaves your machine except to call Hostaway.

## 2. Install

Requires Node.js 18+.

```bash
git clone https://github.com/glweems/hostaway-mcp.git
cd hostaway-mcp
npm install        # also builds dist/
```

## 3. Connect a client

### Claude Desktop

Edit `claude_desktop_config.json` (macOS: `~/Library/Application Support/Claude/`, Windows: `%APPDATA%\Claude\`):

```json
{
  "mcpServers": {
    "hostaway": {
      "command": "node",
      "args": ["/absolute/path/to/hostaway-mcp/dist/index.js"],
      "env": {
        "HOSTAWAY_ACCOUNT_ID": "your-account-id",
        "HOSTAWAY_API_KEY": "your-api-key"
      }
    }
  }
}
```

Restart Claude Desktop.

### Claude Code

```bash
claude mcp add hostaway \
  -e HOSTAWAY_ACCOUNT_ID=your-account-id \
  -e HOSTAWAY_API_KEY=your-api-key \
  -- node /absolute/path/to/hostaway-mcp/dist/index.js
```

Add `--scope user` to make it available in every project.

Then ask Claude to "check my Hostaway connection".

## Tools

129 tools cover the Hostaway Public API (70 remain in read-only mode). Names start with `hostaway_`.

| Area | Examples |
| --- | --- |
| Listings | list/get/create/update/delete listings, images, Airbnb export, units, fee settings, rental agreements, pricing settings, tax settings, cancellation policies |
| Reservations | list (filters, `afterId` cursor)/get/create/update/delete, cancel, no-show, change log, finance fields, payment cards (tokens only), coupons |
| Calendar | get calendar, update a date range, batch intervals, price quote, seasonal rules |
| Conversations | list/get conversations and messages, send message, message templates (raw and filled per reservation) |
| Guest payments | list/get charges, record offline charges and refunds, auto-payment rules, Stripe key and SetupIntent |
| Finance | standard/consolidated/calculated/listing-financials reports, custom formulas, owner statements, expenses & extras |
| Reviews | list/get reviews, respond to a review |
| Webhooks | unified, reservation and conversation-message webhooks (CRUD) and their delivery logs |
| Tasks, users, custom fields | tasks CRUD, users, user groups, custom fields CRUD |
| Reference | amenities, bed types, property types, countries, currencies, languages, timezones |

Every write tool says so in its description and asks the model to confirm with you first; payment and guest-facing tools carry an extra warning. Tool annotations (`readOnlyHint`, `destructiveHint`) are set so clients can prompt before writes. Endpoints are defined declaratively in `src/tools/<resource>.ts` and registered by `src/tools/endpoint.ts`.

Not exposed on purpose: adding a raw credit card number (`POST /paymentCards/{reservationId}`); use a provider token with `hostaway_add_reservation_payment_method_id` instead. Token endpoints are handled by the client itself.

## Hosted server (Claude & ChatGPT connector)

The hosted server speaks MCP over Streamable HTTP at `/mcp` and runs its own OAuth 2.1 sign-in (dynamic client registration + PKCE), which is what Claude and ChatGPT custom connectors expect. Hostaway has no OAuth for third-party apps, so the sign-in page asks for the user's **account ID** and **API key**, checks them against Hostaway, and lets the user choose **read-only** (write tools are not even listed) or **read and write**.

### Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fglweems%2Fhostaway-mcp&env=HOSTAWAY_MCP_SECRET&envDescription=Random%20secret%20(32%2B%20chars)%20used%20to%20encrypt%20users%27%20Hostaway%20credentials.%20Generate%20with%3A%20openssl%20rand%20-base64%2032)

Or by hand:

1. In Vercel, **Add New → Project** and import this GitHub repo. Leave the framework preset as is; `vercel.json` sets the build.
2. Add an environment variable `HOSTAWAY_MCP_SECRET` (Production) set to a random string: `openssl rand -base64 32`.
3. Deploy. Every push to `master` redeploys.
4. Open the deployment's URL: the landing page shows the connector URL, `https://<your-domain>/mcp`.

Preview deployments are behind Vercel Authentication by default, so connect clients to the production URL.

### Connect a client

- **Claude** (claude.ai, Desktop, mobile): Settings → Connectors → Add custom connector → paste `https://<your-domain>/mcp` → Connect.
- **ChatGPT**: Settings → Apps & Connectors → Advanced → enable Developer mode, then Create → paste the URL → Authentication: OAuth.
- **Claude Code**: `claude mcp add --transport http hostaway https://<your-domain>/mcp`, then `/mcp` to sign in.

### How credentials are kept

The hosted server publishes a [privacy policy](https://hostaway-mcp.app/privacy) and [terms](https://hostaway-mcp.app/terms) (`src/http/pages.ts`); edit them if you run your own instance.


The server has no database. A user's account ID, API key, access choice and a Hostaway access token are encrypted with AES-256-GCM (key derived from `HOSTAWAY_MCP_SECRET`) into the OAuth tokens the client holds. Only this server can read them. Access tokens last 24 hours and are refreshed automatically; refresh tokens last 180 days.

Trade-offs of being stateless:

- One user can't be signed out server-side. They remove the connector, or rotate their Hostaway API key to kill every token made with it.
- Rotating `HOSTAWAY_MCP_SECRET` signs everyone out. To rotate without that, move the old value to `HOSTAWAY_MCP_SECRET_PREVIOUS` for 180 days.

### Hosted server settings

| Variable | Required | Purpose |
| --- | --- | --- |
| `HOSTAWAY_MCP_SECRET` | yes | 32+ random characters; encrypts all tokens |
| `HOSTAWAY_MCP_SECRET_PREVIOUS` | no | Old secret still accepted during rotation |
| `PUBLIC_URL` | no | Public base URL (OAuth issuer). Defaults to the Vercel production domain, else the request's host |
| `HOSTAWAY_READ_ONLY` | no | `true` forces every user to read-only |

Run it locally with `npm run dev:http` (port 3000, `PORT` to change) and point a client at `http://localhost:3000/mcp`.

## Configuration (stdio)

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `HOSTAWAY_ACCOUNT_ID` | yes* | | Hostaway account ID (OAuth client_id) |
| `HOSTAWAY_API_KEY` | yes* | | Hostaway API key (OAuth client_secret) |
| `HOSTAWAY_ACCESS_TOKEN` | no | | Use an existing token instead of minting one. *If set alone, the ID/key are optional but the token can't be refreshed. |
| `HOSTAWAY_READ_ONLY` | no | `false` | `true` registers only read tools, so Claude can't create, change, or delete anything |
| `HOSTAWAY_BASE_URL` | no | `https://api.hostaway.com/v1` | Override the API base URL |
| `HOSTAWAY_MAX_RETRIES` | no | `5` | Retries for rate limits (429), network errors, and GET 5xx |

Tip: start with `HOSTAWAY_READ_ONLY=true` until you trust the setup.

## How the client behaves

- **Auth:** client-credentials token, cached in memory, re-minted once on 401/403.
- **Rate limits:** throttles itself to 190 requests per 10 s (Hostaway allows 200). On 429 it waits until `X-RateLimit-Retry-After` (a Unix timestamp) and retries with exponential backoff and jitter.
- **Pagination:** list tools take `limit`/`offset`; the client can also walk all pages up to a cap.
- **Errors:** Hostaway `"status": "fail"` responses and HTTP errors become readable tool errors instead of crashes.

## Development

```bash
npm run dev        # run from source with tsx
npm run build      # compile to dist/
npm run dev:http   # hosted HTTP + OAuth server from source
npm test           # unit tests (mocked fetch), OAuth/HTTP end-to-end, stdio smoke test
```

Tools live in `src/tools/<resource>.ts`, each exporting `registerXTools(server, client, { readOnly })`, and are wired up in `src/tools/index.ts`. Use `client.get/post/put/delete` or `client.paginate`, and wrap handlers with `wrap()` from `src/tools/helpers.ts`.

## CI and production deploys

[Vercel CI](https://vercel.com/docs/ci) runs on every push. `turbo.json` tags the tasks it runs:

| Task | What it checks |
| --- | --- |
| `typecheck` | `tsc --noEmit` |
| `test` | unit, OAuth/HTTP end-to-end and stdio smoke tests |
| `pack:check` | the npm package builds and `server.json` matches `package.json` |
| `smoke:deployment` | waits for the commit's Vercel deployment, then checks `/healthz` (version), landing/legal pages, icons, OAuth metadata, dynamic client registration and that `/mcp` demands a token |

Vercel CI is enabled for this repo (`vercel ci enable`). A Vercel CI Deployment Check (project Settings → Build and Deployment → Deployment Checks → Add Checks → Vercel CI → Deployment) holds each production deployment until these pass, so a broken build never reaches `hostaway-mcp.app`. Run the deployment smoke test by hand with `node scripts/smoke-deployment.mjs https://hostaway-mcp.app`, or everything else locally with `npx turbo run typecheck test pack:check`.

## Releasing

Push a `v*` tag and `.github/workflows/release.yml` publishes to npm and the official MCP Registry. Directory listing copy and submission steps are in [docs/LISTINGS.md](docs/LISTINGS.md).

## License

MIT
