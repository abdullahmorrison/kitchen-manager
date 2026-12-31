import { asc } from "drizzle-orm";
import { items } from "@/db/schema";
import type { Tx } from "./db";

/** Everything the kitchen knows by name, for filling in and checking a recipe. */
export const knownItems = (db: Tx) => db.select({ name: items.name, atHome: items.inPantry }).from(items).orderBy(asc(items.name)).all();
