import { expect, test } from "./helpers";

test("the menu shows what can be cooked now and what has to be bought", async ({ page }) => {
  await page.goto("/menu?course=dinner");
  await expect(page.getByRole("link", { name: /Lemon garlic chicken/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Salmon rice bowls/ })).toContainText("Needs salmon + 1 more");
  await page.getByRole("navigation", { name: "Courses" }).getByRole("link", { name: "Dessert" }).click();
  await expect(page.getByRole("link", { name: /Banana bread/ })).toContainText("Milk + lemons for buttermilk");
});

test("a dish resizes, regroups and goes back to its section", async ({ page }) => {
  await page.goto("/menu?course=lunch");
  await page.getByRole("link", { name: /Turkey chili/ }).click();
  await expect(page.getByRole("heading", { name: "Spice mix" })).toBeVisible();
  const turkey = page.getByRole("listitem").filter({ hasText: "Ground turkey" });
  await expect(turkey).toContainText("500 g");
  await page.getByRole("link", { name: "More servings" }).click();
  await expect(turkey).toContainText("625 g");
  await page.getByRole("link", { name: "Where it is" }).click();
  await expect(page.getByRole("heading", { name: "Freezer" })).toBeVisible();
  await expect(turkey).toContainText("625 g"); // the servings stay
  await page.getByRole("link", { name: "Back to the menu" }).click();
  await expect(page).toHaveURL("/menu?course=lunch");
});

test("a dish that isn't there is not found", async ({ page }) => {
  expect((await page.goto("/dish/999"))!.status()).toBe(404);
});

test.describe("with nothing saved", () => {
  test.use({ sample: false });

  test("the menu says so", async ({ page }) => {
    await page.goto("/menu");
    await expect(page.getByText("Nothing on the menu yet")).toBeVisible();
  });
});
