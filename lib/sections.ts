import { asc } from "drizzle-orm";
import { storeSections } from "@/db/schema";
import type { Tx } from "./db";
import { knownFood, type Aisle } from "./foods";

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
