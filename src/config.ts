export interface HostawayConfig {
  accountId: string;
  apiKey: string;
  baseUrl: string;
  readOnly: boolean;
  accessToken?: string;
  maxRetries: number;
}

function bool(v: string | undefined): boolean {
  return v !== undefined && ["1", "true", "yes", "on"].includes(v.trim().toLowerCase());
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): HostawayConfig {
  const accountId = env.HOSTAWAY_ACCOUNT_ID?.trim() ?? "";
  const apiKey = env.HOSTAWAY_API_KEY?.trim() ?? "";
  const accessToken = env.HOSTAWAY_ACCESS_TOKEN?.trim() || undefined;

  if (!accessToken && (!accountId || !apiKey)) {
    throw new Error(
      "Missing Hostaway credentials. Set HOSTAWAY_ACCOUNT_ID and HOSTAWAY_API_KEY " +
        "(Hostaway Dashboard > Settings > Hostaway API), or HOSTAWAY_ACCESS_TOKEN."
    );
  }

  return { accountId, apiKey, accessToken, ...loadServerSettings(env) };
}

/** Settings that don't depend on whose credentials are used (shared by stdio and hosted modes). */
export function loadServerSettings(env: NodeJS.ProcessEnv = process.env): Pick<HostawayConfig, "baseUrl" | "readOnly" | "maxRetries"> {
  const maxRetries = Number.parseInt(env.HOSTAWAY_MAX_RETRIES ?? "5", 10);
  return {
    baseUrl: (env.HOSTAWAY_BASE_URL?.trim() || "https://api.hostaway.com/v1").replace(/\/+$/, ""),
    readOnly: bool(env.HOSTAWAY_READ_ONLY),
    maxRetries: Number.isFinite(maxRetries) && maxRetries >= 0 ? maxRetries : 5,
  };
}
