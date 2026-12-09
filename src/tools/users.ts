import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { HostawayClient } from "../client.js";
import {
  type EndpointDef, type ToolOptions, registerEndpoints,
  id, includeResources, opt, paging, flag01, date, intArray, strArray,
} from "./endpoint.js";

export const userEndpoints: EndpointDef[] = [
  { name: "list_users", title: "List users", description: "List account users.", method: "GET", path: "/users" },
  {
    name: "get_user",
    title: "Get user",
    description: "Retrieve one account user.",
    method: "GET",
    path: "/user/{userId}",
    pathParams: { userId: id("User ID.") },
    query: { includeResources },
  },
  { name: "list_user_groups", title: "List user groups", description: "List user groups.", method: "GET", path: "/userGroups" },
];

export function registerUserTools(server: McpServer, client: HostawayClient, opts: ToolOptions) {
  return registerEndpoints(server, client, userEndpoints, opts);
}
