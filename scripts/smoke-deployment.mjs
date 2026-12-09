#!/usr/bin/env node
// Smoke test a deployed hosted server. Vercel CI runs this against each commit's
// deployment and holds production promotion until it passes (Deployment Checks).
//   node scripts/smoke-deployment.mjs                     # in Vercel CI (VERCEL_DEPLOYMENT_URLS)
//   node scripts/smoke-deployment.mjs https://hostaway-mcp.app
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// Vercel CI routes traffic through a proxy with its own CA (SSL_CERT_FILE). Node's
// fetch reads neither by default, so re-run once with them turned on.
const env = process.env;
if (!env.SMOKE_CHILD && (env.SSL_CERT_FILE || env.HTTPS_PROXY || env.https_proxy)) {
  const child = spawnSync(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2)], {
    stdio: "inherit",
    env: {
      ...env,
      SMOKE_CHILD: "1",
      NODE_USE_ENV_PROXY: "1",
      ...(env.SSL_CERT_FILE && !env.NODE_EXTRA_CA_CERTS ? { NODE_EXTRA_CA_CERTS: env.SSL_CERT_FILE } : {}),
    },
  });
  process.exit(child.status ?? 1);
}

const PKG = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

function baseUrl() {
  if (process.argv[2]) return process.argv[2].replace(/\/+$/, "");
  const urls = JSON.parse(process.env.VERCEL_DEPLOYMENT_URLS ?? "{}");
  const host = urls[PKG.name] ?? Object.values(urls)[0];
  if (!host) throw new Error("No URL given and VERCEL_DEPLOYMENT_URLS is empty");
  return `https://${host}`;
}

const base = baseUrl();
let failed = 0;

async function check(name, fn) {
  try {
    await fn();
    console.log(`ok   ${name}`);
  } catch (err) {
    failed++;
    const cause = err instanceof Error && err.cause ? ` (${err.cause.code ?? ""} ${err.cause.message ?? err.cause})` : "";
    console.log(`FAIL ${name}: ${err instanceof Error ? err.message : err}${cause}`);
  }
}

function expect(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function get(path, init) {
  const res = await fetch(base + path, { redirect: "manual", ...init });
  return { res, text: await res.text() };
}

console.log(`Smoke testing ${base} (expect version ${PKG.version}, node ${process.version})`);

await check("GET /healthz reports this version", async () => {
  const { res, text } = await get("/healthz");
  expect(res.status === 200, `status ${res.status}`);
  const body = JSON.parse(text);
  expect(body.ok === true, "ok is not true");
  expect(body.version === PKG.version, `version ${body.version}`);
});

await check("GET / landing page", async () => {
  const { res, text } = await get("/");
  expect(res.status === 200, `status ${res.status}`);
  expect(text.includes("/mcp") && text.includes("not affiliated"), "missing connector URL or notice");
  const csp = res.headers.get("content-security-policy") ?? "";
  expect(csp.includes("script-src 'self' 'sha256-"), `CSP doesn't allow the page's scripts: ${csp}`);
});

await check("Open Graph tags and share image", async () => {
  const { text } = await get("/");
  for (const key of ["og:title", "og:description", "og:url", "og:image", "og:image:width", "og:image:alt", "twitter:card", "twitter:image"]) {
    expect(text.includes(`"${key}"`), `missing ${key}`);
  }
  const image = text.match(/property="og:image" content="([^"]+)"/)?.[1];
  const res = await fetch(new URL(new URL(image).pathname, base));
  expect(res.status === 200 && (res.headers.get("content-type") ?? "").startsWith("image/png"), `og:image ${res.status}`);
});

for (const path of ["/privacy", "/terms", "/favicon.svg", "/icon-512.png"]) {
  await check(`GET ${path}`, async () => {
    const { res } = await get(path);
    expect(res.status === 200, `status ${res.status}`);
  });
}

await check("OAuth authorization server metadata", async () => {
  const { res, text } = await get("/.well-known/oauth-authorization-server");
  expect(res.status === 200, `status ${res.status}`);
  const m = JSON.parse(text);
  for (const k of ["issuer", "authorization_endpoint", "token_endpoint", "registration_endpoint"]) expect(m[k], `missing ${k}`);
});

await check("OAuth protected resource metadata", async () => {
  const { res, text } = await get("/.well-known/oauth-protected-resource/mcp");
  expect(res.status === 200, `status ${res.status}`);
  expect(JSON.parse(text).authorization_servers?.length, "no authorization_servers");
});

await check("POST /mcp without a token asks for OAuth", async () => {
  const { res } = await get("/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
  });
  expect(res.status === 401, `status ${res.status}`);
  expect((res.headers.get("www-authenticate") ?? "").includes("resource_metadata"), "no resource_metadata in WWW-Authenticate");
});

await check("Dynamic client registration", async () => {
  const { res, text } = await get("/register", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ client_name: "smoke-test", redirect_uris: ["https://example.com/callback"], token_endpoint_auth_method: "none" }),
  });
  expect(res.status === 201 || res.status === 200, `status ${res.status}`);
  expect(JSON.parse(text).client_id, "no client_id");
});

if (failed) {
  console.log(`${failed} check(s) failed`);
  process.exit(1);
}
console.log("All checks passed");
