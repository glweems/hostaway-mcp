export const VERSION = "0.2.0";

export const WEBSITE_URL = "https://github.com/glweems/hostaway-mcp";

/** MCP server icons (serverInfo.icons). `origin` is the hosted server's public URL; stdio uses GitHub. */
export function serverIcons(origin?: string) {
  const base = origin ?? "https://raw.githubusercontent.com/glweems/hostaway-mcp/master/public";
  return [
    { src: `${base}/favicon.svg`, mimeType: "image/svg+xml", sizes: ["any"] },
    { src: `${base}/icon-512.png`, mimeType: "image/png", sizes: ["512x512"] },
    { src: `${base}/icon-192.png`, mimeType: "image/png", sizes: ["192x192"] },
  ];
}
