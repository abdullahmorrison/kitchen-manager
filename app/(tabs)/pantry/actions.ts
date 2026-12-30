"use server";

import { revalidatePath } from "next/cache";
import { PLACES, STATES } from "@/db/schema";
import { getDb } from "@/lib/db";
import { KitchenError } from "@/lib/errors";
import { addItem, editItem, markChecked, removeItem, type ItemDetails } from "@/lib/pantry";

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

/** Add an item, or change the one with this id. Answers with what went wrong, if anything did. */
export async function saveItem(id: number | undefined, details: ItemDetails): Promise<string | undefined> {
  const checked = check(details);
  try {
    getDb().transaction((tx) => {
      if (id === undefined) addItem(tx, checked);
      else {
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
