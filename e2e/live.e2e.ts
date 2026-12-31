import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { kitchenServer } from "../lib/assistant/server";
import { openDb } from "../lib/db";
import { DATABASE_PATH, expect, test } from "./helpers";

/** An assistant at work in another program, as in real life. */
async function ask(name: string, args: object) {
  const db = openDb(DATABASE_PATH);
  const [here, there] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "1" });
  await Promise.all([kitchenServer(db, "Gemini").connect(there), client.connect(here)]);
  const result = await client.callTool({ name, arguments: args as Record<string, unknown> });
  await client.close();
  db.$client.close();
  expect(result.isError, JSON.stringify(result.content)).toBeFalsy();
}

test("what an assistant does comes up by itself, line by line", async ({ page }) => {
  const connected = page.waitForResponse((r) => r.url().includes("/live"));
  await page.goto("/pantry");
  await connected;
  await ask("add_to_pantry", { items: [{ name: "Bell peppers", count: 3 }, { name: "Hummus", place: "fridge" }] });
  const sheet = page.getByRole("dialog", { name: "Add to pantry" });
  await expect(sheet).toContainText("Gemini, live");
  await expect(sheet.getByRole("listitem")).toHaveCount(2);
  await expect(sheet.getByRole("listitem").first()).toContainText("3 peppers");
  // The page behind it is up to date too.
  await expect(page.getByRole("region", { name: "Added by your assistant" })).toContainText("Hummus");

  // More joins while it's open.
  await ask("add_dish", { name: "Pepper toast", course: "lunch", minutes: 10, ingredients: [{ name: "Bell peppers", amount: "1" }, { name: "Sourdough", amount: "2 slices" }], steps: ["Toast the bread.", "Add the pepper."] });
  const dish = page.getByRole("dialog", { name: "New dish" });
  await expect(dish.getByText("Toast the bread.")).toBeVisible();
  await expect(dish).toContainText("2 slices");
  await expect(dish).toContainText("Hummus");
  await dish.getByRole("button", { name: "Open" }).click();
  await expect(page.getByRole("heading", { name: "Pepper toast" })).toBeVisible();
  await expect(dish).toBeHidden();
});

test("it stays out of the way while something's being typed", async ({ page }) => {
  const connected = page.waitForResponse((r) => r.url().includes("/live"));
  await page.goto("/pantry");
  await connected;
  await page.getByRole("button", { name: "Add to pantry" }).click();
  const mine = page.getByRole("dialog", { name: "Add to pantry" });
  await mine.getByRole("textbox").first().fill("Basil");
  await ask("add_to_shopping", { items: [{ name: "Paper towels" }] });
  // It waits behind; what's typed is still there.
  await expect(page.locator("[role=status]", { hasText: "Gemini · Add to Shopping" })).toBeAttached();
  await expect(mine.getByRole("textbox").first()).toHaveValue("Basil");
  const shopping = page.getByRole("dialog", { name: "Add to Shopping" });
  await expect(shopping).toBeHidden();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Gemini · Add to Shopping/ }).click();
  await expect(shopping).toContainText("Paper towels");
});
