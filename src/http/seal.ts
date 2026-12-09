/**
 * Stateless sealed tokens: AES-256-GCM encrypted, authenticated JSON blobs.
 *
 * The hosted server keeps no database. Everything it must remember about a user
 * (their Hostaway account ID, API key and read/write choice) travels inside tokens
 * that only this server can decrypt. Each token type gets its own derived key, so a
 * token of one type can never be accepted as another.
 *
 * Key: HOSTAWAY_MCP_SECRET (at least 32 characters). Set HOSTAWAY_MCP_SECRET_PREVIOUS
 * to keep accepting tokens sealed with an old secret while rotating.
 */
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

export type SealType = "client" | "authreq" | "code" | "access" | "refresh";

const PREFIX = "hmcp1.";

function deriveKey(secret: string, type: SealType): Buffer {
  return Buffer.from(hkdfSync("sha256", secret, "hostaway-mcp", `seal:${type}`, 32));
}

export class Sealer {
  private readonly secrets: string[];

  constructor(secret: string, previous?: string) {
    if (!secret || secret.length < 32) {
      throw new Error("HOSTAWAY_MCP_SECRET must be set to a random string of at least 32 characters.");
    }
    this.secrets = previous ? [secret, previous] : [secret];
  }

  /** Encrypt `data`. `ttlSeconds` adds an expiry that open() enforces. */
  seal(type: SealType, data: object, ttlSeconds?: number): string {
    const payload = { ...data, ...(ttlSeconds ? { exp: Math.floor(Date.now() / 1000) + ttlSeconds } : {}) };
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", deriveKey(this.secrets[0], type), iv);
    cipher.setAAD(Buffer.from(type));
    const ct = Buffer.concat([cipher.update(JSON.stringify(payload), "utf8"), cipher.final()]);
    return PREFIX + Buffer.concat([iv, ct, cipher.getAuthTag()]).toString("base64url");
  }

  /** Decrypt a token of the given type. Returns undefined if invalid, tampered, wrong type or expired. */
  open<T extends object>(type: SealType, token: string): (T & { exp?: number }) | undefined {
    if (typeof token !== "string" || !token.startsWith(PREFIX)) return undefined;
    const raw = Buffer.from(token.slice(PREFIX.length), "base64url");
    if (raw.length < 12 + 16 + 2) return undefined;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(raw.length - 16);
    const ct = raw.subarray(12, raw.length - 16);
    for (const secret of this.secrets) {
      try {
        const decipher = createDecipheriv("aes-256-gcm", deriveKey(secret, type), iv);
        decipher.setAAD(Buffer.from(type));
        decipher.setAuthTag(tag);
        const data = JSON.parse(Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8"));
        if (typeof data.exp === "number" && data.exp < Date.now() / 1000) return undefined;
        return data;
      } catch {
        // try the next secret
      }
    }
    return undefined;
  }
}
