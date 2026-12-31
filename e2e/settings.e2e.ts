import { countSaves, expect, test } from "./helpers";

test("sections are dragged into the order the store is walked", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("link", { name: /Store aisle order/ }).click();
  const rows = page.getByRole("listitem");
  await expect(rows.first()).toContainText("Produce");
  const saves = countSaves(page);
  const grip = page.getByRole("button", { name: "Move Produce" });
  const from = (await grip.boundingBox())!;
  const x = from.x + from.width / 2, y = from.y + from.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + from.height, { steps: 4 });
  await page.mouse.move(x, y + from.height * 2.1, { steps: 4 });
  await page.mouse.up();
  await expect(rows.nth(2)).toContainText("Produce");
  await page.getByRole("button", { name: "Move Bakery" }).press("ArrowDown");
  await expect(rows.first()).toContainText("Meat and seafood");
  await expect.poll(saves).toBe(2);
  await page.reload();
  await expect(rows.first()).toContainText("Meat and seafood");
  // Shopping follows.
  await page.goto("/shopping");
  await expect(page.getByRole("heading", { level: 2 }).first()).toHaveText("Meat and seafood");
});

test("sections can be added, renamed and deleted", async ({ page }) => {
  await page.goto("/settings/aisles");
  await page.getByRole("button", { name: "Add a section" }).click();
  await page.getByLabel("New section").fill("Aisle 4 · Asian foods");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("listitem").last()).toContainText("Aisle 4 · Asian foods");
  await page.getByRole("button", { name: "Change Bakery" }).click();
  await page.getByLabel("Section name").fill("Bread");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("button", { name: "Change Bread" })).toBeVisible();
  await page.getByRole("button", { name: "Change Produce" }).click();
  await page.getByRole("button", { name: "Delete Produce" }).click();
  await expect(page.getByText("They’ll be under Other")).toBeVisible();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("button", { name: "Change Produce" })).toBeHidden();
});

test("Shopping can wait until something is out", async ({ page }) => {
  await page.goto("/shopping");
  await expect(page.getByText("Garlic", { exact: true })).toBeVisible();
  await page.goto("/settings");
  const saves = countSaves(page);
  await page.getByRole("radio", { name: "Only out" }).click();
  await expect(page.getByRole("radio", { name: "Only out" })).toBeChecked();
  await expect.poll(saves).toBe(1);
  await page.goto("/shopping");
  await expect(page.getByText("Avocados", { exact: true })).toBeVisible();
  await expect(page.getByText("Garlic", { exact: true })).toBeHidden();
});
