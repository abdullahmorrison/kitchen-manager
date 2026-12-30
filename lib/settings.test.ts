import { expect, it } from "vitest";
import { settings } from "@/db/schema";
import { openDb } from "./db";
import { getSetting, setSetting } from "./settings";

it("remembers a choice, and falls back to the usual one", () => {
  const db = openDb(":memory:");
  expect(getSetting(db, "addWhen")).toBe("low");
  setSetting(db, "addWhen", "out");
  expect(getSetting(db, "addWhen")).toBe("out");
  db.update(settings).set({ value: "gone" }).run();
  expect(getSetting(db, "addWhen")).toBe("low");
  expect(() => setSetting(db, "addWhen", "never" as "low")).toThrow();
});
