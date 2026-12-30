"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { getDish, shopFor } from "@/lib/dishes";
import { parseServings } from "@/lib/servings";

/** Put what a dish is missing on the Shopping list. */
export async function addMissing(dishId: number, servings: number) {
  getDb().transaction((tx) => {
    const dish = getDish(tx, dishId, parseServings(String(servings)));
    if (dish) shopFor(tx, dish);
  });
  revalidatePath("/", "layout");
}
