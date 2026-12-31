import { countSaves, expect, GUESTS_URL, test } from "./helpers";

test("guests can look at the menu while Guest mode is on, and nothing else", async ({ page, request }) => {
  await page.goto(`${GUESTS_URL}/menu`);
  await expect(page.getByText("The kitchen is closed")).toBeVisible();
  expect((await request.get(`${GUESTS_URL}/dish/1`)).status()).toBe(404);
  expect(await (await request.get(`${GUESTS_URL}/menu?course=dinner`)).text()).not.toContain("Lemon garlic chicken");

  await page.goto("/settings");
  const saves = countSaves(page);
  await page.getByText("Guest mode").click();
  await expect(page.getByRole("switch")).toBeChecked();
  await expect.poll(saves).toBe(1);

  await page.goto(`${GUESTS_URL}/menu?course=dinner`);
  await expect(page.getByRole("link", { name: "Add a dish" })).toBeHidden();
  await expect(page.getByRole("link", { name: "Pantry" })).toBeHidden();
  await page.getByRole("link", { name: /Lemon garlic chicken/ }).click();
  await expect(page.getByRole("heading", { name: "Lemon garlic chicken" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Edit recipe" })).toBeHidden();
  await expect(page.getByRole("link", { name: "Cooking mode" })).toBeHidden();
  await page.getByRole("link", { name: "More servings" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Chicken thighs" })).toContainText("6");
  for (const path of ["/pantry", "/live", "/settings", "/add", "/dish/1/edit", "/dish/1/done"]) expect((await request.get(GUESTS_URL + path)).status()).toBe(404);
  expect((await request.post(`${GUESTS_URL}/menu`, { data: "[]" })).status()).toBe(404);
});

test("the app is shared with a QR code", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("button", { name: /Share the app/ }).click();
  await expect(page.getByRole("img", { name: "QR code" })).toBeVisible();
  await expect(page.getByText("https://kitchen.example.com")).toBeVisible();
  await page.getByRole("radio", { name: "Home Wi-Fi" }).click();
  await expect(page.getByText(GUESTS_URL)).toBeVisible();
  await expect(page.getByText("Turn on Guest mode first")).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("img", { name: "QR code" })).toBeHidden();
});
