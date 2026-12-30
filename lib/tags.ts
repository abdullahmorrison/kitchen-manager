import { and, asc, count, eq } from "drizzle-orm";
import { dishTags, tags } from "@/db/schema";
import type { Tx } from "./db";
import { keyOf, tidyName } from "./names";
import { KitchenError } from "./errors";

export type Tag = { id: number; name: string };

/** Every tag, with how many dishes have it. */
export function listTags(db: Tx) {
  return db.select({ id: tags.id, name: tags.name, dishes: count(dishTags.dishId) }).from(tags).leftJoin(dishTags, eq(dishTags.tagId, tags.id)).groupBy(tags.id).orderBy(asc(tags.id)).all();
}

const named = (db: Tx, name: string) => db.select().from(tags).all().find((t) => keyOf(t.name) === keyOf(name));

/** The tag with this name, made if there isn't one. */
export const addTag = (db: Tx, name: string): Tag => named(db, name) ?? db.insert(tags).values({ name: tidyName(name) }).returning().get();

export function renameTag(db: Tx, id: number, name: string) {
  const taken = named(db, name);
  if (taken && taken.id !== id) throw new KitchenError(`There’s already a tag called ${taken.name}.`);
  db.update(tags).set({ name: tidyName(name) }).where(eq(tags.id, id)).run();
}

/** Delete a tag. The dishes that had it stay. */
export function deleteTag(db: Tx, id: number) {
  db.delete(tags).where(eq(tags.id, id)).run();
}

export function tagDish(db: Tx, dishId: number, tagId: number, on: boolean) {
  if (on) db.insert(dishTags).values({ dishId, tagId }).onConflictDoNothing().run();
  else db.delete(dishTags).where(and(eq(dishTags.dishId, dishId), eq(dishTags.tagId, tagId))).run();
}
