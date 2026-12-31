import { expect, test } from "./helpers";

test("the menu filters by tag and sorts by rating, on every course", async ({ page }) => {
  await page.goto("/menu?course=dinner");
  const tags = page.getByRole("navigation", { name: "Tags" });
  await tags.getByRole("link", { name: "Date night" }).click();
  await expect(page.getByRole("link", { name: /Lemon garlic chicken/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Salmon rice bowls/ })).toBeHidden();
  await page.getByRole("link", { name: "Sort by rating" }).click();
  await page.getByRole("navigation", { name: "Courses" }).getByRole("link", { name: "Lunch" }).click();
  await expect(page.getByText("Nothing for lunch is tagged Date night yet.")).toBeVisible();
  await tags.getByRole("link", { name: "All" }).click();
  await expect(page.getByRole("link", { name: /Turkey chili/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Sorted by rating/ })).toHaveText("Rating");
});

test("a dish gets tags, including new ones", async ({ page }) => {
  await page.goto("/menu?course=dinner");
  await page.getByRole("link", { name: /Lemon garlic chicken/ }).click();
  await page.getByRole("button", { name: "Add or remove tags" }).click();
  await page.getByRole("button", { name: "Comfort" }).click();
  await page.getByRole("button", { name: "Date night" }).click();
  await page.getByLabel("New tag").fill("sunday");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("button", { name: "Sunday" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByText("Comfort")).toBeVisible();
  await expect(page.getByText("Sunday")).toBeVisible();
  await expect(page.getByText("Date night")).toBeHidden();
});

test("tags can be added, renamed and deleted in Settings", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("link", { name: /Manage tags/ }).click();
  await page.getByRole("button", { name: "New tag" }).click();
  await page.getByLabel("New tag").fill("Grill");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByRole("button", { name: "Rename Grill" }).click();
  await page.getByLabel("Tag name").fill("quick");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("There’s already a tag called Quick.")).toBeVisible();
  await page.getByLabel("Tag name").fill("Barbecue");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Barbecue")).toBeVisible();
  await page.getByRole("button", { name: "Delete Comfort" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("Comfort", { exact: true })).toBeHidden();
  await page.goto("/menu?course=lunch");
  await expect(page.getByRole("link", { name: /Turkey chili/ })).toBeVisible();
});
