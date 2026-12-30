/**
 * The app can be run with more than one door, each on its own port, so each can be opened to different people.
 * "Home" is the app itself, for a private network. "Assistant" is only what an AI assistant needs, and is the only one
 * that's meant for the internet.
 */
export type Door = "home" | "assistant";

export function door(): Door {
  const name = process.env.DOOR || "home";
  if (name !== "home" && name !== "assistant") throw new Error(`There’s no door called ${name}`);
  return name;
}

const ASSISTANT_PATHS = new Set(["/mcp", "/oauth/register", "/oauth/authorize", "/oauth/token", "/.well-known/oauth-authorization-server", "/.well-known/oauth-protected-resource", "/.well-known/oauth-protected-resource/mcp"]);

/** Whether a door leads to a path. */
export const leadsTo = (from: Door, path: string) => (from === "assistant") === ASSISTANT_PATHS.has(path);
