import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { HostawayClient } from "../client.js";
import {
  type EndpointDef, type ToolOptions, registerEndpoints,
  id, includeResources, opt, paging, flag01, date, intArray, strArray,
} from "./endpoint.js";

const reportBody = (formatRequired: boolean, formats: [string, ...string[]]) => ({
  listingMapIds: intArray("Listing IDs."),
  fromDate: opt.date("Start date."),
  toDate: opt.date("End date."),
  dateType: z.enum(["arrivalDate", "departureDate", "reservationDate"]).optional(),
  channelIds: intArray("Channel IDs."),
  statuses: strArray("Reservation statuses."),
  format: formatRequired ? z.enum(formats) : z.enum(formats).optional(),
  sortBy: opt.str(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
  delimiter: z.enum(["comma", "tab"]).optional(),
});
const reportHint =
  "Report filters. Note: the docs name array fields with [] (listingMapIds[], channelIds[], statuses[]); they are sent as JSON arrays here.";

export const financeEndpoints: EndpointDef[] = [
  {
    name: "finance_report_standard",
    title: "Finance report: standard",
    description: "Generate the standard finance report (CSV). Read-only in effect, but a POST.",
    method: "POST",
    path: "/finance/report/standard",
    body: reportBody(false, ["csv"]),
    bodyHint: reportHint,
    bodyRequired: false,
  },
  {
    name: "finance_report_consolidated",
    title: "Finance report: consolidated",
    description: "Generate the consolidated finance report (csv or json). Read-only in effect, but a POST.",
    method: "POST",
    path: "/finance/report/consolidated",
    body: reportBody(true, ["csv", "json"]),
    bodyHint: reportHint,
  },
  {
    name: "finance_report_calculated",
    title: "Finance report: calculated fields",
    description: "Generate the calculated-fields finance report (CSV). Read-only in effect, but a POST.",
    method: "POST",
    path: "/finance/report/calculated",
    body: reportBody(true, ["csv"]),
    bodyHint: reportHint,
  },
  {
    name: "finance_report_listing_financials",
    title: "Finance report: listing financials",
    description: "Generate per-listing financials (csv or json). Read-only in effect, but a POST.",
    method: "POST",
    path: "/finance/report/listingFinancials",
    body: reportBody(true, ["csv", "json"]),
    bodyHint: reportHint,
  },
  {
    name: "list_finance_custom_formulas",
    title: "List finance custom formulas",
    description: "List custom finance formulas defined on the account.",
    method: "GET",
    path: "/financeCustomFormula",
  },
  // Owner statements
  {
    name: "list_owner_statements",
    title: "List owner statements",
    description: "List owner statements (id and name).",
    method: "GET",
    path: "/ownerStatements",
  },
  {
    name: "get_owner_statement",
    title: "Get owner statement",
    description: "Retrieve an owner statement with its financial data.",
    method: "GET",
    path: "/ownerStatement/{ownerStatementId}",
    pathParams: { ownerStatementId: id("Owner statement ID.") },
  },
  // Expenses & extras
  {
    name: "list_expenses",
    title: "List expenses and extras",
    description: "List expenses and extras.",
    method: "GET",
    path: "/expenses",
    query: { ...paging, format: z.enum(["json", "csv"]).optional() },
    guess: "Only the format query param is documented; limit/offset are assumed.",
  },
  {
    name: "get_expense",
    title: "Get expense",
    description: "Retrieve one expense or extra.",
    method: "GET",
    path: "/expenses/{expenseId}",
    pathParams: { expenseId: id("Expense ID.") },
  },
  {
    name: "create_expense",
    title: "Create expense",
    description: "Create an expense (negative amount) or extra (positive amount), optionally tied to a listing, reservation or owner statement.",
    method: "POST",
    path: "/expenses",
    body: {
      expenseDate: date(),
      concept: z.string().describe("Description."),
      amount: z.number(),
      listingMapId: opt.int(),
      reservationId: opt.int(),
      ownerStatementId: opt.int(),
      ownerUserId: opt.int(),
      categories: intArray("Category IDs."),
    },
    financial: true,
    guess: "Body fields are taken from the expense object example; the docs list no create schema.",
  },
  {
    name: "update_expense",
    title: "Update expense",
    description: "Update an expense or extra.",
    method: "PUT",
    path: "/expenses/{expenseId}",
    pathParams: { expenseId: id("Expense ID.") },
    body: "object",
    bodyHint: "Expense fields to update (expenseDate, concept, amount, listingMapId, reservationId, ...).",
    financial: true,
  },
  {
    name: "delete_expense",
    title: "Delete expense",
    description: "Delete an expense or extra.",
    method: "DELETE",
    path: "/expenses/{expenseId}",
    pathParams: { expenseId: id("Expense ID.") },
    destructive: true,
    financial: true,
  },
];

export function registerFinanceTools(server: McpServer, client: HostawayClient, opts: ToolOptions) {
  return registerEndpoints(server, client, financeEndpoints, opts);
}
