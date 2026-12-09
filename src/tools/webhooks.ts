import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { HostawayClient } from "../client.js";
import {
  type EndpointDef, type ToolOptions, registerEndpoints,
  id, includeResources, opt, paging, flag01, date, intArray, strArray,
} from "./endpoint.js";

const webhookId = { webhookId: id("Webhook ID.") };
const legacyNote = "Hostaway says reservation and conversation-message webhooks will be deprecated; prefer unified webhooks.";
const webhookBody = {
  url: z.string().url().describe("Endpoint Hostaway will POST events to."),
  isEnabled: z.union([z.literal(0), z.literal(1)]).optional(),
  listingMapId: z.number().int().nullable().optional().describe("Limit to one listing (null = all)."),
  channelId: z.number().int().nullable().optional().describe("Limit to one channel (null = all)."),
  login: z.string().nullable().optional().describe("Basic auth login for your endpoint."),
  password: z.string().nullable().optional().describe("Basic auth password for your endpoint."),
};
const unifiedBody = {
  url: z.string().url().describe("Endpoint Hostaway will POST events to."),
  isEnabled: z.union([z.literal(0), z.literal(1)]).optional(),
  login: z.string().nullable().optional(),
  password: z.string().nullable().optional(),
  alertingEmailAddress: z.string().nullable().optional().describe("Email notified when deliveries fail."),
};

function crud(kind: string, path: string, label: string, body: Record<string, z.ZodType>, note?: string): EndpointDef[] {
  const d = (s: string) => (note ? `${s} ${note}` : s);
  return [
    { name: `list_${kind}_webhooks`, title: `List ${label} webhooks`, description: d(`List ${label} webhooks.`), method: "GET", path, query: { ...paging } },
    { name: `get_${kind}_webhook`, title: `Get ${label} webhook`, description: d(`Retrieve one ${label} webhook.`), method: "GET", path: `${path}/{webhookId}`, pathParams: webhookId },
    { name: `create_${kind}_webhook`, title: `Create ${label} webhook`, description: d(`Create a ${label} webhook. Hostaway will start sending account data to the URL.`), method: "POST", path, body, external: true },
    { name: `update_${kind}_webhook`, title: `Update ${label} webhook`, description: d(`Update a ${label} webhook.`), method: "PUT", path: `${path}/{webhookId}`, pathParams: webhookId, body, external: true },
    { name: `delete_${kind}_webhook`, title: `Delete ${label} webhook`, description: d(`Delete a ${label} webhook.`), method: "DELETE", path: `${path}/{webhookId}`, pathParams: webhookId, destructive: true },
  ];
}

export const webhookEndpoints: EndpointDef[] = [
  ...crud("unified", "/webhooks/unifiedWebhooks", "unified", unifiedBody),
  ...crud("reservation", "/webhooks/reservations", "reservation", webhookBody, legacyNote),
  ...crud("conversation_message", "/webhooks/conversationMessages", "conversation message", webhookBody, legacyNote),
  {
    name: "list_unified_webhook_logs",
    title: "List unified webhook logs",
    description: "List delivery logs of unified webhooks.",
    method: "GET",
    path: "/unifiedWebhookId",
    query: { ...paging, unifiedWebhookId: opt.int(), listingMapId: opt.int() },
    guess: "Path /v1/unifiedWebhookId is copied verbatim from the docs and looks like a doc typo; it may be /v1/unifiedWebhooklogs.",
  },
  {
    name: "list_reservation_webhook_logs",
    title: "List reservation webhook logs",
    description: "List delivery logs of reservation webhooks.",
    method: "GET",
    path: "/reservationWebhooklogs",
    query: { ...paging, reservationId: opt.int(), listingMapId: opt.int() },
  },
  {
    name: "list_conversation_message_webhook_logs",
    title: "List conversation message webhook logs",
    description: "List delivery logs of conversation message webhooks.",
    method: "GET",
    path: "/conversationMessageWebhooklogs",
    query: { ...paging, reservationId: opt.int(), listingMapId: opt.int() },
  },
];

export function registerWebhookTools(server: McpServer, client: HostawayClient, opts: ToolOptions) {
  return registerEndpoints(server, client, webhookEndpoints, opts);
}
