"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { allowAgain, checkOff, removeForGood, setSkipped, uncheck } from "@/lib/shopping";

// Stock changes show on every tab.
const refresh = () => revalidatePath("/", "layout");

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

export async function undoRemove(itemId: number) {
  allowAgain(getDb(), itemId);
  refresh();
}
