"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { KitchenError } from "@/lib/pantry";
import { addTag, deleteTag, renameTag, tagDish } from "@/lib/tags";

/** Actions can be called with anything, so check it. */
function checkName(name: string) {
  if (typeof name !== "string" || !name.trim() || name.length > 30) throw new Error("That isn’t a name for a tag");
  return name;
}

/** Add a tag, to a dish as well if one is given. */
export async function createTag(name: string, dishId?: number) {
  getDb().transaction((tx) => {
    const { id } = addTag(tx, checkName(name));
    if (dishId !== undefined) tagDish(tx, dishId, id, true);
  });
  revalidatePath("/", "layout");
}

/** Rename a tag. Answers with what went wrong, if anything did. */
export async function saveTagName(id: number, name: string): Promise<string | undefined> {
  try {
    getDb().transaction((tx) => renameTag(tx, id, checkName(name)));
  } catch (e) {
    if (e instanceof KitchenError) return e.message;
    throw e;
  }
  revalidatePath("/", "layout");
}

export async function removeTag(id: number) {
  deleteTag(getDb(), id);
  revalidatePath("/", "layout");
}

export async function setDishTag(dishId: number, tagId: number, on: boolean) {
  tagDish(getDb(), dishId, tagId, on);
  revalidatePath("/", "layout");
}
