import { eq } from "drizzle-orm";
import { settings } from "@/db/schema";
import type { Tx } from "./db";

/** Every choice in Settings. The first is the default. */
const CHOICES = {
  /** What puts an item on the Shopping list. */
  addWhen: ["low", "out"],
  /** Whether guests may look at the menu. */
  guestMode: ["off", "on"],
} as const;

type Choices = typeof CHOICES;
export type Setting = keyof Choices;

export function getSetting<K extends Setting>(db: Tx, key: K): Choices[K][number] {
  const saved = db.select().from(settings).where(eq(settings.key, key)).get()?.value;
  const choices: readonly Choices[K][number][] = CHOICES[key];
  return choices.find((c) => c === saved) ?? choices[0];
}

export function setSetting<K extends Setting>(db: Tx, key: K, value: Choices[K][number]) {
  if (!(CHOICES[key] as readonly string[] | undefined)?.includes(value)) throw new Error("That isn’t a setting");
  db.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value } }).run();
}
