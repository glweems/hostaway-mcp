import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { HostawayClient } from "../client.js";
import {
  type EndpointDef, type ToolOptions, registerEndpoints,
  id, includeResources, opt, paging, flag01, date, intArray, strArray,
} from "./endpoint.js";

const taskId = { taskId: id("Task ID.") };

export const taskEndpoints: EndpointDef[] = [
  {
    name: "list_tasks",
    title: "List tasks",
    description: "List operational tasks (cleaning, maintenance, etc.).",
    method: "GET",
    path: "/tasks",
    query: {
      ...paging,
      channelId: opt.int(),
      canStartFromEvent: opt.str(),
      shouldEndByEvent: opt.str(),
      reservationId: opt.int(),
      match: opt.str(),
      status: opt.str(),
      canStartFromStart: opt.date(),
      canStartFromEnd: opt.date(),
      shouldEndByStart: opt.date(),
      shouldEndByEnd: opt.date(),
    },
  },
  { name: "get_task", title: "Get task", description: "Retrieve one task.", method: "GET", path: "/tasks/{taskId}", pathParams: taskId },
  {
    name: "create_task",
    title: "Create task",
    description: "Create a task.",
    method: "POST",
    path: "/tasks",
    body: "object",
    bodyHint: "Task object (title, description, listingMapId, reservationId, assigneeUserId, canStartFrom, shouldEndBy, status, ...).",
  },
  {
    name: "update_task",
    title: "Update task",
    description: "Update a task.",
    method: "PUT",
    path: "/tasks/{taskId}",
    pathParams: taskId,
    body: "object",
    bodyHint: "Task fields to update.",
  },
  { name: "delete_task", title: "Delete task", description: "Delete a task.", method: "DELETE", path: "/tasks/{taskId}", pathParams: taskId, destructive: true },
];

export function registerTaskTools(server: McpServer, client: HostawayClient, opts: ToolOptions) {
  return registerEndpoints(server, client, taskEndpoints, opts);
}
