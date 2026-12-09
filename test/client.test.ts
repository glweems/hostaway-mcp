import { test } from "node:test";
import assert from "node:assert/strict";
import { HostawayClient, HostawayApiError } from "../src/client.js";
import { loadConfig } from "../src/config.js";

type Call = { url: string; init: RequestInit };
function mockFetch(handlers: Array<(c: Call) => Response>): Call[] {
  const calls: Call[] = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    const c = { url: String(url), init };
    calls.push(c);
    const h = handlers.shift();
    if (!h) throw new Error("unexpected fetch " + url);
    return h(c);
  }) as typeof fetch;
  return calls;
}
const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

const cfg = (extra: Record<string, string> = {}) =>
  loadConfig({ HOSTAWAY_ACCOUNT_ID: "123", HOSTAWAY_API_KEY: "secret", HOSTAWAY_MAX_RETRIES: "2", ...extra });

test("config requires credentials", () => {
  assert.throws(() => loadConfig({}), /HOSTAWAY_ACCOUNT_ID/);
  assert.equal(cfg({ HOSTAWAY_READ_ONLY: "true" }).readOnly, true);
});

test("mints token then calls with bearer", async () => {
  const calls = mockFetch([
    () => json(200, { token_type: "Bearer", expires_in: 1, access_token: "tok1" }),
    () => json(200, { status: "success", result: [{ id: 1 }], count: 1 }),
  ]);
  const c = new HostawayClient(cfg());
  const res = await c.get("/listings", { limit: 1 });
  assert.deepEqual(res.result, [{ id: 1 }]);
  assert.match(String(calls[0].init.body), /grant_type=client_credentials&client_id=123&client_secret=secret&scope=general/);
  assert.equal((calls[1].init.headers as Record<string, string>).Authorization, "Bearer tok1");
});

test("refreshes token on 403 and retries", async () => {
  const calls = mockFetch([
    () => json(403, { status: "fail", message: "expired" }),
    () => json(200, { access_token: "tok2" }),
    () => json(200, { status: "success", result: { id: 9 } }),
  ]);
  const c = new HostawayClient(cfg({ HOSTAWAY_ACCESS_TOKEN: "old" }));
  const res = await c.get("/listings/9");
  assert.deepEqual(res.result, { id: 9 });
  assert.equal((calls[2].init.headers as Record<string, string>).Authorization, "Bearer tok2");
});

test("retries 429 using retry-after timestamp", async () => {
  mockFetch([
    () => json(429, {}, { "x-ratelimit-retry-after": String(Math.floor(Date.now() / 1000)) }),
    () => json(200, { status: "success", result: [] }),
  ]);
  const c = new HostawayClient(cfg({ HOSTAWAY_ACCESS_TOKEN: "t" }));
  const res = await c.get("/listings");
  assert.equal(res.status, "success");
});

test("fail envelope throws clean error", async () => {
  mockFetch([() => json(200, { status: "fail", result: "Listing not found" })]);
  const c = new HostawayClient(cfg({ HOSTAWAY_ACCESS_TOKEN: "t" }));
  await assert.rejects(c.get("/listings/1"), (e: unknown) => e instanceof HostawayApiError && /Listing not found/.test(e.message));
});

test("paginates with limit/offset", async () => {
  const calls = mockFetch([
    () => json(200, { status: "success", result: [1, 2], count: 5 }),
    () => json(200, { status: "success", result: [3, 4], count: 5 }),
    () => json(200, { status: "success", result: [5], count: 5 }),
  ]);
  const c = new HostawayClient(cfg({ HOSTAWAY_ACCESS_TOKEN: "t" }));
  const { items, total, truncated } = await c.paginate<number>("/listings", {}, { pageSize: 2 });
  assert.deepEqual(items, [1, 2, 3, 4, 5]);
  assert.equal(total, 5);
  assert.equal(truncated, false);
  assert.match(calls[2].url, /limit=2&offset=4/);
});
