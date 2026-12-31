import { asc, eq } from "drizzle-orm";
import { dishes, items, stepIngredients, steps, type State } from "@/db/schema";
import type { Db, Tx } from "./db";
import { getDish, type Dish } from "./dishes";
import { clearEaten, saveLeftovers } from "./pantry";
import { dishNeeds, syncShopping } from "./shopping";
import { hasEnough, stateOf } from "./stock";

/** How to cook a dish: its steps, each with the ingredients it uses. */
export function getSteps(db: Tx, dishId: number) {
  const uses = Map.groupBy(db.select().from(stepIngredients).all(), (u) => u.stepId);
  return db
    .select()
    .from(steps)
    .where(eq(steps.dishId, dishId))
    .orderBy(asc(steps.position))
    .all()
    .map(({ id, text, timerLabel, timerSeconds }) => ({
      id,
      text,
      timer: timerSeconds ? { label: timerLabel ?? "Timer", seconds: timerSeconds } : undefined,
      ingredientIds: (uses.get(id) ?? []).map((u) => u.ingredientId),
    }));
}

export type Used = {
  itemId: number;
  name: string;
  /** What this stood in for. */
  insteadOf?: string;
  /** Whether Shopping picks it up when it's low or out. */
  listed: boolean;
} & ({ counted: true; takes: number; left: number; state: State } | { counted: false; state: State });

/** What cooking a dish uses up, each item once, and the optional ingredients that weren't there to use. */
export function whatYouUsed(db: Tx, dish: Dish): { used: Used[]; skipped: string[] } {
  const totals = new Map<number, { takes: number; insteadOf?: string }>();
  const skipped: string[] = [];
  const add = (itemId: number, takes: number | null, insteadOf?: string) => {
    const before = totals.get(itemId);
    totals.set(itemId, { takes: (before?.takes ?? 0) + (takes ?? 0), insteadOf: before ? before.insteadOf : insteadOf });
  };
  for (const ingredient of dish.ingredients) {
    if (ingredient.using) for (const need of ingredient.using.needs) add(need.itemId, need.takes, ingredient.name);
    else if (ingredient.optional && !hasEnough(ingredient)) skipped.push(ingredient.name);
    else add(ingredient.itemId, ingredient.takes);
  }

  const kept = new Map(db.select().from(items).all().map((i) => [i.id, i]));
  const needs = dishNeeds(db);
  const used = [...totals].map(([itemId, { takes, insteadOf }]): Used => {
    const item = kept.get(itemId)!;
    const line = { itemId, name: item.name, insteadOf, listed: item.autoAdd && item.inPantry };
    if (item.count === null) return { ...line, counted: false, state: item.state! };
    // Fractions of a lemon add up, so keep the sums tidy.
    const left = Math.max(0, Math.round((item.count - takes) * 100) / 100);
    return { ...line, counted: true, takes, left, state: stateOf({ count: left, state: null }, needs.get(itemId) ?? []).state };
  });
  return { used, skipped };
}

/** Done cooking: counted items come off, the rest are what was tapped, and Shopping catches up. */
export function finishCooking(db: Db, dishId: number, servings: number, result: { rating?: number; states: Record<number, State>; leftovers?: number }, now = new Date()) {
  db.transaction((tx) => {
    const dish = getDish(tx, dishId, servings);
    if (!dish) throw new Error("That dish is gone");
    for (const line of whatYouUsed(tx, dish).used) {
      const change = line.counted ? { count: line.left } : { state: result.states[line.itemId] ?? line.state };
      // Something bought just for this, with some left, is in the pantry now.
      if (change.state && change.state !== "out") Object.assign(change, { inPantry: true });
      tx.update(items).set(change).where(eq(items.id, line.itemId)).run();
    }
    if (result.rating) tx.update(dishes).set({ rating: result.rating }).where(eq(dishes.id, dishId)).run();
    clearEaten(tx);
    if (result.leftovers) saveLeftovers(tx, dish.name, result.leftovers, now);
    syncShopping(tx, now);
  });
}
