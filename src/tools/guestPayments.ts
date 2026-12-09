import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { HostawayClient } from "../client.js";
import {
  type EndpointDef, type ToolOptions, registerEndpoints,
  id, includeResources, opt, paging, flag01, date, intArray, strArray,
} from "./endpoint.js";

const reservationId = { reservationId: id("Reservation ID.") };
const chargeId = { chargeId: id("Guest charge ID.") };
const range = "At most 60 days apart when both bounds are sent.";

export const guestPaymentEndpoints: EndpointDef[] = [
  {
    name: "list_guest_charges",
    title: "List guest charges",
    description: "List guest charges (payments, pre-auths, refunds) with filters. Default limit 100, max 500.",
    method: "GET",
    path: "/guestPayments/charges",
    query: {
      ...paging,
      reservationId: opt.int(),
      reservationIds: intArray("Reservation IDs."),
      listingMapId: opt.int(),
      listingMapIds: intArray("Listing IDs."),
      statuses: strArray("Charge statuses, e.g. paid, failed, awaiting."),
      types: strArray("Charge types, e.g. charge, preAuth, refund."),
      reservationStatuses: strArray("Reservation statuses, e.g. confirmed."),
      channelIds: intArray("Channel IDs."),
      paymentMethods: strArray("bank_check, bank_transfer, cash, credit_card, paypal, vcc, venmo, credit_card_online, ..."),
      paymentProvider: z.enum(["stripe", "braintree", "authorizeNet", "offline"]).optional(),
      cardProviders: strArray(),
      cardBrand: strArray(),
      startDate: opt.date(`Scheduled charge date from. ${range}`),
      endDate: opt.date(`Scheduled charge date to. ${range}`),
      chargeDateStart: opt.str("Scheduled charge datetime from (Y-m-d H:i:s)."),
      chargeDateEnd: opt.str(`Scheduled charge datetime to. ${range}`),
      refundDateStart: opt.date("Refund date from (restricts to refunds)."),
      refundDateEnd: opt.date(`Refund date to. ${range}`),
      arrivalDateFrom: opt.date(),
      arrivalDateTo: opt.date(range),
      departureDateFrom: opt.date(),
      departureDateTo: opt.date(range),
      sortBy: opt.str(),
      sortOrder: z.enum(["asc", "desc"]).optional(),
    },
  },
  {
    name: "get_guest_charge",
    title: "Get guest charge",
    description: "Retrieve one guest charge.",
    method: "GET",
    path: "/guestPayments/charges/{guestChargeId}",
    pathParams: { guestChargeId: id("Guest charge ID.") },
  },
  {
    name: "create_offline_guest_charge",
    title: "Record offline guest charge",
    description: "Record an offline charge on a reservation (cash, bank transfer, etc.). Does not charge a card.",
    method: "POST",
    path: "/guestPayments/charges/{reservationId}",
    pathParams: reservationId,
    body: {
      title: z.string(),
      description: z.string().optional(),
      amount: z.number().positive(),
      paymentMethod: z.enum(["credit_card", "vcc", "cash", "paypal", "venmo", "bank_transfer", "bank_check", "ota", "other"]),
      status: z.enum(["awaiting", "paid"]),
      scheduledDate: z.string().describe("Y-m-d H:i:s"),
    },
    financial: true,
  },
  {
    name: "update_offline_guest_charge",
    title: "Update offline guest charge",
    description: "Update an offline charge on a reservation.",
    method: "PUT",
    path: "/guestPayments/charges/{reservationId}/{chargeId}",
    pathParams: { ...reservationId, ...chargeId },
    body: "object",
    bodyHint: "Charge fields to update (title, description, amount, paymentMethod, status, scheduledDate).",
    financial: true,
  },
  {
    name: "refund_offline_guest_charge",
    title: "Record refund of offline charge",
    description:
      "Record a refund against an offline charge the guest already paid (bookkeeping only; you return the money yourself). Not for credit_card_online or payment_link charges.",
    method: "POST",
    path: "/guestPayments/charges/{reservationId}/{chargeId}/refund",
    pathParams: { ...reservationId, ...chargeId },
    body: {
      title: z.string(),
      amount: z.number().positive().describe("Positive amount to refund."),
      description: z.string().optional(),
      reason: z.string().optional(),
      isIncludeInPriceBreakdown: z.union([z.literal(0), z.literal(1)]).optional(),
    },
    financial: true,
    destructive: true,
  },
  {
    name: "list_auto_payment_rules",
    title: "List auto-payment rules",
    description: "List guest auto-invoice / auto-charge rules.",
    method: "GET",
    path: "/guestPayments/autoPayment",
  },
  {
    name: "get_stripe_publishable_key",
    title: "Get Stripe publishable key",
    description: "Retrieve the account's Stripe publishable key. Deprecated by Hostaway; prefer the per-listing tool.",
    method: "GET",
    path: "/stripe/publishableKey",
  },
  {
    name: "get_listing_stripe_publishable_key",
    title: "Get listing Stripe publishable key",
    description: "Retrieve the Stripe publishable key used for a listing.",
    method: "GET",
    path: "/stripe/publishableKey/{listingMapId}",
    pathParams: { listingMapId: id("Listing ID.") },
  },
  {
    name: "create_account_stripe_setup_intent",
    title: "Create Stripe SetupIntent (account, deprecated)",
    description: "Create a Stripe SetupIntent with the account default key. Deprecated by Hostaway; prefer the per-listing tool.",
    method: "POST",
    path: "/stripe/createSetupIntent",
    body: "object",
    bodyRequired: false,
    financial: true,
  },
  {
    name: "create_stripe_setup_intent",
    title: "Create Stripe SetupIntent",
    description: "Create a Stripe SetupIntent for collecting a guest card for a listing (client secret is returned).",
    method: "POST",
    path: "/stripe/createSetupIntent/{listingMapId}",
    pathParams: { listingMapId: id("Listing ID.") },
    body: "object",
    bodyRequired: false,
    financial: true,
  },
];

export function registerGuestPaymentTools(server: McpServer, client: HostawayClient, opts: ToolOptions) {
  return registerEndpoints(server, client, guestPaymentEndpoints, opts);
}
