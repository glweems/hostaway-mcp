import type { HostawayConfig } from "./config.js";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export type QueryValue = string | number | boolean | null | undefined | Array<string | number>;
export type Query = Record<string, QueryValue>;

export interface RequestOptions {
  query?: Query;
  /** JSON body. */
  body?: unknown;
  /** application/x-www-form-urlencoded body (used by /accessTokens). */
  form?: Record<string, string>;
  /** Skip the Authorization header (token endpoint). */
  noAuth?: boolean;
}

/** Standard Hostaway response envelope. */
export interface HostawayResponse<T = unknown> {
  status: "success" | "fail" | string;
  result: T;
  count?: number;
  limit?: number | null;
  offset?: number | null;
  page?: number;
  totalPages?: number;
  message?: string;
  [key: string]: unknown;
}

export class HostawayApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly method: string,
    public readonly path: string,
    public readonly body?: unknown
  ) {
    super(message);
    this.name = "HostawayApiError";
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Client-side throttle: at most `limit` requests in any `windowMs` window.
 * Hostaway allows 200 requests / 10 s per account and per IP; we stay a little under.
 */
class SlidingWindowLimiter {
  private stamps: number[] = [];
  constructor(private readonly limit: number, private readonly windowMs: number) {}

  async acquire(): Promise<void> {
    for (;;) {
      const now = Date.now();
      while (this.stamps.length && now - this.stamps[0] >= this.windowMs) this.stamps.shift();
      if (this.stamps.length < this.limit) {
        this.stamps.push(now);
        return;
      }
      await sleep(this.windowMs - (now - this.stamps[0]) + 5);
    }
  }
}

export class HostawayClient {
  private token?: string;
  private tokenPromise?: Promise<string>;
  private readonly limiter = new SlidingWindowLimiter(190, 10_000);

  constructor(private readonly config: HostawayConfig) {
    this.token = config.accessToken;
  }

  get readOnly(): boolean {
    return this.config.readOnly;
  }

  // ---------- auth ----------

  /** Mint a new access token via client credentials. Shared across concurrent callers. */
  private async refreshToken(): Promise<string> {
    if (!this.tokenPromise) {
      this.tokenPromise = (async () => {
        if (!this.config.accountId || !this.config.apiKey) {
          throw new HostawayApiError(
            "Access token rejected and no HOSTAWAY_ACCOUNT_ID/HOSTAWAY_API_KEY set to mint a new one.",
            403,
            "POST",
            "/accessTokens"
          );
        }
        const res = await this.rawRequest<{ access_token?: string }>("POST", "/accessTokens", {
          noAuth: true,
          form: {
            grant_type: "client_credentials",
            client_id: this.config.accountId,
            client_secret: this.config.apiKey,
            scope: "general",
          },
        });
        const token = (res as { access_token?: string }).access_token;
        if (!token) {
          throw new HostawayApiError("Token response had no access_token.", 500, "POST", "/accessTokens", res);
        }
        this.token = token;
        // Hostaway docs: wait at least 1 second before using a freshly issued token.
        await sleep(1000);
        return token;
      })().finally(() => {
        this.tokenPromise = undefined;
      });
    }
    return this.tokenPromise;
  }

  /**
   * Exchange the account ID and API key for a fresh access token. Throws if Hostaway
   * rejects the credentials. Used by the hosted server to check credentials at sign-in.
   */
  async authenticate(): Promise<string> {
    this.token = undefined;
    return this.refreshToken();
  }

  private async getToken(): Promise<string> {
    return this.token ?? (await this.refreshToken());
  }

  /** Revoke the current token (DELETE /accessTokens?token=...). */
  async revokeToken(): Promise<void> {
    if (!this.token) return;
    await this.rawRequest("DELETE", "/accessTokens", { noAuth: true, query: { token: this.token } });
    this.token = undefined;
  }

  // ---------- core request ----------

  private buildUrl(path: string, query?: Query): string {
    const url = new URL(this.config.baseUrl + (path.startsWith("/") ? path : `/${path}`));
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value === undefined || value === null || value === "") continue;
      if (Array.isArray(value)) {
        // GUESS: Hostaway list filters use repeated `key[]=` params (e.g. listingIds[]). Verify per endpoint.
        const k = key.endsWith("[]") ? key : `${key}[]`;
        for (const v of value) url.searchParams.append(k, String(v));
      } else {
        url.searchParams.set(key, typeof value === "boolean" ? (value ? "1" : "0") : String(value));
      }
    }
    return url.toString();
  }

  /** One logical request, with token refresh on 401/403 and retry on 429/5xx. Returns parsed JSON. */
  private async rawRequest<T>(method: HttpMethod, path: string, opts: RequestOptions = {}): Promise<T> {
    const url = this.buildUrl(path, opts.query);
    let refreshed = false;
    let backoff = 1000;

    for (let attempt = 0; ; attempt++) {
      await this.limiter.acquire();

      const headers: Record<string, string> = { Accept: "application/json", "Cache-control": "no-cache" };
      let body: string | undefined;
      if (opts.form) {
        headers["Content-Type"] = "application/x-www-form-urlencoded";
        body = new URLSearchParams(opts.form).toString();
      } else if (opts.body !== undefined) {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify(opts.body);
      }
      if (!opts.noAuth) headers.Authorization = `Bearer ${await this.getToken()}`;

      let res: Response;
      try {
        res = await fetch(url, { method, headers, body });
      } catch (err) {
        if (attempt < this.config.maxRetries) {
          await sleep(backoff + Math.random() * 250);
          backoff = Math.min(backoff * 2, 30_000);
          continue;
        }
        throw new HostawayApiError(`Network error: ${(err as Error).message}`, 0, method, path);
      }

      const text = await res.text();
      let parsed: unknown = text;
      try {
        parsed = text ? JSON.parse(text) : undefined;
      } catch {
        /* non-JSON body; keep text */
      }

      // Expired/invalid token: Hostaway returns 403. Mint a new one once and retry.
      if ((res.status === 403 || res.status === 401) && !opts.noAuth && !refreshed) {
        refreshed = true;
        this.token = undefined;
        await this.refreshToken();
        continue;
      }

      if (res.status === 429 && attempt < this.config.maxRetries) {
        await sleep(this.retryDelay(res, backoff));
        backoff = Math.min(backoff * 2, 60_000);
        continue;
      }

      if (res.status >= 500 && attempt < this.config.maxRetries && method === "GET") {
        await sleep(backoff + Math.random() * 250);
        backoff = Math.min(backoff * 2, 30_000);
        continue;
      }

      const envelope = parsed as Partial<HostawayResponse> | undefined;
      if (!res.ok || (envelope && typeof envelope === "object" && envelope.status === "fail")) {
        throw new HostawayApiError(errorMessage(res.status, parsed), res.status, method, path, parsed);
      }
      return parsed as T;
    }
  }

  /**
   * Hostaway's X-RateLimit-Retry-After is a Unix timestamp in seconds (not a delay).
   * Fall back to the standard Retry-After (seconds) or exponential backoff with jitter.
   */
  private retryDelay(res: Response, backoff: number): number {
    const jitter = Math.random() * 500;
    const ts = Number(res.headers.get("x-ratelimit-retry-after"));
    if (Number.isFinite(ts) && ts > 0) {
      const ms = ts > 1e9 ? ts * 1000 - Date.now() : ts * 1000;
      if (ms > 0) return Math.min(Math.max(ms, backoff), 120_000) + jitter;
    }
    const ra = Number(res.headers.get("retry-after"));
    if (Number.isFinite(ra) && ra > 0) return ra * 1000 + jitter;
    return backoff + jitter;
  }

  // ---------- public API ----------

  request<T = unknown>(method: HttpMethod, path: string, opts?: RequestOptions): Promise<HostawayResponse<T>> {
    return this.rawRequest<HostawayResponse<T>>(method, path, opts);
  }
  get<T = unknown>(path: string, query?: Query) {
    return this.request<T>("GET", path, { query });
  }
  post<T = unknown>(path: string, body?: unknown, query?: Query) {
    return this.request<T>("POST", path, { body, query });
  }
  put<T = unknown>(path: string, body?: unknown, query?: Query) {
    return this.request<T>("PUT", path, { body, query });
  }
  patch<T = unknown>(path: string, body?: unknown, query?: Query) {
    return this.request<T>("PATCH", path, { body, query });
  }
  delete<T = unknown>(path: string, query?: Query) {
    return this.request<T>("DELETE", path, { query });
  }

  /**
   * Fetch every page of a list endpoint using limit/offset, up to maxItems.
   * Stops when a page returns fewer than `pageSize` items or `count` is reached.
   */
  async paginate<T = unknown>(
    path: string,
    query: Query = {},
    { pageSize = 100, maxItems = 1000 }: { pageSize?: number; maxItems?: number } = {}
  ): Promise<{ items: T[]; total?: number; truncated: boolean }> {
    const items: T[] = [];
    let offset = Number(query.offset ?? 0);
    let total: number | undefined;

    while (items.length < maxItems) {
      const limit = Math.min(pageSize, maxItems - items.length);
      const page = await this.get<T[]>(path, { ...query, limit, offset });
      const batch = Array.isArray(page.result) ? page.result : [];
      items.push(...batch);
      if (typeof page.count === "number") total = page.count;
      offset += batch.length;
      if (batch.length < limit || (total !== undefined && offset >= total)) {
        return { items, total, truncated: false };
      }
    }
    return { items, total, truncated: total === undefined || items.length < total };
  }
}

function errorMessage(status: number, body: unknown): string {
  let detail = "";
  if (body && typeof body === "object") {
    const b = body as Record<string, unknown>;
    // Hostaway puts error text in `message` or in `result` when status is "fail".
    detail = String(b.message ?? (typeof b.result === "string" ? b.result : "") ?? b.error ?? "");
    if (!detail && b.error_description) detail = String(b.error_description);
  } else if (typeof body === "string") {
    detail = body.slice(0, 500);
  }
  const hint =
    status === 403
      ? " (check HOSTAWAY_ACCOUNT_ID / HOSTAWAY_API_KEY, or the key lacks access)"
      : status === 429
        ? " (rate limited; retries exhausted)"
        : "";
  return `Hostaway API ${status || "error"}${detail ? `: ${detail}` : ""}${hint}`;
}
