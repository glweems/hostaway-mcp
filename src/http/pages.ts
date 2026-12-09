/**
 * HTML for the landing, sign-in, privacy, terms and error pages. Inline CSS only; the self-hosted
 * font comes from /fonts (CSP font-src 'self'). The sign-in page has no script at all; the landing
 * page has one small inline script for its copy buttons (CSP hash).
 */

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const REPO = "https://github.com/glweems/hostaway-mcp";

/** Shared tokens and components. One type scale, one radius scale, one button style. */
const BASE_STYLE = `
  @font-face { font-family:"Inter"; font-style:normal; font-display:swap; font-weight:100 900;
    src:url(/fonts/inter-var-latin.woff2) format("woff2-variations"), url(/fonts/inter-var-latin.woff2) format("woff2"); }
  :root { color-scheme: light dark;
    --bg:#faf9f7; --surface:#ffffff; --sunk:#f2f0ec; --ink:#17150f; --muted:#625d55; --line:#e6e2db; --line-strong:#cfc9bf;
    --brand:#fd6301; --brand-ink:#b84600; --brand-wash:#fff1e8; --action:#17150f; --action-ink:#ffffff; --err:#b3261e;
    --font:"Inter",system-ui,-apple-system,"Segoe UI",sans-serif; --mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;
    --r-s:8px; --r-m:12px; --r-l:18px; --wrap:1120px; --gut:clamp(20px,5vw,56px);
    --shadow:0 1px 2px rgb(23 21 15 / .04), 0 8px 24px -12px rgb(23 21 15 / .12);
    --ease:cubic-bezier(.2,.7,.2,1); }
  @media (prefers-color-scheme: dark) { :root {
    --bg:#0f0e0c; --surface:#181714; --sunk:#1f1d1a; --ink:#f3f0ea; --muted:#a59e93; --line:#2a2824; --line-strong:#3b3833;
    --brand-ink:#ff8a3d; --brand-wash:#2a1a0f; --action:#f3f0ea; --action-ink:#17150f; --err:#ff8a80;
    --shadow:0 1px 2px rgb(0 0 0 / .3), 0 12px 32px -16px rgb(0 0 0 / .6); } }
  *, *::before, *::after { box-sizing:border-box; }
  html { -webkit-text-size-adjust:100%; }
  body { margin:0; background:var(--bg); color:var(--ink); font:16px/1.55 var(--font); font-feature-settings:"cv11","ss01";
    -webkit-font-smoothing:antialiased; text-rendering:optimizeLegibility; }
  h1, h2, h3 { margin:0; font-weight:600; letter-spacing:-0.022em; line-height:1.12; text-wrap:balance; }
  p { margin:0; text-wrap:pretty; }
  a { color:inherit; text-decoration-line:underline; text-decoration-color:var(--line-strong); text-underline-offset:3px;
    transition:text-decoration-color .2s var(--ease), color .2s var(--ease); }
  a:hover { text-decoration-color:currentColor; }
  :focus-visible { outline:2px solid var(--brand); outline-offset:2px; border-radius:4px; }
  code { font:13.5px/1.5 var(--mono); }
  b, strong { font-weight:600; }
  .wrap { width:100%; max-width:calc(var(--wrap) + 2 * var(--gut)); margin:0 auto; padding:0 var(--gut); }
  .btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; height:44px; padding:0 18px;
    border-radius:var(--r-s); border:1px solid transparent; background:var(--action); color:var(--action-ink);
    font:600 15px/1 var(--font); text-decoration:none; cursor:pointer; white-space:nowrap;
    transition:transform .18s var(--ease), background-color .18s var(--ease), border-color .18s var(--ease), box-shadow .18s var(--ease); }
  .btn:hover { transform:translateY(-1px); box-shadow:var(--shadow); }
  .btn:active { transform:translateY(0) scale(.98); box-shadow:none; }
  .btn.ghost { background:var(--surface); color:var(--ink); border-color:var(--line-strong); }
  .btn.ghost:hover { border-color:var(--ink); }
  .btn.small { height:34px; padding:0 12px; font-size:13px; }
  .brand { display:inline-flex; align-items:center; gap:10px; font-weight:600; letter-spacing:-0.01em; text-decoration:none; }
  .brand img { width:28px; height:28px; border-radius:7px; }
  .site-head { display:flex; align-items:center; justify-content:space-between; height:72px; }
  .site-head nav { display:flex; gap:24px; font-size:14px; color:var(--muted); }
  .site-head nav a { text-decoration:none; }
  .site-head nav a:hover { color:var(--ink); }
  .site-foot { border-top:1px solid var(--line); margin-top:96px; padding:28px 0 40px; font-size:13px; color:var(--muted); }
  .site-foot .wrap { display:flex; flex-wrap:wrap; gap:12px 32px; justify-content:space-between; }
  .site-foot nav { display:flex; gap:20px; }
  .copy { display:flex; align-items:center; gap:8px; padding:6px 6px 6px 14px; min-height:48px; background:var(--sunk);
    border:1px solid var(--line); border-radius:var(--r-s); }
  .copy code { flex:1; min-width:0; overflow-x:auto; white-space:nowrap; scrollbar-width:none; }
  .copy code::-webkit-scrollbar { display:none; }
  @keyframes rise { from { opacity:0; transform:translateY(14px); } to { opacity:1; transform:none; } }
  .enter > * { animation:rise .7s var(--ease) both; }
  .enter > :nth-child(2) { animation-delay:.06s; } .enter > :nth-child(3) { animation-delay:.12s; }
  .enter > :nth-child(4) { animation-delay:.18s; } .enter > :nth-child(5) { animation-delay:.24s; }
  @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation:none !important; transition:none !important; } }
`;

/** Landing page: hero with the connector URL beside a live HTML chat, then setup and coverage. */
const LANDING_STYLE = `
  .hero { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.02fr); gap:56px; align-items:center; padding:56px 0 24px; }
  .eyebrow { display:inline-flex; align-items:center; gap:8px; font-size:13px; font-weight:500; color:var(--muted); margin-bottom:20px; }
  .eyebrow i { width:8px; height:8px; border-radius:50%; background:var(--brand); box-shadow:0 0 0 4px var(--brand-wash); }
  .hero h1 { font-size:clamp(36px,3.4vw + 12px,58px); letter-spacing:-0.035em; line-height:1.04; }
  .hero h1 em { font-style:normal; color:var(--brand-ink); }
  .lead { margin-top:20px; font-size:18px; color:var(--muted); max-width:34em; }
  .connect { margin-top:32px; }
  .connect label { display:block; font-size:13px; font-weight:500; color:var(--muted); margin-bottom:8px; }
  .row { display:flex; flex-wrap:wrap; gap:10px; margin-top:12px; }
  .chat { background:var(--surface); border:1px solid var(--line); border-radius:var(--r-l); box-shadow:var(--shadow); overflow:hidden; font-size:14px; }
  .chat-bar { display:flex; align-items:center; gap:6px; height:40px; padding:0 14px; border-bottom:1px solid var(--line); color:var(--muted); font-size:12px; }
  .chat-bar i { width:10px; height:10px; border-radius:50%; background:var(--line-strong); }
  .chat-bar span { margin-left:8px; }
  .chat-body { padding:20px; display:grid; gap:14px; }
  .msg-user { justify-self:end; max-width:80%; background:var(--sunk); padding:10px 14px; border-radius:14px 14px 4px 14px; }
  .tool { display:inline-flex; align-items:center; gap:8px; justify-self:start; padding:6px 10px; border:1px solid var(--line);
    border-radius:999px; font:12px/1.2 var(--mono); color:var(--muted); }
  .tool img { width:16px; height:16px; border-radius:4px; }
  .tool b { color:var(--ink); font-weight:500; }
  table.res { width:100%; border-collapse:collapse; font-size:13px; }
  table.res th { text-align:left; font-weight:500; color:var(--muted); padding:0 8px 8px 0; border-bottom:1px solid var(--line); }
  table.res td { padding:9px 8px 9px 0; border-bottom:1px solid var(--line); white-space:nowrap; }
  table.res tr:last-child td { border-bottom:0; }
  .pill { display:inline-block; padding:2px 8px; border-radius:999px; font-size:12px; font-weight:500; background:#e5f4ea; color:#1d6b38; }
  .pill.due { background:var(--brand-wash); color:var(--brand-ink); }
  @media (prefers-color-scheme: dark) { .pill { background:#14301f; color:#7fd49c; } }
  .chat-foot { color:var(--muted); }
  section.block { padding-top:96px; }
  section.block > h2 { font-size:clamp(28px,1.6vw + 18px,40px); max-width:18em; }
  section.block > p.sub { margin-top:12px; color:var(--muted); font-size:17px; max-width:36em; }
  .cards { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; margin-top:40px; }
  .card { background:var(--surface); border:1px solid var(--line); border-radius:var(--r-m); padding:24px;
    transition:transform .2s var(--ease), box-shadow .2s var(--ease), border-color .2s var(--ease); }
  .card:hover { transform:translateY(-2px); box-shadow:var(--shadow); border-color:var(--line-strong); }
  .card h3 { font-size:18px; display:flex; align-items:center; gap:10px; }
  .card h3 small { font-size:12px; font-weight:500; color:var(--muted); letter-spacing:0; }
  .card p { margin-top:8px; color:var(--muted); font-size:15px; }
  .card .copy { margin-top:14px; }
  .stats { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:16px; margin-top:40px; }
  .stat { border-top:2px solid var(--ink); padding-top:16px; }
  .stat strong { display:block; font-size:clamp(32px,2vw + 16px,44px); font-weight:600; letter-spacing:-0.03em; line-height:1; }
  .stat span { display:block; margin-top:10px; color:var(--muted); font-size:15px; }
  .areas { display:flex; flex-wrap:wrap; gap:8px; margin-top:32px; }
  .areas span { padding:7px 12px; border:1px solid var(--line); border-radius:999px; font-size:14px; background:var(--surface); }
  @media (max-width: 900px) {
    .hero { grid-template-columns:minmax(0,1fr); gap:40px; padding-top:24px; }
    .cards, .stats { grid-template-columns:minmax(0,1fr); }
    section.block { padding-top:72px; }
    .site-head nav a.hide-sm { display:none; }
  }
  @media (max-width: 480px) { .hide-xs { display:none; } .chat-body { padding:16px; } }
`;

/** Privacy and terms: one readable column. */
const DOC_STYLE = `
  article { max-width:680px; padding:48px 0 0; }
  article h1 { font-size:clamp(32px,2vw + 20px,44px); letter-spacing:-0.03em; }
  article .meta { margin-top:12px; color:var(--muted); font-size:14px; }
  article .intro { margin-top:24px; font-size:18px; }
  article h2 { font-size:20px; margin:40px 0 10px; }
  article p, article li { color:var(--ink); }
  article p + p { margin-top:12px; }
  article ul { margin:12px 0 0; padding-left:20px; }
  article li { margin:8px 0; padding-left:4px; }
  article li::marker { color:var(--brand); }
`;

/** Sign-in and error pages: one centred card. No script. */
const AUTH_STYLE = `
  body { min-height:100vh; display:flex; flex-direction:column; align-items:center; padding:24px 16px;
    background:radial-gradient(1200px 500px at 50% -200px, var(--brand-wash), transparent 70%), var(--bg); }
  .auth { width:100%; max-width:440px; margin:auto 0; padding:24px 0; }
  .auth .brand { margin:0 0 20px 4px; }
  .panel { background:var(--surface); border:1px solid var(--line); border-radius:var(--r-l); padding:32px; box-shadow:var(--shadow); }
  .panel h1 { font-size:24px; letter-spacing:-0.025em; }
  .panel > p { margin-top:8px; color:var(--muted); }
  .client { display:flex; align-items:center; gap:10px; margin-top:20px; padding:10px 12px; border-radius:var(--r-s);
    background:var(--sunk); font-size:14px; color:var(--muted); }
  .client b { color:var(--ink); }
  .client .dot { width:8px; height:8px; flex:none; border-radius:50%; background:var(--brand); }
  form { margin-top:24px; }
  .field + .field { margin-top:16px; }
  .field label { display:block; font-size:14px; font-weight:500; margin-bottom:6px; }
  input[type=text], input[type=password] { width:100%; height:44px; padding:0 12px; border:1px solid var(--line-strong);
    border-radius:var(--r-s); background:var(--surface); color:inherit; font:15px var(--font);
    transition:border-color .15s var(--ease), box-shadow .15s var(--ease); }
  input[type=text]:hover, input[type=password]:hover { border-color:var(--muted); }
  input[type=text]:focus, input[type=password]:focus { outline:none; border-color:var(--brand); box-shadow:0 0 0 3px var(--brand-wash); }
  fieldset { border:0; margin:24px 0 0; padding:0; }
  legend { font-size:14px; font-weight:500; padding:0; margin-bottom:8px; }
  .opt { position:relative; display:flex; gap:12px; align-items:flex-start; padding:14px; border:1px solid var(--line-strong);
    border-radius:var(--r-m); cursor:pointer; transition:border-color .15s var(--ease), background-color .15s var(--ease); }
  .opt + .opt { margin-top:8px; }
  .opt:hover { border-color:var(--muted); }
  .opt:has(input:checked) { border-color:var(--brand); background:var(--brand-wash); }
  .opt input { margin:3px 0 0; accent-color:var(--brand); width:16px; height:16px; flex:none; }
  .opt span { font-weight:500; font-size:15px; }
  .opt small { display:block; margin-top:2px; font-weight:400; font-size:13.5px; color:var(--muted); line-height:1.45; }
  .note { margin-top:16px; font-size:14px; color:var(--muted); }
  .err { margin-top:16px; padding:10px 12px; border-radius:var(--r-s); background:color-mix(in srgb, var(--err) 10%, transparent);
    color:var(--err); font-size:14px; }
  form .btn { width:100%; margin-top:24px; height:48px; }
  .hint { margin-top:20px; font-size:13.5px; color:var(--muted); }
  .auth-foot { margin-top:20px; padding:0 4px; font-size:12.5px; color:var(--muted); text-align:center; }
  .auth-foot nav { display:flex; justify-content:center; gap:16px; margin-top:6px; }
  @media (max-width: 480px) { .panel { padding:24px 20px; } }
`;

/** Vercel Web Analytics (cookieless page views). Only on public pages, never the sign-in page. */
export const ANALYTICS_STUB = "window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};";

const NOT_AFFILIATED = "Independent open-source project, not affiliated with or endorsed by Hostaway.";
const FOOT_LINKS = `<a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="${REPO}">Source</a>`;
const BRAND = `<a class="brand" href="/"><img src="/favicon.svg" alt="" width="28" height="28">Hostaway MCP</a>`;

const SITE_HEAD = `<header class="wrap site-head">${BRAND}<nav><a class="hide-sm" href="/#setup">Set up</a><a class="hide-sm" href="/privacy">Privacy</a><a href="${REPO}">GitHub</a></nav></header>`;
const SITE_FOOT = `<footer class="site-foot"><div class="wrap"><span>${NOT_AFFILIATED}</span><nav>${FOOT_LINKS}</nav></div></footer>`;

/** Canonical public URL, used in share tags when a page doesn't know its own origin. */
export const SITE_URL = "https://hostaway-mcp.app";
const SITE_NAME = "Hostaway MCP";
const OG_IMAGE = { path: "/social-preview.png", width: 1280, height: 640, type: "image/png", alt: "Hostaway MCP: connect Claude, ChatGPT and Cursor to your Hostaway account" };

export interface PageMeta {
  title: string;
  description: string;
  /** Path of this page, e.g. "/privacy". */
  path: string;
  /** Public origin; defaults to SITE_URL. */
  origin?: string;
  /** Keep out of search results (sign-in and error pages). */
  noindex?: boolean;
}

/** Description, canonical URL, Open Graph and Twitter card tags. */
export function metaTags(m: PageMeta): string {
  const origin = (m.origin ?? SITE_URL).replace(/\/+$/, "");
  const url = origin + m.path;
  const image = origin + OG_IMAGE.path;
  const tag = (attr: "name" | "property", key: string, value: string | number) =>
    `<meta ${attr}="${key}" content="${esc(String(value))}">`;
  return [
    tag("name", "description", m.description),
    m.noindex ? tag("name", "robots", "noindex, nofollow") : `<link rel="canonical" href="${esc(url)}">`,
    tag("property", "og:type", "website"),
    tag("property", "og:site_name", SITE_NAME),
    tag("property", "og:locale", "en_US"),
    tag("property", "og:title", m.title),
    tag("property", "og:description", m.description),
    tag("property", "og:url", url),
    tag("property", "og:image", image),
    tag("property", "og:image:secure_url", image),
    tag("property", "og:image:type", OG_IMAGE.type),
    tag("property", "og:image:width", OG_IMAGE.width),
    tag("property", "og:image:height", OG_IMAGE.height),
    tag("property", "og:image:alt", OG_IMAGE.alt),
    tag("name", "twitter:card", "summary_large_image"),
    tag("name", "twitter:title", m.title),
    tag("name", "twitter:description", m.description),
    tag("name", "twitter:image", image),
    tag("name", "twitter:image:alt", OG_IMAGE.alt),
    tag("name", "application-name", SITE_NAME),
  ].join("\n");
}

interface LayoutOptions {
  style: string;
  meta: PageMeta;
  head?: string;
  script?: string;
  analytics?: boolean;
}

function renderPage(title: string, body: string, o: LayoutOptions): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta name="theme-color" content="#FD6301">
<link rel="preload" href="/fonts/inter-var-latin.woff2" as="font" type="font/woff2" crossorigin>
${metaTags(o.meta)}
<style>${BASE_STYLE}${o.style}</style>${o.head ?? ""}${o.analytics ? `<script>${ANALYTICS_STUB}</script><script defer src="/_vercel/insights/script.js"></script>` : ""}</head><body>${body}${o.script ? `<script>${o.script}</script>` : ""}</body></html>`;
}

function authLayout(title: string, panel: string): string {
  const meta: PageMeta = { title, description: "Sign in to connect your Hostaway account to your AI assistant.", path: "/authorize", noindex: true };
  return renderPage(
    title,
    `<div class="auth enter">${BRAND}<main class="panel">${panel}</main>
    <footer class="auth-foot">${NOT_AFFILIATED}<nav>${FOOT_LINKS}</nav></footer></div>`,
    { style: AUTH_STYLE, meta }
  );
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
    ? `<p class="note">This server only allows read-only access.</p><input type="hidden" name="access" value="read">`
    : `<fieldset><legend>Access</legend>
        <label class="opt"><input type="radio" name="access" value="read"${readOnly ? " checked" : ""}>
          <span>Read only<small>View listings, reservations, calendars, messages and reports. Nothing can be changed.</small></span></label>
        <label class="opt"><input type="radio" name="access" value="write"${readOnly ? "" : " checked"}>
          <span>Read and write<small>Also create, update, cancel and delete data, and send messages to guests.</small></span></label>
      </fieldset>`;
  return authLayout(
    "Connect Hostaway",
    `<h1>Connect your Hostaway account</h1>
    <p>Enter your Hostaway API credentials to finish connecting.</p>
    <div class="client"><span class="dot"></span><span><b>${app}</b> wants to use your Hostaway account${o.redirectHost ? ` and will return you to <b>${esc(o.redirectHost)}</b>` : ""}.</span></div>
    <form method="post" action="${esc(o.action)}" autocomplete="off">
      <input type="hidden" name="request" value="${esc(o.request)}">
      <div class="field"><label for="accountId">Account ID</label>
      <input id="accountId" name="accountId" type="text" inputmode="numeric" required value="${esc(o.accountId ?? "")}"></div>
      <div class="field"><label for="apiKey">API key</label>
      <input id="apiKey" name="apiKey" type="password" required></div>
      ${access}
      ${o.error ? `<p class="err" role="alert">${esc(o.error)}</p>` : ""}
      <button class="btn" type="submit">Connect</button>
    </form>
    <p class="hint">Find both in the Hostaway dashboard under Settings, then Hostaway API. Your key is encrypted and only used to call Hostaway on your behalf. See the <a href="/privacy">privacy policy</a>.</p>`
  );
}

export function errorPage(message: string): string {
  return authLayout(
    "Hostaway MCP",
    `<h1>Something went wrong</h1><p>${esc(message)}</p><p class="hint"><a href="/">Back to Hostaway MCP</a></p>`
  );
}

export const DESCRIPTION =
  "MCP server for the Hostaway API. Connect Claude, ChatGPT or Cursor to your Hostaway account and manage listings, reservations, calendars and guest messages.";

/** One-click install links for clients that support them. */
export function installLinks(mcpUrl: string) {
  const cfg = JSON.stringify({ url: mcpUrl });
  const vsc = JSON.stringify({ type: "http", url: mcpUrl });
  return {
    cursor: `https://cursor.com/en/install-mcp?name=hostaway&config=${encodeURIComponent(Buffer.from(cfg).toString("base64"))}`,
    vscode: `https://insiders.vscode.dev/redirect/mcp/install?name=hostaway&config=${encodeURIComponent(vsc)}`,
    vscodeInsiders: `https://insiders.vscode.dev/redirect/mcp/install?name=hostaway&config=${encodeURIComponent(vsc)}&quality=insiders`,
  };
}

/** Inline script for the landing page's copy buttons. Its hash goes in the page's CSP. */
export const COPY_SCRIPT = `document.querySelectorAll("[data-copy]").forEach(function(b){b.addEventListener("click",function(){var el=document.getElementById(b.getAttribute("data-copy"));function sel(){var r=document.createRange();r.selectNodeContents(el);var s=getSelection();s.removeAllRanges();s.addRange(r);b.textContent="Press Ctrl+C"}function ok(){b.textContent="Copied";setTimeout(function(){b.textContent="Copy"},1500)}try{navigator.clipboard.writeText(el.textContent).then(ok,sel)}catch(e){sel()}})});`;

function copyRow(id: string, text: string, primary = false): string {
  return `<div class="copy"><code id="${id}">${esc(text)}</code><button type="button" class="btn small${primary ? "" : " ghost"}" data-copy="${id}">Copy</button></div>`;
}

/** Tool and read-only counts, kept in step with the README. */
const TOOL_COUNT = 129;
const READ_ONLY_COUNT = 70;

export function landingPage(mcpUrl: string, origin: string): string {
  const links = installLinks(mcpUrl);
  const chat = `<div class="chat" aria-label="Example conversation" role="img">
      <div class="chat-bar" aria-hidden="true"><i></i><i></i><i></i><span>Claude · Hostaway connected</span></div>
      <div class="chat-body" aria-hidden="true">
        <div class="msg-user">Who checks in this weekend, and has everyone paid?</div>
        <div class="tool"><img src="/favicon.svg" alt="" width="16" height="16"><b>hostaway_list_reservations</b><span class="hide-xs">arrival Dec 12 to 14</span></div>
        <p>Four arrivals this weekend. One still has a balance due:</p>
        <table class="res">
          <thead><tr><th>Guest</th><th>Listing</th><th class="hide-xs">Nights</th><th>Payment</th></tr></thead>
          <tbody>
            <tr><td>M. Alvarez</td><td>Harbor Loft</td><td class="hide-xs">3</td><td><span class="pill">Paid</span></td></tr>
            <tr><td>J. Okafor</td><td>Pine Cabin</td><td class="hide-xs">2</td><td><span class="pill">Paid</span></td></tr>
            <tr><td>S. Lindqvist</td><td>Dune House</td><td class="hide-xs">4</td><td><span class="pill due">$420 due</span></td></tr>
            <tr><td>R. Chen</td><td>Harbor Loft 2</td><td class="hide-xs">2</td><td><span class="pill">Paid</span></td></tr>
          </tbody>
        </table>
        <p class="chat-foot">Want me to message S. Lindqvist about the balance?</p>
      </div>
    </div>`;
  const body = `${SITE_HEAD}
  <main class="wrap">
    <section class="hero">
      <div class="enter">
        <p class="eyebrow"><i></i>Open-source MCP server</p>
        <h1>Run your <em>Hostaway</em> account from Claude, ChatGPT and Cursor.</h1>
        <p class="lead">Ask about reservations, calendars, guest messages, reviews and payouts in plain language. ${TOOL_COUNT} tools cover the full Hostaway Public API. Sign in with your own account ID and API key, read-only or read/write.</p>
        <div class="connect">
          <label for="url">Connector URL</label>
          ${copyRow("url", mcpUrl, true)}
          <div class="row">
            <a class="btn ghost" href="${esc(links.cursor)}">Add to Cursor</a>
            <a class="btn ghost" href="${esc(links.vscode)}">Add to VS Code</a>
          </div>
        </div>
      </div>
      <div class="enter">${chat}</div>
    </section>

    <section class="block" id="setup">
      <h2>Set it up in a minute</h2>
      <p class="sub">Paste the connector URL into your assistant, then sign in with your Hostaway account ID and API key.</p>
      <div class="cards">
        <div class="card"><h3>Claude <small>Web, Desktop, mobile</small></h3>
          <p><b>Settings, Connectors, Add custom connector</b>. Name it Hostaway, paste the URL and click Connect.</p></div>
        <div class="card"><h3>ChatGPT</h3>
          <p><b>Settings, Apps &amp; Connectors, Advanced settings</b>, turn on Developer mode. Then <b>Create</b>, paste the URL and choose OAuth.</p></div>
        <div class="card"><h3>Claude Code</h3>
          ${copyRow("cc", `claude mcp add --transport http hostaway ${mcpUrl}`)}
          <p>Then run <code>/mcp</code> to sign in.</p></div>
        <div class="card"><h3>Run it locally</h3>
          ${copyRow("npx", "npx -y hostaway-mcp-server")}
          <p>For stdio clients. Set <code>HOSTAWAY_ACCOUNT_ID</code> and <code>HOSTAWAY_API_KEY</code> in the environment.</p></div>
      </div>
    </section>

    <section class="block">
      <h2>The whole Hostaway API, with your key kept sealed</h2>
      <p class="sub">Your account ID and API key are encrypted inside the access token your assistant holds. Nothing is stored in a database. Read the <a href="/privacy">privacy policy</a>.</p>
      <div class="stats">
        <div class="stat"><strong>${TOOL_COUNT}</strong><span>tools across every Hostaway Public API endpoint</span></div>
        <div class="stat"><strong>${READ_ONLY_COUNT}</strong><span>stay available in read-only mode, which changes nothing</span></div>
        <div class="stat"><strong>0</strong><span>databases holding your credentials or guest data</span></div>
      </div>
      <div class="areas"><span>Listings</span><span>Reservations</span><span>Calendars and pricing</span><span>Guest messages</span><span>Reviews</span><span>Finance reports</span><span>Owner statements</span><span>Tasks</span><span>Guest charges</span><span>Webhooks</span></div>
    </section>
  </main>
  ${SITE_FOOT}`;
  return renderPage("Hostaway MCP: connect Claude, ChatGPT and Cursor to Hostaway", body, {
    style: LANDING_STYLE,
    meta: { origin, path: "/", title: "Hostaway MCP: connect Claude, ChatGPT and Cursor to Hostaway", description: DESCRIPTION },
    script: COPY_SCRIPT,
    analytics: true,
  });
}

function docPage(title: string, article: string, meta: PageMeta): string {
  return renderPage(title, `${SITE_HEAD}<main class="wrap"><article class="enter">${article}</article></main>${SITE_FOOT}`, {
    style: DOC_STYLE,
    meta,
    analytics: true,
  });
}

const UPDATED = "December 9, 2026";

export function privacyPage(origin?: string): string {
  return docPage(
    "Privacy policy · Hostaway MCP",
    `<h1>Privacy policy</h1>
    <p class="meta">Last updated ${UPDATED}</p>
    <p class="intro">Hostaway MCP connects AI assistants such as Claude and ChatGPT to your Hostaway account. It is an independent open-source project and is not operated by Hostaway.</p>
    <h2>What we receive</h2>
    <ul>
      <li><b>Your Hostaway account ID and API key</b>, entered on the sign-in page, and your choice of read-only or read/write access.</li>
      <li><b>Hostaway data your assistant asks for</b>, such as listings, reservations, guest names and contact details, messages, calendars, reviews and financial reports. It passes through this server to your assistant when a tool is used.</li>
      <li><b>Technical request data</b> (IP address, time, URL path, status code), recorded by our hosting provider, Vercel, in short-lived logs.</li>
      <li><b>Anonymous page views</b> of this website's public pages (not the sign-in page), counted with Vercel Web Analytics, which uses no cookies and doesn't identify you.</li>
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
    <p>Questions or requests: open an issue at <a href="${REPO}/issues">github.com/glweems/hostaway-mcp</a>.</p>`,
    { origin, path: "/privacy", title: "Privacy policy · Hostaway MCP", description: "How Hostaway MCP handles your Hostaway account ID, API key and data. Nothing is stored in a database." }
  );
}

export function termsPage(origin?: string): string {
  return docPage(
    "Terms of use · Hostaway MCP",
    `<h1>Terms of use</h1>
    <p class="meta">Last updated ${UPDATED}</p>
    <ul>
      <li>Hostaway MCP is free, open-source software provided "as is", without warranty of any kind, under the <a href="${REPO}/blob/master/LICENSE">MIT License</a>.</li>
      <li>It is not affiliated with, endorsed by or supported by Hostaway. Hostaway is a trademark of its owner. Your use of the Hostaway API remains subject to Hostaway's own terms.</li>
      <li>You must be authorized to use the Hostaway account and API key you connect.</li>
      <li>With read/write access, your AI assistant can create, change, cancel and delete data and send messages to guests. AI assistants make mistakes. Review actions before approving them; you are responsible for actions taken on your account.</li>
      <li>The service may change, be rate-limited or be discontinued at any time. Don't use it to abuse Hostaway's API or anyone's data.</li>
      <li>To the extent permitted by law, the authors are not liable for any damages arising from its use.</li>
    </ul>
    <p style="margin-top:24px">See also the <a href="/privacy">privacy policy</a>.</p>`,
    { origin, path: "/terms", title: "Terms of use · Hostaway MCP", description: "Terms of use for Hostaway MCP, a free, open-source connector between AI assistants and Hostaway." }
  );
}
