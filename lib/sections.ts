import { asc, count, eq } from "drizzle-orm";
import { items, storeSections } from "@/db/schema";
import type { Tx } from "./db";
import { knownFood, type Aisle } from "./foods";
import { keyOf, tidyName } from "./names";
import { KitchenError } from "./errors";

/** The store a new kitchen starts with. */
const DEFAULTS = ["Produce", "Bakery", "Meat and seafood", "Dairy and eggs", "Spices and baking", "Canned and dry goods", "Frozen", "Snacks", "Drinks", "Household"];

/** Words that tell which section sells a kind of food, best first. Sections can be renamed, so go by what they say. */
const WORDS: Record<Aisle, string[]> = {
  produce: ["produce", "vegetable", "fruit"],
  bakery: ["bakery", "bread"],
  meat: ["meat", "butcher"],
  seafood: ["seafood", "fish", "meat"],
  dairy: ["dairy", "egg"],
  baking: ["baking"],
  spices: ["spice", "baking"],
  canned: ["canned", "dry"],
  dry: ["dry", "pasta", "canned"],
  frozen: ["frozen"],
  snacks: ["snack"],
  drinks: ["drink", "beverage"],
  household: ["household", "cleaning", "paper"],
};

export type Section = typeof storeSections.$inferSelect;

/** The parts of the store, in the order they're walked. */
export const listSections = (db: Tx): Section[] => db.select().from(storeSections).orderBy(asc(storeSections.position)).all();

/** The sections, after adding the usual ones if there are none. */
export function ensureSections(db: Tx) {
  if (!listSections(db).length) db.insert(storeSections).values(DEFAULTS.map((name, position) => ({ name, position }))).run();
  return listSections(db);
}

/** The section that most likely sells something. */
export function pickSection(sections: Section[], name: string) {
  const aisle = knownFood(name)?.aisle;
  if (!aisle) return null;
  for (const word of WORDS[aisle]) {
    const match = sections.find((s) => s.name.toLowerCase().includes(word));
    if (match) return match.id;
  }
  return null;
}

/** The sections, with how many things are bought in each. */
export const countedSections = (db: Tx) =>
  db.select({ id: storeSections.id, name: storeSections.name, items: count(items.id) }).from(storeSections).leftJoin(items, eq(items.sectionId, storeSections.id)).groupBy(storeSections.id).orderBy(asc(storeSections.position)).all();

function checkFree(db: Tx, name: string, id?: number) {
  const taken = listSections(db).find((s) => s.id !== id && keyOf(s.name) === keyOf(name));
  if (taken) throw new KitchenError(`There’s already a section called ${taken.name}.`);
}

/** Add a section at the end of the walk. */
export function addSection(db: Tx, name: string) {
  checkFree(db, name);
  const last = listSections(db).at(-1)?.position ?? -1;
  db.insert(storeSections).values({ name: tidyName(name), position: last + 1 }).run();
}

export function renameSection(db: Tx, id: number, name: string) {
  checkFree(db, name, id);
  db.update(storeSections).set({ name: tidyName(name) }).where(eq(storeSections.id, id)).run();
}

/** Delete a section. What was bought there stays, under Other. */
export function deleteSection(db: Tx, id: number) {
  db.delete(storeSections).where(eq(storeSections.id, id)).run();
}

/** Put the sections in this order. Any that aren't named, like one just added on another phone, go last. */
export function orderSections(db: Tx, ids: number[]) {
  const now = listSections(db).map((s) => s.id);
  const order = [...new Set([...ids.filter((id) => now.includes(id)), ...now])];
  order.forEach((id, position) => db.update(storeSections).set({ position }).where(eq(storeSections.id, id)).run());
}
