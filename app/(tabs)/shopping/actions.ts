"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { addByHand, allowAgain, changeEntry as change, checkOff, removeForGood, setSkipped, takeOff as takeOffList, uncheck, type EntryDetails } from "@/lib/shopping";

// Stock changes show on every tab.
const refresh = () => revalidatePath("/", "layout");

/** Actions can be called with anything, so check it all. */
function check({ sectionId, priceCents }: EntryDetails): EntryDetails {
  const whole = (n: number | null) => n === null || (Number.isInteger(n) && n >= 0);
  if (!whole(sectionId) || !whole(priceCents)) throw new Error("Those details don’t make sense");
  return { sectionId, priceCents };
}

export async function add({ name, ...details }: EntryDetails & { name: string }) {
  if (typeof name !== "string" || !name.trim() || name.length > 80) throw new Error("That needs a name");
  getDb().transaction((tx) => addByHand(tx, name, check(details)));
  refresh();
}

export async function changeEntry(itemId: number, details: EntryDetails) {
  change(getDb(), itemId, check(details));
  refresh();
}

export async function takeOff(itemId: number) {
  takeOffList(getDb(), itemId);
  refresh();
}

export async function setChecked(itemId: number, checked: boolean) {
  if (checked) checkOff(getDb(), itemId);
  else uncheck(getDb(), itemId);
  refresh();
}

export async function skip(itemId: number, skipped: boolean) {
  setSkipped(getDb(), itemId, skipped);
  refresh();
}

export async function remove(itemId: number) {
  removeForGood(getDb(), itemId);
  refresh();
}

export async function undoRemove(itemId: number, byHand: boolean) {
  allowAgain(getDb(), itemId, byHand);
  refresh();
}
