// Vercel Function entry. `npm run build` compiles src/ to dist/ before functions are bundled.
// vercel.json rewrites every path here; Express routes on the original URL.
import { createApp } from "../dist/http/app.js";

let app;

export default function handler(req, res) {
  try {
    app ??= createApp();
  } catch (err) {
    // Most likely HOSTAWAY_MCP_SECRET is missing; say so instead of crashing.
    console.error(err);
    res.statusCode = 500;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.end(`Server not configured: ${err instanceof Error ? err.message : err}`);
    return;
  }
  return app(req, res);
}
