/**
 * The app can be run with more than one door, each on its own port, so each can be opened to different people.
 * "Home" is the app itself, for a private network. "Guests" can only look at the menu, over the home Wi-Fi, while Guest
 * mode is on. "Assistant" is only what an AI assistant needs, and is the only one that's meant for the internet.
 */
const DOORS = ["home", "guests", "assistant"] as const;
export type Door = (typeof DOORS)[number];

export function door(): Door {
  const name = process.env.DOOR || "home";
  const found = DOORS.find((d) => d === name);
  if (!found) throw new Error(`There’s no door called ${name}`);
  return found;
}

const ASSISTANT_PATHS = new Set(["/mcp", "/oauth/register", "/oauth/authorize", "/oauth/token", "/.well-known/oauth-authorization-server", "/.well-known/oauth-protected-resource", "/.well-known/oauth-protected-resource/mcp"]);
const GUEST_PATHS = /^\/(menu|dish\/\d+|photos\/[\w.-]+|(icons|art|_next\/static)\/[\w./%~-]+|manifest\.webmanifest|apple-icon\.png)?$/;

/** Whether a door leads to a path. Guests can only look, never send anything. */
export function leadsTo(from: Door, path: string, method = "GET") {
  if (from === "assistant") return ASSISTANT_PATHS.has(path);
  if (from === "guests") return (method === "GET" || method === "HEAD") && GUEST_PATHS.test(path) && !path.includes("..");
  return !ASSISTANT_PATHS.has(path);
}
