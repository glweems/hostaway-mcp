/**
 * Hosted (remote) Hostaway MCP server: Streamable HTTP transport + OAuth sign-in.
 *
 * Routes
 *   GET  /                                   landing page with the connector URL
 *   POST /mcp                                MCP endpoint (Bearer token required)
 *   GET  /.well-known/oauth-protected-resource[/mcp]
 *   GET  /.well-known/oauth-authorization-server
 *   POST /register, GET /authorize, POST /token   (OAuth, from the MCP SDK)
 *   POST /oauth/login                        sign-in form submit
 *
 * Runs stateless: a fresh McpServer per request, no sessions, no database.
 */
import express, { type NextFunction, type Request, type RequestHandler, type Response } from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { mcpAuthRouter } from "@modelcontextprotocol/sdk/server/auth/router.js";
import { requireBearerAuth } from "@modelcontextprotocol/sdk/server/auth/middleware/bearerAuth.js";
import { HostawayApiError, HostawayClient } from "../client.js";
import { loadServerSettings } from "../config.js";
import { registerAllTools } from "../tools/index.js";
import { fileURLToPath } from "node:url";
import { VERSION, WEBSITE_URL, serverIcons } from "../version.js";
import { Sealer } from "./seal.js";
import { HostawayOAuthProvider, SCOPE_READ, SCOPE_WRITE, sendHtml, type Grant } from "./provider.js";
import { ANALYTICS_STUB, COPY_SCRIPT, errorPage, landingPage, loginPage, privacyPage, termsPage } from "./pages.js";
import { createHash } from "node:crypto";

const hash = (js: string) => `sha256-${createHash("sha256").update(js).digest("base64")}`;
const PUBLIC_PAGE = { analytics: true, scriptHashes: [hash(ANALYTICS_STUB)] };
const LANDING_PAGE = { analytics: true, scriptHashes: [hash(ANALYTICS_STUB), hash(COPY_SCRIPT)] };

export interface AppOptions {
  /** Encryption secret. Defaults to HOSTAWAY_MCP_SECRET. */
  secret?: string;
  previousSecret?: string;
  /** Public base URL, e.g. https://hostaway-mcp.vercel.app. Defaults to PUBLIC_URL, else the request's own origin. */
  publicUrl?: string;
  env?: NodeJS.ProcessEnv;
}

const LOGIN_PATH = "/oauth/login";
const MCP_PATH = "/mcp";

export function createApp(options: AppOptions = {}): express.Express {
  const env = options.env ?? process.env;
  const sealer = new Sealer(options.secret ?? env.HOSTAWAY_MCP_SECRET ?? "", options.previousSecret ?? env.HOSTAWAY_MCP_SECRET_PREVIOUS);
  const settings = loadServerSettings(env);
  const fixedUrl = resolvePublicUrl(options.publicUrl, env);
  const provider = new HostawayOAuthProvider({ sealer, loginPath: LOGIN_PATH, forceReadOnly: settings.readOnly });

  const app = express();
  app.disable("x-powered-by");
  // Vercel (and most hosts) sit one proxy hop in front; needed for correct protocol and client IPs.
  app.set("trust proxy", 1);

  const originOf = (req: Request) => fixedUrl ?? `${req.protocol}://${req.get("host")}`;

  const buildAuthRouter = (origin: string, rateLimit: boolean): RequestHandler => {
    // The SDK's per-endpoint rate limiting is in-memory; it can only be set up at startup.
    const rl = rateLimit ? {} : { rateLimit: false as const };
    return mcpAuthRouter({
      provider,
      issuerUrl: new URL(origin),
      resourceServerUrl: new URL(MCP_PATH, origin),
      scopesSupported: [SCOPE_READ, SCOPE_WRITE],
      resourceName: "Hostaway",
      serviceDocumentationUrl: new URL("https://github.com/glweems/hostaway-mcp"),
      authorizationOptions: rl,
      tokenOptions: rl,
      clientRegistrationOptions: rl,
    });
  };

  // With a known public URL there is one router. Otherwise (local runs, unknown hosts)
  // build one per request origin, cached.
  const fixedRouter = fixedUrl ? buildAuthRouter(fixedUrl, true) : undefined;
  const routers = new Map<string, RequestHandler>();
  const routerFor = (origin: string): RequestHandler => {
    if (fixedRouter) return fixedRouter;
    let r = routers.get(origin);
    if (!r) {
      if (routers.size > 50) routers.clear();
      r = buildAuthRouter(origin, false);
      routers.set(origin, r);
    }
    return r;
  };

  // Icons and robots.txt. On Vercel the CDN serves public/ before this function runs;
  // this covers local and other Node hosts.
  app.use(express.static(fileURLToPath(new URL("../../public", import.meta.url)), { index: false, maxAge: "1d" }));

  app.get("/", (req, res) => {
    const origin = originOf(req);
    sendHtml(res, 200, landingPage(new URL(MCP_PATH, origin).href, origin), LANDING_PAGE);
  });
  app.get("/privacy", (_req, res) => sendHtml(res, 200, privacyPage(originOf(_req)), PUBLIC_PAGE));
  app.get("/terms", (_req, res) => sendHtml(res, 200, termsPage(originOf(_req)), PUBLIC_PAGE));
  app.get("/healthz", (_req, res) => {
    res.json({ ok: true, version: VERSION });
  });

  // Some clients look for resource metadata at the root rather than under /mcp.
  app.get("/.well-known/oauth-protected-resource", (req, res) => {
    const origin = originOf(req);
    res.set("Access-Control-Allow-Origin", "*").json({
      resource: new URL(MCP_PATH, origin).href,
      authorization_servers: [new URL(origin).href],
      scopes_supported: [SCOPE_READ, SCOPE_WRITE],
      resource_name: "Hostaway",
    });
  });

  app.use((req, res, next) => routerFor(originOf(req))(req, res, next));

  app.post(LOGIN_PATH, express.urlencoded({ extended: false, limit: "16kb" }), async (req, res) => {
    const body = req.body as Record<string, string | undefined>;
    const request = provider.openAuthRequest(body.request ?? "");
    if (!request) {
      sendHtml(res, 400, errorPage("This sign-in link has expired. Go back to your AI app and connect again."));
      return;
    }
    const accountId = (body.accountId ?? "").trim();
    const apiKey = (body.apiKey ?? "").trim();
    const readOnly = settings.readOnly || body.access !== "write";
    const retry = (status: number, error: string) =>
      sendHtml(
        res,
        status,
        loginPage({
          action: LOGIN_PATH,
          request: body.request!,
          redirectHost: new URL(request.redirectUri).host,
          forceReadOnly: settings.readOnly,
          error,
          accountId,
          readOnly,
        })
      );

    if (!accountId || !apiKey) return retry(400, "Enter both your account ID and API key.");

    let token: string;
    try {
      const client = new HostawayClient({ ...settings, accountId, apiKey, readOnly, maxRetries: 1 });
      token = await client.authenticate();
    } catch (err) {
      const rejected = err instanceof HostawayApiError && err.status >= 400 && err.status < 500;
      console.error(`sign-in failed: ${err instanceof Error ? err.message : err}`);
      return retry(
        rejected ? 401 : 502,
        rejected
          ? "Hostaway rejected that account ID and API key. Check them and try again."
          : "Couldn't reach Hostaway to check your credentials. Try again in a moment."
      );
    }

    const grant: Grant = { accountId, apiKey, token, readOnly };
    res.redirect(302, provider.completeAuthorization(request, grant));
  });

  const bearer: RequestHandler = (req, res, next) =>
    requireBearerAuth({
      verifier: provider,
      resourceMetadataUrl: new URL("/.well-known/oauth-protected-resource/mcp", originOf(req)).href,
    })(req, res, next);

  app.post(MCP_PATH, bearer, express.json({ limit: "4mb" }), async (req, res) => {
    const grant = req.auth?.extra?.grant as Grant | undefined;
    if (!grant) {
      res.status(401).json({ error: "invalid_token" });
      return;
    }
    const client = new HostawayClient({
      ...settings,
      accountId: grant.accountId,
      apiKey: grant.apiKey,
      accessToken: grant.token,
      readOnly: grant.readOnly,
    });
    const server = new McpServer({
      name: "hostaway",
      title: "Hostaway",
      version: VERSION,
      websiteUrl: WEBSITE_URL,
      icons: serverIcons(originOf(req)),
    });
    registerAllTools(server, client, { readOnly: grant.readOnly });
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    res.on("close", () => {
      void transport.close();
      void server.close();
    });
    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (err) {
      console.error("MCP request failed:", err);
      if (!res.headersSent) {
        res.status(500).json({ jsonrpc: "2.0", error: { code: -32603, message: "Internal server error" }, id: null });
      }
    }
  });

  // Stateless server: no SSE stream to resume and no session to delete.
  app.all(MCP_PATH, (_req, res) => {
    res.set("Allow", "POST").status(405).json({
      jsonrpc: "2.0",
      error: { code: -32000, message: "Method not allowed." },
      id: null,
    });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);
    if (!res.headersSent) res.status(500).json({ error: "server_error" });
  });

  return app;
}

/**
 * Public base URL used as the OAuth issuer. PUBLIC_URL wins; on Vercel production
 * deployments the project's production domain is used. Otherwise undefined, and the
 * request's own origin is used.
 */
export function resolvePublicUrl(explicit: string | undefined, env: NodeJS.ProcessEnv): string | undefined {
  const raw =
    explicit ??
    env.PUBLIC_URL ??
    (env.VERCEL_ENV === "production" && env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined);
  return raw?.trim().replace(/\/+$/, "") || undefined;
}
