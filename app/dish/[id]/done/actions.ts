"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { STATES, type State } from "@/db/schema";
import { finishCooking } from "@/lib/cooking";
import { getDb } from "@/lib/db";
import { parseServings } from "@/lib/servings";

/** What the Done cooking form sends. Actions can be called with anything, so check it all. */
export async function updatePantry(dishId: number, servings: number, result: { rating?: number; states: Record<number, State>; leftovers: number }) {
  const { rating, states, leftovers } = result;
  const valid = parseServings(String(servings)) && (rating === undefined || [1, 2, 3, 4, 5].includes(rating)) && Object.values(states).every((s) => STATES.includes(s)) && leftovers >= 0 && leftovers < 1000;
  if (!valid) throw new Error("Those choices don’t make sense");
  finishCooking(getDb(), dishId, servings, { rating, states, leftovers });
  revalidatePath("/", "layout");
  redirect("/pantry");
}
