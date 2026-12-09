#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadConfig } from "./config.js";
import { HostawayClient } from "./client.js";
import { registerAllTools } from "./tools/index.js";

import { VERSION, WEBSITE_URL, serverIcons } from "./version.js";

export { VERSION };

async function main(): Promise<void> {
  const config = loadConfig();
  const client = new HostawayClient(config);
  const server = new McpServer({ name: "hostaway", title: "Hostaway", version: VERSION, websiteUrl: WEBSITE_URL, icons: serverIcons() });

  registerAllTools(server, client, { readOnly: config.readOnly });

  await server.connect(new StdioServerTransport());
  // stdout is the MCP channel; log to stderr only.
  console.error(`hostaway-mcp ${VERSION} running on stdio${config.readOnly ? " (read-only)" : ""}`);
}

main().catch((err) => {
  console.error(`hostaway-mcp failed to start: ${err instanceof Error ? err.message : err}`);
  process.exit(1);
});
