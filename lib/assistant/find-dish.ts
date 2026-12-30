import { asc } from "drizzle-orm";
import { dishes } from "@/db/schema";
import type { Tx } from "../db";
import { KitchenError } from "../errors";
import { keyOf } from "../names";

/** The dish someone means by a name, or by part of one if that's clear enough. */
export function findDish(db: Tx, name: string) {
  const all = db.select({ id: dishes.id, name: dishes.name }).from(dishes).orderBy(asc(dishes.name)).all();
  const key = keyOf(name);
  const exact = all.filter((d) => keyOf(d.name) === key);
  const close = exact.length ? exact : all.filter((d) => ` ${keyOf(d.name)} `.includes(` ${key} `));
  if (close.length === 1) return close[0];
  if (close.length) throw new KitchenError(`That could be any of these: ${close.map((d) => d.name).join(", ")}.`);
  throw new KitchenError(`There’s no dish called “${name}”. The dishes are: ${all.map((d) => d.name).join(", ") || "none yet"}.`);
}
