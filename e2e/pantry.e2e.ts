import { expect, test } from "./helpers";

test("the pantry can be filtered and searched", async ({ page }) => {
  await page.goto("/pantry");
  await expect(page.getByText("32 items", { exact: false }).first()).toBeVisible();
  await page.getByRole("button", { name: "Low or out" }).click();
  await expect(page.getByRole("listitem")).toHaveCount(5);
  await page.getByRole("button", { name: "Fridge" }).click();
  await page.getByRole("searchbox").fill("butter");
  await expect(page.getByRole("listitem")).toHaveText([/Butter/, /Buttermilk/]);
  await page.getByRole("searchbox").fill("caviar");
  await expect(page.getByText("Nothing here.")).toBeVisible();
});
