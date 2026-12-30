import { eq, isNotNull } from "drizzle-orm";
import { COURSES, dishes, ingredients, items, stepIngredients, steps, swapItems, swaps } from "@/db/schema";
import { getSteps } from "./cooking";
import type { Tx } from "./db";
import { getDish } from "./dishes";
import { knownFood, unitFor } from "./foods";
import { mentioned, suggestDescription, writeAmount, type Draft } from "./draft";
import { parseAmount, parseLine } from "./ingredient-line";
import { findItem } from "./items";
import { oneOf, tidyName } from "./names";
import { listSections, pickSection } from "./sections";
import { syncShopping } from "./shopping";
import { findTimer } from "./timers";
import { takesOf } from "./units";

/** A saved dish, ready to edit. */
export function getDraft(db: Tx, dishId: number): Draft | undefined {
  const dish = getDish(db, dishId);
  if (!dish) return undefined;
  const { name, description, course, minutes, servings, photo } = dish;
  return {
    name, description, course, minutes, servings, photo,
    ingredients: dish.ingredients.map((i) => ({
      key: String(i.id),
      name: i.name,
      amount: writeAmount(i.quantity, i.unit),
      note: i.note ?? "",
      group: i.group,
      optional: i.optional,
      swaps: i.swaps.map((s) => s.needs.map((n) => (n.takes === null ? n.name.toLowerCase() : `${writeAmount(n.takes, "")} ${n.takes > 1 ? n.name.toLowerCase() : oneOf(n.name.toLowerCase())}`)).join(" + ")),
    })),
    steps: getSteps(db, dishId).map((s) => ({ key: `step-${s.id}`, text: s.text, known: { timer: s.timer, uses: s.ingredientIds.map(String) } })),
  };
}

/** The item an ingredient is, noting it as something to buy if it's new. */
function itemFor(db: Tx, name: string) {
  const existing = findItem(db, name);
  if (existing) return existing.id;
  const title = tidyName(name);
  const known = knownFood(title);
  const stock = known?.counted ? { count: 0 } : { state: "out" as const };
  return db.insert(items).values({ name: title, emoji: known?.emoji ?? "🍴", place: known?.place ?? "shelf", unit: unitFor(title), sectionId: pickSection(listSections(db), title), inPantry: false, ...stock }).returning().get().id;
}

/** Save a new dish, or a changed one. Answers with its id. */
export function saveRecipe(db: Tx, draft: Draft, id?: number) {
  const { name, description, course, minutes, servings, photo } = draft;
  if (!course) throw new Error("A dish needs a section of the menu");
  const values = { name: tidyName(name), description: description.trim() || suggestDescription(draft.ingredients), course, minutes, servings, photo };
  const dishId = id ?? db.insert(dishes).values(values).returning().get().id;
  if (id !== undefined) {
    if (!db.update(dishes).set(values).where(eq(dishes.id, id)).returning().get()) throw new Error("That dish is gone");
    // Written again from scratch, which is simpler than working out what moved.
    db.delete(steps).where(eq(steps.dishId, id)).run();
    db.delete(ingredients).where(eq(ingredients.dishId, id)).run();
  }

  const saved = new Map<string, number>();
  draft.ingredients.forEach((i, position) => {
    const { quantity, unit } = parseAmount(i.amount);
    const row = { dishId, itemId: itemFor(db, i.name), position, quantity, unit, takes: takesOf(quantity, unit), note: i.note.trim() || null, group: i.group, optional: i.optional };
    const ingredientId = db.insert(ingredients).values(row).returning().get().id;
    saved.set(i.key, ingredientId);
    for (const swap of i.swaps) {
      // The same item twice in one swap is still one item.
      const parts = new Map(swap.split("+").map(parseLine).filter((p) => p.name).map((p) => [itemFor(db, p.name), takesOf(p.quantity, p.unit)]));
      if (!parts.size) continue;
      const swapId = db.insert(swaps).values({ ingredientId }).returning().get().id;
      db.insert(swapItems).values([...parts].map(([itemId, takes]) => ({ swapId, itemId, takes }))).run();
    }
  });
  draft.steps.forEach(({ text, known }, position) => {
    const timer = known ? known.timer : findTimer(text);
    const uses = (known?.uses ?? mentioned(text, draft.ingredients)).flatMap((key) => saved.get(key) ?? []);
    const stepId = db.insert(steps).values({ dishId, position, text: text.trim(), timerLabel: timer?.label, timerSeconds: timer?.seconds }).returning().get().id;
    if (uses.length) db.insert(stepIngredients).values(uses.map((ingredientId) => ({ stepId, ingredientId }))).run();
  });
  syncShopping(db); // what counts as low depends on the dishes
  return dishId;
}

export function deleteRecipe(db: Tx, id: number) {
  db.delete(dishes).where(eq(dishes.id, id)).run();
  syncShopping(db);
}

/** The names of all photos in use. */
export const photosInUse = (db: Tx) => new Set(db.select({ photo: dishes.photo }).from(dishes).where(isNotNull(dishes.photo)).all().map((d) => d.photo!));

/** Check a draft sent to the server, which could be anything. */
export function checkDraft(draft: Draft): Draft {
  const text = (value: unknown, most: number, least = 0): value is string => typeof value === "string" && value.trim().length >= least && value.length <= most;
  const whole = (value: number, most: number) => Number.isInteger(value) && value >= 1 && value <= most;
  const fine =
    text(draft.name, 120, 1) && text(draft.description, 300) && COURSES.includes(draft.course!) && whole(draft.minutes, 10_000) && whole(draft.servings, 99) &&
    (draft.photo === null || text(draft.photo, 100)) && draft.ingredients.length <= 100 && draft.steps.length <= 100 &&
    draft.ingredients.every((i) => text(i.key, 50, 1) && text(i.name, 80, 1) && text(i.amount, 60) && text(i.note, 200) && (i.group === null || text(i.group, 60, 1)) && typeof i.optional === "boolean" && i.swaps.every((s) => text(s, 200))) &&
    draft.steps.every((s) => text(s.key, 50, 1) && text(s.text, 2000, 1) && (!s.known || (s.known.uses.every((u) => text(u, 50)) && (!s.known.timer || (text(s.known.timer.label, 50) && whole(s.known.timer.seconds, 86_400))))));
  if (!fine) throw new Error("That recipe doesn’t make sense");
  return draft;
}
