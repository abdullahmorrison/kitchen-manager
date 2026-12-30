import { expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { items } from "@/db/schema";
import { openDb } from "./db";
import { listPantry } from "./pantry";
import { loadSample } from "./sample";
import { removeForGood, syncShopping } from "./shopping";

it("says what's worth knowing about each item", () => {
  const db = openDb(":memory:");
  const now = new Date(2027, 0, 5, 12);
  loadSample(db, now);
  const set = (name: string, change: Partial<typeof items.$inferInsert>) => db.update(items).set(change).where(eq(items.name, name)).run();
  const find = (name: string) => listPantry(db, now).find((i) => i.name === name)!;

  expect(find("Spinach").note).toBe("Use soon, 2 days left");
  expect(find("Garlic")).toMatchObject({ state: "low", note: "On your Shopping list" });
  expect(find("Oats").note).toBeUndefined();

  set("Eggs", { count: 1 });
  syncShopping(db, now);
  expect(find("Eggs")).toMatchObject({ count: 1, state: "low", note: "Not enough for banana bread · on your list" });
  removeForGood(db, find("Eggs").id);
  expect(find("Eggs").note).toBe("Not enough for banana bread");

  set("Spinach", { state: "out" }); // the date no longer matters
  expect(find("Spinach").note).toBeUndefined();
});
