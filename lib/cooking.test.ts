import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { dishes, items, shopping } from "@/db/schema";
import { finishCooking, getSteps, whatYouUsed } from "./cooking";
import { openDb, type Db } from "./db";
import { getDish } from "./dishes";
import { loadSample } from "./sample";

let db: Db;
beforeEach(() => {
  db = openDb(":memory:");
  loadSample(db);
});

const dishId = (name: string) => db.select().from(dishes).where(eq(dishes.name, name)).get()!.id;
const item = (name: string) => db.select().from(items).where(eq(items.name, name)).get()!;
const used = (name: string, servings?: number) => whatYouUsed(db, getDish(db, dishId(name), servings)!);
const reasons = () => Object.fromEntries(db.select({ name: items.name, reason: shopping.reason }).from(shopping).innerJoin(items, eq(items.id, shopping.itemId)).all().map((r) => [r.name, r.reason]));

describe("getSteps", () => {
  it("gives the steps in order, with their timers and ingredients", () => {
    const [first, second] = getSteps(db, dishId("Lemon garlic chicken"));
    expect(first.text).toContain("rice");
    expect(second.timer).toEqual({ label: "Simmer", seconds: 600 });
    expect(second.ingredientIds).toHaveLength(3);
  });
});

describe("whatYouUsed", () => {
  it("counts down what's counted, uses swaps and skips optional things that aren't there", () => {
    const { used: lines, skipped } = used("Banana bread");
    expect(lines.find((l) => l.name === "Bananas")).toMatchObject({ takes: 3, left: 1 });
    expect(lines.find((l) => l.name === "Lemons")).toMatchObject({ takes: 0.5, left: 1.5, insteadOf: "Buttermilk" });
    expect(lines.find((l) => l.name === "Milk")).toMatchObject({ counted: false, state: "have", insteadOf: "Buttermilk" });
    expect(lines.some((l) => l.name === "Buttermilk")).toBe(false);
    expect(skipped).toEqual(["Walnuts"]);
  });

  it("never goes below none, for a dish cooked anyway", () => {
    expect(used("Spinach omelette", 4).used.find((l) => l.name === "Eggs")).toMatchObject({ takes: 8, left: 0, state: "out" });
  });
});

describe("finishCooking", () => {
  it("takes counted items off and puts what's low or out on the list", () => {
    finishCooking(db, dishId("Banana bread"), 8, { rating: 3, states: { [item("Butter").id]: "low", [item("Flour").id]: "out" } });
    expect([item("Eggs").count, item("Bananas").count, item("Lemons").count]).toEqual([1, 1, 1.5]);
    expect([item("Butter").state, item("Flour").state, item("Vanilla").state]).toEqual(["low", "out", "have"]);
    expect(reasons()).toMatchObject({ Eggs: "Not enough for banana bread", Butter: "Running low", Flour: "Ran out" });
    expect(getDish(db, dishId("Banana bread"))!.rating).toBe(3);
  });

  it("ignores states sent for things the dish didn't use, and keeps the rating when none is given", () => {
    finishCooking(db, dishId("Banana bread"), 8, { states: { [item("Oats").id]: "out" } });
    expect(item("Oats").state).toBe("have");
    expect(getDish(db, dishId("Banana bread"))!.rating).toBe(5);
  });

  it("changes nothing if the dish is gone", () => {
    expect(() => finishCooking(db, 999, 1, { states: {} })).toThrow("gone");
  });
});
