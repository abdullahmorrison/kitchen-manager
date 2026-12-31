import { items } from "@/db/schema";
import type { Tx } from "./db";
import { keyOf } from "./names";

/** The item by this name, however it's written. */
export function findItem(db: Tx, name: string) {
  const key = keyOf(name);
  return db.select().from(items).all().find((i) => keyOf(i.name) === key);
}
