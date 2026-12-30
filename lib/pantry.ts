import { asc } from "drizzle-orm";
import { items, shopping } from "@/db/schema";
import { useByNote } from "./dates";
import type { Db } from "./db";
import { dishNeeds } from "./shopping";
import { stateOf } from "./stock";

export type PantryItem = ReturnType<typeof listPantry>[number];

/** Everything kept at home, with what's worth knowing about it in a few words. */
export function listPantry(db: Db, now = new Date()) {
  const needs = dishNeeds(db);
  const listed = new Set(db.select().from(shopping).all().filter((s) => s.status === "open").map((s) => s.itemId));
  return db
    .select()
    .from(items)
    .orderBy(asc(items.id))
    .all()
    .map((item) => {
      const { state, shortFor } = stateOf(item, needs.get(item.id) ?? []);
      const onList = listed.has(item.id);
      const short = shortFor && `Not enough for ${shortFor.charAt(0).toLowerCase()}${shortFor.slice(1)}`;
      const useBy = item.useBy && state !== "out" ? useByNote(item.useBy, now) : undefined;
      const note = short ? short + (onList ? " · on your list" : "") : onList ? "On your Shopping list" : useBy;
      return { id: item.id, name: item.name, emoji: item.emoji, place: item.place, count: item.count, unit: item.unit, state, note };
    });
}
