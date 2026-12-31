import { expect, test } from "./helpers";

// The smallest picture there is.
const PHOTO = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

test("a dish can be typed in, with a photo", async ({ page }) => {
  await page.goto("/menu");
  await page.getByRole("link", { name: "Add a dish" }).click();
  await page.getByRole("link", { name: "Type it yourself" }).click();
  const save = page.getByRole("button", { name: "Save to menu" });
  await expect(save).toBeDisabled();
  await page.getByLabel("Dish name").fill("Garlic butter shrimp pasta");
  await page.getByRole("radio", { name: "Dinner" }).click();

  await page.getByRole("button", { name: "Add ingredient" }).click();
  const line = page.getByRole("textbox", { name: "Add ingredient" });
  for (const text of ["200 grams spaghetti", "300 g shrimp, peeled", "5 cloves garlic"]) {
    await line.fill(text);
    await line.press("Enter");
  }
  await expect(page.getByRole("listitem").filter({ hasText: "Shrimp" })).toContainText("not in pantry300 g");
  await page.getByRole("button", { name: "Suggested" }).click();
  await expect(page.getByLabel("Description")).toHaveValue("With spaghetti, shrimp and garlic.");

  await page.getByRole("button", { name: "Add step" }).click();
  await page.getByRole("textbox", { name: "Add step" }).fill("Boil the spaghetti for 9 minutes.");
  await page.getByRole("textbox", { name: "Add step" }).press("Enter");

  await page.getByRole("button", { name: "Add a photo" }).click();
  await page.getByLabel("Choose from your photos").setInputFiles({ name: "pasta.png", mimeType: "image/png", buffer: PHOTO });
  await expect(page.getByRole("button", { name: "Change photo" })).toBeVisible();

  await save.click();
  await expect(page).toHaveURL("/menu?course=dinner");
  const dish = page.getByRole("link", { name: /Garlic butter shrimp pasta/ });
  await expect(dish).toContainText("Needs spaghetti + 1 more");
  await dish.click();
  await page.getByRole("link", { name: "Cooking mode" }).click();
  await expect(page.getByRole("region", { name: "Boil timer" })).toBeVisible();
});

test("a dish can be changed", async ({ page }) => {
  await page.goto("/menu?course=lunch");
  await page.getByRole("link", { name: /Turkey chili/ }).click();
  await page.getByRole("link", { name: "Edit recipe" }).click();

  await page.getByRole("button", { name: /^Onions/ }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel("Amount").fill("2");
  await sheet.getByRole("radio", { name: "Cans" }).click();
  await sheet.getByLabel("Swap · optional").fill("leeks");
  await sheet.getByText("Optional", { exact: true }).click();
  await sheet.getByRole("button", { name: "Done" }).click();

  await page.getByRole("button", { name: /Stir in the chili powder/ }).click();
  await sheet.getByRole("button", { name: "Move up" }).click();
  await sheet.getByLabel("What to do").fill("Stir in the spices.");
  await sheet.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Stir in the spices." })).toContainText("II");

  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page).toHaveURL(/\/dish\/\d+$/);
  await expect(page.getByRole("listitem").filter({ hasText: "Onions" })).toContainText("optional2");
});

test("leaving asks before losing changes", async ({ page }) => {
  await page.goto("/add/type");
  await page.getByLabel("Dish name").fill("Soup");
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("button", { name: "Keep editing" }).click();
  await expect(page.getByLabel("Dish name")).toHaveValue("Soup");
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("button", { name: "Leave" }).click();
  await expect(page).toHaveURL("/add");
});

test("a dish can be deleted, and the pantry stays", async ({ page }) => {
  await page.goto("/menu?course=treats");
  await page.getByRole("link", { name: /Cocoa mug cake/ }).click();
  await page.getByRole("link", { name: "Edit recipe" }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL("/menu");
  await page.goto("/menu?course=treats");
  await expect(page.getByText("0 dishes")).toBeVisible();
  await page.goto("/pantry");
  await expect(page.getByText("Cocoa powder")).toBeVisible();
});

test("a link that can't be used says why", async ({ page }) => {
  await page.goto("/add");
  await page.getByLabel("Link").fill("pasta");
  await page.getByRole("button", { name: "Get recipe" }).click();
  await expect(page.getByText("That doesn’t look like a link.")).toBeVisible();
  // The app's own network is out of reach.
  await page.getByLabel("Link").fill("http://127.0.0.1:3211/menu");
  await page.getByRole("button", { name: "Get recipe" }).click();
  await expect(page.getByText("I couldn’t open that page.")).toBeVisible();
});
