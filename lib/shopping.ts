import { and, asc, eq, isNotNull, lt } from "drizzle-orm";
import { dishes, ingredients, items, shopping, storeSections } from "@/db/schema";
import { dayOf } from "./dates";
import type { Db, Tx } from "./db";
import { knownFood, unitFor } from "./foods";
import { findItem } from "./items";
import { tidyName } from "./names";
import { listSections, pickSection } from "./sections";
import { getSetting } from "./settings";
import { stateOf } from "./stock";

/** For each counted item, the dishes that can't do without it and how many each takes. */
export function dishNeeds(db: Tx) {
  const rows = db
    .select({ itemId: ingredients.itemId, dish: dishes.name, takes: ingredients.takes })
    .from(ingredients)
    .innerJoin(dishes, eq(dishes.id, ingredients.dishId))
    .where(and(eq(ingredients.optional, false), isNotNull(ingredients.takes)))
    .all();
  return Map.groupBy(rows as { itemId: number; dish: string; takes: number }[], (r) => r.itemId);
}

const BY_HAND = "Added by you";
const UNCHECKED = { checkedOn: null, previousCount: null, previousState: null, previousUseBy: null, previousInPantry: null };

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/**
 * Bring the list in line with the pantry. Call it after anything that changes stock.
 * Low and out items are added with the reason (only out ones, if that's the setting); ones that are back in stock leave, unless they were just checked off.
 */
export function syncShopping(db: Tx, now = new Date()) {
  const today = dayOf(now);
  // Yesterday's shopping is done.
  db.delete(shopping).where(and(eq(shopping.status, "checked"), lt(shopping.checkedOn, today))).run();

  const lowIsFine = getSetting(db, "addWhen") === "out";
  const needs = dishNeeds(db);
  const listed = new Map(db.select().from(shopping).all().map((s) => [s.itemId, s]));
  for (const item of db.select().from(items).where(eq(items.inPantry, true)).all()) {
    const { state, shortFor } = stateOf(item, needs.get(item.id) ?? []);
    const entry = listed.get(item.id);
    if (state === "have" || (state === "low" && lowIsFine)) {
      if (entry && !entry.byHand && entry.status !== "checked") db.delete(shopping).where(eq(shopping.itemId, item.id)).run();
      continue;
    }
    const reason = state === "out" ? "Ran out" : shortFor ? `Not enough for ${lowerFirst(shortFor)}` : "Running low";
    if (!entry) {
      if (item.autoAdd) db.insert(shopping).values({ itemId: item.id, reason }).run();
    } else {
      // Something checked off that has run low again is needed again; something skipped stays skipped.
      const status = entry.status === "checked" ? "open" : entry.status;
      const byHand = entry.byHand && entry.status !== "checked";
      db.update(shopping).set({ status, reason, byHand, ...UNCHECKED }).where(eq(shopping.itemId, item.id)).run();
    }
  }
}

function entryOf(db: Tx, itemId: number) {
  const row = db.select().from(shopping).innerJoin(items, eq(items.id, shopping.itemId)).where(eq(shopping.itemId, itemId)).get();
  if (!row) throw new Error("That isn’t on the list");
  return row;
}

/** Where something is sold and what it costs. Both are remembered for next time. */
export type EntryDetails = { sectionId: number | null; priceCents: number | null };

export function changeEntry(db: Tx, itemId: number, { sectionId, priceCents }: EntryDetails) {
  db.update(items).set({ sectionId, priceCents }).where(eq(items.id, itemId)).run();
}

/** Put something on the list by hand. Without details, what's known stays. */
export function addByHand(db: Tx, name: string, details: Partial<EntryDetails>, reason = BY_HAND) {
  const title = tidyName(name);
  const existing = findItem(db, name);
  const known = knownFood(title);
  const item =
    existing ??
    db.insert(items).values({ name: title, emoji: known?.emoji ?? "🍴", place: known?.place ?? "shelf", inPantry: false, unit: unitFor(title), ...(known?.counted ? { count: 0 } : { state: "out" }) }).returning().get();
  changeEntry(db, item.id, { sectionId: details.sectionId === undefined ? (item.sectionId ?? pickSection(listSections(db), title)) : details.sectionId, priceCents: details.priceCents === undefined ? item.priceCents : details.priceCents });
  db.insert(shopping)
    .values({ itemId: item.id, reason, byHand: true })
    .onConflictDoUpdate({ target: shopping.itemId, set: { status: "open", byHand: true, ...UNCHECKED } })
    .run();
}

/** Off the list just this once. It's back the next time it runs low. */
export function takeOff(db: Tx, itemId: number) {
  const { shopping: entry } = entryOf(db, itemId);
  if (entry.byHand) db.delete(shopping).where(eq(shopping.itemId, itemId)).run();
  else db.update(shopping).set({ status: "off" }).where(eq(shopping.itemId, itemId)).run();
}

/** In the cart: the item goes back in the pantry. Things for the house, like paper towels, don't belong there. */
export function checkOff(db: Db, itemId: number, now = new Date()) {
  db.transaction((tx) => {
    const { shopping: entry, items: item } = entryOf(tx, itemId);
    if (entry.status === "checked") return;
    tx.update(shopping).set({ status: "checked", checkedOn: dayOf(now), previousCount: item.count, previousState: item.state, previousUseBy: item.useBy, previousInPantry: item.inPantry }).where(eq(shopping.itemId, itemId)).run();
    if (!item.inPantry && knownFood(item.name)?.aisle === "household") return;
    // The new one has its own date.
    const kept = { inPantry: true, useBy: null };
    if (item.count === null) {
      tx.update(items).set({ ...kept, state: "have" }).where(eq(items.id, itemId)).run();
      return;
    }
    // Without a usual amount, bring home enough for the hungriest dish.
    const most = Math.max(1, ...(dishNeeds(tx).get(itemId) ?? []).map((d) => d.takes));
    tx.update(items).set({ ...kept, count: item.count + (item.restockCount ?? most) }).where(eq(items.id, itemId)).run();
  });
}

/** Back out of the cart: the item is what it was before. */
export function uncheck(db: Db, itemId: number) {
  db.transaction((tx) => {
    const { shopping: entry } = entryOf(tx, itemId);
    if (entry.status !== "checked") return;
    tx.update(items).set({ count: entry.previousCount, state: entry.previousState, useBy: entry.previousUseBy, inPantry: entry.previousInPantry ?? true }).where(eq(items.id, itemId)).run();
    tx.update(shopping).set({ status: "open", ...UNCHECKED }).where(eq(shopping.itemId, itemId)).run();
  });
}

/** Not now: kept aside until it's added back or restocked. */
export function setSkipped(db: Db, itemId: number, skipped: boolean) {
  const { shopping: entry } = entryOf(db, itemId);
  if (entry.status === "checked") return;
  db.update(shopping).set({ status: skipped ? "skipped" : "open" }).where(eq(shopping.itemId, itemId)).run();
}

/** Off the list, and never added on its own again. */
export function removeForGood(db: Db, itemId: number) {
  db.transaction((tx) => {
    tx.delete(shopping).where(eq(shopping.itemId, itemId)).run();
    tx.update(items).set({ autoAdd: false }).where(eq(items.id, itemId)).run();
  });
}

/** Undo a removal. */
export function allowAgain(db: Db, itemId: number, byHand = false) {
  db.transaction((tx) => {
    tx.update(items).set({ autoAdd: true }).where(eq(items.id, itemId)).run();
    if (byHand) tx.insert(shopping).values({ itemId, reason: BY_HAND, byHand }).run();
    syncShopping(tx);
  });
}

export type ShoppingEntry = ReturnType<typeof listShopping>[number];

/** The list in the order the store is walked, with things that have no section last. */
export function listShopping(db: Db, now = new Date()) {
  const today = dayOf(now);
  const needs = dishNeeds(db);
  return db
    .select()
    .from(shopping)
    .innerJoin(items, eq(items.id, shopping.itemId))
    .leftJoin(storeSections, eq(storeSections.id, items.sectionId))
    .orderBy(asc(items.name))
    .all()
    .filter(({ shopping: s }) => s.status !== "off" && (s.status !== "checked" || s.checkedOn === today))
    .sort((a, b) => (a.store_sections?.position ?? 1e9) - (b.store_sections?.position ?? 1e9))
    .map(({ shopping: s, items: i, store_sections: section }) => ({
      itemId: i.id,
      name: i.name,
      section: section?.name ?? "Other",
      sectionId: i.sectionId,
      status: s.status,
      reason: s.reason,
      byHand: s.byHand,
      // Something that was never in the pantry hasn't run out.
      state: i.inPantry ? stateOf(i, needs.get(i.id) ?? []).state : ("have" as const),
      priceCents: i.priceCents,
    }));
}
