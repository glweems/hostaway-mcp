import { test } from "node:test";
import assert from "node:assert/strict";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { HostawayClient } from "../src/client.js";
import { registerAllTools } from "../src/tools/index.js";

type Call = { method: string; path: string; opts: any };

async function setup(readOnly: boolean) {
  const calls: Call[] = [];
  const fake = {
    readOnly,
    request: async (method: string, path: string, opts: any) => {
      calls.push({ method, path, opts });
      return { status: "success", result: [] };
    },
    get: async (path: string, query: any) => {
      calls.push({ method: "GET", path, opts: { query } });
      return { status: "success", result: [], count: 0 };
    },
  } as unknown as HostawayClient;
  const server = new McpServer({ name: "t", version: "0" });
  registerAllTools(server, fake, { readOnly });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(a);
  const client = new Client({ name: "c", version: "0" });
  await client.connect(b);
  return { client, calls };
}

test("all endpoint tools register with unique names", async () => {
  const { client } = await setup(false);
  const { tools } = await client.listTools();
  const names = tools.map((t) => t.name);
  assert.equal(new Set(names).size, names.length);
  assert.ok(names.length > 100, `expected >100 tools, got ${names.length}`);
  for (const n of ["hostaway_list_listings", "hostaway_create_reservation", "hostaway_update_listing_calendar", "hostaway_send_conversation_message"]) {
    assert.ok(names.includes(n), n);
  }
  const send = tools.find((t) => t.name === "hostaway_send_conversation_message")!;
  assert.match(send.description!, /WARNING: This is a WRITE operation/);
  assert.equal(send.annotations?.readOnlyHint, false);
});

test("read-only mode hides every write tool", async () => {
  const { client } = await setup(true);
  const { tools } = await client.listTools();
  assert.ok(tools.length > 40);
  for (const t of tools) {
    assert.notEqual(t.annotations?.readOnlyHint, false, `${t.name} should be hidden in read-only mode`);
  }
  assert.ok(!tools.some((t) => t.name === "hostaway_delete_listing"));
});

test("path params, query and body are routed correctly", async () => {
  const { client, calls } = await setup(false);
  await client.callTool({ name: "hostaway_get_listing_calendar", arguments: { listingId: 40160, startDate: "2026-01-01" } });
  assert.deepEqual(calls.at(-1), {
    method: "GET",
    path: "/listings/40160/calendar",
    opts: { query: { startDate: "2026-01-01" }, body: undefined },
  });

  await client.callTool({ name: "hostaway_cancel_reservation", arguments: { reservationId: 7, body: { cancelledBy: "host" } } });
  assert.deepEqual(calls.at(-1), {
    method: "PUT",
    path: "/reservations/7/statuses/cancelled",
    opts: { query: undefined, body: { cancelledBy: "host" } },
  });

  const bad = await client.callTool({ name: "hostaway_get_listing_calendar", arguments: { listingId: 1, startDate: "Jan 1" } });
  assert.equal(bad.isError, true);
});
