import { config } from "../config";
import { CLIENT_ID, SCOPE } from "./auth";

/** The addresses an assistant uses. They're set, not taken from the request, which could say anything. */
export function addresses() {
  const { assistantUrl } = config();
  if (!assistantUrl) throw new Error("Set ASSISTANT_URL to let assistants in");
  return { issuer: assistantUrl, mcp: `${assistantUrl}/mcp`, about: `${assistantUrl}/.well-known/oauth-protected-resource/mcp` };
}

/** What an app is told when it registers. They're all the same client, so there's nothing to remember. */
export const registration = (redirectUris: string[]) => ({ client_id: CLIENT_ID, redirect_uris: redirectUris, grant_types: ["authorization_code", "refresh_token"], response_types: ["code"], token_endpoint_auth_method: "none", scope: SCOPE });

export const oauthError = (error: string, description: string, status = 400) => Response.json({ error, error_description: description }, { status, headers: { "Cache-Control": "no-store" } });
