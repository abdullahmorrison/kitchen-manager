import { createHash } from "node:crypto";
import { ASSISTANT_URL, expect, test } from "./helpers";

const verifier = "test-verifier-that-is-at-least-43-characters-long";
const callback = "http://localhost:9/callback";
const authorizeUrl = `${ASSISTANT_URL}/oauth/authorize?${new URLSearchParams({ response_type: "code", client_id: "kitchen-assistant", redirect_uri: callback, code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256", state: "abc", resource: `${ASSISTANT_URL}/mcp` })}`;

test("an assistant connects with a code from Settings, then adds to the pantry", async ({ page, request }) => {
  const mcp = (method: string, params: object, key?: string) =>
    request.post(`${ASSISTANT_URL}/mcp`, { headers: { Accept: "application/json, text/event-stream", ...(key && { Authorization: `Bearer ${key}` }) }, data: { jsonrpc: "2.0", id: 1, method, params } });

  // Without a key it's told where to sign in, and from there how.
  const refused = await mcp("tools/list", {});
  expect(refused.status()).toBe(401);
  const about = /resource_metadata="([^"]+)"/.exec(refused.headers()["www-authenticate"])![1];
  const { resource, authorization_servers } = await (await request.get(about)).json();
  expect(resource).toBe(`${ASSISTANT_URL}/mcp`);
  const server = await (await request.get(`${authorization_servers[0]}/.well-known/oauth-authorization-server`)).json();
  const { client_id } = await (await request.post(server.registration_endpoint, { data: { redirect_uris: [callback] } })).json();
  expect(client_id).toBe("kitchen-assistant");

  await page.goto("/settings/assistant");
  await page.getByRole("button", { name: "Get a code" }).click();
  const code = (await page.getByRole("status").locator("span").first().textContent())!;

  await page.goto(authorizeUrl);
  await page.getByLabel("Code").fill("0000 0000");
  await page.getByRole("button", { name: "Connect" }).click();
  await expect(page.getByRole("alert")).toContainText("didn’t work");
  await page.getByLabel("Code").fill(code);
  const back = page.waitForRequest((r) => r.url().startsWith(callback));
  await page.getByRole("button", { name: "Connect" }).click({ noWaitAfter: true });
  const answer = new URL((await back).url()).searchParams;
  expect(answer.get("state")).toBe("abc");

  const form = { grant_type: "authorization_code", client_id, code: answer.get("code")!, redirect_uri: callback, code_verifier: verifier, resource };
  const { access_token } = await (await request.post(server.token_endpoint, { form })).json();
  const again = await request.post(server.token_endpoint, { form });
  expect([again.status(), (await again.json()).error]).toEqual([400, "invalid_grant"]);

  const added = await mcp("tools/call", { name: "add_to_pantry", arguments: { items: [{ name: "Bell peppers", count: 3 }, { name: "Hummus", place: "fridge" }] } }, access_token);
  expect((await added.json()).result.isError).toBeFalsy();

  // It's there to check: one is fixed, the other is right.
  await page.goto("/pantry");
  const toCheck = page.getByRole("region", { name: "Added by your assistant" });
  await toCheck.getByRole("button", { name: /Bell peppers/ }).click();
  await page.getByRole("button", { name: "Less: How many" }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(toCheck.getByRole("listitem")).toHaveCount(1);
  await toCheck.getByRole("button", { name: "That’s right" }).click();
  await expect(toCheck).toBeHidden();
  await expect(page.getByRole("listitem").filter({ hasText: "Bell peppers" })).toContainText("2");

  // Disconnected, its key is worth nothing.
  await page.goto("/settings/assistant");
  await page.getByRole("button", { name: "Disconnect" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Disconnect" }).click();
  await expect(page.getByText("Computer app", { exact: true })).toBeHidden();
  expect((await mcp("tools/list", {}, access_token)).status()).toBe(401);
});

test("the assistant's door leads nowhere else, and the app's doesn't lead there", async ({ page, request }) => {
  for (const path of ["/", "/live", "/menu", "/pantry", "/settings/assistant", "/icons/plus.svg", "/_next/static/", "/photos/turkey-chili.jpg", "/mcp/", "/%6dcp/../menu", "/_next/image?url=%2Fapple-icon.png&w=64&q=75", "/manifest.webmanifest", "/menu?_rsc=1"]) {
    const { status, body } = await request.get(ASSISTANT_URL + path, { maxRedirects: 0 }).then(async (r) => ({ status: r.status(), body: await r.text() }));
    expect([path, status >= 300, body.includes("Turkey")]).toEqual([path, true, false]);
  }
  // Not by asking for one of the app's actions either.
  const action = await request.post(`${ASSISTANT_URL}/pantry`, { headers: { "Next-Action": "0".repeat(42) }, data: "[]" });
  expect(action.status()).toBe(404);
  expect((await request.get("/mcp")).status()).toBe(404);
  // The sign-in says where an unknown asker's answer goes, and never sends one unprotected.
  const from = (address: string) => page.goto(authorizeUrl.replace(encodeURIComponent(callback), encodeURIComponent(address)));
  await from("https://evil.example/callback");
  await expect(page.getByText("evil.example").first()).toBeVisible();
  await from("http://evil.example/callback");
  await expect(page.getByText("That didn’t work")).toBeVisible();
});
