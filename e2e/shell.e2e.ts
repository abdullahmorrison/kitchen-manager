import { expect, test } from "@playwright/test";

test("the four tabs are one tap apart", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL("/menu");
  await expect(page.getByRole("heading", { level: 1, name: "Test Kitchen" })).toBeVisible();

  const tabs = page.getByRole("navigation");
  for (const name of ["Pantry", "Shopping", "Settings"]) {
    await tabs.getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(tabs.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
  }
});

test("a phone can install it", async ({ page, request }) => {
  await page.goto("/menu");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  const manifest = await (await request.get(href!)).json();
  expect(manifest).toMatchObject({ name: "Test Kitchen", start_url: "/menu", display: "standalone" });
  for (const { src } of manifest.icons) {
    expect((await request.get(src)).headers()["content-type"]).toBe("image/png");
  }
});
