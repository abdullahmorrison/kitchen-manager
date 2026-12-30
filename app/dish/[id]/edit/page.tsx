import type { Metadata } from "next";
import { RecipeEditor } from "@/components/recipe-editor/recipe-editor";
import { getDb } from "@/lib/db";
import { knownItems } from "@/lib/known-items";
import { getDraft } from "@/lib/recipes";
import { findDish } from "../find-dish";

export const metadata: Metadata = { title: "Edit recipe" };

export default async function EditPage(props: PageProps<"/dish/[id]/edit">) {
  const { dish } = await findDish(props);
  const db = getDb();
  return <RecipeEditor title="Edit recipe" draft={getDraft(db, dish.id)!} id={dish.id} back={`/dish/${dish.id}`} known={knownItems(db)} />;
}
