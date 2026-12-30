"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import type { Draft } from "@/lib/draft";
import { savePhoto, tidyPhotos } from "@/lib/photos";
import { checkDraft, deleteRecipe, photosInUse, saveRecipe } from "@/lib/recipes";

export async function save(draft: Draft, id?: number) {
  const checked = checkDraft(draft);
  const db = getDb();
  const saved = db.transaction((tx) => saveRecipe(tx, checked, id));
  tidyPhotos(photosInUse(db));
  revalidatePath("/", "layout");
  redirect(id === undefined ? `/menu?course=${checked.course}` : `/dish/${saved}`);
}

export async function deleteDish(id: number) {
  const db = getDb();
  db.transaction((tx) => deleteRecipe(tx, id));
  tidyPhotos(photosInUse(db));
  revalidatePath("/", "layout");
  redirect("/menu");
}

/** Keep a photo for a recipe that's being written. Answers with its name. */
export async function uploadPhoto(form: FormData) {
  const photo = form.get("photo");
  if (!(photo instanceof File)) throw new Error("There’s no photo there");
  return savePhoto(Buffer.from(await photo.arrayBuffer()));
}
