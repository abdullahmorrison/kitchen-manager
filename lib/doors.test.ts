import { expect, it } from "vitest";
import { leadsTo } from "./doors";

it("lets an assistant's door lead only to what an assistant needs", () => {
  const app = ["/", "/menu", "/pantry", "/settings/assistant", "/photos/a.jpg", "/_next/static/x.js", "/mcp/", "/MCP", "//mcp", "/mcp/../menu"];
  expect(app.filter((path) => leadsTo("assistant", path))).toEqual([]);
  expect(["/mcp", "/oauth/token", "/.well-known/oauth-protected-resource/mcp"].every((path) => leadsTo("assistant", path))).toBe(true);
});

it("keeps the assistant's part out of the app's own door", () => {
  expect(leadsTo("home", "/pantry")).toBe(true);
  expect(leadsTo("home", "/mcp")).toBe(false);
});

it("lets guests look at the menu and send nothing", () => {
  expect(["/", "/menu", "/dish/3", "/photos/turkey-chili.jpg", "/_next/static/chunks/a.js", "/icons/star.svg"].every((path) => leadsTo("guests", path))).toBe(true);
  expect(["/pantry", "/shopping", "/settings", "/add", "/dish/3/edit", "/dish/3/cook", "/dish/3/done", "/mcp", "/_next/image", "/icons/../pantry", "/menu/x"].filter((path) => leadsTo("guests", path))).toEqual([]);
  expect(["POST", "PUT", "DELETE"].some((method) => leadsTo("guests", "/menu", method))).toBe(false);
});
