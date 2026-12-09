/** HTML for the sign-in and landing pages. No scripts, inline CSS only. */

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const STYLE = `
  :root { color-scheme: light dark; --fg:#1b1b1f; --muted:#5f6068; --bg:#f6f6f8; --card:#fff; --line:#d9d9de; --accent:#0b6bcb; --err:#b3261e; }
  @media (prefers-color-scheme: dark) { :root { --fg:#ececf1; --muted:#a3a3ad; --bg:#121214; --card:#1c1c20; --line:#34343a; --accent:#5aa8ff; --err:#ff8a80; } }
  * { box-sizing: border-box; }
  body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center; padding:24px;
         font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif; background:var(--bg); color:var(--fg); }
  main { width:100%; max-width:440px; background:var(--card); border:1px solid var(--line); border-radius:12px; padding:28px; }
  h1 { font-size:20px; margin:0 0 6px; }
  .logo { display:block; width:48px; height:48px; border-radius:11px; margin:0 0 14px; }
  p { margin:0 0 16px; color:var(--muted); }
  label { display:block; font-weight:600; margin:16px 0 6px; }
  input[type=text], input[type=password] { width:100%; padding:10px 12px; border:1px solid var(--line); border-radius:8px;
         background:transparent; color:inherit; font:inherit; }
  fieldset { border:1px solid var(--line); border-radius:8px; margin:18px 0 0; padding:10px 14px; }
  legend { font-weight:600; padding:0 4px; }
  .opt { display:flex; gap:10px; align-items:flex-start; margin:8px 0; font-weight:400; }
  .opt input { margin-top:4px; }
  .opt small { display:block; color:var(--muted); }
  button { margin-top:22px; width:100%; padding:11px; border:0; border-radius:8px; background:var(--accent); color:#fff;
         font:inherit; font-weight:600; cursor:pointer; }
  .err { color:var(--err); margin-top:12px; }
  .hint { font-size:13px; margin-top:16px; }
  code { font-size:13px; word-break:break-all; background:var(--bg); padding:2px 6px; border-radius:4px; }
`;

const LOGO = `<img class="logo" src="/favicon.svg" alt="" width="48" height="48">`;

function layout(title: string, body: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta name="theme-color" content="#FD6301"><style>${STYLE}</style></head><body><main>${LOGO}${body}</main></body></html>`;
}

export interface LoginPageOptions {
  action: string;
  request: string;
  clientName?: string;
  redirectHost: string;
  forceReadOnly: boolean;
  error?: string;
  accountId?: string;
  readOnly?: boolean;
}

export function loginPage(o: LoginPageOptions): string {
  const app = o.clientName ? esc(o.clientName) : "An AI assistant";
  const readOnly = o.forceReadOnly || o.readOnly !== false;
  const access = o.forceReadOnly
    ? `<p class="hint">This server only allows read-only access.</p><input type="hidden" name="access" value="read">`
    : `<fieldset><legend>Access</legend>
        <label class="opt"><input type="radio" name="access" value="read"${readOnly ? " checked" : ""}>
          <span>Read only<small>View listings, reservations, calendars, messages and reports. Nothing can be changed.</small></span></label>
        <label class="opt"><input type="radio" name="access" value="write"${readOnly ? "" : " checked"}>
          <span>Read and write<small>Also create, update, cancel and delete data, and send messages to guests.</small></span></label>
      </fieldset>`;
  return layout(
    "Connect Hostaway",
    `<h1>Connect your Hostaway account</h1>
    <p>${app} wants to use your Hostaway account${o.redirectHost ? ` (returning to <b>${esc(o.redirectHost)}</b>)` : ""}.</p>
    <form method="post" action="${esc(o.action)}" autocomplete="off">
      <input type="hidden" name="request" value="${esc(o.request)}">
      <label for="accountId">Account ID</label>
      <input id="accountId" name="accountId" type="text" inputmode="numeric" required value="${esc(o.accountId ?? "")}">
      <label for="apiKey">API key</label>
      <input id="apiKey" name="apiKey" type="password" required>
      ${access}
      ${o.error ? `<p class="err" role="alert">${esc(o.error)}</p>` : ""}
      <button type="submit">Connect</button>
    </form>
    <p class="hint">Find both in the Hostaway dashboard under Settings, then Hostaway API. Your key is encrypted and only used to call Hostaway on your behalf.</p>`
  );
}

export function errorPage(message: string): string {
  return layout("Hostaway MCP", `<h1>Something went wrong</h1><p>${esc(message)}</p>`);
}

export function landingPage(mcpUrl: string): string {
  return layout(
    "Hostaway MCP",
    `<h1>Hostaway MCP server</h1>
    <p>Connect Claude or ChatGPT to your Hostaway account.</p>
    <label>Connector URL</label>
    <p><code>${esc(mcpUrl)}</code></p>
    <p><b>Claude:</b> Settings, Connectors, Add custom connector, paste the URL.<br>
    <b>ChatGPT:</b> Settings, Apps &amp; Connectors, Create (developer mode), paste the URL, choose OAuth.</p>
    <p>You'll be asked for your Hostaway account ID and API key, and whether to allow read-only or read/write access.</p>`
  );
}
