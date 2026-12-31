import { and, asc, desc, gt, lt } from "drizzle-orm";
import { activity, type Activity } from "@/db/schema";
import type { Db, Tx } from "./db";

const MINUTE = 60_000;

export function record(db: Tx, who: string, what: Activity, now = Date.now()) {
  db.insert(activity).values({ who, what, at: now }).run();
  db.delete(activity).where(lt(activity.at, now - 60 * MINUTE)).run();
}

/** Where the record is now. What comes after it is new. */
export const latest = (db: Tx) => db.select({ id: activity.id }).from(activity).orderBy(desc(activity.id)).limit(1).get()?.id ?? 0;

/** What's happened since, leaving out what's too long ago to still be news. */
export const since = (db: Tx, id: number, now = Date.now()) =>
  db.select({ id: activity.id, who: activity.who, what: activity.what }).from(activity).where(and(gt(activity.id, id), gt(activity.at, now - 10 * MINUTE))).orderBy(asc(activity.id)).all();

/** Something that's different after any change to the database, by this program or another one. */
export const version = (db: Db) => `${db.$client.pragma("data_version", { simple: true })}.${db.$client.prepare("SELECT total_changes()").pluck().get()}`;

export type News = ReturnType<typeof since>[number];
