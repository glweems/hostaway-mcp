import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { HostawayClient } from "../client.js";
import {
  type EndpointDef, type ToolOptions, registerEndpoints,
  id, includeResources, opt, paging, flag01, date, intArray, strArray,
} from "./endpoint.js";

const simple = (name: string, title: string, path: string, description: string): EndpointDef => ({
  name, title, path, description, method: "GET",
});

export const referenceEndpoints: EndpointDef[] = [
  simple("list_amenities", "List amenities", "/amenities", "List all amenity types (IDs used in listingAmenities)."),
  simple("list_bed_types", "List bed types", "/bedTypes", "List all bed types."),
  simple("list_property_types", "List property types", "/propertyTypes", "List all property types."),
  simple("list_countries", "List countries", "/countries", "List country codes and names."),
  simple("list_currencies", "List currencies", "/currencies", "List currency codes and names."),
  simple("list_languages", "List languages", "/languages", "List language codes and names."),
  simple("list_timezones", "List timezones", "/timezones", "List timezones."),
];

export function registerReferenceTools(server: McpServer, client: HostawayClient, opts: ToolOptions) {
  return registerEndpoints(server, client, referenceEndpoints, opts);
}
