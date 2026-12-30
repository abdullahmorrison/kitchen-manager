"use server";

import { revalidatePath } from "next/cache";
import { PLACES, STATES } from "@/db/schema";
import { fullUpc, readCode, recall, remember, shortName, type Scanned } from "@/lib/barcodes";
import { getDb } from "@/lib/db";
import { KitchenError } from "@/lib/errors";
import { addItem, editItem, markChecked, removeItem, type ItemDetails } from "@/lib/pantry";
import { findProduct } from "@/lib/products";

/** Actions can be called with anything, so check it all. */
function check({ name, place, amount, useBy }: ItemDetails): ItemDetails {
  const { count, state } = amount;
  const fine =
    typeof name === "string" && name.trim().length > 0 && name.length <= 80 && PLACES.includes(place) &&
    (count === undefined ? STATES.includes(state!) : Number.isFinite(count) && count >= 0 && count < 10_000) &&
    (useBy === null || /^\d{4}-\d\d-\d\d$/.test(useBy));
  if (!fine) throw new Error("Those details don’t make sense");
  return { name, place, amount: count === undefined ? { state: state! } : { count }, useBy };
}

/** Add an item, or change the one with this id. A scanned one is known by its code from then on. Answers with what went wrong, if anything did. */
export async function saveItem(id: number | undefined, details: ItemDetails, code?: string): Promise<string | undefined> {
  const checked = check(details);
  if (code !== undefined && !/^\d{8,14}$/.test(code)) throw new Error("That isn’t a barcode");
  try {
    getDb().transaction((tx) => {
      if (id === undefined) {
        addItem(tx, checked);
        if (code) remember(tx, code, checked.name, checked.place);
      } else {
        editItem(tx, id, checked);
        markChecked(tx, id);
      }
    });
  } catch (e) {
    if (e instanceof KitchenError) return e.message;
    throw e;
  }
  revalidatePath("/", "layout");
}

export async function remove(id: number) {
  getDb().transaction((tx) => removeItem(tx, id));
  revalidatePath("/", "layout");
}

/** Everything an assistant added is right. */
export async function allRight() {
  markChecked(getDb());
  revalidatePath("/", "layout");
}

/** Works out what was scanned. A string is why it's no use, and scanning goes on. */
export async function lookUp(text: string, format: string): Promise<Scanned | string> {
  if (typeof text !== "string" || text.length > 4000) throw new Error("That isn’t a code");
  const read = readCode(format === "upc_e" ? fullUpc(text) : text);
  if (!read) return "That code can’t be read. Try another one on the packet.";
  if ("link" in read) return "That’s a link, not a product. Try the barcode with the stripes.";
  const db = getDb();
  if ("words" in read) return { name: read.words, note: "From the code" };
  const code = read.product;
  const known = recall(db, code);
  if (known) return { code, name: known.name, place: known.place, note: "You’ve scanned this before" };
  try {
    const product = await findProduct(code);
    if (!product) return { code, name: "", note: "This one’s new. Name it once and it’s known from then on." };
    return { code, name: shortName(db, product.name, product.brands), note: `On the packet: ${product.name}` };
  } catch {
    return { code, name: "", note: "It couldn’t be looked up just now. Name it once and it’s known from then on." };
  }
}
