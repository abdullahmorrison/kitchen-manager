import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { items, shopping } from "@/db/schema";
import { openDb, type Db } from "./db";
import { getDish, hasDishes, listCourse, readinessNote } from "./dishes";
import { loadSample } from "./sample";

let db: Db;
beforeEach(() => {
  db = openDb(":memory:");
  loadSample(db);
});

const set = (name: string, stock: Partial<typeof items.$inferInsert>) => db.update(items).set(stock).where(eq(items.name, name)).run();
const dish = (name: string, servings?: number) => {
  const found = (["breakfast", "lunch", "dinner", "dessert", "treats"] as const).flatMap((c) => listCourse(db, c)).find((d) => d.name === name)!;
  return getDish(db, found.id, servings)!;
};
const note = (name: string, servings?: number) => readinessNote(dish(name, servings).readiness);

describe("the sample kitchen", () => {
  it("loads once, and only into an empty database", () => {
    const count = () => db.select().from(items).all().length;
    const before = count();
    loadSample(db);
    expect(count()).toBe(before);
    expect(hasDishes(db)).toBe(true);
    expect(hasDishes(openDb(":memory:"))).toBe(false);
  });

  it("starts with its low and out items on the shopping list", () => {
    const names = db.select({ name: items.name }).from(shopping).innerJoin(items, eq(items.id, shopping.itemId)).all().map((r) => r.name);
    expect(names.sort()).toEqual(["Avocados", "Buttermilk", "Garlic", "Salmon", "Walnuts"]);
  });
});

describe("listCourse", () => {
  it("puts what can be cooked now first", () => {
    set("Oats", { state: "out" });
    expect(listCourse(db, "breakfast").map((d) => d.name)).toEqual(["Spinach omelette", "Overnight oats", "Avocado toast"]);
  });
});

describe("readiness in words", () => {
  it("covers ready, swapped and missing", () => {
    expect(note("Lemon garlic chicken")).toBeUndefined();
    expect(note("Banana bread")).toBe("Milk + lemons for buttermilk");
    expect(note("Avocado toast")).toBe("Needs avocados");
    expect(note("Salmon rice bowls")).toBe("Needs salmon + 1 more");
  });

  it("depends on how many it's for", () => {
    expect(note("Spinach omelette")).toBeUndefined();
    expect(note("Spinach omelette", 2)).toBe("Needs eggs");
  });
});

describe("getDish", () => {
  it("shows the swap in use on the ingredient it replaces", () => {
    const using = () => dish("Banana bread").ingredients.find((i) => i.name === "Buttermilk")!.using?.name;
    expect(using()).toBe("Milk + lemons");
    set("Buttermilk", { state: "have" });
    expect(using()).toBeUndefined();
  });

  it("is undefined for a dish that isn't there", () => {
    expect(getDish(db, 999)).toBeUndefined();
  });
});
