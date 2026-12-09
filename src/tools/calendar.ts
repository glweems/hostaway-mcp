import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { HostawayClient } from "../client.js";
import {
  type EndpointDef, type ToolOptions, registerEndpoints,
  id, includeResources, opt, paging, date,
} from "./endpoint.js";

const listingId = { listingId: id("Hostaway listing ID.") };

const calendarDay = {
  isAvailable: z.union([z.literal(0), z.literal(1)]).optional(),
  price: z.number().optional(),
  minimumStay: z.number().int().optional(),
  maximumStay: z.number().int().optional(),
  closedOnArrival: z.union([z.literal(0), z.literal(1)]).nullable().optional(),
  closedOnDeparture: z.union([z.literal(0), z.literal(1)]).nullable().optional(),
  note: z.string().nullable().optional(),
  desiredUnitsToSell: z.number().int().optional().describe("Multi-unit listings only."),
};

export const calendarEndpoints: EndpointDef[] = [
  {
    name: "get_listing_calendar",
    title: "Get listing calendar",
    description: "Retrieve calendar days (availability, price, min/max stay, reservations) for a listing over a date range.",
    method: "GET",
    path: "/listings/{listingId}/calendar",
    pathParams: listingId,
    query: { startDate: opt.date(), endDate: opt.date(), includeResources },
  },
  {
    name: "update_listing_calendar",
    title: "Update listing calendar range",
    description:
      "Set availability, price, min/max stay, etc. for every day between startDate and endDate (inclusive). For multi-unit listings use desiredUnitsToSell (0 blocks all units).",
    method: "PUT",
    path: "/listings/{listingId}/calendar",
    pathParams: listingId,
    body: { startDate: date("First day to update."), endDate: date("Last day to update."), ...calendarDay },
    financial: true,
  },
  {
    name: "update_listing_calendar_intervals",
    title: "Batch update listing calendar",
    description: "Update several date intervals at once (max 200 intervals). Each item has startDate, endDate and the day fields to set.",
    method: "PUT",
    path: "/listings/{listingId}/calendarIntervals",
    pathParams: listingId,
    body: "array",
    bodyHint: "Array (max 200) of { startDate, endDate, isAvailable?, price?, minimumStay?, maximumStay?, closedOnArrival?, closedOnDeparture?, note? }.",
    financial: true,
  },
  {
    name: "calculate_reservation_price",
    title: "Calculate stay price",
    description:
      "Calculate total price and breakdown for a prospective stay at a listing. Does not create anything. Optionally pass components to add/override extras.",
    method: "POST",
    path: "/listings/{listingId}/calendar/priceDetails",
    pathParams: listingId,
    body: {
      startingDate: date("Arrival date."),
      endingDate: date("Departure date."),
      numberOfGuests: z.number().int().min(1),
      version: z.literal(2).default(2).describe("Always 2."),
      markup: z.number().optional().describe("Markup multiplier, must be > 1.0."),
      reservationCouponId: z.number().int().optional().describe("From create_reservation_coupon."),
      components: z.array(z.record(z.string(), z.unknown())).optional().describe("Price components to modify or add."),
    },
    guess: "POST but read-only in effect (a price quote). It is still hidden in read-only mode because it is a POST.",
  },
  {
    name: "list_seasonal_rules",
    title: "List seasonal rules",
    description: "List seasonal pricing/stay rules.",
    method: "GET",
    path: "/seasonalRules",
    query: { ...paging, channelId: opt.int() },
  },
  {
    name: "list_seasonal_rule_intervals",
    title: "List seasonal rule intervals",
    description: "List seasonal rule intervals that apply to a listing between two dates.",
    method: "GET",
    path: "/seasonalRules/intervals",
    query: { listingMapId: id("Listing ID."), startDate: date(), endDate: date(), channelId: opt.int() },
  },
];

export function registerCalendarTools(server: McpServer, client: HostawayClient, opts: ToolOptions) {
  return registerEndpoints(server, client, calendarEndpoints, opts);
}
