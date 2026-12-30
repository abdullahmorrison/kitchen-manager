import { SCOPE } from "@/lib/assistant/auth";
import { addresses } from "@/lib/assistant/oauth-http";

/** Who hands out keys for the kitchen (RFC 9728). */
export function GET() {
  const { issuer, mcp } = addresses();
  return Response.json({ resource: mcp, authorization_servers: [issuer], scopes_supported: [SCOPE], bearer_methods_supported: ["header"] });
}
