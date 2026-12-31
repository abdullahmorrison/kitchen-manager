import { test as base } from "@playwright/test";
import { openDb } from "../lib/db";
import { loadSample } from "../lib/sample";
import { ensureSections } from "../lib/sections";

export { expect } from "@playwright/test";

/** The test database, also named in playwright.config.ts. */
export const DATABASE_PATH = "e2e/.data/test.db";

const TABLES = ["shopping", "step_ingredients", "steps", "swap_items", "swaps", "ingredients", "dishes", "items", "store_sections"];

/** Each test starts with the untouched sample kitchen, or an empty one after `test.use({ sample: false })`. */
export const test = base.extend<{ sample: boolean; fresh: void }>({
  sample: [true, { option: true }],
  fresh: [
    async ({ sample }, use) => {
      const db = openDb(DATABASE_PATH);
      for (const table of TABLES) db.$client.exec(`DELETE FROM ${table}`);
      ensureSections(db);
      if (sample) loadSample(db);
      db.$client.close();
      await use();
    },
    { auto: true },
  ],
});
