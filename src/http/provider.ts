/**
 * OAuth 2.1 authorization server for the hosted Hostaway MCP server.
 *
 * Hostaway has no OAuth for third-party apps, so this server runs its own: the MCP
 * client (Claude, ChatGPT) registers dynamically, sends the user to /authorize, the
 * user types their Hostaway account ID + API key and picks read-only or read/write,
 * and the server issues tokens that carry those credentials, encrypted (see seal.ts).
 *
 * Nothing is stored server-side. Trade-offs of that choice:
 * - Tokens cannot be revoked one by one. To cut off a user, they rotate their Hostaway
 *   API key; to cut off everyone, rotate HOSTAWAY_MCP_SECRET.
 * - An authorization code can be replayed within its 5-minute life. PKCE still binds
 *   it to the client that started the flow.
 */
import type { Response } from "express";
import type { AuthorizationParams, OAuthServerProvider } from "@modelcontextprotocol/sdk/server/auth/provider.js";
import type { OAuthRegisteredClientsStore } from "@modelcontextprotocol/sdk/server/auth/clients.js";
import type { AuthInfo } from "@modelcontextprotocol/sdk/server/auth/types.js";
import type { OAuthClientInformationFull, OAuthTokens } from "@modelcontextprotocol/sdk/shared/auth.js";
import {
  InvalidClientMetadataError,
  InvalidGrantError,
  InvalidTokenError,
} from "@modelcontextprotocol/sdk/server/auth/errors.js";
import type { Sealer } from "./seal.js";
import { loginPage } from "./pages.js";

/** What a user granted: their Hostaway credentials and the access level they picked. */
export interface Grant {
  accountId: string;
  apiKey: string;
  /** Hostaway access token minted at sign-in, so tool calls skip re-authenticating. */
  token?: string;
  readOnly: boolean;
}

export interface AuthRequest {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  state?: string;
  resource?: string;
}

interface CodePayload extends AuthRequest {
  grant: Grant;
}

interface TokenPayload {
  clientId: string;
  grant: Grant;
  resource?: string;
}

export const SCOPE_READ = "hostaway:read";
export const SCOPE_WRITE = "hostaway:write";

const AUTH_REQUEST_TTL = 15 * 60;
const CODE_TTL = 5 * 60;
const ACCESS_TTL = 24 * 60 * 60;
const REFRESH_TTL = 180 * 24 * 60 * 60;
const MAX_CLIENT_METADATA = 4096;

export interface ProviderOptions {
  sealer: Sealer;
  /** Path the login form posts to. */
  loginPath: string;
  /** Force every grant to read-only (server operator setting). */
  forceReadOnly: boolean;
}

export class HostawayOAuthProvider implements OAuthServerProvider {
  constructor(private readonly opts: ProviderOptions) {}

  private get sealer(): Sealer {
    return this.opts.sealer;
  }

  /** Clients are stateless too: the client_id is the sealed registration itself. */
  get clientsStore(): OAuthRegisteredClientsStore {
    return {
      getClient: (clientId: string) => this.sealer.open<OAuthClientInformationFull>("client", clientId),
      registerClient: (client) => {
        const issuedAt = Math.floor(Date.now() / 1000);
        const info = { ...client, client_id_issued_at: issuedAt } as Omit<OAuthClientInformationFull, "client_id">;
        if (JSON.stringify(info).length > MAX_CLIENT_METADATA) {
          throw new InvalidClientMetadataError("Client metadata too large.");
        }
        const clientId = this.sealer.seal("client", info);
        return { ...info, client_id: clientId } as OAuthClientInformationFull;
      },
    };
  }

  async authorize(client: OAuthClientInformationFull, params: AuthorizationParams, res: Response): Promise<void> {
    const request: AuthRequest = {
      clientId: client.client_id,
      redirectUri: params.redirectUri,
      codeChallenge: params.codeChallenge,
      state: params.state,
      resource: params.resource?.href,
    };
    const sealed = this.sealer.seal("authreq", request, AUTH_REQUEST_TTL);
    sendHtml(
      res,
      200,
      loginPage({
        action: this.opts.loginPath,
        request: sealed,
        clientName: client.client_name,
        redirectHost: safeHost(params.redirectUri),
        forceReadOnly: this.opts.forceReadOnly,
      })
    );
  }

  /** Called by the login route once the user's credentials checked out. Returns the redirect URL. */
  completeAuthorization(request: AuthRequest, grant: Grant): string {
    const code = this.sealer.seal("code", { ...request, grant } satisfies CodePayload, CODE_TTL);
    const url = new URL(request.redirectUri);
    url.searchParams.set("code", code);
    if (request.state !== undefined) url.searchParams.set("state", request.state);
    return url.href;
  }

  openAuthRequest(sealed: string): AuthRequest | undefined {
    return this.sealer.open<AuthRequest>("authreq", sealed);
  }

  private openCode(client: OAuthClientInformationFull, code: string): CodePayload {
    const payload = this.sealer.open<CodePayload>("code", code);
    if (!payload || payload.clientId !== client.client_id) {
      throw new InvalidGrantError("Invalid or expired authorization code.");
    }
    return payload;
  }

  async challengeForAuthorizationCode(client: OAuthClientInformationFull, code: string): Promise<string> {
    return this.openCode(client, code).codeChallenge;
  }

  async exchangeAuthorizationCode(
    client: OAuthClientInformationFull,
    code: string,
    _codeVerifier?: string,
    redirectUri?: string,
    resource?: URL
  ): Promise<OAuthTokens> {
    const payload = this.openCode(client, code);
    if (redirectUri !== undefined && redirectUri !== payload.redirectUri) {
      throw new InvalidGrantError("redirect_uri does not match the authorization request.");
    }
    if (resource && payload.resource && resource.href !== payload.resource) {
      throw new InvalidGrantError("resource does not match the authorization request.");
    }
    return this.issueTokens({ clientId: client.client_id, grant: payload.grant, resource: payload.resource });
  }

  async exchangeRefreshToken(client: OAuthClientInformationFull, refreshToken: string): Promise<OAuthTokens> {
    const payload = this.sealer.open<TokenPayload>("refresh", refreshToken);
    if (!payload || payload.clientId !== client.client_id) {
      throw new InvalidGrantError("Invalid or expired refresh token.");
    }
    return this.issueTokens({ clientId: payload.clientId, grant: payload.grant, resource: payload.resource });
  }

  async verifyAccessToken(token: string): Promise<AuthInfo> {
    const payload = this.sealer.open<TokenPayload>("access", token);
    if (!payload || typeof payload.exp !== "number") throw new InvalidTokenError("Invalid or expired access token.");
    const grant = this.effectiveGrant(payload.grant);
    return {
      token,
      clientId: payload.clientId,
      scopes: scopesFor(grant),
      expiresAt: payload.exp,
      resource: payload.resource ? new URL(payload.resource) : undefined,
      extra: { grant },
    };
  }

  private effectiveGrant(grant: Grant): Grant {
    return this.opts.forceReadOnly ? { ...grant, readOnly: true } : grant;
  }

  private issueTokens(payload: TokenPayload): OAuthTokens {
    const grant = this.effectiveGrant(payload.grant);
    const body = { ...payload, grant };
    return {
      access_token: this.sealer.seal("access", body, ACCESS_TTL),
      token_type: "Bearer",
      expires_in: ACCESS_TTL,
      refresh_token: this.sealer.seal("refresh", body, REFRESH_TTL),
      scope: scopesFor(grant).join(" "),
    };
  }
}

export function scopesFor(grant: Grant): string[] {
  return grant.readOnly ? [SCOPE_READ] : [SCOPE_READ, SCOPE_WRITE];
}

function safeHost(uri: string): string {
  try {
    return new URL(uri).host;
  } catch {
    return "";
  }
}

export interface PageCsp {
  /** sha256-... hashes of inline scripts. */
  scriptHashes?: string[];
  /** Allow the Vercel Web Analytics script and its beacon (same origin). */
  analytics?: boolean;
}

function csp({ scriptHashes = [], analytics = false }: PageCsp = {}): string {
  const scripts = [...(analytics ? ["'self'"] : []), ...scriptHashes.map((h) => `'${h}'`)];
  return [
    "default-src 'none'",
    "img-src 'self'",
    "font-src 'self'",
    "style-src 'unsafe-inline'",
    ...(scripts.length ? [`script-src ${scripts.join(" ")}`] : []),
    ...(analytics ? ["connect-src 'self'"] : []),
    "frame-ancestors 'none'",
  ].join("; ");
}

export function sendHtml(res: Response, status: number, html: string, page?: PageCsp): void {
  res
    .status(status)
    .set({
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Frame-Options": "DENY",
      "Content-Security-Policy": csp(page),
      "Referrer-Policy": "no-referrer",
    })
    .send(html);
}
