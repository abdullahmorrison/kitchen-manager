import type { Metadata } from "next";
import { RecipeEditor } from "@/components/recipe-editor/recipe-editor";
import { getDb } from "@/lib/db";
import { knownItems } from "@/lib/known-items";
import { emptyDraft } from "@/lib/draft";

export const metadata: Metadata = { title: "New dish" };

export default function TypeItPage() {
  return <RecipeEditor title="New dish · Type it" draft={emptyDraft()} back="/add" known={knownItems(getDb())} />;
}
