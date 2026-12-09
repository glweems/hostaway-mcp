#!/usr/bin/env node
/** Run the hosted (HTTP + OAuth) server locally or on any Node host: `npm run start:http`. */
import { randomBytes } from "node:crypto";
import { createApp } from "./http/app.js";

if (!process.env.HOSTAWAY_MCP_SECRET) {
  process.env.HOSTAWAY_MCP_SECRET = randomBytes(32).toString("base64url");
  console.error("HOSTAWAY_MCP_SECRET not set; using a random one. Tokens will stop working when the server restarts.");
}
const port = Number(process.env.PORT ?? 3000);
const app = createApp({ publicUrl: process.env.PUBLIC_URL ?? `http://localhost:${port}` });
app.listen(port, () => console.error(`hostaway-mcp HTTP server on http://localhost:${port}/mcp`));
