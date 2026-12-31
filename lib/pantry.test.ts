import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { items } from "@/db/schema";
import { openDb, type Db } from "./db";
import { addItem, editItem, listPantry, removeItem } from "./pantry";
import { getDish, listCourse } from "./dishes";
import { loadSample } from "./sample";
import { listShopping, removeForGood, syncShopping } from "./shopping";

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

describe("changing what's in the pantry", () => {
  let db: Db;
  const now = new Date(2027, 0, 5, 12);
  const find = (name: string) => listPantry(db, now).find((i) => i.name === name);
  const onList = (name: string) => listShopping(db, now).some((s) => s.name === name);
  const add = (name: string, amount: Parameters<typeof addItem>[1]["amount"], useBy: string | null = null) => addItem(db, { name, place: "counter", amount, useBy }, now);
  beforeEach(() => {
    db = openDb(":memory:");
    loadSample(db, now);
  });

  it("adds something new, with a picture and a word for its count", () => {
    add("  limes", { count: 3 }, "2027-01-12");
    expect(find("Limes")).toMatchObject({ emoji: "🍋", place: "counter", count: 3, unit: "limes", state: "have", note: "Use by Jan 12" });
  });

  it("adds to what's already there instead of listing it twice", () => {
    add("lemon", { count: 3 });
    expect(find("Lemons")!.count).toBe(5);
    add("salmon", { count: 2 }); // was at zero, so on the list
    expect(find("Salmon")!.count).toBe(2);
    expect(onList("Salmon")).toBe(false);
  });

  it("edits, renames, and keeps the list in step", () => {
    const eggs = find("Eggs")!;
    editItem(db, eggs.id, { name: "Duck eggs", place: "counter", amount: { count: 0 }, useBy: null }, now);
    expect(find("Duck eggs")).toMatchObject({ count: 0, place: "counter", state: "out" });
    expect(onList("Duck eggs")).toBe(true);
    editItem(db, eggs.id, { name: "Duck eggs", place: "counter", amount: { state: "have" }, useBy: null }, now);
    expect(find("Duck eggs")).toMatchObject({ count: null, state: "have" });
    expect(() => editItem(db, eggs.id, { name: "butter", place: "fridge", amount: { state: "have" }, useBy: null })).toThrow("You already have butter.");
  });

  it("keeps a dish's ingredient after it's removed, as something to buy", () => {
    const chicken = listCourse(db, "dinner").find((d) => d.name === "Lemon garlic chicken")!;
    removeItem(db, find("Garlic")!.id);
    expect(find("Garlic")).toBeUndefined();
    expect(onList("Garlic")).toBe(false);
    expect(getDish(db, chicken.id)!.readiness.missing).toEqual(["Garlic"]);
    add("garlic", { state: "have" }); // and it can come back
    expect(getDish(db, chicken.id)!.readiness.missing).toEqual([]);
  });

  it("forgets something no dish uses", () => {
    add("Kiwis", { count: 2 });
    removeItem(db, find("Kiwis")!.id);
    expect(db.select().from(items).all().some((i) => i.name === "Kiwis")).toBe(false);
  });
});
