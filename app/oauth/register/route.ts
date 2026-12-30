import { recipient } from "@/lib/assistant/auth";
import { oauthError, registration } from "@/lib/assistant/oauth-http";

/** An app introduces itself (RFC 7591). */
export async function POST(request: Request) {
  const body = await request.json().catch(() => undefined);
  const uris: unknown = body?.redirect_uris;
  if (!Array.isArray(uris) || !uris.length || uris.length > 10 || !uris.every((u) => typeof u === "string" && recipient(u))) return oauthError("invalid_redirect_uri", "An assistant needs an HTTPS address, or one on this computer");
  return Response.json(registration(uris), { status: 201, headers: { "Cache-Control": "no-store" } });
}
