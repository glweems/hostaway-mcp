/**
 * Declarative endpoint registrar.
 *
 * Each Hostaway endpoint is described once as an EndpointDef; defineEndpointTools()
 * turns the list into MCP tools. Write endpoints (anything that is not a GET) are
 * flagged in their description and skipped entirely when the server runs in
 * read-only mode (HOSTAWAY_READ_ONLY=true).
 */
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z, type ZodTypeAny } from "zod";
import type { HostawayClient } from "../client.js";
import { wrap, type ToolOptions } from "./helpers.js";

export type { ToolOptions };

import type { HttpMethod, Query } from "../client.js";

export interface EndpointDef {
  /** Tool name, snake_case. */
  name: string;
  /** Human title shown by clients. */
  title: string;
  /** What the tool does. Write warnings are appended automatically. */
  description: string;
  method: HttpMethod;
  /** API path relative to /v1, with {param} placeholders, e.g. "/listings/{listingId}". */
  path: string;
  /** Schemas for each {param} in path. */
  pathParams?: Record<string, ZodTypeAny>;
  /** Query-string parameters. Keys are sent as-is (use "foo[]" for PHP-style arrays). */
  query?: Record<string, ZodTypeAny>;
  /**
   * Request body. Either a zod shape (fields become a nested `body` object that also
   * accepts unlisted fields), "object" for a free-form JSON object, or "array" for a
   * JSON array of objects.
   */
  body?: Record<string, ZodTypeAny> | "object" | "array";
  /** Body is required (default true when body is set). */
  bodyRequired?: boolean;
  /** Text describing the body, appended to the body field description. */
  bodyHint?: string;
  /** Deletes or irreversibly changes data (cancel, delete, refund). */
  destructive?: boolean;
  /** Moves money or touches payment data. Gets an extra warning. */
  financial?: boolean;
  /** Sends something to a guest or third party (message, review reply). */
  external?: boolean;
  /** True when the endpoint path/shape was inferred, not shown verbatim in the docs. */
  guess?: string;
}

// ---- shared schema helpers -------------------------------------------------

export const id = (what: string) => z.number().int().positive().describe(what);
export const date = (what = "Date in YYYY-MM-DD format") =>
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD").describe(what);
export const limit = z.number().int().min(1).max(500).optional().describe("Maximum number of items to return.");
export const offset = z.number().int().min(0).optional().describe("Number of items to skip.");
export const includeResources = z
  .union([z.literal(0), z.literal(1)])
  .optional()
  .describe("1 to include supplementary resources (amenities, images, etc.) in the response. Default 0.");
export const flag01 = (what: string) => z.union([z.literal(0), z.literal(1)]).optional().describe(what);
export const intArray = (what = "") => z.array(z.number().int()).optional().describe(what);
export const strArray = (what = "") => z.array(z.string()).optional().describe(what);
export const opt = {
  int: (what = "") => z.number().int().optional().describe(what),
  num: (what = "") => z.number().optional().describe(what),
  str: (what = "") => z.string().optional().describe(what),
  bool: (what = "") => z.boolean().optional().describe(what),
  date: (what?: string) => date(what).optional(),
};
export const paging = { limit, offset };

// ---- registration ----------------------------------------------------------

const PLACEHOLDER = /\{(\w+)\}/g;
/** All generated tools share the scaffold's hostaway_ prefix. */
export const TOOL_PREFIX = "hostaway_";

function buildDescription(def: EndpointDef): string {
  const parts = [def.description.trim(), `\nHostaway API: ${def.method} /v1${def.path}`];
  if (def.method !== "GET") {
    parts.push(
      "\nWARNING: This is a WRITE operation that changes live data in the Hostaway account" +
        (def.destructive ? " and cannot easily be undone" : "") +
        ". Confirm the exact action and values with the user before calling it.",
    );
  }
  if (def.financial) {
    parts.push("WARNING: This affects guest payments or payment methods. Double-check amounts and IDs with the user.");
  }
  if (def.external) {
    parts.push("WARNING: This is visible to guests or external channels once sent.");
  }
  if (def.guess) parts.push(`Note: ${def.guess}`);
  return parts.join("\n");
}

function bodySchema(def: EndpointDef): ZodTypeAny | undefined {
  if (!def.body) return undefined;
  let schema: ZodTypeAny;
  if (def.body === "object") schema = z.record(z.string(), z.unknown());
  else if (def.body === "array") schema = z.array(z.record(z.string(), z.unknown()));
  else schema = z.looseObject(def.body);
  const hint = def.bodyHint ?? "JSON request body.";
  schema = schema.describe(hint);
  return def.bodyRequired === false ? schema.optional() : schema;
}

export function isWrite(def: EndpointDef): boolean {
  return def.method !== "GET";
}

export function registerEndpoints(
  server: McpServer,
  client: HostawayClient,
  defs: EndpointDef[],
  opts: ToolOptions,
): string[] {
  const registered: string[] = [];
  for (const def of defs) {
    if (opts.readOnly && isWrite(def)) continue;

    const pathParams = def.pathParams ?? {};
    const query = def.query ?? {};
    const placeholders = [...def.path.matchAll(PLACEHOLDER)].map((m) => m[1]);
    for (const p of placeholders) {
      if (!pathParams[p]) throw new Error(`Endpoint ${def.name}: missing schema for path param {${p}}`);
    }

    const shape: Record<string, ZodTypeAny> = { ...pathParams, ...query };
    const body = bodySchema(def);
    if (body) shape.body = body;

    server.registerTool(
      TOOL_PREFIX + def.name,
      {
        title: def.title,
        description: buildDescription(def),
        inputSchema: shape,
        annotations: {
          title: def.title,
          readOnlyHint: !isWrite(def),
          // Directory rules (Claude, ChatGPT): any tool that changes data is marked destructive,
          // so clients always ask before running it.
          destructiveHint: isWrite(def),
          idempotentHint: def.method === "GET" || def.method === "PUT",
          // Tools act on the user's own Hostaway account, except ones that reach guests or channels.
          openWorldHint: Boolean(def.external),
        },
      },
      wrap(async (args: Record<string, unknown>) => {
        const path = def.path.replace(PLACEHOLDER, (_, k: string) => encodeURIComponent(String(args[k])));
        const q: Query = {};
        for (const k of Object.keys(query)) {
          if (args[k] !== undefined) q[k] = args[k] as Query[string];
        }
        return client.request(def.method, path, {
          query: Object.keys(q).length ? q : undefined,
          body: args.body,
        });
      }),
    );
    registered.push(TOOL_PREFIX + def.name);
  }
  return registered;
}
