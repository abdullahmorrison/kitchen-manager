import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { dishes, ingredients, items, shopping, storeSections } from "@/db/schema";
import { openDb, type Db } from "./db";
import { allowAgain, checkOff, listShopping, removeForGood, setSkipped, syncShopping, uncheck } from "./shopping";

const EGGS = 1, BUTTER = 2, WALNUTS = 3;
const TODAY = new Date(2027, 0, 5, 12);
const TOMORROW = new Date(2027, 0, 6, 12);
let db: Db;

// Banana bread takes 2 eggs, and 4 walnuts if there are any.
beforeEach(() => {
  db = openDb(":memory:");
  db.insert(items).values([
    { id: EGGS, name: "Eggs", place: "fridge", count: 6, restockCount: 12 },
    { id: BUTTER, name: "Butter", place: "fridge", state: "have" },
    { id: WALNUTS, name: "Walnuts", place: "shelf", count: 1 },
  ]).run();
  db.insert(dishes).values({ id: 1, name: "Banana bread", course: "treats", minutes: 70, servings: 8 }).run();
  db.insert(ingredients).values([
    { dishId: 1, itemId: EGGS, position: 0, takes: 2 },
    { dishId: 1, itemId: BUTTER, position: 1 },
    { dishId: 1, itemId: WALNUTS, position: 2, takes: 4, optional: true },
  ]).run();
});

const list = () => db.select({ id: shopping.itemId, status: shopping.status, reason: shopping.reason }).from(shopping).all();
const item = (id: number) => db.select().from(items).where(eq(items.id, id)).get()!;
const setEggs = (count: number) => db.update(items).set({ count }).where(eq(items.id, EGGS)).run();
const setButter = (state: "have" | "low" | "out") => db.update(items).set({ state }).where(eq(items.id, BUTTER)).run();

describe("syncShopping", () => {
  it("lists nothing while everything's in stock, and ignores what only an optional ingredient needs", () => {
    syncShopping(db);
    expect(list()).toEqual([]);
  });

  it("adds what's low or out, with the reason", () => {
    setEggs(1);
    setButter("low");
    syncShopping(db);
    expect(list()).toEqual([
      { id: EGGS, status: "open", reason: "Not enough for banana bread" },
      { id: BUTTER, status: "open", reason: "Running low" },
    ]);
  });

  it("updates the reason when a low item runs out, and drops it once it's restocked", () => {
    setEggs(1);
    syncShopping(db);
    setEggs(0);
    syncShopping(db);
    expect(list()).toEqual([{ id: EGGS, status: "open", reason: "Ran out" }]);
    setEggs(6);
    syncShopping(db);
    expect(list()).toEqual([]);
  });
});

describe("checking off", () => {
  beforeEach(() => {
    setEggs(1);
    setButter("out");
    syncShopping(db, TODAY);
  });

  it("puts the item back in the pantry and keeps it on the list for the day", () => {
    checkOff(db, EGGS, TODAY);
    checkOff(db, BUTTER, TODAY);
    expect(item(EGGS).count).toBe(13);
    expect(item(BUTTER).state).toBe("have");
    syncShopping(db, TODAY);
    expect(list().map((s) => s.status)).toEqual(["checked", "checked"]);
    syncShopping(db, TOMORROW);
    expect(list()).toEqual([]);
  });

  it("adds only once when tapped twice", () => {
    checkOff(db, EGGS, TODAY);
    checkOff(db, EGGS, TODAY);
    expect(item(EGGS).count).toBe(13);
  });

  it("can be undone", () => {
    checkOff(db, EGGS, TODAY);
    checkOff(db, BUTTER, TODAY);
    uncheck(db, EGGS);
    uncheck(db, BUTTER);
    expect([item(EGGS).count, item(BUTTER).state]).toEqual([1, "out"]);
    expect(list().map((s) => s.status)).toEqual(["open", "open"]);
  });

  it("brings home enough for a dish when there's no usual amount", () => {
    db.update(items).set({ restockCount: null }).where(eq(items.id, EGGS)).run();
    checkOff(db, EGGS, TODAY);
    expect(item(EGGS).count).toBe(3);
  });

  it("needs the item again if it runs out the same day", () => {
    checkOff(db, EGGS, TODAY);
    setEggs(0);
    syncShopping(db, TODAY);
    expect(list()).toContainEqual({ id: EGGS, status: "open", reason: "Ran out" });
  });
});

describe("skipping and removing", () => {
  beforeEach(() => {
    setButter("low");
    syncShopping(db);
  });

  it("stays skipped until it's added back", () => {
    setSkipped(db, BUTTER, true);
    setButter("out");
    syncShopping(db);
    expect(list()).toEqual([{ id: BUTTER, status: "skipped", reason: "Ran out" }]);
    setSkipped(db, BUTTER, false);
    expect(list()[0].status).toBe("open");
  });

  it("never comes back once removed for good, unless that's undone", () => {
    removeForGood(db, BUTTER);
    syncShopping(db);
    expect(list()).toEqual([]);
    allowAgain(db, BUTTER);
    expect(list()).toEqual([{ id: BUTTER, status: "open", reason: "Running low" }]);
  });

  it("says so when the item isn't on the list", () => {
    expect(() => checkOff(db, EGGS)).toThrow("isn’t on the list");
  });
});

describe("listShopping", () => {
  it("follows the store's order, puts things with no section last, and drops yesterday's shopping", () => {
    db.insert(storeSections).values([{ id: 1, name: "Dairy", position: 1 }, { id: 2, name: "Produce", position: 0 }]).run();
    db.update(items).set({ sectionId: 1 }).where(eq(items.id, EGGS)).run();
    db.update(items).set({ sectionId: 2, count: 0 }).where(eq(items.id, WALNUTS)).run();
    setEggs(0);
    setButter("low");
    syncShopping(db, TODAY);
    checkOff(db, WALNUTS, TODAY);
    expect(listShopping(db, TODAY).map((s) => [s.section, s.name, s.status, s.state])).toEqual([
      ["Produce", "Walnuts", "checked", "have"],
      ["Dairy", "Eggs", "open", "out"],
      ["Other", "Butter", "open", "low"],
    ]);
    expect(listShopping(db, TOMORROW).map((s) => s.name)).toEqual(["Eggs", "Butter"]);
  });
});
