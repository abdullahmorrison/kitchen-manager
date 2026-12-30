import { and, asc, eq } from "drizzle-orm";
import { barcodes, ingredients, items, shopping, swapItems, type Place, type State } from "@/db/schema";
import { daysFrom, useByNote } from "./dates";
import type { Db, Tx } from "./db";
import { KitchenError } from "./errors";
import { knownFood, unitFor } from "./foods";
import { findItem } from "./items";
import { oneOf, tidyName } from "./names";
import { listSections, pickSection } from "./sections";
import { dishNeeds, syncShopping } from "./shopping";
import { stateOf } from "./stock";

export type PantryItem = ReturnType<typeof listPantry>[number];

/** Everything kept at home, with what's worth knowing about it in a few words. */
export function listPantry(db: Db, now = new Date()) {
  const needs = dishNeeds(db);
  const listed = new Set(db.select().from(shopping).all().filter((s) => s.status === "open").map((s) => s.itemId));
  return db
    .select()
    .from(items)
    .where(eq(items.inPantry, true))
    .orderBy(asc(items.id))
    .all()
    .map((item) => {
      const { state, shortFor } = stateOf(item, needs.get(item.id) ?? []);
      const onList = listed.has(item.id);
      const short = shortFor && `Not enough for ${shortFor.charAt(0).toLowerCase()}${shortFor.slice(1)}`;
      const useBy = item.useBy && state !== "out" ? useByNote(item.useBy, now) : undefined;
      const note = short ? short + (onList ? " · on your list" : "") : onList ? "On your Shopping list" : useBy;
      return { id: item.id, name: item.name, emoji: item.emoji, place: item.place, count: item.count, unit: item.count === 1 ? oneOf(item.unit) : item.unit, state, useBy: item.useBy, note, toCheck: item.toCheck };
    });
}

/** How much there is: a number of them, or have, low or out. */
export type Amount = { count: number; state?: undefined } | { state: State; count?: undefined };

export type ItemDetails = { name: string; place: Place; amount: Amount; useBy: string | null };

const stockOf = (amount: Amount) => (amount.count === undefined ? { count: null, state: amount.state } : { count: amount.count, state: null });

/** Put something in the pantry. If it's already there, a count adds to what's left. */
export function addItem(db: Tx, { name, place, amount, useBy }: ItemDetails, now = new Date()) {
  const existing = findItem(db, name);
  const kept = existing?.inPantry ? existing : undefined;
  const total = amount.count !== undefined && kept?.count ? { count: kept.count + amount.count } : amount;
  const values = { place, useBy, ...stockOf(total), inPantry: true };
  if (existing) {
    db.update(items).set({ ...values, unit: existing.unit || unitFor(existing.name), restockCount: existing.restockCount ?? amount.count, ...(kept ? {} : { autoAdd: true }) }).where(eq(items.id, existing.id)).run();
  } else {
    const title = tidyName(name);
    db.insert(items).values({ ...values, name: title, emoji: knownFood(title)?.emoji ?? "🍴", unit: unitFor(title), restockCount: amount.count || null, sectionId: pickSection(listSections(db), title) }).run();
  }
  syncShopping(db, now);
}

export function editItem(db: Tx, id: number, { name, place, amount, useBy }: ItemDetails, now = new Date()) {
  const item = db.select().from(items).where(eq(items.id, id)).get();
  if (!item) throw new KitchenError("That item is gone.");
  const other = findItem(db, name);
  if (other && other.id !== id) throw new KitchenError(`You already have ${other.name.toLowerCase()}.`);
  const title = tidyName(name);
  const renamed = title === item.name ? {} : { name: title, emoji: knownFood(title)?.emoji ?? item.emoji, unit: unitFor(title) };
  const unit = item.unit || unitFor(item.name);
  db.update(items).set({ unit, ...renamed, place, useBy, ...stockOf(amount) }).where(eq(items.id, id)).run();
  if (title !== item.name) db.update(barcodes).set({ name: title }).where(eq(barcodes.name, item.name)).run();
  clearEaten(db);
  syncShopping(db, now);
}

/** Take something out of the pantry and off the list. Dishes that use it keep it, as something to buy. */
export function removeItem(db: Tx, id: number) {
  const used = db.select().from(ingredients).where(eq(ingredients.itemId, id)).get() ?? db.select().from(swapItems).where(eq(swapItems.itemId, id)).get();
  if (!used) {
    db.delete(items).where(eq(items.id, id)).run();
    return;
  }
  const counted = db.select().from(items).where(eq(items.id, id)).get()!.count !== null;
  db.delete(shopping).where(eq(shopping.itemId, id)).run();
  db.update(items).set({ inPantry: false, leftover: false, toCheck: false, useBy: null, ...(counted ? { count: 0 } : { state: "out" }) }).where(eq(items.id, id)).run();
}

/** How long leftovers keep in the fridge. */
export const LEFTOVER_DAYS = 4;

/** Keep what's left of a dish, under its name. It's never something to shop for. */
export function saveLeftovers(db: Tx, dish: string, servings: number, now = new Date()) {
  const existing = findItem(db, dish);
  const before = existing?.inPantry && existing.count ? existing.count : 0;
  const goodUntil = daysFrom(now, LEFTOVER_DAYS);
  // With some still there from last time, go by the older ones.
  const useBy = before && existing!.useBy && existing!.useBy < goodUntil ? existing!.useBy : goodUntil;
  const values = { count: before + servings, state: null, unit: "servings", place: "fridge" as const, useBy, inPantry: true, leftover: true, autoAdd: false };
  if (existing) db.update(items).set(values).where(eq(items.id, existing.id)).run();
  else db.insert(items).values({ ...values, name: tidyName(dish), emoji: "🍲" }).run();
}

/** Leftovers that have been eaten aren't something that ran out. They're just gone. */
export function clearEaten(db: Tx) {
  for (const item of db.select().from(items).where(and(eq(items.leftover, true), eq(items.inPantry, true))).all()) {
    if (item.count === 0 || item.state === "out") removeItem(db, item.id);
  }
}

/** What an assistant added has been looked at: one item, or all of them. */
export function markChecked(db: Tx, id?: number) {
  db.update(items).set({ toCheck: false }).where(id === undefined ? eq(items.toCheck, true) : eq(items.id, id)).run();
}
