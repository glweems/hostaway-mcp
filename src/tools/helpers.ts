import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { HostawayApiError } from "../client.js";

const MAX_CHARS = 100_000;

/** Wrap data as an MCP text result (pretty JSON, truncated if huge). */
export function jsonResult(data: unknown): CallToolResult {
  let text = typeof data === "string" ? data : JSON.stringify(data, null, 2);
  if (text.length > MAX_CHARS) {
    text = text.slice(0, MAX_CHARS) + `\n... [truncated ${text.length - MAX_CHARS} chars; narrow the query or use limit/offset]`;
  }
  return { content: [{ type: "text", text }] };
}

export function errorResult(err: unknown): CallToolResult {
  let text: string;
  if (err instanceof HostawayApiError) {
    text = `${err.message} [${err.method} ${err.path}]`;
  } else {
    text = err instanceof Error ? err.message : String(err);
  }
  return { content: [{ type: "text", text }], isError: true };
}

/** Run a tool body, converting thrown errors into isError results. */
export function wrap<A>(fn: (args: A) => Promise<unknown>): (args: A) => Promise<CallToolResult> {
  return async (args: A) => {
    try {
      return jsonResult(await fn(args));
    } catch (err) {
      return errorResult(err);
    }
  };
}

/** Options every register*Tools function receives. */
export interface ToolOptions {
  readOnly: boolean;
}
