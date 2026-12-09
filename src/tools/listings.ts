import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { HostawayClient } from "../client.js";
import {
  type EndpointDef, type ToolOptions, registerEndpoints,
  id, includeResources, opt, paging,
} from "./endpoint.js";

const listingId = { listingId: id("Hostaway listing ID (also called listingMapId).") };
const attachObjects = z
  .array(z.enum(["bookingEngineUrls", "listingTranslations"]))
  .optional()
  .describe("Extra objects to attach: bookingEngineUrls and/or listingTranslations (~9 KB per listing, use a small limit).");

export const listingEndpoints: EndpointDef[] = [
  {
    name: "list_listings",
    title: "List listings",
    description: "List the account's listings (properties), with optional filters and paging.",
    method: "GET",
    path: "/listings",
    query: {
      ...paging,
      sortOrder: z
        .enum(["name", "nameReversed", "order", "orderReversed", "contactName", "contactNameReversed", "latestActivity", "latestActivityDesc"])
        .optional(),
      city: opt.str(),
      match: opt.str("Search by listing name."),
      country: opt.str(),
      contactName: opt.str(),
      propertyTypeId: opt.int(),
      includeResources,
      attachObjects: attachObjects,
      availabilityDateStart: opt.date("Only listings available from this date (YYYY-MM-DD)."),
      availabilityDateEnd: opt.date("Only listings available until this date (YYYY-MM-DD)."),
      availabilityGuestNumber: opt.int("Minimum guest capacity."),
      userId: opt.int("Only listings this user can access."),
      latestActivityStart: opt.date(),
      latestActivityEnd: opt.date(),
      isBookingEngineActive: opt.bool("Listing is active on the booking engine website."),
      specialStatus: z.array(z.enum(["active", "archived"])).optional().describe("Filter by status. Omit for both."),
    },
  },
  {
    name: "get_listing",
    title: "Get listing",
    description: "Retrieve one listing by ID. Set includeResources=1 to get amenities, bed types, images and settings.",
    method: "GET",
    path: "/listings/{listingId}",
    pathParams: listingId,
    query: { includeResources, attachObjects: attachObjects },
  },
  {
    name: "create_listing",
    title: "Create listing",
    description: "Create a new listing. Body is a Hostaway listing object (name, address, city, countryCode, personCapacity, price, etc.).",
    method: "POST",
    path: "/listings",
    body: "object",
    bodyHint: "Listing object fields, as in the Hostaway Listing object.",
  },
  {
    name: "update_listing",
    title: "Update listing",
    description: "Update a listing. Send only the listing fields to change.",
    method: "PUT",
    path: "/listings/{listingId}",
    pathParams: listingId,
    body: "object",
    bodyHint: "Listing object fields to update.",
  },
  {
    name: "delete_listing",
    title: "Delete listing",
    description: "Delete a listing.",
    method: "DELETE",
    path: "/listings/{listingId}",
    pathParams: listingId,
    destructive: true,
  },
  {
    name: "add_listing_images",
    title: "Add listing images",
    description: "Add images to a listing from public URLs.",
    method: "POST",
    path: "/listings/{listingId}/images",
    pathParams: listingId,
    body: {
      images: z
        .array(
          z
            .looseObject({
              url: z.string().url().describe("Public, accessible image URL."),
              caption: z.string().optional(),
              bookingEngineCaption: z.string().optional(),
              airbnbCaption: z.string().optional(),
              vrboCaption: z.string().optional(),
              sortOrder: z.number().int().optional(),
            })
            ,
        )
        .min(1),
    },
  },
  {
    name: "export_listing_to_airbnb",
    title: "Export listing to Airbnb",
    description: "Export (publish) a Hostaway listing to the connected Airbnb account.",
    method: "POST",
    path: "/listings/{listingId}/export/airbnb",
    pathParams: listingId,
    body: "object",
    bodyRequired: false,
    external: true,
    guess: "The docs show no body fields; any body is passed through as-is.",
  },
  {
    name: "list_listing_units",
    title: "List listing units",
    description: "List the units of a multi-unit listing.",
    method: "GET",
    path: "/listingUnits/{listingMapId}",
    pathParams: { listingMapId: id("Listing ID.") },
  },
  // Fee settings
  {
    name: "get_listing_fee_settings",
    title: "Get listing fee settings",
    description: "Retrieve the fee settings (cleaning fee, pet fee, etc.) of a listing.",
    method: "GET",
    path: "/listingFeeSettings/{listingId}",
    pathParams: listingId,
  },
  {
    name: "create_listing_fee_setting",
    title: "Create listing fee setting",
    description: "Create a fee setting on a listing.",
    method: "POST",
    path: "/listingFeeSettings/{listingId}",
    pathParams: listingId,
    body: "object",
    bodyHint: "Listing fee setting object (feeType, feeTitle, amount, amountType, isMandatory, etc.).",
    financial: true,
  },
  {
    name: "update_listing_fee_settings",
    title: "Update listing fee settings",
    description: "Update fee settings on a listing.",
    method: "PUT",
    path: "/listingFeeSettings/{listingId}",
    pathParams: listingId,
    body: "object",
    bodyHint: "Listing fee setting object fields.",
    financial: true,
  },
  {
    name: "delete_listing_fee_setting",
    title: "Delete listing fee setting",
    description: "Delete a listing fee setting by its fee setting ID (not the listing ID).",
    method: "DELETE",
    path: "/listingFeeSettings/{id}",
    pathParams: { id: id("Listing fee setting ID.") },
    destructive: true,
  },
  // Rental agreements
  {
    name: "get_listing_agreement",
    title: "Get listing rental agreement",
    description: "Retrieve the rental agreement attached to a listing.",
    method: "GET",
    path: "/listingAgreement/{listingId}",
    pathParams: listingId,
  },
  {
    name: "create_listing_agreement",
    title: "Create listing rental agreement",
    description: "Create the rental agreement for a listing.",
    method: "POST",
    path: "/listingAgreement/{listingId}",
    pathParams: listingId,
    body: "object",
    bodyHint: "Listing agreement object, e.g. { text }.",
  },
  {
    name: "update_listing_agreement",
    title: "Update listing rental agreement",
    description: "Update the rental agreement of a listing.",
    method: "PUT",
    path: "/listingAgreement/{listingId}",
    pathParams: listingId,
    body: "object",
    bodyHint: "Listing agreement fields to update, e.g. { text }.",
  },
  {
    name: "delete_listing_agreement",
    title: "Delete listing rental agreement",
    description: "Delete the rental agreement of a listing.",
    method: "DELETE",
    path: "/listingAgreement/{listingId}",
    pathParams: listingId,
    destructive: true,
    guess: "The docs' HTTP line shows /listingFeeSettings/{id} (copy-paste error); path taken from the curl example.",
  },
  {
    name: "duplicate_listing_agreement",
    title: "Copy rental agreement to listings",
    description: "Copy one listing's rental agreement to other listings, overwriting theirs.",
    method: "POST",
    path: "/listingAgreement/duplicate",
    body: {
      listingId: id("Source (parent) listing ID."),
      listingIds: z.array(z.number().int()).min(1).describe("Target (child) listing IDs."),
    },
    destructive: true,
  },
  // Pricing settings
  {
    name: "get_listing_pricing_settings",
    title: "Get listing pricing settings",
    description: "Retrieve pricing settings of a listing (base price, weekend pricing, discounts, etc.).",
    method: "GET",
    path: "/listing/pricingSettings/{listingId}",
    pathParams: listingId,
  },
  {
    name: "update_listing_pricing_settings",
    title: "Update listing pricing settings",
    description: "Update pricing settings of a listing.",
    method: "PUT",
    path: "/listing/pricingSettings/{listingId}",
    pathParams: listingId,
    body: "object",
    bodyHint: "Pricing settings fields to update.",
    financial: true,
  },
  // Cancellation policies
  {
    name: "list_cancellation_policies",
    title: "List cancellation policies",
    description: "List the account's own (Hostaway) cancellation policies.",
    method: "GET",
    path: "/cancellationPolicies",
  },
  {
    name: "list_channel_cancellation_policies",
    title: "List channel cancellation policies",
    description: "List the cancellation policies available on a channel (airbnb, booking, marriott, vrbo).",
    method: "GET",
    path: "/cancellationPolicies/{channel}",
    pathParams: { channel: z.enum(["airbnb", "booking", "marriott", "vrbo"]).describe("Channel.") },
  },
  {
    name: "get_cancellation_policy",
    title: "Get cancellation policy",
    description: "Retrieve one cancellation policy by ID.",
    method: "GET",
    path: "/cancellationPolicies/{policyId}",
    pathParams: { policyId: id("Cancellation policy ID.") },
  },
  {
    name: "create_cancellation_policy",
    title: "Create cancellation policy",
    description: "Create a cancellation policy.",
    method: "POST",
    path: "/cancellationPolicies",
    body: "object",
    bodyHint: "Cancellation policy object (name, refund rules/intervals, etc.).",
  },
  {
    name: "update_cancellation_policy",
    title: "Update cancellation policy",
    description: "Update a cancellation policy.",
    method: "PUT",
    path: "/cancellationPolicies/{policyId}",
    pathParams: { policyId: id("Cancellation policy ID.") },
    body: "object",
    bodyHint: "Cancellation policy fields to update (name, cancellationPolicyItem).",
  },
  {
    name: "delete_cancellation_policy",
    title: "Delete cancellation policy",
    description: "Delete a cancellation policy.",
    method: "DELETE",
    path: "/cancellationPolicies/{policyId}",
    pathParams: { policyId: id("Cancellation policy ID.") },
    destructive: true,
    guess: "Taken from a curl example; the docs have no explicit HTTP line.",
  },
  // Tax settings
  {
    name: "get_account_tax_settings",
    title: "Get account tax settings",
    description: "Retrieve account-level tax settings.",
    method: "GET",
    path: "/accountTaxSettings",
  },
  {
    name: "get_listing_tax_settings",
    title: "Get listing tax settings",
    description: "Retrieve tax settings of a listing.",
    method: "GET",
    path: "/listingTaxSettings/{listingId}",
    pathParams: listingId,
  },
];

export function registerListingTools(server: McpServer, client: HostawayClient, opts: ToolOptions) {
  return registerEndpoints(server, client, listingEndpoints, opts);
}
