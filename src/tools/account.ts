import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { HostawayClient } from "../client.js";
import { wrap, type ToolOptions } from "./helpers.js";

/**
 * Sample tool module showing the pattern for src/tools/<resource>.ts:
 * read tools always, write tools only when !opts.readOnly.
 */
export function registerAccountTools(server: McpServer, client: HostawayClient, _opts: ToolOptions): void {
  server.registerTool(
    "hostaway_raw_request",
    {
      title: "Raw Hostaway API request (GET)",
      description:
        "Read-only GET request to the Hostaway Public API (docs: https://api.hostaway.com/documentation), " +
        "for endpoints without a dedicated tool. Path is relative to https://api.hostaway.com/v1, " +
        "e.g. '/listings' or '/reservations/123'. Cannot create, change or delete anything.",
      inputSchema: {
        path: z.string().describe("Path under /v1, e.g. /listings/123"),
        query: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
      },
      annotations: { title: "Raw Hostaway API request (GET)", readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    },
    wrap(async ({ path, query }) => client.get(path, query))
  );

  server.registerTool(
    "hostaway_check_connection",
    {
      title: "Check Hostaway connection",
      description: "Verify credentials work by fetching one listing. Returns ok and total listing count.",
      inputSchema: {},
      annotations: { title: "Check Hostaway connection", readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    },
    wrap(async () => {
      const res = await client.get("/listings", { limit: 1 });
      return { ok: true, listingCount: res.count ?? null, readOnly: client.readOnly };
    })
  );
}
