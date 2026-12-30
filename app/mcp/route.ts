import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { mayUse, SCOPE } from "@/lib/assistant/auth";
import { addresses } from "@/lib/assistant/oauth-http";
import { kitchenServer } from "@/lib/assistant/server";
import { getDb } from "@/lib/db";

/** The kitchen, for an AI assistant. Each request stands alone, so there's nothing to keep between them. */
export async function POST(request: Request) {
  const db = getDb();
  if (!mayUse(db, request.headers.get("authorization"))) {
    return Response.json({ error: "invalid_token" }, { status: 401, headers: { "WWW-Authenticate": `Bearer resource_metadata="${addresses().about}", scope="${SCOPE}"` } });
  }
  const transport = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true });
  await kitchenServer(db).connect(transport);
  return transport.handleRequest(request);
}
