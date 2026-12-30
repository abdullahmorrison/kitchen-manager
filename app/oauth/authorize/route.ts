import { acceptTypedCode, CLIENT_ID, recipient } from "@/lib/assistant/auth";
import { addresses } from "@/lib/assistant/oauth-http";
import { config } from "@/lib/config";
import { getDb } from "@/lib/db";

// The one page people see on this door. It's plain HTML, as nothing else of the app can be reached from here.

const escape = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function page(content: string, status = 200) {
  const html = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Connect to ${escape(config().kitchenName)}</title>
<style>
  body { margin: 0; min-height: 100dvh; display: grid; place-items: center; background: #141312; color: #f3ede2; font: 16px/1.4 system-ui, sans-serif }
  main { width: min(21rem, 100% - 3rem); display: grid; gap: 1rem }
  h1 { margin: 0; font: 600 2rem/1.15 Georgia, serif }
  p { margin: 0; color: #b3a99a; font: italic .9375rem/1.4 Georgia, serif }
  .eyebrow, label { color: #c9a86a; font: 600 .6875rem/1.4 system-ui, sans-serif; letter-spacing: .16em; text-transform: uppercase }
  .wrong { color: #d98060 }
  form { display: grid; gap: 1rem }
  input[name=typed] { width: 100%; box-sizing: border-box; padding: .25rem 0 .5rem; border: 0; border-bottom: 1px solid #c9a86a; background: none; color: inherit; font: 600 1.75rem/1.2 Georgia, serif; letter-spacing: .12em; outline: none }
  button { padding: .875rem; border: 0; border-radius: 14px; background: #c9a86a; color: #141312; font: 600 1rem/1.4 system-ui, sans-serif }
</style>
<main>${content}</main>
</html>`;
  const headers = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" };
  return new Response(html, { status, headers });
}

const FIELDS = ["response_type", "client_id", "redirect_uri", "code_challenge", "code_challenge_method", "state", "resource"] as const;
type Asked = Partial<Record<(typeof FIELDS)[number], string>>;

/** What an app asked for, if it makes sense. Nothing is ever sent to an address that isn't on the list. */
function read(get: (name: string) => unknown): Asked | undefined {
  const asked = Object.fromEntries(FIELDS.flatMap((name) => (typeof get(name) === "string" ? [[name, get(name)]] : []))) as Asked;
  const fine =
    asked.response_type === "code" && asked.client_id === CLIENT_ID && recipient(asked.redirect_uri ?? "") &&
    asked.code_challenge_method === "S256" && /^[\w-]{43}$/.test(asked.code_challenge ?? "") && (asked.state ?? "").length <= 2000 &&
    (asked.resource === undefined || asked.resource === addresses().mcp);
  return fine ? asked : undefined;
}

function askForCode(asked: Asked, wrong = false) {
  const kept = FIELDS.flatMap((name) => (asked[name] === undefined ? [] : [`<input type="hidden" name="${name}" value="${escape(asked[name])}">`])).join("");
  const { name, known } = recipient(asked.redirect_uri!)!;
  const who = name === "Computer app" ? "A program on this computer" : escape(name);
  return page(`
    <span class="eyebrow">Connect an assistant</span>
    <h1>${escape(config().kitchenName)}</h1>
    <p>${who} will be able to see and change your pantry, shopping list and dishes.</p>
    ${known ? "" : `<p class="wrong">Only go on if you started this, and know ${who}.</p>`}
    <form method="post" action="/oauth/authorize">${kept}
      <label for="typed">Code</label>
      <input id="typed" name="typed" inputmode="numeric" autocomplete="one-time-code" maxlength="12" required autofocus>
      ${wrong ? `<p class="wrong" role="alert">That code didn’t work. Get a new one and try again.</p>` : `<p>In the kitchen app, open Settings, then Your assistant, and tap Get a code.</p>`}
      <button>Connect</button>
    </form>`, wrong ? 400 : 200);
}

const confused = () => page(`<h1>That didn’t work</h1><p>This page only opens while connecting an assistant. Start again from there.</p>`, 400);

export function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const asked = read((name) => query.get(name));
  return asked ? askForCode(asked) : confused();
}

export async function POST(request: Request) {
  const form = await request.formData().catch(() => undefined);
  const asked = read((name) => form?.get(name));
  if (!asked) return confused();
  const code = acceptTypedCode(getDb(), String(form!.get("typed") ?? ""), { redirectUri: asked.redirect_uri!, challenge: asked.code_challenge! });
  if (!code) return askForCode(asked, true);
  const back = new URL(asked.redirect_uri!);
  back.searchParams.set("code", code);
  back.searchParams.set("iss", addresses().issuer);
  if (asked.state !== undefined) back.searchParams.set("state", asked.state);
  return new Response(null, { status: 303, headers: { Location: back.href, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}
