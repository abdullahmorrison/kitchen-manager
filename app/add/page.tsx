import type { Metadata } from "next";
import { getDb } from "@/lib/db";
import { knownItems } from "@/lib/known-items";
import { AddRecipe } from "./add-recipe";

export const metadata: Metadata = { title: "Add a recipe" };

export default function AddPage() {
  return <AddRecipe known={knownItems(getDb())} />;
}
