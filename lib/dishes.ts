import { asc, eq, inArray } from "drizzle-orm";
import { dishes, dishTags, ingredients, items, shopping, swapItems, swaps, tags, type Course } from "@/db/schema";
import type { Db, Tx } from "./db";
import { findPhoto } from "./photos";
import { addByHand, dishNeeds } from "./shopping";
import { hasEnough, readiness, stateOf } from "./stock";

export type Dish = ReturnType<typeof loadDishes>[number];
export type DishIngredient = Dish["ingredients"][number];

const joinNames = (names: string[]) => names.map((n, i) => (i ? n.toLowerCase() : n)).join(" + ");

/** Dishes with their ingredients and whether they can be cooked now. `servings` resizes them. */
function loadDishes(db: Tx, ids: number[], servings?: number) {
  const rows = db.select().from(dishes).where(inArray(dishes.id, ids)).orderBy(asc(dishes.id)).all();
  const parts = db.select().from(ingredients).innerJoin(items, eq(items.id, ingredients.itemId)).where(inArray(ingredients.dishId, ids)).orderBy(asc(ingredients.position)).all();
  const swapRows = db.select().from(swaps).innerJoin(swapItems, eq(swapItems.swapId, swaps.id)).innerJoin(items, eq(items.id, swapItems.itemId)).orderBy(asc(swaps.id)).all();
  const tagRows = db.select().from(dishTags).innerJoin(tags, eq(tags.id, dishTags.tagId)).where(inArray(dishTags.dishId, ids)).orderBy(asc(tags.id)).all();
  const swapsFor = Map.groupBy(swapRows, (r) => r.swaps.ingredientId);
  const needs = dishNeeds(db);

  return rows.map((dish) => {
    const scale = (servings ?? dish.servings) / dish.servings;
    const scaled = (takes: number | null) => (takes === null ? null : takes * scale);
    const own = parts.filter((p) => p.ingredients.dishId === dish.id).map(({ ingredients: ing, items: item }) => {
      const options = [...Map.groupBy(swapsFor.get(ing.id) ?? [], (r) => r.swaps.id).values()].map((group) => ({
        name: joinNames(group.map((r) => r.items.name)),
        needs: group.map((r) => ({ itemId: r.items.id, name: r.items.name, stock: r.items, takes: scaled(r.swap_items.takes) })),
      }));
      const need = { stock: item, takes: scaled(ing.takes) };
      const enough = hasEnough(need);
      return {
        ...ing,
        ...need,
        name: item.name,
        place: item.place,
        state: stateOf(item, needs.get(item.id) ?? []).state,
        enough,
        swaps: options,
        /** The swap in use, if the ingredient itself has run short. */
        using: enough || ing.optional ? undefined : options.find((s) => s.needs.every(hasEnough)),
      };
    });
    return { ...dish, photo: findPhoto(dish.photo) && dish.photo, scale, tags: tagRows.filter((r) => r.dish_tags.dishId === dish.id).map((r) => r.tags), ingredients: own, readiness: readiness(own) };
  });
}

/** A Menu section, with what can be cooked now first, or the best rated. */
export function listCourse(db: Db, course: Course, { tagId, byRating = false }: { tagId?: number; byRating?: boolean } = {}) {
  const ids = db.select({ id: dishes.id }).from(dishes).where(eq(dishes.course, course)).all().map((d) => d.id);
  const found = loadDishes(db, ids).filter((d) => tagId === undefined || d.tags.some((t) => t.id === tagId));
  const ableFirst = (a: Dish, b: Dish) => Number(a.readiness.missing.length > 0) - Number(b.readiness.missing.length > 0);
  return found.sort((a, b) => (byRating ? (b.rating ?? 0) - (a.rating ?? 0) : 0) || ableFirst(a, b));
}

export function hasDishes(db: Db) {
  return db.select({ id: dishes.id }).from(dishes).limit(1).get() !== undefined;
}

export function getDish(db: Tx, id: number, servings?: number): Dish | undefined {
  return loadDishes(db, [id], servings)[0];
}

/** What has to be bought for a dish and isn't on the Shopping list yet. */
export function notOnList(db: Tx, dish: Dish) {
  const listed = new Set(db.select({ id: shopping.itemId }).from(shopping).where(eq(shopping.status, "open")).all().map((s) => s.id));
  const short = dish.ingredients.filter((i) => !i.optional && !i.enough && !i.using && !listed.has(i.itemId));
  return [...new Set(short.map((i) => i.name))];
}

/** Put what a dish is missing on the Shopping list. */
export function shopFor(db: Tx, dish: Dish) {
  for (const name of notOnList(db, dish)) addByHand(db, name, {}, `For ${dish.name.charAt(0).toLowerCase()}${dish.name.slice(1)}`);
}

/** What a dish's readiness comes to in a few words, or nothing when it's simply ready. */
export function readinessNote({ swaps: used, missing }: Dish["readiness"]) {
  if (missing.length) return `Needs ${missing[0].toLowerCase()}${missing.length > 1 ? ` + ${missing.length - 1} more` : ""}`;
  if (used.length === 1) return `${used[0].use} for ${used[0].ingredient.toLowerCase()}`;
  return used.length ? `Ready with ${used.length} swaps` : undefined;
}
