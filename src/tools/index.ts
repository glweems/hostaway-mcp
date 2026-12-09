import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { HostawayClient } from "../client.js";
import type { ToolOptions } from "./helpers.js";
import { registerAccountTools } from "./account.js";

/** Add each resource module here: registerXTools(server, client, opts). */
export function registerAllTools(server: McpServer, client: HostawayClient, opts: ToolOptions): void {
  registerAccountTools(server, client, opts);
}
