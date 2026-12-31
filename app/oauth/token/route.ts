import { CLIENT_ID, redeemCode, refreshKeys } from "@/lib/assistant/auth";
import { addresses, oauthError } from "@/lib/assistant/oauth-http";
import { getDb } from "@/lib/db";

/** Trades a code, or an old key, for new keys. */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => undefined);
  const field = (name: string) => {
    const value = form?.get(name);
    return typeof value === "string" ? value : "";
  };
  // Some apps put their name in the header instead.
  const basic = /^Basic ([\w+/=]+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
  const client = field("client_id") || (basic ? Buffer.from(basic, "base64").toString().split(":")[0] : "");
  if (client !== CLIENT_ID) return oauthError("invalid_client", "Register first", 401);
  if (form?.has("resource") && field("resource") !== addresses().mcp) return oauthError("invalid_target", "That isn’t this kitchen");

  const kind = field("grant_type");
  if (kind !== "authorization_code" && kind !== "refresh_token") return oauthError("unsupported_grant_type", "Use a code or a refresh token");
  const keys = kind === "refresh_token" ? refreshKeys(getDb(), field("refresh_token")) : redeemCode(getDb(), { code: field("code"), redirectUri: field("redirect_uri"), verifier: field("code_verifier") });
  return keys ? Response.json(keys, { headers: { "Cache-Control": "no-store" } }) : oauthError("invalid_grant", "That has run out or was already used. Connect again");
}
