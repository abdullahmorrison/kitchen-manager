import { test as base, type Page } from "@playwright/test";
import { openDb } from "../lib/db";
import { loadSample } from "../lib/sample";
import { ensureSections } from "../lib/sections";
import { addTag } from "../lib/tags";

export { expect } from "@playwright/test";

/** The test database, also named in playwright.config.ts. */
export const DATABASE_PATH = "e2e/.data/test.db";
/** The assistant's door, on its own port. */
export const ASSISTANT_URL = "http://localhost:3212";
/** The guests' door. */
export const GUESTS_URL = "http://localhost:3213";

const TABLES = ["shopping", "dish_tags", "tags", "step_ingredients", "steps", "swap_items", "swaps", "ingredients", "dishes", "items", "store_sections", "settings", "assistants", "connect_codes", "activity", "barcodes"];

/** Each test starts with the untouched sample kitchen, or an empty one after `test.use({ sample: false })`. */
export const test = base.extend<{ sample: boolean; fresh: void }>({
  sample: [true, { option: true }],
  fresh: [
    async ({ sample }, use) => {
      const db = openDb(DATABASE_PATH);
      for (const table of TABLES) db.$client.exec(`DELETE FROM ${table}`);
      ensureSections(db);
      for (const name of ["Quick", "Date night", "Comfort", "Meal prep"]) addTag(db, name); // what a new kitchen starts with
      if (sample) loadSample(db);
      db.$client.close();
      await use();
    },
    { auto: true },
  ],
});

/** Counts what's been saved, to wait for it before leaving the page. */
export function countSaves(page: Page) {
  let saves = 0;
  page.on("requestfinished", (r) => {
    if (r.method() === "POST") saves++;
  });
  return () => saves;
}
