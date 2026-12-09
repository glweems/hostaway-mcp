import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { HostawayClient } from "../client.js";
import {
  type EndpointDef, type ToolOptions, registerEndpoints,
  id, includeResources, opt, paging, flag01, date, intArray, strArray,
} from "./endpoint.js";

const preview = opt.bool("true to replace template variables with actual values.");

export const reviewEndpoints: EndpointDef[] = [
  {
    name: "list_reviews",
    title: "List reviews",
    description: "List guest and host reviews with filters. Default limit 100, max 500.",
    method: "GET",
    path: "/reviews",
    query: {
      ...paging,
      listingMapIds: intArray("Listing IDs."),
      sortBy: opt.str("e.g. id, listingMapId, reservationId, submittedAt, rating, ..."),
      sortOrder: z.enum(["asc", "desc"]).optional(),
      reservationId: opt.int(),
      channelReservationIds: intArray("Channel reservation IDs."),
      channelIds: intArray("Channel IDs."),
      type: z.enum(["guest-to-host", "host-to-guest"]).optional(),
      statuses: z.array(z.enum(["awaiting", "pending", "scheduled", "submitted", "published", "expired"])).optional(),
      guestName: opt.str("Partial, case-insensitive."),
      listingInternalNames: strArray(),
      listingExternalNames: strArray(),
      tags: intArray("Listing tag IDs."),
      ratingMin: z.number().min(0).max(10).optional(),
      ratingMax: z.number().min(0).max(10).optional(),
      submittedAtStart: opt.str("Datetime."),
      submittedAtEnd: opt.str("Datetime."),
      departureDateStart: opt.date(),
      departureDateEnd: opt.date(),
      stayDateStart: opt.date(),
      stayDateEnd: opt.date(),
      hasHostReply: opt.bool(),
      preview,
    },
  },
  {
    name: "get_review",
    title: "Get review",
    description: "Retrieve one review.",
    method: "GET",
    path: "/reviews/{reviewId}",
    pathParams: { reviewId: id("Review ID.") },
    query: { preview },
  },
  {
    name: "respond_to_review",
    title: "Respond to review",
    description: "Post the host's public response to a guest review.",
    method: "POST",
    path: "/reviews/{reviewId}/respond",
    pathParams: { reviewId: id("Review ID.") },
    body: { revieweeResponse: z.string().min(1).describe("Response text. HTML is stripped.") },
    external: true,
  },
];

export function registerReviewTools(server: McpServer, client: HostawayClient, opts: ToolOptions) {
  return registerEndpoints(server, client, reviewEndpoints, opts);
}
