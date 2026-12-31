import { expect, test } from "./helpers";

test("cooking a dish updates what's left", async ({ page }) => {
  await page.goto("/menu?course=dessert");
  await page.getByRole("link", { name: /Banana bread/ }).click();
  await page.getByRole("link", { name: "Cooking mode" }).click();
  await expect(page.getByText("Step 1 of 4")).toBeVisible();
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Next step" }).click();
  await page.getByRole("link", { name: "Done cooking" }).click();

  await expect(page.getByRole("listitem").filter({ hasText: "Eggs" })).toContainText("−2 · 1 left");
  await expect(page.getByRole("listitem").filter({ hasText: "Walnuts" })).toContainText("Skipped");
  await page.getByRole("radiogroup", { name: "Butter" }).getByRole("radio", { name: "Out" }).click();
  await expect(page.getByText(/^Butter ran out and .*eggs.* low, so they’re on your list$/)).toBeVisible();
  await page.getByText("How was it?").locator("..").getByRole("radio", { name: "4 stars" }).check({ force: true });
  await page.getByRole("button", { name: "Update pantry" }).click();
  await expect(page).toHaveURL("/pantry");

  await page.goto("/menu?course=dessert");
  await expect(page.getByRole("link", { name: /Banana bread/ })).toContainText("Needs bananas + 2 more");
  await expect(page.getByRole("link", { name: /Banana bread/ }).getByRole("img", { name: "4 out of 5 stars" })).toBeVisible();
});

test("a timer keeps running while the next step is on screen", async ({ page }) => {
  await page.clock.install();
  await page.goto("/menu?course=dinner");
  await page.getByRole("link", { name: /Lemon garlic chicken/ }).click();
  await page.getByRole("link", { name: "Cooking mode" }).click();
  const sear = page.getByRole("region", { name: "Sear timer" });
  await expect(sear.getByRole("timer")).toHaveText("08:00");
  await sear.getByRole("button", { name: "Start timer" }).click();
  await page.getByRole("button", { name: "Next step" }).click();
  await page.clock.runFor(60_000);
  await expect(sear.getByRole("timer")).toHaveText("07:00");
  await expect(page.getByRole("region", { name: "Simmer timer" }).getByRole("timer")).toHaveText("10:00");
  await sear.getByRole("button", { name: "Pause timer" }).click();
  await expect(sear).toBeHidden();
});

test("leftovers go in the pantry", async ({ page }) => {
  await page.goto("/menu?course=dessert");
  await page.getByRole("link", { name: /Banana bread/ }).click();
  await page.waitForURL(/\/dish\//);
  await page.goto(`${new URL(page.url()).pathname}/done`);
  await page.getByText("Save leftovers").click();
  await page.getByRole("button", { name: "Less: Servings left" }).click();
  await expect(page.getByText(/^6 servings, good until \w+day$/)).toBeVisible();
  await page.getByRole("button", { name: "Update pantry" }).click();
  const leftovers = page.getByRole("listitem").filter({ hasText: "🍲" });
  await expect(leftovers).toContainText(/Banana bread.*6servings/);
  await leftovers.click();
  await expect(page.getByRole("dialog")).toBeVisible();
});
