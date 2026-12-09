import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { HostawayClient } from "../client.js";
import type { ToolOptions } from "./helpers.js";
import { registerAccountTools } from "./account.js";
import { registerListingTools } from "./listings.js";
import { registerReservationTools } from "./reservations.js";
import { registerCalendarTools } from "./calendar.js";
import { registerConversationTools } from "./conversations.js";
import { registerGuestPaymentTools } from "./guestPayments.js";
import { registerFinanceTools } from "./finance.js";
import { registerReviewTools } from "./reviews.js";
import { registerWebhookTools } from "./webhooks.js";
import { registerTaskTools } from "./tasks.js";
import { registerUserTools } from "./users.js";
import { registerReferenceTools } from "./reference.js";

/** Add each resource module here: registerXTools(server, client, opts). */
export function registerAllTools(server: McpServer, client: HostawayClient, opts: ToolOptions): void {
  registerAccountTools(server, client, opts);
  registerListingTools(server, client, opts);
  registerReservationTools(server, client, opts);
  registerCalendarTools(server, client, opts);
  registerConversationTools(server, client, opts);
  registerGuestPaymentTools(server, client, opts);
  registerFinanceTools(server, client, opts);
  registerReviewTools(server, client, opts);
  registerWebhookTools(server, client, opts);
  registerTaskTools(server, client, opts);
  registerUserTools(server, client, opts);
  registerReferenceTools(server, client, opts);
}
