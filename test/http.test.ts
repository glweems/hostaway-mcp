import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { createHash, randomBytes } from "node:crypto";
import { Sealer } from "../src/http/seal.js";
import { createApp } from "../src/http/app.js";

const SECRET = "test-secret-test-secret-test-secret-0123";

test("sealed tokens round-trip and reject tampering, wrong type, expiry, wrong key", () => {
  const s = new Sealer(SECRET);
  const t = s.seal("access", { a: 1 }, 60);
  assert.equal(s.open<{ a: number }>("access", t)?.a, 1);
  assert.equal(s.open("refresh", t), undefined);
  const tampered = t.slice(0, -3) + (t.endsWith("A") ? "BBB" : "AAA");
  assert.equal(s.open("access", tampered), undefined);
  assert.equal(s.open("access", s.seal("access", { a: 1 }, -1)), undefined);
  assert.equal(new Sealer("another-secret-another-secret-another").open("access", t), undefined);
  // rotation: old tokens still open with the previous secret configured
  assert.equal(new Sealer("new-secret-new-secret-new-secret-new-1", SECRET).open<{ a: number }>("access", t)?.a, 1);
  assert.throws(() => new Sealer("short"));
});

// ---- end-to-end OAuth + MCP against a fake Hostaway API ----

let hostaway: Server;
let mcp: Server;
let base: string;
const calls: string[] = [];

before(async () => {
  hostaway = createServer((req, res) => {
    calls.push(`${req.method} ${req.url} ${req.headers.authorization ?? ""}`);
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      res.setHeader("Content-Type", "application/json");
      if (req.url === "/v1/accessTokens") {
        const p = new URLSearchParams(body);
        if (p.get("client_id") === "123" && p.get("client_secret") === "good") {
          res.end(JSON.stringify({ token_type: "Bearer", access_token: "ha-token" }));
        } else {
          res.statusCode = 403;
          res.end(JSON.stringify({ status: "fail", message: "bad creds" }));
        }
        return;
      }
      if (req.headers.authorization !== "Bearer ha-token") {
        res.statusCode = 403;
        res.end(JSON.stringify({ status: "fail" }));
        return;
      }
      res.end(JSON.stringify({ status: "success", result: [{ id: 1, name: "Beach House" }], count: 1 }));
    });
  });
  await new Promise<void>((r) => hostaway.listen(0, r));
  const hp = (hostaway.address() as AddressInfo).port;
  const app = createApp({
    secret: SECRET,
    env: { HOSTAWAY_BASE_URL: `http://127.0.0.1:${hp}/v1`, HOSTAWAY_MAX_RETRIES: "0" },
  });
  mcp = app.listen(0);
  await new Promise((r) => mcp.once("listening", r));
  base = `http://localhost:${(mcp.address() as AddressInfo).port}`;
});

after(() => {
  hostaway.close();
  mcp.close();
});

async function signIn(apiKey: string, access: "read" | "write") {
  const reg = await fetch(`${base}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ redirect_uris: ["https://claude.ai/api/mcp/auth_callback"], token_endpoint_auth_method: "none", client_name: "Test <App>" }),
  });
  assert.equal(reg.status, 201);
  const client = (await reg.json()) as { client_id: string };

  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const authUrl = new URL(`${base}/authorize`);
  for (const [k, v] of Object.entries({
    response_type: "code",
    client_id: client.client_id,
    redirect_uri: "https://claude.ai/api/mcp/auth_callback",
    code_challenge: challenge,
    code_challenge_method: "S256",
    state: "xyz",
    resource: `${base}/mcp`,
  }))
    authUrl.searchParams.set(k, v);
  const page = await fetch(authUrl);
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.ok(html.includes("Test &lt;App&gt;"), "client name is escaped");
  const sealedRequest = /name="request" value="([^"]+)"/.exec(html)![1];

  const login = await fetch(`${base}/oauth/login`, {
    method: "POST",
    redirect: "manual",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ request: sealedRequest, accountId: "123", apiKey, access }),
  });
  return { login, client, verifier };
}

test("bad Hostaway credentials re-show the form with an error", async () => {
  const { login } = await signIn("wrong", "read");
  assert.equal(login.status, 401);
  assert.match(await login.text(), /rejected that account ID/);
});

test("favicon is served and pages link it", async () => {
  const ico = await fetch(`${base}/favicon.ico`);
  assert.equal(ico.status, 200);
  assert.match(await (await fetch(`${base}/`)).text(), /rel="icon"/);
  for (const p of ["/privacy", "/terms"]) {
    const r = await fetch(base + p);
    assert.equal(r.status, 200);
    assert.match(await r.text(), /not affiliated/i);
  }
});

test("discovery metadata is served", async () => {
  const prm = (await (await fetch(`${base}/.well-known/oauth-protected-resource/mcp`)).json()) as { resource: string };
  assert.equal(prm.resource, `${base}/mcp`);
  const as = (await (await fetch(`${base}/.well-known/oauth-authorization-server`)).json()) as { registration_endpoint: string };
  assert.equal(as.registration_endpoint, `${base}/register`);
  const unauth = await fetch(`${base}/mcp`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  assert.equal(unauth.status, 401);
  assert.match(unauth.headers.get("www-authenticate") ?? "", /resource_metadata=/);
});

for (const access of ["read", "write"] as const) {
  test(`full sign-in (${access}) then MCP tool call`, async () => {
    const { login, client, verifier } = await signIn("good", access);
    assert.equal(login.status, 302);
    const redirect = new URL(login.headers.get("location")!);
    assert.equal(redirect.origin + redirect.pathname, "https://claude.ai/api/mcp/auth_callback");
    assert.equal(redirect.searchParams.get("state"), "xyz");

    const tokenRes = await fetch(`${base}/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: redirect.searchParams.get("code")!,
        code_verifier: verifier,
        client_id: client.client_id,
        redirect_uri: "https://claude.ai/api/mcp/auth_callback",
      }),
    });
    assert.equal(tokenRes.status, 200, await tokenRes.clone().text());
    const tokens = (await tokenRes.json()) as { access_token: string; refresh_token: string; scope: string };
    assert.equal(tokens.scope, access === "read" ? "hostaway:read" : "hostaway:read hostaway:write");
    assert.ok(!tokens.access_token.includes("good"), "API key is not visible in the token");

    const rpc = async (method: string, params: unknown, token = tokens.access_token) => {
      const r = await fetch(`${base}/mcp`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      });
      assert.equal(r.status, 200, await r.clone().text());
      return (await r.json()) as { result: any };
    };
    const init = await rpc("initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "t", version: "0" } });
    assert.equal(init.result.serverInfo.icons[0].src, `${base}/favicon.svg`);
    const tools = (await rpc("tools/list", {})).result.tools as { name: string }[];
    for (const t of tools as any[]) {
      assert.ok(t.annotations?.title, `${t.name} has a title annotation`);
      assert.equal(t.annotations.destructiveHint, !t.annotations.readOnlyHint, `${t.name} hints are consistent`);
      assert.ok(t.name.length <= 64);
    }
    const writes = tools.filter((t) => /^hostaway_(create|update|delete|cancel)_/.test(t.name));
    if (access === "read") assert.equal(writes.length, 0);
    else assert.ok(writes.length > 10);

    const listings = await rpc("tools/call", { name: "hostaway_list_listings", arguments: {} });
    assert.match(listings.result.content[0].text, /Beach House/);

    // refresh token works and keeps the access level
    const refreshed = await fetch(`${base}/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: tokens.refresh_token, client_id: client.client_id }),
    });
    assert.equal(refreshed.status, 200);
    assert.equal(((await refreshed.json()) as { scope: string }).scope, tokens.scope);

    // a refresh token is not an access token
    const misuse = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { Authorization: `Bearer ${tokens.refresh_token}`, "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(misuse.status, 401);
  });
}
