import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

test("server starts over stdio and lists tools", async () => {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: ["--import", "tsx", "src/index.ts"],
    env: { ...process.env, HOSTAWAY_ACCOUNT_ID: "x", HOSTAWAY_API_KEY: "y" } as Record<string, string>,
  });
  const client = new Client({ name: "smoke", version: "0" });
  await client.connect(transport);
  const { tools } = await client.listTools();
  assert.ok(tools.some((t) => t.name === "hostaway_check_connection"));
  await client.close();
});
