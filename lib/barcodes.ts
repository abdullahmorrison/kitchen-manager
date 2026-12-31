import { eq } from "drizzle-orm";
import { barcodes, items, type Place } from "@/db/schema";
import type { Tx } from "./db";
import { knownKey } from "./foods";
import { keyOf, tidyName } from "./names";

/** What a scan turned out to be, to check before it's added. Without a name, it's for the person to fill in. */
export type Scanned = { code?: string; name: string; place?: Place; note: string };

/** What a scanned code holds: a product's number, a few words, or a link that isn't about a product. */
export function readCode(text: string): { product: string } | { words: string } | { link: true } | undefined {
  const plain = text.trim();
  // Newer packets have a QR code with the number inside a link, or after "01".
  const inside = /^https?:\/\/\S+?\/01\/(\d{8,14})(?:[/?#]|$)/i.exec(plain)?.[1] ?? /^(?:\u001d|\]\w\d)?(?:\(01\)|01)(\d{14})/.exec(plain)?.[1];
  const product = productNumber(inside ?? plain);
  if (product) return { product };
  if (/^\w[\w+.-]*:\S/.test(plain)) return { link: true };
  return /\p{L}/u.test(plain) && plain.length <= 80 && !/[\n\r]/.test(plain) ? { words: plain } : undefined;
}

/** A product's number, written one way however it was printed, if its check digit is right. */
function productNumber(text: string) {
  if (!/^(\d{8}|\d{12,14})$/.test(text)) return;
  const right = (n: string) => [...n].reverse().reduce((sum, d, i) => sum + Number(d) * (i % 2 ? 3 : 1), 0) % 10 === 0;
  if (text.length > 8) return right(text) ? text.replace(/^0+(?=\d{13}$)/, "").padStart(13, "0") : undefined;
  return right(text) ? text : undefined;
}

/** The short form on small American packets, in full. The scanner says which form it read, as it can look like another. */
export function fullUpc(short: string) {
  const [, first, d, last, check] = /^([01])(\d{5})(\d)(\d)$/.exec(short) ?? [];
  if (!first) return short;
  const body = last <= "2" ? `${d.slice(0, 2)}${last}0000${d.slice(2)}` : last === "3" ? `${d.slice(0, 3)}00000${d.slice(3)}` : last === "4" ? `${d.slice(0, 4)}00000${d[4]}` : `${d}0000${last}`;
  return first + body + check;
}

export const recall = (db: Tx, code: string) => db.select().from(barcodes).where(eq(barcodes.code, code)).get();

export function remember(db: Tx, code: string, name: string, place: Place) {
  const values = { name: tidyName(name), place };
  db.insert(barcodes).values({ code, ...values }).onConflictDoUpdate({ target: barcodes.code, set: values }).run();
}

/** What to call a product here: "Horizon Organic Whole Milk, 64 oz" is the Milk that's already in the kitchen. */
export function shortName(db: Tx, product: string, brands = "") {
  let name = product.replace(/[™®©]/g, "").replace(/[\s,(-]*\b\d+([.,]\d+)?\s*(fl\.? ?oz|oz|ounces?|lbs?|kg|g|ml|cl|l|ct|count|pack)\b.*$/i, "");
  for (const brand of brands.split(",").map((b) => b.trim())) {
    if (brand && name.length > brand.length && name.toLowerCase().startsWith(`${brand.toLowerCase()} `)) name = name.slice(brand.length);
  }
  name = name.replace(/^[\s,–-]+|[\s,–-]+$/g, "") || product;
  if (name === name.toUpperCase() || /^(\p{Lu}\S*\s+)+\p{Lu}\S*$/u.test(name)) name = name.toLowerCase();
  const known = knownKey(name);
  const mine = known && keyOf(name).endsWith(known) && db.select({ name: items.name }).from(items).all().find((i) => keyOf(i.name) === known);
  return mine ? mine.name : tidyName(name).slice(0, 80);
}
