# hostaway-mcp

An [MCP](https://modelcontextprotocol.io) server for the [Hostaway Public API](https://api.hostaway.com/documentation). Connect Claude (or any MCP client) to your own Hostaway account with your own credentials.

> Status: v0.1 scaffold. The API client (auth, rate limiting, pagination) is done; resource tools are being added. Until then, `hostaway_raw_request` can call any GET endpoint.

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

## Configuration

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
npm test           # unit tests (mocked fetch) + stdio smoke test
```

Tools live in `src/tools/<resource>.ts`, each exporting `registerXTools(server, client, { readOnly })`, and are wired up in `src/tools/index.ts`. Use `client.get/post/put/delete` or `client.paginate`, and wrap handlers with `wrap()` from `src/tools/helpers.ts`.

## License

MIT
