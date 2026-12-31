import type { Page } from "@playwright/test";
import { expect, test } from "./helpers";

const row = (page: Page, name: string) => page.getByRole("listitem").filter({ has: page.getByRole("checkbox", { name }) });

async function swipe(page: Page, name: string, by: number) {
  const box = (await row(page, name).boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + by, y, { steps: 8 });
  await page.mouse.up();
}

test("checking something off puts it back in the pantry", async ({ page }) => {
  await page.goto("/shopping");
  await expect(page.getByText("0 of 5")).toBeVisible();
  await row(page, "Salmon").getByText("Salmon").click();
  await expect(page.getByText("1 of 5")).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Salmon" })).toBeChecked();
  await page.getByRole("navigation").getByRole("link", { name: "Pantry" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Salmon" })).toContainText("2fillets");
});

test("swiping left skips for now, and it can be added back", async ({ page }) => {
  await page.goto("/shopping");
  await swipe(page, "Garlic", -150);
  await expect(page.getByRole("checkbox", { name: "Garlic" })).toBeHidden();
  await page.getByRole("button", { name: /Skipped for now · 1/ }).click();
  await page.getByRole("button", { name: "Add Garlic back" }).click();
  await expect(page.getByRole("checkbox", { name: "Garlic" })).not.toBeChecked();
});

test("swiping right removes for good, and can be undone", async ({ page }) => {
  await page.goto("/shopping");
  await swipe(page, "Walnuts", 150);
  await expect(page.getByText("Walnuts removed.")).toBeVisible();
  await expect(page.getByText("0 of 4")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("checkbox", { name: "Walnuts" })).toBeVisible();
});

test("a small nudge does nothing", async ({ page }) => {
  await page.goto("/shopping");
  await swipe(page, "Garlic", -40);
  await expect(page.getByRole("checkbox", { name: "Garlic" })).not.toBeChecked();
  await expect(page.getByText("0 of 5")).toBeVisible();
});

test("what runs out while cooking lands on the list", async ({ page }) => {
  await page.goto("/menu?course=dessert");
  await page.getByRole("link", { name: /Banana bread/ }).click();
  await page.getByRole("link", { name: "Cooking mode" }).click();
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Next step" }).click();
  await page.getByRole("link", { name: "Done cooking" }).click();
  await page.getByRole("radiogroup", { name: "Flour" }).getByRole("radio", { name: "Out" }).click();
  await page.getByRole("button", { name: "Update pantry" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Eggs" })).toContainText("Not enough for banana bread · on your list");
  await page.getByRole("navigation").getByRole("link", { name: "Shopping" }).click();
  await expect(row(page, "Eggs")).toContainText("Not enough for banana bread");
  await expect(row(page, "Flour")).toContainText("Ran out");
});

test("something can be added by hand, priced, and taken off this time", async ({ page }) => {
  await page.goto("/shopping");
  await page.getByRole("button", { name: "Add to Shopping" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("Item").fill("paper towels");
  await expect(sheet.getByRole("radio", { name: "Household" })).toBeChecked();
  await sheet.getByRole("button", { name: "Add to list" }).click();
  await expect(row(page, "Paper towels")).toContainText("Added by you");
  await expect(page.getByText("0 of 6")).toBeVisible();

  await page.getByRole("button", { name: "Price and aisle of Paper towels" }).click();
  await sheet.getByLabel("Price").fill("7.99");
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(row(page, "Paper towels")).toContainText("$7.99");

  await page.getByRole("button", { name: "Price and aisle of Paper towels" }).click();
  await sheet.getByRole("button", { name: "Take off the list this time" }).click();
  await expect(row(page, "Paper towels")).toBeHidden();

  // The price is remembered.
  await page.getByRole("button", { name: "Add to Shopping" }).click();
  await sheet.getByLabel("Item").fill("Paper towel");
  await expect(sheet.getByLabel("Price")).toHaveValue("$7.99");
});

test("what a dish is missing goes on the list", async ({ page }) => {
  await page.goto("/pantry");
  await page.getByRole("button", { name: /Salmon/ }).click();
  await page.getByRole("button", { name: "Remove from pantry" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.goto("/menu?course=dinner");
  await page.getByRole("link", { name: /Salmon rice bowls/ }).click();
  await page.getByRole("button", { name: "Add what’s missing to Shopping" }).click();
  await page.getByRole("link", { name: "All 2 missing things are on your Shopping list" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Salmon" })).toContainText("For salmon rice bowls");
});
