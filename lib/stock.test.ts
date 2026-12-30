import { describe, expect, it } from "vitest";
import { hasEnough, readiness, stateOf, type Ingredient, type Stock } from "./stock";

const counted = (count: number): Stock => ({ count, state: null });
const have: Stock = { count: null, state: "have" };
const low: Stock = { count: null, state: "low" };
const out: Stock = { count: null, state: "out" };
const ingredient = (name: string, stock: Stock, more: Partial<Ingredient> = {}): Ingredient => ({ name, stock, takes: null, optional: false, swaps: [], ...more });

describe("hasEnough", () => {
  it("compares a count with what's needed", () => {
    expect(hasEnough({ stock: counted(2), takes: 2 })).toBe(true);
    expect(hasEnough({ stock: counted(1), takes: 2 })).toBe(false);
  });

  it("never treats none as enough, even when the dish doesn't say how many", () => {
    expect(hasEnough({ stock: counted(0), takes: null })).toBe(false);
  });

  it("trusts uncounted things until they're out", () => {
    expect([have, low, out].map((stock) => hasEnough({ stock, takes: null }))).toEqual([true, true, false]);
  });
});

describe("readiness", () => {
  it("is ready when everything needed is there", () => {
    expect(readiness([ingredient("Flour", have), ingredient("Eggs", counted(2), { takes: 2 })])).toEqual({ swaps: [], missing: [] });
  });

  it("lists what's missing", () => {
    expect(readiness([ingredient("Flour", out), ingredient("Eggs", counted(1), { takes: 2 })]).missing).toEqual(["Flour", "Eggs"]);
  });

  it("is never blocked by an optional ingredient", () => {
    expect(readiness([ingredient("Walnuts", out, { optional: true })])).toEqual({ swaps: [], missing: [] });
  });

  it("uses a swap only when all of it is there", () => {
    const buttermilk = (lemon: Stock) => ingredient("Buttermilk", out, { swaps: [{ name: "Milk + lemon", needs: [{ stock: have, takes: null }, { stock: lemon, takes: 1 }] }] });
    expect(readiness([buttermilk(counted(1))])).toEqual({ swaps: [{ ingredient: "Buttermilk", use: "Milk + lemon" }], missing: [] });
    expect(readiness([buttermilk(counted(0))])).toEqual({ swaps: [], missing: ["Buttermilk"] });
  });

  it("leaves a swap alone when the ingredient itself is there", () => {
    expect(readiness([ingredient("Buttermilk", have, { swaps: [{ name: "Milk + lemon", needs: [] }] })]).swaps).toEqual([]);
  });
});

describe("stateOf", () => {
  const dishes = [{ dish: "Banana bread", takes: 3 }, { dish: "Overnight oats", takes: 1 }];

  it("is low when what's left isn't enough for one of the dishes, and says which", () => {
    expect(stateOf(counted(2), dishes)).toEqual({ state: "low", shortFor: "Banana bread" });
    expect(stateOf(counted(3), dishes)).toEqual({ state: "have" });
  });

  it("is out at zero, even if no dish needs it", () => {
    expect(stateOf(counted(0), [])).toEqual({ state: "out" });
  });

  it("goes by what was tapped for uncounted things", () => {
    expect(stateOf(low, dishes)).toEqual({ state: "low" });
  });
});
