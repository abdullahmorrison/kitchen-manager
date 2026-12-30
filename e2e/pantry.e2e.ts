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

test("an item can be added, changed and removed", async ({ page }) => {
  await page.goto("/pantry");
  const row = (name: string) => page.getByRole("listitem").filter({ hasText: name });

  await page.getByRole("button", { name: "Add to pantry" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("Name").fill("limes");
  // Known things fill themselves in.
  await expect(sheet.getByRole("radio", { name: "Counter" })).toBeChecked();
  await expect(sheet.getByRole("radio", { name: "Count it" })).toBeChecked();
  await sheet.getByRole("button", { name: "More: How many" }).click();
  await sheet.getByRole("button", { name: "Add to pantry" }).click();
  await expect(sheet).toBeHidden();
  await expect(row("Limes")).toContainText("2limes");

  await row("Limes").click();
  await sheet.getByRole("textbox", { name: "How many" }).fill("0");
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(row("Limes")).toContainText("On your Shopping list");

  await row("Limes").click();
  await sheet.getByLabel("Name").fill("Butter");
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(sheet.getByRole("alert")).toHaveText("You already have butter.");
  await sheet.getByRole("button", { name: "Remove from pantry" }).click();
  await expect(row("Limes")).toBeHidden();
});

test.describe("with nothing saved", () => {
  test.use({ sample: false });

  test("the first item starts the pantry", async ({ page }) => {
    await page.goto("/pantry");
    await page.getByRole("button", { name: "Add your first item" }).click();
    await page.getByRole("dialog").getByLabel("Name").fill("Rice");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("listitem").filter({ hasText: "Rice" })).toBeVisible();
    await expect(page.getByText("1 item", { exact: true })).toBeVisible();
  });
});
