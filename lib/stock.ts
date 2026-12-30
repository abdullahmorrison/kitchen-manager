import type { State } from "@/db/schema";

/** What's left of an item: a count, or a state for things nobody counts. */
export type Stock = { count: number | null; state: State | null };

/** An amount of an item that a dish takes. `takes` only matters for counted items. */
export type Need = { stock: Stock; takes: number | null };

export type Ingredient = Need & { name: string; optional: boolean; swaps: { name: string; needs: Need[] }[] };

export type Readiness = {
  /** Ingredients covered by a swap. */
  swaps: { ingredient: string; use: string }[];
  /** Ingredients to buy. Empty means the dish can be cooked now. */
  missing: string[];
};

/** Whether there's enough for one use. Something uncounted is enough until it's out. */
export function hasEnough({ stock, takes }: Need) {
  if (stock.count === null) return stock.state !== "out";
  return stock.count > 0 && stock.count >= (takes ?? 0);
}

/** What stands between a dish and cooking it. Optional ingredients never do. */
export function readiness(ingredients: Ingredient[]): Readiness {
  const result: Readiness = { swaps: [], missing: [] };
  for (const { name, optional, swaps, ...need } of ingredients) {
    if (optional || hasEnough(need)) continue;
    const swap = swaps.find((s) => s.needs.every(hasEnough));
    if (swap) result.swaps.push({ ingredient: name, use: swap.name });
    else result.missing.push(name);
  }
  return result;
}

/** Have, low or out. A counted item is low when what's left isn't enough for one of the dishes that need it. */
export function stateOf(stock: Stock, dishes: { dish: string; takes: number }[]): { state: State; shortFor?: string } {
  if (stock.count === null) return { state: stock.state ?? "have" };
  if (stock.count === 0) return { state: "out" };
  const count = stock.count;
  const short = dishes.filter((d) => d.takes > count).sort((a, b) => a.takes - b.takes || a.dish.localeCompare(b.dish))[0];
  return short ? { state: "low", shortFor: short.dish } : { state: "have" };
}
