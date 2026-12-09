import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { HostawayClient } from "../client.js";
import {
  type EndpointDef, type ToolOptions, registerEndpoints,
  id, includeResources, opt, paging, flag01, date, intArray, strArray,
} from "./endpoint.js";

const conversationId = { conversationId: id("Conversation ID.") };

export const conversationEndpoints: EndpointDef[] = [
  {
    name: "list_conversations",
    title: "List conversations",
    description: "List guest conversations (inbox threads).",
    method: "GET",
    path: "/conversations",
    query: { ...paging, reservationId: opt.int(), includeResources },
  },
  {
    name: "list_reservation_conversations",
    title: "List reservation conversations",
    description: "List conversations belonging to a reservation.",
    method: "GET",
    path: "/reservations/{reservationId}/conversations",
    pathParams: { reservationId: id("Reservation ID.") },
  },
  {
    name: "get_conversation",
    title: "Get conversation",
    description: "Retrieve one conversation.",
    method: "GET",
    path: "/conversations/{conversationId}",
    pathParams: conversationId,
    query: { includeResources },
  },
  {
    name: "list_conversation_messages",
    title: "List conversation messages",
    description: "List messages in a conversation.",
    method: "GET",
    path: "/conversations/{conversationId}/messages",
    pathParams: conversationId,
    query: { ...paging, includeScheduledMessages: flag01("1 to include scheduled (not yet sent) messages.") },
  },
  {
    name: "get_conversation_message",
    title: "Get conversation message",
    description: "Retrieve one message of a conversation.",
    method: "GET",
    path: "/conversations/{conversationId}/messages/{conversationMessageId}",
    pathParams: { ...conversationId, conversationMessageId: id("Message ID.") },
  },
  {
    name: "send_conversation_message",
    title: "Send message to guest",
    description:
      "Send a message in a conversation (to the guest). Attachments are not supported. Rate limited to 30 messages/minute per account.",
    method: "POST",
    path: "/conversations/{conversationId}/messages",
    pathParams: conversationId,
    body: {
      body: z.string().min(1).describe("Message text."),
      communicationType: z.enum(["email", "channel", "sms", "whatsapp"]).optional().describe("Default email. Use channel for Airbnb/Booking.com inbox."),
    },
    external: true,
  },
  // Message templates
  {
    name: "list_message_templates",
    title: "List message templates",
    description: "List saved message templates.",
    method: "GET",
    path: "/messageTemplates",
    query: { messageTemplateGroupId: opt.int(), channelId: opt.int(), listingMapId: opt.int(), reservationId: opt.int() },
  },
  {
    name: "get_message_template",
    title: "Get message template",
    description: "Retrieve one message template.",
    method: "GET",
    path: "/messageTemplates/{messageTemplateId}",
    pathParams: { messageTemplateId: id("Message template ID.") },
  },
  {
    name: "list_reservation_message_templates",
    title: "List filled templates for reservation",
    description: "List message templates with placeholders filled in for a specific reservation.",
    method: "GET",
    path: "/reservations/{reservationId}/messageTemplates",
    pathParams: { reservationId: id("Reservation ID.") },
  },
  {
    name: "get_reservation_message_template",
    title: "Get filled template for reservation",
    description: "Retrieve one message template with placeholders filled in for a reservation.",
    method: "GET",
    path: "/reservations/{reservationId}/messageTemplates/{messageTemplateId}",
    pathParams: { reservationId: id("Reservation ID."), messageTemplateId: id("Message template ID.") },
  },
];

export function registerConversationTools(server: McpServer, client: HostawayClient, opts: ToolOptions) {
  return registerEndpoints(server, client, conversationEndpoints, opts);
}
