import { SCOPE } from "@/lib/assistant/auth";
import { addresses } from "@/lib/assistant/oauth-http";

/** How to sign in, for an app that's connecting (RFC 8414). */
export function GET() {
  const { issuer } = addresses();
  return Response.json({
    issuer,
    authorization_endpoint: `${issuer}/oauth/authorize`,
    token_endpoint: `${issuer}/oauth/token`,
    registration_endpoint: `${issuer}/oauth/register`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
    authorization_response_iss_parameter_supported: true,
    scopes_supported: [SCOPE],
  });
}
