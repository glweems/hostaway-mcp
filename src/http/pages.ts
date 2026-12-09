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
  main.doc { max-width:680px; }
  main.doc h2 { font-size:16px; margin:22px 0 6px; }
  main.doc p, main.doc li { color:var(--fg); }
  main.doc ul { padding-left:20px; margin:0 0 16px; }
  a { color:var(--accent); }
  footer { margin-top:20px; font-size:12px; color:var(--muted); }
  footer a { color:inherit; }
  code { font-size:13px; word-break:break-all; background:var(--bg); padding:2px 6px; border-radius:4px; }
`;

const LOGO = `<img class="logo" src="/favicon.svg" alt="" width="48" height="48">`;

const FOOTER = `<footer>Independent open-source project, not affiliated with or endorsed by Hostaway.
  <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="https://github.com/glweems/hostaway-mcp">Source</a></footer>`;

function layout(title: string, body: string, cls = ""): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta name="theme-color" content="#FD6301"><style>${STYLE}</style></head><body><main${cls ? ` class="${cls}"` : ""}>${LOGO}${body}${FOOTER}</main></body></html>`;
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
    <p class="hint">Find both in the Hostaway dashboard under Settings, then Hostaway API. Your key is encrypted and only used to call Hostaway on your behalf. See the <a href="/privacy">privacy policy</a>.</p>`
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

const UPDATED = "December 9, 2026";

export function privacyPage(): string {
  return layout(
    "Privacy policy · Hostaway MCP",
    `<h1>Privacy policy</h1>
    <p>Last updated ${UPDATED}.</p>
    <p>Hostaway MCP connects AI assistants such as Claude and ChatGPT to your Hostaway account. It is an independent open-source project and is not operated by Hostaway.</p>
    <h2>What we receive</h2>
    <ul>
      <li><b>Your Hostaway account ID and API key</b>, entered on the sign-in page, and your choice of read-only or read/write access.</li>
      <li><b>Hostaway data your assistant asks for</b>, such as listings, reservations, guest names and contact details, messages, calendars, reviews and financial reports. It passes through this server to your assistant when a tool is used.</li>
      <li><b>Technical request data</b> (IP address, time, URL path, status code), recorded by our hosting provider, Vercel, in short-lived logs.</li>
    </ul>
    <h2>What we store</h2>
    <p>Nothing in a database. Your account ID, API key and access choice are encrypted (AES-256-GCM) inside the access tokens that your AI assistant keeps. Only this server can decrypt them, and only to call Hostaway for you. Hostaway data is not stored, cached or logged by this server after a request finishes.</p>
    <h2>How it is used</h2>
    <p>Only to make the Hostaway API calls your assistant requests. It is never sold, shared with third parties other than Hostaway and our hosting provider, or used for advertising or training. What your assistant does with returned data is governed by the AI provider's own privacy policy.</p>
    <h2>Your choices</h2>
    <ul>
      <li>Disconnect at any time by removing the connector in your AI app. Access tokens expire within 24 hours and refresh tokens within 180 days.</li>
      <li>To cut off access immediately, regenerate your API key in Hostaway (Settings, Hostaway API). Every token made with the old key stops working.</li>
      <li>Choose read-only access to prevent any changes to your account.</li>
    </ul>
    <h2>Contact</h2>
    <p>Questions or requests: open an issue at <a href="https://github.com/glweems/hostaway-mcp/issues">github.com/glweems/hostaway-mcp</a>.</p>`,
    "doc"
  );
}

export function termsPage(): string {
  return layout(
    "Terms of use · Hostaway MCP",
    `<h1>Terms of use</h1>
    <p>Last updated ${UPDATED}.</p>
    <ul>
      <li>Hostaway MCP is free, open-source software provided "as is", without warranty of any kind, under the <a href="https://github.com/glweems/hostaway-mcp/blob/master/LICENSE">MIT License</a>.</li>
      <li>It is not affiliated with, endorsed by or supported by Hostaway. Hostaway is a trademark of its owner. Your use of the Hostaway API remains subject to Hostaway's own terms.</li>
      <li>You must be authorized to use the Hostaway account and API key you connect.</li>
      <li>With read/write access, your AI assistant can create, change, cancel and delete data and send messages to guests. AI assistants make mistakes. Review actions before approving them; you are responsible for actions taken on your account.</li>
      <li>The service may change, be rate-limited or be discontinued at any time. Don't use it to abuse Hostaway's API or anyone's data.</li>
      <li>To the extent permitted by law, the authors are not liable for any damages arising from its use.</li>
    </ul>
    <p>See also the <a href="/privacy">privacy policy</a>.</p>`,
    "doc"
  );
}
